// Owner review required before any production traffic. No query or storage switches.
const live = false;
const domain = 'piotrlichwala.com';
const allowed = new Map<string, 'pl'|'en'>();
for (const base of ['/', '/music/', '/for-institutions/']) {
  allowed.set(base, 'en');
  allowed.set(base + 'pl/', 'pl');
}
for (const slug of ['rap-ort','sztab','sztab-ii']) {
  allowed.set('/albumy/' + slug + '/', 'pl');
  allowed.set('/albums/' + slug + '/', 'en');
}

export function initMeasurement() {
  const path = location.pathname;
  const lang = allowed.get(path);
  const pl = lang === 'pl';
  const canonical = 'https://' + domain + path;
  const test = location.hostname === '127.0.0.1' &&
    (window as Window & {vhLocalTrial?:boolean}).vhLocalTrial === true;
  if (!lang || lang !== document.documentElement.lang || self !== top ||
      document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href !== canonical ||
      document.querySelector('meta[name="robots"][content*="noindex"]') ||
      document.querySelector('#atelier') || navigator.doNotTrack === '1' ||
      (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl) return;
  if (!test && (!live || location.origin !== 'https://' + domain)) return;

  // Trial transport is always same-origin on loopback, intercepted by the browser test.
  const endpoint = test ? '/__vh_check__' : 'https://plausible.io/api/event';
  const control = document.createElement('details');
  control.id = 'usage';
  control.className = 'usage wrap';
  const label = document.createElement('summary');
  label.textContent = pl ? 'Prywatność i statystyki' : 'Privacy and analytics';
  const info = document.createElement('p');
  info.textContent = test ? (pl ? 'Lokalna próba. Dane testowe pozostają na tym urządzeniu.' :
    'Local trial. Test data stays on this device.') : (pl ?
    'Za Twoją zgodą Plausible otrzyma adres tej strony bez parametrów, język i rodzaj wybranej czynności. Połączenie przekazuje też adres IP i informacje o przeglądarce. Wybór dotyczy bieżącej strony. Możesz go wycofać w tym miejscu.' :
    'With your permission, Plausible receives the page path, language and action category. The connection also sends your IP address and browser information. Your choice applies to this page only. You can withdraw it here.');
  const yes = document.createElement('button'), no = document.createElement('button');
  yes.type = no.type = 'button';
  yes.id = 'usage-on'; no.id = 'usage-off';
  yes.textContent = pl ? 'Zezwalam na tej stronie' : 'Allow on this page';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  control.append(label,info,yes,no,status);
  document.querySelector('footer.foot')!.append(control);

  let consent = false, counted = false, submitted = false;
  function post(name:string, props:Record<string,string>) {
    if (!consent || path !== location.pathname || document.visibilityState !== 'visible') return;
    void fetch(endpoint, {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
      headers:{'Content-Type':'text/plain'}, keepalive:true,
      body: JSON.stringify({name,domain,url:canonical,props})
    }).catch(()=>{}); // Measurement must never block a visitor.
  }
  function setConsent(on:boolean) {
    consent = on;
    yes.disabled = on;
    no.textContent = on ? (pl?'Wycofaj zgodę':'Withdraw permission') : (pl?'Odmów':'Decline');
    status.textContent = on ? (pl?'Pomiar włączony.':'Measurement on.') : (pl?'Pomiar wyłączony.':'Measurement off.');
    if (on && !counted) { counted = true; post('pageview',{lang:pl?'pl':'en'}); }
  }
  setConsent(false);
  yes.addEventListener('click',e=>{if(e.isTrusted)setConsent(true)});
  no.addEventListener('click',()=>setConsent(false));
  window.addEventListener('pagehide',()=>setConsent(false));

  // Read only a count supplied by the index and the type of the action. Never read a query.
  function commit(section:HTMLElement|null) {
    const n = section?.dataset.total;
    if (!consent || submitted || !n || !/^\d+$/.test(n)) return;
    submitted = true;
    post('search_submit',{results:n==='0'?'0':Number(n)>5?'6+':'1–5'});
  }
  document.addEventListener('input',e=>{
    if (e.target instanceof Element && e.target.matches('#query,#instant input')) submitted=false;
  },true);
  document.addEventListener('keydown',e=>{
    if (!e.isComposing && e.key==='Enter' && e.target instanceof Element && e.target.id==='query')
      commit(document.getElementById('songs'));
  },true);
  document.querySelector('#instant')?.addEventListener('submit',()=>commit(document.getElementById('suggestions')),true);
  document.addEventListener('click',e=>{
    if (!consent || !(e.target instanceof Element)) return;
    const el = e.target.closest<HTMLElement>('a,button');
    if (!el) return;
    const section = el.closest<HTMLElement>('#songs,#suggestions');
    if (section && (el.tagName==='A' || el.closest('#suggestions'))) {
      commit(section);
      const kind = el.dataset.resultKind;
      if (submitted && kind && ['track','album','series','page','person'].includes(kind)) post('search_select',{kind});
    }
    const mode = el.dataset.pick;
    if ((mode==='lite'||mode==='cinematic') && el.getAttribute('aria-pressed')==='false')
      post('mode_change',{mode});
    if (el.matches('main .listen a.action') && /^https:\/\/open\.spotify\.com\/album\/[A-Za-z0-9]{22}$/.test(el.getAttribute('href')||''))
      post('outbound_listen',{service:'Spotify'});
    if (path.startsWith('/for-institutions/') && el.matches('#address,#draft-mail,#copy')) {
      const option = document.querySelector<HTMLSelectElement>('#topic')?.value || '';
      const topic = el.id==='address' || (el.id==='draft-mail' && ['film','talk','programme'].includes(option))
        ? 'screening' : option==='media' && el.id==='draft-mail' ? 'media' : 'other';
      post('enquiry_start',{topic});
    }
  },true);
}
