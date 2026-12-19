export {};
const pl=document.documentElement.lang==='pl';
const pages=[...document.querySelectorAll<HTMLElement>('.g-page')];
const list=[...document.querySelectorAll<HTMLAnchorElement>('.g-list nav a')];
const start=document.querySelector<HTMLAnchorElement>('[data-begin]')!;
const original=start.innerHTML;
const remember=document.querySelector<HTMLInputElement>('[data-bookmark]')!;
const notice=document.querySelector<HTMLElement>('[data-notice]')!;
const key='vh:rap-ort:chapter:v1';
const resolve=(id:string|null)=>pages.find(page=>page.id===id);
let current=pages[0];
function blocked(){
  remember.checked=false;
  notice.textContent=pl?'Pamięć urządzenia jest niedostępna.':'Device storage is unavailable.';
}
function offer(page?:HTMLElement){
  if(!page){start.innerHTML=original;start.setAttribute('href','#'+pages[0].id);return}
  start.textContent=(pl?'Wróć do rozdziału ':'Resume chapter ')+page.id.slice(-2);
  start.setAttribute('href','#'+page.id);
}
try{
  const last=resolve(localStorage.getItem(key));
  if(last){remember.checked=true;offer(last)}
}catch{blocked()}
function save(){
  notice.textContent='';
  try{
    if(remember.checked){localStorage.setItem(key,current.id);offer(current)}
    else {localStorage.removeItem(key);offer()}
  }catch{blocked()}
}
remember.addEventListener('change',save);
document.querySelector<HTMLElement>('.g-tools')!.hidden=false;

// Only the editorial paragraph may be spoken. No text is sent to a remote voice.
const speech=window.speechSynthesis;
let voice:SpeechSynthesisVoice|undefined;
let active:SpeechSynthesisUtterance|undefined;
function reset(){
  active=undefined;
  current.querySelector<HTMLElement>('[data-read] span')!.textContent=pl?'Czytaj komentarz':'Read commentary';
  current.querySelector<HTMLElement>('[data-stop]')!.hidden=true;
}
function stop(){
  if(!active)return;
  reset();
  speech.cancel();
  if(speech.paused)speech.resume();
}
if(speech&&window.SpeechSynthesisUtterance){
  function selectVoice(){
    voice=speech.getVoices().find(v=>v.localService&&v.lang.toLowerCase().split(/[-_]/)[0]===(pl?'pl':'en'));
    for(const el of document.querySelectorAll<HTMLElement>('.g-narrate'))el.hidden=!voice;
  }
  selectVoice();
  speech.addEventListener('voiceschanged',selectVoice);
  for(const page of pages){
    const label=page.querySelector<HTMLElement>('[data-read] span')!;
    page.querySelector('[data-stop]')!.addEventListener('click',stop);
    page.querySelector('[data-read]')!.addEventListener('click',()=>{
      if(!voice||page!==current)return;
      if(active){
        if(speech.paused){speech.resume();label.textContent=pl?'Pauza':'Pause'}
        else{speech.pause();label.textContent=pl?'Wznów':'Resume'}
        return;
      }
      const u=new SpeechSynthesisUtterance(page.querySelector('h3')!.textContent+'. '+page.querySelector('p')!.textContent);
      u.lang=voice.lang;u.voice=voice;u.rate=.95;
      u.onend=()=>{if(active===u)reset()};
      u.onerror=()=>{if(active===u){reset();notice.textContent=pl?'Głos jest teraz niedostępny.':'Voice is unavailable.'}};
      active=u;
      label.textContent=pl?'Pauza':'Pause';
      page.querySelector<HTMLElement>('[data-stop]')!.hidden=false;
      speech.speak(u);
    });
  }
  document.addEventListener('click',e=>{if((e.target as Element).closest('a'))stop()},true);
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
}
function select(focus=false){
  const target=resolve(location.hash.slice(1));
  stop();
  if(target){
    current=target;
    if(remember.checked)save();
  }else if(!location.hash){
    current=pages[0];
  }
  for(const [i,page] of pages.entries()){
    page.hidden=page!==current;
    if(page===current)list[i].setAttribute('aria-current','step');
    else list[i].removeAttribute('aria-current');
  }
  for(const a of document.querySelectorAll<HTMLAnchorElement>('.langs a'))a.setAttribute('href',a.getAttribute('href')!.split('#')[0]+location.hash);
  if(target){
    if(focus)target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
}
select();
window.addEventListener('hashchange',()=>select(true));
