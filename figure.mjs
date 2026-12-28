// Controlled vocabulary for original illustrated adults. Parse independent clauses,
// preserving pose and hand count. References and unknown modifiers require review.
export function figureStudy(prompt,style){
 if(style!=='anime')return null
 let text=prompt.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[,;.!?¡¿:]+/g,' ').replace(/\s+/g,' ').trim()
 const lead=text.match(/^(?:una? )?(?:(?:ilustracion|imagen) de (?:una? )?)?(chica|mujer|chico|hombre)\b/)
 if(!lead)return null
 text=text.slice(lead[0].length).trim()
 const female=/^(chica|mujer)$/.test(lead[1])
 const clauses=[
  ['style',/^(?:(?:de |en |estilo |en estilo )?anime)\b/],
  ['adult',/^(?:(?:que )?es (?:una? )?(?:mujer |hombre )?)?adult[oa]\b/],
  ['nude',/^(?:desnud[ao]|sin (?:nada de )?ropa)\b/],
  ['pose',/^(de pie|de espaldas|sentad[ao]|acostad[ao]|recostad[ao]|tumbad[ao]|tendid[ao])\b/],
  ['orientation',/^(boca arriba|boca abajo|de lado|de costado)\b/],
  ['bed',/^(?:en|sobre) (?:la |una |su )?(cama|sofa|sillon)\b/],
  ['hands',/^(?:(agarrandose|sosteniendose|cubriendose|tapandose|tocandose)|con (?:las |ambas |una |la )?(manos?) (?:en|sobre|cubriendo)) (?:los |las |sus |su |el |la |un |una )?(pechos?|senos?|tetas?|busto)\b/]
 ]
 const fields={}
 while(text){
  const item=clauses.find(([,re])=>re.test(text))
  if(!item||fields[item[0]])return null
  const m=text.match(item[1]);fields[item[0]]=m
  text=text.slice(m[0].length).trim().replace(/^y /,'')
 }
 if(!fields.nude)return null
 const pose=fields.pose?.[1],where=fields.bed?.[1],direction=fields.orientation?.[1],touch=fields.hands
 const parts=['2D anime drawing of a nude adult '+(female?'woman':'man'),'age 30','mature features and adult proportions']
 if(pose)parts.push(pose==='de pie'?'standing':pose==='de espaldas'?'back view':pose.startsWith('sentad')?'seated':'lying down')
 if(direction)parts.push(direction==='boca arriba'?'face up':direction==='boca abajo'?'face down':'on one side')
 if(where)parts.push(where==='cama'?'on a bed':'on a couch')
 if(touch){
  const both=touch[2]?touch[2]==='manos':touch[3].endsWith('s')
  const area=female?(both?'her breasts':'one breast'):'his chest'
  const cover=/cubriendo|tapando/.test(touch[0])
  parts.push((both?'both hands':'one hand')+(cover?' covering ':' on ')+area)
 }
 return {label:female?'Mujer adulta':'Hombre adulto',subject:parts.join(', ')}
}
