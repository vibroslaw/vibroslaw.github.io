export type Pair=Record<'pl'|'en',string>;
export type Entry={
  title:Pair;info:Pair;path:Pair;kind:'series'|'person'|'album'|'track'|'page';
  aliases:string[];related?:string[];cover?:string;explicit?:boolean
};
export type Verse={path:Pair;anchor:string;text:string};
export type Hit={entry:Entry;score:number;anchor?:string};
export function fold(s:string) {
  return s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/['’‘ʼ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
// One insertion, deletion, substitution or adjacent transposition. Numbers stay exact.
function typo(a:string,b:string) {
  if(a.length<5||b.length<5||!/^[a-z]+$/.test(a+b)||Math.abs(a.length-b.length)>1)return false;
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length));
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
export function match(rows:Entry[],raw:string,lang:keyof Pair,verses:Verse[]=[]):Hit[] {
  const q=fold(raw);
  if(!q)return [];
  const words=q.split(' ');
  const all=(s:string)=>words.every(w=>s.split(' ').some(t=>t===w||(w.length>=3&&!/\d/.test(w+t)&&t.startsWith(w))));
  const ranked:Hit[]=[];
  const maybe:Hit[]=[];
  for(const entry of rows){
    const name=fold(entry.title[lang]);
    const aliases=entry.aliases.map(fold);
    const direct=[name,...aliases];
    let score=name===q?100:aliases.includes(q)?95:0;
    if(!score && direct.some(s=>s.startsWith(q)&&all(s)))score=85;
    if(!score && direct.some(all))score=75;
    if(!score && entry.related && all([name,...aliases,...entry.related.map(fold)].join(' ')))score=60;
    if(score){ranked.push({entry,score});continue;}
    const verse=verses.find(v=>v.path[lang]===entry.path[lang]&&(' '+fold(v.text)+' ').includes(' '+q+' '));
    if(verse){ranked.push({entry,score:40,anchor:verse.anchor});continue;}
    if(entry.kind!=='track')continue;
    const tokens=name.split(' ');
    if(words.filter(w=>!tokens.includes(w)).length===1 &&
        words.every(w=>tokens.includes(w)||tokens.some(t=>typo(w,t))))maybe.push({entry,score:20});
  }
  return (ranked.length?ranked:maybe).sort((a,b)=>b.score-a.score);
}
