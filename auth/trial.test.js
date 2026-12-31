import test from 'node:test'
import assert from 'node:assert/strict'
import { Pool } from 'pg'
import { generate } from 'otplib'
import { OAuth2Client } from 'google-auth-library'
import { createService } from './service.js'
import { token } from './core.js'
const database='rehearsal',port=Number(process.env.FMC_TRIAL_PORT),password=process.env.FMC_TRIAL_SECRET
const options={host:'127.0.0.1',database,port,password}
const address='person@example.test'
const secret=token()
const person={email:address,password:token(),name:'Sample Citizen',phone:'9999999999',address:'Sample street'}

test('isolated Better Auth and portal policies',async t=>{
  assert.ok(port && password)
  const pool=new Pool({...options,user:'fixture_auth',options:'-c search_path=authn,pg_catalog'})
  const owner=new Pool({...options,user:'postgres'})
  t.after(()=>Promise.all([pool.end(),owner.end()]))
  const codes={}
  const handle=createService({pool,secret,origin:'http://localhost:3000',googleId:'synthetic',
    send:async (address,code,purpose)=>{codes[purpose]=code}})
  const run=(action,data={},raw)=>handle({portal:'citizen',action,...data},{ip:'127.0.0.1',raw})
  await assert.rejects(pool.query('SELECT id FROM civic.report'),/permission denied/)
  await assert.rejects(pool.query('SELECT object_ref FROM civic.media'),/permission denied/)
  await run('send',{email:address,purpose:'signup'})
  await assert.rejects(run('signup',{...person,code:'bad'}))
  const {recovery}=await run('signup',{...person,code:codes.signup})
  assert.ok(recovery)
  await assert.rejects(run('signup',{...person,code:codes.signup}))
  await assert.rejects(run('login',{...person,password:token()}))
  const {cookie}=await run('login',person)
  assert.ok(cookie)
  assert.equal((await run('status',{},cookie)).signedIn,true)
  assert.equal((await run('status',{portal:'worker'},cookie)).wrongPortal,true)
  await assert.rejects(run('status',{portal:'admin'},cookie))
  await assert.rejects(run('login',{...person,portal:'oic'}))
  await assert.rejects(run('invite',{},cookie))
  await run('send',{email:address,purpose:'reset'})
  const next={...person,password:token(),code:codes.reset}
  const race=await Promise.allSettled([run('reset',next),run('reset',next)])
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1)
  assert.equal((await run('status',{},cookie)).signedIn,false)
  await assert.rejects(run('login',person))
  const fresh=await run('login',next)
  await owner.query("UPDATE authn.portal_session SET active=now()-interval '8 days'")
  assert.equal((await run('activity',{},fresh.cookie)).signedIn,false)
  const {rows:[{uid}]}=await pool.query('SELECT id AS uid FROM "user" WHERE email=$1',[address])
  const {rows:[{city}]}=await owner.query("SELECT city FROM civic.division WHERE department='Drainage' LIMIT 1")
  await t.test('even a verified administrator cannot approve their own application',async()=>{
    const {staffService}=await import('./staff.js')
    const staff=staffService({pool},{digest:value=>value})
    const {rows:[{id}]}=await pool.query(`INSERT INTO invitation
      (digest,issuer,email,duty,city,department,designation,area,applicant,state,expires)
      VALUES($1,$2,$3,'oic',$4,'Drainage','Officer','Test',$2,'applied',now()+interval '1 hour') RETURNING id`,
      [token(),uid,address,city])
    const session=token()
    await assert.rejects(staff.decide({portal:'admin',uid,city,is_owner:true},session,
      {session,city,id,action:'approve'}),/verification failed/)
    assert.equal((await pool.query('SELECT state FROM invitation WHERE id=$1',[id])).rows[0].state,'applied')
  })
  const {rows:[{id}]}=await owner.query(`INSERT INTO civic.profile(person_id,kind)
    SELECT person,'professional' FROM authn.member WHERE uid=$1 RETURNING id`,[uid])
  const {rows:[{id:appt}]}=await owner.query(`INSERT INTO civic.appointment(profile_id,city,duty,department)
    VALUES($1,$2,'worker','Drainage') RETURNING id`,[id,city])
  const {symmetricEncrypt}=await import('better-auth/crypto')
  const {generateSecret}=await import('otplib')
  const data=generateSecret()
  await pool.query('UPDATE member SET factor=$1 WHERE uid=$2',[await symmetricEncrypt({key:secret,data}),uid])
  const credentials={...next,portal:'worker',totp:await generate({secret:data})}
  const worker=await run('login',credentials)
  assert.ok(worker.cookie)
  await assert.rejects(run('login',credentials))
  await owner.query('UPDATE civic.appointment SET suspended=true WHERE id=$1',[appt])
  await assert.rejects(run('status',{portal:'worker'},worker.cookie))
  await run('logout',{},worker.cookie)

  await t.test('explicit Google linking and Google-first password setup with a simulated verifier',async()=>{
    let claims={}
    t.mock.method(OAuth2Client.prototype,'verifyIdToken',async()=>({getPayload:()=>claims}))
    async function google(address,sub,wrongNonce=false) {
      const {nonce,ticket}=await run('google-start')
      claims={email_verified:true,sub,email:address,nonce:wrongNonce?'wrong':nonce}
      return run('google',{ticket,credential:'fixture'})
    }
    await assert.rejects(google(address,'linked-id',true))
    const wrong=await google(address,'linked-id')
    assert.equal(wrong.step,'link')
    await run('send',{purpose:'google',email:address})
    await assert.rejects(run('link',{ticket:wrong.ticket,password:token(),code:codes.google}))
    assert.equal((await google(address,'linked-id')).step,'link')
    await owner.query("UPDATE authn.challenge SET sent=now()-interval '2 minutes'")
    await run('send',{purpose:'google',email:address})
    const {ticket}=await google(address,'linked-id')
    const linked=await run('link',{ticket,password:next.password,code:codes.google})
    assert.ok(linked.cookie)
    assert.equal((await google(address,'linked-id')).role,'citizen')
    const first='synthetic.test.account@gmail.com'
    const onboarding=await google(first,'second-id')
    assert.equal(onboarding.step,'complete')
    assert.equal(onboarding.verifyEmail,false)
    assert.ok((await run('complete',{...person,ticket:onboarding.ticket})).recovery)
    const newPass=token()
    await assert.rejects(run('login',{email:first,password:newPass}))
    await run('send',{purpose:'reset',email:first})
    await run('reset',{email:first,password:newPass,code:codes.reset})
    assert.ok((await run('login',{email:first,password:newPass})).cookie)
    assert.ok((await google(first,'second-id')).cookie)
  })
})
