(() => {
"use strict";
const W=1287,H=724,F=560,HALF=2172,WORLD=4344,ENTRY=160,FLAG=260,FLAG_TOP=247,RESCUE=4100,ROPE=4210,EXIT=4258,STAGE_Y=487,SPECIAL=3880;
const TABLE_HEIGHT=88,GUEST_HEIGHT=72,TIP_SPEED=76,TIP_SCALE=1.10,TIP_DRAW_HEIGHT=145*TIP_SCALE;
const STIR_POINTS=[{table:1,slot:0,x:1040,loops:2,offset:0},{table:5,slot:0,x:3375,loops:3,offset:4.7}];
const tables=[{x:535,w:320,open:true,type:0},{x:1120,w:380,type:1},{x:1740,w:390,type:2},{x:2320,w:370,type:0,types:[4,3]},{x:2915,w:390,type:0,types:[0,2]},{x:3375,w:300,type:1}];
const fixed=[430,680,965,1310,1590,1950,2215,2565,2850,3190,3530].map((x,i)=>({id:i,x,y:[268,248,275,252,282,260,235,268,248,275,252][i],w:[210,208,190,204,182,208,186,202,190,220,248][i]}));
const CLOTH_CAT_HEIGHT=50,CLOTH_JUMP_HEIGHT=47,CLIMB_LOOP_DISTANCE=32,SLIDE_LOOP_DISTANCE=45;
const CAT_JUMP={gravity:760,vy:340,walk:228,run:356}; const rim=z=>z.w*.39;
const prop={},clips={};
const cv=document.querySelector('#cv'),g=cv.getContext('2d'),by=id=>document.getElementById(id),keys=new Set();
cv.width=W*2;cv.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const art={},cat={},bags={},leverClips={},enemyClips={};
const motion=new MariaTerrainMotion.Controller(145),bagCue=new ArchiBagReturn.Cue();
const p={x:170,y:F,dir:1,mode:'idle',age:0,ground:true,vy:0,depth:0},k={x:170,y:F,dir:1,mode:'seated',age:0,still:0};
let s={ready:false,t:0,cam:0,phase:'play',phaseT:0,active:'maria',catInBag:true,catVisible:false,released:false,standAge:-1,reunited:false,returnCount:0,checkpoint:170,failures:0,guard:{x:1150,dir:-1,age:0,travel:0,pause:0,alert:0,investigate:0},hidden:false,alcove:null,clue:false,chainPulled:false,gate:[0,0,0],targets:[0,0,0],plate:false,switchA:false,latch:false,returnAfterLatch:false,done:false,msg:'',until:0,events:[]};
let last=0,interact=false,swap=false,jump=false,bagEdge=false,sniff=false,paused=false,prevMotionPhase='',prevActor='';
const imageCache=new Map();const load=url=>{if(!imageCache.has(url))imageCache.set(url,new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error(url));i.src=url}));return imageCache.get(url)};
function say(msg,t=3.3){s.msg=msg;s.until=s.t+t}
function emit(name,x,amp=1){s.events.push({id:(s.eventSerial=(s.eventSerial||0)+1),name,x,amp,t:s.t});if(s.events.length>80)s.events.shift()}
function state(a,v){if(a.mode!==v){a.mode=v;a.age=0}}
function phase(n){s.phase=n;s.phaseT=0}
function movement(){return MariaTerrainMotion.axis(keys)}const run=()=>keys.has('shift');
function idx(A,t,once=false){let v=Math.floor(Math.max(0,t)*A.fps);return once?Math.min(v,A.frames.length-1):v%A.frames.length}
function draw(A,r,x,y,w,h,flip=false,alpha=1){g.save();g.globalAlpha*=alpha;if(flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(A.im,r.x,r.y,r.w,r.h,0,0,w,h)}else g.drawImage(A.im,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()}
function kitten(name,t,once=false,rev=false){let A=cat[name];if(!A)return;let i=idx(A,t,once);if(rev)i=A.frames.length-1-i;let r=A.frames[i],sc=.202;draw(A,r,k.x-128*sc,k.y-216*sc,256*sc,256*sc,k.dir<0)}
const SOURCE=.202*145/152,BAG_REMOVE='backpack_remove_empty_R',BAG_DON='backpack_don_full_R';
const releaseBottom=[752,752,752,752,752,752,752,752,752,752,752,751,750,748,742,733,726,718,713,709,708,708,708,708,708,708,708,708,708,708,708,708,708,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710];
const standBottom=[848,848,848,848,848,848,848,848,849,855,866,883,910,930,967,985,997,999,999,999,999,1003,1003,1003];
function catDuration(n){return cat[n].frames.length/cat[n].fps}
function renderRelease(t){let a=cat.release,i=idx(a,t,true),r=a.frames[i];draw(a,r,p.x-576*SOURCE,F-releaseBottom[Math.min(i,releaseBottom.length-1)]*SOURCE,1152*SOURCE,768*SOURCE,p.dir<0)}
function renderStand(t){let a=cat.stand,i=idx(a,t,true),r=a.frames[i],sc=.7422512234910277*SOURCE;draw(a,r,p.x+(149.4567699836868-576)*SOURCE,F-standBottom[Math.min(i,standBottom.length-1)]*sc,1152*sc,1024*sc,p.dir<0)}
function bagReady(){return Boolean(bags[BAG_REMOVE]&&bags[BAG_DON]&&ArchiMotion.ready('rise'))}
function bagDuration(n){return bags[n].frames.length/bags[n].fps}
function bagFrame(n,t){ArchiBagReturn.drawBag(g,bags[n],t,p.x,p.y,s.returnInfo?.side||p.dir||1,145)}

Object.assign(s,{catSurface:'floor',catHop:null,climbAge:0,climbDirection:'up',concert:true,lower:0,lowerAt:null,sleepAt:null,quiet:false,quietAt:null,rescue:0,rescueAt:null,rescued:false,noise:0,checkpoint:ENTRY,skullAt:null,tip:false,tipAge:0,tipTurn:null,tear:0,concertGain:1,catRespawn:null,sleepPan:null,tableSleepAt:Array(6).fill(null),stirActive:null,stirDone:[false,false],blockerAt:null,blockerActor:null,catFloorCaught:false,catFloorCheckpoint:RESCUE});
function platform(id){if(id==='special')return {id:'special',x:SPECIAL,y:240+118*s.lower,w:288};if(Number.isInteger(id))return fixed[id];return null}
function bandNear(x){return x>3620&&x<4100}
function bagBounds(x=p.x){return ArchiBagReturn.floorBounds(x,45,WORLD-55,[])}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&!s.hidden&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function canReturn(){const b=bagBounds();return bagReady()&&s.phase==='play'&&!s.hidden&&s.catSurface==='floor'&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!['jump','paw','sniff','edge_refuse','crawl','crawl_hold'].includes(k.mode)}
function startReturn(){bagCue.clear();motion.reset();state(p,'idle');s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;phase('return_align')}
function updateReturn(dt){const opt={...catOptions(),run:false};ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;if(s.latch)s.returnAfterLatch=true;s.active='maria';s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,'idle');bagCue.clear(true);phase('play');say('Арчи снова в рюкзаке!',2)}})}
function updateBagCue(dt){if(!s.released||s.catInBag||s.phase!=='play'||s.hidden){bagCue.clear(true);return}bagCue.update(dt,{eligible:canReturn(),dist:Math.abs(k.x-p.x),active:s.active,side:ArchiBagReturn.sideOf(p,k),canReact:s.active==='cat'||['seat','seated','sit','stand','idle'].includes(k.mode)})}

