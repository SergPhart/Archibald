/* Shared world-space light mask for spectral sprites. The scene and player are never erased. */
(()=>{'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),buffer=document.createElement('canvas'),b=buffer.getContext('2d');
const span=z=>{const r=Math.max(0,z.r||0),f=Math.max(.001,z.feather??42);return {r,f,l:z.x-r-f,h:z.x+r+f}};
function opacityAt(x,zones,y){let opacity=1;for(const z of zones){const {r,f}=span(z);const d=z.shape==="radial"&&Number.isFinite(y)?Math.hypot(x-z.x,y-z.y):Math.abs(x-z.x);const u=clamp((d-r)/f,0,1);opacity*=z.shape==="radial"&&Number.isFinite(y)?1-clamp(z.strength??1,0,1)*(1-u*u*(3-2*u)):u;}return opacity;}
function draw(ctx,{x,y,w,h,zones,alpha=1,render,scale=2}){
 if(w<=0||h<=0||alpha<=0)return;const sw=Math.ceil(w*scale),sh=Math.ceil(h*scale);
 if(buffer.width!==sw||buffer.height!==sh){buffer.width=sw;buffer.height=sh}
 b.setTransform(1,0,0,1,0,0);b.globalAlpha=1;b.globalCompositeOperation='source-over';b.clearRect(0,0,sw,sh);
 b.setTransform(sw/w,0,0,sh/h,0,0);b.imageSmoothingEnabled=true;b.imageSmoothingQuality='high';
 b.save();render(b,w,h);b.restore();b.globalAlpha=1;b.globalCompositeOperation='destination-out';
 for(const z of zones){const {r,f,l,h:edgeR}=span(z);if(edgeR<=x||l>=x+w)continue;if(z.shape==="radial"){const outer=r+f,cx=z.x-x,cy=z.y-y;if(cy+outer<=0||cy-outer>=h)continue;const grad=b.createRadialGradient(cx,cy,r,cx,cy,outer);for(let i=0;i<=16;i++){const u=i/16;grad.addColorStop(u,"rgba(0,0,0,"+(clamp(z.strength??1,0,1)*(1-u*u*(3-2*u)))+")");}b.fillStyle=grad;b.fillRect(Math.max(0,cx-outer),Math.max(0,cy-outer),Math.min(w,cx+outer)-Math.max(0,cx-outer),Math.min(h,cy+outer)-Math.max(0,cy-outer));continue;}const width=edgeR-l,gradient=b.createLinearGradient(l-x,0,edgeR-x,0);gradient.addColorStop(0,'rgba(0,0,0,0)');gradient.addColorStop(f/width,'rgba(0,0,0,1)');gradient.addColorStop(1-f/width,'rgba(0,0,0,1)');gradient.addColorStop(1,'rgba(0,0,0,0)');b.fillStyle=gradient;b.fillRect(Math.max(0,l-x),0,Math.min(w,edgeR-x)-Math.max(0,l-x),h);}
 b.globalCompositeOperation='source-over';ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(buffer,x,y,w,h);ctx.restore();
}
window.GhostLightMask=Object.freeze({opacityAt,draw});
})();