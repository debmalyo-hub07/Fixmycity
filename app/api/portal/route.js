import { Pool } from 'pg'
import { createTransport } from 'nodemailer'
import { NextResponse } from 'next/server'
import { createService } from '../../../auth/service.js'
import { durations } from '../../../auth/sessions.js'

export const runtime='nodejs'
let handler
const origin='http://localhost:3000'
function localService(){
  if(handler)return handler
  const port=Number(process.env.FMC_TRIAL_PORT)
  if(process.env.FMC_LOCAL_TRIAL!=='yes'||!Number.isInteger(port)||port<1||!process.env.FMC_TRIAL_SECRET)
    return null
  const pool=new Pool({host:'127.0.0.1',port,database:'rehearsal',user:'fixture_auth',
    options:'-c search_path=authn,pg_catalog',password:process.env.FMC_TRIAL_SECRET,max:6,connectionTimeoutMillis:3000})
  const mail=createTransport({host:'127.0.0.1',port:1025,ignoreTLS:true})
  handler=createService({pool,origin,secret:process.env.FMC_LOCAL_SECRET,
    googleId:process.env.FMC_GOOGLE_CLIENT_ID,ownerEmail:process.env.FMC_OWNER_EMAIL,ownerCity:process.env.FMC_OWNER_CITY,
    send:async(to,code,purpose)=>{
      await mail.sendMail({from:'FixMyCity <access@example.test>',to,subject:'FixMyCity verification',
        text:'Your code for '+purpose+' is '+code+'. It expires in five minutes. Never share it.'})
    }})
  return handler
}

function respond(value,status=200){
  return NextResponse.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}
export async function POST(request){
  // Rehearsal only. Bind the process to loopback. Never trust a forwarded IP header.
  if(request.headers.get('origin')!==origin||request.headers.get('host')!=='localhost:3000'||
     request.headers.get('content-type')!=='application/json')return respond({denied:true},403)
  try {
    const service=localService()
    if(!service)return respond({offline:true},503)
    const size=Number(request.headers.get('content-length'))
    if(!size||size>32768)return respond({denied:true},413)
    const body=await request.json()
    const {cookie,clear,...result}=await service(body,{raw:request.cookies.get('fmc_local')?.value,
      ip:'127.0.0.1',adminAllowed:process.env.FMC_ALLOW_LOCAL_ADMIN==='yes'})
    const response=respond({...result,clear:!!clear})
    if(clear)response.cookies.delete('fmc_local')
    else if(cookie)response.cookies.set('fmc_local',cookie,{
      httpOnly:true,sameSite:'strict',path:'/',maxAge:durations[result.role][1]})
    return response
  }catch{return respond({denied:true},400)}
}
