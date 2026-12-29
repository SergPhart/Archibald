window.KitchenClips={'stir': 31, 'taste': 26, 'sneeze': 31};
(()=>{'use strict';
const W=1287,H=724,F=599,WORLD=4261,ENTRY=105,EXIT=4123,PREP=2010,CHEF=3428,POT=3340,JAR=3306;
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

function bagBounds(x=p.x){return ArchiBagReturn.floorBounds(x,45,WORLD-55,[])}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&!s.hidden&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function canReturn(){const b=bagBounds();return bagReady()&&s.phase==='play'&&!s.hidden&&s.catSurface==='floor'&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!['jump','paw','sniff','edge_refuse','crawl','crawl_hold'].includes(k.mode)}
function startReturn(){bagCue.clear();motion.reset();state(p,'idle');s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;phase('return_align')}
function updateReturn(dt){const opt={...catOptions(),run:false};ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;if(s.seasoned)s.returnAfterLatch=true;s.active='maria';s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode='seated';k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,'idle');bagCue.clear(true);phase('play');say('Арчи снова в рюкзаке!',2)}})}
function updateBagCue(dt){if(!s.released||s.catInBag||s.phase!=='play'||s.hidden){bagCue.clear(true);return}bagCue.update(dt,{eligible:canReturn(),dist:Math.abs(k.x-p.x),active:s.active,side:ArchiBagReturn.sideOf(p,k),canReact:s.active==='cat'||['seat','seated','sit','stand','idle'].includes(k.mode)})}


Object.assign(s,{checkpoint:ENTRY,catSurface:'floor',catHop:null,catSpawn:'floor',catSpawnX:2130,jarAt:null,seasoned:false,finishAt:null,seenChef:false,seenPrep:false,covered:false,lidAt:null,scaldAt:null,cause:'',respawn:'',lessonAt:0,ratHits:0,sneezeAt:null,lightCrossed:false,steamCrossed:false,lastHiss:-9999});
const PLAT=[
 {id:'stool',l:2152,r:2245,y:551,kind:'stool',artTop:544,h:57},
 {id:'bench1',l:2259,r:2604,y:461,kind:'inset'},
 {id:'spice1',l:2655,r:2810,y:404,kind:'shelf'},
 {id:'spice2',l:2854,r:2998,y:355,kind:'shelf'},
 {id:'spice3',l:3048,r:3190,y:317,kind:'shelf'},
 {id:'spice4',l:3217,r:3328,y:298,kind:'shelf'}
];
const platform=id=>PLAT.find(z=>z.id===id);
const LAMPS=[{x:608,y:440,r:164,feather:118,shape:'radial'},{x:1498,y:442,r:164,feather:118,shape:'radial'}];
const sxB=x=>(1501+x-24)*724/512;
const SOUS_L=560,SOUS_R=1542,SCALD=1829,STOP=3273, potX=POT;
const at=(x,center,rad)=>Math.abs(x-center)<=rad;
const pulse=(t,period)=>((t%period)+period)%period;
function ghostX(t){let l=SOUS_R-SOUS_L,v=99,u=pulse(t*v+560,2*l);return SOUS_L+(u<l?u:2*l-u)}
function ghostDir(t){return ghostX(t+.02)>ghostX(t)?1:-1}
function safeInLight(x,y=F-64){return GhostLightMask.opacityAt(x,LAMPS,y)<.055}
function steamState(t){if(s.covered)return {warn:0,jet:0,u:0};let u=pulse(t+.7,5.8);return {warn:u<1.10?u/1.10:0,jet:u>=1.10&&u<3.12?Math.min(1,(u-1.10)/.32,(3.12-u)/.48):0,u}}
function rats(t){let arr=[{l:2318,r:2556,y:461,speed:91,off:0},{l:3053,r:3165,y:317,speed:60,off:61}];return arr.map((z,i)=>{let len=z.r-z.l,ph=pulse(t*z.speed+z.off,2*len),d=ph<len?1:-1;return {...z,id:i,x:z.l+(d>0?ph:2*len-ph),dir:d}})}
function markFailure(cause,who){if(s.phase!=='play')return;s.failures++;s.cause=cause;s.respawn=who;phase('caught');emit(who==='cat'?'rat':'capture',who==='cat'?k.x:p.x);if(who==='cat')s.ratHits++;keys.clear();s.catHop=null}
function resetKitten(x,y,mode='stand'){Object.assign(k,{x,y,mode,dir:1,age:0,still:0,queued:null,edge:false,departure:null,contact:false,jumpStart:undefined,jumpEnd:undefined,jumpDir:1});s.catHop=null}
function recover(){if(s.respawn==='cat'){let z=platform(s.catSpawn);resetKitten(s.catSpawnX,z?z.y:F);s.catSurface=z?z.id:'floor';s.active='cat';s.ratGrace=s.t+1.35;phase('play');say('Крыса всполошилась! Перепрыгни её, пока она бежит навстречу.',3);return}
 p.x=s.checkpoint;p.y=F;p.vy=0;p.ground=true;p.mode='idle';p.dir=1;s.active='maria';s.catInBag=true;s.released=s.catVisible=false;s.standAge=-1;s.catSurface='floor';resetKitten(p.x,F,'seated');motion.reset();bagCue.clear(true);phase('play');say(s.seasoned?'Шеф ещё чихает. Забери Арчи и иди к выходу.':'В янтарном круге безопасно. Следи за поварёнком и паром.',3)}
