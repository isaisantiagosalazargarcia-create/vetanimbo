const mediaKinds=['image','video','audio'];
function fileKind(f){
 const mime=f.type.split('/')[0],suffix=f.name.split('.').pop().toLowerCase();
 if(mediaKinds.includes(mime))return mime;
 if(/^(png|jpg|jpeg|gif|heic|webp|bmp|avif)$/.test(suffix))return 'image'
 if(/^(mp4|mov|avi|mkv|m4v|webm)$/.test(suffix))return 'video'
 if(/^(mp3|wav|ogg|m4a|flac|aac|aiff|opus)$/.test(suffix))return 'audio'
 return ''
}
const fileTitle={image:'Imagen',audio:'Audio',video:'Video'};
const defaults={image:'Describe esta imagen.',video:'Resume lo que ves y escuchas en este video.',audio:'Transcribe la voz del audio.'};
function showFile(container,file,kind){
 const orig=container.querySelector('.mediaView');
 if(orig&&orig.sourceFile===file)return;
 if(orig){orig.pause?.();URL.revokeObjectURL(orig.src);orig.remove()}
 if(!file){container.hidden=true;return}
 const el=html(kind==='image'?'img':kind,'mediaView');el.sourceFile=file;
 el.src=URL.createObjectURL(file);el.alt=file.name;
 if(kind!=='image'){el.controls=true;el.preload='metadata';el.playsInline=true}
 el.addEventListener('error',()=>{el.title='Sin vista previa en este navegador'},{once:true})
 container.hidden=false;container.append(el);
}
function clearFileViews(root){
 for(const el of root.querySelectorAll('.mediaView')){el.pause?.();URL.revokeObjectURL(el.src)}
}
async function localFile(id,method='get',file){
 const db=await new Promise((resolve,reject)=>{
  const op=indexedDB.open('VetaArchivos',1);op.onupgradeneeded=()=>op.result.createObjectStore('files');
  op.onsuccess=()=>resolve(op.result);op.onerror=()=>reject(op.error)
 });
 try{return await new Promise((resolve,reject)=>{
  const t=db.transaction('files',method==='get'?'readonly':'readwrite'),store=t.objectStore('files');
  const req=method==='put'?store.put(file,id):store[method](id);
  t.oncomplete=()=>resolve(req.result);t.onabort=()=>reject(t.error)
 })}finally{db.close()}
}
function fileInTurn(question,t,selected){
 if(t.fileRef){
  const back=btn(fileTitle[t.fileKind]+' anterior',()=>document.getElementById(t.fileRef)?.scrollIntoView({block:'center'}),'fileBack','file');
  question.append(back);return
 }
 const mount=html('div','fileInTurn');question.append(mount);
 if(selected?.file)showFile(mount,selected.file,selected.kind);
 else if(t.id)localFile(t.id).then(file=>{
  if(!mount.isConnected)return;
  if(file)showFile(mount,file,t.fileKind);
  else mount.textContent='El archivo original está en el navegador donde lo adjuntaste.'
 }).catch(()=>{mount.textContent='Sin vista previa local.'})
}
$('ask').addEventListener('paste',e=>{
 const f=e.clipboardData?.files?.[0];
 if(f){e.preventDefault();run(()=>attachFile(f))()}
})

// Reopen only a relevant attachment from the current conversation and browser.
function referencedFile(typed,turns){
 const q=typed.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const last=turns.findLastIndex(t=>t.fileKind||t.image);
 if(last<0||q.length>1200||/\b(?:otro tema|cambia de tema|olvida|crea|genera|hazme|dibuja|programa|escribe|quiero crear|como hacer|puedes hacer|sin (?:usar|ver))\b/.test(q))return;
 const explicit=/\b(?:el|del|la|esa|ese|este|esta|mi|al|dicho|misma|mismo) (?:imagen|foto|video|clip|audio|adjunto|grabacion|archivo)\b/.test(q);
 const detail=/\b(?:se ve|ves|se parece|coincide|fuera de lugar|falt[oan]|cumple|se escucha|se oye|dijo|dice|escuchas|habla|aparece|aparecen|esta haciendo|hace|pasa|sucede|mueve|hacia|movimiento|gesto|viste|lleva|ropa|cabello|color|pelo|personaje|es (?:un|una)|parece|le calculas|edad|anos (?:tiene|le)|quien es|sonido|al (?:inicio|final)|en el segundo|fondo|miralo|vuelvelo a ver|analizalo|revisalo|transcribelo)\b/.test(q);
 if(!explicit&&!(detail&&last>=turns.length-2&&q.length<340))return;
 const kind=/\b(video|clip)\b/.test(q)?'video':/\b(imagen|foto)\b/.test(q)?'image':/\baudio\b/.test(q)&&turns[last].fileKind!=='video'?'audio':null;
 const t=kind?turns.findLast(v=>v.fileKind===kind||kind==='image'&&v.image):turns[last];if(!t)return;
 const id=t.fileRef||t.id;
 const source=t.fileRef?turns.find(v=>v.id===id):t;
 if(source?.image)return generatedRef(source);
 return {kind:t.fileKind,id,question:t.ask.split('\n📎')[0].slice(0,240)}
}

function generatedRef(t){return {kind:'image',id:t.id,image:t.image,question:t.ask}}
async function previousFile(ref,signal){
 if(!ref.image)return localFile(ref.id).catch(()=>null)
 const result=await archive.request('/media/'+encodeURIComponent(ref.image),{signal,cache:'no-store'});
 if(!result.ok)throw Error('La imagen guardada ya no está disponible.');
 return result.blob()
}
