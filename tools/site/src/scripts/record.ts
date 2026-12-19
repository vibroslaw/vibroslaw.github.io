const pl=document.documentElement.lang==='pl';
const share=document.querySelector<HTMLButtonElement>('[data-share]');
if(share){
  const status=document.querySelector<HTMLElement>('.share-status')!;
  const canonical=document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href;
  let clear=0;
  share.hidden=false;
  share.addEventListener('click',async()=>{
    clearTimeout(clear);
    try {
      await navigator.clipboard.writeText(canonical);
      status.textContent=pl?'Link skopiowany':'Link copied';
      clear=window.setTimeout(()=>status.textContent='',3000);
    } catch {
      const field=document.createElement('input');
      field.readOnly=true;
      field.value=canonical;
      field.setAttribute('aria-label',pl?'Link do skopiowania':'Link to copy');
      status.replaceChildren(field);
      field.select();
    }
  });
}
export {};
