'use strict'
// Repères mesurés dans la maquette de décembre à midi, pas des dates de capture.
function frameFor(m){
 const candidates=catalog.filter(x=>(x.phaseDegAtNoon<180)===(m.phase<180))
 return candidates.reduce((a,b)=>Math.abs(a.phaseDegAtNoon-m.phase)<=Math.abs(b.phaseDegAtNoon-m.phase)?a:b)
}
let selected,returnPage='day'
const cityZone=i=>['Europe/Paris','Europe/Paris','Europe/Paris','Europe/Paris','Europe/Paris','Europe/Paris','Europe/Brussels','America/Toronto','Indian/Reunion'][i]||deviceZone
function photo(m){
 const frame=frameFor(m)
 return `<span aria-hidden="true" class="photo${m.light<10?" dimMoon":""}"><img src="${frame.file}" data-angle="${m.phase}" style="transform:rotate(${lat<0?180:0}deg)" alt=""></span>`
}
document.addEventListener('error',e=>{
 const img=e.target
 if(!img.matches?.('.photo img'))return
 if(img.closest('#large'))$('caption').textContent='Illustration calculée'
 img.parentElement.innerHTML=disc(+img.dataset.angle,'100%','fallback'+Math.round(1000*img.dataset.angle))
},true)
function monthStart(key,step=0){
 const d=new Date(key)
 return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+step,1)
}
function calendar(key){
 const year=new Date(key).getUTCFullYear()
 if(!(year>=1900&&year<=2099))return
 selected=key
 const start=monthStart(key),end=monthStart(key,1)
 const major=new Map(nextPhases(instant(start)).map(q=>[dateKey(q.t),q.k]))
 $('period').value=new Date(start).toISOString().slice(0,7)
 $('localZone').textContent=zone.replace(/_/g,' ')
 $('grid').innerHTML=['LUN','MAR','MER','JEU','VEN','SAM','DIM'].map(x=>'<b>'+x+'</b>').join('')+'<i></i>'.repeat((new Date(start).getUTCDay()+6)%7)
 const highlights=calendarEvents.filter(e=>e.key>=start&&e.key<end)
 const banner=highlights.some(e=>e.key===key)?'Tous les événements':highlights.length===1?shortDay(highlights[0].t)+' · '+highlights[0].name:highlights.length?'Deux éclipses ce mois-ci':'Éclipses et lunes spéciales'
 $('special').innerHTML='<span>✦ &nbsp;'+banner+'</span><span>2026 ›</span>'
 for(let d=start;d<end;d+=DAY){
  const t=instant(d,12),m=moon(t),k=major.get(d),ev=highlights.find(x=>x.key===d)
  const b=document.createElement('button'),label=names[k===undefined?Math.floor(m.phase/90)*2+1:k*2]
  b.innerHTML=photo(m)+'<span>'+new Date(d).getUTCDate()+'</span>'
  b.setAttribute('aria-label',shortDay(t)+' · '+label+(ev?' · '+ev.name:''))
  b.setAttribute('aria-pressed',String(d===key))
  if(major.has(d))b.classList.add('major')
  if(ev){b.classList.add('event');b.style.setProperty('--mark',ev.color)}
  b.onclick=()=>{jump(d);$('grid').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
  $('grid').append(b)
  if(d!==key)continue
  $('calDate').textContent=fmt(t,{weekday:'long',day:'numeric',month:'long'})
  $('large').innerHTML=photo(m)
  $('calPhase').textContent=label
  $('light').textContent=m.light.toLocaleString('fr-FR',{maximumFractionDigits:1})+' % éclairés à midi'
  $('caption').textContent=k===0?'Croissant illustratif à midi':'Photo représentative à midi'
  $('note').hidden=!ev
  if(ev){
   $('note').style.setProperty('--mark',ev.color)
   $('note').innerHTML='<b>✦ '+ev.name+'</b> · '+ev.text
  }
  const times=localTimes(d)
  const [first,last]=horizonOrder(times)
  const stamp=document.createElement('small')
  stamp.textContent=shortDay(t)
  $('dayTimes').replaceChildren($(first).parentElement,stamp,$(last).parentElement)
  for(const field of [first,last])$(field).textContent=times[field].map(clock).join(' · ')||'—'
 }
 updateHour()
 renderVietnam(key)
 motionSelection(key)
}
function calendarMinutes(){return Math.max(0,Math.min(1439,Math.round(Number($('hour').value)*60)))}
function updateHour(){
 const h=calendarMinutes()/60,t=instant(selected,h),m=moon(t,lat,lon)
 $('hourText').textContent=clock(t)
 $('hour').setAttribute('aria-valuetext',clock(t))
 $('light').textContent=m.light.toLocaleString('fr-FR',{maximumFractionDigits:1})+' % éclairés à '+clock(t)
 $('position').textContent=wall(t)!==selected+calendarMinutes()*60000?'Heure décalée · changement d’heure':m.alt<0?'Sous l’horizon':dir(m.az)+' · hauteur '+angle(m.alt)
}
function jump(key){
 if(!(key>=Date.UTC(1900,0)&&key<Date.UTC(2100,0)))return
 live=false
 date=new Date(instant(key,calendarMinutes()/60))
 calendar(key)
}
function initCalendar(){
 // Keep the summary in sight on opening and restore the reading position on close.
 for(const details of document.querySelectorAll('#sources details,#info details')){
  const summary=details.querySelector('summary')
  let origin
  summary.addEventListener('click',e=>{
   e.preventDefault()
   if(!details.open){
    origin=scrollY
    details.open=true
    const top=summary.getBoundingClientRect().top
    const edge=document.querySelector('nav').getBoundingClientRect().top
    const room=Math.min(340,edge-12,details.offsetHeight)
    if(top+room>edge)scrollBy(0,top+room-edge+8)
   }else{
    details.open=false
    if(origin!==undefined)scrollTo(0,origin)
   }
   summary.focus({preventScroll:true})
  })
 }
 initVietnam()
 for(const item of catalog){
  const line=document.createElement('p')
  line.textContent=item.dayParisDec2026+' · '+item.credit+' · '+item.source+' · '+item.sourceLicense
  $('credits').append(line)
 }
 const zones=new Set([deviceZone,'UTC',...cities.map((_,i)=>cityZone(i)),...(Intl.supportedValuesOf?.('timeZone')||['America/New_York','Asia/Tokyo','Australia/Sydney','Europe/London'])])
 for(const z of zones)$('tz').add(new Option(z.replace(/_/g,' '),z))
 rebuildEvents()
 selected=dateKey(Date.now())
 $('period').onchange=e=>{
  const key=Date.parse(e.target.value+'-01T00:00Z')
  if(Number.isFinite(key)&&e.target.validity.valid)jump(key)
  else calendar(selected)
 }
 for(const i of [-1,1]){
  $(i<0?'prev':'after').onclick=()=>jump(monthStart(selected,i))
  $(i<0?'yesterday':'tomorrow').onclick=()=>jump(selected+i*DAY)
 }
 $('today').onclick=()=>{const t=Date.now();$('hour').value=(wall(t)-dateKey(t))/HOUR;jump(dateKey(t))}
 $('hour').oninput=()=>{live=false;date=new Date(instant(selected,calendarMinutes()/60));updateHour()}
 $('close').onclick=()=>$('agenda').close()
 $('special').onclick=()=>{
  $('agendaPlace').textContent=place+' · '+zone+' · Visibilité estimée à horizon dégagé'
  $('entries').replaceChildren()
  calendarEvents.forEach(e=>{
   const b=document.createElement('button')
   b.innerHTML='<span style="color:'+e.color+'">✦ '+shortDay(e.t)+'</span> · '+e.name+'<small>'+e.text+'</small>'
   b.onclick=()=>{
    $('agenda').close()
    $('hour').value=new Date(wall(e.t)).getUTCHours()
    jump(e.key)
    $('note').scrollIntoView({block:'center'})
   }
   $('entries').append(b)
  })
  $('agenda').showModal()
 }
}


