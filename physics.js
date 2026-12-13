'use strict';
// Coordinates in standing heights of Maria. Y points up. Rendering never moves a collision surface.
const STEP=1/240, WIDTH=17.4, STOREY=3.82, FINISH=16.14;
function unitSize(zoom,w=1600,h=900){return Math.min(h*.51,w*.705)*zoom/100}
const gaps=[[3.78,4.62],[10.72,11.77],null], ropes=[16.25,1.1];
const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
const moves=['jump_front','jump_walk_left','jump_walk_right','jump_run_left','jump_run_right'];
const LR=n=>n<0?'left':'right';
const defaults={zoom:50,walk:0.80,run:2.4,short:.54,long:1.55,arc:.36,climb:1.03,hints:true,turnWalk:30,turnRun:40};
const axis={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};
const STOP_DELAY=.16, RUN_MEMORY=.15;
const rates={turn_walk_left:30,turn_walk_right:30,turn_run_left:40,turn_run_right:40,custom_anim_kanat:20};
function pace(k){return rates[k]||META[k].fps}
function count(k){return k==='turn_run_left'?16:META[k].n}
function gapAt(f,x){let g=gaps[f];return g&&x>g[0]+.055&&x<g[1]-.055}
function nearRope(f,x){return ropes.findIndex((r,i)=>(i===f||i+1===f)&&Math.abs(x-r)<.38)}
function routeCoins(){
 return gaps.slice(0,2).flatMap(([a,b],f)=>[0,1,2].map(i=>({x:a+(b-a)*(.1+.4*i),y:f*STOREY+(i===1?.53:.39),floor:f,taken:false})))
}
class Castle{
 constructor(options={}){this.cfg={...defaults,...options};this.keys=new Set();this.reset()}
 reset(){
  this.time=0;this.coins=routeCoins();this.events=[];this.done=false;this.falls=0;
  this.turnCount=0;this.lastTurn=null;
  this.place(0,1.92);this.cameraX=0;this.cameraY=0
 }
 place(f,x){
  this.floor=f;this.y=f*STOREY;this.x=x;this.anchor={f,x};this.vx=0;this.vy=0;
  this.face=0;this.gait='walk';this.keys.clear();this.grace=0;this.blockRope=false;
  this.runUntil=-1;this.tap=0;this.pending=0;this.dir=0;this.done=false;this.pose('idle',FRONT)
 }
 retry(){const {f,x}=this.anchor;this.place(f,x);this.cameraX=limit(x-3,0,WIDTH-1600/unitSize(this.cfg.zoom));this.cameraY=this.y}
 pose(state,key,frame=key===FRONT?META[FRONT].firstIdle:1){this.state=state;this.key=key;this.t=0;this.fr=frame}
 press(key){
  if(this.keys.has(key))return;
  this.keys.add(key);
  if(axis[key]&&['move','brake','stop'].includes(this.state))this.tap=axis[key];
  if(key==='Space'&&!['climb','fall','jump','return'].includes(this.state))this.pending=.18;
 }
 release(key){this.keys.delete(key);if(['KeyS','KeyW','ArrowUp','ArrowDown'].includes(key))this.blockRope=false}
 input(){
  const held=(s,a)=>+(this.keys.has(s)||this.keys.has(a));
  // Set keeps keydown order. During overlap the newest direction wins.
  this.dir=0;
  for(const key of this.keys)if(axis[key])this.dir=axis[key];
  if(this.tap&&this.tap===-this.face)this.dir=this.tap;
  this.tap=0;
  this.up=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
  this.fast=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight');
  if(!this.up)this.blockRope=false
 }
 move(d,g,phase=0){
  this.face=d;this.gait=g;const k=g+'_'+LR(d);
  if(g==='run')this.runUntil=this.time+RUN_MEMORY;
  else if(this.state!=='move')this.runUntil=-1;
  this.pose('move',k,1+Math.floor(phase*count(k))%count(k));this.t=phase*count(k)/pace(k);
 }
 stop(){
  this.vx=0;
  if(this.face){this.pose('stop','turn_walk_'+LR(-this.face))}
  else this.pose('idle',FRONT)
 }
 turn(d,gait=this.gait){
  this.turnFrom=this.face;this.face=d;this.turnGait=this.gait=gait;
  const key='turn_'+gait+'_'+LR(d);
  this.turnRate=gait==='run'?this.cfg.turnRun:this.cfg.turnWalk;
  // A walk stop already plays the opening poses of this exact turn.
  const elapsed=this.state==='stop'&&this.key===key?Math.min(this.t,5.99/this.turnRate):0;
  this.pose('turn',key,Math.floor(elapsed*this.turnRate)+1);
  this.t=elapsed;this.turnCount++;
  this.lastTurn={key,n:count(key),rate:this.turnRate};
 }
 jump(){
  this.pending=0;const d=this.dir||(this.state==='move'?this.face:0);
  const run=d&&(this.fast||this.state==='move'&&this.gait==='run');
  const k=d?'jump_'+(run?'run_':'walk_')+LR(d):JUMP;
  const a=META[k].arc;this.pose('jump',k);
  // Same takeoff timing in either direction, despite the different number of anticipation poses.
  this.lead=d?(run?.105:.185):.21;
  this.flight=d?(run?.635:.46):.63;
  this.post=d?(run?.133:.16):.22;
  this.distance=d*(run?this.cfg.long:this.cfg.short);
  this.rise=d?(run?this.cfg.arc:.225):.405;
  this.liftX=this.x+d*(run?.20:.072);
  this.jumpX=this.x;this.face=d;this.gait=run?'run':'walk';this.grace=0
 }
 fly(dt){
  const u=(this.t-this.lead)/this.flight, k=this.key,a=META[k].arc,n=count(k);
  if(u<0){
   const f=this.t/this.lead;this.fr=1+Math.floor(f*(a.off-1));this.x=this.jumpX+(this.liftX-this.jumpX)*f;
   const gap=gaps[this.floor];
   if(gapAt(this.floor,this.x)&&gap)this.x=this.liftX=this.face>0?gap[0]+.05:gap[1]-.05;
  }else if(u<1){
   this.fr=a.off+Math.floor((a.touch-a.off)*u);
   this.x=this.liftX+u*this.distance;this.y=this.floor*STOREY+4*this.rise*u*(1-u);
   this.vx=this.distance/this.flight;
  }else{
   const t=this.t-this.lead-this.flight;
   if(t<dt+1e-8){
    this.y=this.floor*STOREY;this.x=this.liftX+this.distance;
    if(gapAt(this.floor,this.x)){this.fall(-4*this.rise/this.flight);return}
    this.events.push(['land',this.x,this.y])
   }
   this.fr=Math.min(n,a.touch+Math.floor(t/this.post*(n-a.touch+1)));
   const target=this.dir===this.face?this.dir*(this.fast?this.cfg.run:this.cfg.walk):0;
   this.vx+=(target-this.vx)*(1-Math.exp(-22*dt));this.x+=this.vx*dt;
   if(gapAt(this.floor,this.x)){this.fall(-.1);return}
   if(t>=this.post){
    if(!this.dir)this.stop();
    else if(this.face&&this.face!==this.dir)this.turn(this.dir);
    else this.move(this.dir,this.fast?'run':'walk')
   }
  }
 }
 fall(v){
  this.grace=0;this.pending=0;this.vy=v;this.vx*=.42;this.falls++;
  this.pose('fall',JUMP,META[JUMP].arc.touch-5)
 }
 climbing(dt){
  const i=this.rope,lo=i*STOREY,hi=lo+STOREY;
  const old=this.y;
  this.y=limit(this.y+this.up*dt*this.cfg.climb,lo,hi);
  this.x+=(ropes[i]-this.x)*(1-Math.exp(-dt*21));
  if(this.y!==old)this.climbFrame+=this.up*dt*20;
  this.fr=1+((Math.floor(this.climbFrame)%count(ROPE))+count(ROPE))%count(ROPE);
  if(this.y>=(lo+hi)/2)this.floor=i+1;else this.floor=i;
  if((this.up>0&&this.y>=hi)||(this.up<0&&this.y<=lo)){
   this.blockRope=true;this.x=ropes[i];this.face=0;this.anchor={f:this.floor,x:this.x};
   this.pose('idle',FRONT);this.events.push(['land',this.x,this.y])
  }
 }
 ground(dt){
  const d=this.dir, g=this.fast?'run':'walk',i=nearRope(this.floor,this.x);
  if(this.state!=='turn'&&!this.blockRope&&i!==-1&&((this.up>0&&i===this.floor)||(this.up<0&&i===this.floor-1))){
   this.pose('climb',ROPE);this.rope=i;this.climbFrame=0;this.vx=0;this.pending=0;this.grace=0;
   this.climbing(dt);return
  }
  if(this.state==='turn'){
   const n=count(this.key),r=Math.min(1,(this.t*this.turnRate+1e-8)/n);
   this.fr=Math.min(n,Math.floor(r*n)+1);
   this.vx=(this.turnGait==='run'?1.5:.52)*this.turnFrom*(1-2*r)*this.turnRate/pace(this.key);
   this.x+=this.vx*dt;
   if(this.pending)this.pending=.18;
   if(r>=1){
    if(!d)this.stop();else if(d!==this.face)this.turn(d);else this.move(d,g)
   }
  }else if(d&&d===-this.face&&['move','brake','stop'].includes(this.state)){
   this.turn(d,this.time<=this.runUntil?'run':this.gait);
  }else if(this.pending>0){
   this.jump();return
  }else if(d){
   if(this.state!=='move')this.move(d,g);
   if(this.fast)this.runUntil=this.time+RUN_MEMORY;
   if(this.gait!==g)this.move(d,g,(this.fr-1)/count(this.key));
   this.fr=1+Math.floor(this.t*pace(this.key))%count(this.key);
   const target=d*(this.fast?this.cfg.run:this.cfg.walk);
   this.vx+=(target-this.vx)*(1-Math.exp(-dt*26));this.x+=this.vx*dt
  }else{
   if(this.state==='idle'){
    this.fr=1+(META[FRONT].firstIdle-1+Math.floor(this.t*pace(FRONT)+1e-8))%count(FRONT)
   }
   if(this.state==='move'){
    if(this.time<=this.runUntil)this.gait='run';
    this.brakeFrame=this.fr;this.pose('brake',this.key,this.fr);
   }
   if(this.state==='brake'){
    const phase=Math.min(1,this.t/STOP_DELAY);
    this.fr=1+(this.brakeFrame-1+Math.floor(phase*(2-phase)*1.5))%count(this.key);
    this.vx*=Math.exp(-dt*30);this.x+=this.vx*dt;
    if(this.t>=STOP_DELAY)this.stop();
   }
   if(this.state==='stop'){
    this.fr=Math.min(6,Math.floor(this.t*this.cfg.turnWalk)+1);
    if(this.t*this.cfg.turnWalk>=6){this.face=0;this.pose('idle',FRONT)}
   }
  }
  this.grace=gapAt(this.floor,this.x)?this.grace+dt:0;
  if(this.grace>.064)this.fall(-.2)
 }
 step(dt){
  if(this.done)return;
  this.input();this.t+=dt;this.time+=dt;
  if(this.state==='climb')this.climbing(dt);
  else if(this.state==='jump')this.fly(dt);
  else if(this.state==='fall'){
   this.x+=this.vx*dt;this.vy-=8.3*dt;this.y+=this.vy*dt;
   if(this.floor===1&&this.y<=0){
    this.floor=0;this.y=0;this.vx=0;this.vy=0;this.anchor={f:0,x:this.x};
    this.events.push(['land',this.x,0]);this.stop()
   }else if(!this.floor&&this.y<-.78){
    this.events.push(['splash',this.x,-.42]);this.pose('return',JUMP,META[JUMP].arc.touch-3)
   }
  }else if(this.state==='return'){
   if(this.t>.33)this.retry();
  }else this.ground(dt);
  this.x=limit(this.x,.19,WIDTH-.19);
  this.pending=Math.max(0,this.pending-dt);
  if(!['fall','return'].includes(this.state)){
   for(let coin of this.coins)if(!coin.taken&&Math.abs(coin.x-this.x)<.16&&coin.y>=this.y-.08&&coin.y<this.y+.92){
    coin.taken=true;this.events.push(['gold',coin.x,coin.y])
   }
  }
  if(this.floor===2&&this.x>=FINISH&&this.state!=='jump'){
   this.done=true;this.events.push(['win',FINISH,2*STOREY]);this.pose('idle',FRONT)
  }
  const facing=this.state==='turn'?this.turnFrom*(1-2*this.t*this.turnRate/count(this.key)):(this.face||[1,-1,1][this.floor]);
  const lead=this.state==='climb'?.5:.5-.12*facing;
  const viewW=1600/unitSize(this.cfg.zoom);
  this.cameraX+=(limit(this.x-lead*viewW,0,WIDTH-viewW)-this.cameraX)*(1-Math.exp(-dt*6.6));
  const climb=this.state==='climb',targetY=climb?this.y:this.state==='fall'?Math.max(0,this.y+this.vy*.10):this.floor*STOREY;
  this.cameraY+=(targetY-this.cameraY)*(1-Math.exp(-dt*(climb?12:8.5)));
 }
}
