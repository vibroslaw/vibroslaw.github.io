import {currentHash,mark,swipe,centre,reveal,isCinema} from './archive-links';
const hall=document.querySelector<HTMLElement>('.vh-hall');
if(hall)start(hall);

function start(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const all=<T extends HTMLElement=HTMLElement>(s:string)=>Array.from(root.querySelectorAll<T>(s));
 const slides=all('[data-slide]'),tiles=all<HTMLAnchorElement>('[data-tile]'),strip=q('.ha-strip'),stage=q('.ha-stage');
 const seek=q<HTMLButtonElement>('[data-seek]'),box=q<HTMLInputElement>('#ha-field input');
 const cycles=all<HTMLButtonElement>('[data-cycle]');
 const clean=(s:string)=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
 const fingerprints=tiles.map(a=>clean(a.dataset.terms!));
 let active=1;
 const valid=()=>tiles.map((_,i)=>i).filter(i=>!tiles[i].hidden);
 function load(){
  const img=slides[active].querySelector<HTMLImageElement>('.ha-mount img')!;
  const path=isCinema()?img.dataset.full!:img.dataset.mini!;
  if(img.dataset.wanted===path)return;
  img.dataset.wanted=path;
  if(!img.hasAttribute('src'))img.src=img.dataset.mini!;
  if(path===img.dataset.mini)return;
  const x=new Image();
  x.onload=()=>{if(img.dataset.wanted===path)img.src=path};
  x.src=path;
 }
 function show(n:number,write=true,focus=false,motion=true){
  if(!tiles[n])return;
  active=n;
  slides.forEach((slide,i)=>{
    slide.hidden=i!==n;
    tiles[i].setAttribute('aria-current',String(i===n));
    tiles[i].tabIndex=i===n?0:-1;
  });
  load();
  if(focus)tiles[n].focus({preventScroll:true});
  centre(tiles[n],strip,motion);
  if(write)mark('plate-'+slides[n].dataset.slide);
 }
 function step(delta:number,focus=false){
   const visible=valid();if(!visible.length)return;
   show(visible[(visible.indexOf(active)+delta+visible.length)%visible.length],true,focus);
 }
 function filter(){
  const words=clean(box.value).split(' ');
  tiles.forEach((a,i)=>a.hidden=words.some(s=>!fingerprints[i].includes(s)));
  const hits=valid();
  q('#ha-field span').textContent=hits.length+' / '+tiles.length;
  q('.ha-none').hidden=!!hits.length;
  strip.hidden=stage.hidden=!hits.length;
  cycles.forEach(btn=>btn.disabled=hits.length<2);
  if(hits.length)show(hits.includes(active)?active:hits[0],true,false,false);
 }
 function search(on:boolean){
   q('#ha-field').hidden=!on;
   seek.setAttribute('aria-expanded',String(on));
   if(on)box.focus({preventScroll:true});
   else{box.value='';filter();seek.focus({preventScroll:true})}
 }
 q('.ha-actions').hidden=false;
 seek.onclick=()=>search(q('#ha-field').hidden);
 box.oninput=filter;
 box.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();search(false)}
  if(e.key==='Enter'&&!stage.hidden){e.preventDefault();show(active,true,true)}
 };
 cycles.forEach(btn=>btn.onclick=()=>step(Number(btn.dataset.cycle)));
 tiles.forEach((a,i)=>{
   a.href='#plate-'+a.dataset.tile;
   a.onclick=e=>{if(!(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)){e.preventDefault();show(i);if(stage.getBoundingClientRect().top<-30)reveal('.ha-stage')}};
   a.onkeydown=e=>{
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1,true)}
     if(e.key==='Home'||e.key==='End'){e.preventDefault();show(valid()[e.key==='Home'?0:valid().length-1],true,true)}
     if(e.key===' '){e.preventDefault();open(i)}
   };
 });
 swipe(stage,d=>step(d));
 const glass=q<HTMLDialogElement>('.ha-glass'),look=q('.ha-look'),picture=q<HTMLImageElement>('.ha-look img'),text=q('.ha-text');
 const zoom=all<HTMLButtonElement>('[data-zoom]');
 let scale=1,back:HTMLElement|null=null;
 function size(level:number){
  const cx=(look.scrollLeft+look.clientWidth/2)/scale,cy=(look.scrollTop+look.clientHeight/2)/scale;
  scale=Math.min(4,Math.max(1,level));
  look.style.setProperty('--scale',scale*100+'%');
  zoom[1].textContent=scale*100+'%';zoom[1].setAttribute('aria-label',zoom[1].textContent+' · '+zoom[1].title);zoom[0].disabled=scale===1;zoom[2].disabled=scale===4;
  look.scrollTo(cx*scale-look.clientWidth/2,cy*scale-look.clientHeight/2);
 }
 function open(i:number){
  const ref=slides[i],img=ref.querySelector<HTMLImageElement>('.ha-mount img')!;
  if(!glass.open)back=document.activeElement as HTMLElement;
  q('#ha-detail').textContent=ref.querySelector('h2')!.textContent+' · '+ref.querySelector('.ha-caption')!.textContent;
  picture.alt=img.alt;
  picture.onerror=()=>{picture.onerror=null;picture.src=img.dataset.mini!};
  picture.src=img.dataset.full!;
  const copy=ref.querySelector<HTMLElement>('.ha-record')!.cloneNode(true) as HTMLElement;
  copy.hidden=false;text.replaceChildren(copy);text.scrollTop=0;
  if(!glass.open){glass.showModal();document.documentElement.classList.add('ha-lock')}
  size(1);
 }
 zoom.forEach(btn=>btn.onclick=()=>size(Number(btn.dataset.zoom)?scale+Number(btn.dataset.zoom):1));
 look.ondblclick=()=>size(scale===1?2:1);
 let drag:{x:number;y:number;left:number;top:number}|undefined;
 look.onpointerdown=e=>{
   if(e.pointerType==='touch'||scale===1)return;
   drag={x:e.clientX,y:e.clientY,left:look.scrollLeft,top:look.scrollTop};
   look.setPointerCapture(e.pointerId)
 };
 look.onpointermove=e=>{if(drag)look.scrollTo(drag.left+drag.x-e.clientX,drag.top+drag.y-e.clientY)};
 look.onlostpointercapture=()=>drag=undefined;
 look.onkeydown=e=>{
   if(e.key==='+'||e.key==='-'){e.preventDefault();size(scale+(e.key==='+'?1:-1))}
 };
 q('[data-close]').onclick=()=>glass.close();
 glass.onclose=()=>{document.documentElement.classList.remove('ha-lock');back?.focus({preventScroll:true});back=null};
 slides.forEach((slide,i)=>{
   slide.querySelectorAll<HTMLButtonElement>('.ha-mount,[data-more]').forEach(btn=>{
     btn.disabled=false;btn.onclick=()=>open(i);
   })
 });
 function route(){
  const value=currentHash();
  const n=slides.findIndex(s=>value==='plate-'+s.dataset.slide);
  if(n>=0){
    if(tiles[n].hidden){box.value='';filter()}
    show(n,false,false,false);reveal('#gallery');
  }
  mark(value,false);
 }
 show(active,false,false,false);route();
 window.addEventListener('hashchange',route);
 window.addEventListener('vh:mode',load);
 window.addEventListener('resize',()=>centre(tiles[active],strip,false));
}
