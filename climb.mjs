// Compile a vertical platformer from a bounded level description.
// Positive Y points up. Each new platform must be reachable on the falling arc.
export function climbPlan(b){
 if(b.work!=='arcade')return
 const q=b.messages.at(-1).content.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const previous=b.messages.at(-2)?.content.match(/\/\/ @climb (.*)/)?.[1]
 let base={}
 if(previous&&!/\b(?:otro|nuevo|carros?|naves?)\b/.test(q))try{base=JSON.parse(previous)}catch{}
 if(!base.seed&&(!/\b(salt\w*|trepa\w*|subir|escalar|plataform\w*|jump\w*)\b/.test(q)||!/\b(vertical\w*|infinit\w*|cielo|pisos?|altur\w*|torres?|ascend\w*|plataformas?|nubes?)\b/.test(q)))return
 if(/\b(3d|primera persona|horizontal|local multijugador|no (?:saltes|quiero saltos))\b/.test(q))return
 const floors=q.match(/\b(\d{1,3}) (?:pisos?|niveles?|plataformas?|saltos?)\b/)?.[1]
 const target=floors?Math.max(1,+floors):/infinit|sin fin/.test(q)?0:/meta|cielo|cima/.test(q)?30:Number(base.target)||0
 const speed=/dificil|rapido/.test(q)?1.18:/facil|lento/.test(q)?.84:base.speed===1.18?1.18:base.speed===.84?.84:1
 const theme=/noche|espacio|luna/.test(q)?'luna':/fuego|lava|volcan/.test(q)?'volcan':/cielo|dia|nube/.test(q)?'cielo':['luna','volcan'].includes(base.theme)?base.theme:'cielo'
 const auto=/automatic|rebota/.test(q)?true:/manual/.test(q)?false:!!base.auto
 return {target,speed,theme,auto,seed:(Number(base.seed)>>>0)||crypto.getRandomValues(new Uint32Array(1))[0]||1}
}
export function climbSource(plan){
 return '// @climb '+JSON.stringify(plan)+'\nconst update=('+vertical.toString()+')('+JSON.stringify(plan)+');\nfunction frame(dt){update(dt)}'
}
export function climbGoals(p){
 return {goal:p.target?'Alcanza el piso '+p.target+' sin caer.':'Supera tu récord de altura en un ascenso sin fin.',design:'Plataformas verticales con cámara de seguimiento y fondos a distintas profundidades.',behavior:'Muévete con A y D o las flechas. '+(p.auto?'El personaje salta al aterrizar.':'Salta con espacio, clic o el botón Acción.'),check:'Comprobar entrada, salto, avance vertical, caída y reinicio.'}
}
function vertical(p){
 let seed=p.seed
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const [dark,light,ice,edge]=p.theme==='luna'?['#120f35','#7058bd','#c9fbff','#ac99ff']:p.theme==='volcan'?['#461332','#f67342','#fff7a7','#ffb454']:['#143673','#71cef6','#bafff7','#5ae9e7']
 const scenery=Array.from({length:60},()=>[rng()*960,rng()*620,1+rng()*2])
 let x=480,y=0,v=0,u=0,camera=0,high=0,floor=0,ground=true,last=false,grace=0,buffer=0,sparks=[]
 let steps=[{x:480,y:0,w:450,i:0}]
 const g=1720,jump=706,speed=355*p.speed
 function extend(){
  while(steps.at(-1).y<camera+650){
   const a=steps.at(-1),i=a.i+1
   const rise=80+rng()*37
   const flight=(jump+Math.sqrt(jump*jump-2*g*rise))/g
   const distance=Math.min(173,flight*speed*.69)
   const dir=(a.x>730?-1:a.x<230?1:rng()>.5?1:-1)
   const w=Math.max(104,207/p.speed-i*2)
   steps.push({x:clamp(a.x+dir*(.58+rng()*.42)*distance,115,845),y:a.y+rise,w,i})
  }
  steps=steps.filter(a=>a.y>camera-175)
 }
 extend()
 function lift(){v=jump;ground=false;buffer=grace=0}
 return function(dt){
  const pressed=down("space")||down("up")
  if(pressed&&!last)buffer=.13
  last=pressed
  buffer-=dt;grace=ground?.09:grace-dt
  if((buffer>0||p.auto&&ground)&&grace>0)lift()
  const dir=Number(down("right"))-Number(down("left"))
  u+=(dir*speed-u)*(1-Math.exp(-dt*21))
  x=clamp(x+u*dt,15,945)
  const prev=y
  y+=v*dt-g*dt*dt*.5;v-=g*dt
  ground=false
  if(v<0)for(const a of steps){
   if(prev>=a.y&&y<=a.y&&Math.abs(x-a.x)<a.w/2+10){
    y=a.y;ground=true;v=0
    if(a.i>floor){
     floor=a.i
     for(let n=0;n<10;n++)sparks.push({x,y,u:Math.sin(n*2.4)*88,v:35+n*12,t:.38})
    }
    break
   }
  }
  high=Math.max(high,y)
  camera+=(Math.max(camera,high-133)-camera)*(1-Math.exp(-dt*6))
  extend()
  const sky=ctx.createLinearGradient(0,0,0,540)
  sky.addColorStop(0,dark);sky.addColorStop(1,light)
  rect(0,0,960,540,sky)
  circle(732,130,89,'#fff7dd19');circle(732,130,70,'#fff5dccc')
  for(const [x0,y0,r] of scenery)circle(x0,(y0+camera*.15)%620-40,r,'#ffffffa8')
  for(let d=0;d<3;d++){
   for(let i=0;i<12;i++){
    const a=(i*194+d*72+elapsed*(3+d*4))%1140-90
    const b=(i*233+183*d+camera*(.13+d*.13))%750-80
    for(let k=-1;k<=1;k++)circle(a+k*42,b+Math.abs(k)*14,46-9*Math.abs(k),'#f5fcff21')
   }
  }
  const screen=h=>425-h+camera
  for(const a of steps){
   const left=a.x-a.w/2,sy=screen(a.y)
   rect(left+6,sy+6,a.w-12,18,'#162446');rect(left,sy,a.w,12,'#306292')
   rect(left,sy,a.w,5,p.target&&a.i===p.target?'#ffe376':edge)
   for(let k=1;k<5;k++)rect(left+a.w*k/5,sy+13,4,5,'#ffffff4a')
   if(a.i>floor){circle(a.x,sy-23,12,'#ffdf7936');circle(a.x,sy-23,6,'#ffe89e')}
  }
  sparks=sparks.filter(s=>s.t>0)
  for(const s of sparks){s.t-=dt;s.x+=s.u*dt;s.y+=s.v*dt;s.v-=290*dt;circle(s.x,screen(s.y),3,ice)}
  const py=screen(y)
  for(const sign of [-1,1]){
   circle(x+sign*10,py-6,6,'#162540');circle(x+sign*17,py-18,6,ice)
  }
  rect(x-13,py-30,26,22,'#ffac52');circle(x,py-38,19,'#f4fbff')
  circle(x+u*.009,py-38,14,'#13254c')
  for(const d of [-5,5])circle(x+d+u*.009,py-38,2.5,ice)
  rect(21,19,250,72,'#0a193ed9')
  text('PISO  '+floor+(p.target?' / '+p.target:''),38,50,22,ice)
  text('Altura máxima   '+Math.round(high/10)+' m',38,76,15,'#ffffff')
  hud('Ascenso   ·   '+floor+' pisos')
  if(!floor&&elapsed<8)text(p.auto?'Muévete hacia la siguiente plataforma':'Espacio o clic para saltar  ·  A y D para moverte',230,503,19,'#10274d')
  if(p.target&&floor>=p.target)finish('¡Cima alcanzada!  ·  '+floor+' pisos')
  if(y<camera-135)finish('Caída  ·  '+floor+' pisos')
 }
}
