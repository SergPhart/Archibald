(()=>{'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
async function create(ac,output){
 const B={},events=[],data=window.DungeonSfxData||{};
 await Promise.all(Object.entries(data).map(async([name,b64])=>{
  const buf=await ac.decodeAudioData(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer);
  let peak=0,energy=0;for(let c=0;c<buf.numberOfChannels;c++){let a=buf.getChannelData(c);for(let i=0;i<a.length;i++){peak=Math.max(peak,Math.abs(a[i]));energy+=a[i]*a[i]/buf.sampleRate/buf.numberOfChannels}}
  B[name]={buf,peak:Math.max(.001,peak),energy};
 }));
 let cat=null,catSerial=0,prior=null,dist=0,stepSerial=0,lastStep=-100,crate=null,lastCrateMove=0,lastDrip=0,recoveryDust=false,recoveryRustle=false;
 const stoneEnergy=Array.from({length:5},(_,i)=>B['stone'+i].energy/B['stone'+i].peak**2).reduce((a,b)=>a+b,0)/5;
 const catBudget=stoneEnergy*.20**2*3.6*.49; // target 70% of Maria's RMS at normal walking cadence
 function log(name,detail={}){events.push({name,t:+ac.currentTime.toFixed(3),...detail});if(events.length>600)events.shift()}
 function spatial(x,cam){let pos=(x-cam-640)/640;return {pan:clamp(pos*.30,-.3,.3),amp:Math.pow(clamp(1.13-Math.max(0,Math.abs(pos)-.12)*.72,0,1),1.5)}}
 function play(name,level,x,cam,rate=1,energyGain=null){
  const b=B[name];if(!b||document.hidden||ac.state!=='running')return null;
  let p=spatial(x,cam);if(name.startsWith('cat'))p.amp=Math.max(.85,p.amp);if(p.amp<.015)return null;
  let s=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();
  s.buffer=b.buf;s.playbackRate.value=rate;g.gain.value=(energyGain??level/b.peak)*p.amp;pan.pan.value=p.pan;s.connect(g).connect(pan).connect(output);
  s.onended=()=>{try{s.disconnect();g.disconnect();pan.disconnect()}catch{}};s.start();log(name,{peak:g.gain.value*b.peak,rate});return s;
 }
 function catUpdate(a,cam){
  let k=a?.k;if(!a?.catVisible||a.catInBag||!k||!['walk','run'].includes(k.mode)){cat=null;return}
  let walk=k.mode==='walk',travel=k.gaitTravel||0,interval=walk?32:78.4,period=walk?32/116:78.4/300;
  if(!cat||cat.mode!==k.mode||travel+1<cat.travel||Math.abs(k.x-cat.x)>50){cat={mode:k.mode,x:k.x,travel,mark:Math.floor(travel/interval),first:true};return}
  const moved=travel-cat.travel>.15;let mark=Math.floor(travel/interval);
  if(moved&&((cat.first&&travel>=Math.min(8,interval*.20))||mark>cat.mark)){
   cat.first=false;const name=(walk?'catwalk':'catrun')+(catSerial++%4),b=B[name];
   // Equal time-averaged energy for both gaits, with an absolute peak cap below Maria.
   const gain=Math.min(.13/b.peak,Math.max((walk?.085:.070)/b.peak,Math.sqrt(catBudget*period/Math.max(1e-8,b.energy))));
   play(name,0,k.x,cam,1,gain);
  }
  cat.x=k.x;cat.travel=travel;cat.mark=mark;
 }
 function stopCrate(){
  if(!crate)return;let q=crate;crate=null;q.g.gain.setTargetAtTime(0,ac.currentTime,.065);try{q.s.stop(ac.currentTime+.25)}catch{}
 }
 function startCrate(x,cam){
  const b=B.crate,s=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();
  const src=b.buf,cross=Math.floor(src.sampleRate*.10),n=src.length-cross,buf=ac.createBuffer(1,n,src.sampleRate);
  const a=src.getChannelData(0),v=buf.getChannelData(0);for(let i=0;i<cross;i++){let t=i/(cross-1);v[i]=a[n+i]*(1-t)+a[i]*t}v.set(a.subarray(cross,n),cross);
  s.buffer=buf;s.loop=true;g.gain.value=0;let p=spatial(x,cam);pan.pan.value=p.pan;s.connect(g).connect(pan).connect(output);s.start();g.gain.setTargetAtTime(.11/b.peak*p.amp,ac.currentTime,.10);crate={s,g,pan};log('crate_start');
 }
 function dungeonUpdate(d){
  if(!d?.active||d.scene!=='dungeon'||d.done){stopCrate();cat=null;prior=null;return}
  let p=prior,cam=d.camX??0;catUpdate(d.archi,cam);
  if(!p){prior={...d,ledge:d.ledge?{...d.ledge}:null};lastDrip=ac.currentTime+8;return}
  const m=d.state,old=p.state,dx=Math.abs(d.x-p.x),age=d.age;
  if(m==='recovery'){
   if(!recoveryRustle&&age>=.18){recoveryRustle=true;play('rustle',.095,d.x,cam)}
   if(!recoveryDust&&age>=.70){recoveryDust=true;play('dust',.075,d.x,cam)}
  }
  const moving=d.ground&&dx>.08&&dx<55&&['walk','run','stairs','crouch'].includes(m)&&!d.archi?.locked;
  if(moving){
   if(old!==m)dist=0;dist+=dx;
   const limit=m==='run'?47:m==='crouch'?25:m==='stairs'?(d.stairPose?.gait==='run'?44:22):29;
   if(dist>=limit&&ac.currentTime-lastStep>.14){
    dist=0;lastStep=ac.currentTime;let name='stone'+stepSerial++%5;
    play(name,m==='crouch'?.115:.20,d.x,cam,.96+(stepSerial%3)*.035);if(m==='crouch')play('crouchcloth',.035,d.x,cam);
   }
  }else dist=0;
  // No sound in the air; the impact follows the actual landing contact. Ledge grabs are separate.
  if(d.ground&&!p.ground&&!['grab','pullup','climb_turn','recovery'].includes(m)&&!['grab','pullup','climb_turn'].includes(old)){play('stone'+(stepSerial++%5),.34,d.x,cam,.95);log('landing_step')}
  if(m==='grab'&&old!=='grab')play('grip',.105,d.x,cam);
  if(m==='pullup'){
   if(old!=='pullup')play('pull',.10,d.x,cam);
   const clip=d.clipInfo?.grab_pullup_R_v3_fast||d.clipInfo?.grab_pullup_R,phase=clip?.phases?.knee;const knee=(phase?.start??phase?.lo??20)/(clip?.fps||30);
   if((p.ledge?.anim||0)<knee&&(d.ledge?.anim||0)>=knee)play('knee',.13,d.x,cam);
  }
  if(!p.hasKey&&d.hasKey)play('key',.26,d.x,cam);
  const pushed=Math.abs(d.crateX-p.crateX)>.10&&m==='push';
  if(pushed){lastCrateMove=ac.currentTime;if(!crate)startCrate(d.crateX,cam);else{let q=spatial(d.crateX,cam);crate.pan.pan.setTargetAtTime(q.pan,ac.currentTime,.06)}}else if(crate&&(m!=='push'||ac.currentTime-lastCrateMove>.14)){stopCrate();play('crateStop',.06,d.crateX,cam)}
  if(m==='unlock'){
   let clip=d.clipInfo?.opening_door_back,sec=clip?clip.frames/clip.fps:1.6;
   const clickAt=Math.max(.12,sec-.50);
   if(old!=='unlock')play('lock_insert',.10,d.doorX,cam);
   if((old!=='unlock'?0:p.age)<clickAt&&d.age>=clickAt)play('lock',.30,d.doorX,cam,1.35);
  }
  if(d.unlocked&&!p.unlocked){if(old==='unlock'&&p.age<Math.max(.12,(d.clipInfo?.opening_door_back?.frames||24)/(d.clipInfo?.opening_door_back?.fps||15)-.50))play('lock',.30,d.doorX,cam,1.35);play('door',.14,d.doorX,cam);}
  if(d.archi?.catVisible&&!p.archi?.catVisible&&!d.archi.catInBag)play('meow',.13,d.archi.k.x,cam,1.1);
  if(d.archi?.phase!==p.archi?.phase&&['release','return_remove','return_don','return_enter'].includes(d.archi?.phase))play('bag',.08,d.x,cam);
  if(ac.currentTime>=lastDrip){lastDrip=ac.currentTime+13+Math.random()*9;play('drip',.014,cam+640,cam)}
  prior={...d,ledge:d.ledge?{...d.ledge}:null};
 }
 return {catUpdate,catLanding:(x,cam)=>play('catwalk'+(catSerial++%4),.11,x,cam,.92),dungeonUpdate,stop:()=>{stopCrate();cat=null;prior=null},status:()=>({loaded:Object.keys(B),events:[...events],catBudget,crate:!!crate})};
}
window.GameMotionAudio={create};
})();
