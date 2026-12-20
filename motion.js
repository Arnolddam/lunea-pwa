'use strict'
// Animations visuelles ponctuelles, indépendantes du moteur et des capteurs.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
let motionOptOut=false
try{motionOptOut=localStorage.getItem('lunea-motion-off')==='1'}catch{}
const motionRunning=new Map()
function motionAllowed(){
 return !motionOptOut&&!motionPreference.matches&&!document.hidden
}
function cancelMotion(element){
 const animation=motionRunning.get(element)
 if(animation){animation.cancel();motionRunning.delete(element)}
}
function cancelAllMotion(){
 for(const element of motionRunning.keys())cancelMotion(element)
}
function playMotion(element,keyframes,duration){
 if(!element||!motionAllowed()||!element.animate||!element.isConnected)return
 cancelMotion(element)
 try{
  const animation=element.animate(keyframes,{duration,easing:'ease-out'})
  motionRunning.set(element,animation)
  animation.finished.catch(()=>{}).then(()=>{if(motionRunning.get(element)===animation)motionRunning.delete(element)})
 }catch{/* Le rendu fixe reste disponible. */}
}
function initMotion(){
 const toggle=$('motionToggle')
 function update(){
  const allowed=!motionOptOut&&!motionPreference.matches
  toggle.textContent=allowed?'Désactiver les animations':'Activer les animations'
  if(motionPreference.matches)toggle.textContent='Animations réduites · système'
  toggle.setAttribute('aria-pressed',String(allowed))
  toggle.disabled=motionPreference.matches
  document.documentElement.dataset.motion=allowed?'on':'off'
  if(!allowed)cancelAllMotion()
 }
 toggle.onclick=()=>{
  motionOptOut=!motionOptOut
  try{localStorage.setItem('lunea-motion-off',motionOptOut?'1':'0')}catch{}
  update()
 }
 if(motionPreference.addEventListener)motionPreference.addEventListener('change',update)
 else motionPreference.addListener(update)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAllMotion()})
 window.addEventListener('pagehide',cancelAllMotion)
 document.addEventListener('pointerdown',event=>{
  const button=event.target.closest('button:not(:disabled)')
  if(button)playMotion(button,[{filter:'brightness(.92)'},{filter:'brightness(1.13)'},{filter:'brightness(1)'}],160)
 },true)
 update()
}
function motionPhoto(){
 const orb=$('orb'),img=orb.querySelector('img')
 if(!img||page!=='day')return
 const show=()=>{
  if(orb.querySelector('img')!==img||page!=='day'||!motionAllowed())return
  playMotion(img,[{opacity:.35},{opacity:1}],520)
  playMotion(orb,[{boxShadow:'0 0 0 0 transparent'},{boxShadow:'0 0 22px 4px #f4c07855'},{boxShadow:'0 0 0 0 transparent'}],1400)
 }
 if(img.complete&&img.naturalWidth)show()
 else img.decode?.().then(show).catch(()=>{})
}
let lastMotionDate=null
function motionSelection(key){
 if(page!=='month'||key===lastMotionDate)return
 lastMotionDate=key
 const button=$('grid').querySelector('[aria-pressed=true]')
 playMotion(button,[{boxShadow:'inset 0 0 0 0 #ffce90'},{boxShadow:'inset 0 0 0 3px #ffce90bb'},{boxShadow:'inset 0 0 0 0 transparent'}],320)
}
let alignedMotion=false
function motionAlignment(valid,delta){
 if(!valid||Math.abs(delta)>3){alignedMotion=false;cancelMotion($('flat'));return}
 // Même état d'alignement que le texte « En face ».
 if(Math.round(Math.abs(delta))===0&&!alignedMotion){
  alignedMotion=true
  playMotion($('flat'),[{boxShadow:'0 0 0 0 transparent'},{boxShadow:'0 0 18px 2px #f6c98166'},{boxShadow:'0 0 0 0 transparent'}],1400)
 }
}
function resetMotionView(){
 cancelAllMotion()
 alignedMotion=false
 lastMotionDate=null
 arcLast=null
}
// Arc d'écoulement du temps entre deux franchissements réels.
// Un cache par lieu/jour évite de relancer les franchissements à chaque curseur.
let arcContext='',arcCache=new Map(),arcLast=null
function motionArcWindow(t,m,current){
 if(!(m.alt>0&&m.edge>=0))return null
 const context=[lat,lon,zone].join(':')
 if(context!==arcContext){arcContext=context;arcCache.clear();arcLast=null}
 const key=dateKey(t)
 if(arcCache.size>12)arcCache.clear()
 arcCache.set(key,current)
 const get=k=>{
  if(!arcCache.has(k))arcCache.set(k,localTimes(k))
  return arcCache.get(k)
 }
 let previous=null,next=null
 function examine(day){
  for(const kind of ['rise','set'])for(const event of day[kind]){
   const at=+event
   if(at<=t&&(!previous||at>previous.at))previous={at,kind}
   if(at>t&&(!next||at<next.at))next={at,kind}
  }
 }
 examine(current)
 for(let offset=1;offset<=2;offset++){
  if(!previous)examine(get(key-offset*DAY))
  if(!next)examine(get(key+offset*DAY))
  if(previous&&next)break
 }
 if(previous?.kind!=='rise'||next?.kind!=='set'||!(next.at>previous.at))return null
 return {rise:previous.at,set:next.at,fraction:Math.max(0,Math.min(1,(t-previous.at)/(next.at-previous.at)))}
}
function motionArcPoint(ratio){
 return {x:10+240*ratio,y:24-56*ratio*(1-ratio)}
}
function renderMotionArc(t,m,current){
 const arc=$('horizonArc'),dot=$('horizonDot'),windowTimes=motionArcWindow(t,m,current)
 arc.hidden=!windowTimes
 if(!windowTimes){arcLast=null;cancelMotion(dot);return}
 const {rise,set,fraction}=windowTimes
 const p=motionArcPoint(fraction),interval=rise+':'+set
 const changed=!arcLast||arcLast.interval!==interval
 const last=arcLast
 dot.setAttribute('cx',String(p.x));dot.setAttribute('cy',String(p.y))
 $('arcRise').textContent=shortDay(rise)+' '+clock(rise)+' · lever'
 $('arcSet').textContent='coucher · '+shortDay(set)+' '+clock(set)
 $('arcProgress').textContent='Temps écoulé · '+Math.round(fraction*100)+' %'
 arc.setAttribute('aria-label', $('arcProgress').textContent+' · '+$('arcRise').textContent+' · '+$('arcSet').textContent+' · '+zone)
 arcLast={interval,fraction}
 // Une seule animation au début de la période affichée. Les mises à jour directes restent instantanées.
 if(changed&&page==='day'){
  const points=Array.from({length:13},(_,i)=>{
   const at=motionArcPoint(fraction*i/12)
   return {transform:'translate('+(at.x-p.x)+'px,'+(at.y-p.y)+'px)',opacity:.55+.45*i/12}
  })
  playMotion(dot,points,700)
 }else if(last&&Math.abs(last.fraction-fraction)>.001)cancelMotion(dot)
}

