import {mark,currentHash,swipe,reveal,number,isCinema} from './archive-links';
const node=document.querySelector<HTMLElement>('.ph-cinema');
if(node)present(node);
function present(player:HTMLElement){
 const pl=document.documentElement.lang==='pl';
 const home=player.parentElement!;
 const dialog=document.querySelector<HTMLDialogElement>('.ph-hall')!;
 const q=<T extends HTMLElement=HTMLElement>(sel:string)=>player.querySelector<T>(sel)!;
 const all=<T extends HTMLElement=HTMLElement>(sel:string)=>Array.from(player.querySelectorAll<T>(sel));
 const panes=all('[data-page]'),nav=all<HTMLButtonElement>('[data-segment]'),arrows=all<HTMLButtonElement>('[data-skip]');
 const screens=all<HTMLImageElement>('[data-still]'),photo=q<HTMLImageElement>('[data-large-photo]');
 const times=player.dataset.cycleTimes!.split(',').map(Number);
 const play=q<HTMLButtonElement>('[data-auto]'),expand=q<HTMLButtonElement>('[data-theater]');
 const text=q('.ph-play b');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let page=0,elapsed=0,started=0,timer=0,playing=false,done=false;
 function art(){
  const panel=screens[Math.min(2,page)];
  if(isCinema()){
    if(!photo.dataset.obtained){
     photo.dataset.obtained='1';
     const src=photo.dataset.largePhoto!,pic=new Image();
     pic.onload=()=>photo.src=src;pic.src=src
    }
    if(!panel.getAttribute('src'))panel.src=panel.dataset.picture!;
  }
  screens.forEach(s=>s.hidden=s!==panel||!isCinema());
 }
 function annotate(){
  play.setAttribute('aria-pressed',String(playing));
  play.querySelector('span')!.textContent=playing?(pl?'Pauza':'Pause'):done?(pl?'Od początku':'Replay'):
    elapsed>0?(pl?'Wznów pokaz':'Resume'):(pl?'Uruchom pokaz':'Play story');
  q('.ph-scenes').setAttribute('aria-live',playing?'off':'polite');
 }
 function progress(){
  const at=Math.floor(times.slice(0,page).reduce((a,b)=>a+b,0)+elapsed);
  const time=Math.floor(at/60)+':'+number(at%60);
  if(text.textContent!==time)text.textContent=time;
  nav[page].style.setProperty('--progress',Math.floor(elapsed/times[page]*1000)/10+'%')
 }
 function stop(){
   clearTimeout(timer);playing=false;annotate()
 }
 function select(n:number,save=true){
   page=n;done=false;elapsed=0;started=performance.now();
   player.dataset.chapter=String(n+1);
   panes.forEach((p,i)=>{
     p.hidden=i!==n;nav[i].setAttribute('aria-pressed',String(n===i));
     nav[i].style.setProperty('--progress',i<n?'100%':'0%');
   });
   arrows[0].disabled=n===0;arrows[1].disabled=n===panes.length-1;
   art();progress();annotate();
   if(save)mark('story-'+(n+1));
 }
 function tick(){
   if(!playing)return;
   elapsed=Math.min(times[page],(performance.now()-started)/1000);progress();
   if(elapsed===times[page]){
    if(page===panes.length-1){done=true;stop();return}
    select(page+1)
   }
   timer=window.setTimeout(tick,isCinema()?90:450)
 }
 function jump(n:number){
    if(n<0||n>=panes.length)return;
    stop();select(n);
 }
 play.onclick=()=>{
   if(playing){stop();return}
   if(done)select(0);
   started=performance.now()-elapsed*1000;playing=true;annotate();tick();
   if(!dialog.open&&player.getBoundingClientRect().top<0)reveal('#portrait')
 };
 nav.forEach((b,i)=>{
   b.onclick=()=>jump(i);
   b.onkeydown=e=>{
    const n=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:nav.length-1} as Record<string,number>)[e.key];
    if(n===undefined)return;
    e.preventDefault();e.stopPropagation();
    if(nav[n]){jump(n);nav[n].focus({preventScroll:true})}
   }
 });
 arrows.forEach(b=>b.onclick=()=>jump(page+Number(b.dataset.skip)));
 swipe(q('.ph-content'),d=>jump(page+d));
 player.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();jump(page+(e.key==='ArrowLeft'?-1:1))
  }
 };
 player.addEventListener('click',e=>{if((e.target as Element).closest('a'))stop()});
 function focusView(){
  expand.setAttribute('aria-label',dialog.open?(pl?'Zamknij pokaz':'Exit presentation'):(pl?'Rozwiń pokaz':'Expand presentation'));
  expand.setAttribute('aria-pressed',String(dialog.open));expand.focus({preventScroll:true});
 }
 expand.onclick=()=>{
    if(dialog.open){dialog.close();return}
    home.style.minHeight=home.offsetHeight+'px';
    dialog.append(player);dialog.showModal();document.documentElement.classList.add('ph-lock');focusView()
 };
 dialog.onclose=()=>{
   stop();home.append(player);home.style.minHeight='';document.documentElement.classList.remove('ph-lock');focusView()
 };
 if('IntersectionObserver' in window)new IntersectionObserver(([info])=>{
   if(!info.isIntersecting&&playing&&!dialog.open)stop();
 }).observe(home);
 function route(){
   const hash=currentHash();
   const hit=hash.match(/^story-([1-4])$/);
   if(hit){stop();select(+hit[1]-1,false);if(!dialog.open)reveal('#portrait')}
   mark(hash,false)
 }
 q('.ph-controls').hidden=false;expand.hidden=typeof dialog.showModal!=='function';
 window.addEventListener('hashchange',route);
 window.addEventListener('vh:mode',art);
 const state=new MutationObserver(()=>{
   art();
   if(document.documentElement.dataset.motion==='still'&&playing)stop()
 });
 state.observe(document.documentElement,{attributes:true,attributeFilter:['data-render','data-motion']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 reduced.addEventListener('change',stop);
 select(0,false);route();
}
