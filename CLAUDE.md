# ألعاب بيت أمي حنان (Mama Hanan games): project notes

Font: Playpen Sans Arabic (owner pick, 2026-12-03). Site name: «ألعاب بيت أمي حنان».

Family game site (Arabic, RTL, phone first) for 7 players aged 17 to 54. Test version first; a daily driver later.

## Hosting
- Site: public repo `hualmotairi/mama-hanan-games`, GitHub Pages at https://hualmotairi.github.io/mama-hanan-games/
- Data: Firebase Realtime Database, project `mama-hanan-games` (Spark free plan, europe-west1), owned by the user's Google account. Phones sign in anonymously; everything sits under `f/<family code>/`. Rules allow read/write only for signed-in users at a known code; listing codes is denied. The family code is never committed: phones type it once or open the invite link `.../#k=<code>`.
- Layout under the code: `family` (array of {n, e, c, a: DiceBear SVG data URI, t: theme key or auto/custom, tc: two custom colours}), `log/<week Sunday>/<event id>` (play, open, rate, pick), `duels/<id>` (live dots and boxes, moves by transaction).
- The Firebase web key in `db.js` is public by design (GitHub flags it). Since 2026-12-07 it only works from `hualmotairi.github.io/*` and `mama-hanan-games.firebaseapp.com/*`; scripts that call Google sign-in must send `Referer: https://hualmotairi.github.io/mama-hanan-games/`.
- The old GitHub data repo `hualmotairi/mama-hanan-games-data` was copied to Firebase on 2026-12-04 and is kept only as a backup.

## Files
- `logic.js` pure rules and stats (tested by `node tests/logic.test.js`); `core.js` offline queue, profiles, share and fun rating; `db.js` Firebase (module, resolves `dbReady`); one page per game.
- `content.js` groups, emoji, flags, estimates, vote and who-said-it prompts (tested for repeats); `allowed.js` guesses: every 5-letter word seen at least 20 times in the FULL FrequencyWords Arabic list (ar_full.txt, CC BY-SA 4.0; the 50,000 cut refused real words like تداول and تداوي, owner 2026-12-08), «ال» words included, plus Gulf everyday words, our game words and the answers: about 41,600 (460 KB, gzipped by Pages). Answers stay clear, modern words.
- `fx.js` Web Audio sounds and the win celebration (canvas-confetti from jsDelivr); `match.js` shared two-phone game page (c4, ships, rps; dots and boxes keeps `duel.html`). Two-phone games all live under `duels/<id>` with `type`.
- Family games write under `daily/<day>/vote|said/<name>` and `predict/<id>`.
- `words.js` answers: `WORDS_KW` Kuwaiti and Gulf words (shown two days out of three, owner's preference) and `WORDS_EASY` modern everyday words. `WORDS_OLD` only keeps 2026-12-04 stable; delete after that day.
- `words.js` 5-letter answers (keyboard letters only, no hamza forms); `questions.js` quiz, 8 topics, 3 levels.
- `themes.js` themes (everyday, seasonal by Hijri date, custom from two colours with contrast checks); `vendor/dicebear.js` bundled DiceBear 9.4.3, loaded only in the profile editor.
- `fonts.html` font picker test page for the owner.
- `fonts/` self-hosted Playpen Sans Arabic (arabic, latin, latin-ext only). Google's CSS also ships the font's black-and-white emoji, which replaced the phone's colour emoji (2026-12-04).
- `tutorial.js` how-to-play cards with small looping demos, one set per game (longer for harder games). Opens on a game's first visit (`mh_tut:<g>`) and from the ؟ in the header; loaded only when needed.

## Rules decided with the owner (2026-12-03)
- Fun first. Measure it: one-tap rating after each game, opened vs finished, quiz topics shown vs picked. Keep collecting; owner adjusts later.
- League: a player's first result per game per day counts (each predicted match counts on its own). Word 6..1, sudoku 2/3/4/6, 1 per right answer in quiz, race, emoji, flags, estimate; groups 4 minus mistakes; target 3/2/1 by gap; matches (dots, c4, ships, rps) 4 win / 2 draw / 1 loss; vote 1; who said it 1 + right guesses up to 3; predict 3 exact / 1 right winner.
- Everyone gets the same daily word, sudoku and quiz topics rotate; head to head is two phones (no pass and play).
- Every game ends with a short Wordle-style share text.
- Players pick an emoji and a name colour; names show with both everywhere.
- Kuwaiti dialect in casual text (شنو, وين), natural Arabic terms, lines start with an Arabic word.
- Words in every game (answers, puzzles, word lists) are modern and easy, with Kuwaiti and Gulf words preferred; no rare or classical words (owner, 2026-12-04).
- No made-up passive forms such as ينستخدم، انختار، ينصنع: write the active form (تستخدم، اخترتوه، يسوون). Use a word only when sure it is said in Kuwait; «بزون» is not (owner, 2026-12-04).
- Quiz: players with 80% right over their last 3 rounds get mostly hard questions (owner, 2026-12-04).
- No AI co-author lines in commits.

## Testing
iPhone WebKit through Playwright on two phones, site files served at the real Pages URL, against real Firebase in a throwaway `f/test-e2e-*` family that the script deletes (script kept outside the repo). Numbers use English digits (owner, 2026-12-04).

## Notifications (2026-12-04)
- "Your turn" pushes: Firebase Cloud Messaging. Phones save tokens at `f/<code>/push/<name>/<key>`; `firebase-messaging-sw.js` shows them. iPhones need the site on the Home Screen first (`manifest.webmanifest`, `icon.png`).
- Sender: Cloudflare Worker `worker/notify.js` at https://mama-hanan-notify.mama-hanan.workers.dev (owner's Cloudflare account, free plan). Secret `SA` = Firebase service account JSON, kept outside the repo in `../Mama Hanan private/`. Deploy: `wrangler deploy` in `worker/`.
- Sent on: a new duel challenge, a move that passes the turn, and a finished duel.
- Pushes are data only; `firebase-messaging-sw.js` shows them and first closes the older note with the same tag (iPhones ignore tags). Phones with notifications on get no in-app turn pop-up.
- Speed: `db.js` clears Firebase's `previous_websocket_failure` mark on load, or every page after a quick page change falls back to slow long polling.
- Speed: pages read data with core.js `read()`, a plain request using the sign-in key saved in `mh_tok` (one round trip, about 0.24 s, against about 1.65 s for Firebase to reconnect on every page). Live updates and saving stay on Firebase. Tried and dropped: renewing the key before it expires (no faster) and one request at a time (slower).
