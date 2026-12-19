import {screenings,eventKey,type Edition} from '../data/screenings';
type Data={report:boolean;style:string;name:string;reflection:string;prompt:string;date:string;place:string;number:string;title:string;city:string};
const pl=document.documentElement.lang==='pl';
const t=(a:string,b:string)=>pl?a:b;
const $=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
const field=(name:string)=>$<HTMLInputElement>('[name="'+name+'"]');
const form=$('#atelier');
const canvas=$<HTMLCanvasElement>('#proof');
const picker=$<HTMLSelectElement>('#edition-picker');
const report=form.dataset.kind==='report';
const note=$('#doc-status');
const reflection=field('reflection');
const named=field('participantName');
const venue=field('place');
const when=field('eventDate');
const caption=$('#event-note');
let edition:Edition|null=null;
let serial='',revision=0,working=false,stamp='';
const number=()=>Math.floor(100000+Math.random()*900000).toString();
const styles=new Map<string,HTMLImageElement>();
async function art(style:string){
  let img=styles.get(style);
  if(!img){img=new Image();img.src='/vh/paper-'+style+'.webp';styles.set(style,img)}
  try{await img.decode();return img}catch{styles.delete(style);return null}
}
function collect(unsigned=false):Data{
  const event=edition?screenings[edition]:null;
  const day=event?event.day:when.value;
  const manual=day?new Intl.DateTimeFormat(pl?'pl-PL':'en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z')):'';
  return {report,title:$('h1').textContent!.trim(),city:event?.short??'',
    name:unsigned?'':named.value.trim(),reflection:reflection?.value.trim()??'',prompt:field('quote')?.value??'',
    style:report?'paper':$<HTMLInputElement>('[name=recordVariant]:checked').value,
    date:event?(pl?event.pl:event.en):manual,place:event?(pl?event.place.pl:event.place.en):venue.value.trim(),
    number:unsigned?'':serial};
}
async function compose(d:Data,full:boolean){
  const [photo]=await Promise.all([art(d.style),document.fonts.load('400 32px EB','Wyjątkowość źródeł'),document.fonts.load('500 22px Plex','Żółć WB'),document.fonts.load('400 40px Cinzel')]);
  const paper=document.createElement('canvas');
  const w=report?1240:1754,h=report?1754:1240;
  const scale=full?2:1;
  paper.width=w*scale;paper.height=h*scale;
  const ctx=paper.getContext('2d')!;
  ctx.scale(scale,scale);
  const gold=report?'#80511c':'#e4c38a',ink=report?'#2d251b':'#fcf1d8';
  ctx.fillStyle=report?'#f8eedc':'#161412';ctx.fillRect(0,0,w,h);
  if(photo)ctx.drawImage(photo,0,0,w,h);
  ctx.textAlign='center';
  const face=(px:number,font:string)=>{ctx.font='400 '+px+'px '+font};
  const text=(s:string,y:number,size:number,color=ink,font='EB',max=w-270)=>{
    face(size,font);ctx.fillStyle=color;ctx.fillText(s,w/2,y,max);
  };
  function bar(y:number,width:number){
    ctx.fillStyle=gold;ctx.fillRect((w-width)/2,y,width,1.4);
    ctx.save();ctx.translate(w/2,y);ctx.rotate(Math.PI/4);ctx.fillRect(-6,-6,12,12);ctx.restore();
  }
  // Fit full Unicode strings including words without spaces. Never clip the last line.
  function paragraph(raw:string,center:number,width:number,height:number,size:number,color=ink){
    if(!raw)return;
    const str=raw.replace(/\s+/gu,' ').trim();
    for(let n=size;n>=20;n-=1){
      face(n,'EB');
      const lines:string[]=[];let line='';
      for(const word of str.split(' ')){
        const next=line?line+' '+word:word;
        if(ctx.measureText(next).width<=width){line=next;continue}
        if(line)lines.push(line);
        line='';
        for(const ch of word){
          if(ctx.measureText(line+ch).width>width){lines.push(line);line=''}
          line+=ch;
        }
      }
      if(line)lines.push(line);
      if(lines.length*n*1.26>height)continue;
      lines.forEach((l,i)=>text(l,center+n*.29+(i-(lines.length-1)/2)*n*1.26,n,color,'EB',width));
      return;
    }
    throw Error('Text does not fit');
  }
  if(d.report){
    text('V E R I T A S    H U M A N U M',162,23,gold,'Cinzel');
    bar(209,248);
    text(d.title,355,98);
    text('RAP-ORT  /  PRAWDA SUMIENIA',421,24,gold,'Plex');
    paragraph(d.prompt,554,940,112,42,gold);
    paragraph(d.reflection,879,915,472,53);
    if(d.name)paragraph(d.name,1208,880,115,43);
    bar(1300,315);
    text(d.date,1378,39);
    paragraph(d.place,1450,880,102,32);
    text(d.number||t('KOPIA BEZ PODPISU','UNSIGNED COPY'),1584,20,gold,'Plex');
  }else{
    text('V E R I T A S    H U M A N U M',221,26,gold,'Cinzel');
    text(d.title,380,110);
    bar(435,415);
    if(d.name)paragraph(d.name,547,1210,147,74);
    text(t('Pamiątka z projekcji','A memento of the screening'),d.name?673:587,40,gold);
    text('Rap-Ort. Prawda Sumienia',d.name?746:670,61);
    paragraph(d.place,834,1180,107,39);
    text(d.date,943,43,gold);
    text(d.number,1040,22,gold,'Plex');
  }
  return paper;
}
async function preview(){
  const n=++revision;note.textContent='';
  if(report)$('#count').textContent=reflection.value.length+' / 280';
  if(!picker.value)return;
  try{
    const data=collect();
    const paper=await compose(data,false);
    if(n!==revision)return;
    canvas.width=paper.width;canvas.height=paper.height;
    canvas.getContext('2d')!.drawImage(paper,0,0);
    canvas.hidden=false;$('#empty-frame').hidden=true;
    $('.doc-foot').hidden=false;$('#doc-number').textContent=serial;
  }catch{if(n===revision)note.textContent=t('Podgląd niedostępny. Sprawdź długość wpisu.','Preview unavailable. Check the length of the text.')}
}
let pdfScript:Promise<void>|undefined;
type PdfLib={PDFDocument:{create():Promise<{
  embedJpg(b:Uint8Array):Promise<unknown>;addPage(size:number[]):{drawImage(img:unknown,opts:object):void};save():Promise<Uint8Array>;
}>}};
async function pdfData(jpg:Blob){
  const api=()=> (window as unknown as {PDFLib?:PdfLib}).PDFLib;
  if(!api()){
    pdfScript??=new Promise<void>((ok,fail)=>{
      const tag=document.createElement('script');
      tag.src='/public/assets/vendor/pdf-lib.min.js';
      tag.onload=()=>ok();tag.onerror=()=>{tag.remove();fail(Error('PDF'))};
      document.head.append(tag);
    });
    try{await pdfScript;if(!api())throw Error('PDF')}catch(e){pdfScript=undefined;throw e}
  }
  const pdf=await api()!.PDFDocument.create();
  const image=await pdf.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
  const [width,height]=report?[595.28,841.89]:[841.89,595.28];
  pdf.addPage([width,height]).drawImage(image,{x:0,y:0,width,height});
  return new Blob([new Uint8Array(await pdf.save())],{type:'application/pdf'});
}
function save(blob:Blob,name:string){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000);
}
async function output(kind:'jpg'|'pdf'|'print'){
  if(working||!picker.value)return;
  const unsigned=kind==='jpg'&&report;
  const d=collect(unsigned);
  if(!d.date||!d.place){note.textContent=t('Uzupełnij datę i miejsce.','Enter the date and venue.');(!d.place?venue:when).focus();return}
  if(report&&!d.reflection){note.textContent=t('Napisz krótką refleksję.','Write a short reflection.');reflection.focus();return}
  if(unsigned&&named.value.trim()&&d.reflection.toLowerCase().replace(/\s+/g,' ').includes(named.value.trim().toLowerCase().replace(/\s+/g,' '))){
    note.textContent=t('Usuń wpisane nazwisko z treści refleksji przed eksportem JPG.','Remove the name from your reflection before saving the JPG.');reflection.focus();return;
  }
  const v=revision;
  const event=edition?screenings[edition]:null;
  const tag=report?t('Raport-Swiadka','Witness-Report'):t('Zapis-Uczestnictwa','Record-of-Participation');
  const filename=unsigned?'wr-'+(event?.archive??'manual')+'-anon':('Rap-Ort-'+tag+'-'+(event?.stamp??'manual')+'-'+stamp);
  working=true;
  const buttons=form.querySelectorAll<HTMLButtonElement>('.doc-actions button');
  buttons.forEach(b=>b.disabled=true);
  note.textContent=t('Przygotowuję dokument…','Preparing document…');
  try{
    const sheet=await compose(d,true);
    if(v!==revision)return;
    if(kind==='print'){
      canvas.width=sheet.width;canvas.height=sheet.height;canvas.getContext('2d')!.drawImage(sheet,0,0);
      window.print();
    }else{
      const jpg=await new Promise<Blob>((ok,no)=>sheet.toBlob(b=>b?ok(b):no(Error('JPEG')),'image/jpeg',.93));
      const out=kind==='pdf'?await pdfData(jpg):jpg;
      if(v!==revision)return;
      save(out,filename+'.'+kind);
    }
    note.textContent=kind==='print'?'':t('Przygotowano plik.','File prepared.');
  }catch{note.textContent=t('Spróbuj ponownie lub użyj druku A4.','Try again or use A4 printing.')}
  finally{working=false;buttons.forEach(b=>b.disabled=false)}
}
const fragment=()=>['#generator','#memory-pack','#archive-gallery'].includes(location.hash)?location.hash:'';
function links(){
  const query=edition?'?event='+edition:'';
  for(const a of document.querySelectorAll<HTMLAnchorElement>('.langs a,[data-peer]')){
    a.setAttribute('href',a.getAttribute('href')!.split(/[?#]/)[0]+query+(a.hasAttribute('data-peer')?'':fragment()));
  }
}
function renew(){
  stamp=number();
  serial='VH-'+(report?'WR':'REC')+'-'+(edition?screenings[edition].code:'OPEN')+'-'+stamp;
  void preview();
}
function clean(){
  named.value=venue.value=when.value='';
  if(report){reflection.value='';field('quote').value=$<HTMLOptionElement>('[name=quote] option').value}
  else field('recordVariant').checked=true;
  if(canvas.width)canvas.getContext('2d')!.clearRect(0,0,canvas.width,canvas.height);
}
function update(changed=false){
  clean();
  const value=picker.value;
  edition=value==='syd2026'||value==='oswiecim20260525'?value:null;
  const e=edition?screenings[edition]:null;
  const choose=t('Wybierz pokaz z listy.','Select a screening from the list.');
  caption.textContent=e?e.place[pl?'pl':'en']+' · '+e[pl?'pl':'en']:value?'':choose;
  if(changed){
    try{history.replaceState(null,'',location.pathname+(edition?'?event='+edition:'')+fragment())}catch{/* file preview */}
  }
  $('#writing').hidden=!value;$('#manual').hidden=value!=='custom';
  $('#empty-frame').hidden=!!value;canvas.hidden=!value;$('.doc-foot').hidden=!value;
  const portal=$<HTMLAnchorElement>('[data-event-home]');
  portal.hidden=!e;
  if(e){
    portal.href=(pl?'/rap-ort/wydarzenia/':'/rap-ort/events/')+e.route+'/';
    portal.querySelector('span')!.textContent=e.short+' · '+e[pl?'pl':'en'];
  }
  links();renew();
}
function start(){
  const p=new URLSearchParams(location.search);
  const selected=eventKey(p);
  picker.value=selected??'';
  picker.disabled=false;update();
  if(!selected&&p.has('event'))caption.textContent=t('Nie rozpoznano wydarzenia. Wybierz pokaz z listy.','Screening not recognised. Choose one below.');
  if(fragment())requestAnimationFrame(()=>document.getElementById(fragment().slice(1))?.scrollIntoView());
}
picker.addEventListener('change',()=>update(true));
$('#writing').addEventListener('input',()=>void preview());
$('#renew').addEventListener('click',renew);
$('#reset-doc').addEventListener('click',()=>{clean();renew();named.focus()});
$('#pdf').addEventListener('click',()=>void output('pdf'));
$('#jpg').addEventListener('click',()=>void output('jpg'));
$('#print-doc').addEventListener('click',()=>void output('print'));
window.addEventListener('hashchange',links);
window.addEventListener('pagehide',()=>{revision++;clean()});
window.addEventListener('pageshow',e=>{if(e.persisted)start()});
const orientation=document.createElement('style');
orientation.media='print';orientation.textContent='@page{size:A4 '+(report?'portrait':'landscape')+';margin:0}';
document.head.append(orientation);
start();
