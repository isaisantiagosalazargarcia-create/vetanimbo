// Preview user-chosen HTML in an opaque-origin iframe. Never mount its DOM in the app.
function openHTML(source,label='Vista previa'){
 const root=modal(label),dialog=$('modal')
 dialog.classList.add('previewModal')
 const bar=html('div','previewBar'),stage=html('div','webStage'),field=html('textarea','webEditor'),status=html('div','webStatus')
 status.setAttribute('role','status')
 const note='Entorno aislado · Sin conexión externa · Los cambios se conservan al descargar.'
 let frame,activeCode=source
 field.value=source;field.autocomplete='off';field.spellcheck=false;field.ariaLabel='Editar HTML';field.hidden=true
 function notice(e){
  if(!frame||e.source!==frame.contentWindow||e.data?.kind!=='previewNotice'||typeof e.data.message!=='string')return
  status.classList.add('issue');status.textContent=e.data.message.slice(0,220)
 }
 function launch(){
  frame?.remove()
  frame=html('iframe','webPreview')
  frame.title='Página HTML interactiva'
  frame.setAttribute('sandbox','allow-scripts')
  frame.setAttribute('referrerpolicy','no-referrer')
  frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; payment 'none'")
  const policy="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; object-src 'none'; frame-src 'none'; img-src data: blob:; media-src data: blob:; font-src data:; worker-src 'none'"
  const start='<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="viewport" content="width=device-width,initial-scale=1"><script>'+
   'function reportIssue(message){parent.postMessage({kind:"previewNotice",message},"*")};'+
   'addEventListener("error",e=>reportIssue((e.message||"Error en el script")+" · línea "+e.lineno));'+
   'addEventListener("unhandledrejection",e=>reportIssue(String(e.reason)));'+
   'addEventListener("securitypolicyviolation",e=>reportIssue("La vista aislada bloqueó un recurso externo o no permitido ("+e.violatedDirective+")."));'+
   'addEventListener("click",e=>{const a=e.target.closest?.("a[href]");if(a&&!a.getAttribute("href").startsWith("#")){e.preventDefault();reportIssue("Los enlaces externos se desactivan en la vista previa.")}},true);'+
   '<\/script>'
  // Insert the policy before any content, even if the source has no head.
  activeCode=field.value
  frame.srcdoc='<!doctype html>'+start+activeCode.replace(/^\s*<!doctype\s+html[^>]*>/i,'')
  status.classList.remove('issue');status.textContent=note
  stage.replaceChildren(frame);toggle(false)
 }
 function toggle(editing){
  stage.hidden=editing;field.hidden=!editing;mobile.disabled=editing
  view.classList.toggle('selected',!editing);code.classList.toggle('selected',editing)
  if(editing)field.focus()
 }
 const view=btn('Vista previa',()=>field.value===activeCode?toggle(false):launch(),'selected','play')
 const code=btn('Código',()=>toggle(true),'','code')
 const mobile=btn('Móvil',()=>{const on=stage.classList.toggle('phone');mobile.classList.toggle('selected',on);mobile.setAttribute('aria-pressed',String(on))})
 const runBtn=btn('Reiniciar',launch,'','again')
 field.oninput=()=>{runBtn.textContent='Ejecutar';status.textContent='Cambios sin guardar. Ejecuta para probarlos o descarga el archivo.'}
 bar.append(view,code,mobile,runBtn,btn('Descargar HTML',()=>saveFile('pagina.html',field.value),'','file'))
 root.append(bar,stage,field,status)
 window.addEventListener('message',notice)
 dialog.addEventListener('close',()=>{window.removeEventListener('message',notice);frame?.remove();dialog.classList.remove('previewModal')},{once:true})
 launch()
}
