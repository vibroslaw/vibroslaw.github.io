import { discs, contents, quod } from './music';
import { routes, type Lang } from './site';

const story = {
  niepodlegla: {
    name:'Niepodległa', photo:'resistance', picks:[3,10,17],
    pl:'Pęknięcie w kamieniu, światło pod powierzchnią. Cztery akty prowadzą od rozbiorów do pytania, co przekażemy następnym pokoleniom.',
    en:'Light breaks through a crack in stone. Four acts trace a path from the partitions of Poland to a question about what we pass on.'
  },
  'rap-ort-prawda-sumienia': {
    name:'Rap-Ort', photo:'witness', picks:[2,3,4],
    pl:'Witold Pilecki i Józef Cyrankiewicz. Posłuchaj dwóch portretów, a potem wróć do chwili, w której Pilecki decyduje się na misję.',
    en:'Witold Pilecki and Józef Cyrankiewicz. Listen to two portraits, then return to the moment Pilecki accepts his mission.'
  },
  sztab: {
    name:'SZTAB', photo:'portraits', picks:[2,3,4],
    pl:'Najpierw miejsce, potem człowiek. Zestaw „Wiznę 1939” z opowieścią o kapitanie Raginisie. Dalej ślad prowadzi do Jana Karskiego.',
    en:'Start with a place, then meet the person. Pair “Wizna 1939” with the story of Captain Raginis, then follow the trail to Jan Karski.'
  },
  'sztab-ii': {
    name:'SZTAB II', photo:'memory', picks:[1,2,3],
    pl:'Trzy pierwsze nagrania obejmują jedną noc i świt. Od ostatnich godzin pokoju przez Wieluń po obronę Westerplatte.',
    en:'The first three recordings span a night and the dawn that followed. Move from the last hours of peace to Wieluń and the defence of Westerplatte.'
  },
  unbroken: {
    name:'UNBROKEN', photo:'identity', picks:[1,2,13,14],
    pl:'Ten sam wrzesień wybrzmiewa po polsku i po angielsku. Zestaw oba otwarcia, a potem posłuchaj finału po czesku i węgiersku.',
    en:'The same September in Polish and English. Compare the two openings, then listen for Czech and Hungarian in the closing tracks.'
  }
};
export const guide = (key:string) => story[key as keyof typeof story];
export const collection = Object.keys(story).map(key=>{
  const album=discs.find(d=>d.key===key);
  if(!album) throw Error('Missing published album '+key);
  const item=guide(key);
  const songs=contents(album);
  if(item.picks.some(n=>!songs[n-1])) throw Error('Unknown track in '+key);
  return {...item,album,example:songs[item.picks[0]-1]};
});
export const [memory,report,staff,staff2,atlas]=collection;
export const closing=contents(memory.album).at(-1)!;
if(closing.id!=='trk-np-017')throw Error('Review lesson link');
export const newRelease='https://distrokid.com/hyperfollow/vibrosaw/quod-manet';
export const film='https://youtu.be/xmJfA3YDbCg';
export const spotify='https://open.spotify.com/artist/0df87MMIM1VOy2dR1DM2oF';
export const press=[
  ['Polish Club Ashfield','https://www.eventbrite.com.au/e/rap-ort-prawa-sumienia-audiovisual-historical-screening-tickets-1988604072312'],
  ['Clare Mulley','https://claremulley.com/2026/03/22/zo-inspires-an-animated-short/'],
  ['BroadwayWorld','https://www.broadwayworld.com/sarasota/article/Photos-Michael-Raver-Stars-in-REMEMBER-THIS-THE-LESSON-OF-JAN-KARSKI-at-Sarasota-Jewish-Theatre-20260205']
];
export function gallery(lang:Lang){
  const pl=lang==='pl';
  return [
    {title:'Rap-Ort',tag:pl?'Film i album':'Film and album',src:'witness',world:'raport',to:routes.raport[lang][1],
     text:pl?'Pilecki i Cyrankiewicz. Dwie drogi przez Auschwitz.':'Pilecki and Cyrankiewicz. Two paths through Auschwitz.'},
    {title:'Niepodległa',tag:pl?'Cztery akty':'Four acts',src:'resistance',world:'stone',to:memory.album.path[lang],
     text:pl?'Od „123” do „Polsko, trwaj”.':'From “123” to “Polsko, trwaj”.'},
    {title:'SZTAB',tag:pl?'Dwa albumy':'Two albums',src:'portraits',world:'sztab',to:routes.sztab[lang][1],
     text:pl?'Wrzesień 1939 i ludzie, których pamiętamy.':'September 1939 and the people we remember.'},
    {title:'UNBROKEN',tag:pl?'Cztery języki':'Four languages',src:'identity',world:'atlas',to:atlas.album.path[lang],
     text:pl?'Historie, które przekraczają granice.':'Stories that cross borders.'},
    {title:'Quod Manet',tag:pl?'Wydanie · 22.12.2026':'Release · 22 Dec 2026',src:'c-quod-manet',world:'home-light',to:quod[lang],
     text:pl?'Co po nas zostaje?':'What remains of us?'},
    {title:routes.between[lang][0],tag:pl?'Literatura':'Literature',src:'reading',world:'between',to:routes.between[lang][1],
     text:pl?'Jak brzmią dziś szkolne lektury?':'What do the classics sound like today?'}
  ];
}
