(() => {
"use strict";
const W=1287,H=724,F=570,world=2150,GATE=625,GAP_L=1635,GAP_R=1760,EXIT=1995,PLATE=1325,SHELF=1250;
const c=document.querySelector("#cv"),g=c.getContext("2d"),by=id=>document.getElementById(id);
c.width=W*2;c.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const art={}, clips={},catClips={},bagClips={},keys=new Set();
const load=url=>new Promise((res,rej)=>{let im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error(url));im.src=url});
const motion=new MariaTerrainMotion.Controller(145);let motionPhase="",motionActor="",motionStanding=false;
const bagCue=new ArchiBagReturn.Cue();
const p={x:170,y:F,vy:0,ground:true,dir:1,mode:"idle",age:0};
const k={x:219,y:F,dir:1,mode:"seated",age:0,still:0,edge:false};
let s={ready:false,active:"maria",released:false,catInBag:true,catVisible:false,insideBag:false,returnCount:0,phase:"play",phaseT:0,mariaStand:-1,gate:0,gateTriggered:false,object:"shelf",objX:SHELF+19,objY:F-18,objVX:0,objVY:0,crossed:false,bridge:0,reunited:false,sniffed:false,done:false,t:0,cam:0};
let last=0,interact=false,releaseEdge=false,switchEdge=false,jumpEdge=false,sniffEdge=false,debug=false;
const releaseBottom=[752,752,752,752,752,752,752,752,752,752,752,751,750,748,742,733,726,718,713,709,708,708,708,708,708,708,708,708,708,708,708,708,708,708,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710];
const standBottom=[848,848,848,848,848,848,848,848,849,855,866,883,910,930,967,985,997,999,999,999,999,1003,1003,1003,1003];
const SOURCE=.202*145/152;
function duration(name){let a=catClips[name];return a.frames.length/a.fps}
function drawRect(a,r,x,y,w,h,flip=false,alpha=1){g.save();g.globalAlpha=alpha;if(flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(a.im,r.x,r.y,r.w,r.h,0,0,w,h)}else g.drawImage(a.im,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()}
function index(a,t,once=false){let n=Math.floor(Math.max(0,t)*a.fps);return once?Math.min(n,a.frames.length-1):n%a.frames.length}
function mariaSprite(name,t,x,y,once=false,alpha=1){let a=clips[name]||clips.idle,r=a.frames[index(a,t,once)];drawRect(a,r,x-r.w/2,y-r.h,r.w,r.h,false,alpha)}
function releaseSprite(t){
 let a=catClips.release,i=index(a,t,true),r=a.frames[i];drawRect(a,r,p.x-576*SOURCE,F-releaseBottom[i]*SOURCE,1152*SOURCE,768*SOURCE,p.dir<0);
}
function standSprite(t){
 let a=catClips.stand,i=index(a,t,true),r=a.frames[i],sc=.7422512234910277*SOURCE;
 drawRect(a,r,p.x+(149.4567699836868-576)*SOURCE,F-standBottom[i]*sc,1152*sc,1024*sc,p.dir<0);
}
function kittenSprite(which,t,x,y,once=false,reverse=false){
 let a=catClips[which],i=index(a,t,once);if(reverse)i=a.frames.length-1-i;let r=a.frames[i],sc=SOURCE;
 // Reference x128 gives 1:1 alignment with the original release composite; y216 is the shared source floor.
 drawRect(a,r,x-128*sc,y-216*sc,256*sc,256*sc,k.dir<0);
}
const BAG_REMOVE="backpack_remove_empty_R",BAG_DON="backpack_don_full_R";
function bagReady(){return Boolean(bagClips[BAG_REMOVE]&&bagClips[BAG_DON]&&ArchiMotion.ready("rise"))}
function bagDuration(name){let a=bagClips[name];return a.frames.length/a.fps}
function bagFrame(name,t){ArchiBagReturn.drawBag(g,bagClips[name],t,p.x,p.y,s.returnInfo?.side||p.dir||1,145)}
// Project the walking route into the depth of the transverse portal; physics y remains on the floor.
function catGateDy(x){
 if(!art.transverseArch||!art.bentGrate)return 0;
 let blend=s.phase==="return_align"?1-smooth(clamp(s.phaseT/.25,0,1)):s.phase.startsWith("return_")?0:1;
 return -42*blend*smooth(clamp((x-(GATE-165))/175,0,1))*smooth(clamp(((GATE+190)-x)/120,0,1));
}
function drawArchi(){
  const drawLegacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kittenSprite(n,t,k.x,k.y,once,rev));
  if(s.phase==="return_enter"){if(s.returnInfo?.entryStage==="walk")shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,drawLegacy);return}
  g.save();g.translate(0,catGateDy(k.x));
  shadow(k.x,k.y,11);
  if(!(s.phase==="play"&&bagCue.drawCat(g,k.x,k.y)))drawLegacy();
  g.restore();
}
// A bag interaction is allowed on every supported connected floor segment, not only after the puzzle.
function bagBounds(x=p.x){
 let min=30,max=world-35;
 if(s.gate<.92){if(x<GATE)max=Math.min(max,GATE-25);else min=Math.max(min,GATE+25)}
 if(s.bridge<.98){if(x<GAP_L)max=Math.min(max,GAP_L-27);else if(x>GAP_R)min=Math.max(min,GAP_R+27);else return null}
 return {floor:F,min,max};
}
function canReturn(){
 const b=bagBounds();
 return !!b&&bagReady()&&s.phase==="play"&&s.released&&!s.catInBag&&s.mariaStand<0&&!motion.jump&&!motion.crouch&&Math.abs(k.y-F)<3&&ArchiBagReturn.canApproach(p,k,b)&&!["jump","paw","sniff","edge_refuse"].includes(k.mode);
}
function releaseSide(){
 const b=bagBounds();if(!b)return 0;const side=p.dir||1;
 const clear=d=>{const x=p.x+d*(818-576)*SOURCE;return x>=b.min&&x<=b.max};
 return clear(side)?side:clear(-side)?-side:0;
}
function safeRelease(){
 return !!(s.catInBag&&!s.released&&s.active==="maria"&&s.phase==="play"&&p.ground&&Math.abs(p.y-F)<3&&s.mariaStand<0&&!motion.jump&&!motion.crouch&&releaseSide());
}
function returnPhase(name){s.phase=name;s.phaseT=0;}
function startReturn(){
  bagCue.clear();motion.reset();stage(p,"idle");
  s.returnInfo=ArchiBagReturn.begin(p,k,{...bagBounds(),removeClip:bagClips[BAG_REMOVE]});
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
      k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();stage(p,"idle");bagCue.clear(true);returnPhase("play");
    }
  });
}
function updateBagCue(dt){
  if(!s.released||s.catInBag||s.phase!=="play"){bagCue.clear(true);return}
  const dist=Math.abs(k.x-p.x),side=ArchiBagReturn.sideOf(p,k);
  bagCue.update(dt,{eligible:canReturn(),dist,active:s.active,side,
    canReact:s.active==="cat"||["seat","seated","sit","stand","idle"].includes(k.mode)});
}
function shadow(x,y,w=24){g.save();g.fillStyle="#0006";g.beginPath();g.ellipse(x,y+2,w,4,0,0,Math.PI*2);g.fill();g.restore()}
function stage(a,n){if(a.mode!==n){a.mode=n;a.age=0}}
function direction(){return MariaTerrainMotion.axis(keys)}
const run=()=>keys.has("shift");
function near(a,b,dist){return Math.abs(a-b)<dist}
function blockers(old,nx,width,animal){
 if(!animal&&s.gate<.92){
   if(old<=GATE-width&&nx>GATE-width)nx=GATE-width;
   if(old>=GATE+width&&nx<GATE+width)nx=GATE+width;
 }
 return clamp(nx,30,world-35);
}
function mariaUpdate(dt,dir){
 if(s.mariaStand>=0)return;
 const old=p.x, m=motion.drive(dt,{dir,run:run(),crouch:keys.has("c")||keys.has("arrowdown"),jump:jumpEdge,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==="maria"});p.dir=m.dir;
 if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;stage(p,"jump")}
 let nx=blockers(p.x,p.x+m.dx,27,false);p.x=nx;
 if(s.bridge<.98&&p.ground&&p.x>GAP_L-8&&p.x<GAP_R+8){p.ground=false;p.vy=30;stage(p,"fall")}
 if(!p.ground){let before=p.y;p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;
   if(p.vy>=0&&p.y>=F&&before<=F+9&&(s.bridge>=.98||p.x<=GAP_L-8||p.x>=GAP_R+8)){p.y=F;p.vy=0;p.ground=true;if(p.x>=GAP_R+8)s.crossed=true;stage(p,"idle")}
   else if(p.y>H+120){p.x=GAP_L-65;p.y=F;p.vy=0;p.ground=true;stage(p,"idle");motion.reset()}
 }else stage(p,m.mode);motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-old});
}
function catOptions(){
 return {floor:F,min:s.bridge<.98&&k.x>GAP_R?GAP_R+27:30,max:s.bridge>=.98||k.x>GAP_R?world-35:GAP_L-27,gate:GATE,gateClosed:s.gate<.92,crawlNearGate:!(art.transverseArch&&art.bentGrate),run:run(),refuse:s.bridge<.98,legacyRise:duration("rise"),
 onPaw:()=>{if(s.object==="shelf"&&near(k.x,SHELF,36)){s.object="rolling";s.objVX=55;s.objVY=0}},
 onSniff:()=>{s.sniffed=true;s.sniffUntil=s.t+2.6}}
}
function catUpdate(dt,dir){
 let opt=catOptions();
 if(s.active==="cat"){
   if(sniffEdge)ArchiMotion.request(k,"sniff");
   if(jumpEdge&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,"jump");
   if(interactionAllowed())ArchiMotion.request(k,"paw");
 }
 const beforeX=k.x,beforeDepth=catGateDy(k.x);
 ArchiMotion.update(k,dt,dir,opt);
 if(k.mode==="walk"||k.mode==="run"){
   const dx=k.x-beforeX,dy=catGateDy(k.x)-beforeDepth;
   if(dx)k.gaitTravel=(k.gaitTravel||0)+Math.hypot(dx,dy)-Math.abs(dx);
 }
}
function interactionAllowed(){if(interact&&s.active==="cat"&&near(k.x,SHELF,32)&&s.object==="shelf"){k.dir=1;return true}return false}function update(dt){
 s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;let standing=(s.mariaStand??s.standAge??-1)>=0;if(motionPhase!==s.phase||motionActor!==s.active||motionStanding!==standing){motion.reset();motionPhase=s.phase;motionActor=s.active;motionStanding=standing;}
 if(s.done){if(new URLSearchParams(location.search).get("from")==="dungeon"&&s.phaseT>=2.7&&s.catInBag)location.href="scene06-audio.html?from=mechanism";return;}
 if(s.phase.startsWith("return_")){updateReturn(dt);return}
 if(s.phase==="exit"){p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.phaseT/.4,0,1)));if(s.phaseT>=1.8){s.done=true;s.phase="complete"}return}
 if(s.phase==="release"){
  if(s.phaseT>=duration("release")){s.phase="play";s.phaseT=0;s.released=true;s.catInBag=false;s.catVisible=true;s.insideBag=false;s.active="cat";bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode="seated";k.age=0;k.seatNew=false;k.seatClip=null;k.queued=null;k.edge=false;k.jumpStart=undefined;s.mariaStand=0}
  return
 }
 if(s.mariaStand>=0){s.mariaStand+=dt;if(s.mariaStand>=duration("stand")){s.mariaStand=-1;stage(p,"idle")}}
 if(releaseEdge&&canReturn()){startReturn();return} if(releaseEdge&&safeRelease()){p.dir=releaseSide();s.reunited=false;s.catVisible=false;s.insideBag=false;s.phase="release";s.phaseT=0;return}
 if(switchEdge&&s.released&&s.mariaStand<0){s.active=s.active==="cat"?"maria":"cat";if(s.active==="maria")stage(p,"idle")}
 const d=direction();
 if(s.active==="maria"){
    mariaUpdate(dt,d);
    if(s.released)catUpdate(dt,0);
 }else{
    catUpdate(dt,d);
    if(s.mariaStand<0)mariaUpdate(dt,0);
 }
 // Paw contact is triggered by frame 13 of the reviewed sprite, via catOptions().
 if(s.object==="rolling"){
   s.objX+=s.objVX*dt;
   if(s.objX>=SHELF+37){s.objVY+=320*dt;s.objY+=s.objVY*dt}
   if(s.objY>=F-7){s.objY=F-7;s.objVX*=.78;if(s.objX>=PLATE-27){s.object="plate";s.objX=PLATE;s.objY=F-7;s.gateTriggered=true}}
 }
 if(s.gateTriggered)s.gate=Math.min(1,s.gate+dt*.75);if(s.crossed){s.bridge=Math.min(1,s.bridge+dt*.85);if(s.bridge>=.98)k.edge=false;}if(s.released&&s.bridge>=.98&&k.x>GAP_R+15&&Math.abs(k.x-p.x)<105)s.reunited=true;
 updateBagCue(dt);
 if(interact&&s.active==="maria"&&s.gate>=.98&&s.crossed&&s.reunited&&s.catInBag&&s.returnCount>0&&near(p.x,EXIT,85)&&p.ground){s.phase="exit";s.phaseT=0;s.exitStart=p.x;stage(p,"idle")}
}
function panel(im,sx,sw,scale,dx,groundSource){
 const dw=sw*scale,dy=F-groundSource*scale, upper=140;
 g.drawImage(im,sx,0,sw,upper,dx,dy-120,dw,upper*scale+120);
 g.drawImage(im,sx,upper,sw,im.height-upper,dx,dy+upper*scale,dw,(im.height-upper)*scale);
}
function torch(x,y,i){
 let t=s.t*18+i, f=.86+.13*Math.sin(t)+.09*Math.sin(t*1.7);
 g.save();g.globalCompositeOperation="screen";
 let r=g.createRadialGradient(x,y,0,x,y,70*f);r.addColorStop(0,"#ffb35a45");r.addColorStop(.52,"#ec6b1a25");r.addColorStop(1,"#e76b1a00");g.fillStyle=r;g.fillRect(x-85,y-85,170,170);
 g.globalCompositeOperation="source-over";g.translate(x,y);g.scale(f,1+.12*Math.sin(t*1.2));g.fillStyle="#ff9b4a";g.beginPath();g.moveTo(-4,7);g.quadraticCurveTo(-7,-1,0,-15);g.quadraticCurveTo(8,0,3,7);g.fill();g.fillStyle="#fff6bb";g.beginPath();g.ellipse(0,2,2,5,0,0,Math.PI*2);g.fill();g.restore();
}
function drawLegacyGate(){
 let bottom=F-26-s.gate*240,top=bottom-250;
 // Two stone rails embrace grate in the opening. The sprite's genuine pointed tips end exactly at F-26 when closed.
 for(const x of [GATE-63,GATE+46])g.drawImage(art.pan,620,180,60,316,x,235,34,335);
 g.save();g.beginPath();g.rect(GATE-61,245,120,350);g.clip();
 if(art.grate){
   g.drawImage(art.grate,GATE-56,bottom-272,112,272)
 }else{
   let metal=g.createLinearGradient(GATE-52,0,GATE+52,0);metal.addColorStop(0,"#242321");metal.addColorStop(.5,"#a69878");metal.addColorStop(1,"#211d19");g.strokeStyle=metal;g.lineWidth=7;
   for(let i=0;i<6;i++){let x=GATE-48+i*19;g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom-9);g.stroke();g.fillStyle="#665944";g.beginPath();g.moveTo(x-4,bottom-13);g.lineTo(x+4,bottom-13);g.lineTo(x,bottom);g.fill()}
   g.strokeStyle="#4a4133";g.lineWidth=10;for(let yy of [top+22,bottom-30,bottom-115]){g.beginPath();g.moveTo(GATE-54,yy);g.lineTo(GATE+54,yy);g.stroke()}
 }
 g.restore();
 if(art.grate)g.drawImage(art.grate,0,35,art.grate.width,35,GATE-70,246,140,26);
 else{let beam=g.createLinearGradient(0,242,0,275);beam.addColorStop(0,"#292522");beam.addColorStop(.5,"#99836a");beam.addColorStop(1,"#30271e");g.fillStyle=beam;g.fillRect(GATE-70,246,140,26);g.strokeStyle="#1d1915";g.lineWidth=3;g.strokeRect(GATE-70,246,140,26)}
}
// Stationary transverse arch: the near column is exactly on the front lip of the walkway.
// The portal is foreshortened across depth, not a door on the rear wall.
const gateArtBox={x:GATE-93,y:F-425,w:233,h:425,pierSourceW:306};
const grateArtBox={x:GATE-20,y:F-316,w:111,h:316,lift:180};
function drawGate(){
 if(!art.transverseArch||!art.bentGrate){drawLegacyGate();return;}
 const a=gateArtBox,b=grateArtBox;
 // A small anchored contact shadow keeps the near pier rooted to the front of the floor.
 g.save();g.fillStyle="#09070465";g.beginPath();g.ellipse(a.x+39,F+1,36,6,0,0,Math.PI*2);g.fill();g.restore();
 drawProjectedGrate();
 g.drawImage(art.transverseArch,a.x,a.y,a.w,a.h);
}
function drawProjectedGrate(){
 if(!art.bentGrate||!art.transverseArch)return;
 const a=gateArtBox,b=grateArtBox;
 g.save();g.beginPath();g.moveTo(b.x-6,a.y+28);g.lineTo(b.x+b.w+13,a.y+110);g.lineTo(b.x+b.w+13,F-25);g.lineTo(b.x-6,F+4);g.closePath();g.clip();
 g.drawImage(art.bentGrate,b.x,b.y-b.lift*s.gate,b.w,b.h);g.restore();
}
function drawGateOcclusion(){
 // The near straight bars temporarily occlude the cat on approach; the three bent bars leave the gap.
 if(!s.released||!s.catVisible||s.gate>=.92||k.x<GATE-80||k.x>GATE+44)return;
 const x=k.x,y=k.y+catGateDy(x);g.save();g.beginPath();g.rect(x-43,y-49,86,52);g.clip();drawProjectedGrate();
 const a=gateArtBox;g.drawImage(art.transverseArch,a.x,a.y,a.w,a.h);g.restore();
}
function drawNearGatePier(){
 if(!art.transverseArch||!art.bentGrate)return;
 const a=gateArtBox,im=art.transverseArch,sw=Math.min(a.pierSourceW,im.width);
 // Draw only the original alpha silhouette of the front pier AFTER the characters.
 // No transparent rectangle or screen-space fade. Archie emerges naturally from behind masonry.
 g.drawImage(im,0,0,sw,im.height,a.x,a.y,a.w*sw/im.width,a.h);
}
function drawDecorTable(){
 if(!art.table)return;
 // Rear-plane decorative furniture: its source aspect ratio is retained and collision remains unchanged.
 let x=1018,w=148,h=w*art.table.height/art.table.width,y=F-28-h;
 g.drawImage(art.table,x-w/2,y,w,h);
 if(art.glass){let gh=17,gw=gh*art.glass.width/art.glass.height;g.drawImage(art.glass,x+30,y-gh+3,gw,gh)}
}
function drawProp(){
 let x=SHELF, top=F-18;
 // Keep the low shelf at reachable cat-paw height; the full-size carved table is decorative.
 g.drawImage(art.pan,814,390,98,100,x-35,top,70,18);
 g.fillStyle="#2a2119";g.fillRect(x-39,top-5,78,5);g.strokeStyle="#a58a58";g.lineWidth=2;g.beginPath();g.moveTo(x-38,top-5);g.lineTo(x+38,top-5);g.stroke();
 if(art.switch){
   // Perspective-flattened floor switch, same 58px player-visible footprint, unchanged trigger coordinates.
   let h=18,y=F-12+(s.gateTriggered?3:0);
   g.drawImage(art.switch,PLATE-29,y,58,h);
   if(s.gateTriggered){g.save();let glow=g.createRadialGradient(PLATE,F-6,1,PLATE,F-6,36);glow.addColorStop(0,"#a9ee9560");glow.addColorStop(1,"#86cf6000");g.fillStyle=glow;g.fillRect(PLATE-36,F-31,72,48);g.restore()}
 }else{
   let plate=s.gateTriggered?"#bba46d":"#6a5a38";g.fillStyle="#29231c";g.fillRect(PLATE-31,F-3,62,7);g.fillStyle=plate;g.fillRect(PLATE-29,F-8+(s.gateTriggered?3:0),58,5)
 }
 if(art.bottle){
   let h=23,w=h*art.bottle.width/art.bottle.height;
   if(s.object==="shelf")g.drawImage(art.bottle,s.objX-w/2,s.objY-h,w,h);
   else{let tilt=s.object==="plate"?Math.PI/2:clamp((s.objX-(SHELF+19))/32,0,1)*Math.PI/2;g.save();g.translate(s.objX,s.objY-6);g.rotate(tilt);g.drawImage(art.bottle,-w/2,-h/2,w,h);g.restore()}
 }else{g.fillStyle="#b98446";g.beginPath();g.arc(s.objX,s.objY-6,7,0,Math.PI*2);g.fill();g.strokeStyle="#e9c27e";g.lineWidth=1.5;g.beginPath();g.arc(s.objX,s.objY-6,4,0,Math.PI);g.stroke();g.fillStyle="#f1d7ad";g.fillRect(s.objX-2,s.objY-11,2,2)}
 if(s.object==="shelf"&&s.active==="cat"){let a=.35+.6*(Math.sin(s.t*4)+1)/2;g.save();g.globalAlpha=a;g.fillStyle="#fff2b0";g.beginPath();g.moveTo(s.objX+5,s.objY-36);g.lineTo(s.objX+7,s.objY-30);g.lineTo(s.objX+13,s.objY-28);g.lineTo(s.objX+7,s.objY-26);g.lineTo(s.objX+5,s.objY-20);g.lineTo(s.objX+3,s.objY-26);g.lineTo(s.objX-3,s.objY-28);g.lineTo(s.objX+3,s.objY-30);g.closePath();g.fill();g.restore()}
}function drawBridge(){
 if(s.bridge<=0)return;
 let full=GAP_R-GAP_L+14,w=full*smooth(s.bridge),x=GAP_R+7-w;
 if(art.platform){
   // Slide one rigid board from the right, instead of stretching it while deploying. Crop off end rings for a clean bridge.
   g.save();g.beginPath();g.rect(GAP_L-7,F-4,full,25);g.clip();
   g.drawImage(art.platform,38,0,art.platform.width-76,art.platform.height,x,F-2,full,20);g.restore()
 }else{
   g.drawImage(art.pan,814,390,98,28,x,F-6,w,18);g.strokeStyle="#b3976c";g.lineWidth=2;g.strokeRect(x,F-6,w,18);
   for(let xx=x+9;xx<GAP_R+4;xx+=23){g.strokeStyle="#53432d";g.beginPath();g.moveTo(xx,F-5);g.lineTo(xx,F+10);g.stroke()}
 }
}function background(){
 g.fillStyle="#111318";g.fillRect(0,0,W,H);
 g.save();g.translate(-s.cam,0);
 if(art.hq){
   // Dedicated seamless 2172x724 panorama mapped to 2150 world units, floor aligned to F=570.
   // Only the top 30 source pixels are extended 22px to avoid an empty strip above the arches.
   g.drawImage(art.hq,0,0,art.hq.width,30,0,0,world,52);
   g.drawImage(art.hq,0,30,art.hq.width,art.hq.height-30,0,52,world,art.hq.height-30);
 }else{
   panel(art.pan,340,590,1,0,500);panel(art.room,400,760,.77,590,660);panel(art.pan,1200,972,1,1175,500);
   for(let x of [575,1165])g.drawImage(art.pan,657,0,56,480,x,0,35,553)
 }
 // Actual floor gap across the entire lane. It cannot be bypassed in the foreground.
 let pit=g.createLinearGradient(0,F-17,0,H);pit.addColorStop(0,"#262b31");pit.addColorStop(.38,"#090d14");pit.addColorStop(1,"#03060a");g.fillStyle=pit;
 g.beginPath();g.moveTo(GAP_L,F-7);g.lineTo(GAP_L+8,F+12);g.lineTo(GAP_L-3,F+31);g.lineTo(GAP_L+7,F+54);g.lineTo(GAP_L-8,F+75);g.lineTo(GAP_L-3,H);g.lineTo(GAP_R+4,H);g.lineTo(GAP_R-9,F+86);g.lineTo(GAP_R+3,F+60);g.lineTo(GAP_R-7,F+35);g.lineTo(GAP_R+2,F+12);g.lineTo(GAP_R,F-7);g.closePath();g.fill();
 for(const [x,side] of [[GAP_L,-1],[GAP_R,1]]){g.save();g.beginPath();g.moveTo(x,F-6);g.lineTo(x+side*24,F-3);g.lineTo(x+side*21,F+29);g.lineTo(x+side*10,F+57);g.lineTo(x+side*17,F+94);g.lineTo(x+side*3,F+101);g.lineTo(x,F+75);g.lineTo(x-side*3,F+51);g.lineTo(x+side*5,F+29);g.closePath();g.clip();g.drawImage(art.pan,962,420,55,72,x+Math.min(0,side*26),F-6,26,110);g.restore()}
 if(art.hq){let sc=world/art.hq.width;[[818,289,1],[1309,297,2],[1800,293,3],[2113,304,4]].forEach(([x,y,i])=>torch(x*sc,y+22,i));g.save();g.globalCompositeOperation="screen";let x=334*sc,y=248+22,r=g.createRadialGradient(x,y,0,x,y,41);r.addColorStop(0,"#ffca6738");r.addColorStop(1,"#e7781a00");g.globalAlpha=.72+.18*Math.sin(s.t*12);g.fillStyle=r;g.fillRect(x-45,y-45,90,90);g.restore()}else {[[357,305,1],[1106,305,2],[1788,303,3]].forEach(a=>torch(...a))}
 drawDecorTable();drawGate();drawProp();drawBridge();
 if(!art.hq&&(s.phase==="exit"||s.done)){g.fillStyle="#070b10";g.beginPath();g.moveTo(EXIT-65,F-15);g.lineTo(EXIT-65,340);g.quadraticCurveTo(EXIT-64,278,EXIT,249);g.quadraticCurveTo(EXIT+64,278,EXIT+65,340);g.lineTo(EXIT+65,F-15);g.closePath();g.fill()}
 if(s.phase==="release")releaseSprite(s.phaseT);
 else if(s.phase.startsWith("return_")&&s.phase!=="return_align"){
   if(s.catVisible)drawArchi();
   if(s.phase==="return_remove")bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==="return_don")bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE));
 }
 else{
   if(p.ground&&!s.done&&s.phase!=="exit")shadow(p.x,p.y);
   if(!s.done){if(s.mariaStand>=0)standSprite(s.mariaStand);else if(s.returnIdleUntil>s.t&&p.mode==="idle")bagFrame(BAG_DON,bagDuration(BAG_DON));
    else if(!bagCue.drawMaria(g,p.x,p.y)){let n=p.mode==="walk"?"walk_"+(p.dir>0?"R":"L"):p.mode==="run"?"run_"+(p.dir>0?"R":"L"):p.mode==="jump"||p.mode==="fall"?"jump_"+(p.dir>0?"R":"L"):"idle";motion.draw(g,p.x,p.y,{alpha:s.phase==="exit"?clamp(1-s.phaseT/1.6,0,1):1,exit:s.phase==="exit",exitTime:s.phaseT,exitDir:p.x>=s.exitStart?1:-1,empty:!s.catInBag})}
   }
   if(s.released&&s.catVisible)drawArchi();
 }
 // selected character marker, subtle golden circle while controls change.
 let a=s.active==="cat"&&s.released?k:p;if(s.phase==="play"){g.strokeStyle="#e8c77a77";g.lineWidth=1;g.beginPath();g.ellipse(a.x,a.y+3+(a===k?catGateDy(k.x):0),s.active==="cat"?12:25,4,0,0,Math.PI*2);g.stroke()}
 drawGateOcclusion();
 drawNearGatePier();
 g.restore();
 // Foreground web/fence plane with faster tracking and translucent strands.
 g.save();g.globalAlpha=.48;let offset=(s.cam*1.43)%390;for(let i=-1;i<5;i++){let x=i*390-offset, baseY=674;g.strokeStyle="#5c4632";g.lineWidth=7;g.beginPath();g.moveTo(x,724);g.lineTo(x+27,baseY);g.stroke();g.strokeStyle="#b4a591";g.lineWidth=.85;for(let j=0;j<4;j++){g.beginPath();g.moveTo(x+27,baseY+j*8);g.quadraticCurveTo(x+86,724-j*9,x+148,baseY+12+j*4);g.stroke()}}g.restore();
}
function render(dt){
 let follow=s.active==="cat"&&s.released&&!s.phase.startsWith("return_")?k:p;let target=clamp(follow.x-W*.43,0,world-W);s.cam=lerp(s.cam,target,1-Math.exp(-dt*7));
 background();
 let goal=s.phase.startsWith("return_")?"Возвращение Арчи в рюкзак":!s.gateTriggered?(s.catInBag?"Выпустите котёнка, чтобы открыть решётку":"Котёнок: пройдите через проём в решётке и сбросьте груз"):s.gate<.98?"Решётка поднимается":!s.crossed?"Мария: пройдите через решётку и перепрыгните провал":s.bridge<.98?"Мост выдвигается для Арчи":s.catInBag?"Мария: пройдите дальше":!s.reunited?"Верните Арчи к Марии по мостику":"Арчи: вернитесь к Марии в рюкзак";
 by("hud").innerHTML="05 • Комната механизма &nbsp; <strong>"+(s.active==="cat"?"🐾 Котёнок":"Мария")+"</strong> &nbsp; "+goal;
 by("help").innerHTML="<kbd>A D / ← →</kbd> движение &nbsp; <kbd>C / ↓</kbd> присед &nbsp; <kbd>Shift</kbd> бег &nbsp; <kbd>Space</kbd> безопасный прыжок &nbsp; <kbd>R</kbd> выпустить / вернуть Арчи &nbsp; <kbd>Tab</kbd> сменить героя &nbsp; <kbd>E</kbd> действие &nbsp; <kbd>Q</kbd> нюхать";
 let hint=s.phase==="return_align"?"Арчи подходит к Марии…":s.phase==="return_remove"?"Мария снимает пустой рюкзак…":s.phase==="return_prepare"?"Мария держит открытый рюкзак…":s.phase==="return_enter"?"Арчи заходит в рюкзак…":s.phase==="return_don"?"Мария надевает полный рюкзак…":canReturn()?"R • вернуться к Марии в рюкзак":s.reunited&&!s.catInBag&&s.active==="cat"?"Подойдите ближе к Марии":s.phase==="release"?"Мария открывает рюкзак…":!s.released&&!s.gateTriggered&&near(p.x,GATE,150)?"R • Выпустить Арчи":s.active==="cat"&&k.edge?"Мяу! Котёнок дальше не пойдёт":s.sniffUntil>s.t?"Арчи исследовал запах":s.crossed&&s.bridge<.98?"Мостик выдвигается, чтобы Арчи мог пройти":s.crossed&&!s.reunited&&s.active==="maria"?"Tab • проведите Арчи по мостику к Марии":s.active==="cat"&&near(k.x,SHELF,32)&&s.object==="shelf"?"E • столкнуть груз на плиту":s.active==="cat"&&near(k.x,SHELF,80)&&s.object==="shelf"?"Подойдите ближе к грузу":s.gate>=.98&&s.active==="cat"?"Tab • управление Марией":s.active==="maria"&&near(p.x,GAP_L,170)&&!s.crossed?"Space + вправо • перепрыгнуть провал":s.active==="maria"&&s.crossed&&near(p.x,EXIT,90)?s.catInBag&&s.returnCount>0?"E • пройти дальше вместе":"Сначала верните Арчи в рюкзак":"";
 by("hint").textContent=hint;by("hint").style.display=hint&&s.phase!=="exit"&&!s.done?"block":"none";
 if(debug){g.fillStyle="#000c";g.fillRect(14,86,450,132);g.fillStyle="#fff";g.font="13px monospace";[JSON.stringify({p:Math.round(p.x),k:Math.round(k.x),mode:k.mode}),"Six reviewed motions loaded; stand-up from new seat reversed provisionally","Gate gap 26px | crouching cat ~20px | Maria 152px","Gate "+s.gate.toFixed(2)+"; prop "+s.object+"; crossed "+s.crossed].forEach((v,i)=>g.fillText(v,22,108+25*i))}
 if(s.done){g.fillStyle="#090b10bd";g.fillRect(0,0,W,H);g.fillStyle="#f1d6a5";g.textAlign="center";g.font="bold 44px Georgia";g.fillText("Команда справилась!",W/2,H/2-20);g.font="20px system-ui";g.fillText("Котёнок открыл проход • Мария преодолела препятствие",W/2,H/2+24);g.font="15px system-ui";g.fillText("Арчи в рюкзаке, Мария готова к следующему испытанию.",W/2,H/2+60);g.textAlign="left"}
}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;update(dt);render(dt);interact=false;releaseEdge=false;switchEdge=false;jumpEdge=false;sniffEdge=false;requestAnimationFrame(tick)}
addEventListener("keydown",e=>{let key=ArchibaldInput.key(e);if([" ","tab","arrowleft","arrowright","arrowup","arrowdown"].includes(key))e.preventDefault();if(!keys.has(key)){if(key==="r")releaseEdge=true;if(key==="tab")switchEdge=true;if(key==="e")interact=true;if(key==="q")sniffEdge=true;if(key===" "||key==="w"||key==="arrowup")jumpEdge=true;if(key==="f8"){e.preventDefault();debug=!debug}}keys.add(key)});
addEventListener("keyup",e=>keys.delete(ArchibaldInput.key(e)));addEventListener("blur",()=>keys.clear());by("restart").onclick=()=>location.reload();
async function initialize(){
 const base="../concepts/scene-03-fall-and-dungeon/";
 [art.pan,art.room]=await Promise.all([load(base+"scene-04-dungeon-panorama.png"),load(base+"scene-04a-landing-room.png")]);try{art.hq=await load("scene05-assets/panorama-hq.png")}catch{}
 await Promise.all([["transverseArch","scene05-transverse-arch.png"],["bentGrate","scene05-bent-portcullis.png"]].map(async([k,v])=>{try{art[k]=await load("scene05-assets/"+v);await art[k].decode()}catch(e){console.warn("Transverse gate asset",k,e)}}));
 await Promise.all(Object.entries(window.dungeonExisting).filter(([k])=>["idle","walk_R","walk_L","run_R","run_L","jump_R","jump_L"].includes(k)).map(async([k,v])=>clips[k]={...v,im:await load("dungeon-assets/"+v.file)}));
 await Promise.all(Object.entries(window.scene05Cat).map(async([n,v])=>catClips[n]={...v,im:await load("scene05-assets/"+v.file)}));
 await Promise.all(Object.entries({table:"carved_table",glass:"wine_glass",bottle:"green_bottle",switch:"pressure_switch",grate:"iron_portcullis",platform:"chain_platform"}).map(async([k,v])=>{try{art[k]=await load("generated/props/"+v+".png")}catch{}}));await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{try{let m=v.meta||{};bagClips[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}catch(e){console.warn("Backpack clip missing",n)}}));await Promise.all([ArchiMotion.load(load),MariaTerrainMotion.load(),ArchiBagReturn.load(load)]);s.ready=true;last=performance.now();requestAnimationFrame(tick)
}
window.scene05Test={state:()=>({...s,p:{...p},mariaMotion:motion.info(),k:{...k},panorama:art.hq?"hq":"stitched-fallback",bagClips:Object.keys(bagClips),bagReady:bagReady(),canReturn:canReturn(),bagCue:bagCue.info(),bagReturnAssets:ArchiBagReturn.loaded(),generated:ArchiMotion.loaded(),props:Object.keys(art).filter(k=>["table","bottle","glass","switch","grate","platform"].includes(k)),catGateDepth:catGateDy(k.x),gateArt:{ready:!!(art.transverseArch&&art.bentGrate),arch:gateArtBox,grate:grateArtBox,dy:-grateArtBox.lift*s.gate},constants:{GATE,GAP_L,GAP_R,EXIT,SHELF,PLATE,F,world}}),key:(key,on)=>{key=key.toLowerCase();if(on){keys.add(key);if(key==="r")releaseEdge=true;if(key==="tab")switchEdge=true;if(key==="e")interact=true;if(key==="q")sniffEdge=true;if(key===" ")jumpEdge=true;}else keys.delete(key)},step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);window.LateAudio?.sample?.();interact=false;releaseEdge=false;switchEdge=false;jumpEdge=false;sniffEdge=false;}render(1/60)}};
initialize().catch(e=>{by("hud").textContent="Ошибка загрузки: "+e.message;console.error(e)});
})();










