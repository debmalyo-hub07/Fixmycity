import { randomUUID } from 'node:crypto'
import { field, email, password, secureHash, match, row, transaction, requireValid, token } from './core.js'
import { revoke, audit } from './sessions.js'

export function identities({pool},service) {
  async function find(address) {
    return row(pool,`SELECT u.id AS uid,u.email,u.name,m.person,m.backup,m.recovery,m.is_owner
      FROM "user" u JOIN member m ON m.uid=u.id WHERE u.email=$1`,[address])
  }
  async function signup(input,googleSub) {
    const address=email(input.email)
    const name=field(input.name,90),phone=field(input.phone,24),addressLine=field(input.address,350)
    requireValid(/^\+?[0-9]{8,15}$/.test(phone))
    if(!googleSub) {
      password(input.password)
      await service.confirm(address,'signup',input.code)
    }
    const recovery=token()
    const digest=await secureHash(recovery)
    const created=await service.auth.api.signUpEmail({body:{
      email:address,name,password:googleSub?token():input.password
    }})
    const uid=created.user.id
    await transaction(pool,async db=>{
      requireValid(await row(db,'UPDATE "user" SET "emailVerified"=true WHERE id=$1 AND NOT "emailVerified" RETURNING id',[uid]))
      if(googleSub){
        await db.query('DELETE FROM account WHERE "userId"=$1',[uid])
        await db.query(`INSERT INTO account(id,"userId","providerId","accountId") VALUES($1,$2,'google',$3)`,
          [randomUUID(),uid,googleSub])
      }
      const {id}=await row(db,'INSERT INTO civic.person DEFAULT VALUES RETURNING id')
      await db.query("INSERT INTO civic.profile(person_id,kind) VALUES($1,'personal')",[id])
      await db.query('INSERT INTO member(uid,person,phone,address,recovery) VALUES($1,$2,$3,$4,$5)',
        [uid,id,phone,addressLine,digest])
      await audit(db,uid,'signup','citizen')
    })
    return {recovery}
  }
  async function google(input,login) {
    const {payload}=await service.take(input.ticket,'google')
    const verified=await service.google(input.credential,payload.nonce)
    const linked=await row(pool,`SELECT "userId" AS uid FROM account WHERE "providerId"='google' AND "accountId"=$1`,[verified.sub])
    if(linked)return login(linked.uid,'citizen')
    const user=await find(verified.email)
    const step=user?'link':'complete'
    return {step,email:verified.email,verifyEmail:!verified.email.endsWith('@gmail.com'),
      ticket:await service.stage(step,verified,user?.uid)}
  }
  async function complete(input,login) {
    const {uid,payload}=await service.take(input.ticket,input.action)
    const address=payload.email
    if(!address.endsWith('@gmail.com'))await service.confirm(address,'google',input.code)
    if(input.action==='complete')return signup({...input,email:address},payload.sub)
    requireValid(uid && (await service.credentials(address,input.password))===uid)
    await transaction(pool,async db=>{
      await db.query(`INSERT INTO account(id,"userId","providerId","accountId") VALUES($1,$2,'google',$3)`,
        [randomUUID(),uid,payload.sub])
      await audit(db,uid,'linked','google')
    })
    return login(uid,'citizen')
  }
  async function reset(input) {
    const address=email(input.email)
    const next=await secureHash(password(input.password))
    await service.confirm(address,'reset',input.code)
    const user=await find(address)
    requireValid(user)
    await transaction(pool,async db=>{
      await db.query(`INSERT INTO account(id,"userId","providerId","accountId",password)
        VALUES($1,$2,'credential',$2,$3) ON CONFLICT ("userId","providerId")
        DO UPDATE SET password=excluded.password,"updatedAt"=now()`,[randomUUID(),user.uid,next])
      await revoke(db,user.uid)
      await audit(db,user.uid,'password-reset','credentials')
    })
    return {done:true}
  }
  async function recover(input) {
    const old=email(input.email),backup=email(input.backup),next=email(input.replacement)
    const user=await find(old)
    requireValid(user && user.backup===backup && old!==next && await match(user.recovery,field(input.recovery)))
    await service.confirm(backup,'backup-recovery',input.backupCode)
    await service.confirm(next,'replacement',input.code)
    const recovery=token(),digest=await secureHash(recovery)
    await transaction(pool,async db=>{
      // Never let citizen mailbox recovery replace a staff identity.
      requireValid(!await row(db,"SELECT id FROM civic.profile WHERE person_id=$1 AND kind='professional'",[user.person]))
      requireValid(await row(db,`UPDATE member SET recovery=$1,backup=NULL
        WHERE uid=$2 AND recovery=$3 AND backup=$4 RETURNING uid`,[digest,user.uid,user.recovery,backup]))
      await db.query('UPDATE "user" SET email=$1 WHERE id=$2',[next,user.uid])
      await db.query('DELETE FROM account WHERE "userId"=$1',[user.uid])
      await revoke(db,user.uid)
      await audit(db,user.uid,'mailbox-recovery','citizen')
    })
    return {recovery}
  }
  return {find,signup,google,complete,reset,recover}
}
