import {z} from 'zod'
import {audit,revoke} from './sessions.js'
import {row,transaction,requireValid,token,field,email,match,secureHash} from './core.js'

export function staffService(config,service,factors,identity) {
  const {pool,ownerEmail,ownerCity}=config
  async function apply(input,uid) {
    const invite=await row(pool,`UPDATE invitation SET applicant=$1,state='applied'
      WHERE digest=$2 AND email=$3 AND duty=$4 AND state='invited' AND expires>now()
        AND issuer<>$1 RETURNING id`,[uid,service.digest(field(input.key)),email(input.email),input.portal])
    requireValid(invite)
    await audit(pool,uid,'applied',invite.id)
    return {done:true}
  }
  async function authorize(current,body,raw) {
    requireValid(current.portal==='admin')
    const request={task:'decision',session:service.digest(raw),city:current.city,action:body.action}
    if(body.action==='invite'){
      const duty=z.enum(['admin','worker','oic']).parse(body.duty)
      requireValid(duty!=='admin'||current.is_owner)
      Object.assign(request,{duty,address:email(body.email),area:field(body.area),designation:field(body.designation),
        department:duty==='admin'?null:field(body.department),
        supervisor:duty==='worker'?z.uuid().parse(body.supervisor):null})
    } else request.id=z.uuid().parse(body.id)
    return factors.begin(current.uid,request)
  }
  async function decide(current,raw,action) {
    requireValid(current?.portal==='admin' && current.city===action.city && service.digest(raw)===action.session)
    return transaction(pool,async db=>{
      if(action.action==='invite'){
        const key=token()
        if(action.supervisor) requireValid(await row(db,`SELECT id FROM civic.appointment
          WHERE id=$1 AND city=$2 AND department=$3 AND duty='oic' AND NOT suspended
          AND starts<=now() AND (ends IS NULL OR ends>now())`,[action.supervisor,action.city,action.department]))
        const invite=await row(db,`INSERT INTO invitation(digest,issuer,email,duty,city,department,supervisor,designation,area,expires)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,now()+interval '48 hours') RETURNING id`,
          [service.digest(key),current.uid,action.address,action.duty,action.city,action.department,action.supervisor,action.designation,action.area])
        await audit(db,current.uid,'invite',invite.id)
        return {key}
      }
      const invite=await row(db,`UPDATE invitation SET state=$1,approver=$2 WHERE id=$3 AND city=$4
        AND (duty<>'admin' OR $5) AND applicant IS DISTINCT FROM $2 AND expires>now()
        AND (state='applied' OR ($1='revoked' AND state IN ('invited','approved'))) RETURNING id`,
        [action.action==='approve'?'approved':'revoked',current.uid,action.id,action.city,current.is_owner])
      requireValid(invite)
      await audit(db,current.uid,action.action,invite.id)
      return {done:true}
    })
  }
  async function start(input,uid,raw) {
    const address=email(input.email)
    const user=await identity.find(address)
    const op={task:'enroll',address,portal:input.portal,mode:input.action}
    if(input.action==='owner'){
      requireValid(address===ownerEmail && ownerCity && input.portal==='admin' &&
        !await row(pool,'SELECT uid FROM member WHERE is_owner'))
      op.city=ownerCity
    } else if(input.action==='emergency'){
      requireValid(input.portal==='admin' && user.is_owner && await match(user.recovery,field(input.recovery)))
      op.previous=user.recovery
    } else if(input.action==='add-key'){
      requireValid(input.portal==='citizen' && !user.is_owner)
      op.session=service.digest(raw)
    } else {
      const invite=await row(pool,`SELECT * FROM invitation WHERE applicant=$1 AND state='approved'
        AND digest=$2 AND expires>now() AND duty=$3 AND email=$4`,[uid,service.digest(field(input.key)),input.portal,address])
      requireValid(invite)
      op.invitation=invite.id
      if(input.portal==='worker')return factors.setup(uid,address,op)
    }
    return factors.begin(uid,op)
  }
  async function enroll(uid,op,credential,raw,totp) {
    const needsPair=op.mode==='owner'||op.mode==='emergency'
    if(needsPair && !op.first){
      return factors.begin(uid,{...op,first:credential})
    }
    const recovery=needsPair?token():null
    const hashed=needsPair?await secureHash(recovery):null
    return transaction(pool,async db=>{
      const member=await row(db,'SELECT * FROM member WHERE uid=$1 FOR UPDATE',[uid])
      if(op.mode==='add-key'){
        requireValid(op.session===service.digest(raw) && !member.is_owner)
        requireValid(!await row(db,"SELECT id FROM civic.profile WHERE person_id=$1 AND kind='professional'",[member.person]))
      }
      if(op.mode==='emergency'){
        requireValid(member.is_owner && member.recovery===op.previous)
        await db.query('DELETE FROM passkey WHERE uid=$1',[uid])
      }
      if(needsPair){
        requireValid(op.first.id!==credential.id)
        requireValid(op.mode==='emergency'||!member.is_owner)
        await db.query('UPDATE member SET recovery=$1,is_owner=true WHERE uid=$2',[hashed,uid])
      }
      if(totp)await factors.check(db,uid,totp.code,totp.encrypted)
      else for(const key of [op.first,credential].filter(Boolean))
        await db.query('INSERT INTO passkey(id,uid,public_key,counter) VALUES($1,$2,$3,$4)',
          [key.id,uid,Buffer.from(key.publicKey,'base64'),key.counter])
      if(op.mode==='owner'||op.invitation){
        let city=op.city,department=null
        if(op.invitation){
          const invite=await row(db,`UPDATE invitation SET state='active' WHERE id=$1 AND applicant=$2
            AND state='approved' AND expires>now() RETURNING *`,[op.invitation,uid])
          requireValid(invite)
          city=invite.city
          department=invite.department
        }
        const profile=await row(db,`INSERT INTO civic.profile(person_id,kind)
          VALUES($1,'professional') RETURNING id`,[member.person])
        await db.query('INSERT INTO civic.appointment(profile_id,city,department,duty) VALUES($1,$2,$3,$4)',
          [profile.id,city,department,op.portal])
      }
      await revoke(db,uid)
      await audit(db,uid,op.mode,op.portal)
      return {done:true,clear:true,recovery}
    })
  }
  return {apply,authorize,decide,start,enroll}
}
