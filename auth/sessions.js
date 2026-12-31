import { row, token, requireValid, transaction } from './core.js'

export const durations={
  citizen:[7*86400,30*86400], worker:[1800,43200], oic:[900,28800], admin:[600,28800]
}
export const audit=(db,actor,action,target)=>db.query(
  'INSERT INTO security_log(actor,action,target) VALUES($1,$2,$3)',[actor,action,target])

export async function revoke(db,uid){
  await db.query('DELETE FROM portal_session WHERE uid=$1',[uid])
  await db.query('DELETE FROM ceremony WHERE uid=$1',[uid])
  await db.query('DELETE FROM session WHERE "userId"=$1',[uid])
}
export function sessions({pool},provider,factors) {
  async function resolve(db,uid,portal,chosen) {
    const profile=await row(db,`SELECT p.id AS profile,m.uid,m.factor IS NOT NULL AS totp,u.email,u.name,m.is_owner
      FROM member m JOIN "user" u ON u.id=m.uid JOIN civic.person c ON c.id=m.person
      JOIN civic.profile p ON p.person_id=m.person
      WHERE m.uid=$1 AND c.enabled AND p.kind=$2 AND u."emailVerified"`,
      [uid,portal==='citizen'?'personal':'professional'])
    requireValid(profile)
    if (portal!=='citizen') {
      const appointments=(await db.query(`SELECT id,city FROM civic.appointment WHERE profile_id=$1
        AND duty=$2 AND NOT suspended AND starts<=now() AND (ends IS NULL OR ends>now())
        AND ($3::uuid IS NULL OR id=$3)`,[profile.profile,portal,chosen||null])).rows
      requireValid(appointments.length===1)
      profile.appointment=appointments[0].id
      profile.city=appointments[0].city
    }
    return {...profile,portal}
  }
  async function start(uid,portal,appointment,method) {
    return transaction(pool,async db=>{
      const user=await resolve(db,uid,portal,appointment)
      if(portal==='admin'||portal==='oic') requireValid(method==='passkey')
      if(portal==='worker') requireValid(method==='totp')
      if(portal==='citizen' && method!=='passkey')
        requireValid(!await row(db,'SELECT id FROM passkey WHERE uid=$1',[uid]))
      const raw=token()
      await db.query(`INSERT INTO portal_session(ticket,uid,profile,appointment,portal,expires)
        VALUES($1,$2,$3,$4,$5,now()+$6*interval '1 second')`,
        [provider.digest(raw),uid,user.profile,user.appointment,portal,durations[portal][1]])
      await audit(db,uid,'login',portal)
      return {cookie:raw,role:portal}
    })
  }
  async function login(uid,portal,code,appointment) {
    const user=await resolve(pool,uid,portal,appointment)
    if(portal==='worker'){
      await transaction(pool,db=>factors.check(db,uid,code))
      return start(uid,portal,user.appointment,'totp')
    }
    if(portal!=='citizen'||(await factors.keys(uid)).length)
      return factors.begin(uid,{task:'login',portal,appointment:user.appointment})
    return start(uid,portal,null,'citizen')
  }
  async function current(raw,adminAllowed,active=false) {
    if(!raw)return null
    return transaction(pool,async db=>{
      const s=await row(db,`SELECT *,extract(epoch FROM now()-active) AS idle,
        extract(epoch FROM now()-rotated) AS age FROM portal_session
        WHERE ticket=$1 AND expires>now() FOR UPDATE`,[provider.digest(raw)])
      if(!s)return null
      if(s.idle>=durations[s.portal][0]){
        await db.query('DELETE FROM portal_session WHERE ticket=$1',[s.ticket])
        return null
      }
      requireValid(s.portal!=='admin'||adminAllowed)
      const user=await resolve(db,s.uid,s.portal,s.appointment)
      requireValid(user.profile===s.profile)
      if(active) {
        const rotate=s.age>=900
        if(rotate)user.cookie=token()
        await db.query(`UPDATE portal_session SET active=now(),ticket=$2,
          rotated=CASE WHEN $3 THEN now() ELSE rotated END WHERE ticket=$1`,
          [s.ticket,rotate?provider.digest(user.cookie):s.ticket,rotate])
      }
      return user
    })
  }
  return {start,login,current}
}
