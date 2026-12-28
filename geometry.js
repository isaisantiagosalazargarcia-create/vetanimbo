// Y up, metres. Named pieces can be edited separately in a DCC.
function geometry(){
 const faces=[],tau=2*Math.PI
 let part='Base'
 const add=(a,b,s=1)=>a.map((x,k)=>x+b[k]*s),sub=(a,b)=>add(a,b,-1)
 const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3])
 const unit=v=>v.map(x=>x/(Math.hypot(...v)||1))
 const dot=(a,b)=>a.reduce((x,y,i)=>x+y*b[i],0)
 function tri(a,b,c,col,dir){
  const n=cross(sub(b,a),sub(c,a))
  if(dot(n,n)<1e-17)return
  faces.push(dot(n,dir)<0?[a,c,b,col,part]:[a,b,c,col,part])
 }
 function quad(a,b,c,d,col,dir){tri(a,b,c,col,dir);tri(c,d,a,col,dir)}
 function link(a,b,c,center){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   quad(a[i],a[j],b[j],b[i],c,sub(a[i],center))
  }
 }
 function lathe(a,b,profile,col,n=20,phase=0){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[2])>.91?[0,1,0]:[0,0,1])),v=cross(axis,u)
  const circle=Array.from({length:n},(_,i)=>{
   const t=phase+i*tau/n;return add(u.map(x=>x*Math.cos(t)),v,Math.sin(t))
  })
  let last
  for(let k=0;k<profile.length;k++){
   const [h,r,paint]=profile[k],center=add(a,sub(b,a),h),next=circle.map(d=>add(center,d,r))
   if(k){
    const [h0,r0]=profile[k-1]
    for(let i=0;i<n;i++){
     const j=(i+1)%n,dir=add(axis.map(x=>x*(r0-r)),circle[i],h-h0)
     quad(last[i],last[j],next[j],next[i],paint||col,dir)
    }
   }
   if(!k||k===profile.length-1)for(let i=1;i<n-1;i++)tri(next[0],next[i],next[i+1],col,k?axis:axis.map(x=>-x))
   last=next
  }
 }
 function rod(a,b,r,col,n=10,t=r){lathe(a,b,[[0,r],[1,t]],col,n)}
 function orb(p,r,c,n=16){
  const [x,y,z]=p,[w,h,d]=Array.isArray(r)?r:[r,r,r],rows=Math.max(4,Math.floor(n*.6))
  let prev
  for(let i=0;i<=rows;i++){
   const v=Math.PI*i/rows
   const next=Array.from({length:n},(_,j)=>[x+w*Math.sin(v)*Math.cos(j*tau/n),y-h*Math.cos(v),z+d*Math.sin(v)*Math.sin(j*tau/n)])
   if(i)link(prev,next,c,p)
   prev=next
  }
 }
 function panel(points,depth,c,edge=c){
  const base=points.map(p=>sub(p,depth)),middle=points.reduce((a,p)=>add(a,p,1/points.length),[0,0,0])
  link(base,points,edge,middle)
  for(let i=1;i<points.length-1;i++){
   tri(points[0],points[i],points[i+1],c,depth)
   tri(base[0],base[i],base[i+1],c,depth.map(x=>-x))
  }
 }
 function casework([x,y,z],[w,h,d],bevel,c,trim=c,angle=0){
  const pts=(s,f)=>{
   const a=w/2-f,b=h/2-f,t=Math.max(.001,bevel-f*.6)
   return [[a,b-t],[a-t,b],[t-a,b],[-a,b-t],[-a,t-b],[t-a,-b],[a-t,-b],[a,t-b]].map(([u,v])=>[x+u*Math.cos(angle)-s*Math.sin(angle),y+v,z+s*Math.cos(angle)+u*Math.sin(angle)])
  }
  const l=Math.min(bevel*.55,d*.24)
  const inner=pts(l-d/2,0),outer=pts(d/2-l,0)
  link(inner,outer,c,[x,y,z])
  for(const s of [-1,1]){
   const end=pts(s*d/2,l)
   link(s===1?outer:inner,end,trim,[x,y,z])
   for(let i=1;i<7;i++)tri(end[0],end[i],end[i+1],c,[-Math.sin(angle)*s,0,Math.cos(angle)*s])
  }
 }
 return {mesh:faces,group:s=>part=s,add,sub,cross,unit,tri,quad,link,lathe,rod,orb,panel,box:casework,tau}
}
const surfaces={
 '#bec8d2':['Aluminio satinado',.94,.39],'#ebf2fc':['Borde pulido',.97,.245],'#929fac':['Aluminio anodizado',.9,.465],
 '#18395d':['Cúpula azul',.58,.09],'#263343':['Grafito',.79,.41],'#51ffbb':['Navegación',.12,.17,1],

 '#1d2029':['Caucho',0,.8],'#282932':['Rodadura',0,.65],'#141923':['Carbono',.25,.38],'#243750':['Vidrio ahumado',.46,.095],
 '#c2cbd4':['Aluminio',.88,.21],'#626d82':['Titanio',.82,.31],'#beffff':['LED polar',.1,.16,1],'#fe3d41':['Freno LED',.3,.21,1],
 '#ee6828':['Cobre',.6,.31],'#ffc65d':['Oro',.82,.23],'#ffeaac':['Luz ámbar',.15,.28,1],'#30263e':['Pizarra',.15,.58],
 '#874831':['Cedro',0,.68],'#b47844':['Madera clara',0,.68],'#523346':['Nogal',0,.64],'#92fbff':['Plasma',.2,.18,1],
 '#b3acbb':['Granito',0,.69],'#eceaff':['Cerámica',.13,.28],'#536070':['Acero oscuro',.74,.31]
}
function surface(hex){return surfaces[hex]||['Esmalte',.42,.21]}
function preparedMesh(mesh){
 // Weighted normals share only a matching part, finish and a small dihedral angle.
 const buckets=new Map(),out=[]
 for(const [a,b,c,color,group] of mesh){
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i])
  const n=u.map((_,i)=>u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3]),mag=Math.hypot(...n)
  if(!mag)continue
  const face=n.map(x=>x/mag)
  const normals=[a,b,c].map(p=>{
   const key=group+color+p.map(x=>Math.round(x*1e5)).join(',')
   if(!buckets.has(key))buckets.set(key,[])
   const pool=buckets.get(key)
   let shared=pool.find(v=>face[0]*v.start[0]+face[1]*v.start[1]+face[2]*v.start[2]>.9)
   if(!shared){shared={start:face,sum:[0,0,0]};pool.push(shared)}
   for(let i=0;i<3;i++)shared.sum[i]+=face[i]
   return shared.sum
  })
  out.push([a,b,c,color,group,normals])
 }
 for(const pool of buckets.values())for(const {sum} of pool){const len=Math.hypot(...sum);for(let i=0;i<3;i++)sum[i]/=len}
 return out
}
// Joint anchors are expressed in model space. Export vertices in that same space,
// then convert joint translations to parent space and invert the bind pose.
function armature(mesh){
 if(mesh.rig)return mesh.rig
 const bounds=new Map()
 for(const [a,b,c,,name] of mesh){
  if(!bounds.has(name))bounds.set(name,[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]])
  const [lo,hi]=bounds.get(name)
  for(const v of [a,b,c])for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],v[i]);hi[i]=Math.max(hi[i],v[i])}
 }
 const specs=[{name:'Root',point:[0,0,0]}]
 const bindings=new Map()
 for(const [name,[lo,hi]] of bounds){
  const center=lo.map((v,i)=>(v+hi[i])/2)
  let point=mesh.pivots?.[name]||center
  if(name.startsWith('Rueda')&&!mesh.pivots?.[name])point=[name.endsWith('derecha')?.898:-.898,.36,name.includes('delantera')?1.39:-1.40]
  if(mesh.title==='Robot'){
   if(name==='Casco')point=[0,1.98,0]
   if(name.startsWith('Servo '))point=[name.endsWith('I')?-.656:.656,1.624,0]
  }
  const id=specs.push({name:'Pivot · '+name,point,parent:0})-1
  if(mesh.title==='Robot'&&name.startsWith('Servo ')){
   const sign=name.endsWith('I')?-1:1
   const elbow=specs.push({name:'Codo '+name.at(-1),point:[sign*.882,1.19,.03],parent:id})-1
   const leg=specs.push({name:'Pierna '+name.at(-1),point:[sign*.304,.88,0],parent:0})-1
   bindings.set(name,([x,y])=>Math.abs(x)<.61&&y<.94?[leg]:y<1.17?[elbow]:[id])
  }else bindings.set(name,()=>[id,0,0])
 }
 return {specs,bindings}
}
function glb(mesh){
 const doc={asset:{version:'2.0',generator:'VetaNimbo'},scene:0,scenes:[{name:mesh.title||'VetaNimbo',nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]}
 const parts=new Map(),palette=new Map(),sections=[];let offset=0
 if(mesh.metal){
  const png=brushedMetal(),bytes=new Uint8Array(Math.ceil(png.length/4)*4)
  bytes.set(png);sections.push(bytes);offset=bytes.length
  doc.bufferViews.push({buffer:0,byteOffset:0,byteLength:png.length})
  doc.images=[{bufferView:0,mimeType:'image/png',name:'Metal cepillado · ORM'}]
  doc.textures=[{source:0}]
 }
 function material(hex){
  if(!palette.has(hex)){
   const rgb=hex.match(/\w\w/g).map(c=>(parseInt(c,16)/255)**2.2)
   const [label,metallicFactor,roughnessFactor,lit]=mesh.finishes?.[hex]||surface(hex)
   const info={name:label+' '+hex,pbrMetallicRoughness:{baseColorFactor:[...rgb,1],metallicFactor,roughnessFactor},doubleSided:true}
   if(lit)info.emissiveFactor=rgb
   if(mesh.coating===hex&&roughnessFactor<.5){
    doc.extensionsUsed=['KHR_materials_clearcoat']
    info.extensions={KHR_materials_clearcoat:{clearcoatFactor:.68,clearcoatRoughnessFactor:roughnessFactor*.6}}
   }
   if(mesh.metal&&metallicFactor>=.7)info.pbrMetallicRoughness.metallicRoughnessTexture={index:0}
   palette.set(hex,doc.materials.push(info)-1)
  }
  return palette.get(hex)
 }
 const add=(arr,bounds,size=3,short=false)=>{
  const values=size===1?new Uint32Array(arr):short?new Uint16Array(arr):new Float32Array(arr)
  const view=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:values.byteLength,...(size===16?{}:{target:size===1?34963:34962})})-1
  sections.push(new Uint8Array(values.buffer));offset+=values.byteLength
  const a={bufferView:view,componentType:size===1?5125:short?5123:5126,count:arr.length/size,type:size===1?'SCALAR':size===16?'MAT4':'VEC'+size}
  if(bounds)for(const k of ['min','max'])a[k]=[0,1,2].map(i=>{let m=values[i];for(let j=i+3;j<values.length;j+=3)m=Math[k](m,values[j]);return m})
  return doc.accessors.push(a)-1
 }
 for(const [a,b,c,hex,name,smooth] of preparedMesh(mesh)){
  if(!parts.has(name))parts.set(name,new Map())
  const colors=parts.get(name)
  if(!colors.has(hex))colors.set(hex,[])
  colors.get(hex).push([a,b,c,smooth])
 }
 const {specs,bindings}=armature(mesh),inverse=[]
 const joints=specs.map(({name,point,parent},i)=>{
  const base=i?specs[parent].point:[0,0,0]
  const node={name,translation:point.map((v,j)=>v-base[j])}
  if(i)(doc.nodes[parent].children??=[]).push(i)
  inverse.push(1,0,0,0,0,1,0,0,0,0,1,0,-point[0],-point[1],-point[2],1)
  return doc.nodes.push(node)-1
 })
 doc.skins=[{name:mesh.rig?'Articulaciones':'Piezas rígidas',skeleton:0,joints,inverseBindMatrices:add(inverse,false,16)}]
 doc.scenes[0].nodes.push(0)
 for(const [name,colors] of parts){
  const primitives=[]
  const bind=bindings.get(name)
  for(const [hex,faces] of colors){
   // preparedMesh shares a normal object precisely at a welded position
   // within one material and smoothing group. Keep projection seams distinct.
   const positions=[],normals=[],ids=[],weights=[],uv=[],indices=[]
   const textured=mesh.metal&&(mesh.finishes?.[hex]||surface(hex))[1]>=.7
   const pools=[new Map(),new Map(),new Map()]
   for(const [a,b,c,smooth] of faces){
    const n=textured?smooth[0].map(Math.abs):null,axis=n?n.indexOf(Math.max(...n)):0
    const index=pools[axis]
    let corner=0
    for(const point of [a,b,c]){
     const normal=smooth[corner++]
     let id=index.get(normal)
     if(id===undefined){
      id=positions.length/3;index.set(normal,id)
      positions.push(...point);normals.push(...normal)
      const [i,j=0,w=0]=bind(point)
      if(!specs[i]||!specs[j]||!Number.isFinite(w)||w<0||w>1)throw Error("Hay pesos de huesos inválidos.")
      ids.push(w<1?i:0,w>0?j:0,0,0);weights.push(1-w,w,0,0)
      if(textured)uv.push(axis===2?point[0]:point[2],(axis===1?point[0]:point[1])*1.73)
     }
     indices.push(id)
    }
   }
   const attributes={POSITION:add(positions,true),NORMAL:add(normals,false),JOINTS_0:add(ids,false,4,true),WEIGHTS_0:add(weights,false,4)}
   if(textured)attributes.TEXCOORD_0=add(uv,false,2)
   primitives.push({attributes,indices:add(indices,false,1),material:material(hex)})
  }
  doc.scenes[0].nodes.push(doc.nodes.push({name,skin:0,mesh:doc.meshes.push({name,primitives})-1})-1)
 }
 doc.buffers.push({byteLength:offset})
 const raw=new TextEncoder().encode(JSON.stringify(doc)),length=Math.ceil(raw.length/4)*4
 const output=new Uint8Array(28+length+offset),view=new DataView(output.buffer)
 ;[0x46546c67,2,output.length,length,0x4e4f534a].forEach((x,i)=>view.setUint32(i*4,x,true))
 output.fill(32,20,20+length);output.set(raw,20);view.setUint32(20+length,offset,true);view.setUint32(24+length,0x004e4942,true)
 let pos=28+length;for(const bytes of sections){output.set(bytes,pos);pos+=bytes.length}
 return output
}

