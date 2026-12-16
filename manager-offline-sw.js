'use strict';
// Only cache the standalone EREPORT shell and pinned static assets. Never cache Manager API/auth responses.
const base=new URL('./',self.location.href),offline=new URL('ereport-offline/index.html',base),CACHE='sags-manager-ereport-offline-v5660',PREVIOUS='sags-manager-ereport-offline-v5650';
const pinned=['v371-ereport-forms.js?v=3.99.1','v371-ereport-forms.js?v=3.99','v510-fds-targets.js?v=5.45','v371-ereport.js?v=5.66','v371-ereport.js?v=5.65','v371-ereport.js?v=5.62','v371-ereport.js?v=5.61','v371-ereport.js?v=5.60','v371-ereport.js?v=5.59','v371-ereport.js?v=5.58','v371-ereport.js?v=5.57','v371-ereport.js?v=5.56','v371-ereport.js?v=5.55','v371-ereport.js?v=5.54','v371-ereport.js?v=5.53','v371-ereport.js?v=5.52','v371-ereport.js?v=5.51','manager-ereport.css?v=5.63','manager-ereport.css?v=5.62','manager-ereport.css?v=5.61','manager-ereport.css?v=5.60','manager-ereport.css?v=5.59','manager-ereport.css?v=5.58','manager-ereport.css?v=5.57','manager-ereport.css?v=5.56','manager-ereport.css?v=5.55','manager-ereport.css?v=5.54','manager-ereport.css?v=5.53','manager-ereport.css?v=5.49','manager-ereport.css?v=5.48','manager-mobile.css?v=4.1','manager-theme.css?v=5.65','manager-theme.js?v=5.65','manager-theme.css?v=5.63','manager-theme.js?v=5.63','manager-theme.css?v=5.45','manager-theme.js?v=5.45','manager-theme.css?v=5.44','manager-theme.js?v=5.44','v510-fds-targets.js?v=5.44','v371-ereport.js?v=5.44','manager-ereport.css?v=5.44'].map(p=>new URL(p,base).href);
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function cached(url){for(const name of [CACHE,PREVIOUS]){const c=await caches.open(name),r=await c.match(url);if(r)return r}return null}
async function offlineShell(){const saved=await cached(offline.href);if(!saved)return new Response('EREPORT chưa được chuẩn bị offline. Kết nối mạng để tải lịch và cấp quyền một lần.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});const html=await saved.text();return new Response(html.replace('<base href="../">','<base href="'+base.href+'">'),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})}
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==base.origin)return;
 const main=[base.pathname,new URL('index.html',base).pathname].includes(u.pathname);
 const off=[offline.pathname,new URL('ereport-offline/',base).pathname].includes(u.pathname);
 if(r.mode==='navigate'&&(main||off)){e.respondWith((async()=>{if(off)return offlineShell();try{if(self.navigator.onLine===false)return offlineShell();const response=await fetch(r,{signal:AbortSignal.timeout(8000)});if(response.ok)return response;if(response.status>=500)return offlineShell();return response}catch{return offlineShell()}})());return}
 // Pinned versioned files and original template PNGs only; never fall back to a different script version.
 if(pinned.includes(u.href)||u.pathname.startsWith(new URL('forms/',base).pathname)&&u.pathname.endsWith('.png')&&!u.search){e.respondWith((async()=>await cached(u.href)||fetch(r))())}
});