function catOptions(){let z=platform(s.catSurface);return {floor:z?.y??F,min:40,max:WORLD-46,gate:-1000,gateClosed:false,run:run(),refuse:false,legacyRise:catDuration('rise'),onPaw:()=>{if(s.catSurface==='spice4'&&Math.abs(k.x-JAR)<50&&s.jarAt===null){s.jarAt=s.t;s.seenChef=true;emit('spice',JAR);say('Щепотка чих-травы летит в суп…',2.4)}},onSniff:()=>say('Арчи учуял чих-траву. Зелёная банка на верхней полке.',3.5)}}
function air(kDir,walkOff=false){let z=platform(s.catSurface),dir=kDir||0,runJump=!!dir&&run();s.catHop={t:0,vx:dir*(runJump?311:201),vy:walkOff?55:-430,dir:dir||k.dir,elapsed:0,src:s.catSurface,kind:dir?(runJump?'jumpRun':'jumpWalk'):'jumpVertical'};k.dir=dir||k.dir;k.jumpDir=k.dir;k.jumpKind=s.catHop.kind;k.age=0;k.mode='jump';k.queued=null;k.departure=null;k.edge=false;emit('cat_jump',k.x,.3)}
function catLand(z){s.catSurface=z?.id||'floor';k.y=z?.y??F;s.catHop=null;k.mode='stand';k.age=0;k.still=0;k.edge=false;k.queued=null;emit('cat_land',k.x,.5);if(z&&(z.id==='spice1'||z.id==='spice3')){s.catSpawn=z.id;s.catSpawnX=z.id==='spice3'?3175:z.l+12}}
function catStep(dt,d){let h=s.catHop,active=s.active==='cat'&&s.phase==='play';if(!h&&active&&jump){air(d);h=s.catHop}
 if(h){let oldY=k.y,oldX=k.x;h.t+=dt;if(d){h.vx=lerp(h.vx,d*(run()?311:201),Math.min(1,dt*5.2));}else{h.vx=lerp(h.vx,0,Math.min(1,12*dt))}h.vy+=830*dt;k.y+=h.vy*dt;k.x=clamp(k.x+h.vx*dt,40,WORLD-40);k.dir=h.dir;k.jumpDir=h.dir;k.jumpKind=h.kind;let j=ArchiMotion.jumpSpec(h.kind),u=clamp(h.t/1.05,0,1);k.jumpFrame=Math.round(lerp(j.takeoff,j.land,u));if(h.vy>0){for(let z of [...PLAT].sort((a,b)=>a.y-b.y)){if(oldY<=z.y+1&&k.y>=z.y){let ux=clamp((z.y-oldY)/(k.y-oldY||1),0,1),x=lerp(oldX,k.x,ux);if(x>=z.l-2&&x<=z.r+2){catLand(z);break}}}if(s.catHop&&k.y>=F)catLand(null)}}
 else {let z=platform(s.catSurface);if(active&&(sniff||interact)){if(z?.id==='spice4'&&at(k.x,JAR,50)&&s.jarAt===null)ArchiMotion.request(k,'paw');else ArchiMotion.request(k,'sniff')}
  ArchiMotion.update(k,dt,d,catOptions());if(z&&(k.x<z.l-4||k.x>z.r+4))air(d,true);}
 if(s.seasoned||s.t<(s.ratGrace||0)||s.phase!=='play')return;
 for(let r of rats(s.t)){if(Math.abs(k.x-r.x)<22&&k.y<=r.y+10&&k.y>=r.y-16){markFailure('Крыса заметила Арчи!','cat');break}}
}
function mariaStep(dt,d){if(s.standAge>=0)return;let old=p.x,m=motion.drive(dt,{dir:d,run:run(),crouch:keys.has('arrowdown')||keys.has('c'),jump:s.active==='maria'&&jump,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==='maria'});p.dir=m.dir;if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}p.x=clamp(p.x+m.dx,40,WORLD-46);
 if(!s.seasoned&&p.x>STOP){p.x=STOP;if(!s.seenChef){s.seenChef=true;say('Шеф не выпускает гостей через кухню. Что если изменить вкус супа?',4.5)}}
 if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;if(p.vy>=0&&p.y>=F){p.y=F;p.vy=0;p.ground=true;state(p,'idle')}}else state(p,m.mode);
 motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-old});
 if(s.active==='maria'&&interact&&p.ground){if(!s.covered&&at(p.x,SCALD-78,54)){if(steamState(s.t).jet>.14){say('Подожди, пока клапан выдохнется.',1.8)}else{s.covered=true;s.lidAt=s.t;emit('lid',SCALD);say('Клапан прикрыт. Пар больше не преграждает проход.',3)}}
 if(at(p.x,EXIT,83)){if(s.seasoned&&s.catInBag&&s.returnAfterLatch){s.exitStart=p.x;phase('exit');emit('door',EXIT)}else say('Шеф должен отвлечься, а Арчи вернуться в рюкзак.',3)}}
 let gx=ghostX(s.t);if(!s.seasoned&&Math.abs(p.x-gx)<48&&!safeInLight(p.x)&&GhostLightMask.opacityAt(p.x,LAMPS,p.y-75)>.49&&Math.abs(p.y-(F-3))<95){markFailure('Поварёнок преградил дорогу. Укройся в круге огня.','maria');return}
 if(!s.covered&&at(p.x,SCALD+10,45)&&steamState(s.t).jet>.47){markFailure('Горячий пар! У клапана можно подождать или прикрыть его.','maria');return}
 if(p.x>1648&&!s.lightCrossed){s.lightCrossed=true;s.checkpoint=1648;emit('success',p.x,.5)}
 if(p.x>1960&&!s.seenPrep){s.checkpoint=1975;s.seenPrep=true;say('На верхней полке чих-трава. Арчи легче повара: выпусти его у табурета.',5)}
}
function update(dt){if(window.ArchibaldMenu?.paused||s.done)return;s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;
 if(s.jarAt!==null&&!s.seasoned){let age=s.t-s.jarAt;if(age>.72&&!s.splashed){s.splashed=true;emit('splash',POT)}if(age>3.1&&s.sneezeAt===null){s.sneezeAt=s.t;emit('sneeze',CHEF);say('Апчхи! Путь свободен. Вернись к Марии и убери Арчи в рюкзак.',5)}if(age>4.45){s.seasoned=true;emit('success',CHEF)}}
 if(s.phase==='caught'){if(s.phaseT>1.0)recover();return}
 if(s.phase==='exit'){p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.phaseT/.8,0,1)));if(s.phaseT>2.2){s.done=true;phase('complete')}return}
 if(s.phase.startsWith('return_')){updateReturn(dt);return}
 if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;resetKitten(p.x+p.dir*(818-576)*SOURCE,F,'seated');k.dir=p.dir;k.seatNew=false;s.catSurface='floor';s.standAge=0;s.catSpawn='floor';s.catSpawnX=k.x;phase('play')}return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}
 if(bagEdge&&canReturn()){startReturn();return}
 if(bagEdge&&safeRelease()){let facing=releaseFacing();motion.reset();state(p,'idle');p.dir=facing;s.catVisible=false;s.reunited=false;phase('release');return}
 if(swap&&s.released&&s.standAge<0)s.active=s.active==='cat'?'maria':'cat';
 let d=movement();if(s.active==='cat'){catStep(dt,d);if(s.phase==='play')mariaStep(dt,0)}else{if(s.released)catStep(dt,0);if(s.phase==='play')mariaStep(dt,d)}
 if(s.catInBag){k.x=p.x;k.y=F}updateBagCue(dt);
 let v=steamState(s.t);if(v.jet>.12&&s.t-s.lastHiss>4){s.lastHiss=s.t;emit('steam',SCALD,.6)}
}


