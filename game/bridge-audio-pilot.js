(()=>{'use strict';
const data=window.BridgeAudioData||{}, B={}, active=new Set(), ambient=[], history=[], walkers=new Map();
let profiles={}, clockNow=0, meters=[], music=null, motionAudio=null;let ac, master, enabled=false, unlocking=false, muted=false, ready=false, prior=null, lastDuck=-1, nextDuck=5.1, quiet=0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hud=document.createElement('div');hud.id='bridge-audio-panel';hud.innerHTML='<button id="ba-toggle">🔊 Звук</button><input id="ba-vol" type="range" min="0" max="100" value="65" title="Громкость звука" aria-label="Громкость звука">';
const start=document.createElement('div');start.id='bridge-audio-start';start.innerHTML='<div><b>Замок Арчибальда</b><span>Пробная озвучка экскурсии</span><button>▶ Начать со звуком</button><small>Нажми один раз, чтобы браузер разрешил аудио.</small></div>';
const css=document.createElement('style');css.textContent='#bridge-audio-panel{position:fixed;right:18px;top:18px;display:none;align-items:center;gap:8px;z-index:10001;padding:6px 9px;background:#241b13dd;border:1px solid #bba06c7a;border-radius:10px;font:12px system-ui;color:#ffe8b7}#bridge-audio-panel input{width:85px;accent-color:#e4bd7d}#bridge-audio-panel button,#bridge-audio-start button{color:#ffe8b7;background:#3a261c;border:1px solid #a68b60;border-radius:8px;padding:8px 11px;font:inherit;cursor:pointer}#bridge-audio-start{display:none;position:fixed;inset:0;z-index:10002;place-items:center;background:#100e0b55;font:16px system-ui;color:#ffe8b7}#bridge-audio-start>div{display:grid;gap:13px;text-align:center;padding:26px 34px;border:1px solid #bd985a;background:#20170deb;box-shadow:0 10px 50px #000b;border-radius:16px}#bridge-audio-start b{font:26px Georgia}#bridge-audio-start small{font-size:12px;color:#dacfb8}#bridge-audio-start button{padding:12px;font-size:17px}';document.head.append(css);document.body.append(hud,start);
const volume=hud.querySelector('input'), toggle=hud.querySelector('button'), begin=start.querySelector('button');
function addHistory(type,detail,clock=clockNow){history.push({type,detail,t:+clock.toFixed(3)});if(history.length>750)history.shift()}
function setMaster(){if(!master)return;master.gain.setTargetAtTime(muted||document.hidden?0:+volume.value/100,ac.currentTime,.075);toggle.textContent=muted?'🔇 Звук':'🔊 Звук'}
toggle.onclick=()=>{muted=!muted;setMaster()};volume.oninput=setMaster;document.addEventListener('visibilitychange',setMaster);
function decodeBytes(str){return Uint8Array.from(atob(str),ch=>ch.charCodeAt(0)).buffer}
async function load(){ac=new (window.AudioContext||window.webkitAudioContext)();await ArchibaldAudio.prime(ac);master=ac.createGain();master.gain.value=0;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.008;limiter.release.value=.15;master.connect(limiter).connect(ac.destination);const split=ac.createChannelSplitter(2);limiter.connect(split);meters=[0,1].map(i=>{const a=ac.createAnalyser();a.fftSize=2048;split.connect(a,i);return a});
 await Promise.all(Object.entries(data).map(async([key,value])=>{try{const buf=await ac.decodeAudioData(decodeBytes(value));let peak=0,rms=0,n=0;for(let c=0;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);for(let i=0;i<d.length;i+=3){peak=Math.max(peak,Math.abs(d[i]));rms+=d[i]*d[i];n++}}B[key]={buf,peak:Math.max(.05,peak),rms:Math.sqrt(rms/n)};}catch(e){console.warn('Bridge sound '+key,e)}}));
}
function spatial(x,camera){const p=(x-camera-643.5)/643.5;return {pan:clamp(p*.30,-.30,.30),atten:Math.pow(clamp(1.13-Math.max(0,Math.abs(p)-.12)*.72,0,1),1.5)}}
function one(name,level,x,cam,rate=1,category='fx',maxTime=0){if(!enabled||ac.state!=='running'||!B[name]||muted||document.hidden)return null;const p=spatial(x,cam);if(p.atten<.015)return null;
 const obj=B[name], src=ac.createBufferSource(), gain=ac.createGain(), pan=ac.createStereoPanner();src.buffer=obj.buf;src.playbackRate.value=rate;gain.gain.value=level*p.atten/obj.peak;pan.pan.value=category==='voice'?p.pan*.65:p.pan;let output=src;
 if(category==='paw'){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1650;src.connect(f);output=f}
 output.connect(gain).connect(pan).connect(master);const item={src,gain,pan,x,level:level/obj.peak,category};active.add(item);
 src.onended=()=>{active.delete(item);src.disconnect();gain.disconnect();pan.disconnect()};src.start();
 if(maxTime&&src.buffer.duration/rate>maxTime){gain.gain.setValueAtTime(gain.gain.value,ac.currentTime+Math.max(0,maxTime-.08));gain.gain.linearRampToValueAtTime(0,ac.currentTime+maxTime);src.stop(ac.currentTime+maxTime)}
 addHistory(category,name);return item;
}
function loop(name,amp){if(!B[name])return;const {buf,rms,peak}=B[name],s=ac.createBufferSource(),g=ac.createGain();let stereo=buf;if(buf.numberOfChannels===1){const m=buf.getChannelData(0),n=m.length,offset=Math.max(1,Math.floor(buf.sampleRate*(name==='birds'?.017:name==='waves'?.023:.031)));stereo=ac.createBuffer(2,n,buf.sampleRate);const l=stereo.getChannelData(0),r=stereo.getChannelData(1);for(let i=0;i<n;i++){const a=m[i],b=m[(i+n-offset)%n];l[i]=.87*a+.13*b;r[i]=.73*a+.27*b}}s.buffer=stereo;s.loop=true;g.gain.value=Math.min(.65,amp/Math.max(rms,.018),.25/peak);s.connect(g).connect(master);s.start();ambient.push([s,g]);addHistory('ambience',name)}
// Dedicated centered music bus: much quieter than the river, and ducked under speech.
function startMusic(){
 const obj=B.bridge_music;if(!obj)return;
 const b=obj.buf,n=b.length,rate=b.sampleRate,fade=Math.min(Math.round(rate*.65),Math.floor(n/5)),len=n-fade;
 const smooth=ac.createBuffer(b.numberOfChannels,len,rate);
 for(let c=0;c<b.numberOfChannels;c++){
  const input=b.getChannelData(c),out=smooth.getChannelData(c);
  for(let i=0;i<fade;i++){const t=i/(fade-1);out[i]=input[len+i]*(1-t)+input[i]*t}
  out.set(input.subarray(fade,len),fade);
 }
 const source=ac.createBufferSource(), gain=ac.createGain(),target=Math.min(.13,.011/Math.max(.018,obj.rms),.065/obj.peak);
 source.buffer=smooth;source.loop=true;gain.gain.value=0;source.connect(gain).connect(master);source.start();
 gain.gain.setTargetAtTime(target,ac.currentTime,.45);
 music={source,gain,target,loopSeconds:smooth.duration,sourceRms:obj.rms,stopping:false};
 addHistory('music','bridge_music');
}
function updateMusic(s){
 if(!music||music.stopping)return;
 if(s.transitioning){music.stopping=true;music.gain.gain.setTargetAtTime(0,ac.currentTime,.12);try{music.source.stop(ac.currentTime+.65)}catch{};return}
 const speak=[...active].some(t=>t.category==='voice');
 music.gain.gain.setTargetAtTime(music.target*(speak?.42:1),ac.currentTime,speak?.12:.35);
}
function stopSources(group){for(const i of active){if(group&&i.category!==group)continue;try{i.src.stop()}catch{}}}
function voice(name,x,cam,rate=1,max=0){stopSources('voice');let a=one('voice_'+name,.25,x,cam,rate,'voice',max);if(a)a.level*=1}
const cues=[
 {at:35,id:'inga',name:'inga_welcome',rate:.96,len:2.8},
 {at:38.10,id:'student',name:'student',rate:1.32,len:2.05},
 {at:40,id:'umbrella',sfx:'page',gain:.06},
 {at:40.20,id:'inga',name:'inga_answer',rate:1.14,len:1.95},
 {at:42.25,id:'student',sfx:'page',gain:.045},
 {at:42.35,id:'inga',name:'inga_pointer1',rate:1.16,len:2.28},
 {at:44.1,id:'umbrella',sfx:'page',gain:.05},
 {at:44.78,id:'inga',name:'inga_pointer2',rate:1.20,len:2.19},
 {at:47.12,id:'inga',name:'inga_end',rate:.98,len:2.28}
];
function step(id,obj,s,interval,level,paw=false){
 if(!obj||!Number.isFinite(obj.x)){walkers.delete(id);return}
 const clip=id==='maria'?obj.key:(obj.asset||obj.clip||obj.sheet), profile=profiles[clip];
 const f=id==='maria'?obj.frame-1:(obj.walkFrame??obj.frame);
 const old=walkers.get(id)||{x:obj.x,rest:interval*.25,phase:0,last:-100,frame:f,clip};
 const dist=Math.abs(obj.x-old.x),pf=old.frame, same=old.clip===clip;
 old.x=obj.x;old.clip=clip;old.frame=f;walkers.set(id,old);
 if(dist<.13||dist>80)return;
 old.rest+=dist;
 let hit=false;
 if(profile&&Number.isFinite(f)&&Number.isFinite(pf)&&same&&profile.hi>profile.lo+3){
   const n=profile.hi-profile.lo+1,prev=pf-profile.lo,now=f-profile.lo;
   if(prev>=0&&prev<n&&now>=0&&now<n){
     const delta=(now-prev+n)%n;
     if(delta>0&&delta<=Math.ceil(n/2)){
       for(const contact of [0,Math.floor(n/2)]){
         const ahead=(contact-prev+n)%n;if(ahead>0&&ahead<=delta)hit=true;
       }
     }
   }
 }else hit=old.rest>=interval;
 const minGap=id==='grandpa'?.30:id==='maria'&&/run/.test(clip)?.23:paw?.23:.33;
 if(!hit||ac.currentTime-old.last<minGap)return;
 old.rest=0;old.last=ac.currentTime;const seed=old.phase++;
 const key=paw?'paw':'stone00'+(seed%5);
 const voiceActive=[...active].some(t=>t.category==='voice');
 const groupGain=id==='maria'||id==='cat'?1:voiceActive?.38:.63;
 const item=one(key,level*groupGain,obj.x,s.camera,.94+(seed%4)*.045,paw?'paw':'step');
 if(item)addHistory('footfall',id+':'+String(clip||obj.mode)+':'+String(f));
 if(id==='grandpa'&&seed%2===0)one('cane',level*.56,obj.x,s.camera,.97+(seed%3)*.035,'cane');
}
function update(){
 const s=window.bridgePreview?.status?.();if(!s||!(document.getElementById('scene-loading-art')||document.getElementById('game-splash'))?.hidden)return;
 if(!ready){ready=true;const gait=window.bridgePreview.gait();profiles={...gait.legacy,...gait.fresh};window.bridgePreview.seek(0);let seen=false;try{seen=sessionStorage.getItem('archibald-audio-started')==='1'}catch{}if(seen)begin.click();else start.style.display='grid';return}
 if(!enabled)return;
 clockNow=s.time;
 updateMusic(s);
 if(!prior){prior=s;return}
 const dt=s.time-prior.time;
 if(dt<-.01||dt>.35){walkers.clear();stopSources('voice');nextDuck=(s.ambientTime??s.time)+4;prior=s;return}
 if(!s.playing||s.transitioning){if(s.transitioning){stopSources();for(const [a] of ambient){try{a.stop()}catch{}}ambient.length=0}prior=s;return}
 const selfie=s.tourist,oldSelfie=prior.tourist;
 if(selfie?.clip==='tp'&&oldSelfie?.clip==='tp'){
   const f=Math.floor(selfie.t*13),prev=Math.floor(oldSelfie.t*13);
   if(f-prev>=1&&f-prev<=4)for(const contact of [14,35])if(prev<contact&&f>=contact){one('camera',.13,selfie.x,s.camera,1,'event');addHistory('sync','selfie_shutter:tp:'+f)}
 }
 for(const q of cues)if(prior.time<q.at&&s.time>=q.at){const a=s[q.id];if(a){if(q.name)voice(q.name,a.x,s.camera,q.rate,q.len);else one(q.sfx,q.gain,a.x,s.camera,1,'event')}}
 for(const id of ['inga','student','pair','tourist','umbrella','grandpa']){const a=s[id];if(!a){walkers.delete(id);continue}if(['walk','exit'].includes(a.phase)||/walk|cruise|start|run/.test(a.phase||'')){step(id,a,s,id==='grandpa'?21:id==='pair'?45:42,id==='grandpa'?.12:.095)}else {walkers.delete(id)}}
 const m=s.maria,o=prior.maria;if(m?.visible&&o?.visible&&!s.archi.locked&&m.y<2&&o.y<2&&/walk|run/.test(m.key||''))step('maria',m,s,/run/.test(m.key)?48:27,.22);else walkers.delete('maria');
 // Jump has no in-air effect.
 if(m?.visible&&o?.visible&&m.y<2&&o.y>3)one('stone002',.36,m.x,s.camera,.95,'land');
 const a=s.archi,b=prior.archi;
 motionAudio?.catUpdate(a,s.camera);
 if(a.catVisible){
  if(!b.catVisible&&!a.catInBag)one('meow',.20,a.k.x,s.camera,1.14,'cat');
  if(a.k.mode==='seated'&&b.k.mode!=='seated'&&Math.random()<.30&&ac.currentTime-quiet>9){quiet=ac.currentTime;one('meow',.11,a.k.x,s.camera,1.17,'cat')}
 }else walkers.delete('cat');
 if(a.phase!==b.phase&&['release','return_remove','return_don','return_enter'].includes(a.phase))one('cloth',.115,m.x,s.camera,1,'bag');
 if(a.catInBag&&!b.catInBag)one('cloth',.08,m.x,s.camera,.92,'bag');
 // Ducks follow the originally authored flock coordinate. Only occasional quiet calls as the flock passes.
 const duckTime=s.ambientTime??s.time,dx=(s.duckWorldX??(680+(duckTime*13)%1420))-.12*s.camera;
 if(duckTime>=nextDuck){nextDuck=duckTime+7.5+Math.random()*5;const p=spatial(dx,s.camera);if(p.atten>.16){one('duck',.11,dx,s.camera,.93+Math.random()*.15,'duck');lastDuck=duckTime}}
 for(const it of active){const p=spatial(it.x,s.camera);it.pan.pan.setTargetAtTime(it.category==='voice'?p.pan*.65:p.pan,ac.currentTime,.08)}
 prior=s;
}
begin.onclick=async()=>{if(unlocking||enabled)return;unlocking=true;begin.textContent='Подготовка звука…';try{await load();motionAudio=await GameMotionAudio.create(ac,master);enabled=true;try{sessionStorage.setItem('archibald-audio-started','1')}catch{}setMaster();loop('waves',.010);loop('wind',.014);loop('birds',.009);startMusic();hud.style.display='flex';start.style.display='none';walkers.clear();prior=null;window.bridgePreview.seek(0);window.bridgePreview.play();}catch(e){begin.textContent='Повторить запуск звука';console.error(e)}finally{unlocking=false}};
setInterval(update,50);
window.bridgeAudioPilot={status:()=>({ready,enabled,muted,loaded:Object.keys(B),history:[...history],voices:[...active].filter(a=>a.category==='voice').length,ambient:ambient.length,motion:motionAudio?.status(),music:music?{gain:music.gain.gain.value,target:music.target,loopSeconds:music.loopSeconds,sourceRms:music.sourceRms,stopping:music.stopping}:null,state:ac?.state,stereo:meters.map(a=>{const v=new Float32Array(a.fftSize);a.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((n,x)=>n+x*x,0)/v.length)})})};
})();
