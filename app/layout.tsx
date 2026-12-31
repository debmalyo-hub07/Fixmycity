import './style.css'
export const metadata={title:'Account access · FixMyCity',robots:{index:false,follow:false}}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body>{children}</body></html>
}
