// The New Year edition: the draw, the words, and a whole pull on a phone in both looks.
import { crc32 } from 'node:zlib';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { CAT_CARDS } from '../engine/fortune.mjs';

const words = JSON.parse(readFileSync('new-year/words.json', 'utf8'));
const ids = CAT_CARDS.map((c) => c.id).sort();

test('every card has a year reading and exactly one season', () => {
  expect(Object.keys(words.year).sort()).toEqual(ids);
  expect(Object.values(words.seasons).flatMap(Object.keys).sort()).toEqual(ids);
  expect(words.birthdays).toHaveLength(12);
});

test('the words keep the house rules: draft until live, no em dashes, no double hyphens', () => {
  if (JSON.parse(readFileSync('new-year/live.json', 'utf8')).live) expect(words.draft).toBe(false); // live means Jess said yes
  if (words.draft) expect(JSON.stringify(words)).not.toMatch(/\u2014|\u2013|--/); // once Jess has approved them, the words are Jess's own
});

test('a draw: same seed and card give the same year, the touch decides it, no card twice', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const { drawYear, FAN } = await import('./year.js');
    const w = await (await fetch('words.json')).json();
    const out = { repeats: 0, unstable: 0, seen: [], fans: 0 };
    for (let seed = 0; seed < 2000; seed++) {
      const fan = Array.from({ length: FAN }, (_, pick) => drawYear({ seed, pick, food: 'soup', month: 5 }, w));
      if (new Set(fan.map((y) => y.card.id)).size === FAN) out.fans++;
      const y = fan[seed % FAN];
      const all = [y.card.id, ...y.seasons.map((s) => s.card.id)];
      if (new Set(all).size !== 5) out.repeats++;
      if (JSON.stringify(y) !== JSON.stringify(drawYear({ seed, pick: seed % FAN, food: 'soup', month: 5 }, w))) out.unstable++;
      out.seen.push(y.card.id);
    }
    out.seen = [...new Set(out.seen)].sort();
    return out;
  });
  expect(r).toEqual({ repeats: 0, unstable: 0, fans: 2000, seen: ids });
});

for (const look of ['midnight', 'morning']) {
  test(`a whole pull in the ${look} look keeps nothing and asks nobody`, async ({ page }) => {
    const errors = [], outside = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('request', (q) => { if (q.method() !== 'GET' || !/^(http:\/\/localhost:4418\/|data:|blob:)/.test(q.url())) outside.push(q.url()); });
    await page.goto('/');
    await page.locator(`[data-set-look=${look}]`).tap();
    await page.getByRole('button', { name: 'Pull my year' }).tap();
    await expect(page.locator('#deal')).toBeDisabled();
    const [food, month] = [await page.locator('#questions > *').nth(0).boundingBox(), await page.locator('#questions > *').nth(1).boundingBox()];
    expect(month.y - food.y - food.height).toBeGreaterThan(24); // the questions keep their space
    await page.getByRole('radio', { name: 'Eggs' }).check();
    await page.getByRole('radio', { name: 'August' }).check();
    await page.locator('#deal').tap();
    await page.waitForTimeout(1200);
    await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
    await expect(page.locator('#year-card')).toHaveClass(/open/);
    const tagline = await page.locator('#r-tagline').textContent();
    const card = Object.values(words.year).find((w) => w.tagline === tagline);
    await expect(page.locator('#r-text')).toHaveText(card.text);
    await expect(page.locator('#extras')).toBeHidden();
    await page.locator('#seasons button').first().tap();
    await expect(page.locator('#seasons .told')).toHaveCount(1);
    await page.locator('#picture').tap();
    await expect(page.locator('#seasons .told')).toHaveCount(4);
    await expect(page.locator('#x-learn .dish')).toHaveText(words.foods.find((f) => f.name === 'Eggs').learn);
    await expect(page.locator('#x-birthday .line')).toHaveText(words.birthdays[7]);
    await page.locator('#picture').tap();
    await expect(page.locator('#keep')).toBeVisible();
    expect(await page.locator('#keep-img').evaluate((i) => [i.naturalWidth, i.naturalHeight])).toEqual([1080, 1920]);
    await page.locator('#close').tap();
    await page.locator('#again').tap();
    await expect(page.locator('#fan button')).toHaveCount(9);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, '']);
    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}

