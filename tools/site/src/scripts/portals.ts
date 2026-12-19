import {fold} from './match';
const pl=document.documentElement.lang==='pl';
const portal=document.querySelector<HTMLElement>('[data-portal]')!;
const deck=portal.querySelector<HTMLElement>('.series');
const select=portal.querySelector<HTMLElement>('.volumes');
const list=portal.querySelector<HTMLElement>('#index');
if(deck&&list){
 const entries=Array.from(list.querySelectorAll<HTMLElement>('.piece'));
 const search=list.querySelector<HTMLInputElement>('input[type="search"]')!;
 const categories=Array.from(list.querySelectorAll<HTMLButtonElement>('[data-filter]'));
 const count=list.querySelector<HTMLElement>('.result-count')!;
 const empty=list.querySelector<HTMLElement>('.no-pieces')!;
 let filter='all';
 function refresh(){
   const words=fold(search.value).split(' ');
   let n=0;
   for(const row of entries){
     const match=filter==='all'||filter===row.dataset.key||(filter==='lesson'&&row.dataset.lessonLink==='yes');
     row.hidden=!match||!words.every(w=>row.dataset.words!.includes(w));
     if(!row.hidden)n++;
   }
   empty.hidden=n>0;
   count.textContent=(pl?'Nagrania · ':'Tracks · ')+n+(pl?' z ':' of ')+entries.length;
   categories.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
 }
 function choose(value:string,reset=false){
   filter=value;
   if(reset)search.value='';
   refresh();
 }
 for(const b of categories)b.onclick=()=>choose(b.dataset.filter!);
 for(const a of portal.querySelectorAll<HTMLAnchorElement>('[data-jump]')){
   a.addEventListener('click',()=>choose(a.dataset.jump!,true));
 }
 search.oninput=refresh;
 empty.querySelector('button')!.onclick=()=>{choose('all',true);search.focus()};
 search.closest('label')!.hidden=false;
 list.querySelector<HTMLElement>('.list-actions')!.hidden=false;
 refresh();
 if(select){
  const tabs=Array.from(select.querySelectorAll<HTMLButtonElement>('[data-volume]'));
  const jacket=deck.querySelectorAll<HTMLElement>('.sleeve');
  const copy=deck.querySelectorAll<HTMLElement>('.edition-copy');
  const backdrop=deck.querySelector<HTMLElement>('.music-scene')!;
  function show(i:number){
   const b=tabs[i];
   if(!b||deck!.dataset.land===b.dataset.volume)return;
   tabs.forEach((tab,j)=>{
    tab.setAttribute('aria-pressed',String(i===j));
    jacket[j].hidden=copy[j].hidden=j!==i;
   });
   deck!.dataset.land=b.dataset.volume;
   backdrop.dataset.art=b.dataset.art;
   const image=backdrop.querySelector<HTMLImageElement>('img:not(.panel-plate,.past-frame)');
   if(image)image.src=b.dataset.art==='memory'?'/vh/memory.webp':'/vh/portraits.webp';
   window.dispatchEvent(new Event('vh:land'));
  }
  tabs.forEach((b,i)=>{
    b.onclick=()=>show(i);
    b.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
     e.preventDefault();const k=e.key==='Home'?0:e.key==='End'?1:1-i;
     tabs[k].focus();show(k);
    };
  });
  select.hidden=false;
 }
}
for(const btn of portal.querySelectorAll<HTMLButtonElement>('[data-bio]')){
 const bio=btn.parentElement!.querySelector('p')!;
 const label=btn.nextElementSibling!;
 btn.hidden=false;
 btn.onclick=async()=>{
  try{await navigator.clipboard.writeText(bio.textContent!.trim());label.textContent=pl?'Skopiowano.':'Copied.'}
  catch{
   const range=document.createRange();range.selectNodeContents(bio);
   const s=window.getSelection();s?.removeAllRanges();s?.addRange(range);
   label.textContent=pl?'Tekst zaznaczony. Wybierz „Kopiuj”.':'Text selected. Choose Copy.';
  }
 }
}
