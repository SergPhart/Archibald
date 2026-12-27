(() => {

"use strict";

const WALK_SPEED=116,RUN_SPEED=300,WALK_FRAME_DISTANCE=4,RUN_FRAME_DISTANCE=9.8,gaitSpeed=run=>run?RUN_SPEED:WALK_SPEED;

function gaitFrame(k){return k.mode==="run"?6+Math.floor((k.gaitTravel||0)/RUN_FRAME_DISTANCE)%16:Math.floor((k.gaitTravel||0)/WALK_FRAME_DISTANCE)%8;}

function trackGait(k,dx){if(k.mode==="walk"||k.mode==="run")k.gaitTravel=(k.gaitTravel||0)+Math.abs(dx);}

const clips={}, clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), lerp=(a,b,t)=>a+(b-a)*t;

const alias={paw:"archi_paw_R",jump:"archi_jump_R",jumpWalk:"archi_jump_walk_R",jumpRun:"archi_jump_run_R",jumpVertical:"archi_jump_vertical_R",sit:"archi_sit_down_R",edge_refuse:"archi_edge_refuse_R",crawl:"archi_crawl_R",sniff:"archi_sniff_R",rise:"archi_rise_R",run:"archi_run_R",turnA:"archi_turn_R_front",turnB:"archi_turn_front_L",idle_sit:"archi_idle_sit_R",groom:"archi_scratch_R",sit_front:"archi_sit_front",seatA:"archi_seated_turn_R_front",seatB:"archi_seated_turn_front_L",frontRise:"archi_front_rise",frontLook:"archi_idle_front_look",frontGroom:"archi_idle_front_groom",crawlLoop:"archi_crawl_loop_R"};

async function load(loadImage){

 await Promise.all(Object.entries(window.archiGenerated||{}).map(async([name,a])=>{

  try{const im=await loadImage(a.path||"generated/cat/"+name+".png");const m=a.meta||{};clips[name]={im,frames:a.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:320,y:450},scale:31/(m.reference_height||300),meta:m}}catch(e){console.warn("Archi clip missing",name)}

 }));

}

function dur(mode,fallback=1.67){let c=clips[alias[mode]];return c?c.frames.length/c.fps:fallback}

function ready(mode){return Boolean(clips[alias[mode]])}

function begin(k,mode){if(k.mode!==mode){k.mode=mode;k.age=0;k.contact=false;if(mode==="walk"||mode==="run")k.gaitTravel=0}}

function sittingPose(k){

 if(!k.seatNew||k.seatClip==="edge_refuse"||!ready("seatA")||!ready("seatB"))return {part:"side",t:0};

 let u=k.age%20;

 if(u>=8.5&&u<8.5+dur("seatA"))return {part:"seatA",t:u-8.5};

 if(u>=8.5+dur("seatA")&&u<17.5)return {part:"front",t:u-8.5-dur("seatA")};

 if(u>=17.5&&u<17.5+dur("seatB"))return {part:"seatB",t:u-17.5};

 return {part:"side",t:u};

}

// Player-directed departure bypasses the rest of autonomous idle. Frames are sampled

// only across actual pose changes: seated quarter-turn, rise, target-side turn.

function startSeatDeparture(k,d,pose=null){

 if(!d)return false;

 let from=k.dir||1,v=pose||sittingPose(k),plan=[];

 const add=(mode,a,b,sec,flip,move=false)=>{if(sec>.001)plan.push({mode,a,b,sec,flip,move})};

 const sideRise=()=>add("rise",2,11,.34,d<0,true);

 const frontExit=()=>{add("frontRise",1,9,.19,false);add("turnB",3,12,.21,d>0,true)};

 if(v.part==="side"){

   if(d===from)sideRise();else{add("seatA",3,15,.25,from<0);frontExit()}

 }else if(v.part==="seatA"){

   const f=clamp(v.frame??Math.floor(v.t*12),0,15);if(f<15)add("seatA",f,15,.25*(15-f)/12,from<0);frontExit();

 }else if(v.part==="seatB"){

   const f=clamp(v.frame??Math.floor(v.t*12),0,15);

   if(d===from){if(f<15)add("seatB",f,15,.25*(15-f)/15,from>0);sideRise()}

   else{if(f>2)add("seatB",f,2,.25*(f-2)/13,from>0);frontExit()}

 }else frontExit();

 k.departure={target:d,clock:0,plan,total:plan.reduce((sum,z)=>sum+z.sec,0)};k.still=0;k.contact=false;k.queued=null;begin(k,"seat_depart");return true;

}