function isSneak(){return keys.has('arrowdown')&&s.active==='maria'&&p.ground}
function catOptions(){let z=platform(s.catSurface);return {floor:z?.y??F,min:z?z.x-z.w*.39:44,max:z?z.x+z.w*.39:WORLD-55,gate:-1000,gateClosed:false,run:run(),refuse:false,legacyRise:catDuration('rise'),onPaw:()=>{if(s.winchPull&&s.catSurface===fixed.length-1&&s.lowerAt===null){s.lowerAt=s.t;s.winchPull=false;emit('winch',k.x);say('Арчи тянет за кольцо. Свет рассеивает оркестр!',5)}},onSniff:()=>say('Подними взгляд к цепям и полотнищам.',2.5)}}
function reachFlag(which){s.catSurface=which;k.x=which==='flag'?FLAG:RESCUE;k.mode='climb';k.queued=null;k.edge=false;s.climbAge=0;s.climbDirection=which==='flag'?'up':'down';emit('cloth_grab',k.x,.7)}
function catHop(to,x,y,dir,fromCloth=false){let dist=Math.abs(x-k.x);if(dist>330){say('Подойди к самому краю люстры.',2);return false}if(Math.abs(y-k.y)>155){say('Слишком высоко для прыжка.',2);return false}const up=y<k.y; s.catHop={from:{x:k.x,y:k.y},to:{x,y},surface:to,t:0,duration:Math.max(.60,dist/265),arc:up?42:40,dir,fromCloth};k.mode='jump';k.age=0;k.dir=dir;k.jumpDir=dir;k.jumpKind='jumpVertical';k.queued=null;k.edge=false;emit('cat_jump',k.x,.3);return true}
function freeCatHop(z,dir,boost=false){
 boost=boost&&k.mode==='run'&&k.dir===dir&&(k.gaitTravel||0)>5;const v=boost?CAT_JUMP.run:CAT_JUMP.walk,vy=z.id==='special'&&dir<0?-440:-CAT_JUMP.vy;
 s.catHop={free:true,source:z.id,from:{x:k.x,y:k.y},t:0,vx:dir*v,vy,initialVy:vy,dir,duration:Math.max(.5,-2*vy/CAT_JUMP.gravity),fromCloth:false};
 k.mode='jump';k.age=0;k.dir=dir;k.jumpDir=dir;k.jumpKind=boost?'jumpRun':'jumpWalk';k.queued=null;k.edge=false;emit('cat_jump',k.x,.3);
}
function landFreeCat(q,z,x){s.catHop=null;s.catSurface=z.id;k.x=x;k.y=z.y;k.mode='stand';k.age=0;k.still=0;k.edge=false;k.queued=null;emit('cat_land',k.x,.5)}
function freeCatStep(q,dt){
 q.t+=dt;let px=k.x,py=k.y;k.x+=q.vx*dt;q.vy+=CAT_JUMP.gravity*dt;k.y+=q.vy*dt;
 let j=ArchiMotion.jumpSpec(k.jumpKind),u=clamp(q.t/q.duration,0,1);
 k.jumpFrame=Math.round(u<.12?lerp(0,j.takeoff,u/.12):lerp(j.takeoff,j.land,clamp((u-.12)/.88,0,1)));
 if(q.vy>0){let landings=[...fixed,...(s.lower>.99?[platform('special')]:[])].filter(z=>py<=z.y&&k.y>=z.y).sort((a,b)=>a.y-b.y);
 for(let z of landings){let frac=clamp((z.y-py)/Math.max(.0001,k.y-py),0,1),x=lerp(px,k.x,frac);if(Math.abs(x-z.x)<=rim(z)){landFreeCat(q,z,x);return}}
 }
 if(k.y>=F){k.y=F;s.catRespawn=q.source;s.catHop=null;catchPlayer('Арчи не долетел! Попробуй с края люстры или с разбега.');return}
}
function resetCatCheckpoint(){let z=platform(s.catRespawn);s.catRespawn=null;keys.clear();s.catHop=null;s.active='cat';s.catSurface=z.id;k.x=z.x;k.y=z.y;k.mode='stand';k.age=0;k.queued=null;k.edge=false;k.still=0;phase('play');say('Попробуй ещё раз: ближе к краю, Shift — разбег.',3.5)}
function catStep(dt,d){
 if(s.catHop?.free){freeCatStep(s.catHop,dt);return}
 if(s.catHop){const q=s.catHop;q.t+=dt;const u=clamp(q.t/q.duration,0,1),v=clamp((u-.12)/.76,0,1),j=ArchiMotion.jumpSpec('jumpVertical');k.x=lerp(q.from.x,q.to.x,v);k.y=lerp(q.from.y,q.to.y,v)-Math.sin(Math.PI*v)*q.arc;k.jumpFrame=Math.round(u<.12?lerp(0,j.takeoff,u/.12):u<.88?lerp(j.takeoff,j.land,v):lerp(j.land,j.resume-1,(u-.88)/.12));if(u>=1){s.catHop=null;s.catSurface=q.surface;k.x=q.to.x;k.y=q.to.y;k.mode='stand';k.age=0;k.still=0;k.edge=false;if(q.surface==='rescue'||q.surface==='flag'){k.mode='climb';s.climbAge=0;s.climbDirection=q.surface==='rescue'?'down':'up'}emit('cat_land',k.x,.5)}return}
 const active=s.active==='cat';if(s.catSurface==='flag'||s.catSurface==='rescue'){
  let first=s.catSurface==='flag',up=active&&(keys.has('arrowup')||keys.has('w')),down=active&&(keys.has('arrowdown')||keys.has('s')); if(up||down){const direction=down?'down':'up',before=k.y;k.y=clamp(k.y+(down?1:-1)*77*dt,first?FLAG_TOP:245,F-3);const traveled=Math.abs(k.y-before);if(traveled>0){if(s.climbDirection!==direction){s.climbAge=0;s.climbDirection=direction}const clip=clips[down?'cat-slide':'cat-climb'];const duration=clip?clip.frames.length/clip.fps:1.6;s.climbAge+=traveled/(down?SLIDE_LOOP_DISTANCE:CLIMB_LOOP_DISTANCE)*duration}k.mode='climb';if(down&&k.y>=F-4){k.y=F;s.catSurface='floor';k.mode='stand';k.age=0;k.x+=first?-15:15;if(!first){s.rescued=true;emit('cloth_land',k.x);say('Арчи спустился! Подойди к Марии и нажми R.',4)}}}
  if(active&&jump&&d&&first&&k.y<325){let z=fixed[0];catHop(0,z.x-z.w*.28,z.y,1,true)}else if(active&&jump&&d<0&&!first&&k.y<420){let z=platform('special');catHop('special',z.x+z.w*.28,z.y,-1,true)}return
 }
 let z=platform(s.catSurface),floor=!z;const opt=catOptions();
 if(active&&floor&&Math.abs(k.y-F)<4&&Math.abs(k.x-FLAG)<34&&(keys.has('arrowup')||keys.has('w'))&&!s.quiet){reachFlag('flag');return}
 if(active&&z&&jump){let dir=d||k.dir||1;if(z.id==='special'){
   if(dir>0&&s.rescue>.96){catHop('rescue',RESCUE,clamp(z.y,300,410),1);return}
   if(dir<0){freeCatHop(z,-1,run());return}
   say('Мария должна опустить ткань у помоста.',3);return;
  }else if(z.id===fixed.length-1&&dir>0){if(s.lower>.99){freeCatHop(z,1,run());return}say('E — потянуть за цепь лебёдки над оркестром.',3);return}
  else if(z.id===0&&dir<0){catHop('flag',FLAG,FLAG_TOP,-1);return}
  else {let a=fixed[z.id+dir];if(a){freeCatHop(z,dir,run());return}}
 }
 if(active&&floor&&jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,'jump');
 if(active&&z&&interact&&z.id===fixed.length-1&&s.lowerAt===null&&!s.winchPull){if(Math.abs(k.x-(z.x+72))>40){say('Подойди к кольцу лебёдки и нажми E.',2.5);return}k.dir=1;s.winchPull=ArchiMotion.request(k,'paw')!==false;return}
 if(active&&sniff&&floor)ArchiMotion.request(k,'sniff');
 if(z&&z.id==='special')k.y=z.y;
 ArchiMotion.update(k,dt,d,opt);
 if(z&&k.mode!=='jump')k.y=z.y;
 if(active&&floor&&!s.quiet&&activeBlocker(k,'cat'))return;
}
function nearHazard(x,padding=0){return tables.find((q,i)=>{const slots=q.w>340?[-80,85]:[0];return slots.some(offset=>Math.abs(x-q.x-offset)<84+padding)||(i===0&&Math.abs(x-(q.x-85))<92+padding)})}
function catchPlayer(msg,who=s.active){if(s.phase==='catch')return;phase('catch');s.failures++;emit('capture',who==='cat'?k.x:p.x);say(msg,3.8)}
function activeBlocker(a,who){if(s.quiet||s.sleepPan)return false;if(a.x<337){s.blockerAt=null;s.blockerActor=null;return false}if(a.x>=350&&(s.blockerAt===null||s.blockerActor!==who||s.t-s.blockerAt>2.05)){s.blockerAt=s.t;s.blockerActor=who;emit('skeleton',450,.9);say('Скелет заметил тебя! Не подходи к его руке.',2.6)}if(a.x>=390){a.x=390;if(s.blockerAt!==null&&s.t-s.blockerAt>=1.15){catchPlayer(who==='cat'?'Скелет схватил Арчи! Сначала поднимись по флагу.':'Скелет схватил Марию! Сначала нужно остановить оркестр.',who);return true}}return false}
function resetCheckpoint(){keys.clear();motion.reset();bagCue.clear(true);s.noise=0;s.tip=false;s.tipAge=0;s.tipTurn=null;s.blockerAt=null;s.blockerActor=null;if(s.stirActive){s.stirDone[s.stirActive.id]=false;s.stirActive=null}p.x=s.checkpoint;p.y=F;p.vy=0;p.ground=true;p.mode='idle';p.dir=1;s.active='maria';s.standAge=-1;s.catHop=null;if(!s.quiet){s.catInBag=true;s.catVisible=false;s.released=false;s.catSurface='floor';k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.edge=false;s.lower=0;s.lowerAt=null;s.sleepAt=null;s.sleepPan=null;s.tableSleepAt=Array(6).fill(null);s.stirDone=[false,false];s.stirActive=null;s.concert=true;s.concertGain=1;s.skullAt=null;s.rescue=0;s.rescueAt=null;s.rescued=false}else if(s.catInBag){k.x=p.x;k.y=F}else if(s.rescued){k.x=RESCUE;k.y=F;k.mode='stand';s.catSurface='floor'}else if(s.catSurface==='floor'){s.catSurface=fixed.length-1;k.x=fixed.at(-1).x;k.y=fixed.at(-1).y;k.mode='stand'}phase('play')}
// A single camera-led reveal, from the lowering chandelier back to Maria.
function guestAge(i){let at=s.tableSleepAt[i];return at===null?-1:s.t-at-[.16,.33,.09,.28,.15,.20][i]}
function startSleepPan(){const from=s.cam,to=clamp(p.x-W*.43,0,WORLD-W),introShift=Math.min(80,Math.max(0,from-to)*.06);const mainFrom=from-introShift;const travel=Math.max(.5,(mainFrom-to)/265+.5);s.sleepPan={start:s.t,from,to,mainFrom,travel};keys.clear();motion.reset();phase('sleep_pan');say('Арчи опускает люстру. Смотри, что сейчас произойдёт!',3.2);}
function rampPan(a,T){const r=Math.min(.5,T*.5),len=Math.max(.001,T-r);if(a<=0)return 0;if(a>=T)return 1;if(a<r)return a*a/(2*r*len);if(a>T-r)return 1-(T-a)*(T-a)/(2*r*len);return (a-r*.5)/len;}
function updateSleepPan(){const pan=s.sleepPan;if(!pan)return;
 const elapsed=s.t-pan.start;
 // Start drifting during the lowering, keeping the musicians and light mechanism on screen.
 s.cam=elapsed<3.2?lerp(pan.from,pan.mainFrom,smooth(clamp(elapsed/3.2,0,1))):lerp(pan.mainFrom,pan.to,rampPan(elapsed-3.2,pan.travel));
 if(s.sleepAt!==null){for(let i=tables.length-1;i>=0;i--){const q=tables[i],screenX=q.x-s.cam;if(s.tableSleepAt[i]===null&&screenX>=W*.22&&screenX<=W*.86){s.tableSleepAt[i]=s.t;emit('skeleton',q.x,.45);if(i===0)s.skullAt=s.t+1.85;}}}
 // At the left end include the entire final gag, including the roll beneath the chair.
 if(elapsed>=3.2+pan.travel&&s.tableSleepAt[0]!==null&&s.skullAt!==null&&s.t>=s.skullAt+1.85){s.cam=pan.to;s.sleepPan=null;s.quiet=true;s.quietAt=s.t;s.active='maria';keys.clear();state(p,'idle');motion.reset();phase('play');emit('sleep',p.x);say('Возле спящих — ↓, в промежутках можно идти обычным шагом.',5);}
}
function orchestra(dt){if(s.lowerAt!==null){if(!s.sleepPan&&!s.quiet&&s.sleepAt===null)startSleepPan();s.lower=clamp((s.t-s.lowerAt)/3.2,0,1);const age=s.t-s.lowerAt;s.concertGain=1-smooth(clamp((age-2.25)/.95,0,1));if(s.concertGain<=.001&&s.sleepAt===null){s.concertGain=0;s.sleepAt=s.t;s.concert=false;emit('music_stop',SPECIAL);say('Оркестр умолк. Посмотри, как засыпают гости…',12)}updateSleepPan()}if(s.rescueAt!==null&&!s.phase.startsWith('rope_'))s.rescue=1}
function ropeStart(){s.tip=false;s.tipTurn=null;motion.reset();p.dir=1;p.ground=false;s.ropeStart={x:p.x,y:p.y};s.ropeGrip=false;phase('rope_jump');emit('leverGrip',ROPE,.6)}
function ropeAsset(n){return leverClips['maria_lever_'+n+'_R']}
function ropeDuration(n){let a=ropeAsset(n);return a.frames.length/a.fps}
function ropeFrame(n,t){let a=ropeAsset(n);return {a,f:a.frames[idx(a,t,true)]}}
function ropeGrip(){return {x:ROPE-4,y:F-146+35*s.rescue}}
function ropeRoot(fr){let b=ropeGrip(),sc=145/fr.a.referenceHeight;return {x:b.x+(fr.a.anchor.x-fr.f.grip.x)*sc,y:b.y+(fr.a.anchor.y-fr.f.grip.y)*sc}}
function ropePose(n,t){let a=ropeFrame(n,t),sc=145/a.a.referenceHeight,r=a.f.rect,anchor=a.a.anchor;g.drawImage(a.a.im,r.x,r.y,r.w,r.h,p.x-anchor.x*sc,p.y-anchor.y*sc,r.w*sc,r.h*sc)}
function ropeUpdate(){let n=s.phase.split('_')[1],u=s.phaseT/ropeDuration(n),fr=ropeFrame(n,s.phaseT);if(n==='jump'){if(fr.f.contact&&fr.f.grip){Object.assign(p,ropeRoot(fr));s.ropeGrip=true}else{let contact=fr.a.frames.find(x=>x.contact&&x.grip)||fr.a.frames.at(-1),q=ropeRoot({a:fr.a,f:contact}),v=smooth(clamp(s.phaseT/(5/fr.a.fps),0,1));p.x=lerp(s.ropeStart.x,q.x,v);p.y=lerp(F,q.y,v)}if(u>=1){phase('rope_pull');emit('rope',ROPE)}return}if(n==='pull'){s.rescue=Number.isFinite(fr.f.pullProgress)?fr.f.pullProgress:smooth(clamp(u/.8,0,1));if(fr.f.grip)Object.assign(p,ropeRoot(fr));if(u>=1){s.rescue=1;s.rescueAt=s.t;s.ropeRelease={x:p.x,y:p.y};phase('rope_release');emit('metalStop',ROPE,.6)}return}if(n==='release'){if(fr.f.contact&&fr.f.grip){Object.assign(p,ropeRoot(fr));s.ropeRelease={x:p.x,y:p.y}}else{let first=fr.a.frames.findIndex(x=>!x.contact)/fr.a.fps,v=smooth(clamp((s.phaseT-first)/Math.max(.15,ropeDuration('release')-first),0,1));p.x=lerp(s.ropeRelease.x,ROPE-20,v);p.y=lerp(s.ropeRelease.y,F,v)}if(u>=1){p.y=F;p.ground=true;p.vy=0;state(p,'idle');motion.reset();phase('play');say('Полотнище опущено. Tab — Арчи: спрыгни на него и спускайся вниз.',5)}}}

