# Freckled Fork Fortunes

A phone page for The Freckled Fork's Halloween pop-up (Fri 30 Oct 2026, Kerhonkson Halloween Pet Parade, Starlite Motel). Guests scan a QR code, say what they ate and when they were born, and pull a card.

Brief: `01-System-Brain/handoffs/for-cowork/fortunes-project-intake-2026-10-28.md` in the Haque Brain vault. `reference/jess-build/` is Jess's earlier single-page build (menu data and the 19-card line bank; the photo cutouts were left out).

## Card title boxes

The painted numeral and title box of every cat card is measured per card into `page/cards/cats/boxes.json` by `scripts/measure-boxes.py` (cream-band detection on the 480x720 AVIFs). The page and the share image place and fit the lettering from it. `scripts/ingest-cats.mjs` re-runs the measurement after each ingest, so the file stays in step with the art. The proof render is `reference/cards-fitted-proof-2026-10-29.jpg` (all 24 titles centred inside their box). The gate is `tests/cards-fitted.spec.mjs`.

## Reading text and card picks

The reading text is `engine/readings.json`: Jess's words, one `tagline` and `text` per cat card, plus her 12 pantry omens. Five cards she did not write (the-hierophant, death, the-tower, the-pet-parade, the-pass) carry `_cowork_draft: true` and ship as written until she replaces them. The card picks are pinned by `tests/fixtures/draws-r1.json`.

## New Year edition (at /2027/)

`new-year/` is "Your 2027 in food": two questions, one year card, a card for each season, in two looks. It reuses the 24 cat cards and the Halloween engine's deck, and it keeps no answers. The live page counts visits and steps in The Freckled Fork's Google Analytics (`new-year/count.js`): `pull_start`, `select_content` with the year card, `seasons_done`, `picture_made`, `picture_saved`, `pull_again`. Food, birth month and names never go to Google; keep the questions out of a `<form>`, because Google's tag reports the first field touched in one. A name and email, if a guest types them, go with their card to the same private Sheet as the Halloween page, marked `new-year-2027` (`new-year/names.js`). The saved picture carries The Freckled Fork's name and address in its details (`new-year/stamp.js`). Jess said yes to the words on 2027-01-01. `new-year/live.json` switches it on and off: with `"live": false` the live build leaves it out.

- `node scripts/build-new-year.mjs`, then `node scripts/serve.mjs 4418 _new-year`
- Tests: `npx playwright test -c playwright.new-year.config.mjs`
- `node scripts/letter-cards.mjs` re-letters the cards if the art or `boxes.json` changes.
- `node scripts/build-new-year.mjs <folder> <midnight|morning>` builds the readers' page: one look, without the preview strip and words page that speak to Jess (everything between `<!-- preview -->` marks).

To change a line, edit `new-year/words.json` and merge to `main`. The build stops if the look is missing or the words are marked as drafts. To take it down, set `"live": false` and merge. `new-year/img/link.jpg` is the picture a phone shows when someone texts the link.