function seatDeparturePose(k){let a=k.departure;if(!a)return null;let t=a.clock;

 for(let i=0;i<a.plan.length;i++){let p=a.plan[i];if(t<p.sec||i===a.plan.length-1){let u=clamp(t/p.sec,0,1);return {...p,frame:Math.round(lerp(p.a,p.b,u)),u,flip:p.flip}}t-=p.sec}

 return null;

}

function stepSeatDeparture(k,dt,d,opt){

 let a=k.departure;if(!a){begin(k,"stand");return false}let before=seatDeparturePose(k);

 // While visibly turning toward the camera or rising front-on, a changed input can

 // select the other exit without mirroring an existing sideways seated pose.

 if(d&&d!==a.target&&a.plan.some(z=>z.mode==="turnB")&&(before?.mode==="seatA"||before?.mode==="frontRise"||(before?.mode==="turnB"&&before.u<.18))){a.target=d;for(let z of a.plan)if(z.mode==="turnB")z.flip=d>0;}

 a.clock=Math.min(a.total,a.clock+dt);let p=seatDeparturePose(k),speed=gaitSpeed(opt.run);k.y=opt.floor;

 if(p?.move&&d===a.target&&!k.queued){let u=clamp((p.u-.15)/.85,0,1);k.x=clamp(k.x+a.target*speed*u*dt,opt.min,opt.max);k.departureV=a.target*speed*u;}

 if(a.clock>=a.total){k.dir=a.target;k.departure=null;k.still=0;

   if(k.queued){let next=k.queued;action(k,next)}else if(d===k.dir)begin(k,opt.run?"run":"walk");else if(d&&d!==k.dir&&ready("turnA")&&ready("turnB"))startTurn(k,d);else begin(k,"stand");

 }return true;

}

function rise(k,action){

 if(k.mode==="seated"){

   let v=sittingPose(k);

   if(v.part!=="side"){

      if(action)k.queued=action;

      k.seatExitA=v.part==="seatA"?Math.max(0,dur("seatA")-v.t):0;

      k.seatExitB=v.part==="seatB"?v.t:0;

      k.seatExitDir=k.dir||1;

      begin(k,"seat_exit");return;

   }

 }

 if(action)k.queued=action;k.riseNew=Boolean(k.seatNew&&ready("sit"));begin(k,"rise")

}

function startTurn(k,d){k.turnFrom=k.dir||1;k.turnTo=d;begin(k,"turn");k.still=0}

function action(k,mode){

 k.queued=null;k.contact=false;

 if(mode==="jump"){k.jumpKind=chooseJump(k);k.jumpDir=k.dir||1;k.jumpStart=undefined;k.jumpEnd=undefined;k.jumpPhase="anticipation";k.jumpFrame=0;k.jumpVx=0;k.jumpClock=0;}

 begin(k,mode);k.still=0

}

function request(k,mode){

 if(["paw","sniff","jump","edge_refuse","crawl","crawl_hold","turn"].includes(k.mode))return false;

 if(k.mode==="seated"||k.mode==="sit"){rise(k,mode);return true;}

 if(k.mode==="rise"||k.mode==="seat_exit"||k.mode==="seat_depart"){k.queued=mode;return true;}

 action(k,mode);return true;

}

