(() => {
"use strict";
const W=1287,H=724,F=570,WORLD=2580,GATE=535,BUTTON=705,BEAM=860,PIT_L=1040,PIT_R=1370,LADDER=1660,DECK_L=1682,DECK_R=2108,DECK_Y=338,EXIT=2410,PLAT_W=136,LEVER=2225,PEND_X=1940,PEND_Y=-60,PEND_L=270,PEND_R=38;
const cv=document.querySelector("#cv"),g=cv.getContext("2d"),by=id=>document.getElementById(id);
cv.width=W*2;cv.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const campaign=new URLSearchParams(location.search).get("from")==="gallery";const art={},maria={},cat={},bags={},keys=new Set();
const load=url=>new Promise((res,rej)=>{let i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error(url));i.src=url});
const bagCue=new ArchiBagReturn.Cue();
const p={x:170,y:F,vy:0,ground:true,onPlatform:false,dir:1,mode:"idle",age:0};
const motion=new MariaTerrainMotion.Controller(145);
const k={x:218,y:F,dir:1,mode:"seated",age:0,still:0,edge:false};
let s={ready:false,campaign,catInBag:campaign,released:!campaign,catVisible:!campaign,insideBag:false,reunited:false,returnCount:0,mariaStand:-1,bypassStarted:false,bypass:0,phaseT:0,t:0,active:"maria",cam:0,gate:0,button:false,sniffed:false,beamStart:0,platformX:1105,platformY:510,checkpoint:{x:170,y:F,label:"Вход"},hits:0,rodePlatform:false,crossedPit:false,climbed:false,pendulumPassed:false,deckCrossed:false,phase:"play",exitAge:0,done:false};
let interact=false,swap=false,jump=false,reset=false,sniff=false,releaseEdge=false,debug=false,last=0,testManual=false;
function idx(A,t,once=false){let v=Math.floor(Math.max(0,t)*A.fps);return once?Math.min(v,A.frames.length-1):v%A.frames.length}
function draw(A,r,x,y,w,h,flip=false,alpha=1){g.save();g.globalAlpha=alpha;if(flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(A.im,r.x,r.y,r.w,r.h,0,0,w,h)}else g.drawImage(A.im,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()}
function man(name,t,once=false,alpha=1){return motion.draw(g,p.x,p.y,{alpha})}
function kitten(name,t,once=false,rev=false){let A=cat[name],i=idx(A,t,once);if(rev)i=A.frames.length-1-i;let r=A.frames[i],sc=.202;draw(A,r,k.x-128*sc,k.y-216*sc,256*sc,256*sc,k.dir<0)}
const SOURCE=.202*145/152,BAG_REMOVE="backpack_remove_empty_R",BAG_DON="backpack_don_full_R";
const releaseBottom=[752,752,752,752,752,752,752,752,752,752,752,751,750,748,742,733,726,718,713,709,708,708,708,708,708,708,708,708,708,708,708,708,708,708,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710];
const standBottom=[848,848,848,848,848,848,848,848,849,855,866,883,910,930,967,985,997,999,999,999,999,1003,1003,1003,1003];
function catDuration(n){return cat[n].frames.length/cat[n].fps}
function renderRelease(t){let a=cat.release,i=idx(a,t,true),r=a.frames[i];draw(a,r,p.x-576*SOURCE,F-releaseBottom[i]*SOURCE,1152*SOURCE,768*SOURCE,p.dir<0)}
function renderStand(t){let a=cat.stand,i=idx(a,t,true),r=a.frames[i],sc=.7422512234910277*SOURCE;draw(a,r,p.x+(149.4567699836868-576)*SOURCE,F-standBottom[i]*sc,1152*sc,1024*sc,p.dir<0)}
function bagReady(){return Boolean(bags[BAG_REMOVE]&&bags[BAG_DON]&&ArchiMotion.ready("rise"))}
function bagDuration(n){return bags[n].frames.length/bags[n].fps}
function bagFrame(n,t){ArchiBagReturn.drawBag(g,bags[n],t,p.x,p.y,s.returnInfo?.side||p.dir||1,145)}
function ladderFrame(t,once=false){let a=!s.catInBag&&maria.ladderEmpty?maria.ladderEmpty:maria.ladder;if(!a){man("jump_stand",t);return}let r=a.frames[idx(a,t,once)],sc=145/a.referenceHeight;g.drawImage(a.im,r.x,r.y,r.w,r.h,p.x-a.anchor.x*sc,p.y-a.anchor.y*sc,r.w*sc,r.h*sc)}
function drawArchi(){
  const drawLegacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));
  if(s.phase==="return_enter"){if(s.returnInfo?.entryStage==="walk")shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,drawLegacy);return}
  shadow(k.x,k.y,11);
  if(s.phase==="play"&&bagCue.drawCat(g,k.x,k.y))return;
  drawLegacy();
}
function canReturn(){const b=bagBounds();return campaign&&bagReady()&&s.phase==="play"&&s.released&&!s.catInBag&&s.mariaStand<0&&!motion.jump&&!motion.crouch&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!["jump","paw","sniff","edge_refuse","crawl","crawl_hold"].includes(k.mode)}
function bagBounds(x=p.x){let blocks=[];if(s.gate<.95)blocks.push([GATE-27,GATE+27]);if(!s.bypassStarted)blocks.push([BEAM-107,BEAM+107]);if(s.bypass<.98)blocks.push([PIT_L-27,PIT_R+27]);blocks.push([DECK_L-23,DECK_R+23]);return ArchiBagReturn.floorBounds(x,32,WORLD-35,blocks)}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return campaign&&bagReady()&&s.phase==='play'&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&s.mariaStand<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function returnPhase(n){s.phase=n;s.phaseT=0}
function startReturn(){
  bagCue.clear();motion.reset();state(p,"idle");
  s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});
  p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;
  returnPhase("return_align");
}
function updateReturn(dt){
  const opt={...catOptions(),run:false};
  ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,
    removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),
    setPhase:returnPhase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),
    setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,
    finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;
      s.active="maria";s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode="seated";
      k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,"idle");bagCue.clear(true);returnPhase("play");
    }
  });
}
function updateBagCue(dt){
  if(!s.released||s.catInBag||s.phase!=="play"){bagCue.clear(true);return}
  const dist=Math.abs(k.x-p.x),side=ArchiBagReturn.sideOf(p,k);
  bagCue.update(dt,{eligible:canReturn(),dist,active:s.active,side,
    canReact:s.active==="cat"||["seat","seated","sit","stand","idle"].includes(k.mode)});
}
function state(a,v){if(a.mode!==v){a.mode=v;a.age=0}}
function checkpoint(x,y,label){s.checkpoint={x,y,label}}
function respawn(reason){motion.reset();p.x=s.checkpoint.x;p.y=s.checkpoint.y;p.vy=0;p.ground=true;p.onPlatform=false;state(p,"idle");s.hits++;s.invulnUntil=s.t+1.15;if(!s.deckCrossed)s.pendulumPassed=false;s.failure=reason;s.failureUntil=s.t+2.3;s.active="maria"}
function movement(){return MariaTerrainMotion.axis(keys)}
const run=()=>keys.has("shift");
const catRise=()=>cat.rise.frames.length/cat.rise.fps;
function beam(){
 if(campaign&&s.bypassStarted)return {y:282,phase:"safe",time:999};
 let u=((s.t-s.beamStart)%4.8+4.8)%4.8;
 // Anticipation (yellow light), sweep, hold, return. Button grants a longer safe lead from u=0.
 if(u<2.1)return {y:282,phase:"safe",time:2.1-u};
 if(u<3.0)return {y:282,phase:"warn",time:3-u};
 if(u<3.57)return {y:lerp(282,535,smooth((u-3)/.57)),phase:"sweep",time:3.57-u};
 if(u<4.2)return {y:535,phase:"danger",time:4.2-u};
 return {y:lerp(535,282,smooth((u-4.2)/.6)),phase:"return",time:4.8-u};
}
function pendulum(t){let a=.72*Math.sin(t*.78-.8);return {angle:a,x:PEND_X+Math.sin(a)*PEND_L,y:PEND_Y+Math.cos(a)*PEND_L,dir:Math.sign(Math.cos(t*.78-.8))};}
function pendulumHit(p){let b=pendulum(s.t);if(p.x<DECK_L-10||p.x>DECK_R+30||p.y>DECK_Y+38)return false;let px=clamp(b.x,p.x-19,p.x+19),py=clamp(b.y,p.y-134,p.y-7);return (b.x-px)**2+(b.y-py)**2<PEND_R*PEND_R}function platform(t){let a=(1-Math.cos(t*.65))*.5;return {x:lerp(1108,1303,a),y:505+12*Math.sin(t*.65)}}
function catFloorBounds(){let blocks=[];if(!s.bypassStarted)blocks.push([BEAM-107,BEAM+107]);if(s.bypass<.98){blocks.push([PIT_L-27,PIT_R+27]);blocks.push([DECK_L-23,DECK_R+23])}return ArchiBagReturn.floorBounds(k.x,32,WORLD-35,blocks)||{min:k.x,max:k.x}}
function catOptions(){
 let bounds=catFloorBounds();
 let protectedTunnel=campaign&&s.bypass>=.98&&k.x>DECK_L-126&&k.x<DECK_R+126;
 return {floor:F,min:bounds.min,max:bounds.max,gate:protectedTunnel?k.x:GATE,gateClosed:protectedTunnel||s.gate<.95,noJumpZones:campaign&&s.bypass>=.98?[[DECK_L-126,DECK_R+126]]:[],run:run(),refuse:!campaign||s.bypass<.98,legacyRise:catRise(),
 onPaw:()=>{if(!s.button&&Math.abs(k.x-BUTTON)<36){s.button=true;s.beamStart=s.t;checkpoint(GATE+42,F,"Решётка открыта")}},
 onSniff:()=>{s.sniffed=true;s.sniffUntil=s.t+2.6}}
}function catStep(dt,d){
 let opt=catOptions();
 if(s.active==="cat"){
   if(sniff)ArchiMotion.request(k,"sniff");
   if(jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,"jump");
   if(interact&&!s.button&&Math.abs(k.x-BUTTON)<32){k.dir=1;ArchiMotion.request(k,"paw")}
 }
 ArchiMotion.update(k,dt,d,opt)
}function mariaStep(dt,d,prevPlat){
 if(campaign&&s.mariaStand>=0)return;
 if(p.mode==="climb"){
   let a=maria.ladder, cycle=a?a.frames.length/a.fps:1.125, total=cycle*3;
   // Six actual alternating contact steps. Brief planted intervals at start/end of each half step.
   let frame=Math.min(81,p.age*24), c=Math.min(2,Math.floor(frame/27)), local=frame-c*27;
   let half=local<14?0:1, frac=(local-(half?14:0))/(half?13:14);
   let stepProgress=smooth(clamp((frac-.10)/.80,0,1)),progress=clamp((c*2+half+stepProgress)/6,0,1);
   p.x=LADDER;p.y=lerp(F,DECK_Y,progress);
   if(p.age>=total){p.y=DECK_Y;p.x=LADDER;state(p,"climb_top")}return
 }
 if(p.mode==="climb_top"){
   p.x=lerp(LADDER,DECK_L+30,smooth(clamp(p.age/.35,0,1)));p.y=DECK_Y;
   if(p.age>=.35){p.ground=true;p.vy=0;motion.reset();s.climbed=true;checkpoint(DECK_L+38,DECK_Y,"Верхняя площадка");state(p,"idle")}return
 }
 if(p.onPlatform){p.x+=s.platformX-prevPlat.x;p.y=s.platformY}
 const beforeX=p.x,drive=motion.drive(dt,{dir:d,run:run(),jump,crouch:keys.has("c")||keys.has("arrowdown"),ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==="maria"});
 p.dir=drive.dir||p.dir;
 if(drive.launch){p.vy=-drive.velocity;p.ground=false;p.onPlatform=false;state(p,"jump")}
 let nx=clamp(p.x+drive.dx,30,WORLD-30);
 if(s.gate<.95){if(p.x<=GATE-27&&nx>GATE-27)nx=GATE-27;if(p.x>=GATE+27&&nx<GATE+27)nx=GATE+27}
 // Full-height block at the tall platform forces the ladder; ordinary jumping cannot bypass it.
 if(p.y>DECK_Y+8){
   if(p.x<=DECK_L-23&&nx>DECK_L-23)nx=DECK_L-23;
   if(p.x>=DECK_R+23&&nx<DECK_R+23)nx=DECK_R+23;
 }
 p.x=nx;
 if(p.ground){
   if(p.onPlatform){
     if(Math.abs(p.x-s.platformX)>PLAT_W/2-9){p.onPlatform=false;p.ground=false;p.vy=15;state(p,"fall")}
   }else if(p.y===DECK_Y&&(p.x<DECK_L+3||p.x>DECK_R-3)){p.ground=false;p.vy=15;state(p,"fall")}
   else if(!(campaign&&s.bypass>=.98)&&p.y===F&&p.x>PIT_L-6&&p.x<PIT_R+6){p.ground=false;p.vy=15;state(p,"fall")}
 }
 if(!p.ground){
   let oldY=p.y;p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;
   if(p.vy>=0&&oldY<=prevPlat.y+12&&p.y>=s.platformY&&Math.abs(p.x-s.platformX)<PLAT_W/2-9&&p.x>PIT_L-50&&p.x<PIT_R+50){
     p.y=s.platformY;p.vy=0;p.ground=true;p.onPlatform=true;s.rodePlatform=true;state(p,"idle")
   }else if(p.vy>=0&&oldY<=DECK_Y+9&&p.y>=DECK_Y&&p.x>=DECK_L&&p.x<=DECK_R&&s.climbed){
     p.y=DECK_Y;p.vy=0;p.ground=true;state(p,"idle")
   }else if(p.vy>=0&&oldY<=F+10&&p.y>=F&&(campaign&&s.bypass>=.98||p.x<=PIT_L-6||p.x>=PIT_R+6)){
     p.y=F;p.vy=0;p.ground=true;p.onPlatform=false;state(p,"idle");
     if(p.x>=PIT_R+6&&p.x<DECK_L&&s.rodePlatform&&!s.crossedPit){s.crossedPit=true;checkpoint(PIT_R+48,F,"После маятника")}
     if(p.x>=DECK_R+5&&s.climbed&&!s.deckCrossed){s.deckCrossed=true;checkpoint(DECK_R+55,F,"После лестницы")}
   }else if(p.y>H+95){respawn("Провал • возвращение на чекпойнт");return}
 }else state(p,drive.mode);
 motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-beforeX});
 if(s.active==="maria"&&interact&&s.crossedPit&&Math.abs(p.x-LADDER)<65&&p.y>=F-5&&p.ground&&!s.climbed){motion.reset();p.x=LADDER;state(p,"climb");p.ground=false;return}
 // Beam strikes only Maria. Its underside must reach the top of her collision capsule.
 let b=beam();
 if(!(s.invulnUntil>s.t)&&p.x>BEAM-66&&p.x<BEAM+66&&b.y>p.y-132&&b.y<p.y+24){respawn("Балка! Дождитесь зелёного сигнала");return}
 if(s.climbed&&!(s.invulnUntil>s.t)&&pendulumHit(p)){respawn("Маятник! Подберите безопасное окно");return} if(s.climbed&&p.x>DECK_R-12&&p.y<=DECK_Y+45)s.pendulumPassed=true;
 if(s.button&&p.x>BEAM+95&&p.x<PIT_L-20&&p.ground&&!s.crossedPit&&s.checkpoint.x<950)checkpoint(PIT_L-78,F,"Перед платформой");
 if(interact&&s.active==="maria"&&s.button&&s.rodePlatform&&s.crossedPit&&s.climbed&&s.pendulumPassed&&s.deckCrossed&&(!campaign||s.bypass>=.98&&s.catInBag&&s.returnCount>0)&&Math.abs(p.x-EXIT)<90&&p.ground){motion.reset();s.phase="exit";s.exitAge=0;s.exitStart=p.x}
}
function update(dt){
 s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;
 if(s.done){s.exitAge+=dt;if(campaign&&s.catInBag&&s.exitAge>2.7&&!new URLSearchParams(location.search).has("standalone"))location.href="scene08-audio.html?from=clockwork";return;}
 if(s.phase.startsWith("return_")){updateReturn(dt);return}
 if(s.phase==="exit"){s.exitAge+=dt;p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.exitAge/.5,0,1)));if(s.exitAge>1.8){s.done=true;s.phase="complete"}return}
 if(s.phase==="release"){if(s.phaseT>=catDuration("release")){s.released=true;s.catInBag=false;s.catVisible=true;s.insideBag=false;s.active="cat";bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode="seated";k.age=0;k.seatNew=false;k.queued=null;k.edge=false;k.jumpStart=undefined;s.mariaStand=0;returnPhase("play")}return}
 if(campaign&&s.mariaStand>=0){s.mariaStand+=dt;if(s.mariaStand>=catDuration("stand")){s.mariaStand=-1;motion.reset();state(p,"idle")}}
 if(campaign&&releaseEdge&&canReturn()){startReturn();return}
 if(campaign&&releaseEdge&&safeRelease()){p.dir=releaseFacing();motion.reset();s.reunited=false;s.catVisible=false;s.insideBag=false;returnPhase("release");return}
 if(swap&&(!campaign||s.released&&s.mariaStand<0)){s.active=s.active==="maria"?"cat":"maria";if(p.ground&&!motion.jump)motion.reset();}
 if(reset){respawn("Чекпойнт");return}
 if(campaign&&interact&&s.active==="maria"&&s.deckCrossed&&Math.abs(p.x-LEVER)<65&&p.ground&&!s.bypassStarted){s.bypassStarted=true;checkpoint(LEVER,F,"Безопасный проход открыт")}
 if(s.bypassStarted){s.bypass=Math.min(1,s.bypass+dt*.75);if(s.bypass>=.98)k.edge=false}
 if(s.button)s.gate=Math.min(1,s.gate+dt*.85);
 let prev={x:s.platformX,y:s.platformY},np=platform(s.t);s.platformX=np.x;s.platformY=campaign&&s.bypassStarted?lerp(np.y,345,s.bypass):np.y;
 let d=movement();if(s.active==="cat"){catStep(dt,d);mariaStep(dt,0,prev)}else {mariaStep(dt,d,prev);if(!campaign||s.released)catStep(dt,0)}
 if(campaign&&s.bypass>=.98&&p.x>DECK_R+15&&(s.catInBag||s.released&&k.x>DECK_R+15&&Math.abs(k.x-p.x)<105))s.reunited=true;updateBagCue(dt)
}function panel(im,sx,sw,scale,dx,groundSource){
 let dw=sw*scale,dy=F-groundSource*scale,u=140;
 g.drawImage(im,sx,0,sw,u,dx,dy-120,dw,u*scale+120);g.drawImage(im,sx,u,sw,im.height-u,dx,dy+u*scale,dw,(im.height-u)*scale)
}
function gear(x,y,r,teeth,phase,col="#65513b"){
 g.save();g.translate(x,y);g.rotate(phase);g.fillStyle=col;g.strokeStyle="#b6a075";g.lineWidth=2;
 g.beginPath();for(let i=0;i<teeth*4;i++){let a=i/(teeth*4)*Math.PI*2,rr=i%4===0||i%4===3?r*.84:r;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.fill();g.stroke();
 g.fillStyle="#292721";g.beginPath();g.arc(0,0,r*.57,0,Math.PI*2);g.fill();g.stroke();
 g.strokeStyle="#98815b";g.lineWidth=Math.max(5,r*.11);for(let n=0;n<4;n++){let a=n*Math.PI/2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.58,Math.sin(a)*r*.58);g.stroke()}
 g.fillStyle="#ac8852";g.beginPath();g.arc(0,0,r*.18,0,Math.PI*2);g.fill();g.restore()
}
function torch(x,y,i){let v=.87+.1*Math.sin(s.t*17+i)+.09*Math.sin(s.t*27+i*3);g.save();g.globalCompositeOperation="screen";let q=g.createRadialGradient(x,y,0,x,y,70*v);q.addColorStop(0,"#ffbf6a50");q.addColorStop(.5,"#f0782025");q.addColorStop(1,"#e76b1a00");g.fillStyle=q;g.fillRect(x-80,y-80,160,160);g.globalCompositeOperation="source-over";g.translate(x,y);g.scale(v,v);g.fillStyle="#ffa14a";g.beginPath();g.moveTo(-5,8);g.quadraticCurveTo(-8,-2,0,-18);g.quadraticCurveTo(8,0,4,8);g.fill();g.fillStyle="#fff7bf";g.beginPath();g.ellipse(0,1,2.4,6,0,0,Math.PI*2);g.fill();g.restore()}
function stoneRect(x,y,w,h){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();for(let yy=y;yy<y+h;yy+=60)for(let xx=x-30;xx<x+w;xx+=75)g.drawImage(art.pan,975,414,75,60,xx,yy,75,60);g.fillStyle="#0003";g.fillRect(x,y,w,h);g.restore();g.strokeStyle="#262019";g.lineWidth=2;g.strokeRect(x,y,w,h)}
function gate(){
 let y=F-26-s.gate*230;g.save();g.beginPath();g.rect(GATE-50,240,100,340);g.clip();
 if(art.grate)g.drawImage(art.grate,GATE-48,y-295,96,295);
 else {
   g.strokeStyle="#928365";g.lineWidth=7;
   for(let i=0;i<5;i++){let x=GATE-40+i*20;g.beginPath();g.moveTo(x,y-240);g.lineTo(x,y-8);g.stroke();g.fillStyle="#4a4134";g.beginPath();g.moveTo(x-4,y-8);g.lineTo(x+4,y-8);g.lineTo(x,y);g.fill()}
   g.strokeStyle="#474036";g.lineWidth=10;for(let yy of [y-30,y-110,y-205]){g.beginPath();g.moveTo(GATE-45,yy);g.lineTo(GATE+45,yy);g.stroke()}
 }g.restore();
 stoneRect(GATE-66,224,17,F-224);stoneRect(GATE+49,224,17,F-224);
 if(art.grate)g.drawImage(art.grate,0,35,art.grate.width,35,GATE-67,224,134,25);else {g.fillStyle="#58492d";g.fillRect(GATE-67,224,134,25)}
}function decorTable(){
 if(!art.table)return;
 let x=2300,w=166,h=w*art.table.height/art.table.width,y=F-29-h;
 g.drawImage(art.table,x-w/2,y,w,h);
 if(art.bottle){let bh=28,bw=bh*art.bottle.width/art.bottle.height;g.drawImage(art.bottle,x-28,y-bh+3,bw,bh)}
 if(art.glass){let gh=20,gw=gh*art.glass.width/art.glass.height;g.drawImage(art.glass,x+7,y-gh+3,gw,gh)}
}
function button(){
 let x=BUTTON,y=F-18;
 if(art.switch){
   g.drawImage(art.switch,x-25,F-25+(s.button?3:0),50,29);
   let q=g.createRadialGradient(x,F-9,1,x,F-9,30);q.addColorStop(0,s.button?"#a0e67d66":"#ffe1a050");q.addColorStop(1,s.button?"#71a94200":"#c4813900");g.fillStyle=q;g.fillRect(x-30,F-40,60,55)
 }else{
   g.fillStyle="#403a2e";g.fillRect(x-24,y-12,48,30);g.strokeStyle="#b6a075";g.lineWidth=2;g.strokeRect(x-24,y-12,48,30);
   let q=g.createRadialGradient(x,y,0,x,y,24);q.addColorStop(0,s.button?"#c5ff9a":"#ffdd8e");q.addColorStop(1,s.button?"#71a942":"#c48139");g.fillStyle=q;g.beginPath();g.ellipse(x,y+(s.button?6:0),17,8,0,Math.PI*2);g.fill()
 }
}function hazard(){
 let b=beam(), x=BEAM;
 g.strokeStyle="#685941";g.lineWidth=6;g.beginPath();g.moveTo(x-58,150);g.lineTo(x-58,b.y-14);g.moveTo(x+58,150);g.lineTo(x+58,b.y-14);g.stroke();
 g.drawImage(art.pan,815,390,98,27,x-75,b.y-26,150,26);g.strokeStyle="#987d53";g.lineWidth=2;g.strokeRect(x-75,b.y-26,150,26);
 let color=b.phase==="safe"?"#87d47a":b.phase==="warn"?"#ffd06b":"#e36b48",a=b.phase==="warn"?.6+.4*Math.sin(s.t*13):.9;
 g.save();g.globalAlpha=a;let r=g.createRadialGradient(x,F-9,1,x,F-9,84);r.addColorStop(0,color+"55");r.addColorStop(1,color+"00");g.fillStyle=r;g.fillRect(x-84,F-35,168,72);g.fillStyle=color;for(let i=0;i<6;i++)g.fillRect(x-65+i*24,F-3,13,3);g.beginPath();g.arc(x,215,7,0,Math.PI*2);g.fill();g.restore();
}
function swingingWeight(){
 let b=pendulum(s.t);g.save();
 // Readable, faint swept arc, with fixed pivot and real moving collision bob.
 g.strokeStyle="#d8bf8350";g.setLineDash([6,8]);g.lineWidth=1.5;g.beginPath();g.arc(PEND_X,PEND_Y,PEND_L,Math.PI/2-.72,Math.PI/2+.72);g.stroke();g.setLineDash([]);
 // The PNG round sphere occupies x0..375, y~125..504; measured center (187.5,314.5).
 // Scale proportional to PEND_R; transform around sphere center (not the whole ring+weight bounding box).
 let im=art.weight, sc=im?PEND_R/(187.5):1, ringDist=im?(314.5-51)*sc:0;
 let rx=b.x-Math.sin(b.angle)*ringDist,ry=b.y-Math.cos(b.angle)*ringDist,cl=PEND_L-ringDist;
 g.strokeStyle="#2a251e";g.lineWidth=8;g.beginPath();g.moveTo(PEND_X,PEND_Y);g.lineTo(rx,ry);g.stroke();g.strokeStyle="#8c7d60";g.lineWidth=3;g.beginPath();g.moveTo(PEND_X,PEND_Y);g.lineTo(rx,ry);g.stroke();
 for(let i=12;i<cl-5;i+=15){let a=i/cl,cx=lerp(PEND_X,rx,a),cy=lerp(PEND_Y,ry,a);g.save();g.translate(cx,cy);g.rotate(-b.angle);g.strokeStyle="#aa9876";g.lineWidth=2;g.beginPath();g.ellipse(0,0,i%30===12?4:2,7,0,0,Math.PI*2);g.stroke();g.restore()}
 if(im){
   g.save();g.translate(b.x,b.y);g.rotate(-b.angle);g.drawImage(im,-187.5*sc,-314.5*sc,im.width*sc,im.height*sc);g.restore()
 }else{
   let r=g.createRadialGradient(b.x-10,b.y-13,1,b.x,b.y,PEND_R);r.addColorStop(0,"#c0aa80");r.addColorStop(.38,"#746850");r.addColorStop(1,"#2b2721");g.fillStyle=r;g.strokeStyle="#3a3025";g.lineWidth=3;g.beginPath();g.arc(b.x,b.y,PEND_R,0,Math.PI*2);g.fill();g.stroke();g.strokeStyle="#b4a07b";g.lineWidth=2;g.beginPath();g.arc(b.x,b.y,PEND_R-6,0,Math.PI*2);g.stroke();g.fillStyle="#443a2b";g.beginPath();g.arc(b.x,b.y,8,0,Math.PI*2);g.fill()
 }g.restore()
}
function movingPlatform(){
 let x=s.platformX,y=s.platformY, im=art.platform, sc=im?PLAT_W/im.width:1;
 // Measured platform ring centers source x26/609,y49. Attach ropes to actual rings before drawing PNG.
 let lx=im?x-PLAT_W/2+26*sc:x-PLAT_W/2+13,rx=im?x-PLAT_W/2+609*sc:x+PLAT_W/2-13,ry=im?y-2+49*sc:y;
 g.strokeStyle="#76644e";g.lineWidth=3.5;g.beginPath();g.moveTo(1205,175);g.lineTo(lx,ry);g.moveTo(1205,175);g.lineTo(rx,ry);g.stroke();
 g.strokeStyle="#c1a47d";g.lineWidth=.85;g.beginPath();g.moveTo(1205,175);g.lineTo(lx,ry);g.moveTo(1205,175);g.lineTo(rx,ry);g.stroke();
 if(im)g.drawImage(im,x-PLAT_W/2,y-2,PLAT_W,im.height*sc);
 else{g.drawImage(art.pan,815,390,98,28,x-PLAT_W/2,y-5,PLAT_W,21);g.strokeStyle="#907650";g.lineWidth=2;g.strokeRect(x-PLAT_W/2,y-5,PLAT_W,21)}
}function pit(){
 let q=g.createLinearGradient(0,F-8,0,H);q.addColorStop(0,"#303039");q.addColorStop(.35,"#12131c");q.addColorStop(1,"#030408");g.fillStyle=q;
 g.beginPath();g.moveTo(PIT_L,F-5);g.lineTo(PIT_L+12,F+21);g.lineTo(PIT_L-5,F+43);g.lineTo(PIT_L+9,F+75);g.lineTo(PIT_L-8,H);g.lineTo(PIT_R+6,H);g.lineTo(PIT_R-12,F+77);g.lineTo(PIT_R+5,F+42);g.lineTo(PIT_R-8,F+20);g.lineTo(PIT_R,F-5);g.closePath();g.fill();stoneRect(PIT_L-16,F,16,92);stoneRect(PIT_R,F,16,92)
}
function drawSafeBypass(){
 if(!campaign)return;
 // Dedicated post-deck lever, physically distinct from Archie's low pressure button.
 let x=LEVER,y=F-83;g.save();g.fillStyle="#3d3224";g.fillRect(x-13,y-17,26,34);g.strokeStyle="#c1a477";g.lineWidth=2;g.strokeRect(x-13,y-17,26,34);
 g.translate(x,y);g.rotate(lerp(-.65,.65,s.bypass));g.strokeStyle="#977342";g.lineWidth=7;g.beginPath();g.moveTo(0,0);g.lineTo(0,-29);g.stroke();g.fillStyle="#b89a5f";g.beginPath();g.arc(0,-30,6,0,Math.PI*2);g.fill();g.restore();
 if(s.deckCrossed){g.save();let glow=g.createRadialGradient(x,y,1,x,y,40);glow.addColorStop(0,s.bypassStarted?"#95dd7370":"#ffe6a25e");glow.addColorStop(1,"#e2af6000");g.fillStyle=glow;g.fillRect(x-45,y-45,90,90);g.restore()}
 if(s.bypass<=0)return;
 // A protected floor bridge deploys from the far side after Maria has cleared the whole obstacle course.
 let full=PIT_R-PIT_L+20,w=full*smooth(s.bypass),left=PIT_R+10-w;
 g.save();g.beginPath();g.rect(left,F-4,w,27);g.clip();
 let piece=full/3;for(let i=0;i<3;i++){let px=PIT_L-10+i*piece;if(art.platform)g.drawImage(art.platform,38,0,art.platform.width-76,art.platform.height,px,F-2,piece+1,19);else{g.fillStyle="#806344";g.fillRect(px,F-2,piece+1,18)}}g.restore()
}function ladderDeck(){
 stoneRect(DECK_L,DECK_Y,DECK_R-DECK_L,232);
 g.drawImage(art.pan,962,488,100,31,DECK_L,DECK_Y-8,DECK_R-DECK_L,14);
 if(campaign&&s.bypass>0){let h=26*smooth(s.bypass),gr=g.createLinearGradient(0,F-h,0,F);gr.addColorStop(0,"#090d13");gr.addColorStop(1,"#26303a");g.fillStyle=gr;g.fillRect(DECK_L,F-h,DECK_R-DECK_L,h);g.strokeStyle="#8d7959";g.lineWidth=2;g.beginPath();g.moveTo(DECK_L,F-h);g.lineTo(DECK_R,F-h);g.stroke();if(s.bypass>=.98){for(let x=DECK_L+18;x<DECK_R-10;x+=62){g.fillStyle="#81ba7766";g.fillRect(x,F-4,17,2)}}}
 // Ladder source extent exactly matches deck lip to floor; keep source proportions and center at LADDER.
 if(art.ladder){
   let top=DECK_Y-164,h=F-top,w=49,x=LADDER-w/2,rail=10,im=art.ladder;
   // Actual ladder image has nine rungs; the approved alternating step has a ~39px reach. Four upper handhold rungs extend above the landing, but climb height remains 232px.
   // Recompose authentic wood rails/rungs at six exact world contact levels, no new art.
   g.drawImage(im,0,55,25,40,x,top,rail,h);
   g.drawImage(im,105,55,25,40,x+w-rail,top,rail,h);
   g.drawImage(im,0,0,25,23,x,top,rail,9);g.drawImage(im,105,0,25,23,x+w-rail,top,rail,9);
   g.drawImage(im,0,595,25,23,x,F-9,rail,9);g.drawImage(im,105,595,25,23,x+w-rail,F-9,rail,9);
   for(let j=1;j<=10;j++){let y=F-(F-DECK_Y)*j/6;g.drawImage(im,0,29,130,26,x,y-5,w,10)}
 }else{
   let left=LADDER-15,right=LADDER+15;
   g.strokeStyle="#3c2c1e";g.lineWidth=9;g.beginPath();g.moveTo(left,F);g.lineTo(left,DECK_Y-14);g.moveTo(right,F);g.lineTo(right,DECK_Y-14);g.stroke();
   g.strokeStyle="#aa8050";g.lineWidth=3;g.beginPath();g.moveTo(left-1,F);g.lineTo(left-1,DECK_Y-14);g.moveTo(right-1,F);g.lineTo(right-1,DECK_Y-14);g.stroke();
   for(let y=F-21;y>DECK_Y-10;y-=26){g.strokeStyle="#624326";g.lineWidth=7;g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();g.strokeStyle="#b88f55";g.lineWidth=2;g.beginPath();g.moveTo(left,y-2);g.lineTo(right,y-2);g.stroke()}
 }
}function checkpointLight(x,y){g.save();let glow=g.createRadialGradient(x,y-16,0,x,y-16,23);glow.addColorStop(0,"#9cf0bd65");glow.addColorStop(1,"#8cffb000");g.fillStyle=glow;g.fillRect(x-25,y-41,50,50);g.fillStyle="#a6e8ac";g.beginPath();g.moveTo(x,y-29);g.lineTo(x+7,y-20);g.lineTo(x,y-11);g.lineTo(x-7,y-20);g.closePath();g.fill();g.restore()}
function shadow(x,y,r){g.fillStyle="#0007";g.beginPath();g.ellipse(x,y+3,r,4,0,0,Math.PI*2);g.fill()}
const panoramaKnots=[[0,0],[530,535],[1120,1205],[1630,1895],[2015,2410],[2172,WORLD]];
function mapPan(x){for(let i=1;i<panoramaKnots.length;i++){let [a,b]=panoramaKnots[i-1],[c,d]=panoramaKnots[i];if(x<=c)return b+(x-a)*(d-b)/(c-a)}return WORLD}
function clockPanorama(){
 const im=art.hq;
 // Continuous horizontal sections of a single source bitmap; adjacent sections share edge pixels.
 // Preserve exact level landmarks while scaling the total art to the tested world width.
 for(let i=1;i<panoramaKnots.length;i++){let [sx,dx]=panoramaKnots[i-1],[ex,exw]=panoramaKnots[i];let sw=ex-sx,dw=exw-dx;
 g.drawImage(im,sx,0,sw,30,dx,0,dw,52);g.drawImage(im,sx,30,sw,im.height-30,dx,52,dw,im.height-30)}
}
function rotatePicturedGear(sx,sy,r,phase){
 let x=mapPan(sx),y=sy+22,sc=(mapPan(sx+r)-mapPan(sx-r))/(2*r);
 g.save();g.translate(x,y);g.scale(sc,1);g.beginPath();g.arc(0,0,r-1,0,Math.PI*2);g.clip();g.rotate(phase);g.globalAlpha=.94;
 g.drawImage(art.hq,sx-r,sy-r,r*2,r*2,-r,-r,r*2,r*2);g.restore()
}function render(dt){
 let follow=s.active==="cat"&&s.released&&!s.phase.startsWith("return_")?k:p;s.cam=lerp(s.cam,clamp(follow.x-W*.43,0,WORLD-W),1-Math.exp(-dt*7));
 g.fillStyle="#111318";g.fillRect(0,0,W,H);g.save();g.translate(-s.cam,0);
 if(art.hq){
   clockPanorama();
   // Rotate only source gear interiors that visibly exist in the new hall, no extra floating gear graphics.
   rotatePicturedGear(742,383,27,s.t*.36);rotatePicturedGear(866,326,62,-s.t*.18);rotatePicturedGear(792,145,22,s.t*.25);
   [[230,249,1],[657,304,2],[1398,305,3],[1903,303,4],[2133,306,5]].forEach(([x,y,i])=>torch(mapPan(x),y+22,i));
 }else{
   panel(art.pan,340,590,1,0,500);panel(art.room,400,760,.77,590,660);panel(art.pan,1200,972,1,1175,500);panel(art.pan,340,440,1,2147,500);
   for(let x of [575,1165,2137])g.drawImage(art.pan,657,0,56,480,x,0,35,553);
   gear(800,170,57,14,s.t*.28);gear(902,151,43,12,-s.t*.36);gear(1205,155,66,15,s.t*.20);gear(1840,158,69,16,-s.t*.25);gear(1952,180,48,12,s.t*.34);
   torch(357,305,1);torch(1106,305,2);torch(1788,303,3);torch(2310,305,4)
 }
 decorTable();pit();drawSafeBypass();gate();button();hazard();movingPlatform();ladderDeck();swingingWeight();checkpointLight(s.checkpoint.x,s.checkpoint.y);
 if(!art.hq&&(s.phase==="exit"||s.done)){g.fillStyle="#080b10";g.beginPath();g.moveTo(EXIT-64,F);g.lineTo(EXIT-64,345);g.quadraticCurveTo(EXIT-64,280,EXIT,240);g.quadraticCurveTo(EXIT+64,280,EXIT+64,345);g.lineTo(EXIT+64,F);g.closePath();g.fill()}
 if(campaign&&s.phase==="release")renderRelease(s.phaseT);
 else if(campaign&&s.phase.startsWith("return_")&&s.phase!=="return_align"){
   if(s.catVisible)drawArchi();
   if(s.phase==="return_remove")bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==="return_don")bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE))
 }else{
   if(!s.done){
      if(p.ground)shadow(p.x,p.y,25);
      if(campaign&&s.mariaStand>=0)renderStand(s.mariaStand);
      else if(campaign&&s.returnIdleUntil>s.t&&p.mode==="idle")bagFrame(BAG_DON,bagDuration(BAG_DON));
      else if(p.mode==="climb")ladderFrame(p.age);
      else if(p.mode==="climb_top")ladderFrame(maria.ladder?maria.ladder.frames.length/maria.ladder.fps:1.1,true);
      else if(!bagCue.drawMaria(g,p.x,p.y))motion.draw(g,p.x,p.y,{alpha:s.phase==="exit"?clamp(1-s.exitAge/1.6,0,1):1,exit:s.phase==="exit",exitTime:s.exitAge,exitDir:Math.sign(EXIT-s.exitStart)||1,empty:!s.catInBag})
   }
   if(!campaign||s.released&&s.catVisible)drawArchi()
 } let a=s.active==="cat"?k:p;if(!s.done&&s.phase==="play"){g.strokeStyle="#e8c77a88";g.lineWidth=1;g.beginPath();g.ellipse(a.x,a.y+3,s.active==="cat"?12:25,4,0,0,Math.PI*2);g.stroke()}
 g.restore();
 g.save();g.globalAlpha=.42;let offset=(s.cam*1.35)%410;for(let i=-1;i<5;i++){let x=i*410-offset;g.strokeStyle="#594330";g.lineWidth=7;g.beginPath();g.moveTo(x,724);g.lineTo(x+28,665);g.stroke();g.strokeStyle="#c1ad8e";g.lineWidth=.85;for(let j=0;j<4;j++){g.beginPath();g.moveTo(x+27,668+j*7);g.quadraticCurveTo(x+87,718-j*8,x+145,681+j*4);g.stroke()}}g.restore();
 let goal=campaign&&s.phase.startsWith("return_")?"Возвращение Арчи в рюкзак":campaign&&!s.released&&!s.button?"Выпустите Арчи из рюкзака":!s.button?"Арчи: нажать кнопку за решёткой":!s.rodePlatform?"Мария: пройдите балку, прыгните на маятник":!s.crossedPit?"Дождаться края и перепрыгнуть с маятника":!s.climbed?"Подняться по лестнице":!s.pendulumPassed?"Пройти мимо маятника в безопасное окно":!s.deckCrossed?"Спрыгнуть с верхней площадки":campaign&&!s.bypassStarted?"Открыть безопасный проход для Арчи":campaign&&s.bypass<.98?"Защитный мост и тоннель открываются":campaign&&!s.reunited?"Арчи: пройти по безопасному мосту и тоннелю":campaign&&!s.catInBag?"Арчи: вернуться в рюкзак":"Найти выход";
 by("hud").innerHTML="07 • Зал часового механизма &nbsp; <strong>"+(s.active==="cat"?"🐾 Арчи":"Мария")+"</strong> &nbsp; "+goal;
 by("help").innerHTML="<kbd>A D / ← →</kbd> движение &nbsp; <kbd>Shift</kbd> бег &nbsp; <kbd>C / ↓</kbd> присед &nbsp; <kbd>Space</kbd> прыжок &nbsp; <kbd>Tab</kbd> герой &nbsp; <kbd>E</kbd> действие &nbsp; <kbd>Q</kbd> нюхать &nbsp; "+(campaign?"<kbd>R</kbd> выпустить / вернуть Арчи &nbsp; <kbd>Backspace</kbd> чекпойнт":"<kbd>R</kbd> чекпойнт");
 let b=beam(),hint=campaign&&s.phase==="release"?"Мария открывает рюкзак…":campaign&&s.phase==="return_align"?"Арчи подходит к Марии…":campaign&&s.phase==="return_remove"?"Мария снимает пустой рюкзак…":campaign&&s.phase==="return_prepare"?"Мария держит открытый рюкзак…":campaign&&s.phase==="return_enter"?"Арчи заходит в рюкзак…":campaign&&s.phase==="return_don"?"Мария надевает полный рюкзак…":canReturn()?"R • вернуться в рюкзак":campaign&&s.deckCrossed&&!s.bypassStarted&&Math.abs(p.x-LEVER)<100?"E • открыть защитный проход":campaign&&s.bypassStarted&&s.bypass<.98?"Мост и низкий тоннель открываются":campaign&&s.bypass>=.98&&!s.reunited&&s.active==="maria"?"Tab • проведите Арчи безопасным путём":campaign&&s.reunited&&!s.catInBag&&s.active==="cat"?"Подойдите ближе к Марии":p.mode==="climb"?"Мария поднимается по лестнице…":p.mode==="climb_top"?"Мария выходит на площадку…":s.failureUntil>s.t?s.failure:s.sniffUntil>s.t?"Арчи исследовал запах":s.active==="cat"&&!s.button&&Math.abs(k.x-BUTTON)<42?"E • нажать кнопку":s.active==="cat"&&k.edge?"Арчи не идёт к балке. Tab • Мария":s.active==="maria"&&!s.button&&Math.abs(p.x-GATE)<120?campaign&&!s.released?"Отойдите немного влево, R • выпустить Арчи":"Tab • Арчи пройдёт снизу":s.active==="maria"&&Math.abs(p.x-BEAM)<165?(b.phase==="safe"?"Зелёный • можно пробежать":b.phase==="warn"?"Жёлтый • балка вот-вот опустится":"Красный • подождите"):p.onPlatform?"Едем! Space + вправо у правого края":s.active==="maria"&&Math.abs(p.x-PIT_L)<150&&!s.crossedPit?"Подождите маятник слева • прыгните":s.active==="maria"&&Math.abs(p.x-LADDER)<80&&!s.climbed?"E • подняться по лестнице":s.active==="maria"&&s.climbed&&!s.pendulumPassed&&p.y<DECK_Y+35?"Маятник: дождитесь, когда груз уйдёт высоко влево, и бегите вправо":s.active==="maria"&&s.deckCrossed&&Math.abs(p.x-EXIT)<100?campaign&&!s.catInBag?"Верните Арчи в рюкзак":"E • выход":"";
 by("hint").textContent=hint;by("hint").style.display=hint&&(s.phase==="play"||s.phase==="release"||s.phase.startsWith("return_"))&&!s.done?"block":"none";
 if(debug){g.fillStyle="#000c";g.fillRect(15,86,465,145);g.fillStyle="#fff";g.font="13px monospace";[JSON.stringify({p:Math.round(p.x),y:Math.round(p.y),k:Math.round(k.x),mode:p.mode}),"Platform "+s.platformX.toFixed(1)+" / "+s.platformY.toFixed(1)+"; beam "+b.phase,"checkpoint: "+s.checkpoint.label+"; hits "+s.hits,"Actual alternating ladder, fixed anchors; step-off provisional"].forEach((v,i)=>g.fillText(v,23,110+25*i))}
 if(s.done){g.fillStyle="#080a10ba";g.fillRect(0,0,W,H);g.fillStyle="#f1d6a5";g.textAlign="center";g.font="bold 44px Georgia";g.fillText("Часовой механизм пройден!",W/2,H/2-20);g.font="20px system-ui";g.fillText(campaign?"Арчи в рюкзаке • защищённый путь и препятствия пройдены":"Арчи помог • балка, движущаяся платформа, лестница и маятник пройдены",W/2,H/2+26);g.font="15px system-ui";g.fillText("Чекпойнты: "+s.hits+" возвращений",W/2,H/2+59);g.textAlign="left"}
}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;if(testManual){requestAnimationFrame(tick);return}update(dt);render(dt);interact=false;swap=false;jump=false;reset=false;sniff=false;releaseEdge=false;requestAnimationFrame(tick)}
addEventListener("keydown",e=>{let k=ArchibaldInput.key(e);if([" ","tab","backspace","arrowleft","arrowright","arrowup","arrowdown"].includes(k))e.preventDefault();if(!keys.has(k)){if(k==="e")interact=true;if(k==="tab")swap=true;if(k===" "||k==="w")jump=true;if(k==="r"){if(campaign)releaseEdge=true;else reset=true}if(k==="backspace")reset=true;if(k==="q")sniff=true;if(k==="f8"){e.preventDefault();debug=!debug}}keys.add(k)});
addEventListener("keyup",e=>keys.delete(ArchibaldInput.key(e)));addEventListener("blur",()=>keys.clear());by("restart").onclick=()=>location.reload();
async function initialize(){
 const base="../concepts/scene-03-fall-and-dungeon/";[art.pan,art.room]=await Promise.all([load(base+"scene-04-dungeon-panorama.png"),load(base+"scene-04a-landing-room.png")]);try{art.hq=await load("scene07-assets/panorama-hq.png")}catch{}
 await MariaTerrainMotion.load();
 await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>["rise","walk","seated"].includes(k)||campaign&&["release","stand"].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load("scene05-assets/"+v.file)}));
 await Promise.all(Object.entries({table:"carved_table",glass:"wine_glass",bottle:"green_bottle",switch:"pressure_switch",grate:"iron_portcullis",weight:"pendulum_weight",platform:"chain_platform",ladder:"wood_ladder"}).map(async([k,v])=>{try{art[k]=await load("generated/props/"+v+".png")}catch{}}));if(window.scene07Ladder){let a=window.scene07Ladder,m=a.meta||{};try{maria.ladder={im:await load(a.path),frames:a.frames.map(f=>f.rect),fps:m.fps||24,anchor:m.anchor||{x:384,y:930},referenceHeight:m.reference_height||700};maria.ladderEmpty={...maria.ladder,im:await load("scene07-assets/ladder_climb_empty_composite.png")}}catch(e){console.warn("Ladder clip",e)}}if(campaign)await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{try{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}catch(e){console.warn("Backpack clip missing",n)}}));await Promise.all([ArchiMotion.load(load),ArchiBagReturn.load(load)]);s.ready=true;last=performance.now();requestAnimationFrame(tick)
}
window.scene07Test={manual:(v)=>{testManual=!!v},state:()=>({...s,p:{...p},k:{...k},motion:motion.info(),panorama:art.hq?"hq":"stitched-fallback",ladderReady:Boolean(maria.ladder&&maria.ladderEmpty),bagReady:bagReady(),canReturn:canReturn(),bagCue:bagCue.info(),bagReturnAssets:ArchiBagReturn.loaded(),bagClips:Object.keys(bags),generated:ArchiMotion.loaded(),props:Object.keys(art).filter(k=>["table","bottle","glass","switch","grate","weight","platform","ladder"].includes(k)),beam:beam(),pendulum:pendulum(s.t),constants:{GATE,BUTTON,LEVER,BEAM,PIT_L,PIT_R,LADDER,DECK_L,DECK_R,DECK_Y,EXIT,F,WORLD,PLAT_W,PEND_X,PEND_Y,PEND_L,PEND_R}}),key:(key,on)=>{key=key.toLowerCase();if(on){keys.add(key);if(key==="e")interact=true;if(key==="tab")swap=true;if(key===" ")jump=true;if(key==="r"){if(campaign)releaseEdge=true;else reset=true}if(key==="backspace")reset=true;if(key==="q")sniff=true}else keys.delete(key)},step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);window.LateAudio?.sample?.();interact=false;swap=false;jump=false;reset=false;sniff=false;releaseEdge=false}render(1/60)}};
initialize().catch(e=>{by("hud").textContent="Ошибка загрузки: "+e.message;console.error(e)});
})();











