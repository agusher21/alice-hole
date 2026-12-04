# ALICE HOLE — Meshy asset slots

The game ships with high-quality procedural three.js models so it is fully
playable today. Every creature and hero prop also has a **Meshy GLB drop-in
slot**: put a Meshy-generated `.glb` in `assets/heroes/` with the filename
below and the game swaps it in automatically — zero code changes (see
`src/creatures.js`: GLB first, procedural fallback, same `userData` contract).

All Meshy output is CC BY 4.0 — credit "Meshy" in the game credits + entry.

## Required slots (campaign minimum: at least ONE Meshy asset)

| Slot file | Role in the game | Suggested Meshy prompt |
|---|---|---|
| `cheshire-cat.glb` | The Cheshire Cat — predator, fades in/out, only dangerous while visible; its grin lingers after it vanishes | "Cheshire Cat from Alice in Wonderland, wide mischievous grin, purple and pink striped fur, floating, stylized 3D game character, no background" |
| `card-soldier.glb` | Queen's card soldier — patrols in formation, hit costs 10 light | "Playing card soldier from Alice in Wonderland, red heart suit, standing upright like a playing card, holding a spear, stylized 3D game character" |
| `caterpillar.glb` | The Caterpillar — decorative, sits on a mushroom mid-tunnel, smoking, bobbing | "Blue caterpillar from Alice in Wonderland sitting on a mushroom, hookah pipe, dreamy, stylized 3D game character" |
| `wonderland-gate.glb` | The Wonderland Gate — giant door with a keyhole at 230 m, the win condition | "Giant ornate golden door with a glowing keyhole, Wonderland style, magical, arch frame, 3D game asset" |
| `teapot.glb` | Floating teapot drifter (decorative, parallax layer) | "Whimsical teapot, Alice in Wonderland mad tea party style, teal and gold, 3D game prop" |
| `pocket-watch.glb` | Pocket watch — collectible (+150 score) and Alice's waist watch | "Ornate golden pocket watch, White Rabbit style, glowing face, 3D game prop" |
| `mushroom.glb` | Mushroom — decorative drifter + the Caterpillar's seat | "Red-capped mushroom with white dots, Alice in Wonderland, glossy, 3D game prop" |

## Notes

- **Meshy 6 Lite / 7.5** are fine — the game applies its own neon look
  (emissive materials + bloom) to white/untextured GLBs, so no Generate
  Texture step is needed.
- **Alice herself** is procedural on purpose: she must scale smoothly for the
  grow/shrink mechanic, and a rigged GLB would fight the scale transitions.
  Keep her procedural.
- **Teacups, cakes, bottles, keys, doors, books, cards** are small pickups /
  set dressing and are procedural by design — no Meshy slot needed.
- Current status: **all slots procedural** (no GLB files in `assets/heroes/`
  yet). The game is complete and playable as-is; swapping in Meshy GLBs is
  a visual upgrade, not a requirement to play.
- Credits available at build time: 331 (Meshy account tonibanzai, 4 Dec 2026).
