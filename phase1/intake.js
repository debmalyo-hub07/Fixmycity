import {randomUUID as uuid} from 'node:crypto'
import {fixture} from './fixtures.js'

function check(ok, reason) {
  if (!ok) throw Error(reason)
}

// Two adjacent synthetic rectangles. Compare with the PostGIS CI probe.
export function zone(pin) {
  check(Array.isArray(pin) && pin.length===2 && pin.every(Number.isFinite),'pin')
  const [x,y]=pin
  if (x<0 || x>2 || y<0 || y>1) return 'outside'
  return x===1 ? 'review' : x<1 ? 'west' : 'east'
}

// Trusted local harness controls actor and simulated services. No network transport.
export class Trial {
  #cases = new Map()
  #tickets = new Map()
  #objects = new Map()
  #jobs = new Map()
  #tail = Promise.resolve()
  used = 0
  paused = false
  get pending(){ return this.#jobs.size }

  constructor({storage='memory', quota=4*1024*1024, now=Date.now,
    screen=async ()=>'unavailable'}={}) {
    check(storage==='memory' && !Object.keys(process.env).some(k=>/^(CLOUDFLARE_)?R2_/i.test(k)), 'remote disabled')
    this.now=now
    this.screen=screen
    this.quota=quota
  }

  draft(owner) {
    const id=uuid()
    this.#cases.set(id,{owner,items:[]})
    return id
  }

  #owned(actor,id) {
    check(!this.paused,'paused')
    const d=this.#cases.get(id)
    check(d && d.owner===actor,'denied')
    return d
  }

  status(actor,id) {
    const d=this.#owned(actor,id)
    return {receipt:d.receipt,zone:d.zone,training:false,mode:'fixture',
      screening:d.items.map(i=>i.state),category:d.category}
  }

  // Simulated challenge issuer. Bound to host, purpose, actor and time.
  challenge(actor,action='upload',host='localhost') {
    const token=uuid()
    this.#tickets.set(token,{actor,action,host,expires:this.now()+300000})
    return token
  }

  grant(actor,id,token) {
    const d=this.#owned(actor,id)
    check(!d.busy && !d.receipt,'locked')
    const t=this.#tickets.get(token)
    this.#tickets.delete(token)
    check(t && t.action==='upload' && t.host==='localhost' &&
      t.actor===actor && t.expires>this.now(),'challenge')
    const key=uuid()
    this.#tickets.set(key,{actor,id,expires:this.now()+60000})
    return key
  }

  upload(actor,id,key,sourceId,source='firsthand') {
    const d=this.#owned(actor,id)
    const g=this.#tickets.get(key)
    check(g && g.actor===actor && g.id===id && g.expires>this.now(),'grant')
    check(!d.busy && !d.receipt,'locked')
    this.#tickets.delete(key)
    check(['firsthand','supporting'].includes(source),'source')
    const active=d.items
    check(!active.some(i=>i.sourceId===sourceId),'duplicate')
    check(sourceId==='voice' || active.filter(i=>i.sourceId!=='voice').length<3,'limit')
    const bytes=fixture(sourceId)
    check(this.used+bytes.length<=this.quota,'quota')
    this.#objects.set(key,bytes)
    this.used+=bytes.length
    d.items.push({key,sourceId,source,state:'pending'})
  }

  removeBlocked(actor,id) {
    const d=this.#owned(actor,id)
    check(!d.busy && !d.receipt,'locked')
    d.items=d.items.filter(i=>i.state!=='blocked')
  }

  async submit(actor,id,pin) {
    const d=this.#owned(actor,id)
    if (d.receipt) return this.status(actor,id)
    const area=zone(pin)
    if (d.busy) return d.busy
    // Serialize safety work across drafts. Never wait for category work here.
    const work=this.#tail.then(async ()=>{
      for (const item of d.items) {
        if (item.state!=='pending') continue
        this.#owned(actor,id)
        const result=await this.screen(item.sourceId)
        this.#owned(actor,id)
        if (result==='blocked') {
          this.used-=this.#objects.get(item.key).length
          this.#objects.delete(item.key)
          item.state='blocked'
        } else if (result==='clear') item.state='clear'
        else return this.status(actor,id)
      }
      this.#owned(actor,id)
      if (d.items.every(i=>i.state==='clear') &&
          d.items.some(i=>i.sourceId!=='voice' && i.source==='firsthand')) {
        d.receipt='SAMPLE-'+uuid()
        d.zone=area
        d.category='pending'
        this.#jobs.set(d.receipt,d)
      }
      return this.status(actor,id)
    })
    d.busy=work.finally(()=>{d.busy=null})
    this.#tail=d.busy.catch(()=>{})
    return d.busy
  }

  deliver(receipt,result) {
    check(!this.paused,'paused')
    const d=this.#jobs.get(receipt)
    if (!d || result!=='classified') return false
    this.#jobs.delete(receipt)
    d.category='suggestion'
    return true
  }
}
