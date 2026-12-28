// Veta R7 · a mid-engine coupe. Axles have independent pivots at the wheel centres.
function sportsCar(color,detail=12,edition='circuit'){
 const {mesh,group,rod:bar,panel,quad,tri:triangle,box,orb,tau}=geometry()
 mesh.title='Veta R7'
 const tyre='#1d2029',tread='#282932',trim='#141923',glass='#243750',chrome='#c2cbd4',rim='#626d82',light='#beffff',red='#fe3d41',brake='#ee6828',gold='#ffc65d'
 const n=4*Math.max(6,Math.min(16,+detail||12)),race=edition!=='street'
 const axes=[-1.40,1.39],archSteps=Math.max(16,n/2)
 const pipe=(list,r,c,sides=8)=>{for(let i=1;i<list.length;i++)bar(list[i-1],list[i],r,c,sides)}
 const sample=(table,z)=>{
  const i=Math.max(1,table.findIndex(row=>row[0]>=z)),p=table[i-1],q=table[i],d=q[0]-p[0],t=(z-p[0])/d
  const pre=table[Math.max(i-2,0)],post=table[Math.min(i+1,table.length-1)]
  return p.slice(1).map((x,j)=>{
   const k=j+1,u=(q[k]-pre[k])/(q[0]-pre[0]),v=(post[k]-x)/(post[0]-p[0])
   return x+(q[k]-x)*(3-2*t)*t*t+d*t*(1-t)*((1-t)*u-t*v)
  })
 }
 group('Carrocería')
 const profile=[[-2.24,.824,.735],[-2.11,.95,.816],[-1.44,1.031,.908],[-.98,.994,.826],[-.40,.926,.771],[.61,.931,.748],[1.36,1.016,.651],[1.89,.945,.549],[2.14,.878,.483],[2.29,.745,.425]]
 const zs=Array.from({length:49},(_,i)=>-2.24+4.53*i/48)
 for(const z of axes){
  for(let j=0;j<=archSteps;j++)zs.push(z+Math.cos(Math.PI*j/archSteps)*.421)
  zs.push(z-.437,z+.437)
 }
 for(const s of [-1,1]){
  let last
  for(const z of zs.sort((a,b)=>a-b)){
   const [w,h]=sample(profile,Math.min(z,2.29)),distance=Math.min(...axes.map(x=>Math.abs(x-z)))
   const bottom=distance<=.42101?.36+Math.sqrt(Math.max(0,.421**2-distance**2)):.155
   const peak=Math.max(bottom+.085,h+.072,.86-Math.min(1,distance)**2*.54)
   const flank=(peak-bottom),x=w*s,side=bottom+flank*.68
   const a=[[0,.132,z],[s*.69,.132,z],[s*.695,bottom,z],[x*.985,bottom,z],[x,bottom+.055*flank,z],[x*.978,side-.085*flank,z],[x,side,z],[x*1.006,bottom+flank*.76,z],[x*.991,bottom+flank*.875,z],[x*.953,peak-.026,z],[x*.884,peak,z],[x*.812,peak-.009,z],[x*.72,peak*.82+h*.18-.036,z],[x*.623,h+.034,z],[x*.54,h+.009,z],[x*.405,h-.009,z],[x*.218,h+.003,z],[0,h+.009,z]]
   if(last)for(let k=0;k<a.length-1;k++){
    const dir=k<3?[0,-1,0]:k<8?[s,0,0]:[0,1,0]
    quad(last[k],last[k+1],a[k+1],a[k],k<3?trim:color,dir)
   }
   if(!last||z>=2.28999)for(let k=1;k<a.length-1;k++)triangle([s*.35,.295,z],a[k-1],a[k],color,[0,0,Math.sign(z)])
   if(!last||z>=2.28999){triangle([s*.35,.295,z],a.at(-1),a.at(-2),color,[0,0,Math.sign(z)]);triangle([s*.35,.295,z],a.at(-1),a[0],color,[0,0,Math.sign(z)])}
   last=a
  }
  for(const z of axes){
   const arch=Array.from({length:archSteps+1},(_,i)=>{
    const t=i*Math.PI/archSteps,f=z+.421*Math.cos(t)
    return [s*(sample(profile,f)[0]+.003),.362+.421*Math.sin(t),f]
   })
   pipe(arch,.014,color,6)
  }
 }
 group('Cúpula')
 const roof=[[-1.78,.81,.889,.52],[-1.44,.815,1.005,.591],[-.86,.787,1.246,.617],[-.48,.761,1.292,.605],[-.075,.742,1.254,.586],[.56,.713,.996,.637],[1.032,.662,.702,.763]]
 for(const s of [-1,1]){
  const rail=[],sill=[]
  let last
  for(let i=0;i<=36;i++){
   const z=-1.78+i*2.812/36,[b,h,w]=sample(roof,Math.min(z,1.032)),width=.802-.062*z*z*.44
   const a=Array.from({length:9},(_,j)=>{
    const f=j/8
    return [s*w*f,h-.044*f**2-.021*f**6,z-.085*f*f*(z+.3)]
   })
   const top=a.at(-1),p=[s*width,b-.023,z]
   a.push([s*(w*.38+width*.62),b*.61+top[1]*.39,z*.62+top[2]*.38],p)
   rail.push(top);sill.push(p)
   if(last)for(let k=0;k<a.length-1;k++){
    const window=k<8?(z<-.85||z>.02):(z>-1.03&&z<.96)
    quad(last[k],last[k+1],a[k+1],a[k],window?glass:color,k<8?[0,1,0]:[s,0,0])
   }
   last=a
  }
  pipe(rail,.022,color);pipe(sill,.017,trim)
  for(const j of [10,16,23])bar(rail[j],sill[j],j===16?.02:.031,j===16?trim:color)
  bar([s*.793,.837,.622],[s*.991,.901,.543],.023,trim)
  orb([s*1.015,.925,.54],[.125,.054,.083],color)
  orb([s*1.016,.927,.491],[.105,.043,.046],glass)
  bar([s*1.02,.928,.625],[s*1.118,.925,.585],.007,light)
 }
 group('Aerodinámica')
 for(const s of [-1,1]){
  const plate=(pts,h,c)=>panel(pts.map(([x,y,z])=>[s*x,y,z]),[0,h,0],c)
  plate([[.76,.185,-1.01],[1.026,.203,-.98],[1.008,.145,.96],[.76,.14,1.04]],.044,trim)
  pipe([[s*1.026,.211,-.99],[s*.999,.169,.65],[s*1.018,.207,.94]],.012,color)
  const intake=[[s*1.012,.675,-.927],[s*.942,.593,-.233],[s*.956,.424,-.41],[s*1.003,.239,-.918]]
  panel(intake,[s*.066,0,0],trim,rim);pipe(intake.slice(0,2),.013,chrome)
  for(let k=0;k<4;k++)bar([s*1.014,.311+.077*k,-.87],[s*(.992-k*.011),.347+.073*k,-.741+k*.123],.014,rim,6)
  pipe([[s*.948,.66,-.25],[s*.927,.655,-.11]],.017,trim)
  pipe([[s*.949,.658,.738],[s*.964,.485,.793],[s*.984,.236,.711],[s*.958,.229,-.362]],.006,trim)
  // Paired louvres follow the slope of the bonnet.
  const hood=(x,z)=>[x,sample(profile,z)[1]+.025,z]
  plate([hood(.399,1.126),hood(.491,1.135),hood(.414,1.71),hood(.253,1.755)],.016,trim)
  for(let j=0;j<6;j++){
   const z=1.232+j*.086,y=sample(profile,z)[1]+.032
   bar([s*(.39-j*.021),y,z],[s*(.48-j*.011),y-.002,z+.022],.012,rim,6)
  }
  for(let i=0;i<4;i++){
   const z=-2.065+.085*i
   bar([s*.075,sample(profile,z)[1]+.029,z],[s*.551,sample(profile,z)[1]+.029,z],.021,trim,6)
  }
  if(race){
   const stripe=(x,z,h)=>[x,h,z]
   for(const [a,b] of [[.03,.15],[.174,.2]])for(let j=0;j<24;j++){
    const z=1.022+j*.052,z2=z+.052
    const point=(x,z)=>stripe(x,z,sample(profile,z)[1]+.017-.028*x)
    plate([point(a,z),point(b,z),point(b,z2),point(a,z2)],.006,a<.06?trim:gold)
   }
  }
 }
 group('Ópticas y parrillas')
 for(const s of [-1,1]){
  const nose=(pts,d,c,edge=trim)=>panel(pts.map(([x,y,z])=>[s*x,y,z]),[0,0,d],c,edge)
  nose([[.365,.435,2.302],[.804,.532,2.217],[.817,.409,2.224],[.469,.353,2.301]],.059,trim)
  for(const y of [.401,.437])pipe([[s*.448,y-.021,2.319],[s*.703,y+.022,2.306],[s*.806,y+.065,2.259],[s*.875,y+.109,2.105]],.011,light,8)
  nose([[.428,.348,2.324],[.812,.387,2.299],[.786,.176,2.324],[.562,.18,2.331]],.14,trim)
  for(let k=0;k<3;k++)bar([s*(.562-.016*k),.209+k*.048,2.339],[s*.772,.222+k*.05,2.336],.012,rim,6)
  nose([[0,.371,2.316],[.341,.381,2.314],[.506,.163,2.332],[0,.162,2.336]],.043,trim)
  for(let k=0;k<10;k++)bar([s*(.02+.032*k),.359,2.327],[s*(.027+.045*k),.18,2.343],.0065,rim,6)
  nose([[0,.158,2.403],[.858,.173,2.36],[.883,.117,2.372],[0,.108,2.415]],.24,trim)
  pipe([[0,.117,2.419],[s*.834,.132,2.388],[s*.898,.174,2.209]],.009,color)
  nose([[.072,.688,-2.252],[.83,.744,-2.241],[.809,.541,-2.258],[.205,.55,-2.252]],-.055,trim)
  for(let j=0;j<2;j++)pipe([[0,.646-.036*j,-2.273],[s*.638,.68-.036*j,-2.276],[s*.807,.702-.036*j,-2.26],[s*.88,.699-.036*j,-2.201]],.012,red)
  for(const x of [.556,.726]){
   bar([s*x,.277,-2.35],[s*x,.277,-2.197],.074,chrome,18)
   bar([s*x,.277,-2.36],[s*x,.277,-2.34],.061,trim,18)
  }
 }
 box([0,.414,2.306],[.064,.052,.028],.019,gold)
 box([0,.309,-2.242],[.93,.234,.109],.045,trim)
 for(let i=-3;i<=3;i++)box([i*.133,.191,-2.228],[.023,.147,.256],.009,rim)
 if(race){
  group('Alerón GT')
  for(const s of [-1,1]){
   panel([[s*.56,.786,-1.94],[s*.56,.829,-1.78],[s*.56,1.03,-2.062],[s*.56,1.034,-2.135]],[s*.037,0,0],trim)
   panel([[s*.985,.968,-2.29],[s*.985,1.135,-2.32],[s*.985,1.053,-1.926],[s*.985,.947,-1.968]],[s*.028,0,0],trim)
   bar([s*.988,1.135,-2.32],[s*.988,1.053,-1.926],.011,color)
  }
  box([0,1.023,-2.093],[1.954,.049,.253],.018,trim);box([0,1.066,-2.225],[1.95,.045,.06],.014,color)
 }
 for(const s of [-1,1])for(const z of axes){
  const oy=.36,ox=.898
  const corner=(z>0?'delantera':'trasera')+(s>0?' derecha':' izquierda')
  group('Rueda '+corner)
  const point=(offset,r,a)=>[s*(ox+offset),oy+r*Math.cos(a),z+r*Math.sin(a)]
  const sections=[[-.122,.25,tyre],[-.127,.31,tyre],[-.115,.338,tyre],[-.089,.358,tread],[-.052,.36,tread],[-.045,.353,trim],[-.038,.36,tread],[.031,.36,tread],[.038,.353,trim],[.045,.36,tread],[.086,.358,tread],[.114,.344,tyre],[.13,.313,tyre],[.129,.289,tyre],[.132,.285,rim],[.131,.265,tyre],[.137,.257,chrome],[.138,.241,rim],[.125,.234,rim],[.082,.225,trim],[.075,.01,trim]]
  for(let k=1;k<sections.length;k++)for(let j=0;j<n;j++){
   const [x1,r1]=sections[k-1],[x2,r2,c]=sections[k],a=tau*j/n,b=tau*(j+1)/n,m=(a+b)*.5
   quad(point(x1,r1,a),point(x2,r2,a),point(x2,r2,b),point(x1,r1,b),c,[-s*(r2-r1),(x2-x1)*Math.cos(m),(x2-x1)*Math.sin(m)])
  }
  bar(point(.087,0,0),point(.097,0,0),.207,rim,n)
  for(let j=0;j<24;j++)for(const r of [.163,.185]){
   const a=j*tau/24+r*3;bar(point(.097,r,a),point(.099,r,a),.006,trim,5)
  }
  for(let j=0;j<5;j++){
   const a=j*tau/5
   for(const d of [-1,1]){
    const h=a+d*.115
    panel([point(.145,.042,a-.24),point(.149,.124,h-.062),point(.141,.246,h+.087),point(.143,.246,h+.185),point(.154,.12,h+.089),point(.145,.042,a+.24)],[s*.016,0,0],race?chrome:rim,trim)
   }
   bar(point(.146,.045,a),point(.159,.045,a),.008,chrome,6)
  }
  bar(point(.11,0,0),point(.151,0,0),.064,trim,16)
  bar(point(.142,0,0),point(.16,0,0),.031,race?gold:color,14)
  group('Pinza '+corner)
  box([s*(ox+.109),oy+.012,z-.159],[.03,.181,.055],.012,brake)
 }
 return mesh
}
