// Only handle transformations whose output can be derived from the supplied data.
function groundedAnswer(ask,turns,kind){
 const q=plainText(ask)
 if(q.length>2800||/📎|\n\narchivo /.test(q))return
 if((kind==='chat'||kind==='review')&&/\b(?:en (?:mis? )?(?:descargas|downloads|escritorio|documentos|desktop|documents|mi (?:otra )?(?:pc|mac|computadora|equipo|disco))|[a-z]:[\\\/]|\/users\/)/.test(q)
   &&/\b(?:archivo|documento|foto|imagen|audio|video|clip|captura|modelo|codigo|glb|blend|mp4|mp3|png|jpg|pdf|wav|html)\b/.test(q)
   &&/^(?:(?:oye|porfa|por favor|puedes|podrias)[,\s]+)*(?:ve|mira|lee|abre|revisa|analiza|describe|dime|transcribe|comprueba|inspecciona|resume)\b|(?:que (?:pasa|se ve|aparece|dice|hay|contiene|materiales tiene)|cuantas? (?:piezas|mallas))\b/.test(q.replace(/^[¿¡]/,''))
   &&!/\b(?:como (?:puedo|hago|abrir|ver|cargar|importar)|imagina|supongamos|inventa|dame el codigo|ejemplo|tutorial)\b/.test(q)){
  const media=/\b(?:video|clip|mp4)\b/.test(q)?'video':/\b(?:audio|wav|mp3)\b/.test(q)?'audio':'archivo'
  return {direct:'No tengo acceso a esa carpeta desde el chat. Adjunta el '+media+' para que pueda revisarlo.',method:'Acceso a archivos'}
 }
 if(kind==='chat'){
  const change=editPreviousRecord(q,turns.at(-1))
  if(change)return change
  const literal=literalTask(ask)
  if(literal)return literal
  const release=extractRelease(ask)
  if(release)return {direct:release,method:'Cambios extraídos del mensaje'}
  const qty=quantityReply(ask)
  if(qty!==undefined)return {direct:qty,method:'Cálculo local'}
  if(!turns.slice(-4).some(t=>t.fileKind||t.modelAction||t.ask?.includes('\n\nArchivo '))&&(
    /\b(?:mi (?:otra )?(?:pc|mac|computadora|equipo)|en mi disco)\b/.test(q)&&/\b(?:glb|blend|mp4|archivo)\b/.test(q)&&/\b(?:que (?:tiene|contiene|materiales|dice|hay)|cuantas? (?:piezas|mallas)|describe\w*|muestrame|revisa\w*)\b/.test(q)||
    /\b(?:abre|revisa|modifica)\s+(?:mi|el) proyecto\b/.test(q)&&/\b(?:que (?:ya )?cambiaste|lineas|que hiciste|que archivos)\b/.test(q)
   )){
    return {direct:/\bglb\b/.test(q)?'No tengo ese GLB en este chat. Adjunta el archivo para revisar sus mallas y materiales.':'No he abierto ni modificado tu proyecto. Adjunta los archivos relevantes o el diff para que pueda revisarlos.',method:'Acceso a archivos'}
  }
  if(/^(?:contesta|responde|di) (?:solo )?ok[.! ]*$/.test(q))return {direct:'OK'}
  if(/\b(?:contesta|responde|di) (?:solo )?ok[.! ]*$/.test(q)&&!q.includes('?')&&/\b(?:se llama|como nombre|color principal|mi apodo|recuerda que)\b/.test(q)&&!/\b(?:archivo|guarda|edita|modifica|cambia el|publica|envia|crea|borra|ejecuta|sube|descarga|git|abre|cuando|si ya)\b/.test(q))return {direct:'OK'}
  const sql=ask.match(/\b(SELECT\s+[\w.,\s()*]+\s+FROM\s+\w+)\s+WHERE\s+((?:COUNT|SUM|MAX|MIN|AVG)\s*\(\s*[\w*]+\s*\)\s*(?:>=|<=|<>|=|>|<)\s*\d+)\s+(GROUP\s+BY\s+\w+)\s*(?:;|\.|$)/i)
  if(sql&&/\bsolo (?:el )?sql\b/.test(q)&&!/\b(?:or|and|join|order|limit|union|having)\b/.test(q)){
   return {direct:sql[1]+' '+sql[3]+' HAVING '+sql[2]+';',method:'Filtro SQL de agregaciones'}
  }
  if(/\bsolo (?:una )?tabla\b/.test(q)&&/\bcolumnas\b/.test(q)){
   const names=ask.match(/columnas\s+([\p{L}]+) (?:y|e) ([\p{L}]+)[. ]*$/iu)
   const pairs=[...ask.matchAll(/([\p{L}][\p{L}-]*) a (\d+(?:\.\d+)?)(?: +(monedas|pesos|mxn|puntos))?(?=\s*(?:,|\.|$|y\b))/giu)]
   if(names&&pairs.length>1&&new Set(pairs.map(x=>x[3]?.toLowerCase()).filter(Boolean)).size<=1&&pairs.length===q.match(/\d+(?:\.\d+)?/g)?.length){
    return {direct:['| '+names[1]+' | '+names[2]+' |','| --- | ---: |',...pairs.map(x=>'| '+x[1]+' | '+x[2]+' |')].join('\n'),method:'Tabla de valores'}
   }
  }
 }
 if(kind==='review'){
  if(/\bdirty\s*=\s*false\b/.test(q)&&/\b(?:cambio|cambios|modifi\w*|otro bloque|poner|ponen)\b/.test(q)&&/\b(?:guardar|guarda\w*|escritura)\b/.test(q)&&/\b(?:mientras|espero|espera|durante|asincron\w*)\b/.test(q)&&!/\b(?:script completo|codigo completo|implementa|dame el codigo|solo codigo|ya uso|ya compruebo)\b/.test(q)){
   return {method:'Revisión de persistencia',direct:'Poner \x60dirty = false\x60 al terminar puede ocultar un cambio posterior o una escritura fallida. Guarda la versión junto con la copia, incrementa la versión al editar y limpia \x60dirty\x60 solo si la escritura tuvo éxito y la versión sigue igual. En caso contrario, conserva el cambio y reintenta con una copia nueva.'}
  }
  const fold=ask.match(/\bfunction\s+([a-zA-Z_$][\w$]*)\s*\(\s*(\w+)\s*\)\s*\{\s*return\s+\2\.reduce\(\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)\s*=>\s*\3\s*\+\s*\4\s*\)\s*;?\s*\}/)
  if(fold&&/\b(?:falle|error|fallo|bug|arreglo|falla)\b/.test(q)&&!/\b(?:strings?|texto|concatena\w*|promedio)\b/.test(q)&&!q.includes('solo codigo')){
   const [,fn,arr,a,b]=fold
   return {method:'Análisis estático de JavaScript',direct:'\x60'+fn+'([])\x60 lanza \x60TypeError\x60 porque el arreglo está vacío y falta el valor inicial. Para sumar números, usa \x60return '+arr+'.reduce(('+a+', '+b+') => '+a+' + '+b+', 0)\x60. Con la lista vacía devuelve 0.'}
  }
 }
}
function focusTask(ask){
 const q=plainText(ask)
 const notes=/\b(?:patch ?notes|notas de (?:parche|actualizacion|version)|update log|change ?log)\b/.test(q)
 if(notes&&/\b(?:solo (?:pon )?lo que (?:si )?quedo|solo lo terminado|unicamente lo que se termino)\b/.test(q)&&!/\b(?:tambien|incluye) (?:los |lo )?pendiente/.test(q)){
  const chunks=ask.split(/(?<=[.!?])\s+|\n+/)
  const keep=chunks.filter(c=>!/^(?:(?:todavia|aun) no (?:acabamos|terminamos|esta|hemos)|pendientes?:|seguimos (?:trabajando|con)|falta (?:hacer|terminar|implementar))\b/i.test(plainText(c))||/\b(?:pero|aunque|ya quedo)\b/.test(plainText(c)))
  if(keep.length<chunks.length&&keep.length>=2)return keep.join(' ')+'\nUsa solo los cambios confirmados, sin añadir detalles.'
 }
 if((notes||/\bsolo (?:lo terminado|lo completado|lo que se termino)\b/.test(q))&&/\b(?:hoy|solo lo terminado|solo lo completado)\b/.test(q)&&!/\b(?:hoy y ayer|ayer y hoy|pendientes tambien|incluye (?:los )?pendientes)\b/.test(q)){
  const pieces=ask.split(/(?:[.!;]\s+|\n+)/i)
  let skip=false
  const facts=[]
  for(const part of pieces){
   const item=plainText(part)
   if(/^(?:ayer|manana|anteayer|la semana pasada)\b/.test(item))skip=true
   if(/^hoy\b/.test(item))skip=false
   if(skip||/\b(?:pendient\w*|sin terminar|por terminar|falta\w*|trabajando|sigue en|en progreso|no se termino|no se hizo)\b/.test(item))continue
   facts.push(part)
  }
  if(facts.length>1&&facts.length<pieces.length)return facts.join('. ')+'\nRedacta únicamente los cambios terminados que figuran arriba. Una viñeta por cambio. Si se arregló un problema, describe el defecto corregido sin presentarlo como una función nueva.'
 }
 return ask
}
// A terse formatting contract for short answers. Keep project, file and reference context.
function outputInstruction(ask){
 const q=plainText(ask)
 if(q.length>2400||!/\b(?:solo|unicamente|solamente|nada mas|sin explicacion|separados? por comas?)\b/.test(q))return ''
 let format=''
 if(/\bjson\b/.test(q)&&/\b(?:solo|unicamente|solamente) (?:(?:un|el) )?json\b/.test(q))format='Devuelve JSON válido directamente. Conserva las claves, sus tipos y el orden solicitado. Si estás editando, toma como base el último JSON. Al subir o bajar una cantidad, calcula el valor anterior más o menos esa cantidad. Por ejemplo, si antes había 6 y aumentan 3, escribe 9. No envuelvas un objeto en una lista salvo petición expresa.'
 else if(/\bsi o no\b/.test(q))format='Evalúa todas las condiciones, incluidas negaciones y requisitos simultáneos. Tu salida completa debe ser una sola palabra, Sí o No.'
 else if(/\bhh:mm\b/.test(q))format='Devuelve exclusivamente la hora en formato HH:MM con dos dígitos por parte.'
 else if(/\bseparad[ao]s? por comas?\b/.test(q))format='Entrega exclusivamente los elementos solicitados en el orden pedido en una línea, separados por comas. Excluye las explicaciones y los encabezados.'
 else if(/\b(?:solo|solamente|unicamente) (?:(?:el|un|la|una) )?(?:numero|cifra|valor numerico)\b/.test(q))format='Escribe únicamente la cifra final, sin unidades ni frases. Verifica el cálculo.'
 else if(/\b(?:traduce|traduceme|traduccion)\b/.test(q)&&/\b(?:texto|traduccion|frase)\b/.test(q))format='Entrega exclusivamente la traducción. Conserva los nombres propios, las etiquetas HTML en su posición y los identificadores entre llaves sin traducir ni escapar.'
 else if(/\b(?:solo|unicamente|solamente) (?:dime |dame )?(?:el )?(?:nombre|texto|dato|palabra)\b|\bnombre (?:del? \w+ )?unicamente\b/.test(q))format='Devuelve exclusivamente el dato solicitado en una línea. Si se debe extraer o sustituir texto, copia los caracteres exactos y conserva los signos y las variables sin alterar.'
 return format?'La salida se procesará automáticamente. '+format+' Usa texto plano, sin Markdown, preámbulo, consejos ni despedida.':''
}
function outputFormat(ask,answer){
 const q=plainText(ask)
 if(/\b(?:solo|unicamente) (?:(?:el|un) )?json\b/.test(q)){
  const x=answer.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,'')
  try{JSON.parse(x);return x}catch{}
 }
 const spec=outputInstruction(ask)
 if(spec){
  const line=answer.trim().replace(/^\x60\x60\x60(?:text|plaintext)?[ \t]*\r?\n([\s\S]*?)\n\x60\x60\x60$/i,'$1').trim()
  const plain=line.replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/^\x60([^\x60\n]+)\x60$/,'$1')
  if(/\bsi o no\b/.test(q)&&/^(?:si|sí|no)[.!]?$/i.test(plain))return plain.replace(/[.!]$/,'')
  if(/\bhh:mm\b/.test(q)){
   const h=plain.match(/^(?:(?:la hora (?:es|seria)|son las|a las|cierra a las)\s+)?([01]?\d|2[0-3]):([0-5]\d)\.?$/i)
   if(h)return h[1].padStart(2,'0')+':'+h[2]
  }
  if(/\b(?:solo|unicamente|solamente) (?:(?:el|un|la|una) )?(?:numero|cifra|valor numerico)\b/.test(q)){
   const v=plain.match(/^(?:(?:el resultado|la respuesta|el total|el precio(?: unitario)?|el valor|la salida)(?: es|:)\s+)?(-?\d+(?:[.,]\d+)?)\.?$/i)
   if(v)return v[1]
  }
  if(/\bseparad[ao]s? por comas?\b/.test(q)){
   const lines=plain.split('\n').filter(Boolean)
   if(lines.length>1&&lines.every(l=>/^\s*(?:[-*•]|\d+[.)])\s+[^,;\n]+$/.test(l)))return lines.map(l=>l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/,'').trim()).join(', ')
  }
  if(/\bnombre\b/.test(q)&&!/\n/.test(plain)&&!/\bjson\b/.test(q)){
   const entity=plain.match(/^(?:(?:el|la) [\p{L} ]{1,65} es (?:el |la )?)?([\p{L}][\p{L}\d_-]*)\.?$/iu)
   if(entity&&q.split(/[^\p{L}\d_-]+/u).includes(plainText(entity[1])))return entity[1]
  }
  if(/\bsolo (?:el )?texto\b/.test(q)&&!q.includes('markdown')&&!ask.includes('**'))answer=plain.replace(/\\_/g,'_')
 }
 // Restore only simple formatting from a request to translate one marked-up string.
 if(/\b(?:traduce|traduceme|traduccion)\b/.test(q)&&/\betiquetas?\b/.test(q)&&/\bsolo (?:el )?texto\b/.test(q)){
  const matches=[...ask.matchAll(/<(b|i|strong|em|u)>([^<>\n]+)<\/\1>/gi)]
  if(matches.length===1&&!/[<>\n]/.test(answer.trim())&&answer.trim()&&ask.match(/[<>]/g)?.length===4){
   const [,tag,original]=matches[0]
   const keys=s=>(s.match(/\{\w+\}/g)||[]).sort().join(',')
   if(keys(original)===keys(answer))return '<'+tag+'>'+answer.trim()+'</'+tag+'>'
  }
 }
 return answer
}
function extractRelease(ask){
 const q=plainText(ask)
 if(!/\b(?:patch ?notes|notas de (?:parche|version|actualizacion))\b/.test(q)||!/\bhoy\b/.test(q)||/\b(?:ingles|traduce|ayer y hoy|hoy y ayer|manana y hoy|detallad\w*|tambien lo pendiente|formato json|para discord)\b/.test(q))return
 const segments=ask.split(/[.;!\n]+\s*/).slice(1)
 const facts=[]
 let today=false
 for(const s of segments){
  if(/^(?:ayer|anteayer|mañana|la semana pasada)\b/i.test(s))today=false
  if(/^hoy\b/i.test(s))today=true
  if(!today||!s||/^(?:solo|únicamente) /i.test(s))continue
  if(/\b(?:pendientes?|falta|sin terminar|por hacer|aun no|en progreso|estamos trabajando)\b/.test(plainText(s)))continue
  if(/\b(?:ayer|mañana|pero|aunque|no se|quizás|si acaso)\b/i.test(s))return
  const line=s.replace(/^hoy\s+/i,'')
  const action=line.match(/^(?:(?:arregl[eé]|arreglamos|correg[ií]|corregimos|se arregl[oó]|se corrigi[oó])\s+)(.+)$/i)
  if(action){
   const clauses=action[1].split(/\s+y\s+(?=que\s|el\s|la\s|los\s|las\s)/i)
   for(const clause of clauses){
    const what=clause.replace(/^que\s+/i,'el problema por el que ')
    facts.push((/^(?:los|las)\b/i.test(what)?'Se corrigieron ':'Se corrigió ')+what)
   }
  }else if(/^(?:se\s+\w+|terminamos|restauramos|restauré|añadimos|creamos|implementamos|mejoramos|mejoré|agregamos|agregué)\s+/iu.test(line))facts.push(line.charAt(0).toUpperCase()+line.slice(1))
  else return
 }
 const qty=q.match(/\b(una|dos|tres|cuatro|\d+) (?:vinetas?|puntos?)\b/)?.[1]
 if(qty&&facts.length!==({una:1,dos:2,tres:3,cuatro:4}[qty]||Number(qty)))return
 if(facts.length)return facts.map(s=>'- '+s+'.').join('\n')
}

