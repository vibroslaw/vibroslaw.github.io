type Song = {title: string; album: string; terms: string[]; url: string};
function fold(text: string) {
  return text.toLowerCase().replaceAll('ł','l').normalize('NFD')
    .replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g, ' ').trim();
}
export function initSearch() {
  const dialog = document.querySelector<HTMLDialogElement>('#search')!;
  if (!dialog.showModal) return;
  const find = document.querySelector<HTMLButtonElement>('#find')!;
  const input = dialog.querySelector<HTMLInputElement>('input')!;
  const status = dialog.querySelector<HTMLElement>('#status')!;
  const block = dialog.querySelector<HTMLElement>('#page-links')!;
  const pages = Array.from(block.querySelectorAll('a'));
  const songs = dialog.querySelector<HTMLElement>('#songs')!;
  const box = songs.querySelector('div')!;
  const results = dialog.querySelector<HTMLElement>('.results')!;
  const arrow = dialog.querySelector<HTMLTemplateElement>('#external-mark')!;
  const fallback = dialog.querySelector<HTMLElement>('#alternative')!;
  let rows: Song[] | undefined;
  let failed = false;
  let pending = false;

  function display() {
    const q = fold(input.value);
    const match = (s: string) => q.split(' ').every(token => s.includes(token));
    for (const a of pages) a.hidden = !match(fold(a.textContent!));
    const count = pages.filter(a => !a.hidden).length;
    block.hidden = count === 0;
    const tracks = (rows ?? []).filter(r => q && match(r.terms.join(' ')))
      .sort((a,b) => rank(a) - rank(b));
    function rank(r: Song) {
      const title = fold(r.title);
      return title === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : 3;
    }
    box.replaceChildren();
    for (const track of tracks) {
      const a = document.createElement('a');
      a.href = track.url;
      const caption = document.createElement('div');
      caption.textContent = track.title;
      const album = document.createElement('span');
      album.textContent = track.album;
      caption.append(album);
      a.append(caption, arrow.content.cloneNode(true));
      box.append(a);
    }
    songs.hidden = !tracks.length;
    results.prepend(tracks.length && rank(tracks[0]) < 3 ? songs : block);
    results.scrollTop = 0;
    fallback.hidden = !failed;
    const total = count + tracks.length;
    status.textContent = !input.value.trim() ? '' : pending ? dialog.dataset.wait!
      : total ? dialog.dataset.count + ' · ' + total : failed ? '' : dialog.dataset.empty!;
  }
  async function openSearch() {
    dialog.showModal();
    input.focus();
    input.select();
    if (rows || pending) return display();
    pending = true;
    failed = false;
    display();
    try {
      const response = await fetch('/vh/music.json');
      if (!response.ok) throw Error();
      const data = await response.json();
      if (!Array.isArray(data) || !data.every(r => r && typeof r.title === 'string'
        && typeof r.album === 'string' && Array.isArray(r.terms)
        && /^https:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]{22}$/.test(r.url))) throw Error();
      rows = data;
    } catch { failed = true; }
    finally { pending = false; display(); }
  }
  find.hidden = false;
  find.addEventListener('click', openSearch);
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) {
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
    }
    if ((e.target as Element).closest('a')) dialog.close();
  });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); dialog.close(); }
  });
  dialog.addEventListener('close', () => find.focus({ preventScroll: true }));
  input.addEventListener('input', display);
  input.addEventListener('keydown', e => {
    if (e.isComposing || !['ArrowDown','Enter'].includes(e.key)) return;
    e.preventDefault();
    if (!fold(input.value) || (pending && e.key === 'Enter')) return;
    const first = Array.from(results.querySelectorAll('a')).find(a => !a.closest('[hidden]'));
    if (e.key === 'Enter') first?.click();
    else first?.focus();
  });
}
