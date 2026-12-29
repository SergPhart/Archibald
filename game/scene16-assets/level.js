(() => {
"use strict";
const W=1287,H=724,F=655,WORLD=3290,EXIT=3070,NEXT='scene17-audio.html?from=laundry',DESK=601,FLOAT=1582,PUDDLE=820,DESCENT=950,BUBBLE_TOP=790,BUBBLE_CEILING=14,CAT_BUBBLE_SIZE=75;
const BUBBLES=[{size:18,offset:0,rise:4.7,delay:.65,x:-32},{size:38,offset:.46,rise:5.7,delay:.7,x:20},{size:66,offset:1.04,rise:6.25,delay:.9,x:-12},{size:26,offset:1.76,rise:5.0,delay:.8,x:33},{size:49,offset:2.42,rise:5.9,delay:.9,x:-39},{size:13,offset:2.96,rise:4.8,delay:.7,x:2},{size:73,offset:3.58,rise:6.4,delay:1.0,x:16},{size:31,offset:4.49,rise:5.4,delay:.8,x:-26}];
const CHUTE={x:897,y:244,w:430,h:403,points:[[950,298],[1005,339],[1055,388],[1105,437],[1155,486],[1205,532],[1239,553],[1275,560],[1302,556],[1319,543]],landX:1393,landY:558,exitX:1510};
const CHUTE_LIP=CHUTE.points.at(-1),CHUTE_TOP=CHUTE.points[0];
const BASKET={x:1329,y:551,w:137,h:103,l:1340,r:1455,top:558};
const PLAT=[{id:'gallery',l:330,r:1620,y:299},{id:'basket',l:BASKET.l,r:BASKET.r,y:BASKET.top}];
const VALVES=[{x:1816,y:448,n:'fill',label:'Налить 5'},{x:2024,y:565,n:'pour',label:'Перелить в 3'},{x:2262,y:507,n:'empty',label:'Слить малый'}];
const LIGHTS=[{x:297,y:310,shape:'radial',r:88,feather:88},{x:640,y:460,shape:'radial',r:175,feather:83},{x:2584,y:320,shape:'radial',r:110,feather:100}];
const FILES={hall:'hall.webp',valve:'valve.webp',float:'float.webp',gauge:'gauge.webp',ghost:'ghost.webp',pipe:'pipe.webp',basin:'basin.webp',bubble:'bubble.webp',weight:'weight.webp',chute:'laundry-chute.webp',chuteFront:'laundry-chute-front.webp',basket:'landing-basket.webp',rope:'rope.webp',bolt:'door-bolt.webp',wheel:'pulley-wheel.webp'};
const cv=document.querySelector('#cv'),g=cv.getContext('2d'),by=id=>document.getElementById(id),keys=new Set();
cv.width=W*2;cv.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const art={},cat={},bags={},leverClips={},enemyClips={};
const motion=new MariaTerrainMotion.Controller(145),bagCue=new ArchiBagReturn.Cue();
const p={x:170,y:F,dir:1,mode:'idle',age:0,ground:true,vy:0,depth:0},k={x:170,y:F,dir:1,mode:'seated',age:0,still:0};
let s={read:false,solved:false,puzzle:false,catSurface:'floor',catHop:null,ready:false,t:0,cam:0,phase:'play',phaseT:0,active:'maria',catInBag:true,catVisible:false,released:false,standAge:-1,reunited:false,returnCount:0,checkpoint:170,failures:0,exposure:0,hidden:false,done:false,msg:'',until:0,events:[]};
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
function bagBounds(x=p.x){return ArchiBagReturn.floorBounds(x,45,WORLD-55,[])}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&!s.hidden&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&Math.abs(p.x-1393)>92&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function canReturn(){const b=bagBounds();return s.catSurface==='floor'&&!s.catHop&&!s.bubbleRide&&!s.slide&&!s.flip&&bagReady()&&s.phase==='play'&&!s.hidden&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!['jump','paw','sniff','edge_refuse','crawl','crawl_hold'].includes(k.mode)}
function startReturn(){bagCue.clear();motion.reset();state(p,'idle');s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;phase('return_align')}
function updateReturn(dt){const opt={...catOptions(),run:false};ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;if(s.floatFree)s.catReturned=true;if(s.solved)s.returnAfterLatch=true;s.active='maria';s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,'idle');bagCue.clear(true);phase('play');say('Арчи снова в рюкзаке!',2)}})}
function updateBagCue(dt){if(!s.released||s.catInBag||s.phase!=='play'||s.hidden){bagCue.clear(true);return}bagCue.update(dt,{eligible:canReturn(),dist:Math.abs(k.x-p.x),active:s.active,side:ArchiBagReturn.sideOf(p,k),canReact:s.active==='cat'||['seat','seated','sit','stand','idle'].includes(k.mode)})}


