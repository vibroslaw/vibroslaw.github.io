export const isCinema=()=>document.documentElement.dataset.render==='adaptive'&&document.documentElement.dataset.motion==='full'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
export const number=(i:number)=>String(i).padStart(2,'0');
export function currentHash(){return location.hash.slice(1)}
export function mark(value:string,write=true){
 if(write&&currentHash()!==value)history.replaceState(history.state,'','#'+value);
 for(const el of document.querySelectorAll<HTMLAnchorElement>('.langs a')){
   el.setAttribute('href',el.getAttribute('href')!.split('#')[0]+(value?'#'+value:''));
 }
}
export function swipe(node:HTMLElement,move:(delta:number)=>void){
 let start:Touch|undefined;
 node.addEventListener('touchstart',ev=>{start=ev.touches.length===1?ev.touches[0]:undefined},{passive:true});
 node.addEventListener('touchcancel',()=>{start=undefined});
 node.addEventListener('touchend',ev=>{
  if(!start||ev.touches.length)return;
  const dx=ev.changedTouches[0].clientX-start.clientX,dy=ev.changedTouches[0].clientY-start.clientY;
  start=undefined;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.7)move(dx>0?-1:1)
 },{passive:true});
}
export function reveal(selector:string){
 const node=document.querySelector<HTMLElement>(selector);
 if(node)requestAnimationFrame(()=>node.scrollIntoView({behavior:'instant',block:'start'}));
}
export function centre(el:HTMLElement,rail:HTMLElement,motion=true){
 rail.scrollTo({left:rail.scrollLeft+el.getBoundingClientRect().left-rail.getBoundingClientRect().left+(el.offsetWidth-rail.clientWidth)/2,
 behavior:motion&&isCinema()?'smooth':'instant'});
}
