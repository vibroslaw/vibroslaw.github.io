// Lite loads no film engine. All playback, search and teaching features remain independent.
type Device=Navigator & {deviceMemory?:number;connection?:{saveData?:boolean;effectiveType?:string}};
export function initScene() {
  const surface=document.querySelector<HTMLElement>('.scene');
  if(!surface)return;
  const scene=surface;
  const html=document.documentElement;
  const controls=document.querySelector<HTMLElement>('.mode')!;
  const choices=controls.querySelectorAll<HTMLButtonElement>('[data-pick]');
  const quiet=document.querySelector<HTMLInputElement>('#quiet')!;
  const pause=controls.querySelector<HTMLButtonElement>('[data-freeze]')!;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const pl=html.lang==='pl';
  const cap=navigator as Device;
  const limited=!!(cap.connection?.saveData||cap.connection?.effectiveType?.includes('2g'));
  const low=limited||(cap.deviceMemory??8)<4||(cap.hardwareConcurrency??8)<4;
  const stage=scene.closest<HTMLElement>('[data-land]');
  const key=()=>stage?.dataset.land??'';
  const contact=!scene.classList.contains('music-scene');
  let inView=!('IntersectionObserver' in window);
  let film=html.dataset.mode==='cinematic',reduce=false,retired=false;
  let css:HTMLLinkElement|undefined;
  let details:HTMLImageElement|undefined;
  let script:HTMLScriptElement|undefined;
  let motes:HTMLCanvasElement|undefined;
  let picture:HTMLImageElement|undefined,pending:HTMLImageElement|undefined;
  let requested='',wait=0;
  const backdrop=stage?.querySelector<HTMLImageElement>('.still-frame');
  function fallback(){
    if(!backdrop)return;
    const src='/vh/frame-'+key()+'.webp';
    if(backdrop.getAttribute('src')!==src)backdrop.src=src;
  }
  const notify=()=>window.dispatchEvent(new Event('vh:mode'));
  function read(k:string,fallback:boolean){
    try{return (localStorage.getItem(k)??String(fallback))==='true'}catch{return fallback}
  }
  function save(k:string,v:boolean){
    try{localStorage.setItem(k,String(v))}catch{/* stay local to this document */}
  }
  function stop(){
    scene.querySelector('.vh-refraction')?.remove();
    picture?.removeAttribute('data-reveal');
    motes?.remove();motes=undefined;
    scene.style.removeProperty('--lens');
    notify();
  }
  function clear(){
    stop();
    clearTimeout(wait);fallback();
    details?.remove();details=undefined;
    if(pending)pending.onerror=pending.onload=null;
    pending=undefined;requested='';
    picture?.remove();picture=undefined;
    scene.querySelectorAll('.past-frame').forEach(el=>el.remove());
  }
  function paint(){
    const land=key();
    if(!land||land==='portal'||land==='atelier')return;
    // Only named project images. No query string is ever used as a file path.
    if(!/^(niepodlegla|rap-ort-prawda-sumienia|sztab|sztab-ii|unbroken|quod-manet|miedzy-wierszami|assylum)$/.test(land))return;
    const size=low||innerWidth<=600?'frame':'film';
    const panel=stage?.dataset.panel;
    const src=land==='rap-ort-prawda-sumienia'&&panel&&/^(0[1-9]|1[0-5])$/.test(panel)?
      '/vh/story-'+panel+(size==='frame'?'-s':'')+'.webp':'/vh/'+size+'-'+land+'.webp';
    if(src===requested)return;
    if(pending)pending.onerror=pending.onload=null;
    requested=src;
    clearTimeout(wait);pending=undefined;
    if(picture?.getAttribute('src')===src)return;
    // An uninterrupted key repeat should not fetch the intermediate full-size plates.
    if(backdrop&&picture)wait=window.setTimeout(()=>load(src,land),86);
    else load(src,land);
  }
  function load(src:string,land:string){
    if(!film||src!==requested||key()!==land)return;
    const img=new Image();
    pending=img;
    img.alt='';img.decoding='async';
    img.className='panel-plate';
    img.dataset.plate=land;
    img.onload=()=>{
      if(img!==pending||!film)return;
      const old=picture;
      scene.querySelectorAll('.past-frame').forEach(el=>el.remove());
      scene.querySelector('.vh-refraction')?.remove();
      const moving=html.dataset.motion==='full'&&html.dataset.live==='true';
      // Use a transition for a new world or a direct link, never for a resize.
      const different=old?old.dataset.plate!==land:location.hash==='#'+land;
      if(old){
        if(moving&&!low){
          old.removeAttribute('data-reveal');
          old.classList.add('past-frame');
          window.setTimeout(()=>old.remove(),790);
        }else old.remove();
      }
      if(moving&&!low&&stage?.classList.contains('reel')&&different){
        img.dataset.reveal=land;
        const cue=document.createElement('div');
        cue.className='vh-refraction';cue.dataset.reveal=land;
        cue.setAttribute('aria-hidden','true');
        scene.insertBefore(cue,scene.querySelector('.light'));
        window.setTimeout(()=>cue.remove(),1020);
      }
      scene.insertBefore(img,scene.querySelector('.light'));
      picture=img;pending=undefined;
    };
    img.onerror=()=>{
      if(pending!==img)return;
      pending=undefined;picture?.remove();picture=undefined;requested='';
      fallback();
    };
    img.src=src;
  }
  function update(){
    const still=media.matches||reduce;
    quiet.checked=still;quiet.disabled=media.matches;
    pause.hidden=!film||media.matches;
    pause.title=still?(pl?'Wznów ruch':'Resume motion'):(pl?'Wstrzymaj ruch':'Pause motion');
    pause.setAttribute('aria-label',pause.title);
    document.getElementById('motion-note')!.hidden=!media.matches;
    html.dataset.motion=still?'still':'full';
    html.dataset.mode=film?'cinematic':'lite';
    html.dataset.render=film?(low?'economy':'adaptive'):'off';
    for(const b of choices)b.setAttribute('aria-pressed',String(html.dataset.mode===b.dataset.pick));
    if(!film){
      clear();css?.remove();css=undefined;
      html.removeAttribute('data-live');
      return;
    }
    const live=inView&&!document.hidden&&!retired;
    html.dataset.live=String(live);
    if(!live){
      clearTimeout(wait);
      if(!pending)requested=picture?.getAttribute('src')??'';
      stop();return;
    }
    if(!css){
      css=document.createElement('link');
      css.rel='stylesheet';css.href='/vh/cinematic.css';
      css.onerror=()=>{film=false;update()};
      document.head.append(css);
    }
    if(!details&&contact&&!limited){
      const hi=new Image();details=hi;
      hi.className='fine';hi.alt='';hi.decoding='async';
      hi.onload=()=>{if(details===hi)scene.insertBefore(hi,scene.querySelector('.signature'))};
      hi.src=innerWidth>800&&!low?'/public/assets/heroes/contact-hero.webp':'/vh/letter.webp';
    }
    paint();
    if(still){
      scene.querySelectorAll('.past-frame').forEach(el=>el.remove());
      stop();return;
    }
    if(!motes){
      motes=document.createElement('canvas');
      motes.className='motes';
      motes.setAttribute('aria-hidden','true');
      scene.append(motes);
    }
    if(!script){
      const engine=document.createElement('script');script=engine;
      engine.type='module';engine.src='/vh/projector.js';
      engine.onload=notify;
      engine.onerror=()=>{engine.remove();script=undefined};
      document.head.append(engine);
    }
    notify();
  }
  function refresh(){
    film=read('siteCinematicMode',film);reduce=read('siteReducedMotion',reduce);
    update();
  }
  for(const button of choices)button.onclick=()=>{
    film=button.dataset.pick==='cinematic';save('siteCinematicMode',film);update();
  };
  pause.onclick=()=>{reduce=!reduce;save('siteReducedMotion',reduce);update()};
  quiet.onchange=()=>{reduce=quiet.checked;save('siteReducedMotion',reduce);update()};
  if('IntersectionObserver' in window)new IntersectionObserver(([row])=>{
    inView=row.isIntersecting;update();
  }).observe(scene.parentElement!);
  let change=0;
  window.addEventListener('resize',()=>{
    clearTimeout(change);
    change=window.setTimeout(()=>{if(film&&inView&&!document.hidden)paint()},190);
  });
  window.addEventListener('vh:land',update);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pagehide',()=>{retired=true;update()});
  window.addEventListener('pageshow',()=>{retired=false;refresh()});
  window.addEventListener('storage',e=>{
    if(e.key===null){film=false;reduce=false}
    if(!e.key||['siteCinematicMode','siteReducedMotion'].includes(e.key))refresh();
  });
  media.addEventListener('change',update);
  refresh();
  controls.hidden=false;
  document.querySelector<HTMLElement>('.preferences')!.hidden=false;
}
