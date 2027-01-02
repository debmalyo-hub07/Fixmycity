import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'

// Serve only a generated test artifact on loopback. Never expose enhanced weights.
const folder='private/smoke/mobilenet_v3_small/'
const bundle=JSON.parse(await readFile(folder+'bundle.json'))
assert.equal(bundle.fixture,true)
assert.equal(bundle.size,64)
const files=new Map()
for(const name of ['ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm']){
  files.set('/'+name,await readFile('node_modules/onnxruntime-web/dist/'+name))
}
files.set('/fixture',await readFile(folder+'baseline.onnx'))
const server=createServer((req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end('<title>Offline test</title>')}
  if(!files.has(req.url)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',req.url.endsWith('.mjs')?'text/javascript':req.url.endsWith('.wasm')?'application/wasm':'application/octet-stream')
  res.end(files.get(req.url))
}).listen(0,'127.0.0.1')
await once(server,'listening')
let browser
try{
  browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:'+server.address().port)
  const values=await page.evaluate(async()=>{
    const ort=await import('/ort.wasm.min.mjs')
    ort.env.wasm.numThreads=1
    const model=await ort.InferenceSession.create('/fixture',{executionProviders:['wasm']})
    const input=new ort.Tensor('float32',new Float32Array(3*64*64),[1,3,64,64])
    const result=await model.run({image:input})
    return Array.from(result.logits.data)
  })
  const reference=JSON.parse(await readFile(folder+'zero.json'))
  assert.equal(values.length,3)
  assert.ok(values.every((v,i)=>Math.abs(v-reference[i])<1e-4))
  console.log('Synthetic browser parity passed')
}finally{await browser?.close();server.close()}
