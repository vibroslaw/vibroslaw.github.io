export {};
type Entry={key:string;id:string;no:string;rev:string;name:string;topic:string;songs:string[];years:string;portrait:string;dates:string[]};
type Song=[string,string,string,string,string,string];
type RecordLine=[string,string];
const book=document.querySelector<HTMLElement>('[data-catalogue]');
if(book)bind(book);
function bind(root:HTMLElement){
 const pl=document.documentElement.lang==='pl';
 const t=(a:string,b:string)=>pl?a:b;
 const data=JSON.parse(root.dataset.catalogue!) as {songs:Song[],lessons:Entry[]};
 const catalog=new Map(data.songs.map(song=>[song[0],song]));
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const controls=Array.from(root.querySelectorAll<HTMLButtonElement>('.ac-tabs button'));
 const tray=q('.ac-saved'),empty=q('.ac-empty'),status=q('.ac-msg span');
 const undo=q<HTMLButtonElement>('[data-undo]');
 const backup=q<HTMLButtonElement>('[data-export]'),upload=q<HTMLInputElement>('[data-import]'),apply=q<HTMLButtonElement>('[data-confirm]'),check=q('[data-check]');
 const card=(l:Entry)=>'vh:history:card:'+l.id;
 const note=(l:Entry)=>'vh:academy:note:'+l.key;
 const track=(s:Song)=>'vh:academy:track:'+s[0];
 const blocked=t('Pamięć przeglądarki jest niedostępna.','Browser storage is unavailable.');
 const valid=new Map<string,(v:string)=>boolean>();
 const parse=(l:Entry,v:string)=>{
   try{
    const row=JSON.parse(v);
    if(Array.isArray(row)&&row.length===3&&l.songs.includes(row[0])&&[0,1,2].includes(row[1])&&typeof row[2]==='string'&&row[2].length<=1200)
     return row as [string,number,string];
   }catch{/* invalid entries are ignored */}
 };
 for(const l of data.lessons){
  valid.set(card(l),v=>v===l.rev);
  valid.set(note(l),v=>!!parse(l,v));
 }
 for(const song of data.songs)valid.set(track(song),v=>v==='1');
 const get=(k:string)=>{try{return localStorage.getItem(k)}catch{status.textContent=blocked;return null}};
 const entries=()=>Array.from(valid.keys()).map(k=>[k,get(k)]).filter(([k,v])=>k&&v&&valid.get(k)?.(v)) as RecordLine[];
 let selected=0,removed:RecordLine|undefined,add:RecordLine[]=[];
 const make=<K extends keyof HTMLElementTagNameMap>(tag:K,value='')=>{
  const node=document.createElement(tag);
  node.textContent=value;
  return node;
 };
 function drop(k:string,name:string){
  const button=make('button',t('Usuń','Remove'));
  button.type='button';button.setAttribute('aria-label',t('Usuń zapis · ','Remove saved entry · ')+name);
  button.onclick=()=>{
   const v=get(k);
   if(!v)return;
   try{localStorage.removeItem(k)}catch{status.textContent=blocked;return}
   removed=[k,v];undo.hidden=false;
   status.textContent=t('Usunięto · ','Removed · ')+name;
   redraw();undo.focus({preventScroll:true});
  };
  return button;
 }
 undo.onclick=()=>{
   if(!removed)return;
   const [k,v]=removed;
   try{
    if(localStorage.getItem(k)===null)localStorage.setItem(k,v);
    else {status.textContent=t('Zachowano nowszy zapis.','Kept the newer entry.');return}
   }catch{status.textContent=blocked;return}
   removed=undefined;undo.hidden=true;redraw();controls[selected].focus({preventScroll:true});
   status.textContent=t('Przywrócono zapis.','Entry restored.');
 };
 function item(key:string,name:string,url:string,eyebrow:string,details:string,src?:string,body?:string){
  const tile=make('article'),a=make('a'),copy=make('span');
  a.setAttribute('href',url);
  copy.append(make('small',eyebrow),make('strong',name),make('span',details));
  if(src){
   const img=make('img');
   img.alt='';img.loading='lazy';img.src=src;a.append(img);
  }
  if(body)copy.append(make('em',body));
  a.append(copy);
  tile.append(a,drop(key,name));tray.append(tile);
 }
 function draw(){
  const keep=data.lessons.filter(l=>get(card(l))===l.rev);
  const marks=data.lessons.filter(l=>parse(l,get(note(l))||''));
  const audio=data.songs.filter(s=>get(track(s))==='1');
  const numbers=[keep.length,marks.length,audio.length];
  controls.forEach((btn,i)=>{
    btn.querySelector('span')!.textContent=String(numbers[i])+(i===0?' / '+data.lessons.length:'');
    btn.setAttribute('aria-pressed',String(i===selected));
  });
  backup.disabled=!numbers.some(Boolean);
  empty.hidden=!!numbers[selected];
  tray.hidden=!empty.hidden;
  tray.dataset.shelf=controls[selected].id;
  tray.replaceChildren();
  if(!empty.hidden){
    const instructions=[
     [t('Twoja pierwsza karta','Your first card'),t('Odpowiedz poprawnie na trzy pytania w lekcji. Pod kartą wybierz „Zapisz na tym urządzeniu”.','Answer all three questions in a lesson correctly, then choose “Save on this device” below the card.'),t('Wybierz lekcję','Choose a lesson'),'#people'],
     [t('Wróć do wydarzenia','Return to an event'),t('Wybierz datę na osi w lekcji i zapisz zakładkę. Możesz też dołączyć własny wniosek.','Pick a date in a lesson and save a bookmark. You can also include your own observations.'),t('Poznaj historie','Explore the stories'),'#people'],
     [t('Zachowaj utwór na później','Save a track for later'),t('Na stronie nagrania użyj przycisku „Zapisz utwór”. Tutaj znajdziesz skrót do odtwarzacza.','Choose “Save track” on a recording page. A link back to the player will appear here.'),t('Znajdź utwór','Find a track'),pl?'/szukaj/':'/search/']
    ][selected];
    q('.ac-empty h3').textContent=instructions[0];q('.ac-empty p').textContent=instructions[1];
    q('.ac-empty a span').textContent=instructions[2];q('.ac-empty a').setAttribute('href',instructions[3]);
  }
  if(selected===0)for(const l of keep){
    item(card(l),l.name,catalog.get(l.songs[0])![2]+'#reward','№ '+l.no+' · '+l.years,t('Otwórz kartę','Open card'),l.portrait);
  }
  if(selected===1)for(const l of marks){
    const entry=parse(l,get(note(l))||'');if(!entry)continue;
    const [id,n,body]=entry;
    item(note(l),l.name,catalog.get(id)![2]+'#event-'+(n+1),l.dates[n],l.topic,undefined,body);
  }
  if(selected===2)for(const s of audio)item(track(s),s[1],s[2],s[3]+(s[5]?' · Explicit':''),t('Do odtwarzacza','Open player'),s[4]);
 }
 const redraw=()=>window.dispatchEvent(new Event('vh:collection'));
 function pick(n:number){
  selected=n;undo.hidden=true;removed=undefined;status.textContent='';draw();
  const suffix='#'+controls[n].id;
  for(const a of document.querySelectorAll<HTMLAnchorElement>('.langs a'))a.setAttribute('href',a.getAttribute('href')!.split('#')[0]+suffix);
 }
 function route(){
   const n=controls.findIndex(b=>'#'+b.id===location.hash);
   if(n!==-1||location.hash==='#library'||location.hash==='#collection'){
    pick(n<0?0:n);root.scrollIntoView({block:'start'});
   }else{
    const hash=['#people','#archive','#timeline','#collection'].includes(location.hash)?location.hash:'';
    for(const a of document.querySelectorAll<HTMLAnchorElement>('.langs a'))a.setAttribute('href',a.getAttribute('href')!.split('#')[0]+hash);
   }
 }
 controls.forEach((btn,i)=>{btn.onclick=()=>pick(i)});
 window.addEventListener('storage',draw);
 window.addEventListener('pageshow',draw);
 window.addEventListener('hashchange',route);
 window.addEventListener('vh:collection',draw);
 backup.onclick=()=>{
   const copy=entries();
   if(!copy.length)return;
   const url=URL.createObjectURL(new Blob([JSON.stringify({format:'VH-Academy-1',entries:copy})],{type:'application/json'}));
   const link=make('a');link.href=url;link.download='Veritas-Humanum-Akademia.json';
   root.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);
 };
 upload.onchange=async()=>{
   apply.hidden=true;add=[];check.textContent='';
   const file=upload.files?.[0];
   if(!file)return;
   try{
    if(file.size>240000)throw Error();
    const pkg=JSON.parse(await file.text());
    if(file!==upload.files?.[0])return;
    if(pkg?.format!=='VH-Academy-1'||!Array.isArray(pkg.entries)||pkg.entries.length>valid.size)throw Error();
    const seen=new Set<string>();
    for(const row of pkg.entries){
     if(!Array.isArray(row)||row.length!==2||typeof row[0]!=='string'||typeof row[1]!=='string'||!valid.get(row[0])?.(row[1])||seen.has(row[0]))throw Error();
     seen.add(row[0]);
    }
    add=pkg.entries.filter(([k]:RecordLine)=>get(k)===null);
    check.textContent=add.length?t('Nowe pozycje · ','New entries · ')+add.length:t('Brak nowych pozycji.','No new entries.');
    apply.hidden=!add.length;
   }catch{check.textContent=t('Wybierz poprawną kopię z Akademii.','Choose a valid Academy backup.')}
 };
 apply.onclick=()=>{
   let count=0;
   try{
    for(const [k,v] of add)if(localStorage.getItem(k)===null){localStorage.setItem(k,v);count++}
    check.textContent=t('Dodano · ','Added · ')+count;apply.hidden=true;upload.value='';add=[];
   }catch{check.textContent=blocked+' '+t('Dodano · ','Added · ')+count}
   redraw();
 };
 root.hidden=false;document.querySelector<HTMLElement>('[data-owner]')!.hidden=false;
 draw();route();
}
