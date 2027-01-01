'use client'
import { useState,useEffect,useRef } from 'react'
import { startAuthentication,startRegistration } from '@simplewebauthn/browser'

const roles={citizen:'Citizen',worker:'Worker',oic:'Officer in charge',admin:'Administrator'}
const headings={login:'Welcome back',signup:'Create an account',reset:'Set a password',recover:'Recover your account',
  owner:'Set up first admin',emergency:'Restore admin access',apply:'Staff application',activate:'Activate your role',
  complete:'Complete your profile',link:'Confirm your password',totp:'Set up your authenticator',create:'Register another device'}
const actionLabel={login:'Sign in',signup:'Create account',apply:'Send application',reset:'Save new password',recover:'Recover account',
  owner:'Register first passkey',emergency:'Replace passkeys',activate:'Start enrollment',complete:'Create account',link:'Link Google account',totp:'Verify code'}
async function post(portal,action,fields={}){
  const response=await fetch('/api/portal',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...fields,portal,action})})
  const data=await response.json()
  if(data.offline)throw Error('This preview is offline. Start the local authentication rehearsal to continue.')
  if(!response.ok)throw Error('Verification failed. Check your details, code and portal, then try again.')
  return data
}
function Field({label,name,type='text',autoComplete='off',...props}){
  return <label>{label}<input name={name} type={type} autoComplete={autoComplete} required maxLength={128} {...props}/></label>
}
function Password({fresh=false}){
  const [show,toggle]=useState(false)
  return <label>{fresh?'New password':'Password'}<span className="password">
    <input name="password" required minLength={15} maxLength={128} type={show?'text':'password'}
      autoComplete={fresh?'new-password':'current-password'} placeholder={fresh?'At least 15 characters':'Enter your password'}/>
    <button type="button" className="eye" onClick={()=>toggle(!show)} aria-label={show?'Hide password':'Show password'}>
      <svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.4"/>{show&&<path d="M3 3L21 21"/>}</svg></button>
  </span></label>
}

function Code({send,purpose,source='email',name='code',label='Email code'}){
  return <div className="otp"><Field label={label} name={name} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}/>
    <button type="button" onClick={e=>send(e,purpose,source)}>Send code</button></div>
}

