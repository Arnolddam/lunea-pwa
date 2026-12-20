'use strict'
// Columns are screen right, screen up and screen normal in east/north/up.
// The rear sight points along negative Z, even with the phone rolled.
function radarMatrix(alpha,beta,gamma,rotation){
 const a=cos(alpha),s=sin(alpha),b=cos(beta),t=sin(beta),c=cos(gamma),u=sin(gamma)
 const r=[a*c-s*t*u,-s*b,a*u+s*t*c,s*c+a*t*u,a*b,s*u-a*t*c,-b*u,t,b*c]
 for(let i=0;i<9;i+=3){
  const x=r[i],y=r[i+1]
  r[i]=x*cos(rotation)+y*sin(rotation)
  r[i+1]=y*cos(rotation)-x*sin(rotation)
 }
 return r
}
function aimAt(r,m,declination=0){
 const az=m.az-declination,e=sin(az)*cos(m.alt),n=cos(az)*cos(m.alt),up=sin(m.alt)
 const dot=i=>e*r[i]+n*r[i+3]+up*r[i+6]
 const x=dot(0),y=dot(1),front=-dot(2)
 return {distance:atan(Math.hypot(x,y),front),arrow:atan(x,y),
  dx:atan(x,Math.hypot(y,front)),dy:atan(y,Math.hypot(x,front))}
}
const scan={on:false,locked:false,since:null,last:0,next:0,run:0}
const canBuzz=native?!!native.hasMotor?.():typeof navigator.vibrate==='function'
const audioType=window.AudioContext||window.webkitAudioContext
let audioCtx,osc
$('buzzOn').checked=canBuzz
$('buzzOn').disabled=!canBuzz
$('audioOn').disabled=!audioType
$('audioOn').checked=!!audioType
function radarNote(){
 $('radarNote').textContent=[native?'Nord corrigé au lieu choisi':'Nord du navigateur · précision limitée',
  $('buzzOn').disabled?'Vibration indisponible':'',$('audioOn').disabled?'Son indisponible':''].filter(Boolean).join(' · ')
}
radarNote()
function buzz(ms){
 if(!canBuzz||ms&&!$('buzzOn').checked)return
 try{
  if(native)native.pulse(ms)
  else if(!navigator.vibrate(ms)&&ms)throw Error()
 }catch{$('buzzOn').checked=false;$('buzzOn').disabled=true;radarNote()}
}
function audioStart(){
 if(!$('audioOn').checked)return
 try{
  audioCtx??=new audioType()
  audioCtx.resume().catch(noSound)
 }catch{noSound()}
}
function noSound(){$('audioOn').checked=false;$('audioOn').disabled=true;radarNote()}
function chirp(hz){
 if(!$('audioOn').checked||!audioCtx)return
 const g=audioCtx.createGain(),now=audioCtx.currentTime
 osc=audioCtx.createOscillator()
 osc.frequency.value=hz
 g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.08,now+.008)
 g.gain.exponentialRampToValueAtTime(.0001,now+.09)
 osc.connect(g);g.connect(audioCtx.destination);osc.start();osc.stop(now+.1)
}
$('audioOn').onchange=()=>{if(!$('audioOn').checked)osc?.stop();else if(scan.on)audioStart()}
$('buzzOn').onchange=()=>{if(!$('buzzOn').checked)buzz(0);scan.next=0}
function noAim(reason){
 if(scan.last||scan.next){buzz(0);osc?.stop()}
 Object.assign(scan,{locked:false,since:null,next:0,last:0})
 $('aim').style.display='none'
 $('aligned').hidden=true
 $('scope').classList.remove('lock')
 $('radarStatus').textContent=reason
 $('radarDetail').textContent='Azimut et hauteur disponibles en haut de page.'
}
function radarFrame(r,declination=0){
 if(!scan.on||page!=='compass'||document.hidden)return
 const now=performance.now(),m=moon(Date.now(),lat,lon)
 if(m.alt<0)return noAim('Sous l’horizon')
 if(!r||r.length!==9||!r.every(Number.isFinite)||!Number.isFinite(declination))return noAim('Orientation incertaine · calibrez le téléphone')
 const {distance,arrow,dx,dy}=aimAt(r,m,declination)
 if(now-scan.last>800)scan.since=null
 scan.last=now
 const was=scan.locked
 if(distance<=3)scan.since??=now
 else scan.since=null
 scan.locked=was?distance<=5:scan.since!==null&&now-scan.since>=400
 if(was!==scan.locked){buzz(0);scan.next=0}
 const behind=distance>175
 $('scope').classList.toggle('lock',scan.locked)
 $('aligned').hidden=!scan.locked
 $('aim').style.display=scan.locked||behind||distance<.5?'none':'block'
 $('aim').style.transform='rotate('+arrow+'deg)'
 const hints=[Math.round(dx)?angle(Math.abs(dx))+(dx>0?' à droite':' à gauche'):'',
  Math.round(dy)?angle(Math.abs(dy))+(dy>0?' vers le haut':' vers le bas'):''].filter(Boolean)
 $('radarStatus').textContent=scan.locked?'Lune en face':behind?'Faites demi-tour':distance<=3?'Maintenez la visée':distance>90?'Tournez vers la flèche':hints.join(' · ')
 $('radarDetail').textContent='Écart total '+angle(distance)+(distance<=3&&!scan.locked&&hints.length?' · '+hints.join(' · '):'')
 if(now>=scan.next){
  if(scan.locked){buzz(800);if(!was)chirp(1050);scan.next=now+530}
  else{
   const slow=distance>30,mid=distance>10
   buzz(55);chirp(slow?440:mid?590:790);scan.next=now+(slow?1050:mid?540:220)
  }
 }
}
function radarOrientation(e){
 if(!e.absolute)return
 if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return radarFrame(null)
 radarFrame(radarMatrix(e.alpha,e.beta,e.gamma,screen.orientation?.angle??window.orientation??0))
}
function stopRadar(){
 if(!scan.on)return
 scan.on=false;scan.run++
 clearInterval(scan.watch)
 noAim('')
 for(const name of ['deviceorientationabsolute','deviceorientation'])removeEventListener(name,radarOrientation)
 if(native)native.stopCompass()
 audioCtx?.suspend().catch(()=>{})
 $('radar').textContent='Démarrer le radar'
 $('sight').hidden=true;$('pose').hidden=false
}
$('radar').onclick=async()=>{
 if(scan.on)return stopRadar()
 stop()
 const run=++scan.run
 scan.on=true
 $('pose').hidden=true;$('sight').hidden=false
 $('radar').textContent='Arrêter le radar'
 noAim('Recherche de l’orientation…')
 audioStart()
 const started=performance.now()
 scan.watch=setInterval(()=>{
  if(document.hidden||page!=='compass')return stopRadar()
  if(moon(Date.now(),lat,lon).alt<0)return noAim('Sous l’horizon')
  if(performance.now()-(scan.last||started)>1200)noAim('Orientation indisponible · utilisez le mode manuel')
 },200)
 if(native)return native.radar?.(lat,lon)
 try{
  if(window.DeviceOrientationEvent?.requestPermission&&await DeviceOrientationEvent.requestPermission(true)!=='granted')throw Error()
  if(run===scan.run)for(const name of ['deviceorientationabsolute','deviceorientation'])addEventListener(name,radarOrientation)
 }catch{if(run===scan.run){clearInterval(scan.watch);noAim('Accès aux capteurs refusé')}}
}
function trackingMode(flat){
 stopRadar()
 stop()
 $('modeFlat').setAttribute('aria-pressed',String(flat))
 $('modeRadar').setAttribute('aria-pressed',String(!flat))
 $('radarBox').hidden=$('radarNote').hidden=flat
 $('flat').hidden=!flat
}
$('modeFlat').onclick=()=>trackingMode(true)
$('modeRadar').onclick=()=>trackingMode(false)
$('checkPlace').onclick=()=>show('location')
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRadar()})
addEventListener('pagehide',stopRadar)
