import {defineConfig} from 'vite';
import {existsSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export default defineConfig({base:'./',plugins:[{name:'offline-populi',generateBundle(_,bundle){
 const assets=['./','./index.html','./manifest.webmanifest','./icon.svg',...Object.keys(bundle).map(k=>'./'+k)];
 const geo=existsSync('public/geo/manifest.json')?createHash('sha256').update(readFileSync('public/geo/manifest.json')).digest('hex').slice(0,12):'no-geo';
 const version=Object.keys(bundle).join('|')+'|'+geo;
 this.emitFile({type:'asset',fileName:'sw.js',source:`const CACHE='populi-app-'+${JSON.stringify(version)};const ASSETS=${JSON.stringify(assets)};self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('populi-demo-')||k.startsWith('populi-app-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>{if(e.request.mode==='navigate'){try{return await fetch(e.request)}catch{return await c.match('./index.html')}}const hit=await c.match(e.request);if(hit)return hit;const response=await fetch(e.request);if(response.ok&&new URL(e.request.url).pathname.includes('/geo/'))await c.put(e.request,response.clone());return response}))});`});
}}]});
