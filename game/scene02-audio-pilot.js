(()=>{'use strict';
const data={...window.BridgeAudioData,...window.Scene02AudioData}, B={}, poses=new Map(), prevPoses=new Map(), people=new Map(), events=[], active=new Set();let ac,master,bus,reverbGain,meters=[],hall=null,ready=false,enabled=false,loading=false,muted=false,prior=null,clockNow=0,pointCount=0,nextPoint=0,qaId=0,qaPrev=-1,lastShot=-1,lastGrandpa=-100,lastCouple=-100,coupleCycle=-1,swordPlayed=false,switchPlayed=false,fallPlayed=false,landPlayed=false,dungeonStarted=false,air=null,dungeonMusic=null,motionAudio=null;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hud=document.createElement('div');hud.id='hall-audio-panel';hud.innerHTML='<button>🔊 Звук</button><input type="range" min="0" max="100" value="65" title="Громкость звука" aria-label="Громкость">';
const gate=document.createElement('div');gate.id='hall-audio-gate';gate.innerHTML='<div><b>Большой зал замка</b><span>Пробная озвучка сцены 02</span><button>▶ Продолжить со звуком</button><small>Нажми один раз, чтобы разрешить звук.</small></div>';
const css=document.createElement('style');css.textContent='#hall-audio-panel{position:fixed;right:18px;top:18px;display:none;align-items:center;gap:8px;z-index:10001;padding:6px 9px;background:#241b13dd;border:1px solid #bba06c7a;border-radius:10px;font:12px system-ui;color:#ffe8b7}#hall-audio-panel input{width:85px;accent-color:#e4bd7d}#hall-audio-panel button,#hall-audio-gate button{color:#ffe8b7;background:#3a261c;border:1px solid #a68b60;border-radius:8px;padding:8px 11px;font:inherit;cursor:pointer}#hall-audio-gate{display:none;position:fixed;inset:0;z-index:10002;place-items:center;background:#100e0b55;font:16px system-ui;color:#ffe8b7}#hall-audio-gate>div{display:grid;gap:13px;text-align:center;padding:26px 34px;border:1px solid #bd985a;background:#20170deb;box-shadow:0 10px 50px #000b;border-radius:16px}#hall-audio-gate b{font:26px Georgia}#hall-audio-gate small{font-size:12px;color:#dacfb8}#hall-audio-gate button{padding:12px;font-size:17px}';document.head.append(css);document.body.append(hud,gate);
const volume=hud.querySelector('input'),toggle=hud.querySelector('button'),begin=gate.querySelector('button');
function log(type,name,extra={}){events.push({type,name,t:+clockNow.toFixed(3),...extra});if(events.length>1500)events.shift()}
function setMaster(){if(master)master.gain.setTargetAtTime(muted||document.hidden?0:+volume.value/100,ac.currentTime,.07);toggle.textContent=muted?'🔇 Звук':'🔊 Звук'}
toggle.onclick=()=>{muted=!muted;setMaster()};volume.oninput=setMaster;document.addEventListener('visibilitychange',setMaster);
function decodeBytes(str){return Uint8Array.from(atob(str),ch=>ch.charCodeAt(0)).buffer}
function cropFall(buf){
 const n=buf.length,sr=buf.sampleRate,block=Math.floor(sr*.025),d=buf.getChannelData(0),env=[];let peak=0;for(let i=0;i<n;i+=block){let r=0;for(let j=i;j<Math.min(n,i+block);j++)r+=d[j]*d[j];r=Math.sqrt(r/block);env.push(r);peak=Math.max(peak,r)}
 let a=env.findIndex((v,i)=>v>Math.max(.012,peak*.15)&&env[i+1]>peak*.09);if(a<0)a=0;let start=Math.max(0,(a-2)*block),end=Math.min(n,start+Math.floor(sr*2.35));
 for(let k=a+22;k<Math.min(env.length-5,Math.floor(end/block));k++){if(env.slice(k,k+5).every(v=>v<peak*.045)){end=k*block;break}}
 const size=end-start, out=ac.createBuffer(buf.numberOfChannels,size,sr);for(let c=0;c<buf.numberOfChannels;c++){const src=buf.getChannelData(c),dst=out.getChannelData(c);for(let i=0;i<size;i++){const f=Math.min(1,i/(sr*.035),(size-1-i)/(sr*.20));dst[i]=src[start+i]*Math.max(0,f)}}return out;
}
async function load(){
 ac=new (window.AudioContext||window.webkitAudioContext)();await ArchibaldAudio.prime(ac);master=ac.createGain();master.gain.value=0;bus=ac.createGain();const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.008;limiter.release.value=.15;bus.connect(master);master.connect(limiter).connect(ac.destination);
 const cv=ac.createConvolver(),sr=ac.sampleRate,n=Math.floor(sr*.7),ir=ac.createBuffer(2,n,sr);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let rand=ch+44;for(let i=0;i<n;i++){rand=(rand*16807)%2147483647;const t=i/sr;if(t>.032)d[i]=.018*(rand/2147483647*2-1)*Math.exp(-t*9.5)}for(const [t,g] of [[.046,.39],[.087,.25],[.139,.17],[.193,.1]])d[Math.floor((t+ch*.007)*sr)]+=g}
 cv.buffer=ir;cv.normalize=false;reverbGain=ac.createGain();reverbGain.gain.value=.18;bus.connect(cv).connect(reverbGain).connect(master);const split=ac.createChannelSplitter(2);limiter.connect(split);meters=[0,1].map(i=>{const a=ac.createAnalyser();a.fftSize=2048;split.connect(a,i);return a});
 await window.DungeonMusic.prepare(ac);
 const used=Object.keys(data).filter(k=>!['bridge_music','birds','waves','wind','duck','voice_selfie','voice_umbrella'].includes(k));
 await Promise.all(used.map(async k=>{try{let buf=await ac.decodeAudioData(decodeBytes(data[k]));if(k==='fallvoice')buf=cropFall(buf);let peak=0,rms=0,n=0;for(let c=0;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);for(let i=0;i<d.length;i+=3){peak=Math.max(peak,Math.abs(d[i]));rms+=d[i]*d[i];n++}}B[k]={buf,peak:Math.max(.05,peak),rms:Math.sqrt(rms/n)}}catch(e){console.warn('Hall audio '+k,e)}}));
}
function spatial(x,cam){const p=(x-cam-640)/640;return {pan:clamp(p*.30,-.30,.30),gain:Math.pow(clamp(1.13-Math.max(0,Math.abs(p)-.12)*.72,0,1),1.5)}}
function one(name,amp,x,cam,rate=1,category='fx',limit=0,filter=0){
 if(!enabled||ac.state!=='running'||muted||document.hidden||!B[name])return null;const p=spatial(x,cam);if(p.gain<.02)return null;const b=B[name],src=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();src.buffer=b.buf;src.playbackRate.value=rate;g.gain.value=amp*p.gain/b.peak;pan.pan.value=category==='voice'?p.pan*.65:p.pan;let output=src;if(filter){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=filter;src.connect(f);output=f}output.connect(g).connect(pan).connect(bus);
 const item={src,g,pan,x,amp:amp/b.peak,category};active.add(item);src.onended=()=>{active.delete(item);src.disconnect();g.disconnect();pan.disconnect()};src.start();
 if(limit&&b.buf.duration/rate>limit){g.gain.setValueAtTime(g.gain.value,ac.currentTime+Math.max(0,limit-.10));g.gain.linearRampToValueAtTime(0,ac.currentTime+limit);src.stop(ac.currentTime+limit)}log(category,name);return item;
}
function stopGroups(...groups){for(const i of active){if(groups.length&&!groups.includes(i.category))continue;try{i.g.gain.cancelScheduledValues(ac.currentTime);i.g.gain.setTargetAtTime(0,ac.currentTime,.025);i.src.stop(ac.currentTime+.12)}catch{}}}
function talking(){return [...active].some(i=>i.category==='voice')}
function sideTalking(){return [...active].some(i=>i.category==='aside')}
function voice(name,x,cam,rate,max){stopGroups('voice','aside');return one('voice_'+name,.24,x,cam,rate,'voice',max)}
function startHall(){if(!B.hall)return;const b=B.hall,src=ac.createBufferSource(),g=ac.createGain();let stereo=b.buf;if(stereo.numberOfChannels===1){const m=stereo.getChannelData(0),n=m.length;stereo=ac.createBuffer(2,n,b.buf.sampleRate);const l=stereo.getChannelData(0),r=stereo.getChannelData(1),off=Math.floor(stereo.sampleRate*.021);for(let i=0;i<n;i++){const a=m[i],v=m[(i+n-off)%n];l[i]=.87*a+.13*v;r[i]=.72*a+.28*v}}src.buffer=stereo;src.loop=true;g.gain.value=Math.min(.55,.017/Math.max(b.rms,.018));src.connect(g).connect(bus);src.start();hall={src,g};log('ambience','hall')}
function npc(id,k,x,f,n,loop,photoToken,coupleBeat,coupleToken,flip){poses.set(id,{id,k,x,f,n,loop,photoToken,coupleBeat,coupleToken,flip})}
function crossed(p,o,target){if(!o||p.k!==o.k)return p.f>=target&&p.f<=target+1;if(!p.n)return false;const delta=p.loop?(p.f-o.f+p.n)%p.n:p.f-o.f;if(delta<1||delta>4)return false;const ahead=p.loop?(target-o.f+p.n)%p.n:target-o.f;return ahead>0&&ahead<=delta}
function foot(id,p,o,cam,vol=.09){if(!p||!o||!p.n||p.k!==o.k||Math.abs(p.x-o.x)<.12||Math.abs(p.x-o.x)>80)return;const f=p.f,n=p.n;if(!crossed(p,o,0)&&!crossed(p,o,Math.floor(n/2)))return;const old=people.get(id)||{last:-100,i:0};if(ac.currentTime-old.last<(id==='maria'?.23:.32))return;old.last=ac.currentTime;const i=old.i++;people.set(id,old);one('stone00'+i%5,vol*(talking()&&id!=='maria'?.42:1),p.x,cam,.95+(i%3)*.035,'step');if(id==='grandpa'&&i%2===0)one('cane',.062,p.x,cam,1,'cane')}
function update(){
 const d=window.scene02Debug,s=d?.state;if(!s||!document.querySelector('#scene-loading-art')?.hidden)return;
 if(!ready){ready=true;begin.click();return}if(!enabled)return;
 clockNow=s.t;const a=d.archi.info(),m=d.player.m,cam=s.cam,du=s.phase==='done'?window.dungeonTest?.state():null;
 if(!prior){prior={t:s.t,phase:s.phase,y:s.y,a,angle:d.swordAngle(),m:{x:s.x,k:m.key,f:m.fr-1}};return}
 // The existing cinematic runs inside this same document; audio remains continuous across the fall.
 if(s.phase==='done'&&du?.active){
   if(!dungeonStarted){dungeonStarted=true;stopGroups('voice','aside');if(hall)hall.g.gain.setTargetAtTime(0,ac.currentTime,.32);log('transition','shaft')}
   clockNow=s.t+du.fallTime;
   if(du.scene==='fall'&&du.fallTime>=.02&&!air)air=one('fall_air',.15,640,0,1,'fall',4.3);
   if(!landPlayed&&du.fallVisual?.impactAge>=0){landPlayed=true;stopGroups('fall','scream');one('hay_land',.30,640,0,1,'impact');log('sync','hay_contact',{fallTime:du.fallTime});dungeonMusic=window.DungeonMusic.start(ac,master);log('music','dungeon_music',{fallTime:du.fallTime})}
   motionAudio?.dungeonUpdate(du);
   if(du.done&&dungeonMusic)dungeonMusic.stop();
   return;
 }
 if(s.t-prior.t>.4||s.t<prior.t){prevPoses.clear();people.clear();qaPrev=-1;prior={t:s.t,phase:s.phase,y:s.y,a,angle:d.swordAngle(),m:{x:s.x,k:m.key,f:m.fr-1}};return}
 if(s.phase==='play'){
   const q=s.qaStart===null?-1:s.t-s.qaStart;
   if(q>=0){
    if(qaId!==s.qaCount){qaId=s.qaCount;qaPrev=-1;stopGroups('voice','aside');log('qa','hand_up',{cycle:qaId})}
    if(qaPrev<2&&q>=2){const p=poses.get('student');if(p)voice('student',p.x,cam,1.19,2.7);log('qa','question',{cycle:qaId})}
    if(qaPrev<5&&q>=5){const p=poses.get('inga');if(p)voice('inga_answer',p.x,cam,1.04,2.18);log('qa','answer',{cycle:qaId})}
    if(qaPrev<7.38&&q>=7.38){const p=poses.get('inga');if(p)voice('hall_answer2',p.x,cam,1.18,1.56)}
    if(qaPrev<9&&q>=9){const p=poses.get('student');if(p)one('page',.045,p.x,cam,1.1,'write')}
    qaPrev=q;
   }else{
    qaPrev=-1;const p=poses.get('inga'),o=prevPoses.get('inga');
    if(p?.k==='inga_pointer_idle'&&crossed(p,o,5)&&s.t>=nextPoint&&!talking()){
      const cp=poses.get('couple'),gp=poses.get('grandpa');
      const asideSoon=sideTalking()||(cp?.k==='pidle'&&cp.coupleBeat!=null&&cp.coupleBeat>=0&&cp.coupleBeat<=41&&s.t-lastCouple>12)||(gp?.k==='grandpa_idle'&&gp.f>=3&&gp.f<=7&&s.t-lastGrandpa>15&&pointCount%4===0);
      if(!asideSoon){
       const choices=['hall_point4','hall_point2','hall_point5','hall_point1','hall_point6','hall_point3','hall_point7'];
       const name=choices[pointCount%choices.length];const length=B['voice_'+name]?.buf.duration||1.9;
       voice(name,p.x,cam,Math.max(1.0,length/2.08),2.10);pointCount++;nextPoint=s.t+1.9;log('sync','pointer',{frame:p.f,cycle:pointCount})
      }
    }
    const couple=poses.get('couple'),cp=prevPoses.get('couple');
    // The pair talks only while the girl actually faces/places her hand on her partner.
    // Beat 24 is her look toward him; beat 36 is the gentle return from the shoulder contact.
    const prevBeat=cp?.coupleToken===couple?.coupleToken?cp?.coupleBeat:null;
    const beat=couple?.coupleBeat;
    const atBeat=(target)=>couple?.k==='pidle'&&beat!=null&&beat>=target&&beat<=target+2&&(prevBeat==null||prevBeat<target);
    if(atBeat(24)&&!talking()&&!sideTalking()&&s.t-lastCouple>12){
      if(one('voice_pair',.075,couple.x,cam,1.27,'aside',.82,1800)){lastCouple=s.t;coupleCycle=couple.coupleToken;log('sync','couple_whisper',{frame:couple.f,beat,token:couple.coupleToken})}}
    if(atBeat(36)&&coupleCycle===couple.coupleToken&&!talking()&&!sideTalking()){
      if(one('giggle',.09,couple.x,cam,1,'aside',1.0))log('sync','couple_giggle',{frame:couple.f,beat,token:couple.coupleToken});coupleCycle=-1}
    const gr=poses.get('grandpa'),gp=prevPoses.get('grandpa');if(gr?.k==='grandpa_idle'&&crossed(gr,gp,7)&&!talking()&&!sideTalking()&&s.t-lastGrandpa>15){lastGrandpa=s.t;if(one('voice_grandpa',.075,gr.x,cam,.72,'aside',.82,2400))log('sync','grandpa_grunt',{frame:gr.f})}
   }
   for(const [id,p] of poses)if(/walk$/.test(p.k))foot(id,p,prevPoses.get(id),cam);
   const selfie=poses.get('selfie'),sf=prevPoses.get('selfie');const snapFrame=selfie?.k==='selfie_idle_photo2'?4:8;if(selfie?.photoToken!=null&&selfie.photoToken!==lastShot&&selfie.f>=snapFrame&&selfie.f<=snapFrame+2&&(!sf||sf.photoToken!==selfie.photoToken||sf.f<snapFrame)){lastShot=selfie.photoToken;if(one('camera',.115,selfie.x,cam,1,'camera'))log('sync','selfie_shutter',{frame:selfie.f,clip:selfie.k,shot:selfie.photoToken,qa:qaId})}
   const mf={x:s.x,k:m.key,f:m.fr-1,n:window.MariaBridgeMotion?.meta?.[m.key]?.n||0,loop:true},mp={...prior.m,n:mf.n,loop:true};
   if(!a.locked&&s.y>563&&prior.y>563&&/walk|run/.test(m.key))foot('maria',mf,mp,cam,.20);
   // No artificial jumping sound while airborne.
   if(s.y>=564&&prior.y<561)one('stone002',.34,s.x,cam,.95,'land');
   motionAudio?.catUpdate(a,cam);
   if(a.catVisible){
   if(!prior.a.catVisible&&!a.catInBag)one('meow',.19,a.k.x,cam,1.14,'cat')}
   if(a.phase!==prior.a.phase&&['release','return_remove','return_don','return_enter'].includes(a.phase))one('cloth',.10,s.x,cam,1,'bag');
 }
 const angle=d.swordAngle();
 if(s.phase==='touch'&&!swordPlayed&&angle>.002){swordPlayed=true;one('sword',.20,1853,cam,1,'mechanism');log('sync','sword_turn',{angle})}
 if(s.phase==='touch'&&!switchPlayed&&angle>.044){switchPlayed=true;one('latch',.19,1853,cam,1,'mechanism');one('switch',.13,1853,cam,1,'mechanism');log('sync','latch_click',{angle})}
 if(s.phase==='fall'&&!fallPlayed){fallPlayed=true;stopGroups('voice','aside');one('hatch',.28,1823,cam,1,'mechanism');one('fallvoice',.24,1823,cam,1.04,'scream',2.2);log('sync','hatch_and_fall',{act:s.act})}
 for(const it of active){const p=spatial(it.x,cam);it.pan.pan.setTargetAtTime(it.category==='voice'?p.pan*.65:p.pan,ac.currentTime,.08)}
 for(const [id,p] of poses)prevPoses.set(id,{...p});
 prior={t:s.t,phase:s.phase,y:s.y,a,angle,m:{x:s.x,k:m.key,f:m.fr-1}};
}
begin.onclick=async()=>{if(loading||enabled)return;loading=true;begin.textContent='Подготовка звука…';try{await load();motionAudio=await GameMotionAudio.create(ac,bus);enabled=true;setMaster();startHall();hud.style.display='flex';gate.style.display='none'}catch(e){begin.textContent='Повторить запуск звука';console.error(e)}finally{loading=false}};
setInterval(update,50);
window.Scene02Audio={npc,paused:()=>!enabled,status:()=>({ready,enabled,loaded:Object.keys(B),fallVoiceDuration:B.fallvoice?.buf.duration,dungeonMusic:dungeonMusic?.status()||null,motion:motionAudio?.status(),events:[...events],pointCount,echo:reverbGain?.gain.value,stereo:meters.map(a=>{const v=new Float32Array(a.fftSize);a.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((n,x)=>n+x*x,0)/v.length)}),poses:Object.fromEntries(poses)})};
})();
