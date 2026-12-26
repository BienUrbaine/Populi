import test from 'node:test';
import assert from 'node:assert/strict';
import {atelierEnabled,modeUrl} from './mode';
import {storeName} from './db';
test('Atelier accessible uniquement à la demande, URL de sortie explicite',()=>{
  const base='https://bienurbaine.github.io/Populi/?deploy=test';
  assert.equal(atelierEnabled(''),false);
  assert.equal(atelierEnabled('?atelier=0'),false);
  assert.equal(atelierEnabled('?atelier=true'),false);
  const demo=new URL(modeUrl(base,true));
  assert.equal(demo.pathname,'/Populi/');
  assert.equal(demo.searchParams.get('deploy'),'test');
  assert.equal(atelierEnabled(demo.search),true);
  assert.equal(modeUrl(demo.href,false),base);
  assert.notEqual(storeName('atelier'),storeName('collecte'));
});
