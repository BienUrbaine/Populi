#!/usr/bin/env python3
"""Extraction publique IGN (WFS), QA et export Populi. Aucun fichier de collecte."""
from __future__ import annotations
import argparse
import concurrent.futures
import datetime as dt
import hashlib
import gzip
import json
from pathlib import Path
import time
from urllib.parse import urlencode
from urllib.request import urlopen

import geopandas as gpd
import pandas as pd
import shapely

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://data.geopf.fr/wfs'
COMMUNE = '29019'
CRS = 2154
PAGE = 5000

# Source unique pour une édition cohérente au mieux : services IGN en ligne.
# Les horodatages par couche et empreintes des pages sont consignés (pas de millésime inventé).
SOURCES = {
    'commune': ('BDTOPO_V3:commune', 'geometrie', ['cleabs','code_insee','nom_officiel'], 'cleabs', "code_insee='29019'"),
    'iris': ('STATISTICALUNITS.IRISGE:iris_ge', 'geometrie', ['cleabs','code_insee','code_iris','nom_iris','type_iris'], 'cleabs', "code_insee='29019'"),
    'batiments': ('BDTOPO_V3:batiment', 'geometrie', ['cleabs','nature','usage_1','identifiants_rnb'], 'cleabs', None),
    'voirie': ('BDTOPO_V3:troncon_de_route', 'geometrie', ['cleabs','nature','importance','nom_voie_ban_gauche','nom_voie_ban_droite','nom_collaboratif_gauche','nom_collaboratif_droite','acces_pieton','fictif'], 'cleabs', None),
    'adresses': ('BAN-PLUS:adresse', 'geom', ['id','id_adr','numero','rep','nom_voie','insee_com','position'], 'id', "insee_com='29019'"),
    'liens': ('BAN-PLUS:lien_adresse_bati', 'geom', ['id_adr','id_bat','type_lien'], 'id_adr,id_bat', "id_adr LIKE '29019_%'"),
}

def dump(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(',',':'), allow_nan=False), encoding='utf-8')

def dump_gz(path, obj):
    raw=json.dumps(obj, ensure_ascii=False, separators=(',',':'), allow_nan=False).encode('utf-8')
    path.write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))

def request(params):
    url = BASE+'?'+urlencode(params)
    error = None
    for attempt in range(3):
        try:
            with urlopen(url, timeout=100) as response:
                raw = response.read()
            obj = json.loads(raw)
            if obj.get('type') != 'FeatureCollection':
                raise ValueError(f'Réponse WFS inattendue: {str(obj)[:200]}')
            return raw, obj
        except (OSError, ValueError) as exc:
            error=exc
            if attempt < 2: time.sleep(2**attempt)
    raise RuntimeError(f'WFS indisponible : {url}') from error

def fetch(name, cache, bbox=None):
    typ, geom, props, sort, filter_ = SOURCES[name]
    path = cache/name
    path.mkdir(parents=True, exist_ok=True)
    start, expected, features, pages, ids = 0, None, [], [], set()
    while True:
        params = dict(SERVICE='WFS', VERSION='2.0.0', REQUEST='GetFeature', TYPENAMES=typ, COUNT=PAGE, STARTINDEX=start, outputFormat='application/json', srsName='EPSG:4326', propertyName=','.join([geom,*props]), sortBy=sort)
        if filter_: params['CQL_FILTER']=filter_
        elif bbox: params['BBOX']=','.join(str(v) for v in bbox)+',urn:ogc:def:crs:OGC:1.3:CRS84'
        file=path/f'{start:07}.json'
        if file.exists():
            raw=file.read_bytes(); obj=json.loads(raw)
        else:
            raw,obj=request(params); file.write_bytes(raw)
        batch=obj['features']; count=obj.get('numberMatched',obj.get('totalFeatures'))
        if count is None or count=='unknown': raise ValueError(f'{name}: nombre de résultats inconnu')
        count=int(count)
        if expected is None: expected=count
        if count!=expected: raise ValueError(f'{name}: source modifiée durant la pagination; effacer le cache et recommencer')
        for f in batch:
            fid=f.get('id')
            if not fid or fid in ids: raise ValueError(f'{name}: identifiant WFS absent ou répété: {fid}')
            ids.add(fid)
        features.extend(batch)
        pages.append({'start':start,'n':len(batch),'timestamp':obj.get('timeStamp'),'sha256':hashlib.sha256(raw).hexdigest()})
        print(f'{name}: {len(features)}/{expected}',flush=True)
        if len(features)==expected: break
        if not batch or len(features)>expected: raise ValueError(f'{name}: pagination incomplète')
        start+=len(batch)
    if not features: raise ValueError(f'{name}: aucune donnée')
    data=gpd.GeoDataFrame.from_features(features, crs=4326).to_crs(CRS)
    data.geometry=shapely.force_2d(data.geometry.array)
    return data, {'type':typ,'filter':filter_ or str(bbox),'raw_count':expected,'pages':pages}

