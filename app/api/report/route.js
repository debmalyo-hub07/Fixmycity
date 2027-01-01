import {Pool} from 'pg'
import {providers} from '../../../auth/core.js'
import {sessions} from '../../../auth/sessions.js'
import {reporting} from '../../../reporting/service.js'
import {Problem,check,maxPhoto,examples} from '../../../reporting/evidence.js'
import {z} from 'zod'

const origin='http://localhost:3000'
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const reply=(error,status)=>Response.json({error},{status,headers})
let local
function start(){
  const env=process.env
  if(env.FMC_LOCAL_TRIAL!=='yes'||env.FMC_REPORT_FIXTURES!=='yes'||!env.FMC_VAULT||
    !env.FMC_TRIAL_SECRET||!Number(env.FMC_TRIAL_PORT))return
  const pool=user=>new Pool({user,host:'127.0.0.1',database:'rehearsal',port:Number(env.FMC_TRIAL_PORT),
    password:env.FMC_TRIAL_SECRET,options:'-c search_path=authn,pg_catalog',max:4,connectionTimeoutMillis:3000})
  const auth=pool('fixture_auth')
  const provider=providers({pool:auth,secret:env.FMC_LOCAL_SECRET,origin})
  return {provider,session:sessions({pool:auth},provider),run:reporting(pool('fixture_intake'),env.FMC_VAULT)}
}

export async function POST(request){
  if(request.headers.get('origin')!==origin||request.headers.get('host')!=='localhost:3000')return reply('Local access only.',403)
  try{
    local??=start()
    if(!local)return reply('Preview only. Start the isolated reporting rehearsal to save drafts.',503)
    const user=await local.session.current(request.cookies.get('fmc_local')?.value,false)
    if(user?.portal!=='citizen')return reply('Sign in as a citizen to open your reports.',401)
    const length=Number(request.headers.get('content-length'))
    if(!(length>0&&length<=3*maxPhoto+16384))return reply('The upload is too large.',413)
    const type=request.headers.get('content-type')
    let body,parts=[]
    if(type?.startsWith('multipart/form-data;')){
      await local.provider.limit(['evidence',user.profile],24,60)
      const form=await request.formData()
      body={action:'upload',id:form.get('id'),version:Number(form.get('version')),origin:form.get('origin')}
      const files=form.getAll('file')
      check(files.length>0&&files.length<=3,'Choose up to three images.')
      for(const file of files){
        check(file instanceof File&&file.size<=maxPhoto,'Use files of 10 MB or less.')
        parts.push(Buffer.from(await file.arrayBuffer()))
      }
    }else if(type==='application/json'&&length<=16384){
      body=await request.json()
      if(body.action==='samples'){
        const samples=(await examples()).map(({key,label,bytes})=>({key,label,src:'data:image/png;base64,'+bytes.toString('base64')}))
        return Response.json({samples},{headers})
      }
    }else return reply('Unsupported request.',415)
    const data=await local.run(user.profile,body,parts)
    if(data.bytes)return new Response(data.bytes,{headers:{...headers,'Content-Type':data.type}})
    return Response.json(data,{headers})
  }catch(e){
    if(e instanceof Problem)return reply(e.message,409)
    if(e instanceof z.ZodError)return reply('Check the fields and try again.',400)
    return reply('Request unavailable. Reopen the draft before retrying.',503)
  }
}
