// Share explicit preferences with existing pages, without writing on a first visit.
export function initScene() {
  const scene = document.querySelector<HTMLElement>('.scene');
  if (!scene) return;
  const root = document.documentElement;
  const controls = document.querySelector<HTMLElement>('.mode')!;
  const choices = controls.querySelectorAll<HTMLButtonElement>('button[data-pick]');
  const quiet = document.querySelector<HTMLInputElement>('#quiet')!;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = 'IntersectionObserver' in window;
  let inView = !visible;
  let film = false;
  let reduce = false;
  let style: HTMLLinkElement | undefined;
  let hi: HTMLImageElement | undefined;
  let specks: HTMLDivElement | undefined;

  function read(key: string, fallback: boolean) {
    try { return (localStorage.getItem(key) ?? String(fallback)) === 'true'; }
    catch { return fallback; }
  }
  function save(key: string, value: boolean) {
    try { localStorage.setItem(key, String(value)); } catch { /* current page only */ }
  }
  function release() {
    hi?.remove(); hi = undefined;
    specks?.remove(); specks = undefined;
    style?.remove(); style = undefined;
  }
  function update() {
    const still = reduce || media.matches;
    quiet.checked = still;
    quiet.disabled = media.matches;
    document.getElementById('motion-note')!.hidden = !media.matches;
    root.dataset.motion = still ? 'still' : 'full';
    root.dataset.mode = film ? 'cinematic' : 'lite';
    for (const b of choices) b.setAttribute('aria-pressed', String(root.dataset.mode === b.dataset.pick));
    if (!film || !inView || document.hidden) return release();

    if (!style) {
      style = document.createElement('link');
      style.rel = 'stylesheet';
      style.href = '/vh/cinematic.css';
      document.head.append(style);
    }
    if (!hi && !scene!.classList.contains('music-scene')) {
      const photo = new Image();
      hi = photo;
      photo.className = 'fine';
      photo.alt = '';
      photo.decoding = 'async';
      photo.onload = () => {
        if (hi === photo) scene!.insertBefore(photo, scene!.querySelector('.signature'));
      };
      photo.src = window.innerWidth > 800 ? '/public/assets/heroes/contact-hero.webp' : '/vh/letter.webp';
    }
    if (still) { specks?.remove(); specks = undefined; }
    else if (!specks) {
      specks = document.createElement('div');
      specks.className = 'motes';
      for (let i = 0; i < (window.innerWidth > 800 ? 22 : 12); i++) {
        const fleck = document.createElement('i');
        fleck.style.cssText = 'left:' + (20 + (i*29)%72) + '%;top:' + (8 + (i*31)%74)
          + '%;animation-delay:-' + (i*1.7)%11 + 's;animation-duration:' + (8+i%6) + 's';
        specks.append(fleck);
      }
      scene!.append(specks);
    }
  }
  function refresh() {
    film = read('siteCinematicMode', film);
    reduce = read('siteReducedMotion', reduce);
    update();
  }
  choices.forEach(b => b.addEventListener('click', () => {
    film = b.dataset.pick === 'cinematic';
    save('siteCinematicMode', film);
    update();
  }));
  quiet.addEventListener('change', () => {
    reduce = quiet.checked;
    save('siteReducedMotion', reduce);
    update();
  });
  if (visible) new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    update();
  }).observe(scene.parentElement!);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', release);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', refresh);
  media.addEventListener('change', update);
  refresh();
  controls.hidden = false;
  document.querySelector<HTMLElement>('.preferences')!.hidden = false;
}
