// Static posed sculpture with a separate joint graph. All anchors are in model space.
function silkFigure(d,detail,tint){
 const {mesh,group,rod,lathe,orb,quad,tri,tau,add,sub,unit,cross}=geometry()
 const q=foldIntent(d.brief),pi=Math.PI,sin=Math.sin,cos=Math.cos
 const n=Math.max(28,Math.min(126,detail*3)),rings=Math.ceil(n/2.45),bevel=Math.ceil(n/5)
 const arc=Math.max(14,Math.ceil(n/3.5)),ink='#191623',eye='#0c0914',bone='#fffae7',metal='#bbc9db',shine='#f0f6ff',gold='#edbe78'
 const plan=sculpturePlan(q,d.family),action=plan.stance!=='neutral',high=plan.stance==='elevada'
 const reverse=plan.reverse,lift=high?.23:0,lean=action?-.153:-.064
 const h=1.77+lift,hip=[.08,.92+lift,-.018],neck=[lean,h-.386,0],head=[lean-.043,h,.075]
 mesh.title='Hornet · Seda y aguja'
 mesh.finishes={[bone]:['Porcelana',.04,.45],[eye]:['Obsidiana',.04,.82],[ink]:['Carbón',.01,.83],[tint]:['Seda',.01,.69],[metal]:['Acero',.83,.25],[shine]:['Filo',.94,.18],[gold]:['Latón',.75,.31]}
 const specs=[{name:'Root',point:[0,0,0]}],bindings=new Map()
 mesh.rig={specs,bindings}
 const joint=(name,parent,point)=>specs.push({name,parent,point:[...point]})-1
 const bind=(name,id)=>{group(name);bindings.set(name,typeof id==='function'?id:()=>[id])}
 const hips=joint('Hips',0,hip),chest=joint('Spine',hips,[.025,1.17+lift,0]),skull=joint('Head',chest,neck)
 function wire(path,r,c,steps=8){
  let old,normal=[0,0,1]
  for(let j=0;j<path.length;j++){
   const tangent=unit(sub(path[Math.min(j+1,path.length-1)],path[Math.max(0,j-1)]))
   const u=unit(cross(normal,tangent));normal=unit(cross(tangent,u))
   const radius=typeof r==='function'?r(j/(path.length-1)):r
   const ring=Array.from({length:steps},(_,k)=>add(add(path[j],normal,cos(k*tau/steps)*radius),u,sin(k*tau/steps)*radius))
   for(let k=0;k<steps;k++){
    const next=(k+1)%steps
    if(old)quad(old[k],old[next],ring[next],ring[k],c,sub(ring[k],path[j]))
    if(!old||j===path.length-1)tri(path[j],ring[k],ring[next],c,tangent.map(x=>x*(j?1:-1)))
   }
   old=ring
  }
 }
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 if(plan.base&&/peana|estatua|estatuilla|pedestal|figura de coleccion/.test(q)){
 bind('Peana · obsidiana',0)
 lathe([0,-.125,0],[0,.045,0],[[0,.67],[.11,.75],[.22,.75],[.28,.733],[.33,.733,gold],[.42,.72],[.8,.72],[.92,.69],[1,.66]],'#2b283b',n*2)
 for(let i=0;i<36;i++){
  const t=i*tau/36,k=i%3===0
  rod([.723*cos(t),-.05,.723*sin(t)],[.723*cos(t),k?.004:-.021,.723*sin(t)],k?.007:.004,gold,5)
 }
 bind('Piedra de apoyo',0)
 for(let i=0;i<9;i++){
  const a=i*2.4
  orb([.49*cos(a),.04,.27*sin(a)-.06],[.18,.058+(i%3)*.022,.16],i%2?'#474155':'#3c394e',8)
 }
 if(high)rod([0,0,-.12],hip,.024,metal)
 }
 bind('Cuerpo',p=>[hips,chest,bound((p[1]-hip[1])/.32,.001,.999)])
 orb([0,1.085+lift,-.03],[.12,.322,.105],ink,n)
 for(const s of [-1,1]){
  const side=s<0?'R':'L',start=add(hip,[s*.073,0,0])
  const knee=[s*(action?.282:.172),.438+lift,s<0?.032:-.04]
  const foot=[s*(action?.455:.259),.035+lift,s*.059]
  const femur=joint('UpperLeg.'+side,hips,start),shin=joint('LowerLeg.'+side,femur,knee)
  const ankle=joint('Foot.'+side,shin,foot)
  const segments=(a,b,m)=>seq(Math.ceil(n/2),t=>add(add(a,sub(b,a),t),[m*sin(t*pi),0,0]))
  bind('Muslo '+side,femur)
  wire(segments(start,knee,.018*s),t=>.078-.034*t,ink,arc)
  bind('Tibia '+side,shin)
  wire(segments(knee,foot,.011*s),t=>.045-.036*t+.007*sin(t*pi),ink,arc)
  bind('Pie '+side,ankle);rod(foot,add(foot,[s*.014,-.035,.018]),.009,ink,arc,.001)
  const shoulder=[lean+s*.063,h-.51,0],elbow=s>0?[.115,h-.749,.273]:[lean+.058,h-.74,-.002]
  const hand=s>0?[action?.47:.41,.803+lift,.473]:[lean-.096,h-.739,.026]
  const arm=joint('UpperArm.'+side,chest,shoulder),fore=joint('Forearm.'+side,arm,elbow),wrist=joint('Hand.'+side,fore,hand)
  bind('Brazo '+side,arm);rod(shoulder,elbow,.036,ink,arc,.029)
  bind('Antebrazo '+side,fore);orb(elbow,.035,ink,12);rod(elbow,hand,.034,ink,arc,.023)
  bind('Guante '+side,wrist);orb(hand,[.054,.065,.045],ink,Math.max(arc,16))
  for(let k=-1;k<=1;k++)orb(add(hand,[k*.026,-.011+k*.006,.029]),[.016,.043,.023],ink,Math.max(12,arc-9))
  if(s<0||/sin aguja/.test(q))continue
  const tool=joint('Needle',wrist,hand)
  bind('Aguja · bisel',tool)
  const slope=action?-.34:.354,at=(t,a=0)=>add(hand,[t-a*slope,slope*t+a,.062*t])
  lathe(at(-1.73),at(.095),[[0,.001],[.05,.009],[.7,.021],[1,.023]],metal,arc)
  wire(seq(16,t=>add(at(-1.71+t*1.75),[0,0,.002+.018*t])),.004,shine,5)
  for(let i=0;i<3;i++)rod(at(.06+i*.02),at(.07+i*.02),.027,gold,12)
  wire(seq(n+6,t=>at(.224+.126*cos(t*tau),.052*sin(t*tau))),.013,shine,Math.max(10,bevel))
  if(/hilo|seda|combate|ataque|accion/.test(q)&&!/sin hilo|sin seda/.test(q)){
   bind('Hebra · vuelta',tool)
   const from=at(.245),to=[lean-.096,h-.739,.026]
   wire(seq(n*3+20,t=>[
    from[0]+.96*sin(t*pi)+(to[0]-from[0])*t*t,
    from[1]+.83*sin(t*tau)-.114*sin(2*tau*t)+(to[1]-from[1])*t+.5*sin(t*pi),
    from[2]-.96*sin(pi*t)+(to[2]-from[2])*t
   ]),t=>.0095*(1-.41*t),shine,Math.max(8,bevel-6))
  }
 }
 // Continuous swept shell. Each cross-section joins the outer rim to the
 // inside of the fork, with a common centre seam and no pasted-on horns.
 bind('Máscara · marfil',skull)
 const tilt=action?.207:.024
 const pitch=action?-.21:-.145
 const shape=(s,t,a,zOffset=0)=>{
  const w=.374*sin(pi*.92)+.016
  const outer=[.374*sin(pi*.92*t)+.016*t,-.45+1.666*(1-cos(pi*.5*t))]
  const inner=[(w+.033)*(1-(1-t)**3.72)-.033*t*t,.28+.936*t**2.25]
  const f=.5+.5*cos(a)
  const x=s*(outer[0]+f*(inner[0]-outer[0])),v=outer[1]+f*(inner[1]-outer[1])
  const z=.299*(1-t*t)**1.34*sin(a)-.081*t*t+zOffset
  const y=v*cos(pitch)-z*sin(pitch)
  return add(head,[x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt),v*sin(pitch)+z*cos(pitch)])
 }
 for(const s of [-1,1]){
  bind('Máscara · marfil',skull)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const t=i/n,t1=(i+1)/n,a=tau*j/n,b=tau*(j+1)/n
   const u=shape(s,t,a),v=shape(s,t,b),w=shape(s,t1,b),z=shape(s,t1,a)
   // Near the pointed horns the rim can curl past vertical.
   const norm=cross(sub(v,u),sub(z,u))
   quad(u,v,w,z,bone,norm.map(x=>s*x))
  }
  bind('Órbitas',skull)
  const point=(r,b)=>shape(s,.18+.084*r*cos(b)+.046*r*sin(b),2.241-.326*r*sin(b),.006+.005*(1-r*r))
  wire(seq(n,t=>point(.998,t*tau)),.004,eye,8)
  for(let j=0;j<n;j++)for(let i=0;i<bevel;i++){
   const a=j*tau/n,b=(j+1)*tau/n
   quad(point(i/bevel,a),point(i/bevel,b),point((i+1)/bevel,b),point((i+1)/bevel,a),eye,[0,0,1])
  }
 }
 // Blended joints in the drape, with asymmetric scallops and a rolled hem.
 const mid=joint('Cloak.01',chest,neck),tip=joint('Cloak.02',mid,[lean,1.206+lift,-.1])
 const rim=joint('Cloak.03',tip,[.16,.944+lift,-.17])
 bind('Manto · pliegues',p=>{
  const f=bound((neck[1]-p[1])/.77,.001,.999)
  return f<.5?[mid,tip,f*2]:[tip,rim,(f-.5)*2]
 })
 const fabric=(v,a,depth=0)=>{
  const wind=(action?.397:.14)*v**1.8
  const waves=sin(8*a-.58*v)+.13*sin(16*a+v)
  const scallop=.033*cos(8*a-.58)+.014*sin(3*a)
  const r=.16+.493*v**1.24+.067*waves*v**.87+depth
  return [lean+wind+r*cos(a),neck[1]-.948*v+v**2*(scallop+(action?.22:.059)*cos(a)+.085*sin(a)+.104)+.041*v**7,r*.737*sin(a)-.103*v*v]
 }
 const dark='#6a1329',red=tint==='#da3544'?'#df2338':tint
 mesh.finishes[red]=['Seda bermellón',0,.74]
 for(let j=0;j<n*3;j++){
  const a=tau*j/(n*3),b=tau*(j+1)/(n*3)
  const normal=[cos(a),.36,sin(a)]
  for(let k=0;k<rings;k++){
   const v=k/rings,v1=(k+1)/rings
   quad(fabric(v,a),fabric(v,b),fabric(v1,b),fabric(v1,a),red,normal)
   quad(fabric(v,a,-.014),fabric(v,b,-.014),fabric(v1,b,-.014),fabric(v1,a,-.014),dark,normal.map(x=>-x))
  }
  quad(fabric(1,a),fabric(1,b),fabric(1,b,-.014),fabric(1,a,-.014),dark,[0,-1,0])
 }
 const bindCloak=bindings.get('Manto · pliegues')
 bind('Dobladillo · cordón',bindCloak)
 wire(seq(n*4,t=>fabric(.989,tau*t,.003)),.0064,dark,Math.max(8,Math.round(n/9)))
 bind('Costura interior',bindCloak)
 wire(seq(n*4,t=>fabric(.955,tau*t,-.013)),.0038,'#8c1f34',8)
 bind('Cuello · seda',chest)
 wire(seq(n*2,t=>add(neck,[.173*cos(t*tau),-.047+.028*sin(t*tau),.175*sin(t*tau)])),.061,red,arc)
 if(reverse){
  for(const v of new Set(mesh.flatMap(t=>t.slice(0,3)))){v[0]*=-1;v[2]*=-1}
  for(const {point:v} of specs){v[0]*=-1;v[2]*=-1}
 }
 return mesh
}