function shadow(x,y,r,alpha=.27){g.save();let grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba(7,4,9,'+alpha+')');grad.addColorStop(1,'rgba(7,4,9,0)');g.translate(x,y+1);g.scale(r,Math.max(3,r*.17));g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()}
const inView=(x,margin=220)=>x>=s.cam-margin&&x<=s.cam+W+margin;
function fit(name,cx,bottom,w,h,flip=false,alpha=1){let im=prop[name];if(!im||!inView(cx,Math.max(260,w)))return;g.save();g.globalAlpha*=alpha;g.translate(cx,bottom);if(flip)g.scale(-1,1);g.drawImage(im,-w/2,-h,w,h);g.restore()}
function gl(ctx,x,y,r,color){ctx.save();ctx.globalCompositeOperation='screen';let v=ctx.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,color);v.addColorStop(.43,color.slice(0,7)+'1a');v.addColorStop(1,'#00000000');ctx.fillStyle=v;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()}
function makeCloud(){let c=document.createElement('canvas'),z=c.getContext('2d');c.width=c.height=128;let seed=337429;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);for(let i=0;i<96;i++){let a=rand()*Math.PI*2,d=Math.pow(rand(),.67)*42,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=8+rand()*19;let gr=z.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(249,231,207,.14)');gr.addColorStop(.45,'rgba(236,224,208,.072)');gr.addColorStop(1,'rgba(223,219,207,0)');z.fillStyle=gr;z.fillRect(x-r,y-r,r*2,r*2)}return c}const cloud=makeCloud();
function vapor(x,y,t,n=10,size=55,reach=85,side=0,strength=.62){if(!inView(x)||strength<=0)return;g.save();for(let i=0;i<n;i++){let u=pulse(t*(.36+(i%3)*.035)+i/n,1),rad=size*(.35+u*.88),dx=(Math.sin(u*5.7+i*2.7)*.15+side*u)*size;g.globalAlpha=strength*Math.sin(Math.PI*u)*(.4+.5*(i%3)/2);g.drawImage(cloud,x+dx-rad/2,y-u*reach-rad/2,rad,rad)}g.restore()}
function drawSous(){let x=ghostX(s.t),dir=ghostDir(s.t),c=s.seasoned?.14:1;if(!inView(x)||c<=.001)return;let u=pulse(s.t,2.1)/2.1,y=F-3+Math.sin(u*2*Math.PI)*4,h=154,w=96,frame=[0,1,2,3][Math.floor(u*4)],im=prop['sous'+frame];if(!im)return;let bounds={x:x-w*.63,y:y-h-5,w:w*1.26,h:h+10};GhostLightMask.draw(g,{...bounds,zones:LAMPS,alpha:.91*c,scale:1.6,render:(ctx,cw,ch)=>{ctx.save();ctx.translate(cw/2,ch-5);if(dir<0)ctx.scale(-1,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore()}})}
function ghostChef(){if(!inView(CHEF))return;let elapsed=s.jarAt===null?null:s.t-s.jarAt,sec=0,mode='stir',manual=1,fade=1,forcedHeight=.0;
 if(elapsed===null){let cycle=pulse(s.t+1.6,8.4);if(cycle>4.8){mode='taste';sec=Math.min(cycle-4.8,8.4-cycle);manual=3}else{sec=s.t}}
 else if(elapsed<1.10){sec=s.t}
 else if(elapsed<2.64){mode='taste';sec=elapsed-1.10;manual=3}
 else if(elapsed<4.2){mode='sneeze';sec=elapsed-2.64;manual=sec<.52?4:5}
 else{mode='sneeze';sec=2;manual=5;fade=1-smooth(clamp((elapsed-4.2)/1.1,0,1))}
 let h=215,w=h,y=F-12+Math.sin(s.t*2.5)*2.1,x=CHEF+(elapsed!==null&&elapsed>3.1?Math.sin(clamp((elapsed-3.1)/1.5,0,1)*Math.PI)*12:0),im=prop['chef-'+mode];
 if(fade>0){g.save();g.globalAlpha=.95*fade;let a,b;if(im){let count=window.KitchenClips[mode];let i=mode==='stir'?Math.floor(sec*15)%count:Math.min(count-1,Math.floor(sec*15));a=(i%6)*256;b=Math.floor(i/6)*256;g.drawImage(im,a,b,256,256,x-w*266/512,y-h*469/512,w,h)}else{im=prop['chef'+manual];if(im)g.drawImage(im,x-w*266/512,y-h*469/512,w,h)}g.restore()}
 if(elapsed!==null&&elapsed>3.1&&elapsed<6.4){let z=elapsed-3.1;vapor(x-40,y-144,z*2.1,20,115,45,-1.7,(1-smooth(clamp((z-1.4)/1.9,0,1)))*.97)}
}
function drawPot(x,y,w,h,small=false){if(!inView(x))return;shadow(x,y,w*.55,.40);fit('pot',x,y,w,h);if(small&&s.covered){g.save();let u=smooth(clamp((s.t-s.lidAt)/.48,0,1));g.translate(x,y-h*.85-(1-u)*30);g.rotate((1-u)*.3);let c=g.createLinearGradient(0,-8,0,6);c.addColorStop(0,'#70513b');c.addColorStop(.4,'#bc8c5c');c.addColorStop(.65,'#805030');c.addColorStop(1,'#513222');g.fillStyle=c;g.beginPath();g.ellipse(0,0,w*.35,h*.075,0,0,7);g.fill();g.fillStyle='#504234';g.beginPath();g.ellipse(0,-5,5,3,0,0,7);g.fill();g.restore()}}
function drawSpice(){let age=s.jarAt===null?-1:s.t-s.jarAt;if(age>.82)return;let u=age<0?0:clamp(age/.82,0,1),x=lerp(JAR,POT,u),y=lerp(298,535,u*u)-Math.sin(Math.PI*u)*25,im=prop.jar;if(!im||!inView(x))return;g.save();g.translate(x,y-13);g.rotate(u*2.9);g.drawImage(im,-14,-20,28,40);g.restore();
 if(age<0){for(let i=0;i<4;i++){let a=s.t*1.2+i*1.7;gl(g,x+Math.sin(a)*19,y-22+Math.cos(a)*13,3.8,'#eed88e91')}}}
function exitDoor(){if(s.phase!=='exit'||!inView(EXIT))return;let u=smooth(clamp(s.phaseT/.82,0,1));let x=4075,y=334,w=96,h=243;g.save();let path=new Path2D();path.moveTo(x,y+h);path.lineTo(x,y+53);path.bezierCurveTo(x,y+29,x+18,y+9,x+47,y);path.bezierCurveTo(x+76,y+8,x+w,y+32,x+w,y+54);path.lineTo(x+w,y+h);path.closePath();g.clip(path);let c=g.createLinearGradient(x,y,x+w,y+h);c.addColorStop(0,'#1a1516');c.addColorStop(.7,'#241b19');c.addColorStop(1,'#413024');g.fillStyle=c;g.fillRect(x,y,w,h);g.drawImage(prop.beyond,x,y,w,h);let dw=w*(1-u*.94);g.drawImage(prop.pan,x,y,w,h,x,y,dw,h);g.fillStyle='rgba(16,12,10,'+(u*.32)+')';g.fillRect(x,y,dw,h);g.restore()}
function rails(){if(!inView(3250))return;for(let x of [3226,3319]){let top=250,bottom=298;g.save();g.fillStyle='#372d25';g.fillRect(x-1.6,top,3,bottom-top);g.fillStyle='#877155';g.fillRect(x,top,1,bottom-top);g.fillStyle='#2e2925';for(let y of [top+2,bottom-4]){g.beginPath();g.arc(x,y,2.4,0,2*Math.PI);g.fill()}g.restore()}}
function propsBack(){for(let z of PLAT){let mid=(z.l+z.r)/2;if(!inView(mid))continue;if(z.kind==='shelf'){let w=z.r-z.l+8,h=w*.405;g.save();g.shadowColor='#160b07aa';g.shadowBlur=3;g.shadowOffsetX=1;g.shadowOffsetY=3;fit('shelf',mid,z.y+h-6,w,h);g.restore()}else if(z.kind==='stool'){shadow(mid,F,51);fit('stool',mid,F,97,F-z.y+5)}}}
function drawRats(){for(let r of rats(s.t)){if(!inView(r.x))continue;let i=Math.floor((s.t*13+r.id*1.7))%4;shadow(r.x,r.y,16,.22);fit('rat'+i,r.x,r.y,53,21,r.dir<0,s.seasoned?.65:1)}}
function drawArchi(){let fallback=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));if(s.phase==='return_enter'){ArchiBagReturn.drawEntry(g,k,s.returnInfo,fallback);return}if(!s.catHop)shadow(k.x,k.y,13);if(!(s.phase==='play'&&!s.catHop&&bagCue.drawCat(g,k.x,k.y)))fallback()}
function renderMaria(){if(s.phase==='release'){renderRelease(s.phaseT);return}if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE));return}
 if(p.ground)shadow(p.x,p.y,25);g.save();if(s.phase==='exit')g.globalAlpha*=1-smooth(clamp((s.phaseT-.75)/1.3,0,1));
 if(s.standAge>=0)renderStand(s.standAge);else if(s.returnIdleUntil>s.t&&p.mode==='idle')bagFrame(BAG_DON,bagDuration(BAG_DON));else if(!bagCue.drawMaria(g,p.x,p.y))motion.draw(g,p.x,p.y,{empty:!s.catInBag,exit:s.phase==='exit',exitTime:s.phaseT});g.restore();if(s.released&&s.catVisible)drawArchi()}
