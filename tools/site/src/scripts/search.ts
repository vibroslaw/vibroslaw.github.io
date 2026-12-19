import {fold,match,type Entry,type Verse} from './match';
import {instant} from './instant';
const lang=document.documentElement.lang==='pl'?'pl':'en';
const pl=lang==='pl';
const kind=pl?{series:'Seria',track:'Utwór',album:'Album',person:'Historia',page:'Strona'}:
  {series:'Series',track:'Track',album:'Album',person:'History',page:'Page'};
const safePath=(s:string)=>typeof s==='string'&&/^\/(?:[a-z0-9-]+\/)+$/.test(s);
const valid=(s:Entry)=>!!s && typeof s.title?.[lang]==='string' && typeof s.info?.[lang]==='string'
  && (safePath(s.path?.[lang])||(s.kind==='page'&&/^\/(?:worlds|swiaty)\/#(?:assylum|miedzy-wierszami)$/.test(s.path?.[lang]))) && Array.isArray(s.aliases) && s.aliases.every(v=>typeof v==='string')
  && (s.related??[]).every(v=>typeof v==='string') && (!s.cover||/^[a-z0-9-]+$/.test(s.cover)) && Object.hasOwn(kind,s.kind);
export function initSearch(){
  const dialog=document.querySelector<HTMLDialogElement>('#search')!;
  const input=document.querySelector<HTMLInputElement>('#query')!;
  const find=document.querySelector<HTMLButtonElement>('#find')!;
  const block=dialog.querySelector<HTMLElement>('#page-links')!;
  const songs=dialog.querySelector<HTMLElement>('#songs')!;
  const box=songs.querySelector('div')!;
  const status=dialog.querySelector<HTMLElement>('#status')!;
  const results=dialog.querySelector<HTMLElement>('.results')!;
  const arrow=dialog.querySelector<HTMLTemplateElement>('#external-mark')!;
  const more=dialog.querySelector<HTMLButtonElement>('#more')!;
  const fallback=dialog.querySelector<HTMLAnchorElement>('#alternative')!;
  const openers=[find,...document.querySelectorAll<HTMLButtonElement>('[data-search]')];
  let pages=Array.from(block.querySelectorAll('a')).map((a):Entry=>{
    const title=a.textContent!.trim(),url=a.getAttribute('href')!;
    return {title:{pl:title,en:title},kind:'page',aliases:[],path:{pl:url,en:url},info:{pl:'Veritas Humanum',en:'Veritas Humanum'}};
  });
  let initiator:HTMLElement=find;
  let rows:Entry[]|undefined;
  let verses:Verse[]=[];
  let pending=false,failed=false,expanded=false,timer=0;
  function display(){
    box.replaceChildren();
    results.scrollTop=0;
    const q=fold(input.value);
    const hits=match([...(rows??[]),...pages],q,lang,verses);
    if(q&&!failed&&!pending&&rows)songs.dataset.total=String(hits.length);
    else delete songs.dataset.total;
    block.hidden=!!q;
    songs.hidden=!hits.length;
    more.hidden=hits.length<=7||expanded;
    fallback.hidden=!failed;
    const hint=hits[0]?.score===20?(pl?'Podobne tytuły':'Similar titles'):dialog.dataset.count!;
    clearTimeout(timer);
    timer=window.setTimeout(()=>status.textContent=pending?dialog.dataset.wait!:failed?(pl?'Indeks niedostępny.':'Index unavailable.'):
      !q?'':hits.length?hint+' · '+hits.length:dialog.dataset.empty!,120);
    for(const {entry:r,anchor} of hits.slice(0,expanded?hits.length:7)){
      const a=document.createElement('a');
      a.dataset.resultKind=r.kind;
      a.setAttribute('href',r.path[lang]+(anchor?'#'+anchor:''));
      const cover=document.createElement('i');
      if(r.cover){
        const art=new Image(46,46);
        art.loading='lazy';art.alt='';art.src='/vh/t-'+r.cover+'.webp';
        cover.append(art);
      }else{cover.textContent=r.title[lang][0];cover.setAttribute('aria-hidden','true');}
      const caption=document.createElement('div');
      caption.textContent=r.title[lang];
      const details=document.createElement('span');
      details.textContent=[anchor?(pl?'Tekst':'Lyrics'):kind[r.kind],r.info[lang],lang.toUpperCase(),r.explicit?'Explicit':''].filter(Boolean).join(' · ');
      caption.append(details);
      a.append(cover,caption,arrow.content.cloneNode(true));
      box.append(a);
    }
  }
  async function openSearch(){
    if(!dialog.open)dialog.showModal();
    input.focus({preventScroll:true});input.select();
    display();
    await load();
    display();
  }
  let request:Promise<void>|undefined;
  function load(){
    if(rows)return Promise.resolve();
    if(!request)request=read().finally(()=>{request=undefined;});
    return request;
  }
  async function read(){
    pending=true;failed=false;if(dialog.open)display();
    try{
      const response=await fetch('/vh/music.json');
      if(!response.ok)throw Error();
      const data=await response.json();
      if(!Array.isArray(data.rows)||!data.rows.length||!data.rows.every(valid))throw Error();
      if(data.lyrics===true){
        const extra=await fetch('/vh/lyrics.json');
        const text=await extra.json();
        if(!extra.ok||!Array.isArray(text)||!text.every(v=>safePath(v.path[lang])&&/^[a-z0-9-]+$/.test(v.anchor)&&typeof v.text==='string'))throw Error();
        verses=text;
      }
      // Keep the static links as a fallback. Once the catalogue is ready,
      // show each result once using its richer title, artwork and aliases.
      const catalogPaths=new Set(data.rows.map((r:Entry)=>r.path[lang]));
      pages=pages.filter(p=>!catalogPaths.has(p.path[lang]));
      rows=data.rows;
    }catch{failed=true;}
    finally{pending=false;}
  }
  instant(lang,load,()=>({entries:[...(rows??[]),...pages],verses,failed}),(query,field)=>{
    if(!dialog.showModal){location.assign(fallback.href);return;}
    input.value=query;initiator=field;expanded=true;void openSearch();
  });
  for(const button of openers){
    button.hidden=false;
    button.addEventListener('click',()=>{
      initiator=button;
      if(!dialog.showModal){location.assign(fallback.href);return;}
      expanded=false;void openSearch();
    });
  }
  function expand(){expanded=true;display();}
  more.addEventListener('click',()=>{expand();box.querySelectorAll('a')[7]?.focus()});
  input.addEventListener('input',()=>{expanded=false;display()});
  dialog.querySelector('[data-close]')!.addEventListener('click',()=>dialog.close());
  // History belongs to the current tab entry. No query in URLs or localStorage.
  function remember(){
    try{
      const focus=Array.from(box.querySelectorAll('a')).indexOf(document.activeElement as HTMLAnchorElement);
      history.replaceState({...history.state,vh:{query:input.value,top:results.scrollTop,expanded,focus}},'');
    }catch{/* optional */}
  }
  function forget(){
    try{if(history.state?.vh)history.replaceState({...history.state,vh:null},'');}catch{/* optional */}
  }
  dialog.addEventListener('click',e=>{
    const a=(e.target as Element).closest('a');
    if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
      if(a.pathname===location.pathname){forget();dialog.close();}
      else remember();
    }
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    forget();
    // Native dialogs restore focus before the asynchronous close event.
    // Only intervene if focus was lost. A new keyboard target must keep it.
    const next=document.activeElement;
    if(!next||next===document.body||dialog.contains(next))initiator.focus({preventScroll:true});
  });
  window.addEventListener('pageshow',async()=>{
    const saved=history.state?.vh;
    if(!saved||!dialog.showModal||typeof saved.query!=='string')return;
    input.value=saved.query.slice(0,100);expanded=!!saved.expanded;
    await openSearch();
    results.scrollTop=saved.top;
    box.querySelectorAll('a')[saved.focus]?.focus({preventScroll:true});
    forget();
  });
  dialog.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();dialog.close();return;}
    if(e.target===input&&e.key==='Enter'){e.preventDefault();expand();return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    const links=Array.from(results.querySelectorAll('a')).filter(a=>!a.closest('[hidden]'));
    const at=links.indexOf(document.activeElement as HTMLAnchorElement);
    if(at<0&&e.target!==input)return;
    e.preventDefault();
    const i=at<0?(e.key==='ArrowUp'?links.length-1:0):at+(e.key==='ArrowDown'?1:-1);
    (links[i]??input).focus();
  });
}
