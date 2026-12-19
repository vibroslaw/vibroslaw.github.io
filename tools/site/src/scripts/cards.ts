export {};
const root=document.documentElement;
const room=document.querySelector<HTMLElement>('[data-cards]')!;
const rail=document.querySelector<HTMLElement>('.vh-rail');
const button=rail?.querySelector<HTMLButtonElement>('[data-open-cards]');
const cards=Array.from(room.querySelectorAll<HTMLAnchorElement>('[data-entry]'));
const cuts=Array.from(rail?.querySelectorAll<HTMLAnchorElement>('[data-cut]')??[]);
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
function motion(){
  return root.dataset.mode==='cinematic'&&root.dataset.motion==='full'&&root.dataset.render!=='economy'&&!reduce.matches;
}
function reveal(box:Element){
  for(const img of box.querySelectorAll<HTMLImageElement>('img[data-photo-src]')){
    const link=img.getAttribute('data-photo-src')!;
    img.removeAttribute('data-photo-src');
    img.onload=()=>{img.hidden=false;const face=img.closest<HTMLElement>('.vh-object');if(face)face.hidden=false};
    img.onerror=()=>{img.hidden=true};
    img.src=link;
  }
}
if(room.classList.contains('vh-home')&&'IntersectionObserver' in window){
  const load=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){load.unobserve(e.target);reveal(e.target)}
  },{rootMargin:'100px 0px'});
  cards.forEach(card=>load.observe(card));
}else if(!(room instanceof HTMLDialogElement))reveal(room);

function point(box:HTMLElement){
  let frame=0,x=.5,y=.5;
  function draw(){
    frame=0;
    box.style.setProperty('--sway',((x-.5)*13).toFixed(2)+'deg');
    box.style.setProperty('--lean',((.5-y)*10).toFixed(2)+'deg');
    box.style.setProperty('--gleam',(x*100).toFixed(1)+'%');
    box.style.setProperty('--beam',(y*100).toFixed(1)+'%');
  }
  function clear(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    for(const key of ['--sway','--lean','--gleam','--beam'])box.style.removeProperty(key);
  }
  box.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!fine.matches||!motion())return;
    const b=box.getBoundingClientRect();
    const limit=(v:number)=>Math.max(0,Math.min(1,v));
    x=limit((e.clientX-b.left)/b.width);y=limit((e.clientY-b.top)/b.height);
    if(!frame)frame=requestAnimationFrame(draw);
  },{passive:true});
  box.addEventListener('pointerleave',clear);
  box.addEventListener('pointercancel',clear);
  window.addEventListener('vh:mode',()=>{if(!motion())clear()});
}
for(const el of room.querySelectorAll<HTMLElement>('.vh-case'))point(el);
for(const el of cuts)point(el);

if(room instanceof HTMLDialogElement&&button&&typeof room.showModal==='function'&&cards.length===cuts.length){
  const dialog=room,open=button;
  let last=0;
  const flag=()=>{
    last=Math.max(0,cuts.findIndex(c=>c.hasAttribute('aria-current')));
    cards.forEach((card,i)=>{
      if(i===last)card.setAttribute('aria-current','true');
      else card.removeAttribute('aria-current');
    });
  };
  open.hidden=false;
  open.onclick=()=>{
    if(dialog.open)return;
    flag();
    dialog.showModal();
    reveal(dialog);
    cards[last].focus({preventScroll:true});
    cards[last].scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  };
  window.addEventListener('vh:land',flag);
  flag();
  dialog.querySelector<HTMLButtonElement>('[data-exit-cards]')!.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if(!document.querySelector('dialog[open]')&&[dialog,document.body].includes(document.activeElement as HTMLElement))
      open.focus({preventScroll:true});
  });
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
  });
  for(const [i,card] of cards.entries())card.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    dialog.close();
    cuts[i].click();
    open.focus({preventScroll:true});
    flag();
  });
  dialog.addEventListener('keydown',e=>{
    const i=cards.indexOf(document.activeElement as HTMLAnchorElement);
    if(i<0||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
    const line=cards[0].parentElement!.offsetTop;
    const cols=cards.filter(a=>a.parentElement!.offsetTop===line).length||1;
    const next:Record<string,number>={ArrowRight:i+1,ArrowLeft:i-1,ArrowUp:i-cols,ArrowDown:i+cols,Home:0,End:cards.length-1};
    if(Object.hasOwn(next,e.key)){
      e.preventDefault();
      cards[Math.max(0,Math.min(cards.length-1,next[e.key]))].focus();
    }
  });
}
