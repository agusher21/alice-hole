# ALICE HOLE — down the rabbit hole

A playable 3D game for the **Meshy Game On** campaign (Dec 4, 2026 – Jan 3,
2027): a public-domain remix of *Alice's Adventures in Wonderland* (1865).
Alice falls down the rabbit hole. Her Wonderlight is her life.

**Live:** https://alice-hole.vercel.app (TBD — deploy in progress)
**Repo:** https://github.com/agusher21/alice-hole

## How to play

| Input | Action |
|---|---|
| **Enter** | Start / restart |
| **WASD / Arrow keys** | Steer the fall |
| **Mouse** | Aim the Wonderlight |
| **Space / Click** | Wonder pulse — repels the Cheshire Cat, costs 6 light |
| **R** | Restart mid-run |

## The rules

- **Wonderlight drains** as you fall (~0.85/s). At 0, the dark takes you.
- **Teacups** (+12 light) refuel you. Chain pickups for a combo (up to ×5).
- **Pocket watches** and **little keys** are worth +150 score each.
- **🍰 Eat Me cake — GROW:** Alice gets visibly bigger, her light radius
  grows ×1.5 and she falls faster — but her light drains ×1.6 and she is a
  bigger target. Good for grabbing a wide path of teacups.
- **🧪 Drink Me bottle — SHRINK:** Alice gets visibly smaller, her light
  radius tightens ×0.7, she falls a little slower — but her light drains
  only ×0.55 and she is harder to hit. Good for slipping past the Cat and
  the card soldiers.
- **The Cheshire Cat** fades in and out. It can only hurt you while it is
  visible — a hit costs 15 light, and its grin lingers a moment after it
  vanishes. A wonder pulse scares it off.
- **Card soldiers** patrol in formation. A hit costs 12 light.
- **Floating doors and thorn clusters** are solid obstacles (−8 light).
- **The Wonderland Gate** — a giant door with a glowing keyhole — waits at
  **230 m**. Reach it before your light runs out. (+500 bonus.)

## What makes it different from Lumen Drift

Lumen Drift is a lantern-submersible in a neon reef. Alice Hole is a falling
girl in a storybook hole: a different world (earth/brick tunnel shifting to
teal then gold/pink Wonderland), a different player (Alice, not a vehicle),
a new core mechanic (grow/shrink — a visible size state with real trade-offs),
different predators (a fading Cat, marching card soldiers), a different
palette, and a different win object (a door with a keyhole, not a coral arch).

## Tech

- **three.js** (vendored in `vendor/`, no CDN at runtime) + UnrealBloom.
- Everything procedural: tunnel, floating objects, Alice, creatures, audio.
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

`window.__ALICE` exposes `state()`, `start()`, `setLight(v)`, `warp(z)`,
`score()`, `setSize('grow'|'shrink'|'normal')`, `size()`, `forceCat()`,
`collectNearest('teacup'|'cake'|'bottle'|'watch'|'key')`.

## License

Game code: MIT. *Alice's Adventures in Wonderland* (1865) is public domain.
Meshy-generated models, when added, are CC BY 4.0 with attribution.
