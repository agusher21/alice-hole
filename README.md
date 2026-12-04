# ALICE HOLE — the Rabbit House

A playable 3D game for the **Meshy Game On** campaign (Dec 4, 2026 – Jan 3,
2027): a public-domain remix of *Alice's Adventures in Wonderland* (1865).
Alice falls through a bright house that goes down forever — past bookshelves,
clocks, teapots and cupboards. Her Curiosity keeps her falling.

**Live:** https://alice-hole.vercel.app
**Repo:** https://github.com/agusher21/alice-hole

## How to play

| Input | Action |
|---|---|
| **Enter** | Start / restart |
| **WASD / Arrow keys** | Steer the fall |
| **Mouse** | Steer the fall |
| **Space / Click** | Curiosity pulse — repels the Cheshire Cat, costs 6 curiosity |
| **R** | Restart mid-run |

## The rules

- **Curiosity drains** as you fall (~0.65/s). At 0, the fall gets boring —
  game over: **TOO DULL**.
- **Teacups** (+14 curiosity) top you back up. Chain pickups for a combo (up to ×5).
- **Pocket watches** and **little keys** are worth +150 score each.
- **🍰 Eat Me cake — GROW:** Alice gets visibly bigger and falls faster —
  but her curiosity drains ×1.6 and she is a bigger target. Good for
  grabbing a wide path of teacups.
- **🧪 Drink Me bottle — SHRINK:** Alice gets visibly smaller, she falls a
  little slower — but her curiosity drains only ×0.55 and she is harder to
  hit. Good for slipping past the Cat and the card soldiers.
- **The Cheshire Cat** fades in and out. It can only hurt you while it is
  visible — a hit costs 12 curiosity, and its grin lingers a moment after it
  vanishes. A curiosity pulse scares it off.
- **Card soldiers** patrol in formation, marching in step. A hit costs 10 curiosity.
- **Floating doors and toppling book stacks** are solid obstacles (−6 curiosity).
- **The Wonderland Gate** — a giant door with a glowing keyhole — waits at
  **230 m**. Reach it before the fall gets boring. (+500 bonus.)

## What makes it different from Lumen Drift

Lumen Drift is a lantern-submersible in a dark neon reef: the light radius
is the game. Alice Hole v2 is the opposite world — a **bright, warm house
interior in full daylight**: wallpapered walls, bookshelves, framed pictures,
wood floors, sun motes. There is no darkness and no light radius; the meter
is a Curiosity bar in the HUD. Different player (Alice, not a vehicle), a
new core mechanic (grow/shrink — a visible size state with real trade-offs),
different predators (a fading Cat, marching card soldiers), a different
palette (cream / sage / dusty rose vs neon reef blues), and a different win
object (a door with a keyhole, not a coral arch).

**v1 note:** the first version fell down a dark earth/brick tunnel with a
lamp circle — too close to Lumen Drift's look. It was replaced in full by
the Rabbit House rework (Dec 4, 2026) under the distinct-theme rule: every
game gets its own world, background and feel at first sight.

## Animation (v3 run cycle)

Alice **runs** — she never slides. Articulated hips, knees, shoulders and
elbows: legs alternate with knee bend, arms swing opposite the legs, body
bobs on each step, dress and apron sway, hair bounces. The cycle speeds up
with the fall; **Grow** strides bigger, **Shrink** steps quicker and
smaller; a hit makes her flinch (tuck + fast burst). Card soldiers march
in step (legs alternate, arms swing); the Cheshire Cat bobs and sways its
tail while it waits. Character-animation rule: in every game, movement
must look normal and natural — never stiff, never a sliding mannequin.

## Style: low-poly (v3)

Alice and the whole Rabbit House are **low-poly**: faceted flat-shaded
geometry — low segment counts, `flatShading` on every material, chunky
geometric limbs, dress, hair, bookshelves, books, furniture and props.
Character and world read as one style. Bright daylight palette unchanged.

## Tech

- **three.js** (vendored in `vendor/`, no CDN at runtime) + UnrealBloom.
- Everything procedural: house shaft, furniture, Alice, creatures, audio.
- **Meshy slots:** `assets/heroes/` accepts Meshy GLBs — see `ASSETS.md`
  for the slot list and suggested prompts. The game runs fully without them.
- WebAudio synth: a music-box waltz + event chimes, zero audio files.
- Single static page — no build step, no backend, no keys.

## Run locally

```sh
# any static server from the project root, e.g.
npx serve .
# or
python3 -m http.server 8000
```

Open http://localhost:8000 — press Enter to fall. `?auto=1` starts a run
automatically (used by the screenshot/playtest tooling).

## Automation hooks (playtest / capture)

`window.__ALICE` exposes `state()`, `start()`, `setCuriosity(v)`, `warp(z)`,
`score()`, `setSize('grow'|'shrink'|'normal')`, `size()`, `forceCat()`,
`collectNearest('teacup'|'cake'|'bottle'|'watch'|'key')`, `sceneInfo()`.

## License

Game code: MIT. *Alice's Adventures in Wonderland* (1865) is public domain.
Meshy-generated models, when added, are CC BY 4.0 with attribution.
