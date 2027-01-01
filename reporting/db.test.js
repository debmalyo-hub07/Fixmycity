import test from 'node:test'
import assert from 'node:assert/strict'
import {Pool} from 'pg'
import {randomUUID} from 'node:crypto'
import {mkdtemp,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {connect} from '../db/trial.js'
import {reporting} from './service.js'
import {examples} from './evidence.js'

test('private registration, ownership, safety, expiry and retry',async t=>{
  const {one,owner,close}=connect('rehearsal')
  const pool=new Pool({user:'fixture_intake',password:process.env.FMC_TRIAL_SECRET,port:Number(process.env.FMC_TRIAL_PORT),
    host:'127.0.0.1',database:'rehearsal'})
  const dir=await mkdtemp(join(tmpdir(),'fmc-'))
  t.after(()=>Promise.all([close(),pool.end(),rm(dir,{recursive:true,force:true})]))
  const run=reporting(pool,dir)
  const citizen=()=>one("WITH p AS (INSERT INTO civic.person DEFAULT VALUES RETURNING id) INSERT INTO civic.profile(person_id,kind) SELECT id,'personal' FROM p RETURNING id")
  const a=await citizen(),b=await citizen(),id=randomUUID()
  let version=0
  async function perform(action,extra={},parts=[]){
    const out=await run(a,{action,id,version,...extra},parts)
    version=out.draft?.version
    return out.draft
  }
  await perform('create')
  const fields={category:'Potholes',description:'Test বাংলা',landmark:'',pin:[86.5,20.5],confirmed:false,staff:true,explanation:''}
  await perform('save',{fields})
  const [road,other,,block,outage]=(await examples()).map(s=>s.bytes)
  const upload=(origin,...parts)=>perform('upload',{origin},parts)
  const first=await upload('supporting',other)
  await assert.rejects(run(b,{action:'read',id,file:first.files[0].id}))
  assert.equal((await run(b,{action:'list'})).drafts.length,0)
  await assert.rejects(perform('submit'),/confirm/)
  fields.confirmed=true
  await perform('save',{fields})
  await assert.rejects(perform('submit'),/firsthand/)
  const mixed=await upload('firsthand',road,block)
  assert.equal(mixed.files.length,3)
  assert.equal((await readdir(dir)).length,2)
  await assert.rejects(perform('submit'),/blocked/)
  await assert.rejects(upload('firsthand',road),/slot/)
  await perform('remove',{file:mixed.files[2].id})
  const pending=await upload('firsthand',outage)
  await assert.rejects(perform('submit'),/pending/)
  await perform('remove',{file:pending.files[2].id})
  await perform('remove',{file:mixed.files[1].id})
  await assert.rejects(perform('submit'),/firsthand/)
  const last=await upload('firsthand',road,block)
  await perform('remove',{file:last.files[2].id})
  await assert.rejects(upload('firsthand',road),/paused/)
  await run(a,{action:'appeal',id:last.files[2].incident,reason:'Review synthetic decision'})
  await owner.query('UPDATE civic.incident SET reversed=true WHERE id=$1',[last.files[2].incident])
  assert.equal((await run(a,{action:'list'})).until,null)
  await assert.rejects(run(a,{action:'save',id,version:0,fields}),/changed/)
  fields.pin=[87,20.5]
  await perform('save',{fields})
  await assert.rejects(perform('submit'),/ambiguous/)
  fields.pin=[86.5,20.5]
  await perform('save',{fields})
  const [x,y]=await Promise.all([perform('submit'),perform('submit')])
  assert.equal(x.receipt,y.receipt)
  assert.equal(await one('SELECT count(*)::int FROM civic.timeline WHERE report_id=$1',[x.receipt]),2)
  assert.equal(await one('SELECT count(*)::int FROM civic.job WHERE report_id=$1',[x.receipt]),1)
  await assert.rejects(perform('remove',{file:first.files[0].id}))
  await assert.rejects(pool.query('SELECT civic.next_example()'),/permission denied/)
  await one('SELECT civic.next_example()')
  await one('SELECT civic.next_example()')
  assert.equal(await one('SELECT count(*)::int FROM civic.prediction p JOIN civic.job j ON j.id=p.job_id WHERE j.report_id=$1',[x.receipt]),1)
  assert.equal(await one('SELECT selected FROM civic.report WHERE id=$1',[x.receipt]),'Potholes')
  const group=randomUUID()
  const edit=(action,version,extra={},files=[])=>run(b,{action,id:group,version,...extra},files)
  await edit('create',0)
  await edit('save',0,{fields})
  await edit('upload',1,{origin:'supporting'},[other])
  const before=await edit('upload',2,{origin:'firsthand'},[road])
  const file=before.draft.files[1].id
  const split=await edit('split',3,{file})
  const target=split.drafts.find(d=>d.id!==group)
  assert.ok(!target.receipt)
  assert.equal(split.draft.fields.confirmed,false)
  await assert.rejects(edit('read',4,{file}))
  assert.ok((await run(b,{action:'read',id:target.id,file})).bytes)
  await edit('save',4,{fields})
  await assert.rejects(edit('submit',5),/firsthand/)
  const old=randomUUID()
  await run(b,{action:'create',id:old})
  await owner.query("UPDATE civic.notebook SET expires=now()-interval '1 minute' WHERE id=$1",[old])
  assert.equal((await run(b,{action:'list'})).drafts.some(d=>d.id===old),false)
})
