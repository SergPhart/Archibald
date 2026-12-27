/* Early rooms share the same actual Archie gait and backpack choreography as rooms 05–09.

   Adapter positions and safe floor geometry are world pixels. */

(()=>{'use strict';

const HEIGHT=145,SOURCE=.202*HEIGHT/152,RELEASE_OFFSET=(818-576)*SOURCE;

const releaseBottom=[752,752,752,752,752,752,752,752,752,752,752,751,750,748,742,733,726,718,713,709,708,708,708,708,708,708,708,708,708,708,708,708,708,708,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710,710];

const standBottom=[848,848,848,848,848,848,848,848,849,855,866,883,910,930,967,985,997,999,999,999,999,1003,1003,1003,1003];

const REMOVE='backpack_remove_empty_R',DON='backpack_don_full_R';

const legacy={},bag={},clamp=(v,a,b)=>Math.max(a,Math.min(v,b));let promise,emptyGlass;const emptyCache=new Map();

const defaultLoad=url=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error(url));im.src=url});

async function load(loadImage=defaultLoad){return promise??=Promise.all([

 ...Object.entries(window.scene05Cat||{}).map(async([n,v])=>legacy[n]={...v,im:await loadImage('scene05-assets/'+v.file)}),

 ...Object.entries(window.scene05Backpack||{}).map(async([n,v])=>{const m=v.meta||{};bag[n]={im:await loadImage(v.path),frames:v.frames.map(f=>f.rect||f),fps:m.fps||15,anchor:m.anchor||{x:384,y:970},referenceHeight:m.reference_height||800}}),

 ArchiMotion.load(loadImage),ArchiBagReturn.load(loadImage),loadImage('early-archi-empty-glass.png').then(im=>emptyGlass=im).catch(()=>{})

]);}

function dur(a){return a?.frames?.length/(a?.fps||12)||0}

