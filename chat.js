function detect(raw){
 const q=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 if(/^\/(imagen|image)\b/.test(q))return 'image';
 if(/^\/(review|revisar)\b/.test(q))return 'review';
 if(/^(\/(chat|texto)\b|(?:¿\s*)?(?:como|por que|que|donde|cuando|explica|ensena|ayuda|no |how |can i |why |describe|dame un prompt|dime ))/.test(q))return 'chat';
 if(/^(?:haz(?:me)? (?:un )?)?(?:code review|revision de codigo)\b/.test(q))return 'review'
 if(/\b(revisa(me)?|analiza(me)?|evalua|review|haz (un |una )?(code review|revision))\b.{0,45}\b(codigo|script|funcion|diff|parche|code|commit|pull request|pr)\b/.test(q))return 'review';
 if(/\b(prompt|tutorial|instrucciones|un codigo|un script|un programa|un ejemplo|una funcion|una guia|un texto|consejos|un cuento|un poema|ideas|un plan|una historia|como (?:hacer|crear|generar)|sin generar|no generes|no crees)\b/.test(q))return 'chat';
 if(/^(?:.*? )?(?:codigo|html5?|script|funcion|programa|plugin)\b.*\b(?:imagenes?|fotos?|ilustraciones?|logos?|dibujos?)\b/.test(q)&&!/\b(?:imagenes?|foto|ilustracion|logo|dibujo)\b.*\b(?:codigo|html|script|programa|plugin)\b/.test(q))return 'chat'
 // A page containing images still needs the web generator. Respect the order of the requested objects.
 const primary=q.match(/\b(?:pagina web|sitio web|landing(?: page)?|web para|web de|html5?|imagenes?|fotos?|logos?|iconos?|ilustraciones?|miniatura|cartel|portada|retrato|renders?|captura|diseno visual|mockup|dibujo|banner|poster|papel tapiz)\b/)
 if(primary&&/^(?:pagina web|sitio web|landing(?: page)?|web para|web de|html5?)$/.test(primary[0])&&!/\b(?:dibuja\w*|ilustra\w*|pinta\w*)\b/.test(q.slice(0,primary.index)))return 'chat'
 const start=q.replace(/^[¿¡\s]*/,'').replace(/^(?:(?:oye|ahora|ahorita|por favor|porfa|hola|veta(?:nimbo)?|please)[, ]+)+/,'').replace(/^(?:puedes|podrias|me puedes|me podrias|quiero que|necesito que|can you|could you)\s+/,'').replace(/^(?:pasame|ocupo|mandame|regalame|hasme|asme|armame) /,'dame ');
 if(/^(?:quiero|dame|muestrame|necesito) (?:una? )?(?:chibis?|lolis?|vtubers?|avatar vtuber|personaje (?:de )?anime)\b/.test(start))return 'image';
 if(/^(?:genera(?:me|r|rme)?|generes|crea(?:me|r|rme)?|crees|haz(?:me)?|hacer(?:me)?|disena(?:me|r|rme)?|disenes|muestrame|generate|create|make|design)\s+(?:(?:una?|unos|unas|dos|tres|an?|the|some)\s+)?(?:pito|silbato|claxon|raton|banco|chibis?|lolis?|vtubers?|mujer(?:es)?|hombres?|chic[ao]s?|persona(?:s)?|gat[ao]s?|perr[ao]s?|cachorros?|caballos?|dragone?s?|castillos?|robot(?:s)?|auto(?:s)?|coche(?:s)?|carros?|bosques?|playas?|casas?|paisaje(?:s)?|flores?|montana(?:s)?|personaje(?:s)?|avatar(?:es)?|guerrer[ao]s?|superheroe(?:s)?|[a-z]+ en (?:un |una )?estilo|woman|man|cat|dog|dragon|character|castle|car|girl|boy)\b/.test(start))return 'image';
 if(/^(dibuj(?:a|ame|es|ar|arme)|ilustr(?:a|ame|es|ar|arme)|pint(?:a|ame|es|ar|arme)|draw|paint|sketch|renderiza(?:me)?)\b/.test(start))return 'image';
 if(/^(?:genera(?:me|r|rme)?|generes|crea(?:me|r|rme)?|crees|haz(?:me)?|hagas|hacer(?:me)?|disena(?:me|r|rme)?|disenes|dame|quiero|necesito|muestrame|generate|create|make|design|render)\b[^.!?\n]{0,65}\b(imagen(?:es)?|foto(?:grafia)?s?|logo(?:tipo)?s?|ilustracion(?:es)?|dibujos?|retratos?|portadas?|renders?|iconos?|wallpapers?|fondos? de pantalla|poster|paisaje|pixel art|boceto|banner|miniatura|picture|image|photo|painting|artwork|illustration|portrait|thumbnail)\b/.test(start))return 'image';
 if(/^(?:(?:una?|la|el) )?(imagen|foto|ilustracion|dibujo|retrato|logo|portada|wallpaper) (de|para|con) /.test(start))return 'image';
 return 'chat'
}
function variation(q,chat=active){
 const prior=chat?.turns.at(-1)
 if(!prior?.image)return ''
 const clean=foldIntent(q)
 if(/\b(?:pagina|html|codigo|video|otra cosa|dime|cuanto|por que|como|que ves|explica\w*|modelo 3d|script|analiza\w*|juego|web)\b/.test(clean))return ''
 if(!/^(?:(?:ahora|pero|y|mejor) )*(?:haz(?:me)? otra|otra (?:igual|con|pero|vez)|cambia(?:le)? (?:el |la )?(?:color|fondo|ropa|forma|pose|iluminacion)|(?:ahora )?(?:con |sin |de noche|de dia|al atardecer|en |mas )|(?:hazl[ao]|ponle|quitale|agregale|vuelvel[ao]) |otra$|regenera)/.test(clean))return ''
 return prior.scenePrompt||imagePrompt(prior.ask)
}
function imageSettingsFor(q){
 const source=variation(q),prior=active?.turns.at(-1)
 const result=visualSettings(source+' '+q)
 if(!source)return result
 const changes=visualSettings(q)
 const edits=foldIntent(q)
 if(!style)result.style=/\b(?:anime|pixel art|acuarela|fotografia|foto|realista|render|ilustracion|dibujo|manga|estilo|3d|art|pintura)\b/.test(edits)?changes.style:prior.style||result.style
 if(!shape)result.shape=/\b(?:vertical|horizontal|cuadrad[oa]|panoramic[ao]|retrato|portrait|landscape|square)\b|\d+:\d+/.test(q.toLowerCase())?changes.shape:prior.shape||result.shape
 return result
}
const kind=()=>manual||(attachment?.kind==='image'&&editRequest($('ask').value)?'image':attachment||intentFor($('ask').value,active?.turns)?'chat':variation($('ask').value)?'image':detect($('ask').value));
function controls(){

 const k=kind(),canStop=!!abort;
 $('during').hidden=!sending||!$('ask').value.trim()
 $('patchNow').disabled=!canStop
 $('sendLater').disabled=!!room.next
 $('recover').hidden=!room.next
 $('recover').textContent=room.next?'Recuperar pendiente · '+room.next.draft.text.slice(0,65):''

 $('send').disabled=initial||(!canStop&&(sending||(!$('ask').value.trim()&&!attachment)));
 $('send').innerHTML=icon(canStop?'stop':'send');$('send').title=canStop?'Detener':'Enviar';$('send').ariaLabel=$('send').title;
 $('current').textContent=labels[model];$('engine').disabled=sending;$('attach').disabled=$('paper').disabled=sending;$('manage').disabled=sending;
 $('ask').placeholder=manual==='review'?'Pega tu código, arrastra un archivo o un diff…':manual==='image'?'Describe lo que quieres ver…':'Pregunta, imagina o escribe código…';
 $('hint').textContent='';
 $('context').replaceChildren();
 if(k!=='chat'||manual==='chat'){
  const tag=btn(k==='image'?(attachment?'Editar imagen':'Crear imagen'):k==='review'?'Revisar código':'Solo texto',()=>{manual=manual==='chat'?'':'chat';controls();$('ask').focus()},'tag',k==='image'?'image':k==='review'?'code':'chat');
  tag.insertAdjacentHTML('beforeend',icon('close'));tag.title='Cambiar la acción';$('context').append(tag)
  if(k==='image'){
   const settings=imageSettingsFor($('ask').value);
   const study=!variation($('ask').value)&&figureStudy(imagePrompt($('ask').value),settings.style);
   if(study)$('context').append(html('span','tag',study.label));
   $('context').append(btn(styles[settings.style]+' · '+shapes[settings.shape]+(settings.quick?' · Rápida':' · Original'),settingsDialog,'tag option','settings'))
  }
 }
 if(!manual&&!attachment&&!reference&&k==='chat'){
  const choice=intentFor($('ask').value,active?.turns),names={design:'Modelo 3D · Diseñar',mesh:'Modelo 3D · '+choice?.name,objects:'Estudio 3D',training:'Laboratorio de texto',menu:'Crear modelos',rhythm:'Juego de ritmo · HTML'};
  const work=!choice&&workFor($('ask').value,active?.turns)
  if(work){
   const chip=btn(workLabel[work],()=>{manual='chat';resize();$('ask').focus()},'tag intentChip','code')
   chip.title='Cambiar a solo texto';chip.insertAdjacentHTML('beforeend',icon('close'));$('context').append(chip)
  }
  if(choice?.view&&names[choice.view]){
   const label=btn(names[choice.view],()=>{manual='chat';resize();$('ask').focus()},'tag intentChip',choice.view==='rhythm'?'play':'cube');
   label.insertAdjacentHTML('beforeend',icon('close'));label.title='Responder solo con texto';$('context').append(label)
  }
 }
 if(reference){
  const ref=btn(reference.title,()=>{reference=null;controls()},'tag chatReference','chat');
  ref.insertAdjacentHTML('beforeend',icon('close'));ref.title='Quitar contexto de '+reference.title;$('context').append(ref)
 }
 draftPreview(attachment);
 if(attachment?.summary)$('ask').placeholder='Revisar mallas, materiales y animaciones del GLB…';
 if(attachment?.file)$('ask').placeholder=attachment.kind==='audio'?'Transcribir o preguntar sobre el audio…':attachment.kind==='image'?'¿Qué quieres saber de la imagen?':'Pregunta sobre fotogramas y audio…';
 $('context').hidden=!$('context').childElementCount
}
function resize(){$('ask').style.height='auto';$('ask').style.height=$('ask').scrollHeight+'px';controls()}
function reset(){reference=null;speed='';style='';shape='';manual='';attachment=null;$('ask').value='';resize()}
const fileExtensions={python:'py',py:'py',javascript:'js',js:'js',typescript:'ts',ts:'ts',jsx:'jsx',tsx:'tsx',sql:'sql',lua:'lua',luau:'luau',rust:'rs',go:'go',html:'html',xml:'xml',json:'json',css:'css',markdown:'md',yaml:'yaml',yml:'yaml',c:'c',cpp:'cpp','c++':'cpp',java:'java',kotlin:'kt',swift:'swift',csharp:'cs','c#':'cs',bash:'sh',shell:'sh',sh:'sh',php:'php',ruby:'rb',r:'r'};
function renderText(el,s){
 if(/^\s*\|.*\|\s*\n\s*\|[\s:|-]*---[\s:|-]*\|/.test(s)){
  const lines=s.trim().split(/\r?\n/)
  const cells=lines.map(line=>line.trim().slice(1,-1).split('|').map(s=>s.trim()))
  if(lines.length>=3&&lines.every(x=>/^\|.*\|$/.test(x.trim()))&&cells.every(c=>c.length===cells[0].length)&&cells[1].every(x=>/^:?-{3,}:?$/.test(x))){
   const holder=html('div','answerTable'),table=html('table')
   cells.forEach((row,i)=>{
    if(i===1)return
    const tr=html('tr')
    row.forEach((cell,j)=>{const td=html(i?'td':'th','',cell);if(cells[1][j].endsWith(':'))td.style.textAlign='right';tr.append(td)})
    table.append(tr)
   })
   holder.append(table);el.append(holder);return
  }
 }
 if(/^\s*(?:<!doctype\s+html\b|<html\b|<(?:main|section|div|canvas|button|style|form)\b)/i.test(s))return htmlArtifact(el,s);
 const bundle=previewBundle(s);
 if(/\]\(\s*data:[^\n]{0,95};base64,[A-Za-z0-9+/]{40,}/i.test(s)){
  el.append(html('p','error','La respuesta anterior contenía una descarga sin verificar. Vuelve a pedir el archivo para crearlo con las herramientas disponibles.'));return
 }
 s.split('\x60\x60\x60').forEach((piece,i)=>{
 if(i%2){
  const pre=html('pre'),code=piece.replace(/^[a-z0-9+#-]*\n/i,''),bar=html('div','codebar',piece.match(/^([a-z0-9+#-]+)\n/i)?.[1]||'Código');
  const lang=bar.textContent.toLowerCase(),ext=Object.hasOwn(fileExtensions,lang)?fileExtensions[lang]:'txt',buttons=html('div','row');
  if(/^html?$/.test(lang)||/^\s*(?:<!doctype html|<html\b)/i.test(code)){htmlArtifact(el,bundle||code);return}

  buttons.append(btn('Descargar',()=>saveFile('codigo'+(i===1?'':'-'+(i+1)/2)+'.'+ext,code),'','file'),btn('Copiar',async()=>{await navigator.clipboard.writeText(code);toast('Código copiado')},'','copy'));bar.append(buttons);pre.append(bar,html('code','',code));el.append(pre);return
 }
 piece.split(/(\*\*[^*\n]+\*\*|\x60[^\x60\n]+\x60)/g).forEach(x=>el.append(x.startsWith('**')?html('strong','',x.slice(2,-2)):x.startsWith('\x60')?html('code','',x.slice(1,-1)):document.createTextNode(x)))
 })
}
function showFeed(on){
 $('feed').hidden=!on;$('hero').hidden=$('shortcuts').hidden=on;document.body.classList.toggle('chatting',on)
}
function turn(t,selected){
 const a=html('div','turn'),who=html('div','row sender');who.innerHTML=logo;who.append('VetaNimbo',html('small','clip',[labels[t.model],t.mode==='review'?'Revisión':t.sculpt?'Modelo 3D':t.mode==='image'?'Imagen':''].filter(Boolean).join(' · ')));
 const question=html('div','question',t.ask);if(t.fileKind)fileInTurn(question,t,selected);if(t.referenceTitle)question.append(html('small','refSource','Contexto · '+t.referenceTitle));a.append(question,who);if(t.id)a.id=t.id;return a
}
function linkImage(a,src,ask,isPNG,width=512,height=512){
 const img=html('img','shot');img.alt=ask;img.width=width;img.height=height;img.style.aspectRatio=width+' / '+height;img.src=src;
 const expand=btn('',()=>zoomImage(src,ask,isPNG),'expand');expand.title='Ver en tamaño completo';expand.append(img);
 const link=html('a','','Descargar '+(isPNG?'PNG':'WebP'));link.href=src;link.download=isPNG?'VetaNimbo.png':'VetaNimbo.webp';img.onload=()=>{img.style.aspectRatio='auto';link.textContent='Descargar '+(isPNG?'PNG':'WebP')+' · '+img.naturalWidth+' × '+img.naturalHeight};a.append(expand,link)
}
function scroll(){const feed=$('feed');feed.scrollTop=feed.scrollHeight}
function display(c,latestPNG){
 clearFileViews($('turns'));active=c;room.chat=c;room.folder=folder;showFeed(!!c);navigation();$('turns').replaceChildren();
 for(const t of c?.turns||[]){
  const a=turn(t),tools=html('div','row tiny');
  if(t.answer){
   if(t.work)a.append(workReport(t))
   if(t.truncated&&!t.modelAction&&!t.fileKind&&requestedModel(t.ask)?.view==='design'){
    const old=html('details','oldAttempt')
    old.append(html('summary','','Ver respuesta anterior incompleta'),html('pre','',t.answer))
    a.append(html('p','answer','La respuesta se cortó antes de crear el modelo. Puedes volver a usar el mensaje para diseñarlo.'),old)
   }else{
    const ans=html('div','answer');renderText(ans,t.answer);a.append(ans)
   }
   if(t.music)musicControls(a,t.music)

   if(t.chooseReference)a.append(btn('Usar otro chat',referencePicker,'tag','chat'));
   if(t.modelAction==='design'&&t.design)designActions(a,t.design,c.id,t.id)
   else if(t.modelAction==='rhythm')gameActions(a);
   else if(t.modelAction){
    if(t.modelAction==='mesh'&&requestedModel(t.ask)?.view==='design')a.append(html('small','','Resultado anterior del catálogo. Vuelve a usar el pedido para generar un diseño nuevo.'))
    modelActions(a,t.modelAction,t.ask,t.meshName,t.meshTint,t.meshEdition)
   }
   if(t.method)a.append(html('small','',t.method));
   if(t.example)a.append(html('small','','Se consultó una corrección similar.'));
   const continueBtn=btn('Continuar',()=>{if(sending||$('ask').value.trim()||attachment)return toast('Deja el cuadro de mensaje vacío para continuar.');activate('chat','Retoma tu última respuesta desde donde te quedaste, sin repetir el inicio.');return send()},'','again');
   if(t===c.turns.at(-1))tools.append(continueBtn);
   tools.append(btn('Copiar',async()=>{await navigator.clipboard.writeText(t.answer);toast('Respuesta copiada')},'','copy'),btn('Corregir',()=>teach(t),'','edit'));
   if(t.truncated)a.append(html('small','','Se guardó el fragmento. Puedes continuar en el siguiente mensaje.'));
  }else if(t.image){
   let referenceBox=a
   if(t.sculpt&&local){
    const base='/escultura/'+t.id,stats=t.sculpt
    const view=html('iframe','')
    view.title='Modelo 3D interactivo'
    view.loading='lazy';view.src=base+'.html'
    view.style.cssText='display:block;border:0;border-radius:20px;width:100%;height:clamp(360px,55vh,590px)'
    const download=html('a','','Descargar GLB');download.href=base+'.glb';download.download='VetaNimbo.glb'
    const open=html('a','','Ampliar');open.href=base+'.html';open.target='_blank';open.rel='noopener'
    const links=html('div','sculptLinks');links.append(download,open)
    referenceBox=html('details','sculptReference')
    referenceBox.append(html('summary','','Ver imagen de referencia'))
    a.append(view,links,html('small','sculptSummary','Malla estática · '+stats.vertices.toLocaleString('es-MX')+' vértices · '+stats.components+(stats.components===1?' componente':' componentes')+' · '+(stats.texture?'textura UV '+stats.texture.size+' px'+(stats.texture.metal?' · material metálico':''):'color por vértice')+'. La espalda se infirió a partir de una vista.'),referenceBox)
   }else if(t.meshError)a.append(html('p','error',t.meshError+' Conservé la imagen de referencia.'))
   const preview=src=>linkImage(referenceBox,src,t.ask,t.image.endsWith('.png'),t.width,t.height);if(latestPNG&&t===c.turns.at(-1))preview('data:image/png;base64,'+latestPNG);else archive.imageURL(t.image).then(preview).catch(()=>referenceBox.append('Imagen local no disponible.'));
   if(t.quick&&!t.sculpt)tools.append(btn('Repetir en calidad original',()=>{
    if(sending||$('ask').value.trim()||attachment)return toast('Deja el cuadro de mensaje vacío para repetir.');
    style=t.style||'';shape=t.shape||'';speed='full';activate('image',t.ask)
   },'','again'));
   tools.append(btn('Comparar con mi pedido',()=>{
    if(sending||$('ask').value.trim()||attachment)return toast('Deja el cuadro de mensaje vacío para comparar.');
    activate('chat','Compara la imagen con mi pedido. ¿Qué se respetó y qué faltó?');
    return send(t)
   },'','image'));
   if(t.interpretation)tools.append(btn('Ver interpretación',()=>{
    const root=modal('Descripción de la imagen');root.append(html('small','','Tu mensaje'),html('p','',t.ask),html('small','','Texto que recibió el generador'),html('p','',t.interpretation))
   },'','info'))}
  else a.append(html('p','error',t.error||'Sin respuesta.'));
  if(t.research)referenceReport(a,t.research)
  for(const ref of t.sources||(t.source?[t.source]:[])){const aRef=html('a','wikiSource',ref.title);aRef.href=ref.url;aRef.target='_blank';aRef.rel='noreferrer noopener';a.append(aRef)}

  if(t.tools)tools.append(btn('Ver complementos',extensions,'','grid'))
  if(t.provider)a.append(html('small','muted',t.provider))
  tools.append(btn('Volver a usar',()=>{reset();if(t.sculpt||t.meshError){model=t.model;syncSelector();activate('',t.ask);return}style=t.style||'';shape=t.shape||'';activate(t.modelAction?'':t.mode||'chat',t.ask)},'','again'));a.append(tools);
  $('turns').append(a)
 }
 controls();requestAnimationFrame(scroll)
}
async function openChat(id){
 if(!id)return startRoom(null,folder);
 const known=rooms.find(r=>r.chat?.id===id);
 if(known?.job||known&&known.chat.rev===chats.find(c=>c.id===id)?.rev)return switchRoom(known);
 const tick=++loadId;closeModal();document.body.classList.remove('show');
 const c=await api('chat?id='+id);
 if(tick===loadId)startRoom(c,c.folder)
}
let engineInfo={};
const motor=()=>'';
function connected(ok){
 online=ok;$('statusText').textContent=local?(ok?'Motor local':'Conectar motor'):(ok?'Motor en la nube':'Herramientas locales');$('connection').classList.toggle('on',ok)
}
async function connection(){
 try{const r=await fetch(motor()+'/estado',{signal:AbortSignal.timeout(3500),cache:'no-store'});const state=await r.json();engineInfo=state;animeBackend=state.anime||'';connected(!!(state.cloud?state.text:state.local&&state.text&&state.images))}
 catch{engineInfo={};connected(false)}
}
function imagePrompt(s){
 const prompt=s.replace(/^\/(?:imagen|image)\s*/i,'').replace(/^[¿¡]?(?:(?:oye|porfa|hola|por favor|ahorita|ahora|quiero que|puedes|podr[ií]as)[, ]+)*(?:asme|hasme|[aá]rmame|ocupo|necesito|p[aá]same|m[aá]ndame|genera(?:me|r|rme)?|gen[eé]rame|generes|crea(?:me|r|rme)?|cr[eé]ame|haz(?:me)?|dame|dibuja|dib[uú]jame|generate|make|create|draw)\s+(?:(?:una?|an?|la|el|the)\s+)?(?:(?:imagen|image|picture)\s+(?:de|con|of)\s+)?/i,'').trim();
 return prompt||s
}
async function streamRequest(input,signal,draw){
 const media=input instanceof FormData;
 if(!media)input={...input,requestId:crypto.randomUUID(),lookup:input.lookup!==false&&readPref('lookup','1')==='1',allowBackup:readPref('backup','0')==='1'}

 const r=media?await fetch(motor()+'/inspect',{method:'POST',headers:{'X-VetaNimbo':'1'},body:input,signal}):await fetch(motor()+'/infer',{method:'POST',headers:{'Content-Type':'application/json','X-VetaNimbo':'1'},body:JSON.stringify(input),signal});
 if(!r.ok)throw Error((await r.json()).error||'El motor está desconectado.');
 connected(true);
 const reader=r.body.pipeThrough(new TextDecoderStream()).getReader();
 let buf='',done=false;
 while(true){
  const v=await reader.read();if(v.done)break;
  buf+=v.value;const lines=buf.split('\n');buf=lines.pop();
  for(const line of lines){
   if(!line)continue;const frame=JSON.parse(line);
   if(frame.error)throw Error(frame.error);
   if(frame.encoded)frame.png=await cloudPNG(frame.encoded)
   draw(frame);if(frame.end||frame.png)done=true
  }
 }
 if(!done)throw Error('Se interrumpió la conexión con el motor.')
}
function useSculpt(action,raw,profile){
 return local&&engineInfo.sculpt&&profile==='pro'&&action.family==='object'&&!action.edit&&raw.length<1300&&
 !/\b(?:rig|animar|animaci[oó]n|esqueleto|huesos|articulad\w*|param[eé]tric\w*|low[ -]?poly|v[eé]rtices|pol[ií]gonos|medidas|piezas separadas|plano t[eé]cnico)\b/i.test(raw)&&
 (vetaScore('volumen',raw)>.65||/\b(?:figura|personaje|criatura|estatuilla|escultura|miniatura|de colecci[oó]n|hornet|hollow knight)\b/i.test(raw))
}
async function send(compare,scheduled){
 if(!scheduled&&abort){abort.abort();return}
 if(!scheduled&&sending||initial)return
 const origin=scheduled?.origin||room,c=origin===room?active:origin.chat
 if(origin.job)return
 const original=scheduled?.draft||captureDraft(),{attachment,manual,reference}=original
 const typed=original.text.trim()
 const type=scheduled?.type||(scheduled?(manual||(attachment?.kind==='image'&&editRequest(typed)?'image':attachment||intentFor(typed,c?.turns)?'chat':variation(typed,c)?'image':detect(typed))):kind())
 const image=type==='image',edit=image&&attachment?.kind==='image'
 if(!typed&&!attachment)return
 if(image&&!edit&&!scheduled&&clarifyImage(typed))return
 const settings=image?(scheduled?{...visualSettings(typed),style:original.style||visualSettings(typed).style,shape:original.shape||visualSettings(typed).shape,quick:original.speed==='quick'}:imageSettingsFor(typed)):{}
 if(image&&attachment&&!edit)throw Error('Quita el archivo de texto para generar una imagen.')
  const inventory=attachment?.summary&&wantsInventory(typed)&&!reference;
 const music=!attachment&&!manual&&!reference&&type==='chat'?musicIntent(typed):null

 const action=music|| (inventory?{answer:attachment.text}:!attachment&&!manual&&!reference&&type==='chat'?intentFor(typed,c?.turns):null);
 const work=action?.view==='design'?'design':!action&&!manual&&type==='chat'&&!attachment&&!compare&&!reference?workFor(typed,c?.turns):''
 const previous=compare?.image?generatedRef(compare):!attachment&&!action&&!manual&&type==='chat'&&c?referencedFile(typed,c.turns):null;
 const fileKind=edit?undefined:attachment?.kind||previous?.kind;
 if(fileKind&&typed.length>4500)throw Error('La pregunta sobre el adjunto admite hasta 4,500 caracteres.');
 const ask=inventory?(typed||'Revisa la estructura de este modelo 3D.')+'\n📎 '+attachment.name:edit?typed:previous?typed:fileKind?(typed||defaults[fileKind])+'\n📎 '+attachment.name:(typed||(type==='review'?'Revisa este código.':'Analiza este archivo.'))+(attachment?'\n\nArchivo '+attachment.name+'\n'+attachment.text:'');
 if(ask.length>(image?1400:16000))throw Error(image?'Acorta la descripción a 1,400 caracteres.':'Divide el mensaje en fragmentos de hasta 16,000 caracteres.');
 if(!local&&!cloudOK){
  confirmStep('Antes de empezar','Los chats y archivos guardados se quedan en este navegador. Para responder, Cloudflare recibe el mensaje y el contexto necesario, incluidos los archivos que envíes al motor. Las búsquedas de referencias usan términos breves en Wikipedia, Openverse o Sketchfab. Puedes desactivarlas en Conexión. Evita compartir información sensible.','Continuar',async()=>{cloudOK=true;pref('privacy2','1');await send(compare)});return
 }
 const oldFile=attachment,profileId=origin===room?model:origin.model,level=origin===room?effort:origin.effort
 const imageSource=image&&!edit?variation(ask,c):''
 const linked=reference
 const lookup=readPref('lookup','1')==='1'
 const data={kind:type,ask,music:music?.music,folder:origin===room?folder:origin.folder,model:profileId,effort:level,referenceId:linked?.id,referenceTitle:linked?.title,fileKind,fileRef:previous?.id,modelAction:action?.view,meshName:action?.name,meshTint:action?.tint,meshEdition:action?.edition,...settings,id:c?.id,rev:c?.rev,engine:engineInfo,lookup,tools:catalog.map(t=>t.title)}
 const controller=new AbortController()
 if(origin===room){
  closeSelector();sending=true;loadId++;abort=controller
  if(!scheduled){reset();origin.draft=null}
  showFeed(true)
  for(const old of $('turns').querySelectorAll('[data-unsaved]'))if(!old.querySelector('a')&&!old.querySelector('.answer')?.textContent)old.remove()
 }
 const a=turn({...data,mode:type},oldFile),wait=html('div','wait thinking');
 const progress=image?pendingImage(a,profileId,settings.shape,settings.quick,settings.style):null;
 const job={controller,node:a,title:ask,waiting:false,draft:original,type,compare};
 const stage=image?()=>{}:activityView(wait);
 const firstStage=work==='design'?'Identificando la forma, las piezas y los materiales…':work?'Preparando el encargo…':action?.view==='mesh'?'Preparando la malla 3D…':action?.view==='rhythm'?'Preparando el juego…':compare?.image?'Abriendo la imagen…':previous?'Recuperando el adjunto…':fileKind?'Leyendo el archivo…':linked?'Consultando el chat seleccionado…':type==='review'?'Revisando el código…':oldFile?'Leyendo el texto adjunto…':'Pensando…';
 let writing=false,writingCode=false;
 origin.notice=null;origin.job=job;origin.model=profileId;origin.effort=level;
 navigation();
 if(!image){
  wait.setAttribute('role','status');wait.setAttribute('aria-live','polite');
  stage(firstStage);a.append(wait)
 }
 if(room===origin){$('turns').append(a);controls();scroll();if(!onMobile())$('ask').focus()}
 let ticket,answer='',png,truncated=false,interpretation,transcript;
 try{
  const input=action?{}:await post({...data,action:'prepare'});
  controller.signal.throwIfAborted()
  if(linked||oldFile&&!fileKind)stage(type==='review'?'Revisando el código…':'Analizando el contexto…');
  const request={kind:type,work,lookup:lookup&&!linked&&(!oldFile||edit),attached:!!(oldFile||fileKind||linked),autoTest:!!work&&local&&!fileKind&&!oldFile&&!linked,model:profileId,effort:level,...settings,prompt:image?(imageSource?imageSource.slice(0,1698-ask.length)+', '+ask:imagePrompt(ask)):undefined,messages:input.messages};
  if(image)data.scenePrompt=request.prompt
  const draw=frame=>{
   if(frame.source)data.source=frame.source
   if(frame.sources)data.sources=frame.sources
   if(frame.research)data.research=frame.research
   if(frame.provider)data.provider=frame.provider
   if(frame.sculptToken)data.sculptToken=frame.sculptToken
   if(frame.meshError)data.meshError=frame.meshError
   if(frame.interpretation)interpretation=frame.interpretation;
   if(typeof frame.waiting==='boolean'){
    job.waiting=frame.waiting;const label=frame.waiting?'Esperando el motor local…':firstStage;
    if(image)progress.waiting(frame.waiting);else stage(label);
    drawRooms()
   }
   if(frame.status)stage(frame.status)
   if(frame.report)data.work=frame.report
   if(frame.written){
    let counter=wait.querySelector('.workCounter')
    if(!counter){counter=html('small','workCounter');wait.append(counter)}
    counter.textContent=' · '+frame.written.toLocaleString('es-MX')+' caracteres'
   }
   if(frame.design)data.design=frame.design
   if(frame.transcript)transcript=frame.transcript;
   if(frame.truncated)truncated=true;
   if(frame.png)png=frame.png;
   if(progress)progress.update(frame);
   if(frame.text||frame.delta){
    answer=frame.text||answer+frame.delta;
    if(!fileKind&&/(?:\]\(\s*|^\s*)data:[^\n]{0,95};base64,[A-Za-z0-9+/]{20,}/im.test(answer.slice(-440))){
     answer='El texto generado no contiene un archivo válido. Para descargar una malla GLB, abre Crear modelos y elige Estudio 3D.';
     throw Error('Se detuvo un enlace de archivo inválido.')
    }
    if(frame.report)return
    if(!writing){writing=true;
     if(type==='review')stage('Redactando la revisión…');
     else if(compare?.image)stage('Resumiendo las diferencias…');
     else if(fileKind||linked||oldFile||answer.length>150)stage('Redactando la respuesta…')
    }
    if(!writingCode&&answer.includes('\x60\x60\x60')){writingCode=true;stage('Escribiendo el código…')}
    if(!writingCode&&answer.length>=140&&type==='chat'&&!fileKind)stage('Redactando la respuesta…')
   }
  };
  if(edit){
   const effect=photoEffect(typed)
   if(effect){png=await paintPNG(oldFile.file,effect);data.provider='Edición en el navegador';interpretation=typed}
   else if(local){
    const ref=await api('reference',{prompt:typed,lookup})
    throw Error(ref.error||'Este cambio necesita el editor generativo de la versión web. Aquí puedes girar, reflejar, ajustar brillo y contraste o aplicar filtros.')
   }else{
    request.edit=true;request.input=await paintPNG(oldFile.file,'',511)
    await streamRequest(request,controller.signal,draw)
   }
  }




  else if(input.direct)answer=input.direct;
  else if(work==='design'&&useSculpt(action,typed,profileId)){
   stage('Creando una referencia con fondo limpio…')
   Object.assign(data,{kind:'image',style:'game',shape:'square',concept:true,modelAction:undefined})
   await streamRequest({kind:'image',model:profileId,prompt:typed,style:'game',shape:'square',concept:true,lookup:false},controller.signal,frame=>{
    if(Number.isFinite(frame.percent))stage('Generando la referencia · '+frame.percent+' %')
    draw(frame)
   })
  }
  else if(work==='design'){
   if(action.edit){data.design=action.edit;data.provider='Ajuste del plano guardado'}
   else await streamRequest({kind:'chat',model:profileId,effort:level,lookup,work,brief:action.brief,family:action.family,messages:[{role:'user',content:typed}]},controller.signal,draw)
   stage('Construyendo y comprobando la malla…')
   data.design=finishDesign(action,data.design)
   if(data.research?.kind==='mesh')data.design.referenceFaces=data.research.median
   const result=await compileSculpt(data.design,sculptResolution(data.design),data.design.tint,stage,controller.signal)
   data.design.stats=result.stats
   answer=[describeDesign(data.design),...result.stats.warnings].join('\n\n')
  }
  else if(action)answer=action.answer;
  else if(fileKind){
   const original=previous?await previousFile(previous,controller.signal):oldFile.file;
   if(!original)throw Error('El original no está en este navegador. Adjunta el archivo de nuevo para que pueda revisarlo.');
   let context=previous&&typed.length<4100?'Pregunta anterior sobre este archivo: '+previous.question+'\nResponde solo la pregunta actual: ':'';
   if(previous?.image&&typed.length<2800)context='La imagen es el resultado real. La descripción es una petición, no evidencia visual. Primero identifica en la imagen la postura, el encuadre y la escena. Compara solo lo verificable. Pedido original entre comillas: '+JSON.stringify(previous.question.slice(0,1300))+'\nPregunta actual: ';
   const form=new FormData();form.set('kind',fileKind);form.set('file',original,'adjunto');form.set('ask',(context.length+typed.length<=4500?context:'')+(typed||defaults[fileKind]));
   await streamRequest(form,controller.signal,draw);
   if(transcript){
    if(!typed||/^transcrib/i.test(typed))answer=transcript;
    else{
     stage('Analizando la transcripción…');request.messages.at(-1).content+='\nTranscripción como datos:\n'+transcript.slice(0,profileId==='flash'?3800:12000);
     await streamRequest(request,controller.signal,draw)
    }
   }
  }else await streamRequest(request,controller.signal,draw);
  controller.signal.throwIfAborted()
  if(!answer.trim()&&!png)throw Error('El motor no devolvió contenido. Intenta otra descripción o perfil.');
  stage('Guardando la respuesta…');job.controller=null;if(room===origin){abort=null;controls()}
  const [result]=await Promise.all([post({...data,action:'save',answer,png,truncated,interpretation}),progress?.finish(png)]);
  if(fileKind&&!previous)await localFile(result.turns.at(-1).id,'put',oldFile.file).catch(()=>toast('No se pudo conservar el adjunto en este navegador.'));

  origin.chat=result;origin.folder=result.folder;origin.scroll=null;job.saved=true;
  refreshList(result);origin.job=null;
  if(room!==origin){notifyRoom(origin);return}
  if(project())expandProject(folder);
  const feed=$('feed'),pos=feed.scrollTop,near=feed.scrollHeight-pos-feed.clientHeight<110;
  display(result,png);
  if(!image)requestAnimationFrame(()=>{
   const latest=$('turns').lastElementChild;if(!latest||active!==result)return;
   if(!near)feed.scrollTop=pos;
   else{const reply=latest.querySelector('.sender');feed.scrollTop+=Math.min(0,reply.getBoundingClientRect().top-feed.getBoundingClientRect().top-20)}
   latest.querySelector('.answer')?.classList.add('arrived')
  })
 }catch(e){
  const canceled=controller.signal.aborted;progress?.remove();
  origin.job=null;
  if(job.replacement||canceled&&!answer&&!png){if(room===origin)display(c)}
  else{
   wait.hidden=true;
   if(answer){const partial=html('div','answer');renderText(partial,answer);a.append(partial)}
   if(png)linkImage(a,'data:image/png;base64,'+png,ask,true);
   const detail=canceled?'Generación detenida.':e instanceof TypeError?(local?'No se pudo conectar. Comprueba el motor.':'No se pudo conectar al servidor.'):msg(e);
   a.append(html('p','error',detail));
   if(answer)a.append(btn('Descargar texto',()=>saveFile('respuesta.txt',answer),'','book'));
   if(e instanceof TypeError){connected(false);a.append(btn('Ver conexión',network,'','settings'))}
   if(answer||png)a.append(html('small','','Este resultado no se guardó en el historial.'));
   a.dataset.unsaved='1';origin.notice=a;if(room===origin)scroll()
  }
  if(!job.replacement){
   if(!origin.draft?.text?.trim()&&!origin.draft?.attachment)origin.draft=original
   else if(!origin.next)origin.next={origin,draft:original,type,compare}
   notifyRoom(origin)
  }
 }finally{
  origin.job=null;
  if(room===origin){
   abort=null;sending=false;restoreDraft(origin);if(!onMobile())$('ask').focus()
  }
  navigation()
  const next=job.replacement||(job.saved&&origin.next)
  if(next){
   if(origin.next===next)origin.next=null
   try{await send(next.compare,next)}catch(e){
    origin.next=next;if(room===origin){controls();toast(msg(e))}else notifyRoom(origin)
   }
  }
 }
}
$('patchNow').onclick=()=>changeJob(true)
$('sendLater').onclick=()=>changeJob(false)
$('recover').onclick=recoverNext
$('ask').oninput=()=>{room.draft=captureDraft();resize()};$('ask').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!onMobile()){e.preventDefault();if(sending)changeJob(true);else run(send)()}};
$('send').onclick=run(send);$('new').onclick=$('mini').onclick=run(()=>selectFolder(space().id));
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();run(()=>selectFolder(space().id))()}});
for(const [label,i,fn,color] of [
 ['Crear imagen','image',()=>activate('image'),'#ceabff'],
 ['Revisar código','code',()=>activate('review'),'#83c2ff'],
 ['Estudio 3D','cube',()=>meshHome(),'#8edbc5'],
 ['Complementos','grid',extensions,'#c6c5d2']]){
 const b=btn(label,fn,'',i);b.style.setProperty('--t',color);$('shortcuts').append(b)
}
async function start(){
 try{
  const result=await api('start');if(sending)return;
  const params=new URLSearchParams(location.search)
  const selectedChat=initial&&params.get('chat'),openMesh=initial&&params.get('modelo'),blueprint=initial&&params.get('plano');
  ({profile,chats,tree,local}=result);if(initial&&project())expandProject(folder);if(initial)room.folder=folder;initial=false;navigation();controls();
  connection();
  if(selectedChat&&chats.some(c=>c.id===selectedChat)){await openChat(selectedChat);return}
  if(blueprint&&/^[a-f0-9-]{36}\.[a-f0-9-]{36}$/i.test(blueprint)){
   const [chat,id]=blueprint.split('.')
   try{
    await openChat(chat)
    const t=active?.turns.find(item=>item.id===id)
    if(!t?.design||!validDesign(t.design))throw Error()
    meshHome('Concepto',t.design.tint,'',t.design)
   }catch{toast('Este plano no está disponible en este navegador.')}
  }
  if(openMesh){
   const name=objects3D.find(item=>foldIntent(item)===foldIntent(openMesh))
   if(name)meshHome(name,catalogModel('hazme un '+name+' 3D').tint)
   if(foldIntent(openMesh)==='hornet')meshHome('Concepto','#da3544','',{name:'Hornet · Silksong',character:'hornet',family:'object',tint:'#da3544',brief:'Hornet en pose de combate'})
  }
 }catch(e){$('list').replaceChildren(btn('Volver a conectar',start,'nav','again'));toast(msg(e))}
}
start();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!sending&&!$('modal').open)run(async()=>{
 const old=active;await start();if(old&&old===active&&!sending&&chats.find(x=>x.id===old.id)?.rev!==old.rev){const c=chats.some(x=>x.id===old.id)?await api('chat?id='+old.id):null;if(old!==active||sending)return;if(c)folder=c.folder;display(c)}
})()});
let lastBoxWidth=0;
new ResizeObserver(entries=>{
 const width=Math.round(entries[0].contentRect.width);
 if(width>0&&width!==lastBoxWidth){lastBoxWidth=width;requestAnimationFrame(resize)}
}).observe($('composerBox'));

