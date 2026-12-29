(() => {
"use strict";
const W=1280,H=724, embedded=!!window.__dungeonPreload, cvs=document.querySelector(embedded?"#dungeon-cv":"#cv"), g=cvs.getContext("2d"), by=id=>document.getElementById(id); let scene=embedded?"fall":document.body.dataset.scene, active=!embedded, resumeLanding=(!embedded&&document.body.dataset.scene==="dungeon"&&new URLSearchParams(location.search).has("from") ? .99 : 0), snapshot=null, shaftOrigin=641, topSceneCam=892, campaign=embedded||new URLSearchParams(location.search).has("from"); cvs.width=W*2;cvs.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingQuality="high";
const base="../concepts/scene-03-fall-and-dungeon/", art={};
const load=(url)=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(url));i.src=url});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
const desired=["fall_entry","fall_loop","fall_pose","fall_land","fall_seated","fall_recovery","crouch_walk_R","crouch_walk_L","crouch_transition_R","grab_pullup_R","grab_pullup_R_v3_fast","stairs_R","stairs_L","stairs_down_L","stairs_down_R","stairs_down_L_natural_v2","stairs_down_R_natural_v2","stairs_up_R_natural_v2","stairs_run_up_R","stairs_run_down_L","push_R","push_L","pickup","opening_door_back","walk_back"];
const fallback={fall_entry:["jump_stand",0,15],fall_loop:["jump_stand",16,45],fall_land:["jump_R",14,19],fall_recovery:["jump_R",17,20],crouch_walk_R:["jump_R",0,5],crouch_walk_L:["jump_L",5,11],grab_pullup_R:["jump_R",9,20],stairs_R:["walk_R"],stairs_L:["walk_L"],push_R:["jump_R",14,17],push_L:["jump_L",19,23],pickup:["jump_R",0,5],opening_door_back:["turn",0,7],walk_back:["turn",7,7]};
const clips={}, generated=new Set(), errors=[], motion=new MariaTerrainMotion.Controller(145);
async function getGenerated(name){
  let p="generated/maria/"+name;
  try {
    let j=window.dungeonGeneratedManifest?.[name];
    // Portable release contains the complete approved manifest; absent optional variants use the exact local fallback, never a speculative network fetch.
    if(!j)return;
    const pages=j.meta?.pages?await Promise.all(j.meta.pages.map(async url=>{let image=await load(url);await image.decode();return image})):null;
    const im=pages?.[0]||await load(j._assetPath||p+".png");
    const frames=j.frames.map(f=>{let r=f.rect||f.frame||f;return {x:r.x,y:r.y,w:r.w||r.width,h:r.h||r.height,ox:f.offset_x||0,oy:f.offset_y||0,page:f.page??0,sourceFrame:f.source_frame}});if(!frames.length)return;
    // Keep source frame canvas and common baseline. Do not recenter on moving silhouette.
    // 640px production references have 450px standing character and a shared foot origin.
    const m=j.meta||{}, fw=frames[0].w, fh=frames[0].h;
    // Cinematic clips share one origin; fall pose floats from 590 to ~530 intentionally.
    let highQuality=fw===768&&fh===1024,defaultY=highQuality?970:590*fh/640;
    let anchor=m.anchor||j.anchor||{x:fw*.5,y:defaultY};
    if(m.pivot&&!m.anchor){anchor={x:m.pivot.x<=1?m.pivot.x*fw:m.pivot.x,y:m.pivot.y<=1?m.pivot.y*fh:m.pivot.y}}
    let reference=m.reference_height||j.reference_height||(highQuality?800:450*fh/640);
    clips[name]={asset:name,im,pages,frames,fps:m.fps||j.fps||12,generated:true,scale:145/reference,anchor,phases:m.phases||j.phases||{},handContacts:m.hand_contacts||null,handRelease:m.hand_release_frame||0,rootSettle:m.root_settle_frame||0,rootOffsets:m.root_offsets||j.root_offsets||null,bodyScaleKnots:m.body_scale_knots||null,footContacts:m.step_foot_contacts||m.foot_contacts||j.foot_contacts||null,supportTrack:m.support_track||j.support_track||null,contactFrames:m.contact_frames||null,flightFrames:m.flight_frames||[],stepsPerCycle:m.steps_per_cycle||2,supportLegTrack:m.support_leg_track||null,includesRecovery:m.includes_recovery??j.includes_recovery??false};generated.add(name);
  }catch(e){if(!String(e).includes("Failed to fetch")) errors.push(name+": "+e.message);}
}
function segment(c,phase){let v=c?.phases?.[phase];return v?{lo:clamp(v.start??v[0]??0,0,c.frames.length-1),hi:clamp(v.end??v[1]??(c.frames.length-1),0,c.frames.length-1)}:null}
function duration(name,fallbackSeconds,phase){let c=clips[name];if(!c?.generated)return fallbackSeconds;let s=segment(c,phase);return Math.max(.15,(s?s.hi-s.lo+1:c.frames.length)/c.fps)}
function recoveryPlan(){
 let land=clips.fall_land,rec=clips.fall_recovery,seat=clips.fall_seated;
 let resume=clamp(resumeLanding||Number(new URLSearchParams(location.search).get("landElapsed"))||0,0,1.3);
 if(land?.generated){
   let ld=duration("fall_land",.65,land.phases.landing?"landing":undefined);
   let complete=land.includesRecovery&&!land.phases.recovery, hd=complete?0:.55;
   let rd=land.phases.recovery?duration("fall_land",1.3,"recovery"):rec?.generated?duration("fall_recovery",1.3):complete?0:.45;
   return {ld,hd,rd,resume:Math.min(resume,ld-.01),landPhase:land.phases.landing?"landing":undefined,seatName:seat?.generated?"fall_seated":"fall_land",recName:land.phases.recovery?"fall_land":rec?.generated?"fall_recovery":complete?null:"idle",recPhase:land.phases.recovery?"recovery":undefined};
 }
 return {ld:0,hd:seat?.generated ? .55 : 0,rd:duration("fall_recovery",1.8),resume:0,seatName:seat?.generated?"fall_seated":null,recName:"fall_recovery"};
}
function fallLoopPose(){
 if(clips.fall_loop?.generated)return {name:"fall_loop",once:false};
 if(clips.fall_pose?.generated)return {name:"fall_pose",once:true};
 if(clips.fall_entry?.generated)return {name:"fall_entry",once:true,seek:duration("fall_entry",.65)};
 return {name:"fall_loop",once:false};
}async function initialize(){
 const files={shaft:"scene-03-vertical-shaft.png",room:"scene-04a-landing-room.png",gallery:"scene-04b-extended-gallery-high-platform.png",vault:"scene-04-dungeon-start.png",door:"scene-04-dungeon-panorama.png"};
 await Promise.all(Object.entries(files).map(async([k,v])=>art[k]=await load(base+v)));
 const cleanBase="dungeon-assets/clean-gallery/";
 await Promise.all(Object.entries({gallery:"gallery-clean.png",platform:"platform.png",key:"key.png",crate:"crate.png",doorLeft:"door-left.png",doorRight:"door-right.png",handle:"door-handle.png",lock:"door-lock.png"}).map(async([k,v])=>art[k]=await load(cleanBase+v)));
 art.corridorDepth=await load("dungeon-assets/corridor-depth.png");art.hayFront=await load("dungeon-assets/hay-front.png"); art.upper=await load("../concepts/scene-02-castle-interior/castle2-panorama.png"); try{art.room=await load("dungeon-assets/landing-room-raised-breach.png")}catch(e){errors.push("raised breach asset: "+e.message)};
 await Promise.all(Object.entries(window.dungeonExisting).map(async([k,v])=>clips[k]={...v,im:await load("dungeon-assets/"+v.file)}));
 await Promise.all([MariaTerrainMotion.load(),archi.load(load),load("dungeon-assets/empty-special-patches.png").then(im=>art.emptySpecialPatch=im),...desired.map(getGenerated)]);
 // The bridge loads 14 standard motion atlases, not the side-to-front turn used after pull-up.
 // Pre-decode it before the room becomes playable so the terminal phase cannot disappear.
 try{const turn=await load("../maria/turn_idle.png");await turn.decode();MariaBridgeMotion.originals.turn_idle=turn;}catch(e){errors.push("pull-up turn atlas: "+e.message);} if(clips.grab_pullup_R_v3_fast){clips.grab_pullup_R=clips.grab_pullup_R_v3_fast;}else{await getGenerated("grab_pullup_R_v2_runtime");if(clips.grab_pullup_R_v2_runtime)clips.grab_pullup_R=clips.grab_pullup_R_v2_runtime;} if(clips.stairs_down_L_natural_v2)clips.stairs_down_L=clips.stairs_down_L_natural_v2;if(clips.stairs_down_R_natural_v2)clips.stairs_down_R=clips.stairs_down_R_natural_v2;if(clips.stairs_up_R_natural_v2)clips.stairs_R=clips.stairs_up_R_natural_v2;buildWorld();
 ready=true; if(active){last=performance.now();if(scene==="fall")drawFall(0);else drawDungeon(0);CampaignFrame(frame)};
}
function shadow(x,y,scale=1){g.save();g.translate(x,y);g.scale(scale,scale);g.fillStyle="#0007";g.beginPath();g.ellipse(0,2,27,6,0,0,Math.PI*2);g.fill();g.restore()}
const cinematicBodyEnvelopes={
 fall_land:[1,1,.99,.97,.94,.90,.86,.85,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84],
 fall_recovery:[.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.84,.845,.85,.85,.85,.85,.855,.865,.875,.885,.89,.90,.905,.92,.935,.96,.975,.99,1,1]
};
function cinematicBodyScale(name,i){const v=cinematicBodyEnvelopes[name];return v?v[clamp(i,0,v.length-1)]:1;}
function actor(name,t,x,y,opt={}){
 let c=clips[name],lo=0,hi, isFallback=false, mirror=false;
 if(!c&&["crouch_walk_L","push_L","stairs_L"].includes(name)&&clips[name.slice(0,-1)+"R"]?.generated){c=clips[name.slice(0,-1)+"R"];isFallback=true;mirror=true}
 if(!c){let f=fallback[name]||["idle"];c=clips[f[0]];lo=f[1]||0;hi=f[2];isFallback=true}
 if(!c)return;
 let seg=segment(c,opt.phase);if(seg){lo=seg.lo;hi=seg.hi} hi=Math.min(hi??c.frames.length-1,c.frames.length-1);lo=Math.min(lo,hi);let n=hi-lo+1;
 let i=opt.frame!==undefined?clamp(Math.floor(opt.frame),lo,hi):lo+(opt.once?Math.min(n-1,Math.floor(t*c.fps)):Math.floor(t*c.fps)%n),r=c.frames[i];
 let sx=opt.scale??1, alpha=opt.alpha??1;
 // The generated seated/rising frames have a larger face and torso than the approved idle.
 // Calibrate physical scale from the head landmarks, not full silhouette height (which changes with pose).
 // Match the exact last landing frame and first recovery frame; the final frame equals the original 145px idle.
 const bodyScale=cinematicBodyScale(name,i);sx*=bodyScale;
 g.save();g.globalAlpha=alpha;g.translate(x,y);g.scale(sx,sx);if(opt.flip||mirror)g.scale(-1,1);
 if(c.generated){let s=c.scale,foot=MariaTerrainMotion.footAnchor(name,i,c.anchor.y),dx=-(c.anchor.x-(r.ox||0))*s,dy=-(foot-(r.oy||0))*s;
 g.drawImage(c.pages?.[r.page]||c.im,r.x,r.y,r.w,r.h,dx,dy,r.w*s,r.h*s);
 if(opt.empty&&art.emptySpecialPatch){const patch=window.dungeonEmptySpecials?.[c.asset||name]?.[i];if(patch)g.drawImage(art.emptySpecialPatch,patch.x,patch.y,patch.w,patch.h,dx+patch.ox*s,dy+patch.oy*s,patch.w*s,patch.h*s);}
 }
 else {
 // Existing cutouts retain individual pose height. Crouch sample is compressed only slightly to fit 108px prototype collision.
 if(isFallback&&name.startsWith("crouch"))g.scale(1,.77);
 g.drawImage(c.im,r.x,r.y,r.w,r.h,-r.w/2*145/152,-r.h*145/152,r.w*145/152,r.h*145/152);
 }
 g.restore();
}
const keys=new Set();let ready=false,last=0,sim=0,fallTime=0,fallCompleted=false,recoveryImpactAge=null,fallVisual={},fallTestManual=false;
// World plane: the first room and the gallery share one physical walkway and front floor lip.
 // A complete transitional blue-window vault occupies the space that was previously a hard cut through a column.
 const roomScale=1,roomW=1672,roomY=570-660, floor=570;
 const galleryScale=1.15,galleryY=607-520*galleryScale;
 const wallL=1165,wallR=1602,vaultStart=1602,vaultSrcL=1305,vaultSrcR=1672,vaultScale=1,vaultY=607-747;
 const vaultWidth=(vaultSrcR-vaultSrcL)*vaultScale,galleryX=vaultStart+vaultWidth-12;
 const gx=x=>galleryX+x*galleryScale,gy=y=>galleryY+y*galleryScale;
 // The visible rubble at the joining pier spans the entire movement lane.
 const rockL=gx(7),rockR=gx(91),rockTop=floor-62,rockRadius=17;
 let platL=gx(400),platR=gx(636),platY=gy(245),keyX=gx(517);
 const stairTreads=[[848,498],[888,483],[926,468],[966,454],[1007,441],[1046,427],[1087,413],[1126,398],[1167,383],[1208,370],[1248,353],[1292,339],[1332,322],[1374,309]];
 const galleryExtent=2310,stairStart=gx(848),stairEnd=gx(1374),deckTop=gy(309);
 let stairX=stairStart,edge=gx(1638),doorX=gx(1979),crateStart=gx(1983),crateX=crateStart,crateW=123*galleryScale,crateMin=gx(1750),crateMax=gx(2136),crateTop=floor-130*galleryScale;
 let p={x:220, y:floor,vy:0,dir:1,ground:true,crouchBlend:0,state:new URLSearchParams(location.search).has("from")?"recovery":"idle",age:0,hasKey:false,breach:false,rocksCrossed:false,climbed:false,deckClimbed:false,ledge:null,crateClimbed:false,stairs:false,dropped:false,unlocked:false,done:false};
