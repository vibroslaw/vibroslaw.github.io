import { initSearch } from './search';
import { initScene } from './scene';

const menus = Array.from(document.querySelectorAll<HTMLDetailsElement>('.mast details'));
function dismiss(except?: Element) {
  for (const menu of menus) {
    if (!except || !menu.contains(except)) menu.open = false;
  }
}
for (const type of ['click','focusin']) {
  document.addEventListener(type, e => {
    if (e.target instanceof Element) dismiss(e.type === 'click' && e.target.closest('a') ? undefined : e.target);
  });
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = menus.find(m => m.open);
  if (open) {
    dismiss();
    open.querySelector('summary')?.focus();
  }
});
window.matchMedia('(max-width:64rem)').addEventListener('change', () => dismiss());
window.addEventListener('pagehide', () => dismiss());

function initCopy() {
  const button = document.querySelector<HTMLButtonElement>('#copy');
  const address = document.getElementById('address');
  const message = document.getElementById('copied');
  if (!button || !address || !message) return;
  let timer = 0;
  button.hidden = false;
  button.addEventListener('click', async () => {
    window.clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(address.textContent!.trim());
      button.classList.add('done');
      message.textContent = button.dataset.copied!;
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(address);
      selection?.removeAllRanges();
      selection?.addRange(range);
      message.textContent = button.dataset.select!;
    }
    timer = window.setTimeout(() => {
      message.textContent = '';
      button.classList.remove('done');
    }, 3500);
  });
}
initCopy();
initScene();
initSearch();
if(location.hostname==='127.0.0.1'&&(window as Window & {vhLocalTrial?:boolean}).vhLocalTrial===true)
  void import('./measurement').then(m=>m.initMeasurement());
