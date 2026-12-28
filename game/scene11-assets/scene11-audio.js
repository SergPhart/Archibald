(() => {
"use strict";
const W=1287,H=724,F=570,HALF=2172,WORLD=4344,GUARD_L=340,GUARD_R=1930,SAFE=2080,FRIEND=2740,GATES=[3165,3580,4010],CHAIN=3340,PLATE=3425,LEVERS=[3520,3880],EXIT=4217;
const ALCOVES=[{x:530,left:423},{x:1058,left:949},{x:1588,left:1478}];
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
function bagBounds(x=p.x){let blocks=[];for(let i=0;i<3;i++)if(s.gate[i]<.96)blocks.push([GATES[i]-34,GATES[i]+34]);return ArchiBagReturn.floorBounds(x,45,WORLD-55,blocks)}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&!s.hidden&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function canReturn(){const b=bagBounds();return bagReady()&&s.phase==='play'&&!s.hidden&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!['jump','paw','sniff','edge_refuse','crawl','crawl_hold'].includes(k.mode)}
function startReturn(){bagCue.clear();motion.reset();state(p,'idle');s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;phase('return_align')}
function updateReturn(dt){const opt={...catOptions(),run:false};ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;if(s.latch)s.returnAfterLatch=true;s.active='maria';s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,'idle');bagCue.clear(true);phase('play');say('Арчи снова в рюкзаке!',2)}})}
function updateBagCue(dt){if(!s.released||s.catInBag||s.phase!=='play'||s.hidden){bagCue.clear(true);return}bagCue.update(dt,{eligible:canReturn(),dist:Math.abs(k.x-p.x),active:s.active,side:ArchiBagReturn.sideOf(p,k),canReact:s.active==='cat'||['seat','seated','sit','stand','idle'].includes(k.mode)})}
function catOptions(){let min=42,max=WORLD-58;for(let i=1;i<3;i++)if(s.gate[i]<.96){if(k.x<GATES[i])max=Math.min(max,GATES[i]-35);else min=Math.max(min,GATES[i]+35)}
 return {floor:F,min,max,gate:GATES[0],gateClosed:s.gate[0]<.95,crawlNearGate:true,run:run(),refuse:false,legacyRise:catDuration('rise'),onPaw:()=>{if(Math.abs(k.x-CHAIN)<75&&!s.chainPulled){s.chainPulled=true;s.chainAt=s.t;s.targets[0]=1;emit('chain',CHAIN);say('Цепь отпустила первый противовес. Tab: Мария может пройти.',4.5)}else if(Math.abs(k.x-1130)<90&&s.guard.investigate<=0){s.guard.investigate=7;s.distractionAt=s.t;emit('chain',1130);say('Тюремщик слышит цепь! У вас несколько секунд.',3.5)}},onSniff:()=>say('Под камнем тянется запах старой железной цепи.',2.5)}}
function catStep(dt,d){let opt=catOptions();if(s.active==='cat'&&s.phase==='play'){if(sniff){if(Math.abs(k.x-1130)<28&&s.guard.investigate<=0)ArchiMotion.request(k,'paw');else ArchiMotion.request(k,'sniff')}if(jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,'jump');if(!s.chainPulled&&k.x>GATES[0]+38&&Math.abs(k.x-CHAIN)<24&&!['paw','jump','crawl','crawl_hold'].includes(k.mode))ArchiMotion.request(k,'paw')}
 ArchiMotion.update(k,dt,d,opt)}
