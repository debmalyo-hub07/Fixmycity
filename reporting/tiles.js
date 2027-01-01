import {fromGeojsonVt} from '@maplibre/vt-pbf'
import {zxyToTileId} from 'pmtiles'

// A single synthetic MVT tile in a PMTiles v3 archive. No external tile calls.
function varint(n){
  const bytes=[]
  while(n>=128){bytes.push(128+n%128);n=Math.floor(n/128)}
  return [...bytes,n]
}
export function archive(){
  const features=[]
  function path(kind,type,points){features.push({type,tags:{kind},geometry:[points]})}
  for(let i=0;i<4096;i+=320)for(let j=0;j<4096;j+=320){
    const x=i+45,y=j+45
    const park=(i===1920&&j===1600)||(i===1280&&j===2240)
    path(park?'park':'block',3,[[x,y],[x+225,y],[x+225,y+225],[x,y+225],[x,y]])
  }
  for(let i=0;i<4096;i+=320){
    path('street',2,[[i,0],[i,4096]])
    path('street',2,[[0,i],[4096,i]])
  }
  path('river',2,[[0,600],[1200,900],[1850,1120],[2600,1320],[3240,1690],[4096,1760]])
  path('avenue',2,[[0,3400],[1600,2400],[2400,1800],[4096,300]])
  path('avenue',2,[[0,1920],[4096,1920]])
  const tile=fromGeojsonVt({district:{features}},{version:2})
  const dir=Buffer.from([1,...varint(zxyToTileId(14,12217,7131)),1,...varint(tile.length),1])
  const meta=Buffer.from(JSON.stringify({vector_layers:[{id:'district',fields:{kind:'String'}}]}))
  const header=Buffer.alloc(127)
  header.write('PMTiles')
  header[7]=3
  const start=127+dir.length
  ;[127,dir.length,start,meta.length,start+meta.length,0,start+meta.length,tile.length,1,1,1]
    .forEach((n,i)=>header.writeBigUInt64LE(BigInt(n),8+i*8))
  header.set([1,1,1,1,14,14],96)
  ;[88.44,22.6749,88.4619,22.695].forEach((n,i)=>header.writeInt32LE(Math.round(n*1e7),102+i*4))
  header[118]=15
  header.writeInt32LE(884510000,119)
  header.writeInt32LE(226850000,123)
  return Buffer.concat([header,dir,meta,tile])
}
