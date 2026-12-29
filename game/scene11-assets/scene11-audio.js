(() => {
"use strict";
const W=1287,H=724,F=609,HALF=2172,WORLD=4344,GUARD_L=340,GUARD_R=1745,SAFE=1810,FRIEND=2380,GATES=[2934,3358,3791],CHAIN=3590,PLATE=3538,LEVERS=[3219,3660],EXIT=4168,TUNNELS=[2612,3474],GATE_W=50;
const ALCOVES=[{x:548,left:477,top:286,w:141,h:216,kind:"cabinet"},{x:1056,left:931,top:385,w:252,h:156,kind:"chest"},{x:1552,left:1442,top:239,w:219,h:263,kind:"wardrobe"}];
const cv=document.querySelector('#cv'),g=cv.getContext('2d'),by=id=>document.getElementById(id),keys=new Set();
cv.width=W*2;cv.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const art={},cat={},bags={},leverClips={},enemyClips={},hideClips={};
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
function bagBounds(x=p.x){let blocks=[];for(let i=0;i<3;i++)if(s.gate[i]<.96)blocks.push([GATES[i]-GATE_W,GATES[i]+GATE_W]);return ArchiBagReturn.floorBounds(x,45,WORLD-55,blocks)}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&!s.hidden&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function canReturn(){const b=bagBounds();return !s.tunnel&&bagReady()&&s.phase==='play'&&!s.hidden&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!['jump','paw','sniff','edge_refuse','crawl','crawl_hold'].includes(k.mode)}
function startReturn(){bagCue.clear();motion.reset();state(p,'idle');s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;phase('return_align')}
function updateReturn(dt){const opt={...catOptions(),run:false};ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;if(s.latch)s.returnAfterLatch=true;s.active='maria';s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,'idle');bagCue.clear(true);phase('play');say('Арчи снова в рюкзаке!',2)}})}
function updateBagCue(dt){if(!s.released||s.catInBag||s.phase!=='play'||s.hidden){bagCue.clear(true);return}bagCue.update(dt,{eligible:canReturn(),dist:Math.abs(k.x-p.x),active:s.active,side:ArchiBagReturn.sideOf(p,k),canReact:s.active==='cat'||['seat','seated','sit','stand','idle'].includes(k.mode)})}
function catOptions(){let min=42,max=WORLD-58;for(let i=0;i<3;i++)if(s.gate[i]<.96){if(k.x<GATES[i])max=Math.min(max,GATES[i]-GATE_W-6);else min=Math.max(min,GATES[i]+GATE_W+6)}
 return {floor:F,min,max,gate:GATES[0],gateClosed:false,crawlNearGate:false,run:run(),refuse:false,legacyRise:catDuration('rise'),onPaw:()=>{if(Math.abs(k.x-CHAIN)<70&&!s.chainPulled){s.chainPulled=true;s.chainAt=s.t;s.targets[0]=1;emit('metalStop',CHAIN);say('Арчи открыл первый затвор. Теперь встаньте на плиту; когда она нажата, Tab — Мария.',4.5)}else if(Math.abs(k.x-1130)<90&&s.guard.investigate<=0){s.guard.investigate=7;s.distractionAt=s.t;emit('chain',1130);say('Тюремщик услышал звон! У Марии есть несколько секунд.',3.5)}},onSniff:()=>say('Арчи прислушивается и нюхает камни.',2.5)} }
function beginTunnel(dir){const from=dir>0?TUNNELS[0]:TUNNELS[1],to=dir>0?TUNNELS[1]:TUNNELS[0];s.tunnel={dir,from,to,t:0,start:k.x};k.mode='crawl';k.age=0;k.dir=dir;k.y=F;k.queued=null;emit('rearStep',from,.6);say('Арчи пробирается по узкому ходу в кладке…',2.2)}
function catStep(dt,d){if(s.tunnel){let a=s.tunnel;a.t+=dt;k.dir=a.dir;k.mode='crawl';k.age+=dt;if(a.t<.65){let q=smooth(clamp(a.t/.65,0,1));k.x=lerp(a.start,a.from,q);k.y=F-70*q;}else if(a.t<1.6){k.x=lerp(a.from,a.to,smooth((a.t-.65)/.95));k.y=F-70;}else{let q=smooth(clamp((a.t-1.6)/.7,0,1));k.x=lerp(a.to,a.to+a.dir*42,q);k.y=F-70*(1-q);if(q>=1){s.tunnel=null;k.mode='walk';k.age=0;k.y=F;emit('rearStep',k.x,.5)}}return}
 let opt=catOptions();if(s.active==='cat'&&s.phase==='play'){
   if(s.gate[0]<.95&&d>0&&Math.abs(k.x-TUNNELS[0])<35&&k.x<TUNNELS[0]+25&&k.mode!=='jump'){beginTunnel(1);return}
   if(s.gate[1]<.95&&d<0&&Math.abs(k.x-TUNNELS[1])<35&&k.x>TUNNELS[1]-25&&k.mode!=='jump'){beginTunnel(-1);return}
   if(sniff||interact){if(Math.abs(k.x-1130)<40&&s.guard.investigate<=0)ArchiMotion.request(k,'paw');else if(Math.abs(k.x-CHAIN)<50&&!s.chainPulled)ArchiMotion.request(k,'paw');else ArchiMotion.request(k,'sniff')}
   if(jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,'jump');if(!s.chainPulled&&k.x>GATES[1]+35&&Math.abs(k.x-CHAIN)<22&&!['paw','jump','crawl','crawl_hold'].includes(k.mode))ArchiMotion.request(k,'paw')}
 ArchiMotion.update(k,dt,d,opt);k.rear=lerp(k.rear||0,(k.mode==='paw'&&Math.abs(k.x-CHAIN)<70)?1:0,clamp(dt*7,0,1))}
function safeHidden(){return s.hidden||((s.phase==='hide'||s.phase==='unhide')&&s.hideSafe)}
function nearAlcove(){return ALCOVES.find(a=>Math.abs(p.x-a.x)<110)}

