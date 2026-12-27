// Assemble the New Year preview in _new-year/. Separate from scripts/build.mjs on purpose: the live site never includes it.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const out = '_new-year';
rmSync(out, { recursive: true, force: true });
cpSync('new-year', out, { recursive: true });
cpSync('page/fonts', `${out}/fonts`, { recursive: true });
cpSync('page/cards/back.webp', `${out}/cards/back.webp`);
mkdirSync(`${out}/engine`, { recursive: true });
cpSync('engine/fortune.mjs', `${out}/engine/fortune.js`);  // .js: some hosts serve .mjs with the wrong type
mkdirSync(`${out}/img`, { recursive: true });
cpSync('page/img/logo-ff-white.png', `${out}/img/logo.png`);
console.log(`built ${out}`);
