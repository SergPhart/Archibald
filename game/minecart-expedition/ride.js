'use strict';
(()=>{
const $=s=>document.getElementById(s), c=$('view'),gl=c.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
const clamp=(a,b=0,c=1)=>Math.max(b,Math.min(c,a)), mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,t)=>{let v=clamp((t-a)/(b-a));return v*v*(3-2*v)},TAU=Math.PI*2;
if(!gl){$('desc').textContent='Для этой поездки включи аппаратное ускорение браузера и обнови страницу.';return}
const vs='attribute vec3 p;attribute vec2 uv;attribute vec2 uvB;varying vec2 vB;attribute vec4 col;varying vec2 v;varying vec4 k;void main(){v=uv;vB=uvB;k=col;gl_Position=vec4(p.xy*p.z,.999*p.z-.95,p.z);}';
const fs=`precision highp float;uniform sampler2D tex;uniform sampler2D texB;varying vec2 vB;uniform float mode;uniform vec4 fx;uniform vec4 aux;uniform vec4 riderLamp;uniform vec4 gemLamp;uniform vec2 redGem;uniform float riderDim;uniform vec3 fogCol;varying vec2 v;varying vec4 k;
void main(){vec4 s;vec2 q=v;
if(mode<.5){ // distant scenic plate: restrained forward drift with continuous complementary windows
 vec2 vp=vec2(.5,.426);vec2 d=q-vp;float radius=smoothstep(.21,.67,length(d));float a=fract(fx.x),b=fract(fx.x+.5);float t=.5-.5*cos(6.2831853*a);
 vec2 p1=vp+d/(1.+(.5-a)*.16*radius),p2=vp+d/(1.+(.5-b)*.16*radius);
 if(fx.z>.5&&fx.z<1.5){float water=smoothstep(.64,.82,q.x)*smoothstep(.41,.66,q.y);float fall=smoothstep(.78,.89,q.x)*(1.-smoothstep(.4,.6,q.y));vec2 wav=vec2(sin(q.y*224.+fx.y*2.9)*.00085*water,sin(q.x*200.+fx.y*8.)*.0015*fall);p1+=wav;p2+=wav;}
 s=mix(texture2D(tex,p2),texture2D(tex,p1),t);float nearWall=smoothstep(.15,.55,length(d));float local=mix(aux.x,aux.y,q.x);s.rgb*=vec3(.72,.76,.82)+vec3(.29,.16,.07)*local*nearWall;s.rgb*=1.-.94*aux.z;if(fx.w>0.&&fx.w<1.){float front=1.18-1.36*fx.w;s.a*=smoothstep(front-.15,front+.15,q.x+.028*sin(8.*q.y));}
}else if(mode<1.5){ // track, a short direction-aligned footprint at speed on the nearest sleepers
 vec2 h=vec2(0.,fx.x*smoothstep(.78,.97,k.a)*.003);
 s=texture2D(tex,vec2(q.x,q.y))*.46+texture2D(tex,vec2(q.x,q.y+h.y))*.27+texture2D(tex,vec2(q.x,q.y-h.y))*.27;
 float edge=smoothstep(.0,.037,min(q.x,1.-q.x));s.rgb=mix(fogCol,s.rgb*k.rgb,1.-fx.w*(1.-k.a));s.a*=edge*smoothstep(0.,.18,k.a);if(s.a<.015)discard;gl_FragColor=s;return;
}else if(mode<2.5){ // motion smear only on large passing foreground cutouts
 vec2 mv=fx.xy;s=texture2D(tex,q)*.62+texture2D(tex,q+mv)*.23+texture2D(tex,q+mv*1.9)*.15;
}else if(mode<3.5){ // pigment responds to the actual position of lamps relative to cart
 s=texture2D(tex,q);if(fx.w>0.){vec4 o=texture2D(texB,vB);float a=mix(s.a,o.a,fx.w);s=vec4((s.rgb*s.a*(1.-fx.w)+o.rgb*o.a*fx.w)/max(.001,a),a);}
}else if(mode<4.5){s=vec4(1.);}
else if(mode<5.5){s=texture2D(tex,q);}else if(mode<6.5){ s=texture2D(tex,q);float edge=smoothstep(.0,.13,min(q.x,1.-q.x))*smoothstep(-.02,.08,q.y);s.a*=edge;float l=mix(fx.x,fx.y,q.x);s.rgb*=vec3(.76,.80,.89)+l*vec3(.57,.33,.15);}else if(mode<7.5){vec2 d=vec2(.014*sin(q.y*13.+fx.x*.9),.012*sin(q.x*19.+fx.x*1.3));s=texture2D(tex,q+d+vec2(0.,fx.y*fx.x*.09));s.rgb+=vec3(.035,.058,.07)*pow(.5+.5*sin(q.y*41.+q.x*8.+fx.x*1.2),16.);if(fx.y>.5)s.rgb+=vec3(.015,.11,.21)*(.75+.25*sin(q.y*17.-fx.x*2.7));}else if(mode<8.5){s=texture2D(tex,q);float water=smoothstep(.35,.76,s.b)*smoothstep(.20,.50,s.g);vec4 f=texture2D(tex,q+vec2(.0016*sin(q.y*32.+fx.x*5.),.012*sin(q.y*25.-fx.x*8.)));s.rgb=mix(s.rgb,f.rgb,water*.38);s.rgb*=1.+water*.11*sin(q.y*62.-fx.x*4.);}else if(mode<9.5){float z=1./max(.001,gl_FragCoord.w);float b=.014*fx.x*(1.-smoothstep(2.,11.,z));s=texture2D(tex,q)*.70+texture2D(tex,q+vec2(0.,b))*.15+texture2D(tex,q-vec2(0.,b))*.15;}
else if(mode<10.5) { // moving specular reflections on the two rear wheel rims, never on Maria's body
 s=texture2D(tex,q);vec2 u=fract(q*fx.xy);
 float ring=exp(-pow((u.x-.286)*72.,2.))+exp(-pow((u.x-.710)*72.,2.));
 float band=smoothstep(.802,.828,u.y)*(1.-smoothstep(.926,.949,u.y));
 float p=fract((u.y-.8)*9.-fx.z+(u.x>.5?.14:0.));
 float gleam=exp(-pow((p-.52)*7.5,2.))*ring*band*fx.w;
 s.rgb=mix(s.rgb,vec3(.98,.91,.80),clamp(gleam*.47,0.,.47));
}
// The localized coordinates are relative to the CURRENT atlas cell, not to
// the whole sprite sheet. Apply exactly the same light to every rider pose.
else { // emissive amethyst-blue or emerald crystal material
 s=texture2D(tex,q);float lum=dot(s.rgb,vec3(.2126,.7152,.0722));
 vec3 hue=fx.x>1.5?vec3(1.36,.25,.32):fx.x>.5?vec3(.22,1.30,.65):vec3(.32,.68,1.35);
 s.rgb=mix(s.rgb,lum*hue,.82);s.rgb+=vec3(.035,.045,.055)*smoothstep(.20,.75,lum);
}
if(aux.w>.5&&((mode>2.5&&mode<3.5)||(mode>=9.5&&mode<10.5))){
 float lx=fract(q.x*max(1.,riderLamp.z));
 float l=pow(clamp(riderLamp.x/1.18,0.,1.),1.45),r=pow(clamp(riderLamp.y/1.18,0.,1.),1.45);
 // Lamp-facing edge stays bright. On the far edge a broad soft shadow remains.
 float side=mix(l,r,smoothstep(.25,.75,lx)),total=max(l,r);
 float lum=1.-riderDim+riderDim*(.33*total+.67*side);
 vec3 pigment=s.rgb;
 float u=smoothstep(.25,.75,lx);
 float blue=.22*max(gemLamp.x,gemLamp.y)+.78*mix(gemLamp.x,gemLamp.y,u);
 float green=.22*max(gemLamp.z,gemLamp.w)+.78*mix(gemLamp.z,gemLamp.w,u);
 float red=.22*max(redGem.x,redGem.y)+.78*mix(redGem.x,redGem.y,u);vec3 cold=vec3(.10,.48,.98)*blue+vec3(.12,.95,.32)*green+vec3(1.02,.13,.10)*red;
 s.rgb=pigment*(vec3(lum+.012*side,lum+.004*side,lum-.013*side)+cold);
 s.rgb+=dot(pigment,vec3(.2126,.7152,.0722))*(vec3(.015,.055,.20)*blue+vec3(.018,.15,.035)*green+vec3(.17,.015,.025)*red);
}
if(s.a*k.a<.004)discard;gl_FragColor=s*k;}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
for(let [n,len,off] of [['p',3,0],['uv',2,3],['col',4,5]]){let a=gl.getAttribLocation(prog,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,len,gl.FLOAT,false,36,off*4)}
const vb=gl.createBuffer(),ab=gl.getAttribLocation(prog,'uvB');gl.uniform1i(gl.getUniformLocation(prog,'texB'),1);
const un=n=>gl.getUniformLocation(prog,n), U={mode:un('mode'),fx:un('fx'),aux:un('aux'),rider:un('riderLamp'),gem:un('gemLamp'),redGem:un('redGem'),dim:un('riderDim'),fog:un('fogCol')};gl.uniform3f(U.fog,.13,.16,.19);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
const tex={},white=[1,1,1,1];let W,H,F,cy,camS,camX,camY,slopeX,slopeY,look,sec,vel,dist,turn,heroOff=0,mode='loading',t=0,then=0,lastInput=0,act=0,pressed=false;
function resize(){const d=Math.min(1.65,devicePixelRatio||1,2000/innerWidth);W=Math.round(innerWidth*d);H=Math.round(innerHeight*d);if(c.width!=W||c.height!=H){c.width=W;c.height=H;gl.viewport(0,0,W,H)}}resize();addEventListener('resize',resize);
function source(key,im){let x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);
 // NPOT animation atlases kept at their actual dimensions: no unnecessary 4096² rescale or mipmaps.
 if(key.startsWith('atlas-')&&im.width<=gl.getParameter(gl.MAX_TEXTURE_SIZE)&&im.height<=gl.getParameter(gl.MAX_TEXTURE_SIZE)){
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);tex[key]={x,w:im.width,h:im.height};return;}

 const a=document.createElement('canvas'),np=n=>Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),key.startsWith('atlas-')?4096:2048,2**Math.round(Math.log2(n)));a.width=np(im.width);a.height=np(im.height);let ctx=a.getContext('2d');ctx.drawImage(im,0,0,a.width,a.height);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,["stone","seamless-wall","water","cliff-distant"].includes(key)?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,key==='road'?gl.REPEAT:(['stone','seamless-wall','water'].includes(key)?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE)/*wrap*/);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
 let ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 tex[key]={x,w:im.width,h:im.height}}
function load(k,req=true){return new Promise((ok,no)=>{const a=new Image();a.onload=()=>{try{source(k,a);ok()}catch(e){no(e)}};a.onerror=()=>req?no(Error(k)):ok();a.fetchPriority=window.CampaignMemory?.isActive()===false?'low':'auto';a.src='minecart-expedition/art/'+k+'.webp'})}
function draw(v,key,m=5,f=[0,0,0,0],add=false){if(!v.length||!tex[key])return;gl.uniform1f(U.mode,m);gl.uniform4fv(U.fx,f);gl.bindTexture(gl.TEXTURE_2D,tex[key].x);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STREAM_DRAW);if(add)gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,v.length/9);if(add)gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
function pt(x,y,z=1){return [2*x/W-1,1-2*y/H,z]}
function tri(ar,p,u,co){ar.push(...p,...u,...co)}
function quad(ar,a,b,c,d,uv=[0,0,1,1],co=white,co2=co){let [l,t,r,bt]=uv;for(let [p,u,k] of [[a,[l,t],co],[b,[r,t],co],[d,[l,bt],co2],[d,[l,bt],co2],[b,[r,t],co],[c,[r,bt],co2]])tri(ar,p,u,k)}
function rect(k,x,y,w,h,co=white,m=5,fx=[0,0,0,0],uv=[0,0,1,1],add=false,depth=1){let a=[];quad(a,pt(x,y,depth),pt(x+w,y,depth),pt(x+w,y+h,depth),pt(x,y+h,depth),uv,co);draw(a,k,m,fx,add)}
let frameMemo=null;
function memo1(name,s,fn){if(!frameMemo)return fn(s);let m=frameMemo[name];if(!m){m=new Map();frameMemo[name]=m}if(m.has(s))return m.get(s);let v=fn(s);m.set(s,v);return v}
function memo2(name,s,u,fn){if(!frameMemo)return fn(s,u);let m=frameMemo[name];if(!m){m=new Map();frameMemo[name]=m}let row=m.get(s);if(!row){row=new Map();m.set(s,row)}if(row.has(u))return row.get(u);let v=fn(s,u);row.set(u,v);return v}
const ROUTE_INDEX=location.pathname.endsWith("/scene22-audio.html")?1:0,ROUTE=window.MINECART_ROUTES[ROUTE_INDEX],DURATION=ROUTE.duration;
const rateParam=Number(new URLSearchParams(location.search).get("speed")||2.4),RIDE_RATE=Number.isFinite(rateParam)?clamp(rateParam,.75,4):2.4;
// Review build: approved rider art is shown at original brightness, without a darkening filter.
const RIDER_LANTERN_TINT=new URLSearchParams(location.search).get("light")!=="0";const dimParam=Number(new URLSearchParams(location.search).get("dim")||90),RIDER_DIM=Number.isFinite(dimParam)?clamp(dimParam/100,0,.95):.90;gl.uniform1f(U.dim,RIDER_DIM);
function speed(s){return Math.max(1.3,6.1+3.3*sm(0,9,s)+.72*Math.sin(s*.051)+.42*Math.sin(s*.113+ROUTE_INDEX)-5.9*sm(DURATION-12,DURATION-3,s)-2.5*sm(DURATION-3,DURATION,s))}
const ods=[0];for(let i=1;i<=DURATION*100+10;i++)ods.push(ods[i-1]+speed((i-.5)/100)/100);
function railX(s){return memo1("railX",s,railXRaw)}
function railXRaw(s){
 let prev=horizontal[0];
 for(const c of horizontal){
  if(s<c.a)return c.x0+c.h0*(s-c.a);
  if(s<=c.b){let u=(s-c.a)/(c.b-c.a);return c.x0+c.h0*(s-c.a)+(c.h1-c.h0)*(c.b-c.a)*(u*u*u-.5*u*u*u*u)}
  prev=c;
 }
 return prev.x1+prev.h1*(s-prev.b);
}
// The railway itself climbs and drops. Every height is a world-space elevation,
// sampled by the stone floor, wooden supports, rail heads and camera.
function herm(x0,x1,y0,y1,m0,m1,x){const t=clamp((x-x0)/(x1-x0)),u=1-t,d=x1-x0;return y0*(1+2*t)*u*u+y1*(3-2*t)*t*t+m0*d*t*u*u-m1*d*t*t*u}
const metre=t=>mix(ods[Math.floor(t*100)],ods[Math.floor(t*100)+1],t*100%1);function timeOfMetre(z){let a=0,b=DURATION*100;while(b-a>1){let i=(a+b)>>1;if(ods[i]<=z)a=i;else b=i}return (a+clamp((z-ods[a])/Math.max(.00001,ods[b]-ods[a])))/100}
const flights=ROUTE.jumps.map(([at,duration,y,vy])=>({at,duration,y,vy,end:at+duration,lip:metre(at),touch:metre(at+duration),landY:y+vy*duration-4.9*duration*duration}));
const profile=ROUTE.heights.filter(([t])=>!flights.some(f=>t>=f.at-.001&&t<=f.end+.001))
 .concat(flights.flatMap(f=>[[f.at,f.y,f.vy/speed(f.at)],[f.end,f.landY,(f.vy-9.8*f.duration)/speed(f.end)]]))
 .sort((a,b)=>a[0]-b[0]).map(([time,y,m=0])=>({s:metre(time),y,m,time}));
function railY(s){return memo1("railY",s,railYRaw)}
function railYRaw(s){
 if(s<=profile[0].s)return profile[0].y;
 if(s>=profile.at(-1).s)return profile.at(-1).y;
 let l=0,r=profile.length-1;while(r-l>1){let m=(l+r)>>1;if(profile[m].s<=s)l=m;else r=m}
 const a=profile[l],b=profile[r];
 return herm(a.s,b.s,a.y,b.y,a.m,b.m,s);
}
// Gravity changes the longitudinal speed without altering track distance or
// the position of the jump lips. The response retains inertia across crests.
const gradeRate=[1],rideClock=[0];let momentum=1;
for(let i=1;i<=DURATION*100;i++){
 const ss=(i-.5)/100,d=metre(ss),grade=(railY(d+1.6)-railY(d-1.6))/3.2;
 const airborne=flights.some(f=>ss>=f.at&&ss<f.end);
 const goal=airborne?momentum:clamp(1-.48*grade,.76,1.27);
 momentum+= (goal-momentum)*(1-Math.exp(-.01/.72));
 gradeRate.push(momentum);rideClock.push(rideClock[i-1]+.01/(RIDE_RATE*(momentum+gradeRate[i-1])*.5));
}
function atTable(tab,s){const x=clamp(s,0,DURATION)*100,i=Math.min(tab.length-2,Math.floor(x));return mix(tab[i],tab[i+1],x-i)}
const factorAt=s=>atTable(gradeRate,s),realAt=s=>atTable(rideClock,s),realDuration=rideClock.at(-1);
function routeAt(time){time=clamp(time,0,realDuration);let i=0,j=rideClock.length-1;while(j-i>1){let m=(i+j)>>1;if(rideClock[m]<=time)i=m;else j=m}return (i+(time-rideClock[i])/Math.max(.0000001,rideClock[j]-rideClock[i]))/100;}
// Curvature is now a planned sequence, with straight track between every
// opposing bend. Each entrance and exit receives all 33 authored frames at 36 fps.
const TURN_FPS=36, transitionTime=32/TURN_FPS, straightGap=.17;
const noCurve=flights.map(f=>[f.at-.78,f.end+.9]).concat(ROUTE.obstacles.map(([t])=>[t-5.8,t+2.25])).sort((a,b)=>a[0]-b[0]);
const stretches=[];let cursor=.5;
for(let [a,b] of noCurve){if(a>cursor)stretches.push([cursor,a]);cursor=Math.max(cursor,b)}
if(cursor<DURATION-1.6)stretches.push([cursor,DURATION-1.6]);
const curveSpecs=[];let sign=1;
for(let [a,b] of stretches){let start=a+.1;while(b-start>5.4){let n=6.9+1.5*Math.sin(start*.37+ROUTE_INDEX),end=Math.min(start+n,b-.12);
 if(realAt(end)-realAt(start)>2*transitionTime+.18){curveSpecs.push([start,end,sign*(.39+.14*Math.sin(start*.21+1.7))]);sign=-sign;}
 start=end+.72;
}}
const horizontal=[];let h=0,x=0,lastD=0,lastTime=-straightGap;
for(const [start,end,heading] of curveSpecs){
 const rt0=realAt(start),rt1=realAt(end);
 // Fast stretches need a slightly earlier entry into the bend. The previous
 // exit always leaves at least three visible neutral frames, never a snap.
 const ra=Math.max(lastTime+straightGap,rt0-Math.max(0,2*transitionTime+.11-(rt1-rt0)));
 const rb=rt1;
 if(rb-ra<2*transitionTime)continue; // never squeeze/cut a transition
 const a=metre(routeAt(ra)),b=metre(routeAt(rb)),x0=x+h*(a-lastD),x1=x0+(h+heading)*.5*(b-a);
 horizontal.push({a,b,x0,x1,h0:h,h1:heading,ra,rb,side:heading>h?'right':'left'});
 x=x1;h=heading;lastD=b;lastTime=rb;
}
function currentCurve(s){const e=realAt(s);return horizontal.find(c=>e>=c.ra&&e<c.rb)}
function pitDrop(s){return Math.max(0,...flights.map(f=>6.0*sm(f.lip-.4,f.lip+1.6,s)*(1-sm(f.touch-1.6,f.touch+.4,s))))}
function gap(s,e=s){return flights.some(f=>s<=f.touch&&e>=f.lip)}
function flightAt(s){return flights.find(f=>s>=f.at&&s<f.end+.6)}
// True camera pitch, rather than a vertical offset of the image. Downhill reveals
// the actual lower track while the uphill ridge occludes the track behind it.
function project(s,offset=0,y=0){let dd=s-camS,dx=railX(s)+offset-camX,z=(dd+dx*slopeX)/Math.sqrt(1+slopeX*slopeX);
 const lx=(dx-dd*slopeX)/Math.sqrt(1+slopeX*slopeX),dy=railY(s)+y-camY,cp=Math.cos(slopeY),sp=Math.sin(slopeY);
 let dz=z*cp+dy*sp;if(Math.abs(dz)<.00001)dz=.00001;
 return [W*(.5-.061*gaze)+F*lx/dz,cy-F*(dy*cp-z*sp)/dz,dz]}
function pp(s,off,y=0){const p=project(s,off,y);return pt(...p)}
const scope=[[0,ods[DURATION*100]+120]];
// Shoreline windows are defined in route metres. Right wall ends on a moving angular cut;
// left wall and roof never disappear. The lip is geometrically continuous.
const windows=ROUTE.openings.map(([a,b,side])=>[metre(a),metre(b),side,Math.min(...Array.from({length:Math.ceil(b-a)+1},(_,i)=>railY(metre(Math.min(b,a+i)))))-1.9]);
const grottoRanges=ROUTE.grotto.map(([a,b])=>[metre(a),metre(b)]);
const bridgeRanges=ROUTE.bridges.map(([a,b])=>[metre(a),metre(b)]),lakeY=ROUTE.lakeY;
const riverRanges=ROUTE.river.map(([a,b,side])=>[metre(a),metre(b),side]);
function opening(s){return memo1("opening",s,openingRaw)}
function openingRaw(s){return windows.find(([a,b])=>s>a-2&&s<b+2)}
function openingSide(s){return opening(s)?.[2]||1}
function waterLevel(s){return opening(s)?.[3]??lakeY}
function bridge(s){return memo1("bridge",s,bridgeRaw)}
function bridgeRaw(s){return Math.max(0,...bridgeRanges.map(([a,b])=>sm(a-15,a+5,s)*(1-sm(b-5,b+15,s))))}
function onBridge(s){return bridgeRanges.some(([a,b])=>s>=a-9&&s<=b+9)}
function bridgeAt(s){return bridgeRanges.find(([a,b])=>s>=a-9&&s<=b+9)}
function grotto(s){return memo1("grotto",s,grottoRaw)}
function grottoRaw(s){const high=Math.max(0,...grottoRanges.map(([a,b])=>sm(a,a+28,s)*(1-sm(b-28,b,s))));return Math.max(bridge(s),high*(1-.74*aperture(s)))}
function river(s){return memo1("river",s,riverRaw)}
function riverRaw(s){return Math.max(0,...riverRanges.map(([a,b])=>sm(a,a+14,s)*(1-sm(b-14,b,s))))}
function riverSide(s){return riverRanges.find(([a,b])=>s>=a&&s<=b)?.[2]||1}
function aperture(s){return memo1("aperture",s,apertureRaw)}
function apertureRaw(s){let v=0;for(let [a,b] of windows)v=Math.max(v,sm(a,a+23,s)*(1-sm(b-23,b,s)));return v*(1-bridge(s))}
const hazards=ROUTE.obstacles.map(([t,type],i)=>{
 const s=metre(t),warnT=routeAt(Math.max(0,realAt(t)-2.15)),warnS=metre(warnT);
 const side=aperture(warnS)>.12?-openingSide(warnS):i%2===0?-1:1;
 return {t,s,warnT,warnS,type,side,hue:['blue','green','red'][i%3],done:false};
});
const DEMO=new URLSearchParams(location.search).get("demo")==="1";
let downKey=false,duckProgress=0,duckDirection=1,duckStart=0,duckHoldStart=0,hitUntil=-1,avoided=0,hits=0,crashUntil=0,attempt=0;
const rideStatus=document.createElement("div");rideStatus.style.cssText="position:fixed;left:16px;bottom:14px;color:#fff4db;font:600 14px system-ui;text-shadow:0 2px 6px #000;background:#1613199c;border-radius:6px;padding:5px 9px;z-index:5;pointer-events:none;display:none";document.body.append(rideStatus);
const crashOverlay=document.createElement("div");crashOverlay.style.cssText="position:fixed;inset:0;z-index:20;display:none;place-items:center;pointer-events:none;background:radial-gradient(ellipse at center,rgba(8,5,5,.25),rgba(40,7,5,.91));color:#fff3dd;font:600 clamp(20px,4vw,42px) system-ui;text-shadow:0 2px 6px #000";crashOverlay.textContent="Удар! Сначала.";document.body.append(crashOverlay);
const duckTouch=document.createElement("button");duckTouch.textContent="↓";duckTouch.style.cssText="position:fixed;right:22px;bottom:22px;width:62px;height:62px;border-radius:50%;font:32px system-ui;color:#fff;background:#3e3426b5;border:1px solid #d5b97f;z-index:6;touch-action:none;display:none";document.body.append(duckTouch);
if(matchMedia("(pointer:coarse)").matches){duckTouch.onpointerdown=e=>{e.preventDefault();downKey=true;duckTouch.setPointerCapture(e.pointerId)};duckTouch.onpointerup=duckTouch.onpointercancel=()=>downKey=false;}
addEventListener("keydown",e=>{if(e.code==="ArrowDown"||e.code==="KeyS"){if(mode==="running"){e.preventDefault();downKey=true}}});
addEventListener("keyup",e=>{if(e.code==="ArrowDown"||e.code==="KeyS")downKey=false});addEventListener("blur",()=>downKey=false);
function resetHazards(){for(const h of hazards)h.done=false;downKey=false;duckProgress=0;duckDirection=1;duckStart=0;duckHoldStart=0;hitUntil=-1;avoided=0;hits=0;rideStatus.style.display="block";if(matchMedia("(pointer:coarse)").matches)duckTouch.style.display="block";showStatus()}
function showStatus(){rideStatus.textContent="Уклонения: "+avoided+" / "+hazards.length+"   ·   Удары: "+hits}
function updateHazards(before,now,dt){
 const rt=realAt(now),auto=DEMO&&hazards.some(h=>rt>=realAt(h.t)-.95&&rt<=realAt(h.t)+.25);
 const target=downKey||auto;
 if(target&&duckProgress<1){if(duckProgress===0)duckStart=rt;duckDirection=1;duckProgress=Math.min(1,duckProgress+dt/.66);if(duckProgress===1)duckHoldStart=rt}
 if(!target&&duckProgress>0){duckDirection=-1;duckProgress=Math.max(0,duckProgress-dt/.66)}
 for(const h of hazards){if(!h.done&&before<h.t&&now>=h.t){h.done=true;if(duckProgress>=.83)avoided++;else{hits++;showStatus();return h}showStatus()}}
}
function duckSprite(){
 if(duckProgress<=0)return null;
 if(duckProgress>=.999)return atlasDef["duck-hold"]?["duck-hold",(Math.floor(Math.max(0,realAt(sec)-duckHoldStart)*24)%atlasDef["duck-hold"].frames)/(atlasDef["duck-hold"].frames-1)]:["jump-land",1];
 if(duckDirection>0)return atlasDef["duck-enter"]?["duck-enter",duckProgress]:["jump-land",duckProgress];
 return atlasDef["duck-exit"]?["duck-exit",1-duckProgress]:["jump-recover",1-duckProgress];
}
function tunnelDark(s){return 1-aperture(s)}
function cross(s,u){return memo2("cross",s,u,crossRaw)}
function crossRaw(s,u){
 const flip=openingSide(s)<0&&aperture(s)>.001;if(flip)u=1-u;
 const a=aperture(s),angle=-.44+u*(Math.PI+.88-a*(Math.PI*.52+.06*Math.sin(s*.37)+.045*Math.sin(s*.91)));
 const gain=1+.095*Math.sin(s*.088)+.045*Math.sin(s*.211+angle*3.8);
 const r=3.25*gain+.13*Math.sin(s*.59+angle*5.2)+.18*Math.sin(s*.28+angle*3.1)+.09*Math.sin(s*.91-angle*11);
 const G=grotto(s),B=bridge(s);let cs=Math.cos(angle),sn=Math.sin(angle);
 let uneven=B*(2.4*Math.sin(s*.052)+1.4*Math.sin(s*.17+angle*4)+1.05*Math.cos(s*.11-angle*8));
 let x=-(r+G*5.2+B*(10.3+(cs<0?4.8:1.9))+uneven)*Math.sign(cs)*Math.pow(Math.abs(cs),.88),
 y=1.17+(3.20+G*8.6+B*(3.3+2.0*Math.sin(s*.064)+.9*Math.sin(s*.22+angle*3)))*Math.sign(sn)*Math.pow(Math.abs(sn),.74)*gain;
 const lower=1-sm(0,.27,Math.min(u,1-u));y+=B*lower*(lakeY-railY(s)-1.0);
 y+=.15*Math.sin(s*.33+angle*7);if(u===0||(u===1&&a<.001))y=mix(-.25-pitDrop(s),lakeY-railY(s)-.3,B); else y-=pitDrop(s)*(1-sm(0,.15,Math.min(u,1-u))); x+=.13*Math.sin(s*.26-angle*8);
 return [flip?-x:x,y];
}
function walls(){let v=[],floor=[],wet=[],riverWet=[],basalt=[],edge=[],end=camS+116,step=1.45,lo=Math.floor((camS-8)/step)*step;
 for(let s=lo;s<end;s+=step){const e=s+step,a=aperture(s),b=aperture(e),shade=light(s),shade2=light(e),near=s-camS;
 // Stone walkway, exposed to the blue lake only where there is an actual opening.
 const ledge=t=>2.75+.28*Math.sin(t*.135)+.22*Math.sin(t*.495)+.14*Math.sin(t*.87);
 const fl=c=>[c[0]*.82,c[1]*.78,c[2]*.74,1];
 const wide=t=>4.8+5.3*grotto(t)+18*bridge(t),narrow=t=>ledge(t)+6.7*grotto(t)+18*bridge(t);const widthL=t=>-mix(wide(t),narrow(t),openingSide(t)<0?aperture(t):0),widthR=t=>mix(wide(t),narrow(t),openingSide(t)>0?aperture(t):0); const qp=(t,x,y)=>pp(t,x*openingSide(t),y);
 const floorY=t=>mix(-.04-pitDrop(t),lakeY-railY(t)-.6,bridge(t));

 quad(floor,pp(e,widthL(e),floorY(e)),pp(e,widthR(e),floorY(e)),pp(s,widthR(s),floorY(s)),pp(s,widthL(s),floorY(s)),[0,e*.15,2.4,s*.15],fl(shade2),fl(shade));
 if(a>.001||b>.001)quad(edge,qp(e,ledge(e),-.045),qp(e,ledge(e)+.45,-1.05),qp(s,ledge(s)+.45,-1.05),qp(s,ledge(s),-.045),[0,e*.16,.41,s*.16],fl(shade2),fl(shade));
 const B=bridge(s),BE=bridge(e);
 if(B>.01||BE>.01){const lw=t=>5.0+27.0*bridge(t);
  quad(wet,pp(e,-lw(e),lakeY-railY(e)),pp(e,lw(e),lakeY-railY(e)),pp(s,lw(s),lakeY-railY(s)),pp(s,-lw(s),lakeY-railY(s)),[0,e*.045,3.8,s*.045],waterTone(e),waterTone(s));
 }
 if(a>.001||b>.001){
   const flow=Math.max(river(s),river(e)),batch=flow>.03?riverWet:wet,c1=flow>.03?[.38+.10*flow,.80+.10*flow,1.0,1-sm(54,116,e-camS)]:coolTone(e,[.74,.90,.96,1-sm(54,116,e-camS)]),c2=flow>.03?[.38+.10*flow,.80+.10*flow,1.0,1-sm(54,116,s-camS)]:coolTone(s,[.74,.90,.96,1-sm(54,116,s-camS)]);
   quad(batch,qp(e,ledge(e)+.40,waterLevel(e)-railY(e)),qp(e,48,waterLevel(e)-railY(e)),qp(s,48,waterLevel(s)-railY(s)),qp(s,ledge(s)+.40,waterLevel(s)-railY(s)),[0,e*.045,4.2,s*.045],c1,c2);
   let x1=21+5.7*Math.sin(e*.045)+1.2*Math.sin(e*.22),x2=21+5.7*Math.sin(s*.045)+1.2*Math.sin(s*.22);
   quad(basalt,pp(e,x1,12),pp(e,x1,-1.13),pp(s,x2,-1.13),pp(s,x2,12),[0,e*.064,1.8,s*.064],[.62,.76,.93,1]);
 }
 for(let j=0;j<20;j++){
 const u=j/20,u2=(j+1)/20,p=cross(e,u),q=cross(e,u2),r=cross(s,u2),w=cross(s,u);
 const lit=(t,point)=>{let [l,r]=lightsFor(t),side=clamp(.5+point[0]*.16),g=mix(l,r,side)+.25*mix(r,l,side),sky=aperture(t)*sm(-2,3,point[0])*.25;
 let n=.045*Math.sin(t*.71+j*1.57)+.04*Math.sin(t*.23-j*.9),d=clamp(1-(t-camS)/118);
 let h=.72+.13*Math.sin(j/20*Math.PI);
 if(RIDER_LANTERN_TINT){
 const v=light(t,point[0],point[1]);return [v[0]*(.58+.42*d)+sky*.18,v[1]*(.62+.38*d)+sky*.38,v[2]*(.70+.30*d)+sky*.62,1];}
 return [(h+.62*g+n)*(.58+.42*d)+sky*.20,(h+.43*g+n)*(.62+.38*d)+sky*.39,(h+.25*g+n)*(.69+.31*d)+sky*.68,1]};
 // Four independent vertex colours: smoothly blend across the curved wall,
 // including the ceiling. No strip-shaped discontinuity between rock panels.
 const verts=[pp(e,p[0],p[1]),pp(e,q[0],q[1]),pp(s,r[0],r[1]),pp(s,w[0],w[1])];
 const ua=u*(2.85+bridge(e)*8.0)+.11*Math.sin(e*.025),ub=u2*(2.85+bridge(e)*8.0)+.11*Math.sin(e*.025),uc=u2*(2.85+bridge(s)*8.0)+.11*Math.sin(s*.025),ud=u*(2.85+bridge(s)*8.0)+.11*Math.sin(s*.025);
 const uv=[[ua,e*.118],[ub,e*.118],[uc,s*.118],[ud,s*.118]],co=[lit(e,p),lit(e,q),lit(s,r),lit(s,w)];
 for(const i of [0,1,3,3,1,2])tri(v,verts[i],uv[i],co[i]);
 }
 // Visible physical edge of the opening. Thick, broken cross-section of the rock overhead.
 if(a>.001||b>.001){
 const p=cross(e,openingSide(e)>0?1:0),q=cross(s,openingSide(s)>0?1:0);
 quad(v,pp(e,p[0],p[1]),pp(e,p[0]+openingSide(e),p[1]+1.0),pp(s,q[0]+openingSide(s),q[1]+1),pp(s,q[0],q[1]),[0,e*.15,.35,s*.15],[.66,.72,.84,1]);
 }
 }
 const wall=tex['seamless-wall']?'seamless-wall':'stone';
 draw(wet,tex.water?'water':'stone',7,[sec,0,0,0]);draw(riverWet,tex.water?'water':'stone',7,[sec,1,0,0]);draw(floor,wall,9,[vel/10,0,0,0]);draw(edge,wall,9,[vel/10,0,0,0]);draw(v,wall,9,[vel/10,0,0,0]);
}
function oppositeX(s){return 27.1+4.3*Math.sin(s*.024+1)+1.2*Math.sin(s*.072)}
function chamber(){let cliffs=[],roof=[],bank=[],rails=[],sleepers=[],low=[],shoreFace=[];
 const wall=tex['seamless-wall']?'seamless-wall':'stone',step=1.65;
 const start=Math.floor((camS-10)/step)*step,end=camS+126;
 for(let s=start;s<end;s+=step){const e=s+step,A=aperture(s),B=aperture(e),G=grotto(s),G2=grotto(e);
 if(A>.001||B>.001){const qp=(t,x,y)=>pp(t,x*openingSide(t),y);
 const bx=oppositeX(s),ex=oppositeX(e),ground=waterLevel(s)+1.5-railY(s),ground2=waterLevel(e)+1.5-railY(e);
 let tone=coolTone(s,[.50,.65,.79,1]),warm=coolTone(s,[.72,.66,.57,1]);
 // Continuous cavern roof arch joining far rock face, not sky.
 function caveR(t,j){const x=oppositeX(t),a=j/11;let off=1.5+a*(x+12);
 const y=5.1+Math.sin(a*Math.PI)*10.7+1.1*Math.sin(t*.071+j*.52)+.62*Math.cos(t*.17+j*1.1);return [off,y]}
 for(let j=0;j<11;j++){const p=caveR(e,j),q=caveR(e,j+1),r=caveR(s,j+1),w=caveR(s,j);
 quad(roof,qp(e,p[0],p[1]),qp(e,q[0],q[1]),qp(s,r[0],r[1]),qp(s,w[0],w[1]),[j*.4,e*.085,(j+1)*.4,s*.085],coolTone(s,[.30,.42,.55,1]));}
 // Far cliff, irregular vertical ribs from ledge to the dark vault
 for(let j=0;j<5;j++){let f=j/5,f2=(j+1)/5;function far(t,f){return [oppositeX(t)+3.6+2.6*f+1.4*Math.sin(t*.092+f*10),ground+(16+1.4*Math.cos(t*.06))*f]}
 let p=far(e,f),q=far(e,f2),r=far(s,f2),w=far(s,f);quad(cliffs,qp(e,p[0],p[1]),qp(e,q[0],q[1]),qp(s,r[0],r[1]),qp(s,w[0],w[1]),[f*2,e*.095,f2*2,s*.095],coolTone(s,[.42,.54,.67,1]));}
 quad(bank,qp(e,ex-2.7,ground2),qp(e,ex+5.0,ground2),qp(s,bx+5,ground),qp(s,bx-2.7,ground),[0,e*.18,2,s*.18],tone);
 quad(bank,qp(e,ex-4.2,waterLevel(e)-railY(e)),qp(e,ex-2.7,ground2),qp(s,bx-2.7,ground),qp(s,bx-4.2,waterLevel(s)-railY(s)),[0,e*.15,.6,s*.15],[.33,.48,.62,1]);
 // Generated cliff surface applied to the actual edge; u runs along the far bank.
 const u0=s/14,u1=e/14;const k=[.85,.94,1,1];

 tri(shoreFace,qp(e,ex-3.1,waterLevel(e)+2.5-railY(e)),[u1,0],k);tri(shoreFace,qp(e,ex-3.75,waterLevel(e)-.3-railY(e)),[u1,1],k);tri(shoreFace,qp(s,bx-3.1,waterLevel(s)+2.5-railY(s)),[u0,0],k);
 tri(shoreFace,qp(s,bx-3.1,waterLevel(s)+2.5-railY(s)),[u0,0],k);tri(shoreFace,qp(e,ex-3.75,waterLevel(e)-.3-railY(e)),[u1,1],k);tri(shoreFace,qp(s,bx-3.75,waterLevel(s)-.3-railY(s)),[u0,1],k);
 // actual two steel rails and sleepers upon the opposite shelf
 for(let side of [-1,1]){let off=side*.685;quad(rails,qp(e,ex+off-.06,ground2+.09),qp(e,ex+off+.06,ground2+.09),qp(s,bx+off+.06,ground+.09),qp(s,bx+off-.06,ground+.09),[0,0,1,1],[.48,.53,.58,1]);}
 for(let k=0;k<2;k++){let t=s+k*.8,u=t+.21,x=oppositeX(t),xx=oppositeX(u);quad(sleepers,qp(u,xx-1.42,waterLevel(u)+1.55-railY(u)),qp(u,xx+1.42,waterLevel(u)+1.55-railY(u)),qp(t,x+1.42,waterLevel(t)+1.55-railY(t)),qp(t,x-1.42,waterLevel(t)+1.55-railY(t)),[0,0,1,1],warm);}
 }
 // Low ledges on either side of the main railway in the high enclosed grotto
 if((G>.005||G2>.005)&&Math.max(bridge(s),bridge(e))<.08&&Math.max(A,B)<.12&&!branchNear(s)){for(let side of [-1,1]){let x=side*(2.45+.19*Math.sin(s*.23)),xx=side*(2.45+.19*Math.sin(e*.23)),h=G*(.72+.16*Math.sin(s*.36)),hh=G2*(.72+.16*Math.sin(e*.36));
 quad(low,pp(e,xx,0),pp(e,xx,hh),pp(s,x,h),pp(s,x,0),[0,e*.15,.3,s*.15],[.69,.67,.67,1]);
 quad(low,pp(e,xx,hh),pp(e,xx+side*.48,hh),pp(s,x+side*.48,h),pp(s,x,h),[0,e*.15,.23,s*.15],[.83,.80,.76,1]);}}
 }
 draw(cliffs,wall,5);draw(roof,wall,5);draw(bank,wall,5);draw(shoreFace,'cliff-distant',5);draw(sleepers,'sleeper',5);draw(rails,'road',4);draw(low,wall,5);
 // Empty far branch: wood portal frames projected to its own world positions.
 for(let s=Math.ceil((camS+3)/12.1)*12.1;s<camS+124;s+=12.1){if(aperture(s)<.18)continue;const x=oppositeX(s)*openingSide(s),p=project(s,x,waterLevel(s)+1.5-railY(s)),d=p[2];if(d<2)continue;
 // use real geometry of the opposite portal, not screen-sized stickers
 let a=[];quad(a,pp(s,x-2.45,waterLevel(s)+5.2-railY(s)),pp(s,x+2.45,waterLevel(s)+5.2-railY(s)),pp(s,x+2.45,waterLevel(s)+1.5-railY(s)),pp(s,x-2.45,waterLevel(s)+1.5-railY(s)),[0,0,1,1],[.65,.69,.76,1]);
 draw(a,'timber-portal',5);
 }
}
function ceilingDetails(){if(!tex.stalactite)return;for(let s=Math.ceil((camS+2)/11)*11;s<camS+65;s+=11){const a=aperture(s),p=project(s,a>.4?-1.35:Math.sin(s*.81)*.8,4.02+grotto(s)*8.6),d=p[2];if(d<1.6)continue;const h=(.68+.21*Math.sin(s*.45))*F/d,w=h*tex.stalactite.w/tex.stalactite.h;rect('stalactite',p[0]-w*.5,p[1]-.12*h,w,h,coolTone(s,[.70,.73,.77,1-sm(54,65,d)]),5,[0,0,0,0],Math.sin(s)>0?[1,0,0,1]:[0,0,1,1],false,d-.1)}}
function lakeStalactites(){
 if(!tex.stalactite)return;
 for(let s=Math.ceil((camS+6)/7.8)*7.8;s<camS+80;s+=7.8){
  if(bridge(s)<.6)continue;
  for(let i=0;i<2;i++){
   const u=.26+.20*i+.10*Math.sin(s*.71+i*2.2),roof=cross(s,u),p=project(s,roof[0],roof[1]-.12),d=p[2];
   if(d<3.0)continue;const h=Math.min(H*.35,(2.3+1.25*Math.sin(s*.19+i*2.1)**2)*F/d),w=h*tex.stalactite.w/tex.stalactite.h;
   rect('stalactite',p[0]-w*.5,p[1]-h*.10,w,h,coolTone(s,[.70,.74,.83,1-sm(58,80,d)]),5,[0,0,0,0],i?[1,0,0,1]:[0,0,1,1],false,d-.12);
  }
 }
}
function vistaObjects(){let as=[];for(let j=0;j<windows.length;j++){let [a,b,side]=windows[j];if(camS>b+15||camS<a-120)continue;
 for(let i=0;i<6;i++){let s=a+16+i*(b-a-30)/5,off=i===2?20.7:29+(i%3)*8.2;
 if(s-camS<3||s-camS>124)continue;
 let p=project(s,off*side,waterLevel(s)-railY(s)),d=p[2];if(d<2)continue;
 let key=i===2?'waterfall':'rock-buttress';if(!tex[key])continue;
 let h=(i===2?14.8:7.5+(i%3)*1.5)*F/d,w=h*tex[key].w/tex[key].h;
 if(key==='waterfall'){rect('rock-buttress',p[0]-w*1.03,p[1]-h*1.10,w*1.34,h*1.12,[.50,.70,.90,1],5,[0,0,0,0],[1,0,0,1],false,d+.45);rect('rock-buttress',p[0]+w*.09,p[1]-h*.98,w*1.04,h,[.50,.69,.86,1],5,[0,0,0,0],[0,0,1,1],false,d+.3)}
 rect(key,p[0]-w*.5,p[1]-h,w,h,coolTone(s,[.80,.91,1,1]),key==='waterfall'?8:5,[sec,0,0,0],[0,0,1,1],false,d-.02);
 }
}}
const color=(r,g,b,a=1)=>[r,g,b,a];
const lights=[],portals=[],bits=[];let seed=7914;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(let s=-6,i=0;s<ods[DURATION*100]+150;i++){const open=aperture(s)>.35;if((!open||i%4===0)&&!gap(s-3,s+3)){const side=open?-openingSide(s):(i%5===1||i%5===2)?1:-1;portals.push({s,side,kind:'portal',id:i});lights.push({s,side});} s+=open?13+rand()*7:10+rand()*5}
// Keep darkness between pools of light, but never let the lake passage go
// without a visible fixture for a long time. On that bank the new lights are
// wall brackets, not fake freestanding arches across the view.
if(RIDER_LANTERN_TINT){
 const base=[...lights];let added=0;
 for(let i=0;i<base.length-1;i++){
  const a=base[i].s,b=base[i+1].s,n=Math.ceil((b-a)/17.5);
  for(let j=1;j<n;j++){
   let z=mix(a,b,j/n);if(gap(z-2.6,z+2.6)){
     const offsets=[-4.5,4.5,-8,8];let alt=offsets.map(x=>z+x).find(x=>x>a+4&&x<b-4&&!gap(x-2.6,x+2.6));if(alt===undefined)continue;z=alt;
   }
   const side=aperture(z)>.2?-openingSide(z):(added%2===0?1:-1),forceWall=aperture(z)>.18||grotto(z)<.3;
   portals.push({s:z,side,kind:'portal',id:10000+added,forceWall});lights.push({s:z,side});added++;
  }
 }
 lights.sort((a,b)=>a.s-b.s);
}
for(let s=-5;s<ods[DURATION*100]+150;s+=4.5+rand()*4.1){let side=rand()<.5?-1:1, off=side*(2.22+rand()*.63),r=rand();let kind=r<(s>430?.46:.25)?'crystal':'rock';
bits.push({s,off,kind,sz:(.28+rand()*.61)*(kind==='rock'?1.55:1),mirror:rand()<.5, shade:.64+rand()*.32})}
// A warning sign may not share the plane of a support or disappear behind
// a rock. Select a nearby straight, unoccupied point while maintaining 2 s lead.
for(const h of hazards){
 let options=[];for(let dt=-.30;dt<=.30;dt+=.05){
  const t=routeAt(Math.max(0,realAt(h.t)-2.15+dt)),z=metre(t),dir=aperture(z)>.12?-openingSide(z):h.side;
  if(gap(z-1,z+1))continue;
  const portalGap=Math.min(...portals.map(p=>Math.abs(p.s-z))),rockGap=Math.min(30,...bits.filter(b=>Math.sign(b.off)===dir).map(b=>Math.abs(b.s-z)));
  options.push({t,z,dir,score:Math.min(5,portalGap)*3+Math.min(3,rockGap)*1.3-Math.abs(dt)*5});
 }
 options.sort((a,b)=>b.score-a.score);if(options.length){const v=options[0];h.warnT=v.t;h.warnS=v.z;h.side=v.dir;}
 // On a trestle, attach the sign to the FRONT of a real portal, opposite
 // its lantern. This avoids hiding the arrow behind the frame or lamp.
 if(onBridge(h.warnS)){
   const choices=portals.filter(p=>onBridge(p.s)&&realAt(h.t)-realAt(timeOfMetre(p.s-.48))>=1.8&&realAt(h.t)-realAt(timeOfMetre(p.s-.48))<=2.48).sort((a,b)=>Math.abs(a.s-h.warnS)-Math.abs(b.s-h.warnS));
   if(choices.length){const q=choices[0];h.warnS=q.s-.48;h.warnT=timeOfMetre(h.warnS);h.side=-q.side;h.mounted=true;}
 }

}
// A few larger natural mineral clusters, rather than turning every pebble
// into a lamp. Each light is registered at the same actual position as its art.
const gemSources=[],plannedGems=[];
for(let [a,b,hue] of ROUTE.gemZones){let n=Math.max(2,Math.floor((b-a)/(hue==='mixed'?3.8:hue==='green'?5.4:8.7)));
 for(let i=0;i<n;i++){let t=mix(a+2,b-2,(i+.2)/Math.max(1,n-.5)),side=i%2?-1:1;
 if(aperture(metre(t))>.10)side=-openingSide(metre(t));
 plannedGems.push([t,side,hue==='mixed'?['blue','green','red'][i%3]:hue, (hue==='mixed'||hue==='green')&&i%3===2]); if((hue==='mixed'||hue==='green')&&i%3===0){let z=Math.min(b-1,t+1.4);plannedGems.push([z,-side,hue==='mixed'?['green','red','blue'][i%3]:hue,true]);}}}
for(let [at,side,hue,hang] of plannedGems){
 let target=metre(at),safe=z=>(hang||!onBridge(z))&&!gap(z-2.0,z+2.0)&&!(side===openingSide(z)&&aperture(z)>.2);
 let candidate=bits.filter(b=>b.kind==='crystal'&&!b.glowColor&&Math.sign(b.off)===side&&safe(b.s)&&Math.abs(b.s-target)<26)
  .sort((a,b)=>{const score=x=>Math.abs(x.s-target)+Math.max(0,5-Math.min(...lights.map(l=>Math.abs(l.s-x.s))))*3;return score(a)-score(b)})[0];
 if(!candidate){let chosen=[0,-3,3,-6,6,-9,9].map(v=>target+v).find(safe);if(chosen===undefined)continue;candidate={s:chosen,off:side*2.35,kind:'crystal',sz:.78,mirror:side<0,shade:.95};bits.push(candidate)}
 candidate.glowColor=hue;candidate.sz=clamp(candidate.sz*1.65,.83,1.23);candidate.shade=1;
 if(hang&&grotto(candidate.s)>.45){const roof=cross(candidate.s,side<0?.29:.71);candidate.off=roof[0];candidate.hanging=true;candidate.y=roof[1]-.12;candidate.sz*=1.35;}
 gemSources.push({s:candidate.s,off:candidate.off,y:candidate.hanging?candidate.y-candidate.sz*.8:.44*candidate.sz,hue,strength:1.04+candidate.sz*.12});

}
for(const h of hazards)if(h.type==="glow")gemSources.push({s:h.s,off:0,y:2.4,hue:h.hue,strength:1.04});
// No lanterns may hang over an actual missing rail span. High crystalline
// clusters on the roof illuminate the takeoff and landing without touching the
// rider. Their field reaches downward from the higher ceiling.
for(let i=0;i<flights.length;i++){
 const jump=flights[i];
 for(let side of [-1,1]){
  const z=side<0?jump.lip-1.6:jump.touch+1.6,roof=cross(z,side<0?.40:.60);
  const size=clamp((roof[1]-3.05)/2.1,.38,1.44),hue=['blue','green','red'][(i+(side>0?1:0)+ROUTE_INDEX)%3];
  const c={s:z,off:roof[0],y:roof[1]-.12,kind:"crystal",hanging:true,sz:size,glowColor:hue,mirror:side<0,shade:1};
  bits.push(c);gemSources.push({s:z,off:c.off,y:c.y-size*.75,hue,strength:1.05,ceilingGap:true});
 }
}

gemSources.sort((a,b)=>a.s-b.s);
function gemLower(s){let a=0,b=gemSources.length;while(a<b){let m=(a+b)>>1;if(gemSources[m].s<s)a=m+1;else b=m}return a}
const gemCache=new Map();
function gemWorld(s,off,y){
 const key=Math.round(s*10)+','+Math.round(off*10)+','+Math.round(y*10);
 if(gemCache.has(key))return gemCache.get(key);
 let red=0,green=0,blue=0;
 for(let i=gemLower(s-14);i<gemSources.length;i++){const a=gemSources[i];let d=a.s-s;if(d>14)break;const q=a.strength*Math.exp(-d*d/(a.ceilingGap?52:18)-(off-a.off)**2/(a.ceilingGap?42:12)-(y-a.y)**2/(a.ceilingGap?95:8));
  if(a.hue==='blue'){red+=.045*q;green+=.32*q;blue+=.89*q;}else if(a.hue==='green'){red+=.06*q;green+=.83*q;blue+=.31*q;}else{red+=.90*q;green+=.10*q;blue+=.14*q;}
 }
 const flow=river(s),rs=riverSide(s),f=flow*Math.exp(-((off-rs*3.1)**2)/35-(y*y)/30);const col=[red+.035*f,green+.35*f,blue+.67*f];gemCache.set(key,col);return col;
}
function gemRider(s){
 let q=[0,0,0,0,0,0];for(let i=gemLower(s-14);i<gemSources.length;i++){const a=gemSources[i];let d=a.s-s;if(d>14)break;let channel=(a.hue==='blue'?0:a.hue==='green'?2:4)+(a.off>0?1:0);const value=a.strength*Math.exp(-d*d/(a.ceilingGap?58:21)-(Math.abs(a.off)-1.0)**2/(a.ceilingGap?42:12)-(a.y-1.0)**2/(a.ceilingGap?110:24));if(Math.abs(a.off)<.1){q[channel]+=value*.7;q[channel+1]+=value*.7}else q[channel]+=value}
 q[riverSide(s)>0?1:0]+=.56*river(s);return q.map(x=>Math.min(1.05,x));
}
function lightLower(s){let a=0,b=lights.length;while(a<b){let m=(a+b)>>1;if(lights[m].s<s)a=m+1;else b=m}return a}
const lightCache=new Map(),worldLightCache=new Map();const lightsFor=s=>{const cacheKey=Math.round(s*50);if(lightCache.has(cacheKey))return lightCache.get(cacheKey);let l=0,r=0;for(let i=lightLower(s-15);i<lights.length;i++){const a=lights[i];let d=a.s-s;if(d>15)break;let g=1.32*Math.exp(-d*d/(RIDER_LANTERN_TINT?(d<0?19:31):(d<0?7:14)));if(a.side<0)l+=g;else r+=g}const out=[Math.min(l,1.35),Math.min(r,1.35)];lightCache.set(cacheKey,out);return out};
// Keep the character's approved light envelope unchanged. Rock and track
// receive much tighter independent pools with dark intervals between them.
function worldLightsFor(s){
 if(!RIDER_LANTERN_TINT)return lightsFor(s);
 const key=Math.round(s*50);if(worldLightCache.has(key))return worldLightCache.get(key);
 let l=0,r=0;for(let i=lightLower(s-12);i<lights.length;i++){const a=lights[i];let d=a.s-s;if(d>12)break;
  const g=1.38*Math.exp(-d*d/(d<0?7.0:12.0));if(a.side<0)l+=g;else r+=g;
 }
 const result=[Math.min(1.38,l),Math.min(1.38,r)];worldLightCache.set(key,result);return result;
}

// Selected foreground buttresses frame the dark passages without obscuring the rider.
for(const [i,t0] of [15.1,18.3,25.9,27.4,42.7,45.1,46.6,52.4,54.1,61.3,65.8,70.2].entries()){
 const dir=i%3===0?1:-1;bits.push({s:ods[Math.round(t0*100)],off:dir*(4.15+(i%3)*.51),kind:'rock-buttress',sz:1.55+(i%3)*.18,mirror:dir>0,shade:.93});
}
function grad(t){return [1,aperture(dist),0]}
function scenery(){gl.uniform4f(U.aux,0,0,0,RIDER_LANTERN_TINT?1:0);
 let key=tex['seamless-wall']?'seamless-wall':'stone';let im=tex[key];if(!im)return;const open=Math.max(aperture(camS+30),aperture(camS));let scale=Math.max(W/im.w,H/im.h)*1.25,ww=im.w*scale,hh=im.h*scale;
 const sx=-slopeX*W*.24-gaze*W*.047;
 rect(key,(W-ww)/2+sx,cy-hh*.615,ww,hh,[.085+.045*open,.10+.055*open,.14+.07*open,1],5);
}
function track(){let a=[],r=[],ties=[],trestle=[],deck=[],beams=[],piers=[],end=camS+72, ds=.63, lo=Math.floor((camS+1.1)/ds)*ds, fog=grad(sec);gl.uniform3f(U.fog,.20-.06*fog[1],.18+.08*fog[1],.17+.11*fog[1]);
 for(let s=lo+Math.floor((end-lo)/ds)*ds;s>=lo-.00001;s-=ds){const e=s+ds;if(gap(s,e))continue;const c1=light(s),c2=light(e),near1=clamp(1-(s-camS)/50),near2=clamp(1-(e-camS)/50);
 const aa=pp(e,-1.91),bb=pp(e,1.91),cc=pp(s,1.91),dd=pp(s,-1.91);
 if(onBridge(s)||onBridge(e)){
  let tone=[.69*c2[0],.57*c2[1],.46*c2[2],1],tone2=[.69*c1[0],.57*c1[1],.46*c1[2],1];
  quad(deck,pp(e,-1.85,.012),pp(e,1.85,.012),pp(s,1.85,.012),pp(s,-1.85,.012),[0,0,1,1],tone,tone2);
  for(const side of [-1,1]){const x=side*1.72;
    quad(beams,pp(e,x,.05),pp(e,x,-.32),pp(s,x,-.32),pp(s,x,.05),[0,0,1,1],RIDER_LANTERN_TINT?coolTone(s,[.67,.51,.36,1]):[.67,.51,.36,1]);
    quad(beams,pp(e,x-side*.21,.04),pp(e,x,.04),pp(s,x,.04),pp(s,x-side*.21,.04),[0,0,.5,1],RIDER_LANTERN_TINT?coolTone(s,[.78,.65,.49,1]):[.78,.65,.49,1]);
  }
 }else quad(a,aa,bb,cc,dd,[0,e/2.75,1,s/2.75],[c2[0],c2[1],c2[2],near2],[c1[0],c1[1],c1[2],near1]);
 // rail foot, oxidised sides, polished head, a slender bevel catching amber light
 for(const sign of [-1,1]){const xx=sign*.678,widen=1.08+sm(12,56,s-camS)*.37;for(const [x0,h0,x1,h1,co] of [[-.042,.012,.042,.012,[.22,.19,.17]],[-.028,.012,-.028,.088,[.31,.28,.26]],[.028,.012,.028,.088,[.32,.29,.26]],[-.036,.088,.036,.088,[.62,.59,.56]],[-.035,.089,-.024,.09,[.81,.80,.77]],[.023,.089,.036,.089,[.59,.55,.49]]]){
 const col1=[co[0]*c2[0],co[1]*c2[1],co[2]*c2[2],clamp((end-e)/15,0,1)],col2=[co[0]*c1[0],co[1]*c1[1],co[2]*c1[2],clamp((end-s)/15,0,1)];
 quad(r,pp(e,xx+x0*widen,h0),pp(e,xx+x1*widen,h1),pp(s,xx+x1*widen,h1),pp(s,xx+x0*widen,h0),[0,0,1,1],col1,col2);
 }}
 }
 // Trestle legs reach through the water plane; braces join the same structure.
 for(let u=Math.ceil((camS+1.1)/7.0)*7.0;u<end;u+=7.0){
  if(!onBridge(u)||bridge(u)<.16)continue;
  const bottom=lakeY-railY(u)-1.5,depth=-bottom;
  for(let side of [-1,1]){let x=side*1.42;
   quad(piers,pp(u,x-.13,-.31),pp(u,x+.13,-.31),pp(u,x+.36,bottom),pp(u,x-.36,bottom),[0,0,1,1],[.49,.38,.28,1]);
   let endS=Math.min(u+7.0,(bridgeAt(u)?.[1]??u)+8);
   if(onBridge(endS)&&bridge(endS)>.12){quad(piers,pp(u,x-.11,-.5),pp(u,x+.11,-.5),pp(endS,x+.18,lakeY-railY(endS)+.7),pp(endS,x-.18,lakeY-railY(endS)+.7),[0,0,1,1],[.47,.36,.25,1]);}
  }
  quad(piers,pp(u,-1.75,-.10),pp(u,1.75,-.10),pp(u,1.75,-.43),pp(u,-1.75,-.43),[0,0,1,1],[.65,.50,.35,1]);
  if(depth>3.9){quad(piers,pp(u,-1.55,-.6),pp(u,-1.35,-.6),pp(u,1.6,bottom+.9),pp(u,1.42,bottom+.9),[0,0,1,1],[.47,.36,.25,1]);
   quad(piers,pp(u,1.55,-.6),pp(u,1.35,-.6),pp(u,-1.6,bottom+.9),pp(u,-1.42,bottom+.9),[0,0,1,1],[.50,.39,.27,1]);}
 }
 draw(piers,'sleeper',5);draw(deck,'sleeper',5);draw(beams,'sleeper',5);draw(a,'road',1,[vel/10,0,0,.32]);
 for(const s of flights.flatMap(f=>[f.lip-1.8,f.lip-.28,f.touch+.28,f.touch+1.8])){if(s<camS+1.1||s>camS+73)continue;
 const depth=2.2;
 for(let side of [-1,1]){let x=side*1.14;quad(trestle,pp(s,x-.15,.025),pp(s,x+.15,.025),pp(s,x+.29,-depth),pp(s,x-.29,-depth),[0,0,1,1],[.62,.49,.39,1]);}
 quad(trestle,pp(s,-1.47,-.02),pp(s,1.47,-.02),pp(s,1.47,-.28),pp(s,-1.47,-.28),[0,0,1,1],[.78,.65,.53,1]);
 quad(trestle,pp(s,-1.16,-.18),pp(s,-.96,-.24),pp(s,1.15,-depth+.25),pp(s,.96,-depth+.27),[0,0,1,1],[.61,.48,.36,1]);
 }draw(trestle,'sleeper',5);

 const iv=2.75/4;for(let s=Math.ceil((camS+1.6-.23)/iv)*iv+.23;s<end;s+=iv){
 const mid=s+.11, e=s+.22;if(gap(s,e))continue;const shade=light(mid),a=clamp(1-(s-camS)/73),co=[shade[0]*.91,shade[1]*.90,shade[2]*.94,sm(0,.3,a)],l=1.36+.08*Math.sin(s*3),r=1.34+.08*Math.cos(s*4);
 quad(ties,pp(e,-l,.035),pp(e,r,.035),pp(s,r,.035),pp(s,-l,.035),[0,0,1,1],co);
 }draw(ties,'sleeper',5);draw(r,'road',4);
}
const branchPaths=ROUTE.forks.map(([a,b,side])=>[metre(a),metre(b),side]);
const branchNear=s=>branchPaths.some(([a,b])=>s>a-6&&s<b+6);
const branchOff=(a,b,side,t)=>side*(.04+7.6*sm(a,a+Math.min(36,(b-a)*.6),t));
const branchLamps=branchPaths.map(([a,b,side])=>{const t=a+Math.min(27,(b-a)*.65),x=branchOff(a,b,side,t)+side*1.14;return {s:t,x,side}});

function branches(){
 let bed=[],rail=[],ties=[];for(const [a,b,side] of branchPaths){if(camS>b+14||camS+95<a)continue;
 const len=b-a,off=t=>branchOff(a,b,side,t),fade=t=>1-sm(b-12,b,t),lo=Math.max(a,camS+1.5),hi=Math.min(b,camS+110);
 for(let t=lo;t<hi;t+=.8){let e=Math.min(t+.8,b),x=off(t),xx=off(e),co=light(t,x,0),ce=light(e,xx,0),f=fade(t),f2=fade(e);
  if(gap(t,e))continue;quad(bed,pp(e,xx-1.48,.018),pp(e,xx+1.48,.018),pp(t,x+1.48,.018),pp(t,x-1.48,.018),[0,e*.27,1,t*.27],[ce[0],ce[1],ce[2],f2],[co[0],co[1],co[2],f]);
  for(let k of [-1,1]){let z=k*.678;quad(rail,pp(e,xx+z-.055,.117),pp(e,xx+z+.055,.117),pp(t,x+z+.055,.117),pp(t,x+z-.055,.117),[0,0,1,1],[ce[0]*.85,ce[1]*.83,ce[2]*.79,f2],[co[0]*.85,co[1]*.83,co[2]*.79,f]);}
  const ee=Math.min(t+.23,b),xe=off(ee);quad(ties,pp(ee,xe-1.36,.054),pp(ee,xe+1.36,.054),pp(t,x+1.36,.054),pp(t,x-1.36,.054),[0,0,1,1],[co[0]*.78,co[1]*.78,co[2]*.78,f]);
 }
 }
 draw(bed,'road',5);draw(ties,'sleeper',5);draw(rail,'road',4);
 for(const l of branchLamps){if(l.s<camS+2||l.s>camS+85)continue;const p=project(l.s,l.x-l.side*1.14,0),z=p[2];if(z<1.6)continue;
  const x=l.x-l.side*1.14,ar=[];quad(ar,pp(l.s,x-1.6,3.35),pp(l.s,x+1.6,3.35),pp(l.s,x+1.6,0),pp(l.s,x-1.6,0),l.side<0?[1,0,0,1]:[0,0,1,1],[.85,.78,.70,1]);draw(ar,'timber-portal',5);
  const g=project(l.s,l.x,2.4),rr=.60*F/z;gl.depthMask(false);rect('halo',g[0]-rr,g[1]-rr,rr*2,rr*2,[1,.62,.22,.46],5,undefined,undefined,true,z-.025);gl.depthMask(true);
 }
}
function light(s,off=0,y=0){if(!frameMemo)return lightRaw(s,off,y);let m=frameMemo.surface;if(!m){m=new Map;frameMemo.surface=m}const key=Math.round(s*100)+":"+Math.round(off*100)+":"+Math.round(y*100);if(m.has(key))return m.get(key);const v=lightRaw(s,off,y);m.set(key,v);return v}
function lightRaw(s,off=0,y=0){
 let [a,b]=worldLightsFor(s),q=Math.min(1.2,a+b);
 if(!RIDER_LANTERN_TINT)return [.58+.63*q,.60+.46*q,.68+.23*q];
 const base=.047+.084*aperture(s)+.036*grotto(s);
 const vertical=Math.exp(-((y-2.65)*(y-2.65))/22);
 q=clamp(vertical*(a*Math.exp(-((off+2.32)*(off+2.32))/18)+b*Math.exp(-((off-2.32)*(off-2.32))/18)),0,1.35);
 let branchGlow=0;for(const b of branchLamps){if(Math.abs(b.s-s)>15)continue;branchGlow+=1.1*Math.exp(-((b.s-s)**2)/18-((off-b.x)**2)/14-((y-2.4)**2)/19)}const gem=gemWorld(s,off,y);return [base+1.17*q+gem[0]+branchGlow,base+.026+.94*q+gem[1]+.76*branchGlow,base+.04+.64*q+gem[2]+.40*branchGlow];
}
function waterTone(s){
 if(!RIDER_LANTERN_TINT)return [.55,.78,.85,1];
 const q=clamp((worldLightsFor(s)[0]+worldLightsFor(s)[1])*.6);
 return [.075+.31*q,.13+.30*q,.23+.31*q,1];
}
function coolTone(s,base){
 if(!RIDER_LANTERN_TINT)return base;
 const glow=clamp((worldLightsFor(s)[0]+worldLightsFor(s)[1])*.7);
 return [base[0]*(.17+.65*glow),base[1]*(.22+.60*glow),base[2]*(.32+.54*glow),base[3]];
}
function props(){const all=[];for(let p of portals)if(p.s>camS+1.6&&p.s<camS+73)all.push(p);for(let p of bits)if(p.s>camS+1.45&&p.s<camS+56)all.push(p);all.sort((a,b)=>b.s-a.s);
 const pal=grad(sec);for(const b of all){
 if(b.kind==='portal'){
 const p=project(b.s,0,0);if(p[2]<1.3)continue;
 const flip=b.side>0;
 if(!onBridge(b.s)&&(b.forceWall||aperture(b.s)>.02||(grotto(b.s)<.35&&Math.sin(b.s*.07)<.55))){
   // In a narrow rock throat a full wooden frame would clip through the stone. Its lamp is
   // mounted directly on an iron-and-wood wall bracket instead. Light position stays physical.
   const wallX=b.side*2.52,anchor=project(b.s,wallX,3.55),hh=1.05*F/anchor[2],ww=hh*tex['wall-lantern'].w/tex['wall-lantern'].h;
   const xx=anchor[0]-(flip?.74:.26)*ww,yy=anchor[1],alp=(1-sm(36,65,anchor[2]))*sm(1.3,1.9,anchor[2]);
   rect('wall-lantern',xx,yy,ww,hh,[.95,.91,.85,alp],2,[0,-.0017*clamp((8-anchor[2])/7),0,0],flip?[1,0,0,1]:[0,0,1,1],false,anchor[2]);
   const cx=xx+ww*(flip?.40:.60),cy=yy+hh*.67,rr=hh*.6;
   rect('halo',cx-rr,cy-rr,2*rr,2*rr,[1,.52,.19,.41*alp],5,undefined,undefined,true,anchor[2]-.01);continue;
 }
 const wide=onBridge(b.s)?3.52:5.48+Math.sin(b.id*1.6)*.18,height=onBridge(b.s)?3.35:3.88+grotto(b.s)*.46;
 const ww=wide*F/p[2],hh=height*F/p[2];const x=p[0]-.5*ww,y=p[1]-.984*hh;
 const fade=(1-sm(42,72,p[2]))*sm(1.3,1.8,p[2]);if(!fade)continue;
 const mod=(.75+.09*Math.cos(b.id*2.7))*(RIDER_LANTERN_TINT?.82:1), blur=clamp((8-p[2])/7)*vel/10;
 let frame=[];quad(frame,pp(b.s,-wide/2,height),pp(b.s,wide/2,height),pp(b.s,wide/2,0),pp(b.s,-wide/2,0),flip?[1,0,0,1]:[0,0,1,1],[mod+.07,mod,mod+.01,fade]);draw(frame,'timber-portal',2,[0,-Math.min(3,blur)*.0027,0,0]);
 const lp=project(b.s,wide*(flip?.29:-.29),height*.684),xx=lp[0],yy=lp[1],r=ww*.099*clamp(1+.012*Math.sin(sec*4+b.id));
 rect('halo',xx-r,yy-r,2*r,2*r,[1,.51,.18,.39*fade],5,undefined,undefined,true,p[2]-.01);
 }else{
 if(onBridge(b.s)&&bridge(b.s)>.10&&!b.hanging)continue;let shot=b.kind;const alt=({crystal:'decor-crystals',flowers:'decor-flowers',fern:'decor-fern',rock:'decor-rock'})[b.kind];if(tex[alt])shot=alt;if(!tex[shot])continue;
 const p=project(b.s,b.off,b.hanging?b.y:0);if(p[2]<1.2)continue;let w=b.sz*F/p[2]*1.55,h=w*tex[shot].h/tex[shot].w;
 if(p[0]+w*.5<0||p[0]-w*.5>W)continue;
 let g=light(b.s,b.off,.35),op=(1-sm(33,55,p[2]))*sm(1,1.7,p[2]);const mt=(b.kind==='rock'?.89:.96)*b.shade,color=[g[0]*mt,g[1]*mt,g[2]*mt,op];
 let bl=clamp((10-p[2])/8)*vel/10;
 if(b.glowColor){
  const tone=b.glowColor==='green'?[.13,1,.43,1]:b.glowColor==='red'?[1,.12,.19,1]:[.16,.52,1,1],fade=op,gy=b.hanging?p[1]:p[1]-h*.94;
  rect(shot,p[0]-w*.5,gy,w,h,[1,1,1,fade],11,[b.glowColor==='green'?1:b.glowColor==='red'?2:0,0,0,0],b.hanging?[0,1,1,0]:b.mirror?[1,0,0,1]:[0,0,1,1],false,p[2]);
  const rr=Math.min(H*.25,w*1.3),xx=p[0],yy=b.hanging?p[1]+h*.51:p[1]-h*.51;gl.depthMask(false);
  rect('gem-halo',xx-rr,yy-rr,rr*2,rr*2,[tone[0],tone[1],tone[2],.54*fade],5,undefined,undefined,true,p[2]-.03);gl.depthMask(true);
 }else rect(shot,p[0]-w*.5,p[1]-h*.94,w,h,color,2,[(b.off>0?1:-1)*.005*bl,-.002*bl,0,0],b.mirror?[1,0,0,1]:[0,0,1,1],false,p[2]);
 }}
}
// Sprite registration: all source frames use the two rear-wheel positions, not image bounds.
// Reference y = the contact point of the *lower* wheel; the other wheel lifts on banks.
const poses={straight:[650,1182,578,1303,1207],rise:[650,1184,578,1303,1207],land:[648,1184,645,1303,1207],left:[572,1180,605,1303,1207],right:[695,1180,620,1303,1207],air:[596,1274,600,1190,1322]};
function bounce(s){let air=0,land=0,rise=0,h=0,flight=false;const f=flightAt(s);
 if(f){const q=s-f.at;
  if(q<f.duration){flight=true;h=f.y+f.vy*q-4.9*q*q-railY(dist);air=sm(0,.15,q)*(1-sm(f.duration-.15,f.duration+.03,q));rise=1-sm(0,.20,q);}
  else land=1-sm(f.duration+.06,f.duration+.55,q);
 }
 return {air,land,rise,h,flight};}
const meshPts={"straight":[[82,269],[216,269],[84,244],[213,244],[60,177],[238,177],[77,143],[222,143],[99,122],[199,122],[119,79],[179,79],[149,11],[90,54],[178,46],[149,73],[148,115],[123,151],[176,150],[84,292],[215,292],[0,0],[60,0],[150,0],[240,0],[300,0],[300,110],[300,220],[300,300],[200,300],[100,300],[0,300],[0,220],[0,110]],"left":[[64,240],[198,266],[69,216],[195,241],[56,151],[237,178],[76,125],[218,144],[98,141],[177,127],[96,88],[154,95],[109,28],[91,61],[189,57],[124,87],[139,124],[114,150],[166,155],[62,265],[196,291],[0,0],[60,0],[150,0],[240,0],[300,0],[300,110],[300,220],[300,300],[200,300],[100,300],[0,300],[0,220],[0,110]],"right":[[92,266],[240,233],[89,240],[234,211],[59,176],[247,146],[80,140],[231,112],[114,126],[201,139],[134,83],[207,77],[194,16],[101,49],[216,46],[166,79],[157,122],[132,151],[185,145],[90,292],[240,257],[0,0],[60,0],[150,0],[240,0],[300,0],[300,110],[300,220],[300,300],[200,300],[100,300],[0,300],[0,220],[0,110]],"rise":[[82,269],[216,269],[84,244],[213,244],[60,177],[238,177],[77,144],[221,145],[99,123],[200,124],[119,75],[179,76],[149,7],[89,53],[178,43],[149,72],[148,111],[122,149],[178,149],[84,292],[215,292],[0,0],[60,0],[150,0],[240,0],[300,0],[300,110],[300,220],[300,300],[200,300],[100,300],[0,300],[0,220],[0,110]],"air":[[76,264],[223,264],[76,241],[225,241],[53,181],[245,181],[67,149],[231,149],[96,126],[204,126],[115,77],[181,78],[149,14],[91,52],[185,49],[148,74],[149,114],[121,146],[179,146],[76,285],[223,285],[0,0],[60,0],[150,0],[240,0],[300,0],[300,110],[300,220],[300,300],[200,300],[100,300],[0,300],[0,220],[0,110]],"land":[[82,269],[216,269],[84,244],[213,244],[60,177],[238,177],[76,145],[222,145],[108,162],[191,162],[118,119],[181,119],[150,53],[118,114],[180,111],[150,130],[150,161],[123,168],[177,168],[84,292],[215,292],[0,0],[60,0],[150,0],[240,0],[300,0],[300,110],[300,220],[300,300],[200,300],[100,300],[0,300],[0,220],[0,110]]},meshTris=[26,24,25,14,24,26,7,14,26,5,7,26,22,33,21,22,13,33,30,3,29,19,30,31,29,20,28,27,3,5,27,5,26,9,18,16,3,18,5,18,7,5,18,9,7,4,32,33,12,15,13,12,22,23,22,12,13,15,12,14,24,12,23,12,24,14,11,15,14,7,11,14,9,11,7,15,11,16,11,9,16,27,1,3,3,1,29,1,20,29,1,27,28,20,1,28,10,15,16,8,10,16,15,10,13,6,4,33,13,6,33,10,6,13,6,10,8,32,0,31,0,19,31,0,30,19,2,32,4,2,0,32,30,2,3,0,2,30,17,8,16,18,17,16,17,2,4,17,18,3,2,17,3,6,17,4,17,6,8];
const atlasDef=window.RIDE_ATLAS||{};
let currentSprite={id:'static',frame:0};
function atlasFrame(id,phase=null){const a=atlasDef[id];if(!a)return null;const idx=phase===null?Math.floor(realAt(sec)*(a.fps||24))%a.frames:Math.round(clamp(phase)*(a.frames-1));let page=a,local=idx;
 if(a.pages){for(const p of a.pages){if(local<p.frames){page=p;break;}local-=p.frames;}}
 if(!tex[page.key])return null;const cols=page.cols,rows=page.rows;
 currentSprite={id,frame:idx};return [page.key,[local%cols/cols,Math.floor(local/cols)/rows,(local%cols+1)/cols,(Math.floor(local/cols)+1)/rows],a.registration,cols,rows]}
function jumpSprite(s){
 const f=flightAt(s);if(!f)return null;const elapsed=s-f.at;
 if(elapsed<f.duration){const q=elapsed/f.duration;return q<.52?['jump-air',q/.52]:['jump-land',(q-.52)/.48]}
 if(elapsed<f.duration+.55)return ['jump-recover',(elapsed-f.duration)/.55];
 return null;
}
function turnAt(d){return (railX(d+1.5)-2*railX(d)+railX(d-1.5))/2.25}
function turnSprite(tilt,bias){
 const e=realAt(sec),c=currentCurve(sec);if(!c)return ['straight',null];
 const q=e-c.ra,remaining=c.rb-e,side=c.side;
 if(q<transitionTime)return ['enter-'+side,q/transitionTime];
 if(remaining<=transitionTime)return ['exit-'+side,1-remaining/transitionTime];
 return [side,(Math.floor((q-transitionTime)*24)%48)/47];
}
function hero(){const p=project(dist,0,.088),hit=bounce(sec);const [l,r]=lightsFor(dist);gl.uniform4f(U.rider,l,r,1,1);const gems=gemRider(dist);gl.uniform4fv(U.gem,gems.slice(0,4));gl.uniform2fv(U.redGem,gems.slice(4));let j=Math.sin(dist*4)*.004+Math.sin(dist*8.15)*.003;const g=F*1.356/p[2],hOff=(hit.h+j)*F/p[2],shade=grad(sec)[1]*.6+grad(sec)[2]*.74;
 let tilt=sm(.0040,.0110,Math.abs(turn)),variants=[['straight',1]],bias=turn>0?'right':'left';if(tilt>.001)variants.push([bias,tilt]);if(hit.rise>.001)variants.push(['rise',hit.rise]);if(hit.air>.001)variants.push(['air',hit.air]);if(hit.land>.001)variants.push(['land',hit.land]);
 // Render transitions on one transparent offscreen surface; select one registered pose at any
 // plateau. Very brief transitions (5 frames), rather than holding a translucent double cart.
 let weights={};for(let [id,v] of variants){for(let k in weights)weights[k]*=(1-v);weights[id]=(weights[id]||0)+v}
 let sorted=Object.entries(weights).filter(x=>x[1]>.005).sort((a,b)=>b[1]-a[1]);let aa=sorted[0][0],bb=sorted[1]&&sorted[1][0],mixv=bb?sorted[1][1]/(sorted[0][1]+sorted[1][1]):0;
 function pose(id,registration){let [ax,ay,gap,iw,ih]=registration||poses[id],sc=g/gap;let bw=iw*sc,bh=ih*sc;let fx=[l,r,shade,0];return {x:p[0]-ax*sc,y:p[1]-ay*sc-hOff,w:bw,h:bh,fx}}
 // Actual H3Anim clip frames. Curvature determines the physical bank, while idle cycles play at 24 FPS.
 const choice=jumpSprite(sec)||duckSprite()||turnSprite(tilt,bias),generated=atlasFrame(choice[0],choice[1]);
 if(generated&&generated[2]){gl.uniform4f(U.rider,l,r,generated[3],generated[4]);const vPose=pose(aa,generated[2]),spin=choice[0]==='straight';rect(generated[0],vPose.x,vPose.y,vPose.w,vPose.h,white,spin?10:3,spin?[generated[3],generated[4],dist/1.6,.88]:vPose.fx,generated[1],false,p[2]-.11);return;}
 currentSprite={id:'static-'+aa,frame:0};
 const v=pose(aa);
 if(!bb||mixv<.005){const atlas=atlasFrame(aa),r=atlas&&atlas[2]?pose(aa,atlas[2]):v;rect(atlas?atlas[0]:'cart-'+aa,r.x,r.y,r.w,r.h,white,3,r.fx,atlas?atlas[1]:[0,0,1,1]);return;}
 const z=pose(bb),vertices=[],uvB=[];for(const idx of meshTris){
  const u=meshPts[aa][idx][0]/300,vv=meshPts[aa][idx][1]/300,bu=meshPts[bb][idx][0]/300,bv=meshPts[bb][idx][1]/300;
  tri(vertices,pt(mix(v.x+v.w*u,z.x+z.w*bu,mixv),mix(v.y+v.h*vv,z.y+z.h*bv,mixv)),[u,vv],white);uvB.push(bu,bv);
 }
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex['cart-'+bb].x);gl.activeTexture(gl.TEXTURE0);
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uvB),gl.STREAM_DRAW);gl.enableVertexAttribArray(ab);gl.vertexAttribPointer(ab,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 draw(vertices,'cart-'+aa,3,[l,r,shade,mixv]);gl.disableVertexAttribArray(ab);
}
function hazardTextures(){
 const sign=document.createElement("canvas");sign.width=256;sign.height=320;const ctx=sign.getContext("2d");
 ctx.fillStyle="#372919";ctx.fillRect(2,2,252,316);ctx.fillStyle="#9d7135";ctx.fillRect(9,9,238,302);ctx.fillStyle="#f0bd58";ctx.fillRect(17,17,222,286);
 ctx.strokeStyle="#422b16";ctx.lineWidth=5;ctx.strokeRect(25,25,206,270);ctx.fillStyle="#38271a";
 for(const [x,y] of [[37,37],[219,37],[37,283],[219,283]]){ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill()}
 ctx.beginPath();ctx.moveTo(103,69);ctx.lineTo(153,69);ctx.lineTo(153,178);ctx.lineTo(196,178);ctx.lineTo(128,251);ctx.lineTo(60,178);ctx.lineTo(103,178);ctx.closePath();ctx.fill();ctx.fillRect(47,45,162,9);
 ctx.strokeStyle="rgba(87,58,27,.22)";ctx.lineWidth=2;for(let i=0;i<27;i++){let x=30+(i*79)%193,y=29+(i*51)%258;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+7+(i%6),y+3);ctx.stroke()}
 return {"hazard-arrow":sign};
}
function drawHazards(){
 const vis=(s,x=0)=>{const p=project(s,x,2);return p[2]>1.35&&p[2]<110};
 const tint=(s,x=0,y=2,k=1)=>{let l=light(s,x,y);return [Math.min(1.35,l[0]*k),Math.min(1.30,l[1]*k),Math.min(1.25,l[2]*k),1]};
 const face=(ar,s,x1,x2,y1,y2,co,uv=[0,0,1,1])=>quad(ar,pp(s,x1,y2),pp(s,x2,y2),pp(s,x2,y1),pp(s,x1,y1),uv,co);
 function marker(s,x,y,rgb,size=.68){let p=project(s,x,y),d=p[2];if(d<1.4||!tex["gem-halo"])return;let rr=size*F/d;gl.depthMask(false);rect("gem-halo",p[0]-rr,p[1]-rr,rr*2,rr*2,[rgb[0],rgb[1],rgb[2],.54],5,undefined,undefined,true,d-.03);gl.depthMask(true)}
 function beam(s,bottom=2.14,top=2.52){let half=onBridge(s)?1.78:2.65,depth=.32,a=[],co=tint(s,0,bottom,1.05),dark=co.map((v,i)=>i===3?v:v*.68);
  face(a,s-depth*.5,-half,half,bottom,top,co);quad(a,pp(s+depth*.5,-half,bottom),pp(s+depth*.5,half,bottom),pp(s-depth*.5,half,bottom),pp(s-depth*.5,-half,bottom),[0,0,1,1],dark);quad(a,pp(s+depth*.5,-half,top),pp(s+depth*.5,half,top),pp(s-depth*.5,half,top),pp(s-depth*.5,-half,top),[0,0,1,1],co);draw(a,"sleeper",5);
  const posts=[];for(let sign of [-1,1]){let x=sign*(half-.13);face(posts,s-depth*.5,x-.16,x+.16,0,top-.10,tint(s,x,1.3,.86),[0,1,1,0])}draw(posts,"sleeper",5);
 }
 for(const h of hazards){const s=h.s,ws=h.warnS,dir=h.side;
  if(!vis(s))continue;
  if(h.type==="beam"){beam(s);marker(s-.22,0,2.37,[1,.67,.26],.42)}
  else if(h.type==="sign"){let a=[];beam(s,3.06,3.38);face(a,s-.16,-.65,.65,2.02,2.91,[1,.90,.72,1]);draw(a,"hazard-arrow",5);marker(s-.18,0,2.30,[1,.61,.20],.48)}
  else{
   let a=[],normal=tint(s,0,2.8,1.2);face(a,s,-1.62,1.62,2.03,3.95,normal);draw(a,"stalactite",5);
   if(h.type==="glow"){const tone=h.hue==="green"?[.12,1,.43]:h.hue==="red"?[1,.12,.19]:[.16,.52,1],b=[];face(b,s-.06,-.55,.55,2.03,3.35,[1,1,1,1],[0,1,1,0]);draw(b,"crystal",11,[h.hue==="green"?1:h.hue==="red"?2:0,0,0,0]);marker(s-.12,0,2.20,tone,.92)}
   else marker(s-.12,0,2.18,[1,.65,.25],.48)
  }
 }
}
function sparks(){const p=project(dist,0,.09),hit=bounce(sec);if(hit.flight)return;let forces=[Math.max(0,turn*.9/.014),Math.max(0,-turn*.9/.014)],a=[];
 for(let side of [-1,1]){let intensity=clamp(forces[side<0?0:1])+hit.land*.85;if(intensity<.24)continue;const wheel=project(dist,side*.678,.09);
 for(let i=0;i<6;i++){let f=(sec*(4+i*.3)+i*.283)%1, sz=H*(.011+.023*(i%3))*intensity,x=wheel[0]+side*f*sz,y=wheel[1]+Math.sin(f*Math.PI)*(-sz*.15)+f*f*sz*.12;let l=sz*.15*(1-f),w=H*.0009,r1=[1,.72,.26,(1-f)*intensity];quad(a,pt(x,y),pt(x+side*l,y-l*.25),pt(x+side*l,y-l*.25+w),pt(x,y+w),[0,0,1,1],r1);}
 }draw(a,'road',4,undefined,true)}
function dust(){let a=[];for(let i=0;i<34;i++){let z=2+((i*3.273-dist*.46)%31+31)%31, side=(i%2?-1:1);let x=((i*3.918)%5+.5)*side+Math.sin(sec*.5+i)*.3,y=(i*8.723)%5+.65+Math.cos(sec*.61+i)*.09;let p=project(camS+z,x,y);if(p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;let r=clamp(F*.009/z,.55,2.1)*W/1300;let a1=sm(2,5,z)*(1-sm(19,31,z))*(sec>48?.65:.28);quad(a,pt(p[0]-r,p[1]),pt(p[0],p[1]-r),pt(p[0]+r,p[1]),pt(p[0],p[1]+r),[0,0,1,1],[1,.8,.44,a1])}draw(a,'road',4,undefined,true)}
let lastChapter=-1,gaze=0,gazeGoal=0;
addEventListener("keydown",e=>{if(mode==="running"&&(e.code==="ArrowLeft"||e.code==="ArrowRight")){e.preventDefault();gazeGoal=e.code==="ArrowLeft"?-1:1}});addEventListener("keyup",e=>{if(e.code==="ArrowLeft"||e.code==="ArrowRight")gazeGoal=0});addEventListener("blur",()=>gazeGoal=0);
c.addEventListener("pointerdown",e=>{if(mode==="running"){gazeGoal=clamp((e.clientX/innerWidth-.5)*3,-1,1);c.setPointerCapture?.(e.pointerId)}});c.addEventListener("pointerup",()=>gazeGoal=0);c.addEventListener("pointercancel",()=>gazeGoal=0);
function render(s){frameMemo=Object.create(null);lightCache.clear();worldLightCache.clear();gemCache.clear();resize();sec=s;let ix=Math.floor(s*100);dist=mix(ods[ix],ods[ix+1],(s*100)%1);vel=speed(s)*RIDE_RATE*factorAt(s);const jumpCam=Math.max(0,...flights.map(f=>sm(f.at-1.15,f.at-.23,s)*(1-sm(f.end+.4,f.end+1.4,s))));
 camS=dist-6.05-jumpCam*1.35;camX=railX(camS);slopeX=(railX(camS+5)-railX(camS-2))/7;
 const plane=(dist-camS+(railX(dist)-camX)*slopeX)/Math.sqrt(1+slopeX*slopeX);
 // Camera previews the grade. A broad crest blocks the next valley until descent.
 const grade=(railY(dist+9)-railY(camS+1.0))/(dist+9-camS-1.0);
 slopeY=Math.atan(clamp(grade,-.68,.64))-.06*jumpCam;
 camY=clamp(railY(dist)+Math.tan(Math.atan(.535)-slopeY)*plane,railY(camS)+1.25,railY(camS)+2.85+grotto(camS)*5.5); slopeY=Math.atan2(railY(dist)-camY,plane)+Math.atan(.535);
 F=Math.min(H*.84,W*.85);cy=H*.408 // landscape; extra room for a phone held upright
 if(W/H<1)cy=H*.46;
 look=clamp(slopeX*.10,-.045,.045);turn=(railX(dist+1.5)-2*railX(dist)+railX(dist-1.5))/2.25;
 gl.clearColor(.055,.067,.077,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);scenery();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);chamber();walls();vistaObjects();ceilingDetails();lakeStalactites();track();branches();props();drawHazards();gl.disable(gl.DEPTH_TEST);dust();gl.enable(gl.DEPTH_TEST);hero();gl.disable(gl.DEPTH_TEST);sparks();
 let ch=ROUTE.chapters.findLastIndex(([t])=>s>=t);if(ch<0)ch=0;let elapsed=s-ROUTE.chapters[ch][0],v=sm(.6,1.4,elapsed)*(1-sm(5.5,7.1,elapsed));if(lastChapter!==ch){lastChapter=ch;$('chapter').textContent=ROUTE.chapters[ch][1];$('name').textContent=ROUTE.title}$('label').style.opacity=0;

}
function start(){$('next-ride').hidden=true;mode='running';t=0;attempt++;crashOverlay.style.display='none';c.getAnimations().forEach(a=>a.cancel());gaze=gazeGoal=0;lastChapter=-1;resetHazards();then=performance.now();lastInput=then;$('card').hidden=true;$('hud').hidden=false;$('resume').hidden=true;$('hud').classList.remove('sleep');render(0)}
function pause(){if(mode==='running'){mode='paused';$('resume').hidden=false;$('hud').hidden=true;$('label').style.opacity=0}else if(mode==='paused'){mode='running';then=performance.now();lastInput=then;$('resume').hidden=true;$('hud').hidden=false}}
function done(){mode='done';duckTouch.style.display='none';rideStatus.style.display='none';$('hud').hidden=true;$('label').style.opacity=0;$('card').hidden=false;$('top').textContent='Замок Арчибальда · Конец поездки';$('title').textContent='Прибыли!';$('desc').textContent='Уклонения: '+avoided+' из '+hazards.length+' · Удары: '+hits+'.';$('start').textContent='Проехать ещё раз';$('next-ride').hidden=false}
function crash(ts,h){mode='crashed';t=h.t;render(t);duckTouch.style.display='none';$('hud').hidden=true;crashOverlay.style.display='grid';crashUntil=ts+1500;c.animate([{transform:'scale(1.02) translateX(0)'},{transform:'scale(1.04) translateX(-8px)'},{transform:'scale(1.03) translateX(6px)'},{transform:'none'}],{duration:280,easing:'ease-out'});}
function loop(ts){if(mode==='crashed'){if(ts>=crashUntil&&!document.hidden)start()}else if(mode==='running'){let dt=Math.min(.09,(ts-then)/1000);gaze=mix(gaze,gazeGoal,1-Math.exp(-4.2*Math.max(0,dt)));const before=t;t=routeAt(realAt(t)+Math.max(0,dt));const collision=updateHazards(before,t,Math.max(0,dt));if(collision){crash(ts,collision)}else if(t>=DURATION-.00001){t=DURATION;render(t);done()}else{render(t);$('hud').classList.toggle('sleep',ts-lastInput>2600)}}then=ts;CampaignFrame(loop)}
$('next-ride').textContent=ROUTE_INDEX===0?'Следующая поездка':'К выбору уровней';$('next-ride').onclick=()=>CampaignGo(ROUTE_INDEX===0?'scene22-audio.html':'LEVELS.html');$('start').onclick=start;$('pause').onclick=pause;$('cont').onclick=pause;$('fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
addEventListener('keydown',e=>{if(e.code==='Space'){if(mode==='running'||mode==='paused'){e.preventDefault();pause()}}if(e.code==='Escape'&&(mode==='running'||mode==='paused'))pause()});
addEventListener('pointermove',()=>{lastInput=performance.now();$('hud').classList.remove('sleep')});c.addEventListener('pointerdown',()=>{lastInput=performance.now();$('hud').classList.remove('sleep')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='running')pause()});
document.title=ROUTE.title+" · Архибальд";$("title").textContent=ROUTE.title;$("desc").textContent="Поездка продолжается автоматически. Держи ↓, чтобы пригнуться под низкими препятствиями.";$("desc").textContent+=" "+ "Удар возвращает в начало поездки.";const files=['bg-mine','bg-falls','bg-grove','timber-portal','stone-portal','wall-lantern','road','sleeper','stone','crystal','rock','rock-buttress','cart-left','cart-right','cart-straight','cart-land','cart-rise','cart-air'];
const opt=['seamless-wall','cavern-far','cavern-enclosed','cliff-distant','water','waterfall','stalactite',...Object.values(atlasDef).flatMap(a=>a.pages?a.pages.map(p=>p.key):[a.key])].filter(k=>!window.RIDE_ART||window.RIDE_ART[k]);let ready=false;
async function loadPack(){const queue=[...files.map(k=>[k,true]),...opt.map(k=>[k,true])];let i=0,done=0;async function worker(){while(i<queue.length){const [k,req]=queue[i++];await load(k,req);done++;$('start').textContent=Math.round(done/queue.length*100)+'%';await new Promise(r=>setTimeout(r,window.CampaignMemory?.isActive()===false?40:8));}}await Promise.all([worker(),worker(),worker()]);}
window.MinecartProgress=()=>({ready,running:mode==='running',ratio:ready?realAt(t)/realDuration:0});
loadPack().then(()=>{let a=document.createElement('canvas');a.width=a.height=128;let cx=a.getContext('2d'),g=cx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,235,184,.8)');g.addColorStop(.21,'rgba(255,181,80,.26)');g.addColorStop(.7,'rgba(255,146,45,.045)');g.addColorStop(1,'rgba(255,117,43,0)');cx.fillStyle=g;cx.fillRect(0,0,128,128);source('halo',a);let gemCanvas=document.createElement('canvas');gemCanvas.width=gemCanvas.height=128;let gc=gemCanvas.getContext('2d'),gg=gc.createRadialGradient(64,64,0,64,64,64);gg.addColorStop(0,'rgba(255,255,255,.82)');gg.addColorStop(.22,'rgba(255,255,255,.27)');gg.addColorStop(.60,'rgba(255,255,255,.07)');gg.addColorStop(1,'rgba(255,255,255,0)');gc.fillStyle=gg;gc.fillRect(0,0,128,128);source('gem-halo',gemCanvas);for(const [key,im] of Object.entries(hazardTextures()))source(key,im);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex['cart-straight'].x);gl.activeTexture(gl.TEXTURE0);ready=true;mode='title';$('start').disabled=false;$('start').textContent='Сесть в вагонетку';render(0);window.MinecartReady=true;CampaignFrame(loop)}).catch(e=>{console.error(e);$('desc').textContent='Не удалось открыть ресурсы поездки. Запусти версию из полной сборки.'});
if(new URLSearchParams(location.search).has('test'))window.rideTest={get ready(){return ready},get state(){return {mode,t,dist,turn,duckProgress,avoided,hits,attempt,warningSigns:false,obstacles:hazards.map(h=>({t:h.t,warnT:h.warnT,type:h.type,done:h.done,lead:realAt(h.t)-realAt(h.warnT),warnScreen:project(h.warnS,h.side*(onBridge(h.warnS)?1.52:1.98),1.7),obstacleScreen:project(h.s,0,2.2)})),poses:Object.keys(tex),light:lightsFor(dist),riderTint:RIDER_LANTERN_TINT,worldBrightness:light(dist),worldLamp:worldLightsFor(dist),gemLight:gemRider(dist),lampCount:lights.length,riderDim:RIDER_DIM,riderBrightness:(()=>{const [l,r]=lightsFor(dist),L=clamp(l/1.18)**1.45,R=clamp(r/1.18)**1.45,base=1-RIDER_DIM+.33*RIDER_DIM*Math.max(L,R);return [base+.67*RIDER_DIM*L,base+.67*RIDER_DIM*R]})(),jump:bounce(t),animation:currentSprite,rate:RIDE_RATE,realDuration,realTime:realAt(t),factor:factorAt(t),actualVelocity:vel,curve:currentCurve(t)?.side||"neutral",trackY:railY(dist),grade:(railY(dist+.5)-railY(dist-.5)),pitch:slopeY,camY,bridge:bridge(dist),flight:flights.findIndex(f=>t>=f.at&&t<f.end),profile:profile.map(p=>[p.time,p.y]),gaps:flights.map(f=>[f.at,f.end,f.lip,f.touch]),wheel:project(dist,0,.088)}},audit(){return {duration:realDuration,route:ROUTE.title,obstacles:ROUTE.obstacles,forks:ROUTE.forks,gems:gemSources.map(g=>({hue:g.hue,ceilingGap:!!g.ceilingGap,side:g.off<0?"left":"right",routeTime:routeAt(0)+(ods.findIndex(z=>z>=g.s)/100),s:g.s})),lampCount:lights.length,maxLampGap:Math.max(...lights.slice(1).map((l,i)=>l.s-lights[i].s)),transitionFPS:TURN_FPS,minFactor:Math.min(...gradeRate),maxFactor:Math.max(...gradeRate),curvePlan:horizontal.map((c,i)=>({side:c.side,routeStart:routeAt(c.ra),routeEnd:routeAt(c.rb),realStart:c.ra,realEnd:c.rb,duration:c.rb-c.ra,neutralBefore:i?c.ra-horizontal[i-1].rb:c.ra,enter:transitionTime,exit:transitionTime,hold:c.rb-c.ra-2*transitionTime})),flights:flights.map(f=>({at:f.at,end:f.end,realStart:realAt(f.at),realEnd:realAt(f.end)}))}},start,pause,testDuck(n){duckProgress=clamp(n);duckDirection=1},seek(n){if(mode==='title'||mode==='done')start();mode='test';$('card').hidden=true;$('hud').hidden=true;$('resume').hidden=true;t=clamp(n,0,DURATION);render(t)}};
})();
