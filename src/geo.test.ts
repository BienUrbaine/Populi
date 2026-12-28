import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterAddresses,normalize,intersects,type PublicAddress} from './geo';
const rows:PublicAddress[]=[['p1','ban1','3 Rue de Siam',48.38,-4.49,'A','entrée','source',['b1']],['p2','ban2','12 Rue Émile Zola',48.39,-4.48,'B','bâtiment','estimee',['b2']],['p3','ban3','30 Rue de Siam',48.38,-4.49,'B',null,'non_resolue',[]]];
test('recherche locale accent et casse',()=>{assert.equal(normalize('ÉMILE-Zola'),'emile zola');assert.equal(filterAddresses(rows,'emile zola','')[0][0],'p2');});
test('filtre IRIS et résultat préfixe',()=>{assert.equal(filterAddresses(rows,'3 rue de siam','')[0][0],'p1');assert.deepEqual(filterAddresses(rows,'siam','A').map(x=>x[0]),['p1']);assert.deepEqual(filterAddresses(rows,'','A'),[]);});
test('intersection emprise inclusive',()=>{assert.equal(intersects([0,0,1,1],[1,1,2,2]),true);assert.equal(intersects([0,0,1,1],[2,2,3,3]),false);});

import {readFileSync,statSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import type {GeoManifest,GeoLayer} from './geo';
const dir=new URL('../public/geo/',import.meta.url);
function snapshot<T>(name:string):T{const b=readFileSync(new URL(name,dir));return JSON.parse(name.endsWith('.gz')?gunzipSync(b).toString():b.toString()) as T;}
test('référentiel public: intégrité des fichiers, clés et liaisons',()=>{
  const manifest=snapshot<GeoManifest>('manifest.json'), overview=snapshot<GeoLayer>('overview.geojson.gz'), addresses=snapshot<PublicAddress[]>('addresses.json.gz');
  assert.equal(manifest.commune,'29019');
  assert.deepEqual(overview.features.map(f=>f.properties.code_iris).sort(),['290190116','290190117','290190119']);
  assert.equal(manifest.counts.iris,3);
  assert.deepEqual(manifest.details.map(d=>d.code).sort(),['290190116','290190117','290190119']);
  assert.equal(addresses.length,manifest.counts.adresses);
  assert.equal(new Set(addresses.map(a=>a[0])).size,addresses.length);
  const buildingIds=new Set<string>();
  for(const detail of manifest.details){
    assert.equal(statSync(new URL(detail.file,dir)).size,detail.size);
    for(const f of snapshot<GeoLayer>(detail.file).features){
      if(f.properties.kind==='batiment'){
        assert.ok(f.properties.cleabs);
        assert.ok(!buildingIds.has(f.properties.cleabs));
        buildingIds.add(f.properties.cleabs);
      }
    }
  }
  assert.equal(buildingIds.size,manifest.counts.batiments);
  assert.ok(addresses.every(a=>a[8].every(id=>buildingIds.has(id))));
  assert.ok(addresses.every(a=>a[7]!=='non_resolue'||a[8].length===0));
  assert.ok(addresses.every(a=>['290190116','290190117','290190119'].includes(a[5]??'')));
  assert.ok(filterAddresses(addresses,'rue de la porte','').length>0);
  assert.equal(filterAddresses(addresses,'rue de siam','').length,0);
});