test('nothing is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(await fits()).toBe(true);
  await page.locator('[data-go=ask]').tap();
  await page.getByRole('radio', { name: 'Takeout' }).check();
  await page.getByRole('radio', { name: 'December' }).check();
  expect(await fits()).toBe(true);
  await page.locator('#deal').tap();
  await page.waitForTimeout(1200);
  await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
  await page.locator('#picture').tap();
  await expect(page.locator('#seasons .told')).toHaveCount(4);
  expect(await fits()).toBe(true);
});

for (const width of [360, 390, 430]) {
  test(`the page cannot slide sideways at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const slide = () => page.evaluate(() => { scrollTo(9999, 0); const x = Math.max(scrollX, document.body.scrollLeft, document.documentElement.scrollWidth - document.documentElement.clientWidth); scrollTo(0, 0); return x; });
    expect(await slide()).toBe(0);
    await page.locator('[data-go=ask]').tap();
    await page.getByRole('radio', { name: 'Eggs' }).check();
    await page.getByRole('radio', { name: 'August' }).check();
    await page.locator('#deal').tap();
    await page.waitForTimeout(1200);
    expect(await slide()).toBe(0);
    await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
    await expect(page.locator('#year-card')).toHaveClass(/open/);
    expect(await slide()).toBe(0);
  });
}

test('the look switch fits at double text size', async ({ page }) => {
  await page.setViewportSize({ width: 195, height: 422 });
  await page.goto('/');
  for (const look of ['midnight', 'morning']) {
    const box = await page.locator(`[data-set-look=${look}]`).evaluate((b) => { const r = b.getBoundingClientRect(); return { inside: r.left >= 0 && r.right <= innerWidth, whole: b.scrollWidth <= b.clientWidth, height: r.height }; });
    expect(box.inside && box.whole && box.height >= 44).toBe(true);
  }
});

test('every card still shows when the connection drops after the questions', async ({ page, context }) => {
  await page.goto('/');
  await page.locator('[data-go=ask]').tap();
  await page.getByRole('radio', { name: 'Eggs' }).check();
  await page.getByRole('radio', { name: 'August' }).check();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await page.locator('#deal').tap();
  await page.waitForTimeout(1200);
  await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
  await page.locator('#picture').tap();
  await expect(page.locator('#seasons .told')).toHaveCount(4);
  await expect.poll(() => page.locator('#result .flip img').evaluateAll((a) => a.filter((i) => !i.naturalWidth).length)).toBe(0);
  await page.locator('#picture').tap();
  await expect(page.locator('#keep')).toBeVisible();
});

test('the words page opens with its heading in view', async ({ page }) => {
  await page.goto('/');
  await page.locator('footer a[href="#words"]').tap();
  await page.waitForTimeout(300);
  await expect(page.locator('#words h2')).toBeInViewport({ ratio: 1 });
});

for (const [i, look] of ['midnight', 'morning'].entries()) {
  test(`the readers' page in ${look}: one look, nothing for Jess, a whole pull and a saved picture`, async ({ page }) => {
    const base = `http://localhost:${4419 + i}/2027/`;
    const errors = [], outside = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('request', (q) => { if (q.method() !== 'GET' || !(q.url().startsWith(base) || /^(data|blob):/.test(q.url()))) outside.push(q.url()); });
    await page.addInitScript(() => { navigator.canShare = () => true; navigator.share = async ({ files }) => { window.shared = [files[0].name, files[0].type, files[0].size > 100_000]; }; });
    await page.goto(`${base}#words`); // the preview's address leads nowhere special here
    await expect(page.locator('body')).toHaveAttribute('data-look', look);
    await expect(page.locator('#landing')).toBeVisible();
    expect(await page.content()).not.toMatch(/Jess|draft|data-set-look/i);
    expect(await (await page.request.get(`${base}words.json`)).json().then(Object.keys)).toEqual(['year', 'seasons', 'foods', 'birthdays']);
    await page.locator('[data-go=ask]').tap();
    await page.getByRole('radio', { name: 'Soup' }).check();
    await page.getByRole('radio', { name: 'January' }).check();
    await page.locator('#deal').tap();
    await page.waitForTimeout(1200);
    await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
    await page.locator('#picture').tap();
    await expect(page.locator('#seasons .told')).toHaveCount(4);
    await page.locator('#picture').tap();
    await page.locator('#save').tap();
    await expect.poll(() => page.evaluate(() => window.shared)).toEqual(['the-freckled-fork-my-2027-in-food.png', 'image/png', true]);
    const saved = Buffer.from((await page.locator('#keep-img').getAttribute('src')).split(',')[1], 'base64'); // press and hold saves this one
    const details = pngDetails(saved);
    expect(details.map((d) => d.type)).toEqual(['eXIf', 'iTXt', 'tEXt', 'tEXt', 'tEXt', 'tEXt', 'tEXt']);
    for (const d of details.slice(0, 2)) for (const word of ['The Freckled Fork', 'https://thefreckledfork.com/']) expect(d.text).toContain(word);
    expect(details.map((d) => d.text).join()).not.toMatch(/soup|january/i);
    expect(await page.locator('#keep-img').evaluate((i) => i.decode().then(() => [i.naturalWidth, i.naturalHeight]))).toEqual([1080, 1920]);
    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}

// The chunks between a PNG's header and its picture, each with its checksum checked.
function pngDetails(png) {
  const found = [];
  for (let at = 8; at < png.length;) {
    const size = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8);
    if (type === 'IDAT') break;
    expect(png.readUInt32BE(at + 8 + size), type).toBe(crc32(png.subarray(at + 4, at + 8 + size)));
    if (['eXIf', 'iTXt', 'tEXt'].includes(type)) found.push({ type, text: png.toString('utf8', at + 8, at + 8 + size) });
    at += 12 + size;
  }
  return found;
}

