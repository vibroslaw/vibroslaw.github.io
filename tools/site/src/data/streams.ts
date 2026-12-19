import {z} from 'zod';
import type {Track} from './music';
import table from './youtube.json';
const clip=z.strictObject({
  id:z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  kind:z.enum(['album','single','video']),
  list:z.string().regex(/^OLAK5uy_[\w-]+$/).optional()
});
const catalog=z.record(z.string().regex(/^trk-[a-z0-9]+-\d{3}$/),clip).parse(table);
const checked=Object.values(catalog);
if(new Set(checked.map(c=>c.id)).size!==checked.length)throw Error('Duplicate YouTube association');
// Public distributor entries only. The two films still require a separate editorial review.
if(catalog['trk-np-017']?.id!=='S_bwv3_ed2U'||catalog['trk-np-010']?.id!=='PBuhaC-Uo8M'||
  ['trk-np-017','trk-np-010'].some(id=>catalog[id].kind!=='album'))throw Error('Wrong audio edition');
export function targets(record:Track,album=false){
  const row=catalog[record.id] as z.infer<typeof clip>|undefined;
  const spotify=album?record.album.listen:record.listen.url;
  const youtube=album?(row?.list?'https://www.youtube.com/playlist?list='+row.list:undefined):
    (row?'https://www.youtube.com/watch?v='+row.id:undefined);
  return {spotify,youtube,video:!album&&row?.kind==='video'};
}
export const channel='https://www.youtube.com/channel/UCorqyuBSKsTt8rqOGKw6Ifg?sub_confirmation=1';
export const artist='https://open.spotify.com/artist/0df87MMIM1VOy2dR1DM2oF';
