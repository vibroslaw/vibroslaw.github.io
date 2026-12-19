import {drawMap,type Spot} from './map-paint';
import {centre,mark,currentHash,number,reveal} from './archive-links';
import type {entries} from '../data/exhibition';
type Stop=ReturnType<typeof entries>[number];

const host=document.querySelector<HTMLElement>('[data-atlas]');
if(host)attach(host);
function attach(root:HTMLElement){
 const pl=document.documentElement.lang==='pl';
 const {stops,pins}=JSON.parse(root.dataset.atlas!) as {stops:Stop[],pins:Spot[]};
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const all=<T extends HTMLElement=HTMLElement>(s:string)=>Array.from(root.querySelectorAll<T>(s));
 const jump=q<HTMLSelectElement>('.gm-jump'),related=q('.gm-related div'),register=q<HTMLDetailsElement>('.gm-register');
 const eras=all<HTMLButtonElement>('[data-era]');
 let index=stops,active=index.find(s=>s.id==='map-pilecki-1')!,epoch=0;
 register.open=false;
 for(const selector of ['.gm-eras','.gm-box','.gm-panel'])q(selector).hidden=false;
 const paint=drawMap(root,document.documentElement.lang,pins,k=>display(index.find(v=>v.pin===k)!));
 function period(n:number){
   epoch=n;
   index=stops.filter(s=>!n||(n===1?+s.year<1939:n===2?+s.year>=1939&&+s.year<=1945:+s.year>1945));
   eras.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===n)));
   jump.replaceChildren(...index.map(r=>new Option(r.when+' · '+r.city+' · '+r.person+' · '+r.heading,r.id)));
 }
 function display(entry:Stop,write=true,move=true){
  if(!entry)return;
  if(!index.includes(entry))period(0);
  const before=active.pin;active=entry;
  jump.value=entry.id;
  q('.gm-run b').textContent=number(index.indexOf(entry)+1);
  q('.gm-run small').textContent=number(index.length);
  q('.gm-time span').textContent=entry.role;
  q('time').textContent=entry.when;q<HTMLTimeElement>('time').dateTime=entry.date;
  q('.gm-story h3').textContent=entry.city;
  q<HTMLAnchorElement>('.gm-subject').href=entry.story;
  q<HTMLImageElement>('.gm-subject img').src=entry.proof;
  q('.gm-subject strong').textContent=entry.person;q('.gm-subject span').textContent=entry.heading;
  q('.gm-story p').textContent=entry.text;
  q<HTMLAnchorElement>('.gm-cite').href=entry.source;q('.gm-cite span').textContent=entry.cite;
  q('.gm-base').hidden=entry.pin!=='northolt';
  for(const k of ['story','lesson','track'] as const)q<HTMLAnchorElement>('[data-to="'+k+'"]').href=entry[k];
  q('[data-to=track]').title=entry.song;
  const at=index.filter(s=>s.pin===entry.pin);
  q('.gm-related>span').textContent=(pl?'W tym miejscu':'At this location')+' · '+at.length;
  const hadFocus=related.contains(document.activeElement);
  related.replaceChildren(...at.map(row=>{
    const btn=document.createElement('button');btn.type='button';
    btn.textContent=row.when+' · '+row.person;
    btn.setAttribute('aria-pressed',String(entry===row));
    btn.onclick=()=>display(row,true,false);
    return btn
  }));
  const here=related.querySelector<HTMLElement>('[aria-pressed=true]')!;
  if(hadFocus)here.focus({preventScroll:true});
  centre(here,related,false);
  paint(active.pin,new Set(index.map(s=>s.pin)),move||before!==active.pin);
  if(write)mark(entry.id);
 }
 function route(){
  const hash=currentHash(),item=stops.find(s=>s.id===hash);
  if(item){display(item,false);reveal('#atlas')}
  else if(hash==='atlas')reveal('#atlas')
 }
 jump.onchange=()=>display(index.find(s=>s.id===jump.value)!);
 eras.forEach((b,n)=>b.onclick=()=>{if(n!==epoch){period(n);display(index.includes(active)?active:index[0])}});
 for(const btn of all('[data-hop]'))btn.onclick=()=>display(index[(index.indexOf(active)+Number(btn.dataset.hop)+index.length)%index.length]);
 for(const link of all<HTMLAnchorElement>('[data-reach]')){
   link.href='#'+link.dataset.reach;
   link.onclick=e=>{
    if(e.metaKey||e.altKey||e.shiftKey||e.ctrlKey)return;
    e.preventDefault();display(stops.find(v=>v.id===link.dataset.reach)!);
    register.open=false;reveal('#atlas');jump.focus({preventScroll:true})
   };
 }
 period(0);display(active,false);route();
 window.addEventListener('hashchange',route);
}
