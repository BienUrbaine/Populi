import type {GeoLayer,PublicAddress,Bbox} from './geo';
import {inA,inV,resolved,type Adresse,type Data} from './model';

export type BuildingState='neutral'|'reconnaissance'|'reconnue'|'collecte'|'terminee'|'anomalie';
export const buildingStyles:Record<BuildingState,{label:string;fill:string;priority:number}>={
  neutral:{label:'Non concerné / non lié',fill:'#d6d7da',priority:0},
  terminee:{label:'Collecte terminée',fill:'#358164',priority:1},
  reconnue:{label:'Reconnaissance effectuée',fill:'#5479ae',priority:2},
  collecte:{label:'Collecte en cours',fill:'#ecad47',priority:3},
  reconnaissance:{label:'À reconnaître',fill:'#ffffff',priority:4},
  anomalie:{label:'Anomalie ou difficulté',fill:'#bd6262',priority:5},
};
export function addressState(a:Adresse,d:Data):BuildingState{
  if(!inA(a))return 'neutral';
  if(a.motif_anomalie_adresse||a.difficulte_acces||a.etat_validation==='a_revoir')return 'anomalie';
  if(a.etat_reconnaissance!=='effectuee')return 'reconnaissance';
  if(!inV(a))return 'reconnue';
  const lines=d.logements.filter(l=>l.id_adresse===a.id_adresse&&l.etat_ligne==='active'&&!!l.rang_logement);
  if(lines.length&&lines.every(resolved))return 'terminee';
  return lines.some(l=>l.etat_collecte!=='a_faire')?'collecte':'reconnue';
}
/** Liens confirmés uniquement : jamais de rapprochement à partir d'un libellé/point approximatif. */
export function assignedBuildings(d:Data,ban:PublicAddress[],validIds:Set<string>){
  const byBan=new Map<string,Set<string>>();
  for(const a of ban)if(a[1]&&a[7]==='source'){
    const ids=byBan.get(a[1])??new Set<string>();a[8].forEach(id=>ids.add(id));byBan.set(a[1],ids);
  }
  const links=new Map<string,Adresse[]>();
  for(const a of d.adresses){
    if(!inA(a))continue;
    const ids=a.id_batiment?[a.id_batiment]:a.id_ban?[...byBan.get(a.id_ban)??[]]:[];
    if(ids.length!==1||!validIds.has(ids[0]))continue;
    const list=links.get(ids[0])??[];list.push(a);links.set(ids[0],list);
  }
  return links;
}
export function buildingState(rows:Adresse[],d:Data):BuildingState{
  return rows.reduce<BuildingState>((state,a)=>{const s=addressState(a,d);return buildingStyles[s].priority>buildingStyles[state].priority?s:state;},'neutral');
}
export function maskRings(overview:GeoLayer):[number,number][][]{
  const rings:[number,number][][]=[[[-85,-180],[-85,180],[85,180],[85,-180]]];
  for(const f of overview.features){
    if(f.properties.kind!=='iris')continue;
    const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];
    for(const polygon of polygons)for(const ring of polygon)rings.push(ring.map(([lon,lat])=>[lat,lon]));
  }
  return rings;
}
export type SavedView={lat:number;lon:number;zoom:number};
export function validView(v:unknown,bbox:Bbox):v is SavedView{
  if(!v||typeof v!=='object')return false;
  const {lat,lon,zoom}=v as SavedView;
  const dx=(bbox[2]-bbox[0])*.4,dy=(bbox[3]-bbox[1])*.4;
  return Number.isFinite(lat)&&Number.isFinite(lon)&&Number.isFinite(zoom)&&zoom>=14&&zoom<=20&&lon>=bbox[0]-dx&&lon<=bbox[2]+dx&&lat>=bbox[1]-dy&&lat<=bbox[3]+dy;
}
