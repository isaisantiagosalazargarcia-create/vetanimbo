// Non-modal selector. Anchor in viewport space so the scrolling composer never clips it.
const defaultsByModel={flash:0,plus:1,pro:2},effortLabels=['Bajo','Medio','Alto','Muy alto'];
let effort=Math.min(3,Math.max(0,parseInt(readPref('effort.'+model,defaultsByModel[model]),10)||0));
const trigger=$('engine'),popover=html('section','selector'),levelLabel=html('strong','level'),range=html('input','effortBar'),modelList=html('div','choices');
popover.id='selector';popover.hidden=true;popover.ariaLabel='Modelo y esfuerzo';popover.setAttribute('role','group');
trigger.setAttribute('aria-controls',popover.id);trigger.setAttribute('aria-expanded','false');
const modelToggle=btn('',()=>{modelList.hidden=!modelList.hidden;syncSelector();placeSelector()},'modelToggle');
const fastButton=btn('',()=>setEffort(0),'quickSet'),restore=btn('',()=>setEffort(defaultsByModel[model]),'quickSet','again');
fastButton.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 2 4 14h7l-1 8 10-12h-7z"/></svg>';
fastButton.title=fastButton.ariaLabel='Esfuerzo bajo';restore.title=restore.ariaLabel='Restablecer nivel';
const topSelector=html('div','topSelector'),centerSelector=html('div','selectorCenter');
centerSelector.append(levelLabel,modelToggle);topSelector.append(fastButton,centerSelector,restore);
range.type='range';range.min=0;range.max=3;range.step=1;range.ariaLabel='Nivel de esfuerzo';
range.oninput=()=>setEffort(Number(range.value));modelList.hidden=true;
popover.append(topSelector,range,modelList);document.body.append(popover);
function placeSelector(){
 if(popover.hidden)return;
 const r=trigger.getBoundingClientRect(),edge=10,w=popover.offsetWidth,h=popover.offsetHeight;
 popover.style.left=Math.round(Math.max(edge,Math.min(innerWidth-w-edge,r.left+r.width/2-w/2)))+'px';
 const y=r.top-h-10;
 popover.style.top=Math.round(Math.max(edge,y>=edge?y:Math.min(r.bottom+10,innerHeight-edge-h)))+'px'
}
function closeSelector(){
 popover.hidden=true;trigger.setAttribute('aria-expanded','false')
}
function setEffort(v){effort=v;pref('effort.'+model,v);syncSelector();controls();placeSelector()}
function syncSelector(){
 levelLabel.textContent=effortLabels[effort];range.value=effort;range.setAttribute('aria-valuetext',levelLabel.textContent);
 range.style.setProperty('--pct',effort*100/3+'%');
 $('levelShort').textContent=effortLabels[effort];
 trigger.title=labels[model]+' · Esfuerzo '+effortLabels[effort].toLowerCase();
 modelToggle.textContent=labels[model];modelToggle.insertAdjacentHTML('beforeend',icon('down'));modelToggle.setAttribute('aria-expanded',String(!modelList.hidden))
}
function chooseProfile(id){
 model=id;pref('model',id);
 effort=Math.min(3,Math.max(0,parseInt(readPref('effort.'+id,defaultsByModel[id]),10)||0));
 controls();syncSelector();closeSelector();trigger.focus()
}
trigger.onclick=()=>{
 if(!popover.hidden)return closeSelector();
 const img=kind()==='image';
 const desc=img?['Vista rápida','Detalle y composición','Máxima resolución']:['Respuestas rápidas','Uso diario y programación','Análisis y respuestas largas'];
 modelList.replaceChildren(...Object.entries(labels).map(([id,name],i)=>{
  const item=btn('',()=>chooseProfile(id),'model'+(id===model?' active':''));
  item.append(html('span','',name),html('small','',desc[i]));return item
 }));
 modelList.hidden=true;popover.hidden=false;trigger.setAttribute('aria-expanded','true');syncSelector();placeSelector()
};
syncSelector();
document.addEventListener('pointerdown',e=>{if(!trigger.contains(e.target)&&!popover.contains(e.target))closeSelector()},true);
document.addEventListener('focusin',e=>{if(!popover.hidden&&!trigger.contains(e.target)&&!popover.contains(e.target))closeSelector()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!popover.hidden){e.preventDefault();closeSelector();trigger.focus()}});
window.addEventListener('resize',placeSelector);
document.addEventListener('scroll',placeSelector,true);