const vis=(x,pad=180)=>x>s.cam-pad&&x<s.cam+W+pad,at=(a,b,n)=>Math.abs(a-b)<n;
const clip={};
function platform(id){return PLAT.find(z=>z.id===id)}
Object.assign(s,{floatFree:false,big:0,small:0,bigVisual:0,smallVisual:0,flow:null,ghostX:370,ghostDir:1,ghostAge:0,steam:0,pulley:0,spillAt:null,bubbleRide:null,bubbleUsed:false,popAt:null,popX:0,popY:0,bubblePops:0,bubblePopCycle:BUBBLES.map(()=>-1),catBubbleTop:null,catBubbleLand:null,slide:null,flip:null,chuteTries:0,chuteRuns:0,weightY:334,waterFlow:null,lockAge:0,catReturned:false,mariaExposure:0,catExposure:0});
function catCanInteract(){return s.catSurface==='gallery'&&at(k.x,FLOAT,72)&&!s.floatFree}
function catOptions(){let z=platform(s.catSurface);return {floor:z?.y??F,min:40,max:WORLD-46,gate:-1000,gateClosed:false,run:run(),refuse:false,legacyRise:catDuration('rise'),onPaw:()=>{if(catCanInteract()){s.floatFree=true;emit('metalStop',FLOAT,.8);say('Арчи освободил застрявший поплавок. Теперь вода пойдёт!',5)}},onSniff:()=>say('Проверь маленький медный поплавок у бака наверху.',3)}}
function nearestValve(){return VALVES.find(b=>at(p.x,b.x,87))}
function mariaInteract(){
 if(at(p.x,DESK,120)){s.read=true;say('Записка прачки: большой бак — 5 мер, малый — 3. После закрытия вентиля противовес должен остановиться ровно у отметки 4 — тогда отойдёт засов. Сначала Арчи должен освободить заевший поплавок наверху.',10);return}
 let v=nearestValve();if(v&&!s.solved){if(!s.floatFree){say('Вода не идёт: наверху застрял поплавок.',4);return}if(!s.catInBag){say('Сначала верни Арчи в рюкзак.',4);return}
 if(s.flow&&s.t-s.flow.t<1.6)return;let a=s.big,b=s.small,A=a,B=b;if(v.n==='fill')A=5;else if(v.n==='empty')B=0;else{let q=Math.min(a,3-b);A-=q;B+=q}
 if(a===A&&b===B){say('Ничего не происходит. Попробуй другой вентиль.',2);return}
 s.flow={t:s.t,n:v.n,x:v.x,a,b,A,B};s.big=A;s.small=B;emit('leverGrip',v.x,.8);emit('water',v.x,.8);
 if(A===4){s.solved=true;s.solveAt=s.t+1.55;say('Ровно четыре меры — противовес напротив фиксатора!',5)}return}
 if(at(p.x,EXIT,114)){if(s.solved&&s.catInBag&&s.lockAge>.9){s.exitStart=p.x;phase('exit');emit('door',EXIT)}else say(!s.solved?'Сначала отмерь 4 меры в большом баке.':!s.catInBag?'Сначала верни Арчи в рюкзак.':'Подожди, пока противовес освободит засов.',4)}
}
function resetCheckpoint(){keys.clear();motion.reset();bagCue.clear(true);p.x=s.catReturned?1710:640;p.y=F;p.depth=0;p.dir=1;p.vy=0;p.ground=true;state(p,'idle');s.active='maria';s.catInBag=true;s.catVisible=false;s.released=false;s.catSurface='floor';s.catHop=null;s.bubbleRide=null;s.slide=null;s.flip=null;if(!s.catReturned){s.floatFree=false;s.bubbleUsed=false;}s.standAge=-1;k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.edge=false;k.age=0;s.grace=s.t+3.1;s.exposure=0;s.mariaExposure=0;s.catExposure=0;phase('play')}
function worldStep(dt){
 let f=s.flow;
 if(f){let u=smooth(clamp((s.t-f.t)/1.45,0,1));s.bigVisual=lerp(f.a,f.A,u);s.smallVisual=lerp(f.b,f.B,u)}
 else {s.bigVisual=s.big;s.smallVisual=s.small}
 // The large cistern powers the counterweight. Each measured unit lifts it 37 px.
 s.weightY=334-s.bigVisual*37;
 if(s.solved&&s.t>=s.solveAt){if(s.lockAge===0)emit('gateLift',2860);s.lockAge=clamp(s.lockAge+dt/1.1,0,1)}
 s.pulley=s.lockAge;
 s.ghostAge+=dt;
 let old=s.ghostX;s.ghostX+=dt*102*s.ghostDir;
 if(s.ghostX>1450){s.ghostX=1450;s.ghostDir=-1}else if(s.ghostX<365){s.ghostX=365;s.ghostDir=1}
 // The washerwoman brushes the full washbasin off its low stand on her first trip.
 if(s.spillAt===null&&old<PUDDLE-42&&s.ghostX>=PUDDLE-42){s.spillAt=s.t;emit('basinTip',PUDDLE,.9);say('Прачка опрокинула таз! Из мыльной лужи поднимаются огромные пузыри.',4)}
 if(s.spillAt!==null&&s.t-s.spillAt>.8&&!s.bubbleUsed&&!s.floatFree&&s.active==='cat'&&s.catSurface==='floor'&&!s.slide&&!s.flip&&at(k.x,PUDDLE,58)&&(!s.catHop||k.y>F-70)&&!s.bubbleRide){
   s.bubbleRide={stage:'rise',t:0,x:k.x,y:k.y};s.catBubbleTop=null;s.catBubbleLand=null;s.catHop=null;k.mode='seated';k.age=0;k.dir=1;s.exposure=0;emit('bubbleUp',k.x,.7);say('Арчи поймал мыльный пузырь!',3)
 }
 if(s.spillAt!==null){let a=s.t-s.spillAt;BUBBLES.forEach((v,i)=>{let r=a-v.offset-v.rise;if(r<0)return;let cycle=Math.floor(r/(v.rise+.48+v.delay));if(cycle>s.bubblePopCycle[i]){s.bubblePopCycle[i]=cycle;s.bubblePops++;let z=bubblePosition(v,1,i);emit('bubblePop',z.x,.08+v.size/1100)}})}
 if(s.t<(s.grace||0)){s.exposure=s.mariaExposure=s.catExposure=0;return}
 // Either hero remains vulnerable outside light, even when not selected.
 for(let [actor,field,eligible] of [[p,'mariaExposure',true],[k,'catExposure',s.released&&!s.catInBag&&!s.bubbleRide]]){
  let opacity=GhostLightMask.opacityAt(actor.x,LIGHTS,actor.y-40);
  if(eligible&&actor.y>F-28&&Math.abs(actor.x-s.ghostX)<51&&opacity>.64)s[field]+=dt;else s[field]=Math.max(0,s[field]-dt*3);
  if(s[field]>.38){s.failures++;emit('capture',actor.x);phase('catch');break}
 }
 s.exposure=Math.max(s.mariaExposure,s.catExposure);

}
function air(d,off=false){let dir=d||0,runJump=!!dir&&run();s.catHop={t:0,vx:dir*(runJump?311:201),vy:off?55:-440,dir:dir||k.dir,kind:dir?(runJump?'jumpRun':'jumpWalk'):'jumpVertical'};k.dir=dir||k.dir;k.jumpDir=k.dir;k.jumpKind=s.catHop.kind;k.age=0;k.mode='jump';k.queued=null;k.departure=null;k.edge=false;emit('cat_jump',k.x,.3)}
function catLand(z,quiet=false){s.catSurface=z?.id||'floor';k.y=z?.y??F;s.catHop=null;k.mode='stand';k.age=0;k.still=0;k.edge=false;k.queued=null;if(!quiet)emit(z?.id==='basket'?'cloth_land':'cat_land',k.x,.5)}
const chuteCurve=(()=>{let P=CHUTE.points,all=[],last,dist=0;
 for(let i=0;i<P.length-1;i++){let p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
  for(let j=0;j<=16;j++){if(i&&j===0)continue;let t=j/16,t2=t*t,t3=t2*t,q=[0,1].map(k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3));if(last)dist+=Math.hypot(q[0]-last[0],q[1]-last[1]);all.push({x:q[0],y:q[1],dist});last=q}
 }return all})();
