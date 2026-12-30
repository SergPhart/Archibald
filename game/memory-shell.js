(()=>{'use strict';
const sleep=t=>new Promise(r=>setTimeout(r,t)); const wait=document.querySelector('#wait');
const names={1:'intro-audio.html',2:'scene02-audio.html',3:'scene03-audio.html?from=trap',4:'scene04-audio.html?from=fall',5:'scene05-audio.html?from=dungeon',6:'scene06-audio.html?from=mechanism',7:'scene07-audio.html?from=gallery',8:'scene08-audio.html?from=clockwork',9:'scene09-audio.html?from=mirrors',10:'scene10-audio.html?from=counterweights',11:'scene11-audio.html?from=cellar',12:'scene12-audio.html?from=prison',13:'scene13-audio.html?from=dining',14:'scene14-audio.html?from=kitchen',15:'scene15-audio.html?from=library',16:'scene16-audio.html?from=reading',17:'scene17-audio.html?from=laundry',18:'scene18-audio.html?from=armor',19:'scene19-audio.html?from=observatory',20:'scene20-audio.html?from=whispers',21:'scene21-audio.html',22:'scene22-audio.html'};
let current=null,next=null,busy=false,turn=0,transitions=[];
function number(u){const p=new URL(u,location.href).pathname;return p.endsWith('/intro-audio.html')?1:Number(p.match(/scene(\d\d)-audio\.html$/)?.[1])}
function create(url,warm){const u=new URL(url,location.href);u.searchParams.set('memshell',warm?'warm':'active');let f=document.createElement('iframe');f.src=u.href;f.className=warm?'warm':'';f.allow='autoplay; fullscreen';f.title='Archibald';document.body.append(f);return {f,url:u.href,n:number(u.href),began:performance.now()}}
function ready(a){try{const w=a.f.contentWindow,d=w.document;return d.readyState==='complete'&&!!w.CampaignMemory&&!!d.querySelector('canvas')&&(a.n<21||w.MinecartReady===true)&&(!d.querySelector('#scene-loading-art')||d.querySelector('#scene-loading-art').hidden)&&(!d.querySelector('#game-splash')||d.querySelector('#game-splash').hidden)}catch{return false}}
function focus(a){a.f.className='';a.f.contentWindow.CampaignMemory?.activate();a.f.contentWindow.focus();a.f.focus();}
async function plan(token){
 const a=current;if(a.n>=21)return;while(token===turn&&!ready(a))await sleep(250);if(token!==turn)return;
 // The bridge has a fixed tour; later levels use actual progress, not idle wall-clock time.
 if(a.n===1){await sleep(8500);}else{while(token===turn&&!busy&&!CampaignProgress.reached(a.f.contentWindow,a.n))await sleep(500);}
 if(token!==turn||busy||a.n>=21)return;
 const n=CampaignProgress.next(a.n);
 if(!next)next=create(names[n],true);
}
async function go(url,source){if(!current||source!==current.f.contentWindow||busy)return;let u=new URL(url),n=number(u);
 if(!n){location.href=u.href;return;}
 if(current.n>=21&&n>=21){location.replace('MEMORY.html?level='+n);return;}
 busy=true;turn++;let start=performance.now(),used=!!next&&next.n===n;
 if(!used){if(next)next.f.remove();next=create(u.href,true);}
 const wasReady=ready(next);wait.hidden=wasReady;
 current.f.contentWindow.CampaignMemory?.deactivate();
 // A prepared hidden document stays at game time zero. If still loading, keep the old scene visible.
 const timeLimit=performance.now()+120000;while(!ready(next)&&performance.now()<timeLimit)await sleep(100);
 if(!ready(next)){next.f.className='';next.f.contentWindow.CampaignMemory?.activate();}
 const old=current;current=next;next=null;
 // Render first active frame while old one remains visible; avoid a black flash.
 current.f.contentWindow.CampaignMemory?.activate();
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 focus(current);old.f.remove();wait.hidden=true;busy=false;
 transitions.push({to:n,used,wasReady,waitMs:performance.now()-start});plan(turn);
}
window.CampaignShell={go,status:()=>({current:current?.n,ready:!!current&&ready(current),next:next?.n,nextReady:!!next&&ready(next),progressEligible:current?.n===1||!!current&&CampaignProgress.reached(current.f.contentWindow,current.n),busy,transitions:[...transitions]})};
const n=Number(new URLSearchParams(location.search).get('level'))||1;current=create(names[n]||names[1],false);current.f.addEventListener('load',()=>focus(current),{once:true});plan(turn);
})();