function initDraft(){
  const root=document.querySelector<HTMLElement>('#draft');
  if(!root)return;
  const pl=document.documentElement.lang==='pl';
  const topic=root.querySelector('select')!;
  const fields=[...root.querySelectorAll('input')];
  const body=root.querySelector<HTMLElement>('#draft-body')!;
  const status=root.querySelector<HTMLElement>('#draft-status')!;
  const link=root.querySelector<HTMLAnchorElement>('#draft-mail')!;
  const to=link.getAttribute('href')!;
  function update(){
    const subject=topic.selectedOptions[0].textContent!.trim();
    const lines=fields.filter(i=>i.value.trim()).map(i=>i.labels![0].textContent!.trim()+' — '+i.value.trim());
    const request=pl?'Proszę o informację o dostępności, warunkach i kosztach.':'Could you confirm availability, terms and fees?';
    body.textContent=[pl?'Dzień dobry,':'Hello,','',(pl?'Interesuje mnie ':'I am interested in ')+subject+'.',...lines,'', request,'',pl?'Pozdrawiam':'Kind regards'].join('\n');
    status.textContent='';
    link.href=to+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.textContent.replaceAll('\n','\r\n'));
  }
  document.querySelectorAll<HTMLAnchorElement>('[data-format]').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    topic.value=a.dataset.format!;update();topic.focus({preventScroll:true});
  }));
  root.addEventListener('input',update);
  root.addEventListener('change',update);
  root.querySelector('#copy-text')!.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(body.textContent!);
      status.textContent=pl?'Skopiowano treść wiadomości.':'Draft copied.';
    }catch{
      body.closest('details')!.open=true;
      const range=document.createRange();
      range.selectNodeContents(body);
      const selection=getSelection();
      selection?.removeAllRanges();selection?.addRange(range);
      status.textContent=pl?'Zaznaczono szkic. Skopiuj go ręcznie.':'Draft selected. Copy it manually.';
    }
  });
  root.hidden=false;
  update();
  window.addEventListener('pageshow',update);
}
initDraft();
