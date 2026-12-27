
/* Shared terrain-aware Maria controller. The bridge state machine is authoritative
   for all standing, walking, accelerating, braking and turn poses and velocities.
   The room supplies only collision surfaces and physical landing. */
(()=>{
"use strict";
const HEIGHT=145, DT=1/240, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lr=d=>d<0?"left":"right";
let loadPromise;const crouchImages={},fallImages={};
// Real approved fall sprites. Measured visible sole/bottom row per source frame at alpha > 64.
// All air/impact poses use the same physical world foot and standing reference, never a floating atlas pivot.
const fallRig={
 fall_entry:{w:640,h:640,n:20,ref:450,ax:320,ay:590,feet:[589,565,538,515,499,482,477,474,474,477,479,484,488,493,498,504,508,516,521,528]},
 fall_loop:{w:768,h:1024,n:22,ref:800,ax:384,ay:970,feet:[898,900,904,897,898,897,901,902,902,905,898,898,898,905,902,902,901,897,898,897,904,900]},
 fall_land:{w:768,h:1024,n:20,ref:800,ax:384,ay:970,feet:[898,911,934,947,948,950,954,966,968,970,969,969,969,969,969,969,969,969,969,969]},
 fall_recovery:{w:768,h:1024,n:37,ref:800,ax:384,ay:970,feet:[969,969,969,969,969,969,964,953,948,946,946,946,946,946,946,947,947,947,947,947,947,949,950,952,952,951,953,956,959,962,963,965,967,968,969,970,970]}
};
const loadAir=key=>{let im=new Image();im.src="generated/maria/"+key+".png";return im.decode().then(()=>{fallImages[key]=im})};
function load(){return loadPromise??=Promise.all([MariaBridgeMotion.load(HEIGHT),loadAir("fall_entry"),loadAir("fall_loop"),...Object.entries(window.scene06MariaSpecial||{}).map(async([k,v])=>{let im=new Image();im.src=v.file;await im.decode();crouchImages[k]=im;})]);}
function airPose(age){return age<.58?{key:"fall_entry",frame:Math.min(16,Math.floor(age*28)),state:"fall_air",fallCustom:true}:{key:"fall_loop",frame:Math.floor((age-.58)*12)%fallRig.fall_loop.n,state:"fall_air",fallCustom:true};}
function footAnchor(key,i,fallback){return fallRig[key]?.feet[clamp(i,0,fallRig[key].feet.length-1)]??fallback;}
function drawAir(ctx,p,x,y,height,alpha){let d=fallRig[p.key],im=fallImages[p.key];if(!d||!im)return false;let i=clamp(p.frame,0,d.n-1),sc=height/d.ref;ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(im,(i%7)*d.w,Math.floor(i/7)*d.h,d.w,d.h,-d.ax*sc,-footAnchor(p.key,i,d.ay)*sc,d.w*sc,d.h*sc);ctx.restore();return true;}
function axis(keys){let direction=0;for(const k of keys){let n=String(k).toLowerCase();if(n==="a"||n==="arrowleft"||n==="keya")direction=-1;else if(n==="d"||n==="arrowright"||n==="keyd")direction=1;}return direction}
class Controller{
 constructor(height=HEIGHT){this.height=height;this.reset();}
 reset(){this.groundMotion=new MariaBridgeMotion.FlatMaria(8*this.height,this.height);this.jump=null;this.crouch=null;this.last=null;this.lastGroundY=null;this.fall=null;this.blocked=false;this.pose={key:"idle_front",frame:MariaBridgeMotion.meta.idle_front.firstIdle||1,state:"idle"};this.direction=1;}
 ground(dt,dir,run){
  const f=this.groundMotion,m=f.m;
  // Rebase before each step: source bridge has bounded width, rooms need arbitrary world widths.
  m.x=8;m.y=0;m.floor=0;m.done=false;
  const held=new Set();if(dir)held.add(dir<0?"KeyA":"KeyD");if(run)held.add("ShiftLeft");
  f.step(dt,held,0,17*this.height);
  if(m.face)this.direction=m.face;this.pose={key:m.key,frame:m.fr,state:m.state};
  return (m.x-8)*this.height;
 }
 startJump(dir,fast){
  const m=this.groundMotion.m;
  const d=dir||(m.state==="move"?m.face:0),run=!!d&&(fast||(m.state==="move"&&m.gait==="run"));
  const type=d?(run?"run":"walk"):"stand",key=d?"jump_"+type+"_"+lr(d):"jump_front",meta=MariaBridgeMotion.meta[key];
  // Preserve the established height, but do not slow forward motion in the air.
  // A shorter, stronger parabolic arc gives the same level geometry and a naturally quicker animation.
  const lead=d?(run?.105:.185):.21,oldVelocity=run?570:d?540:520,peak=oldVelocity*oldVelocity/(2*1180);
  const flight=d?.68:2*oldVelocity/1180,gravity=d?8*peak/(flight*flight):1180,velocity=gravity*flight/2;
  const speed=d*(run?2.45:.80)*this.height;
  this.jump={type,key,d,stage:"lead",elapsed:0,lead,post:d?(run?.133:.16):.22,velocity,gravity,flight,speed,
    distance:speed*flight,leadDX:d*(run?.20:.072)*this.height,airAge:0,launchY:null};
  this.direction=d||this.direction;this.fall=null;this.pose={key,frame:1,state:"jump_anticipation"};
 }
 drive(dt,o){
  const {ground,x,y,vy}=o;let dir=o.active===false?0:(o.dir||0),fast=o.active!==false&&!!o.run;
  if(this.last&&Math.abs(x-this.last.x)>100&&ground)this.reset();
  const wantCrouch=o.active!==false&&!!o.crouch;
  // A non-jump ledge drop gets its own short, grounded recovery. This never borrows
  // the seated hay ending: reuse the true original standing contact/release section.
  if(ground&&!this.jump&&this.fall?.stage==="land"){
   let f=this.fall;f.age+=dt;if(o.jump&&o.active!==false)f.queuedJump=true;
   const u=clamp(f.age/f.duration,0,1),n=MariaBridgeMotion.meta.jump_front.n;
   this.pose={key:"jump_front",frame:Math.min(n,f.start+Math.floor(u*(n-f.start+1))),state:"fall_landing"};
   const dx=dir*(fast?2.4:.80)*this.height*dt*clamp((u-.55)/.45,0,1);
   this.last={x,y};
   if(u>=1){const queued=f.queuedJump;this.fall=null;this.groundMotion.m.place(0,8);if(queued)this.startJump(dir,fast);else if(dir)this.groundMotion.m.move(dir,fast?"run":"walk");}
   return {dx,launch:false,dir:dir||this.direction,mode:"fall"};
  }
  if(ground&&!this.jump&&crouchImages.crouch_transition_R&&(wantCrouch||this.crouch)){
   if(!this.crouch)this.crouch={mode:"down",age:0,dir:dir||this.direction};
   const q=this.crouch;q.age+=dt;let dx=0,key="crouch_transition_R",frame=13,flip=q.dir<0;
   if(q.mode==="down"){frame=Math.min(13,Math.floor(q.age/.52*14));if(q.age>=.52){q.mode="hold";q.age=0;}}
   else if(q.mode==="up"){frame=Math.min(28,16+Math.floor(q.age/.36*13));if(q.age>=.36){this.crouch=null;this.groundMotion.m.place(0,8);}}
   else if(!wantCrouch){q.mode="up";q.age=0;frame=16;}
   else if(dir){if(q.dir!==dir||q.mode!=="walk"){q.dir=dir;q.mode="walk";q.age=0;}key=dir<0?"crouch_walk_L":"crouch_walk_R";frame=Math.floor(q.age*12)%window.scene06MariaSpecial[key].frames.length;flip=false;dx=dir*72*dt;}
   else {q.mode="hold";q.age=0;}
   this.direction=q.dir;this.pose={key,frame,state:"crouch_"+q.mode,flip,custom:true};this.last={x,y};return {dx,launch:false,dir:q.dir,mode:"crouch"};
  }
  if(ground&&o.jump&&o.active!==false&&!this.jump){this.startJump(dir,fast);}
  // A real jump keeps its authored takeoff/flight if it returns to the same floor.
  // Once descending below the takeoff plane into a lower level, it becomes a proper fall.
  if(this.jump?.stage==="air"&&!ground&&vy>0&&y>(this.jump.launchY??y)+16){
   let j=this.jump;this.fall={stage:"air",age:.08,originY:j.launchY,drop:y-j.launchY,peakVy:vy,carry:j.speed};
   this.jump=null;
  }
  if(this.jump){
   let j=this.jump,m=MariaBridgeMotion.meta[j.key],a=m.arc;let dx=0,launch=false;
   j.elapsed+=dt;
   if(j.stage==="lead"){
    if(!ground){j.stage="air";j.elapsed=0;j.airAge=0;j.launchY=y;}
    else {
     const f=clamp(j.elapsed/j.lead,0,1);dx=j.leadDX*dt/j.lead;
     this.pose={key:j.key,frame:Math.min(a.off,1+Math.floor(f*(a.off-1))),state:"jump_anticipation"};
     if(j.elapsed>=j.lead){j.stage="air";j.elapsed=0;j.airAge=0;j.launchY=y;launch=true;}
    }
   }else if(j.stage==="air"){
    // Align takeoff, apex, and landing poses to ACTUAL descent/contact, including moving platforms.
    j.airAge+=dt;
    const u=clamp((vy+j.velocity)/(2*j.velocity),0,1);
    this.pose={key:j.key,frame:Math.min(a.touch-1,a.off+Math.floor((a.touch-a.off)*u)),state:"jump_air"};
    dx=j.speed*dt;
   }else if(j.stage==="post"){
    const f=clamp(j.elapsed/j.post,0,1);this.pose={key:j.key,frame:Math.min(m.n,a.touch+Math.floor(f*(m.n-a.touch))),state:"jump_landing"};
    // Blend momentum from landing into the direction the player is now holding.
    const blend=1-f,target=dir*(fast?2.4:.80)*this.height;dx=(j.speed*blend+target*(1-blend))*dt;
    if(f>=1){const m=this.groundMotion.m;m.place(0,8);if(dir)m.move(dir,fast?"run":"walk");this.jump=null;this.fall=null;}
   }
   this.last={x,y};return {dx,launch,velocity:j.velocity,dir:j.d||this.direction,mode:"jump"};
  }
  if(!ground){
   // A ledge, lifting platform or descending stair may remove support with no jump command.
   // Short drops use just the needed early opening poses; long drops continue into the real windfall loop.
   if(!this.fall||this.fall.stage!=="air"){this.fall={stage:"air",age:0,originY:this.lastGroundY??y,drop:0,peakVy:0};this.crouch=null}
   let f=this.fall;f.age+=dt;f.drop=Math.max(f.drop,y-f.originY,0);f.peakVy=Math.max(f.peakVy,vy||0);
   this.pose=airPose(f.age);
   let target=dir*(fast?2.4:.80)*this.height,velocity=target;
   if(f.carry!==undefined){f.carry+=(target-f.carry)*(1-Math.exp(-dt*5));velocity=f.carry;}
   this.last={x,y};return {dx:velocity*dt,launch:false,dir:dir||this.direction,mode:"fall"};
  }
  if(this.fall){this.fall=null;this.groundMotion.m.place(0,8);}
  let dx=this.ground(dt,dir,fast);this.last={x,y};return {dx,launch:false,dir:this.direction,mode:this.pose.state==="idle"||this.pose.state==="stop"?"idle":this.pose.key.includes("run")?"run":"walk"};
 }
 gravity(){return this.jump?.stage==="air"?(this.jump.gravity||1180):1180;}
 finish(dt,o){
  if(this.jump?.stage==="air"&&o.ground){const j=this.jump;j.stage="post";j.elapsed=0;const a=MariaBridgeMotion.meta[j.key].arc;this.pose={key:j.key,frame:a.touch,state:"jump_landing"};}
  if(!this.jump&&this.fall?.stage==="air"&&o.ground){
   const f=this.fall,drop=Math.max(f.drop,o.y-f.originY,0);
   f.drop=drop;f.stage="land";f.age=0;f.start=drop<36?29:drop<100?26:drop<220?24:21;f.duration=drop<36?.15:drop<100?.22:drop<220?.28:.34;
   this.pose={key:"jump_front",frame:f.start,state:"fall_landing"};
  }
  if(o.ground)this.lastGroundY=o.y;
  if(!this.jump&&o.ground&&this.last&&Math.abs(o.x-this.last.x)<.001&&this.pose.state==="move"){
    // A solid gate can arrest motion. Hold a planted frame rather than animate walking in place.
    this.pose.frame=this.lastPlanted||this.pose.frame;this.blocked=true;
  }else if(o.ground&&this.pose.state==="move"){this.lastPlanted=this.pose.frame;this.blocked=false;}
  this.last={x:o.x,y:o.y};
 }
 draw(ctx,x,y,{alpha=1,exit=false,exitTime=0,exitDir=1,empty=false}={}){
  const meta=MariaBridgeMotion.meta;let p=this.pose;
  if(exit){const k="walk_"+lr(exitDir);p={key:k,frame:1+Math.floor(exitTime*meta[k].fps)%meta[k].n};}
  if(p.fallCustom&&!exit&&drawAir(ctx,p,x,y,this.height,alpha))return true;
  if(p.custom&&!exit){const d=window.scene06MariaSpecial?.[p.key],im=crouchImages[p.key];if(d&&im){const r=d.frames[clamp(p.frame,0,d.frames.length-1)],sc=this.height/d.height;ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);if(p.flip)ctx.scale(-1,1);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(im,r.x,r.y,r.w,r.h,-d.anchor.x*sc,-d.anchor.y*sc,r.w*sc,r.h*sc);ctx.restore();return true;}}
  const k=p.key,a=meta[k],im=MariaBridgeMotion.originals[k];if(!a||!im)return false;
  const f=clamp(p.frame||1,1,a.n),factor=k==="jump_run_left"?1.07:k==="jump_run_right"?1.06:1;
  const b=MariaBridgeMotion.frameRect(k,f,y,this.height*factor,x),r=a.rects?.[f-1]??{x:(f-1)*a.w,y:0,w:a.w,h:a.h};
  ctx.save();ctx.globalAlpha*=alpha;ctx.filter="brightness(1.06) contrast(.98)";ctx.translate(b.x+(b.flip?b.w:0),b.y);if(b.flip)ctx.scale(-1,1);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  if(!empty||!window.EarlyArchi?.drawEmptyFrame?.(ctx,im,r,k,f-1,0,0,b.w,b.h))ctx.drawImage(im,r.x,r.y,r.w,r.h,0,0,b.w,b.h);ctx.restore();return true;
 }
 info(){return {...this.pose,height:this.height,dir:this.direction,jump:this.jump?{...this.jump}:null,fall:this.fall?{...this.fall}:null,blocked:this.blocked};}
}
window.MariaTerrainMotion={Controller,load,axis,HEIGHT,fallRig,footAnchor,airPose};
})();

