// Designs persist as bounded geometry descriptions. They never contain executable scripts.
const pigments={white:'#ebeff8',graphite:'#434857',silver:'#c2cbd4',red:'#da3544',blue:'#236ae2',black:'#242836',green:'#179376',orange:'#f87932',purple:'#7344b4',yellow:'#ffd244',violet:'#8a77fe',gray:'#697385',gold:'#ffc65d',teal:'#289aaf',pink:'#eb7d99',brown:'#874831'}
const designPaint=c=>Object.hasOwn(pigments,c)?pigments[c]:'#a9b7c2'
const bound=(x,min,max)=>Math.max(min,Math.min(max,x))
function validDesign(d){
 const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
 if(!d||!/^#[a-f0-9]{6}$/i.test(d.tint)||typeof d.brief!=='string'||d.brief.length>2800)return false
 if(d.version===2){
  try{return d.family==='object'&&!d.character&&JSON.stringify(volumePlan(d).rows)===JSON.stringify(d.rows)}catch{return false}
 }
 if(d.character==='hornet')return d.family==='object'
 if(d.family==='vehicle')return ['sedan','coupe','hatchback','roadster','suv','van','wagon','pickup'].includes(d.body)&&num(d.width,150,220)&&num(d.length,320,570)&&num(d.height,110,212)&&num(d.hood,18,41)&&num(d.roof,22,65)&&num(d.wheelbase,220,355)&&num(d.wheel,15,23)&&num(d.spokes,5,15)
 return d.family==='object'&&typeof d.name==='string'&&d.name.length<90&&Array.isArray(d.parts)&&d.parts.length>=4&&d.parts.length<=10&&d.parts.every(p=>p&&typeof p.name==='string'&&p.name.length<=90&&num(p.width,1,160)&&num(p.depth,1,160)&&num(p.height,1,200)&&['box','ellipsoid','cylinder','ring','cone','dome','tube','spindle','wedge','taper','pipe'].includes(p.shape))
}
function finishDesign(action,raw){
 if(raw?.rows)raw=volumePlan(raw)
 const d={...raw,brief:action.brief,family:action.family},plan=sculpturePlan(action.brief,action.family)
 delete d.stats
 if(d.character==='hornet')d.name='Hornet · Silksong'
 d.tint=action.edit?.tint||d.primary||plan.tint||designPaint(d.paint||d.parts?.find(p=>p.material==='paint')?.color||d.parts?.[0]?.color)
 if(!validDesign(d))throw Error('El plano quedó incompleto. Conservé la descripción para intentarlo de nuevo.')
 if(d.family==='vehicle'){
  for(const key of ['body','wheel','spokes','doors','spoiler','finish','lights'])if(plan[key]!==undefined)d[key]=plan[key]
  d.wheelbase=Math.min(d.wheelbase,Math.round(d.length*.72))
  if(d.spoiler===undefined)d.spoiler='none'
 }else if(d.version===2){
  if(action.edit?.finish)d.finish=action.edit.finish
  if(!action.edit&&plan.finish&&/todo (?:de )?metal|metal completo/i.test(d.brief))d.finish=plan.finish
 }else if(!d.character){
  // Fix unattached ornaments, inconsistent support spans and artifacts of part order.
  const parts=d.parts.map(p=>({...p}))
  for(const [i,p] of parts.entries()){
   if(!i&&['front','back','sides'].includes(p.layout))p.layout='stack'
   if(['pair','corners'].includes(p.layout)){
    const base=parts.slice(i+1).find(t=>!['front','back','sides'].includes(t.layout))
    if(base){
     p.width=Math.min(p.width,Math.max(1,base.width*.49))
     if(p.layout==='corners')p.depth=Math.min(p.depth,Math.max(1,base.depth*.49))
    }
   }
  }
  d.parts=parts
  if(plan.finish)d.finish=plan.finish
 }
 return d
}
const bodyLabel={sedan:'sedán',coupe:'cupé',hatchback:'compacto',roadster:'descapotable',suv:'SUV',van:'furgoneta',wagon:'familiar',pickup:'pickup'}
function fixtureSubject(d){
 return d.family==='object'&&d.version!==2&&!d.character&&/\b(?:lampara|lamp|flexo)\b/.test(foldIntent(d.brief))&&!/\b(?:magica|aceite|genio|lava|queroseno|aladino|linterna)\b/.test(foldIntent(d.brief))
}
function describeDesign(d){
 if(d.version===2)return 'Generé **'+d.name+'** con '+d.stats.parts+' piezas y '+d.stats.materials+' materiales. Puedes girarlo, revisar los pivotes y descargar el GLB. Es una interpretación geométrica con articulaciones rígidas.'

 if(fixtureSubject(d))return 'Generé una **lámpara 3D** con soporte, pantalla hueca, reflector y foco emisivo. El archivo incluye materiales y pivotes por pieza.'
 if(d.character==='hornet')return 'Interpreté **Hornet** como la protagonista de **Hollow Knight: Silksong**. El GLB incluye un esqueleto articulado, pesos en la capa y articulaciones para piernas, brazos y cabeza. Se entrega en una pose fija, sin clips de animación.'
 if(d.family==='vehicle')return 'Generé un **boceto 3D de '+bodyLabel[d.body]+'** de '+(d.length/100).toFixed(2)+' m con rines de '+d.wheel+' pulgadas y '+d.spokes+' radios. El GLB tiene materiales PBR y ruedas separadas. Es una interpretación aproximada, sin verificación de marca ni medidas de fábrica.'
 return 'Generé un **boceto 3D** a partir de '+d.parts.length+' componentes. Es una aproximación con formas geométricas. Revisa la silueta y las uniones en el visor.'
}
function designActions(parent,d,chat,id){
 if(!validDesign(d))return
 const row=html('div','modelActions pills')
 row.append(btn('Ver en 3D',()=>meshHome('Concepto',d.tint,'',d),'solid','cube'),btn('Descargar GLB',()=>downloadSculpt(d),'','file'))
 if(sculptResolution(d)>12)row.append(btn('GLB ligero',()=>downloadSculpt(d,12)))
 if(chat&&id){
  const link=html('a','blueprintLink','Enlace local')
  link.href='/?plano='+encodeURIComponent(chat+'.'+id);link.target='_blank';link.rel='noopener noreferrer'
  link.title='Abre el visor en este navegador con el plano guardado.'
  row.append(link)
 }
 const details=html('details','workReport')
 details.append(html('summary','','Plano y comprobaciones'),html('p','',d.brief))
 if(d.stats?.vertices){
  row.append(html('small','',sculptStats(d.stats)))
  details.append(html('p','',d.stats.parts+' piezas · '+d.stats.materials+' materiales · '+d.stats.bones+' huesos'))
  for(const warning of Array.isArray(d.stats.warnings)?d.stats.warnings:[])details.append(html('p','',String(warning)))
 }
 if(d.character==='hornet')details.append(html('p','','Figura paramétrica · máscara, manto, aguja e hilo · pose '+sculpturePlan(d.brief,d.family).stance))

 if(d.version===2){
  details.append(html('p','','Plano de IA · dimensiones y centros antes del ajuste de contacto'))
  const fitted=fitVolumes(d),measures=(nums,sep)=>nums.map(n=>+n.toFixed(2)).join(sep)
  for(const [i,[label,,,mat,x,y,z,w,h,l]] of fitted.entries()){
   details.append(html('p','',label+(mirroredRow(fitted,i)?' × 2':'')+' · '+measures([w,h,l],' × ')+' · '+mat+' '+fitted[i][2]+' · centro ('+measures([x,y,z],', ')+')'))
  }
 }
 else if(d.family==='vehicle')details.append(html('p','',[d.length,d.width,d.height].join(' × ')+' cm · Distancia entre ejes de '+d.wheelbase+' cm'))
 else if(!fixtureSubject(d))for(const p of d.parts||[])details.append(html('p','',p.name+' · '+[p.width,p.height,p.depth].join(' × ')))
 parent.append(row,details)
}
function makeDesign(d,detail=12,tint=d.tint){
 if(!validDesign(d))throw Error('Plano no válido')
 if(d.version===2)return spatialMesh(d,detail,tint)
 if(d.character==='hornet')return silkFigure(d,detail,tint)
 if(fixtureSubject(d))return lightFixture(d,detail,tint)
 if(d.family==='vehicle')return vehicleDesign(d,detail,tint)
 const {mesh,group,lathe,box,rod,orb,panel,tau}=geometry(),n=detail*3
 const materials={alloy:'#bec8d2',rubber:'#1d2029',chrome:'#ebf2fc',gold:'#ffc65d',glass:'#243750',wood:'#874831',steel:'#536070',ceramic:'#eceaff',copper:'#ee6828',light:'#ffeaac',stone:'#b3acbb'}
 const scale=2/Math.max(...d.parts.flatMap(p=>[p.width,p.depth]),d.parts.reduce((sum,p)=>sum+(['front','back','sides'].includes(p.layout)?0:p.height),0))
 mesh.title=d.name;mesh.metal=true
 let top=0,last,primary=(d.parts.find(p=>p.material==='paint')||d.parts[0]).color
 if(['metallic','matte','gloss','satin'].includes(d.finish)){
  mesh.finishes={[tint]:['Acabado',d.finish==='metallic'?.88:.18,d.finish==='matte'?.8:d.finish==='satin'?.37:.17]}
  mesh.coating=tint
 }
 for(let i=0;i<d.parts.length;i++){
  const p=d.parts[i],w=p.width*scale,h=p.height*scale,l=p.depth*scale,r=Math.min(w,l)/2
  const c=p.color===primary&&(!p.material||p.material==='paint'||!d.parts.some(t=>t.material==='paint'))?tint:Object.hasOwn(materials,p.material)?materials[p.material]:designPaint(p.color)
  const adornment=last&&['front','back','sides'].includes(p.layout)
  let centers=[[0,top+h/2,0]]
  if(adornment){
   centers=p.layout==='sides'?[-1,1].map(s=>[s*(last.w/2+w*.43),last.y,0]):[[0,last.y,(last.l/2+l*.42)*(p.layout==='front'?1:-1)]]
  }else{
   const base=d.parts.slice(i+1).find(x=>!['front','back','sides'].includes(x.layout))||p
   if(['pair','corners'].includes(p.layout)){
    const span=(side,previous,current)=>Math.min(side*.46+current*.45,previous*.46+current*.45,Math.max(Math.min(side,previous)*.34,current*.52))
    const dx=span(base.width*scale,last?.w||base.width*scale,w),dz=span(base.depth*scale,last?.l||base.depth*scale,l)
    centers=[-dx,dx].flatMap(x=>(p.layout==='corners'?[-dz,dz]:[0]).map(z=>[x,top+h/2,z]))
   }
   last={w:w+Math.abs(centers[0][0])*2,l:l+Math.abs(centers[0][2])*2,y:top+h/2};top+=h
  }
  centers.forEach(([x,y,z],k)=>{
   group((i+1)+' · '+p.name+(centers.length>1?' '+(k+1):''))
   const a=[x,y-h/2,z],b=[x,y+h/2,z]
   const start=mesh.length
   if(p.shape==='box')box([x,y,z],[w,h,l],Math.min(r,h)*.09,c)
   else if(p.shape==='wedge')panel([[x-w/2,y-h/2,z+l/2],[x+w/2,y-h/2,z+l/2],[x-w/2,y+h/2,z+l/2]],[0,0,l],c)
   else if(p.shape==='ellipsoid')orb([x,y,z],[w/2,h/2,l/2],c,n)
   else if(p.shape==='pipe')rod([x-w/2,y,z],[x+w/2,y,z],Math.min(h,l)/2,c,n)
   else if(['ring','tube'].includes(p.shape)){
    const q=p.shape==='tube'?r*.79:Math.max(.1*r,r-h)
    for(let j=0;j<n;j++){
     const ang=tau*j/n,t=tau*(j+1)/n
     panel([[x+q*Math.cos(ang),b[1],z+q*Math.sin(ang)],[x+r*Math.cos(ang),b[1],z+r*Math.sin(ang)],[x+r*Math.cos(t),b[1],z+r*Math.sin(t)],[x+q*Math.cos(t),b[1],z+q*Math.sin(t)]],[0,h,0],c)
    }
   }else{
    const steps=Math.max(12,detail),profile=p.shape==='dome'?Array.from({length:steps+1},(_,j)=>[Math.sin(j*tau/(4*steps)),r*Math.cos(j*tau/(4*steps))]):p.shape==='cone'?[[0,r],[1,r*.02]]:p.shape==='spindle'?[[0,r],[.07,r],[.12,r*.55],[.23,r*.4],[.42,r*.75],[.66,r*.45],[.92,r*.3],[1,r*.6]]:[[0,r*.95],[.04,r],[.96,p.shape==='taper'?r*.58:r],[1,p.shape==='taper'?r*.55:r*.95]]
    lathe(a,b,profile,c,n)
   }
   // Preserve rectangular footprints of revolved parts, including shallow front accents.
   if(!['box','wedge','ellipsoid','pipe'].includes(p.shape)&&w!==l){
    const seen=new Set()
    for(let j=start;j<mesh.length;j++)for(let k=0;k<3;k++){
     const v=mesh[j][k];if(seen.has(v))continue
     seen.add(v);v[0]=x+(v[0]-x)*w/(2*r);v[2]=z+(v[2]-z)*l/(2*r)
    }
   }
  })
 }
 return mesh
}

// Sweep cross sections from the generated dimensions. X spans width, +Z is forward.
function vehicleDesign(d,detail,paint){
 const {mesh,group,quad,tri,box,orb,rod,panel,lathe,tau}=geometry()
 const L=d.length/100,H=d.height/100,W=d.width/200,A=d.wheelbase/200
 const van=['suv','hatchback','van','wagon'].includes(d.body),truck=d.body==='pickup',open=d.body==='roadster'
 const nose=L/2,r=d.wheel*.0127,R=Math.max(r+.076,Math.min(H*.247,r+.154)),belt=Math.max(R*2+.055,H*.603)
 const chrome='#c2cbd4',dark='#141923',glass='#243750',light='#beffff',brake='#fe3d41'
 const n=detail*4,front=L*(.5-d.hood/100),rear=truck?-L*.09:van?-L*.465:-L*.345
 const roof=bound(d.roof/100*L,L*.15,Math.max(L*.15,(front-rear)*.75))
 const roofBack=rear+(front-rear-roof)*(van?.2:.46),roofFront=roofBack+roof
 mesh.title='Concepto · '+bodyLabel[d.body];mesh.metal=true;mesh.pivots={}
 mesh.coating=paint;mesh.finishes={[paint]:['Carrocería',d.finish==='metallic'?.82:.34,d.finish==='matte'?.72:d.finish==='satin'?.39:.18]}
 const width=z=>W*(1-.095*(Math.abs(z)/nose)**8)
 const shoulder=z=>belt-.095*(Math.abs(z)/nose)**5
 const gap=H*.105
 function section(z){
  const arch=Math.abs(Math.abs(z)-A)
  const floor=arch>R+.034?gap:R+Math.sqrt((R+.035)**2-arch**2)
  const w=width(z),h=shoulder(z)
  return [[w*.95,floor],[w,Math.max(floor,h*.66)],[w*.99,Math.max(floor,h*.93)],[w*.91,h],[w*.7,h+.029],[0,h+.052]]
 }
 group('Carrocería')
 for(const s of [-1,1]){
  const station=z=>section(z).map(([x,y])=>[s*x,y,z])
  let prev
  for(let j=0;j<=n*3;j++){
   const z=L*j/(n*3)-nose,row=station(z)
   if(j)for(let k=0;k<row.length-1;k++)quad(prev[k],row[k],row[k+1],prev[k+1],paint,[s,k<2?0:1,0])
   prev=row
  }
  for(const z of [-nose,nose]){
   const row=station(z)
   row.push([0,gap,z])
   for(let k=1;k<row.length-1;k++)tri(row[0],row[k],row[k+1],paint,[0,0,z])
  }
 }
 box([0,gap+.045,0],[W*1.56,.1,L*.94],.04,dark)
 group('Habitáculo')
 for(const s of [-1,1]){
  const lower=z=>[s*width(z)*.91,shoulder(z),z],upper=z=>[s*W*.73,H-.05,z]
  const a=lower(rear),b=lower(front),c=upper(roofFront),e=upper(roofBack)
  if(open){
   box([s*W*.38,belt+.12,roofBack],[.36,.32,.18],.05,dark)
  }else{
   quad(a,b,c,e,glass,[s,0,0])
   quad(e,c,[0,H,roofFront],[0,H,roofBack],paint,[0,1,0])
   quad(a,e,[0,H,roofBack],[0,a[1]+.05,rear],glass,[0,.4,-1])
   rod(a,e,.055,paint);rod(e,c,.028,paint)
   if(d.doors==='four')rod(lower((front+rear)/2),upper((roofFront+roofBack)/2),.042,dark)
  }
  rod(b,c,.038,paint);rod(a,b,.016,chrome)
  quad(b,c,[0,H,roofFront],[0,b[1]+.05,front],glass,[0,.5,1])
  const mirror=[s*(W+.11),belt+.075,front-.14]
  rod(lower(front-.1),mirror,.029,dark)
  orb(mirror,[.113,.055,.076],paint,16)
  for(const z of d.doors==='four'?[rear+.14,(rear+front)/2+.15]:[rear+.25])box([s*width(z)*.992,belt-.096,z],[.035,.035,.17],.009,chrome)
 }
 if(truck)box([0,belt+.038,(rear-nose)/2],[W*1.43,.045,nose+rear-.14],.014,dark)
 group('Parrilla y ópticas')
 const g=belt*.57
 if(d.grille!=='closed'){
  box([0,g,nose],[W*.93,g*.66,.053],.053,dark)
  const vertical=d.grille==='vertical'
  for(let j=-4;j<=4;j++)box([vertical?W*.093*j:0,g+(vertical?0:g*.062*j),nose+.029],[vertical?.012:W*.785,vertical?g*.5:.008,.014],.002,chrome)
  if(d.grille==='honeycomb')for(let i=-7;i<=7;i++)for(let j=-1;j<=1;j++)orb([(i+.5*(j&1))*W*.052,g+j*.058,nose+.042],[.017,.02,.008],dark,6)
 }
 for(const s of [-1,1]){
  if(['round','twin'].includes(d.lights)){
   for(const x of d.lights==='round'?[.65]:[.56,.74])rod([s*W*x,belt*.74,nose-.01],[s*W*x,belt*.74,nose+.028],.075,light,22)
  }else box([s*W*.675,belt*.74,nose],[W*.36,d.lights==='blade'?.043:.093,.055],.015,light)
  box([s*W*.605,belt*.72,-nose],[W*.46,.068,.05],.017,brake)
  rod([s*.52,gap+.08,-nose+.16],[s*.52,gap+.08,-nose-.06],.055,chrome,18)
 }
 if(d.spoiler!=='none'){
  const h=belt+(d.spoiler==='wing'?.18:.02)
  for(const x of [-.55,.55])rod([x,belt-.07,-nose+.1],[x,h,-nose+.1],.025,dark)
  box([0,h,-nose+.1],[W*1.7,.04,.17],.014,paint)
 }
 for(const s of [-1,1])for(const z of [-A,A]){
  const name='Rueda '+(z>0?'delantera':'trasera')+(s>0?' derecha':' izquierda'),x=s*(W-.096)
  group(name);mesh.pivots[name]=[x,R,z]
  const axis=t=>[x+s*t,R,z]
  lathe(axis(-.109),axis(.1),[[0,r],[.04,R-.028],[.14,R],[.85,R],[.95,R-.025],[1,r]],'#1d2029',n)
  lathe(axis(.1),axis(.112),[[0,r],[.68,r],[1,r*.96]],chrome,n)
  rod(axis(.112),axis(.114),r*.885,dark,n)
  rod(axis(.114),axis(.134),r*.22,chrome,24)
  for(let k=0;k<d.spokes;k++){
   const spoke=(t,f,a)=>[x+s*t,R+Math.cos(a)*f*r,z+Math.sin(a)*f*r]
   const a=tau*k/d.spokes
   rod(spoke(.12,.15,a),spoke(.118,.95,a+.16),.017,chrome,7,.01)
   rod(spoke(.121,.56,a+.12),spoke(.118,.94,a+.02),.009,chrome,6)
  }
 }
 return mesh
}

function sculptResolution(d,preview=12){
 const plan=sculpturePlan(d.brief,d.family)
 if(plan.lite)return preview
 if(d.version===2)return plan.boost?30:24
 if(plan.boost)return d.character?40:30
 // External counts are a modest cue, never a target to copy or an unbounded subdivision request.
 const dense=!d.character&&Number(d.referenceFaces)>85000
 return Math.min(d.character?40:30,Math.max(14,Math.round(preview*(d.character?3:dense?2.5:2))))
}
function sculptStats(s){
 return s.vertices.toLocaleString('es-MX')+' vértices · '+s.triangles.toLocaleString('es-MX')+' triángulos'
}
// One result, only in this tab. All other models regenerate from their saved blueprint.
let lastSculpt
function compileSculpt(d,detail,tint,stage=()=>{},signal){
 const key=JSON.stringify([{...d,stats:undefined},detail,tint])
 signal?.throwIfAborted()
 if(lastSculpt?.key===key)return Promise.resolve(lastSculpt)
 return new Promise((resolve,reject)=>{
  const worker=new Worker('/malla.js')
  function done(error,result){
   clearTimeout(timer)
   signal?.removeEventListener('abort',stop)
   worker.terminate()
   if(error)reject(error)
   else{lastSculpt={key,...result};resolve(lastSculpt)}
  }
  const stop=()=>done(signal.reason||Error('Cancelado'))
  signal?.addEventListener('abort',stop,{once:true})
  const timer=setTimeout(()=>done(Error('No se completó la malla en 45 segundos. Prueba con el GLB ligero.')),45000)
  worker.onerror=()=>done(Error('No se pudo preparar el archivo 3D.'))
  worker.onmessage=({data})=>{
   if(data.status){stage(data.status);return}
   done(data.error?Error(data.error):null,data)
  }
  worker.postMessage({d,detail,tint})
 })
}
async function downloadSculpt(d,detail=sculptResolution(d),tint=d.tint,info){
 const status=t=>{if(info)info.textContent=t;else toast(t)}
 status('Preparando GLB…')
 const {stats,bytes}=await compileSculpt(d,detail,tint,status)
 saveFile((d.version===2?d.name:d.character==='hornet'?'Hornet':'Concepto')+(detail<=12?'-Ligero':'-Alta')+'.glb',bytes)
 status('GLB · '+sculptStats(stats))
}
