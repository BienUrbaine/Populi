import {useEffect,useMemo,useRef,useState} from 'react';
import L from 'leaflet';
import '@tomickigrzegorz/leaflet-rotate';
import 'leaflet/dist/leaflet.css';
import {LocateFixed,Maximize2,Minimize2,Compass} from 'lucide-react';
import {type GeoLayer,type GeoManifest,type PublicAddress,type Bbox,geoJson,filterAddresses,liaisonLabel} from './geo';
import type {Adresse,Data} from './model';
import {assignedBuildings,buildingState,buildingStyles,maskRings,validView} from './mapLogic';

const bounds=(b:Bbox)=>L.latLngBounds([b[1],b[0]],[b[3],b[2]]);
const viewBox=(m:L.Map):Bbox=>{const b=m.getBounds();return [b.getWest(),b.getSouth(),b.getEast(),b.getNorth()];};
const esc=(x:unknown)=>String(x??'');
const make=(tag:string,txt:string,cls?:string)=>{const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e;};
const publicAddressPopup=(a:PublicAddress)=>{const el=document.createElement('div');el.append(make('strong',a[2]),make('p','Adresse publique · '+(a[6]??'Position non précisée')),make('p',a[1]??'Clé BAN non renseignée'),make('p','IRIS : '+(a[5]??'non attribué')),make('p',liaisonLabel(a[7])+' · '+a[8].length+' bâtiment(s)'));return el;};
const VIEW_KEY='populi-map-view-v1';
type Base='osm'|'ortho';
type MapData={manifest:GeoManifest;overview:GeoLayer;addresses:PublicAddress[];details:GeoLayer};
type MapView={bbox:Bbox;zoom:number};
const defaultStyle={color:'#45454e',weight:1.15,fillColor:'#d1d1d4',fillOpacity:0.18};
const highlight={color:'#6846ad',weight:3,fillColor:'#b9a7db',fillOpacity:0.5};

