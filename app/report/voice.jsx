import {useEffect,useRef,useState} from 'react'
import {Mic,Square} from 'lucide-react'

async function pcm(blob){
  const ctx=new AudioContext({sampleRate:16000})
  try{
    const decoded=await ctx.decodeAudioData(await blob.arrayBuffer())
    const data=decoded.getChannelData(0).subarray(0,960000)
    const view=new DataView(new ArrayBuffer(44+data.length*2))
    const label=(offset,s)=>[...s].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)))
    label(0,'RIFF');label(8,'WAVEfmt ');label(36,'data')
    ;[[4,view.byteLength-8],[16,16],[24,16000],[28,32000],[40,data.length*2]].forEach(([n,x])=>view.setUint32(n,x,true))
    ;[[20,1],[22,1],[32,2],[34,16]].forEach(([n,x])=>view.setUint16(n,x,true))
    data.forEach((x,i)=>view.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true))
    return new File([view.buffer],'note.wav',{type:'audio/wav'})
  }finally{await ctx.close()}
}
export default function Voice({upload}){
  const rec=useRef(),timer=useRef(),alive=useRef(false),canvas=useRef()
  const [status,setStatus]=useState(''),[time,setTime]=useState(0)
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;clearInterval(timer.current);if(rec.current?.state==='recording')rec.current.stop()}},[])
  async function record(){
    let stream,ctx
    const close=()=>{stream?.getTracks().forEach(t=>t.stop());ctx?.close();clearInterval(timer.current)}
    try{
      setStatus('Starting')
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!alive.current)return close()
      const r=rec.current=new MediaRecorder(stream),chunks=[]
      ctx=new AudioContext()
      const meter=ctx.createAnalyser()
      ctx.createMediaStreamSource(stream).connect(meter)
      r.ondataavailable=e=>chunks.push(e.data)
      r.onstop=async()=>{
        close()
        if(!alive.current)return
        setStatus('Preparing')
        try{const file=await pcm(new Blob(chunks,{type:r.mimeType}));if(alive.current){setStatus('');upload([file],'voice')}}
        catch{setStatus('Could not read audio. Try again or type details.')}
      }
      r.start()
      setTime(0);setStatus('Recording')
      const start=Date.now()
      timer.current=setInterval(()=>{
        const seconds=Math.floor((Date.now()-start)/1000)
        if(seconds>=60){if(r.state==='recording')r.stop();return}
        setTime(seconds)
        const c=canvas.current?.getContext('2d')
        if(c){const a=new Uint8Array(meter.frequencyBinCount);meter.getByteTimeDomainData(a)
          c.clearRect(0,0,160,36);c.fillStyle='#087366';for(let i=0;i<160;i+=3)c.fillRect(i,18,2,(a[i]-128)/4||1)}
      },100)
    }catch{close();setStatus('Microphone unavailable. Type a description instead.')}
  }
  return <div className="rrow">{status==='Recording'?<><button onClick={()=>rec.current.stop()}><Square/>Stop · {time}s</button><canvas width="160" height="36" ref={canvas}/></>:
    <><button disabled={['Starting','Preparing'].includes(status)} onClick={record}><Mic/> Add voice note</button><small>{status||'Optional · 60 seconds maximum'}</small></>}</div>
}
