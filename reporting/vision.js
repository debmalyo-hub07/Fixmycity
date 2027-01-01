// Private, optional inference adapter. Only pass server-owned, hash-verified evidence.
// Call after registration from an authorized job. Pending must never imply clearance.
export async function classifyCleared(files,read,token){
  if(files.some(f=>f.state!=='clear'))return {state:'unsafe'}
  const photos=files.filter(f=>f.origin!=='voice')
  if(photos.length>3||!photos.some(f=>f.origin==='firsthand'))return {state:'incomplete'}
  if(!token)return {state:'pending'}
  try{
    const form=new FormData()
    for(const photo of photos)form.append('image',new Blob([await read(photo)],{type:'image/webp'}),'sample.webp')
    const response=await fetch('http://127.0.0.1:8123/v1/classify-batch',{
      method:'POST',headers:{Authorization:'Bearer '+token},body:form,redirect:'error',signal:AbortSignal.timeout(10000)})
    if(!response.ok)return {state:'pending'}
    const data=await response.json()
    if(!data.model?.version||typeof data.model.fixture!=='boolean'||data.results?.length!==photos.length||
        !data.results.every(x=>Array.isArray(x.suggestions)&&x.suggestions.every(s=>typeof s==='string')))return {state:'pending'}
    const results=data.results.map(x=>({suggestions:data.model.fixture?[]:x.suggestions}))
    return {state:results.some(x=>x.suggestions.length)?'suggested':'review',
      fixture:data.model.fixture,version:data.model.version,results}
  }catch{return {state:'pending'}}
}
