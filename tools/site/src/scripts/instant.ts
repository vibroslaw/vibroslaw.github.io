import {fold, match, type Entry, type Verse} from './match';

export function instant(
  lang:'pl'|'en', load:()=>Promise<void>,
  data:()=>{entries:Entry[], verses:Verse[], failed:boolean},
  show:(query:string,field:HTMLElement)=>void
){
  const form=document.querySelector<HTMLFormElement>('#instant');
  if(!form)return;
  const field=form.querySelector('input')!;
  const root=form.parentElement!;
  const pane=root.querySelector<HTMLElement>('#suggestions')!;
  const notice=pane.querySelector('p')!;
  const items=pane.querySelector('div')!;
  const expand=pane.querySelector<HTMLButtonElement>('button')!;
  const pl=lang==='pl';
  let revision=0;
  function hide(){pane.hidden=true;revision++}
  function fitting(){
    // On a phone the keyboard shrinks the visual viewport without resizing the layout.
    const viewport=window.visualViewport;
    const top=viewport?.offsetTop??0;
    const height=viewport?.height??window.innerHeight;
    const rect=form!.getBoundingClientRect();
    const below=top+height-rect.bottom-12;
    const above=rect.top-top-12;
    const up=below<Math.min(pane.scrollHeight+2,288)&&above>below;
    pane.classList.toggle('above',up);
    pane.style.maxHeight=Math.max(96,Math.floor(up?above:below))+'px';
  }
  async function suggest(){
    delete pane.dataset.total;
    const q=fold(field.value);
    if(!q)return hide();
    const requested=++revision;
    items.replaceChildren();
    pane.hidden=true;
    await load();
    if(revision!==requested||document.activeElement!==field)return;
    const {entries,verses,failed}=data();
    const hits=match(entries,q,lang,verses);
    if(!failed)pane.dataset.total=String(hits.length);
    items.replaceChildren();
    notice.textContent=failed?(pl?'Indeks niedostępny.':'Index unavailable.'):
      !hits.length?(pl?'Brak wyników. Spróbuj krótszego tytułu.':'No results. Try a shorter title.'):
      (pl?'Wyniki':'Results')+' · '+hits.length;
    expand.hidden=hits.length<=4;
    for(const {entry,anchor} of hits.slice(0,4)){
      const a=document.createElement('a'),meta=document.createElement('small');
      a.dataset.resultKind=entry.kind;
      a.setAttribute('href',entry.path[lang]+(anchor?'#'+anchor:''));
      a.textContent=entry.title[lang];
      meta.textContent=entry.info[lang]+(entry.explicit?' · Explicit':'');
      a.append(meta);items.append(a);
    }
    pane.hidden=false;pane.scrollTop=0;fitting();
  }
  form.hidden=false;
  field.addEventListener('input',e=>{if(!(e as InputEvent).isComposing)void suggest()});
  field.addEventListener('compositionend',suggest);
  field.addEventListener('focus',e=>{if(!pane.contains(e.relatedTarget as Node))void suggest()});
  field.addEventListener('click',suggest);
  root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget as Node))hide()});
  document.addEventListener('pointerdown',e=>{if(!root.contains(e.target as Node))hide()});
  let frame=0;
  function refit(){
    if(frame||pane.hidden)return;
    frame=requestAnimationFrame(()=>{frame=0;if(!pane.hidden)fitting()});
  }
  window.addEventListener('resize',refit);
  window.addEventListener('scroll',refit,{passive:true});
  window.visualViewport?.addEventListener('resize',refit);
  window.visualViewport?.addEventListener('scroll',refit);
  window.addEventListener('pagehide',hide);
  function all(){hide();show(field.value,field)}
  expand.addEventListener('click',all);
  form.addEventListener('submit',e=>{e.preventDefault();all()});
  root.addEventListener('keydown',e=>{
    if(e.isComposing||pane.hidden)return;
    if(e.key==='Escape'){e.preventDefault();field.focus();hide();return}
    const links=Array.from(items.querySelectorAll('a'));
    if(e.key==='Enter'&&e.target===field&&links[0]){
      e.preventDefault();links[0].click();return;
    }
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const i=links.indexOf(document.activeElement as HTMLAnchorElement);
    if(i===-1&&e.key==='ArrowUp')links.at(-1)?.focus();
    else (links[i+(e.key==='ArrowDown'?1:-1)]??field).focus();
  });
}
