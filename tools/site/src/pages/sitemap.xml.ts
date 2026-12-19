import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {room,planPath} from '../data/studio';
import {people,urls} from '../data/music';
import type {APIRoute} from 'astro';
export const GET:APIRoute = ({site}) => {
  const original=readFileSync(join(process.env.VH_INPUT!, 'sitemap.xml'), 'utf8');
  const extra=[...urls,...Object.values(room),...people.flatMap(p=>Object.values(planPath(p.key))),"/swiaty/","/worlds/","/edukacja/","/education/","/archiwum/","/archive/","/sluchowiska/","/audio-stories/"].map(url=>'  <url><loc>'+new URL(url,site).href+'</loc></url>').join('\n');
  return new Response(original.replace('</urlset>',extra+'\n</urlset>'),{headers:{'Content-Type':'application/xml'}});
};
