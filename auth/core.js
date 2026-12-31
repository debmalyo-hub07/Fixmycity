import { betterAuth } from 'better-auth'
import { hash, verify } from '@node-rs/argon2'
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { OAuth2Client } from 'google-auth-library'

export const token = () => randomBytes(32).toString('base64url')
export const email = value => z.email().max(254).parse(value?.trim().toLowerCase())
export const field = (value, max=128) => z.string().trim().min(1).max(max).parse(value)
export const password = value => z.string().min(15).max(128).parse(value)
export const secureHash = value => hash(value,{memoryCost:19456,timeCost:2,parallelism:1})
export const match = (digest,value) => verify(digest,value)
export function requireValid(ok) {
  if (!ok) throw new Error('verification failed')
}
export async function transaction(pool,fn) {
  const db=await pool.connect()
  try {
    await db.query('BEGIN')
    const value=await fn(db)
    await db.query('COMMIT')
    return value
  } catch(error) {
    await db.query('ROLLBACK')
    throw error
  } finally { db.release() }
}
export async function row(db,sql,values=[]) {
  return (await db.query(sql,values)).rows[0]
}
export function providers({pool,secret,origin,send,googleId}) {
  requireValid(secret?.length>=32)
  const auth=betterAuth({
    database:pool,secret,baseURL:origin,telemetry:{enabled:false},
    logger:{disabled:true},
    emailAndPassword:{enabled:true,autoSignIn:false,minPasswordLength:15,maxPasswordLength:128,
      password:{hash:secureHash,verify:({hash,password})=>match(hash,password)}},
    account:{accountLinking:{enabled:false}},
    trustedOrigins:[origin]
  })
  const digest = (...parts) => createHmac('sha256',secret).update(JSON.stringify(parts)).digest('hex')
  async function limit(key,maximum,seconds) {
    const hit=await row(pool,`INSERT INTO throttle VALUES($1,1,now()+$2*interval '1 second')
      ON CONFLICT(bucket) DO UPDATE SET
        hits=CASE WHEN throttle.expires<=now() THEN 1 ELSE throttle.hits+1 END,
        expires=CASE WHEN throttle.expires<=now() THEN excluded.expires ELSE throttle.expires END
      RETURNING hits`,[digest('limit',key),seconds])
    requireValid(hit.hits<=maximum)
  }
  async function issue(address,purpose) {
    await limit(['mail',address],8,3600)
    const key=digest('otp',address,purpose)
    const code=String(randomInt(1000000)).padStart(6,'0')
    const proof=digest(key,code)
    const saved=await row(pool,`INSERT INTO challenge(subject,proof,expires) VALUES($1,$2,now()+interval '5 minutes')
      ON CONFLICT(subject) DO UPDATE SET proof=excluded.proof,expires=excluded.expires,sent=now(),attempts=0
      WHERE challenge.sent<=now()-interval '60 seconds' RETURNING subject`,[key,proof])
    requireValid(saved)
    try {await send(address,code,purpose)}
    catch {
      await pool.query('DELETE FROM challenge WHERE subject=$1 AND proof=$2',[key,proof])
      throw Error('delivery unavailable')
    }
  }
  async function confirm(address,purpose,code) {
    const key=digest('otp',address,purpose)
    const proof=digest(key,z.string().regex(/^\d{6}$/).parse(code))
    const hit=await row(pool,`UPDATE challenge SET attempts=attempts+1,
      expires=CASE WHEN proof=$2 THEN '-infinity'::timestamptz ELSE expires END
      WHERE subject=$1 AND expires>now() AND attempts<5 RETURNING proof`,[key,proof])
    requireValid(hit && timingSafeEqual(Buffer.from(hit.proof),Buffer.from(proof)))
  }
  async function stage(purpose,payload,uid=null) {
    const key=token()
    await pool.query('INSERT INTO ceremony(digest,uid,purpose,payload) VALUES($1,$2,$3,$4)',
      [digest(key),uid,purpose,JSON.stringify(payload)])
    return key
  }
  async function take(key,purpose) {
    const state=await row(pool,`DELETE FROM ceremony WHERE digest=$1 AND purpose=$2 AND expires>now()
      RETURNING uid,payload`,[digest(field(key)),purpose])
    requireValid(state)
    return state
  }
  async function google(credential,nonce) {
    requireValid(googleId)
    const ticket=await new OAuth2Client(googleId).verifyIdToken({idToken:credential,audience:googleId})
    const claims=ticket.getPayload()
    requireValid(claims?.email_verified===true && claims.nonce===nonce && claims.sub)
    return {email:email(claims.email),sub:claims.sub}
  }
  async function credentials(address,value) {
    await limit(['password',address],10,900)
    const result=await auth.api.signInEmail({body:{email:address,password:password(value)}})
    requireValid(result.token)
    // Never expose a Better Auth session or mount its generic endpoints.
    const consumed=await row(pool,'DELETE FROM session WHERE token=$1 RETURNING "userId" AS uid',[result.token])
    requireValid(consumed?.uid===result.user.id && result.user.emailVerified)
    return consumed.uid
  }
  return {auth,digest,limit,issue,confirm,stage,take,credentials,google}
}