export default function BrestMap({collection,openAddress}:{collection:Data;openAddress:(a:Adresse)=>void}){
  const mapRef=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null),overviewLayer=useRef<L.GeoJSON|null>(null),buildingLayer=useRef<L.GeoJSON|null>(null),roadLayer=useRef<L.GeoJSON|null>(null),addressLayer=useRef<L.LayerGroup|null>(null),chosenLayer=useRef<L.LayerGroup|null>(null),gpsLayer=useRef<L.LayerGroup|null>(null),labelsLayer=useRef<L.LayerGroup|null>(null);
  const baseLayers=useRef<Record<Base,L.TileLayer>|null>(null),maskLayer=useRef<L.Polygon|null>(null),addressRenderer=useRef<L.Renderer|null>(null);
  const [data,setData]=useState<MapData|null>(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
  const [query,setQuery]=useState(''),[iris,setIris]=useState(''),[selected,setSelected]=useState<PublicAddress|null>(null),[view,setView]=useState<MapView|null>(null);
  const [showAddresses,setShowAddresses]=useState(false),[showBuildings,setShowBuildings]=useState(true),[showMask,setShowMask]=useState(true),[base,setBase]=useState<Base>('osm'),[baseFailed,setBaseFailed]=useState(false),[expanded,setExpanded]=useState(false);
  const [locating,setLocating]=useState(false),[locationMessage,setLocationMessage]=useState(''),[heading,setHeading]=useState(false),[headingMessage,setHeadingMessage]=useState('');
  const watch=useRef<number|null>(null),headingRef=useRef(false),gpsHeading=useRef<number|null>(null),lastCompass=useRef(0),mounted=useRef(true);
  const irisList=useMemo(()=>data?.overview.features.filter(f=>f.properties.kind==='iris').sort((a,b)=>(a.properties.nom_iris??'').localeCompare(b.properties.nom_iris??'','fr'))??[],[data]);
  const result=useMemo(()=>filterAddresses(data?.addresses??[],query,iris),[data,query,iris]);
  const byBuilding=useMemo(()=>{
    const m=new Map<string,PublicAddress[]>();
    for(const a of data?.addresses??[])for(const id of a[8]){const rows=m.get(id)??[];rows.push(a);m.set(id,rows);}
    return m;
  },[data]);
  const assigned=useMemo(()=>assignedBuildings(collection,data?.addresses??[],new Set(data?.details.features.filter(f=>f.properties.kind==='batiment').map(f=>f.properties.cleabs??'')??[])),[collection,data]);
  const activeRefs=useRef({collection,assigned,selected,openAddress,base});activeRefs.current={collection,assigned,selected,openAddress,base};
  const styleBuilding=(id:string):L.PathOptions=>{
    const {collection,assigned,selected,base}=activeRefs.current;
    if(selected?.[8].includes(id))return highlight;
    const state=buildingState(assigned.get(id)??[],collection);
    if(state==='neutral')return base==='ortho'?{...defaultStyle,color:'#fff',weight:1.5,fillOpacity:0.08}:defaultStyle;
    return {color:'#303c58',weight:1.8,fillColor:buildingStyles[state].fill,fillOpacity:.78};
  };
  useEffect(()=>{
    let active=true;setError('');
    Promise.all([geoJson<GeoManifest>('manifest.json'),geoJson<GeoLayer>('overview.geojson.gz'),geoJson<PublicAddress[]>('addresses.json.gz')])
      .then(async([manifest,overview,addresses])=>{
        const parts=await Promise.all(manifest.details.map(d=>geoJson<GeoLayer>(d.file)));
        if(active)setData({manifest,overview,addresses,details:{type:'FeatureCollection',features:parts.flatMap(p=>p.features)}});
      }).catch(e=>{if(active)setError(String(e.message??e));});
    return()=>{active=false;};
  },[attempt]);

  useEffect(()=>{
    if(!data||!mapRef.current)return;
    const m=L.map(mapRef.current,{preferCanvas:false,minZoom:14,maxZoom:20,zoomSnap:.5,zoomControl:true,attributionControl:true,rotate:true,bearing:0,touchRotate:false,shiftKeyRotate:false,dragRotate:false,rotateControl:false});
    m.attributionControl.setPrefix(false);
    m.attributionControl.addAttribution('IGN / Insee / BAN · Licence Ouverte 2.0');
    const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{className:'osm-monochrome',maxNativeZoom:19,maxZoom:20,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',noWrap:true,keepBuffer:1});
    const ortho=L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',{maxNativeZoom:19,maxZoom:20,attribution:'&copy; IGN · BD ORTHO / Géoplateforme',noWrap:true,keepBuffer:1});
    baseLayers.current={osm,ortho};setBaseFailed(false);
    for(const [key,layer] of Object.entries(baseLayers.current)){
      layer.on('tileerror',()=>{if(activeRefs.current.base===key)setBaseFailed(true);});
      layer.on('tileload',()=>{if(activeRefs.current.base===key)setBaseFailed(false);});
    }
    baseLayers.current[activeRefs.current.base].addTo(m);
    let restored=false;
    try{const saved=JSON.parse(localStorage.getItem(VIEW_KEY)??'null');if(validView(saved,data.manifest.bbox)){m.setView([saved.lat,saved.lon],saved.zoom);restored=true;}}catch{}
    if(!restored)m.fitBounds(bounds(data.manifest.bbox),{padding:[20,20]});
    m.setMaxBounds(bounds(data.manifest.bbox).pad(.4));L.control.scale({imperial:false}).addTo(m);
    const panes=[['mask',330],['overview',350],['roads',410],['buildings',420],['addresses',450],['chosen',480],['gps',490],['irislabels',510]] as const;
    for(const [name,z] of panes){m.createPane(name,(name==='irislabels'?m.getPane('markerPane'):m.getPane('overlayPane'))?.parentElement??undefined);const p=m.getPane(name)!;p.style.zIndex=String(z);if(name==='mask'||name==='irislabels'||name==='gps')p.style.pointerEvents='none';}
    const renderers=Object.fromEntries(panes.map(([name])=>[name,L.svg({pane:name,padding:.5})]));
    map.current=m;addressRenderer.current=renderers.addresses;
    maskLayer.current=L.polygon(maskRings(data.overview),{pane:'mask',renderer:renderers.mask,stroke:false,fillColor:'#fff',fillOpacity:.65,fillRule:'evenodd',interactive:false}).addTo(m);
    labelsLayer.current=L.layerGroup().addTo(m);
    overviewLayer.current=L.geoJSON(data.overview,{pane:'overview',style:()=>({renderer:renderers.overview,color:'#3b335b',weight:2,fillColor:'#c9c1d9',fillOpacity:.015}),onEachFeature:(f,l)=>{
      if(f.properties.kind!=='iris')return;
      if(l instanceof L.Polygon){
        const label=make('span',esc(f.properties.nom_iris).replace('Recouvrance-','Recouvrance\n'),'iris-label');
        L.marker(l.getBounds().getCenter(),{pane:'irislabels',icon:L.divIcon({html:label,className:'iris-label-anchor',iconSize:[110,34],iconAnchor:[55,17]}),interactive:false,keyboard:false}).addTo(labelsLayer.current!);
      }
      l.on('click',()=>selectIris(f.properties.code_iris??'',m,data));
    }}).addTo(m);
    roadLayer.current=L.geoJSON({...data.details,features:data.details.features.filter(f=>f.properties.kind==='voie')} as GeoLayer,{pane:'roads',style:f=>({renderer:renderers.roads,color:'#b8b8b8',weight:f?.properties.importance==='1'||f?.properties.importance==='2'?2:1,opacity:.85}),onEachFeature:(f,l)=>l.bindTooltip(make('span',esc(f.properties.nom||f.properties.nature||'Voie')),{sticky:true})});
    buildingLayer.current=L.geoJSON({...data.details,features:data.details.features.filter(f=>f.properties.kind==='batiment')} as GeoLayer,{pane:'buildings',style:f=>({renderer:renderers.buildings,...styleBuilding(f?.properties.cleabs??'')}),onEachFeature:(f,l)=>{
      const id=f.properties.cleabs??'';
      if(l instanceof L.Path){
        l.on('popupopen',()=>l.setStyle(highlight));l.on('popupclose',()=>l.setStyle(styleBuilding(id)));
      }
      l.bindPopup(()=>{
        const popup=document.createElement('div');
        const {assigned,collection,openAddress}=activeRefs.current;
        const assignedRows=assigned.get(id)??[];
        popup.append(make('strong','Bâtiment'),make('p',[f.properties.nature,f.properties.usage_1].filter(Boolean).join(' · ')));
        if(assignedRows.length){
          popup.append(make('p',buildingStyles[buildingState(assignedRows,collection)].label));
          for(const a of assignedRows){const b=make('button',a.adresse_source+' — ouvrir le carnet','map-link');b.onclick=()=>openAddress(a);popup.append(b);}
        }
        const unique=new Map((byBuilding.get(id)??[]).map(a=>[a[1]??a[0],a]));
        popup.append(make('p',unique.size+' adresse(s) publique(s) liée(s)'));
        for(const a of unique.values()){const b=make('button',a[2],'map-link');b.onclick=()=>choose(a);popup.append(b);}
        return popup;
      },{maxWidth:300,maxHeight:240});
    }}).addTo(m);
    addressLayer.current=L.layerGroup().addTo(m);chosenLayer.current=L.layerGroup().addTo(m);gpsLayer.current=L.layerGroup().addTo(m);
    const update=()=>{
      setView({bbox:viewBox(m),zoom:m.getZoom()});
      if(m.getZoom()<=16){if(labelsLayer.current&&!m.hasLayer(labelsLayer.current))labelsLayer.current.addTo(m);}
      else labelsLayer.current?.remove();
      const p=m.getCenter();try{localStorage.setItem(VIEW_KEY,JSON.stringify({lat:p.lat,lon:p.lng,zoom:m.getZoom()}));}catch{}
    };
    m.on('moveend rotateend',update);update();
    const observer=new ResizeObserver(()=>m.invalidateSize({pan:false}));observer.observe(mapRef.current);
    return()=>{observer.disconnect();m.stopHeadingUp();m.remove();map.current=null;overviewLayer.current=null;buildingLayer.current=null;roadLayer.current=null;addressLayer.current=null;chosenLayer.current=null;gpsLayer.current=null;labelsLayer.current=null;baseLayers.current=null;maskLayer.current=null;};
  },[data,byBuilding]);

  useEffect(()=>{const m=map.current,layers=baseLayers.current;if(!m||!layers)return;setBaseFailed(false);for(const [key,l] of Object.entries(layers)){if(key===base){if(!m.hasLayer(l))l.addTo(m);}else l.remove();}},[base,data]);
  useEffect(()=>{const m=map.current,l=maskLayer.current;if(!m||!l)return;if(showMask){if(!m.hasLayer(l))l.addTo(m);}else l.remove();},[showMask,data]);
  useEffect(()=>{const m=map.current,l=buildingLayer.current;if(!m||!l)return;if(showBuildings){if(!m.hasLayer(l))l.addTo(m);}else l.remove();l.setStyle(f=>styleBuilding(f?.properties.cleabs??''));},[showBuildings,assigned,collection,selected,base,data]);
  useEffect(()=>{const m=map.current,l=roadLayer.current;if(!m||!l)return;if(baseFailed){if(!m.hasLayer(l))l.addTo(m);}else l.remove();},[baseFailed,data]);
  useEffect(()=>{overviewLayer.current?.setStyle(f=>({color:f?.properties.code_iris===iris?'#56339b':'#3b335b',weight:f?.properties.code_iris===iris?3:2,fillColor:'#c9c1d9',fillOpacity:f?.properties.code_iris===iris ? .08 : .015}));},[iris,data]);
  useEffect(()=>{
    chosenLayer.current?.clearLayers();
    if(!selected||!map.current)return;
    map.current.setView([selected[3],selected[4]],18);
    if(chosenLayer.current)L.circleMarker([selected[3],selected[4]],{pane:'chosen',radius:7,color:'#202b54',weight:2.5,fillColor:'#f6cb62',fillOpacity:1}).addTo(chosenLayer.current).bindPopup(publicAddressPopup(selected)).openPopup();
  },[selected,data]);
  useEffect(()=>{
    const g=addressLayer.current;if(!data||!view||!g)return;g.clearLayers();
    if(!showAddresses||view.zoom<17)return;
    const visible=data.addresses.filter(a=>(!iris||a[5]===iris)&&a[4]>=view.bbox[0]&&a[4]<=view.bbox[2]&&a[3]>=view.bbox[1]&&a[3]<=view.bbox[3]);
    for(const a of visible){
      const marker=L.circleMarker([a[3],a[4]],{renderer:addressRenderer.current??undefined,pane:'addresses',radius:3.6,color:'#264b9b',weight:1.2,fillColor:'#fff',fillOpacity:1}).addTo(g);
      marker.on('click',()=>choose(a));
      const number=a[2].match(/^\d+\s*(?:bis|ter|quater|[a-z](?=\s))?/i)?.[0]?.trim();
      if(view.zoom>=18&&visible.length<=250&&number)marker.bindTooltip(make('span',number),{permanent:true,direction:'top',offset:[0,-2],className:'geo-number'});
    }
  },[data,view,iris,showAddresses]);

  useEffect(()=>{if(!expanded)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false);};window.addEventListener('keydown',key);return()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',key);};},[expanded]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(watch.current!==null)navigator.geolocation?.clearWatch(watch.current);watch.current=null;};},[]);
  const renderFix=(fix:GeolocationPosition,first:boolean)=>{
    if(!map.current||!data||!gpsLayer.current)return;
    const {latitude:lat,longitude:lon,accuracy}=fix.coords;const point=L.latLng(lat,lon);
    gpsLayer.current.clearLayers();
    if(!bounds(data.manifest.bbox).pad(.4).contains(point)){setLocationMessage('Position en dehors des secteurs affichés.');return;}
    L.circle(point,{pane:'gps',radius:Math.min(accuracy,1000),color:'#264b9b',weight:1,fillOpacity:.1,interactive:false}).addTo(gpsLayer.current);
    L.circleMarker(point,{pane:'gps',radius:7,color:'#fff',weight:2,fillColor:'#264b9b',fillOpacity:1,interactive:false}).addTo(gpsLayer.current);
    setLocationMessage('Position GPS · précision '+Math.round(accuracy)+' m');
    if(first)map.current.setView(point,18);
  };
  function locate(){
    if(watch.current!==null){navigator.geolocation.clearWatch(watch.current);watch.current=null;setLocating(false);gpsLayer.current?.clearLayers();gpsHeading.current=null;setLocationMessage('');return;}
    if(!navigator.geolocation){setLocationMessage('Géolocalisation indisponible sur cet appareil.');return;}
    setLocating(true);setLocationMessage('Recherche de la position…');let first=true;
    watch.current=navigator.geolocation.watchPosition(fix=>{
      if(!mounted.current)return;gpsHeading.current=fix.coords.heading;
      renderFix(fix,first);first=false;
      if(headingRef.current&&typeof fix.coords.heading==='number'&&Number.isFinite(fix.coords.heading)&&Date.now()-lastCompass.current>3000){
        map.current?.setHeading(fix.coords.heading);setHeadingMessage('');
      }
    },err=>{
      if(!mounted.current)return;
      if(watch.current!==null)navigator.geolocation.clearWatch(watch.current);
      watch.current=null;setLocating(false);setLocationMessage(err.code===1?'Autorisation de localisation refusée.':'Position indisponible. Réessayer.');
    },{enableHighAccuracy:true,maximumAge:10000,timeout:15000});
  }
  useEffect(()=>{if(!heading)return;const event=(e:DeviceOrientationEvent)=>{
    const webkit=(e as DeviceOrientationEvent&{webkitCompassHeading?:number}).webkitCompassHeading;
    const direction=typeof webkit==='number'?webkit:e.absolute&&typeof e.alpha==='number'?(360-e.alpha)%360:null;
    if(direction===null||!Number.isFinite(direction))return;
    lastCompass.current=Date.now();map.current?.setHeading((direction+(screen.orientation?.angle??0)+360)%360);setHeadingMessage('');
  };window.addEventListener('deviceorientationabsolute',event as EventListener);window.addEventListener('deviceorientation',event);return()=>{window.removeEventListener('deviceorientationabsolute',event as EventListener);window.removeEventListener('deviceorientation',event);};},[heading]);
  async function toggleHeading(){
    if(heading){headingRef.current=false;setHeading(false);map.current?.setHeading(null).setBearing(0);setHeadingMessage('');return;}
    try{
      const O=window.DeviceOrientationEvent as (typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>})|undefined;
      if(O?.requestPermission&&await O.requestPermission()!=='granted'){setHeadingMessage('Boussole refusée. Le GPS peut fournir un cap en déplacement.');}
    }catch{setHeadingMessage('Boussole indisponible.');}
    if(!mounted.current)return;
    headingRef.current=true;setHeading(true);setHeadingMessage('En attente d’un cap GPS ou d’une boussole compatible.');
    if(typeof gpsHeading.current==='number'&&Number.isFinite(gpsHeading.current)){map.current?.setHeading(gpsHeading.current);setHeadingMessage('');}
  }
  function choose(a:PublicAddress){setQuery(a[2]);setSelected(a);}
  function selectIris(code:string,m=map.current,d=data){setIris(code);setSelected(null);setQuery('');if(!m||!d)return;m.closePopup();const f=d.overview.features.find(f=>f.properties.code_iris===code);if(f)m.fitBounds(L.geoJSON(f).getBounds(),{padding:[18,18],maxZoom:16});else m.fitBounds(bounds(d.manifest.bbox),{padding:[20,20]});}
  function reset(){selectIris('');headingRef.current=false;setHeading(false);setHeadingMessage('');map.current?.setHeading(null).setBearing(0);}
  return <>
    {error?<div className="error" role="alert">Référentiel non chargé : {error} <button onClick={()=>setAttempt(a=>a+1)}>Réessayer</button></div>:!data?<p role="status">Chargement des trois IRIS…</p>:null}
    <section className={'geo-workspace'+(expanded?' geo-expanded':'')} aria-label="Carte interactive">
      {data&&<>
        <div className="geo-controls">
          <div className="geo-search"><label htmlFor="ban-search">Adresse BAN</label><input id="ban-search" placeholder="Rechercher une adresse" value={query} onChange={e=>{setQuery(e.target.value);setSelected(null);}} autoComplete="off"/>
            {query.trim()&&!selected&&<div className="geo-results" aria-label="Résultats de recherche">{result.length?result.map(a=><button key={a[0]} onClick={()=>choose(a)}>{a[2]} <small>{a[6]??''}</small></button>):<p>Aucune adresse dans ce filtre.</p>}</div>}
          </div>
          <div className="geo-filter"><label htmlFor="iris-filter">IRIS</label><select id="iris-filter" value={iris} onChange={e=>selectIris(e.target.value)}><option value="">Les trois IRIS</option>{irisList.map(f=><option key={f.properties.code_iris} value={f.properties.code_iris}>{f.properties.nom_iris}</option>)}</select></div>
          <button onClick={reset}>Vue des secteurs</button>
        </div>
        <div className="geo-toolbar">
          <div className="geo-toggles"><label><input type="checkbox" checked={showBuildings} onChange={e=>setShowBuildings(e.target.checked)}/> Bâtiments</label><label><input type="checkbox" checked={showAddresses} onChange={e=>setShowAddresses(e.target.checked)}/> Adresses BAN</label><label><input type="checkbox" checked={showMask} onChange={e=>setShowMask(e.target.checked)}/> Masque</label></div>
          <div className="geo-tools">
            <label className="geo-base"><select aria-label="Fond de carte" value={base} onChange={e=>setBase(e.target.value as Base)}><option value="osm">Plan OSM</option><option value="ortho">Orthophoto IGN</option></select></label>
            <button type="button" aria-label={locating?'Arrêter la localisation':'Me localiser'} title={locating?'Arrêter la localisation':'Me localiser'} aria-pressed={locating} onClick={locate}><LocateFixed size={19}/></button>
            <button type="button" aria-label={heading?'Revenir au nord':'Orienter selon le cap'} title={heading?'Revenir au nord':'Orienter selon le cap'} aria-pressed={heading} onClick={toggleHeading}><Compass size={19}/></button>
            <button type="button" aria-label={expanded?'Quitter le plein écran':'Plein écran'} title={expanded?'Quitter le plein écran':'Plein écran'} onClick={()=>setExpanded(x=>!x)}>{expanded?<Minimize2 size={19}/>:<Maximize2 size={19}/>}</button>
          </div>
        </div>
        {(locationMessage||headingMessage)&&<p className="geo-notice" role="status">{[locationMessage,headingMessage].filter(Boolean).join(' · ')}</p>}
      </>}
      <div className="map geo-map" ref={mapRef} aria-label="Cartographie des trois IRIS de Brest" hidden={!data}/>
      {data&&<div className="geo-caption"><span>{baseFailed?'Fond réseau indisponible : voirie et bâti locaux.':showAddresses&&view&&view.zoom<17?'Zoomer pour afficher les points BAN.':'Sélectionner un bâtiment pour consulter ses adresses.'}</span><span>{data.manifest.counts.iris} IRIS · {data.manifest.counts.batiments.toLocaleString('fr-FR')} bâtiments</span></div>}
      {assigned.size>0&&<div className="geo-legend">{Object.entries(buildingStyles).map(([k,s])=><span key={k}><i style={{background:s.fill}}/>{s.label}</span>)}</div>}
    </section>
    {data&&<>
      {collection.adresses.length>0&&assigned.size===0&&<p className="muted small">Aucune liaison confirmée entre les adresses de collecte et le bâti.</p>}
      {selected&&<section className="panel geo-selection"><h3>{selected[2]}</h3><div className="details"><div><span>Identifiant BAN</span><strong>{selected[1]??'Non renseigné'}</strong></div><div><span>IRIS</span><strong>{selected[5]??'Non attribué'}</strong></div><div><span>Position</span><strong>{selected[6]??'Non précisée'}</strong></div><div><span>Liaison bâti</span><strong>{liaisonLabel(selected[7])}</strong></div><div><span>Bâtiments associés</span><strong>{selected[8].length}</strong></div></div><p className="muted small">Les bâtiments liés sont surlignés. Une adresse publique n'est pas une attribution de collecte.</p></section>}
      <p className="muted small">IGN BD TOPO, IRIS…GE, BAN PLUS · extraction du {new Date(data.manifest.prepared_utc).toLocaleDateString('fr-FR')} · {collection.adresses.length===0?'En attente des adresses de collecte.':''}</p>
    </>}
  </>;
}
