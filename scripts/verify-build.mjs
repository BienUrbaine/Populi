import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync('dist/'+p);
const files=readdirSync('public/geo').sort();
const hash=createHash('sha256');
for(const f of files)hash.update(f).update(readFileSync('public/geo/'+f));
const path='geo/'+hash.digest('hex').slice(0,16)+'/';
const index=read('index.html').toString();
const js=index.match(/src="\.\/([^"]+\.js)"/)[1];
assert.ok(read(js).toString().includes(path),'Le bundle doit utiliser le snapshot versionné');
assert.ok(!existsSync('dist/geo/manifest.json'),'Aucun manifeste à une URL réutilisée');
const manifest=JSON.parse(read(path+'manifest.json'));
assert.deepEqual(manifest.details.map(d=>d.code).sort(),['290190116','290190117','290190119']);
for(const f of files)assert.deepEqual(read(path+f),readFileSync('public/geo/'+f));
for(const detail of manifest.details)assert.ok(existsSync('dist/'+path+detail.file));
const handlers={}, legacy='populi-app-ancien', scope='https://example.test/Populi/';
let activeCache, cached=[],deleted=[];
const stores=new Map([[legacy,new Map([[scope+'geo/manifest.json','ancien manifeste avec 290190132']])]]);
const caches={
  async open(name){activeCache=name;if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {
    async addAll(requests){for(const req of requests){assert.equal(req.cache,'reload');const rel=req.url.slice(scope.length);const body=read(rel);cached.push(rel);store.set(req.url,body);}},
    async match(req){return store.get(req.url??String(req));}
  }},
  async keys(){return [...stores.keys()];},
  async delete(name){deleted.push(name);return stores.delete(name);}
};
runInNewContext(read('sw.js').toString(),{caches,Request,Response,URL,location:{origin:'https://example.test'},fetch:()=>{throw Error('réseau indisponible');},self:{registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:()=>{},clients:{claim:()=>{}}}});
for(const name of ['install','activate'])await new Promise((resolve,reject)=>handlers[name]({waitUntil:p=>p.then(resolve,reject)}));
assert.notEqual(activeCache,legacy);
assert.ok(deleted.includes(legacy));
for(const f of files)assert.ok(cached.includes(path+f),'Préchargement de '+f);
for(const f of ['manifest.json',...manifest.details.map(d=>d.file)]){
  const res=await new Promise((resolve,reject)=>handlers.fetch({request:new Request(scope+path+f),respondWith:p=>p.then(resolve,reject)}));
  assert.deepEqual(res,read(path+f));
}
console.log('Build PWA contrôlé : snapshot versionné et intégralement disponible sans réseau, ancien cache supprimé.');

const sandboxFiles=readdirSync('dist/assets').filter(f=>f.endsWith('.js')&&read('assets/'+f).toString().includes('test-a-'));
assert.equal(sandboxFiles.length,1,'Le jeu de test doit rester dans un module distinct');
assert.ok(sandboxFiles[0].startsWith('sandbox-'));
assert.ok(!read(js).toString().includes('Adresse test '),'Le jeu de test ne doit pas être dans le bundle principal');
assert.ok(cached.includes('assets/'+sandboxFiles[0]),'Atelier disponible hors ligne après installation');
console.log('Build public : atelier chargé à la demande, module de test précaché.');
