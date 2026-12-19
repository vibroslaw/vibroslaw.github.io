export {};
const plate=document.querySelector<HTMLElement>('[data-negative]');
if(plate){
  const root=plate;
  const pick=<T extends HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  const open=pick<HTMLAnchorElement>('[data-view-plate]');
  const small=pick<HTMLImageElement>('img[data-plate-src]');
  const zoom=pick<HTMLElement>('.vh-inspect');
  const source=small.dataset.plateSrc!;
  const box=pick<HTMLDialogElement>('.vh-lightbox');
  const view=pick<HTMLElement>('.vh-lens');
  const image=pick<HTMLImageElement>('.vh-lens img');
  const fit=pick<HTMLButtonElement>('[data-fit]');
  const steps=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-step]'));
  const ratios=[1,1.5,2,3,4];
  let size=0,loaded=false;
  const label=document.documentElement.lang==='pl'?'Oryginał w Commons':'Original on Commons';
  function load(){
    if(loaded)return;
    loaded=true;
    small.onload=()=>{
      small.hidden=false;
      if(typeof box.showModal==='function'){
        open.setAttribute('aria-haspopup','dialog');
        zoom.hidden=false;
      }
    };
    small.onerror=()=>{zoom.textContent=label;zoom.hidden=false};
    small.src=source;
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(([v])=>{
      if(v.isIntersecting){observer.disconnect();load()}
    },{rootMargin:'0px 0px -3% 0px'});
    observer.observe(open);
  }else load();
  window.addEventListener('beforeprint',load);
  open.addEventListener('focus',load);
  function scale(index:number,anchorX=view.clientWidth/2,anchorY=view.clientHeight/2){
    const old=image.getBoundingClientRect();
    const bounds=view.getBoundingClientRect();
    const x=(bounds.left+anchorX-old.left)/(old.width||1);
    const y=(bounds.top+anchorY-old.top)/(old.height||1);
    size=Math.max(0,Math.min(index,ratios.length-1));
    const ratio=ratios[size];
    const width=Number(small.getAttribute('width')),height=Number(small.getAttribute('height'));
    const factor=Math.min((view.clientWidth-16)/width,(view.clientHeight-16)/height,1.75)*ratio;
    image.style.width=Math.floor(width*factor)+'px';
    image.style.height=Math.floor(height*factor)+'px';
    view.scrollLeft=size?x*image.offsetWidth-anchorX:0;
    view.scrollTop=size?y*image.offsetHeight-anchorY:0;
    fit.textContent=Math.round(ratio*100)+'%';
    view.toggleAttribute('data-zoomed',size>0);
    steps[0].disabled=size===0;steps[1].disabled=size===ratios.length-1;
    if(steps.some(s=>s.disabled&&s===document.activeElement))fit.focus({preventScroll:true});
  }
  open.addEventListener('click',e=>{
    if(e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||small.hidden||typeof box.showModal!=='function')return;
    e.preventDefault();
    image.src=source;
    box.showModal();scale(0);
  });
  pick<HTMLButtonElement>('[data-end-view]').onclick=()=>box.close();
  box.addEventListener('close',()=>open.focus({preventScroll:true}));
  steps.forEach(b=>b.onclick=()=>scale(size+Number(b.dataset.step)));
  fit.onclick=()=>scale(0);
  view.ondblclick=e=>{
    const r=view.getBoundingClientRect();
    scale(size?0:2,e.clientX-r.left,e.clientY-r.top);
  };
  box.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(['+','=','-','0'].includes(e.key)){
      e.preventDefault();scale(e.key==='0'?0:size+(e.key==='-'?-1:1));
    }
    if(size&&e.key.startsWith('Arrow')){
      e.preventDefault();
      view.scrollBy({left:e.key==='ArrowRight'?64:e.key==='ArrowLeft'?-64:0,top:e.key==='ArrowDown'?64:e.key==='ArrowUp'?-64:0,behavior:'instant'});
    }
  });
  let drag:{x:number;y:number;left:number;top:number}|undefined;
  view.onpointerdown=e=>{
    if(!size||e.pointerType!=='mouse'||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,left:view.scrollLeft,top:view.scrollTop};
    view.setPointerCapture(e.pointerId);
  };
  view.onpointermove=e=>{
    if(!drag||e.pointerType!=='mouse')return;
    view.scrollLeft=drag.left+drag.x-e.clientX;view.scrollTop=drag.top+drag.y-e.clientY;
  };
  view.onlostpointercapture=()=>{drag=undefined};
  window.addEventListener('resize',()=>{if(box.open)scale(0)});
}
