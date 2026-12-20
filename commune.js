'use strict'
// Index par demi-degré. Les polygones incluent leurs trous. Aucun appel réseau.
function communeAt(lat,lon,accuracy){
 if(typeof communeData==='undefined'||![lat,lon,accuracy].every(Number.isFinite)||
    Math.abs(lat)>90||Math.abs(lon)>180||accuracy<=0||accuracy>1000)return null
 const ids=communeData.grid[Math.floor(lon*2)+','+Math.floor(lat*2)]||[]
 const east=110000*Math.cos(lat*Math.PI/180)
 // Marge supplémentaire pour les contours simplifiés à 100 m et leur quantification.
 const limit=(accuracy+200)**2
 let result=null
 for(const id of ids){
  const [name,encoded]=communeData.rows[id]
  const bytes=atob(encoded)
  let k=0
  function read(){
   let n=0,s=0,c
   do{
    if(k>=bytes.length||s>28)throw Error('Contour illisible')
    c=bytes.charCodeAt(k++);n|=(c&127)<<s;s+=7
   }while(c&128)
   return n
  }
  function delta(){const n=read();return (n>>>1)^-(n&1)}
  while(k<bytes.length){
   let inside=false,near=false
   for(let rings=read();rings>0;rings--){
    const count=read()
    let x=0,y=0,firstX,firstY,px,py
    for(let i=0;i<=count;i++){
     if(i<count){x+=delta();y+=delta()}
     const a=i===count?firstX:(x/1e5-lon)*east
     const b=i===count?firstY:(y/1e5-lat)*110000
     if(!i){firstX=a;firstY=b}
     else{
      const dx=a-px,dy=b-py
      if((py>0)!==(b>0)&&px-py*dx/dy>0)inside=!inside
      const t=Math.max(0,Math.min(1,-(px*dx+py*dy)/(dx*dx+dy*dy||1)))
      if((px+t*dx)**2+(py+t*dy)**2<=limit)near=true
     }
     px=a;py=b
    }
   }
   if(inside){
    if(near||result)return null
    result=name
   }
  }
 }
 return result
}
