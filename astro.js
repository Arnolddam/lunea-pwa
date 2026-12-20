const rad=Math.PI/180, sin=x=>Math.sin(x*rad),cos=x=>Math.cos(x*rad)
const wrap=x=>(x%360+360)%360, atan=(y,x)=>Math.atan2(y,x)/rad
// Meeus, Astronomical Algorithms, ch. 47. D, M, M', F multipliers,
// longitude and latitude amplitudes in microdegrees, range in metres.
const lunarLR=[
[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],
[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],
[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],
[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],
[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],
[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],
[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],
[2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],
[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],
[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],
[2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],
[2,1,-2,0,691,0],[2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],
[4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739],[2,1,0,-2,-399,0],[0,0,2,-2,-381,-4421],
[1,1,1,0,351,0],[3,0,-2,0,-340,0],[4,0,-3,0,330,0],[2,-1,2,0,327,0],
[0,2,1,0,-323,1165],[1,1,-1,0,299,0],[2,0,3,0,294,0],[2,0,-1,-2,0,8752]]
const lunarB=[
[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],
[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],
[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],
[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],
[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],
[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],
[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],
[4,0,0,-1,1021],[4,0,-1,1,833],[0,0,1,-3,777],[4,0,-2,1,671],
[2,0,0,-3,607],[2,0,2,-1,596],[2,-1,1,-1,491],[2,0,-2,1,-451],
[0,0,3,-1,439],[2,0,2,1,422],[2,0,-3,-1,421],[2,1,-1,1,-366],
[2,1,0,1,-351],[4,0,0,1,331],[2,-1,1,1,315],[2,-2,0,-1,302],
[0,0,1,3,-283],[2,1,1,-1,-229],[1,1,0,-1,223],[1,1,0,1,223],
[0,1,-2,-1,-220],[2,1,-1,-1,-220],[1,0,1,1,-185],[2,-1,-2,-1,181],
[0,1,2,1,-177],[4,0,-2,-1,176],[4,-1,-1,-1,166],[1,0,1,-1,-164],
[4,0,1,-1,132],[1,0,-1,-1,-119],[4,-1,0,-1,115],[2,-2,0,1,107]]

function lunarOrbit(T){
 const t2=T*T,t3=t2*T,t4=t3*T
 const L=wrap(218.3164477+481267.88123421*T-.0015786*t2+t3/538841-t4/65194000)
 const D=wrap(297.8501921+445267.1114034*T-.0018819*t2+t3/545868-t4/113065000)
 const M=wrap(357.5291092+35999.0502909*T-.0001536*t2+t3/24490000)
 const P=wrap(134.9633964+477198.8675055*T+.0087414*t2+t3/69699-t4/14712000)
 const F=wrap(93.272095+483202.0175233*T-.0036539*t2-t3/3526000+t4/863310000)
 const E=1-.002516*T-.0000074*t2,A=119.75+131.849*T
 let dl=3958*sin(A)+1962*sin(L-F)+318*sin(53.09+479264.29*T),dr=0
 let db=-2235*sin(L)+382*sin(313.45+481266.484*T)+175*(sin(A-F)+sin(A+F))+127*sin(L-P)-115*sin(L+P)
 for(const row of lunarLR){
  const u=row[0]*D+row[1]*M+row[2]*P+row[3]*F,e=E**Math.abs(row[1])
  dl+=e*row[4]*sin(u)
  dr+=e*row[5]*cos(u)
 }
 for(const row of lunarB)db+=row[4]*E**Math.abs(row[1])*sin(row[0]*D+row[1]*M+row[2]*P+row[3]*F)
 return {lambda:wrap(L+dl/1e6),beta:db/1e6,km:385000.56+dr/1000,L,M}
}

