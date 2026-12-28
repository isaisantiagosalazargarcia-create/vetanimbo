// The local tools accept a closed grammar. User input never becomes executable JS.
const plainText=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
function evaluateFormula(src,values={}){
 const tokens=src.toLowerCase().replace(/\bmath\./g,'').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').match(/\d+(?:\.\d+)?|[a-z_]\w*|==|>=|<=|!=|&&|\|\||[^\s]/g)||[]
 if(!tokens.length||tokens.length>120)return
 let at=0
 const ops=new Map([
  ['or',[1,(a,b)=>a||b]],['o',[1,(a,b)=>a||b]],['||',[1,(a,b)=>a||b]],
  ['and',[2,(a,b)=>a&&b]],['y',[2,(a,b)=>a&&b]],['&&',[2,(a,b)=>a&&b]],
  ...['==','!=','>=','<=','>','<'].map((s,i)=>[s,[3,(a,b)=>[a===b,a!==b,a>=b,a<=b,a>b,a<b][i]]]),
  ['+',[4,(a,b)=>a+b]],['-',[4,(a,b)=>a-b]],['*',[5,(a,b)=>a*b]],['/',[5,(a,b)=>a/b]]
 ])
 const unary={abs:Math.abs,sqrt:Math.sqrt,round:Math.round,floor:Math.floor,ceil:Math.ceil}
 function parse(min){
  const t=tokens[at++]
  let left
  if(t==='('||Object.hasOwn(unary,t)){
   if(t!=='('&&tokens[at++]!=='(')throw Error()
   left=parse(1)
   if(tokens[at++]!==')')throw Error()
   if(t!=='(')left=unary[t](left)
  }else if(t==='-'||t==='+')left=(t==='-'?-1:1)*parse(6)
  else if(Object.hasOwn(values,t))left=values[t]
  else if(/^\d/.test(t))left=Number(t)
  else throw Error()
  while(ops.has(tokens[at])&&ops.get(tokens[at])[0]>=min){
   const [rank,calc]=ops.get(tokens[at++])
   const right=parse(rank+1)
   if(rank<=2?(typeof left!=='boolean'||typeof right!=='boolean'):(!Number.isFinite(left)||!Number.isFinite(right)))throw Error()
   left=calc(left,right)
   if(typeof left==='number'&&(!Number.isFinite(left)||Math.abs(left)>Number.MAX_SAFE_INTEGER))throw Error()
  }
  return left
 }
 try{const v=parse(1);if(at===tokens.length&&(typeof v==='boolean'||Number.isFinite(v)))return v}catch{}
}
function quantityReply(ask){
 const q=plainText(ask).replace(/\s+/g,' ').replace(/^sin (?:escribir |usar |generar )?codigo[,.: ]+/,'')
 if(q.length>550||/\b(?:explica\w*|programa|implementa\w*|demuestra|script|codigo|pseudocodigo|impuestos?|iva|redondea\w*|estimacion|aproximad\w*)\b/.test(q))return
 const literal=q.replace(/(\d) por (?=\d)/g,'$1*').match(/(?:^|sal del rol[. ]+)[¿ ]*(?:(?:cuanto (?:es|da)|calcula|resuelve|evalua) )?([0-9+÷×*/(). −-]+?)\s*[?!.]*(?:\s*solo (?:el )?(?:numero|resultado|total)[.!]?)?$/)
 if(literal&&/[+÷×*/−-]/.test(literal[1])){
  const v=evaluateFormula(literal[1])
  if(typeof v==='number')return String(+v.toPrecision(14))
 }
 const def=q.match(/\b[a-z_]\w*\(([a-z])\s*,\s*([a-z])\)\s*(?:vale|es|=)\s*([^.;?]+)[.;]\s*(?:evalua|calcula|prueba)\s+(.+)/)
 if(def&&def[1]!==def[2]){
  const fields=def[4].split(/[.;?]/)[0],pairs=[...fields.matchAll(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/g)]
  if(pairs.length&&pairs.length<=20&&!fields.replace(/\(\s*-?\d+\s*,\s*-?\d+\s*\)|[, y]/g,'')){
   const r=pairs.map(([,a,b])=>evaluateFormula(def[3],{[def[1]]:+a,[def[2]]:+b}))
   if(r.every(x=>typeof x==='boolean'))return r.join(', ')
  }
 }
 const one=q.match(/(?:formula [^?.]{0,50} (?:es|vale)|\b\w+\([a-z]\)\s*=)\s*([^;?.]+)[;.]\s*si ([a-z]) (?:es|vale|=) (-?\d+)\b/)
 if(one&&/\b(?:cuanto|calcula|resultado)\b/.test(q)){
  const v=evaluateFormula(one[1],{[one[2]]:+one[3]})
  if(typeof v==='number')return String(v)
 }
 const nums=q.match(/\d+(?:\.\d+)?/g)||[]
 if(nums.length>7||/[-+]\s*\d/.test(q))return
 const short=/\bsolo (?:el )?(?:numero|resultado|total)\b|\bsolo un numero\b/.test(q)
 const show=(total,op)=>Number.isSafeInteger(total)?short?String(total):op+' = **'+total+'**.':undefined
 // For evenly spaced discrete events, the first event is observed, not inferred.
 const amount=q.match(/\b(\d{1,7}) (?:de dano|puntos de dano|de curacion|puntos por evento)\b/)
 const cadence=q.match(/\b(un[ao]?|dos|tres|cuatro|cinco|\d{1,4}) (?:veces|vez|golpes?|ataques?|eventos?|pulsos?) por segundo\b/)
 const target=q.match(/\b(?:bajar|quitar|curar|recuperar|alcanzar|sumar) (\d{1,8}) (?:de vida|puntos|hp)\b/)
 const first=q.match(/\bprimer(?:a)? (?:golpe|ataque|pulso|evento|curacion) (?:cae |es |ocurre |sucede )?(?:en el segundo |a los |a t=)(\d{1,4}(?:\.\d+)?)\b/)
 if(amount&&cadence&&target&&first&&/\bcuanto (?:tiempo|tarda|tardaria)\b/.test(q)&&!/\b(?:critico\w*|armadura|resistencia|escudo|pausas?|recarga|regenera\w*|fall[ao]\w*|a veces|probabilidad|bonus|defensa|reduce\w*|rango|json|tabla)\b|%/.test(q)){
  const hz=({un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5})[cadence[1]]||Number(cadence[1])
  if(!hz||!+amount[1]||!+target[1]||nums.length!==3+Number(/^\d/.test(cadence[1])))return
  const hits=Math.ceil(target[1]/amount[1]), seconds=+first[1]+(hits-1)/hz
  const value=Number(seconds.toFixed(6))
  if(short)return String(value)
  return '**'+(value===seconds?'':'≈ ')+value+' s**. Se requieren '+hits+' impactos de '+amount[1]+' para alcanzar '+target[1]+'. El primero ocurre en t = '+first[1]+' s, así que transcurren '+(hits-1)+' intervalos de 1/'+hz+' s.'
 }
 const boundary=q.match(/\b(mayor|menor) que (\d{1,8}) (?:en vez de|en lugar de|vs|o) \1 o igual a \2\b/)
 if(boundary&&nums.every(n=>n===boundary[2])&&/\b(?:ejemplo|caso|diferencia|demuestr\w*)\b/.test(q)&&!/\b(?:javascript|python|sql|funcion|escribe codigo|json|html|porcentaje)\b|%/.test(q)){
  const op=boundary[1]==='mayor'?'>':'<', n=boundary[2]
  const quote=String.fromCharCode(96)
  return 'Prueba con **'+n+'**. '+quote+n+' '+op+' '+n+quote+' es falso y '+quote+n+' '+op+'= '+n+quote+' es verdadero. La primera condición excluye el valor exacto del límite y la segunda lo acepta.'
 }
 // A single batch requires whole machines. Leave multi-step production to the model.
 const capacity=q.match(/\b(?:necesito|ocupo|quiero producir|requiero) (\d{1,8}) ([a-z]+)[., ]+cada (horno|maquina|fundidora|fabrica|generador|minero) (?:me da|da|procesa|produce|hace) (\d{1,8})(?: ([a-z]+))? por (?:tanda|ciclo|lote)\b/)
 if(capacity&&nums.length===2&&(!capacity[5]||capacity[5]===capacity[2])&&+capacity[4]&&+capacity[1]&&new RegExp('cuant[ao]s '+capacity[3]+'s ').test(q)&&/\b(?:un[ao]? (?:sol[ao] )?(?:tanda|ciclo|lote))\b/.test(q)&&!/\b(?:ya|tengo|extra|pierdo|sobran|fallan|menos|doble|restan)\b|%/.test(q)){
  const count=Math.ceil(capacity[1]/capacity[4])
  return short?String(count):'Necesitas **'+count+'**. Con '+(count-1)+' producirías '+((count-1)*capacity[4])+' y con '+count+' llegas a '+count*capacity[4]+'.'
 }
 const layout=q.match(/(\d+) (?:botones|elementos|tarjetas|iconos|columnas) de (\d+) px.*?(\d+) (?:huecos|espacios|separaciones) de (\d+) px.*?margenes.{0,16}suman (\d+) px.*?(?:pantalla|ancho|contenedor).{0,12}?(\d+) px/)
 if(layout&&nums.length===6&&/sobran|faltan|caben/.test(q)){
  const [,count,width,gaps,pad,margin,available]=layout.map(Number)
  const used=count*width+gaps*pad+margin,diff=available-used
  if(Number.isSafeInteger(diff))return (diff===0?'Cabe justo':(diff<0?'Faltan ':'Sobran ')+Math.abs(diff)+' px')+'. El conjunto ocupa '+used+' px de los '+available+' px disponibles.'
 }
 const volume=q.match(/\b(\d+) (?:capas|pisos|niveles|filas) de (\d+) (?:por|x|×) (\d+) (?:bloques|piezas|cubos|casillas)\b/)
 if(volume&&/cuantos?|total/.test(q)){
  const change=q.match(/\b(quito|retiro|resto|agrego|sumo) (\d+) \w+ en total/)
  if(nums.length===(change?4:3)){
   const delta=change?(change[1]==='agrego'||change[1]==='sumo'?1:-1)*Number(change[2]):0
   return show(volume[1]*volume[2]*volume[3]+delta,volume.slice(1).join(' × ')+(delta?(delta>0?' + ':' − ')+Math.abs(delta):''))
  }
 }
 const batch=q.match(/(\d+) (?:maquinas|hornos|fundidoras|recolectores|generadores|fabricas|mineros) que (?:hacen|producen|generan|dan) (\d+) \w+ cada (\d+) (segundos?|minutos?|horas?).{1,80}?\ben (\d+) (segundos?|minutos?|horas?)/)
 if(batch&&nums.length===4&&!/entre tod[oa]s|en conjunto|en total cada|descanso|se detienen/.test(q)){
  const [,a,b,n,u,m,v]=batch,sec=x=>({s:1,m:60,h:3600}[x[0]])
  const cycles=Math.floor(m*sec(v)/(n*sec(u)))
  if(n>0)return show(a*b*cycles,a+' × '+b+' × '+cycles)
 }
 const base=q.match(/\b(?:vale|cuesta|precio (?:es |de )?)\s*\$?(\d+(?:\.\d+)?)\s*(?:pesos|monedas|mxn)\b/)
 const changes=[...q.matchAll(/\b(descuento|rebaja|reduzco|aumento|incremento|subo|bajo)\b(?: (?:el |al )?precio(?: rebajado)?)?(?: de| del| en| un| en un)? (\d+(?:\.\d+)?)\s*%/g)]
 if(base&&changes.length&&nums.length===1+changes.length&&base.index<changes[0].index&&!/precio original|puntos porcentuales|no aplic|o bien|comision|cuanto ahorro|cuanto (?:es|vale) el descuento/.test(q)){
  // Keep decimal strings exact until the final half-up rounding to cents.
  const decimal=s=>[BigInt(s.replace('.','')),10n**BigInt(s.split('.')[1]?.length||0)]
  let [num,den]=decimal(base[1])
  const parts=[base[1]]
  for(const [,label,pct] of changes){
   const [points,scale]=decimal(pct),up=/aumento|incremento|subo/.test(label)
   const factor=100n*scale+(up?points:-points)
   if(factor<0n)return
   parts.push('(1 '+(up?'+':'−')+' '+pct+'/100)')
   num*=factor;den*=100n*scale
  }
  const cents=(num*200n+den)/(den*2n)
  if(cents>BigInt(Number.MAX_SAFE_INTEGER))return
  const total=String(cents/100n)+(cents%100n?'.'+String(cents%100n).padStart(2,'0').replace(/0$/,''):'')
  return short?total:parts.join(' × ')+' = **'+total+'**.'
 }
}
function percentageSales(q){
 if(!q.includes('%')||!/\bcomision\b/.test(q)||/otra|aparte|adicional|mas iva|antes de|despues de|porcentaje variable/.test(q))return
 const count=q.match(/\b(?:vendi|vendo|vendemos|vender|vendiera)\s+(\d{1,6})\s+(?:copias|unidades|productos|plugins|ventas|licencias)\b/)
 const price=q.match(/\ba\s+(\d{1,7}(?:\.\d{1,2})?)\s*(?:pesos|mxn)\b/)
 const rate=q.match(/(\d{1,3}(?:\.\d{1,2})?)\s*%\s*(?:de )?comision\b/)||q.match(/\bcomision (?:del? )?(\d{1,3}(?:\.\d{1,2})?)\s*%/)
 const fixed=q.match(/\b(?:inverti|gaste|gastos fijos (?:de )?|inversion inicial (?:de )?)\s*(\d{1,7}(?:\.\d{1,2})?)\s*(?:pesos|mxn)\b/)
 if(!count||!price||!rate||Number(rate[1])>100||!fixed&&/gastos|inversion|costos|gaste|inverti/.test(q))return
 if((q.match(/\d+(?:\.\d+)?/g)||[]).length!==(fixed?4:3))return
 const gross=Math.round(+price[1]*100)*Number(count[1]),fee=Math.round(+rate[1]*100),cost=fixed?Math.round(+fixed[1]*100):0
 if(!Number.isSafeInteger(gross*fee))return
 const net=gross-Math.round(gross*fee/10000)-cost
 const result=(net/100).toLocaleString('es-MX',{maximumFractionDigits:2})+' pesos'
 if(/\bsolo (?:el )?(?:total|numero|resultado)\b/.test(q))return result
 return count[1]+' × '+price[1]+' = '+gross/100+' pesos brutos. Tras descontar '+Math.round(gross*fee/10000)/100+' pesos de comisión sobre el total'+(fixed?' y '+cost/100+' pesos de gastos':'')+' quedan **'+result+'**.'
}
