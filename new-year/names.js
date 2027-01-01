// Keeps the name and email a guest chose to type, with the card they pulled, in The Freckled Fork's private Google Sheet: the Halloween page's Sheet and endpoint.
// The endpoint only takes rows and never gives any back, so its address is no secret. Food and birth month are not sent.
// Like count.js, only on the live page and not in our own test browsers. A pull never waits for it.
const SHEET = 'https://script.google.com/macros/s/AKfycbxWDkZuFChUGSD-OQ2B-ZYp1Jw6toWslRz5DsbVBGgJu3Y3APXPre7rdftPURfNY0qx/exec';
const on = location.hostname === 'fortunes.thefreckledfork.com' && !navigator.webdriver;
const WAITS = [3_000, 15_000, 60_000]; // then it gives up: the Sheet writes the same seed once, so trying again is safe

export async function keepGuest({ name, email }, card, seed) {
  if (!on || !(name || email)) return;
  const body = JSON.stringify({ submitted_at: new Date().toISOString(), name: name || '(no name)', email, card_id: card.id, card_title: card.title, fortune_seed: `2027-${seed}`, source: 'new-year-2027' });
  for (const pause of [0, ...WAITS]) {
    await new Promise((r) => setTimeout(r, pause));
    try {
      const reply = await (await fetch(SHEET, { method: 'POST', body, keepalive: true })).json();
      if (reply.ok || reply.retry === false) return;
    } catch { /* weak signal: try again */ }
  }
}
