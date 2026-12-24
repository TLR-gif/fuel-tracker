const CACHE="registro-vehiculos-v0.2.0";
const FILES=["./","./index.html","./styles.css","./db.js","./sync-core.js","./cloud.js","./sync-ui.js","./app.js","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("registro-vehiculos-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request).then(response=>{if(response.ok&&FILES.some(f=>new URL(f,self.registration.scope).href===e.request.url)){const copy=response.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{}))}return response}).catch(async()=>await caches.match(e.request)||(e.request.mode==="navigate"?await caches.match("./index.html"):Response.error())));
});
