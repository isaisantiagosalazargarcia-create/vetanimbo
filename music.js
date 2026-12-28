// Browser instrument. Store a reproducible arrangement, render offline only on demand.
function musicIntent(raw){
 const q=foldIntent(raw)
 if(q.length>600||! /^(?:(?:oye|por favor|puedes|quiero que|ahora|me) )*(?:crea\w*|haz\w*|genera\w*|compon\w*|dame|produce\w*|quiero|necesito|ocupo)\b/.test(q)||!/\b(?:musica|beat|beats|cancion|pista instrumental|soundtrack|banda sonora|melodia|instrumental|loop musical)\b/.test(q)||/\b(?:codigo|letra|lyrics|html|script|tutorial|programa|pagina|plugin|prompt|juego de musica)\b/.test(q))return null
 if(/\b(?:cantad\w*|con voces|con voz|con letra|que cante|vocales|cantante)\b/.test(q))return {answer:'El estudio actual trabaja con instrumentos y percusión. ¿Quieres una versión instrumental sin voz?'}
 if(/\b(?:reproduce|copia|identic\w*|misma melodia|cover|remix|igual a|exact\w*)\b/.test(q))return {answer:'El estudio compone patrones originales. Dime género, instrumentos y tempo para crear uno nuevo.'}
 const mode=/lo.?fi|chill|suave|relaj|tranquil/.test(q)?'Calma':/batalla|boss|epic|accion|persecucion/.test(q)?'Batalla':/retro|8.?bit|pixel|chiptune/.test(q)?'Retro':'Electrónica'
 const bpm=+q.match(/(\d{2,3})\s*(?:bpm|ppm)/)?.[1]||({'Calma':82,'Batalla':145,'Retro':132,'Electrónica':116})[mode]
 const seconds=+q.match(/(\d{1,3})\s*(?:s\b|seg)/)?.[1]||(+q.match(/(\d)\s*min/)?.[1]*60)||30
 const music={mode,bpm:Math.max(50,Math.min(200,bpm)),seconds:Math.max(5,Math.min(120,seconds)),seed:crypto.getRandomValues(new Uint32Array(1))[0],minor:!(/feliz|alegre|mayor/.test(q))&&!/Retro/.test(mode),drums:!/(sin (?:bateria|percusion)|solo piano)/.test(q)}
 return {music,answer:'Preparé una base instrumental original de **'+music.seconds+' segundos** a '+music.bpm+' BPM. Puedes escucharla, cambiar el ritmo y exportarla en WAV. El audio se sintetiza en el navegador.'}
}
function renderBeat(p){
 const hz=32000,count=hz*p.seconds,beat=60/p.bpm,samples=new Float32Array(count)
 let seed=p.seed>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const tau=2*Math.PI,retro=p.mode==='Retro',hard=p.mode==='Batalla',soft=p.mode==='Calma'
 const scale=p.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11],root=45+Math.floor(rand()*6)
 const pitch=n=>440*2**((root+scale[n%7]+12*Math.floor(n/7)-69)/12)
 const chord=[0,2+Math.floor(rand()*4),rand()>.45?3:5,4]
 const melody=Array.from({length:16},()=>Math.floor(rand()*5))
 function tone(at,duration,freq,level,kind){
  const start=Math.floor(at*hz),end=Math.min(count,start+Math.round(duration*hz))
  let prev=0
  for(let i=start;i<end;i++){
   const t=(i-start)/hz,phase=tau*freq*t
   let wave
   if(kind===0)wave=Math.sin(tau*(47*t+2.6*(1-Math.exp(-45*t))))
   else if(kind<3){const z=2*rand()-1;wave=kind===1?(z-prev)*.48:z*.65+Math.sin(tau*186*t)*.35;prev=z}
   else if(kind===3)wave=Math.sin(phase)+.25*Math.sin(phase*2)
   else if(kind===4)wave=Math.sin(phase)+.28*Math.sin(phase*1.004)
   else wave=retro?Math.tanh(3*Math.sin(phase)):Math.sin(phase+1.25*Math.exp(-12*t)*Math.sin(phase*2))+.22*Math.sin(phase*3.003)
   const attack=kind===4?.09:kind<=2?.002:.009
   samples[i]+=wave*level*Math.min(1,t/attack,(end-i)/400)*Math.exp(-t/duration*(kind===4?.9:kind<3?5:3))
  }
 }
 for(let bar=0;bar*4*beat<p.seconds;bar++){
  const c=chord[bar%4],time=bar*4*beat
  for(const i of [0,2,4])tone(time,beat*4,pitch(c+i+7),.056,4)
  for(let k=0;k<8;k++){
   const t=time+beat*k*.5+(soft&&k%2?.028:0)
   if(p.drums){
    if(k===0||k===4||!soft&&k%2===0||hard&&k===7)tone(t,.38,0,.58,0)
    if(k===2||k===6)tone(t,.22,0,.23,2)
    if(k%2||bar%4===3)tone(t,.065,0,.075,1)
   }
   if(k%2===0||hard)tone(t,beat*.93,pitch(c+(k===6?4:0))/2,.235,3)
   if(k===0||melody[k+8*(bar%2)]!==0){
    const n=c+7+(k===0?0:melody[k+8*(bar%2)])+(bar%8>=4?7:0)
    tone(t,beat*(soft?1.8:.87),pitch(n),.133,5)
    tone(t+beat*.75,beat*.84,pitch(n),.035,5)
   }
  }
 }
 const buf=new ArrayBuffer(44+2*count),v=new DataView(buf)
 function label(offset,str){for(let i=0;i<str.length;i++)v.setUint8(offset+i,str.charCodeAt(i))}
 label(0,'RIFF');v.setUint32(4,buf.byteLength-8,true);label(8,'WAVEfmt ');v.setUint32(16,16,true)
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,hz,true);v.setUint32(28,hz*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true)
 label(36,'data');v.setUint32(40,count*2,true)
 for(let i=0;i<count;i++)v.setInt16(44+i*2,Math.tanh(1.4*samples[i])*Math.min(1,(count-i)/(hz*.45))*31600,true)
 return new Blob([buf],{type:'audio/wav'})
}
function musicControls(parent,plan){
 const p={...plan},root=html('div','musicBox'),audio=html('audio'),info=html('span'),tempo=html('input')
 const link=html('a','','Descargar WAV')
 audio.controls=true;audio.hidden=link.hidden=true;link.download='Veta-'+p.mode+'.wav'
 tempo.type='range';tempo.min=50;tempo.max=200;tempo.value=p.bpm;tempo.ariaLabel='Tempo en BPM'
 const clear=()=>{audio.pause();if(audio.src)URL.revokeObjectURL(audio.src);audio.removeAttribute('src');link.removeAttribute('href');audio.hidden=link.hidden=true;info.textContent=p.mode+' · '+p.bpm+' BPM · '+p.seconds+' s'}
 tempo.oninput=()=>{p.bpm=+tempo.value;clear()}
 const play=btn('Escuchar',async()=>{
  clear();play.disabled=true
  try{
   await new Promise(r=>requestAnimationFrame(r))
   const url=URL.createObjectURL(renderBeat(p))
   audio.src=link.href=url;audio.hidden=link.hidden=false
   await audio.play().catch(()=>{})
  }finally{play.disabled=false}
 },'solid','play')
 root.append(info,tempo,actions(play,btn('Otra variación',()=>{p.seed=crypto.getRandomValues(new Uint32Array(1))[0];clear();play.click()}),link),audio)
 parent.append(root);clear()
 const observer=new MutationObserver(()=>{if(!root.isConnected){clear();observer.disconnect()}})
 observer.observe($('turns'),{childList:true})
}
addTool('Diseño','Música instrumental','Crea una base por género, tempo y duración. Exporta en WAV.','play',()=>{closeModal();activate('','Crea música instrumental para un juego retro a 120 BPM de 30 segundos')})
