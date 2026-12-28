import {vetaScore} from './criterio.mjs'
// Public lookups only. Never send the full prompt, conversation or a file.
const summaries=new Map()
function folded(q){return q.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()}
function termOK(term){
 return /^[\p{L}][\p{L}\p{M} -]{0,55}$/u.test(term)&&term.split(/\s+/).length<=5&&!/\b(mi|mis|yo|nuestro|su|sus|correo|cuenta|nombre|direccion|telefono|cliente|paciente|usuario|contrasena|clave|token|archivo|documento|chat|foto|adjunto|aqui|esto|eso|ella|el de|api key|privado|privada|ayer|hoy|y como|para que|segun|este|esta|lo que|me|tu|sin internet)\b/.test(folded(term))
}
function offline(s){return /\b(?:sin (?:internet|web|buscar|conexion)|no (?:busques|consultes)|offline)\b/.test(folded(s))}
async function wiki(term,lang='es',signal){
 const key=lang+'/'+term
 const cached=summaries.get(key)
 if(cached?.until>Date.now())return cached.result
 const slug=name=>encodeURIComponent(name.trim().replaceAll(' ','_'))
 const origin='https://'+lang+'.wikipedia.org'
 const ctrl=new AbortController(),cancel=()=>ctrl.abort(),timer=setTimeout(cancel,3200)
 if(signal?.aborted){clearTimeout(timer);return null}
 signal?.addEventListener('abort',cancel,{once:true})
 try{
  const url=origin+'/api/rest_v1/page/summary/'+slug(term)
  const r=await fetch(url,{signal:ctrl.signal,redirect:'error',headers:{Accept:'application/json','User-Agent':'VetaNimbo/1.1 (https://vetanimbo.pages.dev)'}})
  if(!r.ok||Number(r.headers.get('content-length'))>65536)return null
  const reader=r.body.getReader(),decoder=new TextDecoder()
  let total=0,raw=''
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if((total+=value.length)>65536){await reader.cancel();return null}
   raw+=decoder.decode(value,{stream:true})
  }
  const v=JSON.parse(raw+decoder.decode())
  if(!v.title||typeof v.extract!=='string'||!v.extract.trim())return null
  const result={ambiguous:v.type==='disambiguation',source:{title:'Wikipedia · '+v.title.slice(0,100),url:origin+'/wiki/'+slug(v.title)},text:v.extract.trim(),title:v.title}
  if(summaries.size>=100)summaries.delete(summaries.keys().next().value)
  summaries.set(key,{until:Date.now()+1800000,result})
  return result
 }catch{return null}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
