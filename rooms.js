// Work stays with the originating conversation, including its unsent attachment and stop button.
const rooms=[];
function makeRoom(chat=null,target=folder){
 return {chat,folder:chat?.folder||target,draft:null,next:null,job:null,notice:null,unread:false,model,effort,scroll:null}
}
let room=makeRoom();
rooms.push(room)
function captureDraft(){return {text:$('ask').value,manual,style,shape,attachment,speed,reference}}
function keepRoom(){
 room.chat=active;room.folder=folder;room.draft=captureDraft();room.model=model;room.effort=effort;
 room.scroll=$('feed').scrollTop;
}
function roomTitle(r){
 const s=r.chat?.title||r.job?.title||(room===r?$('ask').value:r.draft?.text)||r.draft?.attachment?.name;
 return s?.trim().replace(/\s+/g,' ').slice(0,70)||'Nuevo chat'
}
function drawRooms(){
 const root=$('rooms');root.replaceChildren();root.hidden=rooms.length<2;
 const holder=html('div','roomList');holder.setAttribute('role','tablist');holder.ariaLabel='Chats abiertos';
 for(const r of rooms){
  const el=html('div','roomTab'+(r===room?' current':'')),title=roomTitle(r);
  const switcher=btn('',()=>switchRoom(r),'roomGo');
  switcher.setAttribute('role','tab');switcher.setAttribute('aria-selected',String(r===room));switcher.title=title;
  switcher.append(html('span','clip',title));
  if(r.job||r.unread||r.notice){
   const dot=html('i',r.job?(r.job.waiting?'roomWaiting':'roomRunning'):r.notice?'roomWarning':'roomDone');
   dot.title=dot.ariaLabel=r.job?(r.job.waiting?'Esperando el motor':'En curso'):r.notice?'Revisar mensaje':'Respuesta lista';
   switcher.prepend(dot)
  }
  el.append(switcher);
  const close=btn('',()=>closeRoom(r),'roomClose','close');close.title=close.ariaLabel='Cerrar pestaña de '+title;
  el.append(close);holder.append(el)
 }
 const add=btn('',()=>selectFolder(space().id),'roomAdd','plus');add.title=add.ariaLabel='Abrir otro chat';
 root.append(holder,add);
 const selected=holder.querySelector('.current');
 if(selected)holder.scrollLeft=Math.max(0,selected.offsetLeft+selected.offsetWidth-holder.clientWidth+6)
}
function restoreDraft(r){
 const d=r.draft;manual=d?.manual||'';style=d?.style||'';shape=d?.shape||'';attachment=d?.attachment||null;speed=d?.speed||'';reference=d?.reference||null;
 $('ask').value=d?.text||'';$('ask').readOnly=false;resize()
}
function switchRoom(target,keep=true){
 if(!rooms.includes(target))return;
 ++loadId;closeModal();closeSelector();dismissMenu();document.body.classList.remove('show');
 if(keep)keepRoom();
 room=target;room.unread=false;active=room.chat;folder=room.folder;
 if(project())expandProject(folder);
 model=room.model;effort=room.effort;syncSelector();
 sending=!!room.job;abort=room.job?.controller||null;restoreDraft(room);
 display(active);
 const pending=room.job?.node||room.notice;
 if(pending){showFeed(true);$('turns').append(pending)}
 drawRooms();controls();
 requestAnimationFrame(()=>{if(room!==target)return;if(target.scroll!==null&&!target.job&&!target.notice)$('feed').scrollTop=target.scroll;else scroll()});
 if(!onMobile()&&!sending)$('ask').focus()
}
function closeRoom(r){
 if(r.job)return toast('Puedes cambiar de pestaña mientras termina. Para cerrarla, detén su respuesta.');
 const d=r===room?captureDraft():r.draft;
 const remove=()=>{
  if(!rooms.includes(r)||r.job)return;
  
  const index=rooms.indexOf(r);rooms.splice(index,1);
  if(!rooms.length)rooms.push(makeRoom(null,space().id));
  if(r===room)switchRoom(rooms[Math.max(0,index-1)],false);else drawRooms()
 };
 if(r.next||d?.text?.trim()||d?.attachment||d?.reference)return confirmStep('¿Descartar borrador?','El chat guardado seguirá en el historial.','Cerrar pestaña',remove,true)
 remove()
}
function startRoom(chat,target){
 const old=chat&&rooms.find(r=>r.chat?.id===chat.id);
 if(old){if(!old.job&&chat.rev>old.chat.rev)old.chat=chat;return switchRoom(old)}
 const empty=!room.next&&!room.chat&&!room.job&&!room.notice&&!$('ask').value.trim()&&!attachment&&!reference;
 const next=makeRoom(chat,target);
 if(empty)rooms.splice(rooms.indexOf(room),1,next);else rooms.push(next);
 switchRoom(next,!empty)
}
function notifyRoom(r){
 if(room!==r){r.unread=true;navigation();drawRooms()}
}
function deleteRooms(id){
 for(const r of [...rooms]){
  if(r.draft?.reference?.id===id)r.draft.reference=null;
  if(r.chat?.id===id)rooms.splice(rooms.indexOf(r),1)
 }
 if(!rooms.length)rooms.push(makeRoom(null,space().id));
 if(!rooms.includes(room))switchRoom(rooms.at(-1),false);else drawRooms()
}
function referencePicker(){
 if(sending)return;
 const root=modal('Usar otro chat'),field=html('input'),list=html('div');
 field.placeholder='Buscar en '+space().name;
 const source=room;
 function populate(){
  const query=field.value.toLowerCase()
  const options=chats.filter(c=>inSpace(c)&&c.id!==active?.id&&(!query||c.title.toLowerCase().includes(query)))
  renderHistoryPage(list,options,c=>btn(c.title,()=>{
   if(source!==room||sending)return;
   reference={id:c.id,title:c.title};manual='chat';closeModal();resize();$('ask').focus()
  },'nav','chat'));
  if(!options.length)list.append(html('p','muted','No hay otro chat guardado en este espacio.'))
 }
 root.append(html('p','','El siguiente mensaje usará los últimos intercambios de texto del chat elegido. Los archivos originales quedan en su conversación.'),field,list);
 field.oninput=populate;populate();field.focus()
}
// Only surface real operations. Token content and unfinished formatting stay hidden.
function activityView(target){
 const main=html('span','glint'),history=html('div','activityLog');
 const toggle=btn('',()=>{history.hidden=!history.hidden;toggle.setAttribute('aria-expanded',String(!history.hidden))},'activityToggle');
 history.hidden=true;toggle.setAttribute('aria-expanded','false');
 toggle.title='Ver actividad de la respuesta';toggle.append(main);toggle.insertAdjacentHTML('beforeend',icon('down'));
 target.replaceChildren(toggle,history);
 let last='';
 return text=>{
  if(!text||text===last)return;
  if(last&&last!=='Pensando…'&&last!=='Esperando el motor local…'){
   const line=html('div','activityStep',last.replace(/…$/,''));line.insertAdjacentHTML('afterbegin',icon('check'));history.append(line)
  }
  last=text;main.textContent=text;toggle.lastElementChild.hidden=!history.childElementCount;
  toggle.disabled=!history.childElementCount
 }
}
let widthAtLastLayout=0;
new ResizeObserver(entries=>{
 const width=entries[0].contentRect.width;
 if(width===widthAtLastLayout)return;
 widthAtLastLayout=width;
 const holder=$('rooms').querySelector('.roomList'),selected=holder?.querySelector('.current');
 if(selected)holder.scrollLeft=Math.max(0,selected.offsetLeft+selected.offsetWidth-holder.clientWidth+6)
}).observe($('rooms'));
