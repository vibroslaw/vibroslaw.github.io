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

const ico = await readFile(join(source, 'favicon.ico'));
const big = Array.from({length: ico.readUInt16LE(4)}, (_, n) => 6 + n * 16)
  .find(i => ico[i] === 0 && ico[i + 1] === 0);
if (!big) throw Error('No large crest');
const start = ico.readUInt32LE(big + 12);
await image('crest', ico.subarray(start, start + ico.readUInt32LE(big + 8)), 144, 96, 23000);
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
await copyFile('src/styles/cinematic.css', out + 'cinematic.css');
await copyFile('src/styles/print.css', out + 'print.css');

// Approved public release art only. Never request third-party assets during the build.
const rows=JSON.parse(await readFile(music,'utf8'));
for(const id of new Set(rows.map(s=>s.releaseId))){
  if(!/^rel-[a-z0-9-]+$/.test(id))throw Error('Bad artwork key');
  const key=id.slice(4);
  const file='covers/'+key+'.webp';
  await copyFile(file,out+'c-'+key+'.webp');
  await image('t-'+key,file,104,81,14000);
}
await image('studio',asset('heroes/music-hero.webp'),1400,77,235000);

// Keep the four fallback pages intact in the checkout, augment the rendered copies only.
for (const folder of ['', 'pl/', 'music/', 'music/pl/']) {
  const original = await readFile(join(source,folder,'index.html'),'utf8');
  const pl=folder.endsWith('pl/');
  const cta=pl?'<a class="vh-button secondary" href="/szukaj/">Szukaj utworu</a>':'<a class="vh-button secondary" href="/search/">Search music</a>';
  const page=original.replace(/(<div class="vh-actions">\s*<a class="vh-button"[^>]*>[^<]*<\/a>)/,'$1 '+cta);
  if(original===page) throw Error('Update directory link on '+folder);
  await mkdir(join('public',folder),{recursive:true});
  await writeFile(join('public',folder,'index.html'),page);
}
