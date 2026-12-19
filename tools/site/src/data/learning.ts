import {z} from 'zod';
import {people,tracks,type Person} from './music';
import {routes,type Lang} from './site';
import {pilot} from './lesson';
import data from './learning.json';
import qrData from './qr.json';

const text=z.string().trim().min(1).max(670).regex(/^[^<>\u0000-\u001f]+$/);
const slug=text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const link=z.url().regex(/^https:\/\//);
const question=z.tuple([text,z.tuple([text,text,text]),z.int().min(0).max(2),text]);
const translation=z.strictObject({title:text,bio:text,angle:text,prompt:text,questions:z.array(question)});
const study=z.strictObject({
  id:slug,card:slug,no:z.int().positive(),revision:z.int().positive(),date:z.iso.date(),period:text,
  photo:z.enum(['reading','resistance','memory','identity','witness','letter']),
  source:link,cite:text,more:z.strictObject({source:link,cite:text}).optional(),
  pl:translation,en:translation
});
const records=z.record(slug,study).parse(data);
const marks=z.record(slug,z.strictObject({url:link,rows:z.array(z.string().regex(/^[01]+$/)).nonempty()})).parse(qrData);
export const classroom={pl:routes.education.pl[1],en:routes.education.en[1]};
export const learning=people.map(person=>{
  const lesson=records[person.key];
  const qr=marks[person.key];
  if(!lesson||!qr||qr.url!==person.source||lesson.source===person.source||qr.rows.some(r=>r.length!==qr.rows.length))
    throw Error('Review profile, sources and QR '+person.key);
  const list=person.songs.map(id=>tracks.find(t=>t.id===id)!);
  if(person.key===pilot.person){
    if(lesson.card!==pilot.card||lesson.id!==pilot.id||!person.songs.includes(pilot.track))throw Error('Original card mismatch');
    for(const lang of ['pl','en'] as const)lesson[lang].questions=z.array(question).parse(pilot[lang].questions);
  }
  for(const lang of ['pl','en'] as const){
    const items=lesson[lang].questions;
    if(items.length!==3||items.some(([,choices,answer],i)=>new Set(choices).size!==3||answer!==lesson.pl.questions[i]?.[2]))
      throw Error('Check quiz keys for '+person.key);
  }
  const modules=qr.rows.map((row,y)=>Array.from(row.matchAll(/1+/g),m=>
    'M'+m.index+' '+y+'h'+m[0].length+'v1h-'+m[0].length+'z').join('')).join('');
  return {person,lesson,list,code:{modules,size:qr.rows.length}};
});
for(const key of ['card','no','id'] as const)
  if(new Set(learning.map(v=>v.lesson[key])).size!==learning.length)throw Error('Duplicate '+key);
if(Object.keys(records).length!==learning.length||tracks.some(t=>t.profiles.length>1))
  throw Error('Check relationship between lessons and recordings');
export function dossier(p:Person){return learning.find(row=>row.person.key===p.key)!}
export function notes(p:Person,lang:Lang){
  const {lesson}=dossier(p);
  const special=pilot.person===p.key?pilot[lang]:undefined;
  return {body:special?.evidence??lesson[lang].bio,thought:special?.thought??lesson[lang].angle,prompt:special?.prompt??lesson[lang].prompt};
}

// Other recordings linked to the same person keep a common set of sources and one card.
export const comparisons:Record<string,Record<Lang,string>>={
  'trk-sz-016':{
    pl:'„Ochotnik” kieruje uwagę na decyzję Pileckiego. Wróć do tytułu „Operacja Witold”. Który z tych tytułów skłania cię do pytania o osoby, które współpracowały z Pileckim?',
    en:'“Volunteer” draws attention to Pilecki’s decision. Look again at “Operacja Witold”. Which title makes you curious about the people who worked with him?'
  },
  'trk-sz-017':{
    pl:'Zapisz jedno zdanie, które zapamiętasz po odsłuchu. Jak sprawdzisz, czy pochodzi z raportu? Porównaj tytuł nagrania z „Operacją Witold”.',
    en:'Write down one line that stays with you. How would you check whether it came from a report? Compare the title of the recording with “Operacja Witold”.'
  },
  'trk-zo-001':{
    pl:'Wybierz jedną pauzę w nagraniu i porównaj ją z wersją z albumu SZTAB. Co zmienia się w twoim odbiorze słowa „cisza”?',
    en:'Choose a pause in this recording and compare it with the SZTAB album version. How does it change what you hear in the word “silence”?'
  },
  'trk-sz-010':{
    pl:'Kto może wypowiadać słowa „Nie klękam”? Wróć do opisu Dubinek i zapisz jedno pytanie, jakie mogłaby zadać osoba słuchająca z perspektywy rodziny cywilnej.',
    en:'Whose voice do you hear in the words “I will not kneel”? Return to the account of Dubinki and write one question a civilian family might ask.'
  },
  'trk-sz-012':{
    pl:'W tytule ktoś zwraca się do drugiej osoby. Jak zmieniłby się ten gest, gdyby w miejsce „Kitten” wstawić pełne nazwisko? Sprawdź w źródłach, pod jakimi nazwiskami występowała Skarbek.',
    en:'The title speaks directly to someone. How would it sound if “Kitten” were replaced by a full name? Check the sources for the names Skarbek used.'
  },
  'trk-un-006':{
    pl:'W tym tytule widzisz nazwisko Granville. Sprawdź, jakie wspólne fakty w obu źródłach łączą je z Krystyną Skarbek. Jak odnalazłbyś jej historię w katalogu?',
    en:'This title gives you the surname Granville. Which details in the two sources connect it to Krystyna Skarbek? How would you trace her story in a catalogue?'
  },
  'trk-ro-013':{
    pl:'Tytuł „Cena przetrwania” może budzić pytanie o motywy. Zapisz osobno to, co można wyczytać z grypsu, i to, co słychać w powojennym wystąpieniu. Które pytanie nadal pozostaje otwarte?',
    en:'“The price of survival” raises a question about motives. Write down separately what you can learn from a camp message and what you hear in the post-war speech. What question remains open?'
  }
};
