(()=>{'use strict';
const embedded=window.parent!==window&&new URLSearchParams(location.search).has('memshell');
const dormant=embedded&&new URLSearchParams(location.search).get('memshell')==='warm';
let active=!dormant,queue=[],waiters=[];
window.CampaignMemory={embedded,isActive:()=>active,wait:()=>active?Promise.resolve():new Promise(r=>waiters.push(r)),activate(){if(active)return;active=true;for(const f of queue.splice(0))requestAnimationFrame(f);for(const r of waiters.splice(0))r();},deactivate(){active=false;}};
window.CampaignFrame=f=>{if(active)return requestAnimationFrame(f);queue.push(f);return 0;};
window.CampaignGo=url=>{if(embedded){try{parent.CampaignShell.go(new URL(url,location.href).href,window);return;}catch{}}location.assign(url);};
if(dormant){const C=window.AudioContext||window.webkitAudioContext;if(C){const resume=C.prototype.resume;C.prototype.resume=function(){return window.CampaignMemory.wait().then(()=>resume.call(this));};}
const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return window.CampaignMemory.wait().then(()=>play.call(this));};
const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');if(src?.set)Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(v){if(!active)this.fetchPriority='low';return src.set.call(this,v);}});}
})();