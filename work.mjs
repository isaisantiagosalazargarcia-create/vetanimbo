// Generation is separate from answering a question about an existing artifact.
export function workFor(text,turns=[]){
 const q=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[¡¿!?,;:]+/g,' ').replace(/\s+/g,' ').trim().replace(/^(?:oye |porfa |por favor |hola )+/,'')
 if(!q||/^(?:\/|explica|por que|como |que |cuando |donde |cuanto |cuantos |cual |no (?!funciona|sirve|se mueve|abre)|revisa|analiza|evalua|es posible|dime si|me puedes explicar|ayudame a entender)/.test(q)||/\b(?:no (?:me )?(?:hagas|crees|generes|modifiques|cambies)|solo (?:el )?(?:prompt|plan|idea|respuesta|ejemplo)|sin (?:escribir |crear |generar )?codigo|me (?:dijo|dio|genero)|le pedi|tutorial|dame ideas|dame un prompt|imagen de|foto de|actua como|juego de rol por chat)\b/.test(q))return ''
 if(/^(?:ensena\w*|me explicas|quiero saber|dime como|me dices como|(?:ahora )?explica\w*)\b|\b(?:patch ?notes|notas de (?:parche|actualizacion)|registro de cambios|ideas? para|un prompt|hazme (?:una )?historia|explicame|guia para)\b/.test(q))return ''
 const prior=turns.at(-1)
 const follow=/^(?:(?:y|pero|ahora|tambien|mejor|oye) )*(?:en |de noche|de dia|al atardecer|quiero que tenga|que se vea|cambial[eo]|cambia|agrega\w*|anade\w*|ponle|pon|hazl[oa]|dale|de dia|mas rapido|mas lento|mejoral[oa]|corrige\w*|quita\w*|repara\w*|arregla\w*|falta\w*|incluye|mant[eé]n|metele|con |sin |mas |vuelve a intentar|que tenga|que sea|no funciona|no sirve|no se mueve|no abre|de nuevo|reintenta|termina\w*|continua\w*)\b/.test(q)
 const build=/\b(?:gener\w+|crea\w*|crees|haz\w*|hasme|asme|pasame|mandame|hac\w*|hagas|dame|disena\w*|programa\w*|desarroll\w+|quiero|necesito|ocupo|escribe\w*|constru\w+|arm\w+|implement\w+|build|make|create)\b/.test(q)
 const pageForGame=/\b(?:menu|landing|pagina|tienda|web|marcador|calculadora|dashboard|guia|portal|inventario)\b.{0,44}\b(?:mi |el |del |un )?(?:video)?juego\b/.test(q)
 const game=!pageForGame&&/\b(?:juego|videojuego|minijuego|jueguito|game|memorama|sudoku|ajedrez|crucigrama)\b/.test(q)&&!/\b(?:(?:herramienta|plugin|script|mapa|menu|pagina|asset) para (?:mi |el |un )?(?:juego|videojuego)|juego de datos|notas de (?:parche|actualizacion)|resena|historia|personaje de|portada|logo|fondo|miniatura)\b/.test(q)
 const web=/\b(?:html5?|pagina (?:web|de)|sitio (?:web|de)|landing(?: page)?|app web|webapp|web (?:de|para))\b/.test(q)
 const other=/\b(?:luau?|python|roblox|unity|godot|scratch|unreal|react|vue|npm|node\.?js|next\.?js|typescript|java|c\+\+|pseudocodigo|swift|sql|servidor|backend)\b/.test(q.replace(/\bsin (?:necesidad de )?(?:servidor|backend)\b/g,''))
 if(!web&&/\b(?:sin pagar anuncios|sin anuncios|cero pesos|sin presupuesto|sin contactos|sin publicidad)\b/.test(q)&&/\b(?:vender|publicar|lanzar|marketing|promocionar|probar|conseguir|monetizar)\b/.test(q)&&!/\b(?:codigo|script|programa|api)\b/.test(q))return 'project'
 if(/\b(?:estrategia|plan de (?:negocio|venta\w*|lanzamiento|pruebas|marketing)|campana)\b/.test(q)&&build&&!web)return 'project'
 if(follow&&prior?.work&&!other&&!/\b(?:otro|otra|nuevo|nueva) (?:juego|app|pagina|proyecto)\b/.test(q)){
  const before=prior.work.kind
  if(['web','arcade','game','code','project'].includes(before))return before
 }
 if(!build&&!/^(?:ahora )?(?:un |una |el |la )?(?:juego|videojuego|minijuego|jueguito|landing|pagina web|codigo para|web de|calculadora en html|memorama|ajedrez)\b/.test(q))return ''
 if(/\b(?:una? (?:imagen|ilustracion|render|foto|modelo|logo|video|poster|dibujo)|modelo 3d|modelo de datos)\b/.test(q)&&!web&&!other)return ''
 if(!other&&(game||web)&&!/\b(?:solo (?:el )?(?:css|js|javascript|fragmento)|explicacion de|dime como)\b/.test(q)){
  if(!game)return 'web'
  if(/\b(?:3d|webgl|three|phaser|online|multijugador|por turnos|trivia|cartas|ajedrez|memorama|memoria|preguntas|palabras|tablero|crucigrama|sudoku|puzzle|rompecabezas|texto|sin canvas|solo html|tres en raya|gato|musical|ritmo|notas|piano|sonido|audio)\b/.test(q))return 'game'
  return 'arcade'
 }
 if(other||/\b(?:codigo|scripts?|api|algoritmo|programa|funcion|plugin|complemento|extension|bot|base de datos)\b/.test(q))return 'code'
 if(/\b(?:plan de|estrategia|sistema|flujo de|automatiz\w*|arquitectura|proyecto|negocio|portafolio|campana|aplicacion)\b/.test(q))return 'project'
 return ''
}