def clean(gdf, key, kinds):
    n=len(gdf); invalid=int((~gdf.geometry.is_valid).sum()); gdf=gdf.copy()
    gdf.geometry=gdf.geometry.make_valid()
    gdf=gdf[gdf.geometry.notna() & ~gdf.geometry.is_empty & gdf.geom_type.isin(kinds)].copy()
    # Pas de dédoublonnage silencieux d'un identifiant source.
    if gdf[key].isna().any() or gdf[key].duplicated().any(): raise ValueError(f'{key}: identifiant source manquant ou dupliqué')
    return gdf, {'invalid_repaired':invalid,'removed_geometry':n-len(gdf)}

def assign_iris(gdf, iris, point=False):
    # Pour les bâtiments, point intérieur; pour les adresses, position exacte.
    pts=gdf[['geometry']].copy()
    if not point: pts.geometry=pts.geometry.representative_point()
    hit=gpd.sjoin(pts,iris[['code_iris','geometry']],how='left',predicate='intersects')
    groups=hit.groupby(level=0).code_iris.agg(lambda v: sorted(set(v.dropna())))
    return groups.map(lambda v:v[0] if len(v)==1 else None).reindex(gdf.index), int(groups.map(len).gt(1).sum())

def plain(value):
    if pd.isna(value): return None
    if hasattr(value,'item'): return value.item()
    return value

def web_features(frame, kind, props, tolerance=0):
    frame=frame.copy()
    if tolerance: frame.geometry=frame.geometry.simplify(tolerance,preserve_topology=True)
    frame=frame.to_crs(4326)
    # Coordonnées à 6 décimales (env. 0,1 m). Pas d'altitude ni de propriétés superflues.
    def round_coords(v):
        if isinstance(v,(tuple,list)): return [round(x,6) if isinstance(x,(int,float)) else round_coords(x) for x in v]
        return v
    for _,r in frame.iterrows():
        geo=r.geometry.__geo_interface__
        properties={'kind':kind,**{k:plain(r[k]) for k in props}}
        yield {'type':'Feature','geometry':{'type':geo['type'],'coordinates':round_coords(geo['coordinates'])},'properties':properties}

