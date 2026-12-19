export {};
const pl=document.documentElement.lang==='pl';
const key=(id:string)=>'vh:history:card:'+id;
const blocked=pl?'Pamięć przeglądarki jest niedostępna.':'Browser storage is unavailable.';
function saved(id:string){
  try{return localStorage.getItem(key(id))}catch{return null}
}
const room=document.querySelector<HTMLElement>('.e-room');
if(room)library(room);
const sheet=document.querySelector<HTMLElement>('[data-lesson]');
if(sheet)exercise(sheet);

function library(el:HTMLElement){
  const grid=[...el.querySelectorAll<HTMLElement>('[data-badge]')];
  const filter=el.querySelector<HTMLInputElement>('input')!;
  const select=el.querySelector<HTMLSelectElement>('select')!;
  const only=el.querySelector<HTMLButtonElement>('[data-saved-only]')!;
  const count=el.querySelector<HTMLElement>('[data-count]')!;
  const message=el.querySelector<HTMLElement>('[role=status]')!;
  const clear=el.querySelector<HTMLButtonElement>('[data-clear]')!;
  const fold=(s:string)=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
  let subset=false;
  function draw(){
    let n=0,shown=0;
    const words=fold(filter.value).split(' ');
    for(const item of grid){
      const v=saved(item.dataset.badge!);
      const keep=item.querySelector<HTMLElement>('.e-saved')!;
      const text=fold(item.dataset.match!);
      keep.hidden=!v;
      if(v){
        n++;
        const old=v!==item.dataset.version;
        const label=old?(pl?'Nowa wersja lekcji':'Revised lesson'):(pl?'Otwórz kartę':'Open card');
        keep.querySelector('span')!.textContent=label;
        const a=keep.querySelector('a')!;
        a.setAttribute('href',a.getAttribute('href')!.split('#')[0]+(old?'#lesson':'#reward'));
      }
      item.hidden=!!((subset&&!v)||(select.value&&!item.dataset.albums!.split(' ').includes(select.value))||!words.every(w=>text.includes(w)));
      if(!item.hidden)shown++;
    }
    count.textContent=n+' / '+grid.length;
    only.setAttribute('aria-pressed',String(subset));
    message.textContent=shown?(pl?'Widoczne lekcje · ':'Lessons shown · ')+shown:
      (subset&&!n?(pl?'Zapisane karty pojawią się tutaj.':'Saved cards will appear here.'):(pl?'Brak wyników. Zmień filtry.':'No results. Change the filters.'));
    clear.hidden=!(subset||filter.value||select.value);
  }
  for(const tool of el.querySelectorAll<HTMLElement>('.e-filters,.e-result,.e-shelf'))tool.hidden=false;
  only.onclick=()=>{subset=!subset;draw()};
  clear.onclick=()=>{filter.value='';select.value='';subset=false;draw();filter.focus()};
  filter.oninput=draw;select.onchange=draw;
  for(const item of grid){
    const remove=item.querySelector<HTMLButtonElement>('[data-remove]')!;
    remove.onclick=()=>{
      try{
        localStorage.removeItem(key(item.dataset.badge!));draw();
        window.dispatchEvent(new Event('vh:collection'));
        if(item.hidden)only.focus();
        else item.querySelector<HTMLAnchorElement>('.e-file-links a')!.focus();
      }catch{message.textContent=blocked}
    };
  }
  draw();
  window.addEventListener('pageshow',draw);
  window.addEventListener('storage',draw);
  window.addEventListener('vh:collection',draw);
}

