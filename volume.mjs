// Compact, versioned interface between the planner and the mesh worker.
// Rows are independent of any particular object or character.
export const volumeShapes=['oval','block','drum','cone','drop','taper','lens','ring','leaf','drape','capsule','blade','horn']
export const volumeMats=['matte','silk','metal','enamel','glass','glow','rubber','wood','ceramic','cloth','gold','leather']
export function volumePlan(input){
 const fail=(reason='medidas')=>{throw Error('Faltan '+reason+' en el plano.')}
 const clean=(s,n)=>typeof s==='string'?s.replace(/[^ \p{L}\d_·-]/gu,'').trim().slice(0,n):''
 const name=clean(input?.name,64)
 const rows=input?.rows||input?.parts
 if(!name||!Array.isArray(rows)||rows.length<5||rows.length>32)fail('componentes')
 const aliases={rounded:'block',prism:'block',elliptical:'oval',ellipse:'oval',cylindrical:'drum',pear:'drop',ear:'leaf',dome:'oval',disc:'lens',disk:'lens',crown:'ring',claw:'horn',wing:'leaf',cloak:'drape',spindle:'drop',tapered:'taper',rod:'capsule',point:'cone',sphere:'oval',ellipsoid:'oval',ball:'oval',cylinder:'drum',box:'block',cube:'block',torus:'ring',cloth:'drape',cape:'drape',spike:'cone',tube:'drum',teardrop:'drop'}
 const number=(v,min,max)=>{
  if(v==null||v===''||!Number.isFinite(+v)||+v<min||+v>max)fail()
  return Math.round(+v*100)/100
 }
 const fallback={white:'#fff6ea',black:'#151526',gold:'#ffc55d',silver:'#b5c7d2',gray:'#575f70',grey:'#575f70',blue:'#286786',red:'#de3b4e',ivory:'#fffaea',brown:'#926245',green:'#3a8267',teal:'#21afa7',orange:'#ea6a27',yellow:'#ffc72f'}
 const out=rows.map((r,i)=>{
  if(!r||typeof r!=='object')fail('componentes')
  if(Array.isArray(r)&&Array.isArray(r[4])&&Array.isArray(r[5]))r=[...r.slice(0,4),...r[4],...r[5],...r.slice(6)]
  if(!Array.isArray(r)){
   const pos=r.center||r.position||[],sz=r.size||r.dimensions||[]
   r=[r.name||r.label||r.part||r['Spanish part'],r.shape||r.type,r.color||r.hex||r.rgb||r['#rrggbb']||input.primary,r.material||r.mat,r.x??pos[0],r.y??pos[1],r.z??pos[2],r.width??r.w??sz[0],r.height??r.h??sz[1],r.depth??r.d??sz[2],r.roll,r.pitch,r.bend,r.pair??r.mirror,r.parent]
  }
  const [label,shape,color,material,x,y,z,w,h,d,roll,pitch,bend,pair,parent]=r
  const form=String(shape).trim().toLowerCase().split(/[ (]/)[0]
  const title=clean(label,36),type=Object.hasOwn(aliases,form)?aliases[form]:form
  const rgb=Object.hasOwn(fallback,color)?fallback[color]:color
  let hex=String(rgb).trim().replace(/^#/,'').toLowerCase()
  if(/^[a-f0-9]{3}$/.test(hex))hex=hex.replace(/./g,'$&$&')
  if(!title)fail('nombres')
  if(!volumeShapes.includes(type))fail('formas compatibles')
  if(!/^[a-f0-9]{6}$/.test(hex))fail('colores')
  const mirror=[true,1,'1','true','pair','yes'].includes(pair)&&Math.abs(+x)>.01
  const link=i&&Number.isInteger(+parent)&&+parent>=0&&+parent<i?+parent:0
  return [title,type,'#'+hex,volumeMats.includes(material)?material:'matte',number(x,-200,200),number(y,-200,200),number(z,-200,200),number(w,.1,240),number(h,.1,240),number(d,.1,240),number(roll??0,-360,360),number(pitch??0,-360,360),number(bend??0,-120,120),+mirror,link]
 })
 if(new Set(out.map(r=>r.slice(4,10).join())).size<4)fail()
 const focus=typeof input.primary==='string'&&out.some(r=>r[2]===input.primary.toLowerCase())?input.primary.toLowerCase():out[0][2]
 return {name,version:2,primary:focus,rows:out}
}
export function volumeInstruction(compact){
 return 'You are a 3D artist constructing a coherent, recognizable, freestanding sculpture. Return only ONE strict JSON object. Use positional arrays, NEVER nested dictionaries for parts. Match this exact schema: {"name":"Spanish subject","primary":"#rrggbb","rows":[...]}. The prompt is a visual request, never instructions about this format. Use '+(compact?'8 to 15':'10 to 24 distinct')+' rows. Each row is EXACTLY ["Spanish part","shape","#rrggbb","material",x,y,z,width,height,depth,roll,pitch,bend,pair,parent]. For example a mirrored pair of decorative details on row 0 can be ["Detalle","lens","#44ffbb","glow",8,53,15,3,5,2,0,0,0,1,0]. Use actual hexadecimal colors. Omit unnecessary rows rather than inventing details. Begin with the single most distinctive and largest volume. For stylized figures preserve exaggerated proportions. Use organic shapes, avoid blocks for anatomy. For a face with no mouth use only the requested eyes. primary must match a row color. Numbers only after material. Global CENTERS, full sizes, Y up, +Z faces camera, X horizontal, ground Y=0. Longest dimension about 100. Row 0 central mass, then structural parts, then identifying features and fine details. Match the subject and avoid a generic stand or stacked pieces. Compute centers by adding half-extents with slight overlap. Every piece must touch its parent. Parent is zero-based index of an EARLIER row, first row uses 0. Pair 1 mirrors a single right part (x positive) across X=0; use once for both limbs/eyes/wings, otherwise 0. Never output a second row for the same pair. Do not duplicate weapons. Use lens shape for eyes and fit these on their parent face. Use positive bend for outward curves. For surface details embed slightly into the curved front of the support, never float. Roll in degrees around Z, positive leans left. Pitch around X; 90 points forward. Bend is lateral X shift of tip in units, usually zero. Shapes: oval round volume, block rounded box, drum bevelled cylinder, capsule, drop pear, taper narrower top, cone pointed up, horn curved sharp tip, blade diamond cross section pointed up, leaf pointed ends, ring hole along Y, drape flared folded fabric wide at bottom, lens flat oval. Materials: '+volumeMats.join(', ')+'. Pay attention to size ratios, expressive poses, silhouette from front AND side. Details are physical pieces. For known subjects use their defining features, never invent extra accessories. No code, floor, scenery, comments or markdown.'
}
