import {resolveReference,publicSubject,offline,folded,intimate} from './knowledge.mjs'
// Only short, public labels leave the service. No generated URLs, raw prompt, reference text,
// user images, history or model files. All analysis hints come from a closed vocabulary.
const visualCache=new Map()
const subjects=[
 [/\bhonda civic\b/,'Honda Civic'],[/\bhonda (?:nsx|accord|s2000|cr-v)\b/,'Honda'],[/\bhonda\b/,'Honda car'],
 [/\b(?:hornet|silksong)\b/,'Hornet Silksong'],[/\b(?:avion|jet|aeronave|caza)\b/,'airplane'],
 [/\b(?:carro|automovil|auto|coche|deportivo)\b/,'sports car'],[/\b(?:pickup|camioneta)\b/,'pickup truck'],
 [/\b(?:molino|windmill)\b/,'windmill'],[/\b(?:l[aá]mpara|lamp)\b/,'lamp'],
 [/\b(?:robot|mecha|androide)\b/,'robot'],[/\b(?:espada|katana|sable)\b/,'sword'],[/\b(?:castillo|fortaleza)\b/,'castle'],
 [/\b(?:torre|torreon)\b/,'tower'],[/\b(?:barril|tonel)\b/,'barrel'],[/\b(?:pino|arbol)\b/,'tree'],
 [/\b(?:cristal|gema)\b/,'crystal'],[/\b(?:gato|gatito)\b/,'cat'],[/\b(?:perro|perrito)\b/,'dog'],
 [/\bdragon\b/,'dragon'],[/\bnave (?:espacial|futurista)\b/,'spaceship'],[/\b(?:motocicleta|moto)\b/,'motorcycle'],
 [/\b(?:barco|velero)\b/,'sailboat'],[/\b(?:ciudad|metropolis)\b/,'cityscape'],[/\b(?:bosque|selva)\b/,'forest'],
 [/\b(?:playa|costa)\b/,'beach'],[/\b(?:montana|montanas|cordillera)\b/,'mountain'],[/\b(?:silla|sillon)\b/,'chair'],
 [/\b(?:casa|cabana)\b/,'house'],[/\b(?:paisaje|atardecer)\b/,'landscape'],[/\b(?:reloj)\b/,'clock'],
 [/\b(?:casco|yelmo)\b/,'helmet'],[/\b(?:armadura)\b/,'armor'],[/\b(?:bicicleta|bici)\b/,'bicycle'],
 [/\b(?:dinosaurio)\b/,'dinosaur'],[/\b(?:auriculares|audifonos)\b/,'headphones'],[/\b(?:flor|flores)\b/,'flower'],
 [/\b(?:satelite)\b/,'satellite'],[/\b(?:cohete)\b/,'rocket'],[/\b(?:guitarra)\b/,'guitar'],
 [/\b(?:puente)\b/,'bridge'],[/\b(?:faro)\b/,'lighthouse'],[/\b(?:zorro)\b/,'fox'],[/\b(?:caballo)\b/,'horse']
]
const topicWords=['chrome','leather','fabric','steel','glass','wood','wooden','stone','metal','brass','gold','ceramic','aluminum','rust','brick','concrete','neon','silk','feathers','wings','mask','needle','cloak','sail','blades','wheels','gears','fur','water','clouds','reflection','fog','mountains','leaves','snow','sky','night','sunset','hatchback','sedan','coupe','suv','tower','roof','spokes']
const privateScene=q=>intimate(q)||/\b(?:xxx|hentai|r34|rule ?34|18\+|fetish\w*|intim[ao]s?|adultos|sensual\w*|lewd|nudes?|erot\w*|escote|desvest\w*|sex\w*|busty|boobs?|en cueros|panties|provoc\w*|fetich\w*|traser\w*|nalga\w*|genital\w*|sin blusa|en pelotas|sin pantalon\w*|lingerie|sin prenda\w*|sin ropa|sugestiv\w*)\b/.test(q)
function visualTerm(raw){
 const q=folded(raw)
 if(!q||offline(q)||privateScene(q)||/https?:|@|\/users\/|\\|\b(?:privad\w*|confidencial|mi nombre|mi familia|mi amiga|mi amigo|adjunt\w*|archivo|esta foto|mi foto|mi cliente|interna|interno)\b/.test(q))return ''
 const named=publicSubject(raw)
 if(/\bhollow knight\b/.test(q)&&!/\bhornet\b/.test(q))return 'The Knight Hollow Knight'
 if(named==='Hornet (Hollow Knight)')return 'Hornet Silksong'
 if(/\bhornet\b/.test(q)&&/\b(?:hornet|f-?18)\b/.test(q)&&/\b(?:avion|caza|boeing|f-?18)\b/.test(q))return 'F18 Hornet'
 const match=subjects.find(([re,term])=>term!=='Hornet Silksong'&&re.test(q))
 if(match)return match[1]==='Honda'?q.match(/honda (?:nsx|accord|s2000|cr-v)/)[0]:match[1]
 if(/^(art nouveau|pixel art|acuarela|impresionismo|cubismo|surrealismo|art déco|ukiyo-e|barroco)$/i.test(named))return named
 return ''
}
async function fetchPublic(url,signal){
 const r=await fetch(url,{signal,redirect:'error',headers:{Accept:'application/json','User-Agent':'VetaNimbo/1.2 (visual reference metadata)'}})
 if(!r.ok||Number(r.headers.get('content-length'))>384000)return
 const reader=r.body.getReader(),decoder=new TextDecoder()
 let text='',size=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if((size+=value.length)>384000){await reader.cancel();return}
  text+=decoder.decode(value,{stream:true})
 }
 return JSON.parse(text+decoder.decode())
}
function parseCatalog(items,term,three){
 const names=new Set(),rows=[],words=folded(term).split(' ').filter(w=>w.length>=3)
 for(const it of Array.isArray(items)?items.slice(0,16):[]){
  if(!it||(three?it.isAgeRestricted!==false:it.mature!==false))continue
  const id=three?it.uid:it.id
  if(!(three?/^[a-f0-9]{32}$/:/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/).test(id))continue
  const name=(three?it.name:it.title)||'',author=(three?it.user?.displayName:it.creator)||''
  if(typeof name!=='string'||typeof author!=='string'||!name.trim())continue
  const tags=Array.isArray(it.tags)?it.tags.slice(0,55).map(t=>t?.name).filter(x=>typeof x==='string'):[]
  const content=folded([name,author,...tags].join(' '))
  if(privateScene(content)||/\b(?:nude|loli\w*|child\w*|shota\w*|gore|nsfw|explicit|fetish|adult|porn\w*|teen\w*|underage)\b/.test(content))continue
  if(words.length&&!words.every(w=>content.includes(w)))continue
  if(three&&(!Number.isSafeInteger(it.faceCount)||it.faceCount<=0||it.faceCount>1e8||!Number.isSafeInteger(it.vertexCount)||it.vertexCount<=0))continue
  if(!three&&!['cc0','pdm','by'].includes(it.license))continue
  const key=author||id
  if(names.has(key))continue
  names.add(key)
  const preview=three?(it.thumbnails?.images||[]).find(t=>t.width===256)?.url:'https://api.openverse.org/v1/images/'+id+'/thumb/'
  rows.push({id,title:name.replace(/[\p{C}]/gu,'').slice(0,70),author:author.replace(/[\p{C}]/gu,'').slice(0,42),preview,
    ...(three?{faces:it.faceCount,vertices:it.vertexCount}:{license:it.license}),
    tags:topicWords.filter(t=>tags.some(v=>folded(v)===t))})
  if(rows.length===8)break
 }
 return rows
}
async function catalogRows(term,three,signal,inspect){
 const key=(three?'mesh:':'image:')+term
 const hit=visualCache.get(key)
 if(hit?.expires>Date.now())return hit.rows
 const timeout=new AbortController(),cancel=()=>timeout.abort(),timer=setTimeout(cancel,3600)
 signal?.addEventListener('abort',cancel,{once:true})
 try{
  signal?.throwIfAborted()
  const query=encodeURIComponent(term)
  const url=three?'https://api.sketchfab.com/v3/search?type=models&q='+query+'&count=12&restricted=false':'https://api.openverse.org/v1/images/?q='+query+'&page_size=10&mature=false&license=cc0,pdm,by'
  const data=await fetchPublic(url,timeout.signal)
  const rows=parseCatalog(data?.results,term,three)
  if(rows.length&&inspect&&!timeout.signal.aborted){
   try{
    const looks=await inspect(rows.slice(0,3).map(r=>r.preview),timeout.signal)
    for(const [i,look] of looks.entries())if(look)rows[i].look=look
   }catch{}
  }
  for(const row of rows)delete row.preview
  if(rows.length){
   if(visualCache.size>=64)visualCache.delete(visualCache.keys().next().value)
   visualCache.set(key,{expires:Date.now()+900000,rows})
  }
  return rows
 }catch{return []}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
function localStudy(b,q){
 if(b.kind!=='image'||!['anime','art','pixel','watercolor'].includes(b.style)||!/\b(?:adult[ao]s?|mujer|hombre|woman|man|(?:1[89]|[2-9]\d) anos)\b/.test(q))return {}
 const pose=/acostad|recostad|tumbad|lying/.test(q)?'reclining adult figure, clear points of support, foreshortened limbs':/sentad|sitting/.test(q)?'seated adult figure, believable weight and balance':'clear gesture, natural weight distribution'
 const technique={anime:'ink contours and cel shadows',art:'illustrated contour and grouped values',pixel:'intentional clusters of flat colors',watercolor:'pigment washes and paper texture'}[b.style]
 return {hint:'adult figure study, '+pose+', '+technique,research:{kind:'studio',rows:[]}}
}
async function visualResearch(b,signal,emit,inspect){
 const raw=b.kind==='image'?b.prompt:b.brief
 if(typeof raw!=='string'||!raw)return {}
 const q=folded(raw),three=b.work==='design'
 const sensitive=privateScene(q)||b.edit||b.attached
 const online=b.lookup!==false&&!offline(raw)&&!sensitive
 let term=online?visualTerm(raw):''
 if(online&&(term||publicSubject(raw)))emit({status:term?(three?'Comparando fichas 3D en Sketchfab…':'Consultando referencias en Openverse…'):'Comprobando la referencia…'})
 let [ref,rows]=await Promise.all([resolveReference({...b,lookup:online},signal),term?catalogRows(term,three,signal,inspect):[]])
 signal?.throwIfAborted()
 if(ref.error)return ref
 if(sensitive)return b.edit||b.attached?ref:{...ref,...localStudy(b,q)}
 // A verified public title may identify a named object outside the bilingual vocabulary.
 if(!term&&online&&ref.source?.title&&!/https?:|@|\\|\/|\b(?:privad\w*|confidencial|adjunt\w*|mi|mis|archivo)\b/.test(q)){
  const title=ref.source.title.replace(/^Wikipedia · /,'')
  if(/^[\p{L}][\p{L} -]{2,44}$/u.test(title)&&!privateScene(folded(title))&&!/^(anime|manga)$/i.test(title)){
   term=title
   emit({status:three?'Contrastando el nombre con Sketchfab…':'Buscando coincidencias en Openverse…'})
   rows=await catalogRows(term,three,signal,inspect)
   signal?.throwIfAborted()
  }
 }
 if(!term)return ref
 const tags=topicWords.filter(t=>rows.filter(r=>r.tags.includes(t)).length>=2).slice(0,5)
 const bodies=tags.filter(t=>['sedan','coupe','suv','hatchback'].includes(t))
 if(bodies.length>1||/sedan|cupe|coupe|hatchback|suv|pickup/.test(q))for(const t of bodies)tags.splice(tags.indexOf(t),1)
 const counts=rows.map(r=>r.faces).filter(Boolean).sort((a,b)=>a-b)
 const median=counts.length>=3?Math.round((counts[Math.floor(counts.length/2)]+counts[Math.floor((counts.length-1)/2)])/2):0
 const looks=rows.map(r=>r.look).filter(Boolean)
 const lighting=looks.length>=2&&looks.every(l=>l.light>162)?'high-key lighting':looks.length>=2&&looks.every(l=>l.light<98)?'low-key lighting':''
 const borrowLight=lighting&&!/iluminacion|luz|noche|oscuro|dia|atardecer|amanecer|sol|claro|color|sombra/.test(q)&&!three
 const applied=tags.filter(t=>!q.includes('sin '+t)&&!/(?:\bsin |\bno |\bquita|\bevitar)/.test(q))
 const hint=[ref.hint||'',applied.length?'reference features '+applied.join(' '):'',borrowLight?lighting:''].filter(Boolean).join(', ')
 const research={kind:three?'mesh':'image',term,rows,median,tags,lighting:borrowLight?lighting:''}
 return {...ref,hint,research}
}
export {visualResearch,visualTerm,parseCatalog}

