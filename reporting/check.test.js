import test from 'node:test'
import assert from 'node:assert/strict'
import {PMTiles} from 'pmtiles'
import {archive} from './tiles.js'
import {examples,inspect,voice,vault} from './evidence.js'
import {pause,fields} from './service.js'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

test('synthetic PMTiles contains the local district',async()=>{
  const bytes=archive()
  const source=new PMTiles({getKey:()=> 'district',getBytes:async(a,n)=>({data:Uint8Array.from(bytes.subarray(a,a+n)).buffer})})
  assert.equal((await source.getHeader()).maxZoom,14)
  assert.ok((await source.getZxy(14,12217,7131)).data.byteLength>0)
})
test('fixture-only safety, corrupted bytes, invalid voice and changed evidence',async t=>{
  const samples=await examples()
  const results=await Promise.all(samples.map(s=>inspect(s.bytes,'firsthand')))
  assert.deepEqual(results.map(x=>x.state),['clear','clear','clear','blocked','pending'])
  assert.ok(!results[3].bytes&&!results[4].bytes)
  await assert.rejects(inspect(Buffer.from('bad'),'firsthand'))
  await assert.rejects(inspect(samples[0].bytes.subarray(0,70),'firsthand'))
  assert.throws(()=>voice(Buffer.alloc(100)))
  const path=await mkdtemp(join(tmpdir(),'fmc-'))
  t.after(()=>rm(path,{recursive:true,force:true}))
  const store=vault(path)
  const info=await store.write(results[0].bytes)
  assert.ok((await store.read(info)).equals(results[0].bytes))
  await writeFile(join(path,info.ref),'changed')
  await assert.rejects(store.read(info),/changed/)
})
test('cooldowns, expiry, appeal reversal and invalid location',()=>{
  const logged=new Date()
  const rows=Array.from({length:4},()=>({logged}))
  for(const [n,m] of [[2,15],[3,60],[4,1440]])assert.equal(+pause(rows.slice(0,n)),+logged+m*60000)
  assert.equal(pause([{logged},{logged,reversed:true}]),null)
  assert.equal(pause([{logged},{logged:new Date(0)}]),null)
  assert.throws(()=>fields.shape.pin.parse([181,10]))
})