function chutePos(t){let r=clamp(t,0,1)*chuteCurve.at(-1).dist,i=1;while(i<chuteCurve.length-1&&chuteCurve[i].dist<r)i++;let a=chuteCurve[i-1],b=chuteCurve[i],u=clamp((r-a.dist)/(b.dist-a.dist||1),0,1);return {x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),angle:Math.atan2(b.y-a.y,b.x-a.x)}}
function jumpPose(u,dir){k.mode='jump';k.jumpKind='jumpWalk';k.jumpDir=dir;k.dir=dir;let sp=ArchiMotion.jumpSpec('jumpWalk');k.jumpFrame=Math.round(lerp(sp.takeoff,sp.land,clamp(u,0,1)))}
function sitPose(dir){k.mode='seated';k.dir=dir;k.seatNew=true;k.seatClip='sit';k.age=.01}
function atChuteBase(){return s.catSurface==='basket'||(at(k.x,CHUTE_LIP[0]+22,58)&&k.y>CHUTE_LIP[1]-75)}
function nearBasket(){return at(k.x,1393,122)}
function beginChuteAttempt(){s.slide={kind:'attempt',stage:'reach',t:0,x:k.x,y:k.y,p:1,angle:0,fromBasket:s.catSurface==='basket'};s.catHop=null;k.mode='jump';k.dir=-1;k.age=0;k.edge=false;emit('cat_jump',k.x,.45);say('Слишком скользко! Арчи не удержится на жёлобе.',3)}
function beginChuteDown(){s.slide={kind:'down',stage:'entry',t:0,x:k.x,y:k.y,p:0,angle:0};s.catHop=null;k.mode='walk';k.dir=k.x>DESCENT?-1:1;k.age=0;k.edge=false;emit('cloth_grab',k.x,.45)}
function launchChute(){s.chuteRuns++;s.slide=null;s.flip={stage:'air',t:0,x:CHUTE_LIP[0],y:CHUTE_LIP[1]};s.catSurface='air';k.x=CHUTE_LIP[0];k.y=CHUTE_LIP[1];k.dir=1;k.age=0;emit('cat_jump',k.x,.65)}
function stepChute(dt){
 let q=s.slide;q.t+=dt;
 if(q.kind==='down'){
   if(q.stage==='entry'){let u=clamp(q.t/.24,0,1);k.x=lerp(q.x,CHUTE_TOP[0],smooth(u));k.y=CHUTE_TOP[1];k.mode='walk';k.gaitTravel=(k.gaitTravel||0)+145*dt;if(u===1){q.stage='ride';q.t=0;k.dir=1;k.age=0;k.mode='seated'}return}
   let u=clamp(q.t/1.82,0,1);q.p=.16*u+.84*u*u;let z=chutePos(q.p);k.x=z.x;k.y=z.y;q.angle=z.angle;sitPose(1);
   if(u===1)launchChute();return;
 }
 if(q.stage==='reach'){let u=clamp(q.t/.48,0,1),z=chutePos(.96);k.x=lerp(q.x,z.x,u);k.y=lerp(q.y,z.y,u)-Math.sin(Math.PI*u)*33;jumpPose(u,-1);if(u===1){q.stage='scrabble';q.t=0;q.p=.96;k.mode='run';k.age=0}return}
 if(q.stage==='scrabble'){let u=clamp(q.t/.9,0,1);q.p=.96-.25*Math.sin(u*Math.PI*.5);let z=chutePos(q.p);k.x=z.x;k.y=z.y;q.angle=z.angle;k.dir=-1;k.mode='run';k.gaitTravel=(k.gaitTravel||0)+250*dt;if(u===1){q.stage='slip';q.t=0;q.from=q.p;emit('chuteSlip',k.x,.7)}return}
 if(q.stage==='slip'){let u=clamp(q.t/.67,0,1);q.p=lerp(q.from,1,u*u);let z=chutePos(q.p);k.x=z.x;k.y=z.y;q.angle=z.angle;sitPose(-1);if(u===1){q.stage='drop';q.t=0;q.x=k.x;q.y=k.y;k.dir=1;k.mode='jump'}}
 else if(q.stage==='drop'){let u=clamp(q.t/.52,0,1),destX=q.fromBasket?CHUTE.landX:BASKET.l-14,destY=q.fromBasket?BASKET.top:F;k.x=lerp(q.x,destX,u);k.y=lerp(q.y,destY,u)+(q.fromBasket?-Math.sin(Math.PI*u)*12:0);jumpPose(u,q.fromBasket?1:-1);if(u===1){s.slide=null;s.chuteTries++;catLand(q.fromBasket?platform('basket'):null);say('Никак! Нужен другой путь наверх.',2.6)}}
}
function stepFlip(dt){
 const q=s.flip;q.t+=dt;
 if(q.stage==='air'){let u=clamp(q.t/.85,0,1);k.x=lerp(q.x,CHUTE.landX,u);k.y=lerp(q.y,CHUTE.landY,u)-Math.sin(Math.PI*u)*48;jumpPose(u,1);if(u===1){q.stage='basket';q.t=0;k.x=CHUTE.landX;k.y=CHUTE.landY;k.mode='seated';k.age=0;emit('cloth_land',k.x,.55)}return}
 sitPose(1);if(q.t>=.42){s.flip=null;if(!s.floatFree)s.bubbleUsed=false;catLand(platform('basket'),true);say('Мягкая посадка!',2)}
}
function basketSide(oldX,newX,y){
 if(y<=BASKET.top+3)return newX;
 if(oldX<=BASKET.l-8&&newX>=BASKET.l-8)return BASKET.l-8;
 if(oldX>=BASKET.r+8&&newX<=BASKET.r+8)return BASKET.r+8;
 return newX;
}
function catStep(dt,d){
 let active=s.active==='cat'&&s.phase==='play';
 if(s.slide){stepChute(dt);return}if(s.flip){stepFlip(dt);return}
 if(s.bubbleRide){
  let b=s.bubbleRide;b.t+=dt;
  if(b.stage==='rise'){
   let u=clamp(b.t/5.65,0,1),v=u<.12?smooth(u/.12)*.12:u;
   k.x=lerp(b.x,BUBBLE_TOP,v)+Math.sin(Math.PI*v*3)*12;
   k.y=lerp(b.y,BUBBLE_CEILING+CAT_BUBBLE_SIZE/2+21,v);
   k.mode='seated';k.age=0;k.dir=1;
   if(u===1){b.stage='fall';b.t=0;b.x=k.x;b.y=k.y;b.vy=0;s.popAt=s.t;s.popX=k.x;s.popY=k.y-21;s.catBubbleTop={x:k.x,y:k.y,top:s.popY-CAT_BUBBLE_SIZE/2,t:s.t};emit('bubblePop',k.x,.85);say('Хлоп! Арчи падает вниз!',1.2)}
  }else if(b.stage==='fall'){
   // From the actual ceiling, gravity carries Archie down to the gallery. No teleport.
   b.vy+=740*dt;k.y+=b.vy*dt;k.x=b.x+Math.sin(Math.min(b.t,1.2)*Math.PI*.7)*8;
   k.mode='jump';k.jumpKind='jumpVertical';k.jumpDir=1;k.dir=1;let j=ArchiMotion.jumpSpec('jumpVertical');k.jumpFrame=Math.round(lerp(j.apex,j.land,clamp(b.t/.79,0,1)));
   if(k.y>=platform('gallery').y){k.y=platform('gallery').y;b.stage='settle';b.t=0;s.bubbleUsed=true;s.catBubbleLand={x:k.x,y:k.y,t:s.t};emit('cat_land',k.x,.65)}
  }else{
   let j=ArchiMotion.jumpSpec('jumpVertical');k.y=platform('gallery').y;k.jumpFrame=Math.round(lerp(j.land,j.resume-1,clamp(b.t/.2,0,1)));
   if(b.t>=.2){s.bubbleRide=null;catLand(platform('gallery'),true);say('Пум! Вот и галерея. Освободи поплавок у трубы справа.',4)}
  }return
 }
 if(active&&s.catSurface==='gallery'&&at(k.x,DESCENT,42)&&(interact||keys.has('arrowdown')||keys.has('s'))){beginChuteDown();return}
 if(active&&s.catSurface==='basket'&&!s.catHop&&(interact||(jump&&d<0))){beginChuteAttempt();return}
 if(active&&s.catSurface==='floor'&&s.catHop&&atChuteBase()&&k.y<CHUTE_LIP[1]+12&&d<0&&k.x<CHUTE_LIP[0]+7){beginChuteAttempt();return}
 let h=s.catHop;if(!h&&active&&jump&&(s.catSurface==='floor'||s.catSurface==='basket')){air(d);h=s.catHop}
 if(h){let oldY=k.y,oldX=k.x;h.t+=dt;if(d)h.vx=lerp(h.vx,d*(run()?311:201),Math.min(1,dt*5.2));else h.vx=lerp(h.vx,0,Math.min(1,12*dt));h.vy+=830*dt;k.y+=h.vy*dt;k.x=basketSide(oldX,clamp(k.x+h.vx*dt,40,WORLD-40),k.y);k.dir=h.dir;k.jumpDir=h.dir;k.jumpKind=h.kind;let j=ArchiMotion.jumpSpec(h.kind),u=clamp(h.t/1.05,0,1);k.jumpFrame=Math.round(lerp(j.takeoff,j.land,u));if(h.vy>0){for(let z of [...PLAT].sort((a,b)=>a.y-b.y)){if(oldY<=z.y+1&&k.y>=z.y){let ux=clamp((z.y-oldY)/(k.y-oldY||1),0,1),x=lerp(oldX,k.x,ux);if(x>=z.l-2&&x<=z.r+2){catLand(z);break}}}if(s.catHop&&k.y>=F)catLand(null)}}
 else{let z=platform(s.catSurface),oldX=k.x;if(active&&(sniff||interact)){if(catCanInteract())ArchiMotion.request(k,'paw');else ArchiMotion.request(k,'sniff')}ArchiMotion.update(k,dt,d,catOptions());if(!z)k.x=basketSide(oldX,k.x,k.y);if(z&&(k.x<z.l+4||k.x>z.r-4)){if(z.id==='basket'){air(d||k.dir,true)}else{k.x=clamp(k.x,z.l+4,z.r-4);k.mode='stand';k.age=0}}}}

