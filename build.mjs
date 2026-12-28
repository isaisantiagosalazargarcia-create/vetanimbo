import fs from 'node:fs'
import {Script} from 'node:vm'
import {spawnSync} from 'node:child_process'
const read=f=>fs.readFileSync(f,'utf8')
const out=(f,s)=>fs.writeFileSync('dist/'+f,s)
fs.mkdirSync('dist',{recursive:true})
const bundle=files=>files.split(' ').map(f=>read(f).replace(/^import .*|^export \{.*$/gm,'').replaceAll('export const','const').replaceAll('export function','function')).join('\n')
const head='criterio.mjs volume.mjs sculpt.mjs figure.mjs'
const db=bundle('computations.js responses.js knowledge.mjs skills.js api.js storage.js')
const ui=bundle('app.js tools.js studio.js glb-report.js media.js visual.js selector.js attachments.js preview.js geometry.js vehicle.js aircraft.js objects.js figurine.js light.js loft.js models.js design.js report.js rooms.js route3d.js intent.js editing.js music.js chat.js')
const client='(()=>{\nconst pulseSource='+JSON.stringify(read('pulso.html'))+';\n'+bundle(head+' artifact.mjs work.mjs')+'\nconst archive=(()=>{\n'+db+'\n})();\n'+ui+'\n})()'
const mesh=bundle('volume.mjs sculpt.mjs geometry.js figurine.js light.js loft.js design.js intent.js rig-worker.js')
const worker=bundle(head+' safety.mjs arcade.mjs climb.mjs knowledge.mjs references.mjs detalle.mjs portada.mjs binding.js remote.js pages.js')
new Script(client);new Script(mesh)
const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:worker})
if(check.status)throw Error(check.stderr.toString())
out('index.html',read('index.html').replace('/*STUDIO*/',()=>read('studio.css')))
out('veta.js',client)
out('malla.js',mesh)
out('_worker.js',worker)
out('_routes.json',JSON.stringify({version:1,include:['/estado','/infer','/inspect','/api/*','/media/*','/mcp'],exclude:[]}))
out('_headers',`/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; frame-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' blob:; worker-src 'self' blob:; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'
/veta.js
  Cache-Control: public, max-age=0, must-revalidate
/malla.js
  Cache-Control: public, max-age=0, must-revalidate
`)
out('robots.txt','User-agent: *\nAllow: /\nDisallow: /infer\n')
out('404.html','<!doctype html><html lang="es"><meta charset="utf-8"><title>VetaNimbo</title><p>Página no encontrada. <a href="/">Abrir VetaNimbo</a></p></html>')
for(const name of ['portada.png','icono.png'])if(fs.existsSync(name))fs.copyFileSync(name,'dist/'+name)
if(process.env.VETA_DB_ID){
 if(!/^[0-9a-f-]{36}$/.test(process.env.VETA_DB_ID))throw Error('VETA_DB_ID inválido')
 fs.writeFileSync('wrangler.json',JSON.stringify({
  name:'vetanimbo',pages_build_output_dir:'./dist',compatibility_date:'2025-11-01',
  ai:{binding:'AI'},d1_databases:[{binding:'DB',database_name:'vetanimbo-cuota',database_id:process.env.VETA_DB_ID}]
 },null,2))
}
console.log('Compilación completa en dist/')