function hideStart(a){
 s.alcove=a;s.hideFrom={x:p.x,depth:p.depth||0};s.hideAlign=Math.max(.15,Math.abs(p.x-a.x)/115);s.hideOpen=0;s.hideAmount=0;s.hideSafe=false;s.hideFront=false;s.hideVisual=null;motion.reset();phase('hide');state(p,'walk');emit('door',a.x,.48)
}
function hideUpdate(dt){let q=s.phase==='hide',a=s.alcove,t=s.phaseT,base=F-68,clamp01=x=>clamp(x,0,1),v=0; p.y=F;p.ground=true;s.hideVisual=null;s.hideFront=false;
 const set=(name,u,y,alpha=1)=>{s.hideVisual={name,u:clamp01(u),x:p.x,y,alpha};};
 const back=(u,y,alpha=1)=>{s.hideVisual={name:'rear-walk',u,x:p.x,y,alpha};};
 if(q){
  if(t<s.hideAlign){v=clamp01(t/s.hideAlign);p.x=lerp(s.hideFrom.x,a.x,v);p.depth=0;s.hideOpen=0;s.hideVisual={name:s.hideFrom.x<a.x?'side-right':'side-left',u:t*1.6,x:p.x,y:F,alpha:1};return}
  t-=s.hideAlign;p.x=a.x;
  if(t<.68){v=t/.68;p.depth=0;s.hideOpen=smooth(clamp01((v-.12)/.88));set('maria-turn-in',v,F);return}
  t-=.68;s.hideOpen=1;
  if(t<.9){v=t/.9;p.depth=lerp(0,-68,smooth(v));back(v,F+p.depth);return}
  t-=.9;p.depth=-68;
  if(a.kind==='chest'){
   if(t<1.32){v=t/1.32;let root=base-59*smooth(clamp01((v-.28)/.72));set('maria-climb-up',v,root);s.hideFront=v>.70;s.hideSafe=v>.75;return}
   t-=1.32;
   if(t<.85){v=t/.85;set('maria-climb-down',v,lerp(base-59,base,smooth(v)));s.hideFront=true;s.hideSafe=true;return}
   t-=.85;s.hideSafe=true;s.hideFront=true;s.hideOpen=lerp(1,.18,smooth(clamp01(t/.7)));if(t<.7)return;
  }else{
   if(t<.48){v=t/.48;p.depth=lerp(-68,-94,smooth(v));back(v, F+p.depth);s.hideFront=true;s.hideSafe=true;return}
   t-=.48;s.hideSafe=true;s.hideFront=true;s.hideOpen=1-smooth(clamp01(t/.72));set('maria-turn-in',1,F-94);if(t<.72)return;
  }
  s.hidden=true;s.hideVisual=null;s.hideOpen=a.kind==='chest'?.18:0;s.hideAmount=1;p.depth=-68;p.x=a.x;motion.reset();state(p,'idle');phase('play');say('Мария в укрытии. E — выйти, когда тюремщик пройдёт.',2.7);return
 }
 // Separate exit motion, not reverse playback. Open while she is still inside.
 p.x=a.x;p.depth=-68;s.hideSafe=true;s.hideAmount=1;
 if(t<.65){v=t/.65;s.hideOpen=lerp(a.kind==='chest'?.18:0,1,smooth(v));s.hideFront=true;if(a.kind!=='chest')set('maria-step-out',0,F-94);return}
 t-=.65;s.hideOpen=1;
 if(a.kind==='chest'){
  if(t<.95){v=t/.95;set('maria-exit-up',v,lerp(base,base-59,smooth(v)));s.hideFront=v<.78;s.hideSafe=v<.78;return}
  t-=.95;if(t<1.20){v=t/1.20;set('maria-exit-down',v,lerp(base-59,base,smooth(v)));s.hideFront=false;s.hideSafe=false;return}
  t-=1.20;if(t<.65){v=t/.65;set('maria-turn-out',v,base);s.hideSafe=false;return}t-=.65;
 }else{
  if(t<.40){v=t/.40;set('maria-step-out',v*.42,lerp(F-94,base,smooth(v)));s.hideFront=true;s.hideSafe=true;return}
  t-=.40;
 }
 if(t<.9){v=t/.9;p.depth=lerp(-68,0,smooth(v));set('maria-step-out',v,F+p.depth);s.hideOpen=1-smooth(clamp01((v-.48)/.52));s.hideSafe=p.depth<-45;return}
 s.hidden=false;s.alcove=null;s.hideVisual=null;s.hideFront=false;s.hideSafe=false;s.hideOpen=0;s.hideAmount=0;p.depth=0;p.y=F;motion.reset();state(p,'idle');phase('play');emit('door',a.x,.3)
}
function exitHide(){s.hidden=false;s.hideVisual=null;s.hideSafe=true;phase('unhide');state(p,'walk');emit('door',s.alcove.x,.4)}

function guardUpdate(dt){let q=s.guard;q.age+=dt;
 if(q.investigate>0){q.investigate=Math.max(0,q.investigate-dt);let target=1130;let dir=Math.sign(target-q.x);if(Math.abs(target-q.x)>15){q.dir=dir;let v=125*dt;q.x+=dir*Math.min(Math.abs(target-q.x),v);q.travel+=v}else q.pause=.4}
 else if(q.pause>0){q.pause-=dt;if(q.pause<=0)q.dir=q.x<GUARD_L+20?1:-1}
 else{let v=88*dt;q.x+=q.dir*v;q.travel+=v;if(q.x<GUARD_L||q.x>GUARD_R){q.x=clamp(q.x,GUARD_L,GUARD_R);q.pause=2.4;emit('key_jingle',q.x,.8)}}
 let d=p.x-q.x,front=d*q.dir,visible=!safeHidden()&&p.x>GUARD_L-250&&p.x<SAFE&&Math.abs(p.depth)<31&&(Math.abs(d)<48||q.investigate<=0&&(Math.abs(d)<58||front>0&&front<245));
 if(visible){let before=q.alert;q.alert=clamp(q.alert+dt*(Math.abs(d)<58?3.2:1.55),0,1);if(before<.1&&q.alert>=.1)emit('warning',q.x,.75)}else q.alert=Math.max(0,q.alert-dt*1.35);
 if(q.alert>=1&&s.phase!=='catch'){phase('catch');s.failures++;emit('capture',p.x);s.guard.alert=0;say('Тюремщик заметил Марию. Попробуйте укрыться в шкафу или сундуке.',3.5)}}
