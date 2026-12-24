const CACHE="registro-vehiculos-v0.6.2";
const VERSION="0.6.2";
const ASSETS=["./auth-action.js","./config.js","./help.js","./styles.css","./db.js","./sync-core.js","./cloud.js","./sync-ui.js","./app.js"].map(p=>p+"?v="+VERSION);
const FILES=["./","./index.html","./auth-action.html",...ASSETS,"./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(new URL(f,self.registration.scope),{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("registro-vehiculos-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return;
  if(e.request.url===new URL("./config.js?v="+VERSION,self.registration.scope).href){e.respondWith(fetch(e.request,{cache:"no-cache"}).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone())}return r}).catch(()=>caches.match(e.request)));return;}
  const versioned=ASSETS.some(f=>new URL(f,self.registration.scope).href===e.request.url);
  if(versioned){
    e.respondWith(caches.open(CACHE).then(async c=>{const cached=await c.match(e.request);if(cached)return cached;const r=await fetch(e.request,{cache:"reload"});if(r.ok)await c.put(e.request,r.clone());return r}));
    return;
  }
  e.respondWith(fetch(e.request,{cache:e.request.mode==="navigate"?"no-cache":"default"}).catch(async()=>await caches.match(e.request)||(e.request.mode==="navigate"?await caches.match(new URL(e.request.url).pathname.endsWith("/auth-action.html")?"./auth-action.html":"./index.html"):Response.error())));
});
