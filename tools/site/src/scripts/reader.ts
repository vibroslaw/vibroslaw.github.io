export {};
const root=document.querySelector<HTMLElement>('#lyrics');
if(root)setup(root);
function setup(panel:HTMLElement){
  const get=<T extends HTMLElement=HTMLElement>(q:string)=>panel.querySelector<T>(q)!;
  const pl=document.documentElement.lang==='pl';
  const font=get('[data-font]');
  font.hidden=false;
  font.onclick=()=>font.setAttribute('aria-pressed',String(panel.classList.toggle('large')));
  const toc=get<HTMLDetailsElement>('details');
  const compact=()=>matchMedia('(max-width: 52rem)').matches;
  if(compact())toc.open=false;
  const parts=[...panel.querySelectorAll<HTMLAnchorElement>('[data-part],.r-toc nav a')];
  const player=get<HTMLAudioElement>('audio');
  const hash=()=>{
    const id=location.hash;
    if(id==='#lyrics'||parts.some(p=>p.hash===id)){
      for(const a of document.querySelectorAll<HTMLAnchorElement>('.langs a'))a.setAttribute('href',a.getAttribute('href')!.split('#')[0]+id);
      if(id!=='#lyrics'&&compact())toc.open=false;
    }
  };
  hash();window.addEventListener('hashchange',hash);
  if(!player)return;
  const controls=get('#reader-controls');
  const play=get<HTMLButtonElement>('[data-toggle]');
  const position=get<HTMLInputElement>('#reader-position');
  const follow=get<HTMLButtonElement>('#reader-follow');
  const remember=get<HTMLInputElement>('#reader-store');
  const resume=get<HTMLButtonElement>('#reader-resume');
  const note=get('#reader-note');
  const clock=get('[data-clock]');
  const expected=Number(panel.dataset.duration);
  const storage=['vh','play',panel.dataset.id,panel.dataset.version,expected].join(':');
  const fmt=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  let length=expected, pending:number|undefined, frame=0, active=-1, saved=0;
  let synced=!!follow, failed=false;
  const lines=[...panel.querySelectorAll<HTMLElement>('[data-start]')].map(line=>({
    line,start:Number(line.dataset.start),end:Number(line.dataset.end),section:line.closest('section')!.id
  }));
  const tip=get('.r-tip');
  const isFollowing=()=>synced&&follow.getAttribute('aria-pressed')==='true';
  function centre(){
    if(active<0)return;
    const line=lines[active].line;
    const top=compact()?get('.r-left').getBoundingClientRect().height:0;
    const target=top+(innerHeight-top)*.4;
    const box=line.getBoundingClientRect();
    if(box.top>top+20&&box.bottom<innerHeight*.82)return;
    window.scrollBy({top:box.top-target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function manual(){if(synced)follow.setAttribute('aria-pressed','false')}
  function mark(index:number){
    if(active===index)return;
    if(active>=0)lines[active].line.removeAttribute('aria-current');
    active=index;
    if(index>=0){
      const item=lines[index];item.line.setAttribute('aria-current','true');
      for(const link of parts){
        if(link.hash==='#'+item.section)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
      if(isFollowing())centre();
    }
  }
  function storageFail(){
    remember.checked=false;
    resume.hidden=true;
    note.textContent=pl?'Pamięć urządzenia jest niedostępna.':'Device storage is unavailable.';
  }
  function persist(clear=false){
    if(!remember.checked&&!clear)return;
    try{
      if(clear)localStorage.removeItem(storage);
      else localStorage.setItem(storage,String(saved=Math.floor(player.currentTime*1000)));
    }catch{storageFail()}
  }
  try{
    const p=localStorage.getItem(storage);
    if(p!==null&&Number.isFinite(+p)&&+p>=0&&+p<expected){
      remember.checked=true;saved=+p;
      if(saved>0){
        resume.hidden=false;
        resume.textContent=(pl?'Wróć do ':'Return to ')+fmt(saved/1000);
        resume.onclick=()=>seek(saved);
      }
    }
  }catch{storageFail()}
  remember.onchange=()=>{resume.hidden=true;persist(!remember.checked)};
  const between=get('[data-between]');
  function paint(){
    const ms=pending??Math.round(player.currentTime*1000);
    position.value=String(ms);
    const label=fmt(ms/1000);
    if(label!==clock.textContent||!position.hasAttribute('aria-valuetext')){
      position.setAttribute('aria-valuetext',label);
      clock.textContent=label;
    }
    position.style.setProperty('--filled',100*ms/length+'%');
    if(synced){
      mark(lines.findIndex(l=>ms>=l.start&&ms<l.end));
      if(active<0&&!player.paused){
        const next=lines.find(l=>l.start>ms);
        const info=next?(pl?'Następny wers za ':'Next line in ')+Math.ceil((next.start-ms)/1000)+' s':(pl?'Zakończenie':'Outro');
        if(between.textContent!==info)between.textContent=info;
      }else if(between.textContent)between.textContent='';
    }
  }
  function tick(){
    paint();
    if(!player.paused&&!player.ended)frame=requestAnimationFrame(tick);
  }
  function seek(ms:number){
    if(failed)return;
    resume.hidden=true;
    const at=Math.max(0,Math.min(ms,length));
    if(player.readyState<1){
      pending=at;
      if(player.networkState!==player.NETWORK_LOADING)player.load();
    }else player.currentTime=at/1000;
    paint();
  }
  function unbind(){
    if(!synced)return;
    synced=false;between.textContent='';mark(-1);follow.hidden=true;tip.hidden=true;
    parts.forEach(link=>link.removeAttribute('aria-current'));
    for(const {line} of lines){
      const btn=line.querySelector('button');
      if(btn)btn.replaceWith(...btn.childNodes);
    }
  }
  if(synced){
    tip.hidden=false;
    for(const {line,start} of lines){
      const span=line.querySelector('span')!;
      const button=document.createElement('button');
      button.onclick=()=>seek(start);
      span.replaceWith(button);button.append(span);
    }
    follow.onclick=()=>{
      follow.setAttribute('aria-pressed',String(!isFollowing()));
      if(isFollowing())centre();
    };
    for(const event of ['wheel','touchmove'])window.addEventListener(event,manual,{passive:true});
    window.addEventListener('keydown',e=>{
      if(['PageDown','PageUp','Home','End','ArrowUp','ArrowDown'].includes(e.key)&&e.target!==position)manual();
    });
  }
  function jump(){
    const part=parts.find(p=>p.hash===location.hash);
    if(part&&synced)seek(Number(part.dataset.part));
  }
  for(const link of parts)link.addEventListener('click',()=>{
    if(compact())toc.open=false;
    if(synced&&link.hash===location.hash)seek(Number(link.dataset.part));
  });
  window.addEventListener('hashchange',jump);
  position.oninput=()=>seek(Number(position.value));
  for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-skip]'))b.onclick=()=>seek((pending??player.currentTime*1000)+Number(b.dataset.skip)*1000);
  const rate=get<HTMLSelectElement>('[data-rate]');
  rate.onchange=()=>player.playbackRate=Number(rate.value);
  play.onclick=()=>{
    if(!player.paused){player.pause();return}
    if(!remember.disabled)note.textContent='';
    resume.hidden=true;
    player.play().catch(()=>{
      if(!failed)note.textContent=pl?'Nie udało się rozpocząć odsłuchu. Spróbuj ponownie.':'Playback did not start. Try again.';
    });
  };
  const wait=pl?'Wczytywanie nagrania…':'Loading audio…';
  player.onwaiting=()=>{if(!failed)note.textContent=wait};
  player.onplaying=()=>{
    if(note.textContent===wait)note.textContent='';
    play.setAttribute('aria-label',pl?'Pauza':'Pause');play.classList.add('playing');
    cancelAnimationFrame(frame);tick();
  };
  player.onpause=()=>{
    cancelAnimationFrame(frame);paint();
    play.setAttribute('aria-label',pl?'Odtwórz':'Play');play.classList.remove('playing');
    if(note.textContent===wait)note.textContent='';
    if(!player.ended&&resume.hidden&&!failed)persist();
  };
  player.onended=()=>{if(remember.checked){player.currentTime=0;persist()}mark(-1)};
  player.onloadedmetadata=()=>{
    if(!Number.isFinite(player.duration)||Math.abs(player.duration*1000-expected)>500){
      unbind();pending=undefined;remember.disabled=true;resume.hidden=true;remember.checked=false;
      note.textContent=pl?'Inna długość nagrania. Tekst możesz czytać bez synchronizacji.':'Recording length differs. Synchronisation is off.';
    }
    if(Number.isFinite(player.duration)){
      length=Math.round(player.duration*1000);position.max=String(length);
      get('[data-length]').textContent=fmt(length/1000);
    }
    player.playbackRate=Number(rate.value);
    if(pending!==undefined){const ms=pending;pending=undefined;seek(ms)}
    paint();
  };
  player.ontimeupdate=()=>{
    paint();
    if(remember.checked&&!player.paused&&Math.abs(player.currentTime*1000-saved)>4000)persist();
  };
  player.onseeked=()=>{paint();if(!player.ended&&resume.hidden)persist()};
  player.onerror=()=>{
    failed=true;cancelAnimationFrame(frame);controls.hidden=true;unbind();
    note.textContent=pl?'Nagranie jest niedostępne. Tekst i spis części działają dalej.':'Audio unavailable. The lyrics and contents are still available.';
  };
  window.addEventListener('pagehide',()=>{if(!player.paused){player.pause();persist()}});
  document.addEventListener('click',e=>{if((e.target as Element).closest('a[target="_blank"]'))player.pause()},true);
  controls.hidden=false;player.controls=false;
  paint();jump();
}
