import {createHash, randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {readFile,writeFile,unlink} from 'node:fs/promises'
import {fileTypeFromBuffer} from 'file-type'
import sharp from 'sharp'
import {z} from 'zod'

export class Problem extends Error {}
export function check(condition,message){
  if(!condition)throw new Problem(message)
}
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
export const maxPhoto=10*1024*1024
export function vault(directory){
  const path=ref=>join(directory,z.uuid().parse(ref))
  return {
    async write(bytes){
      const ref=randomUUID()
      await writeFile(path(ref),bytes,{flag:'wx',mode:0o600})
      return {ref,hash:hash(bytes),size:bytes.length}
    },
    async read(file){
      const bytes=await readFile(path(file.ref))
      check(hash(bytes)===file.hash,'Evidence changed. Remove and replace this attachment.')
      return bytes
    },
    async remove(file){if(file.ref)await unlink(path(file.ref)).catch(e=>{if(e.code!=='ENOENT')throw e})}
  }
}

// Local test cards. Only these exact bytes have synthetic safety decisions.
// No caller-supplied flag, EXIF field, MIME type or filename can clear an upload.
const cards={
  drain:['Blocked drains','#067068','M75 100H245V168H75Z M95 110V158 M125 110V158 M155 110V158 M185 110V158 M215 110V158'],
  road:['Potholes','#30485c','M58 122L111 96 181 108 227 97 268 139 199 169 117 167Z'],
  unrelated:['Unrelated','#92561e','M110 93H207V163H110Z M135 93V77H180V93'],
  blocked:['Safety block','#993c50','M124 85L196 157 M196 85L124 157'],
  pending:['Safety outage','#755b89','M116 83H204L116 165H204Z']
}
let library
export function examples(){
  return library??=Promise.all(Object.entries(cards).map(async([key,[label,color,d]])=>{
    const svg='<svg width="320" height="220" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="220" fill="'+color+'"/><path d="'+d+'" stroke="#fff" stroke-width="8" fill="none"/><path d="M24 30H80 M24 45H50" stroke="#ffd589" stroke-width="6"/></svg>'
    const bytes=await sharp(Buffer.from(svg)).png().toBuffer()
    return {key,label,bytes,hash:hash(bytes)}
  }))
}

export async function inspect(bytes,origin){
  check(bytes.length>0&&bytes.length<=maxPhoto,'Choose a photograph up to 10 MB.')
  const type=await fileTypeFromBuffer(bytes).catch(()=>null)
  check(['jpeg','png','webp'].includes(type?.ext==='jpg'?'jpeg':type?.ext),'Choose a JPEG, PNG or WebP image.')
  const image=sharp(bytes,{limitInputPixels:24000000,failOn:'warning'})
  const meta=await image.metadata().catch(()=>null)
  check(meta&&!(meta.pages>1)&&meta.width>=160&&meta.height>=160,'Use a still photo at least 160 pixels across and under 24 megapixels.')
  const normalized=await image.rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true})
    .flatten({background:'#fff'}).webp({quality:84}).toBuffer().catch(()=>null)
  check(normalized,'This image is damaged. Try a different file.')
  const sample=(await examples()).find(s=>s.hash===hash(bytes))
  const id=randomUUID()
  if(sample?.key==='blocked')return {id,origin,state:'blocked'}
  if(!sample||sample.key==='pending')return {id,origin,state:'pending'}
  const pixels=await sharp(normalized).resize(64,64).greyscale().raw().toBuffer()
  // Variance of the discrete Laplacian, for advisory sharpness only.
  let sum=0,squares=0
  for(let y=1;y<63;y++)for(let x=1;x<63;x++){
    const i=y*64+x,v=pixels[i-1]+pixels[i+1]+pixels[i-64]+pixels[i+64]-4*pixels[i]
    sum+=v
    squares+=v*v
  }
  const n=62**2
  const light=pixels.reduce((a,b)=>a+b)/pixels.length
  const quality=light<25?'Too dark':light>235?'Very bright':squares/n-(sum/n)**2<60?'May be blurry':''
  return {id,origin,state:'clear',sample:sample.key,quality,bytes:normalized}
}

// Canonical browser-generated mono PCM. Disallow extra chunks, metadata and trailing payloads.
export function voice(bytes){
  check(bytes.length>44&&bytes.length<=44+60*32000&&bytes.length%2===0&&
    bytes.toString('ascii',0,4)==='RIFF'&&bytes.readUInt32LE(4)===bytes.length-8&&
    bytes.toString('ascii',8,16)==='WAVEfmt '&&bytes.readUInt32LE(16)===16&&
    bytes.readUInt16LE(20)===1&&bytes.readUInt16LE(22)===1&&bytes.readUInt32LE(24)===16000&&
    bytes.readUInt32LE(28)===32000&&bytes.readUInt16LE(32)===2&&bytes.readUInt16LE(34)===16&&
    bytes.toString('ascii',36,40)==='data'&&bytes.readUInt32LE(40)===bytes.length-44,
    'Record up to 60 seconds of mono audio.')
  return {id:randomUUID(),state:'clear',origin:'voice',bytes}
}
