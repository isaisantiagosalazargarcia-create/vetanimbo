function providers(env){return {cf:!!env.AI,groq:false}}
function cloudState(env){
 const {cf,groq}=providers(env)
 return {cloud:true,local:false,text:cf||groq,images:cf,edit:cf,groq,lookup:true}
}
function generatorRequest(b){
 const length=b.brief?.length
 if(b.work==='design'){
  check(['vehicle','object'].includes(b.family)&&length>0&&length<=2800)
  if(b.family==='object')return [{role:'system',content:volumeInstruction(b.model==='flash')},{role:'user',content:planningBrief(b)}]
  const schema='{"body":"sedan|coupe|hatchback|roadster|suv|van|wagon|pickup","length":450,"width":180,"height":140,"hood":30,"roof":40,"wheelbase":260,"wheel":18,"spokes":8,"paint":"red","finish":"metallic","spoiler":"none"}'
  return [{role:'system',content:'Diseña el objeto solicitado como plano 3D. Solo JSON válido en este formato. Elige una sola opción de cada lista. '+schema},{role:'user',content:planningBrief(b)}]
 }
 const messages=b.messages.map(m=>({role:m.role,content:m.content}))
 if(['game','web','arcade','code','project'].includes(b.work)){
  const html=['game','web','arcade'].includes(b.work)
  const task=html?'Devuelve un único documento HTML completo, autocontenido, con CSS y JavaScript integrados en un bloque html. Verifica inicialización e interacción, teclado y táctil. Para juegos incluye un mundo navegable, cámara, objetivo, dificultad progresiva, colisiones, victoria, derrota, reinicio y marcador.':'Entrega una solución completa, coherente y comprobable. Incluye casos límite y una prueba reproducible.'
  if(messages[0].role==='system')messages[0].content+='\n'+task
  else messages.unshift({role:'system',content:task})
 }
 return messages
}
function providerOutput(result,design){
 if(Array.isArray(result.output))return result.output.filter(i=>i?.type==='message'&&i.role==='assistant').flatMap(i=>i.content||[]).filter(i=>i.type==='output_text').map(i=>i.text).join('')
 const value=result.choices?.[0]?.message?.content??result.response??(design&&result.rows?result:null)
 if(typeof value==='string')return value
 if(Array.isArray(value))return value.filter(x=>x?.type==='text'&&typeof x.text==='string').map(x=>x.text).join('')
 if(value&&typeof value==='object'){
  if(design&&(Array.isArray(value.rows)||Array.isArray(value.parts)||value.body))return JSON.stringify(value)
  for(const key of ['text','content','response'])if(typeof value[key]==='string')return value[key]
 }
 return ''
}
function readBlueprint(answer,b){
 const raw=answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1).replace(/,\s*([}\]])/g,'$1')
 const plan=JSON.parse(raw)
 if(b.family==='object')return volumePlan(plan)
 const d={}
 const sizes={width:[150,220],length:[320,570],height:[110,212],hood:[18,41],roof:[22,65],wheelbase:[220,355],wheel:[15,23],spokes:[5,15]}
 if(!['sedan','coupe','hatchback','roadster','suv','van','wagon','pickup'].includes(plan.body))throw Error('Falta la carrocería.')
 for(const [k,[lo,hi]] of Object.entries(sizes)){
  const value=Number(plan[k])
  if(!Number.isFinite(value)||value<=0)throw Error('Falta una medida.')
  d[k]=Math.round(Math.max(lo,Math.min(hi,value)))
 }
 for(const k of ['body','paint','finish','spoiler','lights','doors','grille'])if(typeof plan[k]==='string')d[k]=plan[k].slice(0,26)
 return d
}
async function remoteGenerate(b,env,signal,emit){
 const {cf,groq}=providers(env)
 const url=''
 const level=climbPlan(b)
 if(level)return emit({text:buildArcade(climbSource(level)),end:true,report:{kind:'arcade',passes:1,plan:climbGoals(level),checks:[],issues:[],skipped:'Abre la vista previa para probar el nivel. La nube no ejecutó el juego.'}})
 const term=questionTerm(b)
 if(term){
  emit({status:'Consultando Wikipedia…'})
  const answer=await definition(term,signal)
  if(answer)return emit({...answer,end:true})
 }
 const image=b.kind==='image'
 if(image){
  if(/\b(?:nude|nudes|naked|nudity|nud[oa]s?|desnud\w*|sin (?:nada de )?ropa|topless|nsfw|porn\w*|hentai|xxx|sex(?:o|ual\w*)?|r34|rule ?34|undress\w*|fetish\w*|genital\w*|pezones?|explicit\w*)\b/i.test(folded(b.prompt)))throw Error('La galería pública admite imágenes aptas para todo público.')
  const issue=imageCheck(b.prompt,b.style)
  if(issue)throw Error(issue)
 }
 if(image||b.work==='design'){
  const ref=await visualResearch(b,signal,emit)
  if(ref.research)emit({research:ref.research})
  if(ref.error)throw Error(ref.error)
  if(ref.source)emit({source:ref.source})
  if(b.work==='design')b.hint=ref.hint||ref.source?.title
  if(ref.hint&&image)b.prompt+=', '+ref.hint
 }
 signal.throwIfAborted()
 if(image){
  if(!cf)throw Error('Falta conectar Workers AI para generar o editar con IA. El editor básico funciona sin conexión al proveedor.')
  const form=new FormData()
  const look={anime:'2D anime illustration, clean linework and cel shading',pixel:'pixel art',art:'illustration',watercolor:'watercolor',game:'video game concept art',photo:'natural photograph'}
  const prompt=(b.edit?'Edit the reference image. Preserve everything except the requested changes. ':'')+b.prompt+(!b.edit&&Object.hasOwn(look,b.style)?'. '+look[b.style]:'')
  const detailed=b.edit?prompt:[prompt,visualDetail(b.prompt,b.style)].filter(Boolean).join('. ')
  form.set('prompt',detailed)
  const [w,h]=b.shape==='portrait'?[832,1152]:b.shape==='landscape'?[1152,832]:[1024,1024]
  form.set('width',String(w));form.set('height',String(h))
  if(b.edit){
   check(typeof b.input==='string'&&b.input.startsWith('iVBORw0KGgo')&&b.input.length<1700000)
   const bytes=Uint8Array.from(atob(b.input),x=>x.charCodeAt(0)),view=new DataView(bytes.buffer)
   check(bytes.length>40&&view.getUint32(12)===0x49484452&&view.getUint32(16)<512&&view.getUint32(20)<512)
   form.set('input_image_0',new Blob([bytes],{type:'image/png'}),'referencia.png')
  }
  emit({status:b.edit?'Editando con FLUX.2…':'Generando con FLUX.2…',width:w,height:h,interpretation:detailed})
  const result=await remoteCall(url+'black-forest-labs/flux-2-klein-4b',env.AI,form,signal)
  if(typeof result.image!=='string'||result.image.length>7300000)throw Error('El proveedor no entregó una imagen válida.')
  return emit({encoded:result.image,provider:'Cloudflare · FLUX.2 Klein 4B',end:true})
 }
 const landing=siteTask(b)
 const messages=landing?[{role:'system',content:'Genera el plan editorial de esta landing en español. Solo JSON válido. Conserva el nombre de marca, sin clichés, datos inventados, promesas, código ni enlaces. Esquema {"brand":"nombre exacto","headline":"beneficio en 4 a 6 palabras","intro":"frase concreta de 18 palabras","tone":"iris|rose|aqua|citrus","visual":"orbit|bloom|wave","features":[{"label":"función en 3 palabras","detail":"qué logra en una frase","example":"ejemplo de uso o prompt breve"}]}. Exactamente 4 funciones distintas.'},b.messages.at(-1)]:generatorRequest(b)
 const budget=b.work?6500:[750,1600,3000,4800][b.effort]||2300
 let answer,provider,short,cfEngine
 if(cf){
  const engine=cfEngine={flash:'meta/llama-3.1-8b-instruct-fp8-fast',plus:'google/gemma-4-26b-a4b-it',pro:'meta/llama-3.3-70b-instruct-fp8-fast'}[b.model]
  emit({status:'Consultando Workers AI…'})
  try{
   if(b.work==='design')emit({status:'Calculando proporciones, curvas y uniones…'})
   let directed=false
   if(b.work==='design'&&b.family==='object'&&b.model!=='flash'&&b.effort>=2){
    emit({status:'Contrastando la silueta, las proporciones y los colores…'})
    const visual=[{role:'system',content:'You are the concept artist directing a sculptor. Resolve the identity of the requested subject. Produce a concise object specification, in English, under 150 words. Include the essential silhouette, distinct shapes, palette and relative sizes for a freestanding collectible. Give vertical ranges (feet y=0, top y=100) and widths for key masses, including distinctive small parts. Make it unmistakable. Respect user constraints over reference hints. No JSON, code, tool calls or explanations.'},messages[1]]
    try{
     const out=await remoteCall(url+engine,env.AI,{messages:visual,max_tokens:360,temperature:.18},signal)
     const specification=providerOutput(out,false)
     if(specification&&!/<think>|<\|channel\|>analysis/i.test(specification)){directed=true;messages[1].content+='\nArt direction for this subject: '+specification.slice(0,1300)}
    }catch(e){if(signal.aborted||![502,503,504].includes(e.status))throw e}
   }
   if(b.model==='pro'&&b.work==='design'&&b.family==='object'&&b.effort>=2){
    emit({status:'Resolviendo el plano espacial con GPT-OSS 120B…'})
    try{
     const planner='openai/gpt-oss-120b'
     const out=await remoteCall(url+planner,env.AI,{messages,max_tokens:4800},signal)
     const raw=providerOutput(out,true)
     if(raw&&!/<think>|<\|channel\|>analysis/i.test(raw)){
      const design=readBlueprint(raw,b)
      return emit({design,provider:directed?'Cloudflare · Llama 3.3 70B + GPT-OSS 120B':'Cloudflare · GPT-OSS 120B',end:true})
     }
    }catch(e){
     if(signal.aborted||e.status&&![400,404,502,503,504].includes(e.status))throw e
    }
    emit({status:'Completando el plano con Llama 3.3 70B…'})
   }
   const payload={messages,max_tokens:budget,...(b.work==='design'?{temperature:.27}:{})}
   let result
   try{result=await remoteCall(url+engine,env.AI,payload,signal)}
   catch(e){
    if(signal.aborted||![502,503,504].includes(e.status))throw e
    cfEngine=b.model==='flash'?'meta/llama-3.3-70b-instruct-fp8-fast':engine
    emit({status:cfEngine===engine?'Motor ocupado. Reintentando con el mismo perfil…':'Motor ocupado. Reintentando con Pro…'})
    result=await remoteCall(url+cfEngine,env.AI,payload,signal)
   }
   answer=providerOutput(result,b.work==='design')
   short=(result.finish_reason||result.choices?.[0]?.finish_reason)==='length'
   provider='Cloudflare · '+cfEngine.split('/')[1]
   if(!answer)throw Error('El proveedor no devolvió texto utilizable.')
  }catch(e){
   if(!groq||b.allowBackup!==true||!e.retry||signal.aborted||b.attached)throw e
  }
 }
 if(!answer)throw Error('El motor está ocupado. Prueba con otro perfil.')
 if(typeof answer!=='string'||/<think>|<\|channel\|>analysis/i.test(answer))throw Error('El motor no separó correctamente la respuesta.')
 if(b.work==='design'){
  let design
  try{design=readBlueprint(answer,b)}catch{
   const invalid='El modelo no completó un plano válido. Conservé tu pedido.'
   if(!cf||!provider.startsWith('Cloudflare')||signal.aborted)throw Error(invalid)
   emit({status:'Corrigiendo las medidas del plano…'})
   const repair=[...messages,{role:'assistant',content:answer.slice(0,7100)},{role:'user',content:'Repair the JSON above. Output ONLY the full valid object per the system format. Check every number, row, color and bracket. Keep the main silhouette.'}]
   const response=await remoteCall(url+cfEngine,env.AI,{messages:repair,max_tokens:4200,temperature:.08},signal)
   try{design=readBlueprint(providerOutput(response,true),b)}catch(e){throw Error(/^Faltan /.test(e.message)?e.message+' Conservé tu pedido.':invalid)}
  }
  emit({design,provider,end:true})
 }else if(landing){
  const ask=b.messages.at(-1).content
  const compile=response=>buildLanding(JSON.parse(response.slice(response.indexOf('{'),response.lastIndexOf('}')+1)),ask)
  let html
  try{html=compile(answer)}catch{
   if(!cf||signal.aborted||!provider.startsWith('Cloudflare'))throw Error('Faltan secciones en el sitio. Conservé tu pedido.')
   emit({status:'Comprobando que la página cubra todas las funciones…'})
   const topics=landingTopics(ask)
   const repair=[...messages,{role:'user',content:'Entrega un JSON válido con las cuatro secciones completas y distintas. '+(topics||[]).join(' / ')}]
   const retry=await remoteCall(url+cfEngine,env.AI,{messages:repair,max_tokens:1800,temperature:.15},signal)
   try{html=compile(providerOutput(retry,false))}catch{throw Error('Faltan secciones en el sitio. Conservé tu pedido.')}
  }
  emit({text:html,provider:provider+' + compositor web',report:{kind:'web',passes:1,checks:[],issues:[],skipped:'Prueba los controles en la vista previa.'},end:true})
 }else emit({text:answer,provider,truncated:short,end:true})
}
async function inference(request,env,owner){
 check(request.method==='POST'&&request.headers.get('X-VetaNimbo')==='1'&&request.headers.get('content-type')==='application/json','Solicitud rechazada.',403)
 check(!request.headers.has('origin')||request.headers.get('origin')===new URL(request.url).origin,'Origen no permitido.',403)
 const raw=await request.text();check(raw.length<1750000)
 const b=JSON.parse(raw)
 check(['','design','game','web','arcade','code','project'].includes(b.work||''))
 check(profiles.includes(b.model)&&['image','review','chat'].includes(b.kind))
 check(b.kind==='image'?typeof b.prompt==='string'&&b.prompt.length<=1800:raw.length<=65000&&Array.isArray(b.messages)&&b.messages.length>0&&b.messages.every(m=>typeof m?.content==='string'&&['system','assistant','user'].includes(m.role)))
 const id=b.requestId
 check(uuid(id))
 const now=Date.now(),db=env.DB
 // Per-owner, cross-isolate leases. No prompt, file, IP or secret goes into this table.
 await db.prepare('DELETE FROM active_work WHERE owner=? AND expires<?').bind(owner,now).run()
 const lease=await db.prepare('INSERT OR IGNORE INTO active_work(owner,id,expires) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM active_work WHERE owner=?)<3').bind(owner,id,now+110000,owner).run()
 check(lease.meta.changes,'Ya hay tres peticiones activas o este envío está en curso. Conservé tu borrador.',429)
 const encoder=new TextEncoder(),ctrl=new AbortController()
 const abort=()=>ctrl.abort()
 request.signal?.addEventListener('abort',abort,{once:true})
 const stream=new ReadableStream({
  start(controller){
   const emit=frame=>{if(!ctrl.signal.aborted)controller.enqueue(encoder.encode(JSON.stringify(frame)+'\n'))}
   const budget=new AbortController(),signal=budget.signal
   const stop=()=>budget.abort()
   const deadline=setTimeout(stop,97000)
   ctrl.signal.addEventListener('abort',stop,{once:true})
   if(ctrl.signal.aborted)stop()
   remoteGenerate(b,env,signal,emit).catch(e=>emit({error:signal.aborted?'Se agotó el tiempo del proveedor. Conservé tu mensaje.':e instanceof TypeError||e instanceof RangeError?'No se pudo completar el pedido.':e.message})).finally(async()=>{
    clearTimeout(deadline);ctrl.signal.removeEventListener('abort',stop)
    request.signal?.removeEventListener('abort',abort)
    try{await db.prepare('DELETE FROM active_work WHERE owner=? AND id=?').bind(owner,id).run()}catch{}
    if(!ctrl.signal.aborted)controller.close()
   })
  },cancel:abort
 })
 return new Response(stream,{headers:{'Cache-Control':'private, no-store','Content-Type':'application/x-ndjson; charset=utf-8'}})
}
