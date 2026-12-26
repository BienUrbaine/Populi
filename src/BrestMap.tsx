import {useEffect,useMemo,useRef,useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import DemoMap from './Map';
import type {Adresse,Data} from './model';
import {type GeoLayer,type GeoManifest,type PublicAddress,type Bbox,geoJson,intersects,filterAddresses,liaisonLabel} from './geo';

const bounds=(b:Bbox)=>L.latLngBounds([b[1],b[0]],[b[3],b[2]]);
const viewBox=(m:L.Map):Bbox=>{const b=m.getBounds();return [b.getWest(),b.getSouth(),b.getEast(),b.getNorth()];};
const esc=(x:unknown)=>String(x??'');
const make=(tag:string,txt:string,cls?:string)=>{const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e;};
const publicAddressPopup=(a:PublicAddress)=>{const el=document.createElement('div');el.append(make('strong',a[2]),make('p','Adresse publique · '+(a[6]??'Position non précisée')),make('p',a[1]??'Clé BAN non renseignée'),make('p','IRIS : '+(a[5]??'non attribué')),make('p',liaisonLabel(a[7])+' · '+a[8].length+' bâtiment(s)'));return el;};

type Props={d:Data;addresses:Adresse[];open:(id:string)=>void};
export default function BrestMap(props:Props){
  const [mode,setMode]=useState<'brest'|'demo'>('brest'),[demoQuery,setDemoQuery]=useState('');
  return <>
    <div className="seg geo-mode"><button className={mode==='brest'?'selected':''} onClick={()=>setMode('brest')}>Brest · référentiel public</button><button className={mode==='demo'?'selected':''} onClick={()=>setMode('demo')}>Secteur fictif</button></div>
    {mode==='brest'?<PublicMap/>:<><p className="muted small">Plan schématique fictif, sans correspondance avec Brest.</p><div className="search"><input aria-label="Rechercher une adresse fictive" placeholder="Rechercher dans le secteur fictif…" value={demoQuery} onChange={e=>setDemoQuery(e.target.value)}/></div><DemoMap {...props} addresses={props.addresses.filter(a=>(a.adresse_source+' '+a.rang_adresse).toLowerCase().includes(demoQuery.toLowerCase()))}/></>}
  </>;
}

function PublicMap(){
  const mapRef=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null),overviewLayer=useRef<L.GeoJSON|null>(null),detailLayer=useRef<L.GeoJSON|null>(null),addressLayer=useRef<L.LayerGroup|null>(null),chosenLayer=useRef<L.LayerGroup|null>(null);
  const [data,setData]=useState<{manifest:GeoManifest;overview:GeoLayer;addresses:PublicAddress[]}|null>(null);
  const [error,setError]=useState(''),[detailError,setDetailError]=useState(''),[loading,setLoading]=useState(false),[query,setQuery]=useState(''),[iris,setIris]=useState(''),[selected,setSelected]=useState<PublicAddress|null>(null),[view,setView]=useState<{bbox:Bbox;zoom:number}|null>(null),[attempt,setAttempt]=useState(0);
  const [showAddresses,setShowAddresses]=useState(true),[showBuildings,setShowBuildings]=useState(true);
  const requestId=useRef(0),addressRenderer=useRef<L.Renderer|null>(null);
  const irisList=useMemo(()=>data?.overview.features.filter(f=>f.properties.kind==='iris').sort((a,b)=>(a.properties.nom_iris??'').localeCompare(b.properties.nom_iris??'','fr'))??[],[data]);
  const result=useMemo(()=>filterAddresses(data?.addresses??[],query,iris),[data,query,iris]);
  const byBuilding=useMemo(()=>{
    const m=new Map<string,PublicAddress[]>();
    for(const a of data?.addresses??[])for(const id of a[8]){const rows=m.get(id)??[];rows.push(a);m.set(id,rows);}
    return m;
  },[data]);

  useEffect(()=>{
    let active=true;setError('');
    Promise.all([geoJson<GeoManifest>('manifest.json'),geoJson<GeoLayer>('overview.geojson.gz'),geoJson<PublicAddress[]>('addresses.json.gz')])
      .then(([manifest,overview,addresses])=>{if(active)setData({manifest,overview,addresses});})
      .catch(e=>{if(active)setError(String(e.message??e));});
    return()=>{active=false;};
  },[attempt]);

  useEffect(()=>{
    if(!data||!mapRef.current)return;
    const m=L.map(mapRef.current,{preferCanvas:true,minZoom:11,maxZoom:20,zoomControl:true,attributionControl:true});
    m.attributionControl.setPrefix(false);
    m.attributionControl.addAttribution('IGN / Insee / BAN · Licence Ouverte 2.0');
    m.fitBounds(bounds(data.manifest.bbox),{padding:[20,20]});m.setMaxBounds(bounds(data.manifest.bbox).pad(0.25));
    L.control.scale({imperial:false}).addTo(m);
    // Dessin par canevas séparés : contours, voirie/bâti puis ponctuels.
    const panes=[['overview',350],['roads',410],['buildings',420],['addresses',450],['chosen',480]] as const;
    for(const [name,z] of panes){m.createPane(name);m.getPane(name)!.style.zIndex=String(z);}
    const renderers=Object.fromEntries(panes.map(([name])=>[name,L.canvas({pane:name,padding:0.1})]));
    map.current=m;addressRenderer.current=renderers.addresses;
    overviewLayer.current=L.geoJSON(data.overview,{pane:'overview',style:f=>f?.properties.kind==='commune'?{renderer:renderers.overview,color:'#202b54',weight:2,fillColor:'#f6f7f4',fillOpacity:1}:{renderer:renderers.overview,color:'#777c9a',weight:1.2,fillColor:'#e9e9f1',fillOpacity:0.20},onEachFeature:(f,l)=>{
      if(f.properties.kind!=='iris')return;
      l.bindTooltip(make('span',esc(f.properties.nom_iris)+' · '+esc(f.properties.code_iris)),{sticky:true});
      l.on('click',()=>{setIris(f.properties.code_iris??'');setSelected(null);});
    }}).addTo(m);
    detailLayer.current=L.geoJSON(undefined,{style:f=>f?.properties.kind==='voie'?{color:'#a5adb4',weight:f.properties.importance==='1'||f.properties.importance==='2'?3:1.5,opacity:1}:{color:'#7d8790',weight:0.6,fillColor:'#bcc6ce',fillOpacity:0.85},onEachFeature:(f,l)=>{
      // Chaque Path est affecté à son pane via le renderer après création (avant ajout à la carte).
      if(l instanceof L.Path){const pane=f.properties.kind==='voie'?'roads':'buildings';l.options.pane=pane;l.options.renderer=renderers[pane];}
      if(f.properties.kind==='voie'){
        l.bindTooltip(make('span',esc(f.properties.nom||f.properties.nature||'Voie')),{sticky:true});
      }else{
        const id=f.properties.cleabs??'';
        l.bindPopup(()=>{const popup=document.createElement('div');
        popup.append(make('strong','Bâtiment public'),make('p',id),make('p',[f.properties.nature,f.properties.usage_1].filter(Boolean).join(' · ')));
        const unique=new Map((byBuilding.get(id)??[]).map(a=>[a[1]??a[0],a]));
        popup.append(make('p',unique.size+' adresse(s) liée(s)'));
        for(const a of [...unique.values()].slice(0,12)){const b=make('button',a[2],'map-link');b.onclick=()=>{setSelected(a);setQuery(a[2]);};popup.append(b);}
        if(unique.size>12)popup.append(make('p','Autres adresses dans le référentiel.'));
        return popup;},{maxWidth:300});
      }
    }}).addTo(m);
    addressLayer.current=L.layerGroup().addTo(m);chosenLayer.current=L.layerGroup().addTo(m);
    const update=()=>setView({bbox:viewBox(m),zoom:m.getZoom()});
    m.on('moveend',update);update();
    const observer=new ResizeObserver(()=>m.invalidateSize());observer.observe(mapRef.current);
    return()=>{requestId.current++;observer.disconnect();m.remove();map.current=null;overviewLayer.current=null;detailLayer.current=null;addressLayer.current=null;chosenLayer.current=null;};
  },[data,byBuilding]);

  useEffect(()=>{
    const m=map.current;if(!m||!data)return;
    overviewLayer.current?.setStyle(f=>f?.properties.kind==='commune'?{color:'#202b54',fillColor:'#f6f7f4'}:{color:f?.properties.code_iris===iris?'#6846ad':'#777c9a',weight:f?.properties.code_iris===iris?2.5:1.1,fillOpacity:f?.properties.code_iris===iris?0.12:0.02});
    if(selected)return;
    if(iris){
      const f=irisList.find(f=>f.properties.code_iris===iris);
      if(f)m.fitBounds(L.geoJSON(f).getBounds(),{padding:[18,18],maxZoom:16});
    }else m.fitBounds(bounds(data.manifest.bbox),{padding:[20,20]});
  },[iris,data,irisList]); // La sélection d'adresse est centrée par l'effet suivant.

  useEffect(()=>{
    if(!selected){chosenLayer.current?.clearLayers();return;}if(!map.current)return;
    map.current.setView([selected[3],selected[4]],18);
    const layer=chosenLayer.current;layer?.clearLayers();
    if(layer){L.circleMarker([selected[3],selected[4]],{pane:'chosen',radius:8,color:'#202b54',weight:3,fillColor:'#f6cb62',fillOpacity:1}).addTo(layer).bindPopup(publicAddressPopup(selected)).openPopup();}
  },[selected]);

  useEffect(()=>{
    const g=detailLayer.current;if(!data||!view||!g)return;
    const id=++requestId.current;
    g.clearLayers();setDetailError('');
    if(view.zoom<15){setLoading(false);return;}
    const files=data.manifest.details.filter(d=>intersects(view.bbox,d.bbox));
    setLoading(true);
    Promise.all(files.map(f=>geoJson<GeoLayer>(f.file)))
      .then(collections=>{
        if(id!==requestId.current)return;
        // Filtre avant création des couches Leaflet ; aucun test spatial complexe dans le navigateur.
        const linked=new Set(selected?.[8]??[]);
        for(const part of collections){const filtered:GeoLayer={...part,features:part.features.filter(f=>f.properties.kind==='voie'||showBuildings)};g.addData(filtered);}
        if(linked.size)g.eachLayer(l=>{if(l instanceof L.Path&&'feature' in l&&linked.has((l.feature as {properties?:{cleabs?:string}}).properties?.cleabs??''))l.setStyle({color:'#6846ad',weight:2.5,fillColor:'#b9a7db',fillOpacity:0.9});});
        // Un libellé par voie visible, limité aux segments assez longs pour rester lisible.
        if(view.zoom>=17&&map.current){
          const m=map.current, names=new Map<string,{line:L.Polyline;length:number}>();
          g.eachLayer(l=>{
            if(!(l instanceof L.Polyline)||!('feature' in l))return;
            const p=(l.feature as {properties?:{kind?:string;nom?:string|null}}).properties;
            if(p?.kind!=='voie'||!p.nom||!l.getBounds().intersects(m.getBounds()))return;
            const b=l.getBounds(), length=m.latLngToContainerPoint(b.getNorthEast()).distanceTo(m.latLngToContainerPoint(b.getSouthWest()));
            if(length<60||length<=(names.get(p.nom)?.length??0))return;
            names.set(p.nom,{line:l,length});
          });
          for(const [name,{line}] of [...names].sort((a,b)=>b[1].length-a[1].length).slice(0,12)){
            line.unbindTooltip().bindTooltip(make('span',name),{permanent:true,direction:'center',className:'geo-road-name',opacity:0.95});
          }
        }
      })
      .catch(e=>{if(id===requestId.current)setDetailError(String(e.message??e));})
      .finally(()=>{if(id===requestId.current)setLoading(false);});
    return()=>{requestId.current++;};
  },[data,view,iris,showBuildings,selected,attempt]);

  useEffect(()=>{
    const g=addressLayer.current;if(!data||!view||!g)return;g.clearLayers();
    if(!showAddresses||view.zoom<17)return;
    const visible=data.addresses.filter(a=>(!iris||a[5]===iris)&&a[4]>=view.bbox[0]&&a[4]<=view.bbox[2]&&a[3]>=view.bbox[1]&&a[3]<=view.bbox[3]);
    const renderer=addressRenderer.current??undefined;
    for(const a of visible){
      const m=L.circleMarker([a[3],a[4]],{renderer,pane:'addresses',radius:3.6,color:'#264b9b',weight:1.2,fillColor:'#fff',fillOpacity:1}).addTo(g);
      // Le clic d'un point ouvre une fiche publique ; aucun ajout au carnet réel.
      m.on('click',()=>setSelected(a));
      const number=a[2].match(/^\d+\s*(?:bis|ter|quater|[a-z](?=\s))?/i)?.[0]?.trim();
      if(view.zoom>=18&&visible.length<=250&&number)m.bindTooltip(make('span',number),{permanent:true,direction:'top',offset:[0,-2],className:'geo-number'});
    }
  },[data,view,iris,showAddresses]);

  function choose(a:PublicAddress){setQuery(a[2]);setSelected(a);}
  function reset(){setSelected(null);chosenLayer.current?.clearLayers();setQuery('');setIris('');if(data)map.current?.fitBounds(bounds(data.manifest.bbox),{padding:[20,20]});}
  return <>
    <p className="muted small">Brest — données géographiques publiques. Aucune adresse de recensement attribuée.</p>
    {error?<div className="error" role="alert">Référentiel non chargé : {error} <button onClick={()=>setAttempt(a=>a+1)}>Réessayer</button></div>:!data?<p role="status">Chargement du référentiel de Brest…</p>:<>
      <div className="geo-controls">
        <div className="geo-search"><label htmlFor="ban-search">Adresse BAN</label><input id="ban-search" placeholder="Ex. rue de Siam" value={query} onChange={e=>{setQuery(e.target.value);setSelected(null);chosenLayer.current?.clearLayers();}} autoComplete="off"/>
          {query.trim()&&!selected&&<div className="geo-results" aria-label="Résultats de recherche">{result.length?result.map(a=><button key={a[0]} onClick={()=>choose(a)}>{a[2]} <small>{a[6]??''}</small></button>):<p>Aucune adresse dans ce filtre.</p>}</div>}
        </div>
        <div className="geo-filter"><label htmlFor="iris-filter">IRIS</label><select id="iris-filter" value={iris} onChange={e=>{setSelected(null);chosenLayer.current?.clearLayers();setIris(e.target.value);}}><option value="">Tous les IRIS</option>{irisList.map(f=><option key={f.properties.code_iris} value={f.properties.code_iris}>{f.properties.nom_iris} · {f.properties.code_iris}</option>)}</select></div>
        <button onClick={reset}>Vue de Brest</button>
      </div>
      <div className="geo-toggles"><label><input type="checkbox" checked={showBuildings} onChange={e=>setShowBuildings(e.target.checked)}/> Bâtiments</label><label><input type="checkbox" checked={showAddresses} onChange={e=>setShowAddresses(e.target.checked)}/> Adresses BAN</label></div>
    </>}
    <div className="map geo-map" ref={mapRef} aria-label="Cartographie publique de Brest" hidden={!data}/>
    {data&&<><div className="geo-caption"><span>{loading?'Chargement des détails…':view&&view.zoom<15?'Zoomez pour afficher la voirie et les bâtiments.':view&&view.zoom<17?'Zoomez pour afficher les points BAN.':'Points BAN : cliquez pour consulter la fiche publique.'}</span><span>{data.manifest.counts.iris} IRIS · {data.manifest.counts.batiments.toLocaleString('fr-FR')} bâtiments</span></div>
      {detailError&&<div className="error" role="alert">Détails non chargés : {detailError} <button onClick={()=>setAttempt(a=>a+1)}>Réessayer</button></div>}
      {selected&&<section className="panel geo-selection"><h3>{selected[2]}</h3><div className="details"><div><span>Identifiant BAN</span><strong>{selected[1]??'Non renseigné'}</strong></div><div><span>IRIS</span><strong>{selected[5]??'Non attribué'}</strong></div><div><span>Position</span><strong>{selected[6]??'Non précisée'}</strong></div><div><span>Liaison bâti</span><strong>{liaisonLabel(selected[7])}</strong></div><div><span>Bâtiments associés</span><strong>{selected[8].length}</strong></div></div><p className="muted small">Aucun état de collecte n'est associé à cette adresse réelle. Les bâtiments liés visibles sont surlignés.</p></section>}
      <p className="muted small">IGN BD TOPO, IRIS…GE, BAN PLUS · extraction du {new Date(data.manifest.prepared_utc).toLocaleDateString('fr-FR')} · sans fond cartographique externe.</p></>}
  </>;
}