function resetCheckpoint(){p.x=s.checkpoint;p.y=F;p.vy=0;p.ground=true;p.depth=0;p.mode='idle';k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.still=0;s.active='maria';s.catInBag=true;s.catVisible=false;s.released=false;s.standAge=-1;s.hidden=false;s.alcove=null;s.tunnel=null;s.hideOpen=0;s.hideAmount=0;s.hideVisual=null;s.hideSafe=false;s.hideFront=false;s.guard={x:1150,dir:-1,age:0,travel:0,pause:0,alert:0,investigate:0};motion.reset();bagCue.clear(true);phase('play')}
const ARM_SC=.037,ARM_PX=994,ARM_PY=86,GRIP_X=100,GRIP_Y=86,PIVOT_Y=396,ANGLE_UP=.61,ANGLE_DOWN=1.38;
function grip(which=s.leverWhich??0){let a=s.leverAngles?.[which]??ANGLE_UP,dx=(GRIP_X-ARM_PX)*ARM_SC,dy=(GRIP_Y-ARM_PY)*ARM_SC;return {x:LEVERS[which]-Math.cos(a)*dx+Math.sin(a)*dy,y:PIVOT_Y-Math.sin(a)*dx-Math.cos(a)*dy}}
s.leverAngles=[ANGLE_UP,ANGLE_UP];
function leverAsset(n){return leverClips['maria_lever_'+n+'_R']}
function leverDuration(n){let a=leverAsset(n);return a.frames.length/a.fps}
function leverFrame(n,t){let a=leverAsset(n);return {a,f:a.frames[idx(a,t,true)]}}
function gripRoot(f,a){let b=grip(),sc=145/a.referenceHeight,anch=a.anchor;return {x:b.x+(anch.x-f.grip.x)*sc,y:b.y+(anch.y-f.grip.y)*sc}}
function leverPose(n,t){let a=leverFrame(n,t),sc=145/a.a.referenceHeight,r=a.f.rect,anchor=a.a.anchor;g.drawImage(a.a.im,r.x,r.y,r.w,r.h,p.x-anchor.x*sc,p.y-anchor.y*sc,r.w*sc,r.h*sc)}
function startLever(which){s.leverWhich=which;s.leverStart={x:p.x,y:p.y};p.dir=1;p.ground=false;state(p,'jump');phase('lever_jump');s.leverContact=false}
function leverUpdate(){let n=s.phase.split('_')[1],u=s.phaseT/leverDuration(n),fr=leverFrame(n,s.phaseT),b=grip();
 if(n==='jump'){if(fr.f.contact&&fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y;if(!s.leverContact)emit('leverGrip',p.x);s.leverContact=true}else{let contact=fr.a.frames.find(x=>x.contact&&x.grip)||fr.a.frames.at(-1),q=gripRoot(contact,fr.a),v=smooth(clamp(s.phaseT/(5/fr.a.fps),0,1));p.x=lerp(s.leverStart.x,q.x,v);p.y=lerp(F,q.y,v)}if(u>=1){phase('lever_pull');emit('leverStrain',LEVERS[s.leverWhich]);}return}
 if(n==='pull'){let progress=Number.isFinite(fr.f.pullProgress)?fr.f.pullProgress:smooth(clamp(u/.74,0,1));s.leverAngles[s.leverWhich]=lerp(ANGLE_UP,ANGLE_DOWN,progress);if(fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y}else{let q=grip();p.x=q.x-17;p.y=Math.min(F,q.y+lerp(143,94,progress))}if(u>=1){if(s.leverWhich===0){s.switchA=true;s.targets[0]=1;s.targets[1]=1;say('Рычаг открыл второй затвор. Арчи остаётся на плите, Мария идёт к следующему рычагу.',5)}else{s.latch=true;s.targets[1]=1;s.targets[0]=1;s.targets[2]=1;say('Фиксатор защёлкнулся: все затворы открыты! Теперь заберите Арчи.',5)}s.releaseStart={x:p.x,y:p.y};s.releaseContactRoot=null;s.leverContact=false;phase('lever_release');emit('metalStop',LEVERS[s.leverWhich]);}return}
 if(n==='release'){if(fr.f.contact&&fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y;s.releaseContactRoot={x:p.x,y:p.y}}else{let st=s.releaseContactRoot||s.releaseStart,first=fr.a.frames.findIndex(x=>!x.contact)/fr.a.fps,v=smooth(clamp((s.phaseT-first)/Math.max(.15,leverDuration('release')-first-.15),0,1));p.x=lerp(st.x,st.x-18,v);p.y=lerp(st.y,F,v)}if(u>=1){p.y=F;p.ground=true;p.vy=0;state(p,'idle');phase('play');motion.reset()}}
}
function mariaStep(dt,d){if(s.standAge>=0||s.hidden)return;let previous=p.x,m=motion.drive(dt,{dir:d,run:run(),crouch:keys.has('c')||keys.has('arrowdown'),jump,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==='maria'});p.dir=m.dir;if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}
 let nx=clamp(p.x+m.dx,35,WORLD-40);for(let i=0;i<3;i++){let x=GATES[i];if(s.gate[i]<.96){if(p.x<=x-GATE_W-8&&nx>x-GATE_W-8)nx=x-GATE_W-8;if(p.x>=x+GATE_W+8&&nx<x+GATE_W+8)nx=x+GATE_W+8}}
 p.x=nx;if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;if(p.vy>=0&&p.y>=F){p.y=F;p.vy=0;p.ground=true;state(p,'idle')}}else state(p,m.mode);
 motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-previous});
 if(p.x>SAFE&&s.checkpoint===170){s.checkpoint=SAFE;emit('success',SAFE,.55);say('Тюремщик остался позади. Контрольная точка сохранена.',4)}
 if(interact&&s.active==='maria'&&p.ground){let a=nearAlcove();if(a&&p.x<SAFE){hideStart(a);return}
 if(Math.abs(p.x-FRIEND)<100){s.clue=true;s.clueAt=s.t;emit('skeleton',FRIEND);say('Скелет: «Нора в стене ведёт за первый затвор. Пусть кот сдвинет засов. Дальше — только один шаг за другим!»',7);return}
 if(Math.abs(p.x-grip(0).x)<100&&!s.switchA){if(s.chainPulled&&s.catPlate&&!s.catInBag){startLever(0);return}say('Арчи должен держать напольную плиту, пока Мария потянет рычаг.',4);return}
 if(Math.abs(p.x-grip(1).x)<100&&!s.latch){if(s.switchA&&s.gate[1]>.95&&s.catPlate){startLever(1);return}say('Сначала переключите первый противовес и удерживайте плиту.',4);return}
 if(Math.abs(p.x-EXIT)<95){if(s.latch&&s.catInBag&&s.returnAfterLatch&&s.gate[2]>.96){s.exitStart=p.x;s.exitDoorCue=false;s.exitSteps=0;phase('exit')}else say('Нужно зафиксировать механизм и взять Арчи в рюкзак.',4);return}}
}
function setGates(dt){s.catPlate=s.released&&!s.catInBag&&Math.abs(k.x-PLATE)<41&&Math.abs(k.y-F)<3&&k.mode!=='jump';s.plate=s.catPlate||p.ground&&Math.abs(p.x-PLATE)<41;if(s.plate&&!s.wasPlate)emit('button',PLATE);s.wasPlate=s.plate;
 // First lever switches mechanically; the plate must be held until the second latch is fixed.
 if(s.switchA&&!s.latch){s.targets[1]=s.catPlate?1:0;s.targets[0]=1}
 if(s.latch){s.targets[0]=1;s.targets[1]=1}
 if(s.latch)s.targets[2]=1;
 for(let i=0;i<3;i++){let target=s.targets[i],v=s.gate[i],at=GATES[i];if(v===target)continue;
 // no falling grille can crush either actor; wait until clearance.
 if(target===0&&(Math.abs(p.x-at)<GATE_W+16||s.catVisible&&!s.tunnel&&Math.abs(k.x-at)<GATE_W+10))continue;
 if((v===0&&target===1)||(v===1&&target===0))emit('gateLift',at,target?1:.75);
 s.gate[i]=v<target?Math.min(target,v+dt*.75):Math.max(target,v-dt*.75);if(s.gate[i]===target)emit('metalStop',at,.85)}
}
function update(dt){if(window.ArchibaldMenu?.paused)return;s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;
 if(prevMotionPhase!==s.phase||prevActor!==s.active){if(!['hide','unhide'].includes(s.phase))motion.reset();prevMotionPhase=s.phase;prevActor=s.active}
 if(s.done)return;
 if(s.phase==='catch'){if(s.phaseT>=.85)resetCheckpoint();return}
 if(s.phase==='exit'){p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.phaseT/.65,0,1)));p.depth=-68*smooth(clamp((s.phaseT-1.6)/1.25,0,1));state(p,s.phaseT>1.55?'walk':'idle');if(s.phaseT>=.68&&!s.exitDoorCue){s.exitDoorCue=true;emit('door',EXIT)}if(s.phaseT>=1.82&&s.exitSteps===0){s.exitSteps=1;emit('rearStep',EXIT)}if(s.phaseT>=2.30&&s.exitSteps===1){s.exitSteps=2;emit('rearStep',EXIT)}if(s.phaseT>3.25){s.done=true;phase('complete');emit('success',EXIT)}return}
 if(s.phase==='hide'||s.phase==='unhide'){hideUpdate(dt);if(s.released)catStep(dt,0);guardUpdate(dt);return}
 if(s.phase.startsWith('return_')){updateReturn(dt);guardUpdate(dt);setGates(dt);return}
 if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode='seated';k.age=0;k.seatNew=false;k.queued=null;k.edge=false;k.jumpStart=undefined;s.standAge=0;phase('play')}guardUpdate(dt);return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}
 if(s.phase.startsWith('lever_')){if(s.released)catStep(dt,0);leverUpdate();setGates(dt);return}
 if(bagEdge&&canReturn()){startReturn();return}
 if(bagEdge&&safeRelease()){p.dir=releaseFacing();s.catVisible=false;s.reunited=false;phase('release');return}
 if(bagEdge)say('R: подойдите друг к другу на свободном полу.',2.4);
 if(swap&&s.released&&s.standAge<0&&!s.tunnel)s.active=s.active==='maria'?'cat':'maria';
 if(s.hidden&&s.active==='maria'&&interact){exitHide();return}
 let d=movement();if(s.active==='cat'){catStep(dt,d);mariaStep(dt,0)}else{if(s.released)catStep(dt,0);mariaStep(dt,d)}
 updateBagCue(dt);if(s.catInBag){k.x=p.x;k.y=F}guardUpdate(dt);setGates(dt)
}
function shadow(x,y,r){g.fillStyle='#06101b77';g.beginPath();g.ellipse(x,y+2,r,3,0,0,Math.PI*2);g.fill()}
function glow(x,y,r,c,a=.6){let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'#00000000');g.save();g.globalCompositeOperation='screen';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
function label(x,y,t,col='#eedcb2'){g.save();g.font='600 13px system-ui';g.textAlign='center';let w=g.measureText(t).width+18;g.fillStyle='#1b1b1ce6';g.strokeStyle='#9f8c64aa';g.beginPath();g.roundRect(x-w/2,y-14,w,23,4);g.fill();g.stroke();g.fillStyle=col;g.fillText(t,x,y+1);g.restore()}
function poseImage(im,x,y,h,flip=false,alpha=1){let w=h*im.width/im.height;g.save();g.globalAlpha*=alpha;g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(im,-w/2,-h,w,h);g.restore()}
function enemyFrame(name,x,y,t,h,flip=false,frame=null){let c=enemyClips[name];if(!c)return false;let f=c.frames[frame===null?Math.floor(t*c.fps)%c.frames.length:clamp(frame,0,c.frames.length-1)],sc=h/c.ref;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(c.im,f.x,f.y,f.w,f.h,-f.ax*sc,-f.ay*sc,f.w*sc,f.h*sc);g.restore();return true}
function drawGuard(){let q=s.guard;if(q.x<s.cam-200||q.x>s.cam+W+200)return;let walking=q.pause<=0&&(q.investigate<=0||Math.abs(q.x-1130)>15),x=q.x,y=F;
 // The lantern is visible before a guard is in detecting range. A soft directional pool, not an opaque cone.
 let turnU=q.pause>0&&q.investigate<=0?clamp(1-q.pause,0,1):0,turnDir=q.dir*(1-2*turnU),lx=x+turnDir*45;glow(lx+turnDir*65,F-78,152,'#ffd07272',.43-.15*Math.sin(Math.PI*turnU));g.save();g.globalAlpha=.75+Math.min(.18,q.alert*.18);let shown=false;if(q.pause>0&&q.investigate<=0&&enemyClips.gaoler_turn_full){let u=clamp(1-q.pause,0,1),n=enemyClips.gaoler_turn_full.frames.length,fr=Math.round((q.dir>0?u:1-u)*(n-1));if(u<.11){g.save();g.globalAlpha*=1-u/.11;enemyFrame('gaoler_walk',x,y,q.travel/88,168,q.dir<0);g.restore();g.save();g.globalAlpha*=u/.11;shown=enemyFrame('gaoler_turn_full',x,y,0,168,false,fr);g.restore()}else shown=enemyFrame('gaoler_turn_full',x,y,0,168,false,fr)}if(!shown&&!enemyFrame(walking?'gaoler_walk':'gaoler_idle',x,y,walking?q.travel/88:q.age,168,q.dir<0)){poseImage(walking&&Math.floor(q.travel/30)%2?art.gaoler_stride:art.gaoler_idle,x,y,168,q.dir<0)}g.restore();
 if(q.alert>.08){g.fillStyle='#20120bdd';g.fillRect(x-29,y-188,58,7);g.fillStyle='#ef8052';g.fillRect(x-27,y-186,54*q.alert,3)}}