function mariaStep(dt,d){if(s.standAge>=0)return;let active=s.active==='maria',old=p.x,tip=active&&isSneak()&&!jump;
 if(tip){if(!s.tip){s.tipAge=0;motion.reset()}if(d&&d!==p.dir&&!s.tipTurn){s.tipTurn={from:p.dir,to:d,t:0};p.dir=d}if(s.tipTurn){s.tipTurn.t+=dt;if(s.tipTurn.t>.70)s.tipTurn=null}else if(d){p.x=clamp(p.x+d*TIP_SPEED*dt,40,WORLD-40);s.tipAge+=Math.abs(p.x-old)/((clips['maria-tip']?.worldSpeed||48)*TIP_SCALE)}s.tip=true;p.mode=d?'tiptoe':'tipidle';p.age=0;}
 else {if(s.tip){s.tip=false;s.tipTurn=null;motion.reset()}let m=motion.drive(dt,{dir:d,run:active&&run(),crouch:active&&keys.has('c'),jump:active&&jump,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active});p.dir=m.dir;if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}p.x=clamp(p.x+m.dx,35,WORLD-40);if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;if(p.vy>=0&&p.y>=F){p.y=F;p.vy=0;p.ground=true;state(p,'idle');if(nearHazard(p.x))s.noise+=.6;emit('land',p.x,.7)}}else state(p,m.mode);motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-old})}
 if(active&&!s.quiet&&activeBlocker(p,'maria'))return;
 if(active&&interact&&p.ground&&Math.abs(p.x-ROPE)<90){if(s.quiet&&s.rescueAt===null){ropeStart();return}}
 if(active&&interact&&Math.abs(p.x-EXIT)<85){if(s.quiet&&s.rescued&&s.catInBag){s.done=true;phase('complete');emit('door',EXIT);emit('success',EXIT)}else say('Сначала помоги Арчи спуститься и забери его в рюкзак.',4)}
}
function resetCatFloor(){keys.clear();s.catFloorCaught=false;s.noise=0;s.blockerAt=null;s.blockerActor=null;if(s.stirActive){s.stirDone[s.stirActive.id]=false;s.stirActive=null}k.x=s.catFloorCheckpoint||RESCUE;k.y=F;k.mode='stand';k.age=0;k.still=0;k.queued=null;k.edge=false;s.catSurface='floor';s.catHop=null;s.active='cat';phase('play');say('Арчи, рядом с гостями шагай тихо!',3)}
function clipDuration(name,fallback){let c=clips[name];return c&&c.frames.length?c.frames.length/c.fps:fallback}
function countessCycle(point){const breath=clipDuration('countess-breathe-v2',4),warning=clipDuration('countess-warning-v2',2),wake=clipDuration('countess-stir',4.27),sleep=breath*point.loops;if(!s.quiet||s.quietAt===null)return {phase:'sleep',age:Math.max(0,guestAge(point.table)),duration:sleep};let elapsed=Math.max(0,s.t-s.quietAt)+point.offset,t=elapsed%(sleep+warning+wake);if(t<sleep)return {phase:'sleep',age:t,duration:sleep};if(t<sleep+warning)return {phase:'warning',age:t-sleep,duration:warning};return {phase:'wake',age:t-sleep-warning,duration:wake};}
function updateStealth(dt,oldPX,oldKX,oldKY){
 if(!s.quiet||s.phase!=='play')return;
 const catActive=s.active==='cat',a=catActive?k:p,old=catActive?oldKX:oldPX,onFloor=catActive?s.catSurface==='floor':p.ground,near=nearHazard(a.x),moving=Math.abs(a.x-old)>.01,airborne=catActive?Math.abs(k.y-F)>3:!p.ground;
 if(catActive&&!onFloor){s.noise=Math.max(0,s.noise-dt*1.35);return}
 // Independent, recurring guest clocks. The visible warning is harmless; only actual awake motion detects a moving player.
 const seen=s.stirActive;let watch=null;
 if(onFloor){for(let i=0;i<STIR_POINTS.length;i++){const point=STIR_POINTS[i],cycle=countessCycle(point);if(cycle.phase!=='sleep'&&Math.abs(a.x-point.x)<185){watch={...point,...cycle,id:i,at:s.t-cycle.age,actor:s.active};break}}}
 if(seen&&(!watch||seen.id!==watch.id||seen.phase!==watch.phase)&&seen.phase==='wake'){s.stirDone[seen.id]=true;if(Math.abs(a.x-seen.x)<210)say('Опять уснула. Можно идти.',1.4)}
 if(watch&&(!seen||seen.id!==watch.id||seen.phase!==watch.phase)){if(watch.phase==='warning'){say('Графиня зашевелилась… Скоро проснётся!',Math.max(.5,watch.duration-watch.age));emit('skeleton',watch.x,.35)}else say('Графиня проснулась. Замри!',Math.max(.5,watch.duration-watch.age));}
 s.stirActive=watch;
 const alert=watch&&watch.phase==='wake'&&watch.age>=.65&&watch.age<watch.duration-.45&&Math.abs(a.x-watch.x)<160&&(moving||airborne);
 let gain=0;
 if(alert)gain=3.0;
 else if(near){
  if(catActive){if(moving)gain=run()?2.45:.37;if(airborne)gain+=1.55;if(oldKY<F-4&&k.y>=F-2)s.noise+=.35}
  else if((moving&&!s.tip)||airborne)gain=run()?4.6:2.1;
 }
 if(gain>0){s.noise=clamp(s.noise+dt*gain,0,1);if(s.noise>.25&&s.until<s.t)say(catActive?'Тише, Арчи! Не беги рядом с гостями.':'Тише! Удерживай ↓ возле гостей.',1.2)}
 else{s.noise=Math.max(0,s.noise-dt*1.35);if(!near&&onFloor){if(catActive)s.catFloorCheckpoint=a.x;else if(a.x>ENTRY&&a.x<ROPE)s.checkpoint=a.x}}
 if(s.noise>=.95){if(catActive)s.catFloorCaught=true;catchPlayer(catActive?'Арчи разбудил скелетов!':'Скелеты проснулись. Попробуй тише или замри.',s.active)}
}
function update(dt){if(window.ArchibaldMenu?.paused)return;s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;let cameraActor=s.active==='cat'&&!s.phase.startsWith('return_')?k:p;if(!s.sleepPan)s.cam=lerp(s.cam,clamp(cameraActor.x-W*.43,0,WORLD-W),1-Math.pow(.885,dt*60));orchestra(dt);if(s.sleepPan){keys.clear();return}if(s.done)return;if(s.phase==='catch'){if(s.phaseT>.85){if(s.catFloorCaught)resetCatFloor();else if(s.catRespawn!==null)resetCatCheckpoint();else resetCheckpoint()}return}
 if(s.phase.startsWith('return_')){updateReturn(dt);return}if(s.phase.startsWith('rope_')){if(s.released)catStep(dt,0);ropeUpdate();return}
 if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode='seated';s.catSurface='floor';k.age=0;k.seatNew=false;k.queued=null;k.edge=false;k.jumpStart=undefined;s.standAge=0;phase('play')}return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}
 if(bagEdge&&canReturn()){startReturn();return}if(bagEdge&&safeRelease()){p.dir=releaseFacing();s.catVisible=false;s.reunited=false;phase('release');return}if(bagEdge&&!s.catInBag)say('R — только когда Арчи рядом с Марией на полу.',2.5);
 if(swap&&s.released&&s.standAge<0)s.active=s.active==='maria'?'cat':'maria';let d=movement(),oldPX=p.x,oldKX=k.x,oldKY=k.y;if(s.active==='cat'){catStep(dt,d);if(s.phase==='play')mariaStep(dt,0)}else{if(s.released)catStep(dt,0);if(s.phase==='play')mariaStep(dt,d)}updateStealth(dt,oldPX,oldKX,oldKY);updateBagCue(dt);if(s.catInBag){k.x=p.x;k.y=F}
}
function img(n,x,y,w,h,alpha=1){let a=prop[n];if(!a)return;g.save();g.globalAlpha*=alpha;g.drawImage(a,x-w/2,y-h,w,h);g.restore()}
function sprite(n,x,y,h,flip=false,alpha=1){let a=prop[n];if(!a)return;let w=h*a.width/a.height;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.globalAlpha*=alpha;g.drawImage(a,-w/2,-h,w,h);g.restore()}
function anim(n,t,x,y,h,flip=false,once=false,alpha=1,frame=null){let a=clips[n];if(!a||!a.frames.length)return false;let i=frame===null?Math.floor(Math.max(0,t)*a.fps):frame;i=once?clamp(i,0,a.frames.length-1):((i%a.frames.length)+a.frames.length)%a.frames.length;let r=a.frames[i],sc=h/a.ref;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.globalAlpha*=alpha;g.drawImage(a.images[r.page],r.x,r.y,r.sw||r.w,r.sh||r.h,-r.ax*sc,-r.ay*sc,r.w*sc,r.h*sc);g.restore();return true}
function shadow(x,y,r){g.fillStyle='#06101b77';g.beginPath();g.ellipse(x,y+2,r,3,0,0,Math.PI*2);g.fill()}
function glow(x,y,r,c,a=.6){let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'#00000000');g.save();g.globalCompositeOperation='screen';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
function label(x,y,t,col='#eedcb2'){g.save();g.font='600 13px system-ui';g.textAlign='center';let w=g.measureText(t).width+18;g.fillStyle='#1b1b1ce6';g.strokeStyle='#9f8c64aa';g.beginPath();g.roundRect(x-w/2,y-14,w,23,4);g.fill();g.stroke();g.fillStyle=col;g.fillText(t,x,y+1);g.restore()}