let exitStartX=doorX;let camX=0,camY=0,interaction=false,jumpEdge=false,catREdge=false,catTabEdge=false,catSniffEdge=false,debug=false;
const left=()=>keys.has("a")||keys.has("arrowleft"),right=()=>keys.has("d")||keys.has("arrowright"),down=()=>keys.has("c")||keys.has("s")||keys.has("arrowdown"),run=()=>keys.has("shift");
addEventListener("keydown",e=>{if(!active)return;let k=ArchibaldInput.key(e);if([" ","tab","arrowleft","arrowright","arrowup","arrowdown"].includes(k))e.preventDefault();if(!keys.has(k)){if(k===" "||k==="arrowup"||k==="w")jumpEdge=true;if(k==="e")interaction=true;if(k==="r")catREdge=true;if(k==="tab")catTabEdge=true;if(k==="q")catSniffEdge=true;if(k==="f8"){e.preventDefault();debug=!debug}}keys.add(k)});
addEventListener("keyup",e=>keys.delete(ArchibaldInput.key(e)));addEventListener("blur",()=>keys.clear());
by("restart").onclick=()=>location.reload();
function setState(s){if(p.state!==s){p.state=s;p.age=0}}
function terrain(x){
 if(x>=crateX-crateW/2&&x<=crateX+crateW/2)return crateTop;
 if(x>=rockL&&x<=rockR)return rockTop;
 let z=(x-galleryX)/galleryScale;
 if(z>=stairTreads[0][0]&&z<1638){
   let y=floor;for(const [sx,sy] of stairTreads){if(z>=sx)y=Math.min(floor,gy(sy));else break;}return y;
 }return floor;
}
// Archie has a small, independent safe support envelope. Maria's collision/ledge
// functions remain untouched. Deep drops and vertical obstacles are not walkable.
const CAT_EDGE_MARGIN=9,CAT_WORLD_MIN=40,CAT_WORLD_MAX=gx(galleryExtent-20);
function catSurface(x,y){
 const m=CAT_EDGE_MARGIN,cl=crateX-crateW/2,cr=crateX+crateW/2;
 if(x>=platL-2&&x<=platR+2&&y<=platY+5)return {id:"key_platform",floor:platY,min:platL+m,max:platR-m};
 if(x>=cl-2&&x<=cr+2&&y<=crateTop+5)return {id:"crate",floor:crateTop,min:cl+m,max:cr-m};
 if(x>=rockL-2&&x<=rockR+2&&y<=rockTop+5)return {id:"rock",floor:rockTop,min:rockL+m,max:rockR-m};
 if(x<rockL)return {id:"landing",floor,min:CAT_WORLD_MIN,max:rockL-m};
 if(x<edge)return {id:"stairlane",floor:catTreadY(x),min:rockR+m,max:edge-m,noJumpZones:[[stairStart-14,stairEnd+14]]};
 if(x<cl)return {id:"lower_left",floor,min:edge+m,max:cl-m};
 return {id:"lower_right",floor,min:cr+m,max:CAT_WORLD_MAX};
}
function catTreadY(x){
 // The ~16–20px risers are traversed as a small continuous step over 12px of
 // horizontal motion. No instant jump to a different vertical support.
 for(const [sx] of stairTreads){const q=gx(sx),r=6;if(Math.abs(x-q)<r){const a=terrain(q-.2),b=terrain(q+.2);return lerp(a,b,smooth(clamp((x-q+r)/(2*r),0,1)));}}
 return terrain(x);
}
function catBagBounds(x,y){
 const z=catSurface(x,y);let b={floor:z.floor,min:z.min,max:z.max,refuse:true};
 if(z.id==="stairlane"){
   if(x<stairStart-10){b.floor=floor;b.max=stairStart-10;}
   else if(x>stairEnd+10){b.floor=deckTop;b.min=stairEnd+10;}
   else return null; // a narrow tread can't fit the bag and 64px entry staging.
 }
 if(Math.abs(y-b.floor)>4||x<b.min||x>b.max||b.max-b.min<64)return null;
 return b;
}
function catMoveOptions(k){
 const z=catSurface(k.x,k.y);let f=z.id==="stairlane"?catTreadY(k.x):z.floor;
 return {floor:f,min:z.min,max:z.max,gate:Infinity,gateClosed:false,refuse:true,noJumpZones:z.noJumpZones||[],surface:z.id};
}
function dungeonCatStep(k,dt,d,opt){
 const z=catMoveOptions(k),o={...z,...opt,floor:z.floor,min:z.min,max:z.max,noJumpZones:z.noJumpZones};
 // Shared controller uses right-edge refusal; adapt left drops symmetrically.
 if(k.edgeDir===-1&&d<0){if(k.mode!=="seated"&&k.mode!=="edge_refuse")k.mode="edge_refuse";ArchiMotion.update(k,dt,0,o);return;}
 if(k.edgeDir===-1&&d>0){k.edgeDir=0;k.edge=false;}
 let wasJump=k.mode==="jump";ArchiMotion.update(k,dt,d,o);
 if(k.mode!=="jump"){
   // Only the stairlane changes height while walking. A jump is permitted only
   // on a constant-height bounded segment, via noJumpZones above.
   if(z.surface==="stairlane")k.y=catTreadY(k.x);else k.y=z.floor;
   if(d<0&&!wasJump&&k.x<=z.min+.01&&z.surface!=="landing"&&k.mode!=="edge_refuse"&&k.mode!=="seated"){
      k.x=z.min;k.edge=true;k.edgeDir=-1;k.mode="edge_refuse";k.age=0;k.contact=false;
   }
 }
}
const archi=new EarlyArchi.Controller({getMaria:()=>({x:p.x,y:p.y,dir:p.dir,ground:p.ground}),setMaria:q=>{if(Number.isFinite(q.x))p.x=q.x;if(Number.isFinite(q.y))p.y=q.y;if(q.dir)p.dir=q.dir;if(q.ground!==undefined)p.ground=q.ground;p.vy=0;},bounds:catBagBounds,catOptions:catMoveOptions,stepCat:dungeonCatStep,enabled:()=>scene==="dungeon"&&p.ground&&!p.ledge&&["idle","walk","run"].includes(p.state)&&p.crouchBlend<.05&&!down(),resetMaria:()=>{motion.reset();setState("idle");}});
// Step phase is registered to the actual shallow stone tread positions, not wall-clock animation age.
// The authored support sole's source coordinates are projected onto the stair surface.
// Two genuine stair-run clips; mirror only for a staircase rising the opposite way.
function selectStairRun(ascending,dir){const name=ascending?"stairs_run_up_R":"stairs_run_down_L";return clips[name]?.generated?{name,flip:ascending?dir<0:dir>0}:null;}
function stairWorldAt(step,dir){const last=stairTreads.length-1,z=dir>0?step:last-step,i=clamp(Math.floor(z),0,last-1),a=stairTreads[i][0],b=stairTreads[i+1][0];return gx(lerp(a,b,z-i));}
function stairPose(){
 const fast=run()&&p.crouchBlend<.05?selectStairRun(p.dir>0,p.dir):null;
 const name=fast?.name||(p.dir<0?"stairs_down_L":"stairs_R"),c=clips[name]||clips.stairs_L||clips.stairs_R;
 if(!c)return null;
 const seg=segment(c,"stairs")||{lo:0,hi:c.frames.length-1},n=seg.hi-seg.lo+1;
 let z=(p.x-galleryX)/galleryScale,i=0;while(i<stairTreads.length-2&&z>=stairTreads[i+1][0])i++;
 const a=stairTreads[i][0],b=stairTreads[i+1][0],progress=clamp((z-a)/(b-a),0,.9999);
 const stepNumber=p.dir>0?i+progress:(stairTreads.length-2-i)+(1-progress);
 // A run contacts every two treads: a two-foot cycle covers four rather than two treads.
 // Half-tread registration puts each new leading sole near the centre of its landing tread.
 const stride=fast?c.stepsPerCycle||4:2,phase=(((stepNumber+(fast?.5:0))/stride)%1+1)%1,local=phase*n,frame=seg.lo+Math.min(n-1,Math.floor(local));
 const support=c.supportTrack?.[frame],flip=!!fast?.flip;if(!support)return {name:clips[name]?name:p.dir<0?"stairs_L":"stairs_R",frame,y:p.y,dir:p.dir,flip,gait:fast?"run":"walk"};
 const sign=flip?-1:1,at=(j)=>{const wrapped=seg.lo+((j-seg.lo)%n+n)%n,foot=c.supportTrack?.[wrapped];if(!foot)return null;let x=stairWorldAt(stepNumber+(j-seg.lo-local)*stride/n,p.dir),sx=x+sign*(foot[0]-c.anchor.x)*c.scale,sy=terrain(sx);return {x,sx,sy,y:sy-(foot[1]-c.anchor.y)*c.scale,foot,wrapped};};
 if(fast&&c.flightFrames.includes(frame)){
   let lo=frame-1,hi=frame+1;while(c.flightFrames.includes(seg.lo+((lo-seg.lo)%n+n)%n)&&lo>frame-n)lo--;while(c.flightFrames.includes(seg.lo+((hi-seg.lo)%n+n)%n)&&hi<frame+n)hi++;
   const prev=at(lo),next=at(hi);if(prev&&next){const u=(frame-lo)/(hi-lo),y=lerp(prev.y,next.y,u)-3*Math.sin(Math.PI*u);return {name,frame,y,dir:p.dir,flip,gait:"run",flight:true,stepNumber};}
 }
 let sx=p.x+sign*(support[0]-c.anchor.x)*c.scale,sy=terrain(sx),drawX=p.x;
 if(fast){
   // Keep the stance foot on the same physical tread until the following flight. It may
   // advance slightly on that tread but cannot accidentally snap up/down a riser mid-stance.
   const contact=c.contactFrames?.filter(f=>f>=seg.lo&&f<=frame).at(-1)??seg.lo,planted=at(contact);
   if(planted){sy=planted.sy;const q=(planted.sx-galleryX)/galleryScale;let ti=stairTreads.findLastIndex(([xx])=>q>=xx);if(ti>=0&&ti<stairTreads.length-1){const corrected=clamp(sx,gx(stairTreads[ti][0])+1,gx(stairTreads[ti+1][0])-1);drawX+=corrected-sx;sx=corrected;}}
 }
 const y=sy-(support[1]-c.anchor.y)*c.scale;
 return {name,frame,y,drawX,dir:p.dir,flip,gait:fast?"run":"walk",supportX:sx,supportY:sy,source:support,stepNumber};
}
function ledgeTargets(){
 return [{kind:"key",x:platL,y:platY,dir:1},{kind:"key",x:platR,y:platY,dir:-1},
 {kind:"deck",x:edge,y:deckTop,dir:-1},
 {kind:"crate",x:crateX-crateW/2,y:crateTop,dir:1},{kind:"crate",x:crateX+crateW/2,y:crateTop,dir:-1}];
}
// Calibrate the generated phase sizes against the original standing-right reference.
// This is an asset correction about the ledge lip, not a change to Maria's game scale.
const ledgeScaleKnots=[[0,1],[5,.98],[12,.94],[19,.91],[23,.91],[32,.89],[46,.89],[57,.91],[69,.91],[82,.92],[92,.92],[105,.92],[114,.95],[120,.98],[123,1]];
function ledgeFrameScale(c,index){
 const f=c?.frames?.[index]?.sourceFrame;if(f===undefined||!c.pages)return 1;
 const knots=c.bodyScaleKnots||ledgeScaleKnots;for(let k=1;k<knots.length;k++){const a=knots[k-1],b=knots[k];if(f<=b[0])return lerp(a[1],b[1],smooth(clamp((f-a[0])/(b[0]-a[0]),0,1)));}return 1;
}
function ledgeFrame(t,c=clips.grab_pullup_R){return clamp(Math.floor(t*c.fps+1e-8),0,c.frames.length-1);}
function ledgeRoot(t,target=p.ledge||{x:platL,y:platY,dir:1},discrete=false){
 let c=clips.grab_pullup_R;
 let track=c?.rootOffsets;
 if(track?.length){let f=clamp(t*c.fps,0,track.length-1),i=ledgeFrame(t,c),j=Math.min(track.length-1,i+1),u=discrete?0:clamp(f-i,0,1);const a=ledgeFrameScale(c,i),b=ledgeFrameScale(c,j);let ox=lerp(track[i][0]*a,track[j][0]*b,u),oy=lerp(track[i][1]*a,track[j][1]*b,u);return{x:target.x+target.dir*ox*c.scale,y:target.y+oy*c.scale,frame:i,scale:a};}
 if(!c?.handContacts?.length)return {x:target.x-target.dir*13,y:target.y+145};
 let f=Math.max(0,t*c.fps),last=c.handContacts.length-1,fi=Math.min(f,last),i=Math.floor(fi),j=Math.min(last,i+1),u=fi-i;
 let hx=lerp(c.handContacts[i][0],c.handContacts[j][0],u),hy=lerp(c.handContacts[i][1],c.handContacts[j][1],u);
 let x=target.x-target.dir*(hx-c.anchor.x)*c.scale,y=target.y-(hy-c.anchor.y)*c.scale;
 if(f>c.handRelease){let a=smooth(clamp((f-c.handRelease)/Math.max(1,c.rootSettle-c.handRelease),0,1));x=lerp(x,target.x+target.dir*37,a);y=lerp(y,target.y,a)}return {x,y};
}
function ledgeStartFor(target){
 const c=clips.grab_pullup_R,track=c?.rootOffsets;if(!track?.length)return 0;
 // Short ledges such as a crate cannot contain the hanging feet below the ground.
 const sourceY=terrain(p.x);let i=0;
 while(i<Math.min(track.length-1,Math.floor(15*.55))&&target.y+track[i][1]*c.scale*ledgeFrameScale(c,i)>sourceY-1)i++;
 return i/c.fps;
}
function catchLedge(prev){
 if(p.vy>100)return false;
 for(const target of ledgeTargets()){
  target.start=ledgeStartFor(target);target.anim=target.start;const entry=ledgeRoot(target.start,target);
  // Maria must outside the lip, in an actual ascent, with her hands at the top surface.
  if((p.x-target.x)*target.dir>14||Math.abs(p.x-entry.x)>38||p.y>entry.y+12||p.y<target.y+25||prev<target.y+20)continue;
  p.ledge=target;p.dir=target.dir;p.vy=0;p.ground=false;motion.reset();setState("grab");
  p.x=entry.x;p.y=entry.y;return true;
 }return false;
}
function phase(name,dt,duration,next){setState(name);if(p.age>=duration){setState(next);return true}return false}
function dungeonStep(dt){
 p.age+=dt;
 if(p.done){if(campaign&&p.age>.9)CampaignGo("scene05-audio.html?from=dungeon");return;}
 if(p.state==="recovery"){let r=recoveryPlan();if(p.age>=r.ld+r.hd+r.rd-r.resume)setState("idle");return}
 archi.update(dt,{dir:MariaTerrainMotion.axis(keys),run:run(),jump:jumpEdge,r:catREdge,tab:catTabEdge,paw:interaction,sniff:catSniffEdge});
 if(archi.lockMaria||!archi.mariaActive){if(p.ground)setState("idle");return;}

 if(p.state==="exit"){p.x=lerp(exitStartX,doorX,smooth(clamp(p.age/.55,0,1)));if(p.age>1.8){p.done=true;setState("complete")}return}
 // One continuous animation clock from grip to planted feet. Changing logical stages never rewinds the sprite.
 if(p.state==="grab"||p.state==="pullup"){
   const full=duration("grab_pullup_R",1.10),target=p.ledge||{kind:"key",x:platL,y:platY,dir:1,start:0,anim:0};
   target.anim=Math.min(full,(target.anim??target.start??0)+dt);const q=ledgeRoot(Math.min(full-.001,target.anim),target);p.x=q.x;p.y=q.y;
   if(p.state==="grab"&&p.age>=.10)setState("pullup");
   if(target.anim>=full){const done=ledgeRoot(full-.001,target);p.x=done.x;p.y=target.y;p.dir=target.dir;p.ground=true;p.vy=0;
      if(target.kind==="key")p.climbed=true;else if(target.kind==="deck"){p.deckClimbed=true;p.stairs=true;}else if(target.kind==="crate")p.crateClimbed=true;
      motion.reset();
      if(clips.grab_pullup_R?.rootOffsets){setState("climb_turn");motion.pose={key:"turn_idle",frame:1,state:"climb_turn"};}else{p.ledge=null;setState("idle");}
   }return;
 }
 if(p.state==="climb_turn"){p.ground=true;motion.pose={key:"turn_idle",frame:Math.min(7,1+Math.floor(p.age*20)),state:"climb_turn"};if(p.age>=.35){p.ledge=null;motion.reset();setState("idle");}return}
 if(p.state==="pickup"){
   // H3Anim pickup: frame 12 is the low, closed-hand grasp before she lifts the object.
   // Use the animation clock, not the end of the clip, for the world and inventory event.
   const c=clips.pickup,contactTime=c?.generated?Math.min(12,c.frames.length-1)/c.fps:duration("pickup",.65)*.42;
   if(!p.hasKey&&p.age>=contactTime)p.hasKey=true;
   if(p.age>=duration("pickup",.65)){p.hasKey=true;setState("idle")}return
 }
 if(p.state==="unlock"){if(p.age>=duration("opening_door_back",.8)){p.unlocked=true;exitStartX=p.x;setState("exit")}return}
 let direction=MariaTerrainMotion.axis(keys), under=p.x+19>wallL&&p.x-19<wallR, wantsCrouch=(down()||under)&&p.ground;
 p.crouchBlend=clamp((p.crouchBlend||0)+(wantsCrouch?1:-1)*dt*3.4,0,1);
 let crouch=wantsCrouch||p.crouchBlend>.05;
 let onStairs=p.ground&&p.x>=stairX&&p.x<stairEnd&&terrain(p.x)<floor-4;
 const specialPrevious=["crouch","crouch_idle","stairs","push"].includes(p.state);
 let simpleMovement=crouch||(onStairs&&!jumpEdge&&!motion.info().jump);
 if(simpleMovement&&!specialPrevious)motion.reset();
 if(!simpleMovement&&specialPrevious){const leftStair=p.state==="stairs";motion.reset();if(leftStair&&direction&&!jumpEdge){const m=motion.groundMotion.m,gait=run()?"run":"walk";m.move(direction,gait);m.vx=direction*(gait==="run"?2.4:.80);}}
 const stairFast=onStairs&&!crouch&&run()&&direction&&selectStairRun(direction>0,direction);
 let move=simpleMovement?{dx:direction*(crouch?86:stairFast?motion.height*2.4:85)*dt,dir:direction||p.dir,mode:stairFast?"run":"walk",launch:false}:motion.drive(dt,{dir:direction,run:run(),jump:jumpEdge&&!crouch,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:true});
 if(move.dir)p.dir=move.dir;
 if(move.launch&&p.ground&&!crouch){
   p.ground=false;
   // This is a high authored pull-up ledge: face/hand must reach the actual lip.
   let highLedge=ledgeTargets().some(z=>z.kind==="key"&&Math.abs(p.x-z.x)<85&&p.y>z.y+145);
   p.vy=-(highLedge?Math.max(Math.sqrt(2*motion.gravity()*162),move.velocity||520):move.velocity||520);
   setState("jump");
 }
 let nx=clamp(p.x+move.dx,40,gx(galleryExtent-20));
 if((!crouch||p.crouchBlend<.9) && p.x<=wallL-19&&nx>wallL-19)nx=wallL-19;
 if((!crouch||p.crouchBlend<.9) && p.x>=wallR+19&&nx<wallR+19)nx=wallR+19;
 if(nx>wallR+25)p.breach=true;
 // Side faces of the stone heap block standing/crouching and low airborne motion. A real jump can clear or land on its top.
 if(p.y>rockTop+3){if(p.x<=rockL-rockRadius&&nx>rockL-rockRadius)nx=rockL-rockRadius;if(p.x>=rockR+rockRadius&&nx<rockR+rockRadius)nx=rockR+rockRadius;}
 if(nx>rockR+rockRadius)p.rocksCrossed=true;
 // Vertical return wall on the upper deck: no snapping to deck height from the floor.
 if(p.y>deckTop+8&&p.x>=edge&&nx<edge+17)nx=Math.max(nx,edge+17);

 let oldCrateX=crateX,pushing=false,contact=clips.push_R?.generated?42:18;
 let reach=p.ground&&!crouch?contact:17;
 if(p.y>crateTop+4&&p.x<=crateX-crateW/2-reach&&nx>crateX-crateW/2-reach){
   if(direction>0&&p.ground&&!crouch&&crateX<crateMax){crateX=Math.min(crateMax,crateX+68*dt);pushing=true}
   nx=crateX-crateW/2-reach;
 }
 if(p.y>crateTop+4&&p.x>=crateX+crateW/2+reach&&nx<crateX+crateW/2+reach){
   if(direction<0&&p.ground&&!crouch&&crateX>crateMin){crateX=Math.max(crateMin,crateX-68*dt);pushing=true}
   nx=crateX+crateW/2+reach;
 }
 if(!archi.catInBag&&archi.k&&crateX!==oldCrateX){const k=archi.k,dx=crateX-oldCrateX;
   if(Math.abs(k.y-crateTop)<4&&Math.abs(k.x-oldCrateX)<=crateW/2-5)k.x+=dx; // ride the actual moving crate
   else if(Math.abs(k.y-floor)<4){
     const oldFace=oldCrateX+Math.sign(dx)*(crateW/2+CAT_EDGE_MARGIN),newFace=oldFace+dx;
     if(dx>0&&k.x>=oldFace-2&&k.x<newFace)k.x=Math.min(CAT_WORLD_MAX,newFace);
     if(dx<0&&k.x<=oldFace+2&&k.x>newFace)k.x=Math.max(edge+CAT_EDGE_MARGIN,newFace);
   }
 }
 let oldX=p.x,nextGround=terrain(nx);
 p.x=nx;
 if(p.ground){
   if(p.y===platY && p.x>=platL&&p.x<=platR){p.y=platY}
   else if(nextGround>p.y+55){p.ground=false;p.vy=30;setState("fall")}
   else {p.y=nextGround;if(p.x>=stairEnd-3&&p.x<edge&&Math.abs(nextGround-deckTop)<5)p.stairs=true;}
 }
 if(!p.ground){
   let prev=p.y; p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;
   // Same physical ledge catch for the suspended plank, upper deck and either crate face.
   if(catchLedge(prev))return;
   let land=terrain(p.x);if(p.x>=platL+4&&p.x<=platR-4&&prev<=platY&&p.y>=platY)land=Math.min(land,platY);
   if(p.vy>=0&&p.y>=land&&prev<=land+10){if(p.x>edge&&p.stairs&&land===floor)p.dropped=true;p.y=land;p.ground=true;p.vy=0;setState("idle")}
   else if(p.vy>=0&&p.y>floor+20){if(p.x>edge&&p.stairs)p.dropped=true;p.y=floor;p.vy=0;p.ground=true}
 }
 if(!simpleMovement)motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-oldX});
 if(p.ground){
   if(interaction&&!p.hasKey&&p.climbed&&Math.abs(p.x-keyX)<72&&Math.abs(p.y-platY)<12){motion.reset();setState("pickup");return}
   if(interaction&&p.hasKey&&Math.abs(crateX-crateStart)>110&&Math.abs(p.x-doorX)<88&&p.stairs&&p.dropped&&archi.catInBag&&!archi.lockMaria){motion.reset();setState("unlock");return}
   if(pushing&&!specialPrevious)motion.reset();
   setState(pushing?"push":crouch?(direction?"crouch":"crouch_idle"):p.x>stairX&&p.x<stairEnd&&nextGround<floor-4&&direction?"stairs":move.mode==="jump"?"jump":move.mode==="run"?"run":move.mode==="walk"?"walk":"idle");
 }
 
}
function torch(x,y,seed, t){
 let flick=.78+.12*Math.sin(t*18+seed)+.1*Math.sin(t*32+seed*3);
 g.save();g.globalCompositeOperation="screen";
 let r=g.createRadialGradient(x,y,0,x,y,76*flick);r.addColorStop(0,"#ffb34a55");r.addColorStop(.4,"#e257202d");r.addColorStop(1,"#e2572000");g.fillStyle=r;g.fillRect(x-90,y-90,180,180);
 g.globalCompositeOperation="source-over";g.translate(x,y);g.scale(flick,1+.12*Math.sin(t*22+seed));g.fillStyle="#ff943e";g.beginPath();g.moveTo(-4,7);g.quadraticCurveTo(-8,-1,-1,-18);g.quadraticCurveTo(2,-7,7,-4);g.quadraticCurveTo(7,8,0,10);g.fill();g.fillStyle="#fff6ac";g.beginPath();g.ellipse(0,2,2.4,6,0,0,Math.PI*2);g.fill();g.restore();
}
function star(x,y,t){let a=(Math.sin(t*5)+1)/2;g.save();g.translate(x,y);g.globalAlpha=.35+a*.55;g.fillStyle="#fff4b1";g.beginPath();g.moveTo(0,-9);g.lineTo(2,-2);g.lineTo(9,0);g.lineTo(2,2);g.lineTo(0,9);g.lineTo(-2,2);g.lineTo(-9,0);g.lineTo(-2,-2);g.closePath();g.fill();g.restore()}
function drawInteractiveGallery(){
 g.save();g.translate(galleryX,galleryY);g.scale(galleryScale,galleryScale);
 g.drawImage(art.platform,397,94,241,184);
 if(!p.hasKey)g.drawImage(art.key,504,232,26,13);
 const opening=p.done?1:p.state==="exit"?smooth(clamp(p.age/.55,0,1)):0,cos=Math.cos(opening*Math.PI/2),w=78*cos;
 if(w>1){
   g.drawImage(art.doorLeft,1901,195,w,279);g.drawImage(art.doorRight,2057-w,195,w,279);
   g.drawImage(art.handle,1901+(1971-1901)*cos,374,19*cos,23);
   if(!p.unlocked)g.drawImage(art.lock,1901+(1974-1901)*cos,397,13*cos,16);
 }
 const localCrate=(crateX-galleryX)/galleryScale,baseY=(floor-galleryY)/galleryScale;
 g.fillStyle="#0005";g.beginPath();g.ellipse(localCrate,baseY+2,61,7,0,0,Math.PI*2);g.fill();
 g.drawImage(art.crate,localCrate-63,baseY-135,126,137);
 g.restore();
 if(!p.hasKey&&p.x>galleryX+160&&Math.abs(p.x-keyX)>70&&sim%3.8<.45){g.save();g.translate(keyX+4,platY-12);g.scale(.67,.67);star(0,0,sim);g.restore();}
}
function galleryBay(ctx,sourceX,sourceW,worldX){
 // Same scale on both axes including ceiling. Reflect only the narrow top continuation above original art.
 const h=140/galleryScale;ctx.save();ctx.translate(worldX,galleryY);ctx.scale(galleryScale,galleryScale);
 ctx.drawImage(art.gallery,sourceX,0,sourceW,724,0,0,sourceW,724);
 ctx.save();ctx.scale(1,-1);ctx.drawImage(art.gallery,sourceX,0,sourceW,h,0,0,sourceW,h);ctx.restore();ctx.restore();
}
function buildWorld(){
 // Render the level architecture into one continuous world plane, not two scrollable images.
 // The doorway is a new bay and the entire stone walk lane shares one front-lip height.
 const canvas=document.createElement("canvas"),scale=1.5,top=-145,bottom=860;
 canvas.width=Math.ceil(gx(galleryExtent)*scale);canvas.height=Math.ceil((bottom-top)*scale);
 const ctx=canvas.getContext("2d");ctx.setTransform(scale,0,0,scale,0,-top*scale);
 ctx.fillStyle="#111318";ctx.fillRect(0,top,gx(galleryExtent),bottom-top);
 ctx.imageSmoothingQuality="high";
 ctx.drawImage(art.vault,vaultSrcL,0,vaultSrcR-vaultSrcL,941,vaultStart,vaultY,vaultWidth,941*vaultScale);
 galleryBay(ctx,0,2172,galleryX);
 const extension=galleryExtent-2172,topClip=140/galleryScale;
 ctx.save();ctx.translate(gx(galleryExtent),galleryY);ctx.scale(-galleryScale,galleryScale);
 ctx.drawImage(art.gallery,2172-extension,0,extension,724,0,0,extension,724);
 ctx.save();ctx.scale(1,-1);ctx.drawImage(art.gallery,2172-extension,0,extension,topClip,0,0,extension,topClip);ctx.restore();ctx.restore();

 // End of vault joins the same masonry pier. Clip the support to an actual source-column profile.
 ctx.save();ctx.translate(galleryX,galleryY);ctx.scale(galleryScale,galleryScale);
 // The source pier is centred at x=305, not x=296. Trace the actual masonry edges,
 // including the capital and stepped base, so no dark rectangular cutoff remains.
 ctx.beginPath();ctx.moveTo(-19,0);ctx.lineTo(19,0);ctx.lineTo(18,115);ctx.lineTo(24,190);ctx.lineTo(35,196);ctx.lineTo(35,207);ctx.lineTo(29,218);ctx.lineTo(23,239);ctx.lineTo(18,252);ctx.lineTo(17,414);ctx.lineTo(23,422);ctx.lineTo(25,433);ctx.lineTo(28,440);ctx.lineTo(27,466);ctx.lineTo(-27,466);ctx.lineTo(-28,440);ctx.lineTo(-25,433);ctx.lineTo(-23,422);ctx.lineTo(-17,414);ctx.lineTo(-18,252);ctx.lineTo(-23,239);ctx.lineTo(-29,218);ctx.lineTo(-35,207);ctx.lineTo(-35,196);ctx.lineTo(-24,190);ctx.lineTo(-18,115);ctx.closePath();ctx.clip();
 ctx.drawImage(art.gallery,269,0,72,469,-36,0,72,469);ctx.restore();
  // Build a single flat stone walkway across the connecting vault. No baked rock, phantom step
 // or vertical fence cut from the different conceptual painting. Both adjoining floors share y=607.
 const fw=galleryX-vaultStart+62,fy=gy(460),fh=gy(724)-fy;
 const strip=document.createElement("canvas");strip.width=Math.ceil(fw*scale);strip.height=Math.ceil(fh*scale);
 const sg=strip.getContext("2d");sg.drawImage(art.gallery,350,460,fw/galleryScale,264,0,0,strip.width,strip.height);
 sg.globalCompositeOperation="destination-in";
 let fade=sg.createLinearGradient(0,0,0,25*scale);fade.addColorStop(0,"#0000");fade.addColorStop(1,"#000");sg.fillStyle=fade;sg.fillRect(0,0,strip.width,strip.height);
 fade=sg.createLinearGradient((fw-62)*scale,0,fw*scale,0);fade.addColorStop(0,"#000");fade.addColorStop(1,"#0000");sg.fillStyle=fade;sg.fillRect(0,0,strip.width,strip.height);
 ctx.drawImage(strip,vaultStart,fy,fw,fh);
 ctx.save();ctx.beginPath();ctx.rect(0,top,wallR,bottom-top);ctx.clip();ctx.drawImage(art.room,0,roomY,roomW,941);ctx.restore();
 // A 70px physically matching floor overlap from the landing room meets the vault stone lane.
 for(let i=0;i<70;i+=2){ctx.globalAlpha=1-smooth(i/70);ctx.drawImage(art.room,wallR+i,635,2,306,wallR+i,roomY+635,2,306)}
 ctx.globalAlpha=1;
 art.world={canvas,top,bottom,scale};
}
function portalShift(camera){return (camera-(gx(887)-W*.5))*.18/galleryScale;}
// The first vaulted passage uses the same deep wall asset as the stair passage.
 // Work in the original vault image coordinates, beneath the fixed inner arch/columns.
 function firstPortalShift(camera){return (camera-(vaultStart+(1575-vaultSrcL)*vaultScale-W*.5))*.18/vaultScale;}
 let firstPortalCanvas=null;
 function drawFirstVaultPortal(){
   if(!art.corridorDepth)return;
   if(!firstPortalCanvas){firstPortalCanvas=document.createElement("canvas");firstPortalCanvas.width=180;firstPortalCanvas.height=378;}
   const c=firstPortalCanvas,ctx=c.getContext("2d"),x0=1480,y0=252;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);
   ctx.save();ctx.translate(-x0,-y0);
   ctx.beginPath();ctx.moveTo(1506,608);ctx.lineTo(1506,402);ctx.bezierCurveTo(1508,358,1548,300,1587,278);ctx.bezierCurveTo(1606,278,1624,285,1638,302);ctx.lineTo(1638,606);ctx.closePath();ctx.clip();
   const center=1575+firstPortalShift(camX);
   ctx.imageSmoothingQuality="high";
   ctx.drawImage(art.corridorDepth,center-443.5,238,887,443.5);
   // Feather only the dark architectural boundary and floor. The old window is completely covered.
   ctx.globalCompositeOperation="destination-in";
   let edge=ctx.createLinearGradient(1506,0,1543,0);
   edge.addColorStop(0,"#0000");edge.addColorStop(1,"#000");ctx.fillStyle=edge;ctx.fillRect(1480,252,180,378);
   let foot=ctx.createLinearGradient(0,584,0,608);foot.addColorStop(0,"#000");foot.addColorStop(1,"#0000");ctx.fillStyle=foot;ctx.fillRect(1480,252,180,378);
   let crown=ctx.createLinearGradient(0,278,0,320);crown.addColorStop(0,"#0000");crown.addColorStop(1,"#000");ctx.fillStyle=crown;ctx.fillRect(1480,252,180,378);
   ctx.restore();
   g.save();g.translate(vaultStart-vaultSrcL*vaultScale,vaultY);g.scale(vaultScale,vaultScale);
   g.drawImage(c,x0,y0);g.restore();
   // Restore the existing front stone pier wherever its silhouette overlaps the deep field.
   g.save();g.translate(galleryX,galleryY);g.scale(galleryScale,galleryScale);
   g.beginPath();g.moveTo(-19,0);g.lineTo(19,0);g.lineTo(18,115);g.lineTo(24,190);g.lineTo(35,196);g.lineTo(35,207);g.lineTo(29,218);g.lineTo(23,239);g.lineTo(18,252);g.lineTo(17,414);g.lineTo(23,422);g.lineTo(25,433);g.lineTo(28,440);g.lineTo(27,466);g.lineTo(-27,466);g.lineTo(-28,440);g.lineTo(-25,433);g.lineTo(-23,422);g.lineTo(-17,414);g.lineTo(-18,252);g.lineTo(-23,239);g.lineTo(-29,218);g.lineTo(-35,207);g.lineTo(-35,196);g.lineTo(-24,190);g.lineTo(-18,115);g.closePath();g.clip();
   g.drawImage(art.gallery,269,0,72,469,-36,0,72,469);g.restore();
 }