function drawSkeletons(){let y=F-76;g.save();g.filter='brightness(.80)';g.beginPath();g.rect(1880,257,275,275);g.clip();poseImage(art.skeleton_sleep,2010,y,100);g.restore();
 g.save();g.filter='brightness(.84)';g.beginPath();g.rect(2240,257,282,275);g.clip();if(!enemyFrame('skeleton_gesture',FRIEND,y,s.clueAt&&s.t-s.clueAt<1.6?s.t-s.clueAt:0,106,false))poseImage(art.skeleton_friend,FRIEND,y,106);g.restore();
 // The original fixed bars (same pixels as the panorama) occlude prisoners precisely.
 for(let x of [1904,1938,1974,2013,2047,2079,2106,2137,2278,2311,2347,2384,2416,2438,2472,2505])g.drawImage(art.panorama,x-5,260,10,278,x-5,260,10,278);for(let y of [318,430,531]){g.drawImage(art.panorama,1880,y-3,275,6,1880,y-3,275,6);g.drawImage(art.panorama,2240,y-3,282,6,2240,y-3,282,6)}}
function chainLine(x1,y1,x2,y2,t=0){let l=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1)-Math.PI/2;g.save();g.translate(x1,y1);g.rotate(a);g.beginPath();g.rect(-9,0,18,l);g.clip();let step=54,offset=((t%step)+step)%step;for(let y=-step+offset;y<l;y+=step)g.drawImage(art.chain,-5.5,y,11,step+2);g.restore()}
function gateFoot(x){g.beginPath();g.moveTo(x-51,F+17);g.lineTo(x+25,F+17);g.lineTo(x+65,F-69);g.lineTo(x-11,F-69);g.closePath()}
function texturePlane(im,src,a,b,c,shade=1){let [sx,sy,sw,sh]=src;g.save();g.transform((b[0]-a[0])/sw,(b[1]-a[1])/sw,(c[0]-a[0])/sh,(c[1]-a[1])/sh,a[0],a[1]);if(shade!==1)g.filter='brightness('+shade+')';g.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);g.restore()}
function drawFixture(i){let x=GATES[i],v=s.gate[i],im=art.slab,h=438,fy=F+17,ry=F-69,l=x-51,r=x+25,rb=x+65,lb=x-11,top=fy-h+h*v,farTop=ry-h+h*v;
 // A real transverse wall: near face follows front floor edge, its side face runs all the way to rear wall. Exact same depth geometry while descending.
 g.save();gateFoot(x);g.fillStyle='rgba(12,9,7,.54)';g.fill();g.strokeStyle='rgba(125,93,61,.35)';g.lineWidth=1.5;g.stroke();g.restore();
 // The two wall faces are clipped by their actual floor intersections, not by a single arbitrary horizontal line.
 g.save();g.beginPath();g.moveTo(r,0);g.lineTo(rb,0);g.lineTo(rb,ry);g.lineTo(r,fy);g.closePath();g.clip();texturePlane(im,[im.width*.10,im.height*.075,im.width*.72,im.height*.88],[r,top],[rb,farTop],[r,top+h],.63);g.restore();
 g.save();g.beginPath();g.rect(l,0,r-l,fy);g.clip();texturePlane(im,[im.width*.018,im.height*.035,im.width*.825,im.height*.95],[l,top],[r,top],[l,top+h]);g.restore();
 // At progress 1 the very same stone cap occupies only the floor plane: no upright flap and no floating slab.
 g.save();g.beginPath();g.moveTo(lb,farTop);g.lineTo(rb,farTop);g.lineTo(r,top);g.lineTo(l,top);g.closePath();g.clip();g.filter='brightness('+(.83+.17*v)+')';g.drawImage(art.panorama,l,ry,rb-l,fy-ry,l,farTop,rb-l,fy-ry);g.restore();
 if(v>.94){g.save();gateFoot(x);g.strokeStyle='rgba(20,15,12,.75)';g.lineWidth=2;g.stroke();g.restore()}}
