(()=>{'use strict';
const W=1287,H=724, WORLD=5322,WH=1050,U=450,F=950, RAISED=300,DECK_L=70,DECK_R=1660, SHAFT_L=4763,SHAFT_R=4885,ROPE=4824,ROPE_TOP=146,ROPE_END=635,PLATE=1405,GATE=1585,EXIT=5137,HEIGHT=145,BEAM_L=2835,BEAM_R=3075,BEAM_Y=190;
const cv=document.querySelector('#cv'),g=cv.getContext('2d'),by=id=>document.getElementById(id),keys=new Set(),clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
cv.width=W*2;cv.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
const art={},cat={},bags={},clips={},special={};const motion=new MariaTerrainMotion.Controller(HEIGHT),bagCue=new ArchiBagReturn.Cue();
const p={x:170,y:F,dir:1,mode:'idle',age:0,ground:true,vy:0},k={x:170,y:F,dir:1,mode:'seated',age:0,still:0};
const barrels=[{id:0,x:420,y:F,r:57,v:0,angle:0,min:120,max:PLATE+20,travel:0},{id:1,x:3970,y:F,r:64,v:0,angle:0,min:3620,max:ROPE+15,travel:0},{id:2,x:3700,y:U,r:64,v:0,angle:0,min:DECK_R+66,max:SHAFT_L-68,travel:0}];
const rubble=[{x:1910,w:95,y:F-38,h:38,asset:'blockBeam'},{x:2590,w:128,y:F-59,h:59,asset:'blockTrough',channel:{l:39,r:88,depth:18}},{x:3180,w:82,y:F-34,h:34,asset:'blockSill'}];
const shelves=[{id:'one',l:1220,r:1460,y:242},{id:'two',l:1040,r:1280,y:184},{id:'three',l:805,r:1100,y:126}];
const bottleDefs=[{x:1372,y:242,w:22,h:49},{x:1150,y:184,w:19,h:43},{x:907,y:126,w:20,h:45,secret:true}];
const s={ready:false,t:0,phase:'play',phaseT:0,active:'maria',cam:0,camY:WH-H,catInBag:true,catVisible:false,released:false,standAge:-1,returnCount:0,mounted:-1,gate:0,plateLatched:false,plateTime:0,ropeContact:false,ropeClimbed:false,ropeAge:0,ropeTravel:0,upperVisited:false,deckVisited:false,keyDropped:false,keyCollected:false,doorOpen:0,done:false,catSurface:'floor',catFloor:F,catHop:null,key:{x:930,y:126,vy:0,angle:0,rest:false},bottles:bottleDefs.map(x=>({...x,mode:'still',vx:0,vy:0,angle:0})),events:[],until:0,msg:''};
let last=0,interact=false,swap=false,jump=false,bagEdge=false,sniff=false,space=false;
const haunt=window.WineHaunt;let checkpoint=null; s.ghostHits=0;s.ghostSafe=false;s.lastGhost='';
function saveCheckpoint(){checkpoint={p:{...p},k:{...k},mounted:s.mounted,barrels:barrels.map(b=>({...b})),gate:s.gate,plateLatched:s.plateLatched,plateTime:s.plateTime,ropeClimbed:s.ropeClimbed,upperVisited:s.upperVisited};s.checkpointX=p.x;}
function restoreCheckpoint(){if(!checkpoint)return;const q=checkpoint;Object.assign(p,q.p);Object.assign(k,q.k);barrels.forEach((b,i)=>Object.assign(b,q.barrels[i],{v:0}));s.mounted=q.mounted;s.gate=q.gate;s.plateLatched=q.plateLatched;s.plateTime=q.plateTime;s.ropeClimbed=q.ropeClimbed;s.upperVisited=q.upperVisited;s.mount=null;s.hop=null;s.catInBag=true;s.catVisible=false;s.released=false;s.active='maria';s.standAge=-1;s.catHop=null;s.catSurface='floor';s.catFloor=p.y;k.x=p.x;k.y=p.y;k.mode='seated';k.queued=null;k.edge=false;motion.reset();bagCue.clear(true);keys.clear();p.vy=0;state(p,s.mounted>=0?'barrel':'idle');phase('play');event('ghost_retry',p.x);say('Призраки не переносят свет. Подожди в освещённом месте и продолжай.',3.7);}
function hauntStep(dt){if(s.done||s.phase==='exit'||s.phase==='unlock')return;const wasSafe=s.ghostSafe;s.ghostSafe=p.y>U+95&&!!haunt.safeAt(p.x);if(!wasSafe&&s.ghostSafe&&s.phase==='play'&&s.mounted>=0&&p.x<1350)say('Под свечой безопасно. Дождись, пока призрак пролетит, и продолжай.',2.6);const hit=haunt.collision(p,s.mounted,s.t);if(!hit&&s.phase==='play'&&p.ground&&s.catInBag){const safe=haunt.safeCore(p.x);if(p.y<=U+10||safe||(p.y>U+95&&p.x>1585&&p.x<3840))saveCheckpoint();}
if(hit){s.ghostHits++;s.lastGhost=hit;for(const b of barrels)b.v=0;phase('ghost_hit');event('ghost_hit',p.x,{cause:hit});say(hit.startsWith('keeper')?'Винодел преградил дорогу. Здесь нужна бочка!':'Граф поймал Марию. Спасайся в световых пятнах!',3.2);}}

const load=url=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error(url));i.src=url});
function event(name,x=p.x,extra={}){s.events.push({id:(s.events.at(-1)?.id||0)+1,name,x,t:s.t,...extra});if(s.events.length>160)s.events.shift()}
function say(m,t=3){s.msg=m;s.until=s.t+t}
function phase(n){s.phase=n;s.phaseT=0}
function state(a,v){if(a.mode!==v){a.mode=v;a.age=0}}
const movement=()=>MariaTerrainMotion.axis(keys),run=()=>keys.has('shift'),up=()=>keys.has('w')||keys.has('arrowup'),down=()=>keys.has('s')||keys.has('arrowdown');
const inRange=(x,l,r)=>x>=l&&x<=r;
function flatSegment(x,y){
 if(Math.abs(y-F)<3){let lo=40,hi=WORLD-40;if(s.gate<.98){if(x<GATE)hi=GATE-32;else lo=GATE+32}
  for(const z of rubble){if(x>=z.x-18&&x<=z.x+z.w+18)return null;if(x<z.x)hi=Math.min(hi,z.x-20);else lo=Math.max(lo,z.x+z.w+20)}
  for(const b of barrels.filter(b=>b.y===F)){if(Math.abs(x-b.x)<b.r+20)return null;if(x<b.x)hi=Math.min(hi,b.x-b.r-20);else lo=Math.max(lo,b.x+b.r+20)} return {floor:F,min:lo,max:hi};}
 if(Math.abs(y-RAISED)<3&&inRange(x,DECK_L+15,DECK_R-15))return {floor:RAISED,min:DECK_L+16,max:DECK_R-16};
 if(Math.abs(y-U)<3){let lo=DECK_R+32,hi=SHAFT_L-22;if(x>SHAFT_R){lo=SHAFT_R+22;hi=WORLD-35}
  const b=barrels[2];if(x<SHAFT_L){if(Math.abs(x-b.x)<b.r+20)return null;if(x<b.x)hi=Math.min(hi,b.x-b.r-20);else lo=Math.max(lo,b.x+b.r+20)}
  return inRange(x,lo,hi)?{floor:U,min:lo,max:hi}:null;}
 return null;
}
function surfaces(x){
 const list=[{y:F,kind:'lower'}];
 if(x<=SHAFT_L||x>=SHAFT_R)list.push({y:U,kind:'upper'});
 if(inRange(x,DECK_L,DECK_R))list.push({y:RAISED,kind:'deck'});
 for(const q of rubble)if(inRange(x,q.x,q.x+q.w)){const c=q.channel;list.push({y:q.y+(c&&inRange(x-q.x,c.l,c.r)?c.depth:0),kind:'rubble'});}
 return list;
}
function groundAt(x,y){return surfaces(x).some(q=>Math.abs(q.y-y)<2.5)}
function nearestBarrel(){return barrels.find(b=>p.ground&&Math.abs(p.y-b.y)<3&&Math.abs(p.x-b.x)<=b.r+44)}
function moveCollide(old,nx){nx=clamp(nx,42,WORLD-42);
 if(p.y>U+65&&s.gate<.98){if(old<GATE&&nx>GATE-26)nx=GATE-26;if(old>GATE&&nx<GATE+26)nx=GATE+26;}
 if(p.y< F-100&&p.y>RAISED+6&&p.y<U+80&&old>DECK_R&&nx<DECK_R+22)nx=DECK_R+22;
 for(const z of rubble){if(p.y>z.y+4&&p.y<=F+10){if(old<z.x&&nx>z.x-17)nx=z.x-17;if(old>z.x+z.w&&nx<z.x+z.w+17)nx=z.x+z.w+17;const c=z.channel;if(c&&inRange(old-z.x,c.l,c.r)){nx=clamp(nx,z.x+c.l+1,z.x+c.r-1);}}}
 for(const b of barrels){if(Math.abs(p.y-b.y)<3&&s.mounted!==b.id){if(old<b.x&&nx>b.x-b.r-20)nx=b.x-b.r-20;if(old>b.x&&nx<b.x+b.r+20)nx=b.x+b.r+20}}
 return nx;
}
function jumpPose(dir,u,airOnly=false){const key='jump_walk_'+(dir<0?'left':'right'),m=MariaBridgeMotion.meta[key],a=m.arc;let f;
 if(airOnly)f=a.off+Math.floor(clamp(u,0,1)*(a.touch-a.off-1));else if(u<.19)f=1+Math.floor(u/.19*(a.off-1));else if(u<.85)f=a.off+Math.floor((u-.19)/.66*(a.touch-a.off-1));else f=a.touch+Math.floor((u-.85)/.15*(m.n-a.touch));
 motion.pose={key,frame:clamp(f,1,m.n),state:u<.19?'jump_anticipation':u<.85?'jump_air':'jump_landing'};
}
function mount(b){s.mount={n:b.id,from:{x:p.x,y:p.y},dir:Math.sign(b.x-p.x)||p.dir};b.v=0;p.dir=s.mount.dir;motion.reset();phase('mount');state(p,'jump');p.ground=false;event('mount_start',b.x);}
function updateMount(){const q=s.mount,b=barrels[q.n],u=clamp(s.phaseT/.82,0,1),v=clamp((u-.16)/.69,0,1);p.x=lerp(q.from.x,b.x,smooth(v));p.y=lerp(q.from.y,b.y-b.r*2,v)-Math.sin(Math.PI*v)*72;jumpPose(q.dir,u);if(u>=1){p.x=b.x;p.y=b.y-b.r*2;p.vy=0;p.ground=true;s.mounted=b.id;s.mount=null;s.balanceAge=0;state(p,'barrel');phase('play');event('barrel_mount',b.x);say(b.id===0&&!haunt.safeAt(p.x)?'Здесь темно! D — откатись влево под свечу. A — вправо. Shift — быстрее.':'На бочке всё наоборот: влево — бочка катится вправо. Shift — быстрее.',4.2);}}
function startHop(b,d){d=d||p.dir||1;let targetX=clamp(b.x+d*(b.r+65),45,WORLD-45),targetY=b.y;
 if(b.id===2&&d<0&&b.x<DECK_R+180){targetX=DECK_R-48;targetY=RAISED;}
 if(b.id===0&&d>0)targetX=Math.min(targetX,s.gate<.98?GATE-26:WORLD-40);
 if(b.id===2&&targetX>SHAFT_L-18)targetX=SHAFT_L-26;
 s.hop={from:{x:p.x,y:p.y},to:{x:targetX,y:targetY},dir:d};s.mounted=-1;b.v*=.5;p.dir=d;p.ground=false;motion.reset();phase('barrel_hop');state(p,'jump');event('barrel_dismount',b.x);
}
function updateHop(){const q=s.hop,u=clamp(s.phaseT/.82,0,1),v=clamp((u-.16)/.69,0,1);p.x=lerp(q.from.x,q.to.x,smooth(v));p.y=lerp(q.from.y,q.to.y,v)-Math.sin(Math.PI*v)*63;jumpPose(q.dir,u);if(u>=1){p.x=q.to.x;p.y=q.to.y;p.ground=true;p.vy=0;s.hop=null;motion.reset();state(p,'idle');phase('play');event('land',p.x,{wood:p.y!==F});if(p.y===RAISED){s.deckVisited=true;say('Высокий стеллаж. Арчи может добраться до бутылок и ключа.',4)}}}
function barrelDrive(dt,d){
 const b=barrels[s.mounted]; if(!b)return;
 if(s.active==='maria'&&(jump||interact)){if(b.id===2&&inRange(b.x,BEAM_L-40,BEAM_R+40)){say('Выбраться из-под балки, затем прыгать.');return}if(b.id===1&&Math.abs(b.x-ROPE)<100&&s.catInBag){startRope();return}if(b.id===1&&Math.abs(b.x-ROPE)<100&&!s.catInBag){say('Сначала верни Арчи в рюкзак — R.');return}startHop(b,d||p.dir);return;}
 const under=b.id===2&&inRange(b.x,BEAM_L-12,BEAM_R+12),wantDuck=b.id===2&&(keys.has('c')||down()||under);
 if(wantDuck||motion.crouch)motion.drive(dt,{dir:d,run:false,crouch:wantDuck,jump:false,ground:true,x:p.x,y:p.y,vy:0,active:true});else motion.ground(dt,d,run());
 s.barrelDuck=!!motion.crouch&&['hold','walk'].includes(motion.crouch.mode);let goal=d? -d*(wantDuck?75:run()?205:125):0,blend=1-Math.exp(-dt*(d?5.8:4));b.v+=(goal-b.v)*blend;if(Math.abs(b.v)<1)b.v=0;
 const old=b.x;let nx=clamp(b.x+b.v*dt,b.min,b.max);
 if(b.id===2&&!s.barrelDuck){if(old>=BEAM_R+30&&nx<BEAM_R+30){nx=BEAM_R+30;b.v=0;say('Низкая балка: C + D — пригнуться и прокатиться влево.',2.5)}if(old<=BEAM_L-30&&nx>BEAM_L-30){nx=BEAM_L-30;b.v=0;say('Низкая балка: C + A — пригнуться и прокатиться вправо.',2.5)}}
 b.x=nx;const dx=b.x-old;if((b.x===b.min||b.x===b.max)&&Math.abs(dx)<.1)b.v=0;
 b.angle+=dx/b.r;b.travel+=Math.abs(dx);p.x=b.x;p.y=b.y-b.r*2;p.vy=0;p.ground=true;s.balanceAge=(s.balanceAge||0)+Math.abs(dx)/125;
 p.dir=motion.direction;state(p,Math.abs(b.v)>8?'barrel_roll':'barrel');
 if(b.id===2&&b.x<DECK_R+115)say('Space + A — спрыгнуть на верхнюю площадку.',1.2);
}
function passiveBarrels(dt){
 for(const b of barrels){if(s.mounted===b.id||s.mount?.n===b.id)continue;const old=b.x;b.v*=Math.exp(-dt*5);if(Math.abs(b.v)<1)b.v=0;b.x=clamp(b.x+b.v*dt,b.min,b.max);const dx=b.x-old;b.angle+=dx/b.r;b.travel+=Math.abs(dx);if(!dx)b.v=0}
 if(!s.plateLatched)s.plateTime=Math.abs(barrels[0].x-PLATE)<40?s.plateTime+dt:0;
 if(s.plateTime>.28&&!s.plateLatched){s.plateLatched=true;event('plate',PLATE);event('gate_start',GATE);say('Тяжёлая бочка встала на плиту. Решётка поднимается!',4)}
 const prev=s.gate;s.gate=clamp(s.gate+(s.plateLatched?dt*.68:0),0,1);if(prev<1&&s.gate===1)event('gate_stop',GATE);
}
function startRope(){const b=barrels[s.mounted];s.ropeStart={x:p.x,y:p.y};s.ropeDir=Math.sign(ROPE-b.x)||1;s.mounted=-1;b.v=0;p.ground=false;p.vy=0;motion.reset();phase('rope_grab');state(p,'rope_grab');event('rope_jump',ROPE);}
function updateRope(dt,d){
 if(s.phase==='rope_grab'){let u=clamp(s.phaseT/.95,0,1),v=smooth(clamp((u-.08)/.65,0,1));p.x=lerp(s.ropeStart.x,ROPE,v);p.y=lerp(s.ropeStart.y,ROPE_END+8,v)-Math.sin(Math.PI*v)*24;
  if(u>.39&&!s.ropeContact){s.ropeContact=true;event('rope_grip',ROPE)}
  if(u>=1){p.x=ROPE;p.y=ROPE_END+8;s.ropeAge=0;s.ropeContact=true;phase('rope_climb');state(p,'rope_climb');say('W / ↑ — вверх. S / ↓ — вниз. У перекрытия Space + A/D — прыжок в сторону.',4.5)}return;}
 if(s.phase==='rope_climb'){const v=(up()?-1:0)+(down()?1:0);let oy=p.y;p.x=ROPE;p.y=clamp(p.y+v*88*dt,U-24,ROPE_END+8);const delta=p.y-oy;s.ropeAge+=(delta<0?1:delta>0?-1:0)*Math.abs(delta)/88;s.ropeTravel+=Math.abs(delta);
  if(p.y<=U+8&&!s.ropeClimbed){s.ropeClimbed=true;event('upper_reach',ROPE);say('Теперь прыжок влево или вправо.',4);}
  if(space||interact){if(!d){say('Укажи направление прыжка: A или D.');return}if(p.y>U+55){say('Поднимись выше, прежде чем прыгать на галерею.');return}startRopeExit(d);return}return;}
 if(s.phase==='rope_exit'){const q=s.ropeExit,u=clamp(s.phaseT/.92,0,1),v=smooth(clamp((u-.12)/.77,0,1));p.x=lerp(q.x,q.to,v);p.y=lerp(q.y,U,v)-Math.sin(Math.PI*v)*46;if(u>.32&&s.ropeContact){s.ropeContact=false;event('rope_release',ROPE)}
  if(u>=1){p.x=q.to;p.y=U;p.ground=true;p.vy=0;s.upperVisited=true;s.ropeContact=false;state(p,'idle');motion.reset();phase('play');event('land',p.x,{wood:true});say(q.dir>0?'Дверь заперта. Ключ где-то слева, на верхних стеллажах.':'Ищи ключ в винном хранилище слева.',4)}return;}
}
function startRopeExit(dir){s.ropeExit={x:p.x,y:p.y,to:dir<0?SHAFT_L-52:SHAFT_R+52,dir};p.dir=dir;phase('rope_exit');state(p,'rope_exit');}
function startShaftHop(dir){s.shaftHop={x:p.x,y:p.y,to:dir<0?SHAFT_L-50:SHAFT_R+50,dir};motion.reset();phase('shaft_hop');state(p,'jump');p.ground=false;p.dir=dir;p.vy=0;}
function shaftHop(){const q=s.shaftHop,u=clamp(s.phaseT/.82,0,1),v=clamp((u-.15)/.70,0,1);p.x=lerp(q.x,q.to,smooth(v));p.y=U-Math.sin(Math.PI*v)*112;jumpPose(q.dir,u);if(u>=1){p.x=q.to;p.y=U;p.ground=true;p.vy=0;motion.reset();phase('play');state(p,'idle');event('land',p.x,{wood:true});}}
function mariaStep(dt,d){
 if(s.standAge>=0)return;
 if(s.mounted>=0){barrelDrive(dt,d);return}
 if(s.active==='maria'&&p.ground&&p.y===U&&jump&&d&&Math.abs(p.x-ROPE)<160&&((p.x<ROPE&&d>0)||(p.x>ROPE&&d<0))){startShaftHop(d);return;}
 const b=nearestBarrel();if(b&&s.active==='maria'&&(jump||interact)){if(!s.catInBag){say('На бочку лучше вместе с Арчи в рюкзаке. R — забрать его.');return}mount(b);return;}
 if(s.active==='maria'&&s.catInBag&&(jump||interact)&&p.y===U&&Math.abs(p.x-ROPE)<145&&s.ropeClimbed&&Math.abs(p.x-ROPE)>60&&((p.x<ROPE&&d>0)||(p.x>ROPE&&d<0))){
  // Ordinary running jumps can cross this shaft; E is a safe authored repeat-grab from its lip.
  if(interact){s.ropeStart={x:p.x,y:p.y};s.ropeDir=Math.sign(ROPE-p.x);s.ropeContact=true;phase('rope_regrab');state(p,'rope_grab');return;}
 }
 const prevX=p.x,prevY=p.y,groundBefore=p.ground;
 const m=motion.drive(dt,{dir:d,run:run(),crouch:keys.has('c')||down(),jump:jump&&s.active==='maria',ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==='maria'});p.dir=m.dir;
 if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}
 const nx=moveCollide(p.x,p.x+m.dx);
 // Keep the takeoff foot on its actual support during anticipation; do not step into the wine channel or off a narrow ledge before launch.
 if(!(p.ground&&!m.launch&&motion.jump?.stage==='lead'&&groundAt(p.x,p.y)&&!groundAt(nx,p.y)))p.x=nx;
 if(p.ground&&!groundAt(p.x,p.y)){p.ground=false;p.vy=0}
 if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;
  if(p.vy>=0){const hits=surfaces(p.x).filter(q=>prevY<=q.y+1&&p.y>=q.y).sort((a,b)=>a.y-b.y);if(hits.length){p.y=hits[0].y;p.vy=0;p.ground=true;state(p,'idle');if(p.y===RAISED)s.deckVisited=true;if(!groundBefore)event('land',p.x,{wood:p.y!==F&&hits[0].kind!=='rubble'})}}
  if(p.y>F){p.y=F;p.vy=0;p.ground=true;state(p,'idle')}
 }else state(p,m.mode);
 motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-prevX});
 if(s.active==='maria'&&interact&&p.ground){
  if(s.keyDropped&&s.key.rest&&!s.keyCollected&&Math.abs(p.x-s.key.x)<64&&Math.abs(p.y-RAISED)<4){p.dir=s.key.x>=p.x?1:-1;motion.reset();phase('pickup');state(p,'pickup');return;}
  if(p.y===U&&Math.abs(p.x-EXIT)<90){if(!s.keyCollected)say('Заперто. Ищи ключ на стеллажах.',4);else if(!s.catInBag)say('Возьми Арчи с собой!');else{motion.reset();phase('unlock');state(p,'unlock');event('lock_insert',EXIT);return}}
 }
}
function ropeRegrab(){let u=clamp(s.phaseT/.65,0,1),v=smooth(u);p.x=lerp(s.ropeStart.x,ROPE,v);p.y=lerp(s.ropeStart.y,U-24,v)-Math.sin(Math.PI*v)*26;p.ground=false;
 if(u===1){p.x=ROPE;p.y=U-24;s.ropeContact=true;s.ropeAge=0;phase('rope_climb');state(p,'rope_climb');event('rope_grip',ROPE)}}
