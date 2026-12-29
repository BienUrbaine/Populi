import {blankLogement,act,addLogement,today,updateAddress,type Adresse,type Data,type Logement} from '../src/model';

export const SANDBOX_MARKER='POPUli_ATELIER_SANDBOX_ONLY';
export const TEST_SECTORS=[{code:'TEST-1',name:'Secteur test A'},{code:'TEST-2',name:'Secteur test B'},{code:'TEST-3',name:'Secteur test C'}];
/** All names, ranks, sector identifiers and events are artificial. No BAN or geometry. */
export function sandbox(now=new Date()):Data {
  const offset=(days:number)=>new Date(now.getTime()+days*86400000);
  const day=(days:number)=>today(offset(days));
  const when=(days:number)=>offset(days).toISOString();
  const valid={etat_reconnaissance:'effectuee',etat_validation:'validee',perimetre_collecte:'a_recenser',date_reconnaissance:day(-8),date_validation:day(-7),lettre_information_deposee:true} as const;
  const make=(i:number,description:string,n:number,p:Partial<Adresse>={}):Adresse=>({
    id_adresse:'test-a-'+i,campagne:'2027',code_departement:'00',commune:'Commune fictive',code_commune:'00000',code_iris:TEST_SECTORS[Math.floor((i-1)/4)].code,code_secteur:'TEST',rang_adresse:String(i).padStart(3,'0'),adresse_source:'Adresse test '+String(i).padStart(2,'0'),complement_adresse:description,categorie_adresse:'HAB',type_adresse:n>1?'COLLECTIVE':'INDIVIDUELLE',nb_logements_connu:n,nb_logements_reperes:null,etat_reconnaissance:'a_faire',etat_validation:'a_valider',perimetre_collecte:'a_confirmer',date_reconnaissance:null,date_validation:null,motif_anomalie_adresse:null,motif_adresse_non_enquetee:null,observations_reconnaissance:'',lettre_information_deposee:null,difficulte_acces:null,bal_identifiable:null,eligible_depot_bal:null,adresse_degroupee:false,id_adresse_principale:null,latitude:null,longitude:null,source_coordonnees:null,precision_coordonnees:null,...p});
  let d:Data={adresses:[
    make(1,'Maison individuelle',1,{...valid,nb_logements_reperes:1,bal_identifiable:true,eligible_depot_bal:true}),
    make(2,'Immeuble — entrées A et B',12,{...valid,nb_logements_reperes:12}),
    make(3,'Immeuble — écart à vérifier',6,{etat_reconnaissance:'en_cours',nb_logements_reperes:5,observations_reconnaissance:'Écart à examiner avec le coordonnateur.'}),
    make(4,'Accès secondaire',0,{...valid,perimetre_collecte:'secondaire',id_adresse_principale:'test-a-2',nb_logements_reperes:0,motif_adresse_non_enquetee:'Accès secondaire'}),
    make(5,'Local non résidentiel',0,{...valid,perimetre_collecte:'exclue',nb_logements_reperes:0,motif_adresse_non_enquetee:'Local non résidentiel'}),
    make(6,'Immeuble — collecte en cours',8,{...valid,nb_logements_reperes:8}),
    make(7,'Adresse non reconnue',2),
    make(8,'Bâtiment muré',1,{etat_reconnaissance:'effectuee',etat_validation:'a_revoir',nb_logements_reperes:0,date_reconnaissance:day(-5),motif_anomalie_adresse:'3',observations_reconnaissance:'Bâtiment muré (cas simulé).'}),
    make(9,'Petit collectif — collecte résolue',3,{...valid,nb_logements_reperes:3}),
    make(10,'Adresse avec difficulté d’accès',1,{etat_reconnaissance:'en_cours',difficulte_acces:true,observations_reconnaissance:'Accès à vérifier (cas simulé).'}),
    make(11,'Adresse validée — lignes à identifier',2,{...valid,nb_logements_reperes:2}),
    make(12,'Adresse à reconnaître',4)
  ],logements:[],passages:[]};
  // Construire le scénario chronologiquement par les mêmes transitions que le carnet.
  // Les dates de saisie fictives sont fixées en même temps que les dates d'action.
  const finalAddresses=d.adresses;
  d={...d,adresses:finalAddresses.map(a=>({...a,etat_reconnaissance:'a_faire',etat_validation:'a_valider',perimetre_collecte:'a_confirmer',nb_logements_reperes:null,date_reconnaissance:null,date_validation:null,lettre_information_deposee:null}))};
  const jobs:{day:number;run:()=>void}[]=[];
  const job=(day:number,run:()=>void)=>jobs.push({day,run});
  for(const [index,a] of finalAddresses.entries()){
    if(a.etat_reconnaissance==='a_faire')continue;
    const r=-20+index%7;
    job(r,()=>{d=updateAddress(d,a.id_adresse,{etat_reconnaissance:a.etat_reconnaissance,nb_logements_reperes:a.nb_logements_reperes,date_reconnaissance:a.etat_reconnaissance==='effectuee'?day(r):null},'reconnaissance',a.etat_reconnaissance==='effectuee'?'effectue':'incomplet');});
    job(r+1,()=>{d=updateAddress(d,a.id_adresse,{perimetre_collecte:a.perimetre_collecte,etat_validation:a.etat_validation,date_validation:a.etat_validation==='validee'?day(r+1):null,lettre_information_deposee:a.lettre_information_deposee},'validation_adresse',a.etat_validation==='validee'?'valide':'a_revoir');});
  }
  const lines:Record<number,number>={1:1,2:13,3:5,6:8,9:3};
  for(const [key,n] of Object.entries(lines)){
    const i=Number(key);
    for(let j=1;j<=n;j++){
      const l={...blankLogement('test-a-'+i,String(j).padStart(3,'0'),j<=2?'RDC':Math.ceil(j/2-1)+'e',j%2?'Porte gauche':'Porte droite'),id_logement:'test-l-'+i+'-'+j,batiment_escalier:i===2?(j<=6?'A':'B'):'',type_batiment:i===1?'MI':'IH',categorie_logement:i===6&&j===8?null:'RP'} as Logement;
      job(-12+j%4,()=>{d=addLogement(d,l);});
      const apply=(offset:number,action:Parameters<typeof act>[2],patch:Partial<Logement>={},note='')=>job(offset,()=>{d=act(d,l.id_logement,action,patch,note,when(offset));});
      if(i===3)continue;
      if(i===2&&j===13){apply(-5,'radiation',{},'Doublon fictif');continue;}
      if(i===9||i===2&&j===1){apply(-8+j%3,'retour');apply(-4+j%2,'transmission');if(i===9)apply(-1,'confirmation_transmission');continue;}
      if(i===2&&j===2){apply(-5,'qualification_rnp',{categorie_logement:'LV'});continue;}
      if(i===2&&j===3){apply(-4,'proposition_flne',{motif_flne:'IAJ'});continue;}
      if(i===2&&j===4){apply(-7,'proposition_flne',{motif_flne:'ALD'});apply(-3,'confirmation_flne');continue;}
      if(i===2&&j===5){apply(-7,'retrait');apply(-5,'transmission');apply(-2,'reouvrir',{},'Correction fictive');continue;}
      if(i===2&&j===6){apply(-6,'retrait');continue;}
      if(i===6&&j===1){apply(-8,'depot',{mode_reponse_prevu:'papier',date_rendez_vous:when(-1)});apply(-4,'tentative_retrait');apply(-2,'tentative_retrait');continue;}
      if(i===6&&j===2){apply(-7,'depot',{mode_reponse_prevu:'internet',date_limite_reponse:day(-1)});continue;}
      if(i===6&&j===3){apply(-6,'depot',{mode_reponse_prevu:'internet',date_limite_reponse:day(3)});continue;}
      if(i===6&&j===4){apply(-6,'tentative_depot');apply(-3,'tentative_depot');continue;}
      if(i===1){apply(-4,'depot',{mode_reponse_prevu:'papier',date_rendez_vous:when(2)});continue;}
    }
  }
  for(const j of jobs.sort((a,b)=>a.day-b.day)){j.run();const p=d.passages.at(-1)!;p.date_heure=when(j.day);p.date_saisie=when(j.day);}
  return d;
}
