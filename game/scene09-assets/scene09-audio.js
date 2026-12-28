(() => {
"use strict";
const W=1287,H=724,F=570,WORLD=2600,WHEEL=715,LEVER=1440,PIVOT_Y=485,SHAFT_L=1840,SHAFT_R=2140,EXIT=2380;
const WHEEL_SC=.42,WHEEL_X=220,WHEEL_Y=214,WHEEL_F=F-44,WHEEL_CY=F-113.4,ENTRY=WHEEL-72,ARM_SC=.21,ARM_PX=994,ARM_PY=86,GRIP_X=100,GRIP_Y=86,ANGLE_UP=Math.PI/6,ANGLE_DOWN=Math.PI/60;
const cv=document.querySelector('#cv'),g=cv.getContext('2d'),by=id=>document.getElementById(id),keys=new Set();
cv.width=W*2;cv.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const art={},maria={},cat={},bags={},leverClips={};
const motion=new MariaTerrainMotion.Controller(145);let motionPhase="",motionActor="",motionStanding=false;
const bagCue=new ArchiBagReturn.Cue();
const p={x:170,y:F,dir:1,mode:'idle',age:0,ground:true,vy:0};const k={x:170,y:F,dir:1,mode:'seated',age:0,still:0};
let s={ready:false,t:0,cam:0,phase:'play',phaseT:0,active:'maria',catInBag:true,catVisible:false,released:false,standAge:-1,reunited:false,returnCount:0,wheel:'out',wheelAge:0,wheelRunning:false,wheelAngle:0,wheelRunTime:0,charge:0,peakCharge:0,leverAngle:ANGLE_UP,locked:false,leverAttempts:0,leverContact:false,platformY:F+114,crossedPlatform:false,exitOpen:0,done:false,msg:'',until:0};
let last=0,interact=false,swap=false,jump=false,bagEdge=false,sniff=false;
const load=url=>new Promise((res,rej)=>{let i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error(url));i.src=url});
function say(m,t=2.7){s.msg=m;s.until=s.t+t}
function state(a,v){if(a.mode!==v){a.mode=v;a.age=0}}
function phase(n){s.phase=n;s.phaseT=0}
function movement(){return MariaTerrainMotion.axis(keys)}
const run=()=>keys.has('shift');
function grip(){let dx=(GRIP_X-ARM_PX)*ARM_SC,dy=(GRIP_Y-ARM_PY)*ARM_SC,c=Math.cos(s.leverAngle),n=Math.sin(s.leverAngle);return {x:LEVER+c*dx-n*dy,y:PIVOT_Y+n*dx+c*dy}}
function idx(A,t,once=false){let v=Math.floor(Math.max(0,t)*A.fps);return once?Math.min(v,A.frames.length-1):v%A.frames.length}
function draw(A,r,x,y,w,h,flip=false,alpha=1){g.save();g.globalAlpha=alpha;if(flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(A.im,r.x,r.y,r.w,r.h,0,0,w,h)}else g.drawImage(A.im,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()}
function man(name,t,once=false,alpha=1){let A=maria[name]||maria.idle,r=A.frames[idx(A,t,once)];draw(A,r,p.x-r.w/2,p.y-r.h,r.w,r.h,false,alpha)}
function kitten(name,t,once=false,rev=false){let A=cat[name],i=idx(A,t,once);if(rev)i=A.frames.length-1-i;let r=A.frames[i],sc=.202;draw(A,r,k.x-128*sc,k.y-216*sc,256*sc,256*sc,k.dir<0)}
const SOURCE=.202*145/152,BAG_REMOVE='backpack_remove_empty_R',BAG_DON='backpack_don_full_R';
const releaseBottom=[752,752,752,752,752,752,752,752,752,752,752,751,750,748,742,733,726,718,713,709,708,708,708,708,708,708,708,708,708,708,708,708,708,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710];
const standBottom=[848,848,848,848,848,848,848,848,849,855,866,883,910,930,967,985,997,999,999,999,999,1003,1003,1003,1003];
function catDuration(n){return cat[n].frames.length/cat[n].fps}
function renderRelease(t){let a=cat.release,i=idx(a,t,true),r=a.frames[i];draw(a,r,p.x-576*SOURCE,F-releaseBottom[Math.min(i,releaseBottom.length-1)]*SOURCE,1152*SOURCE,768*SOURCE,p.dir<0)}
function renderStand(t){let a=cat.stand,i=idx(a,t,true),r=a.frames[i],sc=.7422512234910277*SOURCE;draw(a,r,p.x+(149.4567699836868-576)*SOURCE,F-standBottom[Math.min(i,standBottom.length-1)]*sc,1152*sc,1024*sc,p.dir<0)}
function bagReady(){return Boolean(bags[BAG_REMOVE]&&bags[BAG_DON]&&ArchiMotion.ready('rise'))}
function bagDuration(n){return bags[n].frames.length/bags[n].fps}
function bagFrame(n,t){ArchiBagReturn.drawBag(g,bags[n],t,p.x,p.y,s.returnInfo?.side||p.dir||1,145)}
function drawArchi(){
  const drawLegacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));
  if(s.phase==="return_enter"){if(s.returnInfo?.entryStage==="walk")shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,drawLegacy);return}
  shadow(k.x,k.y,11);
  if(s.phase==="play"&&bagCue.drawCat(g,k.x,k.y))return;
  drawLegacy();
}
function bagBounds(x=p.x){return ArchiBagReturn.floorBounds(x,45,s.exitOpen>.98?WORLD-55:EXIT-46,[[WHEEL-90,WHEEL+90],[SHAFT_L-48,SHAFT_R+48]])}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()&&s.wheel==='out'}
function canReturn(){const b=bagBounds();return bagReady()&&s.phase==='play'&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&s.wheel==='out'&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!["jump","paw","sniff","edge_refuse","crawl","crawl_hold"].includes(k.mode)}
function startReturn(){
  bagCue.clear();motion.reset();state(p,"idle");
  s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});
  p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;
  phase("return_align");
}
function updateReturn(dt){
  const opt={...catOptions(),run:false};
  ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,
    removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),
    setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),
    setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,
    finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;
      s.active="maria";s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode="seated";
      k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,"idle");bagCue.clear(true);phase("play");say('Арчи снова в рюкзаке!',2);
    }
  });
}
function updateBagCue(dt){
  if(!s.released||s.catInBag||s.phase!=="play"){bagCue.clear(true);return}
  const dist=Math.abs(k.x-p.x),side=ArchiBagReturn.sideOf(p,k);
  bagCue.update(dt,{eligible:canReturn(),dist,active:s.active,side,
    canReact:s.active==="cat"||["seat","seated","sit","stand","idle"].includes(k.mode)});
}
function catOptions(){return {floor:F,min:k.x>SHAFT_R?SHAFT_R+48:45,max:k.x>SHAFT_R?(s.exitOpen>.98?WORLD-55:EXIT-46):SHAFT_L-48,gate:-1000,gateClosed:false,run:run(),refuse:true,legacyRise:catDuration('rise'),onSniff:()=>say('Арчи чувствует след старого механизма.',2.6)}}
function wheelEntry(){s.wheel='enter';s.wheelAge=0;s.wheelStart={x:k.x,y:k.y};k.dir=1;state(k,'jump');k.queued=null;k.edge=false}
function wheelExit(){s.wheel='exit';s.wheelAge=0;s.wheelStart={x:k.x,y:k.y};k.dir=-1;state(k,'jump');k.queued=null}
function catStep(dt,d){
 if(s.wheel==='enter'||s.wheel==='exit'){s.wheelAge+=dt;let u=smooth(clamp(s.wheelAge/.82,0,1)),to=s.wheel==='enter'?{x:WHEEL-9,y:WHEEL_F}:{x:ENTRY,y:F};k.x=lerp(s.wheelStart.x,to.x,u);k.y=lerp(s.wheelStart.y,to.y,u)-Math.sin(Math.PI*u)*12;s.wheelRunning=false;if(u>=1){s.wheel=s.wheel==='enter'?'in':'out';state(k,'stand');k.still=0}return}
 if(s.wheel==='in'){
  if(s.active==='cat'&&interact&&!run()&&!d){wheelExit();return}
  let drive=s.active==='cat'&&d>0&&run(),opt={...catOptions(),floor:WHEEL_F,min:WHEEL-9,max:WHEEL-9,run:drive,refuse:false};
  ArchiMotion.update(k,dt,drive?1:0,opt);k.x=WHEEL-9;k.y=WHEEL_F;k.dir=1;
  s.wheelRunning=drive&&k.mode==='run'&&ArchiMotion.ready('run');
  if(s.wheelRunning){ArchiMotion.trackGait(k,ArchiMotion.gaitSpeed(true)*dt);s.wheelAngle+=dt*2.75;s.wheelRunTime+=dt;s.charge=clamp(s.charge+dt*.22,0,1);s.peakCharge=Math.max(s.charge,s.peakCharge)}
  return
 }
 s.wheelRunning=false;let opt=catOptions();if(s.active==='cat'){
  if(interact&&Math.abs(k.x-ENTRY)<53&&Math.abs(k.y-F)<3){wheelEntry();return}
  if(sniff)ArchiMotion.request(k,'sniff');if(jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,'jump');
 }
 ArchiMotion.update(k,dt,d,opt)
}
function leverAsset(n){return leverClips['maria_lever_'+n+'_R']}
function leverDuration(n,fallback){let a=leverAsset(n);return a?a.frames.length/a.fps:fallback}
function leverFrame(n,t){let a=leverAsset(n);return a?{a,f:a.frames[idx(a,t,true)],i:idx(a,t,true)}:null}
function gripRoot(f,a){let b=grip(),sc=145/a.referenceHeight,anch=a.anchor;return {x:b.x+(anch.x-f.grip.x)*sc,y:b.y+(anch.y-f.grip.y)*sc}}
function leverPose(n,t){let a=leverFrame(n,t);if(!a)return false;let sc=145/a.a.referenceHeight,r=a.f.rect,anchor=a.a.anchor;g.drawImage(a.a.im,r.x,r.y,r.w,r.h,p.x-anchor.x*sc,p.y-anchor.y*sc,r.w*sc,r.h*sc);return true}
function startLever(){s.leverAttempts++;s.leverStart={x:p.x,y:p.y};p.dir=1;p.ground=false;state(p,'jump');phase('lever_jump');s.leverContact=false}
function leverUpdate(dt){let n=s.phase.split('_')[1],u=s.phaseT/leverDuration(n,n==='jump'?1.25:n==='pull'?1.9:1.15),fr=leverFrame(n,s.phaseT),b=grip();
 if(n==='jump'){
  if(fr){if(fr.f.contact&&fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y;s.leverContact=true}else{let contact=fr.a.frames.find(x=>x.contact&&x.grip)||fr.a.frames.at(-1),q=gripRoot(contact,fr.a),v=smooth(clamp(s.phaseT/(5/fr.a.fps),0,1));p.x=lerp(s.leverStart.x,q.x,v);p.y=lerp(F,q.y,v)}}else{let v=smooth(clamp(u/.45,0,1));p.x=lerp(s.leverStart.x,b.x-17,v);p.y=lerp(F,b.y+144,v);s.leverContact=u>.45}
  if(u>=1){if(s.charge<.78){s.leverContact=false;phase('lever_fail');say('Противовес опустился. Зарядите колесо ещё раз.')}else{phase('lever_pull');s.leverCharge=s.charge}}return
 }
 if(n==='pull'){
  let progress=fr&&Number.isFinite(fr.f.pullProgress)?fr.f.pullProgress:smooth(clamp(u/.74,0,1));s.leverAngle=lerp(ANGLE_UP,ANGLE_DOWN,progress);s.charge=lerp(s.leverCharge,1,progress);s.platformY=F+114*(1-s.charge);s.leverContact=true;
  if(fr&&fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y}else{let q=grip();p.x=q.x-17;p.y=Math.min(F,q.y+lerp(143,94,progress))}
  if(u>=1){s.locked=true;s.charge=1;s.platformY=F;s.leverAngle=ANGLE_DOWN;s.releaseStart={x:p.x,y:p.y};s.releaseContactRoot=null;phase('lever_release');say('Рычаг зафиксирован! Платформа больше не опустится.',3.5)}return
 }
 if(n==='release'){
  if(fr&&fr.f.contact&&fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y;s.releaseContactRoot={x:p.x,y:p.y};s.leverContact=true}else{let start=s.releaseContactRoot||s.releaseStart,first=fr?fr.a.frames.findIndex(x=>!x.contact)/fr.a.fps:0,v=smooth(clamp((s.phaseT-first)/Math.max(.15,leverDuration('release',1.15)-first-.15),0,1));p.x=lerp(start.x,start.x-18,v);p.y=lerp(start.y,F,v);s.leverContact=false}
  if(u>=1){p.y=F;p.ground=true;p.vy=0;state(p,'idle');phase('play');s.leverContact=false}return
 }
 if(n==='fail'){p.y=Math.min(F,p.y+dt*155);if(p.y>=F){p.ground=true;state(p,'idle');phase('play')}}
}
function mariaStep(dt,d){if(s.standAge>=0)return;const previous=p.x,m=motion.drive(dt,{dir:d,run:run(),crouch:keys.has("c")||keys.has("arrowdown"),jump,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==='maria'});p.dir=m.dir;if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}
 let old=p.x,nx=clamp(p.x+m.dx,32,WORLD-33);if(!s.locked||!s.catInBag){if(p.x<=SHAFT_L-30&&nx>SHAFT_L-30)nx=SHAFT_L-30}if(s.exitOpen<.98&&p.x<=EXIT-39&&nx>EXIT-39)nx=EXIT-39;
 p.x=nx;if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;if(p.vy>=0&&p.y>=F){p.y=F;p.vy=0;p.ground=true;state(p,'idle')}}else state(p,m.mode);motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-previous});
 if(s.locked&&s.catInBag&&p.x>SHAFT_R+8&&p.ground)s.crossedPlatform=true;
 if(interact&&s.active==='maria'&&p.ground){
  if(Math.abs(p.x-grip().x)<80&&!s.locked){if(s.charge>=.87&&!s.wheelRunning){startLever();return}else say('Рычаг тяжёлый. Сначала Арчи должен поднять противовес до зелёной отметки.')}
  else if(Math.abs(p.x-WHEEL)<100&&!s.released)say('Это колесо предназначено для Арчи. R на свободном полу.');
  else if(Math.abs(p.x-EXIT)<92){if(s.locked&&s.catInBag&&s.returnCount>0&&s.crossedPlatform&&s.exitOpen>.98){phase('exit');s.exitStart=p.x}else say('Нужны закреплённая платформа и Арчи в рюкзаке.')}
 }
}
function update(dt){s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;let standing=(s.mariaStand??s.standAge??-1)>=0;if(motionPhase!==s.phase||motionActor!==s.active||motionStanding!==standing){motion.reset();motionPhase=s.phase;motionActor=s.active;motionStanding=standing;}if(s.done){if(s.catInBag&&s.phaseT>2.8){location.href='scene10-audio.html?from=counterweights'}return;}
 if(s.phase.startsWith('return_')){updateReturn(dt);return}if(s.phase==='exit'){p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.phaseT/.8,0,1)));state(p,'walk');if(s.phaseT>1.8){s.done=true;phase('complete')}return}
 if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode='seated';k.age=0;k.seatNew=false;k.queued=null;k.edge=false;k.jumpStart=undefined;s.standAge=0;phase('play')}return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}
 if(s.phase.startsWith('lever_')){s.wheelRunning=false;if(s.released)catStep(dt,0);if(s.phase==='lever_jump')s.charge=Math.max(0,s.charge-dt*.043);leverUpdate(dt);s.platformY=F+114*(1-s.charge);return}
 if(bagEdge&&canReturn()){startReturn();return}if(bagEdge&&safeRelease()){p.dir=releaseFacing();s.catVisible=false;s.reunited=false;phase('release');return}if(bagEdge&&s.released)say('R: '+(s.wheel!=='out'?'\u0410\u0440\u0447\u0438 \u0434\u043e\u043b\u0436\u0435\u043d \u0432\u044b\u0439\u0442\u0438 \u0438\u0437 \u043a\u043e\u043b\u0435\u0441\u0430':'\u041f\u043e\u0434\u043e\u0439\u0434\u0438\u0442\u0435 \u0434\u0440\u0443\u0433 \u043a \u0434\u0440\u0443\u0433\u0443 \u043d\u0430 \u0431\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u043e\u043c \u043f\u043e\u043b\u0443'));else if(bagEdge&&s.catInBag&&!safeRelease())say('Для выпуска Арчи отойдите к ровному свободному полу.',2.5);
 if(swap&&s.released&&s.standAge<0)s.active=s.active==='maria'?'cat':'maria';
 let d=movement();if(s.active==='cat'){catStep(dt,d);mariaStep(dt,0)}else{if(s.released)catStep(dt,0);mariaStep(dt,d)}
 updateBagCue(dt);if(s.catInBag){k.x=p.x;k.y=F}
 if(s.locked)s.charge=1;else if(!s.wheelRunning)s.charge=Math.max(0,s.charge-dt*.043);
 s.platformY=F+114*(1-s.charge);s.exitOpen=clamp(s.exitOpen+(s.locked&&s.catInBag&&s.returnCount>0?dt*.8:-dt*.8),0,1)
}
function shadow(x,y,r){g.fillStyle='#06101b77';g.beginPath();g.ellipse(x,y+2,r,3,0,0,Math.PI*2);g.fill()}
function glow(x,y,r,c,a=.6){let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'#00000000');g.save();g.globalCompositeOperation='screen';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
function torch(x,y,i){let v=.87+.1*Math.sin(s.t*17+i)+.09*Math.sin(s.t*27+i*3);glow(x,y,66*v,'#ffb35a9a',.6);g.save();g.translate(x,y);g.scale(v,v);g.fillStyle='#ffa354';g.beginPath();g.moveTo(-5,8);g.quadraticCurveTo(-8,-2,0,-18);g.quadraticCurveTo(8,0,4,8);g.fill();g.fillStyle='#fff7bf';g.beginPath();g.ellipse(0,1,2.4,6,0,0,Math.PI*2);g.fill();g.restore()}
function label(x,y,text,color='#ecd9ac',size=13){g.save();g.font='600 '+size+'px system-ui';g.textAlign='center';let w=g.measureText(text).width+18;g.fillStyle='#251f18d9';g.strokeStyle='#a18b62a0';g.beginPath();g.roundRect(x-w/2,y-14,w,22,4);g.fill();g.stroke();g.fillStyle=color;g.fillText(text,x,y+1);g.restore()}
function metal(x,y,w,h){let grad=g.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#2d343b');grad.addColorStop(.24,'#ad986b');grad.addColorStop(.43,'#5a5346');grad.addColorStop(.7,'#c7af79');grad.addColorStop(1,'#30363b');g.fillStyle=grad;g.strokeStyle='#d2b88a';g.lineWidth=1.5;g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h)}
function rope(x1,y1,x2,y2){g.save();let dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;g.lineCap='round';g.strokeStyle='#120e0b99';g.lineWidth=8;g.beginPath();g.moveTo(x1+2,y1+3);g.lineTo(x2+2,y2+3);g.stroke();g.strokeStyle='#34291c';g.lineWidth=5.8;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle='#836d4d';g.lineWidth=3.5;g.stroke();g.strokeStyle='#c2a878';g.lineWidth=.9;g.beginPath();g.moveTo(x1+nx,y1+ny);g.lineTo(x2+nx,y2+ny);g.stroke();g.strokeStyle='#d3b88a77';g.lineWidth=1.1;g.setLineDash([3,5]);g.lineDashOffset=-s.wheelAngle*2.9;g.beginPath();g.moveTo(x1-.5*nx,y1-.5*ny);g.lineTo(x2-.5*nx,y2-.5*ny);g.stroke();g.restore()}
function pulley(x,y,r=17){g.save();g.translate(x,y);let q=g.createRadialGradient(-r*.25,-r*.25,1,0,0,r);q.addColorStop(0,'#e1c38a');q.addColorStop(.55,'#62513b');q.addColorStop(.8,'#2d2925');q.addColorStop(1,'#b39969');g.fillStyle=q;g.strokeStyle='#30251c';g.lineWidth=2;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.stroke();g.rotate(s.wheelAngle);g.strokeStyle='#bba078';g.lineWidth=2;for(let i=0;i<4;i++){let a=i*Math.PI/2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.75,Math.sin(a)*r*.75);g.stroke()}g.fillStyle='#be9b61';g.beginPath();g.arc(0,0,r*.26,0,Math.PI*2);g.fill();g.restore()}
function wheelBack(){let x=WHEEL,y=WHEEL_CY;g.save();g.fillStyle='#1a1718a6';g.beginPath();g.arc(x,y,86.5,0,Math.PI*2);g.fill();if(art.wheelBase)g.drawImage(art.wheelBase,x-WHEEL_X*WHEEL_SC,y-WHEEL_Y*WHEEL_SC,art.wheelBase.width*WHEEL_SC,art.wheelBase.height*WHEEL_SC);g.restore();label(x,y-109,'КОЛЕСО АРЧИ','#ead7ab',14)}
function wheelFront(){g.save();g.translate(WHEEL,WHEEL_CY);g.rotate(s.wheelAngle);g.drawImage(art.wheelDisc,-WHEEL_X*WHEEL_SC,-WHEEL_Y*WHEEL_SC,art.wheelDisc.width*WHEEL_SC,art.wheelDisc.height*WHEEL_SC);g.restore();if(s.wheelRunning)glow(WHEEL,WHEEL_CY,110,'#ffd98c4c',.4)}
function leverDraw(){g.drawImage(art.leverBase,LEVER-240*.25,PIVOT_Y-125*.25,art.leverBase.width*.25,art.leverBase.height*.25);g.save();g.translate(LEVER,PIVOT_Y);g.rotate(s.leverAngle);g.drawImage(art.leverArm,-ARM_PX*ARM_SC,-ARM_PY*ARM_SC,art.leverArm.width*ARM_SC,art.leverArm.height*ARM_SC);g.restore();let b=grip();if(s.charge>=.87&&!s.locked)glow(b.x,b.y,42,'#f9d782a9',.8);label(LEVER,PIVOT_Y-142,s.locked?'РЫЧАГ ЗАФИКСИРОВАН':'БОЛЬШОЙ РЫЧАГ',s.locked?'#c2f0ae':'#f0d7a3',14)}
function gauge(){let x=LEVER+100,y=F-180,h=110;metal(x-12,y-11,24,h+22);g.fillStyle='#2a231b';g.fillRect(x-7,y,14,h);g.fillStyle=s.charge>=.87?'#9ae88c':'#dbab61';g.fillRect(x-6,y+h*(1-s.charge),12,h*s.charge);g.strokeStyle='#e7e0b0';g.lineWidth=1.4;g.beginPath();g.moveTo(x-15,y+h*.13);g.lineTo(x+15,y+h*.13);g.stroke();label(x,y-25,Math.round(s.charge*100)+'%',s.charge>=.87?'#b8e9ae':'#f5d6a1',13)}
function shaft(){let top=s.platformY,weightY=160+190*s.charge;g.fillStyle='#090c15';g.fillRect(SHAFT_L,F-2,SHAFT_R-SHAFT_L,H-F+3);g.strokeStyle='#5e4d35';g.lineWidth=4;g.strokeRect(SHAFT_L,F-2,SHAFT_R-SHAFT_L,H-F+3);g.fillStyle='#352b20';g.fillRect(SHAFT_L-13,F-7,13,H-F+7);g.fillRect(SHAFT_R,F-7,13,H-F+7);
 rope(SHAFT_L+40,128,SHAFT_L+40,top+8);rope(SHAFT_R-40,128,SHAFT_R-40,top+8);rope(SHAFT_R-25,111,SHAFT_R-25,weightY-48);
 if(art.weight){let w=48,h=w*art.weight.height/art.weight.width;g.drawImage(art.weight,SHAFT_R-25-w/2,weightY-h*.5,w,h)}else metal(SHAFT_R-48,weightY-32,46,64);
 if(art.platform)g.drawImage(art.platform,SHAFT_L-26,top-2,SHAFT_R-SHAFT_L+52,40);else metal(SHAFT_L,top-4,SHAFT_R-SHAFT_L,32);
 pulley(SHAFT_R-25,111,18);pulley(SHAFT_L+40,111,17);label((SHAFT_L+SHAFT_R)/2,100,s.locked?'ПЛАТФОРМА ЗАКРЕПЛЕНА':'ПРОТИВОВЕС',s.locked?'#b3eda9':'#f2d5a0',13);
 if(!s.locked||!s.catInBag){let x=SHAFT_L-10;g.strokeStyle='#b9a070c0';g.lineWidth=3;g.beginPath();g.moveTo(x,F-56);g.lineTo(x,F);g.stroke();label(x-55,F-76,s.locked?'ВЕРНИТЕ АРЧИ':'ПРОХОД ЗАКРЫТ','#eed4a9',12)}
}
function finalGate(){let x=EXIT,y=F-235*s.exitOpen;g.save();g.beginPath();g.rect(x-53,F-260,106,261);g.clip();if(art.grate)g.drawImage(art.grate,x-48,y-260,96,260);else metal(x-48,y-260,96,260);g.restore();if(s.exitOpen>.98)glow(x,F-85,86,'#a5eac9aa',.6);label(x,F-275,s.exitOpen>.98?'ВЫХОД ОТКРЫТ':'ЗАПЕРТО',s.exitOpen>.98?'#b9efca':'#e6c6a9',12)}
function decor(){for(let x of [462,922,1684,2175])torch(x,300,x/10);}
function render(){let a=s.active==='cat'&&!s.phase.startsWith('return_')?k:p;let target=clamp(a.x-W*.43,0,WORLD-W);s.cam=lerp(s.cam,target,.115);g.fillStyle='#101727';g.fillRect(0,0,W,H);g.save();g.translate(-s.cam,0);if(art.pan)g.drawImage(art.pan,0,0,art.pan.width,art.pan.height,0,0,WORLD,773);
 g.fillStyle='#161c2950';g.fillRect(0,F+8,WORLD,H-F);decor();rope(WHEEL,WHEEL_CY,WHEEL,122);rope(WHEEL,122,SHAFT_L+40,122);pulley(WHEEL,122,17);shaft();wheelBack();leverDraw();gauge();finalGate();
 if(s.phase==='release')renderRelease(s.phaseT);else if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE))}else{
 if(!s.done){if(p.ground)shadow(p.x,p.y,25);if(s.standAge>=0)renderStand(s.standAge);else if(s.phase.startsWith('lever_')){let n=s.phase.split('_')[1];if(!leverPose(n,s.phaseT))man('jump_R',s.phaseT,true)}else if(s.returnIdleUntil>s.t&&p.mode==='idle')bagFrame(BAG_DON,bagDuration(BAG_DON));else if(!bagCue.drawMaria(g,p.x,p.y)){let suffix=p.dir>0?'R':'L',n=p.mode==='walk'?'walk_'+suffix:p.mode==='run'?'run_'+suffix:p.mode==='jump'?'jump_'+suffix:'idle';motion.draw(g,p.x,p.y,{alpha:s.phase==='exit'?clamp(1-s.phaseT/1.6,0,1):1,exit:s.phase==='exit',exitTime:s.phaseT,exitDir:p.x>=s.exitStart?1:-1,empty:!s.catInBag})}}if(s.released&&s.catVisible&&s.wheel==='out')drawArchi();}
 wheelFront();if(s.released&&s.catVisible&&s.wheel!=='out')drawArchi();if(!s.done&&s.phase==='play'){g.strokeStyle='#f0dfa299';g.lineWidth=1;g.beginPath();g.ellipse(a.x,a.y+3,s.active==='cat'?12:25,4,0,0,Math.PI*2);g.stroke()}g.restore();
 g.save();for(let i=0;i<32;i++){let x=((i*203-s.cam*.30+s.t*(i%3+2))%(W+80)+W+80)%(W+80)-40,y=110+(i*61)%345;g.fillStyle='rgba(224,199,151,'+(.10+.10*Math.sin(s.t+i))+')';g.fillRect(x,y,1.4,1.4)}g.globalAlpha=.32;let off=(s.cam*1.28)%630;for(let i=-1;i<4;i++){let x=i*630-off;g.strokeStyle='#b9bdbe';g.lineWidth=.8;for(let j=0;j<4;j++){g.beginPath();g.moveTo(x,655+j*12);g.quadraticCurveTo(x+48,714-j*7,x+112,704-j*6);g.stroke()}}g.restore();
 by('hud').innerHTML='09 • Зал противовесов &nbsp; <strong>'+(s.active==='cat'?'🐾 Арчи':'Мария')+'</strong> &nbsp; Зарядите механизм, закрепите платформу.';
 by('mechanism').innerHTML='<span class="'+(s.wheelRunning?'ok':'')+'">Колесо '+(s.wheelRunning?'↻':'■')+'</span><span class="'+(s.charge>=.87?'ok':'')+'">Подъём '+Math.round(s.charge*100)+'%</span><span class="'+(s.locked?'ok':'')+'">Рычаг '+(s.locked?'✓':'×')+'</span><span class="'+(s.catInBag&&s.returnCount?'ok':'')+'">Арчи '+(s.catInBag?'в рюкзаке':'снаружи')+'</span>';
 by('help').innerHTML='<kbd>A D / ← →</kbd> движение &nbsp; <kbd>C / ↓</kbd> присед &nbsp; <kbd>Shift</kbd> бег &nbsp; <kbd>Space</kbd> прыжок &nbsp; <kbd>Tab</kbd> герой &nbsp; <kbd>E</kbd> колесо / рычаг / выход &nbsp; <kbd>R</kbd> выпустить / вернуть Арчи &nbsp; <kbd>Q</kbd> нюхать';
 let hint=s.phase==='release'?'Мария открывает рюкзак…':s.phase.startsWith('return_')?'Арчи возвращается в рюкзак…':s.phase.startsWith('lever_')?(s.phase==='lever_jump'?'Мария прыгает к ручке…':s.phase==='lever_pull'?'Мария тянет рычаг всем весом…':'Рычаг отпускается, платформа держится.'):canReturn()?'R • вернуть Арчи в рюкзак':s.until>s.t?s.msg:s.active==='cat'&&s.wheel==='in'?(s.locked?'E • выйти из колеса.':'Удерживайте Shift+D — Арчи бежит, колесо поднимает платформу. '+(s.charge>=.87?'Зелёный! Tab • Мария и рычаг.':'')):s.active==='cat'&&Math.abs(k.x-ENTRY)<75?'E • войти в колесо.':s.active==='maria'&&!s.locked&&Math.abs(p.x-grip().x)<110?(s.charge>=.87?'E • запрыгнуть на рычаг и потянуть вниз.':'Сначала разместите Марию здесь, затем Tab: Арчи зарядит колесо.') :s.active==='maria'&&s.catInBag&&!s.locked&&p.x<WHEEL-145?'R • выпустить Арчи на свободном полу.':s.active==='maria'&&s.locked&&!s.catInBag?'Tab • выведите Арчи из колеса и верните в рюкзак.':s.active==='maria'&&s.locked&&s.catInBag?'Платформа закреплена. Пройдите направо, E у выхода.':'';
 by('hint').textContent=hint;by('hint').style.display=hint&&!s.done&&s.phase!=='exit'?'block':'none';if(s.done){g.fillStyle='#17120ed8';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#f9e5bd';g.font='bold 44px Georgia';g.fillText('Противовесы укрощены!',W/2,H/2-24);g.font='19px system-ui';g.fillText('Арчи поднял платформу • Мария закрепила рычаг • оба вместе',W/2,H/2+24);g.fillStyle='#dbc59f';g.font='15px system-ui';g.fillText('Время реального бега в колесе: '+s.wheelRunTime.toFixed(1)+' с',W/2,H/2+57);g.textAlign='left'}
}
function clearEdges(){interact=swap=jump=bagEdge=sniff=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;update(dt);render();clearEdges();requestAnimationFrame(tick)}
function input(key,on){let x=key.toLowerCase();if(on){if(!keys.has(x)){if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(ArchibaldInput.key(e)))e.preventDefault();input(ArchibaldInput.key(e),true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();
async function initialize(){try{art.pan=await load('scene09-assets/panorama-hq.png');s.panorama='dedicated'}catch{art.pan=await load('scene07-assets/panorama-hq.png');s.panorama='fallback'}
 await Promise.all(Object.entries(window.dungeonExisting).filter(([k])=>['idle','walk_R','walk_L','run_R','run_L','jump_R','jump_L','jump_stand'].includes(k)).map(async([n,v])=>maria[n]={...v,im:await load('dungeon-assets/'+v.file)}));await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));
 await Promise.all(Object.entries({wheelBase:'wheel-base',wheelDisc:'wheel-disc',leverBase:'lever-base',leverArm:'lever-arm'}).map(async([k,v])=>art[k]=await load('scene09-assets/'+v+'.png')));
 await Promise.all(Object.entries({grate:'iron_portcullis',weight:'pendulum_weight',platform:'chain_platform'}).map(async([k,v])=>art[k]=await load('generated/props/'+v+'.png')));
 await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));await Promise.all(Object.entries(window.scene09LeverClips||{}).map(async([n,v])=>{let m=v.meta||{};leverClips[n]={im:await load(v.path),frames:v.frames,fps:m.fps||15,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));await Promise.all([ArchiMotion.load(load),MariaTerrainMotion.load(),ArchiBagReturn.load(load)]);s.ready=true;last=performance.now();requestAnimationFrame(tick)}
window.scene09Test={state:()=>({...s,p:{...p},mariaMotion:motion.info(),k:{...k},grip:grip(),bagReady:bagReady(),canReturn:canReturn(),bagCue:bagCue.info(),bagReturnAssets:ArchiBagReturn.loaded(),loadedCat:ArchiMotion.loaded(),loadedLever:Object.keys(leverClips),loadedProps:Object.keys(art),constants:{F,WORLD,WHEEL,ENTRY,LEVER,SHAFT_L,SHAFT_R,EXIT}}),key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);window.LateAudio?.sample?.();clearEdges()}render()}};
initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});
})();
