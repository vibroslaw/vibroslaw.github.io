import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { routes, languages, type Lang } from './site';
import paths from './slugs.json';
import editors from './people.json';
import mediaData from './media.json';
import type { Entry, Pair } from '../scripts/match';

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const line = z.string().trim().min(1).max(500).regex(/^[^<>\u0000-\u001f]+$/);
const strings = z.array(line);
const song = z.object({
  id: slug, title: line, artist: line, releaseId: slug, position: z.int().positive(),
  aliases: strings, act: z.int().min(1).max(4).optional(), advisory: z.literal('explicit').optional(),
  descriptionPl: line.optional(), durationMs: z.int().positive(),
  listen: z.object({url: z.url().regex(/^https:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]{22}$/)}),
  edition:z.object({id:slug,kind:z.enum(['album','single']),title:line,aliases:strings,
    date:z.iso.date(),count:z.int().positive(),albumId:z.string().regex(/^[a-zA-Z0-9]{22}$/),
    source:z.url().regex(/^https:\/\/distrokid\.com\/hyperfollow\/vibrosaw\//)})
});
const songs = z.array(song).nonempty().parse(JSON.parse(readFileSync(process.env.VH_CATALOG!, 'utf8')));
const slugs = z.record(slug, slug).parse(paths);
if (Object.keys(slugs).length !== songs.length || songs.some(s=>!slugs[s.id])) throw Error('Review stable paths');
export const people = z.array(z.object({
  key:slug, name:line, aliases:strings, songs:z.array(slug).nonempty(), pl:line, en:line,
  kind:z.enum(['subject','lesson']), cite:line, source:z.url().regex(/^https:\/\//)
})).parse(editors).map(p=>({...p,path:{pl:'/osoby/'+p.key+'/',en:'/people/'+p.key+'/'}}));
export type Person=typeof people[number];
for (const p of people) {
  if (new Set(p.songs).size !== p.songs.length || p.songs.some(id=>!songs.some(s=>s.id===id)))
    throw Error('Unresolved relationship for '+p.key);
}

// Public material only. One explicit opt-in per searchable verse.
import {edition} from './edition';
import {existsSync} from 'node:fs';
const media = z.record(slug,z.strictObject({
  lyrics:edition.optional(),
  film:z.strictObject({approved:z.literal(true),visibility:z.literal('public'),
    url:z.url().regex(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/)}).optional()
})).parse(mediaData);
for(const [id,m] of Object.entries(media)){
  if(!slugs[id]||(!m.lyrics&&!m.film))throw Error('Unknown or empty media record');
  if(m.film && ['trk-np-017','trk-np-010'].includes(id))throw Error('No public video for this recording');
  const audio=m.lyrics?.audio;
  if(audio && (audio.durationMs!==songs.find(s=>s.id===id)?.durationMs || !existsSync('public'+audio.src)))
    throw Error('Missing audio or wrong recording edition');
}
const albumPaths:Record<string,Pair>={
  niepodlegla:{pl:'/niepodlegla/pl/',en:'/niepodlegla/'},
  unbroken:{pl:'/unbroken/pl/',en:'/unbroken/'},
  'rap-ort-prawda-sumienia':{pl:'/albumy/rap-ort/',en:'/albums/rap-ort/'},
  sztab:{pl:'/albumy/sztab/',en:'/albums/sztab/'},
  'sztab-ii':{pl:'/albumy/sztab-ii/',en:'/albums/sztab-ii/'}
};
export const catalogue={pl:'/szukaj/',en:'/search/'};
export const albums=[...new Map(songs.map(s=>[s.releaseId,s.edition])).values()].map(r=>{
  const key=r.id.slice(4);
  const title=key==='niepodlegla'?'Niepodległa. Pamięć ma imiona':r.title;
  const path=r.kind==='album'?albumPaths[key]:undefined;
  if(r.kind==='album'&&!path)throw Error('Missing album path');
  const world=key==='unbroken'?'atlas':key.startsWith('sztab')?'sztab':key.startsWith('rap-ort')?'raport':key==='niepodlegla'?'stone':'veritas';
  return {...r,key,world,title,path,cover:'/vh/c-'+key+'.webp',thumb:'/vh/t-'+key+'.webp',listen:'https://open.spotify.com/album/'+r.albumId};
});
export type Album=typeof albums[number];
export const tracks=songs.map(s=>{
  const slug=slugs[s.id];
  const album=albums.find(a=>a.id===s.releaseId)!;
  const profiles=people.filter(p=>p.songs.includes(s.id));
  return {...s,album,profiles,media:media[s.id] as (typeof media)[string]|undefined,path:{pl:'/utwory/'+slug+'/',en:'/tracks/'+slug+'/'}};
});
export type Track=typeof tracks[number];
export const contents=(a:Album)=>tracks.filter(t=>t.album.id===a.id).sort((x,y)=>x.position-y.position);
for(const a of albums)if(contents(a).length!==a.count)throw Error('Placement mismatch');
export const discs=albums.filter((a):a is Album & {path:Pair}=>!!a.path);
export const pages=[
  {id:'az',path:catalogue},...discs.map(a=>({id:a.id,path:a.path})),
  ...tracks.map(t=>({id:t.id,path:t.path})),...people.map(p=>({id:p.key,path:p.path}))
];
export const quod={pl:'/quod-manet/pl/',en:'/quod-manet/'};
export const urls=[...pages.flatMap(p=>languages.map(lang=>p.path[lang])),...Object.values(quod)];
if(new Set(urls).size!==urls.length)throw Error('Duplicate URL');
const pair=(s:string)=>({pl:s,en:s});
export const finalEn='“Polsko, trwaj” closes the fourth act, “Generations”, and the album “Niepodległa. Pamięć ma imiona”. After “Przekazanie”, one question returns. What will the next generation do with the memories it inherits?';
export const index:Entry[]=[
  {kind:'page',title:{pl:routes.studio.pl[0],en:routes.studio.en[0]},path:{pl:routes.studio.pl[1],en:routes.studio.en[1]},
   aliases:['lekcje dla szkół','dla nauczycieli','pracownia','nauczyciel','szkoła','karty pracy','teacher','classroom','worksheets','school','lesson plans'],
   info:{pl:'Scenariusze i pokaz dla klasy',en:'Lesson plans and classroom slides'}},
  {kind:'page',title:{pl:routes.archive.pl[0],en:routes.archive.en[0]},path:{pl:routes.archive.pl[1],en:routes.archive.en[1]},
   aliases:['mapa','archiwum historyczne','fotografie','map','archives','photographs'],
   info:{pl:'Fotografie i mapa wydarzeń',en:'Photographs and event map'}},
  {kind:'page',title:{pl:'Światy albumów',en:'Album worlds'},
   aliases:['cinematic','swiaty albumow','worlds'],
   path:{pl:routes.cinema.pl[1],en:routes.cinema.en[1]},info:{pl:'Osiem światów',en:'Eight worlds'}},
  {kind:'page',title:pair('ASSYLUM'),aliases:['asylum'],path:{pl:'/swiaty/#assylum',en:'/worlds/#assylum'},
   info:{pl:'Światy albumów · Prolog',en:'Album worlds · Prologue'}},
  {kind:'page',title:{pl:'Między Wierszami',en:'Between the Lines'},aliases:['miedzy wierszami','between the lines'],
   path:{pl:'/swiaty/#miedzy-wierszami',en:'/worlds/#miedzy-wierszami'},info:{pl:'Światy albumów · Prolog',en:'Album worlds · Prologue'}},
  {kind:'page',title:{pl:'Edukacja · Ludzie i źródła',en:'Education · People and sources'},
   aliases:['bohaterowie','postacie','biografie','lekcje','karty','quiz','historia','lessons','people','cards','sources','biographies'],
   path:{pl:routes.education.pl[1],en:routes.education.en[1]},info:{pl:'Lekcje i karty',en:'Lessons and cards'}},

  {kind:'page',title:{pl:'Słuchowiska · Rap-Ort',en:'Audio stories · Rap-Ort'},
   path:{pl:routes.listening.pl[1],en:routes.listening.en[1]},aliases:['słuchowisko','słuchowiska','rozdziały','przewodnik po albumie','audio story','listening guide','chapters'],
   info:{pl:'Przewodnik · 15 rozdziałów',en:'Listening guide · 15 chapters'},cover:'rap-ort-prawda-sumienia'},
  {kind:'album',title:pair('Quod Manet'),aliases:[],path:quod,info:pair('VIBROSŁAW · 22.12.2026'),cover:'quod-manet'},
  {kind:'page',title:pair('Piotr Lichwała · Vibrosław'),aliases:['autor','o autorze','artist','author','bio','profil autorski'],path:{pl:routes.author.pl[1],en:routes.author.en[1]},info:{pl:'O autorze',en:'About the artist'}},
  {kind:'series',title:pair('SZTAB'),aliases:['sztab seria','ludzie i miejsca','people and places'],path:{pl:routes.sztab.pl[1],en:routes.sztab.en[1]},info:{pl:'Dwa albumy · 41 utworów',en:'Two albums · 41 tracks'},cover:'sztab'},
  {title:pair('Rap-Ort'),path:{pl:routes.raport.pl[1],en:routes.raport.en[1]},aliases:['rap ort','raport'],kind:'series',info:{pl:'Album, film i 15 rozdziałów',en:'Album, film and 15 chapters'},cover:'rap-ort-prawda-sumienia'},
  ...tracks.map((t):Entry=>({
    kind:'track',title:pair(t.title),path:t.path,aliases:t.aliases,
    info:t.album.kind==='single'?{pl:'Singiel · '+t.album.date.slice(0,4),en:'Single · '+t.album.date.slice(0,4)}:pair(t.album.title+' · '+pad(t.position)),
    related:[...t.profiles.flatMap(p=>[p.name,...p.aliases]),...t.album.aliases,t.album.title,t.artist,...(t.descriptionPl?[t.descriptionPl,finalEn]:[])],
    cover:t.album.key,explicit:!!t.advisory
  })),
  ...people.map((p):Entry=>({kind:'person',title:pair(p.name),aliases:p.aliases,path:p.path,info:{pl:'Historia i nagrania',en:'History and recordings'}})),
  ...discs.map((a):Entry=>({kind:'album',title:pair(a.title),aliases:a.aliases,path:a.path,cover:a.key,info:pair('VIBROSŁAW · '+a.date.slice(0,4))}))
];
export const lyricIndex=tracks.flatMap(t=>t.media?.lyrics?.sections.filter(v=>v.searchable)
  .map(v=>({path:t.path,anchor:v.anchor,text:v.lines.map(l=>l.text).join(' ')}))??[]);
export function pad(n:number){return String(n).padStart(2,'0')}
export function time(ms:number) {
  const sec=Math.round(ms/1000);
  return Math.floor(sec/60)+':'+pad(sec%60);
}
export const acts={pl:['Bez państwa','Odrodzenie','Los jednostki','Pokolenia'],en:['Without a state','Rebirth','Individual lives','Generations']};
export function actLabel(n:number,lang:Lang) {
  return (lang==='pl'?'Akt ':'Act ')+['I','II','III','IV'][n-1]+' · '+acts[lang][n-1];
}
