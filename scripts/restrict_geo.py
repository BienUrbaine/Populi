#!/usr/bin/env python3
"""Extrait les trois IRIS d'intervention du snapshot web public (aucune collecte)."""
from __future__ import annotations
import argparse
from collections import Counter
import gzip
import json
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
CODES = ('290190117', '290190116', '290190119')

def read(path):
    if path.suffix == '.gz':
        with gzip.open(path, 'rt', encoding='utf-8') as f: return json.load(f)
    return json.loads(path.read_text(encoding='utf-8'))

def write(path, obj):
    raw=json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    path.write_bytes(gzip.compress(raw,compresslevel=6,mtime=0) if path.suffix=='.gz' else raw)

def points(coords):
    if isinstance(coords[0],(int,float)): yield coords[:2]
    else:
        for c in coords: yield from points(c)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=ROOT/'data-geo/web-full')
    parser.add_argument('--web',type=Path,default=ROOT/'public/geo')
    args=parser.parse_args()
    src,dst=args.source,args.web
    if src.resolve()==dst.resolve(): raise ValueError('Les répertoires source et destination doivent être distincts.')
    manifest=read(src/'manifest.json')
    overview=read(src/'overview.geojson.gz')
    iris=[f for f in overview['features'] if f['properties'].get('kind')=='iris' and f['properties'].get('code_iris') in CODES]
    if {f['properties']['code_iris'] for f in iris}!=set(CODES): raise ValueError('IRIS source manquant')
    details=[d for d in manifest['details'] if d['code'] in CODES]
    if {d['code'] for d in details}!=set(CODES): raise ValueError('Fichier détaillé manquant')
    buildings=set()
    road_ids=set()
    for detail in details:
        for feature in read(src/detail['file'])['features']:
            p=feature['properties']
            if p['kind']=='batiment': buildings.add(p['cleabs'])
            elif p['kind']=='voie': road_ids.add(p['cleabs'])
    addresses=[]
    dropped=0
    outside_only=0
    for a in read(src/'addresses.json.gz'):
        if a[5] not in CODES: continue
        old=a[8]
        a[8]=[id for id in old if id in buildings]
        dropped+=len(old)-len(a[8])
        if old and not a[8]:
            a[7]='hors_secteur'
            outside_only+=1
        addresses.append(a)
    coords=[p for f in iris for p in points(f['geometry']['coordinates'])]
    bbox=[round(min(p[0] for p in coords),6),round(min(p[1] for p in coords),6),
          round(max(p[0] for p in coords),6),round(max(p[1] for p in coords),6)]
    result={**manifest,'bbox':bbox,'sectors':list(CODES),'details':details,
            'counts':{'iris':len(iris),'batiments':len(buildings),'adresses':len(addresses),'voirie':len(road_ids)},
            'quality':{'retained_address_positions_by_status':dict(Counter(a[7] for a in addresses)),
                       'retained_address_building_links':sum(len(a[8]) for a in addresses),
                       'links_to_outside_buildings_removed':dropped,'addresses_linked_only_outside':outside_only}}
    dst.mkdir(parents=True,exist_ok=True)
    # Seulement les exports générés par ce script; jamais de données de collecte.
    for file in dst.glob('*.geojson.gz'): file.unlink()
    for detail in details: shutil.copyfile(src/detail['file'],dst/detail['file'])
    write(dst/'overview.geojson.gz',{'type':'FeatureCollection','features':iris})
    write(dst/'addresses.json.gz',addresses)
    write(dst/'manifest.json',result)
    print(json.dumps({**result['counts'],**result['quality'],'bbox':bbox},ensure_ascii=False,indent=2))
if __name__=='__main__': main()
