# ألعاب بيت أمي حنان (Mama Hanan games): project notes

Font: Playpen Sans Arabic (owner pick, 2026-12-03). Site name: «ألعاب بيت أمي حنان».

Family game site (Arabic, RTL, phone first) for 7 players aged 17 to 54. Test version first; a daily driver later.

## Hosting
- Site: public repo `hualmotairi/mama-hanan-games`, GitHub Pages at https://hualmotairi.github.io/mama-hanan-games/
- Data: private repo `hualmotairi/mama-hanan-games-data`, written from the browser through the GitHub contents API with a fine-grained token (Contents read and write on the data repo only). The owner pastes the token once on each phone. No other backend.
- Data layout: `family.json` (`[{n, e, c}]` name, emoji, colour), `log/<week Sunday>/<name>.json` (events: play, open, rate, pick), `duels/<id>.json` (one dots and boxes game).

## Files
- `logic.js` pure rules and stats (tested by `node tests/logic.test.js`); `core.js` storage, offline queue, profiles, share and fun rating; one page per game.
- `words.js` 5-letter answers (keyboard letters only, no hamza forms); `questions.js` quiz, 8 topics, 3 levels.
- `fonts.html` font picker test page for the owner.

## Rules decided with the owner (2026-12-03)
- Fun first. Measure it: one-tap rating after each game, opened vs finished, quiz topics shown vs picked. Keep collecting; owner adjusts later.
- League: a player's first result per game per day counts. Word 6..1, sudoku 3/4/6, quiz 1 per right answer, duel 4 win / 2 draw / 1 loss.
- Everyone gets the same daily word, sudoku and quiz topics rotate; head to head is two phones (no pass and play).
- Every game ends with a short Wordle-style share text.
- Players pick an emoji and a name colour; names show with both everywhere.
- Kuwaiti dialect in casual text (شنو, وين), natural Arabic terms, lines start with an Arabic word.
- No AI co-author lines in commits.

## Testing
iPhone WebKit through Playwright, site files served at the real Pages URL and the GitHub API faked in memory (script kept outside the repo). After deploy, check the live site the same way.
