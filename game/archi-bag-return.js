
/* Archie's return into the actual open backpack. Shared by rooms 05–09.
   The caller owns world collisions and the level's puzzle permissions. */
(()=>{
"use strict";
const HEIGHT=145,CAT_HEIGHT=31,RETURN_RATE=1.38,clips={},clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
let promise;
const duration=(n,fallback=0)=>clips[n]?clips[n].frames.length/clips[n].fps:fallback;
function load(loadImage=url=>{const i=new Image();i.src=url;return i.decode().then(()=>i)}){
 return promise??=Promise.all(Object.entries(window.archiBagReturnManifest||{}).map(async([name,v])=>{
  try{const im=await loadImage(v.path),m=v.meta||{};
   clips[name]={im,frames:v.frames.map(f=>f.rect||f),fps:m.fps||15,anchor:m.anchor||{x:320,y:450},referenceHeight:m.reference_height||(name.startsWith("maria")?800:300)};
  }catch(e){console.warn("Archie return clip unavailable",name,e)}
 }));
}
function drawClip(g,a,t,x,y,dir,height){
 if(!a?.frames?.length||!a.im)return false;
 const r=a.frames[Math.min(a.frames.length-1,Math.floor(Math.max(0,t)*a.fps))],scale=height/a.referenceHeight;
 g.save();g.translate(x,y);if(dir<0)g.scale(-1,1);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
 g.drawImage(a.im,r.x,r.y,r.w,r.h,-a.anchor.x*scale,-a.anchor.y*scale,r.w*scale,r.h*scale);g.restore();return true;
}
function drawBag(g,a,t,x,y,side,height=HEIGHT){return drawClip(g,a,t*RETURN_RATE,x,y,side,height)}
// Continuous safe floor segment containing x. Each blocked interval is physical geometry or a hazard.
function floorBounds(x,min,max,blocks=[]){
 if(x<min||x>max)return null;
 for(const [a,b] of blocks){if(x>a&&x<b)return null;if(x<=a)max=Math.min(max,a);else if(x>=b)min=Math.max(min,b);}
 return {min,max};
}
function releaseSide(p,b,offset){if(!b)return 0;let d=Math.sign(p.dir)||1;return p.x+d*offset>=b.min&&p.x+d*offset<=b.max?d:p.x-d*offset>=b.min&&p.x-d*offset<=b.max?-d:0;}
function sideOf(p,k){return Math.sign(k.x-p.x)||Math.sign(p.dir)||1;}
function canApproach(p,k,{floor,min=30,max=2600,radius=86}={}){
 const side=sideOf(p,k),stage=p.x+side*64;
 return !!p.ground&&Math.abs(p.y-floor)<3&&Math.abs(k.y-floor)<3&&Math.abs(k.x-p.x)<radius&&stage>=min&&stage<=max&&k.x>=min-2&&k.x<=max+2;
}
function begin(p,k,{floor,min=30,max=2600,removeClip}={}){
 const side=sideOf(p,k),sc=HEIGHT/(removeClip?.referenceHeight||800),anchor=removeClip?.anchor||{x:384,y:970};
 const stageX=clamp(p.x+side*clamp(Math.abs(k.x-p.x),64,80),min,max);
 // Last true remove frame: mouth is the opening on x570–590 (anchor 384),
 // its lower edge is the actual floor line y970. Cat feet stay on F throughout.
 const bagOpeningX=p.x+side*(585-anchor.x)*sc;
 k.edge=false;k.queued=null;
 return {x:p.x,y:floor,side,stageX,bagOpeningX,bagOpeningY:floor,
   approachX:bagOpeningX+side*15,insideX:p.x+side*(478-anchor.x)*sc,
   entryY:floor,entryStage:"align",entryT:0,entered:false,catStart:null,
   startDist:Math.abs(k.x-p.x),maxLift:0};
}
function readyFace(k,d){return k.dir===d&&!["turn","turnToFront","turnFromFront","seat_exit","seat_depart","frontRise","rise","riseNew"].includes(k.mode)}
function walkMode(k){return ["walk","run","crawl","crawlLoop"].includes(k.mode)}
function step(r,dt,o){
 const {phase,phaseT,p,k,floor,options={},removeDuration,donDuration,setPhase,finish,stepCat,setVisible=()=>{},setInside=()=>{}}=o;
 if(!r)return;
 const face=-r.side,eps=3;
 p.x=r.x;p.y=floor;p.vy=0;p.ground=true;p.dir=r.side;
 function catStep(dir){stepCat(dt*RETURN_RATE,dir);}
 if(phase==="return_align"){
  r.entryStage="align";const dx=r.stageX-k.x;
  if(Math.abs(dx)>eps){catStep(Math.sign(dx));if((r.stageX-k.x)*dx<=0)k.x=r.stageX;}
  else if(!readyFace(k,face)){
   catStep(face);k.x=clamp(k.x,r.stageX-eps,r.stageX+eps);
  }else{
   k.x=r.stageX;k.dir=face;r.entryStage="wait";
   setPhase("return_remove");
  }
  return;
 }
 if(phase==="return_remove"){
  r.entryStage="wait";catStep(0);k.still=0;k.x=r.stageX;k.y=floor;k.dir=face; // keep Archie poised to enter; no pointless sit/rise during active hand-off
  if(phaseT*RETURN_RATE>=removeDuration)setPhase("return_prepare");
  return;
 }
 if(phase==="return_prepare"){
  r.entryStage="rise";catStep(face);
  // Real rise/turn animations finish before the walking approach.
  const outside=(k.x-r.approachX)*r.side;
  if(outside<0)k.x=r.approachX;
  if(readyFace(k,face)&&walkMode(k)){
   r.catStart=k.x;r.walkDuration=Math.abs(k.x-r.approachX)/(65*RETURN_RATE);
   r.stepDuration=duration("archi_bag_step_R",.78)/RETURN_RATE;
   r.entryStage="walk";r.entryT=0;k.dir=face;k.age=0;setPhase("return_enter");
  }
  return;
 }
 if(phase==="return_enter"){
  const t=phaseT,walkT=r.walkDuration||0,stepT=r.stepDuration||.78;
  k.y=floor;k.dir=face;k.mode="walk";
  if(t<walkT){
   const f=clamp(t/Math.max(.001,walkT),0,1);r.entryStage="walk";
   k.x=lerp(r.catStart,r.approachX,f);k.age=t*.75*RETURN_RATE;
  }else{
   const u=clamp((t-walkT)/stepT,0,1);r.entryStage="step";r.entryT=(t-walkT);
   // No airborne arc and no fading: the actual foreground backpack silhouette
   // gradually occludes paws, torso, then tail while the cat walks through its mouth.
   k.x=lerp(r.approachX,r.insideX,smooth(u));k.age=t*.85*RETURN_RATE;
   if(u>=1){
    r.entered=true;r.entryStage="inside";setVisible(false);setInside(true);k.y=floor;setPhase("return_don");
   }
  }
  return;
 }
 if(phase==="return_don"){
  r.entryStage="inside";
  if(phaseT*RETURN_RATE>=donDuration)finish();
 }
}
function drawEntry(g,k,r,legacyDraw){
 // The opaque side of the real backpack is rendered AFTER this layer.
 // Clip the outside-cat layer at its actual mouth plane as well, so no head,
 // paws or tail can leak through the far wall, Maria's legs, or the glass window.
 const edge=(r?.bagOpeningX??k.x)+(r?.side||1)*.7;
 g.save();g.beginPath();if((r?.side||1)>0)g.rect(edge,k.y-100,6000,130);else g.rect(edge-6000,k.y-100,6000,130);g.clip();
 let drawn=false;
 if(r?.entryStage==="step"&&clips.archi_bag_step_R)drawn=drawClip(g,clips.archi_bag_step_R,r.entryT*RETURN_RATE,k.x,k.y,k.dir,CAT_HEIGHT);
 if(!drawn)legacyDraw?.();g.restore();return true;
}

class Cue{
 constructor(){this.inside=false;this.kind=null;this.age=0;this.side=1;this.triggerCount=0;this.active=null;}
 clear(resetZone=false){this.kind=null;this.age=0;if(resetZone)this.inside=false;}
 update(dt,{eligible,dist,active,side,canReact=true}){
  if(dist>110)this.inside=false;
  if(this.kind&&this.active!==active){this.kind=null;this.age=0;}
  if(eligible&&!this.inside&&!this.kind&&canReact){
   this.inside=true;this.kind=active==="cat"?"maria":"cat";this.side=side||1;
   this.active=active;this.age=0;this.triggerCount++;
  }
  if(this.kind){
   this.age+=dt;
   const d=duration(this.kind==="maria"?"maria_bag_ready_R":"archi_bag_attention_R",2.05);
   if(this.age>=d){this.kind=null;this.age=0;}
  }
 }
 drawMaria(g,x,y){
  if(this.kind!=="maria"||!clips.maria_bag_ready_R)return false;
  return drawClip(g,clips.maria_bag_ready_R,this.age,x,y,this.side,HEIGHT);
 }
 drawCat(g,x,y){
  if(this.kind!=="cat"||!clips.archi_bag_attention_R)return false;
  return drawClip(g,clips.archi_bag_attention_R,this.age,x,y,-this.side,CAT_HEIGHT);
 }
 info(){return {inside:this.inside,kind:this.kind,age:this.age,side:this.side,active:this.active,count:this.triggerCount};}
}
window.ArchiBagReturn={RETURN_RATE,floorBounds,releaseSide,load,begin,canApproach,step,drawBag,drawEntry,Cue,sideOf,loaded:()=>Object.keys(clips)};
})();

