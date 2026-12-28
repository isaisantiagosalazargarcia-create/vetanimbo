const plusMenu=html('div','attachMenu'),plusButton=$('attach');
plusMenu.id='attachmentMenu';plusMenu.hidden=true;document.body.append(plusMenu);
plusButton.setAttribute('aria-controls',plusMenu.id);plusButton.setAttribute('aria-expanded','false');
const allFormats=$('file').accept;
function chooseFile(accept=allFormats){
 dismissMenu();closeModal();document.body.classList.remove('show');
 $('file').accept=accept;$('file').click()
}
function dismissMenu(){plusMenu.hidden=true;plusButton.setAttribute('aria-expanded','false')}
function positionMenu(){
 if(plusMenu.hidden)return;
 const r=plusButton.getBoundingClientRect(),h=plusMenu.offsetHeight;
 plusMenu.style.left=Math.max(8,Math.min(innerWidth-plusMenu.offsetWidth-8,r.left-4))+'px';
 plusMenu.style.top=Math.max(8,r.top-9-h)+'px'
}
function toggleAttach(){
 if(!plusMenu.hidden)return dismissMenu()
 const types=html('div','typeGrid');
 for(const [label,iconName,accept] of [['Imagen','image','image/*,.heic,.webp'],['Video','film','video/*,.mkv,.mov'],['Audio','sound','audio/*,.opus,.wav'],['Archivo','file',allFormats]]){
  types.append(btn(label,()=>chooseFile(accept),'fileChoice',iconName))
 }
 const action=(title,key,fn)=>btn(title,()=>{dismissMenu();fn()},'nav',key);
 plusMenu.replaceChildren(types,html('div','sep'),action('Crear imagen','image',()=>activate('image')),action('Revisar código','code',()=>activate('review')),action('Crear modelos','cube',modelHome),action('Usar otro chat','chat',referencePicker),action('Ver complementos','grid',extensions));
 plusMenu.hidden=false;plusButton.setAttribute('aria-expanded','true');positionMenu()
}
function sizeLabel(bytes){return bytes>=1048576?(bytes/1048576).toFixed(1)+' MB':Math.max(1,Math.round(bytes/1024))+' KB'}
let currentFile;
function draftPreview(item){
 const root=$('filePreview');if(currentFile===item)return;
 currentFile=item;clearFileViews(root);root.replaceChildren();root.hidden=!item;
 if(!item)return;
 const card=html('div','fileCard'),tile=html('div','fileThumb'),details=html('div','fileInfo'),suffix=(item.name.split('.').at(-1)||'').slice(0,8).toUpperCase();
 const name=html('div','clip',item.name);name.title=item.name;
 const detail=html('small','clip',[suffix,sizeLabel(item.size||item.file?.size||new Blob([item.text||'']).size)].join('  ·  '));
 if(item.summary)detail.textContent+=' · '+item.stats[0][1]+' mallas';
 details.append(name,detail);card.append(tile,details);
 const remove=btn('',()=>{attachment=null;resize();$('ask').focus()},'removeFile','close');remove.title=remove.ariaLabel='Quitar adjunto';
 const view=btn('',()=>{
  if(/\.html?$/i.test(item.name)&&item.text)return openHTML(item.text,item.name)
  const dialog=modal(item.name),container=html('div','expandedFile');
  if(item.file){showFile(container,item.file,item.kind);$('modal').addEventListener('close',()=>clearFileViews(container),{once:true})}
  else{const f=html('textarea');f.rows=10;f.readOnly=true;f.value=item.text;container.append(f)}
  dialog.append(container,actions(btn('Cambiar archivo',()=>chooseFile()),btn('Listo',closeModal,'solid')))
 },'openFile');view.title=view.ariaLabel='Vista previa de '+item.name;
 card.append(view,remove);root.append(card);
 if(item.kind==='image'||item.kind==='video'){
  showFile(tile,item.file,item.kind);
  const el=tile.firstChild;
  if(item.kind==='video'){
   el.controls=false;el.muted=true;el.preload='auto';el.onloadedmetadata=()=>{el.currentTime=Math.min(.25,el.duration/2);if(Number.isFinite(el.duration))detail.textContent+='  ·  '+Math.floor(el.duration/60)+':'+String(Math.floor(el.duration%60)).padStart(2,'0')};
   tile.insertAdjacentHTML('beforeend',icon('play'))
  }
 }else tile.innerHTML=icon(item.summary?'cube':item.kind==='audio'?'sound':'file')
}
Object.assign(icons,{sound:'M3 10v4 M7 6v12 M11 3v18 M15 8v8 M19 5v14 M22 10v4',film:'M3 6h13v12H3z M16 10l5-3v10l-5-3',play:'M7 5v14l11-7z',cube:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10'});
plusButton.onclick=toggleAttach;
document.addEventListener('pointerdown',e=>{if(!plusButton.contains(e.target)&&!plusMenu.contains(e.target))dismissMenu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!plusMenu.hidden){dismissMenu();plusButton.focus()}});
document.addEventListener('focusin',e=>{if(!plusMenu.hidden&&!plusButton.contains(e.target)&&!plusMenu.contains(e.target))dismissMenu()});
window.addEventListener('resize',positionMenu);document.addEventListener('scroll',positionMenu,true)