function drawDungeon(dt){
 let cameraActor=archi.active==="cat"&&!archi.catInBag?archi.k:p;let desiredX=clamp(cameraActor.x-W*.43,0,gx(galleryExtent)-W), desiredY=clamp(cameraActor.y-375,-95,0);
 camX=lerp(camX,desiredX,1-Math.exp(-dt*7));camY=lerp(camY,desiredY,1-Math.exp(-dt*5));
 g.fillStyle="#111318";g.fillRect(0,0,W,H);
 g.save();g.translate(-camX,-camY);
 if(art.world)g.drawImage(art.world.canvas,0,art.world.top,gx(galleryExtent),art.world.bottom-art.world.top);
  drawFirstVaultPortal();
  drawInteractiveGallery();
 // The fixed stone arch occludes the independent distant stone wall and window.
 // Its relative displacement is linear in camera position for every frame; no late activation or clamp.
 const off=portalShift(camX);
 g.save();g.translate(galleryX,galleryY);g.scale(galleryScale,galleryScale);
 g.beginPath();g.moveTo(850,437);g.lineTo(850,306);g.bezierCurveTo(850,279,865,262,887,253);g.bezierCurveTo(910,262,925,279,925,306);g.lineTo(925,437);g.closePath();g.clip();
 g.imageSmoothingQuality="high";g.drawImage(art.corridorDepth,887-218+off,224,436,218);
 let shade=g.createLinearGradient(850,0,925,0);shade.addColorStop(0,"#070b13b0");shade.addColorStop(.20,"#070b1330");shade.addColorStop(.8,"#070b1330");shade.addColorStop(1,"#070b13b0");g.fillStyle=shade;g.fillRect(850,243,75,194);g.restore();
 torch(1089,roomY+340,2,sim);
 [254,755,1006,1850,2113].forEach((x,i)=>torch(gx(x),gy(i===0?265:i===1?258:i===2?259:302),i+4,sim));
 if(p.ground&&p.state!=="exit"&&!p.done)shadow(p.x,p.y);
 let suffix=p.dir>0?"R":"L", name=p.state==="walk"?"walk_"+suffix:p.state==="run"?"run_"+suffix:(p.state==="crouch"||p.state==="crouch_idle")?"crouch_walk_"+suffix:p.state==="stairs"?(p.dir<0&&clips.stairs_down_L?"stairs_down_L":"stairs_"+suffix):p.state==="jump"?"jump_"+suffix:p.state==="fall"?"fall_loop":p.state==="grab"||p.state==="pullup"?"grab_pullup_R":p.state==="push"?"push_"+suffix:p.state==="pickup"?"pickup":p.state==="recovery"?"fall_recovery":p.state==="unlock"?"opening_door_back":p.state==="exit"?"walk_back":"idle";
 if(!p.done){
   archi.drawCat(g,"before");
   archi.drawMaria(g,(empty)=>{
   const basic=["idle","walk","run","jump","fall"].includes(p.state);
   if(p.state==="climb_turn"){g.save();g.translate(p.x,p.y);if(p.dir<0)g.scale(-1,1);if(!motion.draw(g,0,0,{empty}))actor("grab_pullup_R",duration("grab_pullup_R",1.1)-.001,0,0,{once:true,empty});g.restore();}else if(basic&&motion.draw(g,p.x,p.y,{empty})){}else{
   let a=p.state==="exit"?clamp(1-p.age/1.65,0,1):1,sc=p.state==="exit"?1-.05*clamp(p.age/1.65,0,1):1;
   
   let local=p.state==="crouch_idle"?0:(p.state==="pullup"||p.state==="grab")?(p.ledge?.anim??0):p.age, phaseName;if(p.state==="stairs")phaseName="stairs"; if(p.state==="push"&&clips[name]?.generated){let press=duration(name,.5,"press");if(local<press){phaseName="press"}else{phaseName="push";local-=press;}}
   if(p.state==="recovery"){let rec=recoveryPlan(), t=p.age+rec.resume; if(t<rec.ld){name="fall_land";local=t;phaseName=rec.landPhase} else if(t<rec.ld+rec.hd){name=rec.seatName||"fall_land";local=name==="fall_land"?rec.ld:0;phaseName=name==="fall_land"?rec.landPhase:undefined} else {name=rec.recName||"idle";local=t-rec.ld-rec.hd;phaseName=rec.recPhase}}
   let crouchTransition=p.ground&&p.crouchBlend>0&&p.crouchBlend<1&&clips.crouch_transition_R?.generated;if(crouchTransition){name="crouch_transition_R";phaseName="down";local=p.crouchBlend*duration(name,.55,"down");}else if(p.state==="crouch")phaseName="walk";let foot=p.y,frameIndex=undefined,stairFlip=false,drawX=p.x;if(p.state==="stairs"){const pose=stairPose();if(pose){name=pose.name;foot=pose.y;frameIndex=pose.frame;phaseName="stairs";drawX=pose.drawX??p.x;stairFlip=!!pose.flip;}}if((p.state==="grab"||p.state==="pullup")&&p.ledge){const exact=ledgeRoot(local,p.ledge,true);drawX=exact.x;foot=exact.y;frameIndex=exact.frame;sc*=exact.scale;}actor(name,local,drawX,foot,{phase:phaseName,frame:frameIndex,once:crouchTransition||["jump","fall","grab","pullup","pickup","recovery","unlock","exit"].includes(p.state),flip:stairFlip||(crouchTransition&&p.dir<0)||(["grab","pullup"].includes(p.state)&&p.ledge?.dir<0),alpha:a,scale:sc,empty});
   }
   });
   archi.drawCat(g,"after");
 }
 // The front layer is cut from the same original hay art; it sits in front of Maria, not behind her.
 if(art.hayFront)g.drawImage(art.hayFront,0,roomY+665*roomScale,470*roomScale,25*roomScale);
 if(p.state==="recovery"){drawHayBurst(p.x,p.y,(recoveryImpactAge??-.12)+p.age);}
 // Separate foreground web lines and wooden fence: move with stronger camera factor, translucent, never block route.
 g.restore();g.save();g.globalAlpha=.58;let front=(camX*1.35)%430;for(let i=-1;i<5;i++){let x=i*430-front;g.strokeStyle="#594330";g.lineWidth=7;g.beginPath();g.moveTo(x,724);g.lineTo(x+38,648);g.stroke();g.lineWidth=.85;g.strokeStyle="#b9a58b";for(let j=0;j<4;j++){g.beginPath();g.moveTo(x+37,650+j*12);g.quadraticCurveTo(x+111,716-j*11,x+160,674+j*8);g.stroke();}for(let j=0;j<5;j++){g.beginPath();g.moveTo(x+37,650);g.lineTo(x+54+j*26,724);g.stroke()}}g.restore();
 let goal=!p.breach?"Пройдите низкий пролом":!p.rocksCrossed?"\u041f\u0435\u0440\u0435\u043f\u0440\u044b\u0433\u043d\u0438\u0442\u0435 \u043a\u0430\u043c\u043d\u0438":!p.hasKey?"Достаньте ключ на высокой платформе":!p.stairs?"Поднимитесь по ступеням":!p.dropped?"Спрыгните с верхней площадки":Math.abs(crateX-crateStart)<=110?"Отодвиньте ящик от двери":!p.unlocked?"Откройте замок":"Проход открыт";
 by("hud").textContent="04  •  Подземелье     "+(p.hasKey?"🔑  ":"")+goal;
 by("help").innerHTML="<kbd>A D / ← →</kbd> ходьба &nbsp; <kbd>Shift</kbd> бег &nbsp; <kbd>C / ↓</kbd> присед &nbsp; <kbd>Space</kbd> прыжок &nbsp; <kbd>E</kbd> действие";
 let hint=p.done||["exit","unlock","grab","pullup","climb_turn"].includes(p.state)?"":p.state==="recovery"?"Мария приходит в себя…":Math.abs(p.x-wallL)<130&&!p.breach?"Удерживайте C, чтобы пройти согнувшись":Math.abs(p.x-(rockL+rockR)/2)<125&&!p.rocksCrossed?"Space + \u0432\u043f\u0440\u0430\u0432\u043e \u2022 \u043f\u0435\u0440\u0435\u043f\u0440\u044b\u0433\u043d\u0438\u0442\u0435 \u043a\u0430\u043c\u043d\u0438":p.ground&&p.y>deckTop+90&&p.x>=edge&&p.x<edge+90?"Space / \u2191 \u2022 \u0437\u0430\u0446\u0435\u043f\u0438\u0442\u0435\u0441\u044c \u0437\u0430 \u043a\u0440\u0430\u0439":p.ground&&p.y>crateTop+70&&Math.abs(Math.abs(p.x-crateX)-crateW/2)<82?"Space / \u2191 \u2022 \u0437\u0430\u043b\u0435\u0437\u0442\u044c \u043d\u0430 \u044f\u0449\u0438\u043a; A/D \u2022 \u0442\u043e\u043b\u043a\u0430\u0442\u044c":Math.min(Math.abs(p.x-platL),Math.abs(p.x-platR))<120&&!p.climbed?"Прыгните к краю платформы":p.climbed&&!p.hasKey&&Math.abs(p.x-keyX)<85&&p.y<400?"E • взять ключ":Math.abs(p.x-doorX)<150&&Math.abs(crateX-crateStart)<=110?"Отодвиньте ящик от двери в любую сторону":Math.abs(p.x-doorX)<90&&p.hasKey&&Math.abs(crateX-crateStart)>110?"E • открыть дверь":"";
 if(p.state!=="recovery"&&!p.done){
   by("hud").textContent+=(archi.active==="cat"?"   🐾 Арчи":"   Мария")+(archi.catInBag?" • Арчи в рюкзаке":" • Арчи рядом/вне рюкзака");
   by("help").innerHTML+=' &nbsp; <kbd>R</kbd> Арчи / рюкзак &nbsp; <kbd>Tab</kbd> сменить героя';
   const catHint=archi.hint?.();if(!archi.catInBag&&Math.abs(p.x-doorX)<130&&archi.active==="maria")hint="Перед выходом верните Арчи в рюкзак (R).";else if(catHint)hint=catHint;
 }
 by("hint").style.display=hint?"block":"none";by("hint").textContent=hint;
 if(debug){g.fillStyle="#000c";g.fillRect(16,90,420,150);g.fillStyle="#fff";g.font="13px monospace";[JSON.stringify({x:p.x.toFixed(0),y:p.y.toFixed(0),state:p.state}),"standing height 145 | crouch gap "+(floor-(roomY+540*roomScale)).toFixed(0),"generated "+generated.size+"/"+desired.length,"rendered "+name+(generated.has(name)?" (new)":" (existing/fallback)")].forEach((s,i)=>g.fillText(s,25,114+i*25))}
 if(p.done){g.fillStyle="#090b10bd";g.fillRect(0,0,W,H);g.textAlign="center";g.fillStyle="#eed4a5";g.font="bold 44px Georgia";g.fillText("Первое испытание пройдено",W/2,H/2-18);g.font="21px system-ui";g.fillText("Ключ найден • галерея пройдена • дверь открыта",W/2,H/2+26);g.font="15px system-ui";g.fillText("Следующая сцена пока не подключена",W/2,H/2+63);g.textAlign="left"}
}
// The actual trigger frame is retained above the hatch; the shaft is drawn at
// its native artwork scale. Flanking bays repeat at the same scale, never stretched.
function route(n){
 document.body.dataset.activeScene=String(n);
 try{history.replaceState(null,"","scene0"+n+"-audio.html?from="+(n===3?"trap":"fall"))}catch{}
 window.ArchibaldMenu?.refresh?.();
}
function beginFall(source, hatchX, camera){
 if(!ready){window.startDungeonPreload();const status=document.querySelector("#status");if(status)status.textContent="Подготовка подземелья…";return false;}
 snapshot=document.createElement("canvas");snapshot.width=W*2;snapshot.height=H*2;
 snapshot.getContext("2d").drawImage(source,0,0,snapshot.width,snapshot.height);
 shaftOrigin=hatchX-290;topSceneCam=camera;
 active=true;scene="fall";campaign=true;fallTime=0;last=performance.now();
 drawFall(0);
 document.querySelector("#dungeon-stage").hidden=false;
 for(const el of document.querySelectorAll("body> #wrap,body>.hud,body>#status,body>#loading"))el.style.display="none";
 route(3);CampaignFrame(frame);return true;
}
window.dungeonBegin=beginFall;
// One deterministic, child-friendly straw burst starts on the actual landing contact.
function drawHayBurst(x,y,impact){
 if(impact<0||impact>=1.38)return;
 g.save();g.lineWidth=1.5;
 for(let i=0;i<34;i++){
  const vel=50+(i*37%98),vx=(i%2?1:-1)*vel,vy=-95-(i*29%112),q=impact-(i%4)*.018;
  if(q<0)continue;
  const px=x+vx*q,py=y-28+vy*q+195*q*q;
  if(py>y-4)continue;
  g.globalAlpha=Math.max(0,(1-q/1.38)*.9);
  const ang=i*1.73+q*7,len=5+i%6;g.strokeStyle=i%3===0?"#ffe09a":"#d99b42";
  g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(ang)*len,py+Math.sin(ang)*len);g.stroke();
 }
 g.restore();
}
const FALL_IMPACT=3.62,FALL_LEAD=.095,FALL_SETTLE=.44;
function drawFall(dt){
 fallTime+=dt;const t=fallTime, entry=embedded||campaign, startFoot=565, shaftTop=545-370,
 endFoot=shaftTop+2210, roomTop=endFoot-660, roomLeft=shaftOrigin;
 const a=clamp(t/FALL_IMPACT,0,1),d=a*a,worldFoot=lerp(startFoot,endFoot,d),impactAge=t-FALL_IMPACT,
 targetScreen=lerp(565,360,smooth(clamp(t/.85,0,1))),
 cameraBase=Math.min(Math.max(0,worldFoot-targetScreen),endFoot-570),
 // A tiny damped camera jolt on actual contact; no artificial easing or hovering before impact.
 bump=impactAge>=0&&impactAge<.20?Math.sin(impactAge*54)*Math.exp(-impactAge*19)*5:0,
 cam=cameraBase+bump,
 camHoriz=roomLeft*smooth(clamp((cameraBase-545)/Math.max(1,endFoot-570-545),0,1)),
 x=lerp(shaftOrigin+290,roomLeft+220,smooth(a)),y=worldFoot-cam;
 g.fillStyle="#262421";g.fillRect(0,0,W,H);
 g.save();g.translate(-camHoriz,-cam);
 // Side architecture extends the 724px-wide shaft using the existing bays at 1:1.
 // Alternate the two original side bays, mirrored only for the architecture.
 let ls=shaftOrigin,rs=shaftOrigin+724;
 for(let k=0;k<6;k++){
   const wide=k%2===0,sw=wide?301:176;
   ls-=sw;g.save();if(wide){g.translate(ls+sw,0);g.scale(-1,1);g.drawImage(art.shaft,423,370,sw,1802,0,545,sw,1802)}else g.drawImage(art.shaft,0,370,sw,1802,ls,545,sw,1802);g.restore();
   const rw=wide?176:301;g.save();if(wide){g.translate(rs+rw,0);g.scale(-1,1);g.drawImage(art.shaft,0,370,rw,1802,0,545,rw,1802)}else g.drawImage(art.shaft,423,370,rw,1802,rs,545,rw,1802);g.restore();rs+=rw;
 }
 g.drawImage(art.shaft,0,370,724,1802,shaftOrigin,545,724,1802);
 // Blend only the top masonry seam into the *actual* landing room, not a second enlarged illustration.
 for(let j=0;j<90;j+=3){g.globalAlpha=j/90;g.drawImage(art.room,0,j,1672,3,roomLeft,roomTop+j,1672,3)}
 g.globalAlpha=1;g.drawImage(art.room,0,90,1672,851,roomLeft,roomTop+90,1672,851);
 // Continue the upper hall in its original size and position while the camera initially descends.
 if(snapshot)g.drawImage(snapshot,0,0,W*2,545*2,0,0,W,545);
 else {g.save();g.beginPath();g.rect(0,0,W,545);g.clip();g.drawImage(art.upper,-topSceneCam,0);
 g.fillStyle="#1d110a";g.beginPath();g.moveTo(shaftOrigin+244,519);g.lineTo(shaftOrigin+365,519);g.lineTo(shaftOrigin+381,545);g.lineTo(shaftOrigin+228,545);g.closePath();g.fill();g.restore()}
 g.restore();
 // The frame's measured foot, not the padded sprite bottom, descends at full speed.
 // Air preparation starts shortly before contact; the crouch/seat compresses briskly after it.
 let fp=fallLoopPose(),renderName=fp.name,local=fp.seek??t,frameIndex=undefined,phase=undefined;
 if(impactAge>=-FALL_LEAD){
  renderName="fall_land";phase="landing";local=0;
  if(impactAge<0)frameIndex=Math.min(2,Math.floor((impactAge+FALL_LEAD)/FALL_LEAD*3));
  else if(impactAge<.10)frameIndex=Math.min(5,3+Math.floor(impactAge*30));
  else frameIndex=Math.min(11,6+Math.floor((impactAge-.10)*22));
 }
 if(a>=.98)shadow(x-camHoriz,y,.8);
 fallVisual={time:t,impactAge,worldFoot,screenFoot:y,camera:cam,velocity:impactAge<0?2*(endFoot-startFoot)*t/(FALL_IMPACT*FALL_IMPACT):0,name:renderName,frame:frameIndex??Math.floor(local*12)%22,ground:impactAge>=0};
 g.save();g.beginPath();g.rect(0,Math.max(0,545-cam),W,H);g.clip();
 actor(renderName,local,x-camHoriz,y,{once:renderName==="fall_land"||fp.once,phase,frame:frameIndex});g.restore();
 if(snapshot&&t<.68){g.save();g.translate(-camHoriz,-cam);g.globalAlpha=1-smooth(clamp(t/.68,0,1));g.drawImage(snapshot,0,545*2,W*2,(H-545)*2,0,545,W,H-545);g.restore();}

 if(cam>roomTop-100)g.drawImage(art.hayFront,roomLeft-camHoriz,roomTop+665-cam,470,25);
 if(impactAge>=0)drawHayBurst(x-camHoriz,y,impactAge);
 by("hud").textContent="03  ·  Провал";by("help").textContent="Кинематографическая сцена";
 if(impactAge>=FALL_SETTLE&&!fallCompleted){
  fallCompleted=true;scene="dungeon";campaign=true;
  const landDuration=duration("fall_land",.65,clips.fall_land?.phases.landing?"landing":undefined);
  resumeLanding=Math.max(0,landDuration-.01);recoveryImpactAge=impactAge;
  p.x=220;p.y=floor;p.state="recovery";p.age=0;camX=0;camY=0;motion.reset();route(4);drawDungeon(0);
 }
}
function frame(now){if(!active)return;let dt=clamp((now-last)/1000,0,.045);last=now;if(fallTestManual){CampaignFrame(frame);return;}sim+=dt;if(scene==="fall")drawFall(dt);else {dungeonStep(dt);drawDungeon(dt)}interaction=false;jumpEdge=false;catREdge=false;catTabEdge=false;catSniffEdge=false;CampaignFrame(frame)}
window.dungeonTest={manualFall:(on)=>{fallTestManual=!!on},advanceFall:(delta)=>{if(scene==="fall"){const dt=Math.max(0,Number(delta)||0);sim+=dt;drawFall(dt)}return fallVisual},state:()=>({...p,archi:archi.info(),catBounds:catMoveOptions(archi.k),crateX,crateW,crateMin,crateMax,crateStart,crateTop,ledgeTargets:ledgeTargets(),ledgeVisual:(p.ledge&&(p.state==="grab"||p.state==="pullup"))?ledgeRoot(p.ledge.anim,p.ledge,true):null,deckY:deckTop,stairPose:p.state==="stairs"?stairPose():null,wallL,wallR,rockL,rockR,rockTop,rockRadius,platL,platR,platY,keyX,doorX,edge,generated:[...generated],clipInfo:Object.fromEntries([...generated].map(k=>[k,{fps:clips[k].fps,frames:clips[k].frames.length,anchor:clips[k].anchor,scale:clips[k].scale,phases:clips[k].phases,rootOffsets:clips[k].rootOffsets?.length||0,pages:clips[k].pages?.length||0}])),errors,ready,scene,active,camX,camY,fallTime,fallVisual,recoveryImpactAge,roomScale,galleryScale,galleryX,galleryY,worldWidth:gx(galleryExtent),portalOffset:portalShift(camX),firstPortalOffset:firstPortalShift(camX),stairTreads,stairEnd,motion:motion.info(),standingHeight:145,cinematicBodyScale:cinematicBodyEnvelopes,breachClearance:floor-(roomY+540),resumeLanding}),key:(k,v)=>{k=k.toLowerCase();if(v){keys.add(k);if(k===" "||k==="w"||k==="arrowup")jumpEdge=true;if(k==="e")interaction=true;if(k==="r")catREdge=true;if(k==="tab")catTabEdge=true;if(k==="q")catSniffEdge=true;}else keys.delete(k)},step:(n=1)=>{for(let i=0;i<n;i++){sim+=1/60;dungeonStep(1/60);jumpEdge=false;interaction=false;catREdge=false;catTabEdge=false;catSniffEdge=false;}drawDungeon(1/60)}};
let prepPromise=null;window.startDungeonPreload=()=>prepPromise||(prepPromise=(window.__backgroundDungeonLoading=embedded,initialize()).finally(()=>window.__backgroundDungeonLoading=false).catch(e=>{by("hud").textContent="Ошибка загрузки: "+e.message;console.error(e);prepPromise=null;}));if(!embedded)window.startDungeonPreload();
})();