function safeHidden(){return s.hidden||s.phase==='hide'&&s.phaseT>.45}
function nearAlcove(){return ALCOVES.find(a=>Math.abs(p.x-a.x)<110)}
function hideStart(a){s.alcove=a;s.hideFrom={x:p.x,depth:p.depth||0};s.hideTo={x:a.left+37,depth:-48};motion.reset();p.dir=-1;phase('hide');state(p,'walk')}
function hideUpdate(dt){let q=s.phase==='hide',u=smooth(clamp(s.phaseT/.8,0,1));let a=s.hideFrom,b=s.hideTo;let old=p.x;p.x=lerp(a.x,b.x,u);p.depth=lerp(a.depth,b.depth,u);motion.drive(dt,{dir:q?-1:1,run:false,crouch:false,jump:false,ground:true,x:p.x,y:p.y,vy:0});motion.finish(dt,{x:p.x,y:p.y,vy:0,ground:true,actualDx:p.x-old});
 if(u>=1){s.hidden=q;if(!q)s.alcove=null;motion.reset();state(p,'idle');phase('play');if(q)say('Мария за стеной. E — выйти из укрытия.',2.7)}}
function exitHide(){s.hideFrom={x:p.x,depth:p.depth};s.hideTo={x:s.alcove.x,depth:0};phase('unhide');state(p,'walk')}
function guardUpdate(dt){let q=s.guard;q.age+=dt;
 if(q.investigate>0){q.investigate=Math.max(0,q.investigate-dt);let target=1130;let dir=Math.sign(target-q.x);if(Math.abs(target-q.x)>15){q.dir=dir;let v=125*dt;q.x+=dir*Math.min(Math.abs(target-q.x),v);q.travel+=v}else q.pause=.4}
 else if(q.pause>0){q.pause-=dt;if(q.pause<=0)q.dir=q.x<GUARD_L+20?1:-1}
 else{let v=88*dt;q.x+=q.dir*v;q.travel+=v;if(q.x<GUARD_L||q.x>GUARD_R){q.x=clamp(q.x,GUARD_L,GUARD_R);q.pause=1.0;emit('key_jingle',q.x,.8)}}
 let d=p.x-q.x,front=d*q.dir,visible=!safeHidden()&&p.x>GUARD_L-250&&p.x<SAFE&&Math.abs(p.depth)<31&&(Math.abs(d)<48||q.investigate<=0&&(Math.abs(d)<58||front>0&&front<245));
 if(visible){let before=q.alert;q.alert=clamp(q.alert+dt*(Math.abs(d)<58?3.2:1.55),0,1);if(before<.1&&q.alert>=.1)emit('warning',q.x,.75)}else q.alert=Math.max(0,q.alert-dt*1.35);
 if(q.alert>=1&&s.phase!=='catch'){phase('catch');s.failures++;emit('capture',p.x);s.guard.alert=0;say('Тюремщик заметил Марию. Попробуйте укрыться в нишах.',3.5)}}
