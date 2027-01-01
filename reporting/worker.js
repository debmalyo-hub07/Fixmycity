import {Pool} from 'pg'
import {setTimeout as wait} from 'node:timers/promises'
if(process.env.FMC_REPORT_FIXTURES!=='yes'||!process.env.FMC_TRIAL_SECRET||!Number(process.env.FMC_TRIAL_PORT))
  throw Error('Use the isolated rehearsal runner.')
const pool=new Pool({host:'127.0.0.1',database:'rehearsal',user:'fixture_jobs',max:1,
  port:Number(process.env.FMC_TRIAL_PORT),password:process.env.FMC_TRIAL_SECRET})
try{
  while(true){
    const result=await pool.query('SELECT civic.next_example() AS delivered')
    if(!result.rows[0].delivered)await wait(1500)
  }
}finally{await pool.end()}
