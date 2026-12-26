import type {Data} from './model';
const names=['adresses','logements','passages'] as const;
const keys=['id_adresse','id_logement','id_passage'];
const open=()=>new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('populi-collecte-v1',1);r.onupgradeneeded=()=>names.forEach((n,i)=>r.result.createObjectStore(n,{keyPath:keys[i]}));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
export const emptyData=():Data=>({adresses:[],logements:[],passages:[]});
/** La base historique n'a servi qu'à la démonstration ; elle n'est jamais importée. */
export function retireDemo():Promise<void>{return new Promise(resolve=>{const r=indexedDB.deleteDatabase('populi-demo-v02');r.onsuccess=()=>resolve();r.onerror=()=>resolve();r.onblocked=()=>resolve();});}
export async function read():Promise<Data|null>{const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction([...names],'readonly');const rs=names.map(n=>tx.objectStore(n).getAll());tx.oncomplete=()=>resolve(rs.some(r=>r.result.length)?Object.fromEntries(names.map((n,i)=>[n,rs[i].result])) as Data:null);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export async function write(d:Data){const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction([...names],'readwrite');for(const n of names){const s=tx.objectStore(n);s.clear();d[n].forEach(v=>s.put(v));}tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