function chain(x,end,w){const a=prop['chandelier-chain'];if(!a)return;const h=w*a.height/a.width;g.drawImage(a,x-w/2,end-h,w,h);}
function chandelier(z){let a=prop.chandelier;if(!a)return;let h=z.w*a.height/a.width;const top=z.y+28-h;chain(z.x,top+z.w*44/551,z.w*.065);img('chandelier',z.x,z.y+28,z.w,h);if(s.active==='cat'&&!s.sleepPan){g.save();g.strokeStyle='#d5a55eaa';g.lineWidth=2;g.beginPath();g.moveTo(z.x-rim(z),z.y);g.lineTo(z.x+rim(z),z.y);g.stroke();g.fillStyle='#edbd70';for(let d of [-1,1]){g.beginPath();g.arc(z.x+d*rim(z),z.y,3,0,Math.PI*2);g.fill()}g.restore()}for(let dx of [-.42,-.22,.22,.42])glow(z.x+dx*z.w,z.y-h*.47,54,'#ffb75a31',.35+.09*Math.sin(s.t*6+z.x+dx));}
function cloth(x,from,to){if(to<=from)return;g.save();g.globalAlpha=.96;img('banner',x,to,73,to-from);g.restore()}
const activeNames=['count-active','countess-active','eater-active','knight-active','turkey-eat'],sleepNames=['count-sleep','countess-sleep','eater-sleep','knight-sleep','turkey-fall-asleep'],idleNames=['count-salad-breath','countess-breathe-v2','eater-bubble-sleep','knight-snore','turkey-sleep-breath'];
function recliningGuest(q,part){
 const x=q.x-85,bottom=F-4,age=s.skullAt===null?-1:s.t-s.skullAt,since=s.tableSleepAt[0]===null?-1:s.t-s.tableSleepAt[0];
 if(part==='head'){if(age<0)return;const from=x-60,to=q.x-q.w*.48-35,u=clamp(age/1.6,0,1),travel=(from-to)*(1-(1-u)*(1-u)),r=18;g.save();g.translate(from-travel,F-r-1);g.rotate(-travel/r);const a=prop.skull,w=38,hh=w*a.height/a.width;g.drawImage(a,-w/2,-hh/2,w,hh);g.restore();return;}
 if(since<0){if(s.blockerAt!==null&&clips['lying-grab'])anim('lying-grab',s.t-s.blockerAt,x,bottom,72,false,true);else if(!anim('lying-active',s.t,x,bottom,72))sprite('lying_sing',x-3,F-3,72)}
 else if(age<0){if(!anim('lying-sleep',since,x,bottom,72,false,true))sprite('lie_1_0',x-3,F-3,42)}
 else sprite('headless',x+20,F-3,46);
}
function diners(){for(let i=0;i<tables.length;i++){let q=tables[i],y=F+1-TABLE_HEIGHT;if(q.x<s.cam-400||q.x>s.cam+W+400)continue;
 // The lower half is behind the open tabletop and anchored to the floor.
 if(q.open&&i===0&&prop['count-seated-lower'])sprite('count-seated-lower',q.x,F+1,TABLE_HEIGHT-4);
 img(q.open?'table-open':'table-solid',q.x,F+1,q.w,TABLE_HEIGHT);
 let slots=q.w>340?[-80,85]:[0];for(let j=0;j<slots.length;j++){let x=q.x+slots[j],typ=q.types?.[j]??(q.type+j)%3,delay=guestAge(i)-j*.36;let h=GUEST_HEIGHT+(typ===2?3:0);if(delay<0){let t=s.t*(.96+.07*typ)+(i*1.73+j*.63);if(typ===4&&clips['turkey-eat']){const eat=clipDuration('turkey-eat',5),drink=clipDuration('turkey-wine-sip',3),u=t%(eat+drink);anim(u<eat?'turkey-eat':'turkey-wine-sip',u<eat?u:u-eat,x,y+2,h,false,true,1)}else if(!anim(activeNames[typ],t,x,y+2,h,false,false,1)){let frames=typ===1?[1,2,4,2]:[0,1,2,3,4,3,2,1],n=frames[Math.floor(t*.95)%frames.length];sprite('guest_active_'+typ+'_'+n,x,y+2,h)}if(typ<3)sprite(['salad','dessert','soup'][typ],x+13,y+1,14)}else {let who=s.active==='cat'?k:p,wake=s.phase==='catch'&&Math.abs(q.x-who.x)<q.w*.6+65;let c=clips[sleepNames[typ]],point=STIR_POINTS.find(v=>v.table===i&&v.slot===j),cycle=point?countessCycle(point):null;if(typ===1&&c&&delay>=c.frames.length/c.fps&&cycle&&cycle.phase==='warning'&&clips['countess-warning-v2']){anim('countess-warning-v2',cycle.age,x,y+2,h,false,true,1)}else if(typ===1&&c&&delay>=c.frames.length/c.fps&&cycle&&cycle.phase==='wake'&&clips['countess-stir']){anim('countess-stir',cycle.age,x,y+2,h,false,true,1)}else if(typ===1&&c&&delay>=c.frames.length/c.fps&&cycle&&clips['countess-breathe-v2']){anim('countess-breathe-v2',cycle.age,x,y+2,h,false,false,1)}else if(typ===4&&c&&delay>=c.frames.length/c.fps&&clips['turkey-wake']){const breath=clipDuration('turkey-sleep-breath',3),rise=clipDuration('turkey-wake',5),u=((delay-c.frames.length/c.fps)*(1+.035*i+.018*j))%(breath*3+rise);anim(u<breath*3?'turkey-sleep-breath':'turkey-wake',u<breath*3?u%breath:u-breath*3,x,y+2,h,false,true,1)}else if(wake&&c)anim(sleepNames[typ],0,x,y+2,h,false,true,1,Math.round((1-clamp(s.phaseT/.51,0,1))*(c.frames.length-1)));else if(c&&idleNames[typ]&&delay>=c.frames.length/c.fps&&anim(idleNames[typ],(delay-c.frames.length/c.fps)*(1+.035*i+.018*j),x,y+2,h,false,false,1)){}else if(!anim(sleepNames[typ],delay,x,y+2,h,false,true,1)){let n=Math.min(2,Math.floor(delay*2));sprite('guest_sleep_'+typ+'_'+n,x,y+2,h*[1,.90,.70][n]);}}}
 for(let x of [q.x-q.w*.35,q.x+q.w*.35]){sprite('bottle',x,y+1,27);sprite('glass',x+27,y+2,20)}
 // The rolling skull is occluded by the chair legs; the reclining body is in FRONT of the table.
 if(q.open&&i===0)recliningGuest(q,'head');for(let x of [q.x-q.w*.48-35,q.x+q.w*.48+35])sprite('chair',x,F+2,126);
 if(q.open&&i===0)recliningGuest(q,'body');
 }}
