import { generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server'
import { generateSecret, generateURI, verify } from 'otplib'
import { symmetricEncrypt, symmetricDecrypt } from 'better-auth/crypto'
import QRCode from 'qrcode'
import { requireValid, row, transaction } from './core.js'

export function factors({pool,origin,secret},provider) {
  const rpID=new URL(origin).hostname
  const keys=async uid=>(await pool.query('SELECT id FROM passkey WHERE uid=$1',[uid])).rows
  async function begin(uid,operation) {
    const ids=await keys(uid)
    const enroll=operation.task==='enroll'
    if (!enroll) requireValid(ids.length)
    const options=enroll ? await generateRegistrationOptions({
      rpName:'FixMyCity',rpID,userID:Buffer.from(uid),userName:operation.address,
      attestationType:'none',excludeCredentials:operation.first?[...ids,{id:operation.first.id}]:ids,
      authenticatorSelection:{userVerification:'required',residentKey:'preferred'}
    }) : await generateAuthenticationOptions({rpID,allowCredentials:ids,userVerification:'required'})
    const ticket=await provider.stage('passkey',{operation,challenge:options.challenge},uid)
    return {step:enroll?'create':'authenticate',options,ticket}
  }
  async function finish(ticket,response) {
    const {uid,payload:{operation,challenge}}=await provider.take(ticket,'passkey')
    const common={response,expectedChallenge:challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true}
    if(operation.task==='enroll'){
      const result=await verifyRegistrationResponse(common)
      requireValid(result.verified)
      const {id,publicKey,counter}=result.registrationInfo.credential
      return {uid,operation,credential:{id,publicKey:Buffer.from(publicKey).toString('base64'),counter}}
    }
    await transaction(pool,async db=>{
      const key=await row(db,'SELECT * FROM passkey WHERE uid=$1 AND id=$2 FOR UPDATE',[uid,response.id])
      requireValid(key)
      const result=await verifyAuthenticationResponse({...common,
        credential:{id:key.id,publicKey:new Uint8Array(key.public_key),counter:Number(key.counter)}})
      requireValid(result.verified)
      await db.query('UPDATE passkey SET counter=$1 WHERE id=$2',[result.authenticationInfo.newCounter,key.id])
    })
    return {uid,operation}
  }
  async function setup(uid,address,operation) {
    const data=generateSecret()
    const encrypted=await symmetricEncrypt({key:secret,data})
    const ticket=await provider.stage('totp',{operation,encrypted},uid)
    return {step:'totp',ticket,qr:await QRCode.toDataURL(generateURI({issuer:'FixMyCity',label:address,secret:data}))}
  }
  async function check(db,uid,code,enrollment=null) {
    const {factor}=await row(db,'SELECT factor FROM member WHERE uid=$1 FOR UPDATE',[uid])
    requireValid(enrollment?!factor:!!factor)
    const data=await symmetricDecrypt({key:secret,data:enrollment||factor})
    const result=await verify({secret:data,token:code})
    requireValid(result.valid)
    requireValid(await row(db,`UPDATE member SET factor=$1,last_step=$2 WHERE uid=$3
      AND (last_step IS NULL OR last_step<$2) RETURNING uid`,[enrollment||factor,result.timeStep,uid]))
  }
  return {begin,finish,keys,setup,check}
}
