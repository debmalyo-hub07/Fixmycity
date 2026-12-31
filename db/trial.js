import {Pool} from 'pg'
import {repository} from './client.ts'
import assert from 'node:assert/strict'

export function connect(database) {
  const port = Number(process.env.FMC_TRIAL_PORT)
  const password = process.env.FMC_TRIAL_SECRET
  assert.ok(Number.isInteger(port) && port>0 && password, 'use npm run db:check')
  const options = {database, host:'127.0.0.1', port, password, connectionTimeoutMillis:5000}
  const owner = new Pool({...options, user:'postgres'})
  const app = new Pool({...options, user:'fixture_api', max:4})
  async function one(sql, args=[]) {
    const {rows}=await owner.query(sql,args)
    assert.equal(rows.length,1)
    return Object.values(rows[0])[0]
  }
  return {owner,app,one,as:repository(app),close:()=>Promise.all([owner.end(),app.end()])}
}
