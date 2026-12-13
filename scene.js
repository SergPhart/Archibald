'use strict';
const assets={}, props={};
const fileWarnings=[],sourceFiles={};
function picture(path){
 return new Promise((ok,no)=>{
  const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error(path));im.src='./'+path;
 })
}
async function loadSheet(k){
 const a=META[k],jump=moves.includes(k),stem=a.file.replace(/\.[^.]+$/,'');
 let names=[stem+'.png',stem+'.webp'],best=null,warning='';

 if(k==='jump_run_right')names.push(stem+'(1).webp');
 for(let name of names){
  let pic;try{pic=await picture(name)}catch{continue}
  const W=pic.naturalWidth,H=pic.naturalHeight;
  if(jump){
   const w=W/a.n;
   if(Math.abs(w/H-a.w/a.h)>.015){
    warning='Пропущен '+name+' ('+W+' × '+H+'). Ожидается '+a.n+' кадров по '+a.w+' × '+a.h+' в ряд.';
    continue;
   }
   if(!best||H>best.H)best={name,pic,W,H,w};
   if(W>=a.n*a.w&&H>=a.h)break;
   continue;
  }else if(k===FRONT){
   if(W!==17920||H!==2048)continue;
  }else if(W!==a.w*a.n||H!==a.h)continue;
  sourceFiles[k]={name,W,H};assets[k]=pic;return
 }
 if(best){
  const {name,pic,W,H,w}=best,u=a.profile;
  const reduced=W<a.n*a.w||H<a.h;
  if(reduced)fileWarnings.push(name);
  sourceFiles[k]={name,W,H,reduced,warning};
  a.bases=u.bases.map(b=>b*H/u.h);a.anchors=u.anchors.map(v=>v*w);
  a.rects=a.source.map((_,i)=>({x:Math.round(w*i),w:Math.round(w*(i+1))-Math.round(w*i),y:0,h:H}));
  RIG[k]=[u.body*H/u.h,a.bases[0],w/2];
  a.w=w;a.h=H;assets[k]=pic;return
 }
 throw new Error(a.file)
}
async function loadAll(){
 await Promise.all([...Object.keys(META).map(loadSheet),...['hall','objects'].map(async k=>assets[k]=await picture('art/'+k+'.png'))]);
 // Draw the cutouts once, even when the sprites live on file:// and pixel read-back is restricted.
 for(let [k,[x,y,w,h,spans]] of Object.entries(cutouts)){
  let pic=document.createElement('canvas');pic.width=w;pic.height=h;
  const g=pic.getContext('2d');g.drawImage(assets.objects,x,y,w,h,0,0,w,h);
  const mask=document.createElement('canvas');mask.width=w;mask.height=h;
  const m=mask.getContext('2d');
  for(let i=0;i<spans.length;i+=3)m.fillRect(spans[i],spans[i+1],spans[i+2],1);
  g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);
  props[k]=pic;
 }
}
function oval(c,x,y,w,h,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
function glow(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(249,152,42,0)');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function fade(c,y,h,a,b){
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,y,1600,h)
}
function prop(c,key,x,base,h,flip=false){
 const a=props[key],w=h*a.width/a.height;
 c.save();c.translate(x,base);if(flip)c.scale(-1,1);c.drawImage(a,-w/2,-h,w,h);c.restore()
}
function lamp(c,x,y,len,t){
 c.save();c.translate(x,y-len);c.rotate(.018*Math.sin(t*1.25+x*.00025));
 c.strokeStyle='#483221';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(0,-1200);c.stroke();
 glow(c,0,len*.76,len*.56,'rgba(248,128,20,'+(.34+.037*Math.sin(t*3))+')');
 prop(c,'lamp',0,len,len);glow(c,0,len*.76,len*.19,'#fff6b05c');c.restore()
}
function masonry(c,left,right,floor,u,bottom){
 if(left>1600||right<0||floor>960||floor<-u*.65)return;
 const sc=u/395,cap=320*sc,H=208*sc,mid=right-left-2*cap;
 c.save();
 if(bottom){
  c.fillStyle='#182a2d';c.fillRect(left+76*sc,floor+H-1,right-left-152*sc,400);
  const old=c.globalAlpha;c.globalAlpha=.6;
  for(let x=left+76*sc;x<right-76*sc;){
   const w=Math.min(800*sc,right-76*sc-x);if(w<.01)break;
   c.drawImage(assets.objects,403,114,w/sc,140,x,floor+H-1,w,140*sc);x+=w;
  }c.globalAlpha=old;
 }
 c.beginPath();c.moveTo(left,floor);c.lineTo(right,floor);c.lineTo(right,floor+44*sc);
 c.lineTo(right-12*sc,floor+70*sc);c.quadraticCurveTo(right-71*sc,floor+92*sc,right-75*sc,floor+150*sc);
 c.lineTo(right-75*sc,floor+H);c.lineTo(left+75*sc,floor+H);c.lineTo(left+75*sc,floor+150*sc);
 c.quadraticCurveTo(left+71*sc,floor+92*sc,left+12*sc,floor+70*sc);c.lineTo(left,floor+44*sc);c.closePath();c.clip();
 c.drawImage(assets.objects,36,47,320,208,left,floor,cap+.4,H);
 c.drawImage(assets.objects,1418,47,320,208,right-cap-.4,floor,cap+.4,H);
 const n=Math.max(1,Math.round(mid/(1062*sc)));
 for(let j=0;j<n;j++){
  const p=left+cap+j*mid/n,w=mid/n;
  if(p+w<0||p>1600)continue;
  c.drawImage(assets.objects,356,47,1062,208,p-.55,floor,w+1.15,H);
 }
 const shade=c.createLinearGradient(0,floor,0,floor+H);
 shade.addColorStop(0,'#ffc25100');shade.addColorStop(.21,'#2815170f');shade.addColorStop(1,'#021e2c99');
 c.fillStyle=shade;c.fillRect(left+76*sc,floor,right-left-152*sc,H);
 c.restore()
}
function water(c,y,t){
 if(y>901||y<-260)return;
 fade(c,y,155,'#208c9acc','#062d40');c.fillStyle='#062d40';c.fillRect(0,y+153,1600,500);
 for(let i=1;i<110;i++){
  const x=(i*183.14+40*Math.sin(t+i))%1600,b=y+(i*29.357)%110;
  c.fillStyle=i%3?'#98f8f458':'#fff3b890';c.fillRect(x,b,26+Math.sin(i+t*2)*20,1.55)
 }
}
function cord(c,x,top,bot,u){
 if(x<-20||x>1620||bot<=top||bot<0||top>900)return;
 let s=u/745,dh=49*s;
 const y0=top+Math.max(0,Math.floor(-top/dh))*dh;
 for(let y=y0;y<Math.min(900,bot);y+=dh){
  const h=Math.min(dh,bot-y);if(h<=0)break;
  c.drawImage(assets[ROPE],245,964,25,Math.min(49,h/s),x-12*s,y,25*s,h+.38)
 }
}
function paw(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r/20,r/20);
 c.shadowColor='#572000a0';c.shadowBlur=6;c.shadowOffsetY=3;
 const g=c.createLinearGradient(-7,-17,6,17);
 ['#fff8b6','#ffcc43','#e57a09','#ffe67c'].forEach((col,i)=>g.addColorStop(i/3,col));
 oval(c,0,0,20,20,g);c.shadowBlur=0;c.shadowOffsetY=0;
 c.strokeStyle='#a45106';c.lineWidth=1.6;c.beginPath();c.arc(0,0,16.3,0,Math.PI*2);c.stroke();
 c.shadowColor='#fff5a8';c.shadowOffsetY=1;
 for(const [a,b] of [[-10,-3],[-4,-9],[4,-9],[10,-3]])oval(c,a,b,2.4,3.4,'#81410c');
 c.fillStyle='#81410c';c.beginPath();c.moveTo(-8,5);c.quadraticCurveTo(0,-8,8,5);c.bezierCurveTo(13,15,2,9,0,9);c.bezierCurveTo(-2,9,-13,15,-8,5);c.fill();
 c.restore()
}
function plaque(c,x,y,txt,size=21){
 c.save();c.font='600 '+size+'px "Segoe UI", "DejaVu Sans", sans-serif';
 const w=c.measureText(txt).width+36,h=size+22;
 c.fillStyle='#081b23e8';c.strokeStyle='#e7c384a0';c.lineWidth=1.5;
 c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,11);c.fill();c.stroke();
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffeaca';c.fillText(txt,x,y);c.restore()
}
function atmosphere(c,g,u,shift,t){
 // Continuous slow movement of the background, with a different elevation on each tier.
 const h=1360,w=h*1672/941,dx=shift*.35+120,dy=-402+g.cameraY*50;
 c.fillStyle='#0a303e';c.fillRect(0,0,1600,900);
 for(let i=0;i<=2;i++){
  const x=i*w-dx;if(x>1600||x+w<0)continue;
  c.save();c.translate(x+(i%2?w:0),dy);if(i%2)c.scale(-1,1);
  c.drawImage(assets.hall,-.7,0,w+1.4,h);c.restore()
 }
 const z=g.cameraY/STOREY;
 c.fillStyle='rgba(16,19,45,'+(.085+Math.sin(z*1.57)*.16)+')';c.fillRect(0,0,1600,900);
 fade(c,0,190,'#06131e7a','#06131e00');
 fade(c,460,440,'#08222a00','#02171ea6');
 for(let i=0;i<140;i++){
  const x=((i*197.13+Math.sin(i+t*.53)*14-shift*(.46+(i%5)*.064))%1650+1650)%1650-20;
  const y=((i*791.7-t*(3+i%11)+g.cameraY*u*.46)%936+936)%936-18;
  c.globalAlpha=.35+Math.sin(i+t*1.4)*.26;oval(c,x,y,1+i%3*.55,1+i%3*.55,i%3?'#ffe9b8':'#fff')
 }c.globalAlpha=1;
}
function draw(c,g,time,fx,show=true){
 const u=unitSize(g.cfg.zoom),shift=g.cameraX*u,ground=740+g.cameraY*u;
 const X=x=>x*u-shift,Y=y=>ground-y*u;
 const x=X(g.x),y=Y(g.y);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 atmosphere(c,g,u,shift,time);
 for(let i=0;i<3;i++){
  const base=Y(STOREY*i);if(base<-u*.7||base>900+2.5*u)continue;
  const doorX=X(i===2?FINISH:.66);
  if(i===2){
   glow(c,doorX,base-u*.7,1.43*u,'#ffd56e91');prop(c,'oak',doorX,base+3,u*1.65);
   lamp(c,doorX-.79*u,base-.74*u,.98*u,time);
  }
  for(const [j,z] of [[.58,1.04],[6.68,.78],[9.24,.92],[14.4,1.01],[16.92,.94]]){
   const loc=i===1?17.4-j-.55:i===2?j-.54:j;
   if(loc<0||(Math.abs(loc-FINISH)<.98&&i===2)||ropes.some(r=>Math.abs(r-loc)<.58&&i===1))continue;
   const bx=X(loc);if(bx<-300||bx>1900)continue;
   c.save();c.globalAlpha=.92;prop(c,'cask',bx,base+3,u*z*(i===1?.83:1),j<3);c.restore();
  }
  const spans=gaps[i]?[[-1.85,gaps[i][0]],[gaps[i][1],WIDTH+1.85]]:[[-1.85,WIDTH+1.85]];
  if(!i)water(c,base+u*.44,time);
  for(const [l,r] of spans)masonry(c,X(l),X(r),base,u,i===0);
  // Side arrows on the edge of each gallery.
  const sign=X(i===1?12.23:i===0?3.23:2.73);
  if(sign>-80&&sign<1680){
   c.save();c.translate(sign,base+.051*u);c.scale(i===1?-1:1,1);
   c.shadowColor='#46230c';c.shadowBlur=4;c.shadowOffsetY=1;
   c.strokeStyle='#ffedab';c.lineWidth=3.5;c.lineCap='round';
   c.beginPath();c.moveTo(-17,0);c.lineTo(17,0);c.moveTo(9,-6);c.lineTo(17,0);c.lineTo(9,6);c.stroke();c.restore()
  }
 }
 for(const [j,loc] of [1.34,6.55,11.68,16.22].entries()){
  const a=loc*u-shift*.82;
  if(a< -200||a>1800)continue;
  lamp(c,a,266+60*Math.sin(j*11.2)+28*Math.sin(g.cameraY),j%2?287:354,time);
 }
 const active=g.state==='climb';
 for(let i=0;i<2;i++){
  const cx=X(ropes[i]),top=Y((i+1)*STOREY+1.51),bot=Y(i*STOREY)-.048*u;
  if(cx<-100||cx>1700||top>930||bot<0)continue;
  const slot=Y((i+1)*STOREY);
  if(slot>-u&&slot<905){
   const l=c.createLinearGradient(cx-.19*u,0,cx+.19*u,0);l.addColorStop(0,'#332725');l.addColorStop(.5,'#0c1618');l.addColorStop(1,'#443531');
   c.fillStyle=l;c.fillRect(cx-.18*u,slot,.36*u,.53*u);
   c.strokeStyle='#ce994d';c.lineWidth=3;c.strokeRect(cx-.18*u,slot,.36*u,.53*u);
   for(let j of [-1,1]){
    c.drawImage(assets.objects,108,147,41,97,cx+(j<0?-.2:.13)*u,slot,.07*u,.53*u);
    for(let b of [.05,.46]){oval(c,cx+.164*u*j,slot+b*u,4,4,'#29170b');oval(c,cx+.164*u*j,slot+b*u-1,2.4,2.4,'#fac876')}
   }
   c.fillStyle='#b78438';c.fillRect(cx-.2*u,slot+2,.4*u,5)
  }
  oval(c,cx,top,.09*u,.09*u,'#2c221b');oval(c,cx,top,.068*u,.068*u,'#d59d52');oval(c,cx,top,.045*u,.045*u,'#26343b');
  if(active&&g.rope===i){
   const b=frameRect(ROPE,g.fr,y,u,x);
   cord(c,x,top,b.y+1,u);
   cord(c,b.x+endRope[g.fr-1]*b.s,b.y+b.h-1,bot,u)
  }else cord(c,cx,top,bot,u);
  if(!(active&&g.rope===i&&g.y-i*STOREY<.17)){
   for(let j=0;j<4;j++)oval(c,cx,bot-14+3.5*j,9,3,j===1?'#f1ba6a':'#91602e');
  }
 }
 for(const coin of g.coins){
  if(coin.taken)continue;
  const px=X(coin.x),py=Y(coin.y)+4*Math.sin(time*2.35+coin.x*5);
  if(px<0||px>1600)continue;
  glow(c,px,py,.19*u,'#ffb22799');paw(c,px,py,.073*u);
 }
 const k=g.key,a=META[k],f=g.fr,s=k==='jump_run_left'?1.07:k==='jump_run_right'?1.06:1;
 if(!['fall','return','climb'].includes(g.state)&&!gapAt(g.floor,g.x)){
  oval(c,x,Y(g.floor*STOREY)+1,u*.21,u*.022,'#26141250');
  oval(c,x,Y(g.floor*STOREY),u*.135,u*.013,'#1b140c66');
 }
 const box=frameRect(k,f,y,u*s,x);
 if(g.state!=='return'){
  c.save();if(active){c.beginPath();c.rect(0,0,1600,Y(g.rope*STOREY)+3);c.clip()}
  blit(c,assets[k],k,f,box.x,box.y,box.w,box.h,box.flip);c.restore()
 }
 for(let e of fx){
  const dt=g.time-e.t;if(dt>.6)continue;
  c.globalAlpha=limit(1-dt/.6,0,1);
  oval(c,X(e.x+dt*e.dx),Y(e.y+dt*e.dy-dt*dt*.94),e.r,e.r,e.color)
 }c.globalAlpha=1;
 // Near foliage scrolls faster, staying above Maria.
 for(const [i,p] of [-.04,7.23,9.33,15.68,20.72].entries()){
  const cx=p*u-shift*1.15;
  if(cx<-450||cx>2100)continue;
  const b=218+70*Math.cos(1.7*i+g.cameraY*.56);
  prop(c,'leaf',cx,b+4*Math.sin(time),395,i%2);
  prop(c,'leaf',cx+194,114+2*Math.cos(time),302,!(i%2))
 }
 const v=c.createRadialGradient(800,437,446,800,437,941);v.addColorStop(0,'#02131900');v.addColorStop(1,'#0412229c');c.fillStyle=v;c.fillRect(0,0,1600,900);
 if(g.state==='return'){c.fillStyle='rgba(7,22,32,'+Math.min(1,g.t*3)+')';c.fillRect(0,0,1600,900)}
 if(show){
  if(g.cfg.hints){
   c.save();c.fillStyle='#081b23dc';c.strokeStyle='#d3b677b0';c.lineWidth=1.5;
   c.beginPath();c.roundRect(32,28,292,61,17);c.fill();c.stroke();
   c.textAlign='left';c.textBaseline='middle';c.font='600 23px "Segoe UI","DejaVu Sans",sans-serif';c.fillStyle='#ffedcd';
   c.fillText('Этаж '+(g.floor+1)+' / 3',54,59);
   c.fillStyle='#e3c28a66';c.fillRect(196,41,1,34);
   paw(c,226,58,17);c.fillStyle='#ffedcd';c.fillText(g.coins.filter(a=>a.taken).length+' / 6',251,59);c.restore();
  }
  const idx=nearRope(g.floor,g.x);
  const gg=gaps[g.floor];
  if(g.cfg.hints&&!g.done&&g.state!=='fall'&&g.state!=='return'){
   if(active)plaque(c,800,843,'↑  Подняться      ↓  Спуститься');
   else if(idx!==-1)plaque(c,800,843,idx===g.floor?'↑  Взяться за канат':'↓  Спуститься по канату');
   else if(gg&&g.x>gg[0]-1.7&&g.x<gg[1]+1.7&&g.state!=='jump')plaque(c,800,843,(g.floor===0?'Shift  +  →  +  пробел':'Shift  +  ←  +  пробел'));
   else if(g.time<5&&g.floor===0&&g.x<2.1)plaque(c,800,843,'←  →   Ходьба      Shift   Бег      Пробел   Прыжок');
  }
 }
}
