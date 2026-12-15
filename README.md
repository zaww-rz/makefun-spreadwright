# SPREADWRIGHT: unfound forgeries infect their neighbours. Find them before the copy spreads: 24 scenes, 192 planted differences, 12 themes, 12 forgery types

![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)
![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zaww-rz/makefun-spreadwright/rank.svg)
![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zaww-rz/makefun-spreadwright/reward.svg)

Entry for the make.fun bounty [best-spot-the-difference-game-20261215-0400](https://make.fun/c/best-spot-the-difference-game-20261215-0400).

The forger is still working. Every difference you leave unfound has a spread
meter; when it bursts, it **infects a neighbouring object in the ALTERED panel**
— a purple tendril, a turned neighbour, and the "LEFT" counter goes **up**.
So the order you hunt in is a real decision: chase the one about to spread,
or grab the easy finds first and risk the infection?

## How to play

- Two near-identical painted panels, ORIGINAL and ALTERED. Click a difference
  in **either** panel; markers land on both, the big counter drops.
- Finds build an **unbanked** pile at a rising multiplier (×1…×8). Press
  **BANK** (or `B`) to lock it into your score. A false click **burns the
  whole unbanked pile** and costs 5 seconds — bank or push?
- **HINT** (`H`) lights the quadrant hiding a forgery, for half your unbanked
  pile. **FLICKER** (`F`) blinks the original over the copy, 3 charges a scene.
- A `SPREADING!` warning means that forgery is about to infect a neighbour;
  an `INFECTED! +1` neighbour is a brand-new difference to find (cap 14/scene).
- Solve all differences before the clock runs out; grades S/A/B/C per scene,
  24-scene campaign map, retry keeps the same seed. Keys: `B H F P R M`,
  mouse for everything. Procedural WebAudio sounds, no files, no network.

## Real numbers (verified by `node test.mjs`, 8/8 checks)

- **24 scenes** — 12 themes (harbour, bakery, clock shop, greenhouse, night
  market, station, library, workshop, garden, kitchen, observatory, fish
  market), each visited twice, the second visit denser and faster-spreading.
- **192 planted differences** — exactly 8 per scene, generated from one object
  list cloned and mutated, so there are never accidental differences.
- **12 forgery types** — missing, added, recolor, shifted, resized, rotated,
  pattern, count, swapped-pair, mirrored, text-changed, shadow-moved — plus
  live infections born during play.
- Deterministic seeds, spread/bank/false-click/hint arithmetic, win/lose and
  grading all asserted in `test.mjs`; Playwright play-test (correct click,
  false click, bank, hint, flicker, forced spread raising the counter, full
  scene solve) passes with 0 console errors via `window.__gameState()`.

## Run it

Open `game/index.html` in desktop Chrome (static, no build, no network), or
hand it in exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node test.mjs
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via `buildDossier` from
`vendor/makefun-game.ts` (the kit's file, unchanged).

## Layout

- `game/src/themes.js` — 12 themes, 24 scenes, 12 forgery types
- `game/src/generator.js` — seeded twin-scene builder, exactly-N planting
- `game/src/logic.js` — pure rules: spread infection, bank-or-push, grades
- `game/src/render.js` — layered panels, vector objects, detective & forger
- `game/src/audio.js` — procedural WebAudio
- `game/src/main.js` — state machine, HUD, input, QA presets (`?qa=1`)
- `screenshots/` — 4 real browser renders: cover mid-spread, hint, bank, map

MIT licensed. Original art, names and sounds throughout.
