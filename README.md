[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![make.fun](https://img.shields.io/badge/made%20for-make.fun-teal)](https://make.fun) [![three.js](https://img.shields.io/badge/3D-three.js-049cd8)](https://threejs.org) [![Build](https://img.shields.io/badge/entry-ORBITLEX-success)]()
# ORBITLEX

A 3D word game for the make.fun competition *"Build a Word Game People Want to Play"*.

Letters are glowing nodes pinned on the surface of a slowly spinning 3D globe. Spell the
round's 10 target words, in order, by pressing letter keys — capture beams, orbit bonuses,
and a ticking clock make it a race.

## The twist (visible on screen)

- Each round deals **10 target words** (max 8 letters). The current word shows as empty
  slots in the HUD.
- Capture its letters **in order** with the A–Z keys: the nearest node with that letter
  lights up and fires a beam to the word slot.
- If the captured node is on the **camera-facing hemisphere** you earn an **ORBIT x2**
  bonus for that letter.
- If it is on the **far side**, the capture still counts but **costs 3 seconds** off the
  clock.
- Pressing a letter you don't need stuns the globe's spin for a moment and shakes the HUD
  (no points lost).
- Completing a word wraps it in a glowing ring around the globe, scores **10 × length +
  combo bonus**, and advances the combo meter (**x1…x5**).
- Rounds run for **150 seconds**; score and words completed show throughout.

## Controls

| Input | Action |
| --- | --- |
| `A`–`Z` | capture the nearest node with that letter |
| Mouse drag | rotate the globe manually |
| Mouse wheel | zoom in / out slightly |
| `Enter` | start / restart |
| `R` | restart anytime |

Everything runs with keyboard and mouse, offline, in desktop Chrome.

## How to run

```bash
node serve.ts            # serves game/ at http://localhost:8080
```

Then open http://localhost:8080 in a desktop Chrome. The game is plain static ES modules —
no build step, no network, no external fonts or images (letters are canvas-drawn; three.js is
vendored under `game/vendor/three/` and loaded only via the `import map` in `index.html`).

Screenshot scenes (deterministic, seedable) for tooling:

```
?shot=start&seed=1     title screen
?shot=play&seed=1      mid-round: nodes captured, slots partly filled, beams/rings
?shot=end&seed=1       end screen with score breakdown
```

## File map

```
game/
  index.html            page: three import map, canvas, HUD, start/end overlays
  vendor/three/         vendored three.js (three.module.min.js + three.core.min.js)
  src/
    main.js             entry point: wiring + render loop, ?shot/?seed handling
    globe.js            three.js scene: starfield, wireframe globe, letter-node sprites
    state.js            round state: timer, in-order capture, orbit/far-side, combo, score
    input.js            keyboard: A-Z capture, Enter/R restart
    hud.js              HUD DOM: score/combo/words, word slots, time ring, screens
    audio.js            procedural WebAudio blips (silent when unavailable)
    lexicon.js          120-word list, round dealing, weighted scatter helpers
    shots.js            deterministic ?shot=start|play|end screenshot scenes
    style.css           palette (deep green-teal / ivory / coral / cyan) + HUD styling
```

## Hand-in

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

writes `out/game/`, `out/screenshots/` and `out/dossier.json` for the judge.

## make.fun badges

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ajikaka77/orbitlex/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ajikaka77/orbitlex/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Play: `node serve.ts` then open http://localhost:8080. Built for [make.fun](https://make.fun).
