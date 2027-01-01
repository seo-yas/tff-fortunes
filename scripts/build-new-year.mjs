// Assemble the New Year edition. As a command it builds the preview for Yas and Jess in _new-year/ (or, with a look, the readers' page to test).
// scripts/build.mjs adds the readers' page to the live site at /2027/, only when new-year/live.json says so.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const LOOKS = ['midnight', 'morning'];

export function buildNewYear(out, look = null) {
  rmSync(out, { recursive: true, force: true });
  cpSync('new-year', out, { recursive: true, filter: (p) => !p.endsWith('live.json') });
  cpSync('page/fonts', `${out}/fonts`, { recursive: true });
  cpSync('page/cards/back.webp', `${out}/cards/back.webp`);
  mkdirSync(`${out}/engine`, { recursive: true });
  cpSync('engine/fortune.mjs', `${out}/engine/fortune.js`);  // .js: some hosts serve .mjs with the wrong type
  mkdirSync(`${out}/img`, { recursive: true });
  cpSync('page/img/logo-ff-white.png', `${out}/img/logo.png`);
  if (!look) return;

  // The readers' page: one look, and nothing that speaks to Jess.
  if (!LOOKS.includes(look)) throw new Error(`look must be one of ${LOOKS.join(', ')}, not ${look}`);
  const html = readFileSync(`${out}/index.html`, 'utf8')
    .replace(/[ \t]*<!-- preview -->[\s\S]*?<!-- \/preview -->\n?/g, '')
    .replace('data-look="midnight"', `data-look="${look}"`);
  if (/Jess|draft|#words|data-set-look/i.test(html) || !html.includes(`data-look="${look}"`)) throw new Error('the readers\' page still holds preview parts');
  writeFileSync(`${out}/index.html`, html);
  const { year, seasons, foods, birthdays } = JSON.parse(readFileSync(`${out}/words.json`, 'utf8')); // only what guests read, no notes
  writeFileSync(`${out}/words.json`, JSON.stringify({ year, seasons, foods, birthdays }));
}

// What the live site asks for. It refuses to go live without a picked look or while the words are still drafts.
export function liveLook() {
  const { live, look } = JSON.parse(readFileSync('new-year/live.json', 'utf8'));
  if (live !== true) return null;
  if (!LOOKS.includes(look)) throw new Error('new-year/live.json: pick a look before going live');
  if (JSON.parse(readFileSync('new-year/words.json', 'utf8')).draft !== false) throw new Error('new-year/words.json: still marked as drafts, Jess has not said yes');
  return look;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [out = '_new-year', look] = process.argv.slice(2);
  buildNewYear(out, look);
  console.log(`built ${out}${look ? ` for readers, ${look}` : ''}`);
}
