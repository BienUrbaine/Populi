import test from 'node:test';
import assert from 'node:assert/strict';
import {act,addLogement,blankLogement,event,suiviStock,updateAddress} from './model';
import {sandbox} from '../tests/sandbox';
import {fixture} from '../tests/fixtures';
import {summarize,sectors,controls,timeline,bucket} from './suivi';
const now=new Date('2027-01-29T15:00:00+01:00');
test('stocks et périmètre : brouillons, rayés, secondaires, somme des secteurs',()=>{
 const d=sandbox(now),s=summarize(d,d.adresses,now);
 assert.deepEqual([s.assigned,s.A.length,s.V.length,s.identified,s.drafts,s.L.length,s.C.length,s.remaining,s.T.length,s.confirmed],[12,10,5,29,5,24,7,17,4,3]);
 assert.equal(s.excluded,1);assert.equal(s.secondary,1);
 assert.equal(s.internet,4);assert.equal(s.paper,1);assert.equal(s.rnp,1);
 assert.equal(s.states.reduce((n,x)=>n+x.count,0),s.L.length);
 assert.equal(sectors(d,now).reduce((n,x)=>n+x.stats.L.length,0),s.L.length);
 assert.equal(summarize({adresses:[],logements:[],passages:[]}).known,null);
});
test('contrôles : cas fictifs ciblés, aucun logement rayé, brouillon distingué',()=>{
 const d=sandbox(now),c=controls(d,now);
 for(const kind of ['Reconnaissance non validée','Écart de dénombrement','Adresse validée sans logement','Catégorie non renseignée','Échéance dépassée','Tentatives infructueuses répétées','FLNE à confirmer','Dossier résolu non transmis'])assert.ok(c.some(x=>x.kind===kind),kind);
 assert.ok(c.every(x=>x.log?.etat_ligne!=='rayee'));
 assert.ok(c.every(x=>x.level==='verification'));
 const l=d.logements.find(l=>l.etat_collecte==='reponse_recue')!;l.categorie_logement=null;
 assert.ok(controls(d,now).some(x=>x.kind==='Catégorie non renseignée'&&x.level==='anomalie'));
});
test('stocks simulés : chronologie et continuité, semaine lundi, flux non égal à stock',()=>{
 const d=sandbox(now),daily=timeline(d,'day',now),weekly=timeline(d,'week',now);
 assert.ok(daily.points.length>=20);assert.equal(daily.gap,false);
 assert.deepEqual(daily.points.at(-1)?.stock,suiviStock(d));assert.deepEqual(weekly.points.at(-1)?.stock,suiviStock(d));
 assert.equal(weekly.points.reduce((n,p)=>n+p.activity,0),daily.points.reduce((n,p)=>n+p.activity,0));
 assert.equal(bucket('2027-01-31','week'),'2027-01-25');
 assert.ok(daily.points.some((p,i)=>i>0&&p.stock&&daily.points[i-1].stock&&p.stock.transmis<daily.points[i-1].stock!.transmis));
});
test('legacy : événements attestés, pas de stock inventé ; déduplication et date Paris',()=>{
 const d=fixture();const p=event(d.adresses[0].id_adresse,null,'reconnaissance','effectue','',null,'2027-01-20T23:30:00Z');
 d.passages=[p,p,{...p,id_passage:'other'}];
 const t=timeline(d,'day',now);assert.equal(t.since,null);assert.equal(t.points[0].day,'2027-01-21');assert.equal(t.points[0].recognized,1);assert.ok(t.points.every(p=>p.stock===null));
});
test('transitions : corrections, radiation et réactivation, changement de périmètre, ordre après rechargement',()=>{
 let d=fixture();
 const a=d.adresses.find(a=>a.etat_validation==='validee'&&a.perimetre_collecte==='a_recenser')!;
 const l=d.logements.find(l=>l.id_adresse===a.id_adresse&&l.etat_ligne==='active'&&l.etat_collecte==='reponse_recue')!;
 const start=suiviStock(d);
 d=act(d,l.id_logement,'reouvrir',{},'Correction','2027-01-10T12:00:00Z');
 assert.equal(suiviStock(d).resolus,start.resolus-1);
 d=act(d,l.id_logement,'radiation',{},'Doublon');
 assert.equal(suiviStock(d).identifies,start.identifies-1);
 d=act(d,l.id_logement,'reactivation',{},'Correction');
 assert.equal(suiviStock(d).identifies,start.identifies);
 d=updateAddress(d,a.id_adresse,{etat_validation:'a_revoir'},'correction','a_revoir');
 assert.equal(suiviStock(d).validees,start.validees-1);
 d=updateAddress(d,a.id_adresse,{etat_validation:'validee'},'validation_adresse','valide');
 const saved=[...d.passages].reverse();d={...d,passages:saved};
 const t=timeline(d,'day',new Date());assert.equal(t.gap,false);assert.deepEqual(t.points.at(-1)?.stock,suiviStock(d));
 assert.ok(t.points.filter(p=>p.day<todayLocal()).every(p=>p.stock===null));
 function todayLocal(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
});
test('rupture non historisée : ne pas prolonger de stock faux',()=>{
 const d=sandbox(now);const l=d.logements.find(l=>l.etat_collecte==='reponse_recue')!;l.etat_ligne='rayee';
 const t=timeline(d,'day',now);assert.equal(t.gap,true);assert.ok(t.points.every(p=>p.stock===null));
});
