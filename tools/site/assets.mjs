// Only named, already reviewed inputs reach the static renderer.
import { mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';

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

// No private registry, lyrics, draft descriptions or media in this navigation index.
const clean = z.string().min(1).max(240).regex(/^[^<>\u0000-\u001f]+$/);
const track = z.object({title: clean, release: clean, terms: z.array(clean).nonempty(),
  listen: z.object({url: z.url().regex(/^https:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]{22}$/)})});
const rows = z.array(track).nonempty().parse(JSON.parse(await readFile(music, 'utf8')));
const index = rows.map(r => ({ title: r.title, album: r.release.replace('Pamięc ma imiona', 'Pamięć ma imiona'),
  terms: r.terms, url: r.listen.url }));
await writeFile(out + 'music.json', JSON.stringify(index));
