'use strict'
// A day key is the UTC midnight encoding of a calendar date, not the physical instant.
const DAY=86400000,HOUR=3600000,deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
let zone,parts,calendarEvents=[]
function setZone(z){
 zone=z
 parts=new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
}
function wall(t){
 const v={}
 for(const p of parts.formatToParts(t))if(p.type!=='literal')v[p.type]=Number(p.value)
 return Date.UTC(v.year,v.month-1,v.day,v.hour%24,v.minute)
}
const dateKey=t=>Math.floor(wall(t)/DAY)*DAY
function instant(key,h=0){
 const target=key+h*HOUR
 let t=target
 for(let i=0;i<4;i++){
  const diff=target-wall(t)
  if(!diff)return t
  t+=diff
 }
 return Math.max(t,t+target-wall(t))
}
const localText=(t,opts)=>new Date(t).toLocaleDateString('fr-FR',{...opts,timeZone:zone})
const clock=t=>new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:zone})
const shortDay=t=>localText(t,{day:'numeric',month:'short'})
function nextPhases(t){
 const end=Date.UTC(2027,0,1),start=Date.UTC(2026,0,1)
 if(t>=end||t<start-40*DAY)return phases(t)
 const before=t<start?phases(t).filter(q=>q.t<start):[]
 return [...before,...usno.filter(q=>q.t>=t),...phases(end)].slice(0,5)
}
function localTimes(key){
 return crossings(instant(key),instant(key+DAY),lat,lon)
}
// NASA GSFC, polynomial Besselian elements. East-positive longitude.
// https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2026Aug12Tbeselm.html
// https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2026Feb17Abeselm.html
const solarData=[
 {base:Date.UTC(2026,1,17,12),dt:71.2,x:[.322033,.4827116,-.0000336,-.0000049],y:[-.926964,.2355386,.0001168,-.0000033],d:[-11.87930,.014049,.000002],mu:[356.51443,15.001985],l1:[.557719,-.0001181,-.0000111],l2:[.011523,-.0001175,-.0000111],f1:.0047320,f2:.0047085,peak:'2026-02-17T12:12Z',name:'Éclipse annulaire de Soleil'},
 {base:Date.UTC(2026,7,12,18),dt:71.4,x:[.475593,.5189288,-.0000773,-.0000088],y:[.771161,-.2301664,-.0001245,.0000037],d:[14.79667,-.012065,-.000003],mu:[88.74776,15.003093],l1:[.537954,.0000940,-.0000121],l2:[-.008142,.0000935,-.0000121],f1:.0046141,f2:.0045911,peak:'2026-08-12T17:46Z',name:'Éclipse totale de Soleil'}
]
function solarEvent(e){
 const u=Math.atan(.99664719*Math.tan(lat*rad)),rc=Math.cos(u),rs=.99664719*Math.sin(u)
 let best=0,t=Date.parse(e.peak),type='partielle'
 for(let i=-1080;i<=1080;i++){
  const h=i/360,p=([a,b,c=0,d=0])=>a+h*(b+h*(c+h*d))
  const dec=p(e.d),ha=p(e.mu)+lon-e.dt/240*1.002738
  if(sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(ha)<0)continue
  const xi=rc*sin(ha),eta=rs*cos(dec)-rc*sin(dec)*cos(ha),z=rs*sin(dec)+rc*cos(dec)*cos(ha)
  const l1=p(e.l1)-z*e.f1,l2=p(e.l2)-z*e.f2
  const dist=Math.hypot(p(e.x)-xi,p(e.y)-eta),mag=(l1-dist)/(l1+l2)
  if(mag>best){
   t=e.base+i*10000-e.dt*1000;best=mag
   type=dist<Math.abs(l2)?(l2<0?'totale':'annulaire'):'partielle'
  }
 }
 const text=best?'Ici, éclipse '+type+' · maximum observable vers '+clock(t)+'. Protection solaire ISO 12312-2 indispensable.':'Non visible ici selon le calcul local.'
 return {t,name:e.name,text,color:'#ffca83',kind:'solar',best,type}
}
// UTC contact times, timeanddate.com/eclipse/lunar/2026-march-3 and /2026-august-28
function lunarEvent(total){
 const start=Date.UTC(2026,total?2:7,total?3:28)
 const [p1,u1,u2,peak,u3,u4,p4]=(total?[524,590,665,694,723,797,863]:[84,154,Infinity,253,-Infinity,352,422])
 let closest=null,rank=0
 for(let i=p1;i<=p4;i++){
  const t=start+i*60000
  if(moon(t,lat,lon).edge<0)continue
  const r=i>=u2&&i<=u3?3:i>=u1&&i<=u4?2:1
  if(r>rank||r===rank&&Math.abs(i-peak)<Math.abs(closest-peak)){rank=r;closest=i}
 }
 const t=start+(closest??peak)*60000
 const text=rank?['','Pénombre seule, contraste discret','Phase partielle visible','Totalité visible · teinte cuivrée possible'][rank]+' ici vers '+clock(t)+'.':'Non visible ici · Lune sous l’horizon.'
 return {t,name:total?'Lune rouge · éclipse totale':'Éclipse partielle de Lune',text,color:'#ff9984',kind:'lunar',rank}
}
function rebuildEvents(){
 const out=[...solarData.map(solarEvent),lunarEvent(true),lunarEvent(false)]
 let lastMonth=''
 for(const {t,k} of usno){
  if(k!==2)continue
  const month=new Date(dateKey(t)).toISOString().slice(0,7)
  const blue=lastMonth===month;lastMonth=month
  const supermoon=[10,11].includes(new Date(t).getUTCMonth())
  if(!blue&&!supermoon)continue
  const high=moon(t,lat,lon).edge>=0
  out.push({t,name:blue?'Lune bleue':'Super lune',color:blue?'#9ccfff':'#ffce98',kind:'full',
   text:(blue?'Deuxième pleine lune du mois local, sans changement de couleur.':'Pleine lune proche du périgée.')+' À '+clock(t)+', '+(high?'au-dessus de l’horizon.':'sous l’horizon ici.')})
 }
 calendarEvents=out.sort((a,b)=>a.t-b.t).map(e=>({...e,key:dateKey(e.t)}))
}
setZone('Europe/Paris')