export default function Portal({portal,initial}){
  const [state,set]=useState({}),[flow,step]=useState({step:initial}),[message,note]=useState(''),[busy,wait]=useState(false)
  const googleButton=useRef(null)
  const screen=flow.step,citizen=portal==='citizen',login=screen==='login'
  const home='/'+portal+'/login'
  const data=form=>Object.fromEntries(new FormData(form))
  async function refresh(){
    try{set(await post(portal,'status'))}catch{set({offline:true})}
  }
  useEffect(()=>{
    refresh()
    const channel=new BroadcastChannel('fmc-sign-out')
    channel.onmessage=()=>location.replace(home)
    let last=Date.now()
    const touch=()=>{
      if(!state.signedIn||Date.now()-last<30000)return
      last=Date.now()
      post(portal,'activity').then(set).catch(()=>location.replace(home))
    }
    const timer=setInterval(()=>{if(state.signedIn)refresh()},60000)
    window.addEventListener('keydown',touch)
    window.addEventListener('pointerdown',touch)
    return ()=>{channel.close();clearInterval(timer);window.removeEventListener('keydown',touch);window.removeEventListener('pointerdown',touch)}
  },[state.signedIn])
  useEffect(()=>{
    if(!state.googleId||!googleButton.current||!login||!citizen)return
    let stopped=false
    const script=document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    script.onload=async()=>{
      if(stopped)return
      try{
        const {nonce,ticket}=await post(portal,'google-start')
        window.google.accounts.id.initialize({client_id:state.googleId,nonce,
          callback:({credential})=>run('google',{credential,ticket})})
        window.google.accounts.id.renderButton(googleButton.current,{theme:'outline',size:'large'})
      }catch{note('Google sign-in is unavailable.')}
    }
    document.head.append(script)
    return ()=>{stopped=true;script.remove()}
  },[state.googleId,login])
  async function run(action,body={}){
    if(busy)return
    wait(true);note('')
    try{
      let result=await post(portal,action,body)
      if(result.step==='authenticate'||result.step==='create'){
        const verify=result.step==='create'?startRegistration:startAuthentication
        const response=await verify({optionsJSON:result.options})
        result=await post(portal,'finish',{ticket:result.ticket,response})
      }
      if(result.recovery||result.key){step({step:'saved',...result});return}
      if(result.step){step(result);return}
      if(result.sent){note('Check your inbox. The code expires in five minutes.');return}
      if(result.clear){
        const channel=new BroadcastChannel('fmc-sign-out')
        channel.postMessage('signed-out');channel.close()
        location.replace(home);return
      }
      if(result.role){location.replace(home);return}
      if(!state.signedIn){step({step:'login'});note('Request completed. Sign in to continue.')}
      else{note('Changes saved.');await refresh()}
    }catch(error){
      note(error.message.includes('Verification failed')||error.message.includes('preview is offline')?error.message:'Could not finish. Restart the request and try again.')
    }finally{wait(false)}
  }
  const send=(event,purpose,field='email')=>run('send',{purpose,email:data(event.currentTarget.form)[field]||state.email})
  const submit=action=>e=>{e.preventDefault();run(action,{...data(e.currentTarget),ticket:flow.ticket})}
  const go=path=><a href={'/'+portal+'/'+path}>{headings[path]}</a>
  let content
  if(flow.recovery||flow.key)content=<><h1>{flow.key?'Invitation key':'Save your recovery code'}</h1>
    <p>{flow.key?'Give this single-use key privately to the invited person.':'Store this code offline. You will only see it once.'}</p>
    <output>{flow.key||flow.recovery}</output><a href={home}>Return to portal</a></>
  else if(state.wrongPortal)content=<><h1>Switch accounts?</h1><p>You’re signed in as {roles[state.role]}. Sign out before changing portals.</p><a href={'/'+state.role+'/login'}>Return to your account</a><button onClick={()=>run('logout')}>Sign out</button></>
  else if(state.signedIn)content=<><h1>Account security</h1><p>{state.name} · {state.email}</p>
    {citizen&&<a className="solid" href="/report">My reports</a>}
    <h3>Signed-in devices</h3>{state.devices.map(d=><div className="device" key={d.id}>
      <span>{roles[d.portal]} · {d.current?'This device':new Date(d.active).toLocaleString()}</span>
      <button onClick={()=>run(d.current?'logout':'end-session',{id:d.id})}>Sign out</button></div>)}
    <button onClick={()=>run('logout-all')}>Sign out everywhere</button>
    {citizen&&['backup','add-key'].map(a=><details key={a}><summary>{a==='backup'?'Verify a backup email':'Add a passkey'}</summary>
      <form onSubmit={submit(a)}>{a==='backup'&&<Field label="Backup email" type="email" name="backup"/>}
        <Password/><Code send={send} purpose={a} source={a==='backup'?'backup':'email'}/><button className="solid">Verify</button></form></details>)}
    {portal==='admin'&&<>
      <details><summary>Invite staff</summary><form onSubmit={submit('invite')}>
        <Field label="Invited email" type="email" name="email"/>
        <label>Role<select name="duty"><option value="worker">Worker</option><option value="oic">Officer in charge</option><option value="admin">Administrator</option></select></label>
        <Field label="Department (except admin)" name="department" required={false}/>
        <Field label="Primary OIC appointment ID (workers)" name="supervisor" required={false}/>
        <Field label="Designation" name="designation"/><Field label="Service area" name="area"/>
        <button className="solid">Verify and issue key</button></form></details>
      {state.invites.map(i=><section key={i.id}><p>{i.email} · {i.duty} · {i.designation} · {i.area} · {i.state}</p>
        {i.state==='applied'&&<button onClick={()=>run('approve',{id:i.id})}>Approve</button>}
        <button onClick={()=>run('revoke',{id:i.id})}>Revoke</button></section>)}
    </>}</>
  else if(screen==='create')content=<><h1>Second passkey</h1><p>Use a separate device or security key.</p><button className="solid" onClick={async()=>{
    try{const response=await startRegistration({optionsJSON:flow.options});await run('finish',{ticket:flow.ticket,response})}catch{note('Try a different authenticator.')}
  }}>Register second passkey</button></>
  else if(screen==='totp')content=<><h1>{headings.totp}</h1><img width="166" height="166" src={flow.qr} alt="Scan this QR code in your authenticator app"/>
    <form onSubmit={submit('confirm-totp')}><Field name="totp" label="Authenticator code"/><button className="solid">Activate</button></form></>
  else content=<>
    <h1>{headings[screen]}</h1>
    <p>{login?citizen?'Sign in to report an issue or track a repair.':'Use your approved staff account.':screen==='apply'?'Use your verified citizen identity and invitation key. An administrator must approve access.':screen==='link'?'Confirm your existing account before connecting Google.':screen==='reset'?'Verify your email to create or reset a password.':screen==='recover'?'Use your saved recovery code and verified backup email.':'Verify your identity to continue.'}</p>
    <form key={screen} onSubmit={submit(screen)}>
      {['signup','complete'].includes(screen)&&<><Field label="Full name" name="name" autoComplete="name"/><Field label="Phone number" type="tel" name="phone" autoComplete="tel"/><Field label="Address" name="address" autoComplete="street-address" maxLength={350}/></>}
      <Field label="Email address" type="email" placeholder="you@example.com" name="email" defaultValue={flow.email} readOnly={!!flow.email} autoComplete="username"/>
      {!['complete','recover'].includes(screen)&&<Password fresh={['signup','reset'].includes(screen)}/>}
      {login&&portal==='worker'&&<Field label="Authenticator code" name="totp" maxLength={6}/>}
      {['apply','activate'].includes(screen)&&<Field name="key" label="Invitation key"/>}
      {['emergency','recover'].includes(screen)&&<Field name="recovery" label="Offline recovery code"/>}
      {screen==='recover'&&<><Field name="backup" label="Backup email" type="email"/><Code send={send} purpose="backup-recovery" source="backup" name="backupCode" label="Backup code"/>
        <Field name="replacement" label="New email" type="email"/><Code send={send} purpose="replacement" source="replacement" label="New email code"/></>}
      {['signup','apply','owner','reset','activate'].includes(screen)&&<Code send={send} purpose={screen}/>}
      {flow.verifyEmail&&<Code send={send} purpose="google"/>}
      {login&&citizen&&<div className="forgot"><a href="/citizen/reset">Forgot password?</a></div>}
      <button disabled={busy} className="solid">{busy?'Please wait…':actionLabel[screen]}<span aria-hidden="true">→</span></button>
    </form>
    {login&&citizen&&<>
      <div className="divider">or</div>
      <div ref={googleButton}>{!state.googleId&&<button className="google" type="button" onClick={()=>note('Google sign-in needs a verified client ID. This preview uses no live accounts.')}><b>G</b> Continue with Google</button>}</div>
      <div className="join">New to FixMyCity? {go('signup')}</div>
    </>}
    {!login&&<a href={home}>Back to sign in</a>}
    {screen==='reset'&&go('recover')}
    {login&&!citizen&&<nav>{go('apply')}{go('activate')}{portal==='admin'&&go('emergency')}</nav>}
  </>
  return <div className="panel"><div className="inner">
    <nav className="tabs" aria-label="Access portals">{Object.keys(roles).map(r=><a key={r} aria-current={r===portal?'page':undefined} href={'/'+r+'/login'}>{r==='oic'?'OIC':r==='admin'?'Admin':roles[r]}</a>)}</nav>
    <div className="form"><div className="eyebrow">{roles[portal]} portal</div>{content}
      {message&&<p role="status">{message}</p>}</div>
    <footer><span aria-hidden="true">◈</span> {state.offline?'Offline preview · Use sample details only':'Local rehearsal · Use sample details only'}</footer>
  </div></div>
}
