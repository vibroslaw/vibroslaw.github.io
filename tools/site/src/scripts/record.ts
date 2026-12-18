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
const quiz=document.querySelector<HTMLDetailsElement>('#quiz');
if(quiz) {
  const form=quiz.querySelector('form')!;
  const groups=Array.from(quiz.querySelectorAll('fieldset'));
  const score=quiz.querySelector<HTMLElement>('#score')!;
  const reward=quiz.querySelector<HTMLElement>('#reward')!;
  quiz.hidden=false;
  form.addEventListener('change',e=>{
    const field=(e.target as Element).closest('fieldset')!;
    field.querySelector<HTMLElement>('.why')!.hidden=true;
    score.textContent='';
    reward.hidden=true;
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    let total=0;
    for(const group of groups){
      const correct=group.dataset.key===group.querySelector<HTMLInputElement>(':checked')?.value;
      const why=group.querySelector<HTMLElement>('.why')!;
      why.hidden=false;
      why.querySelector('strong')!.textContent=correct?(pl?'Dobrze.':'Correct.'):(pl?'Spróbuj ponownie.':'Try again.');
      if(correct)total++;
    }
    reward.hidden=total!==groups.length;
    score.textContent=total+' / '+groups.length+' · '+(reward.hidden?
      (pl?'Przejrzyj wyjaśnienia i popraw odpowiedzi.':'Read the explanations and try again.'):
      (pl?'Karta jest gotowa do wydruku.':'Your card is ready to print.'));
    score.focus();
    if(!reward.hidden) score.scrollIntoView({block:'start'});
  });
  quiz.querySelector('[data-print]')!.addEventListener('click',()=>{
    if(reward.hidden)return;
    document.body.classList.add('print-card');
    window.print();
  });
  window.addEventListener('afterprint',()=>document.body.classList.remove('print-card'));
}
export {};