function foregroundPier(i){};
function leverDraw(i){let a=s.leverAngles[i],x=LEVERS[i],y=PIVOT_Y;if(a-ANGLE_UP>.01){g.drawImage(art['leverClean'+i],x-45,350,125,105);g.save();g.translate(x,y);g.rotate(a-ANGLE_UP);g.drawImage(art['leverTip'+i],-45,-46,125,105);g.restore()}let on=i===0?s.switchA:s.latch;if(on)glow(x,y,31,'#dfba6a63',.55)}
function mechanismArt(){let c=CHAIN,u=clamp((s.t-(s.chainAt??-10))/.6,0,1),at=F-54;g.drawImage(s.chainPulled?art.boltActive:art.bolt,c-32,at-31,64,28);if(!s.chainPulled)glow(c,at-8,20,'#fbd08a3a',.4);
 const px=PLATE,py=F-13;g.drawImage(art.treadle,px-43,py-(s.plate?7:13),86,s.plate?22:30);if(s.plate)glow(px,F-7,25,'#aad89d35',.45);leverDraw(0);leverDraw(1);if(s.catPlate&&!s.switchA)glow(LEVERS[0],PIVOT_Y,43,'#aad89d50',.45+.13*Math.sin(s.t*3));if(s.catPlate&&s.switchA&&!s.latch)glow(LEVERS[1],PIVOT_Y,43,'#aad89d50',.45+.13*Math.sin(s.t*3));}