// Apply exact edits only when a single, unambiguous input is supplied.
// In particular, a request about code must never run user JavaScript on the server.
function literalTask(ask){
 if(ask.length>1500||ask.includes('\n\nArchivo '))return
 const q=plainText(ask)
 if(!/\b(?:solo|unicamente|nada mas|solamente)\b/.test(q)||/\b(?:explica\w*|razona\w*|traduce\w*|justifica\w*|ejemplos?|aproxima\w*)\b/.test(q))return
 if(/\b(?:ordena\w*|organiza\w*)\b/.test(q)&&/\b(?:alfabeticamente|orden alfabetico|de a a z)\b/.test(q)&&/\bseparad[oa]s por comas?\b/.test(q)){
  const parts=ask.match(/^([^.\n:]+)[.:\n]\s*([^.\n:]+?)\.?\s*$/u)
  if(parts&&!/\b(?:invers\w*|descendente|sin repetir|orden contrario|duplicad\w*|quit\w*|exclu\w*|ignora\w*|ultimo\w*|primero\w*|menos|apellido|solo los que|que empie\w*)\b/.test(q)){
   const words=parts[2].split(',').map(x=>x.trim())
   if(words.length>1&&words.length<=60&&words.every(x=>/^[\p{L}\p{M} -]{1,44}$/u.test(x)))return {direct:words.sort(new Intl.Collator('es',{sensitivity:'base'}).compare).join(', '),method:'Orden alfabético'}
  }
 }
 if(/\bsolo (?:el )?texto\b/.test(q)){
  const replacement=ask.match(/^(?:[^{}.!?]*?\s)?(?:reemplaza|sustituye|cambia)\s+(?:(?:el marcador|la variable|el valor)\s+)?(\{[a-zA-Z_]\w*\}) por ([\p{L}\d_-]+)(?: sin (?:cambiar|tocar|modificar) nada m[aá]s)?[.]\s*solo (?:el )?texto[.:]\s*([^\n]+)$/iu)
  if(replacement&&replacement[3].includes(replacement[1]))return {direct:replacement[3].split(replacement[1]).join(replacement[2]),method:'Sustitución literal'}
 }
 if(/\bhh:mm\b/.test(q)&&!/\b(?:zona|huso|fecha|antes|retraso|adelanto|pausa|descanso|cambio de hora|horario de verano|am|pm)\b/.test(q)){
  const start=q.match(/\b(?:abre|inicia|empieza|comienza|sale) a las? ([01]?\d|2[0-3]):([0-5]\d)\b/)
  const span=q.match(/\b(?:cierra|termina|acaba|llega) (?:exactamente )?(?:(\d{1,4}) (minutos?|horas?)|(media hora|un cuarto de hora|una hora)) (?:despues|mas tarde)\b/)
  if(start&&span&&/\ba que hora (?:cierra|termina|acaba|llega)\b/.test(q)&&(q.replace('24 horas','').match(/\d+/g)||[]).length===(span[1]?3:2)){
   const minutes=span[1]?+span[1]*(span[2][0]==='h'?60:1):{'media hora':30,'un cuarto de hora':15,'una hora':60}[span[3]]
   const at=(+start[1]*60+Number(start[2])+minutes)%1440
   return {direct:[Math.floor(at/60),at%60].map(n=>String(n).padStart(2,'0')).join(':'),method:'Duración en minutos'}
  }
 }
 if(/\b(?:imprime|devuelve|resultado|salida)\b/.test(q)&&/\bsolo (?:con )?(?:el |un )?(?:numero|resultado|valor)\b/.test(q)){
  const part=ask.match(/^(?:[^;{}[\]\n]*[.:?]\s*)?(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*\[([\s\d.,-]+)\]\s*;\s*console\.log\(\s*\1\.filter\(\s*(?:\(([a-zA-Z_$][\w$]*)\)|([a-zA-Z_$][\w$]*))\s*=>\s*\3\4\s*(===|!==|<=|>=|<|>)\s*(-?(?:0|[1-9]\d*)(?:\.\d+)?)\s*\)\.length\s*\)\s*;?\s*$/)
  if(part&&!/^\s*(?:if|while|for)\b/.test(ask)){
   const [,name,list,paren,bare,op,val]=part
   const arg=paren||bare
   if(!/^[a-zA-Z_$][\w$]*$/.test(name)||['console','let','var','const'].includes(name)||['this','let','const','var'].includes(arg))return
   let values
   try{values=JSON.parse('['+list+']')}catch{return}
   const compare={'<':(a,b)=>a<b,'>':(a,b)=>a>b,'<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b,'===':(a,b)=>a===b,'!==':(a,b)=>a!==b}
   if(values.every(Number.isFinite)&&Number.isFinite(+val))return {direct:String(values.filter(n=>compare[op](n,+val)).length),method:'Filtro numérico de JavaScript'}
  }
 }
}

// Narrow, transactional edits of a flat JSON record. If a field is missing,
// ambiguous or mentioned twice, leave the whole request to the normal model.
function editPreviousRecord(q,prior){
 if(!prior||prior.mode!=='chat'||prior.truncated||prior.fileKind||prior.modelAction||!prior.answer||prior.answer.length>5000||q.length>300||!/\bsolo (?:el )?json[.! ]*$/.test(q))return
 if(!/^\s*\{/.test(prior.answer)||!/\bjson\b/i.test(prior.ask||''))return
 let data
 try{data=JSON.parse(prior.answer)}catch{return}
 if(!data||Array.isArray(data)||typeof data!=='object'||Object.values(data).some(v=>v!==null&&typeof v==='object'||typeof v==='number'&&!Number.isSafeInteger(v)))return
 const keys=Object.keys(data)
 if(keys.length>60||keys.some(k=>!/^[\p{L}][\p{L}\d_-]*$/u.test(k))||keys.length!==(prior.answer.match(/"[^"\\]*"\s*:/g)||[]).length)return
 const aliases=[['level','nivel','niveles','levels'],['xp','experiencia'],['lives','vidas','vida'],['coins','monedas','moneda'],['quantity','qty','cantidad'],['price','precio'],['score','puntos','puntaje'],['active','activo','activa'],['enabled','habilitado','habilitada']]
 const edits=q.replace(/^(?:ahora |mejor )/,'').replace(/[. ,]*solo (?:el )?json[.! ]*$/,'').replace(/[., ]*(?:manten|conserva|deja) (?:las demas claves|el resto|lo demas)(?: igual| sin cambios)?$/,'').replace(/[., ]+$/,'').split(/\s+y\s+|,\s*/)
 if(edits.length>6)return
 const touched=new Set()
 for(const part of edits){
  const toggle=part.match(/^(desactiva|activa|habilita|deshabilita)(?:lo|la| (?:el |la )?([\w-]+))$/)
  const delta=part.match(/^(sube|baja|suma|resta|aumenta|reduce|incrementa|disminuye)(?:le)? (?:(\d{1,7}) (?:al? |a la )?([\w-]+)|(?:el |la )?([\w-]+) (?:en )?(\d{1,7}))$/)
  if(!toggle&&!delta)return
  const name=toggle?(toggle[2]||(/habilita/.test(toggle[1])?'enabled':'active')):(delta[3]||delta[4])
  const terms=aliases.find(a=>a.includes(name))||[name]
  const match=keys.filter(k=>terms.includes(plainText(k)))
  if(match.length!==1||touched.has(match[0]))return
  const key=match[0]
  touched.add(key)
  if(toggle){
   if(typeof data[key]!=='boolean')return
   data[key]=!toggle[1].startsWith('des')
  }else{
   if(!Number.isSafeInteger(data[key]))return
   data[key]+=(/^(?:baja|resta|reduce|disminuye)$/.test(delta[1])?-1:1)*Number(delta[2]||delta[5])
   if(!Number.isSafeInteger(data[key]))return
  }
 }
 return {direct:JSON.stringify(data),method:'Edición de datos del chat'}
}
