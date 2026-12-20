'use strict'
// Photo indices 0–8 match the reference cities in app.js. Distances in km.
const backgrounds=[
 ['Paris','Pedro Kümmel','x1mQuq9lBq0','54% 29%'],
 ['Lyon','Baptiste Riethmann','VVndz7LAz94','50% 24%'],
 ['Marseille','Kamilla Isalieva','ypVeIkDE1xw','50% 55%'],
 ['Lille','Pourya Gohari','1bJz_UUUrlU','50% 35%'],
 ['Bordeaux','Michael','cjp-HVsxOF0','50% 45%'],
 ['Brest','G H ☾ S T','aM-F_Vxm3hA','50% 50%'],
 ['Bruxelles','Samuel Isaacs','weAm43Qu5Ag','50% 19%'],
 ['Montréal','Fenil Patel','18V-hfapRcE','50% 52%'],
 ['La Réunion','Oscar Brouchot','hItWvMNXDWQ','50% 42%'],
 ['Fjord · illustration','Wolfgang Hasselmann','PZqTN_hxj0w','50% 64%'],
 ['Tropiques · illustration','Rama Krushna Behera','VKv15YVJrWM','50% 56%'],
 ['Lac · illustration','Brian Cornelius','GQKElQRnoIg','50% 49%'],
 ['Ciel étoilé à Eslohe','Evgeni Tcherkasski','Wfmjg9oySJY']
]
function landscapeIndex(a,b){
 let best=25,index=Math.abs(a)>=60?9:Math.abs(a)<=23.44?10:11
 cities.forEach(([,x,y],i)=>{
  const hav=sin((a-x)/2)**2+cos(a)*cos(x)*sin((b-y)/2)**2
  const km=12742*Math.asin(Math.sqrt(Math.min(1,hav)))
  if(km<best){best=km;index=i}
 })
 return index
}
// USNO approximate geocentric solar coordinates, UTC instant and east longitude.
function sunlight(t,latitude,longitude){
 const d=(t-946728000000)/86400000
 const g=357.529+.98560028*d
 const l=280.459+.98564736*d+1.915*sin(g)+.020*sin(2*g)
 const e=23.439-.00000036*d
 const ra=atan(cos(e)*sin(l),cos(l))
 const sd=sin(e)*sin(l)
 const ha=wrap(280.46061837+360.98564736629*d+longitude-ra+180)-180
 const up=sin(latitude)*sd+cos(latitude)*Math.sqrt(1-sd*sd)*cos(ha)
 const altitude=Math.asin(Math.min(1,Math.max(-1,up)))/rad
 const morning=ha<0
 const label=altitude < -12?'Nuit':altitude < -.833?(morning?'Aube':'Crépuscule'):
  altitude < 6?(morning?'Soleil levant':'Soleil bas'):'Jour'
 return {altitude,morning,label}
}
function ramp(x,a,b){
 const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
function horizonLabel(t,m,times){
 const up=m.edge>=0
 const event=up?'set':'rise'
 const label=up?'Au-dessus de l’horizon':'Sous l’horizon'
 const next=times[event].find(x=>+x>t)
 if(!next)return label+' · '+(up?'pas de coucher':'pas de lever')+' d’ici minuit'
 if(up)return label+' jusqu’à '+clock(next)
 const minutes=Math.max(1,Math.floor((next-t)/60000))
 const delay=minutes<60?minutes+' min':Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0')
 return label+' · '+(up?'coucher':'lever')+' dans '+delay
}
function drawScene(t,m,q,times=localTimes(dateKey(t))){
 displayFind(m)
 $('visibility').textContent=horizonLabel(t,m,times)
 $('dayDirection').textContent=dir(m.az)+' · Hauteur '+angle(m.alt)
 renderMotionArc(t,m,times)
 $('land').classList.toggle('belowHorizon',m.edge<0)
 const {altitude:h,morning,label}=sunlight(t,lat,lon)
 const light=ramp(h,-12,13),warm=ramp(h,-12,-1)*(1-ramp(h,0,14))
 const i=landscapeIndex(lat,lon),bg=backgrounds[i],scene=$('land')
 scene.dataset.site=i
 scene.dataset.light=label
 scene.style.setProperty('--light',light)
 scene.style.setProperty('--warm',warm)
 scene.style.setProperty('--night',1-ramp(h,-14,-2))
 scene.style.setProperty('--glow',morning?'23%':'77%')
 scene.style.setProperty('--tint',morning?'#ffb397':'#ff8849')
 $('view').style.backgroundImage='url(site'+i+'.webp)'
 $('view').style.backgroundPosition=bg[3]
 $('view').style.filter='brightness('+(.61+.48*light)+') saturate('+(.75+.4*light)+')'
 if($('orb').querySelector('img')?.getAttribute('src')!==frameFor(m).file||
    $('orb').dataset.south!==String(lat<0)){
  $('orb').innerHTML=photo(m)
  $('orb').dataset.south=String(lat<0)
  motionPhoto()
 }
 $('phase').textContent=names[dateKey(q.t)===dateKey(t)?2*q.k:Math.floor(m.phase/90)*2+1]
 $('percent').textContent=Math.round(m.light)+' % éclairés'
 const direct=live&&$('explore').hidden
 $('date').textContent=(direct?'En direct · ':'Aperçu du ')+fmt(t,{day:'numeric',month:'long',year:'numeric'})
 $('lightTime').textContent=clock(t)+($('explore').hidden?' · Modifier l’heure ⌄':' · '+label+' ⌃')
 $('lightTime').setAttribute('aria-label',label+' à '+clock(t)+' · Explorer la lumière · '+bg[0])
 $('skyCaption').textContent='Aperçu · '+bg[0]+' · '+zone.replace(/_/g,' ')
}
function resetPreview(){
 $('explore').hidden=true
 $('lightTime').setAttribute('aria-expanded','false')
}
function initScenery(){
 for(const [name,author,id] of backgrounds){
  const p=document.createElement('p')
  p.textContent=name+' · '+author+' · unsplash.com/photos/'+id
  $('landCredits').append(p)
 }
 function resume(){
  resetPreview()
  if(live)date=new Date()
  day()
 }
 $('resetSky').onclick=resume
 $('lightTime').onclick=()=>{
  if(!$('explore').hidden)return resume()
  $('explore').hidden=false
  $('lightTime').setAttribute('aria-expanded','true')
  $('resetSky').textContent=live?'Revenir en direct':'Revenir à midi'
  $('skyTime').value=(wall(+date)-dateKey(+date))/60000
  $('skyTime').oninput()
 }
 $('skyTime').oninput=()=>{
  const key=dateKey(+date),minutes=Number($('skyTime').value)
  const t=instant(key,minutes/60)
  drawScene(t,moon(t,lat,lon),nextPhases(instant(key))[0])
  $('skyTime').setAttribute('aria-valuetext',clock(t))
  if(wall(t)!==key+minutes*60000)$('skyCaption').textContent+=' · Heure décalée'
 }
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&live&&page==='day'&&$('explore').hidden)resume()
 })
}
