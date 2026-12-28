// Fit existing volumes only. Never invent a missing part or load a named asset.
function fitVolumes(d){
 const rows=d.rows.map(r=>r.slice()),word=r=>foldIntent(r[0]),q=foldIntent(d.brief)
 const find=re=>rows.filter(r=>re.test(word(r)))
 const heads=find(/\b(cabeza|craneo|head|rostro|mascara|face|mask)\b/).sort((a,b)=>b[7]-a[7])
 const head=heads[0]
 if(!head)return rows
 const legs=find(/\b(piernas?|legs?|patas?|feet|pies?)\b/)
 const body=find(/\b(torso|cuerpo|body|pecho|chest|tronco)\b/)[0]
 for(const eye of find(/\b(ojos?|eyes?)\b/)){
  if(!/ojos? (?:larg|gigant|enorm)|visor/.test(q)){
   eye[8]=Math.min(eye[8],eye[7]*1.55,head[8]*.46)
   eye[7]=Math.min(eye[7],head[7]*.36)
  }
  if(eye[9]<eye[7]*.5){
   eye[1]='lens'
   eye[9]=Math.max(eye[9],eye[7]*.16)
  }
 }
 const mantles=find(/\b(capa|cloak|cape|poncho|manto|mantle)\b/)
 if(body&&legs.length){
  const floor=Math.min(...legs.map(r=>r[5]-r[8]/2))
  const knee=Math.min(...legs.map(r=>r[5]))
  const neck=head[5]-head[8]*.5
  if(knee<neck&&neck>floor&&body[5]<head[5]){
   for(const garment of mantles){
    if(/hasta (?:el )?suelo|capa larga|cubre.*piernas/.test(q))continue
    const hem=Math.max(knee,garment[5]-garment[8]/2)
    if(hem>=neck)continue
    const collar=neck+Math.min(garment[8]*.18,head[8]*.09)
    garment[5]=(collar+hem)/2;garment[8]=collar-hem
    garment[1]='drape';garment[9]=Math.max(garment[9],body[9]*1.72)
    if(body[5]-body[8]/2<hem){
     body[8]=Math.max(.1,collar-hem+.15);body[5]=(hem+collar)/2
    }
   }
  }
 }
 for(const horn of find(/\b(cuernos?|horns?|astas?|antlers?|prongs?)\b/)){
  if(horn[5]<head[5]||Math.abs(horn[10])>50||horn[7]>head[7]*.48)continue
  const t=bound((horn[4]-head[4])/head[7],-.38,.38)
  horn[4]=head[4]+t*head[7]
  const top=head[5]+head[8]*.5*Math.sqrt(1-4*t*t)
  const tip=horn[5]+horn[8]/2
  const start=top-Math.min(horn[8]*.22,horn[7]*.85)
  if(tip>top){horn[8]=tip-start;horn[5]=(tip+start)/2}
  if(!horn[12]&&t&&!/rectos?|straight/.test(q))horn[12]=Math.sign(t)*horn[7]*.45
 }
 return rows
}
// Project details onto the actual triangles, including tilted or tapered surfaces.
function frontSurface(triangles,start,end){
 const grid=Array.from({length:32},()=>[])
 let lo=Infinity,hi=-Infinity
 for(let i=start;i<end;i++)for(const p of triangles[i].slice(0,3)){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1])}
 const bin=y=>bound(Math.floor(32*(y-lo)/Math.max(1e-6,hi-lo)),0,31)
 for(let i=start;i<end;i++){
  const [a,b,c]=triangles[i]
  for(let j=bin(Math.min(a[1],b[1],c[1]));j<=bin(Math.max(a[1],b[1],c[1]));j++)grid[j].push(i)
 }
 return (x,y)=>{
  let front=-Infinity
  for(const i of grid[bin(y)]){
   const [a,b,c]=triangles[i]
   const u=b[0]-a[0],v=b[1]-a[1],w=c[0]-a[0],h=c[1]-a[1],det=u*h-w*v
   if(Math.abs(det)<1e-10)continue
   const l=((x-a[0])*h-(y-a[1])*w)/det,m=(u*(y-a[1])-v*(x-a[0]))/det
   if(l>=-1e-6&&m>=-1e-6&&l+m<=1.000001)front=Math.max(front,a[2]+l*(b[2]-a[2])+m*(c[2]-a[2]))
  }
  return front
 }
}
function mirroredRow(rows,index){
 const r=rows[index]
 return !!r[13]&&!rows.some((s,j)=>j!==index&&Math.abs(r[4]+s[4])<.05&&Math.abs(r[5]-s[5])<.1&&Math.abs(r[6]-s[6])<.1&&[1,2,7,8,9].every(k=>r[k]===s[k]))
}
// Parametric lofts, mirrored per part. All dimensions, hierarchy and palette
// are chosen at inference. Use the same topology rules for preview and export.
function spatialMesh(d,detail,tint){
 const {mesh,group,tau}=geometry()
 const finishes={matte:[0,.68],enamel:[.14,.19],metal:[.9,.24],silk:[.15,.32],glass:[.33,.105],ceramic:[.05,.24],rubber:[.03,.86],wood:[0,.56],cloth:[0,.84],gold:[.92,.19],glow:[0,.26,true],leather:[.08,.46]}
 const specs=[{name:'Root',point:[0,0,0]}],bindings=new Map(),sets=[]
 const all=[],rows=fitVolumes(d)
 const span=Math.max(...d.rows.flatMap(r=>r.slice(7,10)))
 const tag=r=>r[0].toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
 const standing=rows.some(r=>/\b(piernas?|legs?|patas?|feet|pies?)\b/.test(tag(r)))
 const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const spow=(x,e)=>Math.abs(x)<1e-9?0:Math.sign(x)*Math.pow(Math.abs(x),e)
 mesh.title=d.name;mesh.finishes={};mesh.rig={specs,bindings}
 for(const [index,row] of rows.entries()){
  const [label,form,hex,mat,x,y,z,w,h,l,rz,rx,bend,pair,parent]=row
  const face=/\b(?:ojos?|eyes?|orbita\w*|pupila\w*|cejas?|nariz|nose|pico|beak|boca|mouth)\b/.test(tag(row))
  const mirror=mirroredRow(rows,index)
  const color=hex===d.primary?tint:hex
  const material=hex===d.primary&&d.finish==='metallic'?'metal':mat
  const params=finishes[material]||finishes.matte
  mesh.finishes[color]=[material,...params]
  if(params[0]>.7)mesh.metal=true
  if(material==='enamel'||material==='metal')mesh.coating=color
  const ring=form==='ring',sq=form==='block'
  const ratio=Math.max(w,h,l)/span
  const n=4*Math.max(4,Math.round(detail*(.30+.36*Math.sqrt(ratio))))
  const steps=ring?Math.max(10,n/3|0):Math.max(10,n/2|0)
  const c=Math.cos(rz*tau/360),s=Math.sin(rz*tau/360),u=Math.cos(rx*tau/360),v=Math.sin(rx*tau/360)
  sets.push([])
  for(const sign of mirror?[1,-1]:[1]){
   const part=(index+1)+' · '+label+(mirror?(sign>0?' R':' L'):'')
   group(part)
   const begin=mesh.length
   let base=sets[parent]?.[sign<0?1:0]||sets[parent]?.[0]
   if(face&&base){
    const main=rows.slice(0,index).findLastIndex(r=>/\b(?:cabeza|head|rostro|mascara|cara|mask|face|casco)\b/.test(tag(r))&&r[7]>=w*1.6)
    if(main>=0&&!/ojo|eye/.test(tag(d.rows[parent])))base=sets[main][0]
   }
   const foundation=base&&/^(?:base|pedestal|peana|stand)\b/.test(tag(rows[base.index]))
   const carried=standing&&/\b(?:torso|cuerpo|body|chest|pecho|tronco|manto|cloak|cape|capa|cabeza|head)\b/.test(tag(row))
   // A pedestal supports the feet. Pulling a torso directly onto it buries the legs.
   const fixed=standing&&(foundation&&carried||/\b(piernas?|legs?|patas?|feet|pies?)\b/.test(tag(row)))
   const shift=!fixed&&base?base.shift.slice():[0,0,0]
   const project=(i,j)=>{
    const a=i*tau/n,f=j/steps,t=f*Math.PI
    let radius=Math.sin(t),height=-Math.cos(t),e=1
    if(ring){height=-Math.sin(2*t);radius=.775+.225*Math.cos(2*t)}
    else if(sq||form==='drum'||form==='taper'){
     e=sq?.22:1;radius=spow(radius,.19);height=spow(height,.19)
     if(form==='taper')radius*=.77-.23*height
    }else if(form==='capsule'){radius=spow(radius,.62);height=spow(height,.78)}
    else if(form==='drop')radius*=.91-.34*height
    else if(form==='horn'||form==='cone'||form==='blade'){
     height=2*f-1
     radius=f===0?0:(1-f)**(form==='horn'?.43:form==='blade'?.42:1)
     if(form==='horn'){height=-Math.cos(t);radius=spow(Math.sin(t),.44)*(1.08-.59*f)}
     if(form==='blade')e=1.78
    }else if(form==='leaf')radius=spow(radius,1.38)
    else if(form==='drape'){
     const hem=(1-f)**1.6
     radius=f===0||f===1?0:(.48+.53*hem)*(1+.098*Math.cos(8*a+1.08*f)+.04*Math.sin(4*a))
     height=2*f-1+.145*hem*Math.cos(8*a)+.05*hem*Math.sin(5*a)
    }
    if(!ring&&(j===0||j===steps))radius=0
    const curve=form==='horn'?bend*Math.sin(f*Math.PI)*1.15+bend*.38*f:bend*f*f
    const dx=w*.5*radius*spow(Math.cos(a),e)+curve,dy=h*.5*height,dz=l*.5*radius*spow(Math.sin(a),e)
    const py=dy*u-dz*v
    return [sign*(x+c*dx-s*py)+shift[0],y+s*dx+c*py+shift[1],z+dy*v+dz*u+shift[2]]
   }
   // Coarse samples for the attachment are independent of export resolution.
   const center=[sign*x+shift[0],y+shift[1],z+shift[2]]
   const samples=[]
   for(let i=0;i<12;i++)for(let j=0;j<=8;j++)samples.push(project(n*i/12,steps*j/8))
   let pivot=center.slice()
   if(base){
    const move=offset=>{
     for(const point of [...samples,center,shift])for(let k=0;k<3;k++)point[k]+=offset[k]
    }
    if(face&&base.width>w*1.5&&base.height>h*.9){
     const dx=bound(center[0]-base.center[0],-.37*base.width,.37*base.width)
     const dy=bound(center[1]-base.center[1],-.32*base.height,.32*base.height)
     const zFront=base.center[2]+base.depth*.5*Math.sqrt(Math.max(.1,1-(2*dx/base.width)**2-(2*dy/base.height)**2))
     move([base.center[0]+dx-center[0],base.center[1]+dy-center[1],zFront-center[2]-.085*l])
    }
    let best=Infinity,a,b
    for(const p of samples)for(const q of base.samples){
     const value=distance(p,q)
     if(value<best){best=value;a=p;b=q}
    }
    if(!fixed&&!face&&best>(span*.055)**2){
     for(const alt of sets.flat()){
      if(alt===base||alt.index===index||alt.center[0]*center[0]<-1)continue
      for(const p of samples)for(const q of alt.samples){
       const value=distance(p,q)
       if(value<best*.90){best=value;a=p;b=q;base=alt}
      }
     }
    }
    const gap=Math.sqrt(best)
    // Close small gaps only where surfaces face one another. Preserve intentional spacing.
    const facing=a.reduce((sum,x,k)=>sum+(x-b[k])*(center[k]-base.center[k]),0)>0
    if(!fixed&&!face&&facing&&gap>.05&&!/flota|orbit|levit|suspendid/.test(tag(row))){
     move(b.map((val,k)=>(val-a[k])*(1+Math.min(.16,.12*Math.min(w,h,l)/gap))))
    }
    pivot=lerp(a,b,.5)
   }
   const id=specs.push({name:part,point:pivot,parent:base?.id||0})-1
   bindings.set(part,()=>[id,0,0])
   sets[index].push({samples,center,shift,id,index,width:w,height:h,depth:l})
   let previous
   const conform=face&&base&&l<w*.82&&Math.abs(rx)<30
   if(conform)base.surface??=frontSurface(mesh,base.begin,base.end)
   for(let j=0;j<=steps;j++){
    const next=Array.from({length:n},(_,i)=>project(i,j))
    if(conform)for(const p of next){
     const surface=base.surface(p[0],p[1])
     if(Number.isFinite(surface))p[2]=surface+(p[2]-center[2])+.012*w
    }
    all.push(...next)
    if(j)for(let i=0;i<n;i++){
     const k=(i+1)%n
     // Winding is determined analytically, including the inner side of the torus.
     const a=previous[i],b=next[i],c=next[k],e=previous[k]
     if((sign===1)!==ring)mesh.push([a,b,c,color,part],[a,c,e,color,part])
     else mesh.push([a,c,b,color,part],[a,e,c,color,part])
    }
    previous=next
   }
   Object.assign(sets[index].at(-1),{begin,end:mesh.length})
  }
 }
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(const pt of all)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],pt[k]);hi[k]=Math.max(hi[k],pt[k])}
 const scale=2.2/Math.max(...hi.map((x,k)=>x-lo[k])),origin=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
 for(const pt of [...all,...specs.slice(1).map(s=>s.point)])for(let k=0;k<3;k++)pt[k]=(pt[k]-origin[k])*scale
 // Remove cap degeneracies before computing normals.
 let count=0
 for(const f of mesh){
  const [a,b,c]=f
  if(distance(a,b)>1e-15&&distance(a,c)>1e-15&&distance(b,c)>1e-15)mesh[count++]=f
 }
 mesh.length=count
 return mesh
}
