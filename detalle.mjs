// Preserve explicit media and relative positions. Don't push grain into flat art.
export function visualDetail(q,style){
 const s=q.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
 const rules=[]
 if(/\b(?:islas?|castillos?|ciudad(?:es)?|fortalezas?|montanas?|rocas?|casas?|edificios?) (?:\w+ )?(?:flotante\w*|levitando|en el aire|suspendid\w* en el (?:aire|cielo))\b/.test(s)&&!/\b(?:sobre (?:el )?(?:agua|mar|lago|oceano)|en (?:el )?(?:agua|mar|lago|oceano)|barco|balsa)\b/.test(s))rules.push('levitating high in the sky, entire rocky underside visible above a distant cloud layer, open sky beneath the subject')
 if(!['pixel','custom','watercolor'].includes(style)&&!/\b(?:sin textura|liso|minimalista|simple|plano|desenfo\w*|silueta)\b/.test(s)){
  if(/\b(?:cobre|laton|bronce|metal\w*|acero|aluminio|oro|plata|hierro)\b/.test(s))rules.push('fine metal grain, tight edge highlights, reflected surroundings, controlled specular contrast')
  if(/\b(?:ladrillos?|piedra|castillo|catedral|fortaleza|templo)\b/.test(s))rules.push('distinct stone courses, sharp masonry joints, fine bevels and recessed openings')
  if(/\b(?:madera|troncos?|roble|nogal)\b/.test(s))rules.push('directional wood grain following each surface')
  if(/\b(?:lana|tejid\w*|lino|bordad\w*|costura\w*)\b/.test(s))rules.push('clearly woven fibers following the folds, defined seams')
  if(/\b(?:engranajes?|robot|mecanic\w*|relojeria)\b/.test(s))rules.push('precisely fitted parts, clean panel lines, fine mechanical joints')
 }
 return rules.slice(0,3).join(', ')
}

// Bind local color words to the nearest architectural or mechanical noun.
// Leave style, age and material untouched. Never invent a color.
export function bindSurface(source,subject){
 const nouns={castillo:'castle',torre:'tower',fortaleza:'fortress',puente:'bridge',muro:'wall',faro:'lighthouse',casa:'house',techo:'roof',robot:'robot',auto:'car',coche:'car',carro:'car',avion:'airplane',buho:'owl',capa:'cape'}
 const colors={blanc:'white',negr:'black',roj:'red',azul:'blue',verde:'green',morad:'purple',dorad:'golden',amarill:'yellow',violeta:'violet',gris:'gray'}
 const raw=source.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
 if(/\b(?:sin|no|excepto|evita|ni|quita)\b/.test(raw))return subject
 for(const [k,v] of Object.entries(nouns)){
  const m=raw.match(new RegExp('\\b'+k+' (blanc|negr|roj|azul|verde|morad|dorad|amarill|violeta|gris)[oa]?\\b'))
  if(!m)continue
  const color=colors[m[1]]
  const target=new RegExp('\\b(?:'+color+' +)?'+v+'(?: +'+color+')?\\b','i')
  if(!target.test(subject)||subject.match(new RegExp('\\b'+v+'\\b','gi')).length>1)continue
  subject=subject.replace(target,'('+color+' '+v+':1.2)')
 }
 return subject
}