def fc(features): return {'type':'FeatureCollection','features':list(features)}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=ROOT/'data-geo/raw',help='Réutilise les pages WFS déjà téléchargées; nouveau dossier pour un nouveau millésime.')
    parser.add_argument('--out',type=Path,default=ROOT/'data-geo')
    parser.add_argument('--web',type=Path,default=ROOT/'data-geo/web-full')
    args=parser.parse_args(); args.out.mkdir(parents=True,exist_ok=True); args.web.mkdir(parents=True,exist_ok=True)
    data,meta={},{}
    data['commune'],meta['commune']=fetch('commune',args.cache)
    if len(data['commune'])!=1 or data['commune'].iloc[0].code_insee!=COMMUNE: raise ValueError('Commune incorrecte')
    boundary=data['commune'].geometry.union_all().buffer(0)
    bbox=tuple(data['commune'].to_crs(4326).total_bounds)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        futures={executor.submit(fetch,k,args.cache,bbox):k for k in SOURCES if k!='commune'}
        for f in concurrent.futures.as_completed(futures):
            k=futures[f]; data[k],meta[k]=f.result()
    qa={}
    for key,idcol,kinds in [('commune','cleabs',['Polygon','MultiPolygon']),('iris','code_iris',['Polygon','MultiPolygon']),('batiments','cleabs',['Polygon','MultiPolygon']),('voirie','cleabs',['LineString','MultiLineString']),('adresses','id',['Point'])]:
        data[key],qa[key]=clean(data[key],idcol,kinds)
    commune,iris,bat,roads,addr=(data[k] for k in ('commune','iris','batiments','voirie','adresses'))
    iris=iris[iris.code_insee==COMMUNE].reset_index(drop=True)
    # Centre intérieur dans la commune, empreintes complètes non tronquées.
    bat=bat[bat.geometry.representative_point().intersects(boundary)].reset_index(drop=True)
    roads=roads[roads.geometry.intersects(boundary)].copy(); roads.geometry=roads.geometry.intersection(boundary)
    roads=roads[roads.geom_type.isin(['LineString','MultiLineString']) & ~roads.geometry.is_empty].reset_index(drop=True)
    addr=addr[addr.insee_com==COMMUNE].reset_index(drop=True)
    addr['code_iris'],qa['adresses']['iris_ambigus']=assign_iris(addr,iris,True)
    bat['code_iris'],qa['batiments']['iris_ambigus']=assign_iris(bat,iris)
    addr['libelle']=(addr.numero.fillna('').astype(str).str.replace(r'\.0$','',regex=True)+' '+addr.rep.fillna('')+' '+addr.nom_voie.fillna('')).str.replace(r'\s+',' ',regex=True).str.strip()
    roads['nom']=roads.nom_voie_ban_gauche.fillna(roads.nom_voie_ban_droite).fillna(roads.nom_collaboratif_gauche).fillna(roads.nom_collaboratif_droite)
    links=data['liens'][['id_adr','id_bat','type_lien']].drop_duplicates().copy()
    n_links=len(links)
    links=links[links.id_adr.isin(addr.id_adr) & links.id_bat.isin(bat.cleabs)].copy()
    links['source']='BAN-PLUS'; links['methode']=links.type_lien.map({'BAN':'semantique_source','GEO':'geometrique_source'}).fillna('source_autre')
    # Un point unique situé dans un bâtiment est une hypothèse (pas un lien confirmé).
    # Si BAN PLUS ne lie pas l'adresse, conserver tous les bâtiments interceptés.
    unlinked=addr[~addr.id_adr.isin(links.id_adr) & addr.id_adr.notna()]
    hit=gpd.sjoin(unlinked[['id_adr','geometry']],bat[['cleabs','geometry']],how='inner',predicate='intersects')
    fallback=hit[['id_adr','cleabs']].rename(columns={'cleabs':'id_bat'}).drop_duplicates()
    fallback['type_lien']=None; fallback['source']='Populi'; fallback['methode']='intersection_estimee'
    links=pd.concat([links,fallback],ignore_index=True).sort_values(['id_adr','id_bat','methode'])
    groups=links.groupby('id_adr').id_bat.agg(lambda x:sorted(set(x)))
    addr['nb_batiments']=addr.id_adr.map(groups.map(len)).fillna(0).astype(int)
    addr['liaison']=addr.id_adr.map(links.groupby('id_adr').source.first()).map({'BAN-PLUS':'source','Populi':'estimee'}).fillna('non_resolue')
    addr.loc[(addr.nb_batiments>1)&(addr.liaison=='estimee'),'liaison']='ambigue'
    qa['liens']={'source_pairs_raw':n_links,'source_pairs_retained':int((links.source=='BAN-PLUS').sum()),'source_pairs_outside_or_unmatched':n_links-int((links.source=='BAN-PLUS').sum()),'estimated_pairs':len(fallback),'distinct_addresses':int(addr.id_adr.nunique()),'positions_without_id':int(addr.id_adr.isna().sum()),'positions_by_status':addr.liaison.value_counts().to_dict(),'addresses_multiple_buildings':int(groups.map(len).gt(1).sum())}
    qa['adresses']['outside_boundary']=int((~addr.geometry.intersects(boundary)).sum())
    qa['adresses']['without_iris']=int(addr.code_iris.isna().sum()); qa['batiments']['without_iris']=int(bat.code_iris.isna().sum())
    frames={'commune':commune,'iris':iris,'batiments':bat,'adresses':addr,'voirie':roads}
    gpkg=args.out/'brest.gpkg'; gpkg.unlink(missing_ok=True)
    for k,g in frames.items():
        qa[k]['retained']=len(g); g.to_file(gpkg,layer=k,driver='GPKG',engine='pyogrio',index=False)
    # Table non spatiale dans le même GeoPackage, écrite via pyogrio (enregistrée dans gpkg_contents).
    import pyogrio
    pyogrio.write_dataframe(links,gpkg,layer='adresses_batiments',driver='GPKG')
    # Vue d'ensemble légère; on n'exporte les détails qu'à l'échelle de l'IRIS.
    dump_gz(args.web/'overview.geojson.gz',fc([*web_features(commune,'commune',['code_insee','nom_officiel'],5),*web_features(iris,'iris',['code_iris','nom_iris','type_iris'],3)]))
    # Routage des tronçons par intersection, clips légers afin de limiter les doublons.
    road_parts=gpd.overlay(roads[['cleabs','nature','importance','nom','geometry']],iris[['code_iris','geometry']],how='intersection',keep_geom_type=True)
    # Les bâtiments sont rattachés par point intérieur. Les rares objets sans IRIS restent accessibles.
    address_points=addr.to_crs(4326)
    link_map=groups.to_dict()
    index=[]
    for _,r in address_points.iterrows():
        index.append([r.id,r.id_adr,r.libelle,round(r.geometry.y,6),round(r.geometry.x,6),plain(r.code_iris),plain(r.position),plain(r.liaison),link_map.get(r.id_adr,[])])
    dump_gz(args.web/'addresses.json.gz',index)
    detail=[]
    for code in [*iris.code_iris.sort_values().tolist(),'hors-iris']:
        bg=bat[bat.code_iris.isna()] if code=='hors-iris' else bat[bat.code_iris==code]
        rg=road_parts[road_parts.code_iris==code]
        if not len(bg) and not len(rg): continue
        # Hors IRIS : limites calculées sur les bâtiments retenus.
        features=[*web_features(bg,'batiment',['cleabs','nature','usage_1'],0.2),*web_features(rg,'voie',['cleabs','nature','importance','nom'],0.6)]
        file=args.web/f'{code}.geojson.gz'; dump_gz(file,fc(features))
        b=gpd.GeoSeries([*bg.geometry,*rg.geometry],crs=CRS).to_crs(4326).total_bounds.tolist()
        detail.append({'code':code,'bbox':[round(v,5) for v in b],'file':file.name,'size':file.stat().st_size})
    report={'commune':COMMUNE,'prepared_utc':dt.datetime.now(dt.timezone.utc).isoformat(),'source':BASE,'licence':'Licence Ouverte / Etalab 2.0 (IGN, Insee, BAN)','layers':meta,'qa':qa,'web_bytes':sum(f.stat().st_size for f in args.web.glob('*.gz') if f.is_file())}
    dump(args.out/'rapport.json',report)
    dump(args.web/'manifest.json',{'commune':COMMUNE,'bbox':[round(v,6) for v in bbox],'source':BASE,'prepared_utc':report['prepared_utc'],'counts':{k:len(v) for k,v in frames.items()},'details':detail,'quality':qa['liens']})
    print(json.dumps(qa,ensure_ascii=False,indent=2),flush=True)
    print('GeoPackage:',gpkg, gpkg.stat().st_size,'octets; web:',report['web_bytes'],'octets',flush=True)

if __name__=='__main__': main()