function drawGenerated(g,mode,k,t,options={}){

 let a=clips[alias[mode]];if(!a)return false;let n=a.frames.length;

 let i=options.frame!==undefined?clamp(options.frame,0,n-1):Math.floor(Math.max(0,t)*a.fps);

 if(options.loopFrom!==undefined&&i>=n){let l=options.loopFrom;i=l+(i-l)%(n-l)}

 else i=options.loop?i%n:Math.min(i,n-1);if(options.reverse)i=n-1-i;

 let r=a.frames[i],s=a.scale,track=a.meta?.jump_anchor_track?.[i],anchor=track?(Array.isArray(track)?{x:track[0],y:track[1]}:track):a.anchor;g.save();g.translate(k.x,k.y);if(options.flip??(k.dir<0))g.scale(-1,1);g.drawImage(a.im,r.x,r.y,r.w,r.h,-anchor.x*s,-anchor.y*s,r.w*s,r.h*s);g.restore();return true;

}

function render(g,k,legacy){

 const mode=k.mode,t=k.age;

 if(mode==="seat_depart"){let p=seatDeparturePose(k);if(p&&drawGenerated(g,p.mode,k,0,{frame:p.frame,flip:p.flip}))return;}

 if(mode==="rise"){if(k.riseNew&&ready("rise")&&drawGenerated(g,"rise",k,t,{frame:Math.min(12,Math.floor(t*12))}))return;if(k.riseNew&&drawGenerated(g,"sit",k,t,{reverse:true}))return;legacy("rise",t,true);return}

 if(mode==="sit"){if(drawGenerated(g,"sit",k,t))return;legacy("rise",t/.72,true,true);return}

 if(mode==="seat_exit"){

   if(t<k.seatExitA&&drawGenerated(g,"seatA",k,dur("seatA")-k.seatExitA+t,{flip:k.seatExitDir<0}))return;

   if(drawGenerated(g,"seatB",k,t-k.seatExitA+k.seatExitB,{flip:k.seatExitDir>0}))return;

 }

 if(mode==="seated"){

   let v=sittingPose(k);

   if(v.part==="seatA"&&drawGenerated(g,"seatA",k,v.t,{flip:k.dir<0}))return;

   if(v.part==="seatB"&&drawGenerated(g,"seatB",k,v.t,{flip:k.dir>0}))return;

   if(v.part==="front"){

      let clip=v.t<3.6?"frontLook":"frontGroom",t=v.t<3.6?v.t-.4:v.t-3.6;

      if(t>=0&&t<dur(clip)&&drawGenerated(g,clip,k,t,{flip:false}))return;

      if(drawGenerated(g,"seatA",k,100,{flip:false}))return;

   }

   if(k.seatNew&&k.seatClip!=="edge_refuse"&&ready("idle_sit")){

   let u=t%8.5,turn=Math.floor(t/8.5)%3;let which=turn===2&&ready("groom")?"groom":"idle_sit";

   if(u>=2.0&&u<2.0+dur(which)&&drawGenerated(g,which,k,u-2))return;

 }

 if(k.seatNew&&drawGenerated(g,k.seatClip==="edge_refuse"?"edge_refuse":"sit",k,100))return;

   legacy("seated",0,true);return

 }

 if(mode==="edge_refuse"&&drawGenerated(g,"edge_refuse",k,t))return;

 if(mode==="crawl_hold"&&drawGenerated(g,"crawlLoop",k,100))return;

 if(mode==="crawl_hold"&&drawGenerated(g,"crawl",k,100))return;

 if(mode==="crawl"&&t>=dur("crawl")&&drawGenerated(g,"crawlLoop",k,t-dur("crawl"),{loop:true}))return;

 if(mode==="crawl"&&drawGenerated(g,"crawl",k,t,{loopFrom:12}))return;

 if(mode==="jump"&&drawGenerated(g,k.jumpKind||"jump",k,t,{frame:k.jumpFrame,flip:(k.jumpDir||k.dir)<0}))return;

 if(["paw","sniff","jump"].includes(mode)&&drawGenerated(g,mode,k,t))return;

 if(mode==="stand"&&drawGenerated(g,"paw",k,0))return;

 if(mode==="turn"){

   let u=clamp(t/.78,0,1);

   if(u<.5&&drawGenerated(g,"turnA",k,0,{frame:Math.min(13,Math.floor(u*28)),flip:k.turnFrom<0}))return;

   if(drawGenerated(g,"turnB",k,0,{frame:Math.min(14,Math.floor((u-.5)*30)),flip:k.turnTo>0}))return;

 }

 if(mode==="run"&&drawGenerated(g,"run",k,t,{frame:gaitFrame(k)}))return;

 if(mode==="walk"||mode==="run"){legacy("walk",gaitFrame(k)/(window.scene05Cat?.walk?.fps||8),false);return}

 legacy("seated",0,true)

}

