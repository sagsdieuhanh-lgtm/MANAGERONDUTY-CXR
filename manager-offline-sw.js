'use strict';
// Network-first Manager entry only. Never cache authentication, APIs, or other modules.
const base=new URL('./',self.location.href),offline=new URL('ereport-offline/index.html',base),CACHE='sags-manager-ereport-offline-v5110';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||r.mode!=='navigate'||u.origin!==base.origin||![base.pathname,new URL('index.html',base).pathname].includes(u.pathname))return;
 e.respondWith((async()=>{try{return await fetch(r,{signal:AbortSignal.timeout(8000)})}catch(err){const c=await caches.open(CACHE);if(await c.match(offline.href))return Response.redirect(offline.href,302);throw err}})())
});