function hint(){if(s.phase==='caught')return s.cause;if(s.phase==='release')return 'Мария расстёгивает рюкзак…';if(s.phase.startsWith('return_'))return 'Арчи забирается в рюкзак…';if(s.until>s.t)return s.msg;if(s.active==='cat'){if(s.jarAt!==null&&!s.seasoned)return 'Посмотрим, понравится ли шефу новый рецепт…';if(s.seasoned)return canReturn()?'R · посадить Арчи в рюкзак':'Спускайся к Марии. Tab · сменить героя';if(s.catSurface==='spice4'&&at(k.x,JAR,50))return 'Q или E · столкнуть баночку в суп';if(k.x<2140)return 'Арчи нужен табурет за первой печью: с него можно попасть на стол.';return 'Shift + → + Space · прыжок с разбега. Берегись крыс!'}
 if(s.seasoned)return s.catInBag?'Выход справа: E у двери.':canReturn()?'R · забрать Арчи':'Позови Арчи обратно к Марии: Tab.';if(!s.covered&&at(p.x,SCALD-78,54))return 'E · накрыть кипящий котёл между выбросами пара';if(p.x<1640)return 'Светильники растворяют призрака. Дождись, пока он войдёт в свет.';if(p.x<1950&&!s.covered)return 'Крышка дрожит перед выбросом. Пережди пар или накрой котёл.';return s.catInBag?'У табурета выпусти Арчи (R). Чих-трава хранится над супом.':'Tab · передать управление Арчи'}