function resetCheckpoint(){p.x=s.checkpoint;p.y=F;p.vy=0;p.ground=true;p.depth=0;p.mode='idle';k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.still=0;s.active='maria';s.catInBag=true;s.catVisible=false;s.released=false;s.standAge=-1;s.hidden=false;s.alcove=null;s.guard={x:1150,dir:-1,age:0,travel:0,pause:0,alert:0,investigate:0};motion.reset();bagCue.clear(true);phase('play')}
const ARM_SC=.21,ARM_PX=994,ARM_PY=86,GRIP_X=100,GRIP_Y=86,PIVOT_Y=485,ANGLE_UP=Math.PI/6,ANGLE_DOWN=Math.PI/60;
function grip(which=s.leverWhich??0){let a=s.leverAngles?.[which]??ANGLE_UP,dx=(GRIP_X-ARM_PX)*ARM_SC,dy=(GRIP_Y-ARM_PY)*ARM_SC;return {x:LEVERS[which]+Math.cos(a)*dx-Math.sin(a)*dy,y:PIVOT_Y+Math.sin(a)*dx+Math.cos(a)*dy}}
s.leverAngles=[ANGLE_UP,ANGLE_UP];
function leverAsset(n){return leverClips['maria_lever_'+n+'_R']}
function leverDuration(n){let a=leverAsset(n);return a.frames.length/a.fps}
function leverFrame(n,t){let a=leverAsset(n);return {a,f:a.frames[idx(a,t,true)]}}
function gripRoot(f,a){let b=grip(),sc=145/a.referenceHeight,anch=a.anchor;return {x:b.x+(anch.x-f.grip.x)*sc,y:b.y+(anch.y-f.grip.y)*sc}}
function leverPose(n,t){let a=leverFrame(n,t),sc=145/a.a.referenceHeight,r=a.f.rect,anchor=a.a.anchor;g.drawImage(a.a.im,r.x,r.y,r.w,r.h,p.x-anchor.x*sc,p.y-anchor.y*sc,r.w*sc,r.h*sc)}
function startLever(which){s.leverWhich=which;s.leverStart={x:p.x,y:p.y};p.dir=1;p.ground=false;state(p,'jump');phase('lever_jump');s.leverContact=false}
function leverUpdate(){let n=s.phase.split('_')[1],u=s.phaseT/leverDuration(n),fr=leverFrame(n,s.phaseT),b=grip();
 if(n==='jump'){if(fr.f.contact&&fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y;if(!s.leverContact)emit('leverGrip',p.x);s.leverContact=true}else{let contact=fr.a.frames.find(x=>x.contact&&x.grip)||fr.a.frames.at(-1),q=gripRoot(contact,fr.a),v=smooth(clamp(s.phaseT/(5/fr.a.fps),0,1));p.x=lerp(s.leverStart.x,q.x,v);p.y=lerp(F,q.y,v)}if(u>=1){phase('lever_pull');emit('leverStrain',LEVERS[s.leverWhich]);}return}
 if(n==='pull'){let progress=Number.isFinite(fr.f.pullProgress)?fr.f.pullProgress:smooth(clamp(u/.74,0,1));s.leverAngles[s.leverWhich]=lerp(ANGLE_UP,ANGLE_DOWN,progress);if(fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y}else{let q=grip();p.x=q.x-17;p.y=Math.min(F,q.y+lerp(143,94,progress))}if(u>=1){if(s.leverWhich===0){s.switchA=true;s.targets[0]=0;s.targets[1]=1;say('Первая решётка опускается, вторая поднимается. Не убирайте Арчи с плиты!',4.5)}else{s.latch=true;s.targets[1]=1;s.targets[0]=1;say('Вторая решётка зафиксирована. Заберите Арчи с плиты.',4.5)}s.releaseStart={x:p.x,y:p.y};s.releaseContactRoot=null;s.leverContact=false;phase('lever_release');emit('metalStop',LEVERS[s.leverWhich]);}return}
 if(n==='release'){if(fr.f.contact&&fr.f.grip){let q=gripRoot(fr.f,fr.a);p.x=q.x;p.y=q.y;s.releaseContactRoot={x:p.x,y:p.y}}else{let st=s.releaseContactRoot||s.releaseStart,first=fr.a.frames.findIndex(x=>!x.contact)/fr.a.fps,v=smooth(clamp((s.phaseT-first)/Math.max(.15,leverDuration('release')-first-.15),0,1));p.x=lerp(st.x,st.x-18,v);p.y=lerp(st.y,F,v)}if(u>=1){p.y=F;p.ground=true;p.vy=0;state(p,'idle');phase('play');motion.reset()}}
}
function mariaStep(dt,d){if(s.standAge>=0||s.hidden)return;let previous=p.x,m=motion.drive(dt,{dir:d,run:run(),crouch:keys.has('c')||keys.has('arrowdown'),jump,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==='maria'});p.dir=m.dir;if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}
 let nx=clamp(p.x+m.dx,35,WORLD-40);for(let i=0;i<3;i++){let x=GATES[i];if(s.gate[i]<.96){if(p.x<=x-28&&nx>x-28)nx=x-28;if(p.x>=x+28&&nx<x+28)nx=x+28}}
 p.x=nx;if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;if(p.vy>=0&&p.y>=F){p.y=F;p.vy=0;p.ground=true;state(p,'idle')}}else state(p,m.mode);
 motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-previous});
 if(p.x>SAFE&&s.checkpoint===170){s.checkpoint=SAFE;emit('success',SAFE,.55);say('Тюремщик остался позади. Контрольная точка сохранена.',4)}
 if(interact&&s.active==='maria'&&p.ground){let a=nearAlcove();if(a&&p.x<SAFE){hideStart(a);return}
 if(Math.abs(p.x-FRIEND)<100){s.clue=true;s.clueAt=s.t;emit('skeleton',FRIEND);say('Скелет: «Арчи пролезет под первой решёткой. Цепь, плита, два рычага. Не снимайте кота с плиты до второго рычага!»',7);return}
 if(Math.abs(p.x-grip(0).x)<100&&!s.switchA){if(s.chainPulled&&s.catPlate&&!s.catInBag){startLever(0);return}say('Арчи должен держать напольную плиту, пока Мария потянет рычаг.',4);return}
 if(Math.abs(p.x-grip(1).x)<100&&!s.latch){if(s.switchA&&s.gate[1]>.95&&s.catPlate){startLever(1);return}say('Сначала переключите первый противовес и удерживайте плиту.',4);return}
 if(Math.abs(p.x-EXIT)<95){if(s.latch&&s.catInBag&&s.returnAfterLatch&&s.gate[2]>.96){s.exitStart=p.x;s.exitDoorCue=false;s.exitSteps=0;phase('exit')}else say('Нужно зафиксировать механизм и взять Арчи в рюкзак.',4);return}}
}
function setGates(dt){s.catPlate=s.released&&!s.catInBag&&Math.abs(k.x-PLATE)<29&&Math.abs(k.y-F)<3&&k.mode!=='jump';s.plate=s.catPlate||p.ground&&Math.abs(p.x-PLATE)<29;if(s.plate&&!s.wasPlate)emit('button',PLATE);s.wasPlate=s.plate;
 // First lever switches mechanically; the plate must be held until the second latch is fixed.
 if(s.switchA&&!s.latch){s.targets[1]=s.catPlate?1:0;s.targets[0]=s.catPlate?0:1}
 if(s.latch){s.targets[0]=1;s.targets[1]=1}
 if(s.latch&&s.catInBag&&s.returnAfterLatch)s.targets[2]=1;
 for(let i=0;i<3;i++){let target=s.targets[i],v=s.gate[i],at=GATES[i];if(v===target)continue;
 // no falling grille can crush either actor; wait until clearance.
 if(target===0&&(Math.abs(p.x-at)<42||s.catVisible&&Math.abs(k.x-at)<28))continue;
 if((v===0&&target===1)||(v===1&&target===0))emit('gateLift',at,target?1:.75);
 s.gate[i]=v<target?Math.min(target,v+dt*.75):Math.max(target,v-dt*.75);if(s.gate[i]===target)emit('metalStop',at,.85)}
}
function update(dt){if(window.ArchibaldMenu?.paused)return;s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;
 if(prevMotionPhase!==s.phase||prevActor!==s.active){if(!['hide','unhide'].includes(s.phase))motion.reset();prevMotionPhase=s.phase;prevActor=s.active}
 if(s.done)return;
 if(s.phase==='catch'){if(s.phaseT>=.85)resetCheckpoint();return}
 if(s.phase==='exit'){p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.phaseT/.8,0,1)));p.depth=-68*smooth(clamp((s.phaseT-1.10)/1.07,0,1));state(p,s.phaseT>.8?'walk':'idle');if(s.phaseT>=.68&&!s.exitDoorCue){s.exitDoorCue=true;emit('door',EXIT)}if(s.phaseT>=1.27&&s.exitSteps===0){s.exitSteps=1;emit('rearStep',EXIT)}if(s.phaseT>=1.73&&s.exitSteps===1){s.exitSteps=2;emit('rearStep',EXIT)}if(s.phaseT>2.65){s.done=true;phase('complete');emit('success',EXIT)}return}
 if(s.phase==='hide'||s.phase==='unhide'){hideUpdate(dt);if(s.released)catStep(dt,0);guardUpdate(dt);return}
 if(s.phase.startsWith('return_')){updateReturn(dt);guardUpdate(dt);setGates(dt);return}
 if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode='seated';k.age=0;k.seatNew=false;k.queued=null;k.edge=false;k.jumpStart=undefined;s.standAge=0;phase('play')}guardUpdate(dt);return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}
 if(s.phase.startsWith('lever_')){if(s.released)catStep(dt,0);leverUpdate();setGates(dt);return}
 if(bagEdge&&canReturn()){startReturn();return}
 if(bagEdge&&safeRelease()){p.dir=releaseFacing();s.catVisible=false;s.reunited=false;phase('release');return}
 if(bagEdge)say('R: подойдите друг к другу на свободном полу.',2.4);
 if(swap&&s.released&&s.standAge<0)s.active=s.active==='maria'?'cat':'maria';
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
function drawSkeletons(){let y=F-89;g.save();g.filter="brightness(.82)";g.beginPath();g.rect(HALF+104,250,235,245);g.clip();poseImage(art.skeleton_sleep,HALF+218,y,100);g.restore();
 g.save();g.filter="brightness(.84)";g.beginPath();g.rect(HALF+435,250,243,245);g.clip();if(!enemyFrame('skeleton_gesture',FRIEND,y,s.clueAt&&s.t-s.clueAt<1.6?s.t-s.clueAt:0,106,false))poseImage(art.skeleton_friend,FRIEND,y,106);g.restore();
 // Repaint real bars from background after sprites, preserving physical occlusion.
 for(let x of [127,153,190,225,255,283,309,332,470,494,527,565,597,624,651,678])g.drawImage(art.right,x-4,252,9,243,HALF+x-4,252,9,243);for(let y of [324,428]){g.drawImage(art.right,101,y-4,238,9,HALF+101,y-4,238,9);g.drawImage(art.right,438,y-4,247,9,HALF+438,y-4,247,9)}
}
function chainLine(x1,y1,x2,y2,t=0){let l=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1)-Math.PI/2;g.save();g.translate(x1,y1);g.rotate(a);g.beginPath();g.rect(-9,0,18,l);g.clip();let step=54,offset=((t%step)+step)%step;for(let y=-step+offset;y<l;y+=step)g.drawImage(art.chain,-5.5,y,11,step+2);g.restore()}
function drawFixture(i){let x=GATES[i],v=s.gate[i],h=425,a={x:x-93,y:F-h,w:233,h},b={x:x-20,y:F-316,w:111,h:316};
 // Gate is transverse, not a grille pasted against rear wall. Separate authentic sprite and near-pier occlusion.
 g.save();g.beginPath();g.moveTo(b.x-6,a.y+28);g.lineTo(b.x+b.w+13,a.y+110);g.lineTo(b.x+b.w+13,F-25);g.lineTo(b.x-6,F+4);g.closePath();g.clip();g.drawImage(i===0?art.bent:art.grate,b.x,b.y-180*v,b.w,b.h);g.restore();g.drawImage(art.arch,a.x,a.y,a.w,a.h);
 let wx=x+143,wy=95+v*150;chainLine(wx,70,wx,wy,12*v);if(art.pulley){g.save();g.translate(wx,60);g.rotate(v*4);g.drawImage(art.pulley,-18,-18,36,36);g.restore()}let w=41,h2=60;g.drawImage(art.weight,wx-w/2,wy,w,h2);
 label(x,F-440,'Решётка '+(i+1),v>.96?'#c3edb4':'#e5c6a2');}