function update(k,dt,d,opt){

 const F=opt.floor,min=opt.min,max=opt.max,gate=opt.gate,closed=opt.gateClosed,nearTunnel=closed&&opt.crawlNearGate!==false&&Math.abs(k.x-gate)<126;

 let walk=gaitSpeed(opt.run),legacyRise=opt.legacyRise||1.625;

 k.y=Number.isFinite(k.y)?k.y:F;k.still=k.still||0;

 if(k.mode==="paw"||k.mode==="sniff"){

   if(!k.contact&&k.age>=((k.mode==="paw"?13:10)/12)){k.contact=true;if(k.mode==="paw")opt.onPaw?.();else opt.onSniff?.()}

   if(k.age>=dur(k.mode)){begin(k,"stand");k.still=0}return;

 }

 if(k.mode==="jump"){jumpStep(k,dt,d,opt);return}

 if(k.mode==="edge_refuse"){

   k.y=F;if(k.age>=dur("edge_refuse")){k.seatNew=true;k.seatClip="edge_refuse";begin(k,"seated")}return

 }

 if(d&&k.edge&&d<0)k.edge=false;

 if(d&&k.edge&&d>0){if(!["seated","edge_refuse"].includes(k.mode))begin(k,"edge_refuse");return}

 if(k.mode==="seat_depart"){stepSeatDeparture(k,dt,d,opt);return;}

 if(k.mode==="turn"){

   const u=clamp(k.age/.78,0,1),v=u<.5?k.turnFrom*(1-u*2)*walk*.24:k.turnTo*(u*2-1)*walk*.36;

   k.x=clamp(k.x+v*dt,min,max);k.y=F;

   if(u>=1){k.dir=k.turnTo;begin(k,d?(opt.run&&ready("run")?"run":"walk"):"stand");k.still=0}return;

 }

 if(k.mode==="seat_exit"){

   k.y=F;

   if(k.age>=k.seatExitA+dur("seatB")-k.seatExitB){

      k.dir=k.seatExitDir; k.riseNew=true;begin(k,"rise")

   }return;

 }

 if(k.mode==="rise"){

   if(d&&!k.riseNew)k.dir=d;

   let length=k.riseNew?(ready("rise")?13/12:dur("sit")):legacyRise;

   // Actual departure starts during the rising pose, then advances continuously with the walking cycle.

   let start=k.riseNew?length*.40:.20;

   if(d&&!k.queued&&k.age>start&&d===k.dir){let v=walk*.85*clamp((k.age-start)/(length-start),.18,1);k.x=clamp(k.x+d*v*dt,min,max)}

   if(k.age>=length){if(k.queued){let next=k.queued;action(k,next)}else if(d&&d!==k.dir&&ready("turnA")&&ready("turnB"))startTurn(k,d);else begin(k,d?(opt.run&&ready("run")?"run":"walk"):"stand");k.still=0}

   return

 }

 if(k.mode==="sit"){

   if(k.age>=dur("sit",legacyRise*.72)){k.seatNew=true;k.seatClip="sit";begin(k,"seated")}

   else if(d&&k.age<.14){begin(k,"walk")}

   return

 }

 if(d){

   k.still=0;

   if(k.mode==="seated"){if(ready("seatA")&&ready("frontRise")&&ready("turnB")&&ready("rise")){startSeatDeparture(k,d);stepSeatDeparture(k,dt,d,opt)}else rise(k);return}

   if(k.dir!==d&&!nearTunnel&&["walk","run","stand"].includes(k.mode)&&ready("turnA")&&ready("turnB")){startTurn(k,d);return}

   k.dir=d;

   // Crouch before reaching the low gate; keep the low pose throughout the moving tunnel segment.

   if(nearTunnel){if(k.mode==="crawl_hold"){begin(k,"crawl");k.age=1.2}else begin(k,"crawl")}

   else if(k.mode==="crawl"||k.mode==="crawl_hold")begin(k,"walk");

   else begin(k,opt.run&&ready("run")?"run":"walk");

   let speed=k.mode==="crawl"?66:walk, nx=clamp(k.x+d*speed*dt,min,max);

   if(nx>=max&&d>0&&opt.refuse!==false){k.x=max;k.edge=true;begin(k,"edge_refuse");return}

   trackGait(k,nx-k.x);k.x=nx;k.y=F;

 }else{

   if(k.mode==="crawl"&&nearTunnel){begin(k,"crawl_hold");return}

   if(k.mode==="crawl_hold"&&nearTunnel)return;

   if(k.mode==="crawl_hold")begin(k,"stand");

   k.still+=dt;

   if(k.mode==="walk"||k.mode==="run")begin(k,"stand");

   if(k.mode==="stand"&&k.still>.80)begin(k,"sit");

 }

}

