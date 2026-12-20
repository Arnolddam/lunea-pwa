'use strict'
const $=id=>document.getElementById(id),native=window.Lunea
const cities=[['Paris',48.8566,2.3522],['Lyon',45.76,4.84],['Marseille',43.3,5.37],['Lille',50.63,3.06],['Bordeaux',44.84,-.58],['Brest',48.39,-4.49],['Bruxelles',50.85,4.35],['Montréal',45.5,-73.57],['Saint-Denis (974)',-20.88,55.45]]
let [place,lat,lon]=cities[0],date=new Date(),live=true,page='day',heading=null,active=false,last=0,request=0
let gpsState='idle', observation='', gpsTimer
function signal(state,message){
 gpsState=state
 const busy=state==='busy'
 const refining=busy||state==='refining'
 $('homeGps').lastChild.textContent=refining?'Arrêter':'GPS'
 $('homeGps').setAttribute('aria-label',refining?'Arrêter la localisation':'GPS · Me localiser')
 $('gps').textContent=refining?'Arrêter la localisation':'Utiliser ma position'
 $('choose').hidden=state!=='error'
 $('gpsLine').dataset.state=state
 $('place').dataset.origin=state==='idle'?(defaultPlace?'par défaut':'choisi'):''
 $('signal').textContent=message
 $('calSignal').hidden=state==='idle'
 $('calSignal').textContent=message+(state==='error'?' · Lieu conservé':'')
 $('calSignal').style.color=state==='error'?'#ffb1ab':state==='ok'?'#87ebcd':'#ffcf91'
 $('status').textContent=state==='idle'?'':message
}
function idle(){
 clearTimeout(gpsTimer)
 if(observation)return signal('ok',observation)
 if(!native&&!navigator.geolocation)return signal('error','Localisation indisponible')
 signal('idle',defaultPlace?'Lieu par défaut':'Lieu choisi')
}
const names=['Nouvelle lune','Premier croissant','Premier quartier','Gibbeuse croissante','Pleine lune','Gibbeuse décroissante','Dernier quartier','Dernier croissant']
const fmt=localText,angle=x=>Math.round(x)+'°'
const dir=x=>angle(wrap(Math.round(x)))+' '+['N','NE','E','SE','S','SO','O','NO'][Math.round(x/45)%8]
function disc(p,w,id){
 let c=cos(p),side=(p<180?1:-1)*(lat<0?-1:1)
 let path='M100 1A99 99 0 0 1 100 199A'+Math.max(.001,Math.abs(99*c))+' 99 0 0 '+(c>0?0:1)+' 100 1'
 return `<svg width="${w}" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="a${id}" x2=".4" y2="1"><stop stop-color="#fffad5"/><stop offset="1" stop-color="#ffb571"/></linearGradient></defs>
 <circle cx="100" cy="100" r="99" fill="#353361" stroke="#958ec3"/><path transform="translate(100) scale(${side} 1) translate(-100)" fill="url(#a${id})" d="${path}"/>
 <g fill="#835484" opacity=".19"><path d="M37 69Q18 49 52 32T88 51Q118 55 103 80T71 94Q59 111 42 100T37 69M140 47Q177 51 171 78T136 93Q118 81 140 47"/>
 <circle cx="119" cy="141" r="21"/><circle cx="78" cy="128" r="8"/><circle cx="42" cy="126" r="12"/><circle cx="136" cy="113" r="6"/><circle cx="92" cy="166" r="10"/><circle cx="112" cy="32" r="8"/></g></svg>`
}
const pages=['day','month','compass','info']
const navigation=[
 ['day','Lune','M19 15A9 9 0 0 1 9 3A9 9 0 1 0 19 15Z'],
 ['compass','Repérer','M12 2A10 10 0 1 0 12.01 2M16 8L10 10L8 16L14 14Z'],
 ['explorer','Explorer','M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z']
]
document.querySelector('nav').innerHTML=navigation.map(([id,label,d])=>`<button data-page="${id}"${id==='explorer'?' aria-haspopup="dialog"':''}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="${d}"/></svg>${label}</button>`).join('')
const tabs=[...document.querySelectorAll('nav button')]
tabs.forEach(b=>b.onclick=()=>b.dataset.page==='explorer'?openExplorer():show(b.dataset.page))
function openExplorer(){
 if(!$('explorer').open){$('explorer').showModal();playMotion($('explorer'),[{opacity:.4,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],250)}
}
function closeExplorer(){
 if($('explorer').open)$('explorer').close()
}
function viewedTime(){
 return page==='day'&&!$('explore').hidden?instant(dateKey(+date),Number($('skyTime').value)/60):+date
}
function openCalendar(mode){
 const fromMonth=page==='month'
 if(!fromMonth){
  const t=viewedTime()
  if(page==='day'&&!$('explore').hidden){date=new Date(t);live=false}
  $('hour').value=(wall(t)-dateKey(t))/HOUR
 }
 closeExplorer()
 show('month')
 switchCalendar(mode)
}
function calendarToLune(){
 date=new Date(instant(selected,calendarMinutes()/60))
 live=false
 show('day')
}
$('explorePhases').onclick=()=>openCalendar(false)
$('exploreVietnam').onclick=()=>openCalendar(true)
$('exploreZodiac').onclick=()=>openCalendar('zodiac')
$('exploreGuide').onclick=()=>{closeExplorer();show('info')}
$('closeExplorer').onclick=closeExplorer
$('monthOptions').onclick=openExplorer
$('returnLune').onclick=calendarToLune
$('viewCalendarDate').onclick=calendarToLune
$('openMonth').onclick=()=>openCalendar(false)
$('calendarHome').onclick=()=>openCalendar(false)
$('exploreAbout').onclick=()=>{
 const info=name=>document.querySelector(`meta[name="lunea-${name}"]`)?.content||'Indisponible'
 $('aboutVersion').textContent=info('version')
 $('aboutRevision').textContent=info(native?'android-revision':'revision')
 $('aboutDate').textContent=info('version-date')
 $('aboutNote').textContent=window.luneaPreview?'Aperçu de la version prévue. Informations disponibles hors connexion.':'Informations du paquet actuellement chargé, disponibles hors connexion.'
 closeExplorer()
 $('aboutLunea').showModal()
}
$('closeAbout').onclick=()=>$('aboutLunea').close()
$('aboutLunea').addEventListener('close',()=>{openExplorer();$('exploreAbout').focus()})
$('morePhases').onclick=()=>{
 const expanded=$('morePhases').getAttribute('aria-expanded')!=='true'
 $('morePhases').setAttribute('aria-expanded',String(expanded))
 $('list').dataset.expanded=String(expanded)
 $('morePhases').textContent=expanded?'Réduire les phases ⌃':'Toutes les phases ⌄'
}
let defaultPlace=true
function displayLocation(){
 $('place').textContent='⌖ '+place+' ▾'
 $('place').setAttribute('aria-label',place+' · Choisir le lieu par GPS ou manuellement')
 $('place').title=place+' · Choisir un lieu'
 $('locationName').textContent=observation?(place==='Ma position'?'Commune non déterminée':place+' · Commune estimée'):''
 $('locationName').hidden=!observation
}
function show(id){
 if(page!==id)resetMotionView()
 if(page==='day'&&!$('explore').hidden){date=new Date(viewedTime());live=false}
 resetPreview()
 if(page==='compass'&&id!==page){stopRadar();stop()}
 if(id==='location'&&page!=='location')returnPage=page
 if(id==='month'&&page!=='location'&&page!=='month')selected=dateKey(+date)
 page=id
 for(let x of [...pages,'location'])$(x).hidden=x!==id
 tabs.forEach(b=>{const on=b.dataset.page===id||(b.dataset.page==='explorer'&&(id==='month'||id==='info'));b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})
 if(live&&id==='day'){date=new Date();selected=dateKey(+date)}
 displayLocation()
 $('homeGps').hidden=id!=='day'&&id!=='month'
 if(search&&id!=='day'&&id!=='month')endGps()
 if(id==='location'&&gpsState!=='busy')$('status').textContent=$('signal').textContent
 $('zone').textContent=lat.toFixed(3)+'° / '+lon.toFixed(3)+'° · '+zone+' · Estimations'
 if(id==='day')day()
 if(id==='month')calendar(selected)
 if(id==='compass')point()
 if(id==='info')$('cycle').innerHTML=names.map((n,i)=>'<div>'+disc(i*45,42,'g'+i)+n+'</div>').join('')
 if(id==='location'){
  $('tz').value=zone;$('lat').value=lat;$('lon').value=lon;$('city').value=observation?-1:cities.findIndex(x=>x[0]===place)
 }
 scrollTo(0,0)
}
function select(d){
 selected=dateKey(d);live=selected===dateKey(Date.now())
 date=new Date(live?Date.now():instant(selected,12))
 show('day')
}
function horizonOrder(times){
 return times.set.length&&(!times.rise.length||times.set[0]<times.rise[0])?['set','rise']:['rise','set']
}
function displayFind(m){
 $('find').textContent=!live||!$('explore').hidden?'Repérage en direct ›':m.edge<0?'Consulter la direction ›':'Repérer la Lune ›'
 $('find').setAttribute('aria-label',$('find').textContent.replace(' ›','')+' · '+place)
}
function day(){
 const key=dateKey(+date),m=moon(+date,lat,lon),e=localTimes(key),q=nextPhases(instant(key))[0]


 $('jumpNow').hidden=live
 drawScene(+date,m,q,e)
 $('times').innerHTML=horizonOrder(e).map(k=>'<div class="'+k+'">'+(k==='rise'?'↗ Lever':'↘ Coucher')+' · '+shortDay(+date)+(e[k].map(t=>'<b>'+clock(t)+'</b>'+dir(moon(+t,lat,lon).az)).join('')||'<b>—</b>Ce jour')+'</div>').join('')
 const event=calendarEvents.find(x=>x.t>=+date)
 $('nextEvent').hidden=!event
 if(event){const samePhase=q&&dateKey(q.t)===event.key;$('nextEvent').textContent='✦ '+(samePhase?'':shortDay(event.t)+' · ')+event.name+' ›';$('nextEvent').title=shortDay(event.t)+' · '+event.name;$('nextEvent').setAttribute('aria-label','Événement · '+shortDay(event.t)+' · '+event.name);$('nextEvent').onclick=()=>{openCalendar(false);$('hour').value=(wall(event.t)-event.key)/HOUR;jump(event.key);$('note').scrollIntoView({block:'center'})}}
 $('list').replaceChildren()
 nextPhases(+date).slice(0,4).forEach(({k,t},i)=>{
  let b=document.createElement('button');b.innerHTML=photo({phase:k*90})+names[k*2]+'<span>'+fmt(t,{day:'numeric',month:'short'})+'<br>≈ '+clock(t)+'</span>'
  b.onclick=()=>select(t);$('list').append(b)
 })
}
for(const i of [-1,1])$(i<0?'back':'next').onclick=()=>select(instant(dateKey(+date)+i*DAY,12))
$('date').onclick=()=>openCalendar(false)
$('find').onclick=()=>show('compass')
$('jumpNow').onclick=()=>select(Date.now())
$('cancelLocation').onclick=()=>{
 endGps();idle();show(returnPage)
 $('place').focus({preventScroll:true})
}
$('choose').onclick=$('place').onclick=()=>show('location')
$('manual').oninput=()=>{endGps()}
$('city').innerHTML='<option value="-1">Coordonnées libres</option>'+cities.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')
$('city').onchange=e=>{let c=cities[e.target.value];$('tz').value=cityZone(e.target.value);if(c){$('lat').value=c[1];$('lon').value=c[2]}}
$('lat').oninput=$('lon').oninput=()=>{if($('city').value!=='-1')$('tz').value=deviceZone;$('city').value=-1}
function located(a,b,n,reading=''){
 if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180){$('status').textContent='Vérifiez les deux coordonnées.';return}
 const destination=page==='location'?returnPage:page
 defaultPlace=false
 if(page==='day'&&!$('explore').hidden){date=new Date(viewedTime());live=false}
 const previous=dateKey(+date),previousTime=(wall(+date)-previous)/HOUR
 if(!reading)endGps()
 lat=a;lon=b;place=n
 setZone(reading?deviceZone:$('tz').value);rebuildEvents()
 observation=reading?reading+' · '+clock(Date.now()):''
 if(live)selected=dateKey(Date.now())
 else date=new Date(instant(previous,previousTime))
 if(!reading)idle()
 show(destination)
}
$('manual').onsubmit=e=>{
 e.preventDefault()
 let [a,b]=['lat','lon'].map(k=>Number($(k).value.trim().replace(',','.')||'x'))
 located(a,b,(cities[$('city').value]||['Manuel'])[0])
}
// One foreground request. Never replace a measurement with a less accurate one.
let search=null
function endGps(note=''){
 if(!search)return
 const {id,watch,firstTimer,best}=search
 search=null
 clearTimeout(gpsTimer);clearTimeout(firstTimer)
 if(watch!=null)navigator.geolocation.clearWatch(watch)
 if(native)native.stopGps?.(id)
 if(best&&note)signal('ok',observation+' · '+note)
 else idle()
}
function fix(id,a,b,accuracy,source='Navigateur',code=2,satellite=false){
 if(!search||id!==search.id)return
 const best=search.best
 if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180){
  endGps(best&&code===3&&search.satellite&&!search.seenGps?'GPS non obtenu':'')
  if(best)return
  const reason=code===1?'Accès refusé':code===3?'Délai dépassé':'Position indisponible'
  signal('error',reason+(observation?' · '+observation:''))
  $('status').textContent=reason+' · Lieu conservé. Réessayez ou choisissez un lieu.'
  return
 }
 const metres=Number.isFinite(accuracy)&&accuracy>=0?accuracy:Infinity
 const gps=source==='GPS satellite'
 search.satellite=satellite
 if(gps)search.seenGps=true
 if(best&&(metres>best.metres||metres===best.metres&&(!gps||best.gps))){
  if(gps&&!best.gps)signal('refining',observation+' · GPS moins précis, affinage…')
  return
 }
 search.best={metres,gps}
 const precision=metres===Infinity?'Précision inconnue':'± '+Math.max(1,Math.ceil(metres)).toLocaleString('fr-FR')+' m'
 const reading=source+' · '+precision
 let label='Ma position'
 try{label=communeAt(a,b,metres)||label}catch{/* Les coordonnées restent utilisables sans la base. */}
 if(!best)located(a,b,label,reading)
 else{
  lat=a;lon=b;place=label;observation=reading+' · '+clock(Date.now())
  displayLocation()
  rebuildEvents()
  $('zone').textContent=lat.toFixed(3)+'° / '+lon.toFixed(3)+'° · '+zone+' · Estimations'
  if(page==='day'){
   if(live)date=new Date()
   day()
   if(!$('explore').hidden)$('skyTime').oninput()
  }else if(page==='month')calendar(selected)
  else if(page==='compass')point()
 }
 if(!search)return
 if(((gps||!native)&&metres<=5)||(native&&!satellite)){endGps();return}
 signal('refining',reading+' · '+(satellite&&!gps?'Recherche GPS…':'Affinage…'))
}
function watchWeb(s){
 const geo=navigator.geolocation
 if(!geo)return fix(s.id)
 const accept=p=>fix(s.id,p.coords.latitude,p.coords.longitude,p.coords.accuracy,'Navigateur',0)
 function refine(){
  if(search!==s||s.started)return
  s.started=true
  if(!geo.watchPosition){if(s.best)endGps();return}
  try{
   const handle=geo.watchPosition(accept,e=>{
    if(e.code===1)fix(s.id,null,null,null,null,1)
   },{enableHighAccuracy:true,maximumAge:0,timeout:85000})
   if(search===s)s.watch=handle
   else geo.clearWatch(handle)
  }catch{fix(s.id)}
 }
 s.firstTimer=setTimeout(refine,2500)
 geo.getCurrentPosition(p=>{accept(p);refine()},e=>{
  if(e.code===1||!geo.watchPosition)fix(s.id,null,null,null,null,e.code)
  else refine()
 },{enableHighAccuracy:false,maximumAge:0,timeout:4000})
}
$('homeGps').onclick=$('gps').onclick=()=>{
 if(search){endGps();return}
 const id=++request
 search={id}
 signal('busy','Recherche du signal…')
 gpsTimer=setTimeout(()=>fix(id,null,null,null,null,3),90000)
 try{
  if(native)native.gps(id)
  else watchWeb(search)
 }catch{fix(id)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&search&&(!native||search.best))endGps()})
