function modelHome(){
 const root=modal('Crear modelos');
 for(const [name,desc,symbol,fn] of [
  ['Entrenar un modelo de texto','Ajusta un modelo pequeño con ejemplos y ponlo a prueba.','memory',labHome],
  ['Personajes y estilos','Prepara fichas reutilizables para generar ilustraciones.','image',styleHome],
  ['Estudio 3D','Personaliza mallas de objetos y descarga un archivo GLB.','cube',()=>meshHome()]
 ]){
  const action=btn('',fn,'labCard'),tile=html('span','toolIcon');tile.innerHTML=icon(symbol);
  const copy=html('span');copy.append(html('strong','',name),html('small','',desc));action.append(tile,copy);root.append(action)
 }
}
$('createModel').onclick=modelHome;
function stylesSaved(){try{return JSON.parse(readPref('characters','[]'))}catch{return []}}
function styleHome(){
 const root=modal('Personajes y estilos'),list=stylesSaved();
 root.append(html('p','','Reutiliza una descripción y una técnica artística. La apariencia puede variar entre imágenes.'),btn('Crear ficha',()=>editStyle(),'solid','plus'));
 list.forEach((s,i)=>{
  const row=html('div','row example'),button=btn(s.name,()=>{style=s.style;activate('image',s.text+' · ')},'nav','image'),edit=btn('',()=>editStyle(i),'btnicon','edit');edit.title='Editar ficha';row.append(button,edit);root.append(row)
 })
}
function editStyle(i){
 const list=stylesSaved(),old=list[i],root=modal(old?'Editar ficha':'Nueva ficha'),name=field('Nombre',old?.name||'','text'),text=field('Rasgos visuales, vestuario y paleta',old?.text||''),pills=html('div','pills');let technique=old?.style||'art';
 function options(){pills.replaceChildren(...Object.entries(styles).filter(([k])=>k!=='custom').map(([k,v])=>btn(v,()=>{technique=k;options()},technique===k?'selected':'')))}
 options();text.input.maxLength=880;name.input.maxLength=65;
 const footer=actions(btn('Guardar',()=>{
  const value={name:name.input.value.trim(),text:text.input.value.trim(),style:technique};
  if(!value.name||!value.text)throw Error('Añade un nombre y descripción.');
  if(old)list[i]=value;else list.push(value);pref('characters',JSON.stringify(list));styleHome()
 },'solid'))
 if(old)footer.prepend(btn('Quitar',()=>{list.splice(i,1);pref('characters',JSON.stringify(list));styleHome()},'danger'))
 root.append(name.box,text.box,pills,footer)
}
async function requestLab(data,progress,signal){
 const r=await fetch('/lab',{method:'POST',headers:{'Content-Type':'application/json','X-VetaNimbo':'1'},body:JSON.stringify(data),signal})
 const reader=r.body.pipeThrough(new TextDecoderStream()).getReader();let buf='',out;
 function parse(line){
  if(!line.trim())return;
  const v=JSON.parse(line);if(v.error)throw Error(v.error);
  if(typeof v.step==='number')progress?.(v.step,v.total);else out=v
 }
 while(true){const x=await reader.read();if(x.done)break;buf+=x.value;const lines=buf.split('\n');buf=lines.pop();lines.forEach(parse)}
 parse(buf);if(!out)throw Error('La operación no finalizó.');return out
}
async function labHome(){
 const root=modal('Modelos de texto');
 if(!local){
  const a=html('a','','Abrir el laboratorio en el Mac');a.href=localURL;a.target='_blank';a.rel='noreferrer';
  root.append(html('p','','El entrenamiento y los pesos se guardan en el Mac. En la versión local, pulsa Crear modelos.'),a);return
 }
 root.append(html('p','','Entrena un adaptador LoRA para una tarea concreta sobre un modelo local de 600 millones de parámetros. Los tres perfiles de chat permanecen independientes.'),btn('Nuevo entrenamiento',newTraining,'solid','plus'));
 const saved=html('div');root.append(saved);
 const {list}=await requestLab({action:'list'});
 for(const item of list){
  const b=btn(item.name,()=>labDetails(item),'model');b.append(html('small','',item.count+' ejemplos · '+item.steps+' pasos · '+new Date(item.time).toLocaleDateString('es-MX')));saved.append(b)
 }
}
function newTraining(){
 const root=modal('Entrenar con ejemplos'),name=field('Nombre','','text'),examples=field('Una pregunta y una respuesta por línea, separadas por |','');
 name.input.maxLength=56;examples.input.rows=7;examples.input.placeholder='¿Qué color sale al mezclar azul y amarillo? | Verde';
 const load=btn('Usar correcciones ('+profile.examples.length+')',()=>{examples.input.value=profile.examples.map(x=>(x.ask+' | '+x.answer).replace(/[\r\n]+/g,' ')).join('\n')});load.disabled=!profile.examples.length;
 const importFile=html('input');importFile.type='file';importFile.accept='.jsonl,.txt';importFile.hidden=true;
 importFile.onchange=run(async()=>{
  const file=importFile.files[0];if(!file||file.size>2300000)throw Error('Usa un archivo de hasta 2 MB.');
  const text=await file.text();
  examples.input.value=file.name.endsWith('.jsonl')?lines(text).filter(Boolean).map(x=>{const v=JSON.parse(x),m=v.messages||[];return ((v.ask||m.at(-2)?.content||'')+' | '+(v.answer||m.at(-1)?.content||'')).replace(/[\r\n]+/g,' ')}).join('\n'):text
 });
 const status=html('p'),start=btn('Entrenar en el Mac',async()=>{
  const pairs=lines(examples.input.value).filter(x=>x.trim()).map(x=>{const n=x.indexOf('|');return {ask:n>0?x.slice(0,n).trim():'',answer:x.slice(n+1).trim()}});
  if(!name.input.value.trim()||pairs.length<4||pairs.some(p=>!p.ask||!p.answer))throw Error('Escribe un nombre y al menos cuatro pares completos.');
  const ctl=new AbortController(),cancel=()=>ctl.abort();$('modal').addEventListener('close',cancel,{once:true});
  start.disabled=true;status.textContent='Preparando el modelo…';$('modalError').textContent='';
  try{
   const v=await requestLab({action:'train',name:name.input.value,examples:pairs},(n,max)=>{status.textContent='Entrenando · '+n+' de '+max+' pasos'},ctl.signal);
   if(!ctl.signal.aborted)labDetails(v.trained)
  }catch(e){if(!ctl.signal.aborted)throw e}finally{start.disabled=false;status.textContent='';$('modal').removeEventListener('close',cancel)}
 },'solid');
 root.append(html('p','','De 4 a 500 pares distintos. El último se reserva para comprobar el aprendizaje. Cerrar cancela el entrenamiento en curso.'),name.box,examples.box,importFile,actions(load,btn('Importar',()=>importFile.click(),'','file')),status,actions(start))
}
function labDetails(item){
 const root=modal(item.name),q=field('Pregunta de prueba',item.check.ask),answer=html('div','answer');
 root.append(html('p','',item.count+' ejemplos de entrenamiento · '+item.steps+' pasos'),q.box,html('small','','Referencia reservada · '+item.check.answer));
 const go=btn('Probar respuesta',async()=>{go.disabled=true;answer.textContent='Calculando…';try{const r=await requestLab({action:'test',id:item.id,ask:q.input.value});answer.textContent=r.result||'Sin respuesta.'}finally{go.disabled=false}},'solid');
 root.append(actions(go),answer,actions(btn('Mis modelos',labHome),btn('Exportar',async()=>{
  const {config,weights}=await requestLab({action:'export',id:item.id});
  const dest=modal('Descargar adaptador');
  dest.append(html('p','','Guarda ambos archivos juntos. Requieren el modelo base Qwen3 0.6B a 4 bits para MLX.'),btn('Configuración',()=>saveFile('adapter_config.json',JSON.stringify(config,null,2)),'nav','file'),btn('Pesos',()=>{const data=Uint8Array.from(atob(weights),c=>c.charCodeAt(0));saveFile('adapters.safetensors',data)},'nav','memory'))
 }),btn('Eliminar',()=>confirmStep('¿Eliminar el adaptador?','Se quitarán sus pesos y ejemplos de entrenamiento del Mac.','Eliminar',async()=>{await requestLab({action:'delete',id:item.id,confirm:true});await labHome()},true),'danger')))
}
function makeMesh(type,detail=12,main='#7b72f7',edition='circuit'){
 if(type==='Avión')return silverJet(main,detail)
 return type==='Carro'?sportsCar(main,detail,edition):craftedObject(type,detail,main)
}
function meshHome(initialMesh='Avión',initialColor='#ef5931',edition='circuit',design=null){
 if(!design&&!objects3D.includes(initialMesh))initialMesh='Avión'
 const root=modal('Estudio 3D'),canvas=html('canvas','viewport'),opts=html('div','pills meshTabs'),paint=field('Color',initialColor,'color'),sides=field('Detalle',12,'range'),info=html('small','meshInfo')
 $('modal').classList.add('meshModal')
 const view=html('div','meshView'),toolbar=html('div','meshTools'),title=html('span','meshTitle')
 const names={'Avión':'VETA   /   S-9',Carro:'VETA   /   R7',Pino:'BOSQUE   /   01',Torre:'ALMENARA',Robot:'NIMBO   /   R-01',Cristal:'ÓRBITA',Barril:'BODEGA',Espada:'AURORA'}
 canvas.width=1080;canvas.height=640;canvas.tabIndex=0;canvas.ariaLabel='Modelo 3D. Arrastra para girar o usa las flechas del teclado.'
 const ctx=canvas.getContext('2d')
 sides.input.min=6;sides.input.max=16;sides.input.step=2
 let showRig=false,current=initialMesh,yaw,tilt,zoom,mesh=[],smooth=[],ticket=0,center,scale
 let toon=!!design?.character||design?.version===2&&(/anime|dibuj|caricatura|tinta|cartoon|cel shad|ilustracion|estilizado|chibi/i.test(foldIntent(design.brief))||design.rows.some(r=>/capa|cloak|cape|manto/i.test(r[0]))&&design.rows.some(r=>/ojo|eye/i.test(r[0]))&&!/realista|metalico/i.test(foldIntent(design.brief)))
 const surfaceColors=new Map()
 function resetView(){
  yaw=design?.version===2?-.21:design?.character?-.13:current==='Avión'?-.647:current==='Carro'?-.82:current==='Espada'?-.21:-.49;tilt=design?.version===2?.08:design?.character?.075:current==='Avión'?.445:current==='Carro'?.21:current==='Espada'?.03:.17;zoom=1
 }
 function rebuild(){
  mesh=design?makeDesign(design,+sides.input.value,paint.input.value):makeMesh(current,+sides.input.value,paint.input.value,edition)
  surfaceColors.clear();smooth=preparedMesh(mesh)
  const bounds=[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]]
  for(const f of mesh)for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const x=f[j][i];bounds[i][0]=Math.min(x,bounds[i][0]);bounds[i][1]=Math.max(x,bounds[i][1])
  }
  center=bounds.map(([a,b])=>(a+b)/2)
  scale=Math.min(525/(bounds[1][1]-bounds[1][0]),1000/Math.hypot(bounds[0][1]-bounds[0][0],bounds[2][1]-bounds[2][0]))
  if(current==='Avión'){scale=64;center=[0,.315,.05]}
  title.textContent=design?(design.family==='vehicle'?bodyLabel[design.body]:design.name):names[current]
  info.textContent=(design?'Vista · ':'')+mesh.length.toLocaleString('es-MX')+' triángulos · '+new Set(mesh.map(f=>f[4])).size+' piezas · '+armature(mesh).specs.length+' huesos'+(design&&sculptResolution(design,+sides.input.value)>+sides.input.value?' · GLB en alta resolución':' · GLB')
  render()
 }
 function render(){
  ticket=0
  const W=canvas.width,H=canvas.height,sy=Math.sin(yaw),cy=Math.cos(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),pixel=scale*zoom
  const frame=ctx.createImageData(W,H),depth=new Float32Array(W*H).fill(-Infinity)
  const rot=(x,y,z)=>[x*cy+z*sy,y*ct-(z*cy-x*sy)*st,(z*cy-x*sy)*ct+y*st]
  function project(p){
   const [x,y,z]=rot(p[0]-center[0],p[1]-center[1],p[2]-center[2])
   const k=pixel/(1-z*(current==='Avión'?.014:.049))
   return [W*.5+x*k,H*.5-y*k,z]
  }
  const shine=(normal,col)=>{
   const [x,y,z]=rot(...normal)
   const [r,g,b,metal,rough,lit]=col
   if(lit)return [1.05*r+27,g*1.05+32,b*1.1+33]
   const key=Math.max(0,-.48*x+.743*y+.476*z),sky=Math.max(0,y)
   if(toon&&design?.version===2){
    const light=key+.12*sky+.12*z
    const k=light>.62?1.04:light>.33?.94:light>.10?.82:.71
    const rim=19*Math.pow(1-Math.max(0,z),3)
    return [r*k+rim*.66,g*k+rim*.8+2,b*k+rim+6*(1-k)]
   }
   if(toon&&metal>=.7)return [231,229,219]
   if(toon&&metal<.7){
    const shade=key+.16*sky+.16*z
    const k=shade>.69?1:shade>.39?.856:shade>.13?.709:.55
    const rim=Math.pow(1-Math.max(0,z),4)*26
    if(r<32)return [17+rim*.2,12+rim*.1,27+rim*.33]
    if(r>245&&g>200&&b>190){
     const l=.82+.18*k
     return [255*l+rim,252*l+rim,244*l+18*(1-l)+rim]
    }
    return [r*k*1.09+rim,g*k*.86+rim*.28,b*k+.5*rim+12*(1-k)]
   }
   const f=.51+.49*key+.205*sky+.12*x-.16*Math.max(0,-y)
   const F=Math.max(0,1-Math.abs(z))**3
   const refl=2*z*y,rx=2*z*x
   const panel=Math.max(0,1-Math.abs(refl-.53-.16*rx)*3.15)**1.75
   const strip=Math.max(0,1-Math.abs(rx-.82)*5)**2
   const gloss=(1-rough)**2*(45+metal*133)
   const spec=gloss*(1.35*panel+strip+Math.max(0,.74*y+.68*z)**22)+F*43
   return [r*f+spec*.93,g*f+spec,b*f+spec*1.1+6*F]
  }
  for(const [p1,p2,p3,color,,ns] of smooth){
   const a=project(p1),b=project(p2),c=project(p3)
   const vx=b[0]-a[0],vy=b[1]-a[1],wx=c[0]-a[0],wy=c[1]-a[1],det=vx*wy-vy*wx
   if(det>-.00001)continue
   if(!surfaceColors.has(color))surfaceColors.set(color,[...color.match(/\w\w/g).map(t=>parseInt(t,16)),...(mesh.finishes?.[color]||surface(color)).slice(1)])
   const mat=surfaceColors.get(color),ca=shine(ns[0],mat),cb=shine(ns[1],mat),cc=shine(ns[2],mat)
   const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(W,Math.ceil(Math.max(a[0],b[0],c[0])))
   const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(H,Math.ceil(Math.max(a[1],b[1],c[1])))
   for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    const dx=x+.5-a[0],dy=y+.5-a[1],u=(dx*wy-dy*wx)/det,t=(vx*dy-vy*dx)/det
    if(u<0||t<0||u+t>1)continue
    const idx=y*W+x,z=a[2]+u*(b[2]-a[2])+t*(c[2]-a[2])
    if(z<=depth[idx])continue
    depth[idx]=z
    for(let i=0;i<3;i++)frame.data[idx*4+i]=ca[i]*(1-u-t)+cb[i]*u+cc[i]*t
    frame.data[idx*4+3]=255
   }
  }
  if(toon){
   const data=frame.data
   for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const idx=j*W+i,z=depth[idx]
    if(z===-Infinity)continue
    if(!(frame.data[idx*4]>220&&frame.data[idx*4+1]>200&&frame.data[idx*4+2]<228)&&z-Math.min(depth[idx-2],depth[idx+2],depth[idx-W*2],depth[idx+W*2])>.096){
     data[idx*4]=21;data[idx*4+1]=12;data[idx*4+2]=31
    }
   }
  }
  ctx.putImageData(frame,0,0)
  if(showRig){
   const {specs}=armature(mesh)
   ctx.save();ctx.lineCap='round'
   for(const [i,joint] of specs.entries()){
    const [x,y]=project(joint.point)
    if(!i)continue
    const [a,b]=project(specs[joint.parent].point)
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y)
    ctx.lineWidth=6;ctx.strokeStyle='#111329d9';ctx.stroke()
    ctx.lineWidth=2.8;ctx.strokeStyle=joint.name.includes('Cloak')?'#ffb568':'#66e4ed';ctx.stroke()
   }
   for(const [i,joint] of specs.entries()){
    const [x,y]=project(joint.point)
    ctx.beginPath();ctx.arc(x,y,i?5.5:8,0,Math.PI*2);ctx.fillStyle=i?'#e9ffff':'#ffce63';ctx.fill()
    ctx.lineWidth=2;ctx.strokeStyle='#082634';ctx.stroke()
   }
   ctx.restore()
  }
  ctx.save();ctx.globalCompositeOperation='destination-over'
  if(design?.character||design?.version===2){
   const aura=ctx.createRadialGradient(W*.5,H*.47,0,W*.5,H*.44,W*.64)
   aura.addColorStop(0,design?.version===2?'#616f84':'#8e6066');aura.addColorStop(.53,design?.version===2?'#323b51':'#473649');aura.addColorStop(1,'#191a2c')
   ctx.fillStyle=aura;ctx.fillRect(0,0,W,H)
   ctx.restore();return
  }
  ctx.translate(W*.5,H*.5+(current==='Avión'?2.4:center[1])*pixel*ct);ctx.scale((current==='Avión'?6.4:current==='Carro'?2.7:current==='Espada'?.5:1.35)*pixel,(current==='Avión'?1.13:.32)*pixel)
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1);shadow.addColorStop(0,'#030712d9');shadow.addColorStop(1,'#06071100');ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 const schedule=()=>{if(!ticket)ticket=requestAnimationFrame(render)}
 function tabs(){
  if(design){opts.hidden=variants.hidden=true;return}
  opts.replaceChildren(...objects3D.map(name=>btn(name,()=>{
   if(name===current)return
   current=name;paint.input.value=name===initialMesh?initialColor:catalogModel('hazme un '+name+' 3D').tint
   resetView();tabs();rebuild()
  },name===current?'selected':'')))
  variants.hidden=current!=='Carro'
  variants.replaceChildren(...[['circuit','Circuito'],['street','Calle']].map(([id,label])=>btn(label,()=>{edition=id;tabs();rebuild()},id===edition?'selected':'')))
 }
 let point
 canvas.onpointerdown=e=>{point=e;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(point&&canvas.hasPointerCapture(e.pointerId)){yaw+=(e.clientX-point.clientX)*.011;tilt=Math.min(1.45,Math.max(-.67,tilt+(e.clientY-point.clientY)*.011));point=e;schedule()}}
 canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0;tilt+=e.key==='ArrowUp'?.09:e.key==='ArrowDown'?-.09:0;schedule()}}
 const variants=html('div','pills meshVariants')
 toolbar.append(btn('−',()=>{zoom=Math.max(.6,zoom-.2);schedule()}),btn('+',()=>{zoom=Math.min(2.8,zoom+.2);schedule()}),btn('Centrar',()=>{resetView();schedule()}))
 paint.input.onchange=sides.input.onchange=rebuild
 const rigButton=btn('Huesos',()=>{showRig=!showRig;rigButton.setAttribute('aria-pressed',String(showRig));rigButton.textContent=showRig?'Ocultar huesos':'Huesos';schedule()})
 rigButton.setAttribute('aria-pressed','false');rigButton.title='Mostrar la jerarquía del GLB'
 toolbar.append(rigButton)
 if(design?.character||design?.version===2){
  const tone=btn(toon?'Sombreado':'Tinta',()=>{toon=!toon;tone.textContent=toon?'Sombreado':'Tinta';schedule()})
  tone.title='Cambiar entre sombreado de materiales y dibujo a tinta';toolbar.append(tone)
 }
 const settings=html('div','row meshSettings')
 settings.append(paint.box,sides.box,variants)
 view.append(canvas,title,toolbar)
 const footer=html('div','row between');footer.append(info,btn('Descargar GLB',()=>design?downloadSculpt(design,sculptResolution(design,+sides.input.value),paint.input.value,info):saveFile(current+'.glb',glb(mesh)),'solid','file'))
 root.append(opts,view,settings,footer)
 tabs();resetView();rebuild()
}
// Keep the capability answer and its buttons tied to the actual editors.
const objects3D=['Avión','Carro','Cristal','Pino','Torre','Robot','Barril','Espada'];
function catalogModel(raw){
 const q=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[¿?¡!,.]/g,' ').replace(/\s+/g,' ').trim();
 if(/^(?:(?:oye|hola|tu|y|me) )*(?:(?:que (?:tipos? de )?modelos(?: 3d)? (?:puedes (?:hacer|crear|generar|entrenar)|haces|creas|generas))|(?:(?:puedes|sabes|eres capaz de) (?:generar|hacer|crear) modelos (?:3d|tridimensionales)))$/.test(q))return {view:'menu',answer:'Puedo generar bocetos 3D paramétricos en GLB, abrir los objetos del catálogo, entrenar adaptadores de texto y guardar fichas de personajes o estilos.'}
 const jet=/\b(?:avion(?:es)?|jet|aeronave|aeroplano|avioneta|airplane|aircraft|airliner|caza|reactor bimotor)\b/.test(q)
 const car=/\b(?:carro|coche|automovil|auto|vehiculo|deportivo|superdeportivo|car|sportscar|camioneta|pickup|sedan|suv|honda|mazda|nissan|toyota|mustang|bmw|ferrari)\b/.test(q)
 const asset=/\b(?:(?:glb|gltf|obj|fbx|blend|3 ?d|tridimensional|malla|mesh|blender)\b|modela\w*|modelo (?:de |del |para )?(?:un |una |el |la )?(?:avion|jet|aeronave|carro|auto|coche|robot|torre|espada|barril|pino|cristal)|modelos? (?:de|del) (?:un|una) )/.test(q)
 const artifactIntent=/\b(?:quiero|crea\w*|haz\w*|hace\w*|dame|necesito|genera\w*|modela\w*|puedes|podrias|entrega\w*|pasame|mandame|disena\w*|exporta\w*|descarga\w*|ocupo|encargo|archivo)\b/.test(q)
 const implicitCar=/\b(?:superdeportivo|deportivo)\b/.test(q)&&!/\b(?:equipo|uniforme|logo|club|evento|juego|video|estadio|reloj|tenis|consejo|comprar|precio|ropa|moto|comprarme|balon|programa|plan|texto|centro|complejo|canal)\b/.test(q)
 const isCreation=artifactIntent||/^(?:un |una |el |la )?(?:modelo (?:3d )?de |glb |avion 3d|jet 3d|carro 3d)/.test(q)
 const wantsCar=car&&(asset||implicitCar)&&isCreation&&!jet
 const wantsJet=jet&&(asset||/\b(?:modelo|texturizado|shaders?|metalico)\b/.test(q))&&isCreation
 if(!wantsCar&&!wantsJet&&!asset&&!q.includes('model')&&!/\b(?:lora|tridimensionales)\b/.test(q))return
 if(q.length>1800||/\b(?:no hagas|no generes|ideas? para|dame ideas|explica\w*|tutorial|por que|codigo|python|script|sql|base de datos|software|interfaz|instrucciones|ejemplo|juego|game|html|dibujo|renderiza\w*|ilustracion|prompt|videojuego|analiza|revisa|ensena\w*|machine learning)\b/.test(q)||/^(?:como |que |no |donde |para que |cuanto |cual |por favor no |me explicas |quiero saber )/.test(q)||/\b(?:imagen|foto|render)\b/.test(q)&&!(/\b(?:3d|modelo|glb)\b.{0,180}(?:como (?:el |la |en )?|de (?:la |esta )?)(?:foto|imagen)\b/.test(q)))return
 const action=/^(?:(?:hola|veta|vetanimbo|oye|porfa|por favor|entonces|tu|y|si|tambien|me|ya|ahora) )*(?:(?:sabes|puedes|puedo|podrias|eres capaz de|me puedes|quiero que|quiero|necesito|podemos) )?(?:me )?(?:hacer(?:me)?|haces|hagas|haz(?:me)?|crea(?:s|r|rme|me)?|crees|dise(?:na|nar|nas|nes|name)|entrena(?:r|s|me)?|genera(?:s|r|rme|me)?|generes|dame|modela(?:r|me)?)\b/;
 if(wantsCar||wantsJet||asset&&(action.test(q)||isCreation)&&!/\b(?:entrena\w*|inteligencia artificial|ia|lenguaje|texto|prediccion|datos|estadistica|negocio|matematico|financiero|economico|empresa|organizacional|contrato|sistema|carta|ventas|curriculum|regresion|programacion|gestion|documento|curriculo)\b/.test(q)){
  const name=wantsJet?'Avión':wantsCar?'Carro':objects3D.find(n=>new RegExp('\\b'+n.toLowerCase()+'\\b').test(q));
  const colors={rojo:'#eb4444',azul:'#4286ef',amarillo:'#f8c341',verde:'#32ae70',rosa:'#f775ae',morado:'#9156dc',blanco:'#f0f0ff',negro:'#272734',naranja:'#ff8b43',dorado:'#e7b843'};
  const tint=q.match(/#[a-f0-9]{6}\b/)?.[0]||colors[q.replace(/\b(roj|amarill|morad|blanc|negr|dorad)a\b/g,'$1o').split(' ').find(s=>Object.hasOwn(colors,s))]||({'Avión':'#ef5931',Carro:'#27b7d2',Pino:'#319877',Torre:'#3954b6',Robot:'#ee6930',Barril:'#394056',Espada:'#3476cf'}[name]||'#7b72f7');
  if(wantsJet)return {view:'mesh',name,tint,answer:'Abrí el diseño del catálogo **Veta S-9**, un jet bimotor con cabina polarizada, turbinas y paneles remachados. El GLB lleva la textura de metal cepillado y los materiales PBR integrados. El color cambia las franjas. En Blender usa Vista previa de material para ver los reflejos.'}
  if(wantsCar){
   const edition=/\b(?:sin (?:el )?(?:aleron|spoiler|franjas)|de calle|street|sin rayas)\b/.test(q)?'street':'circuit'
   return {view:'mesh',name,tint,edition,answer:'Abrí el diseño del catálogo **Veta R7 '+(edition==='circuit'?'de circuito**, con alerón y franjas':'de calle**, sin alerón ni franjas')+'. Tiene cuatro ruedas con pivotes independientes, pinzas de freno y ópticas LED. Puedes girarlo y descargar el GLB. Es un modelo estático.'}
  }
  return name?{view:'mesh',name,tint,answer:'Abrí el diseño del catálogo 3D de **'+name.toLowerCase()+'**. Puedes girarlo, cambiar el color y descargarlo en GLB.'}:{view:'objects',answer:'Todavía no tengo una malla para ese objeto. El estudio 3D incluye ocho diseños editables. Puedes elegir un avión, un carro, un cristal, un pino, una torre, un robot, un barril o una espada y descargarlo en GLB.'}
 }
 if((action.test(q)&&/\b(?:entrenar|entrena|entrenas|entrename|modelo(?:s)? (?:de (?:ia|texto|lenguaje|inteligencia artificial)|lora))\b/.test(q)&&/\b(?:modelo|modelos|lora)\b/.test(q))||/^entrenar (?:un )?modelo$/.test(q))return {view:'training',answer:'Puedes entrenar un adaptador de texto en tu Mac. Necesitas al menos cuatro pares de pregunta y respuesta. El último se reserva para probar el resultado. El entrenamiento empieza cuando lo confirmes en el laboratorio.'};
 if((action.test(q)&&/\bmodelos?(?: (?:para mi|de ia|aqui|por favor|porfa|tambien|en este chat|o no|desde aqui|de algo|de todo|propios?|tu|nuevos?))*$/.test(q))||/^(?:que )?(?:tipos? de )?modelos? (?:puedes (?:hacer|crear|generar|entrenar)|haces|creas|generas)$/.test(q)){
  return {view:'menu',answer:'Sí. Puedes crear **objetos 3D** y descargarlos en GLB, **entrenar un modelo de texto pequeño** en tu Mac o guardar **fichas de personajes y estilos**. También puedo escribir modelos de datos y darte el código para descargarlo.'}
 }
}
function requestedModel(raw){
 const clean=raw.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 if(/\b(?:modelo|modelado|glb)(?: 3d)? (?:del |de (?:la |el |un |una )?)[\p{L}\d]/u.test(clean)&&/^(?:(?:oye|porfa|ahora|me|puedes|podrias|quiero que|ocupo que) )*(?:genera\w*|crea\w*|haz\w*|modela\w*|disena\w*|quiero|dame|necesito)\b/.test(clean)&&!/\b(?:foto|imagen|video|catalogo|plantilla|veta|sql|entrena\w*|datos|lenguaje|negocios?|ia|inteligencia|base|software|codigo|aprendizaje|programacion|documento|sistema|regresion|texto|contrato|matematic\w*|carta|empresa|curriculum|econom\w*|financ\w*|arquitectura|estadistic\w*|prediccion|ventas|organizacion|gestion|computacion)\b/.test(clean)&&!catalogModel(raw))return {view:'design',family:'object',brief:raw}
 if(/^(?:genera\w*|crea\w*|haz\w*|modela\w*|disena\w*|quiero|dame|necesito) (?:el |un )?(?:modelo|modelado|glb)(?: 3d)? de (?!datos|lenguaje|negocio|ia\b|inteligencia|base|software|codigo|aprendizaje|una? |la |el |mi )[\p{L}-]+/u.test(clean)&&!/\b(?:imagen|video|foto|sql|arquitectura|matematico|entrenamiento|programacion|de tu catalogo)\b/.test(clean)&&!catalogModel(raw)?.name)return {view:'design',family:'object',brief:raw}
 const item=catalogModel(raw)
 if(!item||!['objects','mesh'].includes(item.view))return item
 const q=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 if(/\b(?:del catalogo|de tu catalogo|plantilla|veta (?:r-?7|s-?9))\b/.test(q)&&!/\b(?:no|sin|evita)\b/.test(q))return item
 return {view:'design',family:item.name==='Carro'?'vehicle':'object',brief:raw,name:item.name}
}
function modelActions(parent,kind,ask,meshName,meshTint,edition){
 const item=kind==='mesh'&&objects3D.includes(meshName)&&/^#[0-9a-f]{6}$/i.test(meshTint)?{view:kind,name:meshName,tint:meshTint,edition}:requestedModel(ask);if(!item||item.view!==kind)return;
 const row=html('div','pills modelActions');
 if(kind==='mesh')row.append(btn('Ver en 3D',()=>meshHome(item.name,item.tint,item.edition),'','cube'),btn('Descargar GLB',()=>saveFile((item.name==='Avión'?'Veta-S9':item.name)+'.glb',glb(makeMesh(item.name,12,item.tint,item.edition))),'','file'));
 if(kind==='menu'||kind==='objects')row.append(btn('Estudio 3D',()=>meshHome(),'','cube'));
 if(kind==='menu'||kind==='training')row.append(btn('Entrenar con ejemplos',labHome,'','memory'));
 if(kind==='menu')row.append(btn('Personajes y estilos',styleHome,'','image'));
 parent.append(row)
}
