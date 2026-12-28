import {vetaScore} from './criterio.mjs'
export function siteTask(b){
 if(b.work!=='web'||b.attached||b.kind!=='chat')return false
 const q=b.messages?.at(-1)?.content||''
 if(!q||q.length>1600||/\b(?:backend|carrito|formulario|checkout|precio|registro|login|react|api|servidor|base de datos|juego|calculadora|dashboard|galer[ií]a|portafolio|modifica|cambia|agrega|corrige)\b/i.test(q))return false
 return /\b(?:landing|presenta\w*|promoci\w*|anunciar|dar a conocer|lanzamiento|publicitar|mostrar (?:funciones|beneficios))\b/i.test(q)&&vetaScore('portada',q)>.65
}
export function landingTopics(ask){
 const tags=[[/\b(?:3d|glb|tridimensional\w*)\b/i,'modelos 3D estáticos en GLB'],[/\b(?:c[oó]digo|programaci[oó]n|programar|html)\b/i,'código HTML con vista previa'],[/\b(?:im[aá]gen(?:es)?|ilustraciones)\b/i,'imágenes a partir de texto'],[/\b(?:b[uú]squeda\w*|busca\w*|fuentes|investiga\w*|consultas)\b/i,'definiciones de Wikipedia con fuente enlazada'],[/\bm[uú]sica\b/i,'música instrumental en WAV'],[/\broblox\b/i,'revisión de scripts en Roblox Studio']]
 const selected=tags.filter(([rx])=>rx.test(ask)).map(([,name])=>name)
 return selected.length===4?selected:undefined
}
export function buildLanding(plan,ask,showcase=[]){
 if(plan?.capability0)plan={...plan,features:Array.from({length:4},(_,i)=>plan['capability'+i])}
 if(landingTopics(ask)&&Array.isArray(plan?.features)){
  const content=plan.features.map(f=>[f?.label,f?.detail,f?.example].join(' ')).join(' ')
  if(landingTopics(ask).every(t=>!t.includes('Roblox')&&!t.includes('WAV'))&&
   ![/3d|glb|tridimensional/i,/html|c[oó]digo|programa/i,/im[aá]gen|ilustra/i,/wikipedia|fuente|b[uú]squeda|definici[oó]n/i].every(rx=>rx.test(content)))throw Error('Faltan funciones del producto en la página.')
 }

 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 if(!plan||!Array.isArray(plan.features)||plan.features.length!==4||
 ![plan.brand,plan.headline,plan.intro,...plan.features.flatMap(f=>[f?.label,f?.detail,f?.example])].every(x=>typeof x==='string'&&x.trim().length>=2&&x.length<400))throw Error('El plan de la página quedó incompleto.')
 const brand=escape(plan.brand.trim()),headline=escape(plan.headline.trim().replace(/^[¡¿]+|[?!.]+$/g,'')),intro=escape(plan.intro)
 const colors={iris:['#bfa4ff','#6878ff'],rose:['#ffa5c7','#cf6dff'],aqua:['#87edda','#4f9fff'],citrus:['#dcfa92','#ff985c']}
 const pick=/violeta|morado|lila/i.test(ask)?'iris':/verde|naranja/i.test(ask)?'citrus':/azul|turquesa/i.test(ask)?'aqua':/rosa/i.test(ask)?'rose':plan.tone
 const [c1,c2]=Object.hasOwn(colors,pick)?colors[pick]:colors.iris
 const shape=['orbit','wave','bloom'].indexOf(plan.visual)+1
 const still=/sin (?:efectos|animaciones|movimiento)/i.test(ask)
 const app=/^vetanimbo$/i.test(plan.brand.trim())
 const features=plan.features.map(({label,detail,example},i)=>`<button class="item" aria-pressed="${i===0}"><span>0${i+1}</span>${escape(label)}<b>↗</b></button>`).join('')
 const examples=plan.features.map(({label,detail,example},i)=>`<article ${i?'hidden':''}><small>${escape(label)}</small><p>${escape(detail)}</p><blockquote>${escape(example)}</blockquote></article>`).join('')
 const action=app?'<a class="pill" href="https://vetanimbo.pages.dev" rel="noopener noreferrer" target="_blank">Abrir VetaNimbo ↗</a>':'<a class="pill" href="#demo">Ver ejemplos ↘</a>'
 const examplesText=plan.features.map(f=>[f.label,f.example].join('\n')).join('\n\n')
 const download='data:text/plain;charset=utf-8,'+encodeURIComponent(examplesText)
 const samples=showcase.slice(0,6).filter(v=>typeof v.image==='string'&&v.image.length<4600000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v.image)&&typeof v.caption==='string')
 const work=samples.length?'<section id="galeria"><div class="eyebrow">Galería</div><h2>Hecho con '+brand+'</h2><div class="rail">'+samples.map((v,i)=>'<figure><img loading="lazy" src="'+v.image+'" alt="'+escape(v.caption)+'"><figcaption>0'+(i+1)+' &nbsp; / &nbsp; '+escape(v.caption)+'</figcaption></figure>').join('')+'</div><div class="turn"><button id="prevPic" aria-label="Imagen anterior">←</button><span id="which">1 / '+samples.length+'</span><button id="nextPic" aria-label="Imagen siguiente">→</button></div></section>':''
 const use=samples.length?'<a href="#galeria">Galería</a>':''
 return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${brand} — ${headline}</title><style>
