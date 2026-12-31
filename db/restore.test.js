import test from 'node:test'
import assert from 'node:assert/strict'
import {connect} from './trial.js'

test('restored database retains history, policies, spatial data and grants',async t=>{
  const {one,app,as,close}=connect('restored')
  t.after(close)
  const id=await one("SELECT id FROM civic.report WHERE verified='Blocked drains'")
  const owner=await one('SELECT owner_id FROM civic.report WHERE id=$1',[id])
  const paths=await as(owner).paths(id)
  assert.equal(paths.length,2)
  for(const path of paths) assert.equal((await as(owner).history(path.id)).length,1)
  assert.deepEqual((await app.query('SELECT id FROM civic.report')).rows,[])
  assert.equal(await one("SELECT count(*)::int FROM civic.destinations($1,'Blocked drains')",[id]),1)
  await assert.rejects(app.query('UPDATE civic.timeline SET version=0'),/permission denied/)
})
