import {swipe,mark,currentHash} from './archive-links';
const root=document.querySelector<HTMLElement>('.ws')!;
const get=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
const all=(s:string)=>Array.from(root.querySelectorAll<HTMLElement>(s));
const dialog=get<HTMLDialogElement>('#classroom'),shell=get('.ws-shell'),pane=get('.ws-window');
const pl=document.documentElement.lang==='pl';
const t=(a:string,b:string)=>pl?a:b;
const totals:Record<string,number[]>=JSON.parse(root.dataset.minutes!);
const panels=all('[data-scene]'),steps=all('[data-step]');
const opener=get<HTMLButtonElement>('[data-teach]'),prev=get<HTMLButtonElement>('[data-prev]'),next=get('[data-next]');
const clock=get('[data-clock]'),readout=get('[role=timer]'),full=get('[data-full]');
let step=0,length='45',left=0,deadline=0,loop=0;
function paintTime(){
 const n=Math.max(0,Math.ceil(left/1000));
 readout.textContent=[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
 clock.setAttribute('aria-pressed',String(!!loop));
 const action=loop?t('Wstrzymaj minutnik','Pause timer'):left>0?t('Włącz minutnik','Start timer'):t('Czas minął. Zacznij od nowa','Time up. Start again');
 clock.setAttribute('aria-label',action+' · '+readout.textContent);
 clock.title=action;
 clock.toggleAttribute('data-done',n===0);
}
function pause(){
 if(loop){left=Math.max(0,deadline-Date.now());clearInterval(loop);loop=0}
 paintTime();
}
function reset(){
 pause();left=totals[length][step]*60000;paintTime();
}
clock.onclick=()=>{
 if(loop){pause();return}
 if(left<=0)reset();
 deadline=Date.now()+left;
 loop=window.setInterval(()=>{left=deadline-Date.now();if(left<=0)pause();else paintTime()},250);
 paintTime();
};
get('[data-rewind]').onclick=reset;
function changeLength(value:string,write=false){
 length=value==='15'?'15':'45';
 root.dataset.length=length;
 all('[data-length-pick]').forEach(btn=>btn.setAttribute('aria-pressed',String(length===btn.dataset.lengthPick)));
 if(write||currentHash().startsWith('time-'))mark('time-'+length,write);
 reset();
}
get('.ws-choice').hidden=get('.ws-prints').hidden=false;
changeLength(currentHash()==='time-15'?'15':'45');
all('[data-length-pick]').forEach(btn=>btn.onclick=()=>changeLength(btn.dataset.lengthPick!,true));
const clearPaper=()=>{delete document.body.dataset.paper};
window.addEventListener('afterprint',clearPaper);
all('[data-paper]').forEach(btn=>btn.onclick=async()=>{
 document.body.dataset.paper=btn.dataset.paper;
 await document.fonts.ready;
 window.print();
});

const choices=all('[data-event]'),dates=get('.ws-dates'),check=get<HTMLButtonElement>('[data-verify]');
const feedback=get('[data-feedback]'),reveal=get('[data-solve]'),again=get('[data-again]');
let order:string[]=[];
function answer(open:boolean,message=''){
 for(const btn of choices){
  const n=order.indexOf(btn.dataset.event!);
  btn.setAttribute('aria-pressed',String(n>=0));
  btn.querySelector('b')!.textContent=n<0?'–':String(n+1);
  btn.hidden=open;
 }
 check.disabled=order.length!==3;
 dates.hidden=again.hidden=!open;
 reveal.hidden=check.hidden=open;
 feedback.textContent=message;
}
choices.forEach(btn=>btn.onclick=()=>{
 const id=btn.dataset.event!;
 order=order.includes(id)?order.filter(k=>k!==id):[...order,id];
 answer(false,order.length+' / 3');
});
function solve(message:string){
 answer(true,message);
 again.focus({preventScroll:true});
 if(matchMedia('(max-width: 48rem)').matches)dates.scrollIntoView({block:'nearest',behavior:'instant'});
}
check.onclick=()=>{
 if(order.join('')==='012')solve(t('Kolejność jest poprawna. Wybierz datę, by sprawdzić źródło.','Correct. Select a date to check its source.'));
 else {const first=order.findIndex((id,i)=>Number(id)!==i);
  feedback.textContent=t('Sprawdź ponownie miejsce nr ','Check position ')+(first+1)+t('. Zmień wybór lub odsłoń daty.','. Edit your choices or reveal the dates.')}
};
reveal.onclick=()=>solve(t('Wybierz datę, by sprawdzić źródło.','Select a date to check its source.'));
again.onclick=()=>{order=[];answer(false);choices[0].focus()};
const zoom=get('[data-zoom]');
function zoomTo(value:boolean){
 zoom.setAttribute('aria-pressed',String(value));
 zoom.setAttribute('aria-label',value?t('Wróć do pytania','Back to the question'):t('Powiększ materiał','Enlarge image'));
 panels[0].toggleAttribute('data-zoomed',value);
}
zoom.onclick=()=>zoomTo(!panels[0].hasAttribute('data-zoomed'));
function silence(){
 const b=root.querySelector<HTMLButtonElement>('.stream-stage:not([hidden]) [data-stop-stream]');
 b?.click();
}
function show(index:number){
 if(index<0||index>=panels.length)return;
 pause();silence();zoomTo(false);
 step=index;
 panels.forEach((el,i)=>{el.hidden=step!==i;steps[i].setAttribute('aria-current',step===i?'step':'false')});
 prev.disabled=step===0;
 next.querySelector('span')!.textContent=step===4?t('Zakończ','Finish'):t('Dalej','Next');
 next.setAttribute('aria-label',next.querySelector('span')!.textContent!);
 get('[data-who]').hidden=step===0;
 get('[data-blind]').hidden=step!==0;
 reset();
 get('section[data-scene]:not([hidden]) h2').focus({preventScroll:true});
 pane.scrollTop=0;
}
const fsActive=()=>document.fullscreenElement===shell;
full.hidden=!document.fullscreenEnabled||!shell.requestFullscreen;
let pending=false;
full.onclick=async()=>{
 if(pending)return;
 pending=true;
 try {
  if(fsActive())await document.exitFullscreen();
  else {
   await shell.requestFullscreen();
   if(!dialog.open&&fsActive())await document.exitFullscreen();
  }
 }catch{full.hidden=true}
 finally{pending=false}
};
document.addEventListener('fullscreenchange',()=>{
 full.setAttribute('aria-pressed',String(fsActive()));
 full.setAttribute('aria-label',fsActive()?t('Opuść pełny ekran','Exit full screen'):t('Pełny ekran','Full screen'));
});
function cleanup(){
 pause();silence();
 if(fsActive())document.exitFullscreen().catch(()=>{});
}
function end(){
 cleanup();
 if(dialog.open)dialog.close();
}
dialog.addEventListener('close',()=>{if(!dialog.open){cleanup();opener.focus({preventScroll:true})}});
get('[data-end]').onclick=end;
if(typeof dialog.showModal==='function')opener.hidden=false;
opener.onclick=()=>{
 if(dialog.open)return;
 order=[];answer(false);
 dialog.querySelectorAll('details').forEach(el=>el.open=false);
 dialog.showModal();show(0);
};
prev.onclick=()=>show(step-1);
next.onclick=()=>step===4?end():show(step+1);
steps.forEach((btn,i)=>btn.onclick=()=>{if(i!==step)show(i)});
swipe(pane,delta=>show(step+delta));
dialog.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'&&panels[0].hasAttribute('data-zoomed')){e.preventDefault();zoomTo(false);zoom.focus();return}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();show(step+(e.key==='ArrowLeft'?-1:1));
 }
});
window.addEventListener('pagehide',end);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
