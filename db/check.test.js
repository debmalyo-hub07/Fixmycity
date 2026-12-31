import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {connect} from './trial.js'

const {owner, app, one, as, close}=connect('rehearsal')
const exec=(s,args)=>owner.query(s,args)
// Drizzle wraps the PostgreSQL exception with the query. Verify the actual cause.
const rejected = message => error => error.cause?.code==='P0001' && error.cause.message===message

test('synthetic database rehearsal', async t=>{
  t.after(close)
  const city=await one("INSERT INTO civic.municipality(name) VALUES('Fixture') RETURNING id")
  const other=await one("INSERT INTO civic.municipality(name) VALUES('Elsewhere') RETURNING id")
  async function division(place,name,min,max) {
    const id=await one('INSERT INTO civic.division(city,department) VALUES($1,$2) RETURNING id',[place,name])
    await exec('INSERT INTO civic.area(division_id,boundary) VALUES($1,ST_Multi(ST_MakeEnvelope($2,20,$3,21,4326)))',[id,min,max])
    return id
  }
  const roads=await division(city,'Roads and Infrastructure',86,87)
  const east=await division(other,'Roads and Infrastructure',87,88)
  const drains=await division(city,'Drainage',86,87)
  const remote=await division(other,'Electrical',86,87)
  const person=()=>one('INSERT INTO civic.person DEFAULT VALUES RETURNING id')
  const profile=(p,kind)=>one('INSERT INTO civic.profile(person_id,kind) VALUES($1,$2) RETURNING id',[p,kind])
  const user=await person()
  const citizen=await profile(user,'personal')
  const outsider=await profile(await person(),'personal')
  const resident=as(citizen)
  async function staff(duty,divisionId,p=null) {
    const id=await profile(p??await person(),'professional')
    const job=await one(`INSERT INTO civic.appointment(profile_id,duty,city,department)
      SELECT $1,$2,city,CASE WHEN $2='admin' THEN NULL ELSE department END
      FROM civic.division WHERE id=$3 RETURNING id`,[id,duty,divisionId])
    return {id,job,api:as(id,job)}
  }
  const officer=await staff('oic',roads)
  const worker=await staff('worker',roads)
  const next=await staff('oic',drains)
  const admin=await staff('admin',roads)
  const self=await staff('admin',roads,user)
  const foreign=await staff('admin',east)
  const draft=(x=86.5,y=20.5,confirmed=true)=>one(`INSERT INTO civic.report(owner_id,request_id,selected,pin,confirmed)
    VALUES($1,gen_random_uuid(),'Potholes',ST_SetSRID(ST_MakePoint($2,$3),4326),$4) RETURNING id`,[citizen,x,y,confirmed])
  const attach=(id,slot,origin='firsthand',screen='clear')=>exec(`INSERT INTO civic.media
    (report_id,slot,origin,screening,object_ref) VALUES($1,$2,$3,$4,$5)`,
    [id,slot,origin,screen,screen==='blocked'?null:randomUUID()])
  const rid=await draft()

  await t.test('eligibility and geospatial ambiguity',async()=>{
    await assert.rejects(draft(20.5,120),/check constraint/)
    const unconfirmed=await draft(86,20,false)
    await attach(unconfirmed,1)
    await assert.rejects(resident.register(unconfirmed),rejected('not eligible'))
    for (const [x,y] of [[87,20.5],[20.5,86.5],[89,20]]) {
      const id=await draft(x,y)
      await attach(id,1)
      await resident.register(id)
      await assert.rejects(resident.review(id,roads),rejected('review routing required'))
    }
    await attach(rid,1,'supporting')
    await assert.rejects(resident.register(rid),rejected('not eligible'))
    await attach(rid,2)
    await attach(rid,3,'supporting','blocked')
    await assert.rejects(resident.register(rid),rejected('not eligible'))
    await exec('DELETE FROM civic.media WHERE report_id=$1 AND slot=3',[rid])
    await attach(rid,3,'firsthand','pending')
    await assert.rejects(resident.register(rid),rejected('not eligible'))
    await exec("UPDATE civic.media SET screening='clear' WHERE report_id=$1",[rid])
    await assert.rejects(attach(rid,4),/check constraint/)
    await attach(rid,4,'voice')
    await assert.rejects(as(outsider).register(rid),rejected('denied'))
    await Promise.all([resident.register(rid),resident.register(rid)])
    assert.equal(await one('SELECT count(*)::int FROM civic.job WHERE report_id=$1',[rid]),1)
    await assert.rejects(exec('DELETE FROM civic.media WHERE report_id=$1',[rid]),/draft required/)
  })
  if (!(await resident.paths(rid)).length) return
  const demo=(await resident.paths(rid))[0].id
  await t.test('private by default and read projections',async()=>{
    assert.equal((await resident.report(rid)).length,1)
    for(const api of [as(outsider),admin.api,officer.api,worker.api])
      assert.deepEqual(await api.report(rid),[])
    assert.deepEqual((await app.query('SELECT id FROM civic.report')).rows,[])
    await assert.rejects(app.query('SELECT object_ref FROM civic.media'),/permission denied/)
    await assert.rejects(app.query('SELECT * FROM civic.job'),/permission denied/)
    await assert.rejects(resident.review(rid,east),rejected('review routing required'))
    await resident.review(rid,roads)
    assert.equal(await one("SELECT count(*)::int FROM civic.consent WHERE purpose='training'"),0)
  })
  const tid=(await resident.paths(rid)).find(x=>x.kind==='staff').id
  await t.test('separate timelines, permissions and competing versioned writes',async()=>{
    for(const api of [foreign.api,self.api,worker.api,next.api,as(officer.id),as(next.id,officer.job)])
      assert.deepEqual(await api.report(rid),[])
    for(const api of [admin.api,officer.api]){
      assert.deepEqual((await api.paths(rid)).map(p=>p.kind),['staff'])
      await assert.rejects(api.advance(demo,0),rejected('denied'))
    }
    await assert.rejects(resident.advance(tid,0),rejected('denied'))
    const race=await Promise.allSettled([resident.advance(demo,0),resident.advance(demo,0)])
    assert.equal(race.filter(x=>x.status==='fulfilled').length,1)
    assert.ok(rejected('stale version')(race.find(x=>x.status==='rejected').reason))
    assert.equal((await resident.history(demo)).length,1)
    assert.deepEqual(await officer.api.history(demo),[])
    assert.equal((await officer.api.paths(rid))[0].version,0)
    await assert.rejects(app.query('DELETE FROM civic.event'),/permission denied/)
    await assert.rejects(exec('UPDATE civic.event SET version=2'),/append only/)
    await assert.rejects(exec('TRUNCATE civic.event'),/append only/)
  })
  await t.test('assignment, suspension, withdrawal and reactivation',async()=>{
    await exec('INSERT INTO civic.assignment(timeline_id,worker,officer) VALUES($1,$2,$3)',[tid,worker.job,officer.job])
    assert.equal((await worker.api.report(rid)).length,1)
    await exec('UPDATE civic.appointment SET suspended=true WHERE id=$1',[worker.job])
    assert.deepEqual(await worker.api.report(rid),[])
    await exec('UPDATE civic.appointment SET suspended=false WHERE id=$1',[worker.job])
    await exec('UPDATE civic.consent SET withdrawn_at=now() WHERE report_id=$1',[rid])
    assert.deepEqual(await worker.api.report(rid),[])
    await exec('UPDATE civic.consent SET withdrawn_at=NULL WHERE report_id=$1',[rid])
  })
  await t.test('transfer rolls back on outbox conflict and revokes old access',async()=>{
    const client=await owner.connect()
    try {
      await client.query("SELECT set_config('fmc.profile',$1,false),set_config('fmc.appointment',$2,false)",[officer.id,officer.job])
      const transfer=(target=drains,category='Blocked drains')=>client.query(
        'SELECT civic.transfer_case($1,0,$2,$3)',[tid,target,category])
      await assert.rejects(app.query('SELECT civic.transfer_case($1,0,$2,$3)',[tid,drains,'Blocked drains']),/permission denied/)
      await assert.rejects(transfer(remote,'Broken streetlights'),/invalid destination/)
      const key='transfer:'+tid+':1'
      await client.query("INSERT INTO civic.job(report_id,kind,dedupe) VALUES($1,'notify',$2)",[rid,key])
      await assert.rejects(transfer(),/duplicate key/)
      assert.equal((await worker.api.report(rid)).length,1)
      assert.deepEqual(await resident.history(tid),[])
      await client.query('DELETE FROM civic.job WHERE dedupe=$1',[key])
      await transfer()
      assert.deepEqual(await worker.api.report(rid),[])
      assert.deepEqual(await officer.api.report(rid),[])
      assert.equal((await next.api.report(rid))[0].verified,'Blocked drains')
      assert.equal((await resident.history(tid))[0].action,'transfer')
    } finally {client.release(true)}
  })
})
