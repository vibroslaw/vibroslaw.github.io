// Only named, already reviewed inputs reach the static renderer.
import { mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';


const source = process.env.VH_INPUT;
const music = process.env.VH_CATALOG;
if (!source || !music) throw Error('Run the isolated build from tools/build-site.py.');
const out = 'public/vh/';
await mkdir(out, { recursive: true });
const asset = p => join(source, 'public/assets', p);
const image = async (name, input, width, quality, limit) => {
  const size = await sharp(input).resize({ width, withoutEnlargement: true })
    .webp({ quality, effort: 5 }).toFile(out + name + '.webp');
  if (size.size > limit || size.width !== width) throw Error('Image budget or sizing error for ' + name);
};
const hero = asset('heroes/contact-hero.webp');
await image('letter-s', hero, 800, 82, 95000);
await image('letter', hero, 1600, 91, 220000);
await image('projection', asset('heroes/for-institutions-hero.webp'), 768, 80, 100000);
await image('meeting', asset('events/rap-ort/shared/experience/sydney-event-lobby.webp'), 768, 79, 100000);
await image('press', asset('heroes/press-recognition-hero.webp'), 768, 80, 100000);

// Responsive export of the approved crest. Its transparent edge is resolved
// before it reaches the browser. Do not recolour or use the former icon.
const emblem = 'covers/vh-emblem.webp';
const details = await sharp(emblem).metadata();
if (details.width !== 192 || details.height !== 192 || !details.hasAlpha)
  throw Error('Missing transparent VH crest');
await copyFile(emblem, out + 'crest-vh.webp');
const pen = await readFile(asset('reports/author-signature-gold.svg'), 'utf8');
const mark = pen.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)"/);
if (!mark) throw Error('Signature missing');
await image('signature', Buffer.from(mark[1], 'base64'), 560, 83, 33000);
for (const [from, name, variant, subsets] of [
  ['@fontsource-variable', 'ibm-plex-sans', 'wght', ['latin','latin-ext']],
  ['@fontsource', 'eb-garamond', '400', ['latin','latin-ext']],
  ['@fontsource', 'cinzel', '400', ['latin']]
]) {
  const directory = 'node_modules/' + from + '/' + name;
  await copyFile(directory + '/LICENSE', out + name + '-OFL.txt');
  for (const set of subsets) {
    await copyFile(directory + '/files/' + [name, set, variant, 'normal.woff2'].join('-'),
      out + name + '-' + set + '.woff2');
  }
}
// Small, reviewed Extended-A slices. Keep the original sets for less common letters.
for (const family of ['ibm-plex-sans','eb-garamond'])
  await copyFile('fonts/'+family+'-a.woff2',out+family+'-a.woff2');
await writeFile(out+'cinematic.css',(await Promise.all(['cinematic','transitions'].map(s=>readFile('src/styles/'+s+'.css','utf8')))).join('\n'));
await copyFile('src/styles/print.css', out + 'print.css');

// Approved public release art only. Never request third-party assets during the build.
const rows=JSON.parse(await readFile(music,'utf8'));
for(const id of new Set([...rows.map(s=>s.releaseId),'rel-quod-manet'])){
  if(!/^rel-[a-z0-9-]+$/.test(id))throw Error('Bad artwork key');
  const key=id.slice(4);
  const file='covers/'+key+'.webp';
  await copyFile(file,out+'c-'+key+'.webp');
  await image('t-'+key,file,104,81,14000);
  await image('lite-'+key,file,400,79,90000);
  if(['sztab','sztab-ii','rap-ort-prawda-sumienia','niepodlegla','quod-manet','unbroken'].includes(key)){
    await image('shelf-'+key,file,320,80,56000);
  }
}
await image('studio-s',asset('heroes/music-hero.webp'),700,72,95000);
await image('studio',asset('heroes/music-hero.webp'),1400,77,235000);

// Existing archive photographs. Small screens have a lighter doorway image.
const scenic = (key, input, width=1100) => image(key,asset('heroes/'+input+'-hero.webp'),width,81,292000);
await scenic('portal','veritas-humanum',1760);
await scenic('portal-s','veritas-humanum',960);
await scenic('theatre','for-institutions',1480);
await scenic('witness','prawda-sumienia');
await scenic('portraits','sztab');
await scenic('reading','between-the-lines');
for(const name of ['memory','identity','resistance','personal-cinematic'])
  await image(name,asset('music/playlists/'+name+'-window.webp'),860,80,180000);