// Self-contained, tileable ORM map. Red is neutral AO, green is brushed roughness,
// blue modulates metallic. Lossless RGB PNG with stored DEFLATE blocks.
function brushedMetal(){
 const N=256,bytes=[],push32=(a,v)=>a.push(v>>>24,v>>>16&255,v>>>8&255,v&255)
 const raw=new Uint8Array((N*3+1)*N)
 let seed=48271
 const random=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
 for(let y=0;y<N;y++){
  const grain=52*random()+13*Math.sin(y*1.193)
  for(let x=0;x<N;x++){
   const i=y*(N*3+1)+x*3+1
   raw[i]=255;raw[i+1]=147+grain+28*random()+14*Math.sin(tau(x+2*y));raw[i+2]=237+17*random()
  }
 }
 function tau(x){return Math.PI*2*x/N}
 bytes.push(137,80,78,71,13,10,26,10)
 function chunk(type,data){
  push32(bytes,data.length)
  let crc=-1
  const write=b=>{bytes.push(b);crc^=b;for(let j=0;j<8;j++)crc=crc>>>1^(crc&1?0xedb88320:0)}
  for(const c of type)write(c.charCodeAt(0))
  for(const b of data)write(b)
  push32(bytes,~crc)
 }
 chunk('IHDR',[0,0,1,0,0,0,1,0,8,2,0,0,0])
 const data=[120,1];let a=1,b=0
 for(let i=0;i<raw.length;i+=65535){
  const n=Math.min(raw.length-i,65535)
  data.push(i+n===raw.length?1:0,n&255,n>>>8,255-(n&255),255-(n>>>8))
  for(const byte of raw.subarray(i,i+n)){a=(a+byte)%65521;b=(b+a)%65521;data.push(byte)}
 }
 push32(data,b<<16|a);chunk('IDAT',data);chunk('IEND',[])
 return Uint8Array.from(bytes)
}
