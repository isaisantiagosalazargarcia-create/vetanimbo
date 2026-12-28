// Read only the JSON chunk of GLB 2. No external textures, scripts or model geometry are loaded.
async function glbReport(file){
 const malformed=()=>{throw Error('El GLB está incompleto o su estructura no es válida.')};
 if(file.size<24)malformed();
 const head=new DataView(await file.slice(0,20).arrayBuffer());
 const u=i=>head.getUint32(i,true);
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==file.size||u(16)!==0x4e4f534a||!u(12)||u(12)%4||u(12)+20>file.size)malformed();
 if(u(12)>12582912)throw Error('El índice del modelo supera 12 MB. Exporta una selección de la escena.');
 let data;
 try{data=JSON.parse(await file.slice(20,20+u(12)).text())}catch{malformed()}
 if(data?.asset?.version!=='2.0')malformed();
 const list=key=>{const arr=data[key]??[];if(!Array.isArray(arr))malformed();return arr};
 const meshes=list('meshes'),nodes=list('nodes'),access=list('accessors'),skins=list('skins'),clips=list('animations');
 const vertexSets=new Set()
 let triangles=0,other=0,unknown=0;
 for(const mesh of meshes){
  if(!Array.isArray(mesh?.primitives))malformed();
  for(const p of mesh.primitives){
   if(Number.isInteger(p?.attributes?.POSITION))vertexSets.add(p.attributes.POSITION)
   const mode=p?.mode??4,idx=p?.indices??p?.attributes?.POSITION;
   const length=Number.isSafeInteger(idx)?access[idx]?.count:null;
   if(!Number.isSafeInteger(length)||length<0||length>4294967295){unknown++;continue}
   if(mode===4)triangles+=Math.floor(length/3);
   else if(mode===5||mode===6)triangles+=Math.max(0,length-2);
   else other++
  }
 }
 const skinned=nodes.filter(n=>Number.isInteger(n?.skin)&&skins[n.skin]&&Number.isInteger(n.mesh)&&meshes[n.mesh]).length;
 const joints=new Set(skins.flatMap(s=>Array.isArray(s?.joints)?s.joints.filter(Number.isInteger):[])).size;
 const external=[...list('buffers'),...list('images')].filter(x=>typeof x?.uri==='string'&&!x.uri.startsWith('data:')).length;
 const detail=[
  ['Mallas',meshes.length],['Nodos',nodes.length],['Materiales',list('materials').length],['Texturas',list('textures').length],
  ['Triángulos por malla, sumados sin repetir instancias',unknown?'Conteo incompleto':triangles],
  ['Esqueletos de deformación (skins)',skins.length],['Nodos de malla con skin',skinned],['Articulaciones únicas en skins',joints],['Animaciones',clips.length],
  ['Referencias externas sin abrir',external],['Vértices de posición',Array.from(vertexSets).reduce((s,i)=>s+(Number.isSafeInteger(access[i]?.count)?access[i].count:0),0)]
 ];
 if(other)detail.push(['Primitivas de puntos o líneas',other]);
 const text='Inventario del archivo GLB 2.0\n'+detail.map(([k,v])=>'• '+k+' · '+v).join('\n')+'\n\nSolo se revisó la estructura. La apariencia, el movimiento y el funcionamiento en el juego requieren una prueba visual.';
 return {name:file.name,text,summary:true,size:file.size,stats:detail}
}
function wantsInventory(ask){
 return !ask||(/\b(?:revisa|resumen|inventario|cuant[ao]s?|tiene|incluye|trae|mallas|materiales|animaciones|huesos|texturas|triangulos|que hay|esqueleto|rig)\b/.test(ask.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())&&!/\b(?:por qu[eé]|arregl\w*|optimiz\w*|compara\w*|c[oó]mo|convierte\w*|recomiend\w*|sugiere\w*|mejora\w*|explica\w*|escribe\w*|genera\w*)\b/i.test(ask))
}
