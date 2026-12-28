// Las solicitudes de IA se procesan en Cloudflare. El historial vive en IndexedDB.
const profiles=['flash','plus','pro']
const uuid=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/i.test(x)
const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
function check(ok,why='Solicitud no válida.',code=400){
 if(!ok)throw Object.assign(new Error(why),{code})
}
async function visitor(request,env){
 const db=env.DB, time=Date.now(), bucket=Math.floor(time/60000), day=Math.floor(time/86400000)
 const ip=request.headers.get('CF-Connecting-IP')||'local'
 const {salt}=await db.prepare('INSERT INTO daily(day,salt) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET day=excluded.day RETURNING salt').bind(day,crypto.randomUUID()).first()
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+ip))
 const id=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
 const q='INSERT INTO traffic(bucket,visitor,calls) VALUES(?,?,1) ON CONFLICT(bucket,visitor) DO UPDATE SET calls=calls+1 WHERE calls<? RETURNING calls'
 const [personal,global]=await db.batch([
  db.prepare(q).bind(bucket,id,8),
  db.prepare(q).bind(bucket,'all',40),
  db.prepare('DELETE FROM traffic WHERE bucket<?').bind(bucket-2),
  db.prepare('DELETE FROM active_work WHERE expires<?').bind(time),
  db.prepare('DELETE FROM daily WHERE day<?').bind(day)
 ])
 check(personal.results.length&&global.results.length,'Demasiadas consultas en este minuto. Vuelve a intentarlo en un minuto.',429)
 return id
}
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  try{
   if(url.pathname==='/estado')return reply(cloudState(env))
   if(url.pathname==='/inspect')return reply({error:'El análisis multimedia requiere la edición local. En la web puedes adjuntar una imagen y pedir cambios.'},422)
   if(url.pathname==='/infer'){
    check(request.method==='POST'&&request.headers.get('Origin')===url.origin&&request.headers.get('X-VetaNimbo')==='1'&&request.headers.get('Content-Type')==='application/json','Solicitud rechazada.',403)
    check(Number(request.headers.get('Content-Length')||0)<1800000,'Mensaje demasiado largo.',413)
    check(env.AI&&env.DB,'Motor temporalmente desconectado.',503)
    return await inference(request,env,await visitor(request,env))
   }
   if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/media/')||url.pathname==='/mcp')return reply({error:'Ruta no disponible.'},404)
   return env.ASSETS.fetch(request)
  }catch(e){
   const code=Number(e.code)
   return code>=400&&code<=599?reply({error:e.message},code):reply({error:'El servicio está ocupado. Vuelve a intentarlo en un momento.'},503)
  }
 }
}
