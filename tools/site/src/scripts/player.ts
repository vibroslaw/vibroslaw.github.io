export {};
const pl=document.documentElement.lang==='pl';
const local=!/^https?:$/.test(location.protocol);
let closePlayer:((focus?:boolean)=>void)|undefined;
function shut(){closePlayer?.()}
window.addEventListener('pagehide',shut);
if(document.querySelector('.in-chapter'))window.addEventListener('hashchange',shut);
document.addEventListener('play',shut,true);
document.addEventListener('click',e=>{
  const target=e.target as Element;
  if(target.closest('[data-read],[data-open-offsite]'))shut();
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]'))closePlayer?.(true);
});
function embed(a:HTMLAnchorElement){
  const u=new URL(a.href);
  if(u.origin==='https://open.spotify.com'&&/^\/(track|album)\/[\w]{22}$/.test(u.pathname))
    return 'https://open.spotify.com/embed'+u.pathname+'?theme=0';
  if(u.origin==='https://www.youtube.com'){
    const id=u.searchParams.get('v'),list=u.searchParams.get('list');
    const host='https://www.youtube-nocookie.com/embed/';
    if(u.pathname==='/watch'&&id&&/^[\w-]{11}$/.test(id))return host+id+'?playsinline=1';
    if(u.pathname==='/playlist'&&list&&/^OLAK5uy_[\w-]+$/.test(list))return host+'videoseries?list='+list+'&playsinline=1';
  }
}
for(const root of document.querySelectorAll<HTMLElement>('[data-stream]')){
  const status=root.querySelector<HTMLElement>('.stream-status')!;
  const stage=root.querySelector<HTMLElement>('.stream-stage')!;
  const open=root.querySelector<HTMLAnchorElement>('[data-open-offsite]')!;
  const close=root.querySelector<HTMLButtonElement>('[data-stop-stream]')!;
  const pin=root.querySelector<HTMLButtonElement>('[data-pin]');
  function attach(fixed:boolean){
    if(!pin)return;
    root.toggleAttribute('data-pinned',fixed);
    pin.setAttribute('aria-pressed',String(fixed));
    pin.querySelector('span')!.textContent=fixed?(pl?'Odepnij':'Unpin'):(pl?'Przypnij':'Pin');
    document.documentElement.toggleAttribute('data-pinned-player',fixed);
    if(!fixed)document.documentElement.style.removeProperty('--vh-inset');
  }
  const resize=()=>{
    if(root.hasAttribute('data-pinned'))document.documentElement.style.setProperty('--vh-inset',Math.round(stage.getBoundingClientRect().height+20)+'px');
  };
  if(pin){
    pin.hidden=false;
    pin.onclick=()=>{
      const fixed=!root.hasAttribute('data-pinned');
      attach(fixed);
      if(fixed)resize();
      else stage.scrollIntoView({block:'nearest',behavior:'instant'});
    };
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(stage);
    else window.addEventListener('resize',resize);
  }
  const slot=root.querySelector<HTMLElement>('.stream-slot')!;
  const hint=root.querySelector<HTMLElement>('.stream-hint')!;
  const retry=root.querySelector<HTMLButtonElement>('[data-retry]')!;
  const label=pl?'Problem z odtwarzaniem? Wczytaj ponownie lub otwórz nagranie w serwisie.':'Playback issue? Reload the player or open the recording on its site.';
  if(local&&root.querySelector('[data-service=youtube]'))hint.textContent=pl?'W pobranym podglądzie YouTube otwiera się w serwisie.':'In this downloaded preview YouTube opens on its own site.';
  for(const a of root.querySelectorAll<HTMLAnchorElement>('[data-service]')){
    const src=embed(a),yt=a.dataset.service==='youtube';
    if(!src||(local&&yt)){
      a.addEventListener('click',shut);
      continue;
    }
    a.setAttribute('aria-expanded','false');
    a.setAttribute('aria-controls',stage.id);
    a.addEventListener('click',ev=>{
      if(ev.button!==0||ev.ctrlKey||ev.shiftKey||ev.metaKey||ev.altKey)return;
      ev.preventDefault();
      const already=a.getAttribute('aria-expanded')==='true';
      shut();
      if(already)return;
      document.querySelectorAll('audio,video').forEach(el=>(el as HTMLMediaElement).pause());
      const name=yt?'YouTube':'Spotify';
      const frame=document.createElement('iframe');
      frame.title=name+' · '+root.dataset.title;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.allow='encrypted-media; fullscreen; picture-in-picture; clipboard-write';
      frame.allowFullscreen=true;
      frame.setAttribute('aria-label',frame.title);
      frame.src=src;
      if(!yt)frame.height=src.includes('/album/')?'352':'152';
      root.dataset.provider=a.dataset.service;
      stage.hidden=false;hint.hidden=true;
      a.setAttribute('aria-expanded','true');
      open.href=a.href;
      open.querySelector('span')!.textContent=(pl?'Otwórz w ':'Open in ')+name;
      const help=yt?(pl?'Naciśnij ▶ w odtwarzaczu YouTube.':'Press play in the YouTube player.'):
        (pl?'Słyszysz fragment? Otwórz nagranie w Spotify.':'Hearing a preview? Open the recording in Spotify.');
      const idle=pl?'Trwa wczytywanie odtwarzacza…':'Loading the player…';
      const offline=()=>{status.textContent=pl?'Brak połączenia. Po powrocie do sieci wczytaj odtwarzacz ponownie.':
        'You are offline. Reconnect, then reload the player.'};
      const online=()=>{status.textContent=label};
      const issue=()=>{delete stage.dataset.loading;if(navigator.onLine)online();else offline()};
      stage.dataset.loading='true';
      status.textContent=idle;
      const timeout=window.setTimeout(issue,12000);
      frame.onerror=()=>{clearTimeout(timeout);issue()};
      // A cross-origin load event is not a playback confirmation. Both exits stay visible.
      frame.onload=()=>{
        clearTimeout(timeout);
        delete stage.dataset.loading;
        if(!navigator.onLine)offline();
        else if(status.textContent===idle)status.textContent=help;
      };
      window.addEventListener('offline',offline);window.addEventListener('online',online);
      slot.replaceChildren(frame);
      if(!navigator.onLine)offline();
      retry.onclick=()=>{
        const pinned=root.hasAttribute('data-pinned');
        shut();
        a.click();
        if(pinned){attach(true);resize()}
        retry.focus({preventScroll:true});
      };
      closePlayer=(focus=false)=>{
        const wasPinned=root.hasAttribute('data-pinned');
        attach(false);
        clearTimeout(timeout);
        frame.onload=null;frame.onerror=null;
        window.removeEventListener('offline',offline);window.removeEventListener('online',online);
        delete stage.dataset.loading;
        retry.onclick=null;close.onclick=null;
        slot.replaceChildren();stage.hidden=true;hint.hidden=false;
        status.textContent='';
        a.setAttribute('aria-expanded','false');
        delete root.dataset.provider;
        closePlayer=undefined;
        if(focus)a.focus({preventScroll:wasPinned});
      };
      close.onclick=()=>closePlayer?.(true);
      const box=stage.getBoundingClientRect();
      if(box.bottom>innerHeight-10||box.top<0)stage.scrollIntoView({block:box.height>innerHeight?'start':'nearest'});
    });
  }
}
