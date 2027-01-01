'use client'
import {useEffect,useRef,useState} from 'react'
import {useForm} from 'react-hook-form'
import {QueryClient,QueryClientProvider,useQuery} from '@tanstack/react-query'
import * as Dialog from '@radix-ui/react-dialog'
import {motion} from 'motion/react'
import {ArrowRight,ArrowLeft,Camera,Upload,Check,MapPin,ShieldCheck,Trash2,FileText,Images,ClipboardCheck,
  Lightbulb,Trash,Waves,Construction,TrafficCone,Ellipsis,FolderOpen,X,Plus,Building2} from 'lucide-react'
import Location from './location'
import Voice from './voice'

const initial={category:'',description:'',explanation:'',landmark:'',pin:null,confirmed:false,staff:false}
const steps=['Issue','Evidence','Location','Review']
const icons=[FileText,Images,MapPin,ClipboardCheck]
const titles=['What did you spot?','Add your evidence','Where did it happen?','Check your report']
const popular=[['Potholes',TrafficCone],['Blocked drains',Waves],['Broken streetlights',Lightbulb],
 ['Overflowing dustbins',Trash],['Damaged roads',Construction]]
const stamp=t=>new Date(t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})
async function post(data){
  const res=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'})
  if(!res.ok)throw Error((await res.json()).error)
  return data.action==='read'?res.blob():res.json()
}
function send(info,files,progress){
  return new Promise((resolve,reject)=>{
    const req=new XMLHttpRequest(),form=new FormData()
    for(const [k,v] of Object.entries(info))form.append(k,v)
    for(const file of files)form.append('file',file)
    req.open('POST','/api/report')
    req.responseType='json'
    req.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.round(e.loaded*100/e.total))}
    req.onerror=req.ontimeout=()=>reject(Error('Upload interrupted. Reopen the draft to check what arrived.'))
    req.timeout=45000
    req.onload=()=>req.status===200?resolve(req.response):reject(Error(req.response?.error||'Upload unavailable.'))
    req.send(form)
  })
}
function Preview({draft,file}){
  const [url,set]=useState('')
  useEffect(()=>{
    if(file.state!=='clear')return
    let closed=false,src
    post({action:'read',id:draft,file:file.id}).then(blob=>{if(!closed){src=URL.createObjectURL(blob);set(src)}}).catch(()=>set('error'))
    return ()=>{closed=true;if(src)URL.revokeObjectURL(src)}
  },[draft,file.id,file.state])
  if(!url)return null
  if(url==='error')return <small>Preview unavailable</small>
  return file.origin==='voice'?<audio controls src={url}/>:<img width="76" height="56" src={url} alt="Cleared sample"/>
}
function Samples({upload}){
  const {data,error}=useQuery({queryKey:['samples'],queryFn:()=>post({action:'samples'}),retry:false})
  return <details open><summary>Try generated test images</summary>
    <p>Only these fixtures can pass the simulated safety check. Use the source selector above to test each scenario.</p>
    <div className="rrow">{data?.samples.map(s=><button className="rsample" key={s.key} onClick={async()=>{
      const blob=await (await fetch(s.src)).blob()
      upload([new File([blob],'example.png',{type:'image/png'})])
    }}><img src={s.src} alt=""/>{s.label}</button>)}</div>{error&&<p>{error.message}</p>}</details>
}
function Dossiers({data,open,create,appeal}){
  const [reason,set]=useState('')
  return <Dialog.Root><Dialog.Trigger className="rchip"><FolderOpen/> My reports</Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="rshade"/><Dialog.Content className="rpanel">
      <div className="rrow"><Dialog.Title>Your reports</Dialog.Title><Dialog.Close aria-label="Close"><X/></Dialog.Close></div>
      <Dialog.Description>Private rehearsal records on this device’s local server.</Dialog.Description>
      <Dialog.Close onClick={create}><Plus/> New draft</Dialog.Close>
      {data.drafts?.map(d=><Dialog.Close className="rentry" key={d.id} onClick={()=>open(d.id)}>
        {d.category||'Untitled'} · {d.receipt?'Receipt '+d.receipt.slice(0,8):'Draft'}<small>Expires {stamp(d.expires)}</small></Dialog.Close>)}
      {data.incidents?.length>0&&<h3>Safety decisions</h3>}
      {data.incidents?.map(i=><details key={i.id}><summary>{stamp(i.logged)} · {i.reversed?'Reversed':i.appeal?'Review requested':'Safety block'}</summary>
        {!i.appeal&&!i.reversed&&<><textarea aria-label="Reason for appeal" maxLength={500} value={reason} onChange={e=>set(e.target.value)}/>
        <Dialog.Close disabled={reason.trim().length<5} onClick={()=>{appeal(i.id,reason);set('')}}>Request review</Dialog.Close></>}</details>)}
    </Dialog.Content></Dialog.Portal></Dialog.Root>
}

