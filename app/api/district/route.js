import {archive} from '../../../reporting/tiles.js'
const bytes=archive()
export function GET(request){
  const range=request.headers.get('range')
  const headers={'Accept-Ranges':'bytes','Content-Type':'application/octet-stream'}
  if(!range)return new Response(bytes,{headers})
  const match=/^bytes=(\d+)-(\d*)$/.exec(range)
  const from=Number(match?.[1]),to=Math.min(Number(match?.[2]||bytes.length-1),bytes.length-1)
  if(!(from>=0&&from<=to))return new Response(null,{status:416})
  headers['Content-Range']='bytes '+from+'-'+to+'/'+bytes.length
  return new Response(bytes.subarray(from,to+1),{status:206,headers})
}
