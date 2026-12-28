(() => {
"use strict";
const W=1287,H=724,F=570,WORLD=2600,GATE=1570,SWITCH=1732,EXIT=2375;
const cv=document.querySelector('#cv'),g=cv.getContext('2d'),by=id=>document.getElementById(id),keys=new Set();
cv.width=W*2;cv.height=H*2;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),V=(x,y)=>({x,y}),sub=(a,b)=>V(a.x-b.x,a.y-b.y),dot=(a,b)=>a.x*b.x+a.y*b.y,cross=(a,b)=>a.x*b.y-a.y*b.x,len=a=>Math.hypot(a.x,a.y),unit=a=>V(a.x/len(a),a.y/len(a)),rad=a=>a*Math.PI/180;
const source=V(204,225),receiver=V(2375,135),locations=[V(910,225),V(1355,368),V(1790,208)],solution=[2,0,1],initial=[0,1,2],letters=['I','II','III'],roman=['I','II','III'];
const mirrors=locations.map((pos,i)=>{let from=i?locations[i-1]:source,to=i<2?locations[i+1]:receiver;let incoming=unit(sub(pos,from)),outgoing=unit(sub(to,pos)),base=(Math.atan2(incoming.y,incoming.x)+Math.atan2(outgoing.y,outgoing.x))/2;return {pos,index:i,base,position:initial[i],angle:base+rad((initial[i]-solution[i])*32),target:base+rad((initial[i]-solution[i])*32),flash:0}});
const art={},maria={},cat={},bags={};const motion=new MariaTerrainMotion.Controller(145);let motionPhase="",motionActor="",motionStanding=false;
const bagCue=new ArchiBagReturn.Cue();
const p={x:170,y:F,dir:1,mode:'idle',age:0,ground:true,vy:0};const k={x:170,y:F,dir:1,mode:'seated',age:0,still:0};
let s={ready:false,t:0,cam:0,phase:'play',phaseT:0,active:'maria',catInBag:true,catVisible:false,released:false,standAge:-1,reunited:false,returnCount:0,catCrawled:false,catCrossed:false,switch:false,gate:0,receiver:false,receiverCharge:0,exitOpen:0,done:false,msg:'',until:0,beam:[],turns:0};
let last=0,interact=false,swap=false,jump=false,bagEdge=false,sniff=false;
const load=url=>new Promise((res,rej)=>{let i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error(url));i.src=url});
function say(m,t=2.7){s.msg=m;s.until=s.t+t}
function state(a,v){if(a.mode!==v){a.mode=v;a.age=0}}
function phase(n){s.phase=n;s.phaseT=0}
function movement(){return MariaTerrainMotion.axis(keys)}
const run=()=>keys.has('shift');
// A ray intersects an actual finite mirror segment. Its reflection follows d' = 2(d·t)t - d.
function intersectRaySegment(o,d,a,b){let v=sub(b,a),den=cross(d,v);if(Math.abs(den)<1e-8)return null;let ao=sub(a,o),t=cross(ao,v)/den,u=cross(ao,d)/den;return t>1e-3&&u>=-1e-6&&u<=1+1e-6?{t,point:V(o.x+t*d.x,o.y+t*d.y)}:null}
function rayCircle(o,d,c,r){let q=sub(c,o),t=dot(q,d),v=dot(q,q)-t*t;if(v>r*r||t<0)return null;let x=t-Math.sqrt(Math.max(0,r*r-v));return x>1e-3?{t:x,point:V(o.x+x*d.x,o.y+x*d.y)}:null}
function trace(positions=null,shutterOpen=s.gate>.98){
 let o=source,d=V(1,0),path=[],visited=[],hitReceiver=false,lastId=-1,blocked=false;
 for(let bounce=0;bounce<8;bounce++){
  let hits=[];
  const boundaries=[[V(30,78),V(WORLD-30,78)],[V(WORLD-30,78),V(WORLD-30,F-43)],[V(WORLD-30,F-43),V(30,F-43)],[V(30,F-43),V(30,78)]];
  for(const [a,b] of boundaries){let h=intersectRaySegment(o,d,a,b);if(h)hits.push({...h,type:'wall'})}
  if(!shutterOpen){let h=intersectRaySegment(o,d,V(GATE,78),V(GATE,F-47));if(h)hits.push({...h,type:'shutter'})}
  mirrors.forEach((m,i)=>{if(i===lastId)return;const angle=positions?m.base+rad((positions[i]-solution[i])*32):m.angle,tan=V(Math.cos(angle),Math.sin(angle)),a=V(m.pos.x-34*tan.x,m.pos.y-34*tan.y),b=V(m.pos.x+34*tan.x,m.pos.y+34*tan.y),h=intersectRaySegment(o,d,a,b);if(h)hits.push({...h,type:'mirror',id:i,tan})});
  const rh=rayCircle(o,d,receiver,27);if(rh)hits.push({...rh,type:'receiver'});hits.sort((a,b)=>a.t-b.t);let h=hits[0];if(!h)break;
  path.push({a:o,b:h.point,hit:h.type,id:h.id});
  if(h.type==='receiver'){hitReceiver=true;break}if(h.type==='shutter'){blocked=true;break}if(h.type!=='mirror')break;
  visited.push(h.id);d=unit(V(2*dot(d,h.tan)*h.tan.x-d.x,2*dot(d,h.tan)*h.tan.y-d.y));o=V(h.point.x+d.x*.02,h.point.y+d.y*.02);lastId=h.id;
 }
 return {path,visited,blocked,hitReceiver,valid:hitReceiver&&visited.length===3&&visited.every((x,i)=>x===i)&&shutterOpen};
}
function mirrorNear(){return mirrors.findIndex(m=>Math.abs(p.x-m.pos.x)<65)}
function setMirror(i){let m=mirrors[i];m.position=(m.position+1)%3;m.target=m.base+rad((m.position-solution[i])*32);m.flash=s.t+.4;s.turns++;say('Зеркало '+letters[i]+' • руна '+roman[m.position]+'; свет меняет направление.',1.4)}
function idx(A,t,once=false){let v=Math.floor(Math.max(0,t)*A.fps);return once?Math.min(v,A.frames.length-1):v%A.frames.length}
function draw(A,r,x,y,w,h,flip=false,alpha=1){g.save();g.globalAlpha=alpha;if(flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(A.im,r.x,r.y,r.w,r.h,0,0,w,h)}else g.drawImage(A.im,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()}
function man(name,t,once=false,alpha=1){let A=maria[name]||maria.idle,r=A.frames[idx(A,t,once)];draw(A,r,p.x-r.w/2,p.y-r.h,r.w,r.h,false,alpha)}
function kitten(name,t,once=false,rev=false){let A=cat[name],i=idx(A,t,once);if(rev)i=A.frames.length-1-i;let r=A.frames[i],sc=.202;draw(A,r,k.x-128*sc,k.y-216*sc,256*sc,256*sc,k.dir<0)}
const SOURCE=.202*145/152,BAG_REMOVE='backpack_remove_empty_R',BAG_DON='backpack_don_full_R';
const releaseBottom=[752,752,752,752,752,752,752,752,752,752,752,751,750,748,742,733,726,718,713,709,708,708,708,708,708,708,708,708,708,708,708,708,708,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710];
const standBottom=[848,848,848,848,848,848,848,848,849,855,866,883,910,930,967,985,997,999,999,999,999,1003,1003,1003,1003];
function catDuration(n){return cat[n].frames.length/cat[n].fps}
function renderRelease(t){let a=cat.release,i=idx(a,t,true),r=a.frames[i];draw(a,r,p.x-576*SOURCE,F-releaseBottom[Math.min(i,releaseBottom.length-1)]*SOURCE,1152*SOURCE,768*SOURCE,p.dir<0)}
function renderStand(t){let a=cat.stand,i=idx(a,t,true),r=a.frames[i],sc=.7422512234910277*SOURCE;draw(a,r,p.x+(149.4567699836868-576)*SOURCE,F-standBottom[Math.min(i,standBottom.length-1)]*sc,1152*sc,1024*sc,p.dir<0)}
function bagReady(){return Boolean(bags[BAG_REMOVE]&&bags[BAG_DON]&&ArchiMotion.ready('rise'))}
function bagDuration(n){return bags[n].frames.length/bags[n].fps}
function bagFrame(n,t){ArchiBagReturn.drawBag(g,bags[n],t,p.x,p.y,s.returnInfo?.side||p.dir||1,145)}
function drawArchi(){
  const drawLegacy=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>kitten(n,t,once,rev));
  if(s.phase==="return_enter"){if(s.returnInfo?.entryStage==="walk")shadow(k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,s.returnInfo,drawLegacy);return}
  shadow(k.x,k.y,11);
  if(s.phase==="play"&&bagCue.drawCat(g,k.x,k.y))return;
  drawLegacy();
}
function bagBounds(x=p.x){let blocks=[];if(s.gate<.98)blocks.push([GATE-55,GATE+55]);return ArchiBagReturn.floorBounds(x,45,s.exitOpen>.98?WORLD-55:EXIT-46,blocks)}
function releaseFacing(){return ArchiBagReturn.releaseSide(p,bagBounds(),(818-576)*SOURCE)}
function safeRelease(){return bagReady()&&s.phase==='play'&&s.catInBag&&!s.released&&s.active==='maria'&&p.ground&&Math.abs(p.y-F)<3&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!releaseFacing()}
function canReturn(){const b=bagBounds();return bagReady()&&s.phase==='play'&&s.released&&!s.catInBag&&s.standAge<0&&!motion.jump&&!motion.crouch&&!!b&&ArchiBagReturn.canApproach(p,k,{floor:F,...b})&&!["jump","paw","sniff","edge_refuse","crawl","crawl_hold"].includes(k.mode)}
function startReturn(){
  bagCue.clear();motion.reset();state(p,"idle");
  s.returnInfo=ArchiBagReturn.begin(p,k,{floor:F,...bagBounds(),removeClip:bags[BAG_REMOVE]});
  p.dir=s.returnInfo.side;s.insideBag=false;s.catVisible=true;
  phase("return_align");
}
function updateReturn(dt){
  const opt={...catOptions(),run:false};
  ArchiBagReturn.step(s.returnInfo,dt,{phase:s.phase,phaseT:s.phaseT,p,k,floor:F,options:opt,
    removeDuration:bagDuration(BAG_REMOVE),donDuration:bagDuration(BAG_DON),
    setPhase:phase,stepCat:(d,dir)=>ArchiMotion.update(k,d,dir,opt),
    setVisible:v=>s.catVisible=v,setInside:v=>s.insideBag=v,
    finish:()=>{s.catInBag=true;s.insideBag=true;s.catVisible=false;s.released=false;s.returnCount++;
      s.active="maria";s.reunited=true;s.returnIdleUntil=s.t+.22;k.x=p.x;k.y=F;k.mode="seated";
      k.queued=null;k.jumpStart=undefined;k.jumpEnd=undefined;k.edge=false;motion.reset();state(p,"idle");bagCue.clear(true);phase("play");say('Арчи снова в рюкзаке!',2);
    }
  });
}
function updateBagCue(dt){
  if(!s.released||s.catInBag||s.phase!=="play"){bagCue.clear(true);return}
  const dist=Math.abs(k.x-p.x),side=ArchiBagReturn.sideOf(p,k);
  bagCue.update(dt,{eligible:canReturn(),dist,active:s.active,side,
    canReact:s.active==="cat"||["seat","seated","sit","stand","idle"].includes(k.mode)});
}
function catOptions(){return {floor:F,min:45,max:s.exitOpen>.98?WORLD-55:EXIT-46,gate:GATE,gateClosed:s.gate<.98,run:run(),refuse:false,legacyRise:catDuration('rise'),onPaw:()=>{if(!s.switch&&s.catCrawled&&s.catCrossed&&Math.abs(k.x-SWITCH)<39){s.switch=true;say('Щит поднимается — свет и Мария могут пройти!',3.4)}},onSniff:()=>say('Арчи нашёл след механизма под решёткой.',2.6)}}
function catStep(dt,d){let opt=catOptions();if(s.active==='cat'){
 if(sniff)ArchiMotion.request(k,'sniff');if(jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,'jump');
 if(interact&&!s.switch&&Math.abs(k.x-SWITCH)<37&&s.catCrossed){k.dir=1;ArchiMotion.request(k,'paw')}
 }
 ArchiMotion.update(k,dt,d,opt);if(k.mode==='crawl'&&Math.abs(k.x-GATE)<85)s.catCrawled=true;if(s.catCrawled&&k.x>GATE+130)s.catCrossed=true;
}
function mariaStep(dt,d){if(s.standAge>=0)return;const previous=p.x,m=motion.drive(dt,{dir:d,run:run(),crouch:keys.has("c")||keys.has("arrowdown"),jump,ground:p.ground,x:p.x,y:p.y,vy:p.vy,active:s.active==='maria'});p.dir=m.dir;if(m.launch&&p.ground){p.vy=-m.velocity;p.ground=false;state(p,'jump')}
 let nx=clamp(p.x+m.dx,32,WORLD-33);if(s.gate<.98){if(p.x<=GATE-55&&nx>GATE-55)nx=GATE-55;if(p.x>=GATE+55&&nx<GATE+55)nx=GATE+55}if(s.exitOpen<.98&&p.x<=EXIT-39&&nx>EXIT-39)nx=EXIT-39;
 p.x=nx;if(!p.ground){p.vy+=motion.gravity()*dt;p.y+=p.vy*dt;if(p.vy>=0&&p.y>=F){p.y=F;p.vy=0;p.ground=true;state(p,'idle')}}else state(p,m.mode);p.previousX=p.x;motion.finish(dt,{x:p.x,y:p.y,vy:p.vy,ground:p.ground,actualDx:p.x-previous});
 if(interact&&s.active==='maria'&&p.ground){let i=mirrorNear();if(i>=0)setMirror(i);else if(Math.abs(p.x-SWITCH)<65&&!s.switch)say('Кнопка за узким проёмом: только Арчи может её нажать.');else if(Math.abs(p.x-EXIT)<92){if(s.receiver&&s.switch&&s.catInBag&&s.returnCount>0&&s.exitOpen>.98){phase('exit');s.exitStart=p.x}else say('Нужны свет на кристалле и Арчи в рюкзаке.')}}
}
function update(dt){s.t+=dt;s.phaseT+=dt;p.age+=dt;k.age+=dt;let standing=(s.mariaStand??s.standAge??-1)>=0;if(motionPhase!==s.phase||motionActor!==s.active||motionStanding!==standing){motion.reset();motionPhase=s.phase;motionActor=s.active;motionStanding=standing;}if(s.done){if(new URLSearchParams(location.search).get("from")==="clockwork"&&s.catInBag&&s.phaseT>2.8)location.href="scene09-audio.html?from=mirrors";return;}
 if(s.phase.startsWith('return_')){updateReturn(dt);return}if(s.phase==='exit'){p.x=lerp(s.exitStart,EXIT,smooth(clamp(s.phaseT/.8,0,1)));state(p,'walk');if(s.phaseT>1.8){s.done=true;phase('complete')}return}
 if(s.phase==='release'){if(s.phaseT>=catDuration('release')){s.released=true;s.catInBag=false;s.catVisible=true;s.active='cat';bagCue.clear(true);bagCue.inside=true;k.x=p.x+p.dir*(818-576)*SOURCE;k.dir=p.dir;k.y=F;k.mode='seated';k.age=0;k.seatNew=false;k.queued=null;k.edge=false;k.jumpStart=undefined;s.standAge=0;phase('play')}return}
 if(s.standAge>=0){s.standAge+=dt;if(s.standAge>=catDuration('stand')){s.standAge=-1;state(p,'idle')}}
 if(bagEdge&&canReturn()){startReturn();return}if(bagEdge&&safeRelease()){p.dir=releaseFacing();s.catVisible=false;s.reunited=false;phase('release');return}if(bagEdge&&s.released)say('Подойдите Арчи к Марии на открытом полу, после кнопки.');else if(bagEdge&&s.catInBag&&!safeRelease())say('Для выпуска Арчи отойдите от щита к свободному полу.',2.6);
 if(swap&&s.released&&s.standAge<0)s.active=s.active==='maria'?'cat':'maria';if(s.switch)s.gate=Math.min(1,s.gate+dt*.75);
 mirrors.forEach(m=>{m.angle=lerp(m.angle,m.target,1-Math.exp(-dt*12));if(Math.abs(m.angle-m.target)<.002)m.angle=m.target});
 let ray=trace();s.beam=ray.path;s.visited=ray.visited;s.blocked=ray.blocked;
 let stable=mirrors.every(m=>Math.abs(m.angle-m.target)<.01);s.receiverCharge=clamp(s.receiverCharge+(ray.valid&&stable?dt*1.6:-dt*2),0,1);s.receiver=s.receiverCharge>.995;s.exitOpen=clamp(s.exitOpen+(s.receiver?dt*.8:-dt*.8),0,1);
 let d=movement();if(s.active==='cat'){catStep(dt,d);mariaStep(dt,0)}else{mariaStep(dt,d);if(s.released)catStep(dt,0)}
 updateBagCue(dt);if(s.catInBag){k.x=p.x;k.y=F}
}
function shadow(x,y,r){g.fillStyle='#06101b77';g.beginPath();g.ellipse(x,y+2,r,3,0,0,Math.PI*2);g.fill()}
function glow(x,y,r,c,a=.6){let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'#00000000');g.save();g.globalCompositeOperation='screen';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
function torch(x,y,i){let v=.87+.1*Math.sin(s.t*17+i)+.09*Math.sin(s.t*27+i*3);glow(x,y,66*v,'#ffb35a9a',.6);g.save();g.translate(x,y);g.scale(v,v);g.fillStyle='#ffa354';g.beginPath();g.moveTo(-5,8);g.quadraticCurveTo(-8,-2,0,-18);g.quadraticCurveTo(8,0,4,8);g.fill();g.fillStyle='#fff7bf';g.beginPath();g.ellipse(0,1,2.4,6,0,0,Math.PI*2);g.fill();g.restore()}
function label(x,y,text,color='#ecd9ac',size=13){g.save();g.font='600 '+size+'px system-ui';g.textAlign='center';let w=g.measureText(text).width+18;g.fillStyle='#111b2bd9';g.strokeStyle='#7d97b9a0';g.beginPath();g.roundRect(x-w/2,y-14,w,22,4);g.fill();g.stroke();g.fillStyle=color;g.fillText(text,x,y+1);g.restore()}
function metal(x,y,w,h){let grad=g.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#2d343b');grad.addColorStop(.24,'#ad986b');grad.addColorStop(.43,'#5a5346');grad.addColorStop(.7,'#c7af79');grad.addColorStop(1,'#30363b');g.fillStyle=grad;g.strokeStyle='#d2b88a';g.lineWidth=1.5;g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h)}
function pedestal(m,i){let x=m.pos.x,y=m.pos.y;
 // Ornate generated crank base anchors the mirror to the stone floor; a slender cast-brass shaft
 // adapts to the exact optical height rather than stretching the original prop art.
 const bottom=F-47,top=y+7;
 if(art.base){let w=112,h=w*art.base.height/art.base.width;g.drawImage(art.base,x-w/2,F-h,w,h)}else metal(x-38,F-28,76,28);
 const grad=g.createLinearGradient(x-13,0,x+13,0);grad.addColorStop(0,'#262632');grad.addColorStop(.21,'#7c683e');grad.addColorStop(.45,'#e1c38b');grad.addColorStop(.62,'#8a6c38');grad.addColorStop(1,'#302b2a');g.fillStyle=grad;g.strokeStyle='#8c7755';g.lineWidth=1.25;g.beginPath();g.moveTo(x-15,bottom);g.lineTo(x-8,top);g.lineTo(x+8,top);g.lineTo(x+15,bottom);g.closePath();g.fill();g.stroke();
 for(let yy=top+20;yy<bottom-18;yy+=43){g.fillStyle='#bd9b5b';g.beginPath();g.ellipse(x,yy,12,4,0,0,Math.PI*2);g.fill();g.fillStyle='#49371f';g.beginPath();g.ellipse(x,yy+3,10,2,0,0,Math.PI*2);g.fill()}
 metal(x-21,top+10,42,7);metal(x-34,F-80,68,24);for(let n=0;n<3;n++){let px=x-22+n*22;g.fillStyle=n===m.position?'#b8e4ed':'#26333b';g.beginPath();g.ellipse(px,F-68,7,6,0,0,Math.PI*2);g.fill();g.strokeStyle=n===m.position?'#f4fcff':'#8c978c';g.stroke();g.fillStyle=n===m.position?'#17324c':'#d0c8a9';g.font='bold 8px system-ui';g.textAlign='center';g.fillText(roman[n],px,F-65)}
 // The genuine oval frame rotates about the same pivot as the finite reflecting line.
 g.save();g.translate(x,y);g.rotate(m.angle+Math.PI/2);if(art.mirror)g.drawImage(art.mirror,-30,-47,60,94);else{g.fillStyle='#adcfe1';g.strokeStyle='#c8ad75';g.lineWidth=4;g.beginPath();g.ellipse(0,0,23,42,0,0,Math.PI*2);g.fill();g.stroke()}
 // A luminous central long axis is the actual reflective plane used by ray intersection.
 g.strokeStyle='#e3f6ffcc';g.shadowColor='#9edfff';g.shadowBlur=5;g.lineWidth=1.5;g.beginPath();g.moveTo(0,-34);g.lineTo(0,34);g.stroke();g.shadowBlur=0;g.restore();
 if(s.visited?.includes(i))glow(x,y,54,'#91e4ff92',.8);if(s.t<m.flash)glow(x,F-68,36,'#fadd9e88',.8);label(x,F-108,'ЗЕРКАЛО '+letters[i], '#e0edff',13);
 // The glimmer repeats twice at medium distance, stops close to Maria.
 let dist=Math.abs(p.x-x);if(dist>82&&dist<390){let f=(s.t+i*.55)%4;if(f<.36||f>.58&&f<.94){let a=Math.sin(Math.PI*((f<.36?f:f-.58)/.36));g.save();g.globalAlpha=Math.max(0,a);g.fillStyle='#f5fbff';g.beginPath();g.moveTo(x+36,y-14);g.lineTo(x+38,y-4);g.lineTo(x+48,y-2);g.lineTo(x+38,y);g.lineTo(x+36,y+11);g.lineTo(x+34,y);g.lineTo(x+24,y-2);g.lineTo(x+34,y-4);g.closePath();g.fill();g.restore()}}
}
function crystal(x,y,isReceiver){let live=isReceiver?s.receiverCharge:1;glow(x,y,76,'#90dfffaa',.35+.5*live);if(isReceiver&&art.receiver){g.save();g.filter='brightness('+(.68+.48*live)+')';g.drawImage(art.receiver,x-43,y-43,86,86);g.restore()}else if(!isReceiver&&art.source){let w=68,h=w*art.source.height/art.source.width;g.drawImage(art.source,x-w/2,y-h*.42,w,h)}else{g.fillStyle='#9ed2ed';g.strokeStyle='#d2ecff';g.lineWidth=2;g.beginPath();g.moveTo(x,y-29);g.lineTo(x+23,y-7);g.lineTo(x+12,y+21);g.lineTo(x,y+31);g.lineTo(x-16,y+18);g.lineTo(x-22,y-7);g.closePath();g.fill();g.stroke()}
 label(x,y+64,isReceiver?'ПРИЁМНЫЙ КРИСТАЛЛ':'ЛУННЫЙ ИСТОЧНИК');if(isReceiver){g.fillStyle='#1d3043';g.fillRect(x-36,y+77,72,5);g.fillStyle='#c4eeff';g.fillRect(x-36,y+77,72*live,5)}}
function beam(){for(let i=0;i<s.beam.length;i++){let b=s.beam[i];g.save();g.lineCap='round';g.shadowColor='#88cfff';g.shadowBlur=15;g.strokeStyle='#78bdff45';g.lineWidth=11;g.beginPath();g.moveTo(b.a.x,b.a.y);g.lineTo(b.b.x,b.b.y);g.stroke();g.shadowBlur=4;g.strokeStyle='#bcf5ff';g.lineWidth=2.4;g.stroke();g.restore();let z=((s.t*.66+i*.28)%1);glow(lerp(b.a.x,b.b.x,z),lerp(b.a.y,b.b.y,z),13,'#dcf7ff99',.7);if(b.hit==='shutter'||b.hit==='wall'){glow(b.b.x,b.b.y,45,b.hit==='shutter'?'#ffcd849e':'#8ad6ff88',.8)}}}
function gate(){let opening=44+245*s.gate,top=F-opening;g.save();g.beginPath();g.rect(GATE-56,78,112,F-78);g.clip();if(art.grate)g.drawImage(art.grate,GATE-56,top-390,112,390);else metal(GATE-54,top-380,108,380);if(s.gate<.98){let q=g.createLinearGradient(GATE-52,top-322,GATE+52,top);q.addColorStop(0,'#51617bc0');q.addColorStop(.5,'#32445bce');q.addColorStop(1,'#98aabb96');g.fillStyle=q;g.fillRect(GATE-55,78,110,top-78);g.strokeStyle='#b7c8dd';g.lineWidth=2;g.strokeRect(GATE-55,78,110,top-78)}g.restore();metal(GATE-67,78,12,F-78);metal(GATE+55,78,12,F-78);if(s.gate<.98){g.fillStyle='#17263d80';g.fillRect(GATE-54,F-44,108,44);label(GATE,F-57,'ТОЛЬКО АРЧИ','#efdeb3',12);label(GATE,98,'ЗАЩИТНЫЙ ЩИТ','#d9e7fa',12)}else label(GATE,98,'ЩИТ ПОДНЯТ','#aee9b7',12)}
function switchDraw(){let x=SWITCH;if(art.switch)g.drawImage(art.switch,x-27,F-27+(s.switch?3:0),54,30);else metal(x-24,F-20,48,20);glow(x,F-12,38,s.switch?'#a9fa9a9e':'#ffce8aaa',.7);label(x,F-40,s.switch?'КНОПКА ВКЛЮЧЕНА':'КНОПКА АРЧИ',s.switch?'#b8f3ba':'#f1d0a6',12)}
function finalGate(){let x=EXIT,y=F-235*s.exitOpen;g.save();g.beginPath();g.rect(x-53,F-260,106,261);g.clip();if(art.grate)g.drawImage(art.grate,x-48,y-260,96,260);else metal(x-48,y-260,96,260);g.restore();metal(x-60,F-260,12,260);metal(x+48,F-260,12,260);if(s.exitOpen>.98)glow(x,F-85,86,'#a5eac9aa',.6);label(x,F-275,s.exitOpen>.98?'ВЫХОД ОТКРЫТ':'ЗАПЕРТО',s.exitOpen>.98?'#b9efca':'#e6c6a9',12)}
function decor(){for(let x of [78,578,1129,1583,2123,2544]){torch(x,355,x/10)}if(art.table){let x=1165,w=125,h=w*art.table.height/art.table.width;g.drawImage(art.table,x-w/2,F-20-h,w,h);if(art.bottle){let bh=28,bw=bh*art.bottle.width/art.bottle.height;g.drawImage(art.bottle,x-28,F-20-h-bh+3,bw,bh)}if(art.glass){let gh=20,gw=gh*art.glass.width/art.glass.height;g.drawImage(art.glass,x+7,F-20-h-gh+3,gw,gh)}}}
function render(){let a=s.active==='cat'&&!s.phase.startsWith('return_')?k:p;let target=clamp(a.x-W*.43,0,WORLD-W);s.cam=lerp(s.cam,target,.115);g.fillStyle='#101727';g.fillRect(0,0,W,H);
 // The approved panorama is treated as the architectural plane. Subtle distant light haze moves slower.
 g.save();g.translate(-s.cam,0);if(art.pan){g.drawImage(art.pan,0,0,art.pan.width,art.pan.height,0,0,WORLD,750)}
 // Keeping the playable floor physically registered independent of any decorative art.
 g.fillStyle='#161c29a6';g.fillRect(0,F+8,WORLD,H-F);g.strokeStyle='#857d7280';g.lineWidth=2;g.beginPath();g.moveTo(0,F+5);g.lineTo(WORLD,F+5);g.stroke();
 decor();beam();mirrors.forEach(pedestal);crystal(source.x,source.y,false);crystal(receiver.x,receiver.y,true);gate();switchDraw();finalGate();
 if(s.phase==='release')renderRelease(s.phaseT);else if(s.phase.startsWith('return_')&&s.phase!=='return_align'){if(s.catVisible)drawArchi();if(s.phase==='return_remove')bagFrame(BAG_REMOVE,s.phaseT);else if(s.phase==='return_don')bagFrame(BAG_DON,s.phaseT);else bagFrame(BAG_REMOVE,bagDuration(BAG_REMOVE))}else{
 if(!s.done){if(p.ground)shadow(p.x,p.y,25);if(s.standAge>=0)renderStand(s.standAge);else if(s.returnIdleUntil>s.t&&p.mode==='idle')bagFrame(BAG_DON,bagDuration(BAG_DON));else if(!bagCue.drawMaria(g,p.x,p.y)){let suffix=p.dir>0?'R':'L',n=p.mode==='walk'?'walk_'+suffix:p.mode==='run'?'run_'+suffix:p.mode==='jump'?'jump_'+suffix:'idle';motion.draw(g,p.x,p.y,{alpha:s.phase==='exit'?clamp(1-s.phaseT/1.6,0,1):1,exit:s.phase==='exit',exitTime:s.phaseT,exitDir:p.x>=s.exitStart?1:-1,empty:!s.catInBag})}}if(s.released&&s.catVisible)drawArchi();}
 if(!s.done&&s.phase==='play'){g.strokeStyle='#cbeaff99';g.lineWidth=1;g.beginPath();g.ellipse(a.x,a.y+3,s.active==='cat'?12:25,4,0,0,Math.PI*2);g.stroke()}
 g.restore();
 // Floating dust at .3 parallax and faint foreground iron cobwebs at 1.28 — does not hide characters.
 g.save();for(let i=0;i<32;i++){let x=((i*203-s.cam*.30+s.t*(i%3+2))%(W+80)+W+80)%(W+80)-40,y=110+(i*61)%345;g.fillStyle='rgba(190,219,255,'+(.10+.10*Math.sin(s.t+i))+')';g.fillRect(x,y,1.4,1.4)}g.globalAlpha=.32;let off=(s.cam*1.28)%630;for(let i=-1;i<4;i++){let x=i*630-off;g.strokeStyle='#b9bdbe';g.lineWidth=.8;for(let j=0;j<4;j++){g.beginPath();g.moveTo(x,655+j*12);g.quadraticCurveTo(x+48,714-j*7,x+112,704-j*6);g.stroke()}}g.restore();
 by('hud').innerHTML='08 • Зал лунных зеркал &nbsp; <strong>'+(s.active==='cat'?'🐾 Арчи':'Мария')+'</strong> &nbsp; Соберите цепь отражений и откройте путь.';
 by('puzzles').innerHTML=mirrors.map((m,i)=>'<span class="'+(s.visited?.includes(i+1)||i===2&&s.receiver?'ok':s.visited?.includes(i)?'lit':'')+'">'+letters[i]+' · '+roman[m.position]+'</span>').join('')+'<span class="'+(s.switch?'ok':'')+'">Щит '+(s.switch?'✓':'×')+'</span><span class="'+(s.receiver?'ok':'')+'">Кристалл '+(s.receiver?'✓':'×')+'</span>';
 by('help').innerHTML='<kbd>A D / ← →</kbd> движение &nbsp; <kbd>C / ↓</kbd> присед &nbsp; <kbd>Shift</kbd> бег &nbsp; <kbd>Space</kbd> прыжок &nbsp; <kbd>Tab</kbd> герой &nbsp; <kbd>E</kbd> зеркало / кнопка / выход &nbsp; <kbd>R</kbd> выпустить / вернуть Арчи &nbsp; <kbd>Q</kbd> нюхать';
 let hint=s.phase==='release'?'Мария открывает рюкзак…':s.phase.startsWith('return_')?'Арчи возвращается в рюкзак…':canReturn()?'R • вернуть Арчи в рюкзак':s.until>s.t?s.msg:s.active==='maria'&&s.catInBag&&!s.switch&&(s.blocked||Math.abs(p.x-GATE)<185)?(safeRelease()?'Луч упирается в щит. R • выпустить Арчи здесь.':'Отойдите влево к зеркалу II, затем R • выпустить Арчи.'):s.active==='maria'&&mirrorNear()>=0?'E • повернуть зеркало; свет должен попасть на следующее отражение.':s.active==='maria'&&Math.abs(p.x-GATE)<185&&!s.switch?'R • выпустить Арчи на открытом полу, затем проведите его под щитом.':s.active==='cat'&&!s.switch&&Math.abs(k.x-SWITCH)<45?'E • нажать кнопку лапкой':s.active==='cat'&&s.switch?'Tab • Мария пройдёт через поднятый щит; затем подойдите к ней и R.':s.active==='maria'&&s.receiver&&!s.catInBag?'Кристалл светится. Верните Арчи, затем к выходу.':s.active==='maria'&&s.receiver&&s.catInBag?'Свет открыл ворота! Идите направо, E у выхода.':s.active==='maria'&&s.beam.length&&s.blocked?'Луч упирается в щит. Арчи может открыть его снизу.':s.active==='maria'&&p.x<430?'Лунный луч должен пройти через все три зеркала. Следуйте за ним направо.':'';
 by('hint').textContent=hint;by('hint').style.display=hint&&!s.done&&s.phase!=='exit'?'block':'none';if(s.done){g.fillStyle='#0a1422d8';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#d6f0ff';g.font='bold 44px Georgia';g.fillText('Зеркала пробудили замок!',W/2,H/2-24);g.font='19px system-ui';g.fillText('Все три зеркала образуют цепь • щит открыт • Арчи в рюкзаке',W/2,H/2+24);g.fillStyle='#a5d6e5';g.font='15px system-ui';g.fillText('Поворотов зеркал: '+s.turns,W/2,H/2+57);g.textAlign='left'}
}
function clearEdges(){interact=swap=jump=bagEdge=sniff=false}
function tick(t){let dt=clamp((t-last)/1000,0,.045);last=t;update(dt);render();clearEdges();requestAnimationFrame(tick)}
function input(key,on){let x=key.toLowerCase();if(on){if(!keys.has(x)){if(x==='e')interact=true;if(x==='tab')swap=true;if(x===' '||x==='w'||x==='arrowup')jump=true;if(x==='r')bagEdge=true;if(x==='q')sniff=true}keys.add(x)}else keys.delete(x)}
addEventListener('keydown',e=>{if([' ','tab','arrowleft','arrowright','arrowup','arrowdown'].includes(ArchibaldInput.key(e)))e.preventDefault();input(ArchibaldInput.key(e),true)});addEventListener('keyup',e=>input(ArchibaldInput.key(e),false));addEventListener('blur',()=>keys.clear());by('restart').onclick=()=>location.reload();
async function initialize(){try{art.pan=await load('scene08-assets/panorama-hq.png');s.panorama='dedicated'}catch{art.pan=await load('../concepts/scene-03-fall-and-dungeon/scene-04-dungeon-panorama.png');s.panorama='fallback'}
 await Promise.all(Object.entries(window.dungeonExisting).filter(([k])=>['idle','walk_R','walk_L','run_R','run_L','jump_R','jump_L','jump_stand'].includes(k)).map(async([n,v])=>maria[n]={...v,im:await load('dungeon-assets/'+v.file)}));await Promise.all(Object.entries(window.scene05Cat).filter(([k])=>['rise','walk','seated','release','stand'].includes(k)).map(async([n,v])=>cat[n]={...v,im:await load('scene05-assets/'+v.file)}));await Promise.all(Object.entries({table:'carved_table',glass:'wine_glass',bottle:'green_bottle',switch:'pressure_switch',grate:'iron_portcullis',base:'mirror_pedestal',mirror:'mirror_oval',source:'moon_crystal',receiver:'moon_receiver'}).map(async([k,v])=>art[k]=await load('generated/props/'+v+'.png')));
 await Promise.all(Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{let m=v.meta||{};bags[n]={im:await load(v.path),frames:v.frames.map(f=>f.rect),fps:m.fps||12,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}));await Promise.all([ArchiMotion.load(load),MariaTerrainMotion.load(),ArchiBagReturn.load(load)]);s.ready=true;last=performance.now();requestAnimationFrame(tick)}
window.scene08Test={state:()=>({...s,p:{...p},mariaMotion:motion.info(),k:{...k},positions:mirrors.map(m=>m.position),angles:mirrors.map(m=>m.angle),beamResult:trace(),bagReady:bagReady(),loadedProps:Object.keys(art),canReturn:canReturn(),bagCue:bagCue.info(),bagReturnAssets:ArchiBagReturn.loaded(),loadedCat:ArchiMotion.loaded(),constants:{F,WORLD,GATE,SWITCH,EXIT,mirrors:locations}}),key:input,step:(n=1)=>{for(let i=0;i<n;i++){update(1/60);window.LateAudio?.sample?.();clearEdges()}render()},enumerate:()=>{let out=[];for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){let pos=[a,b,c];out.push({pos,closed:trace(pos,false).valid,open:trace(pos,true).valid,hits:trace(pos,true).visited,blocked:trace(pos,false).blocked})}return out}};
initialize().catch(e=>{by('hud').textContent='Ошибка загрузки: '+e.message;console.error(e)});
})();
