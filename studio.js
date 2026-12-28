const entry=id=>tree.projects.find(x=>x.id===id)||tree.spaces.find(x=>x.id===id);
const project=()=>tree.projects.find(x=>x.id===folder);
const space=()=>entry(project()?.space||folder)||tree.spaces[0];
const inSpace=c=>c.folder===space().id||entry(c.folder)?.space===space().id;
let openProjects=new Set();
try{openProjects=new Set(JSON.parse(readPref('openProjects','[]')))}catch{}
function expandProject(id,open=true){
 if(open)openProjects.add(id);else openProjects.delete(id);
 pref('openProjects',JSON.stringify([...openProjects]))
}
// Keep the entire searchable index, but create buttons only as they are needed.
function renderHistoryPage(root,items,render){
 let cursor=0
 root.replaceChildren()
 function append(){
  const fragment=document.createDocumentFragment()
  const end=Math.min(cursor+60,items.length)
  while(cursor<end)fragment.append(render(items[cursor++]))
  if(cursor<items.length){
   const more=btn('Ver más ('+(items.length-cursor)+')',()=>{
    const previous=more.previousElementSibling
    more.remove()
    append()
    previous?.nextElementSibling?.focus({preventScroll:true})
   },'nav muted moreHistory','down')
   fragment.append(more)
  }
  root.append(fragment)
 }
 append()
}
function listing(root,filter='',parent=null){
 const query=filter.toLowerCase(),folderId=parent||(root===$('list')?space().id:null)
 const items=chats.filter(x=>(folderId?x.folder===folderId:inSpace(x))&&(!query||x.title.toLowerCase().includes(query)))
 renderHistoryPage(root,items,c=>{
  const b=btn('',()=>openChat(c.id),'history'+(active?.id===c.id?' active':''));
  const r=rooms.find(v=>v.chat?.id===c.id);
  if(r?.job||r?.unread)b.append(html('i',r.job?'roomRunning':'roomDone'));
  b.append(html('span','clip',c.title));b.title=c.title;return b
 })
 if(!items.length&&!parent)root.append(html('div','muted',filter?'Sin coincidencias':'Aún no hay conversaciones.'));
 if(!items.length&&root===$('list'))root.firstChild.id='empty'
}
function refreshList(c){
 chats=chats.filter(a=>a.id!==c.id);const {id,title,updated,rev,folder}=c;chats.unshift({id,title,updated,rev,folder});listing($('list'))
}
function navigation(){
 if(!entry(folder))folder='home';pref('folder',space().id);
 $('spaceName').textContent=space().name;
 $('title').textContent=active?.title||entry(folder).name;
 $('crumb').title=active?'Opciones del chat':project()?'Opciones del proyecto':'Espacios de trabajo';
 $('projects').replaceChildren();
 for(const item of tree.projects.filter(x=>x.space===space().id)){
  const group=html('div','projectGroup'),head=html('div','projectHead'+(folder===item.id?' selected':'')),children=html('div','branch');
  const expanded=openProjects.has(item.id);
  const b=btn('',()=>{expandProject(item.id,!expanded);navigation()},'nav','folder');
  b.setAttribute('aria-expanded',String(expanded));b.append(html('span','clip',item.name));b.title=item.name;
  b.insertAdjacentHTML('beforeend',icon('down'));
  const edit=btn('',()=>editItem(true,item),'btnicon','more');edit.title='Editar '+item.name;
  const add=btn('',()=>selectFolder(item.id),'btnicon','plus');add.title='Nuevo chat en '+item.name;
  head.append(b,add,edit);group.append(head);
  if(expanded){
   listing(children,'',item.id);
   if(!children.childElementCount)children.append(btn('Nuevo chat aquí',()=>selectFolder(item.id),'history','plus'));
   group.append(children)
  }
  $('projects').append(group)
 }
 if(!$('projects').childElementCount)$('projects').append(btn('Nuevo proyecto',()=>editItem(true),'nav muted add','folder'));
 $('recent').textContent='Recientes';
 $('manage').hidden=!active;$('manage').disabled=!!room.job;drawRooms();
 document.querySelector('h1').textContent=project()?.name||'¿Qué vamos a crear?';
 listing($('list'))
}
async function selectFolder(id){if(!entry(id))return;startRoom(null,id)}
function editItem(isProject,item){
 const name=isProject?'proyecto':'espacio',root=modal((item?'Editar ':'Nuevo ')+name);
 const field=html('input');field.placeholder=isProject?'Nombre del proyecto':'Nombre del espacio';field.value=item?.name||'';field.maxLength=60;
 const note=html('textarea');note.rows=4;note.maxLength=1000;note.value=item?.note||'';note.placeholder='Contexto e instrucciones para los chats del proyecto';
 root.append(html('p','',isProject?'Los chats de este proyecto comparten las instrucciones que guardes aquí.':'Organiza proyectos y conversaciones en un espacio propio. La memoria personal se aplica a todos.'),field);if(isProject)root.append(note)
 async function change(remove=false){
  const updated=await post({action:'organize',revision:tree.revision,project:isProject,space:space().id,name:field.value.trim(),note:note.value.trim(),key:item?.id,remove});
  tree=updated.tree;closeModal();if(!item||remove&&item.id===folder)await selectFolder(remove?item?.space||'home':updated.id);else navigation()
 }
 const a=actions();
 if(item&&item.id!=='home')a.append(btn('Eliminar',()=>confirmStep('¿Eliminar '+name+'?','Solo se puede eliminar si está vacío.','Eliminar',()=>change(true),true),'danger'));
 const save=btn(item?'Guardar':'Crear '+name,()=>change(),'solid');a.append(save);root.append(a);
 field.onkeydown=e=>{if(e.key==='Enter')save.click()};field.focus()
}
function spaces(){
 const root=modal('Espacios de trabajo');
 for(const s of tree.spaces){
  const row=html('div','row');const b=btn('',()=>selectFolder(s.id),'nav'+(s.id===space().id?' active':''),s.id===space().id?'check':'grid');
  b.append(html('span','clip',s.name));const edit=btn('',()=>editItem(false,s),'btnicon','edit');edit.title='Editar '+s.name;row.append(b,edit);root.append(row)
 }
 root.append(html('div','sep'),btn('Nuevo espacio',()=>editItem(false),'nav','plus'))
}
$('spaces').onclick=spaces;$('addProject').onclick=()=>editItem(true);
$('crumb').onclick=()=>active?$('manage').click():project()?editItem(true,project()):spaces();
$('search').onclick=()=>{const el=modal('Buscar en '+space().name),i=html('input'),l=html('div');i.placeholder='Buscar por título';i.oninput=()=>listing(l,i.value);el.append(i,l);listing(l);i.focus()};
$('manage').onclick=()=>{
 const root=modal('Opciones del chat'),c=active;
 const update=async(action,data)=>{const v=await post({id:c.id,rev:c.rev,action,...data});refreshList(v);const r=rooms.find(r=>r.chat?.id===v.id);if(r){r.chat=v;r.folder=v.folder}if(active?.id===v.id){folder=v.folder;if(project())expandProject(folder);display(v)}else navigation();closeModal()};
 root.append(btn('Cambiar nombre',()=>question('Nombre del chat',title=>update('rename',{title})),'nav','edit'),
 btn('Mover a otro proyecto o espacio',()=>{
  const el=modal('Mover conversación');
  for(const item of [...tree.spaces,...tree.projects]){
   const name=(item.space?entry(item.space).name+' / ':'')+item.name;
   const b=btn(name,()=>update('move',{folder:item.id}),'nav',item.space?'folder':'grid');b.disabled=item.id===folder;el.append(b)
  }
 },'nav','folder'),
 btn('Descargar conversación',()=>{saveFile('VetaNimbo.md',c.turns.map(t=>'## Tú\n\n'+t.ask+'\n\n## VetaNimbo\n\n'+(t.answer||t.error||(t.image?'[Imagen guardada en el navegador]':''))).join('\n\n'));closeModal()},'nav','book'),
 btn('Eliminar chat',()=>confirmStep('¿Eliminar conversación?','Se borrarán los mensajes e imágenes de este historial. Se conservan tus correcciones.','Eliminar',async()=>{await post({action:'delete',id:c.id,rev:c.rev});await Promise.all(c.turns.filter(t=>t.fileKind).map(t=>localFile(t.id,'delete').catch(()=>{})));chats=chats.filter(v=>v.id!==c.id);deleteRooms(c.id);navigation()},true),'nav danger'))
};
$('gallery').onclick=run(async()=>{
 const root=modal('Biblioteca de imágenes'),grid=html('div','grid'),status=html('p','','Buscando en '+space().name+'…');root.append(status,grid);
 for(const c of chats.filter(inSpace)){
  if(!grid.isConnected||!$('modal').open)return;
  const data=await api('chat?id='+c.id);
  for(const t of data.turns.slice().reverse().filter(x=>x.image)){
   let b=btn('',async()=>{await openChat(c.id);document.getElementById(t.id)?.scrollIntoView({block:'center'})});
   const img=html('img');img.alt=b.title=t.ask;img.loading='lazy';archive.imageURL(t.image).then(url=>img.src=url).catch(()=>img.alt='Archivo local no disponible');b.append(img);grid.append(b)
  }
 }
 status.textContent=grid.childElementCount?'Elige una imagen para ver su conversación.':'Aquí aparecerán las imágenes del espacio '+space().name+'.'
});
function network(){
 const root=modal(local?'Motor local':'Motor en la nube')
 root.append(html('p','',engineInfo.text?'Workers AI está conectado. La cuota diaria se comparte entre los visitantes. Los perfiles de Veta usan modelos de terceros.':'El motor en la nube no está disponible. Puedes usar los complementos y el estudio 3D en este navegador.'))
 root.append(html('p','','El historial y los proyectos se guardan en este navegador. Los cambios de dispositivo y el borrado de datos del sitio pueden dejarte sin acceso. Descarga lo que quieras conservar.'))

 function setting(key,title,def){
  const row=html('label','row'),box=html('input')
  box.type='checkbox';box.checked=readPref(key,def)==='1';box.onchange=()=>pref(key,box.checked?'1':'0')
  row.append(box,html('span','',title));root.append(row)
 }
 setting('lookup','Consultar temas en Wikipedia, Sketchfab y Openverse. No se envían adjuntos ni el historial. Las referencias íntimas se resuelven sin búsquedas externas.','1')

 root.append(actions(btn('Comprobar conexión',async()=>{await connection();network()},'solid')))
}
function about(){
 const root=modal('Privacidad y funcionamiento')
 root.append(html('p','','El historial se almacena en este navegador. En un dispositivo compartido, otros usuarios de este perfil pueden abrirlo. Cloudflare procesa los mensajes y el contexto necesarios para responder. Los límites usan un identificador temporal de red. Las búsquedas opcionales solo consultan términos breves.'),html('p','','Revisa los resultados antes de utilizarlos. Puedes descargar o eliminar cada chat desde sus opciones.'),btn('Ver conexión',network,'solid'))
}
$('connection').onclick=network;$('about').onclick=about;
$('more').onclick=()=>{
 const root=modal('Más opciones');
 root.append(btn('Espacios de trabajo',spaces,'nav','grid'),btn('Correcciones y ejemplos',lab,'nav','book'),btn('Conexión',network,'nav','settings'),
 btn('Privacidad',about,'nav','lock'),btn('Atajos',()=>modal('Atajos').append(html('p','','⌘ / Ctrl + K abre un nuevo chat. Enter envía y Mayús + Enter agrega una línea. Arrastra un archivo de código al mensaje. Escribe /imagen seguido de una descripción si quieres forzar el generador.')),'nav','idea'))
};
function activate(kind,text=''){
 if(sending)return;
 closeModal();document.body.classList.remove('show');manual=kind;
 if(text)$('ask').value=text+($('ask').value?'\n'+$('ask').value:'');
 resize();$('ask').focus()
}
function snippets(){try{return JSON.parse(readPref('snippets','[]'))}catch{return []}}
function shortcutsPanel(){
 const root=toolPanel('Mis atajos');
 root.append(html('p','','Guarda instrucciones reutilizables en este navegador. Al elegirlas podrás editarlas antes de enviar.'));
 const all=snippets();
 for(const [i,s] of all.entries()){
  const row=html('div','row'),b=btn('',()=>activate('chat',s.body),'nav','star');b.append(html('span','clip',s.name));const del=btn('Quitar',()=>{all.splice(i,1);pref('snippets',JSON.stringify(all));shortcutsPanel()},'danger');row.append(b,del);root.append(row)
 }
 root.append(btn('Crear atajo',()=>{
  const dest=modal('Nuevo atajo'),name=html('input'),body=html('textarea');name.maxLength=50;body.maxLength=1800;name.placeholder='Ej. Explicar Luau';body.placeholder='Instrucciones para insertar en el mensaje';body.rows=5;
  dest.append(name,body,actions(btn('Guardar',()=>{if(!name.value.trim()||!body.value.trim())throw Error('Completa los dos campos.');all.push({name:name.value.trim(),body:body.value.trim()});pref('snippets',JSON.stringify(all));shortcutsPanel()},'solid')))
 },'nav','plus'))
}
function pickFile(){chooseFile()}
async function attachFile(f){
 if(!f||sending)return;
 const source=room;
 if(/\.glb$/i.test(f.name)){
  const data=await glbReport(f);if(room!==source||sending)return;
  attachment=data;manual='';resize();$('ask').focus();return
 }
 if(/\.blend$/i.test(f.name))throw Error('Para revisar la estructura, exporta la escena de Blender como GLB y adjunta ese archivo.');
 const kind=fileKind(f);
 if(kind){
  if(!f.size||f.size>50*1024**2)throw Error('Adjunta un archivo de hasta 50 MB.');
  attachment={name:f.name,file:f,kind};manual='';resize();$('ask').focus();return
 }
 if(f.size>64000)throw Error('Adjunta un fragmento de código o texto más corto.');
 const text=await f.text();if(room!==source||sending)return;
 if(text.includes('\u0000')||text.includes('\uFFFD')||!text.trim())throw Error('Usa un archivo de texto UTF-8.');
 if(text.length>15000)throw Error('Divide el archivo en fragmentos de hasta 15,000 caracteres.');
 attachment={name:f.name,text};if(!manual&&/\.(diff|patch)$/i.test(f.name))manual='review';resize();$('ask').focus()
}
$('file').onchange=run(async()=>{let f=$('file').files[0];$('file').value='';await attachFile(f)});
$('composerBox').ondragover=e=>{e.preventDefault();$('composerBox').classList.add('drag')};
$('composerBox').ondragleave=()=>$('composerBox').classList.remove('drag');
$('composerBox').ondrop=e=>{e.preventDefault();$('composerBox').classList.remove('drag');run(()=>attachFile(e.dataTransfer.files[0]))()};
$('review').onclick=()=>activate('review');$('extensions').onclick=extensions;
