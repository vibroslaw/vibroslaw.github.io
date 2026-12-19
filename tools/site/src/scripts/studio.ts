import {fold} from './match';
import {isCinema,swipe} from './archive-links';

const select=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!;
const list=<T extends HTMLElement=HTMLElement>(s:string)=>[...document.querySelectorAll<T>(s)];
const cards=list('[data-pick-plan]'),tabs=list('[data-to-plan]');
const feature=select('.st-feature');
let index=0;
function choose(pos:number){
 index=(pos+cards.length)%cards.length;
 cards.forEach((el,i)=>{el.hidden=i!==index;tabs[i].setAttribute('aria-pressed',String(i===index))});
}
select('.st-cycle').hidden=false;
tabs.forEach((el,i)=>el.onclick=()=>choose(i));
list('[data-nudge]').forEach(el=>el.onclick=()=>choose(index+Number(el.dataset.nudge)));
swipe(feature,step=>choose(index+step));
feature.onpointermove=e=>{
 if(e.pointerType!=='mouse'||!isCinema())return;
 const r=feature.getBoundingClientRect();
 feature.style.setProperty('--sway',(6*((e.clientX-r.left)/r.width-.5))+'deg');
 feature.style.setProperty('--nod',(-5*((e.clientY-r.top)/r.height-.5))+'deg');
};
feature.onpointerleave=()=>{feature.style.removeProperty('--sway');feature.style.removeProperty('--nod')};
const box=select<HTMLInputElement>('.st-filter input'),album=select<HTMLSelectElement>('.st-filter select');
const rows=list('.st-row').map(el=>({el,key:fold(el.dataset.terms!)}));
const reset=select('[data-reset]');
const pl=document.documentElement.lang==='pl';
function filter(){
 const words=fold(box.value).split(/ +/);
 let count=0;
 for(const {el,key} of rows){
   el.hidden=!!(album.value&&album.value!==el.dataset.album)||!words.every(w=>key.includes(w));
   if(!el.hidden)count++;
 }
 reset.hidden=!album.value&&!box.value;
 select('.st-stat span').textContent=count?(pl?'Liczba lekcji · ':'Lessons · ')+count+' / '+rows.length:
   pl?'Brak wyników. Spróbuj innego nazwiska.':'No matches. Try another name.';
}
select('.st-filter').hidden=select('.st-stat').hidden=false;
reset.onclick=()=>{album.value=box.value='';filter();box.focus()};
box.oninput=album.onchange=filter;
window.addEventListener('pageshow',filter);
filter();
