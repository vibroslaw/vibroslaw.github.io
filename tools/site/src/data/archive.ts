import catalogue from './archive.json';
import {tracks,people} from './music';
export type Plate=typeof catalogue[number];
export const plates=catalogue;
const paired=new Map<string,Plate>();
for(const row of plates){
  const url=new URL(row.source);
  if(url.origin!=='https://commons.wikimedia.org'||!url.pathname.startsWith('/wiki/File:')||
    (row.person&&!people.some(p=>p.key===row.person))||!row.credit||!row.tracks.length||
    !row.pl.alt||!row.en.alt||!row.pl.note||!row.en.note)throw Error('Invalid archive plate '+row.key);
  for(const id of row.tracks){
    if(paired.has(id)||!tracks.some(t=>t.id===id))throw Error('Invalid track association '+id);
    paired.set(id,row);
  }
}
for(const p of people)if(p.songs.some(id=>paired.get(id)?.person!==p.key))throw Error('Review photograph for '+p.key);
export const forTrack=(id:string)=>paired.get(id);
export const primary=(row:Plate)=>tracks.find(t=>t.id===row.tracks[0])!;
export const plateUrl=(key:string,mini=false)=>'/vh/'+(mini?'proof-':'archive-')+key+'.webp';