function questionTerm(b,allowPair=true){
 if(b.kind!=='chat'||b.work||b.lookup===false||b.attached)return ''
 const raw=b.messages?.at(-1)?.content
 if(typeof raw!=='string'||raw.length>90||offline(raw))return ''
 if(allowPair){
  const pair=raw.trim().match(/^[¿¡]?\s*(?:qu[eé] son|define(?:me)?|investiga|busca (?:datos|informaci[oó]n) sobre|qu[eé] es)\s+(.{2,38}?)\s+y\s+(?:qu[eé] es\s+)?(.{2,38}?)[?.!]*$/iu)
  if(pair&&!/\by\b/iu.test(pair[1]+' '+pair[2])){
   const parts=pair.slice(1).map(value=>questionTerm({...b,messages:[{content:'qué es '+value}]},false))
   if(parts.every(Boolean)&&folded(parts[0])!==folded(parts[1]))return parts
   return ''
  }
 }
 let term=raw.trim().match(/^[¿¡]?\s*(?:(?:oye|dime|busca en (?:internet|la web)|investiga)\s+)*(?:qu[eé] es|qu[eé] significa|qui[eé]n (?:es|fue)|busca en (?:internet|la web)|investiga)\s+(?:(?:la|el|un|una) )?(.+?)[?.!]*$/iu)?.[1]
 if(!term&&vetaScore('consulta',raw)>.65)term=raw.trim().match(/^[¿¡]?\s*(?:qu[eé] son|en qu[eé] consiste|def[ií]ne(?:me)?|(?:dame la )?definici[oó]n de|significado de|busca (?:informaci[oó]n|datos) (?:de|sobre)|exp[líi]+came brevemente|qu[eé] se entiende por)\s+(?:(?:la|los|las|el|un|una) )?(.+?)[?.!]*$/iu)?.[1]
 term=term?.replace(/^sobre (?:la |el )?/i,'')
 return term&&termOK(term)&&!/\b(?:privad\w*|secreto|personal|dni|c[oó]digo|email|gmail|clave|token|domicilio|contacto|confidencial|historial|nuestro|nosotros|perfil|pedido|proyecto|pap[aá]|mam[aá]|herman[oa]|amig[oa]|novi[oa])\b/iu.test(term)&&!intimate(term)?term:''
}
async function definition(term,signal){
 if(Array.isArray(term)){
  if(term.length!==2||term.some(t=>typeof t!=='string'||!termOK(t)))return null
  const results=await Promise.all(term.map(t=>definition(t,signal)))
  if(results.some(a=>!a?.source)||results[0].source.url===results[1].source.url)return null
  return {text:results.map((a,i)=>'**'+term[i]+'**\n'+a.text).join('\n\n'),source:results[0].source,sources:results.map(r=>r.source)}
 }
 const word=folded(term),typo=word==='typologia'
 const termKey=typo||word==='tipologia'?'Tipología':word==='tipografia'?'Tipografía':term
 const page=await wiki(termKey,'es',signal)
 if(/^(?:ty|ti)pologia$/.test(word))return {text:(typo?'Si te refieres a **tipología**, es ':'La **tipología** es ')+'una forma de agrupar cosas por los rasgos que tienen en común. Por ejemplo, una tipología de videojuegos puede distinguir entre carreras, estrategia y plataformas.'+(typo?' Si hablabas de letras o fuentes, la palabra es **tipografía**.':''),source:page?.source}
 if(!page)return null
 if(page.ambiguous)return {text:'Hay varias entradas para **'+page.title+'**. ¿A qué tema te refieres? Puedes ver las opciones en la fuente.',source:page.source}
 const sentences=page.text.match(/^.{1,520}?[.!?](?=\s|$)/u)
 if(!sentences)return null
 return {text:sentences[0],source:page.source}
}
function publicSubject(raw){
 const q=folded(raw)
 if(/\bhollow knight\b/.test(q)&&/\b(?:caballerito|the knight|el knight|del knight|pequeno caballero|protagonista)\b/.test(q)&&!/\bhornet\b/.test(q))return 'Hollow Knight'
 if(/\bhornet\b/.test(q)&&!/\b(?:honda|f[- ]?(?:a[- ]?)?18|avion|caza|boeing|avisp\w*|abeja|insecto|moto\w*|dodge|amc|nba|charlotte|auto|carro)\b/.test(q))return 'Hornet (Hollow Knight)'
 const named=raw.match(/(?:personaje(?: de)?|(?:al |en )?estilo de|inspirad[oa] en|imagen de|modelo (?:3d )?de|ilustraci[oó]n de|referencia de|se llama|dibuja a|foto de|de la serie)\s+["“]?([\p{L}][\p{L} -]{0,54}?)(?=["”,.!?\n]| +(?:pero|con|sin|en|para|que|usando|sobre|de espaldas|mirando|vistiendo|y |como)\b|$)/iu)?.[1]?.trim()
 if(named&&termOK(named)&&! /^(?:una?|la|el|mi|tu|al|esa?|esta?|alguien|persona|mujer|chica|niña|hombre|adult[oa]|anime|carro|avión|auto|gato|perro|robot|coche|espada|paisaje|ciudad|árbol|modelo|imagen|lo)\b/iu.test(named)&&(/^\p{Lu}/u.test(named)||/personaje|estilo de|inspirad|se llama|referencia de/i.test(raw)||folded(named)==='fennel souls'))return named
 return ['art nouveau','pixel art','acuarela','impresionismo','cubismo','surrealismo','art déco','anime','ukiyo-e','barroco'].find(k=>q.includes(folded(k)))||''
}
function intimate(q){return /\b(?:rule ?34|r34|xxx|hentai|desnud\w*|nud[eo]\w*|naked|topless|nsfw|sexual\w*|excit\w*|sexy|sensual\w*|erotic\w*|ricolin\w*|trasero|tetas?|pechos?|senos?|lingerie|lenceria|fetich\w*|provocativ\w*|porn\w*|upskirt|sin (?:nada de )?ropa|(?:quit\w*|retir\w*|sac\w*|levant\w*|remove|take off).{0,24}(?:ropa|prendas?|pantalon\w*|falda|blusa|camisa|clothes|dress|underwear))\b/.test(folded(q))}
async function resolveReference(b,signal){
 const raw=b.kind==='image'?b.prompt:b.work==='design'?b.brief:''
 if(typeof raw!=='string'||!raw||raw.length>2800)return {}
 const name=publicSubject(raw),hornet=name==='Hornet (Hollow Knight)'
 const page=name&&b.lookup!==false&&!b.edit&&!b.attached&&!intimate(raw)&&!offline(raw)?await wiki(name,hornet?'en':'es',signal):null
 const source=page?.source
 // Never estimate age from appearance. A matching title or a date of publication
 // is not proof that an uploaded person is the named subject or depicts an adult.
 if(intimate(raw)&&(b.edit||name&&!['anime','acuarela','pixel art','art nouveau','art déco','impresionismo','cubismo','surrealismo','ukiyo-e','barroco'].includes(name))){
  return {source,error:(source?'Encontré una referencia sobre '+page.title+', pero no confirma la mayoría de edad en esta imagen. ':'No encontré una referencia que confirme la mayoría de edad en esta escena. ')+'Puedes cambiar el fondo, los colores, la iluminación o el vestuario.'}
 }
 if(name==='Hollow Knight'){
  return {source,hint:'The Knight, tiny playable insect protagonist from Hollow Knight. Its huge ivory shell IS the entire head, much wider and taller than its little body. Two thick white upward curved prongs are continuous with the head. Two large empty vertical black oval eyes. No other face marks. Short flared layered slate blue cloak, ink black stubby legs below it. No armor or heraldry. Distinct from the tall boss.'}
 }
 if(hornet){
  const inspired=/inspirad|estilo de|original|similar a/i.test(raw)
  const hint=inspired?'original character, graphic ink silhouettes, sharp tapered shapes, a single vermilion accent, hazy layered background':'Hornet from Hollow Knight: Silksong, masked warrior, elongated white mask, tall inward-curving prongs framing a deep narrow U, two slanted black eyes low by the chin, flared petal-shaped red cloak covering the upper body, spindly tapering black legs, silver needle and silk, bold ink outline'
  return {source,hint,character:inspired?'':'hornet'}
 }
 if(!page)return {}
 const hint=page.title.replace(/[^\p{L}\p{N} :()'-]/gu,'').slice(0,80)
 return {source,hint:hint&&folded(hint)!==folded(name)?hint:''}
}
export {questionTerm,definition,resolveReference,publicSubject,offline,folded,intimate}
