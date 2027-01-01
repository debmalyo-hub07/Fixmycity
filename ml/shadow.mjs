import {randomBytes} from 'node:crypto'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {examples,inspect} from '../reporting/evidence.js'
import {classifyCleared} from '../reporting/vision.js'
import assert from 'node:assert/strict'

// CI-only, ephemeral token. Never change the category or permissions on an actual report.
const secret=randomBytes(32).toString('hex')
const service=spawn('python',['-m','uvicorn','ml.service:create_app','--factory',
  '--host','127.0.0.1','--port','8123','--no-access-log'],{stdio:'inherit',
  env:{...process.env,FMC_MODEL_DIR:'private/smoke/mobilenet_v3_small',FMC_ML_TOKEN:secret}})
try{
  for(let i=0;i<80;i++){
    if(service.exitCode!==null)throw Error('API stopped')
    if(await fetch('http://127.0.0.1:8123/health').then(r=>r.ok).catch(()=>false))break
    await wait(250)
  }
  const cards=await examples()
  const files=await Promise.all(cards.map(s=>inspect(s.bytes,'firsthand')))
  const run=items=>classifyCleared(items,f=>f.bytes,secret)
  for(const bad of files.slice(3))assert.equal((await run([files[0],bad])).state,'unsafe')
  const result=await run(files.slice(0,3))
  assert.equal(result.state,'review')
  assert.equal(result.fixture,true)
  assert.equal(result.results.length,3)
  assert.ok(result.results.every(x=>x.suggestions.length===0))
  console.log('Phase 4 shadow adapter passed for cleared and blocked fixtures')
}finally{service.kill()}
