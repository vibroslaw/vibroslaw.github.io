export {};
const exhibition=document.querySelector<HTMLElement>('.ac-exhibit');
if(exhibition){
 const root=exhibition;
 const rail=root.querySelector<HTMLElement>('.ac-rail')!;
 const markers=Array.from(rail.querySelectorAll<HTMLAnchorElement>('[data-year]'));
 const files=Array.from(root.querySelectorAll<HTMLElement>('[data-station]'));
 const deck=root.querySelector<HTMLElement>('.ac-project')!;
 const controls=root.querySelector<HTMLElement>('.ac-controls')!;
 const clickers=controls.querySelectorAll<HTMLButtonElement>('button');
 const leaf=controls.querySelector<HTMLElement>('[data-at]')!;
 let current=0,near=false;
 const active=()=>document.documentElement.dataset.render==='adaptive'&&document.documentElement.dataset.motion==='full'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
 function expose(){
  if(!near)return;
  const pic=files[current].querySelector<HTMLImageElement>('img')!;
  const src=active()?pic.dataset.large!:pic.dataset.exposure!;
  if(pic.dataset.request===src)return;
  pic.dataset.request=src;
  pic.onerror=()=>{if(pic.dataset.request!==pic.dataset.exposure){pic.dataset.request=pic.dataset.exposure;pic.src=pic.dataset.exposure!}};
  pic.src=src;
 }
 function position(smooth=false){
   const m=markers[current];
   rail.scrollTo({left:Math.round(m.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft+(m.offsetWidth-rail.clientWidth)/2),behavior:smooth&&active()?'smooth':'instant'});
 }
 function show(i:number,focus=false){
  current=Math.max(0,Math.min(i,files.length-1));
  markers.forEach((marker,k)=>{
   marker.setAttribute('aria-current',String(k===current));
   marker.tabIndex=k===current?0:-1;
   marker.setAttribute('aria-controls',files[k].id);
   files[k].hidden=k!==current;
  });
  clickers[0].disabled=current===0;
  clickers[1].disabled=current===files.length-1;
  leaf.textContent=String(current+1).padStart(2,'0');
  if(focus)markers[current].focus({preventScroll:true});
  expose();position(true);
 }
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(items=>{near=items[0].isIntersecting;expose()},{rootMargin:'80px'});
  io.observe(deck);
 }else near=true;
 markers.forEach((a,i)=>{
  a.onclick=e=>{if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;e.preventDefault();show(i,true)};
  a.onkeydown=e=>{
   const to=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:files.length-1,' ':i} as Record<string,number>)[e.key];
   if(typeof to==='number'){e.preventDefault();show(to,true)}
  };
 });
 for(const button of clickers)button.onclick=()=>{show(current+Number(button.dataset.shift));if(button.disabled)markers[current].focus({preventScroll:true})};
 function swipe(node:HTMLElement,next:(dir:number)=>void){
  let start:{x:number;y:number}|undefined;
  node.addEventListener('touchstart',e=>{start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:undefined},{passive:true});
  node.addEventListener('touchend',e=>{
   if(!start||e.touches.length)return;
   const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;
   start=undefined;
   if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.65)next(dx>0?-1:1);
  },{passive:true});
 }
 swipe(deck,dir=>show(current+dir));
 controls.hidden=false;show(0);
 window.addEventListener('resize',()=>position());
 window.addEventListener('vh:mode',expose);
 const fan=document.querySelector<HTMLElement>('.ac-fan')!;
 const faces=Array.from(fan.querySelectorAll<HTMLElement>('[data-seat]'));
 const tabs=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-fan]'));
 let front=1;
 function bring(i:number){
  front=(i+3)%3;
  tabs.forEach((b,k)=>{
    b.setAttribute('aria-pressed',String(k===front));
    faces[Number(b.dataset.fan)].dataset.seat=['front','right','left'][(k+3-front)%3];
  });
 }
 tabs.forEach((btn,i)=>btn.onclick=()=>bring(i));
 tabs[0].parentElement!.hidden=false;
 swipe(fan,dir=>bring(front+dir));
 fan.onpointermove=e=>{
  if(!active()||e.pointerType!=='mouse')return;
  const r=fan.getBoundingClientRect();
  fan.style.setProperty('--pitch',((.5-(e.clientY-r.top)/r.height)*8).toFixed(2)+'deg');
  fan.style.setProperty('--yaw',(((e.clientX-r.left)/r.width-.5)*12).toFixed(2)+'deg');
 };
 fan.onpointerleave=()=>{fan.style.removeProperty('--pitch');fan.style.removeProperty('--yaw')};
}