function referenceReport(parent,r){
 if(!Array.isArray(r.rows))return
 if(r.kind==='studio'){
  parent.append(html('small','muted','Estudio de figura adulta · guía de pose y estilo sin búsqueda externa'))
  return
 }
 const three=r.kind==='mesh',source=three?'Sketchfab':'Openverse'
 if(!r.rows.length){
  parent.append(html('small','muted',source+' · Sin coincidencias verificables. Se usó tu descripción.'))
  return
 }
 const details=html('details','workReport refReport')
 const looks=r.rows.filter(v=>v?.look).length
 details.append(html('summary','',source+' · '+r.rows.length+' fichas'+(looks?' · '+looks+' miniaturas analizadas':'')))
 if(three)details.append(html('p','',r.median?'Mediana de referencia · '+Number(r.median).toLocaleString('es-MX')+' caras. El conteo orienta el detalle de objetos y vehículos. No se descargaron sus mallas.':'Se consultaron los datos públicos de los modelos.'))
 if(Array.isArray(r.tags)&&r.tags.length)details.append(html('small','', 'Etiquetas frecuentes · '+r.tags.join(', ')))
 for(const v of r.rows){
  if(!v||!(three?/^[a-f0-9]{32}$/:/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/).test(v.id))continue
  const item=html('div','refItem'),a=html('a','',String(v.title)+(v.author?' · '+v.author:''))
  a.rel='noopener noreferrer';a.target='_blank'
  a.href=(three?'https://sketchfab.com/models/':'https://openverse.org/image/')+v.id+(three?'':'/')
  item.append(a)
  const line=html('small','',three?Number(v.faces).toLocaleString('es-MX')+' caras · '+Number(v.vertices).toLocaleString('es-MX')+' vértices':String(v.license).toUpperCase())
  if(Array.isArray(v.look?.colors)){
   line.append(document.createTextNode(' · Luz '+v.look.light+'/255 '))
   for(const c of v.look.colors.slice(0,4)){
    if(!/^#[0-9a-f]{6}$/.test(c))continue
    const chip=html('span','refSwatch')
    chip.title=c;chip.style.backgroundColor=c;line.append(chip)
   }
  }
  item.append(line);details.append(item)
 }
 parent.append(details)
}
