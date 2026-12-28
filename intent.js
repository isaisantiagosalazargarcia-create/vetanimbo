const foldIntent=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[¡¿!?,;:]+/g,' ').trim().replace(/\s+/g,' ');
function intentFor(text,turns=[]){
 const q=foldIntent(text)
 const prev=turns.at(-1)
 if(/\b(?:sitio web|pagina web|landing|web para)\b/.test(q)&&/^(?:.{0,36}\b)?(?:sitio web|pagina web|landing|web para)\b/.test(q)&&!/\b(?:modelo|imagen|foto|boceto|captura) (?:de|del) (?:una? |la |el )?(?:sitio|pagina|landing|web)\b/.test(q))return
 // The requested deliverable takes precedence over a mesh mentioned as its subject.
 if(/\b(?:portada|poster|cartel|imagen|foto|ilustracion|miniatura|wallpaper|banner|dibujo|retrato|boceto|logo)\b.{0,95}\b(?:modelo|modelado|glb|malla|3d)\b/.test(q)&&!/\b(?:modelo|modelado|glb|malla)\b.*\b(?:a partir de|como|usando|segun|de esta)\b/.test(q))return
 if(prev?.truncated&&!prev.modelAction&&prev.ask&&/^(?:ahora |en |con |pero |sin |hazlo |hazla |ponle )/.test(q)&&q.length<90&&!/\b(?:juego|imagen|html|otro|otra)\b/.test(q)){
  const unfinished=requestedModel(prev.ask)
  if(unfinished?.view==='design')return {...unfinished,brief:prev.ask+'\nAjuste solicitado: '+text}
 }
 if(/^(?:abre |jugar |quiero jugar |muestrame |abre el juego )?(?:al |el )?pulso(?: del catalogo)?$/.test(q))return {view:'rhythm',answer:'Abrí **Pulso**, el juego de ritmo del catálogo. Usa D, F, J y K o la pantalla.'}
 if(prev?.design&&prev.modelAction==='design'&&/^(?:ahora |hazlo |hazla |con |ponle |quiero |en |usa |sube |muchos? |muchisimos? |aun |mas )*(?:mas (?:vertices|detalle|poligonos|resolucion)|alta (?:calidad|resolucion)|low[ -]?poly|pocos (?:vertices|poligonos)|liger[oa]|(?:mas )?detallad[oa]|sin (?:la )?(?:base|peana))\.?$/.test(q)){
  const brief=prev.design.brief+'\nAjuste solicitado: '+text
  return {view:'design',family:prev.design.family,brief,edit:{...prev.design,brief}}
 }
 if(prev?.design&&prev.modelAction==='design'&&q.length<400&&/^(?:y |ponle |hazl[oa] |sin |ahora |quitale |cambia\w* |agrega\w* |pinta\w* |con |mejor |en |dejalo |haz que )/.test(q)&&!/\b(?:juego|imagen|video|programa|genera\w*|codigo|html|modelo|explica\w*|dime|donde|por que|para que|cuant\w*|como|cual\w*|cuando|que hiciste|pagina|plugin|web|script|aplicacion|pregunta|otro tema|otra cosa)\b/.test(q)){
  const d=prev.design
  const brief=(d.brief||prev.ask)+'\nAjuste solicitado: '+text
  const color=q.match(/#[a-f0-9]{6}|\b(?:roj[ao]|azul|verde|amarill[ao]|rosa|morad[ao]|blanc[ao]|negr[ao]|naranja|dorad[ao])\b/)
  const direct=color&&/^(?:(?:y|en|ahora|mejor|pintalo|pintala|hazlo|hazla|color|de|ponle|cambia|el) )*$/.test(q.slice(0,color.index))&&/^[. ]*$/.test(q.slice(color.index+color[0].length))
  if(direct)return {view:'design',family:d.family,brief,edit:{...d,brief,tint:catalogModel('hazme un carro 3d '+color[0]).tint}}
  if(d.family==='vehicle'&&/^(?:ahora |y )?(?:sin |quitale (?:el )?)(?:aleron|spoiler)\.?$/.test(q))return {view:'design',family:d.family,brief,edit:{...d,brief,spoiler:'none'}}
  return {view:'design',family:d.family,brief}
 }
 const normalized=q.replace(/^(?:(?:hey|buenas|oye|hola|que onda|ey|veta(?:nimbo)?|porfa|por favor|ahora|a ver|entonces|me) )+/,'').replace(/^(?:puedes|podrias|me puedes|me podrias|quiero que|ocupo que|necesito que) (?:me )?/,'').replace(/\b(?:agame|asme|hasme|hace(?:me)?|hagas|armame|armar|construyeme|pasame|mandame|generes|dibujame en 3d|modelame)\b/g,'hazme').replace(/\b3 d\b/g,'3d')
 const task=requestedModel(text)||requestedModel(normalized);
 // Interpret short noun phrases using the same exclusions as explicit requests.
 if(!task&&/^(?:(?:ocupo|quiero|necesito|dame) )?(?:(?:el|un) )?modelo (?:de |del )/.test(q)&&!/[?¿]|\b(?:que es|cuanto|ejemplo|presupuesto|renta|factura|contrato|riesgo|ingresos|negocio|tipo|pensamiento|costos|economia|organizacion|carta|desarrollo|empleo|informe)\b/.test(text.toLowerCase())){
  const named=requestedModel('genera un '+q.slice(q.indexOf('modelo ')))
  if(named?.view==='design')return {...named,brief:text}
 }

 if(task)return task;
 if(typeof learned3D==='function'&&learned3D(q))return {view:'design',family:'object',brief:text};
 if(prev?.meshName==='Carro'&&prev.modelAction==='mesh'&&/^(?:(?:y|mejor|ahora|hazlo|ponle|quital[e]?|quita|con|el|de|sin|quiero|lo|version|en|pero|modo|un) )*(?:calle|circuito|carreras|gt|aleron|spoiler|franjas)\.?$/.test(q)){
  const street=/\b(sin|quita|quitale|calle)\b/.test(q)
  return catalogModel('hazme un carro 3D '+(prev.meshTint||'')+(street?' de calle':' de circuito'))
 }
 // Resolve short edits only against the most recent object of this conversation.
 if(prev?.modelAction==='mesh'&&q.length<110&&/^(?:y |no |mejor |ahora |pero |solo |en |hazlo |hazla |ponlo |ponla |cambia(?:le)? (?:el )?color |pintalo |que sea |lo quiero |la quiero |de color |a |del |ese |esa )*(?:roj[ao]|azul|ver[dt]e|amarill[ao]|rosa|morad[ao]|blanc[ao]|negr[ao]|naranja|dorad[ao]|#[a-f0-9]{6})\.?$/.test(q)){
  const name=prev.meshName||requestedModel(prev.ask)?.name;
  if(name&&objects3D.includes(name))return catalogModel('hazme un '+name+' 3D '+q+(prev.meshEdition==='street'?' de calle':''))
 }
 return null
}
function gameActions(parent){
 const row=html('div','modelActions pills');
 row.append(btn('Jugar',()=>{
  const root=modal('Pulso'),frame=html('iframe','gameScreen');
  $('modal').classList.add('gameModal');frame.title='Pulso, juego de ritmo';frame.setAttribute('sandbox','allow-scripts');
  frame.srcdoc=pulseSource;root.append(frame);frame.onload=()=>frame.focus()
 },'solid','play'),btn('Descargar HTML',()=>saveFile('Pulso.html',pulseSource),'','file'),btn('Ver código',()=>{
  const root=modal('Código de Pulso'),field=html('textarea');field.readOnly=true;field.rows=15;field.value=pulseSource;root.append(field)
 },'','code'));parent.append(row)
}
function htmlArtifact(el,code){
 const panel=html('div','htmlFile'),row=html('div','row');
 const title=code.match(/<title[^>]*>([^<]{1,80})<\/title>/i)?.[1]||'Página HTML';
 row.append(btn('Vista previa',()=>openHTML(code,title),'solid','play'),btn('Descargar HTML',()=>saveFile('pagina.html',code),'','file'),btn('Copiar',async()=>{await navigator.clipboard.writeText(code);toast('Código copiado')},'','copy'));
 const reveal=html('details'),summary=html('summary','','Ver código'),source=html('pre');source.append(html('code','',code));reveal.append(summary,source);
 panel.append(html('strong','',title),html('small','','Archivo HTML · revisa el código antes de abrirlo'),row,reveal);el.append(panel)
}
