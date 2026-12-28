// Runtime primitives only. The model writes the world, state, controls, art and rules.
export const apiSpec = [
 'Escribe SOLO JavaScript en español sin HTML ni imports para un motor Canvas 2D ya instalado. Objetivo 900 tokens. Usa pocas variables, cada una en una línea propia. Para series utiliza arrays y bucles. Inicializa tu estado con let y const, luego declara function frame(dt){...} completa. El motor llama a frame cada fotograma, dt en segundos. No crees canvas, eventos, bucle, botones ni reinicio. No llames frame.',
 'Ya existen ctx y un lienzo 960x540. Usa down("up"), down("left"), down("right"), down("down"), down("space") para consultar teclas. elapsed = segundos. Funciones ya definidas: clamp(n,min,max), rect(x,y,w,h,color), circle(x,y,r,color), line(x,y,x2,y2,grosor,color), text(mensaje,x,y,tamaño,color), finish("Ganaste" o "Perdiste"), hud("texto de estado").',
 'Cada frame primero actualiza la lógica y luego dibuja el escenario con coordenadas de pantalla y colores hex. No redefinas el API. Dibuja detalles reconocibles en varias capas, usa contraste. Código conciso hasta el cierre de frame. Define todas las variables. Ningún recurso externo. No uses comentarios.'
].join('\n')
export function scriptBody(text){
 const body=text.match(/\x60\x60\x60(?:js|javascript)?\s*\n([\s\S]*?)(?:\x60\x60\x60|$)/i)?.[1]??text
 return body.replace(/^\s*<script[^>]*>|<\/script>\s*$/gi,'').trim()
}
export function buildArcade(source){
 return String.raw`<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Juego interactivo</title>
<style>
*{box-sizing:border-box}body{background:#0d1018;color:#f3f3ff;margin:0;display:grid;place-items:center;min-height:100svh;font:600 14px system-ui;overscroll-behavior:none}
main{width:min(100%,1150px,calc(177svh - 190px))}section{position:relative;overflow:hidden;border-radius:12px;background:#171c2a}
header,nav{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:48px;padding:4px}
canvas{width:100%;display:block}button{background:#22293a;border:1px solid #ffffff25;color:inherit;min-width:40px;min-height:37px;padding:0 12px;border-radius:9px;cursor:pointer;user-select:none;touch-action:none}
button:hover,button:active{background:#394767}button:focus-visible{outline:2px solid #8fffea}
span{color:#80efd2;margin-right:auto}#screen{position:absolute;inset:0;background:#080a18b8;backdrop-filter:blur(3px);text-align:center;place-content:center}
#screen:not([hidden]){display:grid}#play{background:#8fffea;color:#0d1820;font-weight:bold}
nav{justify-content:center}small{color:#c4c9db;margin-left:auto}@media(max-width:630px){small{display:none}main{min-width:min(100vw,460px)}}
</style></head><body><main>
<header><span id="info"></span><button id="pause">Pausa</button><button id="reset">Reiniciar</button></header>
<section><canvas width="960" height="540"></canvas><div id="screen" hidden><h1></h1><button id="play">Jugar</button></div></section>
<nav><button data-key="left">←</button><button data-key="up">↑</button><button data-key="down">↓</button><button data-key="right">→</button><button data-key="space">Acción</button><small>Flechas o WASD · Espacio · P pausa · R reinicia</small></nav>
</main>
<script>
"use strict";
const $=s=>document.querySelector(s),ctx=$("canvas").getContext("2d"),keys=new Set();
const down=k=>keys.has(k),clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function line(x,y,x2,y2,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
function text(t,x,y,size,c){ctx.fillStyle=c;ctx.font="bold "+size+"px system-ui";ctx.fillText(t,x,y)}
function hud(t){$("#info").textContent=t}
function world(){
// BEGIN WORLD
${source}
// END WORLD
return frame
}
let elapsed=0,last=0,over=false,paused=false,advanceGame;
function overlay(t){$("#screen").hidden=!t;$("h1").textContent=t;$("#play").textContent=over?"Jugar otra vez":"Continuar";$("#pause").textContent=paused?"Continuar":"Pausa"}
function finish(t){over=true;overlay(t||"Fin de la partida")}
function pause(){if(!over){paused=!paused;keys.clear();overlay(paused?"Pausa":"")}}
function reset(){over=paused=false;elapsed=0;keys.clear();overlay("");hud("");advanceGame=world()}
$("#play").onclick=()=>over?reset():pause();$("#pause").onclick=pause;$("#reset").onclick=reset;
const controls={ArrowUp:"up",ArrowLeft:"left",ArrowRight:"right",ArrowDown:"down",KeyA:"left",KeyW:"up",KeyS:"down",KeyD:"right",Space:"space"};
for(const type of ["keydown","keyup"])addEventListener(type,e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const k=controls[e.code];if(k){e.preventDefault();if(type==="keydown")keys.add(k);else keys.delete(k)}
 if(type==="keydown"&&!e.repeat){if(e.code==="KeyR")reset();if(e.code==="KeyP")pause()}
});
for(const b of document.querySelectorAll("[data-key]")){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys.delete(b.dataset.key)
}
const surface=$("canvas")
surface.style.touchAction="none"
surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);keys.add("space")}
surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=()=>keys.delete("space")
addEventListener("blur",()=>keys.clear());
function tick(now){
 const dt=clamp((now-last)/1000,0,.05);last=now;
 if(!paused&&!over){elapsed+=dt;ctx.save();ctx.clearRect(0,0,960,540);advanceGame(dt);ctx.restore()}
 requestAnimationFrame(tick)
}
reset();requestAnimationFrame(tick)
</script></body></html>`
}