function mariaStep(dt,d){if(s.standAge>=0)return;let active=s.active==='maria',old=p.x,m=motion.drive(dt,{dir:d,run:active&&run(),crouch:active&&(keys.has('c')||keys.has('arrowdown')),jump:active&&jump,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active});p.dir=m.dir;if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}p.x=clamp(p.x+m.dx,35,WORLD-40);if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;if(p.vy>=0&&p.y>=F){p.y=F;p.vy=0;p.ground=true;state(p,'idle');emit('land',p.x,.7)}}else state(p,m.mode);motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-old});

 if(active&&interact&&p.ground)mariaInteract();}
function update(dt){if(window.ArchibaldMenu?.paused||s.puzzle)return;s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;if(prevMotionPhase!==s.phase||prevActor!==s.active){motion.reset();prevMotionPhase=s.phase;prevActor=s.active}if(s.done)return;if(s.phase==='catch'){if(s.phaseT>.8)resetCheckpoint();return}
 if(s.phase==='exit'){p.x=lerp(s.exitStart,EXIT,smooth(clamp((s.phaseT-.75)/.8,0,1)));p.depth=-68*smooth(clamp((s.phaseT-1.55)/1.0,0,1));state(p,s.phaseT<.75?'idle':'walk');if(s.phaseT>2.8){s.done=true;phase('complete');CampaignGo(NEXT)}return}
 if(s.phase.startsWith('return_')){updateReturn(dt);return}if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode='seated';k.age=0;k.queued=null;k.edge=false;k.jumpStart=undefined;s.standAge=0;s.catSurface='floor';phase('play')}return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}if(bagEdge&&canReturn()){startReturn();return}if(bagEdge&&safeRelease()){p.dir=releaseFacing();s.catVisible=false;s.reunited=false;phase('release');return}if(bagEdge)say('R — выпустите или заберите Арчи, пока оба на полу.',2.5);if(swap&&s.released&&s.standAge<0&&!s.bubbleRide&&!s.slide&&!s.flip)s.active=s.active==='maria'?'cat':'maria';let d=movement();if(s.active==='cat'){catStep(dt,d);mariaStep(dt,0)}else{if(s.released)catStep(dt,0);mariaStep(dt,d)}updateBagCue(dt);if(s.catInBag){k.x=p.x;k.y=F}worldStep(dt)}

