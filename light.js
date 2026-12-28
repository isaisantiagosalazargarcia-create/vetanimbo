// Solve a light fixture from its support surface, articulated reach, shade and material.
// Generated dimensions inform the proportions within the mechanical limits of each joint.
function lightFixture(d,detail,paint){
 const {mesh,group,orb,rod,lathe,add,sub,unit,cross,quad,tau}=geometry()
 const q=foldIntent(d.brief),n=detail*4
 const hanging=/colgante|techo|pendant/.test(q),floor=/de pie|de piso|floor/.test(q)
 const adjustable=!hanging&&!floor&&!/de mesa|de noche|clasica|recta|sin brazo/.test(q)
 const warm=!/fria|blanca|azulada/.test(q),bulb=warm?'#fff0be':'#d6faff',inside=warm?'#ffe7ae':'#cfdeed'
 const brass=/dorado|laton|vintage|retro/.test(q)?'#efa855':'#aeb8c6',dark='#242830'
 const shade=d.parts.find(p=>/pantalla|shade|cabezal|reflector/.test(foldIntent(p.name)))
 const radius=bound((shade?.width||40)/122,.224,.425)
 const round=/esferica|redonda|curva|domo/.test(q)||shade?.shape==='dome'
 const stem=bound((d.parts.find(p=>/poste|stand|soporte|brazo/.test(foldIntent(p.name)))?.height||72)/100,.57,.87)
 mesh.title=d.name;mesh.metal=true;mesh.coating=paint;mesh.pivots={}
 mesh.finishes={[paint]:['Esmalte',d.finish==='metallic'?.84:.28,d.finish==='matte'?.72:.24],[bulb]:['Luz difusa',0,.32,1],[inside]:['Reflector',.15,.53],[dark]:['Goma',.08,.7],[brass]:['Herrajes',.92,.21]}
 const piece=(name,p)=>{group(name);mesh.pivots[name]=p}
 const foot=[0,.145,0],joint=adjustable?[-.315,.15+stem,0]:[0,floor?2.45:1.22,0]
 const end=hanging?[0,1.23,0]:adjustable?[.487,joint[1]+.406,0]:joint
 if(hanging){
  piece('Anclaje',[0,2,0]);rod([0,2,0],[0,1.91,0],.14,paint,n);rod([0,1.91,0],end,.014,dark,12)
 }else{
  piece('Base',[0,0,0])
  lathe([0,0,0],foot,[[0,.34],[.09,.35],[.2,.35,dark],[.38,.35],[.57,.34],[.8,.28],[.86,.09],[1,.085,brass]],paint,n)
  rod([.194,.082,.074],[.194,.147,.074],.034,dark,18)
  piece('Soporte',foot)
  if(adjustable){
   const pivot=p=>{
    rod(add(p,[0,0,-.069]),add(p,[0,0,.069]),.078,paint,n/2)
    rod(add(p,[0,0,-.075]),add(p,[0,0,.075]),.042,brass,24)
    rod(add(p,[0,0,-.081]),add(p,[0,0,.081]),.02,dark,6)
   }
   pivot(foot)
   for(const z of [-.045,.045])rod(add(foot,[0,0,z]),add(joint,[0,0,z]),.023,paint,24)
   rod(add(foot,[-.035,.096,0]),add(joint,[.018,-.039,0]),.013,brass,18)
   for(let i=0;i<16;i++){
    const v=sub(joint,foot),t=.16+i*.02
    rod(add(foot,v,t),add(foot,v,t+.012),.021,brass,12)
   }
   piece('Brazo',joint);pivot(joint)
   for(const y of [-.045,.045])rod(add(joint,[0,y,0]),add(end,[0,y,0]),.023,paint,24)
   pivot(end)
  }else{
   rod(foot,joint,.036,brass,28)
   lathe(foot,add(foot,[0,.4,0]),[[0,.084],[.08,.088],[.1,.084,brass],[.27,.058],[.86,.052],[.97,.062],[1,.06,brass]],paint,32)
  }
 }
 piece('Pantalla',end)
 const axis=unit(adjustable?[.66,-1,.1]:[0,-1,0]),u=unit(cross(axis,[0,0,1])),v=cross(axis,u)
 const along=t=>add(end,axis,t),lip=.17+radius
 lathe(end,along(.19),[[0,.068],[.2,.074],[.33,.074,brass],[.84,.104],[1,.104,brass]],paint,n)
 const p=(t,a,s)=>add(add(along(.17+radius*t),u,(.087+(radius-.087)*(round?Math.sin(t*tau/4):t**1.32)-s)*Math.cos(a)),v,(.087+(radius-.087)*(round?Math.sin(t*tau/4):t**1.32)-s)*Math.sin(a))
 for(let j=0;j<n;j++){
  const a=tau*j/n,b=tau*(j+1)/n,normal=sub(p(1,a,0),along(lip))
  for(let i=0;i<detail;i++){
   const l=i/detail,h=(i+1)/detail
   for(const r of [0,.012])quad(p(l,a,r),p(h,a,r),p(h,b,r),p(l,b,r),r?inside:paint,r?normal.map(x=>-x):normal)
  }
  quad(p(1,a,0),p(1,b,0),p(1,b,.012),p(1,a,.012),brass,axis)
 }
 piece('Foco',along(.165));rod(along(.153),along(lip-.054),.05,brass,28)
 orb(along(lip-.041),radius*.36,bulb,n)
 return mesh
}
