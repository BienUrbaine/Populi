import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyData,read,retireDemo,write} from './db';
import {fixture} from '../tests/fixtures';
import {act,counts} from './model';
test('IndexedDB : base de collecte vide, ancienne base de démonstration retirée, persistance',async()=>{
  const legacy=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('populi-demo-v02',1);r.onupgradeneeded=()=>r.result.createObjectStore('adresses');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  legacy.close();await retireDemo();
  assert.ok(!(await indexedDB.databases()).some(d=>d.name==='populi-demo-v02'));
  assert.equal(await read(),null);await write(emptyData());assert.equal(await read(),null);
  const d=fixture();await write(d);const loaded=await read();assert.ok(loaded);assert.equal(counts(loaded).C.length,3);
  const changed=act(loaded,loaded.logements.find(l=>l.rang_logement==='003')!.id_logement,'retour');await write(changed);
  const restored=await read();assert.ok(restored);assert.equal(counts(restored).C.length,4);assert.equal(restored.passages.length,d.passages.length+1);
});