function rect(g,a,r,x,y,w,h,flip=false){if(!a||!r)return;g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';if(flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(a.im,r.x,r.y,r.w,r.h,0,0,w,h)}else g.drawImage(a.im,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()}

function index(a,t,once=false){let i=Math.floor(Math.max(0,t)*a.fps);return once?Math.min(i,a.frames.length-1):i%a.frames.length}

function shadow(g,x,y,w,alpha=.27){g.save();g.fillStyle=`rgba(0,0,0,${alpha})`;g.beginPath();g.ellipse(x,y+2,w,3.8,0,0,Math.PI*2);g.fill();g.restore()}

class Controller{

 constructor({getMaria,setMaria,bounds,enabled=()=>true,resetMaria=()=>{},onActiveChange=()=>{},catOptions=()=>({}),stepCat=(k,dt,dir,opt)=>ArchiMotion.update(k,dt,dir,opt)}={}){if(!getMaria||!setMaria||!bounds)throw Error('EarlyArchi adapters required');Object.assign(this,{getMaria,setMaria,bounds,enabled,resetMaria,onActiveChange,catOptions,stepCat});this.cue=new ArchiBagReturn.Cue();this.reset();}

 reset(){this.k={x:0,y:0,dir:1,mode:'seated',age:0,still:0,edge:false};this.active='maria';this.catInBag=true;this.catVisible=false;this.released=false;this.insideBag=true;this.returnCount=0;this.phase='play';this.phaseT=0;this.mariaStand=-1;this.returnInfo=null;this.returnIdle=0;this.renderInfo=null;this.donRenderT=0;this.donFramesSeen=new Set();this.ready=!!this.ready;this.lastCatBounds=null;this.releaseRoot=null;this.cue?.clear(true)}

 async load(fn=defaultLoad){await load(fn);this.ready=!!(legacy.release&&legacy.stand&&legacy.walk&&bag[REMOVE]&&bag[DON]&&ArchiMotion.ready('run'));return this.ready}

 get lockMaria(){return this.phase!=='play'||this.mariaStand>=0}

 get mariaActive(){return this.active==='maria'&&!this.lockMaria}

 get safeExit(){return this.catInBag&&this.active==='maria'&&!this.lockMaria}

 changeActive(a){if(this.active!==a){this.active=a;this.resetMaria();this.onActiveChange(a)}}

 stage(n){this.phase=n;this.phaseT=0;if(n==='return_don'){this.donRenderT=0;this.donFramesSeen=new Set();this.renderInfo=null;}}

 bound(x,y){const b=this.bounds(x,y);if(!b||!Number.isFinite(b.floor)||!(b.max>b.min))return null;return b}

 opt(k=this.k,run=false){let b=this.bound(k.x,k.y),custom=this.catOptions(k)||{};if(!b&&Number.isFinite(custom.floor)&&custom.max>custom.min)b=custom;if(!b&&this.lastCatBounds)b=this.lastCatBounds;if(!b)return null;this.lastCatBounds={...b,...custom};return {...b,refuse:b.refuse!==false,run,legacyRise:dur(legacy.rise),...custom}}

 releaseSide(p){const b=this.bound(p.x,p.y);if(!b||!p.ground||Math.abs(p.y-b.floor)>3)return 0;return ArchiBagReturn.releaseSide(p,b,Math.max(64,RELEASE_OFFSET+10))}

 canRelease(p=this.getMaria()){return this.ready&&this.enabled()&&this.catInBag&&!this.released&&this.active==='maria'&&!this.lockMaria&&!!this.releaseSide(p)}

 canReturn(p=this.getMaria()){if(!this.ready||!this.enabled()||this.catInBag||!this.released||this.lockMaria||['jump','paw','sniff','edge_refuse'].includes(this.k.mode))return false;const b=this.bound(p.x,p.y),kb=this.bound(this.k.x,this.k.y);return !!b&&!!kb&&Math.abs(kb.floor-b.floor)<3&&ArchiBagReturn.canApproach(p,this.k,b)}

 startRelease(p){const b=this.bound(p.x,p.y);p.dir=this.releaseSide(p);p.y=b.floor;this.setMaria(p);this.resetMaria();this.releaseRoot={x:p.x,y:p.y,dir:p.dir};this.catVisible=false;this.insideBag=false;this.stage('release');this.cue.clear(true)}

 startReturn(p){const b=this.bound(p.x,p.y);this.resetMaria();this.cue.clear();this.returnInfo=ArchiBagReturn.begin(p,this.k,{...b,removeClip:bag[REMOVE]});p.dir=this.returnInfo.side;this.setMaria(p);this.insideBag=false;this.catVisible=true;this.stage('return_align')}

 update(dt,{dir=0,run=false,jump=false,r=false,tab=false,paw=false,sniff=false}={}){

  if(!this.ready)return;dt=clamp(dt,0,.1);const p=this.getMaria();if(!p||!Number.isFinite(p.x))return;this.phaseT+=dt;this.returnIdle=Math.max(0,this.returnIdle-dt);const k=this.k;k.age+=dt;

  if(this.phase==='release'){

   this.setMaria({...p,...this.releaseRoot,ground:true,vy:0});

   if(this.phaseT>=dur(legacy.release)){this.stage('play');this.released=true;this.catInBag=false;this.catVisible=true;this.insideBag=false;this.changeActive('cat');Object.assign(k,{x:this.releaseRoot.x+this.releaseRoot.dir*RELEASE_OFFSET,y:this.releaseRoot.y,dir:this.releaseRoot.dir,mode:'seated',age:0,still:0,seatNew:false,seatClip:null,queued:null,edge:false,jumpStart:undefined,jumpEnd:undefined});this.lastCatBounds=this.bound(k.x,k.y);this.mariaStand=0;this.cue.clear(true);this.cue.inside=true}return;

  }

  if(this.phase.startsWith('return_')){

   if(this.phase==='return_don'){const last=this.renderInfo?.phase==='return_don'&&this.renderInfo.drawn?this.renderInfo.frame:-1;const total=bag[DON].frames.length;if(last<total-1){const next=Math.min(total-1,last+1),limitT=(next+.95)/(bag[DON].fps*ArchiBagReturn.RETURN_RATE);this.phaseT=Math.min(this.phaseT,limitT);}}
   const b=this.bound(this.returnInfo.x,this.returnInfo.y)||this.lastCatBounds;if(!b)return;const opt={...b,run:false,refuse:false,legacyRise:dur(legacy.rise),...this.catOptions(k)};

   ArchiBagReturn.step(this.returnInfo,dt,{phase:this.phase,phaseT:this.phaseT,p,k,floor:b.floor,options:opt,removeDuration:dur(bag[REMOVE]),donDuration:dur(bag[DON]),setPhase:n=>this.stage(n),stepCat:(d,v)=>this.stepCat(k,d,v,opt),setVisible:v=>this.catVisible=v,setInside:v=>this.insideBag=v,finish:()=>{if(this.phase==='return_don'&&(!this.renderInfo||this.renderInfo.phase!=='return_don'||this.renderInfo.frame<bag[DON].frames.length-1))return;this.catInBag=true;this.insideBag=true;this.catVisible=false;this.released=false;this.returnCount++;this.changeActive('maria');this.returnIdle=.08;Object.assign(k,{x:p.x,y:b.floor,mode:'seated',queued:null,jumpStart:undefined,jumpEnd:undefined,edge:false});this.resetMaria();this.cue.clear(true);this.stage('play')}});this.setMaria(p);return;

  }

  if(this.mariaStand>=0){this.mariaStand+=dt;this.setMaria({...p,...this.releaseRoot,ground:true,vy:0});if(this.mariaStand>=dur(legacy.stand)){this.mariaStand=-1;this.resetMaria()}}

  const usable=this.enabled();

  if(usable&&r){if(this.canReturn(p)){this.startReturn(p);return}if(this.canRelease(p)){this.startRelease(p);return}}

  if(usable&&tab&&this.released&&this.mariaStand<0){this.changeActive(this.active==='cat'?'maria':'cat');this.cue.clear()}

  if(this.released&&this.catVisible){const opt=this.opt(k,usable&&this.active==='cat'&&run);if(opt){if(usable&&this.active==='cat'){if(sniff)ArchiMotion.request(k,'sniff');if(jump&&ArchiMotion.canJump(k,opt))ArchiMotion.request(k,'jump');if(paw)ArchiMotion.request(k,'paw')}

   this.stepCat(k,dt,usable&&this.active==='cat'?dir:0,opt);

  }}

  if(this.released&&!this.catInBag&&this.mariaStand<0){this.cue.update(dt,{eligible:this.canReturn(p),dist:Math.abs(k.x-p.x),active:this.active,side:ArchiBagReturn.sideOf(p,k),canReact:this.active==='cat'||['seat','seated','sit','stand','idle'].includes(k.mode)})}else if(this.mariaStand<0)this.cue.clear(true);

 }

 legacyCat(g,n,t,once=false,rev=false){let a=legacy[n]||legacy.idle_cat;if(!a)return;let i=index(a,t,once);if(rev)i=a.frames.length-1-i;rect(g,a,a.frames[i],this.k.x-128*SOURCE,this.k.y-216*SOURCE,256*SOURCE,256*SOURCE,this.k.dir<0)}

 drawCat(g,layer='after'){

  if(!this.released||!this.catVisible)return false;const k=this.k,entry=this.phase==='return_enter';if((entry&&layer!=='before')||(!entry&&layer!=='after'))return false;

  const render=()=>ArchiMotion.render(g,k,(n,t,once=false,rev=false)=>this.legacyCat(g,n,t,once,rev));

  if(entry){if(this.returnInfo?.entryStage==='walk')shadow(g,k.x,k.y,11);ArchiBagReturn.drawEntry(g,k,this.returnInfo,render);return true}

  const b=this.bound(k.x,k.y)||this.lastCatBounds;shadow(g,k.x,b?.floor??k.y,11,.27-Math.min(.17,Math.max(0,(b?.floor??k.y)-k.y)*.002));

  if(!(this.phase==='play'&&this.cue.drawCat(g,k.x,k.y)))render();

  if(this.active==='cat'&&this.phase==='play'){g.save();g.strokeStyle='#e8c77a77';g.lineWidth=1;g.beginPath();g.ellipse(k.x,(b?.floor??k.y)+3,12,4,0,0,Math.PI*2);g.stroke();g.restore()}return true;

 }

 drawMaria(g,fallback){const p=this.getMaria();if(!this.ready||!p)return fallback?.();const q=this.releaseRoot||p;

  if(this.phase==='release'){const a=legacy.release,i=index(a,this.phaseT,true);shadow(g,q.x,q.y,24);rect(g,a,a.frames[i],q.x-576*SOURCE,q.y-(releaseBottom[i]??752)*SOURCE,1152*SOURCE,768*SOURCE,q.dir<0);return true}

  if(this.mariaStand>=0){const a=legacy.stand,i=index(a,this.mariaStand,true),sc=.7422512234910277*SOURCE;shadow(g,q.x,q.y,24);rect(g,a,a.frames[i],q.x+(149.4567699836868-576)*SOURCE,q.y-(standBottom[i]??1003)*sc,1152*sc,1024*sc,q.dir<0);return true}

  if(this.phase.startsWith('return_')){const name=this.phase==='return_don'?DON:REMOVE,t=this.phase==='return_align'?0:(this.phase==='return_remove'||this.phase==='return_don')?this.phaseT:Math.max(0,dur(bag[REMOVE])/ArchiBagReturn.RETURN_RATE);shadow(g,p.x,p.y,24);const drawn=ArchiBagReturn.drawBag(g,bag[name],t,p.x,p.y,this.returnInfo?.side||p.dir,HEIGHT);const frame=Math.min(bag[name].frames.length-1,Math.floor(t*ArchiBagReturn.RETURN_RATE*bag[name].fps));this.renderInfo={phase:this.phase,name,frame,frames:bag[name].frames.length,t,drawn:!!drawn,side:this.returnInfo?.side||p.dir};if(this.phase==='return_don'&&drawn){this.donRenderT=t;this.donFramesSeen.add(frame);}return true}

  if(this.returnIdle>0){ArchiBagReturn.drawBag(g,bag[DON],dur(bag[DON])/ArchiBagReturn.RETURN_RATE,p.x,p.y,p.dir,HEIGHT);return true}

  if(this.cue.drawMaria(g,p.x,p.y)){shadow(g,p.x,p.y,22);return true}return fallback?.(!this.catInBag);

 }

 hint(){if(!this.ready)return '';if(this.phase==='release')return 'Мария выпускает Арчи…';if(this.phase.startsWith('return_'))return 'Арчи возвращается в рюкзак…';if(this.mariaStand>=0)return 'Мария надевает рюкзак…';if(this.canReturn())return 'R — вернуть Арчи в рюкзак';if(this.catInBag)return this.canRelease()?'R — выпустить Арчи':'';if(this.k.edge&&this.active==='cat')return 'Арчи не пойдёт дальше — здесь опасно';return (this.active==='cat'?'Арчи':'Мария')+' · Tab — сменить героя';}

 info(){return {active:this.active,catInBag:this.catInBag,catVisible:this.catVisible,released:this.released,phase:this.phase,phaseT:this.phaseT,mariaStand:this.mariaStand,locked:this.lockMaria,returnCount:this.returnCount,k:{...this.k},canRelease:this.canRelease(),canReturn:this.canReturn(),cue:this.cue.info(),returnInfo:this.returnInfo?{...this.returnInfo}:null,render:this.renderInfo?{...this.renderInfo}:null,donFramesSeen:[...this.donFramesSeen],ready:this.ready,generated:ArchiMotion.loaded()}}

}

function drawEmptyFrame(ctx,im,r,key,i,x,y,w,h){
 const box=window.EarlyArchiWindows?.[key]?.[i];if(!box||!emptyGlass||!im)return false;
 let patch=emptyCache.get(key+':'+i);if(!patch){patch=document.createElement('canvas');patch.width=r.w;patch.height=r.h;const g=patch.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(emptyGlass,...box);g.globalCompositeOperation='destination-in';g.drawImage(im,r.x,r.y,r.w,r.h,0,0,r.w,r.h);g.globalCompositeOperation='source-over';emptyCache.set(key+':'+i,patch);}
 ctx.drawImage(im,r.x,r.y,r.w,r.h,x,y,w,h);ctx.drawImage(patch,x,y,w,h);return true;
}
window.EarlyArchi={Controller,load,drawEmptyFrame};

})();

