const CACHE='populi-app-v3-'+"f982c90d2140c730";
const ASSETS=["./index.html","./assets/index-B9sb5Iml.css","./assets/index-B6xUrwgo.js","./assets/sandbox-B6E0Tqfl.js","./manifest.webmanifest","./icon.svg","./geo/9da34f5bc3764ce0/290190116.geojson.gz","./geo/9da34f5bc3764ce0/290190117.geojson.gz","./geo/9da34f5bc3764ce0/290190119.geojson.gz","./geo/9da34f5bc3764ce0/addresses.json.gz","./geo/9da34f5bc3764ce0/manifest.json","./geo/9da34f5bc3764ce0/overview.geojson.gz"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('populi-demo-')||k.startsWith('populi-app-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    if(e.request.mode==='navigate'){
      try{const response=await fetch(e.request,{cache:'no-cache'});if(response.ok)return response;}catch{}
      return (await c.match(new URL('index.html',self.registration.scope)))||Response.error();
    }
    const hit=await c.match(e.request);if(hit)return hit;
    return fetch(e.request);
  }));
});