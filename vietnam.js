'use strict'
// Civil date keys, independent of the observer's zone. Vietnamese month
// starts from new moons in UTC+7, anchored to Tết. No leap month in 2026.
const vnStarts=['2025-12-20','2026-01-19','2026-02-17','2026-03-19','2026-04-17',
 '2026-05-17','2026-06-15','2026-07-14','2026-08-13','2026-09-11','2026-10-10',
 '2026-11-09','2026-12-09'].map(d=>Date.parse(d+'T00:00Z'))
const vnFeasts={
 '17/11':['Fête du Bouddha Amitābha','Lễ vía Đức Phật A Di Đà'],
 '8/12':['Éveil du Bouddha','Lễ Phật thành đạo'],
 '1/1':['Tết · Fête de Maitreya','Tết Nguyên Đán · Vía Đức Phật Di Lặc'],
 '8/2':['Renoncement de Śākyamuni','Lễ Phật xuất gia'],
 '15/2':['Parinirvāṇa du Bouddha','Lễ Phật nhập Niết bàn'],
 '19/2':['Naissance de Guanyin','Vía Quán Thế Âm Bồ Tát đản sinh'],
 '8/4':['Bain du Bouddha','Lễ tắm Phật'],
 '15/4':['Naissance du Bouddha · Vesak','Đại lễ Phật đản'],
 '19/6':['Éveil de Guanyin','Vía Quán Thế Âm Bồ Tát thành đạo'],
 '15/7':['Vu Lan · Gratitude filiale','Lễ Vu Lan báo hiếu'],
 '19/9':['Renoncement de Guanyin','Vía Quán Thế Âm Bồ Tát xuất gia']
}
function vnDate(key){
 if(new Date(key).getUTCFullYear()!==2026)return null
 let i=vnStarts.length-1
 while(vnStarts[i]>key)i--
 const day=1+(key-vnStarts[i])/DAY,month=(i+10)%12+1
 return {day,month,year:i<2?'Ất Tỵ':'Bính Ngọ',feast:vnFeasts[day+'/'+month]}
}
let vnModeActive=false,zodiacActive=false
const lotus='<svg aria-hidden="true" viewBox="0 0 42 32" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 29Q6 16 21 2Q36 16 21 29ZM21 29Q5 29 6 9Q13 11 15 16M21 29Q37 29 36 9Q29 11 27 16M6 17L1 16Q5 31 21 29Q37 31 41 16L36 17"/></svg>'
function switchCalendar(vn){
 zodiacActive=vn==='zodiac'
 vnModeActive=!!vn
 $('monthTitle').textContent=zodiacActive?'Zodiaques':vnModeActive?'Lunaire vietnamien':'Phases du mois'
 $('month').classList.toggle('vn',vnModeActive)
 $('month').classList.toggle('zodiac',zodiacActive)
 $('zodMode').setAttribute('aria-pressed',String(zodiacActive))
 $('vnMode').setAttribute('aria-pressed',String(vn===true))
 $('phasesMode').setAttribute('aria-pressed',String(!vn))
 calendar(selected)
}
function initVietnam(){
 $('vnMode').insertAdjacentHTML('afterbegin',lotus)
 $('vnMode').onclick=()=>switchCalendar(true)
 $('zodMode').onclick=()=>switchCalendar('zodiac')
 $('tradClose').onclick=()=>$('traditions').close()
 $('phasesMode').onclick=()=>switchCalendar(false)
}
function renderVietnam(key){
 const panel=$('vnPanel'),v=vnDate(key)
 for(const id of ['card','special','phaseHelp'])$(id).hidden=vnModeActive
 panel.hidden=$('vnYear').hidden=!vnModeActive
 $('vnSources').hidden=!vnModeActive||!v||zodiacActive
 $('month').classList.toggle('sixRows',$('grid').children.length>42)
 $('grid').hidden=vnModeActive&&!v
 if(!vnModeActive)return
 $('vnYear').textContent=zodiacActive?'Chine et Occident · '+zone.replace(/_/g,' '):v?'Âm lịch · '+v.year+' · Vietnam (UTC+7)':'Vietnam · UTC+7'
 if(!v){
  panel.innerHTML='<p>Cette vue couvre uniquement 2026. La date sélectionnée est conservée.</p><button>Ouvrir janvier 2026</button>'
  panel.querySelector('button').onclick=()=>jump(Date.UTC(2026,0))
  return
 }
 if(zodiacActive)return renderZodiac(key)
 const start=monthStart(key),dates=[]
 $('grid').querySelectorAll('button').forEach((b,i)=>{
  const d=start+i*DAY,l=vnDate(d),mark=l.day===1||l.day===15
  b.classList.remove('major','event')
  b.classList.toggle('marker',mark)
  b.lastElementChild.innerHTML=(i+1)+'<em>'+l.day+(l.day===1?'/'+l.month:'')+'</em>'
  if(l.feast)b.insertAdjacentHTML('beforeend',lotus)
  b.setAttribute('aria-label',shortDay(instant(d,12))+', jour lunaire '+l.day+', mois '+l.month+(l.feast?', '+l.feast[0]:''))
  if(mark||l.feast)dates.push([d,l.feast?.[0]||(l.day===1?'Début du mois '+l.month:'15ᵉ jour lunaire')])
 })
 const label=v.feast||[v.day===1?'Début du mois lunaire':v.day===15?'15ᵉ jour lunaire':'Calendrier vietnamien',
  'Ngày '+v.day+' tháng '+v.month+' năm '+v.year]
 panel.innerHTML='<div class="vnLegend"><span>'+new Date(key).getUTCDate()+' Civil</span><span><em>'+v.day+'</em> Lunaire</span><span>● 1ᵉʳ et 15ᵉ</span><span>'+lotus+' Fête bouddhiste</span></div>'+
  '<article aria-live="polite">'+lotus+'<b>'+fmt(instant(key,12),{day:'numeric',month:'long'})+' · '+v.day+(v.day===1?'ᵉʳ':'ᵉ')+' jour du '+v.month+(v.month===1?'ᵉʳ':'ᵉ')+' mois lunaire</b><h2>'+label[0]+'</h2><span lang="vi">'+label[1]+'</span></article>'+
  '<div class="vnActions"><button id="vnDates">Dates du mois</button><button class="main" id="vnSky">Voir le ciel ›</button></div>'+
  '<dialog id="vnDialog"><div class="row"><h2>Dates du mois</h2><button id="vnClose">Fermer</button></div></dialog>'
 const feasts=vnStarts.flatMap(start=>{
  const month=(vnStarts.indexOf(start)+10)%12+1
  return Object.keys(vnFeasts).filter(k=>+k.split('/')[1]===month).map(k=>{
   const day=start+(parseInt(k)-1)*DAY
   return [day,vnFeasts[k][0]]
  })
 }).filter(([d])=>vnDate(d)).sort((a,b)=>a[0]-b[0])
 const next=feasts.find(([d])=>d>key)
 const article=panel.querySelector('article')
 if(v.feast){
  const meaning=document.createElement('div')
  meaning.className='meaning'
  meaning.textContent=vnMeaning[v.day+'/'+v.month]
  article.append(meaning)
 }else if(next){
  const b=document.createElement('button')
  b.className='nextFeast'
  b.textContent='Prochaine fête · '+shortDay(instant(next[0],12))+' · '+next[1]+' ›'
  b.onclick=()=>jump(next[0])
  article.append(b)
 }
 const all=document.createElement('button')
 all.textContent='12 fêtes'
 all.setAttribute('aria-label','Les 12 fêtes bouddhistes de 2026')
 all.onclick=()=>traditionList('12 fêtes bouddhistes · 2026',feasts)
 $('vnSky').before(all)
 for(const [d,name] of dates){
  const b=document.createElement('button')
  b.textContent=shortDay(instant(d,12))+' · '+name
  b.onclick=()=>{$('vnDialog').close();jump(d)}
  $('vnDialog').append(b)
 }
 $('vnClose').onclick=()=>$('vnDialog').close()
 $('vnDates').onclick=()=>$('vnDialog').showModal()
 $('vnSky').onclick=()=>{switchCalendar(false);$('card').scrollIntoView({block:'center'})}
}
const vnMeaning={
 '17/11':'Hommage à Amitābha, le Bouddha de la Lumière infinie.',
 '8/12':'Commémoration de l’éveil de Śākyamuni sous l’arbre de la Bodhi.',
 '1/1':'Le Nouvel An lunaire célèbre aussi Maitreya, le Bouddha du futur.',
 '8/2':'Le prince quitte la vie de cour pour chercher la voie de l’éveil.',
 '15/2':'Commémoration du passage du Bouddha dans le nirvāṇa final.',
 '19/2':'Hommage à la naissance de la figure de la compassion.',
 '8/4':'Le bain rituel d’une statue du Bouddha enfant symbolise la purification.',
 '15/4':'La fête de Phật đản commémore la naissance du Bouddha.',
 '19/6':'Cette journée célèbre l’éveil de Quán Thế Âm.',
 '15/7':'Une journée pour exprimer sa gratitude envers ses parents et ses ancêtres.',
 '19/9':'Commémoration du renoncement de Quán Thế Âm à la vie mondaine.'
}
function traditionList(title,rows){
 $('tradTitle').textContent=title
 $('tradList').replaceChildren()
 for(const [day,name] of rows){
  const b=document.createElement('button')
  b.textContent=shortDay(instant(day,12))+' · '+name
  b.onclick=()=>{$('traditions').close();jump(day);$('grid').querySelector('[aria-pressed=true]').focus()}
  $('tradList').append(b)
 }
 $('traditions').showModal()
}

