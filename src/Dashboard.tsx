import {useEffect,useMemo,useRef,useState} from 'react';
import {label,ratio,today,type Data} from './model';
import {controls,sectors,summarize,timeline,type Period,type Point} from './suivi';
import {sectorName} from './workflow';
import './suivi.css';

type Item=[string,number|null,string?];
const colors=['#264b9b','#6846ad','#256246','#a27338','#9ba5ba','#d1d6e0'];
const stateColors=['#bac3d1','#264b9b','#256246','#39847a','#a27338','#4d7252'];
const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('fr-FR');
const short=(day:string)=>day.slice(8,10)+'/'+day.slice(5,7);
const pct=(n:number,d:number)=>d?n/d*100:0;
function Metrics({items}:{items:Item[]}){return <dl className="suivi-metrics">{items.map(([name,value,detail])=><div key={name}><dt>{name}</dt><dd>{fmt(value)}</dd>{detail&&<small>{detail}</small>}</div>)}</dl>}
function Progress({name,n,total,color=colors[0]}:{name:string;n:number;total:number;color?:string}){
 return <div className="suivi-progress"><div><span>{name}</span><strong>{ratio(n,total)}</strong></div><div className="suivi-track" role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={total||1} aria-valuenow={n}><i style={{width:pct(n,total)+'%',background:color}}/></div><small>{fmt(n)} / {fmt(total)}</small></div>
}
type Series={name:string;color:string;value:(p:Point)=>number|null};
const recoSeries:Series[]=[{name:'Reconnues',color:colors[0],value:p=>p.stock?.reconnues??null},{name:'Validées',color:colors[1],value:p=>p.stock?.validees??null}];
const collectionSeries:Series[]=[{name:'Identifiés',color:colors[0],value:p=>p.stock?.identifies??null},{name:'Résolus',color:colors[1],value:p=>p.stock?.resolus??null},{name:'Transmis',color:colors[2],value:p=>p.stock?.transmis??null}];
function Chart({title,unit,points,series,bar=false,period}:{title:string;unit:string;points:Point[];series:Series[];bar?:boolean;period:Period}){
 const ref=useRef<HTMLDivElement>(null),[width,setWidth]=useState(560),[active,setActive]=useState<number|null>(null);
 useEffect(()=>{const el=ref.current;if(!el)return;const ro=new ResizeObserver(()=>setWidth(Math.max(280,Math.floor(el.clientWidth))));ro.observe(el);return()=>ro.disconnect();},[]);
 useEffect(()=>setActive(null),[points]);
 const values=points.flatMap(p=>series.map(s=>s.value(p))).filter((v):v is number=>v!==null);
 const max=Math.max(1,...values),step=Math.max(1,Math.ceil(max/4)),top=step*4;
 const h=244,left=38,right=12,plot=width-left-right,base=205,body=174;
 const cell=plot/Math.max(1,points.length), x=(i:number)=>left+cell*(i+.5),y=(v:number)=>base-body*v/top;
 const every=Math.max(1,Math.ceil(points.length/(width<450?4:7)));
 const selected=active===null?null:points[active];
 return <section className="suivi-chart"><h3>{title}</h3><div className="suivi-unit">{unit}</div><div ref={ref} className="suivi-plot">
 {!values.length?<p className="suivi-empty">Historique insuffisant pour cette série.</p>:<svg width="100%" viewBox={'0 0 '+width+' '+h} role="group" aria-label={title}>
 {Array.from({length:5},(_,i)=><g key={i}><line x1={left} x2={width-right} y1={y(i*step)} y2={y(i*step)} stroke="#e1e4eb"/><text x={left-7} y={y(i*step)+4} textAnchor="end">{i*step}</text></g>)}
 {points.map((p,i)=>(i%every===0||i===points.length-1&&i%every>every/2)&&<text key={p.day} x={x(i)} y={base+19} textAnchor="middle">{short(p.day)}</text>)}
 {series.map(s=>bar?<g key={s.name}>{points.map((p,i)=>{const v=s.value(p);return v!==null&&<rect key={p.day} x={x(i)-Math.min(18,cell*.38)} y={y(v)} width={Math.min(36,cell*.76)} height={base-y(v)} fill={s.color}/>})}</g>:<g key={s.name}>{points.map((p,i)=>{const v=s.value(p),prev=i? s.value(points[i-1]):null;return v===null?null:<g key={p.day}>{prev!==null&&<line x1={x(i-1)} x2={x(i)} y1={y(prev)} y2={y(v)} stroke={s.color} strokeWidth="2.2"/>}{(i===0||prev===null||i===points.length-1||active===i)&&<circle cx={x(i)} cy={y(v)} r="3" fill={s.color}/>}</g>})}</g>)}
 {active!==null&&selected&&<line x1={x(active)} x2={x(active)} y1={27} y2={base} stroke="#8c96a9" strokeDasharray="3 3"/>}
 {points.map((p,i)=><rect key={p.day} x={left+i*cell} y={26} width={cell} height={base-26} fill="transparent" tabIndex={0} role="button" aria-label={(period==='week'?'Semaine du ':'')+p.day+' : '+series.map(s=>s.name+' '+fmt(s.value(p))).join(', ')} onFocus={()=>setActive(i)} onBlur={()=>setActive(null)} onMouseEnter={()=>setActive(i)} onMouseLeave={()=>setActive(null)} onClick={()=>setActive(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setActive(i);}}}><title>{p.day+' · '+series.map(s=>s.name+' : '+fmt(s.value(p))).join(' · ')}</title></rect>)}
 </svg>}
 </div><div className="suivi-legend">{series.map(s=><span key={s.name}><i style={{background:s.color}}/>{s.name}</span>)}</div>
 <div className="suivi-tooltip" aria-live="polite">{selected?<><strong>{period==='week'?'Semaine du ':''}{selected.day}</strong> · {series.map(s=>s.name+' : '+fmt(s.value(selected))).join(' · ')}</>:values.length?'Survoler ou sélectionner une période pour afficher ses valeurs.':'Aucune valeur datée disponible.'}</div>
 </section>
}
function SectorTable({rows,mode}:{rows:ReturnType<typeof sectors>;mode:'overview'|'reco'|'collecte'}){
 const reco=mode!=='collecte',collecte=mode!=='reco';
 return <section className="suivi-section"><h3>Comparaison des secteurs</h3>{!rows.length?<p className="muted">Aucun secteur attribué.</p>:<div className="suivi-table-wrap"><table className="suivi-table"><thead><tr><th scope="col">Secteur</th>{reco&&<><th scope="col">Reconnues</th><th scope="col">Validées</th></>}{mode==='reco'&&<><th scope="col">Connus</th><th scope="col">Repérés</th><th scope="col">Écarts</th></>}{collecte&&<><th scope="col">Résolus / à recenser</th><th scope="col">Avancement</th><th scope="col">Relances</th><th scope="col">Transmis</th></>}</tr></thead><tbody>{rows.map(({key,label,scope,stats:s})=><tr key={key}><th scope="row">{label}<small>{scope}</small></th>{reco&&<><td>{s.reconnues.length} / {s.A.length}</td><td>{s.V.length} / {s.A.length}</td></>}{mode==='reco'&&<><td>{fmt(s.known)}<small>{s.knownCoverage}/{s.A.length} adr.</small></td><td>{fmt(s.found)}<small>{s.foundCoverage}/{s.A.length} adr.</small></td><td>{s.discrepancies}</td></>}{collecte&&<><td>{s.C.length} / {s.L.length}</td><td><div className="suivi-mini"><i style={{width:pct(s.C.length,s.L.length)+'%'}}/></div>{ratio(s.C.length,s.L.length)}</td><td>{s.relances.length}</td><td>{s.T.length}</td></>}</tr>)}</tbody></table></div>}</section>
}
function CountsComparison({rows}:{rows:ReturnType<typeof sectors>}){
 const max=Math.max(1,...rows.flatMap(r=>[r.stats.knownPaired??0,r.stats.foundPaired??0]));
 return <section className="suivi-section"><h3>Logements connus et repérés</h3><p className="suivi-unit">Adresses dont les deux effectifs sont renseignés, par secteur · logements</p><div className="suivi-legend"><span><i style={{background:colors[0]}}/>Connus</span><span><i style={{background:colors[1]}}/>Repérés</span></div>{rows.map(r=><div className="suivi-pair" key={r.key}><strong>{r.label}<small>{r.stats.comparable} adresse(s) comparable(s)</small></strong><div>{[r.stats.knownPaired,r.stats.foundPaired].map((v,i)=><div className="suivi-pair-row" key={i}><div className="suivi-track"><i style={{width:pct(v??0,max)+'%',background:colors[i]}}/></div><span>{fmt(v)}</span></div>)}</div></div>)}</section>
}
function Distribution({s}:{s:ReturnType<typeof summarize>}){return <section className="suivi-section"><h3>État des logements à recenser</h3><p className="suivi-unit">{s.L.length} logements dans le périmètre validé</p>{s.L.length>0&&<div className="suivi-stacked">{s.states.map(({state,count},i)=>count>0&&<div key={state} style={{width:pct(count,s.L.length)+'%',background:stateColors[i]}} title={label(state)+' : '+count}/>)}</div>}<div className="suivi-distribution">{s.states.map(({state,count},i)=><div key={state}><span><i style={{background:stateColors[i]}}/>{label(state)}</span><strong>{count}</strong><small>{ratio(count,s.L.length)}</small></div>)}</div></section>}
const tabs=['Vue d’ensemble','Reconnaissance','Collecte','Contrôles'] as const;
export default function Dashboard({d,open}:{d:Data;open:(id:string,logId?:string)=>void}){
 const [tab,setTab]=useState<typeof tabs[number]>('Vue d’ensemble'),[period,setPeriod]=useState<Period>('day'),[level,setLevel]=useState<'all'|'anomalie'|'verification'>('all');
 const now=new Date(),day=today(now);
 const s=summarize(d,d.adresses,now),rows=sectors(d,now),issues=controls(d,now);
 const temporal=useMemo(()=>timeline(d,period),[d,period,day]);
 const groups=[...new Set(issues.map(x=>x.kind))];
 const stockNote=temporal.since?'Stocks suivis depuis le '+temporal.since+' (date de saisie). Les corrections peuvent faire diminuer les courbes.':'Pas encore de stocks historiques fiables. Les événements anciens restent utilisables pour les flux.';
 return <div className="suivi"><nav className="suivi-tabs" aria-label="Rubriques du suivi">{tabs.map(t=><button key={t} aria-current={tab===t?'page':undefined} onClick={()=>setTab(t)}>{t}{t==='Contrôles'&&<span className="suivi-tab-count">{issues.length}</span>}</button>)}</nav>
 <div className="suivi-meta"><span>Ensemble du carnet · {day.split('-').reverse().join('/')}</span><span>{s.assigned} adresses attribuées</span></div>
 {tab==='Vue d’ensemble'&&<>
 <Metrics items={[['Adresses reconnues',s.reconnues.length,'sur '+s.A.length+' dans le périmètre'],['Adresses validées',s.V.length,'sur '+s.A.length+' dans le périmètre'],['Logements identifiés',s.identified,s.drafts+' en brouillon'],['Logements résolus',s.C.length,'sur '+s.L.length+' à recenser'],['Restant à traiter',s.remaining,'périmètre validé'],['Relances potentielles',s.relances.length,'échéances dépassées'],['Dossiers transmis',s.T.length,s.confirmed+' confirmés']]}/>
 <section className="suivi-section"><h3>Avancement général</h3><div className="suivi-progress-grid"><Progress name="Reconnaissance" n={s.reconnues.length} total={s.A.length}/><Progress name="Validation" n={s.V.length} total={s.A.length} color={colors[1]}/><Progress name="Collecte" n={s.C.length} total={s.L.length} color={colors[2]}/><Progress name="Transmission" n={s.T.length} total={s.C.length} color={colors[1]}/></div></section><SectorTable rows={rows} mode="overview"/>
 </>}
 {(tab==='Reconnaissance'||tab==='Collecte')&&<>
 {tab==='Reconnaissance'?<Metrics items={[['Adresses attribuées',s.assigned],['À reconnaître / valider',s.A.length-s.V.length,'dont '+(s.A.length-s.reconnues.length)+' non reconnues'],['Adresses reconnues',s.reconnues.length,ratio(s.reconnues.length,s.A.length)],['Adresses validées',s.V.length,ratio(s.V.length,s.A.length)],['Logements connus',s.known,s.knownCoverage+'/'+s.A.length+' adresses renseignées'],['Logements repérés',s.found,s.foundCoverage+'/'+s.A.length+' adresses renseignées'],['Écarts de dénombrement',s.discrepancies,s.comparable+' comparables'],['Adresses exclues',s.excluded],['Accès secondaires',s.secondary],['Lettres distribuées',s.letters],['Anomalies à examiner',s.anomalies]]}/>:<Metrics items={[['Logements à recenser',s.L.length],['Résolus',s.C.length,ratio(s.C.length,s.L.length)],['Restant à traiter',s.remaining],['Réponses internet',s.internet],['Réponses papier',s.paper],['RNP qualifiées',s.rnp],['FLNE proposées',s.flneProposed,'en attente'],['FLNE confirmées',s.flneConfirmed],['Tentatives infructueuses',s.attempts,'événements sur lignes éligibles'],['Relances potentielles',s.relances.length],['Dossiers transmis',s.T.length],['Dossiers confirmés',s.confirmed]]}/>}
 <div className="suivi-time-head"><h2>Évolution dans le temps</h2><div className="suivi-toggle" aria-label="Pas temporel"><button aria-pressed={period==='day'} onClick={()=>setPeriod('day')}>Jour</button><button aria-pressed={period==='week'} onClick={()=>setPeriod('week')}>Semaine</button></div></div>
 <p className="suivi-note">{stockNote}{temporal.gap?' Une rupture dans les instantanés a été détectée ; la portion non fiable est masquée.':''}</p>
 <div className="suivi-charts">{tab==='Reconnaissance'?<><Chart title="Adresses reconnues et validées" unit="Stock net cumulé · adresses" points={temporal.points} series={recoSeries} period={period}/><Chart title="Reconnaissances terminées" unit="Adresses distinctes avec entrée enregistrée · date d’action" points={temporal.points} series={[{name:'Adresses',color:colors[0],value:p=>p.recognized}]} bar period={period}/></>:<><Chart title="Logements identifiés, résolus et transmis" unit="Stock net cumulé · logements" points={temporal.points} series={collectionSeries} period={period}/><Chart title="Activité de collecte" unit="Événements logement · date d’action" points={temporal.points} series={[{name:'Actions',color:colors[1],value:p=>p.activity}]} bar period={period}/></>}</div>
 {tab==='Reconnaissance'?<CountsComparison rows={rows}/>:<Distribution s={s}/>}<SectorTable rows={rows} mode={tab==='Reconnaissance'?'reco':'collecte'}/>
 </>}
 {tab==='Contrôles'&&<section className="suivi-section"><h3>Situations à examiner</h3><p className="suivi-note">Une situation à vérifier n’est pas nécessairement une erreur. Plusieurs contrôles peuvent concerner une même fiche.</p><div className="suivi-toggle suivi-control-toggle">{([['all','Toutes'],['anomalie','Anomalies'],['verification','À vérifier']] as const).map(([v,t])=><button key={v} aria-pressed={level===v} onClick={()=>setLevel(v)}>{t} ({issues.filter(x=>v==='all'||x.level===v).length})</button>)}</div>
 {groups.map(kind=>{const list=issues.filter(x=>x.kind===kind&&(level==='all'||x.level===level));return list.length>0&&<details className="suivi-control" key={kind} open><summary>{kind}<span>{list.length}</span></summary>{list.map(x=><button className="suivi-control-row" key={x.address.id_adresse+'-'+(x.log?.id_logement??'')} onClick={()=>open(x.address.id_adresse,x.log?.id_logement)}><span><strong>{x.address.adresse_source}{x.log?' · L '+x.log.rang_logement:''}</strong><small>{sectorName(x.address.code_iris)} · {x.detail}</small></span><span className={'suivi-level '+x.level}>{x.level==='anomalie'?'Anomalie':'À vérifier'}</span><span aria-hidden="true">›</span></button>)}</details>})}
 {!issues.filter(x=>level==='all'||x.level===level).length&&<p className="muted">Aucune situation détectée dans cette catégorie.</p>}</section>}
 <details className="suivi-method"><summary>Périmètre et méthode de calcul</summary><p>Reconnaissance : adresses à recenser ou à confirmer, hors exclusions et accès secondaires. Validation : adresses à recenser validées. Collecte : lignes actives avec rang des adresses validées ; brouillons et radiations hors dénominateur. Résolution : réponse reçue, RNP qualifiée ou FLNE confirmée. Transmission : dossiers résolus transmis ou confirmés. Un dénominateur nul n’est pas calculable.</p><p>Les stocks reflètent l’état courant ; les flux comptent les événements attestés, et non les stocks. Les dates sont lues en Europe/Paris, les semaines commencent le lundi. Règles provisoires à confirmer après formation ; aucun objectif de productivité.</p></details>
 </div>
}
