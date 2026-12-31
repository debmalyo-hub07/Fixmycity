import test from 'node:test'
import assert from 'node:assert/strict'
import {Trial,zone} from './intake.js'

const clear=async ()=>'clear'
const pin=[1,.5]
function setup(options={}) {
  const t=new Trial({screen:clear,...options})
  const id=t.draft('a')
  const grant=()=>t.grant('a',id,t.challenge('a'))
  const add=(n,source)=>t.upload('a',id,grant(),n,source)
  return {t,id,grant,add,submit:()=>t.submit('a',id,pin)}
}

test('one receipt under concurrent submission, stale delivery and refresh',async ()=>{
  const {t,id,add,submit}=setup()
  add(1)
  const [a,b]=await Promise.all([submit(),submit()])
  assert.match(a.receipt,/^SAMPLE-/)
  assert.deepEqual(a,b)
  assert.deepEqual(await submit(),a)
  assert.equal(a.zone,'review')
  assert.equal(a.training,false)
  assert.equal(t.pending,1)
  assert.equal(t.deliver(a.receipt,'timeout'),false)
  assert.equal(t.status('a',id).category,'pending')
  assert.equal(t.deliver(a.receipt,'classified'),true)
  assert.equal(t.deliver(a.receipt,'classified'),false)
  assert.equal(t.status('a',id).category,'suggestion')
  assert.throws(()=>add(2),/locked/)
})

test('supporting photos and voice alone cannot qualify',async ()=>{
  const {add,submit}=setup()
  add(1,'supporting')
  add('voice')
  assert.equal((await submit()).receipt,undefined)
  add(2)
  assert.ok((await submit()).receipt)
})

test('blocked content discarded, explicit removal preserves cleared images',async ()=>{
  const {t,id,add,submit}=setup({screen:async n=>n===3?'blocked':'clear'})
  add(1); add(2)
  const safe=t.used
  add(3)
  assert.throws(()=>add(4),/limit/)
  const d=await submit()
  assert.equal(d.receipt,undefined)
  assert.deepEqual(d.screening,['clear','clear','blocked'])
  assert.equal(t.used,safe)
  assert.deepEqual(await submit(),d)
  t.removeBlocked('a',id)
  assert.ok((await submit()).receipt)
})

test('safety outage or exception leaves a retryable draft',async ()=>{
  const {t,add,submit}=setup({screen:async n=>n===2?'unavailable':'clear'})
  add(1);add(2)
  assert.equal((await submit()).receipt,undefined)
  t.screen=async ()=>{throw Error('offline')}
  await assert.rejects(submit(),/offline/)
  assert.equal(t.pending,0)
  t.screen=clear
  assert.ok((await submit()).receipt)
})

test('one-time owner and draft scope, expiry and challenge binding',async ()=>{
  let now=0
  const {t,id,grant}=setup({now:()=>now})
  const other=t.draft('a')
  const token=t.challenge('a')
  const key=t.grant('a',id,token)
  assert.throws(()=>t.status('b',id),/denied/)
  await assert.rejects(t.submit('b',id,pin),/denied/)
  assert.throws(()=>t.upload('a',other,key,1),/grant/)
  assert.throws(()=>t.upload('b',id,key,1),/denied/)
  assert.throws(()=>t.grant('a',id,token),/challenge/)
  for (const bad of [t.challenge('b'),t.challenge('a','login'),t.challenge('a','upload','other')])
    assert.throws(()=>t.grant('a',id,bad),/challenge/)
  now=60000
  assert.throws(()=>t.upload('a',id,key,1),/grant/)
  const fresh=grant()
  t.upload('a',id,fresh,1)
  assert.throws(()=>t.upload('a',id,fresh,2),/grant/)
})

test('storage and input fail closed',async ()=>{
  assert.throws(()=>new Trial({storage:'remote'}),/remote disabled/)
  const {t,id,add,submit}=setup({quota:10})
  assert.throws(()=>add('file.jpg'),/fixture/)
  assert.throws(()=>add(1),/quota/)
  assert.equal(t.used,0)
  t.quota=200000
  add(1)
  t.paused=true
  await assert.rejects(submit(),/paused/)
  t.paused=false
  await assert.rejects(t.submit('a',id,null),/pin/)
  assert.ok((await submit()).receipt)
})

test('synthetic shared edge and uncovered points',()=>{
  assert.deepEqual([[.5,.5],[1,.5],[1.5,.5],[4,2]].map(zone),['west','review','east','outside'])
})

test('reads work while safety waits, writes locked',async ()=>{
  const gate=Promise.withResolvers()
  const {t,id,add,submit}=setup({screen:()=>gate.promise})
  add(1)
  const job=submit()
  assert.deepEqual(t.status('a',id).screening,['pending'])
  assert.throws(()=>add(2),/locked/)
  gate.resolve('clear')
  assert.ok((await job).receipt)
})
