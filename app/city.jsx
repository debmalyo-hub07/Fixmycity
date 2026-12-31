export default function City(){
  return <aside>
    <div className="wordmark"><svg width="35" height="37" viewBox="0 0 32 34" fill="currentColor" aria-hidden="true"><path d="M1 25V10l8-5v15zm11 5V5l8-5v25zm11-7V9l8 4v5z"/></svg>FixMyCity</div>
    <div className="story"><h2>Your street,<br/><em>your say.</em></h2>
    <p>Report a local issue and follow its progress from the first photo to the final review.</p></div>
    <svg className="sky" viewBox="0 0 680 560" role="img" aria-label="Illustrated riverfront at sunset with a cable-stayed bridge" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="haze" x2="0" y2="1">{['#092f36','#24505b','#85847f','#ef9267','#ffca86','#254959'].map((color,i)=><stop key={i} offset={[0,.2,.37,.49,.62,1][i]} stopColor={color}/>)}</linearGradient>
        <linearGradient id="water" x2="0" y2="1"><stop stopColor="#577071"/><stop offset="1" stopColor="#082c35"/></linearGradient>
        <radialGradient id="sun"><stop stopColor="#ffc476"/><stop offset="1" stopColor="#ffbd6800"/></radialGradient>
      </defs>
      <path fill="url(#haze)" d="M0 0h680v560H0z"/>
      <circle cx="404" cy="260" r="156" fill="url(#sun)"/><circle cx="404" cy="260" r="32" fill="#fff0b7"/>
      {[0,1,2].map(k=><g key={k} fill={['#956763','#594d53','#203a44'][k]}>{Array.from({length:45},(_,i)=>{
        const x=i*16-6+k*3,y=342-((i*37+k*13)%49)-(i%7===k?28:0)+k*10
        return <g key={i}><rect x={x} y={y} width={14+i%6} height={369-y}/><rect x={x+2} y={y-4} width="9" height="6"/>
        {Array.from({length:5},(_,j)=><rect key={j} x={x+3+(j%2)*5} y={y+6+j*6} width="2" height="3" fill="#efaf74" opacity={.18+((i+j)%4)*.17}/>)}</g>
      })}</g>)}
      <path fill="url(#water)" d="M0 367h680v193H0z"/>
      {Array.from({length:470},(_,i)=>{
        const y=i*47%191,lit=i%3===0
        return <path key={i} d={'M'+(lit?404+Math.sin(i*3.8)*(15+y*.38):(i*253%680))+' '+(368+y)+'h'+(3+i%26)} stroke={lit?'#ffcc8a':'#102f3a'} strokeWidth={1+y/160} opacity={.1+i%5*.073}/>
      })}
      <g stroke="#112f3a" fill="none">
      {[[204,130,52],[322,222,104],[544,352,202]].map(([x,h,r])=>{
        const y=307+x*.164
        return <g key={x} transform={'translate('+x+' '+y+')'}>
          {[-1,1].map(s=><g key={s}>
          {Array.from({length:14},(_,i)=><path key={i} strokeWidth=".94" d={'M'+s*h*.024+' '+(-h*(.71+i*.018))+' L'+s*r*(.2+i*.8/13)+' '+(s*r*(.2+i*.8/13)*.164)}/>)}
          <path strokeWidth={h/32} d={'M'+s*h*.016+' '+(-h)+' L'+s*h*.072+' 5 L'+s*h*.05+' '+h*.31}/>
          <circle cx={s*h*.016} cy={-h} r="2" fill="#ff9a63" stroke="none"/></g>)}
          <path strokeWidth={h*.035} d={'M'+(-h*.086)+' '+h*.31+'h'+h*.172}/>
        </g>
      })}
      <path d="M-10 358Q78 319 150 332L700 422" strokeWidth="12"/>
      <path d="M-10 352Q78 313 150 326L700 416" stroke="#ffb96d" strokeWidth="2"/>
      {[0,1,2,3].map(i=><path key={i} d={'M'+(276+i*23)+' '+(178-i*8)+'q4 -3 8 2q4 -5 9 -4'} strokeWidth="1.4"/>)}</g>
    </svg>
    <small>Independent civic reporting project</small>
  </aside>
}