function shadow(x,y,r){g.fillStyle='#06101b77';g.beginPath();g.ellipse(x,y+2,r,3,0,0,Math.PI*2);g.fill()}
function glow(x,y,r,c,a=.6){let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'#00000000');g.save();g.globalCompositeOperation='screen';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
function sprite(im,x,y,h,flip=false,alpha=1){let w=h*im.width/im.height;g.save();g.globalAlpha*=alpha;g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(im,-w/2,-h,w,h);g.restore()}
function anim(name,t,x,y,h,flip=false,once=false){let A=clip[name];if(!A)return false;let n=A.frames.length,i=Math.floor(t*A.fps);i=once?clamp(i,0,n-1):((i%n)+n)%n;let f=A.frames[i],sc=h/A.ref;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(A.images[f.page||0],f.x,f.y,f.sw||f.w,f.sh||f.h,-f.ax*sc,-f.ay*sc,f.w*sc,f.h*sc);g.restore();return true}
function drawChuteFront(){g.save();g.beginPath();g.rect(k.x-38,k.y-47,76,62);g.clip();g.drawImage(art.chuteFront,CHUTE.x,CHUTE.y,CHUTE.w,CHUTE.h);g.restore()}
function drawArchi(){
 const legacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));
 if(s.slide){let q=s.slide;
   if(q.kind==='attempt'&&q.stage==='scrabble'){g.save();g.translate(k.x,k.y);g.rotate(q.angle);g.translate(-k.x,-k.y);legacy();g.restore();drawChuteFront();return}
   if(q.stage==='ride'||q.stage==='slip'){g.save();g.translate(k.x,k.y);g.rotate(q.angle*.74);g.translate(-k.x,-k.y);if(!anim('chute-ride',q.t,k.x,k.y,31,k.dir<0))legacy();g.restore();drawChuteFront();return}
   legacy();return
 }
 if(s.flip){let q=s.flip;if(q.stage==='air'){if(anim('chute-flip',q.t,k.x,k.y,31,false,true))return;
   // fallback to the actual existing jump pose with a single complete rotation; new flip atlas takes priority.
   g.save();g.translate(k.x,k.y-18);g.rotate(Math.PI*2*clamp(q.t/.85,0,1));g.translate(-k.x,-k.y+18);legacy();g.restore();return}
   legacy();return
 }
 if(s.phase==='return_enter'){if(s.returnInfo?.entryStage==='walk')shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,legacy);return}
 if(!s.catHop&&!s.bubbleRide&&!s.slide)shadow(k.x,k.y,11);
 if(!(s.phase==='play'&&!s.bubbleRide&&bagCue.drawCat(g,k.x,k.y)))legacy();if(s.bubbleRide?.stage==='rise')drawBubble(k.x,k.y-21,lerp(54,CAT_BUBBLE_SIZE,smooth(clamp(s.bubbleRide.t/.3,0,1))),.91)
}
function renderMaria(){if(s.phase==='exit'){g.save();g.globalAlpha*=1-clamp((s.phaseT-1.55)/1.0,0,1);motion.draw(g,p.x,p.y+(p.depth||0),{exit:true,exitTime:s.phaseT});g.restore();return}if(s.phase==='release'){renderRelease(s.phaseT);return}if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE));return}if(p.ground)shadow(p.x,p.y,25);if(s.standAge>=0)renderStand(s.standAge);else if(!bagCue.drawMaria(g,p.x,p.y))motion.draw(g,p.x,p.y,{empty:!s.catInBag});if(s.released&&s.catVisible)drawArchi()}