function render(){let a=s.active==='cat'&&!s.phase.startsWith('return_')?k:p,target=clamp(a.x-W*.43,0,WORLD-W);if(s.jarAt!==null&&s.t-s.jarAt<4.7)target=clamp(lerp(k.x,CHEF,.48)-W*.47,0,WORLD-W);s.cam=lerp(s.cam,target,.115);g.clearRect(0,0,W,H);g.save();g.translate(-s.cam,0);g.drawImage(prop.pan,0,0,WORLD,H);
 for(let [x,y,r] of [[610,406,78],[1497,407,83],[1750,512,100],[2620,428,66],[3335,497,86],[4040,427,61]])if(inView(x)){gl(g,x,y,r,'#eaa455'+(Math.round(23+6*Math.sin(s.t*7+x))).toString(16).padStart(2,'0'))}
 exitDoor();rails();propsBack();drawSous();ghostChef();drawPot(SCALD,F-5,91,73,true);drawPot(POT,F-6,146,116);drawSpice();drawRats();if(!s.done)renderMaria();
 let st=steamState(s.t);if(!s.covered)vapor(SCALD,F-67,s.t,15,st.jet>.01?83:27,st.jet>.01?130:38,.72,st.jet>.01?.91*st.jet:.23+st.warn*.35);vapor(POT,F-103,s.t,12,53,90,-.33,.6);
 if(s.jarAt!==null&&s.t-s.jarAt>.72&&s.t-s.jarAt<1.5){let t=(s.t-s.jarAt-.72);for(let i=0;i<9;i++){let dx=(i-4)*12*t,dy=-112*t+220*t*t;gl(g,POT+dx,F-105+dy,4.5,'#cbd57b99')}}
 g.restore();
 let actor=s.active==='cat'?'Арчи':'Мария';by('hud').innerHTML='13 · Медная кухня &nbsp; <strong>'+actor+'</strong>';by('mechanism').innerHTML='<span class="'+(s.lightCrossed?'ok':'')+'">Поварёнок</span><span class="'+(s.covered?'ok':'')+'">Кипящий котёл</span><span class="'+(s.seasoned?'ok':'')+'">Чих-трава</span>';
 let msg=hint();by('hint').textContent=msg;by('hint').style.display=msg&&!s.done&&s.phase!=='exit'?'block':'none';
 if(s.phase==='caught'){g.fillStyle='rgba(62,23,21,'+.3*Math.sin(Math.PI*clamp(s.phaseT/1,0,1))+')';g.fillRect(0,0,W,H)}
 if(s.done){g.fillStyle='#17120ee8';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#f9e5bd';g.font='bold 44px Georgia';g.fillText('Ужин подан!',W/2,H/2-29);g.font='21px Georgia';g.fillText('Мария и Арчи ускользнули через служебную дверь.',W/2,H/2+18);g.font='15px system-ui';g.fillStyle='#d9bb8c';g.fillText('E · дальше   ·   Esc · меню уровней',W/2,H/2+58);g.textAlign='left'}}
function clearEdges(){interact=swap=jump=bagEdge=sniff=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;if(!window.ArchibaldMenu?.paused){update(dt);render()}clearEdges();CampaignFrame(tick)}
function input(key,on){let x=key.toLowerCase();if(on){if(!keys.has(x)){if(x==='e'&&s.done){CampaignGo('scene14-audio.html?from=kitchen');return}if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{let k=ArchibaldInput.key(e);if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();input(k,true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();
async function initialize(){let a='scene13-assets/';prop.pan=await load(a+'kitchen-panorama.webp');prop.beyond=await load(a+'beyond-door.webp');let names=['pot','shelf','jar','stool',...((window.KitchenClips?.stir&&window.KitchenClips?.taste&&window.KitchenClips?.sneeze)?[]:Array.from({length:6},(_,i)=>'chef'+i)),...Array.from({length:4},(_,i)=>'sous'+i),...Array.from({length:4},(_,i)=>'rat'+i)];for(let n of ['stir','taste','sneeze']){if(window.KitchenClips?.[n])names.push('chef-'+n)}
 await Promise.all(names.map(async n=>prop[n]=await load(a+n+'.webp')));await Promise.all(Object.entries(window.scene05Cat||{}).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));await Promise.all([EarlyArchi.load(load),MariaTerrainMotion.load(),ArchiMotion.load(load),ArchiBagReturn.load(load)]);p.x=k.x=ENTRY;s.ready=true;last=performance.now();if(CampaignMemory.isActive())render();CampaignFrame(tick)}
window.scene13Test={state:()=>({...s,events:[...s.events],p:{...p},k:{...k},mariaMotion:motion.info(),canReturn:canReturn(),platforms:PLAT,rats:rats(s.t),steam:steamState(s.t),ghostX:ghostX(s.t),ghostDir:ghostDir(s.t),ghostAlpha:GhostLightMask.opacityAt(p.x,LAMPS,p.y-75),constants:{F,WORLD,ENTRY,EXIT,SCALD,POT,JAR,CHEF,PREP},ready:s.ready}),key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);clearEdges()}render()}};
initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});


})();
