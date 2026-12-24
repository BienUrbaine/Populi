import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {read,write} from './db';
import {seed} from './demo';
import {act,counts} from './model';
test('IndexedDB : initialisation, persistance des événements et réinitialisation',async()=>{assert.equal(await read(),null);const d=seed();await write(d);const loaded=await read();assert.ok(loaded);assert.equal(counts(loaded).C.length,3);const changed=act(loaded,loaded.logements.find(l=>l.rang_logement==='003')!.id_logement,'retour');await write(changed);const restored=await read();assert.ok(restored);assert.equal(counts(restored).C.length,4);assert.equal(restored.passages.length,d.passages.length+1);await write(seed());const reset=await read();assert.ok(reset);assert.equal(counts(reset).C.length,3);});