// A moving jump retains its actual walk/run velocity from the very first preparation frame.

// Collision coordinates are the root foot plane: individual clip anchors remove any baked root offset.

function chooseJump(k){return k.mode==="run"&&ready("jumpRun")?"jumpRun":k.mode==="walk"&&ready("jumpWalk")?"jumpWalk":ready("jumpVertical")?"jumpVertical":"jump"}

function jumpSpec(kind){

 const a=clips[alias[kind]],fps=a?.fps||12,n=a?.frames.length||20,m=a?.meta||{},phase=m.jump_phases||{};

 const moving=kind==="jumpWalk"||kind==="jumpRun",vertical=kind==="jumpVertical";const takeoff=clamp(Number(phase.takeoff??(moving?3:6)),1,n-2);

 const land=clamp(Number(phase.land??(moving?Math.max(takeoff+1,n-4):15)),takeoff+1,n-1);

 // Run source frames 16–24 are two redundant gallop cycles. Contact 12, compression 13–14 and normal stride 15 suffice.

 const resume=clamp(kind==="jumpRun"?Number(phase.gait_recovery_start??15)+1:Number(phase.resume??n),land+1,n);

 const apex=clamp(Number(phase.apex??(takeoff+land)/2),takeoff,land);

 // New moving clips use measured source phase timings; no hidden stationary hold.

 const end=kind==="jumpRun"?2/3:kind==="jumpWalk"?2/3:vertical?.92:resume/fps;

 // A short preparation and believable airborne duration are timed independently of the

 // number of source frames in each phase; landing always starts at actual contact.

 const pre=kind==="jumpRun"?.10:kind==="jumpWalk"?.13:vertical?.14:takeoff/fps;

 const air=kind==="jumpRun"?.40:kind==="jumpWalk"?.37:vertical?.60:(land-takeoff)/fps;

 return {kind,moving,vertical,n,fps:resume/end,takeoff,apex,land,resume,pre,air,end,

    speed:kind==="jumpRun"?gaitSpeed(true):kind==="jumpWalk"?gaitSpeed(false):0,height:kind==="jumpRun"?46:kind==="jumpWalk"?34:vertical?75:25};

}

function jumpBounds(k,opt){let lo=opt.min,hi=opt.max-25;if(opt.gateClosed&&Number.isFinite(opt.gate)){

 const margin=126;if(Math.abs(k.x-opt.gate)<margin)return {lo:k.x,hi:k.x};

 if(k.x<opt.gate)hi=Math.min(hi,opt.gate-margin);else lo=Math.max(lo,opt.gate+margin);

 }for(const [a,b] of opt.noJumpZones||[]){if(k.x>=a&&k.x<=b)return {lo:k.x,hi:k.x};if(k.x<a)hi=Math.min(hi,a-.1);else lo=Math.max(lo,b+.1);}

 if(lo>hi)return {lo:k.x,hi:k.x};return {lo,hi};}

