import { z } from 'zod'
import { providers, requireValid, row, transaction, email, token } from './core.js'
import { sessions, audit, revoke } from './sessions.js'
import { factors } from './factors.js'
import { identities } from './identity.js'
import { staffService } from './staff.js'

const roles=z.enum(['citizen','worker','oic','admin'])
const purposes=z.enum(['signup','reset','google','backup','backup-recovery','replacement','apply','activate','owner','add-key'])
export function createService(config) {
  const {pool}=config
  const service=providers(config)
  const keys=factors(config,service)
  const session=sessions(config,service,keys)
  const identity=identities(config,service)
  const staff=staffService(config,service,keys,identity)

  return async function handle(input,{ip,raw,adminAllowed=false}) {
    const portal=roles.parse(input.portal)
    const action=input.action
    requireValid(ip && (portal!=='admin'||adminAllowed))
    await service.limit(['address',ip],120,60)
    if(action==='logout'){
      await pool.query('DELETE FROM portal_session WHERE ticket=$1',[service.digest(raw||'')])
      return {clear:true}
    }
    const active=await session.current(raw,adminAllowed,action==='activity')
    if(action==='status'||action==='activity'){
      if(!active)return {signedIn:false,clear:true,googleId:config.googleId}
      if(active.portal!==portal)return {wrongPortal:true,role:active.portal}
      const devices=(await pool.query(`SELECT id,portal,created,active,ticket=$2 AS current
        FROM portal_session WHERE uid=$1 AND expires>now() ORDER BY active DESC`,
        [active.uid,service.digest(active.cookie||raw)])).rows
      const invites=portal==='admin'?(await pool.query(`SELECT id,email,duty,department,state,designation,area
        FROM invitation WHERE city=$1 AND expires>now() AND state IN ('applied','invited','approved')
        AND (duty<>'admin' OR $2)`,[active.city,active.is_owner])).rows:[]
      return {signedIn:true,name:active.name,email:active.email,role:portal,devices,invites,cookie:active.cookie}
    }
    if(active)requireValid(active.portal===portal)
    if(action==='send'){
      const address=email(input.email),purpose=purposes.parse(input.purpose)
      if(purpose==='backup'||purpose==='add-key')requireValid(active?.portal==='citizen')
      if(purpose==='owner')requireValid(portal==='admin' && address===config.ownerEmail)
      await service.issue(address,purpose)
      return {sent:true}
    }
    if(action==='finish'){
      const {uid,operation:op,credential}=await keys.finish(input.ticket,input.response)
      if(op.task==='decision'){
        requireValid(active?.uid===uid)
        return staff.decide(active,raw,op)
      }
      requireValid(op.portal===portal)
      if(op.task==='login'){
        requireValid(!active)
        return session.start(uid,portal,op.appointment,'passkey')
      }
      requireValid(op.mode==='add-key'?active?.uid===uid:!active)
      return staff.enroll(uid,op,credential,raw)
    }
    if(active){
      if(action==='logout-all'){
        await transaction(pool,db=>revoke(db,active.uid))
        return {clear:true}
      }
      if(action==='end-session'){
        await pool.query('DELETE FROM portal_session WHERE uid=$1 AND id=$2',[active.uid,z.uuid().parse(input.id)])
        return {done:true}
      }
      if(['invite','approve','revoke'].includes(action))return staff.authorize(active,input,raw)
      requireValid(portal==='citizen')
      if(action==='backup'||action==='add-key'){
        requireValid(await service.credentials(active.email,input.password)===active.uid)
        const address=action==='backup'?email(input.backup):active.email
        await service.confirm(address,action,input.code)
        if(action==='add-key')return staff.start({...input,email:address},active.uid,raw)
        requireValid(address!==active.email)
        await pool.query('UPDATE member SET backup=$1 WHERE uid=$2',[address,active.uid])
        await audit(pool,active.uid,'backup-email','citizen')
        return {done:true}
      }
      throw Error('sign out first')
    }
    if(action==='login'){
      const uid=await service.credentials(email(input.email),input.password)
      return session.login(uid,portal,input.totp)
    }
    if(portal==='citizen'){
      if(action==='signup')return identity.signup(input)
      if(action==='reset')return identity.reset(input)
      if(action==='recover')return identity.recover(input)
      if(action==='google-start'){
        requireValid(config.googleId)
        const nonce=token()
        return {nonce,ticket:await service.stage('google',{nonce})}
      }
      if(action==='google')return identity.google(input,session.login)
      if(action==='link'||action==='complete')return identity.complete(input,session.login)
    } else {
      if(action==='confirm-totp'){
        const {uid,payload}=await service.take(input.ticket,'totp')
        requireValid(portal==='worker' && payload.operation.portal===portal)
        return staff.enroll(uid,payload.operation,null,null,{code:input.totp,encrypted:payload.encrypted})
      }
      if(['apply','activate','owner','emergency'].includes(action)){
        const address=email(input.email)
        const uid=await service.credentials(address,input.password)
        if(action!=='emergency')await service.confirm(address,action,input.code)
        if(action==='apply')return staff.apply(input,uid)
        return staff.start(input,uid)
      }
    }
    throw Error('unsupported action')
  }
}
