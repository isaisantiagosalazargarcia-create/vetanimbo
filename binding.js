// Lista cerrada. Ni el nombre del modelo ni los parámetros de facturación proceden del cliente.
async function remoteCall(model,ai,payload,signal){
 signal.throwIfAborted()
 let input=payload
 if(payload instanceof FormData){
  const form=new Response(payload)
  input={multipart:{body:form.body,contentType:form.headers.get('content-type')}}
 }
 try{
  const result=await ai.run('@cf/'+model,input)
  signal.throwIfAborted()
  return result
 }catch(e){
  if(signal.aborted)throw e
  if(/quota|limit|neuron|429|capacity|free allocation/i.test(String(e.message)))throw Error('Se alcanzó la cuota compartida del motor. Prueba los complementos locales o vuelve más tarde.')
  throw Error('El motor no pudo procesar esta solicitud. Prueba con otro perfil.')
 }
}