// Tiles are displayed at card size. Large plates remain available in the full views.
for (const name of ['identity','memory','resistance','letter','c-quod-manet','portraits','reading','witness']) {
  const input=name==='c-quod-manet'?'covers/quod-manet.webp':out+name+'.webp';
  await image('tile-'+name,input,560,78,75000);
}

// Print backgrounds load only once a participant selects an event.
for(const [key,file] of Object.entries({
 cinema:'participation-record-bg-01-archival-cinema-a4',
 museum:'participation-record-bg-02-museum-line-a4',
 ceremonial:'participation-record-bg-03-ceremonial-frame-a4',
 paper:'witness-report-bg-01-archival-paper-a4'
})){
 await image('paper-'+key,asset('reports/'+file+'.jpg'),key==='paper'?1400:1900,key==='ceremonial'?77:83,220000);
}

// Symbolic scenery from the artist's existing, published visuals, independent of citations.
const reportRoom='rap-ort/prawda-sumienia/report-room/rr-';
const scenery=[
 ['niepodlegla',reportRoom+'track-02-lacrimosa-poloniae.webp',1080],
 ['rap-ort-prawda-sumienia',reportRoom+'track-06-army-beneath-the-stripes.webp',1040],
 ['sztab','heroes/sztab-hero.webp',1760],
 ['sztab-ii','music/playlists/memory-window.webp',1300],
 ['unbroken',reportRoom+'track-11-after-the-wire.webp',1040],
 ['quod-manet',reportRoom+'track-16-everyone-has-a-report.webp',1040],
 ['miedzy-wierszami','heroes/between-the-lines-hero.webp',1664],
 ['assylum','music/playlists/identity-window.webp',1200]
];
for(const [key,file,width] of scenery){
  await image('film-'+key,asset(file),width,80,330000);
  await image('frame-'+key,asset(file),544,72,100000);
  // Small strip images only. Richer artwork is requested on demand.
  const cut=await sharp(asset(file)).resize(168,110,{fit:'cover',position:key==='sztab'||key==='miedzy-wierszami'?'east':'centre'}).webp({quality:73}).toBuffer();
  if(cut.length>9500)throw Error('Strip image exceeds budget');
  await writeFile(out+'sw-'+key+'.webp',cut);
  if(['miedzy-wierszami','assylum'].includes(key)){
    await image('mini-'+key,asset(file),136,75,19000);
  }
}
// The moving image code has no dependencies at runtime and is never requested by Lite.
const ts=(await import('typescript')).default;
const motion=await readFile('src/scripts/projector.ts','utf8');
const result=ts.transpileModule(motion,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,removeComments:true}});
await writeFile(out+'projector.js',result.outputText);

// Documentary images stay separate from the decorative music scenery.
// Preserve the entire frame and the aspect ratio, including the pass and its handwriting.
const plates=JSON.parse(await readFile('src/data/archive.json','utf8'));
const seen=new Set();
for (const p of plates){
  if(!/^[a-z0-9-]+$/.test(p.key)||seen.has(p.key))throw Error('Invalid archive key');
  seen.add(p.key);
  const file='covers/archive/'+p.key+'.webp',meta=await sharp(file).metadata();
  if(meta.width!==p.width||meta.height!==p.height||meta.format!=='webp')throw Error('Check archive master '+file);
  await copyFile(file,out+'archive-'+p.key+'.webp');
  await sharp(file).resize(272,280,{fit:'inside',withoutEnlargement:true})
    .webp({quality:78,effort:4}).toFile(out+'proof-'+p.key+'.webp');
}
// The existing artwork uses a separate prologue. Album track 1 corresponds to plate 02.
const films=['lacrimosa-poloniae','the-man-before-auschwitz','the-other-road','the-volunteer',
  'army-beneath-the-stripes','behind-the-same-wire','number-62933','report-from-hell','the-escape','after-the-wire',
  'the-new-poland','the-trial-of-conscience','the-pragmatist','after-the-report','everyone-has-a-report'];
for(const [index,slug] of films.entries()){
  const input=asset(reportRoom+'track-'+String(index+2).padStart(2,'0')+'-'+slug+'.webp');
  const name='story-'+String(index+1).padStart(2,'0');
  await image(name,input,992,74,232000);
  await image(name+'-s',input,520,69,79000);
}
