(() => {
  const root = document.querySelector('[data-raport-event-page]');
  if (!root) return;

  const eventId = root.dataset.eventId;
  const lang = root.dataset.lang === 'en' ? 'en' : 'pl';
  const config = window.RAPORT_EVENTS?.events?.[eventId];
  const accessKeys = window.RAPORT_EVENTS?.accessKeys || {};
  const expected = accessKeys[eventId];
  const params = new URLSearchParams(window.location.search);
  const storedKey = `raportEventAccess:${eventId}`;

  const copy = lang === 'pl' ? {
    unlocked: 'Dostęp uczestnika został odblokowany.',
    locked: 'Wpisz kod wydarzenia albo użyj linku QR z wydarzenia.',
    invalid: 'Kod nie pasuje do tego wydarzenia.',
    copied: 'Skopiowano adres portalu bez kodu dostępu.',
    shareTitle: 'Portal uczestnika Rap-Ort',
    shareText: 'Link do portalu uczestnika Rap-Ort: Prawda Sumienia.',
    shareFallback: 'Udostępnianie nie jest dostępne w tej przeglądarce. Link został skopiowany.'
  } : {
    unlocked: 'Participant access has been unlocked.',
    locked: 'Enter the event code or use the QR link from the event.',
    invalid: 'The code does not match this event.',
    copied: 'Copied the portal address without the access code.',
    shareTitle: 'Rap-Ort participant portal',
    shareText: 'Link to the Rap-Ort: Prawda Sumienia participant portal.',
    shareFallback: 'Sharing is not available in this browser. The link has been copied.'
  };

  const status = root.querySelector('[data-event-access-status]');
  const form = root.querySelector('[data-event-access-form]');
  const input = root.querySelector('[data-event-access-code]');

  function setState(unlocked) {
    root.classList.toggle('event-unlocked', unlocked);
    root.classList.toggle('event-locked', !unlocked);
    root.setAttribute('data-event-access', unlocked ? 'unlocked' : 'locked');
    if (status) status.textContent = unlocked ? copy.unlocked : copy.locked;
  }

  function unlock() {
    try { localStorage.setItem(storedKey, 'true'); } catch { /* Session only. */ }
    setState(true);
  }

  const paramAccess = params.get('access') || params.get('code') || '';
  let remembered = false;
  try { remembered = localStorage.getItem(storedKey) === 'true'; } catch { /* Storage disabled. */ }
  if (!expected || paramAccess === expected || remembered) unlock();
  else setState(false);

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = (input?.value || '').trim();
    if (value === expected) unlock();
    else if (status) status.textContent = copy.invalid;
  });

  async function copyLink() {
    const url = new URL(window.location.pathname, window.location.origin);
    try {
      await navigator.clipboard.writeText(url.toString());
      if (status) status.textContent = copy.copied;
    } catch (_) {
      window.prompt(copy.copied, url.toString());
    }
  }

  root.querySelectorAll('[data-copy-event-link]').forEach((button) => button.addEventListener('click', copyLink));
  root.querySelectorAll('[data-share-event-link]').forEach((button) => button.addEventListener('click', async () => {
    const url = new URL(window.location.pathname, window.location.origin);
    if (navigator.share) {
      try {
        await navigator.share({ title: copy.shareTitle, text: copy.shareText, url: url.toString() });
        return;
      } catch (_) {}
    }
    await copyLink();
    if (status) status.textContent = copy.shareFallback;
  }));
})();
