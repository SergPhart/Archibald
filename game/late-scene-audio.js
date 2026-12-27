(()=>{'use strict';
const level=+document.body.dataset.lateAudioScene, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let ac,master,bus,fx,previous,motion,started=false,loading=false,muted=false,serial=0,lastLadder=-1,previousTime=-1;
const B={},loops=new Map(),history=[],button=document.createElement('button'),slider=document.createElement('input'),panel=document.createElement('div');
panel.style.cssText='position:fixed;right:14px;top:48px;display:none;align-items:center;gap:7px;z-index:10001;background:#221a15df;border:1px solid #aa9366;border-radius:8px;padding:5px 8px;color:#ffe9b7;font:13px system-ui';button.textContent='♪ Включить звук';button.style.cssText='background:#38271c;color:#ffe9b7;border:1px solid #a48b61;border-radius:7px;padding:7px 10px;cursor:pointer';slider.type='range';slider.min='0';slider.max='100';slider.value='65';slider.title='Громкость звука';slider.style.width='75px';slider.style.display='none';panel.append(button,slider);document.body.append(panel);
function log(name,extra={}){history.push({name,t:+ac.currentTime.toFixed(3),...extra});if(history.length>450)history.shift()}
function setVolume(){if(master)master.gain.setTargetAtTime(muted||document.hidden||window.ArchibaldMenu?.paused?0:+slider.value/100,ac.currentTime,.075);button.textContent=muted?'♪ Включить звук':'♪ Выключить звук'}
slider.oninput=setVolume;document.addEventListener('visibilitychange',setVolume);
function snapshot(){
 if(level===6){
  const d=window.scene06Debug;if(!d?.ready)return null;let s=d.state,mo=d.motion,a=d.archi.info();
  return {...s,portraits:s.portraits.map(x=>({...x})),p:{x:s.x,y:s.y,ground:s.ground,mode:mo.state,dir:s.face},motion:mo,archi:a,k:a.k,catVisible:a.catVisible,catInBag:a.catInBag,ghosts:(d.layout.ghostRoutes||[]).map(r=>({...d.ghostAt(r,s.t),kind:r.kind})),portraitDefs:d.layout.portraits||[],constants:{EXIT:d.layout.exit,F:d.layout.floor},done:s.phase==='won'};
 }
 const s=window['scene0'+level+'Test']?.state();if(!s?.ready)return null;
 return {...s,motion:s.mariaMotion||s.motion,archi:{k:s.k,catVisible:s.catVisible,catInBag:s.catInBag,phase:s.phase,locked:s.phase!=='play'},portraits:null};
}
function pos(x,cam){if(!Number.isFinite(x))x=cam+640;const q=(x-cam-640)/640;return {pan:clamp(q*.32,-.32,.32),amp:Math.pow(clamp(1.13-Math.max(0,Math.abs(q)-.12)*.72,0,1),1.5)}}
function one(name,amp,x,cam,rate=1){
 const b=B[name];if(!b||document.hidden||muted||ac.state!=='running')return;
 const p=pos(x,cam);if(name==='gateLift')p.amp=Math.max(.68,p.amp);if(p.amp<.018)return;
 const s=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();
 s.buffer=b.buf;s.playbackRate.value=rate;g.gain.value=amp*p.amp/b.peak;pan.pan.value=p.pan;s.connect(g).connect(pan).connect(bus);s.start();
 s.onended=()=>{try{s.disconnect();g.disconnect();pan.disconnect()}catch{}};log(name,{x,peak:+(amp*p.amp).toFixed(3)});
}
function seamless(buf){const sr=buf.sampleRate,cross=Math.min(Math.floor(sr*.16),Math.floor(buf.length/5)),n=buf.length-cross,copy=ac.createBuffer(buf.numberOfChannels,n,sr);for(let c=0;c<buf.numberOfChannels;c++){const a=buf.getChannelData(c),o=copy.getChannelData(c);for(let i=0;i<cross;i++){const t=i/(cross-1);o[i]=a[n+i]*(1-t)+a[i]*t}o.set(a.subarray(cross,n),cross)}return copy}
function loop(id,name,on,amp,x,cam,rate=1){
 const b=B[name];if(!b)return;
 let v=loops.get(id),p=pos(x,cam),target=on?amp*p.amp/b.peak:0;
 if(on&&!v){
  let s=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();
  s.buffer=b.loop||(b.loop=seamless(b.buf));s.loop=true;s.playbackRate.value=rate;g.gain.value=0;s.connect(g).connect(pan).connect(bus);s.start();v={s,g,pan,offSince:0};loops.set(id,v);log(id+':start',{x});
 }
 if(v){v.g.gain.setTargetAtTime(target,ac.currentTime,on?.13:.10);v.pan.pan.setTargetAtTime(p.pan,ac.currentTime,.08);if(on)v.offSince=0;else{if(!v.offSince)v.offSince=ac.currentTime;if(ac.currentTime-v.offSince>.45){try{v.s.stop(ac.currentTime+.08)}catch{}loops.delete(id);log(id+':stop',{x})}}}
}
function normalize(s){
 const p=s.p||{},m=s.motion||{},mode=String(p.mode||m.state||'idle');
 let state=/crouch/.test(mode)||/crouch/.test(m.state||'')?(mode==='crouch_idle'||m.state==='crouch_hold'?'crouch_idle':'crouch'):/run/.test(mode)||/run/.test(m.key||'')?'run':/walk/.test(mode)||/walk/.test(m.key||'')?'walk':mode;
 if(p.onPlatform&&p.mode==='idle')state='idle';
 return {...p,state,active:true,scene:'dungeon',camX:s.cam||0,archi:s.archi,done:s.done};
}
function rise(s,p,key){return !!s[key]&&!p[key]}
function moving(s,p,key){return Number.isFinite(s[key])&&Number.isFinite(p[key])&&Math.abs(s[key]-p[key])>.0001}
function gate(s,p,key,x,cam,id){
 const value=s[key]||0,was=p[key]||0;
 const realGrate=!['bridge','safe_bridge'].includes(id);
 if(realGrate){if(value>0&&was<=0)one('gateLift',.35,x,cam,1.08);else if(value<1&&was>=1)one('gateLift',.27,x,cam,1.12)}
 else loop(id,'gateMove',value>0&&value<.999&&Math.abs(value-was)>.0001,.085,x,cam);
 if(value>=.998&&was<.998)one('metalStop',.15,x,cam)
}
function update(){
 if(!started||!ac)return;
 let s=snapshot();if(!s)return;setVolume();
 if(window.ArchibaldMenu?.paused||document.hidden)return;
 if(previous&&s.t<previous.t){motion.stop();previous=null;for(const [id,v] of loops){try{v.s.stop()}catch{}}loops.clear();lastLadder=-1}
 if(!previous){previous=s;return}
 const p=previous,cam=s.cam||0,x=s.p.x,catX=s.k?.x??x,c=s.constants||{};
 // Every room uses the same Maria/Archie steps, fall-to-stone contact, backpack cloth, and occasional meow.
 motion.dungeonUpdate(normalize(s));
 if(level===5){
  if(s.dishes&&p.dishes){for(let i=0;i<s.dishes.length;i++){const a=s.dishes[i],b=p.dishes[i];if(a.phase==='fall'&&b.phase==='upright')one('glassTouch',.10,a.x,cam,1.05+i*.13);if(a.hit>b.hit)one('glassTouch',a.id==='bottle'?.23:.17,a.x,cam,a.id==='bottle'?.85:1.15+i*.08)}}
  if(s.ringPhase==='pull'&&p.ringPhase!=='pull')one('leverGrip',.13,c.RING?.x??catX,cam);
  loop('ring_chain','ghostChain',s.ringPhase==='pull'&&s.ringPull<.998,.105,c.RING?.x??catX,cam);
  if(s.furnitureLand>p.furnitureLand)motion.catLanding(catX,cam);
  gate(s,p,'gate',c.GATE,cam,'grate');
  if(rise(s,p,'crossed'))one('button',.10,c.GAP_L,cam);
  gate(s,p,'bridge',((c.GAP_L||0)+(c.GAP_R||0))/2,cam,'bridge')
 }
 if(level===6){
  for(let i=0;i<s.ghosts.length;i++){
   const q=s.ghosts[i],listener=s.archi?.active==='cat'?catX:x,near=Math.pow(clamp(1-Math.abs(q.x-listener)/650,0,1),1.4),vis=clamp(q.alpha/.74,0,1),gain=near*vis;
   if(q.kind==='prisoner'){
    loop('prisoner_chain_'+i,'ghostChain',gain>.005,.095*gain,q.x,cam);
    loop('prisoner_ball_'+i,'ballDrag',gain>.005,.105*gain,q.x,cam);
   }else loop('ghost_wind_'+i,'ghostWind',gain>.005,.045*gain,q.x,cam)
  }
  for(let i=0;i<s.portraits.length;i++){const a=s.portraits[i],b=p.portraits[i],where=s.portraitDefs[i]?.x;
   if(a.triggered>b.triggered)one('portraitCreak',.10,where,cam);
   if(a.mode==='swing'&&b.mode!=='swing')one('portraitSwing',.20,where,cam);
  }
  if(s.failures>p.failures)one('capture',.20,x,cam);
  if(s.checkpointId!==p.checkpointId)one('success',.07,s.checkpoint,cam);
 }
 if(level===7){
  if(rise(s,p,'button'))one('button',.16,c.BUTTON,cam);
  gate(s,p,'gate',c.GATE,cam,'grate');
  if(s.beam?.phase!==p.beam?.phase){
   if(s.beam?.phase==='warn')one('warning',.075,c.BEAM,cam);
   if(['sweep','return'].includes(s.beam?.phase))one('beamSweep',.09,c.BEAM,cam);
  }
  if(s.pendulum&&p.pendulum&&Math.sign(s.pendulum.angle)!==Math.sign(p.pendulum.angle))one('pendulum',.11,c.PEND_X,cam);
  loop('moving_platform','gateMove',true,.035,s.platformX,cam);
  if(s.p.mode==='climb'){let half=Math.floor(s.p.age*24/13.5);if(half!==lastLadder){lastLadder=half;one('ladder',.11,c.LADDER,cam)}}else lastLadder=-1;
  if(s.hits>p.hits)one('capture',.20,x,cam);
  if(s.checkpoint?.label!==p.checkpoint?.label)one('success',.07,s.checkpoint.x,cam);
  gate(s,p,'bypass',(c.PIT_L+c.PIT_R)/2,cam,'safe_bridge');
 }
 if(level===8){
  if(s.turns>p.turns)one('mirrorTurn',.15,x,cam);
  if(rise(s,p,'switch'))one('button',.16,c.SWITCH,cam);
  gate(s,p,'gate',c.GATE,cam,'shield');
  if(rise(s,p,'receiver'))one('crystal',.18,x,cam);
  gate(s,p,'exitOpen',c.EXIT,cam,'mirror_exit');
 }
 if(level===9){
  loop('wheel','wheel',s.wheelRunning,.115,c.WHEEL,cam);
  if(s.wheel==='in'&&p.wheel==='enter'||s.wheel==='out'&&p.wheel==='exit')one('ladder',.085,c.WHEEL,cam);
  if(s.charge>=.87&&p.charge<.87)one('success',.115,c.LEVER,cam);
  if(rise(s,p,'leverContact'))one('leverGrip',.18,c.LEVER,cam);
  loop('lever_pull','leverStrain',s.phase==='lever_pull'&&!s.locked,.12,c.LEVER,cam);
  if(rise(s,p,'locked'))one('metalStop',.22,c.LEVER,cam);
  gate(s,p,'exitOpen',c.EXIT,cam,'counterweight_exit');
 }
 if((s.phase==='exit'&&p.phase!=='exit')||(level===6&&s.phase==='won'&&p.phase!=='won'))one('door',.12,c.EXIT||x,cam);
 if(s.done&&!p.done&&level===9)one('success',.17,x,cam);
 previous=s;
}
async function initialize(){
 if(started||loading)return;loading=true;
 try{
  if(!ac){ac=new AudioContext();master=ac.createGain();master.gain.value=0;bus=ac.createGain();bus.connect(master);const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=5;master.connect(limiter).connect(ac.destination);
   const cv=ac.createConvolver(),sr=ac.sampleRate,ir=ac.createBuffer(2,Math.floor(sr*.5),sr);for(let c=0;c<2;c++)for(const [t,g] of [[.055,.33],[.11,.22],[.17,.12]])ir.getChannelData(c)[Math.floor((t+c*.008)*sr)]=g;cv.buffer=ir;cv.normalize=false;const wet=ac.createGain();wet.gain.value=.18;bus.connect(cv).connect(wet).connect(master);}
  await ArchibaldAudio.prime(ac);
  button.textContent='Подготовка звука…';
  await Promise.all(Object.entries(window.LateSfxData).map(async([name,b64])=>{const b=await ac.decodeAudioData(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer);let peak=0;for(let i=0;i<b.numberOfChannels;i++)for(let v of b.getChannelData(i))peak=Math.max(peak,Math.abs(v));B[name]={buf:b,peak:Math.max(.05,peak)}}));
  motion=await GameMotionAudio.create(ac,bus);started=true;slider.style.display='';setVolume();log('audio_ready',{level});
 }catch(e){button.textContent='♪ Повторить звук';console.error(e)}finally{loading=false}
}
button.onclick=()=>{if(!started)initialize();else{muted=!muted;setVolume()}};
const wait=setInterval(()=>{if(document.querySelector('#scene-loading-art')?.hidden){panel.style.display='flex';clearInterval(wait);initialize()}},50);
setInterval(update,50);
window.LateAudio={status:()=>({ready:started,context:ac?.state,level,loaded:Object.keys(B),history:[...history],motion:motion?.status(),loops:[...loops.keys()]}),start:initialize,sample:()=>{const q=snapshot();if(!previous||q&&q.t-previous.t>=.035)update()}};
})();
