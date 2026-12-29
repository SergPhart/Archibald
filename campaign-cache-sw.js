'use strict';
const CACHE='archibald-prefetch-campaign20-20261229-v3';
self.addEventListener('install', e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e=>e.waitUntil((async()=>{for(const k of await caches.keys())if((k.startsWith("archibald-prefetch-pilot-")||k.startsWith("archibald-prefetch-campaign"))&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||r.mode==='navigate'||r.headers.has('Range')||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{try{const c=await caches.open(CACHE),hit=await c.match(r);if(hit){const stamp=Date.parse(hit.headers.get("Date")||"");if(!Number.isFinite(stamp)||Date.now()-stamp<30*60*1000)return hit;await c.delete(r);}}catch{}return fetch(r);})());
});
