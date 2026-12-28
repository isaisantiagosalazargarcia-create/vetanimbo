// Intent and visual defaults operate on the original description before translation.
const styles={photo:'Foto',art:'Ilustración',anime:'Anime',watercolor:'Acuarela',game:'Arte de juego',pixel:'Pixel art',custom:'Estilo pedido'};
const shapes={square:'Cuadrado',landscape:'Horizontal',portrait:'Vertical'};
let style='',shape='',animeBackend='';
function visualSettings(raw){
 const q=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const people=/\b(mujer(?:es)?|hombres?|chic[ao]s?|personas?|modelos?|retrato|rostro|cara|woman|women|man|men|girl|guy|lady|person|portrait|headshot)\b/.test(q);
 const drawing=/\b(dibuj\w*|pint\w*|ilustr\w*|caricatur\w*|cartoon|comic|boceto|draw\w*|paint\w*|sketch|vector\w*)\b/.test(q);
 const custom=/\b(estilo|style|oleo|gouache|collage|arcilla|plastilina|origami|carboncillo|lapiz|linograbado|poster|cartel|grabado|tinta|pastel|sticker|logo\w*|tipografia)\b/.test(q);
 const photo=/\b(foto\w*|realista\w*|hiperreal\w*|cinematica|photograph\w*|photo\w*|realistic)\b/.test(q);
 const autoStyle=/\b(pixel ?art|16 bits?|8 bits?)\b/.test(q)?'pixel':
 /\b(anime|manga|hentai|cel shading|chibis?|kawaii|lolis?|vtubers?|nekomimi|kemonomimi|moe|shojo|shoujo)\b/.test(q)&&!/\b(?:foto(?:grafia)? real|fotorrealista|live action|estilo fotografico)\b/.test(q)?'anime':
 /\b(acuarela|watercolou?r)\b/.test(q)?'watercolor':
 /\b(3d|render\w*|videojuego\w*|video game|game art|loot|rpg|roblox|isometric\w*)\b/.test(q)?'game':
 photo?'photo':custom?'custom':drawing||/\bhornet\b/.test(q)&&!/\b(honda|f-?18|avion|avispa|abeja|dodge|moto)\b/.test(q)?'art':'photo';
 const explicit=Array.from(q.matchAll(/\b(cuadrad[ao]|horizontal|vertical|square|landscape|portrait|1:1|16:9|9:16|4:3|3:4)\b/g)).at(-1)?.[1]
 const autoShape=explicit?(/^(?:landscape|horizontal|16:9|4:3)$/.test(explicit)?'landscape':/^(?:vertical|portrait|9:16|3:4)$/.test(explicit)?'portrait':'square'):/\b(cuadrad[ao]|square|1:1|icono|logo|avatar)\b/.test(q)?'square':
 /\b(horizontal|landscape|panoram\w*|fondo de pantalla|wallpaper|banner|miniatura|16:9|4:3|widescreen)\b/.test(q)?'landscape':
 /\b(vertical|portrait|9:16|3:4|movil|telefono|celular)\b/.test(q)?'portrait':
 /\b(acostad[oa]s?|recostad[oa]s?|tumbad[oa]s?|tendid[oa]s?|lying (?:down|on)|reclining)\b/.test(q)&&!/\b(primer plano|close.up|rostro|retrato)\b/.test(q)?'landscape':
 /\b(cuerpo (?:completo|entero)|full body)\b/.test(q)?'portrait':
 people?'portrait':typeof vetaScore==='function'&&vetaScore('horizonte',q)>.65?'landscape':/\b(paisaje|valle|oceano|mar|costa|playa|montanas|bosque|ciudad|skyline|beach|mountains|forest|cityscape)\b/.test(q)?'landscape':'square';
 const quick=typeof speed!=='undefined'&&speed==='quick';
 return {style:style||autoStyle,shape:shape||autoShape,people,quick}
}
function settingsDialog(){
 const root=modal('Ajustes de imagen');
 const auto=imageSettingsFor($('ask').value);
 const timing=html('div','pills');
 for(const [name,key,quick] of [['Rápida','quick',true],['Calidad original','full',false]]){
  const el=btn(name,()=>{speed=key;controls();settingsDialog()},auto.quick===quick?'selected':'');el.setAttribute('aria-pressed',String(auto.quick===quick));timing.append(el)
 }
 root.append(html('p','','Generación'),timing,html('small','',auto.quick?'Menor resolución para probar la composición.':'Conserva la resolución y los pasos del perfil seleccionado.'));
 if(local&&auto.style==='anime')root.append(html('p','',animeBackend==='anima'?'Anima Turbo · Uso local personal, sin fines comerciales.':'Anime 2D · Ilustración local con DreamShaper XL Turbo.'));
 for(const [label,values,key,value] of [['Estilo',styles,'style',style],['Formato',shapes,'shape',shape]]){
  const row=html('div','pills');
  for(const [id,name] of Object.entries({'':'Automático',...values})){
   if(id==='custom'&&auto.style!=='custom')continue;
   const b=btn(name,()=>{if(key==='style')style=id;else shape=id;controls();settingsDialog()},value===id?'selected':'');b.setAttribute('aria-pressed',String(value===id));row.append(b)
  }
  root.append(html('p','',label),row)
 }
 root.append(actions(btn('Listo',()=>{closeModal();$('ask').focus()},'solid')))
}
function zoomImage(src,ask,isPNG){
 const root=modal('Vista completa');$('modal').classList.add('lightbox');
 const img=html('img','full');img.alt=ask;img.src=src;img.onclick=()=>img.classList.toggle('native');
 const area=html('div','frame');area.append(img);
 const link=html('a','','Descargar original');link.href=src;link.download=isPNG?'VetaNimbo.png':'VetaNimbo.webp';
 const details=html('span','muted');img.onload=()=>{details.textContent=img.naturalWidth+' × '+img.naturalHeight};
 root.append(area,actions(details,link))
}
$('modal').addEventListener('close',()=>$('modal').classList.remove('lightbox'));
// The frame reserves exactly the same footprint as the completed image.
function pendingImage(parent,profile,orientation,quick,technique){
 const [sq,short,long]=technique==='anime'?(quick?[704,608,800]:({flash:[832,704,928],plus:[896,768,1024],pro:[1024,896,1152]})[profile]):quick?(profile==='flash'?[512,448,576]:[640,512,704]):({flash:[768,640,832],plus:[896,768,1024],pro:[1024,896,1152]})[profile];
 const frame=html('div','develop'),preview=html('img','preview'),glow=html('div','glow'),ring=html('div','dial'),value=html('span','','0%');
 const caption=html('small','imageStep','Preparando la imagen…');caption.setAttribute('role','status');
 const size=(w,h)=>{frame.style.aspectRatio=w+' / '+h;frame.style.width='min(100%, '+w+'px, '+(58*w/h)+'dvh)'};
 if(orientation==='portrait')size(short,long);else if(orientation==='landscape')size(long,short);else size(sq,sq);
 preview.alt='';preview.onload=()=>frame.classList.add('revealing');
 frame.setAttribute('role','progressbar');frame.setAttribute('aria-label','Avance estimado de la imagen');frame.setAttribute('aria-valuemin','0');frame.setAttribute('aria-valuemax','100');frame.setAttribute('aria-valuenow','0');
 ring.innerHTML='<svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="40"/><circle class="fill" cx="44" cy="44" r="40" pathLength="100"/></svg>';
 ring.append(value);frame.append(glow,preview,ring,caption);parent.append(frame);
 let last=0;
 function advance(n){
  n=Math.round(n);if(n<=last)return;last=n;
  caption.textContent=n===100?'Imagen lista':n>=63?'Revelando la imagen…':n>=12?'Dibujando…':n>=5?'Preparando el lienzo…':'Interpretando tu descripción…';
  ring.querySelector('.fill').style.strokeDashoffset=String(100-n);
  frame.setAttribute('aria-valuenow',n);value.textContent=n+'%'
 }
 return {
  waiting(on){caption.textContent=on?'Esperando el motor local…':'Preparando la imagen…';value.textContent=on?'En espera':last+'%';ring.classList.toggle('waiting',on)},
  update(event){
   if(event.width&&event.height)size(event.width,event.height);
   if(Number.isFinite(event.percent))advance(Math.min(99,event.percent));
   if(event.status){caption.textContent=event.status;if(!local){value.textContent='···';ring.classList.add('waiting');frame.removeAttribute('aria-valuenow')}}
   if(event.preview)preview.src='data:image/png;base64,'+event.preview;
  },
  async finish(png){
   const photo=html('img','reveal');photo.alt='';photo.src='data:image/png;base64,'+png;
   await photo.decode().catch(()=>{});frame.insertBefore(photo,ring);advance(100);frame.classList.add('ready');
   await new Promise(resolve=>setTimeout(resolve,420))
  },
  remove(){frame.remove()}
 }
}
function clarifyImage(raw){
 const desc=imagePrompt(raw).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 let choices=[],word='';
 if(/\bpitos?\b/.test(desc)&&!/\b(silbato|arbitro|deportivo|claxon|bocina|trafico|tren|coche|automovil|carro|flauta|instrumento|ave|pajaro)\b/.test(desc)){
  word='pito';choices=['silbato deportivo','claxon de automóvil','flauta pequeña']
 }else if(/^(?:un |el )?raton[.!?]*$/.test(desc)){word='ratón';choices=['ratón de campo','ratón de computadora']}
 else if(/^(?:un |el )?banco[.!?]*$/.test(desc)){word='banco';choices=['banco para sentarse','edificio de un banco','banco de peces']}
 if(!word)return false;
 const root=modal('¿Qué quieres representar?');
 root.append(html('p','','«'+word+'» puede tener varios significados. Elige uno o aclara la descripción antes de generar.'));
 for(const choice of choices){
  root.append(btn(choice.charAt(0).toUpperCase()+choice.slice(1),()=>{
   closeModal();$('ask').value=raw.replace(new RegExp('\\b'+(word==='ratón'?'rat[oó]n':word)+'s?\\b','i'),choice).replace(/\bun flauta/gi,'una flauta');manual='image';resize();$('ask').focus()
  },'nav','image'))
 }
 root.append(actions(btn('Editar descripción',()=>{closeModal();$('ask').focus()},'solid')))
 return true
}
