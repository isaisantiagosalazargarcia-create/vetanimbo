let lastCategory='Todos',lastQuery='';
const catalog=[];
function addTool(group,title,desc,iconName,open){catalog.push({group,title,desc,iconName,open})}
function favorites(){try{return new Set(JSON.parse(readPref('pinnedTools','[]')))}catch{return new Set()}}
function extensions(){
 const root=modal('Complementos');$('modal').classList.add('catalog');$('modal').scrollTop=0;
 const filter=html('input'),tabs=html('div','filters'),grid=html('div','toolsGrid'),count=html('span','muted');
 filter.type='search';filter.placeholder='Buscar entre '+catalog.length+' complementos';filter.value=lastQuery;filter.ariaLabel='Buscar complementos';
 const pinned=favorites(),groups=['Todos','Favoritos',...new Set(catalog.map(t=>t.group))];
 root.append(filter,tabs,grid);
 function render(){
  const normalized=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  grid.replaceChildren();lastQuery=filter.value;
  tabs.replaceChildren(...groups.map(g=>btn(g,()=>{lastCategory=g;render()},g===lastCategory?'selected':'')));
  const list=catalog.filter(t=>(lastCategory==='Todos'||(lastCategory==='Favoritos'?pinned.has(t.title):t.group===lastCategory))&&normalized(t.title+' '+t.group+' '+t.desc).includes(normalized(filter.value.trim()))).sort((a,b)=>Number(pinned.has(b.title))-Number(pinned.has(a.title)));
  for(const t of list){
   const card=html('div','tile'),main=btn('',t.open,'tileOpen'),mark=html('span','toolIcon');
   mark.innerHTML=icon(t.iconName);card.dataset.group=t.group;main.append(mark,html('strong','',t.title),html('small','',t.desc));
   const pin=btn('',()=>{if(pinned.has(t.title))pinned.delete(t.title);else pinned.add(t.title);pref('pinnedTools',JSON.stringify([...pinned]));quickTools();render()},'pin'+(pinned.has(t.title)?' marked':''),'star');
   pin.title=pinned.has(t.title)?'Quitar de favoritos':'Añadir a favoritos';pin.ariaLabel=pin.title+' · '+t.title;pin.setAttribute('aria-pressed',String(pinned.has(t.title)));card.append(main,pin);grid.append(card)
  }
  if(!list.length)grid.append(html('p','',lastCategory==='Favoritos'&&!pinned.size?'Marca la estrella en las herramientas que uses más.':'Sin resultados. Prueba otra búsqueda o categoría.'))
 }
 filter.oninput=render;render();if(!onMobile())filter.focus()
}
function toolPanel(name){
 const root=modal(name);$('modal').classList.add('tool');$('modal').scrollTop=0;
 root.append(btn('Todos los complementos',()=>{lastCategory='Todos';lastQuery='';extensions()},'backTools','grid'));
 return root
}
function addDraft(text){
 if(!text.trim())throw Error('No hay contenido que insertar.');
 if(text.length>16000)throw Error('Usa la descarga para este resultado largo.');
 activate('chat',text)
}
function field(label,initial='',type='textarea'){
 const box=html('label','field',label),input=html(type==='textarea'?'textarea':'input');
 if(type==='textarea')input.rows=5;else input.type=type;
 input.value=initial;box.append(input);return {box,input}
}
function resultArea(root,filename='resultado.txt'){
 const output=html('textarea','result');output.rows=6;output.readOnly=true;output.ariaLabel='Resultado';
 const buttons=actions(btn('Copiar',async()=>{await navigator.clipboard.writeText(output.value);output.focus();output.select()},'','copy'),btn('Descargar',()=>saveFile(filename,output.value)),btn('Insertar en chat',()=>addDraft(output.value),'solid'));
 root.append(output,buttons);buttons.hidden=output.hidden=true;
 return text=>{output.value=text;buttons.hidden=output.hidden=false;$('modalError').textContent=''}
}
function transform(group,title,desc,symbol,operations,filename){
 addTool(group,title,desc,symbol,()=>{
  const root=toolPanel(title),f=field('Texto de entrada',attachment?.text||$('ask').value);
  const row=html('div','pills');root.append(f.box,row);
  const result=resultArea(root,filename);
  for(const [label,fn] of Object.entries(operations))row.append(btn(label,()=>{
   if(!f.input.value)throw Error('Pega o escribe algo primero.');
   try{result(fn(f.input.value))}catch(err){throw Error('Revisa el formato. '+err.message.slice(0,150))}
  },'selected'))
  f.input.focus()
 })
}
const lines=s=>s.split(/\r?\n/);
function compare(){
 const root=toolPanel('Comparar versiones'),a=field('Antes',attachment?.text||''),b=field('Después',$('ask').value);
 root.append(a.box,b.box);
 const go=btn('Comparar líneas',()=>{
  const left=lines(a.input.value),right=lines(b.input.value);
  if(left.length*right.length>1500000)throw Error('Divide la comparación en fragmentos más pequeños.');
  const grid=Array.from({length:left.length+1},()=>new Uint32Array(right.length+1));
  for(let i=left.length-1;i>=0;i--)for(let j=right.length-1;j>=0;j--)grid[i][j]=left[i]===right[j]?1+grid[i+1][j+1]:Math.max(grid[i+1][j],grid[i][j+1]);
  const out=[];let i=0,j=0;
  while(i<left.length||j<right.length){
   if(i<left.length&&j<right.length&&left[i]===right[j]){out.push('  '+left[i++]);j++}
   else if(i<left.length&&(j===right.length||grid[i+1][j]>=grid[i][j+1]))out.push('- '+left[i++]);
   else out.push('+ '+right[j++])
  }
  result(out.join('\n'))
 },'solid');root.append(go);const result=resultArea(root,'cambios.diff')
}
function parseCSV(s){
 const rows=[];let row=[],value='',quoted=false;
 for(let i=0;i<s.length;i++){
  const ch=s[i];
  if(ch==='"'){if(quoted&&s[i+1]==='"'){value+='"';i++}else quoted=!quoted}
  else if(!quoted&&ch===','){row.push(value);value=''}
  else if(!quoted&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&s[i+1]==='\n')i++;row.push(value);rows.push(row);row=[];value=''}
  else value+=ch
 }
 if(quoted)throw Error('Falta una comilla de cierre.');
 if(row.length||value)rows.push([...row,value]);
 if(!rows.length||rows.some(r=>r.length!==rows[0].length))throw Error('Las filas deben tener el mismo número de columnas.');
 return rows
}
function csvFromJSON(s){
 const data=JSON.parse(s);
 if(!Array.isArray(data)||!data.length||!data.every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw Error('Usa una lista de objetos.');
 const keys=[...new Set(data.flatMap(Object.keys))];
 const cell=v=>{let t=typeof v==='object'&&v?JSON.stringify(v):String(v??'');if(typeof v==='string'&&/^[\s]*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'};
 return [keys,...data.map(r=>keys.map(k=>Object.hasOwn(r,k)?r[k]:''))].map(r=>r.map(cell).join(',')).join('\n')
}
function notebook(){
 const root=toolPanel('Bloc de notas'),key='note.'+folder,f=field('Nota de '+entry(folder).name+' · solo en este navegador',readPref(key));
 f.input.rows=10;root.append(f.box,actions(btn('Descargar',()=>saveFile('nota.txt',f.input.value)),btn('Insertar en chat',()=>addDraft(f.input.value)),btn('Guardar',()=>{pref(key,f.input.value);if(readPref(key)!==f.input.value)throw Error('No se pudo guardar. Descarga la nota.');closeModal();toast('Nota guardada')},'solid')))
}
function tasks(){
 const root=toolPanel('Lista de tareas'),key='tasks.'+folder,items=JSON.parse(readPref(key,'[]')),f=field('Pendientes de '+entry(folder).name,'','text'),list=html('div');
 const add=btn('Añadir',()=>{if(f.input.value.trim()){items.push({text:f.input.value.trim(),done:false});f.input.value='';paint();f.input.focus()}},'solid','plus');
 f.input.onkeydown=e=>{if(e.key==='Enter')add.click()};root.append(f.box,add,list);const format=()=>items.map(x=>'- ['+(x.done?'x':' ')+'] '+x.text).join('\n');
 root.append(actions(btn('Descargar lista',()=>saveFile('tareas.md',format())),btn('Insertar en chat',()=>addDraft(format()))));
 function paint(){pref(key,JSON.stringify(items));list.replaceChildren();for(const [i,t] of items.entries()){
  const row=html('div','row todo'),label=html('label'),check=html('input');check.type='checkbox';check.checked=t.done;check.onchange=()=>{t.done=check.checked;paint()};label.append(check,html(t.done?'s':'span','',t.text));
  const del=btn('',()=>{items.splice(i,1);paint()},'btnicon','close');del.title='Quitar tarea';row.append(label,del);list.append(row)
 }}
 paint()
}
function replaceText(){
 const root=toolPanel('Buscar y reemplazar'),f=field('Texto',attachment?.text||$('ask').value),find=field('Buscar','','text'),sub=field('Reemplazar por','','text');
 root.append(f.box,find.box,sub.box,btn('Reemplazar todo',()=>{if(!find.input.value)throw Error('Escribe qué quieres buscar.');result(f.input.value.split(find.input.value).join(sub.input.value))},'solid'));
 const result=resultArea(root)
}
function calendar(){
 const root=toolPanel('Fechas y horas'),now=new Date(),stamp=field('Segundos Unix',Math.floor(now.getTime()/1000),'number'),localDate=field('Fecha y hora local','','datetime-local');
 localDate.input.step='1';
 function update(d){if(isNaN(d))throw Error('Indica una fecha válida.');localDate.input.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,19);stamp.input.value=Math.floor(d.getTime()/1000);result(d.toISOString()+'\n'+d.toLocaleString('es-MX')+' · '+Intl.DateTimeFormat().resolvedOptions().timeZone)}
 root.append(stamp.box,localDate.box);const result=resultArea(root);stamp.input.onchange=run(()=>update(new Date(+stamp.input.value*1000)));localDate.input.onchange=run(()=>update(new Date(localDate.input.value)));update(now)
}
function calcTool(title,desc,defaults,steps){
 addTool('Cálculo',title,desc,'settings',()=>{
  const root=toolPanel(title),fields=defaults.map(([name,v])=>field(name,v,'number'));fields.forEach(f=>{f.input.step='any';root.append(f.box)});
  const row=html('div','pills');root.append(row);const out=resultArea(root);
  for(const [label,fn] of Object.entries(steps))row.append(btn(label,()=>{
   const values=fields.map(f=>f.input.value===''?NaN:Number(f.input.value));if(!values.every(Number.isFinite))throw Error('Completa los campos con números.');
   const ans=fn(...values);if(/Infinity|NaN/.test(String(ans)))throw Error('Revisa los valores. No se puede dividir entre cero.');
   out(String(ans))
  },'selected'))
 })
}
function palette(){
 const root=toolPanel('Paleta y contraste'),a=field('Color base','#a78bfa','color'),b=field('Fondo','#15151c','color'),sample=html('div','sample','VetaNimbo'),swatches=html('div','swatches');
 root.append(a.box,b.box,sample,swatches);const output=resultArea(root);
 function update(){
  const rgb=s=>s.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16)),light=s=>rgb(s).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*((x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4),0);
  const hex=a.input.value,base=b.input.value,l=light(hex),r=light(base),ratio=(Math.max(l,r)+.05)/(Math.min(l,r)+.05);
  const shades=[-.55,-.25,0,.3,.6].map(p=>'#'+rgb(hex).map(n=>Math.round(n+(p<0?n:255-n)*p).toString(16).padStart(2,'0')).join(''));
  sample.style.backgroundColor=base;sample.style.color=hex;swatches.replaceChildren(...shades.map(color=>{let tile=btn('',()=>{a.input.value=color;update()});tile.style.backgroundColor=color;tile.title=tile.ariaLabel=color;return tile}));
  output(hex+' · rgb('+rgb(hex).join(', ')+')\nContraste '+ratio.toFixed(2)+' a 1\n'+shades.join('  '))
 }
 a.input.oninput=b.input.oninput=update;update()
}
addTool('Archivos','Adjuntar multimedia','Imágenes, grabaciones, videos y texto.','file',pickFile)
addTool('Archivos','Comparar versiones','Muestra líneas añadidas y eliminadas.','code',compare)
addTool('Organización','Bloc de notas','Una nota local por proyecto o espacio.','pen',notebook)
addTool('Organización','Lista de tareas','Marca pendientes y exporta a Markdown.','check',tasks)
addTool('Organización','Mis atajos','Crea instrucciones reutilizables.','star',shortcutsPanel)
addTool('Diseño','Paleta y contraste','Combina colores y copia tonos HEX.','image',palette)
addTool('Código','Fechas y horas','Convierte tiempo Unix, local e ISO.','settings',calendar)
addTool('Texto','Buscar y reemplazar','Sustituye fragmentos en todo el texto.','search',replaceText)
transform('Texto','Estadísticas del texto','Palabras, líneas y tiempo de lectura.','book',{'Contar':t=>{let n=t.trim()?t.trim().split(/\s+/).length:0;return n+' palabras\n'+Array.from(t).length+' caracteres\n'+lines(t).length+' líneas\n'+Math.ceil(n/220)+' min de lectura aprox.'}})
transform('Texto','Limpieza de texto','Reduce espacios o elimina líneas vacías.','pen',{'Espacios':t=>t.replace(/[ \t]+/g,' ').trim(),'Líneas vacías':t=>lines(t).filter(x=>x.trim()).join('\n'),'Unir párrafos':t=>t.replace(/\s+/g,' ').trim()})
transform('Texto','Mayúsculas y títulos','Cambia la capitalización del texto.','pen',{'MAYÚSCULAS':t=>t.toUpperCase(),'minúsculas':t=>t.toLowerCase(),'Título':t=>t.toLowerCase().replace(/(^|\s)\p{L}/gu,c=>c.toUpperCase())})
transform('Texto','Ordenar listas','Orden alfabético, numérico o sin duplicados.','book',{'A → Z':t=>lines(t).sort((a,b)=>a.localeCompare(b,'es',{numeric:true})).join('\n'),'Sin duplicados':t=>[...new Set(lines(t))].join('\n'),'Numerar':t=>lines(t).map((v,i)=>(i+1)+'. '+v).join('\n')})
transform('Texto','Extraer enlaces','Encuentra URLs sin abrirlas.','search',{'Extraer':t=>[...new Set(t.match(/https?:\/\/[^\s<>"']+/gi)||[])].join('\n')||'Sin enlaces.'})
transform('Código','Formatear JSON','Valida, ordena y compacta objetos.','code',{'Formatear':t=>JSON.stringify(JSON.parse(t),null,2),'Compactar':t=>JSON.stringify(JSON.parse(t))},'datos.json')
transform('Archivos','CSV a JSON','Convierte filas con cabeceras a objetos.','grid',{'Convertir':s=>{const [keys,...data]=parseCSV(s);if(new Set(keys).size!==keys.length)throw Error('Revisa cabeceras duplicadas.');return JSON.stringify(data.map(row=>Object.fromEntries(keys.map((k,i)=>[k,row[i]]))),null,2)}},'datos.json')
transform('Archivos','JSON a CSV','Prepara una lista para tu hoja de cálculo.','grid',{'Convertir':csvFromJSON},'tabla.csv')
transform('Archivos','Tabla Markdown','Convierte un CSV en tabla para un README.','book',{'Construir':s=>{const [h,...r]=parseCSV(s);return [h,h.map(()=> '---'),...r].map(line=>'| '+line.map(x=>x.replaceAll('|','\\|').replaceAll('\n',' ')).join(' | ')+' |').join('\n')}},'tabla.md')
transform('Código','URL y parámetros','Codifica texto o examina una dirección.','settings',{'Codificar':t=>encodeURIComponent(t),'Decodificar':t=>decodeURIComponent(t),'Parámetros':t=>JSON.stringify([...new URL(t).searchParams],null,2)})
transform('Código','Base64','Convierte texto Unicode en ambas direcciones.','code',{'Codificar':t=>btoa(Array.from(new TextEncoder().encode(t),x=>String.fromCharCode(x)).join('')),'Decodificar':t=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(t),x=>x.charCodeAt(0)))})
transform('Código','Nombres de variables','Convierte títulos a nombres para código o URL.','code',Object.fromEntries(['kebab-case','snake_case','camelCase','PascalCase'].map((n,i)=>[n,t=>{let words=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]+/g)||[];return words.map((x,k)=>i===3||i===2&&k?x[0].toUpperCase()+x.slice(1):x).join(['-','_','',''][i])}])))
transform('Código','Identificadores UUID','Genera identificadores aleatorios para tus datos.','settings',{'Crear':s=>{let n=Number(s);if(!Number.isInteger(n)||n<1||n>1000)throw Error('Escribe una cantidad entre 1 y 1000.');return Array.from({length:n},()=>crypto.randomUUID()).join('\n')}})
calcTool('Ganancia de ventas','Calcula lo que queda tras comisiones y gastos.',[['Unidades',1],['Precio unitario',100],['Comisión por unidad',0],['Gastos únicos',0]],{'Calcular':(n,p,c,g)=>{
 if(!Number.isSafeInteger(n)||n<0||Math.min(p,c,g)<0)throw Error('Comprueba las cantidades e importes.');
 const cents=v=>Math.round(100*v),total=(cents(p)-cents(c))*n-cents(g);
 return 'Ingresos brutos · '+(cents(p)*n/100).toFixed(2)+'\nComisiones · '+(cents(c)*n/100).toFixed(2)+'\nNeto · '+(total/100).toFixed(2)
}})
calcTool('Porcentajes','Descuentos, aumentos y proporciones.',[['Cantidad',100],['Porcentaje',15]],{'Calcular':(a,p)=>'Parte '+a*p/100+'\nCon descuento '+a*(1-p/100)+'\nCon aumento '+a*(1+p/100)})
calcTool('Duración de video','Pasa de cuadros a segundos y viceversa.',[['Cantidad',120],['Cuadros por segundo',30]],{'A segundos':(a,v)=>a/v+' s','A cuadros':(a,v)=>Math.round(a*v)+' cuadros'})
calcTool('Escala de imagen','Conserva la proporción al cambiar de tamaño.',[['Ancho',1920],['Alto',1080],['Nuevo ancho',1280]],{'Calcular':(w,h,v)=>v+' × '+Math.round(h*v/w)+' px'})
calcTool('Conversor de unidades','Longitud, temperatura y peso.',[['Valor',1]],{'cm → in':n=>n/2.54,'in → cm':n=>n*2.54,'°C → °F':n=>n*1.8+32,'kg → lb':n=>n/.45359237,'km → mi':n=>n/1.609344})
calcTool('Velocidad de movimiento','Calcula valores para animaciones y juegos.',[['Distancia',100],['Duración en segundos',5],['FPS',60]],{'Calcular':(d,t,f)=>d/t+' unidades por segundo\n'+d/t/f+' unidades por cuadro'})
addTool('Asistentes IA','Revisión de código','Analiza un fragmento o un cambio.','code',()=>activate('review'))
for(const [title,description,instruction] of [
 ['Traducir','Traducción con contexto.','Traduce el siguiente contenido con naturalidad y conserva el formato. Idioma de destino: '],
 ['Resumir','Ideas centrales y acciones.','Resume lo siguiente en ideas centrales y próximos pasos. Conserva nombres y fechas relevantes.'],
 ['Corregir estilo','Ortografía y redacción.','Revisa ortografía, gramática y claridad sin cambiar mi tono. Devuelve el texto revisado.'],
 ['Documentar código','Guía de funciones y ejemplos.','Escribe documentación Markdown para el siguiente código con un ejemplo de uso.'],
 ['Crear pruebas','Casos límite y regresiones.','Diseña pruebas unitarias y casos límite para el código adjunto. Indica qué no pudiste ejecutar.'],
 ['Diseño de juegos','Mecánicas y prototipos.','Ayúdame a diseñar una mecánica de juego original y un prototipo pequeño que pueda implementar.'],
 ['Guion visual','Planos y ritmo para video.','Organiza mi idea en una lista de planos, acciones y duración estimada.'],
 ['Practicar idiomas','Conversación y correcciones.','Practiquemos una conversación en inglés. Haz una pregunta a la vez y corrige mis errores brevemente.'],
 ['Entrevista simulada','Sesión de práctica interactiva.','Interpreta al entrevistador. Haz una pregunta a la vez y dame comentarios concretos al responder. Puesto: '],
 ['Tutor paso a paso','Aprende con ejemplos y ejercicios.','Explícame el siguiente tema con un ejemplo y un ejercicio. Espera mi respuesta antes de dar la solución.'],
 ['Texto de venta','Descripción de producto.','Redacta una ficha de producto concisa con beneficios, requisitos y preguntas frecuentes. No inventes características.']
])addTool('Asistentes IA',title,description,'star',()=>activate('chat',instruction))
$('extensions').append(html('kbd','',String(catalog.length)))

function quickTools(){
 const pins=favorites(),list=catalog.filter(t=>pins.has(t.title)).slice(0,5);
 $('favorites').replaceChildren(...list.map(t=>btn(t.title,t.open,'',t.iconName)))
}
$('paper').onclick=pickFile;quickTools()
