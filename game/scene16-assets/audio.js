(()=>{'use strict';
let ac,bus,master,motion,started=false,loading=false,muted=false,previous=null,serial=0,lastEvent=-1,stepMark=0,history=[];
const B={},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let panel=document.createElement('div'),button=document.createElement('button'),slider=document.createElement('input');
panel.style.cssText='position:fixed;right:14px;top:48px;display:none;align-items:center;gap:7px;z-index:10001;background:#221a15df;border:1px solid #aa9366;border-radius:8px;padding:5px 8px;color:#ffe9b7;font:13px system-ui';
button.style.cssText='background:#38271c;color:#ffe9b7;border:1px solid #a48b61;border-radius:7px;padding:7px 10px;cursor:pointer';button.textContent='🔊 Включить звук';slider.type='range';slider.min=0;slider.max=100;slider.value=65;slider.title='Громкость звука';slider.style.width='75px';slider.style.display='none';panel.append(button,slider);document.body.append(panel);
function setVolume(){if(master)master.gain.setTargetAtTime(muted||document.hidden||window.ArchibaldMenu?.paused?0:+slider.value/100,ac.currentTime,.075);button.textContent=muted?'🔇 Включить звук':'🔊 Выключить звук'}slider.oninput=setVolume;document.addEventListener('visibilitychange',setVolume);
function log(name,x,amp){history.push({name,x,amp,t:+ac.currentTime.toFixed(3)});if(history.length>450)history.shift()}
function spatial(x,cam){let q=(x-cam-640)/640;return {pan:clamp(q*.32,-.32,.32),amp:Math.pow(clamp(1.13-Math.max(0,Math.abs(q)-.12)*.72,0,1),1.5)}}
function one(name,amp,x,cam,rate=1){let b=B[name];if(!b||ac.state!=='running'||document.hidden||muted)return;let p=spatial(x,cam);if(name==='gateMove')p.amp=Math.max(.68,p.amp);if(p.amp<.018)return;let src=ac.createBufferSource(),gn=ac.createGain(),pan=ac.createStereoPanner();src.buffer=b.buf;src.playbackRate.value=rate;gn.gain.value=amp*p.amp/b.peak;pan.pan.value=p.pan;src.connect(gn).connect(pan).connect(bus);if(name==='ghostChain'&&b.buf.duration>1.5){gn.gain.setTargetAtTime(0,ac.currentTime+1.30,.07);src.start(0,0,1.5)}else src.start();src.onended=()=>{try{src.disconnect();gn.disconnect();pan.disconnect()}catch{}};log(name,x,amp*p.amp)}
function createWetSound(kind){
 let duration=kind==='water'?1.5:kind==='basinTip'?.75:kind==='bubbleUp'?1.0:.18;
 let b=ac.createBuffer(1,Math.floor(ac.sampleRate*duration),ac.sampleRate),d=b.getChannelData(0),smooth=0,seed=771;
 for(let i=0;i<d.length;i++){let t=i/ac.sampleRate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)|0;let r=(seed>>>0)/4294967296*2-1;
 smooth=smooth*.89+r*.11;let wet=(r*.18+smooth*.82),env=Math.min(1,u*22,(1-u)*7);
 if(kind==='water')d[i]=wet*env*(.68+.21*Math.sin(t*35)+.12*Math.sin(t*73));
 if(kind==='basinTip')d[i]=(wet*.7+Math.sin(2*Math.PI*180*t)*Math.exp(-t*18)*.3)*Math.exp(-t*4)*Math.min(1,t*120);
 if(kind==='bubbleUp')d[i]=wet*.38*env+Math.sin(2*Math.PI*(256*t+400*t*t))*.085*env;
 if(kind==='bubblePop')d[i]=(wet*.88+Math.sin(2*Math.PI*(370*t-600*t*t))*.12)*Math.exp(-t*35);
 }
 let peak=.01;for(let v of d)peak=Math.max(peak,Math.abs(v));return {buf:b,peak};
}
function createRattle(){let buf=ac.createBuffer(1,Math.floor(ac.sampleRate*.65),ac.sampleRate),d=buf.getChannelData(0),seed=7342;for(let i=0;i<d.length;i++){let t=i/ac.sampleRate,q=0;for(let [delay,fr] of [[0,690],[.085,1080],[.18,830],[.30,1260],[.42,540]]){let u=t-delay;if(u>=0&&u<.18){seed=(Math.imul(seed,1664525)+1013904223)|0;let noise=(seed>>>0)/4294967296*2-1;q+=Math.exp(-u*28)*(.42*Math.sin(2*Math.PI*fr*u)+.2*Math.sin(2*Math.PI*fr*2.7*u)+.22*noise)}}d[i]=q*.72;}return {buf,peak:Math.max(...d.map(x=>Math.abs(x)),.01)}}
const cues={oak:['oakBell',.25],lion:['lionBell',.25],moon:['moonBell',.25],chain:['ghostChain',.18],key_jingle:['key',.075],warning:['warning',.075],capture:['capture',.21],skeleton:['bone',.13],leverGrip:['leverGrip',.18],leverStrain:['leverStrain',.16],metalStop:['metalStop',.15],gateLift:['gateMove',.35],button:['button',.12],success:['success',.12],door:['door',.14],rearStep:['stone2',.17],basinTip:['basinTip',.24],water:['water',.2],bubbleUp:['bubbleUp',.16],bubblePop:['bubblePop',.22],cloth_grab:['rustle',.12],chuteSlip:['rustle',.16],cloth_land:['hay',.16],cat_jump:['rustle',.06],cat_land:['stone2',.12]};
function sample(){if(!started)return;let s=window.scene16Test?.state();if(!s?.ready)return;setVolume();if(window.ArchibaldMenu?.paused||document.hidden)return;
 if(previous&&s.t<previous.t){motion.stop();previous=null;lastEvent=-1;stepMark=0}
 let p=s.p,m=s.mariaMotion,mode=p.mode||m.state||'idle',state=mode.includes('crouch')?'crouch':mode;
 motion.dungeonUpdate({...p,state,active:true,scene:'dungeon',camX:s.cam,archi:{k:s.k,catVisible:s.catVisible,catInBag:s.catInBag,phase:s.phase,locked:s.phase!=='play'},done:s.done});
 for(let e of s.events){if(e.id<=lastEvent)continue;let c=cues[e.name];if(c)one(c[0],c[1]*(e.amp||1),e.x,s.cam);lastEvent=e.id}
 previous=s;
}
async function initialize(){if(started||loading)return;loading=true;try{ac=new AudioContext();master=ac.createGain();master.gain.value=0;bus=ac.createGain();bus.connect(master);let limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;master.connect(limiter).connect(ac.destination);
 const cv=ac.createConvolver(),sr=ac.sampleRate,ir=ac.createBuffer(2,Math.floor(sr*.55),sr);for(let c=0;c<2;c++)for(let [t,gn] of [[.055,.33],[.11,.22],[.17,.12],[.29,.06]])ir.getChannelData(c)[Math.floor((t+c*.008)*sr)]=gn;cv.buffer=ir;cv.normalize=false;let wet=ac.createGain();wet.gain.value=.18;bus.connect(cv).connect(wet).connect(master);
 await ArchibaldAudio.prime(ac);button.textContent='Подготовка звука...';
 let data={...window.LateSfxData,...window.DungeonSfxData};const needed=new Set([...Object.values(cues).map(x=>x[0]),...Array.from({length:5},(_,i)=>'stone'+i),'key']);needed.delete('bone');
 await Promise.all([...needed].filter(name=>data[name]).map(async name=>{let buf=await ac.decodeAudioData(Uint8Array.from(atob(data[name]),c=>c.charCodeAt(0)).buffer),peak=.01;for(let i=0;i<buf.numberOfChannels;i++)for(let v of buf.getChannelData(i))peak=Math.max(peak,Math.abs(v));B[name]={buf,peak}}));B.bone=createRattle();for(const n of ['basinTip','water','bubbleUp','bubblePop'])B[n]=createWetSound(n);for(const [n,f] of [['oakBell',440],['lionBell',330],['moonBell',587]]){let b=ac.createBuffer(1,Math.floor(ac.sampleRate*1.65),ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++){let t=i/ac.sampleRate;d[i]=Math.exp(-t*3)*(.52*Math.sin(2*Math.PI*f*t)+.21*Math.sin(2*Math.PI*f*2.013*t)+.10*Math.sin(2*Math.PI*f*3.48*t))*Math.min(1,t/.004)}B[n]={buf:b,peak:.8}}motion=await GameMotionAudio.create(ac,bus);started=true;slider.style.display='';setVolume();}catch(e){button.textContent='🔊 Включить звук';console.error(e)}finally{loading=false}}
button.onclick=()=>{if(!started)initialize();else{muted=!muted;setVolume()}};const wait=setInterval(()=>{if(document.querySelector('#scene-loading-art')?.hidden){panel.style.display='flex';clearInterval(wait);initialize()}},50);
setInterval(sample,50);window.Level16Audio={status:()=>({ready:started,context:ac?.state,history:[...history],motion:motion?.status(),loaded:Object.keys(B)}),start:initialize,sample};
})();
