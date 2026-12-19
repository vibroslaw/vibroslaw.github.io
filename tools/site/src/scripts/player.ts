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
  const slot=root.querySelector<HTMLElement>('.stream-slot')!;
  const hint=root.querySelector<HTMLElement>('.stream-hint')!;
  hint.hidden=false;
  if(local&&root.querySelector('[data-service=youtube]'))hint.textContent=pl?'W pobranym podglądzie YouTube otwiera się w serwisie.':'In this downloaded preview YouTube opens on its own site.';
  for(const a of root.querySelectorAll<HTMLAnchorElement>('[data-service]')){
    const src=embed(a),yt=a.dataset.service==='youtube';
    if(!src||(local&&yt)){
      a.addEventListener('click',shut);
      continue;
    }
    a.setAttribute('aria-expanded','false');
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
      frame.src=src;
      if(!yt)frame.height=src.includes('/album/')?'352':'152';
      root.dataset.provider=a.dataset.service;
      stage.hidden=false;hint.hidden=true;
      a.setAttribute('aria-expanded','true');
      open.href=a.href;
      open.querySelector('span')!.textContent=(pl?'Otwórz w ':'Open in ')+name;
      status.textContent=yt?(pl?'Naciśnij ▶ w odtwarzaczu YouTube.':'Press play in the YouTube player.'):
        (pl?'Jeśli słyszysz tylko fragment, otwórz nagranie w Spotify.':'If you hear only a preview, open the recording in Spotify.');
      const issue=()=>status.textContent=pl?'Problem z odtwarzaniem? Użyj odsyłacza nad odtwarzaczem.':'Playback issue? Use the link above the player.';
      const timeout=window.setTimeout(issue,12000);
      frame.onerror=issue;frame.onload=()=>clearTimeout(timeout);
      slot.replaceChildren(frame);
      closePlayer=(focus=false)=>{
        clearTimeout(timeout);
        frame.onload=null;frame.onerror=null;
        slot.replaceChildren();stage.hidden=true;hint.hidden=false;
        a.setAttribute('aria-expanded','false');
        delete root.dataset.provider;
        closePlayer=undefined;
        if(focus)a.focus({preventScroll:true});
      };
      close.onclick=()=>closePlayer?.(true);
      if(stage.getBoundingClientRect().bottom>innerHeight-10)stage.scrollIntoView({block:'nearest'});
    });
  }
}