function gauge(x,y,value,max){let h=124,w=h*art.gauge.width/art.gauge.height;g.drawImage(art.gauge,x-w/2,y,w,h);let gx=x+w*.115,gy=y+h*.25,gh=h*.615,gw=w*.165;g.save();g.beginPath();g.roundRect(gx,gy,gw,gh,gw*.44);g.clip();let frac=clamp(value/max,0,1),level=gy+gh*(1-frac),gr=g.createLinearGradient(gx,level,gx+gw,level);gr.addColorStop(0,'#2d7286');gr.addColorStop(.5,'#8de1e0');gr.addColorStop(1,'#356775');g.fillStyle=gr;g.fillRect(gx,level,gw,gy+gh-level);g.fillStyle='#ceeef2';g.fillRect(gx,level,gw,1);g.restore();g.font='bold 16px Georgia';g.fillStyle='#ead3a5';g.textAlign='center';g.fillText(Math.round(value)+' / '+max,x,y+h+17)}
function ghost(){const x=s.ghostX,y=F-10+4*Math.sin(s.t*3),h=168,w=150;const n=s.ghostAge%3.1,cl=n<1.55?'wring':'settle',a=clip[cl];GhostLightMask.draw(g,{x:x-w/2,y:y-h,w:w,h,zones:LIGHTS,alpha:.90,render:(q,ww,hh)=>{q.save();if(s.ghostDir<0){q.translate(ww,0);q.scale(-1,1)}if(a){let i=clamp(Math.floor((n%1.55)*a.fps),0,a.frames.length-1),f=a.frames[i],sc=hh/a.ref;q.drawImage(a.images[f.page||0],f.x,f.y,f.sw||f.w,f.sh||f.h,ww/2-f.ax*sc,hh-f.ay*sc,f.w*sc,f.h*sc)}else{let iw=hh*art.ghost.width/art.ghost.height;q.drawImage(art.ghost,(ww-iw)/2,0,iw,hh)}q.restore()}})}
function drawBubble(x,y,size,alpha=1){g.save();g.globalAlpha*=alpha;g.drawImage(art.bubble,x-size/2,y-size/2,size,size);g.restore()}
function bubblePosition(v,u,i){let x=PUDDLE+v.x*(1-u)*.8-30*u+Math.sin(i*2.7+u*7)*12*(1-u*.3);return {x,y:lerp(F-24-v.size*.18,BUBBLE_CEILING+v.size/2,u)}}
function burstBubble(x,y,size,age){let u=clamp(age/.48,0,1);if(u>=1)return;g.save();g.globalAlpha=(1-u)*.9;g.lineWidth=Math.max(.7,size/40);g.strokeStyle='#e3f2e7';let r=size/2+size*.28*u;
 for(let i=0;i<8;i++){let b=i*Math.PI/4+.13;g.beginPath();g.arc(x,y,r,b,b+.26*(1-u));g.stroke();let dx=Math.cos(b)*r,dy=Math.sin(b)*r+u*u*22;g.fillStyle=i%2?'#e1ece6':'#b8e3df';g.beginPath();g.ellipse(x+dx,y+dy,1.3,1.9,0,0,Math.PI*2);g.fill()}
 g.restore()
}
function soapPuddle(){
 let a=s.spillAt===null?-1:s.t-s.spillAt;
 let w=art.basin.width/art.basin.height*62;
 g.save();g.translate(PUDDLE+31,640);g.rotate(a<0?0:Math.min(1,a/.56)*1.13);g.drawImage(art.basin,-w,-62,w,62);g.restore();
 if(a<0)return;
 if(a<.8){g.save();for(let j=0;j<20;j++){let v=a*260,x=PUDDLE-4+(j-10)*v*.068,y=610-(35+j%5*11)*a+105*a*a;g.globalAlpha=(1-a/.8)*.8;g.fillStyle='#bad6d3';g.beginPath();g.ellipse(x,y,2.1+j%2,3.8,Math.sin(j)*.8,0,Math.PI*2);g.fill()}g.restore()}
 let u=smooth(clamp(a/.8,0,1));g.save();g.globalAlpha=u*.9;
 let q=g.createRadialGradient(PUDDLE+8,642,3,PUDDLE+8,642,112);q.addColorStop(0,'#bed2c6bb');q.addColorStop(.38,'#8badad88');q.addColorStop(.84,'#697f7e55');q.addColorStop(1,'#697f7e00');g.fillStyle=q;g.beginPath();g.ellipse(PUDDLE+10,642,115*u,15*u,0,0,Math.PI*2);g.fill();
 for(let i=0;i<20;i++){let x=PUDDLE-96+i*10+Math.sin(i*9)*7,y=638+Math.sin(i*2.6)*8;g.fillStyle=i%3?'#dce8df88':'#eaf6edbb';g.beginPath();g.ellipse(x,y,2+i%4,1.2+i%2,0,0,Math.PI*2);g.fill()}g.restore();
 // Every background bubble has its own size, drift, ascent speed and ceiling burst.
 BUBBLES.forEach((v,i)=>{let elapsed=a-v.offset;if(elapsed<0)return;let age=elapsed%(v.rise+.48+v.delay);if(age<=v.rise){let u=clamp(age/v.rise,0,1),z=bubblePosition(v,u,i),sz=v.size*lerp(.6,1,clamp(age/.31,0,1));drawBubble(z.x,z.y,sz,Math.min(1,age*4)*.85)}else if(age<v.rise+.48){let z=bubblePosition(v,1,i);burstBubble(z.x,z.y,v.size,age-v.rise)}});
 if(s.popAt!==null&&s.t-s.popAt<.48)burstBubble(s.popX,s.popY,CAT_BUBBLE_SIZE,s.t-s.popAt);
}
function drawCounterweight(){
 // Continuous mechanical connection: the rope always terminates at the sling.
 let x=2778,y=s.weightY,ww=111,hh=193;
 g.drawImage(art.rope,2773,92,12,Math.max(1,y-92+8));
 g.drawImage(art.weight,x-ww/2,y,ww,hh);
 g.save();g.translate(2817,64);g.scale(1,84/76);g.rotate((334-s.weightY)/38);g.drawImage(art.wheel,-38,-38,76,76);g.restore();
 // The notch is aligned with the top of the stone block at four marks.
 g.save();g.font='bold 14px Georgia';g.fillStyle='#d3bb89';g.textAlign='center';g.fillText('4',2848,243);g.strokeStyle='#c9a76b';g.lineWidth=2;g.beginPath();g.moveTo(2836,247);g.lineTo(2855,247);g.stroke();g.restore();
 // Existing forged lock tongue, horizontally retracted into the jamb when the catch opens.
 const boltShift=70*smooth(s.lockAge);
 g.save();g.beginPath();g.rect(2916,340,150,55);g.clip();g.drawImage(art.bolt,2920-boltShift,346,110,41);g.restore();
 // Short horizontal linkage to the existing hanging rope, using the original rope texture.
 g.save();g.translate(2836,363);g.rotate(-Math.PI/2);g.drawImage(art.rope,-3,0,6,Math.max(14,86-boltShift));g.restore();

}
function flowingWater(){let f=s.flow;if(!f||s.t-f.t>=1.8)return;let t=s.t-f.t,alpha=Math.min(1,t*5,(1.8-t)*4);
 // The opaque pipes retain their material; narrow wet reflections travel along their exact route.
 const paths={fill:[[1998,561],[1830,561],[1816,545],[1816,469],[1816,385]],pour:[[1817,490],[1817,561],[2024,561],[2248,583],[2261,570],[2261,438]],empty:[[2262,545],[2262,603],[2373,630],[2460,639],[2542,644]]};
 let z=paths[f.n];g.save();g.globalAlpha=alpha*.65;
 if(f.n==='empty'){g.beginPath();g.moveTo(2263,617);g.lineTo(2373,630);g.lineTo(2460,639);g.lineTo(2542,644);g.lineTo(2542,651);g.lineTo(2460,646);g.lineTo(2373,637);g.lineTo(2263,624);g.closePath();g.clip();let bg=g.createLinearGradient(0,617,0,651);bg.addColorStop(0,'#487e83');bg.addColorStop(.6,'#73b5b6');bg.addColorStop(1,'#17464b');g.fillStyle=bg;g.fillRect(2250,610,310,50);g.strokeStyle='#c2edda88';g.lineWidth=1.6;for(let i=0;i<10;i++){let x=2263+(i*37+t*135)%279,y=617+(x-2263)*.10+3;g.beginPath();g.moveTo(x,y);g.lineTo(x+13,y+1);g.stroke()}}
 else {g.strokeStyle='#b3e4d7';g.lineWidth=3;g.setLineDash([12,48]);g.lineDashOffset=-t*90;g.beginPath();z.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
 g.restore()
}
function drawDoor(){if(!s.phase.startsWith('exit')&&!s.done)return;let a=clip['door-motion'];if(!a)return;let i=clamp(Math.floor(s.phaseT*a.fps),0,a.frames.length-1);if(s.done)i=a.frames.length-1;let f=a.frames[i];g.drawImage(a.images[0],f.x,f.y,f.sw||f.w,f.sh||f.h,2947,189,234,400);}
function render(){let a=s.active==='cat'&&!s.phase.startsWith('return_')?k:p;let focus=s.solved&&s.t<s.solveAt+3.0?Math.max(a.x-W*.43,Math.min(WORLD-W,a.x-150)):a.x-W*.43;s.cam=lerp(s.cam,clamp(focus,0,WORLD-W),.085);g.fillStyle='#141b22';g.fillRect(0,0,W,H);g.save();g.translate(-s.cam,0);g.drawImage(art.hall,0,0,WORLD,H);drawDoor();drawCounterweight();soapPuddle();g.drawImage(art.chute,CHUTE.x,CHUTE.y,CHUTE.w,CHUTE.h);g.drawImage(art.basket,BASKET.x,BASKET.y,BASKET.w,BASKET.h);
let h=62,w=h*art.float.width/art.float.height;g.drawImage(art.pipe,1604,178,68,61);g.save();g.translate(1618,210);g.scale(-1,1);g.rotate(s.floatFree?.28:0);g.drawImage(art.float,-9,-9,w,h);g.restore();if(!s.floatFree)glow(FLOAT,240,32,'#ffd77b80',.38);
gauge(1806,172,s.bigVisual,5);gauge(2240,297,s.smallVisual,3);
for(let v of VALVES){let h=57,theta=s.flow?.n===v.n?Math.min(1,(s.t-s.flow.t)/.6)*Math.PI*2:0;g.save();g.translate(v.x,v.y);g.rotate(theta);g.drawImage(art.valve,-h/2,-h/2,h,h);g.restore();g.save();g.font='bold 12px Georgia';g.textAlign='center';g.fillStyle='#d2b88a';g.shadowColor='#16110c';g.shadowBlur=3;g.fillText(v.n==='fill'?'НАБОР':v.n==='pour'?'ПЕРЕЛИВ':'СЛИВ',v.x,v.y+43);g.restore();if(s.floatFree&&!s.solved&&nearestValve()===v){glow(v.x,v.y,50,'#ffd77b80',.5);g.font='bold 14px system-ui';g.textAlign='center';g.fillStyle='#ffedb9';g.fillText('E · '+v.label,v.x,v.y-37)}}
if(s.flow&&s.t-s.flow.t<1.5){let t=s.t-s.flow.t;glow(s.flow.x,570,72,'#90d8e480',.35*Math.sin(Math.PI*t/1.5))}
flowingWater();if(s.lockAge>0)glow(2860,189,33,'#e5bf7280',.24*s.lockAge);ghost();if(!s.done)renderMaria();g.restore();by('hud').innerHTML='16 · Заброшенная прачечная &nbsp; <strong>'+(s.active==='cat'?'Арчи':'Мария')+'</strong>';by('mechanism').innerHTML='<span class="'+(s.floatFree?'ok':'')+'">Поплавок '+(s.floatFree?'✓':'')+'</span><span>Большой '+s.big+'/5</span><span>Малый '+s.small+'/3</span><span class="'+(s.solved?'ok':'')+'">Противовес '+(s.solved?'✓':'4 меры')+'</span>';by('hint').textContent=s.phase==='catch'?'Прачка поймала тебя!':s.until>s.t?s.msg:s.solved?(!s.catInBag?'Верни Арчи в рюкзак (R).':s.lockAge<1?'Противовес поднимается, засов отходит.':'E — открыть дверь справа.'):s.active==='cat'?(s.bubbleRide?(s.bubbleRide.stage==='rise'?'Арчи летит в пузыре к потолку!':'Пузырь лопнул!'):s.slide?(s.slide.kind==='attempt'?'Арчи проскальзывает на мокром жёлобе.':'Арчи скатывается по жёлобу!'):s.flip?'Ух ты, сальто!':s.catSurface==='basket'?'← + Space / E — попробовать забраться по жёлобу.':s.catSurface==='floor'&&nearBasket()?'Space — запрыгнуть на корзину.':catCanInteract()?'E — освободить поплавок.':s.catSurface==='gallery'&&at(k.x,DESCENT,50)?'E / ↓ — съехать по бельевому жёлобу.':s.floatFree?'Вернись к Марии.':s.catSurface==='gallery'?'Доберись до заевшего поплавка справа.':'Поймай большой мыльный пузырь, пока прачка далеко.'):(nearestValve()?'E — '+nearestValve().label:!s.read?'E — прочитать записку на столе.':!s.floatFree?'R — выпусти Арчи у фонаря. Дождись, когда прачка опрокинет таз.':'Отмерь ровно 4 меры тремя вентилями.');
const tip=by('hint'),near=at(p.x,DESK,120)||!!nearestValve()||at(p.x,EXIT,120)||(s.active==='cat'&&(s.slide||s.flip||s.bubbleRide||nearBasket()||catCanInteract()||(s.catSurface==='gallery'&&at(k.x,DESCENT,50))));
const bubbleObstruct=s.bubbleRide&&(s.bubbleRide.stage!=='rise'||k.y<240);tip.style.display=(!bubbleObstruct&&(s.phase==='catch'||((s.phase==='play')&&(s.until>s.t||near))))?'block':'none';
}


function clearEdges(){interact=swap=jump=bagEdge=sniff=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;if(!window.ArchibaldMenu?.paused){update(dt);render()}clearEdges();CampaignFrame(tick)}
function input(key,on){let x=key.toLowerCase();if(on){if(!keys.has(x)){if(x==='e'&&s.done){CampaignGo(NEXT);return}if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{let k=ArchibaldInput.key(e);if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();input(k,true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();
async function initialize(){await Promise.all(Object.entries(FILES).map(async([n,v])=>art[n]=await load('scene16-assets/'+v)));if(window.LaundryChuteClips){await Promise.all(Object.entries(window.LaundryChuteClips).map(async([n,v])=>clip[n]={...v,images:await Promise.all(v.pages.map(x=>load('scene16-assets/'+x)))}))}await Promise.all(Object.entries(window.NewSceneClips||{}).map(async([n,v])=>clip[n]={...v,images:await Promise.all(v.pages.map(x=>load('scene16-assets/'+x)))}));await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));await Promise.all([EarlyArchi.load(load),MariaTerrainMotion.load(),ArchiMotion.load(load),ArchiBagReturn.load(load)]);s.ready=true;last=performance.now();CampaignFrame(tick)}
window.scene16Test={state:()=>({...s,p:{...p},k:{...k},mariaMotion:motion.info(),canReturn:canReturn(),loadedCat:ArchiMotion.loaded(),constants:{F,WORLD,EXIT,PLAT,DESCENT,CHUTE,BASKET,PUDDLE,BUBBLE_TOP,BUBBLE_CEILING},clips:Object.keys(clip)}),key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);clearEdges()}render()}};initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});})();
