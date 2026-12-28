function editRequest(text){
 const q=foldIntent(text)
 return /^(?:(?:oye|ahora|porfa|por favor|puedes|quiero que|me) )*(?:edit\w*|modifica\w*|retoca\w*|reemplaza\w*|pon\w*|cambia\w*|quita\w*|elimina\w*|hazl[ao]|transforma\w*|convierte\w*|agrega\w*|anade\w*|desnuda\w*|gira\w*|rota\w*|voltea\w*|invierte\w*|mejora\w*|aplica\w*|dale|sube\w*|baja\w*|blanco y negro|sepia|espejo)\b/.test(q)&&!/\b(?:que ves|dime si|descripcion|codigo|script|como puedo|puedes (?:editar|modificar) imagenes)\b/.test(q)
}
function photoEffect(text){
 const q=foldIntent(text).replace(/[.]+$/,'')
 const m=q.match(/^(?:(?:por favor|ahora|esta imagen|esta foto|la foto|la imagen|ponla|ponlo|ponle|pon|pasa\w*|hazla|convierte\w*|cambia\w*|aplica\w*|dale|filtro|efecto|a|en|de|con|un|el) )*(blanco y negro|escala de grises|sepia|espejo(?: horizontal)?|gira(?:la|r)? 90(?: grados)?|mas brillo|menos brillo|mas contraste)$/)
 if(!m)return ''
 return m[1].startsWith('gira')?'rotate':m[1].startsWith('espejo')?'mirror':({'sepia':'sepia(1)','mas brillo':'brightness(1.2)','menos brillo':'brightness(.8)','mas contraste':'contrast(1.25)'})[m[1]]||'grayscale(1)'
}
async function paintPNG(file,effect='',max=1024){
 const bitmap=await createImageBitmap(file)
 try{
  const scale=Math.min(max/Math.max(bitmap.width,bitmap.height),max===511||max===1152?1:Math.max(1,384/Math.min(bitmap.width,bitmap.height)))
  const w=Math.round(bitmap.width*scale),h=Math.round(bitmap.height*scale)
  if(!w||!h||max!==511&&Math.min(w,h)<384)throw Error('La imagen es muy alargada. Usa una relación entre 1:2.6 y 2.6:1.')
  const canvas=document.createElement('canvas'),rot=effect==='rotate'
  canvas.width=rot?h:w;canvas.height=rot?w:h
  const ctx=canvas.getContext('2d')
  if(rot){ctx.translate(h,0);ctx.rotate(Math.PI/2)}
  else if(effect==='mirror'){ctx.translate(w,0);ctx.scale(-1,1)}
  else if(effect){if(!('filter' in ctx))throw Error('Este navegador no admite filtros.');ctx.filter=effect}
  ctx.drawImage(bitmap,0,0,w,h)
  return canvas.toDataURL('image/png').split(',')[1]
 }finally{bitmap.close()}
}
async function cloudPNG(raw){
 if(!/^(?:iVBORw0KGgo|\/9j\/|UklGR)/.test(raw)||raw.length>7300000)throw Error('Formato de imagen desconocido.')
 const blob=new Blob([Uint8Array.from(atob(raw),c=>c.charCodeAt(0))])
 return paintPNG(blob,'',1152)
}
function changeJob(now){
 const job=room.job,add=$('ask').value.trim()
 if(!job||!add)return
 if(now){
  if(!job.controller)return toast('Terminando el guardado. Usa Enviar después.')
  const draft={...job.draft,text:job.draft.text.trim()+'\nCambio solicitado: '+add}
  if(draft.text.length>(job.type==='image'?1400:16000))return toast('Acorta el cambio para conservar el pedido.')
  job.replacement={origin:room,draft,type:job.type,compare:job.compare}
  room.draft=null;reset();job.controller.abort()
 }else{
  if(room.next)return toast('Ya tienes un mensaje pendiente. Puedes recuperarlo para editarlo.')
  room.next={origin:room,draft:captureDraft()}
  room.draft=null;reset()
 }
 $('ask').focus()
}
function recoverNext(){
 if(!room.next)return
 if($('ask').value.trim()||attachment)return toast('Deja libre el borrador para recuperar el mensaje.')
 room.draft=room.next.draft;room.next=null;restoreDraft(room);$('ask').focus()
}
