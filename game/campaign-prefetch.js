(() => {
'use strict';
const CACHE='archibald-prefetch-campaign22-20261230-v1', root=new URL('../',location.href);
const number=location.pathname.endsWith('/intro-audio.html')?1:Number(location.pathname.match(/scene(\d\d)-audio\.html$/)?.[1]);
if(!number||number>=22||!('serviceWorker' in navigator)||!('caches' in window)||location.protocol==='file:')return;
const disabled=new URLSearchParams(location.search).has('noprefetch');
const stats={scene:number,next:CampaignProgress.next(number),total:0,done:0,failed:0,bytes:0,started:false,finished:false,active:0,frameP95:0};
let cancelled=false, controller=new AbortController(), frames=[],prev=performance.now(),cache;
window.CampaignPrefetch={status:()=>({...stats}),cancel:()=>{cancelled=true;controller.abort();}};
window.addEventListener('pagehide',()=>{cancelled=true;controller.abort()},{once:true});
function measure(t){if(cancelled||stats.finished)return;let dt=t-prev;prev=t;if(dt>0&&dt<500){frames.push(dt);if(frames.length>90)frames.shift();}requestAnimationFrame(measure)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function ready(){const a=document.querySelector('#scene-loading-art'),b=document.querySelector('#game-splash');return document.readyState==='complete'&&(!a||a.hidden)&&(!b||b.hidden)&&!!document.querySelector('canvas')}
async function waitReady(){while(!cancelled&&!ready())await sleep(250)}
async function waitBudget(){while(!cancelled){const copy=frames.slice().sort((a,b)=>a-b);stats.frameP95=copy[Math.floor(copy.length*.95)]||0;
 if(document.hidden||stats.frameP95>42){await sleep(750);continue;}
 return;}}
async function main(){
 if(disabled)return;await waitReady();if(cancelled)return;
 requestAnimationFrame(measure);
 // Start only after gameplay is visible; bridge tour has about a minute.
 if(number===1)await sleep(8500);else while(!cancelled&&!CampaignProgress.reached(window,number))await sleep(500);
 if(cancelled)return;
 await navigator.serviceWorker.register(new URL('campaign-cache-sw.js',root),{scope:root.pathname,updateViaCache:'none'});
 await navigator.serviceWorker.ready;
 cache=await caches.open(CACHE);
 const data=await fetch(new URL('game/campaign-prefetch-manifest.json',root),{cache:'no-store'}).then(r=>r.json());
 const list=data[stats.next];if(!list||cancelled)return;
 stats.started=true;stats.total=list.length;
 // Two low-priority transfers maximum; no decoding or running another level.
 // Prefer assets absent from current page, then reuse browser cache for shared assets.
 const current=new Set(performance.getEntriesByType('resource').map(e=>e.name));
 list.sort((a,b)=>Number(current.has(new URL(a.path,root).href))-Number(current.has(new URL(b.path,root).href)));
 let cursor=0;
 async function worker(){while(!cancelled&&cursor<list.length){await waitBudget();if(cancelled)return;
   const a=list[cursor++];if(!a)return;
   const url=new URL(a.path,root);stats.active++;
   try{if(!await cache.match(url.href)){
    const r=await fetch(url.href,{cache:'force-cache',priority:'low',signal:controller.signal});
    if(!r.ok||r.status!==200)throw Error(r.status);
    await cache.put(url.href,r);
   }stats.done++;stats.bytes+=a.bytes;
   }catch(e){if(!cancelled)stats.failed++;}
   finally{stats.active--}
   await sleep(stats.frameP95>25?300:80);
 }}
 await Promise.all([worker(),worker()]);stats.finished=!cancelled;
}
main().catch(e=>{stats.error=String(e);stats.finished=true});
})();
