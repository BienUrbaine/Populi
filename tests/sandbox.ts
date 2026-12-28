import {blankLogement,event,act,addLogement,today,type Adresse,type Data,type Logement} from '../src/model';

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
    make(10,'Adresse avec difficulté d’accès',1,{etat_reconnaissance:'en_cours',difficulte_acces:true,observations_reconnaissance:'Accès à vérifier (cas simulé).'})
  ],logements:[],passages:[]};
  for(const a of d.adresses){
    if(a.etat_reconnaissance!=='a_faire')d.passages.push(event(a.id_adresse,null,'reconnaissance',a.etat_reconnaissance==='effectuee'?'effectue':'incomplet','Cas simulé',null,when(-8)));
    if(a.etat_validation==='validee')d.passages.push(event(a.id_adresse,null,'validation_adresse','valide','Cas simulé',null,when(-7)));
  }
  const lines:Record<number,number>={1:1,2:13,3:5,6:8,9:3};
  for(const [key,n] of Object.entries(lines)){
    const i=Number(key);
    for(let j=1;j<=n;j++){
      const l={...blankLogement('test-a-'+i,String(j).padStart(3,'0'),j<=2?'RDC':Math.ceil(j/2-1)+'e',j%2?'Porte gauche':'Porte droite'),id_logement:'test-l-'+i+'-'+j,batiment_escalier:i===2?(j<=6?'A':'B'):'',type_batiment:i===1?'MI':'IH',categorie_logement:'RP'} as Logement;
      d=addLogement(d,l);
      const passage=d.passages.at(-1)!;passage.date_heure=when(-6);passage.date_saisie=when(-6);
      const apply=(action:Parameters<typeof act>[2],patch:Partial<Logement>={},note='')=>{d=act(d,l.id_logement,action,patch,note,when(-3));d.passages.at(-1)!.date_saisie=when(-3);};
      if(i===3)continue;
      if(i===2&&j===13){apply('radiation',{},'Doublon fictif');continue;}
      if(i===9||i===2&&j===1){apply('retour');apply('transmission');if(i===9)apply('confirmation_transmission');continue;}
      if(i===2&&j===2){apply('qualification_rnp',{categorie_logement:'LV'});continue;}
      if(i===2&&j===3){apply('proposition_flne',{motif_flne:'IAJ'});continue;}
      if(i===2&&j===4){apply('proposition_flne',{motif_flne:'ALD'});apply('confirmation_flne');continue;}
      if(i===6&&j===1){apply('depot',{mode_reponse_prevu:'papier',date_rendez_vous:when(-1)});apply('tentative_retrait');continue;}
      if(i===6&&j===2){apply('depot',{mode_reponse_prevu:'internet',date_limite_reponse:day(-1)});continue;}
      if(i===6&&j===3){apply('depot',{mode_reponse_prevu:'internet',date_limite_reponse:day(3)});continue;}
      if(i===6&&j===4){apply('tentative_depot');continue;}
      if(i===1){apply('depot',{mode_reponse_prevu:'papier',date_rendez_vous:when(2)});continue;}
    }
  }
  return d;
}
