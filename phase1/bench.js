import {setTimeout as wait} from 'node:timers/promises'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {Trial} from './intake.js'

const ms=()=>performance.now()
const round=n=>Math.round(n*100)/100

async function burst(count,photos,mode) {
  const cpu=process.cpuUsage()
  const start=ms()
  const t=new Trial({screen:async ()=>{await wait(5);return mode==='safety-down'?'unavailable':'clear'}})
  const users=Array.from({length:count},(_,a)=>[a,t.draft(a)])
  for (const [a,id] of users) {
    for(let n=1;n<=photos;n++) t.upload(a,id,t.grant(a,id,t.challenge(a)),a*3+n)
    if (a===0) t.upload(a,id,t.grant(a,id,t.challenge(a)),'voice')
  }
  const sent=ms()
  const receipts=[]
  const results=await Promise.all(users.map(async ([a,id])=>{
    const result=await t.submit(a,id,[.5,.5])
    if (result.receipt) receipts.push(ms()-sent)
    return result
  }))
  const screened=ms()
  assert.equal(receipts.length,mode==='safety-down'?0:count)
  assert.equal(t.pending,receipts.length)
  const [a,id]=users[0]
  assert.equal((await t.submit(a,id,[.5,.5])).receipt,results[0].receipt)
  const categoryStart=ms()
  for(const item of results) if(item.receipt) {
    await wait(10)
    t.deliver(item.receipt,mode==='category-down'?'timeout':'classified')
  }
  assert.equal(t.pending,mode==='category-down'?count:0)
  const usage=process.cpuUsage(cpu)
  return {count,photos,mode,bytes:t.used,uploadMs:round(sent-start),screenMs:round(screened-sent),
    firstMs:receipts.length?round(receipts[0]):null,lastMs:receipts.length?round(receipts.at(-1)):null,
    categoryMs:round(ms()-categoryStart),pending:t.pending,cpuMs:round((usage.user+usage.system)/1000),
    peakMiB:round(process.resourceUsage().maxRSS/1024)}
}

if (process.argv[2]==='child') {
  const bootMs=round(ms())
  for (const [count,photos,mode] of [[1,1,'ok'],[1,3,'ok'],[5,1,'ok'],[5,3,'ok'],
    [5,3,'safety-down'],[5,3,'category-down']]) {
    for (let i=0;i<3;i++) console.log(JSON.stringify({bootMs,run:i+1,...await burst(count,photos,mode)}))
  }
} else {
  const run=spawnSync(process.execPath,['--max-old-space-size=128',process.argv[1],'child'],
    {encoding:'utf8',timeout:30000})
  if(run.status!==0) throw run.error || Error(run.stderr)
  process.stdout.write(run.stdout)
}