function lunarPosition(t){
 // TT−UTC ≈ 69.184 s for contemporary dates. UTC approximates UT1.
 const T=(t-946728000000+69184)/3155760000000
 const {lambda,beta,km,L,M}=lunarOrbit(T)
 const S=280.46646+36000.76983*T+.0003032*T*T,N=125.04452-1934.136261*T
 const psi=(-17.2*sin(N)-1.32*sin(2*S)-.23*sin(2*L)+.21*sin(2*N))/3600
 const ob=23.43929111+(-46.815*T+9.2*cos(N)+.57*cos(2*S)+.1*cos(2*L)-.09*cos(2*N))/3600
 const a=lambda+psi,xy=km*cos(beta),y=xy*sin(a),z=km*sin(beta)
 const phase=wrap(lambda-S-(1.914602-.004817*T)*sin(M)-.019993*sin(2*M)-.000289*sin(3*M)+.00569)
 return {x:xy*cos(a),y:y*cos(ob)-z*sin(ob),z:y*sin(ob)+z*cos(ob),eq:psi*cos(ob),phase,light:(1-cos(phase)*cos(beta))*50}
}

function horizontal(t,lat,lon,p){
 const d=(t-946728000000)/86400000,T=d/36525
 const st=280.46061837+360.98564736629*d+.000387933*T*T-T*T*T/38710000+lon+p.eq
 // Sea-level observer on WGS84. Subtract the observer before projecting.
 const s=sin(lat),c=cos(lat),e2=.00669437999014,r=6378.137/Math.sqrt(1-e2*s*s)
 const mer=p.x*cos(st)+p.y*sin(st)-r*c,z=p.z-r*(1-e2)*s
 const east=p.y*cos(st)-p.x*sin(st),north=z*c-mer*s,up=z*s+mer*c
 const alt=atan(up,Math.hypot(north,east)),az=wrap(atan(east,north))
 const radius=Math.asin(1737.4/Math.hypot(up,north,east))/rad
 return {az,alt,edge:alt+34/60+radius}
}
function moon(t,lat=0,lon=0){
 const p=lunarPosition(+t)
 return {phase:p.phase,light:p.light,...horizontal(+t,lat,lon,p)}
}

function events(date,lat,lon){
 return crossings(new Date(date).setHours(0,0,0,0),new Date(date).setHours(24,0,0,0),lat,lon)
}
function crossings(start,end,lat,lon){
 // Quadratic interpolation over two hours for the search only.
 // Rotation and parallax are evaluated at every step, then roots use the full series.
 const hour=3600000,out={rise:[],set:[]}
 let base=start,a=lunarPosition(start),b=lunarPosition(start+hour),c=lunarPosition(start+2*hour)
 function sample(t){
  if(t>base+2*hour){
   base+=2*hour
   a=c;b=lunarPosition(base+hour);c=lunarPosition(base+2*hour)
  }
  const u=(t-base)/hour-1
  const at=k=>b[k]+u*.5*(c[k]-a[k]+u*(c[k]+a[k]-2*b[k]))
  const edge=horizontal(t,lat,lon,{x:at('x'),y:at('y'),z:at('z'),eq:at('eq')}).edge
  return Math.abs(edge)<.001 ? h(t) : edge
 }
 const h=t=>moon(t,lat,lon).edge
 let prev=sample(start)
 for(let t=start;t<end;t+=300000){
  let lo=t,hi=Math.min(end,t+300000),next=sample(hi)
  if((prev<0)!=(next<0)){
   for(let i=0;i<19;i++){
    const mid=(lo+hi)/2
    if((h(mid)<0)==(prev<0))lo=mid;else hi=mid
   }
   if(lo<end)out[next>prev?'rise':'set'].push(new Date(lo))
  }
  prev=next
 }
 return out
}
function quarter(t,k){
 let lo=t-3*86400000,hi=t+12*86400000
 for(let i=0;i<24;i++){let mid=(lo+hi)/2;if(wrap(moon(mid).phase-k*90+180)>=180)hi=mid;else lo=mid}
 return hi
}
function phases(t){
 let k=Math.floor(moon(t).phase/90)+1
 return Array.from({length:5},(_,i)=>({k:(k+i)%4,t:quarter(t+i*7.38*86400000,k+i)}))
}

