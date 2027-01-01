// Your 2027 in food: the page. It keeps no answers. The live page counts visits and steps (count.js), and keeps a name and email only if the guest types them (names.js).
import { drawYear, cardById, FAN } from './year.js';
import { drawPicture } from './picture.js';
import { count } from './count.js';
import { keepGuest } from './names.js';
import { FILE_NAME, stamp } from './stamp.js';

const $ = (s, el = document) => el.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((r) => setTimeout(r, still.matches ? 0 : ms));
const SCREENS = ['landing', 'ask', 'draw', 'result', 'words'].filter((s) => $(`#${s}`)); // 'words' is in the preview only
const LOOKS = ['midnight', 'morning'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NAMES = { winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Fall' };
const src = (id) => `cards/${id}.webp`;

const words = await fetch('words.json').then((r) => r.json());
const state = { screen: 'landing', look: document.body.dataset.look, food: null, month: 0, seed: null, pick: null, turned: [false, false, false, false] };
let year = null;

/* ---------- looks and screens ---------- */
function setLook(look) {
  state.look = look;
  document.body.dataset.look = look;
  document.querySelectorAll('[data-set-look]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLook === look)));
}

function show(id) {
  if (id !== 'words') state.screen = id;
  SCREENS.forEach((s) => { $(`#${s}`).hidden = s !== id; });
  scrollTo(0, 0);
  const h = $(`#${id} :is(h1, h2, legend)`);
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
}

function route() {
  if (!$('#words')) return;
  if (location.hash === '#words') { listWords(); show('words'); } else if (!$('#words').hidden) show(state.screen);
}

/* ---------- the questions ---------- */
function tile(name, value, label) {
  const l = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'radio', name, value });
  l.append(input, label);
  return l;
}

function readAnswers() {
  const picked = (name) => $(`#questions input[name=${name}]:checked`)?.value;
  state.food = picked('food');
  state.month = Number(picked('month')) || 0;
  $('#deal').disabled = !(state.food && state.month);
}

/* ---------- the pictures ---------- */
// Fetched while the guest answers, and held, so the cards still turn over if the connection drops.
const held = [];
function fetchCards() {
  if (held.length || navigator.connection?.saveData) return;
  held.push(...[...['back', ...Object.keys(words.year)].map(src), 'img/logo.png'].map((s) => Object.assign(new Image(), { src: s })));
}

/* ---------- the fan ---------- */
function dealFan() {
  state.seed = crypto.getRandomValues(new Uint32Array(1))[0];
  state.pick = null;
  state.turned = [false, false, false, false];
  const fan = $('#fan');
  fan.classList.remove('picked');
  fan.replaceChildren(...Array.from({ length: FAN }, (_, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: `Card ${i + 1} of ${FAN}` });
    b.style.setProperty('--i', i);
    b.addEventListener('click', () => choose(i, b));
    return b;
  }));
  show('draw');
}

async function choose(i, button) {
  if (state.pick !== null) return;
  state.pick = i;
  button.classList.add('mine');
  $('#fan').classList.add('picked');
  year = drawYear(state, words);
  count('select_content', { content_type: 'year card', content_id: year.card.id }); // the card, by Google's own event name, so it shows in reports without set-up
  keepGuest({ name: $('#name').value.trim(), email: $('#email').value.trim() }, year.card, state.seed);
  const art = new Image();
  art.src = src(year.card.id);
  await Promise.all([wait(750), Promise.race([art.decode().catch(() => {}), wait(3000)])]);
  showYear();
}

/* ---------- the year ---------- */
function flipCard(card, open) {
  const el = document.createElement('span');
  el.className = 'flip';
  const inner = document.createElement('span');
  const front = Object.assign(new Image(640, 960), { className: 'front', src: src(card.id), alt: open ? card.title : '' });
  inner.append(Object.assign(new Image(560, 840), { src: 'cards/back.webp', alt: '' }), front);
  el.append(inner);
  el.classList.toggle('open', open);
  return el;
}

const span = (className, textContent) => Object.assign(document.createElement('span'), { className, textContent });

function showYear() {
  const card = flipCard(year.card, false);
  card.id = 'year-card';
  $('.front', card).alt = year.card.title;
  $('#year-card').replaceWith(card);
  $('#r-tagline').textContent = year.tagline;
  $('#r-text').textContent = year.text;

  $('#seasons').replaceChildren(...year.seasons.map((s, i) => {
    const li = document.createElement('li');
    const b = Object.assign(document.createElement('button'), { type: 'button' });
    b.append(flipCard(s.card, false), span('name', NAMES[s.season]));
    b.addEventListener('click', () => turn(i));
    li.append(b);
    return li;
  }));

  $('#x-learn .dish').textContent = year.learn.dish;
  $('#x-learn .line').textContent = year.learn.line;
  $('#x-birthday .line').textContent = year.birthday;
  state.turned.forEach((t, i) => t && tell(i));
  finish();
  show('result');
  setTimeout(() => card.classList.add('open'), still.matches ? 0 : 350);
}

function tell(i) {
  const s = year.seasons[i];
  const b = $('#seasons').children[i].firstChild;
  const told = span('told', '');
  told.append(span('dish', s.dish), span('line', s.line));
  $('.flip', b).classList.add('open');
  $('.front', b).alt = s.card.title;
  b.after(told);
  b.disabled = true;
}

function turn(i) {
  if (state.turned[i]) return;
  state.turned[i] = true;
  tell(i);
  finish();
  if (state.turned.every(Boolean)) count('seasons_done');
}

