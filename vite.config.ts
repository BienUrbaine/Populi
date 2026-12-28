import {defineConfig} from 'vite';
import {readdirSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

export default defineConfig(({command})=>{
  // A snapshot is one immutable set, including the manifest. Hash all contents
  // so even changes to geometry without manifest changes produce a new URL.
  const geoFiles=readdirSync('public/geo').sort().map(name=>({name,source:readFileSync('public/geo/'+name)}));
  const hash=createHash('sha256');
  for(const f of geoFiles)hash.update(f.name).update(f.source);
  const geoVersion=hash.digest('hex').slice(0,16);
  const geoPath='geo/'+geoVersion+'/';
  return {
    base:'./',
    define:{__GEO_PATH__:JSON.stringify(command==='build'?geoPath:'geo/')},
    build:{copyPublicDir:false},
    plugins:[{name:'offline-populi',generateBundle(_,bundle){
      const files=['manifest.webmanifest','icon.svg'];
      for(const name of files)this.emitFile({type:'asset',fileName:name,source:readFileSync('public/'+name)});
      for(const f of geoFiles)this.emitFile({type:'asset',fileName:geoPath+f.name,source:f.source});
      const assets=['./index.html',...Object.keys(bundle).map(k=>'./'+k),...files.map(k=>'./'+k),...geoFiles.map(f=>'./'+geoPath+f.name)];
      const version=createHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0,16);
      this.emitFile({type:'asset',fileName:'sw.js',source:`const CACHE='populi-app-v3-'+${JSON.stringify(version)};
const ASSETS=${JSON.stringify([...new Set(assets)])};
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
});`});
    }}]
  };
});
