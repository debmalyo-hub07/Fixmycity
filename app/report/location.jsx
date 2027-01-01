import {useEffect,useRef,useState} from 'react'
import {LocateFixed,MapPin} from 'lucide-react'
import 'maplibre-gl/dist/maplibre-gl.css'

const places={'Market square':[88.451,22.6856],'Canal bridge':[88.4547,22.6874],'West garden':[88.4475,22.6834],'Library lane':[88.449,22.6832]}
let registered=false
export default function Location({fields,change}){
  const holder=useRef(),map=useRef(),marker=useRef(),callback=useRef()
  const [hint,setHint]=useState(''),[search,setSearch]=useState('')
  const [coords,setCoords]=useState(fields.pin||['',''])
  const point=([x,y],center=true)=>{
    const pin=[+x.toFixed(6),+y.toFixed(6)]
    setCoords(pin)
    change({pin,confirmed:false})
    marker.current?.setLngLat(pin).addTo(map.current)
    if(center)map.current?.jumpTo({center:pin})
  }
  callback.current=point
  useEffect(()=>{
    let disposed=false
    Promise.all([import('maplibre-gl'),import('pmtiles')]).then(([gl,{Protocol}])=>{
      if(disposed)return
      if(!registered){
        gl.setWorkerUrl(location.origin+'/api/map-worker')
        gl.addProtocol('pmtiles',new Protocol().tile)
        registered=true
      }
      const layer=(name,type,color,width)=>({id:name,type,source:'local','source-layer':'district',
        filter:['==',['get','kind'],name],paint:type==='fill'?{'fill-color':color}:{'line-color':color,'line-width':width}})
      const m=map.current=new gl.Map({container:holder.current,center:fields.pin||places['Market square'],zoom:15.6,
        minZoom:14,maxZoom:19,style:{version:8,sources:{local:{type:'vector',url:'pmtiles://'+location.origin+'/api/district'}},
        layers:[{id:'base',type:'background',paint:{'background-color':'#f7f5e9'}},
          layer('block','fill','#e3e1d5'),layer('park','fill','#99d7ab'),layer('street','line','#fff',6),
          layer('river','line','#7ccbd5',24),layer('avenue','line','#f6c47b',10)]}})
      m.addControl(new gl.NavigationControl({showCompass:false}))
      const pin=marker.current=new gl.Marker({draggable:true,color:'#00584f'})
      if(fields.pin)pin.setLngLat(fields.pin).addTo(m)
      pin.on('dragend',()=>callback.current(pin.getLngLat().toArray(),false))
      m.on('click',e=>callback.current(e.lngLat.toArray(),false))
      m.on('idle',()=>{
        if(m.queryRenderedFeatures({layers:['block']}).length)holder.current.dataset.rendered='yes'
      })
      m.on('error',()=>setHint('Map unavailable. Pick a landmark or enter coordinates.'))
    }).catch(()=>setHint('Use the landmark list or coordinates on this device.'))
    return ()=>{disposed=true;map.current?.remove();map.current=null;marker.current=null}
  },[])
  function locate(){
    if(!navigator.geolocation)return setHint('Location unavailable. Use the map.')
    navigator.geolocation.getCurrentPosition(({coords:c})=>{
      setHint('Accuracy ±'+Math.round(c.accuracy)+' m. Only the fictional test district has streets.')
      if(c.longitude<88.441||c.longitude>88.461||c.latitude<22.676||c.latitude>22.694)
        return setHint('Outside the example district. Choose a fictional pin instead.')
      point([c.longitude,c.latitude])
    },()=>setHint('Location unavailable. Use a test landmark or the map.'),{enableHighAccuracy:true,timeout:8000})
  }
  return <>
    <p>Fictional district · Tap the map or move the pin. Use only sample coordinates.</p>
    <div className="rmap" ref={holder} aria-label="Fictional district map"/>
    <div className="rrow"><button onClick={locate}><LocateFixed/> Use my location</button>
      <input style={{maxWidth:230}} placeholder="Search test landmarks" aria-label="Find a landmark" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    <div className="rrow">{Object.entries(places).filter(([name])=>name.toLowerCase().includes(search.toLowerCase())).map(([name,pin])=>
      <button className="rchip" key={name} onClick={()=>point(pin)}>{name}</button>)}</div>
    {hint&&<p role="status">{hint}</p>}
    <div className="rgrid">{['Longitude','Latitude'].map((label,i)=><label key={label}>{label}<input type="number" step="any" value={coords[i]}
      onChange={e=>{const values=coords.slice();values[i]=e.target.value;setCoords(values);change({pin:null,confirmed:false});marker.current?.remove()}}/></label>)}</div>
    <label>Directions or landmark (optional)<input value={fields.landmark} maxLength={160} onChange={e=>change({landmark:e.target.value})}/></label>
    <button className="rchip" disabled={coords.some((v,i)=>v===''||!Number.isFinite(+v)||Math.abs(+v)>(i?90:180))} onClick={()=>{
      point(coords.map(Number));change({confirmed:true})
    }}><MapPin/>{fields.confirmed?'Location confirmed':'Confirm this location'}</button>
  </>
}
