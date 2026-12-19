import rows from './chronicles.json';
import {type Person} from './music';
import {learning,dossier} from './learning';
import {type Lang} from './site';

const content:Record<string,(typeof rows)[keyof typeof rows]>=rows;
const seasons:Record<string,[string,string]>={spring:['wiosna','Spring'],autumn:['jesień','Autumn']};
export function moments(p:Person,lang:Lang){
  const {lesson}=dossier(p);
  const row=content[p.key];
  if(!row||row.events.length!==3||!row.task[lang]||!row.reading[lang]||!row.events[row.feature])
    throw Error('Check learning activity '+p.key);
  const references=[p,lesson,lesson.more];
  const events=row.events.map((e,i)=>{
    const ref=references[e.ref-1];
    if(!ref||!e[lang]||!/^\d{4}(-\d{2}){0,2}$/.test(e.date)||(i&&e.date<=row.events[i-1].date))
      throw Error('Invalid event or source '+p.key);
    const [year,m,d]=e.date.split('-');
    const label=e.season?seasons[e.season][lang==='pl'?0:1]+' '+year:
      m?new Date(Date.UTC(+year,+m-1,d?+d:1)).toLocaleDateString(lang==='pl'?'pl-PL':'en-GB',
        {year:'numeric',month:'long',day:d?'numeric':undefined,timeZone:'UTC'}):year;
    return {date:e.date,year,ref,label,text:e[lang]};
  });
  return {events,featured:events[row.feature],task:row.task[lang],reading:row.reading[lang]};
}
export function stations(lang:Lang){
  return learning.map(row=>({...row,stop:moments(row.person,lang).featured}))
    .sort((a,b)=>a.stop.date.localeCompare(b.stop.date)||a.lesson.no-b.lesson.no);
}
