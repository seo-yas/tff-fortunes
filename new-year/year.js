// "Your 2027 in food": the New Year edition's draw. Pure ESM, runs in the browser and in Node.
// The deck and the seed come from the Halloween engine; the words are new-year/words.json.
import { CAT_CARDS, randomSeed } from './engine/fortune.js';

export const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
export const FAN = 9; // face-down cards offered for the year card
export const cardById = (id) => CAT_CARDS.find((c) => c.id === id);

// mulberry32, as in engine/fortune.mjs, which does not export its own.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(rand, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * drawYear({ seed, pick, food, month }, words) -> { seed, card, tagline, text, seasons, learn, birthday }
 *
 * `pick` is which of the FAN face-down cards the guest touched, so the choice is really theirs.
 * Each season then turns up one of its own six cards, never the year card again.
 * The cards say nothing about what the guest ate or when they were born (Jess, 2026-10-29): the food
 * only picks the dish to learn, and the month only picks the birthday dinner.
 */
export function drawYear({ seed = randomSeed(), pick = 0, food = null, month = 0 } = {}, words) {
  const rand = rng(seed);
  const deck = shuffled(rand, CAT_CARDS);
  const card = deck[pick % FAN];
  const seasons = SEASONS.map((season) => {
    const [id, words_] = shuffled(rand, Object.entries(words.seasons[season])).find(([k]) => k !== card.id);
    return { season, card: cardById(id), ...words_ };
  });
  const f = words.foods.find((x) => x.id === food);
  return {
    seed, card, seasons,
    ...words.year[card.id],
    learn: f ? { dish: f.learn, line: f.line } : null,
    birthday: words.birthdays[month - 1] ?? null,
  };
}
