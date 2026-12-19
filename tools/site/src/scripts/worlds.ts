export {};
const pl=document.documentElement.lang==='pl';
const root=document.querySelector<HTMLElement>('.reel')!;
const pick=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
const all=<T extends HTMLElement=HTMLElement>(s:string)=>Array.from(root.querySelectorAll<T>(s));
const slides=all('.take'),cuts=all<HTMLAnchorElement>('[data-cut]');
const status=pick('.reel-announce'),strip=pick('.cuts'),screen=pick('[data-immersive]'),stage=pick('.reel-stage');
const tour=pick('[data-tour]'),room=pick<HTMLDialogElement>('.art-room'),zoom=pick('[data-zoom]');
const poster=pick<HTMLImageElement>('.art-panel img');
const doc=document.documentElement;
const count=slides.length,seconds=12;
let active=0,playing=false,tick=0,visible=true;
let last:HTMLElement|null=null;
const current=()=>slides[active];
function mark(key:string){
  try{history.replaceState(history.state,'','#'+key)}catch{/* local preview */}
}
function recentre(){
  const a=cuts[active];
  if(!a||strip.clientWidth===0)return;
  const centre=a.getBoundingClientRect().left-strip.getBoundingClientRect().left+(a.offsetWidth-strip.clientWidth)/2;
  strip.scrollLeft+=centre;
}
function show(index:number,source:'tour'|'visit'|'manual',dir=1){
  const next=(index+count)%count;
  if(source==='manual')stop();
  if(active===next&&source!=='visit')return;
  if(room.open)room.close();
  active=next;
  root.dataset.direction=String(dir);
  const key=current().id;
  for(const lang of document.querySelectorAll<HTMLAnchorElement>('.langs a'))
    lang.setAttribute('href',lang.getAttribute('href')!.split('#')[0]+'#'+key);
  slides.forEach((row,i)=>{
    row.hidden=i!==active;
    if(row.hidden)cuts[i].removeAttribute('aria-current');
    else cuts[i].setAttribute('aria-current','true');
  });
  root.dataset.land=key;
  root.dataset.index=String(active);
  window.dispatchEvent(new Event('vh:land'));
  if(source!=='visit'){
    mark(key);
    status.textContent=(active+1)+' / '+count+' · '+current().querySelector('h2')!.textContent;
  }
  recentre();
  if(source==='manual'&&document.activeElement?.matches('[data-cut]'))cuts[active].focus({preventScroll:true});
}
function visit(){
  const index=slides.findIndex(item=>'#'+item.id===location.hash);
  if(index>=0||!location.hash)show(Math.max(index,0),'visit');
}
function setPlaying(value:boolean){
  playing=value;
  tour.setAttribute('aria-pressed',String(value));
  tour.title=value?(pl?'Zatrzymaj pokaz':'Stop tour'):(pl?'Pokaz światów':'World tour');
  tour.setAttribute('aria-label',tour.title);
  tour.querySelector('span')!.textContent=value?'Stop':pl?'Pokaz':'Tour';
}
function stop(){
  clearTimeout(tick);
  tour.classList.remove('running');
  if(playing)setPlaying(false);
}
function cue(){
  clearTimeout(tick);
  if(!playing)return;
  tour.style.setProperty('--cycle',seconds+'s');
  tour.classList.remove('running');
  void tour.offsetWidth;
  tour.classList.add('running');
  tick=window.setTimeout(()=>{
    if(document.hidden||!visible||!playing)return stop();
    show(active+1,'tour');
    cue();
  },seconds*1000);
}
function sync(){
  const allow=doc.dataset.motion==='full'&&doc.dataset.mode==='cinematic';
  if(!allow||doc.dataset.live==='false'||document.querySelector('dialog[open],.mast details[open]'))stop();
  tour.hidden=!allow;
}
tour.onclick=()=>{
  if(playing)return stop();
  setPlaying(true);cue();
};
setPlaying(false);
document.addEventListener('toggle',e=>{if((e.target as Element).matches('dialog[open],.mast details[open]'))stop()},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
window.addEventListener('vh:mode',sync);
window.addEventListener('hashchange',()=>{stop();visit()});
window.addEventListener('resize',recentre);
window.addEventListener('pageshow',()=>{visit();sync()});
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{
  visible=e.isIntersecting;
  if(!visible)stop();
}).observe(stage);
root.addEventListener('focusin',e=>{if(!(e.target as Element).closest('[data-tour]'))stop()});
document.addEventListener('click',e=>{if(!(e.target as Element).closest('[data-tour]'))stop()},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
    stop();if(doc.classList.contains('wide-screen'))void expand(false);
    return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!visible||document.querySelector('dialog[open],.mast details[open]')||
    (e.target as Element)?.closest('input,select,textarea,.mast,.foot,[contenteditable]'))return;
  const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(dir){e.preventDefault();show(active+dir,'manual',dir)}
  if((e.key==='Home'||e.key==='End')&&(e.target as Element).closest('.cuts')){
    e.preventDefault();show(e.key==='Home'?0:count-1,'manual',e.key==='Home'?-1:1);
  }
});
cuts.forEach((a,i)=>a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();show(i,'manual',i>=active?1:-1);
});
for(const b of all('[data-turn]')){
  b.hidden=false;
  b.onclick=()=>{const d=Number(b.dataset.turn);show(active+d,'manual',d)};
}
let drag:{x:number;y:number;id:number}|undefined;
stage.addEventListener('pointerdown',e=>{
  if(e.isPrimary&&e.button===0&&!(e.target as Element).closest('a')){
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    stop();
  }
});
stage.addEventListener('pointercancel',()=>drag=undefined);
let blockTap=0;
window.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag=undefined;
  if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.45||Math.abs(dx)>innerWidth||room.open)return;
  const dir=dx<0?1:-1;blockTap=Date.now()+360;
  show(active+dir,'manual',dir);
});
let oldScroll=0;
function wide(value:boolean){
  const before=doc.classList.contains('wide-screen');
  if(before===value)return;
  if(value)oldScroll=scrollY;
  doc.classList.toggle('wide-screen',value);
  screen.title=value?(pl?'Opuść pełny ekran':'Exit full screen'):(pl?'Pełny ekran':'Full screen');
  screen.setAttribute('aria-label',screen.title);
  screen.setAttribute('aria-pressed',String(value));
  window.scrollTo(0,value?0:oldScroll);
  recentre();
}
// Fullscreen changes finish asynchronously. Respect the last click, including a
// second click before the browser has committed the native transition.
let requestedWide=false,transitioning=false;
function expand(value:boolean){
  requestedWide=value;
  wide(value);
  void syncFullscreen();
}
async function syncFullscreen(){
  if(transitioning)return;
  const next=requestedWide;
  transitioning=true;
  try{
    if(next&&document.fullscreenEnabled&&!document.fullscreenElement)await doc.requestFullscreen();
    else if(!next&&document.fullscreenElement===doc)await document.exitFullscreen();
  }catch{/* Keep the CSS fallback when the browser denies native fullscreen. */}
  finally{
    transitioning=false;
    if(next!==requestedWide)void syncFullscreen();
  }
}
screen.hidden=false;
screen.onclick=()=>expand(!requestedWide);
document.addEventListener('fullscreenchange',()=>{
  if(document.fullscreenElement===doc){
    if(!requestedWide)void syncFullscreen();
  }else if(!transitioning){
    // Browser Escape or the system back gesture.
    requestedWide=false;
    wide(false);
  }
});
function enlarge(on:boolean){
  zoom.setAttribute('aria-pressed',String(on));
  zoom.setAttribute('aria-label',on?(pl?'Pomniejsz':'Zoom out'):(pl?'Powiększ obraz':'Zoom in'));
  room.classList.toggle('magnify',on);
  zoom.style.removeProperty('--origin');
}
zoom.onclick=e=>{
  const box=zoom.getBoundingClientRect();
  const value=zoom.getAttribute('aria-pressed')==='false';
  enlarge(value);
  if(value&&e.detail)zoom.style.setProperty('--origin',(e.clientX-box.x)/box.width*100+'% '+(e.clientY-box.y)/box.height*100+'%');
};
zoom.onpointermove=e=>{
  if(!room.classList.contains('magnify')||e.pointerType!=='mouse')return;
  const box=zoom.getBoundingClientRect();
  zoom.style.setProperty('--origin',(e.clientX-box.x)/box.width*100+'% '+(e.clientY-box.y)/box.height*100+'%');
};
for(const b of all<HTMLButtonElement>('[data-inspect],[data-read-art]')){
  b.disabled=false;b.hidden=false;
  b.onclick=e=>{
    if((e.detail&&Date.now()<blockTap)||room.open)return;
    stop();last=b;enlarge(false);
    const title=current().querySelector('h2')!.textContent!;
    const cover=current().querySelector<HTMLImageElement>('.folio img')!;
    poster.src=cover.src;
    poster.alt=(current().querySelector('.book-art')?(pl?'Ilustracja':'Illustration'):(pl?'Okładka':'Cover'))+' · '+title;
    pick('#room-caption').textContent=title+'  /  '+(active+1)+' · '+count;
    all('[data-insert]').forEach(x=>x.hidden=x.dataset.insert!==current().id);
    room.showModal();
    for(const box of all('.art-notes,.art-body'))box.scrollTop=0;
    window.dispatchEvent(new Event('vh:mode'));
  };
}
pick('[data-leave]').onclick=()=>room.close();
room.addEventListener('close',()=>{last?.focus({preventScroll:true});window.dispatchEvent(new Event('vh:mode'))});
visit();sync();