function bandLight(){const z=platform('special'),u=clamp(s.lower,0,1),h=z.w*(prop.chandelier?.height||353)/(prop.chandelier?.width||551);const intensity=smooth(clamp((u-.28)/.72,0,1)),strength=1-Math.sqrt(1-intensity);return u>0?[-100,100].map(dx=>({x:z.x+dx,y:z.y-h*.47,shape:'radial',r:236,feather:118,strength,intensity})):[]}
 function band(){const zones=bandLight(),alpha=.72;let roster=[['violin-active','violin-full',3740,160],['lute-active','lute-full',3880,120],['drum-active','drum-full',4010,124]];for(let i=0;i<roster.length;i++){let [n,fb,x,h]=roster[i],clip=clips[n],r,im,w,hh,ax,ay;if(clip&&clip.frames.length){let fi=Math.floor((s.t*(1+.07*i)+i*.89)*clip.fps)%clip.frames.length;r=clip.frames[fi];im=clip.images[r.page];const sc=h/clip.ref;w=r.w*sc;hh=r.h*sc;ax=r.ax*sc;ay=r.ay*sc}else{im=prop[fb];if(!im)continue;r={x:0,y:0,w:im.width,h:im.height};w=h*im.width/im.height;hh=h;ax=w/2;ay=h}GhostLightMask.draw(g,{x:x-ax,y:STAGE_Y-ay,w,h:hh,zones,alpha,render:(b,w,h)=>b.drawImage(im,r.x,r.y,r.sw||r.w,r.sh||r.h,0,0,w,h)});}for(const light of zones)glow(light.x,light.y,light.r+light.feather,'#ffeab770',light.intensity*.48)}