function currentTask(){
 if(p.x<SAFE)return {who:'Мария',x:nearAlcove()?.x??p.x,y:F-175,text:'E — укрытие',hint:'Прячьтесь от тюремщика. Выходите, когда он проходит.'};
 if(!s.clue&&p.x<FRIEND+120)return {who:'Мария',x:FRIEND,y:F-165,text:'E — спросить',hint:'Подойдите к скелету: он знает путь через затворы.'};
 if(!s.chainPulled){if(s.catInBag)return {who:'Мария',x:TUNNELS[0],y:F-108,text:'R — выпустить Арчи',hint:'Возле маленькой норы выпустите Арчи (R).'};
 if(k.x<GATES[0])return {who:'Арчи',x:TUNNELS[0],y:F-112,text:'→ Нора',hint:'Арчи: зайдите вправо в маленькую арку. Она ведёт за стену.'};
 return {who:'Арчи',x:CHAIN,y:F-105,text:'E — сдвинуть засов',hint:'Арчи: нажмите E у металлического засова. Первый затвор останется открыт.'};}
 if(!s.switchA){if(!s.catPlate)return {who:'Арчи',x:PLATE,y:F-74,text:'Встаньте на плиту',hint:'Арчи: встаньте на каменную плиту и остановитесь. Потом Tab — Мария.'};
 return {who:'Мария',x:LEVERS[0],y:PIVOT_Y-58,text:'E — рычаг 1',hint:'Арчи удерживает плиту. Tab — Мария; подойдите к рычагу 1 и нажмите E.'};}
 if(!s.latch){if(!s.catPlate)return {who:'Арчи',x:PLATE,y:F-74,text:'Вернитесь на плиту',hint:'Арчи: вернитесь на плиту, чтобы снова открыть второй затвор.'};
 return {who:'Мария',x:LEVERS[1],y:PIVOT_Y-58,text:'E — фиксатор',hint:'Мария: пройдите через открытый второй затвор к рычагу 2. Он зафиксирует оба прохода.'};}
 if(!s.catInBag)return {who:'Арчи',x:p.x,y:F-165,text:'R — в рюкзак',hint:'Все затворы зафиксированы. Tab — Арчи, подойдите к Марии и нажмите R.'};
 return {who:'Мария',x:EXIT,y:F-160,text:'E — выход',hint:'Оба героя вместе. Идите направо к двери и нажмите E.'};
}
function drawTaskCue(){if(s.phase!=='play'||s.hidden||p.x<SAFE||s.done)return;let q=currentTask(),a=s.active==='cat'?k:p;
 if(q.x<s.cam+60||q.x>s.cam+W-60)return;let c=q.who==='Арчи'?'#addef8':'#f5da9b';glow(q.x,q.y+38,26,q.who==='Арчи'?'#97cdec56':'#ffd78a4d',.25+.12*Math.sin(s.t*3));if(Math.abs(a.x-q.x)<330||s.active==='cat'&&q.who==='Мария')label(q.x,q.y,q.text,c);
}
function drawArchi(){let drawLegacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));if(s.phase==='return_enter'){if(s.returnInfo?.entryStage==='walk')shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,drawLegacy);return}g.save();if(!s.tunnel)g.translate(0,-54*(k.rear||0));if(s.tunnel){const t=s.tunnel.t;g.globalAlpha=t<.65?1-smooth(clamp((t-.35)/.30,0,1)):t<1.6?0:smooth(clamp((t-1.6)/.35,0,1));}shadow(k.x,k.y,11);if(!(s.phase==='play'&&bagCue.drawCat(g,k.x,k.y)))drawLegacy();g.restore()}
function cropArt(x,y,w,h,dx=x,dy=y,dw=w,dh=h){g.drawImage(art.panorama,x,y,w,h,dx,dy,dw,dh)}

function hideClip(n,u,atX,atY,scale=145/321,alpha=1){let A=hideClips[n];if(!A)return false;let f=A.frames[Math.round(clamp(u,0,1)*(A.frames.length-1))];g.save();g.globalAlpha*=alpha;g.drawImage(A.images[f.page],f.x,f.y,f.w,f.h,atX+(f.ox-A.ax)*scale,atY+(f.oy-A.ay)*scale,f.w*scale,f.h*scale);g.restore();return true}
function fixtureInfo(a){return a.kind==='cabinet'?{x:546.5,y:543,sc:1/1.30,top:260,bottom:516,l:462,r:631}:a.kind==='chest'?{x:1058,y:544,sc:1/1.35,top:381,bottom:437,l:929,r:1187}:{x:1553.5,y:545,sc:1/1.10,top:188,bottom:510,l:1423,r:1684}}
function furnitureBack(){let a=s.alcove,o=s.hideOpen||0;if(!a||o<.005)return;let f=fixtureInfo(a);hideClip(a.kind+'-open',o,f.x,f.y,f.sc);
 // Exact original fixed feet and base; motion atlas supplies door/lid/inside, not re-drawn geometry.
 if(a.kind==='chest')cropArt(f.l,437,f.r-f.l,107);else {cropArt(f.l,f.bottom,f.r-f.l,f.y-f.bottom);let y=a.kind==='wardrobe'?227:285;cropArt(f.l,f.top,f.r-f.l,y-f.top);}
}
function furnitureFront(){let a=s.alcove,o=s.hideOpen||0;if(!a||o<.005)return;let f=fixtureInfo(a);
 if(a.kind==='chest'){
   if(s.hideFront||s.hidden)cropArt(f.l,437,f.r-f.l,107);
   if(s.hidden&&o<.28){g.save();g.beginPath();g.rect(a.x+10,427,42,10);g.clip();g.drawImage(art.peek,a.x+17,422,27,24);g.restore()}
   return
 }
 if(!s.hideFront)return;
 // Draw real animated door leaf pixels in front of Maria through a conservative opening mask.
 let left=a.kind==='cabinet'?lerp(a.left+a.w/2,a.left+a.w*.47,o):lerp(a.x,a.left+a.w*.16,o);
 let right=a.kind==='cabinet'?lerp(a.left+a.w/2,a.left+a.w*.96,o):lerp(a.x,a.left+a.w*.84,o);
 g.save();g.beginPath();g.rect(f.l-100,0,Math.max(1,left-f.l+100),H);g.rect(right,0,f.r+100-right,H);g.clip();hideClip(a.kind+'-open',o,f.x,f.y,f.sc);g.restore()
}
function drawHidingMaria(){let a=s.alcove,v=s.hideVisual;if(!a||s.hidden||!v)return;
 if(v.name==='rear-walk'){g.save();g.globalAlpha*=v.alpha;if(!enemyFrame('walk_back',v.x,v.y,v.u*1.3,145))hideClip('maria-turn-in',1,v.x,v.y);g.restore();return}
 if(v.name==='side-right'||v.name==='side-left'){bridgePose(v.name==='side-right'?'walk_right':'walk_left',v.u%1,v.x,v.y);return}
 hideClip(v.name,v.u,v.x,v.y,145/321,v.alpha)
}
function drawExitDoor(){if(s.cam+W<4030)return;let o=s.done?1:s.phase==='exit'?smooth(clamp((s.phaseT-.45)/1.05,0,1)):0;hideClip('exit-door-open',o,4171,552,.846)}

