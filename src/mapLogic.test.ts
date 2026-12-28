import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assignedBuildings,buildingState,maskRings,validView} from './mapLogic';
import type {Adresse,Data,Logement} from './model';
import type {GeoLayer,PublicAddress} from './geo';
const a={id_adresse:'a',id_ban:'ban',perimetre_collecte:'a_recenser',etat_reconnaissance:'a_faire',etat_validation:'a_valider'} as Adresse;
const data=(adresses:Adresse[],logements:Logement[]=[]):Data=>({adresses,logements,passages:[]});
const row:PublicAddress=['p','ban','adresse',48.38,-4.5,'290190117','entrée','source',['b']];
test('liaison au bâti explicite et non ambiguë, aucun rapprochement approximatif',()=>{
 const ids=new Set(['b','b2']);
 assert.deepEqual([...assignedBuildings(data([a]),[row],ids).keys()],['b']);
 assert.equal(assignedBuildings(data([{...a,id_ban:undefined}]),[row],ids).size,0);
 assert.equal(assignedBuildings(data([a]),[row,[...row.slice(0,8),['b2']] as PublicAddress],ids).size,0);
 assert.equal(assignedBuildings(data([a]),[[...row.slice(0,7),'estimee',['b']] as PublicAddress],ids).size,0);
 assert.equal(assignedBuildings(data([{...a,id_batiment:'b2'}]),[row],ids).has('b2'),true);
});
test('bâtiment : état le plus contraignant, aucun achèvement par défaut',()=>{
 const recognised={...a,etat_reconnaissance:'effectuee',etat_validation:'validee'} as Adresse;
 const l={id_adresse:'a',etat_ligne:'active',rang_logement:'001',etat_collecte:'reponse_recue'} as Logement;
 assert.equal(buildingState([],data([])),'neutral');
 assert.equal(buildingState([a],data([a])),'reconnaissance');
 assert.equal(buildingState([recognised],data([recognised])),'reconnue');
 assert.equal(buildingState([recognised],data([recognised],[l])),'terminee');
 assert.equal(buildingState([recognised],data([recognised],[{...l,etat_collecte:'en_cours'}])),'collecte');
 const anomaly={...a,id_adresse:'b',difficulte_acces:true};
 assert.equal(buildingState([recognised,anomaly],data([recognised,anomaly],[l])),'anomalie');
});
test('masque : anneau extérieur et trous des IRIS ; cadrage validé',()=>{
 const g:GeoLayer={type:'FeatureCollection',features:[{type:'Feature',properties:{kind:'iris'},geometry:{type:'Polygon',coordinates:[[[-4.5,48.38],[-4.49,48.38],[-4.49,48.39],[-4.5,48.38]]]}}]};
 assert.deepEqual(maskRings(g)[1][0],[48.38,-4.5]);
 assert.equal(maskRings(g).length,2);
 assert.equal(validView({lat:48.38,lon:-4.5,zoom:17},[-4.51,48.37,-4.49,48.39]),true);
 assert.equal(validView({lat:0,lon:0,zoom:17},[-4.51,48.37,-4.49,48.39]),false);
});
