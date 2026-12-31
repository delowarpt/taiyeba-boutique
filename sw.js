const CACHE='taiyeba-boutique-v5';
const IMG_CACHE='taiyeba-images-v5';
const ASSETS=['./','./index.html','./manifest.json','./icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==IMG_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function trim(cacheName,max){caches.open(cacheName).then(c=>c.keys()).then(keys=>{
 if(keys.length>max)caches.open(cacheName).then(c=>{keys.slice(0,keys.length-max).forEach(k=>c.delete(k))});
}).catch(()=>{})}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==location.origin){
   // Only cache images/fonts cross-origin. Never cache API/data (e.g. Supabase).
   const dest=e.request.destination;
   if(dest!=='image'&&dest!=='font')return;
   e.respondWith(caches.open(IMG_CACHE).then(cache=>cache.match(e.request).then(hit=>{
     const net=fetch(e.request).then(res=>{
       if(res&&(res.ok||res.type==='opaque')){cache.put(e.request,res.clone()).then(()=>trim(IMG_CACHE,140)).catch(()=>{})}
       return res;
     }).catch(()=>hit);
     return hit||net;
   })));
   return;
 }
 // Same-origin page: network first so updates show, cache fallback offline.
 if(e.request.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('/index.html')){
   e.respondWith(fetch(e.request).then(res=>{
     const cp=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp)).catch(()=>{});
     return res;
   }).catch(()=>caches.match('./index.html')));
   return;
 }
 // Same-origin static assets: stale-while-revalidate.
 e.respondWith(caches.open(CACHE).then(cache=>cache.match(e.request).then(hit=>{
   const net=fetch(e.request).then(res=>{
     if(res&&res.ok)cache.put(e.request,res.clone()).catch(()=>{});
     return res;
   }).catch(()=>hit);
   return hit||net;
 })));
});
