(()=>{'use strict';
let ac,master,bus,motion,started=false,loading=false,muted=false,serial=0,previous,lastId=0,lastDrip=0,lastRope=0,lastBarrelMark=0,roll=null,gateLoop=null;
const B={},history=[],clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const panel=document.createElement('div'),button=document.createElement('button'),slider=document.createElement('input');panel.style.cssText='position:fixed;right:14px;top:48px;display:none;align-items:center;gap:7px;z-index:10001;background:#221a15df;border:1px solid #aa9366;border-radius:8px;padding:5px 8px;color:#ffe9b7;font:13px system-ui';button.textContent='♪ Звук';button.style.cssText='background:#38271c;color:#ffe9b7;border:1px solid #a48b61;border-radius:7px;padding:7px 10px;cursor:pointer';slider.type='range';slider.min=0;slider.max=100;slider.value=65;slider.title='Громкость звука';slider.style.width='75px';panel.append(button,slider);document.body.append(panel);
function log(name,x,amp){history.push({name,x,amp,t:+ac.currentTime.toFixed(3)});if(history.length>450)history.shift()}
function volume(){if(master)master.gain.setTargetAtTime(muted||document.hidden||window.ArchibaldMenu?.paused?0:+slider.value/100,ac.currentTime,.075);button.textContent=muted?'♪ Включить':'♪ Звук'}
slider.oninput=volume;button.onclick=()=>{if(!started)initialize();else{muted=!muted;volume()}};document.addEventListener('visibilitychange',volume);
function spatial(x,cam){const q=(x-cam-640)/640;return {pan:clamp(q*.3,-.3,.3),amp:clamp(1.16-Math.abs(q)*.70,0,1)}}
function one(name,amp,x,cam,rate=1){const b=B[name];if(!started||!b||document.hidden||muted||ac.state!=='running')return;const p=spatial(x,cam);if(p.amp<.018)return;let s=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();s.buffer=b.buf;s.playbackRate.value=rate;g.gain.value=amp*p.amp/b.peak;pan.pan.value=p.pan;s.connect(g).connect(pan).connect(bus);s.start();s.onended=()=>{try{s.disconnect();g.disconnect();pan.disconnect()}catch{}};log(name,x,+((amp*p.amp).toFixed(3)))}
function synth(){
 // Original non-musical Foley: dry hollow oak rumble and short wooden step.
 // Random excitation is seeded; no melody or tonal score.
 const sr=22050,n=sr*2,buf=ac.createBuffer(1,n,sr),a=buf.getChannelData(0);let seed=17022,l=0,ll=0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return ((seed>>>0)/4294967296)*2-1};
 for(let i=0;i<n;i++){let t=i/sr,r=rand();l+=.05*(r-l);ll+=.009*(l-ll);let knock=0;for(let j=0;j<8;j++){const d=(t-j*.25+2)%2;if(d<.09)knock+=Math.exp(-d*39)*(l*3.1+Math.sin(d*190)*.17)}a[i]=ll*2.9+l*.25+knock*.65}
 let peak=Math.max(...a.map(Math.abs));B.barrel={buf,peak:Math.max(.001,peak)};
 const wood=ac.createBuffer(1,Math.floor(sr*.15),sr),w=wood.getChannelData(0);l=0;
 for(let i=0;i<w.length;i++){let t=i/sr;l+=.17*(rand()-l);w[i]=(l*.55+.42*Math.sin(t*410)+.16*Math.sin(t*670))*Math.exp(-t*47)}
 B.woodTap={buf:wood,peak:Math.max(...w.map(Math.abs))};
}
function loop(current,name,on,amp,x,cam,rate=1){
 const b=B[name];if(!b||!started)return current;let p=spatial(x,cam);if(on&&!current){let s=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();s.buffer=b.buf;s.loop=true;s.playbackRate.value=rate;g.gain.value=0;s.connect(g).connect(pan).connect(bus);s.start();current={s,g,pan};log(name+'_start',x,amp)}
 if(current&&on){current.g.gain.setTargetAtTime(amp*p.amp/b.peak,ac.currentTime,.09);current.pan.pan.setTargetAtTime(p.pan,ac.currentTime,.06);current.s.playbackRate.setTargetAtTime(rate,ac.currentTime,.07)}
 if(current&&!on){current.g.gain.setTargetAtTime(0,ac.currentTime,.075);try{current.s.stop(ac.currentTime+.28)}catch{}log(name+'_stop',x,0);current=null}return current
}
function snapshot(){return window.scene10Test?.state()}
function sample(){if(!started||!ac)return;let s=snapshot();if(!s?.ready)return;volume();if(document.hidden||window.ArchibaldMenu?.paused)return;
 if(previous&&s.t<previous.t){motion.stop();lastId=0;lastRope=lastBarrelMark=0;previous=null}
 const p=s.p,cam=s.cam,bar=s.barrels.find(q=>q.id===s.mounted);
 // Shared calibrated cat/Maria footfalls and actual landing; special movements use explicit cue events.
 const normal=!(s.phase==='ghost_hit'||s.phase.startsWith('rope_')||s.phase==='mount'||s.phase==='barrel_hop'||s.phase==='shaft_hop'||s.mounted>=0||s.phase.startsWith('return_')||s.phase==='release'||s.phase==='pickup'||s.phase==='unlock');
 const normalized={...p,state:normal?p.mode:'special',ground:normal?p.ground:false,active:true,scene:'dungeon',camX:cam,archi:{k:s.k,catVisible:s.catVisible,catInBag:s.catInBag,phase:'play',locked:s.phase!=='play'},hasKey:false,done:s.done};
 motion.dungeonUpdate(normalized);
 for(const e of s.events){if(e.id<=lastId)continue;lastId=e.id;const x=e.x;switch(e.name){
 case 'ghost_hit':one('capture',.26,x,cam,.95);break;
 case 'barrel_mount':one('woodTap',.20,x,cam,.83);lastBarrelMark=0;break;
 case 'plate':one('button',.18,x,cam,.80);one('metalStop',.12,x,cam,.85);break;
 case 'gate_start':one('gateLift',.35,x,cam,1.08);break;
 case 'gate_stop':one('metalStop',.18,x,cam);break;
 case 'rope_grip':one('grip',.15,x,cam);one('pull',.10,x,cam,.95);break;
 case 'rope_release':one('rustle',.07,x,cam);break;
 case 'upper_reach':one('success',.06,x,cam,1.08);break;
 case 'land':if(!normal||previous?.p?.ground)one(e.wood?'woodTap':'stone'+serial++%5,.25,x,cam,.92);break;
 case 'bottle_tip':one('glassTouch',.09,x,cam,1.06);break;
 case 'bottle_land':one('glassTouch',.17,x,cam,.91);break;
 case 'cat_land':one('catwalk'+serial++%4,.09,x,cam);break;
 case 'key_drop':one('glassTouch',.12,x,cam);break;
 case 'key_land':one('key',.22,x,cam,1.10);break;
 case 'key_pickup':one('key',.26,x,cam);break;
 case 'bag_remove':one('bag',.08,x,cam);break;
 case 'bag_done':one('bag',.055,x,cam);break;
 case 'lock_insert':one('lock_insert',.11,x,cam);break;
 case 'lock':one('lock',.30,x,cam,1.22);break;
 case 'door':one('door',.16,x,cam);break;
 case 'win':one('success',.12,x,cam);break;
 }}
 let moving=s.barrels.filter(q=>Math.abs(q.v)>8).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];roll=loop(roll,'barrel',!!moving,moving?.v?clamp(Math.abs(moving.v)/200,.22,1)*.14:0,moving?.x??p.x,cam,moving?clamp(Math.abs(moving.v)/135,.6,1.55):1);
 if(bar&&Math.abs(bar.v)>5){let mark=Math.floor(bar.travel/28);if(mark!==lastBarrelMark){one('woodTap',.10,p.x,cam,.92+(serial++%3)*.07);lastBarrelMark=mark}}
 if(s.phase==='rope_climb'){let mark=Math.floor(s.ropeTravel/39);if(mark!==lastRope){one('pull',.08,p.x,cam,.88+(serial++%3)*.08);lastRope=mark}}
 gateLoop=loop(gateLoop,'gateMove',false,0,s.constants.GATE,cam,.86);
 previous=s;
}
async function initialize(){if(loading||started)return;loading=true;try{ac=new AudioContext();master=ac.createGain();master.gain.value=0;bus=ac.createGain();bus.connect(master);const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=5;master.connect(limiter).connect(ac.destination);
 const cv=ac.createConvolver(),sr=ac.sampleRate,ir=ac.createBuffer(2,Math.floor(sr*.47),sr);for(let c=0;c<2;c++)for(const [t,g] of [[.055,.33],[.11,.22],[.17,.12]])ir.getChannelData(c)[Math.floor((t+c*.008)*sr)]=g;cv.buffer=ir;cv.normalize=false;const wet=ac.createGain();wet.gain.value=.18;bus.connect(cv).connect(wet).connect(master);
 await ArchibaldAudio.prime(ac);const sources={...window.DungeonSfxData,...window.LateSfxData};await Promise.all(Object.entries(sources).map(async([name,b64])=>{const b=await ac.decodeAudioData(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer);let peak=0;for(let c=0;c<b.numberOfChannels;c++)for(const v of b.getChannelData(c))peak=Math.max(peak,Math.abs(v));B[name]={buf:b,peak:Math.max(.001,peak)}}));synth();motion=await GameMotionAudio.create(ac,bus);started=true;volume();log('audio_ready',0,0)}catch(e){console.error(e)}finally{loading=false}}
const wait=setInterval(()=>{if(document.querySelector('#scene-loading-art')?.hidden){panel.style.display='flex';clearInterval(wait);initialize()}},50);setInterval(sample,50);window.WineAudio={status:()=>({ready:started,context:ac?.state,loaded:Object.keys(B),history:[...history],motion:motion?.status(),barrel:!!roll,gate:!!gateLoop}),start:initialize,sample:()=>{const q=snapshot();if(q?.ready&&(!previous||q.t-previous.t>=.035))sample()}};window.LateAudio=window.WineAudio;
})();