function finish() {
  const done = state.turned.every(Boolean);
  $('#extras').hidden = !done;
  $('#turn-title').textContent = done ? 'Your four seasons' : 'Now turn over the seasons';
  $('#picture').textContent = done ? 'Make my picture' : 'Turn them all over';
}

/* ---------- the picture ---------- */
const downloads = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
let picture = null;

const dataUrl = (blob) => new Promise((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result);
  reader.onerror = () => fail(reader.error);
  reader.readAsDataURL(blob);
});

async function makePicture() {
  const button = $('#picture');
  const mine = state.turned; // a new draw replaces it, and this picture is dropped
  button.disabled = true;
  try {
    const canvas = await drawPicture(year, state.look);
    const blob = stamp(await new Promise((r) => canvas.toBlob(r, 'image/png')));
    const shown = await dataUrl(blob); // the same file, so a picture saved by press and hold keeps its details
    if (state.turned !== mine) return;
    picture = blob;
    $('#keep-img').src = shown;
    $('#keep-img').alt = `My 2027 in food: ${year.card.title}. ${year.tagline}. ${year.seasons.map((s) => `${NAMES[s.season]}: ${s.dish}`).join('. ')}.`;
    $('#keep').showModal();
    count('picture_made');
  } finally {
    button.disabled = false;
  }
}

// The preview's viewer saves files itself. On the web, a phone gets its share sheet (which can save to photos) and a computer gets the file.
async function savePicture(viewer, filename) {
  if (viewer) return viewer.save({ filename, data: picture });
  const file = new File([picture], filename, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  const url = URL.createObjectURL(picture);
  Object.assign(document.createElement('a'), { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/* ---------- every line on one page, for reading through ---------- */
function listWords() {
  const list = $('#word-list');
  if (list.children.length) return;
  const section = (title, rows) => {
    const dl = document.createElement('dl');
    for (const [head, ...lines] of rows) {
      dl.append(Object.assign(document.createElement('dt'), { textContent: head }));
      lines.forEach((l) => dl.append(Object.assign(document.createElement('dd'), { textContent: l })));
    }
    list.append(Object.assign(document.createElement('h3'), { textContent: title }), dl);
  };
  section('The year card', Object.entries(words.year).map(([id, w]) => [`${cardById(id).title}: ${w.tagline}`, w.text]));
  for (const [s, cards] of Object.entries(words.seasons)) section(NAMES[s], Object.values(cards).map((w) => [w.dish, w.line]));
  section('Learn this one', words.foods.map((f) => [`${f.name}: ${f.learn}`, f.line]));
  section('Birthday dinners', words.birthdays.map((b, i) => [MONTHS[i], b]));
}

/* ---------- start ---------- */
$('#foods').append(...words.foods.map((f) => tile('food', f.id, f.name)));
$('#months').append(...MONTHS.map((m, i) => {
  const l = tile('month', i + 1, m.slice(0, 3));
  l.firstChild.ariaLabel = m;
  return l;
}));
$('#sky').append(...Array.from({ length: 18 }, (_, i) => {
  const el = document.createElement('i');
  const r = () => Math.random();
  el.style.cssText = `--x:${r() * 100}%;--w:${5 + r() * 6}px;--t:${9 + r() * 10}s;--d:${-r() * 19}s;--dx:${r() * 120 - 60}px;--c:${['#e2bd62', '#e0708f', '#9cb48a', '#fbf3e4'][i % 4]}`;
  return el;
}));

document.querySelectorAll('[data-set-look]').forEach((b) => b.addEventListener('click', () => setLook(b.dataset.setLook)));
$('[data-go=ask]').addEventListener('click', () => { show('ask'); fetchCards(); count('pull_start'); });
// Not a <form>: Google's tag reports the first field touched in a form, and that gives the food answer away.
$('#questions').addEventListener('change', readAnswers);
$('#deal').addEventListener('click', () => { readAnswers(); if (!$('#deal').disabled && $('#email').reportValidity()) dealFan(); }); // a mistyped email is pointed out; an empty one is fine
$('#again').addEventListener('click', () => { dealFan(); count('pull_again'); });
$('#picture').addEventListener('click', async () => {
  if (state.turned.every(Boolean)) return makePicture();
  $('#turn-title').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  const mine = state.turned; // a new draw replaces it, and this one stops
  for (let i = 0; i < 4 && state.turned === mine; i++) if (!mine[i]) { turn(i); await wait(260); }
});
$('#close').addEventListener('click', () => $('#keep').close());
$('#keep').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#save').addEventListener('click', async () => {
  try { await savePicture(await downloads, FILE_NAME); count('picture_saved'); } catch { /* the viewer said no; the picture is still on screen */ }
});
downloads.then((d) => { const can = d || !window.claude; $('#save').hidden = !can; if (can) $('#keep-title').textContent = 'Your 2027 in food'; });
addEventListener('hashchange', route);

// A new version of the preview reloads the page: put the guest back where they were.
function start(saved) {
  if (saved?.screen) {
    Object.assign(state, saved);
    document.querySelectorAll('.tiles input').forEach((i) => { i.checked = i.value === String(i.name === 'food' ? state.food : state.month); });
    readAnswers();
  }
  setLook(LOOKS.includes(state.look) ? state.look : document.body.dataset.look);
  if (state.screen === 'draw') dealFan();
  else if (state.screen === 'result') { year = drawYear(state, words); showYear(); }
  else if (state.screen === 'ask') show('ask');
  if (state.screen !== 'landing') fetchCards();
  route();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => state);
if (hot?.ready) hot.ready(start); else start(hot?.data);
