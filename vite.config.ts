import {defineConfig} from 'vite';
export default defineConfig({base:'./',plugins:[{name:'offline-demo',generateBundle(_,bundle){
 const assets=['./','./index.html','./manifest.webmanifest','./icon.svg',...Object.keys(bundle).map(k=>'./'+k)];
 const version=Object.keys(bundle).join('|');
 this.emitFile({type:'asset',fileName:'sw.js',source:`const CACHE='populi-demo-'+${JSON.stringify(version)};const ASSETS=${JSON.stringify(assets)};self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('populi-demo-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>{if(e.request.mode==='navigate'){try{return await fetch(e.request)}catch{return await c.match('./index.html')}}return (await c.match(e.request))||fetch(e.request)}))});`});
}}]});