test('pulling again while the seasons are turning leaves the new draw untouched', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-go=ask]').tap();
  await page.getByRole('radio', { name: 'Eggs' }).check();
  await page.getByRole('radio', { name: 'August' }).check();
  await page.locator('#deal').tap();
  await page.waitForTimeout(1200);
  await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
  await expect(page.locator('#year-card')).toHaveClass(/open/);
  await page.evaluate(() => { document.querySelector('#picture').click(); setTimeout(() => document.querySelector('#again').click(), 300); });
  await page.waitForTimeout(1500);
  await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
  await expect(page.locator('#year-card')).toHaveClass(/open/);
  await expect(page.locator('#seasons .told')).toHaveCount(0);
});

test('pulling again while the picture is being made does not show the old picture', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-go=ask]').tap();
  await page.getByRole('radio', { name: 'Eggs' }).check();
  await page.getByRole('radio', { name: 'August' }).check();
  await page.locator('#deal').tap();
  await page.waitForTimeout(1200);
  await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
  await page.locator('#picture').tap();
  await expect(page.locator('#seasons .told')).toHaveCount(4);
  await page.evaluate(() => { document.querySelector('#picture').click(); document.querySelector('#again').click(); });
  await expect(page.locator('#picture')).toBeEnabled(); // the old picture has finished
  await expect(page.locator('#fan button')).toHaveCount(9);
  await expect(page.locator('#keep')).toBeHidden();
});

