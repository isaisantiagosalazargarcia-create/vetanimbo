// Veta S-9. Original twin-engine sport jet, modelled in metres, nose +Z, Y up.
function silverJet(accent,detail=12){
 const {mesh,group,rod,orb,lathe,quad,tri,tau}=geometry()
 mesh.title='Veta S-9';mesh.metal=true
 const alloy='#bec8d2',bright='#ebf2fc',nickel='#929fac',titanium='#536070',dark='#263343',ink='#141923',glass='#18395d',gold='#f4b253'
 const seg=4*Math.max(8,detail),line=(a,b,r=.009,col=dark)=>rod(a,b,r,col,6)
 const curve=(list,r,col)=>{for(let i=0;i<list.length-1;i++)line(list[i],list[i+1],r,col)}
 const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i*tau/n,i)}
 const around=(f,count=seg)=>Array.from({length:count+1},(_,i)=>f(tau*i/count))
 const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 // Longitudinal sections: station, half breadth, radius above and below the chine, chine height.
 const sections=[[-5.99,.09,.095,.095,.126],[-5.76,.265,.19,.203,.119],[-5.3,.412,.263,.251,.11],[-4.33,.692,.384,.303,.079],[-3.167,.872,.537,.418,.036],[-1.11,1.061,.706,.565,0],[.218,1.092,.745,.648,-.025],[1.425,.869,.72,.652,-.038],[2.476,.763,.693,.631,-.043],[3.654,.687,.576,.51,-.041],[4.729,.53,.426,.371,-.064],[5.89,.308,.26,.218,-.119],[6.735,.127,.114,.102,-.165],[7.117,.012,.018,.016,-.201]]
 const interpolate=(rows,z)=>{
  const i=Math.max(1,rows.findIndex(p=>p[0]>=z))
  const t=(z-rows[i-1][0])/(rows[i][0]-rows[i-1][0])
  return between(rows[i-1],rows[i],t)
 }
 function skin(z,a,extra=0){
  const [,w,u,l,y]=interpolate(sections,z),k=Math.cos(a)
  return [(w+extra)*Math.sin(a),y+((k>0?u:l)+extra)*k,z]
 }
 group('01 · Fuselaje de aluminio')
 const stations=[...new Set([...sections.map(x=>x[0]),-4.51,-3.56,-2.72,-1.81,-.81,.47,1.037,2,3,3.95,4.6,5.16,6.187,6.953])].sort((a,b)=>a-b)
 for(let i=1;i<stations.length;i++){
  const z=stations[i],prev=stations[i-1]
  repeat(seg,(a,j)=>{
   const b=a+tau/seg,mid=(a+b)/2,h=Math.cos(mid)
   const col=z>6.953?accent:z>5.16?nickel:z< -4.51?titanium:h<-.427?nickel:h>.825&&z>3.654?dark:(i===14||i===9)&&h<0?bright:alloy
   quad(skin(prev,a),skin(z,a),skin(z,b),skin(prev,b),col,[Math.sin(mid),h,0])
  })
 }
 for(const z of [-5.99,7.117])repeat(seg,a=>tri(skin(z,a),skin(z,a+tau/seg),[0,interpolate(sections,z)[4],z],titanium,[0,0,z]))
 line([0,-.2,7.1],[0,-.225,7.52],.015,titanium)
 group('02 · Paneles y remaches')
 for(const z of [-4.51,-2.72,-1.11,.218,1.425,2.476,3.95,4.729,5.16,6.187]){
  curve(around(a=>skin(z,a,.003)),.007,z===5.16?dark:titanium)
  repeat(24,a=>{const p=skin(z+.05,a,.004),b=skin(z+.05,a,.014);rod(p,b,.013,bright,6)})
 }
 for(const s of [-1,1]){
  for(const [a,r,c] of [[1.31,.026,accent],[1.397,.008,ink],[1.915,.008,titanium]]){
   curve(stations.filter(z=>z>-.9&&z<6.9).map(z=>skin(z,s*a,.003)),r,c)
  }
  for(let j=0;j<4;j++)curve([skin(3.409-.133*j,s*1.55,.006),skin(3.36-.133*j,s*1.734,.008)],.019,dark)
  for(let k=0;k<2;k++)orb(skin(2.744+k*.345,s*1.156,.01),[.021,.072,.107],dark,12)
 }
 group('03 · Cúpula polarizada')
 const canopy=[[-.965,.745,.728,.18],[-.27,1.115,.645,.406],[.744,1.402,.583,.541],[1.644,1.49,.482,.61],[2.51,1.417,.409,.567],[3.316,1.182,.38,.514],[3.92,.813,.332,.432],[4.421,.387,.309,.25]]
 const glassAt=(z,a)=>{
  const [,h,y,w]=interpolate(canopy,z)
  return [w*Math.sin(a),y+(h-y)*Math.cos(a),z]
 }
 const frame=(z,c,r)=>curve(Array.from({length:25},(_,i)=>glassAt(z,(i/24-.5)*Math.PI)),r,c)
 for(let j=1;j<canopy.length;j++)for(let i=0;i<24;i++){
  const a=(i/24-.5)*Math.PI,b=a+Math.PI/24,l=canopy[j-1][0],h=canopy[j][0]
  const color=j<3?nickel:j===3?titanium:glass
  quad(glassAt(l,a),glassAt(h,a),glassAt(h,b),glassAt(l,b),color,[Math.sin(a),Math.cos(a),0])
 }
 for(const z of [.744,1.644,3.316,4.421])frame(z,dark,.031)
 frame(1.689,accent,.012)
 for(const s of [-1,1]){
  const belt=canopy.map(([z])=>glassAt(z,s*Math.PI/2))
  curve(belt,.043,dark)
  curve(belt.map(([x,y,z])=>[x,y+.04,z]),.011,gold)
 }
 // Variable-chord airfoil with a rounded leading edge. Shared by wings and tailplanes.
 function airfoil(rows,s,f,side=1,lift=0){
  const [x,front,back,y,h]=rows
  const camber=(Math.sqrt(f)*(1-f)*2.45)*h*side+.018*Math.sin(Math.PI*f)
  return [s*x,y+camber+lift,front*(1-f)+back*f]
 }
 function foil(rows,s,tail){
  const cuts=[0,.013,.04,.09,.154,.24,.36,.49,.62,.716,.756,.805,.891,.96,1]
  for(let j=1;j<rows.length;j++){
   const root=rows[j-1],end=rows[j],tip=j===rows.length-1
   for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i]
    const paint=tip?accent:j===rows.length-2?dark:j===rows.length-3?accent:i<=2?bright:i>=11?(j%2?nickel:titanium):i===3?nickel:alloy
    for(const d of [1,-1])quad(airfoil(root,s,a,d),airfoil(end,s,a,d),airfoil(end,s,b,d),airfoil(root,s,b,d),d<0&&paint===alloy?nickel:paint,[0,d,0])
    if(tip)quad(airfoil(end,s,a),airfoil(end,s,b),airfoil(end,s,b,-1),airfoil(end,s,a,-1),dark,[s,0,0])
   }
   for(const a of [.09,.716,.805])line(airfoil(root,s,a,1,.003),airfoil(end,s,a,1,.003),.007,titanium)
   if(!tail&&j<rows.length-2){
    curve(cuts.map(f=>airfoil(end,s,f,1,.002)),.006,titanium)
    for(let i=0;i<12;i++){
     const p=airfoil(end,s,.13+i*.046,1,.004)
     rod(p,[p[0]+s*.006,p[1]+.007,p[2]],.013,bright,6)
    }
   }
  }
 }
 const wing=[[.49,1.884,-3.85,.098,.315],[1.49,1.431,-3.66,.124,.283],[2.137,.88,-3.54,.119,.205],[2.892,.035,-3.423,.133,.164],[3.836,-.986,-3.346,.196,.124],[4.51,-1.689,-3.263,.267,.096],[5.062,-2.217,-3.243,.352,.065],[5.39,-2.545,-3.226,.407,.051],[5.496,-2.64,-3.215,.436,.041],[5.741,-2.897,-3.207,.564,.031]]
 const tail=[[.376,-3.132,-5.498,.175,.163],[1.209,-3.388,-5.988,.216,.12],[2.41,-4.455,-6.151,.185,.089],[2.827,-4.826,-6.18,.16,.071],[2.94,-4.927,-6.185,.151,.064],[3.289,-5.237,-6.19,.129,.039]]
 for(const s of [-1,1]){
  const side=s>0?'D':'I'
  group('04 · Ala '+side)
  foil(wing,s,false)
  const tip=airfoil(wing.at(-1),s,.41)
  orb(tip,[.058,.051,.193],s===1?'#51ffbb':'#fe3d41',12)
  for(let k=2;k<6;k++){
   const [x,,z,y]=wing[k]
   orb([s*x,y-.098,z+.493],[.064,.113,.739],titanium,12)
  }
  group('05 · Estabilizador '+side)
  foil(tail,s,true)
  // Outward-canted vertical tail with a swept rudder and split racing stripe.
  const fin=[[.342,-2.214,-5.365,1.13,.123],[.975,-2.889,-5.464,1.386,.091],[1.628,-3.609,-5.69,1.642,.068],[1.872,-3.849,-5.755,1.742,.058],[2.12,-4.124,-5.812,1.837,.048],[2.237,-4.239,-5.832,1.883,.042],[2.56,-4.578,-5.92,2.016,.021]]
  group('06 · Deriva '+side)
  const finPt=([y,f,b,x,w],v,d)=>[s*(x+d*w*(1-.74*v)),y,f*(1-v)+b*v]
  for(let j=1;j<fin.length;j++){
   const a=fin[j-1],b=fin[j]
   for(const d of [-1,1]){
    const paint=[dark,nickel,dark,dark,accent,bright,dark][j]
    for(const [lo,hi,c] of [[0,.077,titanium],[.077,.745,paint],[.745,1,j<3?titanium:paint]]){
     quad(finPt(a,lo,d),finPt(b,lo,d),finPt(b,hi,d),finPt(a,hi,d),c,[s*d,0,0])
    }
    line(finPt(a,.745,d),finPt(b,.745,d),.009,ink)
   }
   for(const v of [0,1])quad(finPt(a,v,1),finPt(a,v,-1),finPt(b,v,-1),finPt(b,v,1),titanium,[0,0,v?-1:1])
  }
  const cap=fin.at(-1)
  quad(finPt(cap,0,-1),finPt(cap,1,-1),finPt(cap,1,1),finPt(cap,0,1),accent,[0,1,0])
  line(finPt(cap,.084,1),finPt(cap,.879,1),.026,accent)
  group('07 · Góndola '+side)
  const cx=s*1.058,cy=-.127
  const p=(r,a,z)=>[cx+r*Math.cos(a),cy+r*Math.sin(a),z]
  const lat=(table,paint)=>lathe([cx,cy,0],[cx,cy,1],table,paint,seg)
  // Annular inlet lip and fan at the bottom of the duct.
  lat([[-5.138,.576],[-4.955,.584,titanium],[-4.799,.63,dark],[-4.75,.646,bright],[-4.278,.659,nickel],[-4.224,.671,accent],[-3.12,.697,alloy],[-1.131,.776,nickel],[.423,.769,alloy],[1.87,.66,alloy],[1.926,.655,dark],[2.081,.638,accent],[2.133,.593,bright],[2.129,.545,titanium],[2.063,.516,dark],[1.84,.498,ink]],ink)
  for(const [z,r,c] of [[-4.795,.638,bright],[-3.125,.704,titanium],[-1.121,.78,titanium],[.423,.773,titanium],[1.873,.667,titanium]]){
   curve(around(t=>p(r,t,z)),.009,c)
  }
  group('08 · Turbina '+side)
  repeat(22,(a,i)=>{
   const b=a+tau/22
   quad(p(.103,a,1.962),p(.473,a+.18,1.969),p(.489,b+.11,1.87),p(.169,b,1.891),i%2?nickel:titanium,[0,0,1])
   line(p(.116,a,1.966),p(.47,a+.18,1.969),.009,bright)
  })
  lat([[1.844,.127],[1.932,.132,titanium],[2.014,.092,nickel],[2.066,.052,bright],[2.093,.008,accent]],dark)
  group('09 · Tobera '+side)
  lat([[-5.699,.476],[-5.566,.513,dark],[-5.282,.556,titanium],[-5.16,.567,nickel],[-5.111,.584,dark]],ink)
  repeat(24,(a,i)=>{
   const b=a+tau/24-.017
   quad(p(.593,a,-5.155),p(.593,b,-5.155),p(.49,b+.03,-5.712),p(.49,a+.03,-5.712),i%2?nickel:titanium,[Math.cos(a),Math.sin(a),0])
   line(p(.485,a,-5.712),p(.485,b,-5.712),.014,bright)
   line(p(.36,a,-5.712),p(.426,a,-5.712),.011,dark)
  })
  group('10 · Marcas '+side)
  // Concentric insignia on the wing plus a narrow access cover.
  const onWing=(x,z)=>{
   const i=wing.findIndex(w=>w[0]>=x),row=between(wing[i-1],wing[i],(x-wing[i-1][0])/(wing[i][0]-wing[i-1][0]))
   return airfoil(row,s,(row[1]-z)/(row[1]-row[2]),1,.012)
  }
  const badge=(r,a)=>onWing(3.366+r*Math.sin(a),-1.799+r*Math.cos(a))
  repeat(32,a=>{
   const b=a+tau/32
   for(const [lo,hi,c] of [[.095,.248,dark],[.248,.298,bright],[.298,.368,accent]])quad(badge(lo,a),badge(lo,b),badge(hi,b),badge(hi,a),c,[0,1,0])
  })
  for(let j=0;j<5;j++){
   const z=-1.176-j*.178
   line(onWing(2.013,z-.072),onWing(2.518,z),.028,dark)
  }
 }
 group('11 · Luz dorsal')
 orb([0,.706,-1.152],[.064,.04,.125],'#fe3d41',12)
 return mesh
}