function drawArchi(){let drawLegacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));if(s.phase==='return_enter'){ArchiBagReturn.drawEntry(g,k,s.returnInfo,drawLegacy);return}if(s.catHop&&s.catHop.fromCloth&&s.catHop.t<s.catHop.duration*.82){let t=s.catHop.t/(s.catHop.duration*.82)*(clips['cat-cloth-jump']?.frames.length/15||1.5);if(!anim('cat-cloth-jump',t,k.x,k.y,CLOTH_JUMP_HEIGHT,k.dir<0,true))sprite('cat_climb_3',k.x,k.y,37,k.dir<0);return}if(s.catSurface==='flag'||s.catSurface==='rescue'){let down=s.climbDirection==='down',n=down?'cat-slide':'cat-climb',t=s.climbAge;if(!anim(n,t,k.x,k.y,CLOTH_CAT_HEIGHT)){sprite('cat_climb_'+(down?4:Math.floor(t*4)%2),k.x,k.y,CLOTH_CAT_HEIGHT)}return}if(!s.catHop&&k.mode!=='jump')shadow(k.x,k.y,12);if(!(s.phase==='play'&&bagCue.drawCat(g,k.x,k.y)))drawLegacy()}
function renderMaria(){if(s.phase==='release'){renderRelease(s.phaseT);return}if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE));return}if(p.ground)shadow(p.x,p.y,25);if(s.standAge>=0)renderStand(s.standAge);else if(s.phase.startsWith('rope_'))ropePose(s.phase.split('_')[1],s.phaseT);else if(s.tip){let turn=s.tipTurn;if(turn&&anim('maria-tip-turn',turn.t*(clips['maria-tip-turn']?.frames.length/15||1.6)/.70,p.x,p.y,145,turn.from<0,true)){}else if(!anim('maria-tip',s.tipAge,p.x,p.y,TIP_DRAW_HEIGHT,p.dir<0))sprite('maria_tip_'+(Math.floor(s.tipAge*7)%4),p.x,p.y,145,p.dir<0)}else if(!bagCue.drawMaria(g,p.x,p.y))motion.draw(g,p.x,p.y,{empty:!s.catInBag});if(s.released&&s.catVisible)drawArchi()}
function render(){let a=s.active==='cat'&&!s.phase.startsWith('return_')?k:p,target=clamp(a.x-W*.43,0,WORLD-W);g.fillStyle='#15110e';g.fillRect(0,0,W,H);g.save();g.translate(-s.cam,0);g.drawImage(prop.hall,Math.floor(s.cam),0,W,H,Math.floor(s.cam),0,W,H);
 cloth(FLAG,65,F-5);if(s.rescue>0)cloth(RESCUE,100,100+(F-104)*s.rescue,s.tear);for(let z of fixed)chandelier(z);chandelier(platform('special'));sprite('winch',fixed.at(-1).x+92,fixed.at(-1).y+7+(s.winchPull?8*Math.sin(k.age*3):0),100);sprite('winch',ROPE+9,ropeGrip().y+6,115);band();diners();if(!s.done)renderMaria();
 if(s.active==='cat'&&!s.sleepPan&&s.catSurface===fixed.length-1&&s.lowerAt===null)label(fixed.at(-1).x,fixed.at(-1).y-118,'E — лебёдка');if(s.quiet&&s.rescueAt===null&&Math.abs(p.x-ROPE)<150)label(ROPE,F-174,'E — опустить полотно');if(!s.quiet&&s.catSurface==='floor'&&Math.abs(k.x-FLAG)<90)label(FLAG,F-165,'↑ — взобраться по флагу');g.restore();
 by('hud').innerHTML='12 — Подземная столовая &nbsp; <strong>'+(s.active==='cat'?'Арчи':'Мария')+'</strong>';by('mechanism').innerHTML='<span class="'+(s.quiet?'ok':'')+'">Оркестр '+(s.concert?'играет':'затих')+'</span><span class="'+(s.rescue>.96?'ok':'')+'">Полотно '+(s.rescue>.96?'↓':'↑')+'</span><span class="'+(s.rescued?'ok':'')+'">Арчи '+(s.rescued?'спустился':'на маршруте')+'</span><span>Шум '+Math.round(s.noise*100)+'%</span>';
 let hint=s.phase==='catch'?'Скелет проснулся!':s.phase==='release'?'Мария открывает рюкзак...':s.phase.startsWith('return_')?'Арчи возвращается...':s.until>s.t?s.msg:s.active==='cat'?(s.catSurface==='floor'&&!s.quiet?'Подойди к флагу и удерживай ↑.':s.catSurface==='flag'?'↑ — вверх, Space + → — прыжок на люстру.':s.catSurface==='rescue'?'Удерживай ↓, чтобы спуститься.':s.catSurface==='special'?'После помощи Марии прыгни вправо на ткань.':s.catSurface==='floor'&&s.quiet?'Тихо, Арчи! У стола лучше идти шагом.':s.catSurface===fixed.length-1&&s.lowerAt===null?'E — опустить люстру над музыкантами.':'Подойди к золотому краю. Space + направление — прыжок; Shift — дальний прыжок.') :!s.quiet?'R — выпустить Арчи. Он должен остановить оркестр.':!s.rescued?(nearHazard(p.x,76)?'Рядом гости. Удерживай ↓, чтобы красться.':'В промежутке можно идти или бежать.'):!s.catInBag?'Подойди к Арчи и нажми R.':'E — войти в кухню.';
 by('hint').textContent=hint;by('hint').style.display=s.done?'none':'block';if(s.phase==='catch'){g.fillStyle='rgba(43,13,16,.33)';g.fillRect(0,0,W,H)}if(s.done){g.fillStyle='#17120edc';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#f9e5bd';g.font='bold 44px Georgia';g.fillText('Столовая пройдена!',W/2,H/2-35);g.font='19px system-ui';g.fillText('Оркестр умолк, Мария и Арчи готовы войти на кухню.',W/2,H/2+12);g.fillText('E — на кухню  •  Esc — меню уровней',W/2,H/2+50);g.textAlign='left'}
}
function clearEdges(){interact=swap=jump=bagEdge=sniff=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;if(!window.ArchibaldMenu?.paused){update(dt);render()}clearEdges();CampaignFrame(tick)}
function input(key,on){let x=key.toLowerCase();if(on){if(!keys.has(x)){if(x==='e'&&s.done){CampaignGo('scene13-audio.html?from=dining');return}if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{let k=ArchibaldInput.key(e);if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();input(k,true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();

async function initialize(){let names=['hall','table-open','table-solid','chair','count-seated-lower','chandelier','chandelier-chain','banner','winch','skull','headless','lying_sing','lie_0_0','lie_0_1','lie_1_0','lie_1_1','violin-full','lute-full','drum-full','salad','dessert','soup'];for(let i=0;i<3;i++){for(let j=0;j<5;j++)names.push('guest_active_'+i+'_'+j);for(let j=0;j<3;j++)names.push('guest_sleep_'+i+'_'+j)}for(let i=0;i<4;i++)names.push('maria_tip_'+i);for(let i=0;i<5;i++)names.push('cat_climb_'+i);await Promise.all(names.map(async n=>prop[n]=await load('scene12-assets/'+n+'.webp')));prop.bottle=await load('generated/props/green_bottle.png');prop.glass=await load('generated/props/wine_glass.png');await Promise.all(Object.entries(window.DiningClips||{}).map(async([n,c])=>clips[n]={...c,images:await Promise.all(c.pages.map(v=>load('scene12-assets/'+v)))}));await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));await Promise.all(Object.entries(window.scene09LeverClips||{}).map(async([n,v])=>{let m=v.meta||{};leverClips[n]={im:await load(v.path),frames:v.frames,fps:m.fps||15,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));await Promise.all([EarlyArchi.load(load),MariaTerrainMotion.load(),ArchiMotion.load(load),ArchiBagReturn.load(load)]);p.x=ENTRY;k.x=ENTRY;s.ready=true;last=performance.now();if(CampaignMemory.isActive())render();CampaignFrame(tick)}
window.scene12Test={state:()=>({...s,p:{...p},k:{...k},mariaMotion:motion.info(),canReturn:canReturn(),loadedClips:Object.keys(clips),countessCycles:STIR_POINTS.map(point=>({...point,...countessCycle(point)})),constants:{F,WORLD,FLAG,RESCUE,ROPE,EXIT,SPECIAL,fixed,tables}}),key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);window.DiningAudio?.sample?.();clearEdges()}render()}};
initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});
})();