const SOURCE=.202*HEIGHT/152,BAG_REMOVE='backpack_remove_empty_R',BAG_DON='backpack_don_full_R';
const releaseBottom=[752,752,752,752,752,752,752,752,752,752,752,751,750,748,742,733,726,718,713,709,708,708,708,708,708,708,708,708,708,708,708,708,708,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710];
const standBottom=[848,848,848,848,848,848,848,848,849,855,866,883,910,930,967,985,997,999,999,999,999,1003,1003,1003,1003];
function idx(A,t,once=false){let v=Math.floor(Math.max(0,t)*A.fps);return once?Math.min(v,A.frames.length-1):v%A.frames.length}
function draw(A,r,x,y,w,h,flip=false,alpha=1){g.save();g.globalAlpha=alpha;if(flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(A.im,r.x,r.y,r.w,r.h,0,0,w,h)}else g.drawImage(A.im,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()}
function kitten(name,t,once=false,rev=false){let A=cat[name];if(!A)return;let i=idx(A,t,once);if(rev)i=A.frames.length-1-i;let r=A.frames[i],sc=.202;draw(A,r,k.x-128*sc,k.y-216*sc,256*sc,256*sc,k.dir<0)}
function catDuration(n){return cat[n].frames.length/cat[n].fps}
function renderRelease(t){let a=cat.release,i=idx(a,t,true),r=a.frames[i];draw(a,r,p.x-576*SOURCE,p.y-releaseBottom[Math.min(i,releaseBottom.length-1)]*SOURCE,1152*SOURCE,768*SOURCE,p.dir<0)}
function renderStand(t){let a=cat.stand,i=idx(a,t,true),r=a.frames[i],sc=.7422512234910277*SOURCE;draw(a,r,p.x+(149.4567699836868-576)*SOURCE,p.y-standBottom[Math.min(i,standBottom.length-1)]*sc,1152*sc,1024*sc,p.dir<0)}
function bagReady(){return Boolean(bags[BAG_REMOVE]&&bags[BAG_DON]&&ArchiMotion.ready('rise'))}
function bagDuration(n){return bags[n].frames.length/bags[n].fps}
function bagFrame(n,t){ArchiBagReturn.drawBag(g,bags[n],t,p.x,p.y,s.returnInfo?.side||p.dir||1,HEIGHT)}
function bagBounds(){return flatSegment(p.x,p.y)}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&s.mounted<0&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function canReturn(){const b=bagBounds();return bagReady()&&s.phase==='play'&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&s.mounted<0&&s.catSurface==='floor'&&!s.catHop&&!!b&&ArchiBagReturn.canApproach(p,k,b)&&!['jump','paw','sniff','edge_refuse','crawl','crawl_hold'].includes(k.mode)}
function startReturn(){bagCue.clear();motion.reset();state(p,'idle');const b=bagBounds();s.returnInfo=ArchiBagReturn.begin(p,k,{...b,removeClip:bags[BAG_REMOVE]});p.dir=s.returnInfo.side;s.catVisible=true;phase('return_align')}
function updateReturn(dt){const b=bagBounds(),floor=s.returnInfo.y,opt={...catOptions(),run:false};ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor,options:opt,removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;s.active='maria';s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=p.y;k.mode='seated';k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,'idle');bagCue.clear(true);phase('play');event('bag_done',p.x);say('Арчи снова в рюкзаке!',2)}})}
function updateBagCue(dt){if(!s.released||s.catInBag||s.phase!=='play'){bagCue.clear(true);return}bagCue.update(dt,{eligible:canReturn(),dist:Math.abs(k.x-p.x),active:s.active,side:ArchiBagReturn.sideOf(p,k),canReact:s.active==='cat'||['seated','sit','stand','idle'].includes(k.mode)})}
function catOptions(){let z=shelves.find(q=>q.id===s.catSurface),b=flatSegment(k.x,s.catFloor);let f=z?.y??s.catFloor;return {floor:f,min:z?z.l+12:b?.min??Math.max(45,k.x-4),max:z?z.r-13:b?.max??Math.min(WORLD-45,k.x+4),gate:-1000,gateClosed:false,run:run(),refuse:false,legacyRise:catDuration('rise'),onSniff:()=>say('Арчи принюхивается. В старых бутылках что-то спрятано.',2.6)}}
function jumpCatTo(z,tx,dir,toFloor=s.catFloor){const actualDx=tx-k.x;if(Math.abs(actualDx)>.01)dir=Math.sign(actualDx);else dir=dir||k.dir||1;const targetY=z?.y??toFloor,kind=k.dir===dir&&k.mode==='run'&&ArchiMotion.ready('jumpRun')?'jumpRun':k.dir===dir&&k.mode==='walk'&&ArchiMotion.ready('jumpWalk')?'jumpWalk':'jumpVertical';const q=s.catHop={from:{x:k.x,y:k.y},to:{x:tx,y:targetY},surface:z?.id??'floor',t:0,duration:Math.abs(targetY-k.y)>3?.80:.67,arc:kind==='jumpRun'?46:kind==='jumpWalk'?34:32,dir,kind};k.mode='jump';k.age=0;k.jumpKind=kind;k.jumpFrame=0;k.jumpPhase='anticipation';k.dir=dir;k.jumpDir=dir;k.queued=null;k.edge=false;event('cat_jump',k.x)}
function catStep(dt,d){
 if(s.catHop){const q=s.catHop;q.t+=dt;const u=clamp(q.t/q.duration,0,1),j=ArchiMotion.jumpSpec(q.kind),pre=j.pre/j.end,air=j.air/j.end,land=1-pre-air,v=clamp((u-pre)/air,0,1);const apex=Math.min(q.from.y,q.to.y)-q.arc,ascent=Math.sqrt(q.from.y-apex),descent=Math.sqrt(q.to.y-apex),a=ascent/(ascent+descent);const dx=q.to.x-q.from.x,sign=Math.sign(dx),lead=j.moving?sign*Math.min(9,Math.abs(dx)*.09):0,settle=j.moving?sign*Math.min(6,Math.abs(dx)*.06):0;
  // The head and paws rise first even when the target shelf is below the source. Both sides share real launch, air, contact and recovery poses.
  if(u<pre){k.x=lerp(q.from.x,q.from.x+lead,u/pre);k.y=q.from.y;k.jumpPhase='anticipation';k.jumpFrame=Math.floor(lerp(0,j.takeoff,u/pre));}
  else if(u<pre+air){k.x=lerp(q.from.x+lead,q.to.x-settle,v);k.y=v<=a?apex+(q.from.y-apex)*(1-v/a)**2:apex+(q.to.y-apex)*((v-a)/(1-a))**2;k.jumpPhase='air';k.jumpFrame=Math.floor(v<=a?lerp(j.takeoff,j.apex,v/a):lerp(j.apex,j.land,(v-a)/(1-a)));}
  else{k.x=lerp(q.to.x-settle,q.to.x,clamp((u-pre-air)/land,0,1));k.y=q.to.y;k.jumpPhase='landing';k.jumpFrame=Math.floor(lerp(j.land,j.resume-1,clamp((u-pre-air)/land,0,1)));}
  if(u>=1){s.catSurface=q.surface;if(q.surface==='floor')s.catFloor=q.to.y;k.x=q.to.x;k.y=q.to.y;k.mode=j.moving&&d===q.dir?(run()&&ArchiMotion.ready('run')?'run':'walk'):'stand';k.age=0;k.gaitTravel=0;k.still=0;k.edge=false;k.jumpPhase='complete';s.catHop=null;event('cat_land',k.x)}return}
 const opt=catOptions(); if(s.active==='cat'){
  if(sniff)ArchiMotion.request(k,'sniff');
  if(jump&&s.catSurface==='floor'&&s.catFloor===F&&Math.abs(k.y-F)<3&&d){const q=rubble.find(z=>d>0?k.x>=z.x-75&&k.x<z.x:k.x<=z.x+z.w+75&&k.x>z.x+z.w);if(q){jumpCatTo(null,d>0?q.x+q.w+28:q.x-28,d,F);s.catHop.arc=q.h+13;s.catHop.duration=.83;return}}
  if(jump&&Math.abs(k.y-RAISED)<4&&s.catSurface==='floor'&&k.x>1100&&k.x<1540){const z=shelves[0],direction=d||k.dir||1;const tx=clamp(k.x+direction*25,z.l+20,z.r-20);jumpCatTo(z,tx,direction);return}
  if(jump&&s.catSurface!=='floor'){const i=shelves.findIndex(q=>q.id===s.catSurface),direction=d||k.dir;
   if(direction<0&&i<shelves.length-1&&k.x<shelves[i].l+105){const z=shelves[i+1];jumpCatTo(z,clamp(k.x-80,z.l+20,z.r-18),-1);return}
   if(direction>0&&i>0){const z=shelves[i-1];jumpCatTo(z,clamp(k.x+100,z.l+20,z.r-18),1);return}
   if(direction>0&&i===0){jumpCatTo(null,clamp(k.x+70,DECK_L+24,DECK_R-24),1);return}
   if(direction<0&&i===shelves.length-1&&k.x<shelves[i].l+65){jumpCatTo(null,k.x-50,-1);return}
   say(direction<0?'Подойди к левому краю этой полки, затем прыгай дальше.':'Прыгни вправо, чтобы спуститься.',2)
  }else if(jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,'jump');
 }
 ArchiMotion.update(k,dt,d,opt);
 for(const b of s.bottles){if(b.mode==='still'&&Math.abs(k.y-b.y)<5&&Math.abs(k.x-b.x)<26){b.mode='fall';b.vx=(k.dir||-1)*63;b.vy=-50;event('bottle_tip',b.x);if(b.secret&&!s.keyDropped){s.keyDropped=true;s.key.vy=-35;s.key.x=b.x-17;s.key.y=b.y-8;event('key_drop',s.key.x);say('Ключ выскользнул из-за бутылки! Мария может подобрать его внизу.',4.3)}}}
}
function updateObjects(dt){
 for(const b of s.bottles){if(b.mode==='fall'){b.vy+=dt*520;b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=dt*b.vx*.028;if(b.y>=RAISED){b.y=RAISED-9;b.vy=0;b.vx=0;b.angle=Math.sign(b.angle)*Math.PI/2;b.mode='rest';event('bottle_land',b.x)}}}
 if(s.keyDropped&&!s.key.rest){const q=s.key;q.vy+=dt*520;q.y+=q.vy*dt;q.x-=dt*18;q.angle+=dt*4;if(q.y>=RAISED-2){q.y=RAISED-2;q.vy=0;q.rest=true;q.angle=.08;event('key_land',q.x)}}
}
function updateCore(dt){s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;if(s.done)return;passiveBarrels(dt);updateObjects(dt);
 if(s.phase.startsWith('return_')){updateReturn(dt);return}
 if(s.phase==='mount'){updateMount();return}if(s.phase==='shaft_hop'){shaftHop();return}if(s.phase==='barrel_hop'){updateHop();return}
 if(s.phase==='rope_regrab'){ropeRegrab();return}if(s.phase.startsWith('rope_')){updateRope(dt,movement());return}
 if(s.phase==='pickup'){const c=special.pickup;if(!s.keyCollected&&s.phaseT>=Math.min(12,c.frames.length-1)/c.fps){s.keyCollected=true;event('key_pickup',s.key.x)}if(s.phaseT>=c.frames.length/c.fps){motion.reset();state(p,'idle');phase('play');say('Ключ найден! Верни Арчи в рюкзак и возвращайся к двери.',4)}return}
 if(s.phase==='unlock'){const c=special.opening_door_back,d=c.frames.length/c.fps;if(s.phaseT>d-.5&&!s.lockClicked){s.lockClicked=true;event('lock',EXIT)}if(s.phaseT>=d){event('door',EXIT);phase('exit');s.exitStart=p.x;state(p,'walk')}return}
 if(s.phase==='exit'){s.doorOpen=clamp(s.phaseT/.62,0,1);p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.phaseT/.8,0,1)));if(s.phaseT>1.55){s.done=true;event('win',EXIT);phase('complete');setTimeout(()=>CampaignGo('scene11-audio.html?from=cellar'),550)}return}
 if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=p.y;k.mode='seated';k.age=0;k.seatNew=false;k.queued=null;k.edge=false;k.jumpStart=undefined;s.standAge=0;s.catSurface='floor';s.catFloor=p.y;phase('play');event('cat_release',k.x)}return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}
 if(bagEdge&&canReturn()){event('bag_remove',p.x);startReturn();return}
 if(bagEdge&&safeRelease()){p.dir=releaseFacing();s.catVisible=false;phase('release');event('bag_remove',p.x);return}
 if(bagEdge)say(s.catInBag?'Выбери ровное свободное место, чтобы выпустить Арчи.':'Вернись к Марии на ту же ровную площадку, затем R.',2.7);
 if(swap&&s.released&&s.standAge<0)s.active=s.active==='maria'?'cat':'maria';
 let d=movement();if(s.active==='cat'){catStep(dt,d);mariaStep(dt,0)}else{if(s.released)catStep(dt,0);mariaStep(dt,d)}
 if(s.catInBag){k.x=p.x;k.y=p.y}updateBagCue(dt);
}
function update(dt){if(s.phase==='ghost_hit'){s.t+=dt;s.phaseT+=dt;if(s.phaseT>.72)restoreCheckpoint();return;}updateCore(dt);hauntStep(dt);}
function shadow(x,y,r){g.fillStyle='#08060488';g.beginPath();g.ellipse(x,y+3,r,3.8,0,0,Math.PI*2);g.fill()}
function glow(x,y,r,c,a=.6){let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'#00000000');g.save();g.globalCompositeOperation='screen';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
function drawClip(n,t,x,y,flip=false,once=true){const A=clips[n];if(!A)return false;const i=once?clamp(Math.floor(t*A.fps),0,A.frames.length-1):((Math.floor(t*A.fps)%A.frames.length)+A.frames.length)%A.frames.length;const r=A.frames[i],sc=HEIGHT/r.ref;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(A.images[r.page],r.x,r.y,r.w,r.h,-r.ax*sc,-r.ay*sc,r.w*sc,r.h*sc);g.restore();return true}
function drawSpecial(n,t,flip=false){const a=special[n],f=a.frames[idx(a,t,true)],r=f.rect,sc=HEIGHT/a.referenceHeight;draw(a,r,p.x-a.anchor.x*sc,p.y-a.anchor.y*sc,r.w*sc,r.h*sc,flip)}
function drawArchi(){const legacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));if(s.phase==='return_enter'){if(s.returnInfo?.entryStage==='walk')shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,legacy);return}if(!s.catHop&&k.mode!=='jump')shadow(k.x,k.y,11);if(s.phase==='play'&&bagCue.drawCat(g,k.x,k.y))return;legacy()}
function renderMaria(){
 if(s.phase==='release'){renderRelease(s.phaseT);return;}
 if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE));return;}
 if(!s.done){if(p.ground&&s.mounted<0)shadow(p.x,p.y,25);if(s.standAge>=0)renderStand(s.standAge);
  else if(s.phase==='rope_grab'||s.phase==='rope_regrab'){drawClip(clips.rope_grab_v2?'rope_grab_v2':'rope_grab',s.phaseT/((s.phase==='rope_regrab'?.65:.95))*((clips.rope_grab_v2||clips.rope_grab).frames.length-.01)/(clips.rope_grab_v2||clips.rope_grab).fps,p.x,p.y,s.ropeDir<0);}
  else if(s.phase==='rope_climb')drawClip('rope_climb',s.ropeAge,p.x,p.y,false,false);
  else if(s.phase==='rope_exit'){let u=s.phaseT/.92;if(u<.77){const a=clips.rope_exit;drawClip('rope_exit',u/.77*(a.frames.length-.01)/a.fps,p.x,p.y,s.ropeExit.dir<0)}else{jumpPose(s.ropeExit.dir,.83+clamp((u-.77)/.23,0,1)*.17);motion.draw(g,p.x,p.y)}}
  else if(s.mounted>=0){let b=barrels[s.mounted];if(motion.pose.custom||(motion.pose.state!=='move'&&motion.pose.state!=='idle'&&motion.pose.state!=='stop'))motion.draw(g,p.x,p.y);else if(Math.abs(b.v)>5)drawClip('barrel_balance',s.balanceAge||0,p.x,p.y,p.dir<0,false);else drawClip('barrel_balance',0,p.x,p.y,p.dir<0)}
  else if(s.phase==='pickup'||s.phase==='unlock')drawSpecial(s.phase==='pickup'?'pickup':'opening_door_back',s.phaseT,s.phase==='pickup'&&p.dir<0);
  else if(s.returnIdleUntil>s.t&&p.mode==='idle')bagFrame(BAG_DON,bagDuration(BAG_DON));
  else if(!bagCue.drawMaria(g,p.x,p.y))motion.draw(g,p.x,p.y,{alpha:s.phase==='exit'?clamp(1-s.phaseT/1.35,0,1):1,exit:s.phase==='exit',exitTime:s.phaseT,exitDir:p.x>=s.exitStart?1:-1,empty:!s.catInBag});
 }
 if(s.released&&s.catVisible)drawArchi();
}
function renderBarrel(b){shadow(b.x,b.y,b.r*.82);g.save();g.translate(b.x,b.y-b.r);g.rotate(b.angle);g.drawImage(art.barrel,-b.r,-b.r,2*b.r,2*b.r);g.restore();if(s.mounted===b.id)shadow(b.x,b.y-2*b.r,20)}
function ropeDraw(){let x=ROPE;g.save();g.lineCap='round';g.strokeStyle='#130b07bb';g.lineWidth=11;g.beginPath();g.moveTo(x+2,ROPE_TOP+3);g.lineTo(x+2,ROPE_END+4);g.stroke();g.strokeStyle='#5d4128';g.lineWidth=8;g.beginPath();g.moveTo(x,ROPE_TOP);g.lineTo(x,ROPE_END);g.stroke();g.strokeStyle='#d5b17b';g.lineWidth=4.4;g.stroke();g.strokeStyle='#3c2417';g.lineWidth=1.6;g.setLineDash([3,5]);g.stroke();g.setLineDash([]);g.fillStyle='#9c7848';g.beginPath();g.ellipse(x,ROPE_END,8,7,.17,0,2*Math.PI);g.fill();g.strokeStyle='#452e1e';g.lineWidth=2;g.stroke();g.restore()}
function gateDraw(){const y=U+47,bottom=F-(F-y)*s.gate;g.save();g.beginPath();g.rect(GATE-32,y,64,F-y+5);g.clip();
 // Side-on iron grille compressed in horizontal depth: cross wall, not a wall decoration.
 g.drawImage(art.grate,GATE-30,bottom-(F-y),60,F-y);g.restore();
 g.fillStyle='#594432';g.fillRect(GATE-35,y-6,70,12);g.fillStyle='#25180fc0';g.fillRect(GATE+27,y,10,F-y);
 if(s.gate>.98)glow(GATE,F-68,80,'#f8c67946',.5)
}
function deckDraw(){
 // A real raised shelf-room floor, visually supported by weathered oak beams, not a painted collision surface.
 for(let x=DECK_L;x<DECK_R;x+=235){let w=Math.min(235,DECK_R-x);g.save();g.filter='brightness(.67) saturate(.86)';g.drawImage(art.door,55,390,188,110,x,RAISED+13,w,U-RAISED-13);g.restore();g.drawImage(art.ledge,x,RAISED,w,Math.min(82,U-RAISED));g.fillStyle='#25140d70';g.fillRect(x,RAISED+80,7,U-RAISED-80);g.fillRect(x,RAISED+137,w,13);}
 g.fillStyle='#a57544';g.fillRect(DECK_R-11,RAISED+4,11,U-RAISED-4);
 for(const z of shelves){g.drawImage(art.ledge,z.l,z.y,z.r-z.l,36);}
}
function drawKey(){if(s.keyCollected)return;const q=s.key;g.save();g.translate(q.x,q.y-10);g.rotate(q.angle);g.drawImage(art.key,-13,-6,26,12);g.restore();glow(q.x,q.y-7,20,'#ffc34c7a',.4+.16*Math.sin(s.t*3))}
function drawBottles(){for(const q of s.bottles){g.save();g.translate(q.x,q.y);g.rotate(q.angle);g.drawImage(art.bottle,-q.w/2,-q.h,q.w,q.h);g.restore();if(q.secret&&q.mode==='still')glow(q.x,q.y-20,28,'#f7bd4c8a',.5+.2*Math.sin(s.t*2.9))}}
function doorDraw(){let y=U-241,w=142;g.fillStyle='#100b07';g.beginPath();g.moveTo(EXIT-w/2,y+50);g.quadraticCurveTo(EXIT,y-37,EXIT+w/2,y+50);g.lineTo(EXIT+w/2,U);g.lineTo(EXIT-w/2,U);g.closePath();g.fill();const du=s.doorOpen;g.drawImage(art.door,EXIT-w/2,y,w*(1-.88*du),241);if(!s.keyCollected&&du<.01)g.drawImage(art.lock,EXIT+34,U-115,14,24)}
function drawObstacle(q){const depth=41,front=16;g.save();g.fillStyle='rgba(12,7,5,.36)';g.beginPath();g.ellipse(q.x+q.w/2,F+front-2,q.w*.52,6,0,0,Math.PI*2);g.fill();g.drawImage(art[q.asset],q.x,q.y-depth,q.w,q.h+depth+front);if(q.channel){const frame=Math.floor(s.t*16)%32;g.drawImage(art.wineFlow,(frame%8)*256,Math.floor(frame/8)*380,256,380,q.x,q.y-depth,q.w,190);}g.restore();}
function foreground(){if(s.phase.startsWith('rope_'))return;let a=s.active==='cat'&&s.released?k:p;if(a.y<=U+100)return;g.save();for(const x of [35,1180,2220,3630,5220]){let dx=x-s.cam*.34;g.save();g.translate(dx,F+155);g.filter='brightness(.52) saturate(.78)';let w=293,h=art.foreground.height*w/art.foreground.width;g.drawImage(art.foreground,-w/2,-h,w,h);g.restore()}g.restore()}
function beamDraw(){g.save();for(const x of [BEAM_L+20,BEAM_R-20]){g.strokeStyle='#302016';g.lineWidth=7;g.beginPath();g.moveTo(x,75);g.lineTo(x,BEAM_Y+3);g.stroke();g.strokeStyle='#8c7653';g.lineWidth=2;g.setLineDash([6,5]);g.stroke();g.setLineDash([])}g.drawImage(art.ledge,0,0,art.ledge.width,45,BEAM_L,BEAM_Y,BEAM_R-BEAM_L,24);g.restore()}
function camera(dt=1/60){let a=s.active==='cat'&&s.released&&!s.phase.startsWith('return_')?k:p,target=clamp(a.x-W*.43,0,WORLD-W),targetY=clamp(a.y-H*.72,0,WH-H);const f=1-Math.exp(-dt*8);s.cam=lerp(s.cam,target,f);s.camY=lerp(s.camY,targetY,f);}
function render(terrainOnly=false){
 let a=s.active==='cat'&&s.released&&!s.phase.startsWith('return_')?k:p;
 g.fillStyle='#100b08';g.fillRect(0,0,W,H);g.save();g.translate(-s.cam,-s.camY);
 for(let i=0;i<3;i++){let x=i*1774;if(x+1774>=s.cam-3&&x<=s.cam+W+3)g.drawImage(art[['west','central','east'][i]],x,0,1774,WH);}
 haunt.extinguish(g,s.cam);
 deckDraw();g.drawImage(art.plate,PLATE-75,F-17,150,22);if(s.plateLatched)glow(PLATE,F-4,38,'#f0d26c55',.5);
 gateDraw();for(const q of rubble)drawObstacle(q);ropeDraw();doorDraw();beamDraw();drawBottles();drawKey();haunt.lighting(g,s.t,s.cam,s.camY);if(!terrainOnly)haunt.drawSleepers(g,s.t,s.cam);barrels.forEach(renderBarrel);if(!terrainOnly){g.save();g.filter=p.y>U+95&&!s.ghostSafe?'brightness(.83) saturate(.88)':'none';renderMaria();g.restore();haunt.drawPatrols(g,s.t,s.cam);}
 g.drawImage(art.west,0,500,42,450,GATE+26,U+47,27,F-U-47);haunt.drawGateLamp(g,s.t);foreground();g.restore();if(s.phase==='ghost_hit'&&!terrainOnly){g.save();g.fillStyle='rgba(25,39,66,'+(.26+.28*s.phaseT/.72)+')';g.fillRect(0,0,W,H);g.fillStyle='#ffebc5';g.font='bold 30px Georgia';g.textAlign='center';g.fillText('Призрак поймал Марию',W/2,H*.43);g.restore();}
 // Distant suspended dust drifts on its own parallax plane, away from interaction silhouettes.
 for(let i=0;i<44;i++){let x=((i*203-s.cam*.24+s.t*(i%3+2))%(W+64)+W+64)%(W+64)-32,y=((i*67-s.camY*.18)%H+H)%H;g.fillStyle='rgba(224,195,152,'+(.10+.07*Math.sin(s.t+i))+')';g.fillRect(x,y,1.3,1.3)}
 if(s.done&&!terrainOnly){g.fillStyle='#1b120bb8';g.fillRect(0,0,W,H);g.fillStyle='#ffdeb0';g.font='bold 34px Georgia';g.textAlign='center';g.fillText('Винный погреб пройден',W/2,H/2);g.textAlign='left'}
 by('hud').innerHTML='10 • Винный погреб &nbsp; <strong>'+(s.active==='cat'?'🐾 Арчи':'Мария')+'</strong> &nbsp; '+(a.y<U+50?'Верхний ярус':'Нижний ярус');
 by('status').innerHTML='<span class="'+(s.plateLatched?'ok':'')+'">Решётка '+(s.plateLatched?'✓':'○')+'</span><span class="'+(s.ropeClimbed?'ok':'')+'">Канат '+(s.ropeClimbed?'✓':'○')+'</span><span class="'+(s.keyCollected?'ok':'')+'">Ключ '+(s.keyCollected?'✓':'○')+'</span>';
 let hint=s.until>s.t?s.msg:s.phase==='rope_climb'?'W/↑ — вверх  S/↓ — вниз  Space+A/D — прыгнуть с каната':s.mounted>=0&&s.ghostSafe?'Свет защищает. Дождись безопасного момента и катись дальше (A/D).':s.mounted>=0?'A/← катиться вправо • D/→ катиться влево • Space — прыжок':canReturn()?'R — забрать Арчи':s.active==='cat'&&s.catSurface!=='floor'?'Space + направление — прыгнуть на соседнюю полку':s.active==='cat'&&k.y===RAISED&&k.x>1100&&k.x<1540?'Space — запрыгнуть на нижнюю полку':s.active==='maria'&&nearestBarrel()?'Space или E — забраться на бочку':s.active==='maria'&&s.keyDropped&&s.key.rest&&!s.keyCollected&&Math.abs(p.x-s.key.x)<75?'E — поднять ключ':s.active==='maria'&&p.y===RAISED&&!s.keyDropped&&s.catInBag?'R — выпустить Арчи на галерее':s.active==='maria'&&p.y===U&&Math.abs(p.x-EXIT)<90?'E — проверить дверь':s.active==='maria'&&p.y===U&&Math.abs(p.x-ROPE)<170?'Беги + Space, чтобы перепрыгнуть шахту.': '';
 by('hint').textContent=hint;by('hint').style.display=hint&&s.phase!=='exit'&&!s.done?'block':'none';
}
function clearEdges(){interact=swap=jump=bagEdge=sniff=space=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;if(!window.ArchibaldMenu?.paused){update(dt);camera(dt);render();clearEdges()}else keys.clear();CampaignFrame(tick)}
function input(key,on){let x=String(key).toLowerCase();if(on){if(!keys.has(x)){if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x===' ')space=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{let v=ArchibaldInput.key(e);if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(v))e.preventDefault();input(v,true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();
async function initialize(){
 await Promise.all(Object.entries({west:'scene10-assets/west.webp',central:'scene10-assets/central.webp',east:'scene10-assets/east.webp',barrel:'scene10-assets/barrel.png',door:'scene10-assets/door.png',plate:'scene10-assets/plate.png',foreground:'scene10-assets/foreground-casks.png',ledge:'scene10-assets/ledge.png',blockBeam:'scene10-assets/block-beam.webp',blockTrough:'scene10-assets/block-trough.webp',blockSill:'scene10-assets/block-sill.webp',wineFlow:'scene10-assets/wine-trough-flow.webp',key:'dungeon-assets/clean-gallery/key.png',lock:'dungeon-assets/clean-gallery/door-lock.png',bottle:'generated/props/green_bottle.png',grate:'generated/props/iron_portcullis.png'}).map(async([n,url])=>art[n]=await load(url)));
 await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));
 await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));
 await Promise.all(Object.entries(window.wineSprites).map(async([n,v])=>clips[n]={...v,images:await Promise.all(v.pages.map(f=>load('scene10-assets/'+f)))}));
 await Promise.all(['pickup','opening_door_back'].map(async n=>{let v=window.dungeonGeneratedManifest[n],m=v.meta;special[n]={im:await load(v._assetPath),frames:v.frames,fps:m.fps,anchor:m.anchor,referenceHeight:m.reference_height}}));
 await Promise.all([ArchiMotion.load(load),MariaTerrainMotion.load(),ArchiBagReturn.load(load),EarlyArchi.load(load)]);await haunt.load(load);s.ready=true;saveCheckpoint();last=performance.now();if(CampaignMemory.isActive())render();CampaignFrame(tick);
}
window.scene10Test={state:()=>({...s,p:{...p},k:{...k},mariaMotion:motion.info(),barrels:barrels.map(x=>({...x})),shelves:shelves.map(x=>({...x})),obstacles:rubble.map(x=>({...x})),bagReady:bagReady(),canReturn:canReturn(),loadedProps:Object.keys(art),loadedMotion:Object.keys(clips),haunt:{ready:haunt.ready(),lights:haunt.lower,sleepers:haunt.sleepers,patrols:haunt.patrols(s.t),safe:!!haunt.safeAt(p.x),checkpoint:s.checkpointX},constants:{W,H,WORLD,WH,U,F,RAISED,PLATE,GATE,ROPE,ROPE_END,SHAFT_L,SHAFT_R,DECK_R,BEAM_L,BEAM_R,EXIT}}),entryArt:()=>{const x=s.cam,y=s.camY;s.cam=0;s.camY=WH-H;render(true);const data=cv.toDataURL('image/webp',.94);s.cam=x;s.camY=y;render();return data;},key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);camera(1/60);window.WineAudio?.sample?.();clearEdges()}render()}};
initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});
})();
