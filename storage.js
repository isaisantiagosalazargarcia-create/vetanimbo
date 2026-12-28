// Almacén local por origen. El control de revisión ocurre dentro de la transacción.
const opened = new Promise((resolve,reject) => {
 const r=indexedDB.open('vetanimbo-public',1)
 r.onupgradeneeded=()=>{
  for(const name of ['chats','files','settings']) r.result.createObjectStore(name)
 }
 r.onerror=()=>reject(r.error)
 r.onsuccess=()=>resolve(r.result)
})
async function transact(name,mode,action){
 const database=await opened
 return new Promise((resolve,reject)=>{
  const tx=database.transaction(name,mode)
  let result
  tx.oncomplete=()=>resolve(result)
  tx.onabort=()=>reject(tx.error||Error('No hay espacio disponible para guardar.'))
  action(tx.objectStore(name),v=>{result=v})
 })
}
const loadItem=(name,k)=>transact(name,'readonly',(store,done)=>{
 const r=store.get(k);r.onsuccess=()=>done(r.result)
})
const db={
 get:k=>loadItem('settings',k),
 chat:id=>loadItem('chats',id),
 list:()=>transact('chats','readonly',(store,done)=>{
  const r=store.getAll()
  r.onsuccess=()=>done(r.result.map(({turns,...meta})=>meta).sort((a,b)=>b.updated-a.updated))
 }),
 commit:(name,key,data,field,version)=>transact(name,'readwrite',(store,done)=>{
  const r=store.get(key)
  r.onsuccess=()=>{
   const ok=(r.result?.[field]??0)===version
   if(ok){if(data===null)store.delete(key);else store.put(data,key)}
   done({meta:{changes:ok?1:0}})
  }
 })
}
const bucket={
 put:(k,bytes)=>transact('files','readwrite',s=>s.put(new Blob([bytes],{type:'image/png'}),k)),
 delete:keys=>transact('files','readwrite',s=>keys.forEach(k=>s.delete(k))),
 get:async k=>{const body=await loadItem('files',k);return body?{body}:null}
}
const imageURLs=new Map()
async function imageURL(id){
 if(!imageURLs.has(id)){
  const blob=await loadItem('files','browser/'+id)
  if(!blob)throw Error('No se encontró la imagen en este navegador.')
  if(!imageURLs.has(id))imageURLs.set(id,URL.createObjectURL(blob))
 }
 return imageURLs.get(id)
}
async function localRequest(path,options){
 const request=new Request(new URL(path,location.origin),options)
 try{return await handle(request,{DB:db,BUCKET:bucket,local:false})}
 catch(e){
  const code=Number(e.code)
  if(code>=400&&code<600)return reply({error:e.message},code)
  if(e instanceof DOMException)return reply({error:'No se pudo usar el almacenamiento de este navegador. Revisa los permisos y el espacio disponible.'},507)
  throw e
 }
}
return {request:localRequest,imageURL}

