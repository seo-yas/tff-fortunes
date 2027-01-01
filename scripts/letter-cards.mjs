// Letter the 24 cat cards for the New Year edition: numeral and title set in Fraunces inside the painted boxes
// (page/cards/cats/boxes.json), saved as 640x960 WebP in new-year/cards/. Run it again if the art or the boxes change.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { CAT_CARDS } from '../engine/fortune.mjs';

const uri = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`;
const boxes = JSON.parse(readFileSync('page/cards/cats/boxes.json', 'utf8'));
mkdirSync('new-year/cards', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage();
await page.evaluate(async (font) => {
  const f = new FontFace('Fraunces', `url(${font})`, { weight: '400 700' });
  document.fonts.add(await f.load());
}, uri('page/fonts/fraunces.woff2', 'font/woff2'));

// One largest size for every card, from the shortest box, so DEATH is not bigger than THE HIGH PRIESTESS.
const shortest = (kind) => Math.min(...CAT_CARDS.map((c) => boxes[c.id][kind].h));
const cap = { num: shortest('num'), title: shortest('title') };
for (const c of CAT_CARDS) {
  const out = await page.evaluate(async ({ art, box, cap, numeral, title }) => {
    const W = 640, H = 960;
    const img = new Image();
    img.src = art;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const x = canvas.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, W, H);
    x.fillStyle = '#33302e';
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    const letter = (b, text, capH, spacing) => {
      let px = capH * H * 0.62;
      for (let i = 0; i < 6; i++) {
        x.font = `600 ${px}px Fraunces`;
        x.letterSpacing = `${spacing * px}px`;
        px = Math.min(px, (px * b.w * W * 0.87) / x.measureText(text).width);
      }
      x.font = `600 ${px}px Fraunces`;
      x.letterSpacing = `${spacing * px}px`;
      const m = x.measureText(text); // centred on the ink, not the em box
      x.fillText(text, (b.x + b.w / 2) * W + (spacing * px) / 2, (b.y + b.h / 2) * H + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    };
    letter(box.num, numeral, cap.num, 0);
    letter(box.title, title.toUpperCase(), cap.title, 0.06);
    return canvas.toDataURL('image/webp', 0.84).split(',')[1];
  }, { art: uri(`page/cards/cats/${c.id}.avif`, 'image/avif'), box: boxes[c.id], cap, numeral: c.numeral, title: c.title });
  writeFileSync(`new-year/cards/${c.id}.webp`, Buffer.from(out, 'base64'));
}
await browser.close();
console.log(`lettered ${CAT_CARDS.length} cards`);
