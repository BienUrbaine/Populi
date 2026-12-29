import {counts,inA,inV,resolved,suiviStock,today,type Data,type Adresse,type Logement,type SuiviStock,type Passage} from "./model";
import {anomaly,sectorName} from './workflow';

const sum=(values:(number|null)[])=>values.some(v=>v!==null)?values.reduce<number>((s,v)=>s+(v??0),0):null;
const failed=(p:Passage)=>['tentative_depot','tentative_retrait'].includes(p.nature)&&p.resultat==='sans_contact';
export function summarize(d:Data,addresses=d.adresses,now=new Date()){
 const c=counts(d,addresses,now), ids=new Set(c.A.map(a=>a.id_adresse));
 const identified=d.logements.filter(l=>ids.has(l.id_adresse)&&l.etat_ligne==='active'&&!!l.rang_logement.trim());
 const paired=c.A.filter(a=>a.nb_logements_connu!==null&&a.nb_logements_reperes!==null);
 const eligible=new Set(c.L.map(l=>l.id_logement));
 const attempts=d.passages.filter(p=>p.id_logement&&eligible.has(p.id_logement)&&failed(p));
 const byState=(s:Logement['etat_collecte'])=>c.L.filter(l=>l.etat_collecte===s).length;
 return {...c,assigned:addresses.length,identified:identified.length,drafts:identified.length-c.L.length,remaining:c.L.length-c.C.length,
  known:sum(c.A.map(a=>a.nb_logements_connu)),knownCoverage:c.A.filter(a=>a.nb_logements_connu!==null).length,
  found:sum(c.A.map(a=>a.nb_logements_reperes)),foundCoverage:c.A.filter(a=>a.nb_logements_reperes!==null).length,
  comparable:paired.length,knownPaired:sum(paired.map(a=>a.nb_logements_connu)),foundPaired:sum(paired.map(a=>a.nb_logements_reperes)),
  discrepancies:paired.filter(a=>a.nb_logements_connu!==a.nb_logements_reperes).length,
  excluded:addresses.filter(a=>a.perimetre_collecte==='exclue').length,secondary:addresses.filter(a=>a.perimetre_collecte==='secondaire').length,
  letters:addresses.filter(a=>a.lettre_information_deposee===true).length,anomalies:addresses.filter(anomaly).length,
  internet:c.C.filter(l=>l.etat_collecte==='reponse_recue'&&l.code_retour==='I').length,paper:c.C.filter(l=>l.etat_collecte==='reponse_recue'&&l.code_retour==='P').length,
  rnp:byState('rnp_qualifiee'),flneProposed:byState('flne_proposee'),flneConfirmed:byState('flne_confirmee'),
  attempts:attempts.length,confirmed:c.T.filter(l=>l.etat_transmission==='confirme').length,
  states:(['a_faire','en_cours','reponse_recue','rnp_qualifiee','flne_proposee','flne_confirmee'] as const).map(s=>({state:s,count:byState(s)}))};
}
export function sectors(d:Data,now=new Date()){
 // IRIS is the existing operational sector. Scope also by campaign and commune.
 const groups=new Map<string,Adresse[]>();
 for(const a of d.adresses){const key=JSON.stringify([a.campagne,a.code_commune,a.code_iris]);groups.set(key,[...(groups.get(key)??[]),a]);}
 return [...groups].map(([key,as])=>({key,label:sectorName(as[0].code_iris),scope:as[0].campagne+' · '+as[0].commune,stats:summarize(d,as,now)})).sort((a,b)=>a.label.localeCompare(b.label,'fr'));
}
export type Control={kind:string;level:'anomalie'|'verification';address:Adresse;log?:Logement;detail:string};
export function controls(d:Data,now=new Date()):Control[]{
 const out:Control[]=[];
 const add=(kind:string,level:Control['level'],address:Adresse,detail:string,log?:Logement)=>out.push({kind,level,address,detail,log});
 for(const a of d.adresses){
  if(!inA(a))continue;
  const c=counts(d,[a],now);
  if(a.etat_reconnaissance==='effectuee'&&!inV(a))add('Reconnaissance non validée','verification',a,'Validation ou périmètre à confirmer');
  if(a.nb_logements_connu!==null&&a.nb_logements_reperes!==null&&a.nb_logements_connu!==a.nb_logements_reperes)add('Écart de dénombrement','verification',a,a.nb_logements_connu+' connus / '+a.nb_logements_reperes+' repérés');
  if(inV(a)&&!c.L.length)add('Adresse validée sans logement','verification',a,'Aucune ligne active avec rang');
  if(a.motif_anomalie_adresse||a.difficulte_acces||a.etat_validation==='a_revoir')add('Signalement de reconnaissance','verification',a,a.observations_reconnaissance||'Consulter le repérage');
  if(inV(a)&&a.etat_reconnaissance!=='effectuee')add('Validation incohérente','anomalie',a,'Adresse validée mais reconnaissance incomplète');
  for(const l of d.logements.filter(l=>l.id_adresse===a.id_adresse&&l.etat_ligne==='active'&&!!l.rang_logement.trim())){
   if(!l.categorie_logement)add('Catégorie non renseignée',resolved(l)?'anomalie':'verification',a,'Catégorie inconnue',l);
   if(!inV(a))continue;
   if(c.relances.includes(l))add('Échéance dépassée','verification',a,[l.date_limite_reponse,l.date_rendez_vous?today(new Date(l.date_rendez_vous)):null].filter(Boolean).join(' / '),l);
   const attempts=d.passages.filter(p=>p.id_logement===l.id_logement&&p.id_adresse===a.id_adresse&&failed(p)).length;
   if(!resolved(l)&&attempts>=2)add('Tentatives infructueuses répétées','verification',a,attempts+' tentatives enregistrées',l);
   if(l.etat_collecte==='flne_proposee')add('FLNE à confirmer','verification',a,'Proposition en attente',l);
   if(resolved(l)&&l.etat_transmission==='non_transmis')add('Dossier résolu non transmis','verification',a,'Transmission non enregistrée',l);
   if(!resolved(l)&&l.etat_transmission!=='non_transmis')add('Transmission incohérente','anomalie',a,'Dossier transmis mais non résolu',l);
  }
 }
 return out;
}
export type Period='day'|'week';
const date=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v:Number.isFinite(Date.parse(v))?today(new Date(v)):null;
const shift=(day:string,n:number)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export function bucket(day:string,period:Period){return period==='day'?day:shift(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7));}
export type Point={day:string;stock:SuiviStock|null;recognized:number;activity:number};
export function timeline(d:Data,period:Period,now=new Date()):{points:Point[];since:string|null;gap:boolean}{
 // Stock changes are dated by recording, not the possibly backdated field event.
 const tracked=d.passages.filter(p=>p.suivi&&date(p.date_saisie)).sort((a,b)=>a.suivi!.sequence-b.suivi!.sequence);
 const end=bucket(today(now),period);
 const stocks=new Map<string,SuiviStock>();let gap=false;
 let last:SuiviStock|undefined;
 let lastDay:string|undefined;
 for(const p of tracked){const day=bucket(date(p.date_saisie)!,period);
  if(last&&(JSON.stringify(last)!==JSON.stringify(p.suivi!.avant)||day<lastDay!)) {stocks.clear();gap=true;}
  if(day<=end)stocks.set(day,p.suivi!.apres);last=p.suivi!.apres;lastDay=day;
 }
 if(last&&JSON.stringify(last)!==JSON.stringify(suiviStock(d))){stocks.clear();gap=true;}
 const seen=new Set<string>(), recognition=new Map<string,Set<string>>(), activity=new Map<string,number>();
 const events=[...d.passages].sort((a,b)=>a.date_heure.localeCompare(b.date_heure));
 for(const p of events){
  if(seen.has(p.id_passage))continue;seen.add(p.id_passage);
  const day=date(p.date_heure);if(!day||day>today(now))continue;
  const key=bucket(day,period);
  if(p.id_logement)activity.set(key,(activity.get(key)??0)+1);
  if(p.nature==='reconnaissance'&&p.resultat==='effectue'&&(p.suivi?.reconnaissanceEntree??true)){
   const set=recognition.get(key)??new Set<string>();set.add(p.id_adresse);recognition.set(key,set);
  }
 }
 const keys=[...stocks.keys(),...recognition.keys(),...activity.keys()].sort();
 const since=[...stocks.keys()].sort()[0]??null;
 if(!keys.length)return {points:[],since,gap};
 const points:Point[]=[];let current:SuiviStock|null=null;
 for(let day=keys[0];day<=end;day=shift(day,period==='day'?1:7)){
  current=stocks.get(day)??current;
  points.push({day,stock:current,recognized:recognition.get(day)?.size??0,activity:activity.get(day)??0});
 }
 return {points,since,gap};
}
