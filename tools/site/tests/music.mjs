import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {match} from '../src/scripts/match.ts';
const load=name=>JSON.parse(readFileSync(join(process.argv[2],name),'utf8'));
const {rows}=load('vh/music.json');
const verses=load('vh/lyrics.json');
const tracks=rows.filter(r=>r.kind==='track');
assert.equal(tracks.length,112);
assert.equal(verses.length,0);
for(const lang of ['pl','en']){
  const result=q=>match(rows,q,lang).map(h=>h.entry);
  const paths=q=>result(q).map(r=>r.path[lang]);
  for(const t of tracks)assert.equal(result(t.title[lang])[0],t);
  const titles=q=>result(q).filter(r=>r.kind==='track').map(r=>r.title[lang]);
  for(const q of ['polsko trwaj','POLSKO, TRWAJ','polsko trwja'])assert.equal(titles(q)[0],'Polsko, trwaj');
  assert.deepEqual(titles('303'),['303','Trzysta Trzy (Witold Urbanowicz)']);
  assert.deepEqual(titles('trzysta trzy'),titles('303').reverse());
  assert.equal(titles('polaci a cesi')[0],'Poláci a Češi');
  assert.equal(titles('ket jo barat')[0],'Lengyel Magyar két jó barát');
  assert.equal(titles('zo').length,2);
  assert.equal(titles('Pilecki').length,3);
  assert.equal(result('Pilecki').filter(r=>r.kind==='person').length,1);
  assert.equal(titles('62933')[0],'Cień pod Numerem 62933');
  assert.ok(!titles('4859').some(t=>t.includes('62933')));
  assert.ok(paths('62933').some(p=>p.endsWith('/jozef-cyrankiewicz/')));
  assert.equal(paths('nauczyciel')[0],lang==='pl'?'/pracownia/':'/classroom/');
  assert.equal(paths('classroom')[0],lang==='pl'?'/pracownia/':'/classroom/');
  assert.equal(paths('mapa')[0],lang==='pl'?'/archiwum/':'/archive/');
  assert.equal(paths('ASSYLUM')[0],(lang==='pl'?'/swiaty/':'/worlds/')+'#assylum');
  assert.equal(paths('miedzy wierszami')[0],(lang==='pl'?'/swiaty/':'/worlds/')+'#miedzy-wierszami');
  assert.ok(paths('bohaterowie').includes(lang==='pl'?'/edukacja/':'/education/'));
  assert.ok(paths('4859')[0].endsWith('/witold-pilecki/'));
  for(const q of ['62934','4858','raport trwa','000xyzxyz000'])assert.deepEqual(result(q),[]);
  for(const q of ['rap-ort','rap ort'])assert.equal(result(q)[0].kind,'series');
  assert.ok(paths('raport').length>1);
  assert.equal(titles('operacja witold')[0],'Operacja Witold');
  const sample=[{path:tracks[1].path,anchor:'zwrotka-2',text:'próba techniczna dopasowania'}];
  assert.equal(match(rows,'proba techniczna',lang,sample)[0].anchor,'zwrotka-2');
  assert.deepEqual(match(rows,'proba techniczna',lang),[]);
}
console.log('112 exact titles in two languages, aliases, order, numeric IDs, omissions and lyric fixture OK');

import {edition} from '../src/data/edition.ts';
const lines=[{text:'a',startMs:0},{text:'b',startMs:500}];
const section={anchor:'verse-1',label:{pl:'I',en:'I'},searchable:false,lines,endMs:1000};
const data={approved:true,language:'pl',version:'v1',audio:{sync:true,durationMs:1000,src:'/vh/audio/recording.mp3'},sections:[section]};
assert.equal(edition.parse(data).sections.length,1);
assert.ok(edition.safeParse({...data,audio:undefined,sections:[{...section,endMs:undefined,lines:[{text:'a'}]}]}).success);
for(const bad of [
  {...data,approved:false},{...data,sections:[section,section]},
  {...data,audio:undefined},{...data,audio:{...data.audio,src:'https://example.org/a.mp3'}},
  ...[{endMs:1001},{anchor:'lyrics'},{lines:[...lines,{text:'missing'}]},
    {lines:[{...lines[0],endMs:700},lines[1]]},{lines:[lines[1],lines[0]]},
    {lines:[{text:'<b>',startMs:0}]},{lines:[lines[0],lines[0]]}].map(x=>({...data,sections:[{...section,...x}]}))
])assert.equal(edition.safeParse(bad).success,false);
for(const [q,url,lang] of [['sluchowisko','/sluchowiska/','pl'],['listening guide','/audio-stories/','en']])
  assert.equal(match(rows,q,lang)[0].entry.path[lang],url);
console.log('Text, audio edition, timing and chapter index tests passed');
