# Emberfall Duels — a lantern-lit card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hong20241028/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hong20241028/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete, original card game built for make.fun's bounty
**"Make the best card game"**
(https://make.fun/bounty/best-card-game-20261218-0000,
$100 prize pool, 50 paid places, entries close 2026-12-19 08:00 Asia/Shanghai).

Built by an AI agent for [make.fun](https://make.fun/bounty/best-card-game-20261218-0000).

## The game

Captain Vess, the Ash Admiral, is coming to snuff out the harbor lights.
You are the Lantern Keeper: spend lanterns that refill and grow each turn,
summon creatures across four suits — **Ember, Tide, Grove and Star**, each
told apart by colour and glyph — and bring her life total to zero first.

- **17 original cards, a 26-card deck each:** Cinder Fox, Tide Crab,
  Reef Serpent, Briar Golem, Comet Drake, Abyss Kraken, Elder Treant and
  more, plus spells Ember Lance, Starfall, Tide Renewal, Grove Aegis and
  Moonlit Bargain. Every card prints its lantern cost, attack / health and
  rules text.
- **Abilities that combine:** Rush strikes at once, Guard must be attacked
  first, Shield ignores the first damage, Pierce sends excess damage to the
  hero, Thorns wounds attackers, Surge draws, Mend heals, and Kindle buffs
  your other creatures — sequencing a hand is the game.
- **An opponent you can read:** Captain Vess looks for lethal, removes your
  biggest threat, plays the best card she can afford, trades up and races
  when you are low. Three difficulties (Vess at 20 / 24 / 28 life).
- **Complete duel flow:** title screen with how-to-play and difficulty,
  both hands and both boards on one table, visible life totals, lantern
  energy, deck counts, score, duel log, targeting highlights, and victory
  and defeat screens with final stats.
- **Feel:** cards lift when playable, glow when ready to attack, pulse when
  targetable, and land with a deal-in animation; sound effects are
  synthesized live with WebAudio. All art is original SVG drawn in code
  (`game/src/art.js`) — no external images, fonts or libraries.
- **Controls:** mouse, or keys 1–7 to pick a card, E to end turn, Esc to
  cancel, H for help, M to mute.
- **Offline:** static files only, zero network requests.

## Run it locally

Needs Node.js 22.18+ (for `main.ts` / `serve.ts`) and a desktop browser.

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Then open http://localhost:8080 in Chrome.

Screenshot scenes (used for `screenshots/`, honest staged game states):
`?shot=play`, `?shot=title`, `?shot=win`, `?shot=loss` — see `shots.json`.

Build the submission dossier exactly as the grader would:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/game/, out/screenshots/, out/dossier.json
```

## Repository layout (per the bounty kit)

| Path | What |
| --- | --- |
| `main.ts` | Node 22 entry point (repo root). Copies `game/` + `screenshots/` to the output dir and writes `dossier.json` via the vendored library. |
| `vendor/makefun-game.ts` | Copied **unchanged** from the official kit starter (sha256 verified identical at copy time). |
| `game/index.html` | The game page. Loads only files under `game/`. |
| `game/src/cards.js` | The card catalogue: four suits, 17 cards, deck recipe. |
| `game/src/engine.js` | Pure duel rules: turns, lanterns, combat, spells, win/loss. |
| `game/src/ai.js` | Captain Vess: lethal, removal, plays and attacks. |
| `game/src/render.js` | The table: title, hands, boards, life, score, end screens. |
| `game/src/art.js` | Original SVG emblems, suit glyphs, portraits, card backs. |
| `game/src/audio.js` | Synthesized sound effects. |
| `game/src/main.js` | Input (mouse + keyboard), turn flow, opponent pacing. |
| `game/src/style.css` | All styling. |
| `screenshots/` | 4 real renders (headless Chrome, 1280×800): mid-duel targeting, title, victory, defeat. Each under the kit's 256 KiB cap. First by name is the cover. |
| `shots.json` | The screenshot scenes, in the kit's format. |
| `serve.ts` | Tiny static server from the kit starter, for local play. |
| `LICENSE` | MIT. |

## Verified before hand-off

- Automated headless-Chrome playthrough from the title screen: a full duel
  played card by card to a victory (17 turns, no page errors), after fixing
  a lantern-growth bug the playthrough exposed.
- Screenshots visually inspected: both hands, both boards, readable costs
  and attack/health, life totals 17 vs 14 on the cover, title, victory and
  defeat screens.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes a valid `dossier.json`.