// NAOJ 2026: solar longitude at 30° intervals, converted from JST to UTC.
const zodiacNames='Capricorne Verseau Poissons Bélier Taureau Gémeaux Cancer Lion Vierge Balance Scorpion Sagittaire Capricorne'.split(' ')
const zodiacGlyphs='♑♒♓♈♉♊♋♌♍♎♏♐♑'
const zodiacTimes=[[20,1,45],[18,15,52],[20,14,46],[20,1,39],[21,0,37],[21,8,25],
 [22,19,13],[23,2,19],[23,0,5],[23,9,38],[22,7,23],[21,20,50]].map(([d,h,m],i)=>Date.UTC(2026,i,d,h,m))
const chineseNewYear=Date.UTC(2026,1,17)
function renderZodiac(key){
 const changes=zodiacTimes.map(t=>dateKey(t)),start=monthStart(key)
 const sign=d=>changes.filter(k=>k<=d).length
 $('grid').querySelectorAll('button').forEach((b,i)=>{
  const d=start+i*DAY,j=sign(d),newYear=d===chineseNewYear
  b.classList.remove('major','event')
  b.classList.toggle('marker',changes.includes(d))
  b.innerHTML=(i+1)+'<em>'+zodiacGlyphs[j]+'︎</em>'+(newYear?'<i>春</i>':'')
  b.setAttribute('aria-label',shortDay(instant(d,12))+' · '+zodiacNames[j]+(newYear?' · Nouvel An chinois':'')+(changes.includes(d)?' · changement de signe':''))
 })
 const i=sign(key),chinese=key<chineseNewYear?'Serpent de Bois':'Cheval de Feu'
 const when=changes.includes(key)?zodiacNames[i-1]+' → '+zodiacNames[i]+' à '+clock(zodiacTimes[i-1]):zodiacNames[i]
 const rows=changes.map((d,j)=>[d,'Soleil en '+zodiacNames[j+1]+' · '+clock(zodiacTimes[j])])
 rows.push([chineseNewYear,'Nouvel An chinois · Cheval de Feu'])
 $('vnPanel').innerHTML='<div class="vnLegend"><span>● Changement de signe</span><span>春 Nouvel An chinois</span></div>'+
  '<article aria-live="polite"><b>'+fmt(instant(key,12),{day:'numeric',month:'long'})+' · Zodiaque tropical</b><h2>'+when+'</h2>'+
  '<span>'+(key===chineseNewYear?'Nouvel An chinois':'Année chinoise')+' · '+chinese+'</span></article>'+
  '<div class="vnActions"><button id="allSigns">Repères des zodiaques</button><button id="signSky" class="main">Voir le ciel ›</button></div>'+
  '<details><summary>Conventions et sources · 2026</summary><p>Le symbole indique le signe solaire tropical en fin de journée dans le fuseau choisi. Les heures de transition sont locales. Le signe chinois change à la date civile du Nouvel An lunaire, le 17 février, indépendamment du fuseau.</p><p>Observatoire astronomique national du Japon · eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou262.html<br>Observatoire de Hong Kong · hko.gov.hk/en/gts/time/calendar/pdf/files/2026e.pdf<br>Smithsonian · si.edu/spotlight/lunar-year-horse et lunar-year-snake</p></details>'
 $('allSigns').onclick=()=>traditionList('Repères des zodiaques',rows.sort((a,b)=>a[0]-b[0]))
 $('signSky').onclick=()=>{switchCalendar(false);$('card').scrollIntoView({block:'center'})}
}
