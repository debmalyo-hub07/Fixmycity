// Disposable CI environment only. Do not print messages, OTPs, credentials or cookies.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {token} from './core.js'
import {setTimeout as sleep} from 'node:timers/promises'

const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const page=await browser.newPage()
page.setDefaultTimeout(12000)
const cdp=await page.context().newCDPSession(page)
const password=token(),email='owner@example.test'
const fill=(name,value)=>page.locator('[name="'+name+'"]').fill(value)
const click=text=>page.getByRole('button',{name:text,exact:true}).click()
async function key(){
  const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{
    protocol:'ctap2',transport:'usb',hasResidentKey:true,hasUserVerification:true,
    isUserVerified:true,automaticPresenceSimulation:true
  }})
  return authenticatorId
}
async function visit(path){
  const response=page.waitForResponse(r=>r.url().endsWith('/api/portal'))
  await page.goto('http://localhost:3000/'+path)
  assert.equal((await response).status(),200)
}
async function verify(purpose){
  const res=page.waitForResponse(r=>r.url().endsWith('/api/portal'))
  await click('Send code')
  assert.equal((await res).status(),200)
  for(let i=0;i<20;i++){
    const base='http://127.0.0.1:8025/api/v1/'
    const list=await (await fetch(base+'messages')).json()
    const id=list.messages?.[0]?.ID
    if(id){
      const message=await (await fetch(base+'message/'+id)).json()
      if(message.Text.includes('for '+purpose+' is ')){
        await fill('code',message.Text.match(/\b\d{6}\b/)[0])
        return
      }
    }
    await sleep(200)
  }
  throw Error('no matching synthetic mail')
}
async function submit(){
  await page.locator('button.solid').click()
}
async function credentials(){
  await fill('email',email)
  await fill('password',password)
}
try {
  await cdp.send('WebAuthn.enable')
  await visit('citizen/signup')
  await credentials()
  await fill('name','Test Owner')
  await fill('phone','9999999999')
  await fill('address','Test Lane')
  await verify('signup')
  await submit()
  await page.locator('output').waitFor()
  console.log('Local SMTP signup passed')
  await visit('citizen/login')
  await credentials()
  await submit()
  await page.getByText('Account security',{exact:true}).waitFor()
  await page.goto('http://localhost:3000/report')
  await page.getByRole('button',{name:'My reports'}).waitFor()
  await click('Blocked drains')
  await page.locator('textarea').fill('Example water backup near the sample market')
  await click('Add voice note')
  await page.getByRole('button',{name:/Stop · [1-9]/}).first().click()
  await page.locator('audio').waitFor()
  await click('Remove voice')
  await page.getByRole('button',{name:'Add voice note'}).waitFor()
  await click('Continue')
  await page.locator('select').selectOption('firsthand')
  await page.locator('.rsample').first().click()
  await page.getByText('Cleared · Rehearsal',{exact:true}).waitFor()
  await click('Continue')
  await page.locator('.rmap[data-rendered="yes"]').waitFor()
  await click('Market square')
  await click('Confirm this location')
  await click('Continue')
  await page.getByRole('checkbox').check()
  await click('Register test report')
  await page.getByText('Report registered',{exact:true}).waitFor()
  await page.getByText('Simulated result · Blocked drains',{exact:true}).waitFor()
  await visit('citizen/login')
  await click('Sign out')
  await page.getByText('Welcome back',{exact:true}).waitFor()
  console.log('Private report, sample upload, confirmed landmark and separate review passed')
  await visit('admin/owner')
  await credentials()
  await verify('owner')
  const first=await key()
  await submit()
  await page.getByText('Second passkey',{exact:true}).waitFor()
  await cdp.send('WebAuthn.removeVirtualAuthenticator',{authenticatorId:first})
  const second=await key()
  await submit()
  await page.locator('output').waitFor()
  const recovery=await page.locator('output').textContent()
  console.log('Two distinct virtual credentials enrolled')
  await visit('admin/login')
  await credentials()
  await submit()
  await page.getByText('Account security',{exact:true}).waitFor()
  await page.getByText('Invite staff',{exact:true}).click()
  await fill('email','officer@example.test')
  await page.locator('select').selectOption('oic')
  await fill('department','Drainage')
  await fill('designation','Officer')
  await fill('area','Test area')
  await submit()
  await page.locator('output').waitFor()
  console.log('Admin sign-in and action-bound passkey invitation passed')
  await visit('citizen/login')
  await page.getByText('Switch accounts?',{exact:true}).waitFor()
  await click('Sign out')
  await page.getByText('Welcome back',{exact:true}).waitFor()
  await visit('admin/login')
  await page.getByText('Welcome back',{exact:true}).waitFor()
  assert.ok(!(await page.context().cookies()).some(c=>c.name==='fmc_local'))
  console.log('Wrong portal denied and sign-out passed')
  await cdp.send('WebAuthn.removeVirtualAuthenticator',{authenticatorId:second})
  await visit('admin/emergency')
  await credentials()
  await fill('recovery',recovery)
  const replacement=await key()
  await submit()
  await page.getByText('Second passkey',{exact:true}).waitFor()
  await cdp.send('WebAuthn.removeVirtualAuthenticator',{authenticatorId:replacement})
  await key()
  await submit()
  await page.locator('output').waitFor()
  assert.ok(await page.locator('output').textContent()!==recovery)
  await visit('admin/login')
  await credentials()
  await submit()
  await page.getByText('Account security',{exact:true}).waitFor()
  console.log('Emergency key replacement and new login passed')
} finally {await browser.close()}
