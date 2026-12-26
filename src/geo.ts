import type {FeatureCollection,Geometry} from 'geojson';

export type Bbox=[number,number,number,number];
export type PublicAddress=[
  positionId:string, banId:string|null, label:string, lat:number, lon:number,
  iris:string|null, position:string|null, quality:string, buildings:string[]
];
export type Detail={code:string;bbox:Bbox;file:string;size:number};
export type GeoManifest={commune:string;bbox:Bbox;prepared_utc:string;counts:Record<string,number>;details:Detail[]};
export type MapProperties={
  kind:'commune'|'iris'|'batiment'|'voie';code_iris?:string;nom_iris?:string;cleabs?:string;
  nature?:string|null;usage_1?:string|null;importance?:string|null;nom?:string|null;
};
export type GeoLayer=FeatureCollection<Geometry,MapProperties>;
export const normalize=(text:string)=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const intersects=(a:Bbox,b:Bbox)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
export function filterAddresses(addresses:PublicAddress[],q:string,iris:string,limit=15){
  const words=normalize(q).split(' ').filter(Boolean);
  if(!words.length)return [];
  return addresses.filter(a=>(!iris||a[5]===iris)&&words.every(w=>normalize(a[2]+' '+(a[1]??'')).includes(w)))
    .sort((a,b)=>Number(!normalize(a[2]).startsWith(words.join(' ')))-Number(!normalize(b[2]).startsWith(words.join(' ')))||a[2].localeCompare(b[2],'fr',{numeric:true}))
    .slice(0,limit);
}
const cache=new Map<string,Promise<unknown>>();
/** Fichiers statiques du même origin uniquement. Les .gz sont des snapshots gzip, pas des API. */
export async function geoJson<T>(name:string):Promise<T>{
  if(!/^[a-z0-9.-]+$/.test(name))throw Error('Nom de ressource invalide');
  if(!cache.has(name)){
    const promise=(async()=>{
      const response=await fetch(import.meta.env.BASE_URL+__GEO_PATH__+name);
      if(!response.ok)throw Error('Fichier indisponible : '+name+' ('+response.status+')');
      if(!name.endsWith('.gz'))return response.json();
      const bytes=new Uint8Array(await response.arrayBuffer());
      // Certains serveurs décodent un Content-Encoding gzip avant le navigateur.
      if(bytes[0]!==31||bytes[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));
      if(typeof DecompressionStream==='undefined')throw Error('Navigateur trop ancien pour lire les données géographiques compressées.');
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    })().catch(e=>{cache.delete(name);throw e;});
    cache.set(name,promise);
  }
  return cache.get(name) as Promise<T>;
}
export const liaisonLabel=(s:string)=>({source:'Correspondance BAN PLUS',estimee:'Intersection estimée',ambigue:'Intersection ambiguë',non_resolue:'Aucun lien établi',hors_secteur:'Bâtiment lié hors secteur'}[s]??s);
