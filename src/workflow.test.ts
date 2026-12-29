import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {sandbox} from '../tests/sandbox';
import {act,counts,addLogement,blankLogement,updateAddress} from './model';
import {addressState,assignedBuildings} from './mapLogic';
import {addressesForFilter,collectionStatus,selectAddresses,logTitle} from './workflow';
import {read,write,emptyData} from './db';
const now=new Date('2027-01-29T15:00:00+01:00');
test('atelier : 12 adresses, 30 logements, trois secteurs et aucun lien avec le référentiel réel',()=>{
 const d=sandbox(now);
 assert.equal(d.adresses.length,12); assert.equal(d.logements.length,30);
 assert.equal(new Set(d.adresses.map(a=>a.code_iris)).size,3);
 assert.ok(d.adresses.every(a=>a.id_adresse.startsWith('test-')&&!a.id_ban&&!a.id_batiment&&a.latitude===null&&a.longitude===null));
 assert.equal(assignedBuildings(d,[],new Set()).size,0);
 const c=counts(d,d.adresses,now);
 assert.deepEqual([c.A.length,c.V.length,c.L.length,c.C.length,c.T.length,c.relances.length,c.rayees.length],[10,5,24,7,4,2,1]);
 assert.equal(collectionStatus(d,d.adresses[8]),'terminee'); assert.equal(collectionStatus(d,d.adresses[2]),'a_valider');
 assert.equal(addressState(d.adresses[8],d),'terminee');
 assert.ok(d.logements.some(l=>logTitle(l).includes('Entrée B')));
});
test('recherche multi-termes et filtres combinés, sans faux écarts',()=>{
 const d=sandbox(now);
 assert.equal(selectAddresses(d,'immeuble entrée','TEST-1')[0].id_adresse,'test-a-2');
 assert.equal(selectAddresses(d,'secteur test c','').length,4);
 assert.deepEqual(addressesForFilter(d,d.adresses,'collecte','done').map(a=>a.id_adresse),['test-a-9']);
 assert.deepEqual(addressesForFilter(d,d.adresses,'reco','anomaly').map(a=>a.id_adresse),['test-a-3','test-a-8','test-a-10']);
 assert.equal(addressesForFilter(d,d.adresses,'collecte','late',now).length,1);
});
test('atelier : terminer la reconnaissance, valider, identifier, résoudre, transmettre et rouvrir',()=>{
 let d=sandbox(now);const a=d.adresses[6];
 const l={...blankLogement(a.id_adresse,'001','RDC','Porte gauche'),categorie_logement:'RP' as const,type_batiment:'IH' as const};
 d=addLogement(d,l);assert.throws(()=>act(d,l.id_logement,'retour'));
 d=updateAddress(d,a.id_adresse,{nb_logements_reperes:1,etat_reconnaissance:'effectuee',perimetre_collecte:'a_recenser',etat_validation:'validee'},'validation_adresse','valide');
 d=act(d,l.id_logement,'retour');assert.equal(collectionStatus(d,d.adresses[6]),'terminee');
 d=act(d,l.id_logement,'transmission');d=act(d,l.id_logement,'confirmation_transmission');
 assert.equal(d.logements.at(-1)?.etat_transmission,'confirme');
 d=act(d,l.id_logement,'reouvrir',{},'Correction simulée');assert.equal(collectionStatus(d,d.adresses[6]),'en_cours');
});
test('IndexedDB atelier isolée, état durable après rechargement et remise à zéro',async()=>{
 await write(emptyData(),'collecte');await write(sandbox(now),'atelier');
 assert.equal(await read('collecte'),null);
 let d=(await read('atelier'))!;const l=d.logements.find(l=>l.id_logement==='test-l-6-2')!;
 d=act(d,l.id_logement,'retour');await write(d,'atelier');
 assert.equal((await read('atelier'))?.logements.find(x=>x.id_logement===l.id_logement)?.etat_collecte,'reponse_recue');
 await write(sandbox(now),'atelier');
 assert.equal((await read('atelier'))?.logements.find(x=>x.id_logement===l.id_logement)?.etat_collecte,'en_cours');
 assert.equal(await read('collecte'),null);
});
