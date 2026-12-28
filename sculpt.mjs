// A data-only plan shared by local inference, remote inference and GLB export.
// The renderer re-applies explicit constraints after model inference.
export function sculpturePlan(brief,family){
 const q=brief.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ')
 const last=re=>[...q.matchAll(re)].at(-1)?.[0]
 const color=last(/#[a-f0-9]{6}\b|\b(?:roj[ao]|azul|verde|amarill[ao]|rosa|morad[ao]|blanc[ao]|negr[ao]|naranja|dorad[ao]|platead[ao]|gris|turquesa)\b/g)
 const palette={rojo:'#da3544',azul:'#4286ef',verde:'#32ae70',amarillo:'#f8c341',rosa:'#f775ae',morado:'#9156dc',blanco:'#f0f0ff',negro:'#272734',naranja:'#ff8b43',dorado:'#e7b843',plateado:'#c2cbd4',gris:'#697385',turquesa:'#289aaf'}
 const tint=color?.startsWith('#')?color:palette[color?.replace(/^(roj|amarill|morad|blanc|negr|dorad|platead)a$/,'$1o')]
 const style=last(/\b(?:low[ -]?poly|liger[oa]|pocos poligonos|pocos vertices|baja resolucion|alta resolucion|alta calidad|detallad[oa]|realista|mas vertices|mas detalle|mas poligonos|mas resolucion)\b/g)
 const lite=/^low|^liger|^pocos|^baja/.test(style||'')
 const finish=last(/\b(?:metal(?:ic[oa]s?|izad[oa]s?)?|mate|satinad[ao]|brillante|cromad[ao])\b/g)
 const p={lite,boost:/^mas (?:vertic|detall|poligon|resolucion)/.test(style||''),tint,finish:!finish?undefined:finish==='mate'?'matte':finish==='brillante'?'gloss':finish.startsWith('satin')?'satin':'metallic'}
 if(family==='vehicle'){
  const body=last(/\b(?:sedan|hatchback|coupe|cupe|roadster|descapotable|suv|wagon|van|pickup)\b/g)
  if(body)p.body=body==='cupe'?'coupe':body==='descapotable'?'roadster':body
  if(/\b(?:sin|quitale|elimina) (?:el )?(?:aleron|spoiler)\b/.test(q))p.spoiler='none'
  else if(/\b(?:aleron|spoiler)\b/.test(q))p.spoiler='wing'
  const wheels=q.match(/\b(?:rines?|llantas?|aros?) (?:de )?(\d\d)\b/)?.[1],spokes=q.match(/\b(\d{1,2}) (?:radios|rayos|brazos)\b/)?.[1]
  if(+wheels>=15&&+wheels<=23)p.wheel=+wheels
  if(+spokes>=5&&+spokes<=15)p.spokes=+spokes
  if(/(?:dos|2) puertas/.test(q))p.doors='two'
  if(/(?:cuatro|4) puertas/.test(q))p.doors='four'
  if(/(?:faros|luces) redond/.test(q))p.lights='round'
 }else{
  p.stance=/salta|aire|vuela/.test(q)?'elevada':/combate|batalla|ataque|accion|corriendo|dinamica/.test(q)?'acción':'neutral'
  p.base=!/\bsin (?:la )?(?:base|peana|pedestal)\b/.test(q)
  p.reverse=/espaldas|detras|trasera/.test(q)
 }
 return p
}
export function planningBrief(b){
 const plan=sculpturePlan(b.brief,b.family)
 const title=typeof b.hint==='string'?b.hint.replace(/[^\p{L}\p{N} (),.'-]/gu,'').slice(0,470):''
 const target=b.family==='vehicle'?'Choose the correct body silhouette, proportions, stance, wheel spacing, lights and trim. Respect explicit dimensions.':'Use connected components in assembly order. Match identifying silhouette features and proportions first, then supports, symmetry, material and fine details. Avoid redundant stacked solids. Use mirrored pairs where appropriate.'
 return b.brief+'\n'+(title?'Reference cues, only where compatible with the request: '+title+'. ':'')+target+' '+(plan.lite?'Keep a light mesh.':'Use the available detail for distinctive features.')+' Explicit constraints: '+JSON.stringify(plan)
}
