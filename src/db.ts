import type {Data} from './model';
const names=['adresses','logements','passages'] as const;
const keys=['id_adresse','id_logement','id_passage'];
export type Store='collecte'|'atelier';
export const storeName=(store:Store)=>store==='atelier'?'populi-atelier-v1':'populi-collecte-v1';
const open=(store:Store)=>new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open(storeName(store),1);r.onupgradeneeded=()=>names.forEach((n,i)=>r.result.createObjectStore(n,{keyPath:keys[i]}));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
export const emptyData=():Data=>({adresses:[],logements:[],passages:[]});
/** La base historique n'a servi qu'à la démonstration ; elle n'est jamais importée. */
export function retireDemo():Promise<void>{return new Promise(resolve=>{const r=indexedDB.deleteDatabase('populi-demo-v02');r.onsuccess=()=>resolve();r.onerror=()=>resolve();r.onblocked=()=>resolve();});}
export async function read(store:Store='collecte'):Promise<Data|null>{const db=await open(store);try{return await new Promise((resolve,reject)=>{const tx=db.transaction([...names],'readonly');const rs=names.map(n=>tx.objectStore(n).getAll());tx.oncomplete=()=>resolve(rs.some(r=>r.result.length)?Object.fromEntries(names.map((n,i)=>[n,rs[i].result])) as Data:null);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export async function write(d:Data,store:Store='collecte'){const db=await open(store);try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction([...names],'readwrite');for(const n of names){const s=tx.objectStore(n);s.clear();d[n].forEach(v=>s.put(v));}tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
