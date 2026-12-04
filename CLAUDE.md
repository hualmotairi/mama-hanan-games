# ألعاب بيت أمي حنان (Mama Hanan games): project notes

Font: Playpen Sans Arabic (owner pick, 2026-12-03). Site name: «ألعاب بيت أمي حنان».

Family game site (Arabic, RTL, phone first) for 7 players aged 17 to 54. Test version first; a daily driver later.

## Hosting
- Site: public repo `hualmotairi/mama-hanan-games`, GitHub Pages at https://hualmotairi.github.io/mama-hanan-games/
- Data: Firebase Realtime Database, project `mama-hanan-games` (Spark free plan, europe-west1), owned by the user's Google account. Phones sign in anonymously; everything sits under `f/<family code>/`. Rules allow read/write only for signed-in users at a known code; listing codes is denied. The family code is never committed: phones type it once or open the invite link `.../#k=<code>`.
- Layout under the code: `family` (array of {n, e, c, a: DiceBear SVG data URI, t: theme key or auto/custom, tc: two custom colours}), `log/<week Sunday>/<event id>` (play, open, rate, pick), `duels/<id>` (live dots and boxes, moves by transaction).
- The old GitHub data repo `hualmotairi/mama-hanan-games-data` was copied to Firebase on 2026-12-04 and is kept only as a backup.

## Files
- `logic.js` pure rules and stats (tested by `node tests/logic.test.js`); `core.js` offline queue, profiles, share and fun rating; `db.js` Firebase (module, resolves `dbReady`); one page per game.
- `words.js` 5-letter answers (keyboard letters only, no hamza forms); `questions.js` quiz, 8 topics, 3 levels.
- `themes.js` themes (everyday, seasonal by Hijri date, custom from two colours with contrast checks); `vendor/dicebear.js` bundled DiceBear 9.4.3, loaded only in the profile editor.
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
iPhone WebKit through Playwright on two phones, site files served at the real Pages URL, against real Firebase in a throwaway `f/test-e2e-*` family that the script deletes (script kept outside the repo). Numbers use English digits (owner, 2026-12-04).

## Notifications (2026-12-04)
- "Your turn" pushes: Firebase Cloud Messaging. Phones save tokens at `f/<code>/push/<name>/<key>`; `firebase-messaging-sw.js` shows them. iPhones need the site on the Home Screen first (`manifest.webmanifest`, `icon.png`).
- Sender: Cloudflare Worker `worker/notify.js` at https://mama-hanan-notify.mama-hanan.workers.dev (owner's Cloudflare account, free plan). Secret `SA` = Firebase service account JSON, kept outside the repo in `../Mama Hanan private/`. Deploy: `wrangler deploy` in `worker/`.
- Sent on: a new duel challenge, a move that passes the turn, and a finished duel.
