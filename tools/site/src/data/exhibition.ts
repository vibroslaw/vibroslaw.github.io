import places from './places.json';
import portraits from './portraits.json';
import {forTrack,plateUrl} from './archive';
import {learning} from './learning';
import {moments} from './chronicles';
import {routes,type Lang} from './site';

export const gallery={pl:routes.archive.pl[1],en:routes.archive.en[1]};
export const geo=places;
export type Place=keyof typeof geo;
type Script=typeof portraits[keyof typeof portraits];
const stories:Record<string,Script>=portraits;
const subject:Record<string,[string,string]>={
 'elzbieta-zawacka-1':['Cel misji','Mission destination'],
 'wladyslaw-anders-2':['Kraj docelowy','Destination country'],
 'witold-urbanowicz-1':['Baza Dywizjonu 303','No. 303 Squadron base'],
 'witold-urbanowicz-2':['Baza Dywizjonu 303','No. 303 Squadron base'],
 'ignacy-jan-paderewski-2':['Siedziba komitetu','Committee headquarters'],
 'jozef-cyrankiewicz-3':['Miejsce protestów','Site of the protests'],
 'witold-pilecki-2':['Miejsce pobytu autora','Author’s location'],
 'zygmunt-szendzielarz-2':['Początek szlaków','Starting point of the routes']
};
export function screenings(lang:Lang){
 return learning.map(({person,lesson,list})=>{
   const row=stories[person.key],doc=forTrack(list[0].id)!;
   if(!row||row.pin.length!==3||row[lang].length!==3||!row.after[lang]||!row.pin.some(pin=>pin!=='-'))throw Error('Review portrait '+person.key);
   const events=moments(person,lang).events.map((e,i)=>{
     const pin=row.pin[i],site=pin==='-'?null:geo[pin as Place];
     if(pin!=='-'&&!site)throw Error('Unknown map location '+pin);
     const role=subject[person.key+'-'+(i+1)]?.[lang==='pl'?0:1]??
      (site?.area?(lang==='pl'?'Region':'Region'):(lang==='pl'?'Miejsce':'Place'));
     return {...e,pin,site,role,headline:row[lang][i],id:'map-'+doc.key+'-'+(i+1),
       chapter:i+1,story:person.path[lang]+'#story-'+(i+1),lesson:list[0].path[lang]+'#event-'+(i+1)};
   });
   return {person,lesson,list,doc,proof:plateUrl(doc.key,true),events,after:row.after[lang],first:events.find(v=>v.site)!};
 });
}
export function entries(lang:Lang){
 return screenings(lang).flatMap(({person,events,doc,proof,list})=>events.filter(e=>e.site).map(e=>({
   id:e.id,person:person.name,plate:doc.key,proof,pin:e.pin,year:e.year,when:e.label,date:e.date,
   heading:e.headline,text:e.text,role:e.role,city:e.site![lang],source:e.ref.source,cite:e.ref.cite,story:e.story,
   lesson:e.lesson,track:list[0].path[lang],song:list[0].title
 }))).sort((a,b)=>a.date.localeCompare(b.date));
}
