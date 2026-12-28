function usableSource(s){
 if(typeof s?.title!=='string'||typeof s?.url!=='string'||s.url.length>512)return false
 return /^https:\/\/(es|en)\.wikipedia\.org\/wiki\/[a-zA-Z0-9_()'!%.*~-]+$/.test(s.url)
}
function capabilities(b,env){
 const cf=!!engineInfo.images,groq=!!engineInfo.text
 const available=env.local?b.engine?.images===true:cf
 const features=['música instrumental sintetizada y descarga WAV','edición básica de imágenes adjuntas (blanco y negro, sepia, brillo, espejo y giro)','vista previa de HTML','visor y descarga de GLB','proyectos y chats']
 if(available)features.push('generación de imágenes desde texto')
 if(cf&&!env.local)features.push('edición generativa con una imagen de referencia')
 if(env.local)features.push('conexión MCP con Roblox Studio y revisión de cambios Luau con permiso')
 if(env.local&&b.engine?.text)features.push('análisis local de archivos multimedia')
 if(b.lookup!==false)features.push('definiciones en Wikipedia y referencias de Sketchfab y Openverse por tema')
 const titles=Array.isArray(b.tools)?b.tools.filter(t=>typeof t==='string'&&t.length<65&&/^[\p{L}\d\s&+()·,./:%#-]+$/u.test(t)).slice(0,100):[]
 const details=features.join(', ')+'.'+(titles.length?' En Complementos puedes abrir '+titles.join(', ')+'.':'')
 const hint='Funciones disponibles en esta sesión de VetaNimbo: '+details+' Los complementos de interfaz se abren desde el menú +. No digas que ejecutaste una herramienta si no recibiste su resultado.'
 const q=folded(b.ask).replace(/[¿?¡!.]/g,'').trim()
 const edit=/^(?:oye )?(?:entonces |pero )?(?:no |si )?(?:puedes|sabes|eres capaz de|se puede) (?:tambien )?(?:editar|modificar|retocar|cambiar|transformar) (?:una? |las? |mis |esta )?(?:fotos?|imagen(?:es)?)(?: o que| aqui)?$/.test(q)
 const list=/^(?:(?:dime |muestrame )?(?:que|cuales|cuantos|cuales son tus) (?:complementos|funciones|plugins|herramientas|capacidades)(?: tienes| puedes usar| tienes disponibles| hay)?|que puedes hacer(?: aqui)?|lista (?:tus |de )?complementos)$/.test(q)
 if(/\b(?:mcp|roblox studio)\b/.test(q)&&/^(?:conecta\w*|abre|puedes conectar\w*|tienes (?:acceso|conexion)|como (?:te )?conecto|que puedes hacer)/.test(q))return {direct:env.local?'Abre Conectar MCP, elige Roblox Studio y selecciona tu proyecto. Puedo consultar la jerarquía, leer scripts y preparar cambios. Para aplicarlos revisa el código y autoriza una vez.':'La conexión de Studio se abre desde el puente local del equipo donde se ejecuta Roblox Studio.',tools:true}
 if(/^(?:no |si )?(?:puedes|sabes|eres capaz de) (?:hacer|crear|generar|componer) (?:musica|canciones|beats|instrumentales)\b/.test(q))return {direct:'Sí. Puedo componer bases instrumentales con sintetizador, bajo y percusión. Prueba «Crea música retro de 30 segundos a 126 BPM». Puedes escucharla y descargar el WAV. No incluye voces cantadas.',tools:true}
 if(/(?:huesos?|esqueleto|rig(?:ging)?|articulaciones)/.test(q)&&/(tienen|tiene|incluye|haces|puedes|hace|todos|modelos|animar)/.test(q)&&!/(generame|creame|hazme|crea un)/.test(q))return {direct:'Las nuevas exportaciones GLB llevan huesos y pesos. En los diseños espaciales uso pivotes por pieza y pesos rígidos. Los personajes no tienen deformación muscular. Activa Huesos en el visor para revisar la jerarquía. El archivo se entrega sin clips de animación.'}
 if(edit)return {direct:'Sí. Adjunta una imagen con + y dime, por ejemplo, «ponla en blanco y negro» o «gírala 90 grados». Te entrego una copia PNG y conservo el original. '+(cf&&!env.local?'También puedo cambiar el fondo, el estilo y otros detalles con el generador remoto.':'Para cambiar el fondo, el vestuario o el estilo con IA hace falta conectar el editor generativo en la versión web.'),tools:true}
 if(list)return {direct:'En esta sesión tienes '+features.join(', ')+'.'+(titles.length?'\n\nEn **Complementos** hay '+titles.length+' herramientas. Entre ellas, '+titles.slice(0,8).join(', ')+'.':'')+(!env.local&&!cf&&!groq?'\n\nFalta conectar el proveedor para el chat generativo y las imágenes.':''),tools:true}
 return {hint}
}
