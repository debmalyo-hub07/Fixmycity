import {z} from 'zod'
import {randomUUID} from 'node:crypto'
import {transaction,row} from '../auth/core.js'
import {Problem,check,inspect,voice,vault} from './evidence.js'

export const fields=z.object({
  category:z.string().max(80),description:z.string().max(1600),landmark:z.string().max(160),
  pin:z.tuple([z.number().min(-180).max(180),z.number().min(-90).max(90)]).nullable(),
  confirmed:z.boolean(),staff:z.boolean(),explanation:z.string().max(500)
}).strict()
const id=z.uuid()
const present=d=>({...d,files:d.files.map(({ref,hash,size,...display})=>display)})
export function pause(rows){
  const active=rows.filter(r=>!r.reversed&&Date.now()-new Date(r.logged).getTime()<7*86400000)
  if(active.length<2)return null
  const end=new Date(active[0].logged).getTime()+[0,0,15,60,1440][Math.min(4,active.length)]*60000
  return end>Date.now()?new Date(end):null
}

export function reporting(pool,directory){
  const store=vault(directory)
  return async function run(owner,body,parts=[]){
    const added=[],discarded=[]
    try {
      const result=await transaction(pool,async db=>{
        await db.query("SELECT set_config('fmc.profile',$1,true)",[id.parse(owner)])
        // Serialize edits and quota calculations across the small disposable rehearsal.
        await db.query('SELECT pg_advisory_xact_lock(2503104)')
        const all=async(sql,args)=>(await db.query(sql,args)).rows
        const expired=await all('DELETE FROM civic.notebook WHERE expires<=now() AND receipt IS NULL RETURNING files')
        for(const d of expired)discarded.push(...d.files)
        const categories=(await all('SELECT name FROM civic.category ORDER BY name')).map(r=>r.name)
        const incidents=()=>all("SELECT * FROM civic.incident WHERE logged>now()-interval '7 days' ORDER BY logged DESC")
        const action=body.action
        if(action==='appeal'){
          const reason=z.string().trim().min(5).max(500).parse(body.reason)
          check(await row(db,`UPDATE civic.incident SET appeal=$2 WHERE id=$1 AND appeal IS NULL
            AND NOT reversed AND logged>now()-interval '7 days' RETURNING id`,[id.parse(body.id),reason]),'Review already requested or expired.')
        }
        const summary=async()=>{
          const list=await incidents()
          return {categories,incidents:list.map(({id,logged,appeal,reversed})=>({id,logged,appeal:!!appeal,reversed})),
            until:pause(list),drafts:await all(`SELECT id,receipt,fields->>'category' AS category,expires
              FROM civic.notebook WHERE expires>now() ORDER BY edited DESC`)}
        }
        if(action==='list'||action==='appeal')return summary()
        const key=id.parse(body.id)
        if(action==='create'){
          check((await row(db,'SELECT count(*)::int AS n FROM civic.notebook')).n<40,'Local report limit reached.')
          await db.query('INSERT INTO civic.notebook(id,owner_id) VALUES($1,civic.actor()) ON CONFLICT DO NOTHING',[key])
        }
        const d=await row(db,'SELECT * FROM civic.notebook WHERE id=$1 AND expires>now() FOR UPDATE',[key])
        check(d,'Draft unavailable. Return to your reports.')
        const output=async()=>({...(await summary()),draft:present(d)})
        if(['get','create'].includes(action)||action==='submit'&&d.receipt)return output()
        if(action==='read'){
          const file=d.files.find(f=>f.id===body.file&&f.state==='clear')
          check(file,'Attachment unavailable.')
          return {bytes:await store.read(file),type:file.origin==='voice'?'audio/wav':'image/webp'}
        }
        check(!d.receipt&&d.version===body.version,'Draft changed. Reopen it before editing.')
        if(action==='discard'){
          await db.query('DELETE FROM civic.notebook WHERE id=$1',[key])
          discarded.push(...d.files)
          return summary()
        }else if(action==='save'){
          d.fields=fields.parse(body.fields)
          check(!d.fields.category||categories.includes(d.fields.category),'Choose an available category.')
          check(!d.fields.confirmed||d.fields.pin,'Confirm a valid location.')
        }else if(action==='split'){
          const file=d.files.find(f=>f.id===body.file&&f.state==='clear'&&f.origin!=='voice')
          check(file&&d.files.filter(f=>f.origin!=='voice').length>1,'Choose one cleared photo from a group.')
          check((await row(db,'SELECT count(*)::int AS n FROM civic.notebook')).n<40,'Local report limit reached.')
          const next=randomUUID()
          await db.query('INSERT INTO civic.notebook(id,owner_id) VALUES($1,civic.actor())',[next])
          await db.query('UPDATE civic.notebook SET files=$2 WHERE id=$1',[next,JSON.stringify([file])])
          d.files=d.files.filter(f=>f!==file)
          d.fields.explanation=''
          d.fields.confirmed=false
        }else if(action==='remove'){
          const file=d.files.find(f=>f.id===body.file)
          check(file,'Attachment unavailable.')
          discarded.push(file)
          d.files=d.files.filter(f=>f!==file)
          d.fields.explanation=''
        }else if(action==='upload'){
          const prior=await incidents()
          check(!pause(prior),'Uploads paused. You can still submit cleared evidence.')
          const audio=body.origin==='voice'
          const origin=z.enum(['firsthand','supporting','voice']).parse(body.origin)
          const count=d.files.filter(f=>(f.origin==='voice')===audio).length
          check(parts.length&&parts.length+count<=(audio?1:3),'Remove an attachment to free a slot.')
          const batch=randomUUID()
          let blocked=false
          for(const part of parts){
            const {bytes,...file}=audio?voice(part):await inspect(part,origin)
            if(bytes){
              const incoming=added.reduce((total,f)=>total+f.size,bytes.length)
              check((await row(db,'SELECT civic.within_budget($1) AS ok',[incoming])).ok,'Storage full. Try again later.')
              const info=await store.write(bytes)
              added.push(info)
              Object.assign(file,info)
              file.duplicate=d.files.some(f=>f.hash===info.hash)
            }
            if(file.state==='blocked'){blocked=true;file.incident=batch}
            d.files.push(file)
          }
          if(blocked)await db.query(`INSERT INTO civic.incident(id,owner_id,escalation)
            VALUES($1,civic.actor(),$2)`,[batch,prior.filter(r=>!r.reversed).length>=3])
          d.fields.explanation=''
        }else if(action==='submit'){
          const f=fields.parse(d.fields)
          check(f.category&&f.confirmed&&f.pin,'Choose a category and confirm your pin.')
          check(f.description.trim()||d.files.some(a=>a.origin==='voice'),'Add details or a voice note.')
          check(d.files.every(a=>a.state==='clear'),'Remove blocked or pending evidence.')
          check(d.files.some(a=>a.origin==='firsthand'),'Include one cleared firsthand photograph.')
          check(!d.files.some(a=>a.sample==='unrelated')||f.explanation.trim(),'Explain the unrelated image or remove it.')
          for(const file of d.files)await store.read(file)
          await db.query('SELECT civic.publish_draft($1)',[key])
          Object.assign(d,await row(db,'SELECT * FROM civic.notebook WHERE id=$1',[key]))
          return output()
        }else throw new Problem('Unknown operation.')
        const bytes=d.files.reduce((n,f)=>n+(f.size||0),0)
        const used=await row(db,`SELECT coalesce(sum((item->>'size')::integer),0)::int AS total
          FROM civic.notebook n CROSS JOIN LATERAL jsonb_array_elements(n.files) item WHERE n.id<>$1`,[key])
        check(used.total+bytes<=32*1024*1024,'Local quota reached. Remove unused drafts.')
        Object.assign(d,await row(db,`UPDATE civic.notebook SET files=$2,fields=$3,
          version=version+1,edited=now(),expires=now()+interval '7 days' WHERE id=$1 RETURNING *`,
          [key,JSON.stringify(d.files),d.fields]))
        return output()
      })
      await Promise.allSettled(discarded.map(f=>store.remove(f)))
      return result
    } catch(error){
      await Promise.allSettled(added.map(f=>store.remove(f)))
      if(error.message==='review routing required')throw new Problem('Coverage is missing or ambiguous. Leave staff review off to save a private simulation.')
      throw error
    }
  }
}