window.addEventListener('pagehide',()=>endGps())

function gap(target,h){return wrap(target-h+180)-180}
function point(m=moon(Date.now(),lat,lon)){
 let h=active&&Date.now()-last<4000?heading:null,delta=gap(m.az,h)
 $('now').textContent=place+' · '+clock(Date.now())+' · En direct'
 $('azimuth').textContent=dir(m.az)
 $('height').textContent=angle(m.alt)
 $('below').hidden=m.alt>=0
 $('checkPlace').textContent=(defaultPlace?'Paris par défaut':observation||place+' · Lieu choisi')+' · Vérifier le lieu ›'
 $('rose').style.transform='rotate('+(-h)+'deg)'
 // The marker is a sibling of the rose. Only the crescent stays upright.
 const marker=h===null?m.az:delta
 $('needle').hidden=m.alt<0
 $('needle').style.transform='rotate('+marker+'deg)'
 $('crescent').setAttribute('transform','rotate('+(-marker)+')')
 $('turn').hidden=h===null&&m.alt>=0
 $('turn').textContent=m.alt<0?'Sous l’horizon':h===null?'':Math.round(Math.abs(delta))===0?'En face · levez les yeux de '+angle(m.alt):'Tournez de '+angle(Math.abs(delta))+(delta>0?' à droite':' à gauche')
 motionAlignment(page==='compass'&&active&&h!==null&&m.alt>0&&!$('flat').hidden,delta)
 $('sense').textContent=h!==null?'Cap '+angle(h)+(native?' · corrigé au lieu choisi':' · référence du navigateur, approximative'):active?'Cap indisponible ou instable · nord en haut. Posez le téléphone à plat, sinon utilisez une boussole externe.':'Mode manuel · nord en haut'
}
function bearing(value){
 if(!active)return
 heading=Number.isFinite(value)?wrap(value):null;last=Date.now();point()
}
function orient(e){
 let ios=Number.isFinite(e.webkitCompassHeading)
 if(!ios&&!e.absolute)return bearing(null)
 let rot=screen.orientation?.angle??window.orientation??0
 if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||Math.abs(e.beta)>25||Math.abs(e.gamma)>25||(!ios&&!Number.isFinite(e.alpha))||(ios&&(!Number.isFinite(e.webkitCompassAccuracy)||e.webkitCompassAccuracy<0||e.webkitCompassAccuracy>25)))return bearing(null)
 bearing((ios?e.webkitCompassHeading:-e.alpha)+rot)
}
function stop(){
 active=false;heading=null;last=0
 if(native)native.stopCompass()
 for(let n of ['deviceorientationabsolute','deviceorientation'])removeEventListener(n,orient)
 $('start').textContent='Activer la boussole'
 if(page==='compass')point()
}
$('start').onclick=async()=>{
 if(active)return stop()
 active=true;$('start').textContent='Arrêter la boussole';point()
 if(native)return native.compass(lat,lon)
 try{
  if(window.DeviceOrientationEvent?.requestPermission&&await DeviceOrientationEvent.requestPermission(true)!=='granted')throw Error()
  if(active)for(let n of ['deviceorientationabsolute','deviceorientation'])addEventListener(n,orient)
 }catch{stop();$('sense').textContent='Accès refusé · repérage manuel'}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
setInterval(()=>{if(page==='compass')point();if(live&&page==='day'&&$('explore').hidden){date=new Date();day()}},10000)

const standaloneApple=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches
$('how').textContent=window.luneaPreview?'Aperçu autonome hors ligne.':standaloneApple?'Lunéa est ouverte depuis l’écran d’accueil.':'Dans Safari, touchez Partager, puis Sur l’écran d’accueil. Activez « Ouvrir comme app web » si proposé, puis touchez Ajouter.'
if(!window.luneaPreview && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
 navigator.serviceWorker.register('./sw.js').catch(()=>{$('how').textContent+=' · Hors ligne indisponible. Rechargez avec une connexion.'})
}
initMotion()
initScenery()
initCalendar()
idle()
show('day')