function canJump(k,opt){
 const spec=jumpSpec(chooseJump(k));
 if(k.edge||(opt.noJumpZones||[]).some(([a,b])=>k.x>=a&&k.x<=b)||["crawl","crawl_hold","edge_refuse"].includes(k.mode)||opt.gateClosed&&Math.abs(k.x-opt.gate)<=145)return false;
 // A stationary vertical leap only needs support under the root; no exception
 // for a refused edge, tunnel, or unsupported point. Moving margins unchanged.
 if(spec.vertical)return k.x>=opt.min+2&&k.x<=opt.max-2;
 if(!(k.x>opt.min+30&&k.x<opt.max-70))return false;
 let dir=k.dir||1,{lo,hi}=jumpBounds(k,opt),end=k.x+dir*(spec.moving?spec.speed*spec.end:42);
 return end>=lo&&end<=hi;
}

function jumpStep(k,dt,d,opt){

 const spec=jumpSpec(k.jumpKind||"jump"),F=opt.floor,dir=k.jumpDir||k.dir||1,prev=k.jumpClock||0,t=Math.min(spec.end,prev+dt),{lo,hi}=jumpBounds(k,opt);

 if(!Number.isFinite(k.jumpStart)){k.jumpStart=k.x;k.jumpEnd=spec.vertical?k.x:clamp(k.x+dir*42,lo,hi)}

 const elapsed=t-prev;

 k.jumpClock=t;k.dir=dir;

 const u=clamp((t-spec.pre)/spec.air,0,1);k.jumpPhase=t<spec.pre?"anticipation":t<spec.pre+spec.air?"air":"landing";

 const frame=t<spec.pre?lerp(0,spec.takeoff,clamp(t/spec.pre,0,1)):t<spec.pre+spec.air?(u<=.5?lerp(spec.takeoff,spec.apex,u*2):lerp(spec.apex,spec.land,(u-.5)*2)):lerp(spec.land,spec.resume,clamp((t-spec.pre-spec.air)/(spec.end-spec.pre-spec.air),0,1));

 k.jumpFrame=clamp(Math.floor(frame),0,spec.resume-1);

 if(spec.moving){

    // Constant forward velocity during compression, airborne movement and landing; no teleport.

    const next=clamp(k.x+dir*spec.speed*elapsed,lo,hi);k.jumpVx=elapsed?(next-k.x)/elapsed:dir*spec.speed;k.x=next;

 }else{const next=lerp(k.jumpStart,k.jumpEnd,u);k.jumpVx=elapsed?(next-k.x)/elapsed:0;k.x=next;}

 // Ballistic parabola peaks at the source's measured jump apex. Landing frame exactly meets floor.

 k.y=F-((spec.moving||spec.vertical)?4*u*(1-u):Math.sin(Math.PI*u))*spec.height;

 if(t>=spec.end){

    k.y=F;k.jumpStart=undefined;k.jumpEnd=undefined;k.jumpClock=0;k.jumpPhase="complete";k.still=0;

    if(spec.moving&&d===dir){

       const gait=opt.run&&(ready("run")||spec.kind==="jumpRun")?"run":"walk",same=spec.kind===(gait==="run"?"jumpRun":"jumpWalk");

       begin(k,gait);if(same){const lastGait=spec.kind==="jumpRun"?6:Number(clips[alias[spec.kind]]?.meta?.jump_resume_gait_frame);k.jumpResumeGaitFrame=lastGait;if(Number.isFinite(lastGait)){k.gaitTravel=gait==="run"?Math.max(0,lastGait-6)*RUN_FRAME_DISTANCE:lastGait*WALK_FRAME_DISTANCE;k.age=0;}}

    }

    else if(spec.moving&&d&&d!==dir&&ready("turnA")&&ready("turnB"))startTurn(k,d);

    else begin(k,"stand");

 }

}

window.ArchiMotion={load,render,update,request,canJump,ready,dur,jumpStep,jumpSpec,drawGenerated,startSeatDeparture,stepSeatDeparture,seatDeparturePose,gaitSpeed,gaitFrame,trackGait,gaitFrameDistances:{walk:WALK_FRAME_DISTANCE,run:RUN_FRAME_DISTANCE},loaded:()=>Object.keys(clips)};

})();

