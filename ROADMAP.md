# Roadmap

Decided with the owner on 2026-12-04. Fun first, built for 7 players aged 17 to 54. Keep measuring what gets played, rated and skipped, and adjust.

## Phase 1: now
- Player icons from DiceBear (bundled into the site, saved in the profile, no outside calls).
- Themes per player: everyday set (Sadu, Gulf sea, desert, night, garden, candy), seasonal themes that switch on by themselves (Ramadan, Eid, National and Liberation days, winter camping), and make-your-own from two colours.
- "Your turn" push notifications: Firebase Cloud Messaging, sent by a free Cloudflare Worker. iPhones need the site added to the Home Screen first.

## Phase 2: solo puzzles (daily scores, same puzzle for everyone)
- Word search in Arabic.
- Letter scramble: make words from 7 letters.
- Memory match with Sadu tiles.
- Number merge puzzle (slide and merge tiles).

## Phase 3: party games (live rooms on Firebase, each player on their own phone)
- Spot the outsider: everyone gets the same secret word except one person.
- Draw and guess, using Canvas with smooth strokes (perfect-freehand).
- Live quiz: everyone answers the same question at once, fastest right answer wins.
- Most common answer: family survey questions, guess what the others said.

## Phase 4: games that need extra effort
Each needs a full rules engine with tests, live rooms, reconnecting, and computer players to fill empty seats.
- Kout (كوت بو ستة), the Kuwaiti team card game for 4 or 6. Biggest effort, biggest payoff.
- Baloot, the Gulf team card game for 4.
- Backgammon (طاولة) for 2.
- Ludo for 2 to 4.
- Chess and checkers (dama) for 2.
Likely tools: boardgame.io (turn-based multiplayer engine, MIT) or our own engine on Firebase; canvas-confetti and Howler.js for celebrations and sound.

## Phase 5: daily fresh content (the long-term goal)
- A scheduled job writes a new quiz set, word list and puzzles each day and reviews them before they go live.
- Seasons with trophies, monthly champions, and a family year-in-review.

## Outside games (free, linked from the site)
Board Game Arena, Jawaker (Kout, Baloot, Tarneeb, Ludo), Lichess, skribbl.io, Gartic Phone, Codenames online, Kahoot (free tier).
