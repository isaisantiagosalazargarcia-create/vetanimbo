const workLabel={project:'Proyecto · Planificar',code:'Código · Planificar',arcade:'Juego · Crear y probar',game:'Juego · Crear y probar',web:'HTML · Crear y probar'}
function workReport(t){
 const r=t.work,box=html('details','workReport')
 const issues=r.issues.length,web=['web','arcade','game'].includes(r.kind)
 const label=issues?'Borrador · '+issues+(issues===1?' observación':' observaciones'):r.checks.length?'Comprobaciones · '+r.checks.length:r.plan?'Plan de entrega':'Detalles de la entrega'
 const heading=html('summary','',label)
 if(r.passes>1)heading.append(html('span','',' · 2 intentos'))
 box.classList.toggle('hasIssues',!!issues)
 box.append(heading)
 if(issues){box.open=true;for(const issue of r.issues)box.append(html('p','error',issue))}
 if(r.checks.length)box.append(html('p','',r.checks.join(' · ')))
 if(r.skipped)box.append(html('p','muted',r.skipped))
 if(web&&r.checks.includes('Inicio en navegador aislado'))box.append(html('small','','Prueba breve sin red. Quedan por revisar el diseño y el flujo completo.'))
 if(r.plan){
  for(const [key,label] of [['goal','Objetivo'],['design','Diseño propuesto'],['behavior','Comportamiento esperado'],['check','Prueba propuesta']]){
   const row=html('p');row.append(html('strong','',label+' · '),r.plan[key]);box.append(row)
  }
 }
 return box
}