// The readers' page served under the live address, with Google's script replaced by nothing.
async function live(page, robot, name = '', email = '') {
  const asked = [], rows = [];
  await page.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === 'fortunes.thefreckledfork.com') return r.fulfill({ response: await r.fetch({ url: `http://localhost:4419${u.pathname}` }) });
    if (u.hostname === 'script.google.com') { rows.push(JSON.parse(r.request().postData())); return r.fulfill({ json: { ok: true }, headers: { 'access-control-allow-origin': '*' } }); }
    if (!/^(data|blob):/.test(u.protocol)) { asked.push(u.href); return r.fulfill({ contentType: 'text/javascript', body: '' }); }
    return r.continue();
  });
  await page.addInitScript((w) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => w });
    navigator.canShare = () => true; navigator.share = async () => {};
  }, robot);
  await page.goto('https://fortunes.thefreckledfork.com/2027/');
  await page.locator('[data-go=ask]').tap();
  await page.getByRole('radio', { name: 'Tacos' }).check();
  await page.getByRole('radio', { name: 'August' }).check();
  if (name) await page.locator('#name').fill(name);
  if (email) {
    await page.locator('#email').fill('sam@');
    await page.locator('#deal').tap();
    await expect(page.locator('#draw')).toBeHidden(); // a mistyped email is pointed out first
    await page.locator('#email').fill(email);
  }
  await page.locator('#deal').tap();
  await page.waitForTimeout(1200);
  await page.locator('#fan button').nth(4).tap({ position: { x: 12, y: 60 } });
  await page.locator('#picture').tap();
  await expect(page.locator('#seasons .told')).toHaveCount(4);
  await page.locator('#picture').tap();
  await page.locator('#save').tap();
  await page.locator('#close').tap();
  await page.locator('#again').tap();
  return { asked, rows, sent: await page.evaluate(() => (window.dataLayer || []).map((a) => [...a])) };
}

test('the live page counts the steps, and never the answers', async ({ page }) => {
  const { asked, sent, rows } = await live(page, false); // nothing typed: nothing goes to the Sheet
  expect(rows).toEqual([]);
  expect(asked).toEqual(['https://www.googletagmanager.com/gtag/js?id=GT-T565T79P']);
  const events = sent.filter((a) => a[0] === 'event');
  expect(events.map((a) => a[1])).toEqual(['pull_start', 'select_content', 'seasons_done', 'picture_made', 'picture_saved', 'pull_again']);
  expect(events[1][2].content_type).toBe('year card');
  expect(ids).toContain(events[1][2].content_id);
  expect(sent.filter((a) => a[0] === 'config')).toHaveLength(1);
  await expect(page.locator('form')).toHaveCount(0); // Google's own form tracking would send which food was touched first
  expect(JSON.stringify(sent)).not.toMatch(/taco|august|"month"|"food"/i);
});

test('a typed name and email go to our own Sheet with the card, and never to Google', async ({ page }) => {
  const { sent, rows } = await live(page, false, '  Sam ', 'sam@example.com');
  expect(rows).toHaveLength(1);
  expect(Object.keys(rows[0])).toEqual(['submitted_at', 'name', 'email', 'card_id', 'card_title', 'fortune_seed', 'source']);
  expect(rows[0]).toMatchObject({ name: 'Sam', email: 'sam@example.com', source: 'new-year-2027', fortune_seed: expect.stringMatching(/^2027-\d+$/) });
  expect(ids).toContain(rows[0].card_id);
  expect(JSON.stringify(sent)).not.toMatch(/sam/i);
});

test('an email without a name is kept too', async ({ page }) => {
  const { rows } = await live(page, false, '', 'sam@example.com');
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ name: '(no name)', email: 'sam@example.com' }); // the Sheet refuses a row without a name
});

test('our own test browsers are not counted on the live page', async ({ page }) => {
  const { asked, sent, rows } = await live(page, true, 'Sam', 'sam@example.com');
  expect([asked, sent, rows]).toEqual([[], [], []]);
});