function exercise(el:HTMLElement){
  const query=<T extends HTMLElement=HTMLElement>(selector:string)=>el.querySelector<T>(selector)!;
  const quiz=query<HTMLDetailsElement>('#quiz'),form=query<HTMLFormElement>('form');
  const groups=Array.from(form.querySelectorAll('fieldset'));
  const score=query('#score'),reward=query('#reward'),card=query('[data-card]');
  const id=card.dataset.card!,version=card.dataset.revision!;
  const flip=query<HTMLButtonElement>('[data-flip]'),keep=query<HTMLButtonElement>('[data-keep]');
  const status=query('.e-status');
  const page=query<HTMLButtonElement>('[data-worksheet]');
  const stamp=()=>saved(id)===version;
  let passed=false;
  function resetFace(){
    card.classList.remove('reverse');
    flip.setAttribute('aria-pressed','false');
    flip.querySelector('span')!.textContent=pl?'Pokaż rewers':'Show back';
  }
  function reflect(){
    const v=saved(id),retained=v===version;
    keep.setAttribute('aria-pressed',String(retained));
    keep.querySelector('span')!.textContent=retained?(pl?'Usuń zapis':'Remove saved card'):
      (pl?'Zapisz na tym urządzeniu':'Save on this device');
    if(!passed)reward.hidden=!retained;
    if(v&&!retained&&!passed)score.textContent=pl?'Lekcja zmieniła się. Odpowiedz ponownie, aby uaktualnić kartę.':'This lesson has changed. Retake the quiz to update your card.';
  }
  function route(){
    if(location.hash==='#reward'||location.hash==='#quiz'){
      quiz.open=true;
      (location.hash==='#reward'&&!reward.hidden?reward:quiz).scrollIntoView({block:'start'});
    }
    updateLanguages(location.hash);
  }
  function updateLanguages(hash:string){
    for(const a of document.querySelectorAll<HTMLAnchorElement>('.langs a')){
      const fragment=['#lesson','#reward','#quiz','#source','#interpretation','#timeline','#workshop','#archive','#event-1','#event-2','#event-3'].includes(hash)?hash:'';
      a.setAttribute('href',a.getAttribute('href')!.split('#')[0]+fragment);
    }
  }
  query('.e-submit').hidden=false;query('.e-rule').hidden=false;page.hidden=false;
  document.querySelector<HTMLAnchorElement>('.lesson a[href="#quiz"]')!.onclick=()=>{quiz.open=true};
  form.onchange=e=>{
    const field=(e.target as Element).closest('fieldset');
    if(!field)return;
    field.querySelector<HTMLElement>('.why')!.hidden=true;
    delete field.dataset.correct;
    score.textContent='';status.textContent='';
    passed=false;reward.hidden=!stamp();resetFace();
  };
  form.onreset=()=>{
    for(const field of groups){
      field.querySelector<HTMLElement>('.why')!.hidden=true;
      delete field.dataset.correct;
    }
    passed=false;score.textContent='';status.textContent='';
    reward.hidden=!stamp();resetFace();
    form.querySelector('input')!.focus();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    let total=0;
    for(const group of groups){
      const correct=group.dataset.key===group.querySelector<HTMLInputElement>(':checked')?.value;
      const why=group.querySelector<HTMLElement>('.why')!;
      why.hidden=false;group.dataset.correct=String(correct);
      why.querySelector('strong')!.textContent=correct?(pl?'Dobrze.':'Correct.'):(pl?'Spróbuj ponownie.':'Try again.');
      if(correct)total++;
    }
    passed=total===groups.length;
    reward.hidden=!passed&&!stamp();
    score.textContent=total+' / '+groups.length+' · '+(!passed?
      (pl?'Przeczytaj wyjaśnienia i popraw odpowiedzi.':'Read the explanations and try again.'):
      (pl?'Karta jest gotowa. Możesz ją odwrócić, zapisać lub wydrukować.':'Your card is ready. Turn it over, save it or print it.'));
    score.focus();
    if(passed)score.scrollIntoView({block:'start'});
  };
  flip.onclick=()=>{
    const back=card.classList.toggle('reverse');
    flip.setAttribute('aria-pressed',String(back));
    flip.querySelector('span')!.textContent=back?(pl?'Pokaż awers':'Show front'):(pl?'Pokaż rewers':'Show back');
    if(card.getBoundingClientRect().top<0)card.scrollIntoView({block:'start'});
  };
  keep.onclick=()=>{
    if(reward.hidden||(!passed&&!stamp()))return;
    const remove=stamp();
    try{
      if(remove)localStorage.removeItem(key(id));
      else localStorage.setItem(key(id),version);
      passed=true;reflect();updateLanguages(remove?'#lesson':'#reward');
      status.textContent=remove?(pl?'Usunięto zapis z tej przeglądarki.':'Removed from this browser.'):
        (pl?'Zapisano tylko numer i wersję karty w tej przeglądarce.':'Only the card identifier and version are saved in this browser.');
    }catch{status.textContent=blocked+(pl?' Możesz wydrukować kartę.':' You can still print the card.')}
  };
  let previous=false;
  function print(mode:string){
    const target=query('[data-paper-code]');
    if(mode==='print-study'&&!target.firstChild)target.append(query('.e-back svg').cloneNode(true));
    previous=quiz.open;
    quiz.open=true;
    document.body.classList.add(mode);
    window.print();
  }
  query('[data-print]').onclick=()=>{if(!reward.hidden)print('print-card')};
  page.onclick=()=>print('print-study');
  window.addEventListener('afterprint',()=>{
    if(document.body.matches('.print-card,.print-study'))quiz.open=previous;
    document.body.classList.remove('print-card','print-study');
  });
  const photo=query<HTMLImageElement>('[data-memento]');
  const develop=()=>{if(!reward.hidden&&!photo.hasAttribute('src'))photo.src=photo.dataset.memento!};
  new MutationObserver(develop).observe(reward,{attributes:true,attributeFilter:['hidden']});
  reflect();develop();route();
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',reflect);
  window.addEventListener('pageshow',reflect);
}