function foregroundPier(i){let x=GATES[i],a={x:x-93,y:F-425,w:233,h:425},im=art.arch,sw=Math.min(306,im.width);g.drawImage(im,0,0,sw,im.height,a.x,a.y,a.w*sw/im.width,a.h)}
function leverDraw(i){let x=LEVERS[i],a=s.leverAngles[i];g.drawImage(art.leverBase,x-60,PIVOT_Y-31.25,art.leverBase.width*.25,art.leverBase.height*.25);g.save();g.translate(x,PIVOT_Y);g.rotate(a);g.drawImage(art.leverArm,-ARM_PX*ARM_SC,-ARM_PY*ARM_SC,art.leverArm.width*ARM_SC,art.leverArm.height*ARM_SC);g.restore();let b=grip(i);if(i===0?s.plate&&!s.switchA:s.switchA&&s.plate&&!s.latch)glow(b.x,b.y,42,'#e5bc7ba9',.7)}
function mechanismArt(){let c=CHAIN,u=clamp((s.t-(s.chainAt??-10))/.9,0,1),pull=Math.sin(Math.PI*u)*13,chainY=F-35+pull,xx=c+Math.sin(u*2*Math.PI)*5*(1-u);chainLine(c,150,xx,chainY,12*pull);g.save();g.strokeStyle='#9a8061';g.lineWidth=4;g.beginPath();g.ellipse(xx,chainY+8,7,10,0,0,Math.PI*2);g.stroke();g.restore();if(!s.chainPulled)glow(c,chainY+8,26,'#c7ad7f88',.55);g.drawImage(art.plate,PLATE-36,F-(s.plate?8:15),72,s.plate?8:15);if(s.plate)glow(PLATE,F-6,32,'#a5e5a099',.5);leverDraw(0);leverDraw(1);}
function catDepth(){return s.gate[0]<.95?-36*smooth(clamp((k.x-(GATES[0]-140))/100,0,1))*smooth(clamp(((GATES[0]+150)-k.x)/90,0,1)):0}
function drawArchi(){let drawLegacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));if(s.phase==='return_enter'){if(s.returnInfo?.entryStage==='walk')shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,drawLegacy);return}g.save();g.translate(0,catDepth());shadow(k.x,k.y,11);if(!(s.phase==='play'&&bagCue.drawCat(g,k.x,k.y)))drawLegacy();g.restore()}
function renderMaria(){if(s.phase==='exit'){let n=s.phaseT<.8?'opening_door_back':'walk_back',c=enemyClips[n],i=c?Math.min(c.frames.length-1,Math.floor(Math.max(0,s.phaseT-(n==='walk_back'?.8:0))*c.fps)):0;g.save();g.globalAlpha*=1-clamp((s.phaseT-1.45)/1.10,0,1);if(!enemyFrame(n,p.x,p.y+(p.depth||0),0,145,false,i))motion.draw(g,p.x,p.y+(p.depth||0),{exit:true,exitTime:s.phaseT});g.restore();return}if(s.phase==='release'){renderRelease(s.phaseT);return}if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE));return}
 if(p.ground)shadow(p.x,p.y+(p.depth||0),25);if(s.standAge>=0)renderStand(s.standAge);else if(s.phase.startsWith('lever_'))leverPose(s.phase.split('_')[1],s.phaseT);else if(s.returnIdleUntil>s.t&&p.mode==='idle')bagFrame(BAG_DON,bagDuration(BAG_DON));else if(!bagCue.drawMaria(g,p.x,p.y+(p.depth||0)))motion.draw(g,p.x,p.y+(p.depth||0),{alpha:s.phase==='exit'?clamp(1-s.phaseT/1.6,0,1):1,exit:s.phase==='exit',exitTime:s.phaseT,exitDir:1,empty:!s.catInBag});
 if(s.released&&s.catVisible)drawArchi();
 if(s.alcove&&Math.abs(p.depth)>5){let left=s.alcove.left;g.drawImage(art.left,left-16,150,44,380,left-16,150,44,380)}
}
function render(){let a=s.active==='cat'&&!s.phase.startsWith('return_')?k:p,target=clamp(a.x-W*.43,0,WORLD-W);s.cam=lerp(s.cam,target,.115);g.fillStyle='#121821';g.fillRect(0,0,W,H);g.save();g.translate(-s.cam,0);
 if(s.cam<HALF)g.drawImage(art.left,0,0,HALF,H);if(s.cam+W>HALF){g.drawImage(art.right,HALF,0,HALF,H);let open=s.done?1:s.phase==='exit'?smooth(clamp((s.phaseT-.68)/.7,0,1)):0;g.drawImage(art.door,HALF+1978,214,123*(1-open*.94),291)}
 // Lantern light flickers in the masonry, no baked fake enemies.
 for(let x of [360,895,1424,1950,HALF+225,HALF+564,HALF+873,HALF+1278,HALF+1663,HALF+1935])glow(x,x<HALF?245:282,100,'#eaa75c43',.31+.095*Math.sin(s.t*8+x));
 drawSkeletons();if(s.cam+W>GATES[0]-300){for(let i=0;i<3;i++)drawFixture(i);mechanismArt()}
 if(s.cam<HALF){let u=clamp((s.t-(s.distractionAt??-20))/1.2,0,1),x=1130+Math.sin(u*Math.PI*5)*9*(1-u);chainLine(1130,F-170,x,F-34,8*u);g.strokeStyle='#7e674b';g.lineWidth=3;g.beginPath();g.ellipse(x,F-26,6,9,0,0,Math.PI*2);g.stroke()}if(!s.hidden)drawGuard();if(!s.done)renderMaria();if(s.hidden)drawGuard();
 if(s.cam+W>GATES[0]-300)for(let i=0;i<3;i++)foregroundPier(i);
 if(s.phase==='play'&&!s.hidden){g.strokeStyle='#e3d3a088';g.lineWidth=1;g.beginPath();g.ellipse(a.x,a.y+3,s.active==='cat'?12:25,4,0,0,Math.PI*2);g.stroke()}
 // Near silhouette strips use real transparent props and a faster parallax; stay at floor lip.
 g.restore();g.save();g.globalAlpha=.26;let off=(s.cam*1.24)%930;for(let i=-1;i<3;i++){let x=i*930-off;if(art.web)g.drawImage(art.web,x-20,627,146,97);if(art.chain)g.drawImage(art.chain,x+250,0,35,90)}g.restore();
 for(let i=0;i<26;i++){let x=((i*203-s.cam*.31+s.t*(i%3+2))%(W+80)+W+80)%(W+80)-40,y=110+(i*61)%345;g.fillStyle='rgba(190,201,216,'+(.06+.08*Math.sin(s.t+i))+')';g.fillRect(x,y,1.3,1.3)}
 by('hud').innerHTML='11 • Забытая темница &nbsp; <strong>'+(s.active==='cat'?'Арчи':'Мария')+'</strong> &nbsp; '+(s.checkpoint===170?'Избегайте света фонаря':'Разгадайте противовесы');
 by('mechanism').innerHTML='<span class="'+(s.checkpoint>170?'ok':'')+'">Тюремщик '+(s.checkpoint>170?'✓':Math.round(s.guard.alert*100)+'%')+'</span><span class="'+(s.chainPulled?'ok':'')+'">Цепь '+(s.chainPulled?'✓':'○')+'</span><span class="'+(s.plate?'ok':'')+'">Плита '+(s.plate?'✓':'○')+'</span><span class="'+(s.latch?'ok':'')+'">Фиксатор '+(s.latch?'✓':'○')+'</span>';
 let hint=s.phase==='catch'?'Тюремщик заметил вас!':s.phase==='release'?'Мария открывает рюкзак...':s.phase.startsWith('return_')?'Арчи возвращается...':s.hidden?'E — выйти из ниши':s.phase.startsWith('lever_')?'Мария переключает противовес...':s.until>s.t?s.msg:canReturn()?'R — вернуть Арчи':s.active==='maria'&&p.x<SAFE&&nearAlcove()?'E — спрятаться за каменной стеной':s.active==='cat'&&Math.abs(k.x-1130)<70&&p.x<SAFE?'Q — Арчи погремит цепью.':p.x<SAFE?'Следите за тюремщиком: спрячьтесь в нише, пока фонарь проходит мимо.':s.active==='maria'&&Math.abs(p.x-FRIEND)<100?'E — поговорить со скелетом':!s.chainPulled&&p.x>GATES[0]-180&&s.catInBag?'R — выпустите Арчи к лазу под решёткой':s.active==='cat'&&!s.chainPulled&&k.x>GATES[0]?'Подойдите к цепи — Арчи потянет её лапой.':s.chainPulled&&!s.switchA&&!s.catInBag?'Арчи на плите, Мария у первого рычага. Tab — смена.':s.switchA&&!s.latch?'Дойдите Марией до второго рычага, удерживая плиту Арчи.':s.latch&&!s.catInBag?'Tab — верните Арчи к Марии. R — рюкзак.':s.latch&&s.catInBag?'Выход справа, E у двери.':'';
 by('hint').textContent=hint;by('hint').style.display=hint&&!s.done&&s.phase!=='exit'?'block':'none';
 if(s.phase==='catch'){g.fillStyle='rgba(39,12,16,'+Math.sin(Math.PI*clamp(s.phaseT/.85,0,1))*.55+')';g.fillRect(0,0,W,H)}
 if(s.done){g.fillStyle='#17120edc';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#f9e5bd';g.font='bold 44px Georgia';g.fillText('Темница позади!',W/2,H/2-35);g.font='19px system-ui';g.fillText('Мария и Арчи освободились из ловушки противовесов.',W/2,H/2+12);g.fillStyle='#dbc59f';g.font='15px system-ui';g.fillText('Esc — меню уровней  •  Тревог: '+s.failures,W/2,H/2+50);g.textAlign='left'}
}
function clearEdges(){interact=swap=jump=bagEdge=sniff=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;if(!window.ArchibaldMenu?.paused){update(dt);render()}clearEdges();requestAnimationFrame(tick)}
function input(key,on){let x=key.toLowerCase();if(on){if(!keys.has(x)){if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{let k=ArchibaldInput.key(e);if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();input(k,true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();
async function initialize(){
 const files={left:'scene11-assets/left.webp',right:'scene11-assets/right.webp',door:'scene11-assets/exit-door.webp',gaoler_idle:'scene11-assets/gaoler_idle.png',gaoler_stride:'scene11-assets/gaoler_stride.png',skeleton_friend:'scene11-assets/skeleton_friend.png',skeleton_sleep:'scene11-assets/skeleton_sleep.png',arch:'scene05-assets/scene05-transverse-arch.png',bent:'scene05-assets/scene05-bent-portcullis.png',grate:'generated/props/iron_portcullis.png',weight:'generated/props/pendulum_weight.png',plate:'generated/props/pressure_switch.png',leverBase:'scene09-assets/lever-base.png',leverArm:'scene09-assets/lever-arm.png',web:'scene06-v2-art/foreground-web-corner.png',chain:'scene06-v2-art/foreground-chain.png',pulley:'scene09-assets/wheel-disc.png'};
 await Promise.all(Object.entries(files).map(async([n,v])=>art[n]=await load(v)));
 await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));
 await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));
 await Promise.all(Object.entries(window.scene09LeverClips||{}).map(async([n,v])=>{let m=v.meta||{};leverClips[n]={im:await load(v.path),frames:v.frames,fps:m.fps||15,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));
 await Promise.all(Object.entries(window.PrisonEnemyClips||{}).map(async([n,c])=>enemyClips[n]={...c,im:await load(c.path)}));
 await Promise.all([EarlyArchi.load(load),MariaTerrainMotion.load()]);s.ready=true;last=performance.now();requestAnimationFrame(tick)}
window.scene11Test={state:()=>({...s,p:{...p},mariaMotion:motion.info(),k:{...k},gate:[...s.gate],guard:{...s.guard},bagReady:bagReady(),canReturn:canReturn(),loadedCat:ArchiMotion.loaded(),enemyClips:Object.keys(enemyClips),constants:{F,WORLD,GUARD_L,GUARD_R,SAFE,ALCOVES,FRIEND,GATES,CHAIN,PLATE,LEVERS,EXIT},grips:[grip(0),grip(1)]}),key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);window.PrisonAudio?.sample?.();clearEdges()}render()}};
initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});
})();



