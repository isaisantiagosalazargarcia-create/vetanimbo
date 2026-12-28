// All computation stays in this dedicated worker. Only a declarative design enters.
function inspectSculpt(mesh,d){
 const groups=new Map(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 if(!mesh.length||mesh.length>450000)throw Error('La malla quedó fuera del presupuesto de detalle.')
 for(const [a,b,c,color,name] of mesh){
  if(!/^#[0-9a-f]{6}$/i.test(color))throw Error('Falta un material en la malla.')
  if(!groups.has(name))groups.set(name,{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]})
  const {min,max}=groups.get(name)
  for(const v of [a,b,c])for(let k=0;k<3;k++){
   const x=v[k]
   if(!Number.isFinite(x))throw Error('La malla tiene coordenadas inválidas.')
   min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x)
   lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x)
  }
 }
 if(hi.some((v,i)=>v-lo[i]<1e-5))throw Error('Falta volumen en el modelo.')
 const warnings=[]
 if(d.character==='hornet'){
  for(const piece of ['Máscara · marfil','Órbitas','Manto · pliegues','Aguja · bisel','Cuello · seda','Pie R','Pie L']){
   if(!groups.has(piece))throw Error('Falta una pieza de la silueta. '+piece)
  }
 }else if(d.family==='vehicle'){
  if([...groups.keys()].filter(n=>n.startsWith('Rueda ')).length!==4||!groups.has('Habitáculo'))throw Error('Faltan piezas del vehículo.')
 }else{
  // Diagnostic only. An overlap between boxes does not prove contact between surfaces.
  const boxes=[...groups.values()]
  const reached=new Set([boxes[0]])
  for(const a of reached)for(const b of boxes){
   if(a.min.every((x,i)=>x<=b.max[i]+1e-4&&a.max[i]+1e-4>=b.min[i]))reached.add(b)
  }
  if(reached.size!==boxes.length)warnings.push('Hay piezas separadas. Revisa su posición antes de usar el modelo.')
  if(d.version===2?groups.size<d.rows.length:!fixtureSubject(d)&&groups.size<d.parts.length)throw Error('Hay componentes sin geometría.')
 }
 const {specs,bindings}=armature(mesh)
 if(specs.length<2||specs.some((j,i)=>!j.point.every(Number.isFinite)||(i&&!(j.parent>=0&&j.parent<i)))||[...groups.keys()].some(k=>!bindings.has(k)))throw Error('El esqueleto no cubre todas las piezas.')
 return {parts:groups.size,bones:specs.length,warnings}
}
self.onmessage=({data:{d,detail,tint}})=>{
 try{
  if(!validDesign(d)||!Number.isInteger(detail)||detail<6||detail>40||!/^#[0-9a-f]{6}$/i.test(tint))throw Error('Falta un plano válido.')
  self.postMessage({status:'Construyendo superficies y articulaciones…'})
  const mesh=makeDesign(d,detail,tint)
  self.postMessage({status:'Revisando piezas, dimensiones y esqueleto…'})
  const review=inspectSculpt(mesh,d)
  const bytes=glb(mesh),view=new DataView(bytes.buffer)
  if(view.getUint32(8,true)!==bytes.length)throw Error('La exportación se interrumpió.')
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+view.getUint32(12,true))))
  let vertices=0,triangles=0
  for(const m of doc.meshes)for(const p of m.primitives){
   const count=doc.accessors[p.attributes.POSITION].count
   if(!count||['NORMAL','WEIGHTS_0','JOINTS_0'].some(k=>doc.accessors[p.attributes[k]]?.count!==count)||!doc.materials[p.material])throw Error('GLB incompleto.')
   triangles+=doc.accessors[p.indices].count/3
   vertices+=count
  }
  if(triangles!==mesh.length||doc.skins[0].joints.length!==review.bones)throw Error('Falta geometría o articulaciones en el GLB.')
  self.postMessage({bytes,stats:{...review,vertices,triangles,materials:doc.materials.length,detail}},[bytes.buffer])
 }catch(e){self.postMessage({error:e.message})}
}