export default function Reporter(){
  const [client]=useState(()=>new QueryClient())
  return <QueryClientProvider client={client}><Wizard/></QueryClientProvider>
}
function Wizard(){
  const [data,setData]=useState({}),[step,go]=useState(0),[origin,setOrigin]=useState('')
  const [issue,setIssue]=useState(''),[busy,lock]=useState(false),[progress,setProgress]=useState(null)
  const [status,setStatus]=useState('Connecting…'),[extra,expand]=useState(false)
  const [ready,setReady]=useState(false)
  const {watch,getValues,reset,setValue}=useForm({defaultValues:initial})
  const f=watch()
  const current=useRef(),timer=useRef(),dirty=useRef(false),queue=useRef(Promise.resolve()),title=useRef()
  const draft=data.draft,files=draft?.files||[],photos=files.filter(x=>x.origin!=='voice')
  const voice=files.find(x=>x.origin==='voice')
  const unrelated=photos.some(p=>p.sample==='unrelated')
  const [now,tick]=useState(Date.now)
  useEffect(()=>{
    if(!data.until)return
    const id=setTimeout(()=>tick(Date.now()),Math.max(0,new Date(data.until)-Date.now()+20))
    return ()=>clearTimeout(id)
  },[data.until])
  const paused=data.until&&new Date(data.until)>now
  const remaining=data.categories?.filter(c=>!popular.some(([v])=>v===c))||[]
  const update=result=>{current.current=result.draft;setData(result);setStatus('Saved privately')}
  function load(result){
    update(result);dirty.current=false;reset({...initial,...result.draft?.fields})
    setOrigin('');expand(false);go(0)
  }
  function enqueue(task,block=true){
    if(block)lock(true)
    setIssue('')
    queue.current=queue.current.then(task).catch(e=>{setIssue(e.message);setStatus('Check your draft')})
      .finally(()=>{if(block)lock(false);setProgress(null)})
    return queue.current
  }
  useEffect(()=>{
    let stale=false
    post({action:'list'}).then(async list=>{
      const recent=list.drafts.find(d=>!d.receipt)
      const result=recent?await post({action:'get',id:recent.id}):list
      if(!stale){load(result);setReady(true);if(!recent)setStatus('New draft')}
    }).catch(e=>{if(!stale){setIssue(e.message);setStatus('Preview')}})
    return ()=>{stale=true;clearTimeout(timer.current)}
  },[])
  useEffect(()=>{
    if(!draft?.receipt||draft.evaluated)return
    const id=draft.id
    const timer=setInterval(async()=>{
      try{
        const result=await post({action:'get',id})
        if(current.current?.id===id&&result.draft.evaluated)update(result)
      }catch{clearInterval(timer);setIssue('Reopen this receipt to check its status.')}
    },2500)
    return ()=>clearInterval(timer)
  },[draft?.receipt,draft?.evaluated])
  useEffect(()=>{
    const warn=e=>{if(dirty.current||busy){e.preventDefault();e.returnValue=''}}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[busy])
  const info=()=>({id:current.current.id,version:current.current.version})
  async function save(){
    if(!current.current)update(await post({action:'create',id:crypto.randomUUID()}))
    if(!dirty.current)return
    const values={...getValues()}
    const result=await post({...info(),action:'save',fields:values})
    update(result)
    dirty.current=JSON.stringify(values)!==JSON.stringify(getValues())
    if(dirty.current)setStatus('Saving…')
  }
  function change(values){
    for(const [key,value] of Object.entries(values))setValue(key,value)
    if(!ready)return
    dirty.current=true;setStatus('Saving…')
    clearTimeout(timer.current)
    timer.current=setTimeout(()=>enqueue(save,false),650)
  }
  function act(task){
    clearTimeout(timer.current)
    return enqueue(async()=>{if(dirty.current)await save();await task()})
  }
  const upload=(items,source=origin)=>act(async()=>{
    if(!items.length)return
    if(!source)throw Error('Tell us who took these photos before adding them.')
    if(!current.current)await save()
    setProgress(0)
    update(await send({...info(),origin:source},items,setProgress))
    if(source!=='voice')setOrigin('')
    setValue('explanation','')
  })
  const remove=file=>act(async()=>{update(await post({...info(),action:'remove',file}));setValue('explanation','')})
  const split=file=>act(async()=>{
    const result=await post({...info(),action:'split',file})
    update(result)
    reset({...initial,...result.draft.fields})
    setStatus('Photo moved to a new draft in My reports')
  })
  const valid=[
    !f.category?'Choose an issue.':!f.description.trim()&&!voice?'Type a description or record a voice note.':'',
    photos.some(p=>p.state!=='clear')?'Remove any blocked or pending images first.':
    !photos.some(p=>p.origin==='firsthand')?'Add a cleared firsthand photo.':unrelated&&!f.explanation.trim()?'Explain the unrelated photo or remove it.':'',
    !f.confirmed||!f.pin?'Confirm the location first.':''
  ]
  const move=n=>{go(n);requestAnimationFrame(()=>title.current?.focus())}
  function next(){
    const incomplete=valid.findIndex(Boolean)
    if(step===3&&incomplete>=0){move(incomplete);return setIssue(valid[incomplete])}
    if(valid[step])return setIssue(valid[step])
    act(async()=>{
      if(step===3)update(await post({...info(),action:'submit'}))
      else move(step+1)
    })
  }
  const attachment=file=><div className="rfile" key={file.id}>
    <Preview draft={draft.id} file={file}/>
    <div><b>{file.origin==='voice'?'Voice note':file.origin==='firsthand'?'Firsthand':'Supporting'}</b>
      <small>{file.state==='blocked'?'Safety block · Remove to continue. Appeal in My reports.':
        file.state==='pending'?'Safety unavailable · Remove and retry with a test image.':
        file.sample==='unrelated'?'Cleared · Relevance uncertain':'Cleared · Rehearsal'}</small>
      {file.duplicate&&<small>Repeated image</small>}{file.quality&&<small>{file.quality}</small>}</div>
    {!draft.receipt&&step===1&&file.state==='clear'&&photos.length>1&&
      <button onClick={()=>split(file.id)}>Move to new draft</button>}
    {!draft.receipt&&<button aria-label={'Remove '+file.origin} onClick={()=>remove(file.id)}><Trash2/></button>}</div>
  const other=remaining.includes(f.category)
  return <div className="reporter">
    <header><a href="/citizen/login" className="rbrand"><Building2/>FixMyCity</a><div className="rrow">
      {ready&&<Dossiers data={data} open={id=>act(async()=>load(await post({id,action:'get'})))}
        create={()=>act(async()=>load(await post({action:'create',id:crypto.randomUUID()})))}
        appeal={(id,reason)=>act(async()=>{
          const result=await post({action:'appeal',id,reason})
          setData(prev=>({...prev,...result}))
        })}/>}
      <a href="/citizen/login">{ready?'Account':'Sign in'}</a></div></header>
    <div className="rbody"><div className="rside">
      <div className="eyebrow">Citizen workspace</div><h2>Report an issue</h2>
      <ol>{steps.map((name,i)=>{const Icon=i<step||draft?.receipt?Check:icons[i];return <li key={name} aria-current={step===i?'step':undefined}>
        <button disabled={!ready||busy||i>=step||!!draft?.receipt} onClick={()=>act(()=>move(i))}><Icon/>{name}</button></li>})}</ol>
      <div className="rnote"><ShieldCheck/><b>Private rehearsal</b><p>Use fictional details only. Nothing is sent to a municipality.</p></div>
    </div>
    <div className="rbox">
      <div className="rrow rmeta"><span>{draft?.receipt?'Receipt':'Step '+(step+1)+' of 4'}</span><span role="status">{status}</span></div>
      {issue&&<div role="alert">{issue} {!ready&&<a href="/citizen/login">Citizen access →</a>}</div>}
      <h1 ref={title} tabIndex="-1">{draft?.receipt?'Report registered':titles[step]}</h1>
      <fieldset disabled={busy}>
      {draft?.receipt?<><p>Private tracking ID</p><strong className="rid">{draft.receipt}</strong>
        <button onClick={()=>navigator.clipboard.writeText(draft.receipt).then(()=>setStatus('Copied')).catch(()=>setIssue('Select the ID to copy it.'))}>Copy tracking ID</button>
        <p>{f.category} · Simulation opened{f.staff?' · Separate test staff review requested':''}</p>
        <p aria-live="polite">{draft.evaluated?'Simulated result · '+(draft.suggestion||'Needs review'):'Category check pending · Your report is saved.'}</p>
        <p>{f.description}</p>{files.map(attachment)}
        <button className="solid" onClick={()=>load({...data,draft:null})}>Start another report</button></>:
      <motion.div key={step} initial={{opacity:0.7,y:4}} animate={{opacity:1,y:0}} className="rstack">
      {step===0&&<>
        <p>Choose the closest match. You can change it before submitting.</p>
        <div className="rgrid">{popular.map(([name,Icon])=><button className="rcat" key={name} aria-pressed={f.category===name}
          onClick={()=>{change({category:name});expand(false)}}><Icon/>{name}{f.category===name&&<Check/>}</button>)}
          <button className="rcat" aria-expanded={extra} aria-pressed={other} onClick={()=>expand(!extra)}><Ellipsis/>{other?f.category:'More issues'}</button>
        </div>
        {extra&&<div className="rrow">{remaining.map(name=><button className="rchip" key={name} onClick={()=>{change({category:name});expand(false)}}>{name}</button>)}</div>}
        <label>What’s happening?<textarea rows={4} value={f.description} maxLength={1600} onChange={e=>change({description:e.target.value})}
          placeholder="Describe the problem and who it affects. Leave out personal information."/></label>
        {voice?attachment(voice):ready&&<Voice upload={upload}/>}
        <button disabled={!ready} onClick={()=>act(()=>move(1))}><Camera/> Start with a photo</button>
      </>}
      {step===1&&<>
        <p>One to three images, including one you took at the site. JPEG, PNG or WebP up to 10 MB each.</p>
        <label>Source of the next upload<select value={origin} onChange={e=>setOrigin(e.target.value)}>
          <option value="">Who took these photos?</option>
          <option value="firsthand">I took this at the site</option><option value="supporting">Downloaded, forwarded or unsure</option></select></label>
        {photos.some(p=>p.sample==='drain')&&photos.some(p=>p.sample==='road')&&
          <p>These examples show two different issues. Move one to a new draft to report them separately, or keep both here.</p>}
        {photos.map(attachment)}
        {unrelated&&<label>How does the flagged photo help?<textarea value={f.explanation} maxLength={500} onChange={e=>change({explanation:e.target.value})}/></label>}
        {paused?<p>New uploads paused until {stamp(data.until)}. Cleared evidence is still available.</p>:photos.length<3&&<>
          <div className="rgrid">{['Camera','Gallery'].map((name,i)=><label key={name} className="rpick">{i?<Upload/>:<Camera/>}{name}
            <input type="file" capture={i?undefined:'environment'} accept="image/png,image/jpeg,image/webp" multiple={!!i}
              onChange={e=>{upload([...e.target.files]);e.target.value=''}}/></label>)}</div>
          <Samples upload={upload}/></>}
        <p>Safety and category feedback are simulated. No photos are used for training.</p>
        {photos.some(a=>a.sample==='road')&&<p>Sample suggestion · Potholes. Keep your choice or return to Issue to change it.</p>}
        {photos.some(a=>a.sample==='drain')&&<p>Sample suggestion · Blocked drains. For a separate issue, open a new draft.</p>}
      </>}
      {step===2&&<Location fields={f} change={change}/>}
      {step===3&&<>
        <h3>{f.category}</h3><p>{f.description}</p>{files.map(attachment)}<p>{f.explanation}</p>
        <p>Confirmed pin · {f.pin?.join(', ')} {f.landmark}</p>
        <label className="rcheck"><input type="checkbox" checked={f.staff} onChange={e=>change({staff:e.target.checked})}/>
          Also request a separate test staff review. Only available inside a single covered area.</label>
        <p>Registration opens a private simulation. No real authority receives this report.</p>
      </>}
      {progress!==null&&<progress aria-label="Upload progress" max="100" value={progress}/>}
      <div className="rbar">{step>0&&<button onClick={()=>act(()=>move(step-1))}><ArrowLeft/>Back</button>}
        <button className="solid" disabled={!ready} onClick={next}>{step===3?'Register test report':'Continue'}<ArrowRight/></button></div>
      </motion.div>}
      {draft&&<div className="rrow"><small>Expires {stamp(draft.expires)}</small>
        {!draft.receipt&&<button onClick={()=>{if(window.confirm('Discard this private draft and its attachments?'))act(async()=>load(await post({...info(),action:'discard'})))}}>Discard draft</button>}</div>}
      </fieldset></div></div></div>
}