function bridgePose(key,frac,atX,atY){const m=MariaBridgeMotion.meta[key],im=MariaBridgeMotion.originals[key];if(!m||!im)return false;const i=1+Math.round(clamp(frac,0,1)*(m.n-1)),r=m.rects?.[i-1]??{x:(i-1)*m.w,y:0,w:m.w,h:m.h},b=MariaBridgeMotion.frameRect(key,i,atY,145,atX);g.save();g.globalAlpha=1;g.translate(b.x+(b.flip?b.w:0),b.y);if(b.flip)g.scale(-1,1);g.drawImage(im,r.x,r.y,r.w,r.h,0,0,b.w,b.h);g.restore();return true}
function renderMaria(){if(s.alcove&&(s.hidden||s.phase==='hide'||s.phase==='unhide')){drawHidingMaria();if(s.released&&s.catVisible)drawArchi();return}if(s.phase==='exit'){if(s.phaseT<.65){bridgePose('walk_right',(s.phaseT*1.4)%1,p.x,F);return}if(s.phaseT<1.50){hideClip('maria-turn-in',clamp((s.phaseT-.65)/.55,0,1),p.x,F);return}let n='walk_back',c=enemyClips[n],i=c?Math.floor(Math.max(0,s.phaseT-1.50)*c.fps)%c.frames.length:0;g.save();g.globalAlpha*=1-clamp((s.phaseT-2.55)/.65,0,1);if(!enemyFrame(n,p.x,p.y+(p.depth||0),0,145,false,i))motion.draw(g,p.x,p.y+(p.depth||0),{exit:true,exitTime:s.phaseT});g.restore();return}if(s.phase==='release'){renderRelease(s.phaseT);return}if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE));return}
 if(p.ground)shadow(p.x,p.y+(p.depth||0),25);if(s.standAge>=0)renderStand(s.standAge);else if(s.phase.startsWith('lever_'))leverPose(s.phase.split('_')[1],s.phaseT);else if(s.returnIdleUntil>s.t&&p.mode==='idle')bagFrame(BAG_DON,bagDuration(BAG_DON));else if(!bagCue.drawMaria(g,p.x,p.y+(p.depth||0)))motion.draw(g,p.x,p.y+(p.depth||0),{alpha:s.phase==='exit'?clamp(1-s.phaseT/1.6,0,1):1,exit:s.phase==='exit',exitTime:s.phaseT,exitDir:1,empty:!s.catInBag});
 if(s.released&&s.catVisible)drawArchi();

}
function render(){let a=s.active==='cat'&&!s.phase.startsWith('return_')?k:p,target=clamp(a.x-W*.43,0,WORLD-W);s.cam=lerp(s.cam,target,.115);g.fillStyle='#121821';g.fillRect(0,0,W,H);g.save();g.translate(-s.cam,0);
 g.drawImage(art.panorama,0,0,WORLD,H);
 for(let x of [285,800,1308,2020,2380,2740,3150,3590,4030,4290])glow(x,255,90,'#eaa75c28',.18+.055*Math.sin(s.t*8+x));
 drawSkeletons();drawExitDoor();if(s.cam+W>GATES[0]-300){for(let i=0;i<3;i++)drawFixture(i);mechanismArt()}
 // The distraction is a loose iron shackles beside the chest, not a chain floating across the corridor.
 if(s.cam<SAFE){let v=clamp((s.t-(s.distractionAt??-20))/.9,0,1);g.save();g.translate(1130+Math.sin(v*Math.PI*5)*5*(1-v),F-22);g.rotate(Math.sin(v*Math.PI*6)*.12*(1-v));g.drawImage(art.cup,-30,-7,60,16);g.restore()}
 furnitureBack();if(!s.hidden)drawGuard();if(!s.done)renderMaria();furnitureFront();if(s.hidden)drawGuard();drawTaskCue();
 if(s.phase==='play'&&!s.hidden&&!s.tunnel){g.strokeStyle='#e3d3a088';g.lineWidth=1;g.beginPath();g.ellipse(a.x,a.y+3,s.active==='cat'?12:25,4,0,0,Math.PI*2);g.stroke()}
 g.restore();

 for(let i=0;i<26;i++){let x=((i*203-s.cam*.31+s.t*(i%3+2))%(W+80)+W+80)%(W+80)-40,y=110+(i*61)%345;g.fillStyle='rgba(190,201,216,'+(.06+.08*Math.sin(s.t+i))+')';g.fillRect(x,y,1.3,1.3)}
 by('hud').innerHTML='11 • Забытая темница &nbsp; <strong>'+(s.active==='cat'?'Арчи':'Мария')+'</strong> &nbsp; '+(s.checkpoint===170?'Избегайте света фонаря':'Каменные затворы');
 by('mechanism').innerHTML='<span class="'+(s.checkpoint>170?'ok':'')+'">Тюремщик '+(s.checkpoint>170?'✓':Math.round(s.guard.alert*100)+'%')+'</span><span class="'+(s.chainPulled?'ok':'')+'">Засов '+(s.chainPulled?'✓':'○')+'</span><span class="'+(s.plate?'ok':'')+'">Плита '+(s.plate?'✓':'○')+'</span><span class="'+(s.latch?'ok':'')+'">Фиксатор '+(s.latch?'✓':'○')+'</span>';
 let hint=s.phase==='catch'?'Тюремщик заметил Марию!':s.phase==='release'?'Мария открывает рюкзак…':s.phase.startsWith('return_')?'Арчи возвращается…':s.hidden?(Math.abs(s.guard.x-p.x)>265||(Math.abs(s.guard.x-p.x)>70&&(p.x-s.guard.x)*s.guard.dir<0)?'Тюремщик отвернулся: E — выйти':'Подождите, пока тюремщик пройдёт мимо.'):s.tunnel?'Арчи в потайном ходе…':s.phase.startsWith('lever_')?'Мария приводит механизм в движение…':s.until>s.t?s.msg:p.x>=SAFE?currentTask().hint:canReturn()?'R — забрать Арчи':s.active==='maria'&&p.x<SAFE&&nearAlcove()?'E — спрятаться в '+(nearAlcove().kind==='chest'?'сундуке':'шкафу'):s.active==='cat'&&Math.abs(k.x-1130)<70&&p.x<SAFE?'Q — звякнуть кандалами':p.x<SAFE?'Прячьтесь в шкафах и сундуке, когда тюремщик приближается.':s.active==='maria'&&Math.abs(p.x-FRIEND)<100?'E — поговорить со скелетом':!s.chainPulled&&p.x>GATES[0]-400&&s.catInBag?'R — выпустить Арчи: маленький ход в кладке':s.active==='cat'&&!s.chainPulled?'Пройдите в нору, затем сдвиньте нижний засов.':s.chainPulled&&!s.switchA&&!s.catInBag?'Арчи — на нажимную каменную плиту. Tab — Мария, первый рычаг.':s.switchA&&!s.latch?'Арчи удерживает плиту, Мария идёт ко второму рычагу.':s.latch&&!s.catInBag?'Tab — верните Арчи к Марии. R — рюкзак.':s.latch&&s.catInBag?'Выход справа, E у двери.':'';
 by('hint').textContent=hint;by('hint').style.display=hint&&!s.done&&s.phase!=='exit'?'block':'none';
 if(s.phase==='catch'){g.fillStyle='rgba(39,12,16,'+Math.sin(Math.PI*clamp(s.phaseT/.85,0,1))*.55+')';g.fillRect(0,0,W,H)}
 if(s.done){g.fillStyle='#17120edc';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#f9e5bd';g.font='bold 44px Georgia';g.fillText('Темница позади!',W/2,H/2-35);g.font='19px system-ui';g.fillText('Мария и Арчи освободились из ловушки противовесов.',W/2,H/2+12);g.fillStyle='#dbc59f';g.font='15px system-ui';g.fillText('E — в столовую • Esc — меню уровней  •  Тревог: '+s.failures,W/2,H/2+50);g.textAlign='left'}
}
function clearEdges(){interact=swap=jump=bagEdge=sniff=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;if(!window.ArchibaldMenu?.paused){update(dt);render()}clearEdges();CampaignFrame(tick)}
function input(key,on){let x=key.toLowerCase();if(on){if(!keys.has(x)){if(x==='e'&&s.done){CampaignGo('scene12-audio.html?from=prison');return}if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{let k=ArchibaldInput.key(e);if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();input(k,true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();
async function initialize(){
 const files={panorama:'scene11-assets/panorama-v2.webp',slab:'scene11-assets/stone-shutter.webp',bolt:'scene11-assets/stone-bolt.webp',boltActive:'scene11-assets/stone-bolt-active.webp',treadle:'scene11-assets/stone-treadle.webp',leverTip0:'scene11-assets/lever-tip-0.webp',leverTip1:'scene11-assets/lever-tip-1.webp',leverClean0:'scene11-assets/lever-clean-0.webp',leverClean1:'scene11-assets/lever-clean-1.webp',peek:'scene11-assets/maria-peek.webp',cup:'scene11-assets/metal-cup.webp',door:'scene11-assets/exit-door.webp',gaoler_idle:'scene11-assets/gaoler_idle.png',gaoler_stride:'scene11-assets/gaoler_stride.png',skeleton_friend:'scene11-assets/skeleton_friend.png',skeleton_sleep:'scene11-assets/skeleton_sleep.png'};
 await Promise.all(Object.entries(files).map(async([n,v])=>art[n]=await load(v)));
 await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));
 await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));
 await Promise.all(Object.entries(window.scene09LeverClips||{}).map(async([n,v])=>{let m=v.meta||{};leverClips[n]={im:await load(v.path),frames:v.frames,fps:m.fps||15,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));
 await Promise.all(Object.entries(window.PrisonEnemyClips||{}).map(async([n,c])=>enemyClips[n]={...c,im:await load(c.path)}));await Promise.all(Object.entries(window.PrisonHideClips||{}).map(async([n,c])=>hideClips[n]={...c,images:await Promise.all(c.pages.map(v=>load('scene11-assets/'+v)))}));
 await Promise.all([EarlyArchi.load(load),MariaTerrainMotion.load()]);s.ready=true;last=performance.now();CampaignFrame(tick)}
window.scene11Test={state:()=>({...s,p:{...p},mariaMotion:motion.info(),k:{...k},gate:[...s.gate],guard:{...s.guard},bagReady:bagReady(),canReturn:canReturn(),loadedCat:ArchiMotion.loaded(),enemyClips:Object.keys(enemyClips),constants:{F,WORLD,GUARD_L,GUARD_R,SAFE,ALCOVES,FRIEND,GATES,CHAIN,PLATE,LEVERS,EXIT,TUNNELS,GATE_W},grips:[grip(0),grip(1)]}),key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);window.PrisonAudio?.sample?.();clearEdges()}render()}};
initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});
})();