:root{--accent:${c1};--second:${c2};--ink:#f8f7f5;--line:#ffffff25;color-scheme:dark;scroll-behavior:smooth}
*{box-sizing:border-box}body{margin:0;background:#0a0b10;color:var(--ink);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif}button,a{color:inherit;cursor:pointer;font:inherit;text-decoration:none;border:0;background:none}a:focus-visible,button:focus-visible{outline:3px solid var(--accent);outline-offset:4px}header,main,footer{width:min(88%,1400px);margin:auto}header,nav,.row,footer,.word{display:flex;align-items:center;justify-content:space-between;gap:28px}header{height:96px;border-bottom:1px solid var(--line);position:relative;z-index:2}nav{font-size:14px}nav>a:not(.pill):hover,footer a:hover,.item:hover{color:var(--accent)}.word{justify-content:flex-start;font-weight:620;font-size:23px;letter-spacing:-.45px;gap:12px}.symbol{width:30px;height:30px;display:grid;align-items:center;transform:skewX(-24deg)}.symbol i{width:90%;height:7px;background:var(--accent);border-radius:3px}.symbol i:nth-child(2){width:63%}.symbol i:nth-child(3){width:36%}.pill{background:var(--ink);border-radius:40px;padding:13px 20px;color:#141419;font-size:14px;font-weight:600;display:inline-flex;align-items:center;gap:25px;transition:.35s}.pill:hover{background:var(--accent);transform:translateY(-3px)}
.hero{position:relative;min-height:clamp(590px,82svh,940px);display:flex;align-items:center;border-bottom:1px solid var(--line);isolation:isolate}.copy{width:53%;padding:80px 0 96px;animation:appear .85s both}small,.eyebrow{font:500 11px ui-monospace,monospace;letter-spacing:.125em;text-transform:uppercase;color:var(--accent)}.eyebrow{display:flex;align-items:center;gap:14px}.eyebrow:before{display:block;content:"";background:currentColor;width:27px;height:1px}
h1,h2,p{margin:0}h1,h2{letter-spacing:-.035em;word-spacing:.035em;font-weight:540;line-height:1.01;text-wrap:balance;overflow-wrap:anywhere}h1{font-size:clamp(52px,6.6vw,116px);margin:30px 0 24px}h1 em{color:var(--accent);font:italic 1.07em/.9 Georgia,serif}p{color:#b9bac6;font-size:clamp(17px,1.45vw,22px);max-width:42ch;line-height:1.5;text-wrap:pretty}.copy p{margin-bottom:34px;animation:appear 1s .12s both}.copy .pill{background:var(--accent);padding:16px 25px;font-size:16px}.copy .pill:hover{background:white}
.scene{position:absolute;right:-5%;width:58%;aspect-ratio:1;z-index:-1;background:radial-gradient(closest-side,color-mix(in srgb,var(--second) 13%,transparent),transparent)}canvas{width:100%;height:100%;display:block;animation:appear 1.1s both}.pause{position:absolute;right:0;bottom:30px;color:#d0cfdb;border:1px solid var(--line);border-radius:40px;font-size:13px;padding:9px 16px}.pause:hover{border-color:var(--accent)}[hidden]{display:none!important}
#demo{padding:95px 0 110px}h2{font-size:clamp(40px,5vw,82px);margin:26px 0 52px}.grid{display:grid;grid-template-columns:1fr 1.1fr;gap:7%;align-items:center}.item{display:flex;align-items:center;gap:22px;text-align:left;width:100%;padding:25px 4px;border-top:1px solid var(--line);font-size:clamp(20px,2vw,33px);letter-spacing:-.017em;transition:.32s}.item:last-child{border-bottom:1px solid var(--line)}.item span{font:13px ui-monospace,monospace;color:#aaaabc}.item b{font-weight:400;margin-left:auto;transition:.4s}.item[aria-pressed=true]{color:var(--accent);padding-left:14px}.item[aria-pressed=true] b{transform:rotate(45deg)}
.stage{background:radial-gradient(ellipse at 100% 130%,color-mix(in srgb,var(--second) 30%,transparent),transparent 65%),#15161e;border:1px solid var(--line);padding:clamp(22px,4vw,64px);border-radius:26px;min-height:365px;display:flex;flex-direction:column;justify-content:space-between;gap:25px}.stage p{margin:18px 0;color:white;font-size:clamp(20px,2vw,30px);letter-spacing:-.011em}.stage article{animation:appear .45s both}blockquote{margin:24px 0 0;padding:15px 20px;border-left:2px solid var(--accent);background:#09091266;font-size:17px;color:#dddee6}.row button{border-bottom:1px solid var(--accent);padding:4px 0}.row{font-size:14px}.row span{color:var(--accent)}footer{border-top:1px solid var(--line);padding:38px 0 58px;color:#bcbdcc;font-size:14px}footer .word{color:white}
@keyframes appear{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@media(max-width:780px){header{height:74px}nav>a:not(.pill){display:none}.word{font-size:19px;gap:8px}.eyebrow{font-size:10px;letter-spacing:.06em;gap:7px}.eyebrow:before{width:12px}header{gap:8px}.symbol{width:23px;height:26px}.pill{font-size:12px;padding:12px 14px}.hero{display:block;min-height:auto}.copy{width:100%;padding:64px 0 0}.scene{position:relative;width:107%;right:3.5%;margin:-16px 0 18px}.pause{bottom:12px}.grid{grid-template-columns:1fr;gap:32px}#demo{padding:65px 0}.stage{min-height:310px}.item{padding:18px 3px}h2{margin-bottom:32px}h1{font-size:clamp(45px,12vw,78px)}footer{padding:30px 0}.row{gap:12px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
${still?'*{animation:none!important;transition:none!important;scroll-behavior:auto!important}':''}
#galeria{padding-bottom:65px}.rail{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:18px;scrollbar-width:none}.rail figure{position:relative;flex:0 0 80%;scroll-snap-align:center;margin:0;isolation:isolate;overflow:hidden;border-radius:25px;background:#14161e;min-height:320px}.rail img{display:block;width:100%;height:clamp(305px,48vw,630px);object-fit:contain;transition:transform .6s}.rail figure:hover img{transform:scale(1.035)}figcaption{font-size:clamp(12px,1.5vw,18px);padding:18px 22px;background:#171924}.turn{display:flex;justify-content:flex-end;align-items:center;gap:16px;padding:18px 0}.turn button{border:1px solid var(--line);border-radius:50%;height:44px;width:44px}.turn button:hover{background:var(--accent);color:#111}.turn span{font:13px ui-monospace,monospace}.export{display:flex;gap:18px;align-items:center;justify-content:space-between;margin-bottom:74px;border:1px solid var(--line);padding:clamp(22px,4vw,68px);border-radius:24px;background:linear-gradient(110deg,color-mix(in srgb,var(--accent) 9%,transparent),transparent)}.export h2{font-size:clamp(25px,3.1vw,54px);margin:13px 0 0}.export .pill{flex-shrink:0}@media(max-width:710px){.export{align-items:start;flex-direction:column}.rail figure{flex-basis:96%}}
</style></head><body id="inicio"><header><a class="word" href="#inicio"><span aria-hidden="true" class="symbol"><i></i><i></i><i></i></span>${brand}</a><nav><a href="#demo">Funciones</a>${use}${action}</nav></header>
<main><section class="hero"><div class="copy"><div class="eyebrow">${brand} &nbsp; / &nbsp; ${app?'Inteligencia artificial':'Presentación'}</div><h1>${headline.split(' ').slice(0,-1).join(' ')} <em>${headline.split(' ').at(-1)}.</em></h1><p>${intro}</p><a class="pill" href="#demo">Explorar funciones <span>↓</span></a></div><div class="scene"><canvas aria-hidden="true" width="950" height="950"></canvas></div><button class="pause" ${still?'hidden':''}>Ⅱ &nbsp; Pausar movimiento</button></section>
<section id="demo"><div class="eyebrow">Funciones</div><h2>Explora ${brand}</h2><div class="grid"><div>${features}</div><div class="stage"><div aria-live="polite">${examples}</div><div class="row"><button id="copy">Copiar ejemplo</button><span role="status"></span><button id="next">Siguiente →</button></div></div></div></section>${work}<section class="export"><div><div class="eyebrow">${brand} &nbsp; / &nbsp; 04 ejemplos</div><h2>Prueba los cuatro ejemplos</h2></div><a class="pill" href="${download}" download="ejemplos.txt">Descargar ejemplos ↓</a></section></main><footer><a class="word" href="#inicio">${brand}</a><a href="#inicio">Volver arriba ↑</a></footer>
<script>
(()=>{
const $=s=>document.querySelector(s),items=[...document.querySelectorAll('.item')],articles=[...document.querySelectorAll('article')]
const rail=$('.rail')
if(rail){
 const step=()=>rail.firstElementChild.getBoundingClientRect().width+18
 const current=()=>Math.round(rail.scrollLeft/step())
 const move=by=>rail.scrollTo({left:step()*((current()+by+rail.children.length)%rail.children.length),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches||${still}?'instant':'smooth'})
 $('#prevPic').onclick=()=>move(-1)
 $('#nextPic').onclick=()=>move(1)
 rail.addEventListener('scroll',()=>{$('#which').textContent=(current()+1)+' / '+rail.children.length},{passive:true})
}
let idx=0
function select(n){idx=n;items.forEach((el,i)=>{el.setAttribute('aria-pressed',String(n===i));articles[i].hidden=n!==i});$('[role=status]').textContent=(n+1)+' / '+items.length}
items.forEach((el,i)=>el.onclick=()=>select(i));select(0)
$('#next').onclick=()=>select((idx+1)%items.length)
$('#copy').onclick=async()=>{const b=articles[idx].querySelector('blockquote');try{await navigator.clipboard.writeText(b.textContent);$('[role=status]').textContent='Copiado'}catch{const r=document.createRange();r.selectNodeContents(b);getSelection().removeAllRanges();getSelection().addRange(r);$('[role=status]').textContent='Seleccionado'}}
const c=$('canvas'),g=c.getContext('2d'),toggle=$('.pause'),mode=${shape},motion=matchMedia('(prefers-reduced-motion: reduce)')
let paused=motion.matches||toggle.hidden,t=0,frame=0,px=0,py=0,mx=0,my=0,last=0,visible=true
function draw(){
 const w=c.width,pi=Math.PI*2,sin=Math.sin,cos=Math.cos
 g.clearRect(0,0,w,w);g.save();g.translate(w*.5,w*.5);g.rotate(-.3+px*.24)
 const grad=g.createLinearGradient(-320,-245,350,275);grad.addColorStop(0,'${c1}');grad.addColorStop(.38,'#fff');grad.addColorStop(.7,'${c2}');grad.addColorStop(1,'${c1}');g.strokeStyle=grad
 g.globalCompositeOperation='lighter'
 for(let i=0;i<124;i++){
  const a=i*pi/124,phi=a+t*.4,r=246+44*sin(3*phi+t*.7),roll=phi*.5+t*.23+py*.34
  g.globalAlpha=.28+.45*Math.pow(cos(2*a+t),6);g.lineWidth=1.35+1.1*cos(a+t)**2;g.beginPath()
  for(let j=0;j<=120;j++){
   const b=pi*j/120,d=117*cos(b),z=98*sin(b),s=mode===1?1:mode===2?2:3
   const radius=r+d*cos(roll)-z*sin(roll)+24*cos(s*phi+t)
   const x=radius*cos(phi),y=radius*sin(phi)*(.74+py*.09)+(d*sin(roll)+z*cos(roll))*.81+66*sin(s*phi+t*.35)
   if(!j)g.moveTo(x,y);else g.lineTo(x,y)
  }
  g.stroke()
 }
 g.restore()
}
function animate(now){if(!paused&&visible&&!document.hidden){if(now-last>=32){t+=Math.min(50,now-last)*.00046;last=now;px+=(mx-px)*.1;py+=(my-py)*.1;draw()}frame=requestAnimationFrame(animate)}}
function sync(){cancelAnimationFrame(frame);toggle.textContent=paused?'▷  Reanudar movimiento':'Ⅱ  Pausar movimiento';toggle.setAttribute('aria-pressed',String(paused));if(!paused&&visible&&!document.hidden)frame=requestAnimationFrame(animate)}
toggle.onclick=()=>{paused=!paused;sync()}
document.addEventListener('visibilitychange',sync)
motion.addEventListener('change',()=>{paused=motion.matches||toggle.hidden;sync()})
window.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5})
draw();sync()
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(c)
})()
</script></body></html>`
}
