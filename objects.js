// Collection of procedural props. Profiles, separate components and true silhouette detail.
function craftedObject(type,detail,main){
 const {mesh,group,rod,lathe,orb,panel,box,quad,link,tau}=geometry()
 const n=Math.min(40,Math.max(12,2*detail)),iron='#536070',carbon='#141923',stone='#b3acbb',slate='#30263e',gold='#ffc65d',silver='#c2cbd4',white='#eceaff',wood='#874831',oak='#b47844',walnut='#523346',glow='#92fbff',amber='#ffeaac',glass='#243750'
 const polar=(r,y,a)=>[r*Math.sin(a),y,r*Math.cos(a)]
 const turn=(items,c=iron,m=n,x=0,z=0)=>lathe([x,0,z],[x,1,z],items,c,m)
 const radial=(count,fn,phase=0)=>{for(let i=0;i<count;i++)fn(i*tau/count+phase,i)}
 const bolt=(p,r=.025,c=gold)=>orb(p,r,c,8)
 const wrap=(x,z,y,w,h,col,m=12)=>turn([[y,w*.93],[y+.01,w],[y+h-.01,w],[y+h,w*.93]],col,m,x,z)
 const gem=(p,r,h,c,lean=0)=>{
  const [x,y,z]=p
  const make=(v,w)=>Array.from({length:6},(_,i)=>[x+v*lean+r*w*Math.sin(i*tau/6),y+h*v,z+w*r*Math.cos(i*tau/6)])
  const a=make(0,.23),b=make(.19,.84),d=make(.73,1),e=make(1,0)
  link(a,b,iron,[x,y,z]);link(b,d,c,[x,y,z]);link(d,e,c,[x+lean*.73,y+h*.73,z])
 }
 mesh.title=type
 if(type==='Robot'){
  group('Núcleo dorsal')
  box([0,1.41,0],[1.08,1.023,.68],.18,carbon,iron)
  box([0,1.5,.191],[1.15,.694,.532],.185,main,silver)
  for(const [r,z,c] of [[.261,.447,carbon],[.221,.471,gold],[.194,.494,iron],[.137,.52,glow],[.093,.54,glass]])rod([0,1.489,z-.04],[0,1.489,z+.012],r,c,n)
  for(let i=-2;i<=2;i++)box([.11*i,1.041,.342],[.068,.115,.067],.017,silver)
  turn([[1.84,.217],[1.94,.217],[2,.251]],iron)
  group('Casco')
  box([0,2.331,0],[1.302,.791,.846],.196,main,silver)
  box([0,2.305,.386],[1.19,.642,.28],.174,carbon,iron)
  box([0,2.328,.49],[1.04,.466,.157],.152,glass,carbon)
  box([0,2.008,.521],[.323,.065,.044],.019,iron)
  for(let i=-1;i<=1;i++)bolt([i*.067,2.011,.547],.014,amber)
  for(const s of [-1,1]){
   box([s*.212,2.349,.574],[.091,.194,.025],.041,glow)
   for(const [x,r,c] of [[.623,.233,carbon],[.694,.189,silver],[.746,.155,main],[.783,.074,glow]])rod([s*(x-.081),2.342,0],[s*(x+.036),2.342,0],r,c,n)
   rod([s*.702,2.461,0],[s*.775,2.86,0],.028,iron)
   orb([s*.776,2.864,0],.057,amber)
   group('Servo '+(s<0?'I':'D'))
   orb([s*.656,1.624,0],.218,iron)
   box([s*.802,1.542,0],[.463,.484,.662],.099,main,white)
   box([s*.8,1.54,.331],[.276,.065,.024],.02,amber)
   rod([s*.843,1.404,0],[s*.907,.755,.082],.124,silver)
   orb([s*.886,1.193,.03],.16,carbon)
   box([s*.91,.936,.109],[.344,.455,.484],.092,iron,main)
   for(const j of [-1,0,1])box([s*.925,.682,.121+j*.139],[.196,.227,.128],.043,carbon,iron)
   for(const y of [.432,.57,.705,.841])wrap(s*.304,0,y,.173,.117,y>.6?iron:carbon)
   box([s*.304,.49,.041],[.44,.402,.519],.072,main,white)
   box([s*.304,.171,.11],[.529,.299,.772],.079,iron,carbon)
   box([s*.304,.063,.11],[.54,.126,.782],.047,carbon)
   box([s*.304,.184,.498],[.342,.04,.023],.01,glow)
   box([s*.417,1.39,-.426],[.283,.813,.31],.07,iron,silver)
   group('Casco')
  }
 }else if(type==='Espada'){
  group('Pomo y empuñadura')
  turn([[0,.046],[.06,.136],[.177,.104],[.236,.063],[.76,.071],[.806,.135],[.858,.126]],gold)
  wrap(0,0,.196,.093,.583,walnut)
  for(let i=0;i<10;i++)wrap(0,0,.214+i*.055,.099,.035,i%3?carbon:gold)
  for(const s of [-1,1])orb([0,.102,s*.117],[.045,.051,.022],main,10)
  group('Guarda de alas')
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const x=.725-i*.112,y=.84-i*.074
   const pts=[[.056,y-.032],[x*.69,y+.035],[x,y+.274-i*.027],[x*.82,y+.043],[x*.535,y-.069],[.08,y-.115]]
   panel(pts.map(([u,v])=>[s*u,v,.083-i*.012]),[0,0,.166-i*.024],i===1?main:gold,iron)
   for(const d of [-1,1])rod([s*.12,y-.052,d*.086],[s*x*.628,y+.002,d*.087],.012,d===1?glow:silver,6)
  }
  group('Filo')
  const sections=[[.845,.208],[1.055,.262],[1.23,.188],[2.641,.143],[2.994,.087],[3.289,.0001]]
  for(const s of [-1,1])for(const d of [-1,1]){
   const rail=(y,r)=>[[0,y,d*.084*r/.2],[s*r*.194,y,d*.071*r/.2],[s*r*.28,y,d*.066*r/.2],[s*r*.72,y,d*.049*r/.2],[s*r,y,0]]
   for(let i=1;i<sections.length;i++){
    const a=rail(...sections[i-1]),b=rail(...sections[i])
    for(let k=0;k<4;k++)quad(a[k],b[k],b[k+1],a[k+1],[iron,glow,main,silver][k],[s*.14,0,d])
   }
  }
  for(const s of [-1,1]){
   orb([0,.914,s*.101],[.223,.27,.08],gold,12);orb([0,.925,s*.149],[.169,.226,.07],carbon,10)
   orb([0,.93,s*.211],[.107,.159,.044],main,8)
   for(let i=0;i<6;i++)orb([0,1.31+i*.193,s*(.081-i*.0035)],[.022,.056,.011],amber,6)
  }
 }else if(type==='Cristal'){
  group('Astrolabio')
  turn([[0,.713],[.041,.979],[.114,1,gold],[.138,.968],[.156,.905],[.253,.86,iron],[.287,.888,gold],[.326,.88],[.342,.776,iron],[.381,.703,main],[.396,.411,carbon]],slate,32)
  radial(24,(a,i)=>{bolt(polar(.963,.121,a),.032,i%3?gold:glow);rod(polar(.49,.38,a),polar(.826,.356,a),.009,gold,6)})
  group('Prismas')
  gem([0,.375,0],.41,2.547,main,.099)
  radial(7,(a,i)=>{
   const h=[.87,1.63,.82,1.324,1.154,1.052,1.462][i],p=polar(.485,.328,a)
   gem(p,.205,h,main,.28*Math.sin(a));gem(polar(.634,.36,a+.41),.086,h*.59,glow,.129*Math.sin(a))
  })
  group('Anillos orbitales')
  for(const d of [-1,1])radial(56,(a,i)=>{
   const path=t=>[.976*Math.sin(t),1.769+.428*Math.cos(t)*d,.839*Math.cos(t)]
   rod(path(a),path(a+tau/56),.016,gold,7)
   if(i%7===0)bolt(path(a),.046,glow)
  })
 }else if(type==='Barril'){
  group('Duelas')
  const profile=[[0,.652],[.137,.704],[.551,.807],[.953,.842],[1.357,.807],[1.772,.704],[1.922,.652]]
  turn(profile,walnut,32)
  radial(18,(a,i)=>{
   const stave=([y,r])=>[polar(r+.014,y,a+.005),polar(r+.014,y,a+tau/18-.005)]
   for(let j=1;j<profile.length;j++){
    const [a0,b0]=stave(profile[j-1]),[a1,b1]=stave(profile[j])
    quad(a0,b0,b1,a1,[wood,oak,wood,'#9f6336'][i%4],polar(1,0,a+.18))
   }
  })
  group('Herrajes')
  for(const [y,r] of [[.038,.726],[.381,.813],[.904,.87],[1.429,.813],[1.776,.726]]){
   turn([[y,r-.017],[y+.016,r],[y+.099,r,main],[y+.112,r-.017]],iron,36)
   radial(18,a=>bolt(polar(r,.054+y,a),.025,gold))
  }
  turn([[1.907,.674],[1.934,.674],[1.942,.628,gold],[1.943,.603,walnut]],iron,36)
  for(let i=-3;i<=3;i++)box([i*.159,1.945,0],[.151,.018,2*Math.sqrt(.605**2-(Math.abs(i)*.159+.048)**2)],.005,i%2?oak:wood)
  wrap(.306,0,1.944,.103,.047,gold);wrap(.306,0,1.971,.072,.031,walnut)
 }else if(type==='Torre'){
  group('Cimientos')
  turn([[0,.921],[.118,.941],[.172,.821],[.247,.796],[.265,.721],[1.865,.57]],slate,24)
  group('Mampostería')
  for(let j=0;j<10;j++)radial(16,(a,i)=>{
   const y=.338+j*.153,r=.7-.012*j
   const theta=a+(j%2?tau/32:0)
   box(polar(r,y,theta),[r*.382,.148,.109],.015,[stone,'#958ea8','#857f99','#c1b9bb'][(i*3+j)%4],stone,-theta)
  })
  group('Ventanales')
  radial(8,a=>{
   box(polar(.65,1.412,a),[.204,.367,.09],.064,slate,slate,-a)
   box(polar(.686,1.418,a),[.13,.278,.054],.041,amber,gold,-a)
   rod(polar(.719,1.292,a),polar(.719,1.538,a),.008,iron)
  })
  box([0,.65,.768],[.468,.793,.138],.121,walnut,gold)
  for(let i=-2;i<=2;i++)box([i*.074,.617,.837],[.069,.631,.047],.014,i%2?wood:oak)
  for(const y of [.45,.796])box([0,y,.864],[.399,.052,.036],.012,iron)
  bolt([.116,.577,.891],.035)
  group('Chapitel')
  turn([[1.795,.628],[1.92,.79],[1.951,.789,gold],[1.983,.76],[2.085,.76]],slate,24)
  for(let i=0;i<5;i++){
   const y=1.998+i*.17,r=.931-i*.169
   turn([[y,r-.036],[y+.033,r,gold],[y+.08,r-.036,main],[y+.252,r-.228,main]],main,16)
  }
  turn([[2.89,.095],[2.981,.085],[3.273,.001]],gold,12);bolt([0,3.058,0],.067,amber)
  radial(12,a=>{rod(polar(.732,1.75,a),polar(.795,1.964,a),.028,wood,8);bolt(polar(.795,1.94,a),.028)})
 }else{
  group('Tronco y raíces')
  turn([[0,.237],[.191,.169],[1.32,.123],[2.87,.034]],wood,10)
  radial(9,a=>rod(polar(.072,.196,a),polar(.495,.021,a),.094,wood,7,.019))
  group('Ramas')
  const tint=(f)=>'#'+main.slice(1).match(/../g).map(s=>Math.min(255,Math.round(parseInt(s,16)*f)).toString(16).padStart(2,'0')).join('')
  for(let layer=0;layer<7;layer++)radial(11,(angle,i)=>{
   const a=angle+layer*.871,r=(.906-.107*layer)*(1+.134*Math.sin(i*73+layer)),y=.49+layer*.345+.052*Math.cos(i*8)
   rod([0,y+.178,0],polar(r*.88,y,a),.043,wood,6,.012)
   for(let j=0;j<3;j++){
    const v=a+(j-1)*.196,c=polar((.45+.1*(j%2))*r,y+.236,v)
    const edge=[polar(.105*r,y+.43,v),polar(.66*r,y+.165,v-.3),polar(r,y-.097,v),polar(.66*r,y+.165,v+.3)]
    const tint1=tint(.584+.051*layer+.083*j+.041*Math.sin(i*46))
    for(let k=0;k<4;k++)quad(c,edge[k],edge[(k+1)%4],c,tint1,[0,1,0])
   }
  })
  turn([[2.693,.23],[3.245,0]],main,9)
 }
 return mesh
}
