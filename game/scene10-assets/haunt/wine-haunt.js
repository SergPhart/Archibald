(()=>{'use strict';
const W=1287,H=724,F=950,U=450,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const lower=[{x:240,y:697,r:65},{x:910,y:700,r:70},{x:1613,y:700,r:70,gateLamp:true},{x:2128,y:729,r:75},{x:2848,y:729,r:75},{x:3618,y:704,r:68},{x:3986,y:704,r:70},{x:4724,y:706,r:72},{x:5265,y:706,r:70}].map(q=>({...q,f:F}));
const upper=[{x:90,y:200,r:165},{x:552,y:200,r:165},{x:930,y:200,r:180},{x:1315,y:200,r:148},{x:1841,y:288,r:155},{x:2128,y:290,r:165},{x:2474,y:290,r:165},{x:2849,y:290,r:165},{x:3194,y:290,r:165},{x:3486,y:290,r:160},{x:3610,y:250,r:165},{x:3980,y:250,r:173},{x:4340,y:250,r:165},{x:4684,y:250,r:145},{x:4992,y:250,r:155}].map(q=>({...q,f:q.x<=1660?300:U}));
const extinguished=[[565,696],[1262,697],[4345,705]];
const decorative=[{x:2474,y:729,r:75,f:F},{x:3194,y:729,r:75,f:F},{x:4925,y:706,r:65,f:F}];const radialDemo=new URLSearchParams(location.search).get("radial")!=="0";const ghostLights=[...lower,...decorative].map(q=>radialDemo?{...q,shape:"radial",y:q.y+24,r:q.r,feather:118}:q);
const sleepers=[{id:'keeper-west',x:730,y:F,offset:0},{id:'keeper-east',x:4490,y:F,offset:1.75}];
const routes=[{id:'graph-west',left:178,right:1613,speed:155,phase:3.6,dwell:1.75},{id:'graph-east',left:3618,right:4790,speed:135,phase:8.2,dwell:1.85}];
const mask=document.createElement('canvas');mask.width=W;mask.height=H;const m=mask.getContext('2d');const assets={};let gateSconce=null,flameAtlas=null;const spectral=document.createElement('canvas');spectral.width=420;spectral.height=244;const sg=spectral.getContext('2d');
async function load(loadImage){[gateSconce,flameAtlas]=await Promise.all([loadImage('scene06-v2-art/candle-sconce.png'),loadImage('scene06-v2-art/flame-atlas.png')]);await Promise.all(Object.entries(window.wineHauntSprites).map(async([name,v])=>assets[name]={...v,images:await Promise.all(v.pages.map(file=>loadImage('scene10-assets/haunt/'+file)))}))}
function safeAt(x){return lower.find(q=>Math.abs(x-q.x)<=q.r)||null;}
function safeCore(x){return lower.find(q=>Math.abs(x-q.x)<=q.r-16)||null;}
function opacity(x){return GhostLightMask.opacityAt(x,lower);}
function patrols(t){return routes.map(q=>{const travel=(q.right-q.left)/q.speed,period=2*(travel+q.dwell),z=((t+q.phase)%period+period)%period;let x,dir;if(z<travel){x=q.left+z*q.speed;dir=1}else if(z<travel+q.dwell){x=q.right;dir=-1}else if(z<2*travel+q.dwell){x=q.right-(z-travel-q.dwell)*q.speed;dir=-1}else{x=q.left;dir=1}return {...q,x,dir,y:F-211+13*Math.sin(t*2.35+q.phase),alpha:opacity(x),anim:t+q.phase};})}
function collision(p,mounted,t){if(p.y<U+95||p.y>F+10)return null;
 // The body and its trailing spectral part are continuous. Even a running jump cannot cross this width at safe altitude.
 for(const q of sleepers){if(p.x>q.x-112&&p.x<q.x+118&&p.y>F-79)return q.id;}
 if(safeAt(p.x))return null;
 for(const q of patrols(t)){if(opacity(p.x)>.35&&(!radialDemo||GhostLightMask.opacityAt(p.x,ghostLights,q.y)>.35)&&Math.abs(q.x-p.x)<60&&p.y>q.y-48&&p.y-145<q.y+44)return q.id;}
 return null;
}
function drawFrame(g,name,t,x,y,width,flip=false,alpha=1){const a=assets[name];if(!a)return;let idx=Math.floor(((t*a.fps)%a.frames.length+a.frames.length)%a.frames.length),f=a.frames[idx],height=width*a.height/a.width;g.save();g.globalAlpha=alpha;if(name==='graph'){g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(a.images[f.page],f.x,f.y,f.w,f.h,-width*.635,-height*.49,width,height)}else g.drawImage(a.images[f.page],f.x,f.y,f.w,f.h,x-width*.445,y-height*.831,width,height);g.restore();}
function drawSleepers(g,t,cam){for(const q of sleepers){if(q.x<cam-300||q.x>cam+W+300)continue;drawFrame(g,'keeper',t+q.offset,q.x,q.y,298,false,.86);}}
function drawPatrols(g,t,cam){const a=assets.graph;if(!a)return;for(const q of patrols(t)){if(q.x<cam-320||q.x>cam+W+320)continue;const idx=Math.floor(((q.anim*a.fps)%a.frames.length+a.frames.length)%a.frames.length),f=a.frames[idx],width=290,height=width*a.height/a.width,flip=q.dir<0,left=flip?q.x-width*.365:q.x-width*.635,top=q.y-height*.49;GhostLightMask.draw(g,{x:left,y:top,w:width,h:height,zones:ghostLights,alpha:.88,render:(b,w,h)=>{if(flip){b.translate(w,0);b.scale(-1,1)}b.drawImage(a.images[f.page],f.x,f.y,f.w,f.h,0,0,w,h)}});}}
function drawGateLamp(g,t){if(!gateSconce||!flameAtlas)return;const x=1613,y=700,w=44,h=50;g.drawImage(gateSconce,x-w/2,y,w,h);for(const [dx,dy] of [[-16,9],[0,0],[16,9]]){const fi=Math.floor(t*12+(dx+18)*.13)%12,fx=(fi%4)*256,fy=Math.floor(fi/4)*256,sz=28;g.drawImage(flameAtlas,fx,fy,256,256,x+dx-sz*.5,y+dy-sz*(218/256),sz,sz);}}
function extinguish(g,cam){for(const [x,y] of extinguished){if(x<cam-100||x>cam+W+100)continue;const q=g.createRadialGradient(x,y,5,x,y,76);q.addColorStop(0,'rgba(9,8,11,.96)');q.addColorStop(.24,'rgba(10,9,13,.87)');q.addColorStop(.60,'rgba(10,9,13,.42)');q.addColorStop(1,'rgba(10,9,13,0)');g.fillStyle=q;g.fillRect(x-76,y-76,152,152);}}
function lighting(g,t,cam,camY){m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-over';m.clearRect(0,0,W,H);m.fillStyle='rgba(8,9,16,.47)';m.fillRect(0,Math.max(0,490-camY),W,H);m.fillStyle='rgba(4,5,11,.44)';m.fillRect(0,Math.max(0,490-camY),W,H);
 m.save();m.translate(-cam,-camY);m.globalCompositeOperation='destination-out';
 for(const q of [...lower,...upper,...decorative]){if(q.x<cam-q.r*2||q.x>cam+W+q.r*2)continue;const y=q.f-142,rx=q.r*1.50,ry=q.f===F?330:300;const flicker=.96+.025*Math.sin(t*5+q.x*.013)+.012*Math.sin(t*11+q.x);
  m.save();m.translate(q.x,y);m.scale(rx,ry);let a=m.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,'rgba(0,0,0,'+flicker+')');a.addColorStop(.38,'rgba(0,0,0,.98)');a.addColorStop(.67,'rgba(0,0,0,.82)');a.addColorStop(.87,'rgba(0,0,0,.28)');a.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=a;m.fillRect(-1,-1,2,2);m.restore();
 }
 m.restore();m.globalCompositeOperation='source-over';g.drawImage(mask,cam,camY,W,H);
 // Pools of warm light share the exact same horizontal extent as their safe gameplay zones.
 for(const q of [...lower,...upper,...decorative]){if(q.x<cam-q.r*1.6||q.x>cam+W+q.r*1.6)continue;
  g.save();g.translate(q.x,q.f-5);g.scale(q.r*1.08,27);const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,'rgba(255,182,89,.32)');a.addColorStop(.56,'rgba(245,174,90,.20)');a.addColorStop(.89,'rgba(245,174,90,.04)');a.addColorStop(1,'rgba(245,174,90,0)');g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
  g.save();g.globalCompositeOperation='screen';const lamp=g.createRadialGradient(q.x,q.y,0,q.x,q.y,62);lamp.addColorStop(0,'rgba(255,164,54,'+(.35+.07*Math.sin(t*8+q.x))+')');lamp.addColorStop(1,'rgba(255,164,54,0)');g.fillStyle=lamp;g.fillRect(q.x-62,q.y-62,124,124);g.restore();
 }
}
window.WineHaunt={load,lower,upper,decorative,ghostLights,sleepers,patrols,safeAt,safeCore,collision,drawSleepers,drawPatrols,extinguish,lighting,drawGateLamp,ready:()=>Object.keys(assets).length===2&&!!gateSconce&&!!flameAtlas};
})();
