import {counts,inA,inV,resolved,type Adresse,type Data,type Logement} from './model';
import {normalize} from './geo';

export const SECTORS:Record<string,string>={'290190117':'Prat Ledan','290190116':'Recouvrance Pontaniou','290190119':'Recouvrance Caffarelli','TEST-1':'Secteur test A','TEST-2':'Secteur test B','TEST-3':'Secteur test C'};
export const sectorName=(code:string)=>SECTORS[code]??code;
export function selectAddresses(d:Data,query:string,sector:string){
  const words=normalize(query).split(' ').filter(Boolean);
  return d.adresses.filter(a=>(!sector||a.code_iris===sector)&&words.every(w=>{const hay=normalize([a.adresse_source,a.rang_adresse,a.code_iris,sectorName(a.code_iris),a.complement_adresse].join(' '));return w.length===1?hay.split(' ').includes(w):hay.includes(w);})).sort((a,b)=>a.rang_adresse.localeCompare(b.rang_adresse,'fr',{numeric:true}));
}
export const anomaly=(a:Adresse)=>!!(a.motif_anomalie_adresse||a.difficulte_acces||a.etat_validation==='a_revoir'||(a.nb_logements_connu!==null&&a.nb_logements_reperes!==null&&a.nb_logements_connu!==a.nb_logements_reperes));
export function collectionStatus(d:Data,a:Adresse){
  if(!inA(a))return a.perimetre_collecte;
  if(!inV(a))return 'a_valider';
  const {L,C}=counts(d,[a]);
  if(!L.length)return 'sans_ligne';
  if(C.length===L.length)return 'terminee';
  return L.some(l=>l.etat_collecte!=='a_faire')?'en_cours':'a_faire';
}
export function addressesForFilter(d:Data,addresses:Adresse[],tab:'reco'|'collecte',filter:string,now=new Date()){
  return addresses.filter(a=>{
    if(filter==='all')return true;
    if(tab==='reco')return filter==='todo'?inA(a)&&a.etat_reconnaissance!=='effectuee':filter==='anomaly'?anomaly(a):filter==='valid'?inA(a)&&!inV(a):false;
    if(filter==='todo')return inV(a)&&collectionStatus(d,a)!=='terminee';
    if(filter==='late')return counts(d,[a],now).relances.length>0;
    if(filter==='valid')return inA(a)&&!inV(a);
    if(filter==='done')return collectionStatus(d,a)==='terminee';
    return false;
  });
}
export function logTitle(l:Logement){return [l.batiment_escalier?'Entrée '+l.batiment_escalier:'',l.etage,l.position_logement||'Position à préciser'].filter(Boolean).join(' · ');}
