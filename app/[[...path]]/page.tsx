import {notFound} from 'next/navigation'
import Portal from '../portal'
import City from '../city'

export default async function Page({params}:{params:Promise<{path?:string[]}>}) {
  const {path=[]}=await params
  const [portal='citizen',screen='login']=path
  if(path.length>2||!['citizen','worker','oic','admin'].includes(portal))notFound()
  const valid=portal==='citizen'?['login','signup','reset','recover']:['login','apply','activate']
  if(portal==='admin')valid.push('owner','emergency')
  if(!valid.includes(screen))notFound()
  return <main><City/><Portal key={portal+screen} portal={portal} initial={screen}/></main>
}
