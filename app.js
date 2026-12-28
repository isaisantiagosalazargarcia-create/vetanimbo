const $=id=>document.getElementById(id),html=(tag,cls,txt)=>{let x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x};
const icons={
 clip:'M20 11 11 20a6 6 0 0 1-8-8L13 2a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3L16 5',
 folder:'M3 6Q3 4 5 4h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2z',
 grid:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
 up:'M6 15l6-6 6 6',file:'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h5',
 check:'M4 12l5 5L20 6',star:'M12 3Q12 12 3 12Q12 12 12 21Q12 12 21 12Q12 12 12 3z',
 settings:'M3 7h6 M13 7h8 M9 4v6 M3 17h12 M15 14v6 M19 17h2',

 plus:'M12 5v14M5 12h14',search:'M20.5 20.5 16 16 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
 panel:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2 M9 4v16',
 memory:'M12 3 3 8l9 5 9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',book:'M5 3h14v18H5z M8 3v18 M11 8h5 M11 12h3',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v5 M12 7v.3',more:'M5 12h.5 M12 12h.5 M19 12h.5',
 chat:'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 3V6q0-2 2-2z',image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 17l5-5 3 3 4-4 6 6 M10 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 down:'M6 9l6 6 6-6',send:'M12 20V4M5 11l7-7 7 7',stop:'M6 6h12v12H6z',close:'M6 6l12 12M6 18 18 6',edit:'M14 5l5 5 M4 20l5-1L21 7l-4-4L5 15z',
 code:'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',idea:'M9 21h6 M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z',
 copy:'M8 8h12v13H8z M4 16H3V3h12v1',again:'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
 pen:'M4 19 6 11 15 2 22 9 13 18z M4 19l6-6 M10 13a1 1 0 1 1 2-2 1 1 0 1 1-2 2'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
const logo='<svg aria-hidden="true" viewBox="0 0 36 36" class="mark"><path fill="#bba8ff" d="M1 8Q3 5 8 5h3l8 15 5-10q2-5 8-5h3L21 31h-6z"/><path fill="#72bafa" d="M2 8h8l9 16-4 7z"/><path fill="#ece6ff" d="M14 5h9l-4.5 8z"/></svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)));
document.querySelectorAll('[data-logo]').forEach(e=>e.innerHTML=logo);
const labels={flash:'Veta-Flash 1.2',plus:'Veta-Plus 1.3',pro:'Veta-Pro 1.4'};
const readPref=(key,d='')=>{try{return localStorage.getItem('vn.'+key)??d}catch{return d}};
function pref(key,v){try{localStorage.setItem('vn.'+key,v)}catch{}}
let profile={revision:0,memory:'',examples:[]},chats=[],active=null,initial=true,loadId=0,sending=false,toaster=null;
let model=Object.hasOwn(labels,readPref('model'))?readPref('model'):'plus';
let tree={spaces:[{name:'Personal',id:'home'}],projects:[],revision:0},folder=readPref('folder','home'),local=false,cloudOK=readPref('privacy2')==='1';
let speed='',reference=null,manual='',attachment=null,abort=null,online=false;

async function api(route,body){
 let res=await archive.request('/api/'+route,body?{method:'POST',headers:{'Content-Type':'application/json','X-VetaNimbo':'1'},body:JSON.stringify(body)}:{cache:'no-store'});
 const value=await res.json().catch(()=>({error:'No se pudo leer el archivo local.'}));
 if(value.error)throw Object.assign(Error(value.error),{code:res.status});return value
}
const post=data=>api('do',data);
function toast(t){$('flash').textContent=t;$('flash').hidden=false;clearTimeout(toaster);toaster=setTimeout(()=>$('flash').hidden=true,5000)}
const msg=e=>e?.message||'No se pudo conectar. Inténtalo de nuevo.';
function run(f){return async()=>{try{await f()}catch(e){if($('modal').open)$('modalError').textContent=msg(e);else toast(msg(e))}}}
function btn(label,fn,cls='',symbol=''){const b=html('button',cls,label);if(symbol)b.insertAdjacentHTML('afterbegin',icon(symbol));b.onclick=run(fn);return b}
function modal(title){$('modal').classList.remove('catalog','tool','gameModal','meshModal','previewModal');$('heading').textContent=title;$('modalError').textContent='';$('content').replaceChildren();if(!$('modal').open)$('modal').showModal();return $('content')}
function closeModal(){$('modal').close()}
$('close').onclick=closeModal;
function actions(...items){const a=html('div','actions');a.append(...items);return a}
function saveFile(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:text instanceof Uint8Array?'application/octet-stream':name.endsWith('.html')?'text/html;charset=utf-8':'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function confirmStep(title,detail,label,fn,danger=false){
 const root=modal(title);root.append(html('p','',detail),actions(btn('Volver',closeModal),btn(label,async()=>{closeModal();await fn()},danger?'danger':'solid')))
}
function question(txt,fn){
 const root=modal(txt);let input=html('input');input.value=active.title;input.maxLength=90;
 root.append(input,actions(btn('Guardar',()=>fn(input.value),'solid')));input.focus();input.select()
}
const onMobile=()=>matchMedia('(max-width:760px)').matches;
$('toggle').onclick=()=>document.body.classList.toggle(onMobile()?'show':'collapsed');$('collapse').onclick=()=>{document.body.classList.remove('show');if(!onMobile())document.body.classList.add('collapsed')};$('veil').onclick=()=>document.body.classList.remove('show');
$('memory').onclick=()=>{
 let root=modal('Memoria'),input=html('textarea');input.value=profile.memory;input.rows=6;input.maxLength=1000;input.placeholder='Ej. Prefiero explicaciones breves en español y ejemplos en Luau.';
 root.append(html('p','','Se aplican a tus conversaciones de texto en todos los espacios. Deja el campo vacío para borrarlas.'),input,actions(btn('Guardar memoria',async()=>{profile=await post({action:'memory',memory:input.value,revision:profile.revision});closeModal();toast('Memoria actualizada')},'solid')))
};
function teach(t){
 let root=modal('Corregir respuesta'),a=html('textarea'),b=html('textarea');a.rows=2;b.rows=6;a.maxLength=600;b.maxLength=1200;a.value=t.ask.slice(0,600);b.value=t.answer.slice(0,1200);
 root.append(html('p','','Guarda un ejemplo para consultas similares. Se usará como referencia en tus siguientes preguntas. Revisa el texto antes de guardar.'),html('small','','Pregunta de ejemplo · 600 caracteres'),a,html('small','','Respuesta correcta · 1,200 caracteres'),b,actions(btn('Guardar ejemplo',async()=>{profile=await post({action:'teach',revision:profile.revision,ask:a.value,answer:b.value});closeModal();toast('Ejemplo guardado')},'solid')))
}
function lab(){
 let root=modal('Correcciones');
 root.append(html('p','','VetaNimbo busca ejemplos parecidos al responder. Entrenar un modelo con estos datos es un paso separado.'));
 if(!profile.examples.length)root.append(html('p','muted','Usa Corregir debajo de una respuesta para guardar tu primer ejemplo.'));
 else root.append(btn('Descargar ejemplos · JSONL',()=>saveFile('ejemplos.jsonl',profile.examples.map(x=>JSON.stringify({messages:[{role:'user',content:x.ask},{role:'assistant',content:x.answer}]})).join('\n')+'\n'),'solid'));
 for(const x of profile.examples){
 let div=html('div','example',x.ask);div.append(html('small','',x.answer),btn('Quitar',async()=>{profile=await post({action:'forget',revision:profile.revision,example:x.id});lab()},'danger'));root.append(div)
 }
}
// The wave is drawn entirely in this canvas. Suspend it while reading a thread.
function wave(){
 const el=$('orb'),ctx=el.getContext('2d'),low=matchMedia('(prefers-reduced-motion: reduce)');
 let prev=-1e4;
 const paths=[['#7198ff','#9d7dff','#e6b6ff'],['#548eff','#bfa3ff','#ff9bde'],['#4f7bff','#7555ff','#c589ff']].map(colors=>{
  const grad=ctx.createLinearGradient(60,0,1380,0);
  for(const [i,v] of [[0,'#607aff00'],[.2,colors[0]],[.5,colors[1]],[.8,colors[2]],[1,'#d899ff00']])grad.addColorStop(i,v);
  return grad
 });
 function frame(ms){
  if(ms-prev<55||document.hidden||$('hero').hidden||low.matches&&prev>0)return;
  prev=ms;const t=low.matches?0:ms/3500;
  ctx.clearRect(0,0,1440,432);ctx.globalCompositeOperation='lighter';
  for(let band=0;band<3;band++){
   ctx.strokeStyle=paths[band];
   for(let line=0;line<35;line++){
    const u=line/34-.5;ctx.beginPath();
    for(let x=60;x<=1380;x+=6){
     const z=(x-720)/660,A=Math.exp(-z*z*4.5),k=t+band*2.13;
     const y=213+A*(98*Math.sin(6*z+1.4*band+.53*Math.sin(k)+u*1.8)+42*Math.cos(9.1*z+2*band+.41*Math.cos(t)+u)+u*71)+26*Math.cos(3*z+band+u+t*.55);
     ctx.lineTo(x,y)
    }
    ctx.globalAlpha=.185+.3*(.5+u)**4;
    ctx.lineWidth=line===34?2.3:1.1;ctx.stroke()
   }
  }
  ctx.fillStyle='#ccc1ff';for(let i=1;i<=89;i++){
   const x=720+Math.sin(i*718.4)*572,y=215+Math.cos(i*41.22)*154+9*Math.sin(t+i);
   ctx.globalAlpha=(.22+.18*Math.cos(i+t*3))*(1-Math.abs(x-720)/610);
   ctx.beginPath();ctx.arc(x,y,i%4===0?2.1:1.2,0,Math.PI*2);ctx.fill()
  }
 }
 frame(1);setInterval(()=>{if(!low.matches&&!document.hidden&&!$('hero').hidden)requestAnimationFrame(frame)},65)
}
wave();
