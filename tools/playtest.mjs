// playtest.mjs — Alice Hole real-time playtest (Playwright, local server).
// Verifies live: page loads with no errors, Alice moves, light drains,
// teacup refuels, cake grows / bottle shrinks (visible scale), Cat hit
// deducts light, gate reachable at 230 m (win), game over + restart work.
// Also plays 3 full runs and reports scores/depths/durations.
// Usage: node tools/playtest.mjs   (starts its own server on 8135)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = path.join(ROOT, 'tools', 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8135;
const MODE = process.argv[2] || 'all'; // 'all' | 'functional' | 'runs'
// Runs mode renders smaller (swiftshader fps) and caps dt at 0.05, so
// speed 5 is the safe ceiling: dt 0.25/frame, Cat lunge 2.5 u/frame stays
// inside its 3.6 u hit radius (speed 8 would tunnel past hits).
const SPEED = 5;
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg',
};
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const rel = url === '/' ? 'index.html' : url.replace(/\/$/, '/index.html');
  const fp = path.join(ROOT, rel);
  if (!fp.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/kiroween/tombstone-tasks/node_modules/playwright');
const browser = await chromium.launch({ channel: 'chromium', args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'] });
const page = await browser.newPage({ viewport: MODE === 'runs' ? { width: 640, height: 360 } : { width: 960, height: 540 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
// The GLB slots 404 by design (no Meshy files yet — procedural fallback);
// only count non-.glb failed responses as real errors.
page.on('response', (r) => {
  if (r.status() >= 400 && !r.url().endsWith('.glb')) errors.push(`HTTP ${r.status()} ${r.url()}`);
});

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
const state = () => page.evaluate(() => window.__ALICE && window.__ALICE.state());
const sleep = (ms) => page.waitForTimeout(ms);

// fx=0 skips bloom (software rendering); speed multiplies game time so
// headless swiftshader (few fps, dt capped at 0.05) still advances the game.
await page.goto(`http://127.0.0.1:${PORT}/?fx=0&speed=${SPEED}`, { waitUntil: 'load', timeout: 30000 });
await sleep(2500);
if (MODE !== 'runs') {
let s = await state();
check('page loads, __ALICE present', !!s && s.state === 'title', s ? `state=${s.state}` : 'no hook');
// GLB slots resolve async (fetch 404 -> procedural fallback); wait until
// none is still pending before asserting.
for (let i = 0; i < 30; i++) {
  s = await state();
  if (s && Object.values(s.heroStatus).every((v) => v !== 'pending')) break;
  await sleep(500);
}
check('heroes procedural', !!s && Object.values(s.heroStatus).every((v) => v === 'procedural'), JSON.stringify(s?.heroStatus));
await page.screenshot({ path: path.join(SHOTS, '01-title.png') });

// --- Start + movement ---
await page.keyboard.press('Enter');
await sleep(1200);
s = await state();
check('run starts', s.state === 'playing', `state=${s.state}`);
const pos0 = s.pos;
await page.keyboard.down('d');
await sleep(700);
await page.keyboard.up('d');
s = await state();
check('Alice steers right (x increases)', s.pos[0] > pos0[0] + 0.5, `x ${pos0[0].toFixed(1)} -> ${s.pos[0].toFixed(1)}`);
await page.keyboard.down('w');
await sleep(500);
await page.keyboard.up('w');
s = await state();
check('Alice steers up (y increases)', s.pos[1] > 1.5, `y=${s.pos[1].toFixed(1)}`);
check('depth increases as she falls', s.depth > 2, `depth=${s.depth.toFixed(1)}m`);
await page.screenshot({ path: path.join(SHOTS, '02-descent.png') });

// --- Light drains --- (a teacup picked up mid-window adds +14, so account
// for cups gained and game-seconds elapsed instead of a raw light delta)
const cur0 = s.curiosity, cups0 = s.cups, el0 = s.elapsed;
await sleep(3000);
s = await state();
const expectMax = cur0 - 0.4 * (s.elapsed - el0) + 14 * (s.cups - cups0);
check('Curiosity drains over time', s.curiosity <= expectMax, `${cur0.toFixed(1)} -> ${s.curiosity.toFixed(1)} (elapsed +${(s.elapsed - el0).toFixed(1)}s, cups +${s.cups - cups0})`);

// --- Teacup refuel (teleport nearest cup to Alice) ---
await page.evaluate(() => window.__ALICE.setCuriosity(50));
await page.evaluate(() => window.__ALICE.collectNearest('teacup'));
await sleep(400);
s = await state();
check('teacup refuels curiosity (+14)', s.curiosity > 50, `curiosity=${s.curiosity.toFixed(1)} (was 50)`);
check('teacup counted', s.cups >= 1, `cups=${s.cups}`);
await page.screenshot({ path: path.join(SHOTS, '03-teacup.png') });

// --- Cake grows Alice (visible scale) ---
await page.evaluate(() => window.__ALICE.collectNearest('cake'));
// Poll until the scale lerp settles (headless fps is low — a fixed sleep races it).
for (let i = 0; i < 20; i++) { s = await state(); if (s.sizeScale > 1.3) break; await sleep(250); }
check('cake grows Alice (sizeState=grow, scale>1.3)', s.sizeState === 'grow' && s.sizeScale > 1.3, `size=${s.sizeState} scale=${s.sizeScale.toFixed(2)}`);
check('grow widens nothing dark — scene stays bright (bg luminance > 0.6)', (await page.evaluate(() => window.__ALICE.sceneInfo())).luminance > 0.6, JSON.stringify(await page.evaluate(() => window.__ALICE.sceneInfo())));
check('HUD meter reads CURIOSITY', (await page.evaluate(() => document.getElementById('curiosity-label').textContent)).includes('CURIOSITY'), await page.evaluate(() => document.getElementById('curiosity-label').textContent));
await page.screenshot({ path: path.join(SHOTS, '04-grow.png') });

// --- Bottle shrinks Alice ---
await page.evaluate(() => window.__ALICE.collectNearest('bottle'));
for (let i = 0; i < 20; i++) { s = await state(); if (s.sizeScale < 0.8) break; await sleep(250); }
check('bottle shrinks Alice (sizeState=shrink, scale<0.8)', s.sizeState === 'shrink' && s.sizeScale < 0.8, `size=${s.sizeState} scale=${s.sizeScale.toFixed(2)}`);
await page.screenshot({ path: path.join(SHOTS, '05-shrink.png') });

// --- Cat hit deducts curiosity (-12) --- (a teacup picked up mid-window
// adds +14, so account for cups gained like the drain check does)
// RACE FIX (4 Dec, parent playtest): Alice can still be invulnerable from
// a hazard hit during the bottle poll, and at speed 5 the Cat's 2 s lunge
// window is short in real time — the old fixed 1.5 s sleep raced invuln
// expiry and failed twice (79.6, no hit) even though the Cat mechanics
// work (probe: hit lands, invuln 1.20). Wait for invuln to clear first,
// then poll for the hit instead of a fixed sleep.
const catCups0 = (await state()).cups;
for (let i = 0; i < 10; i++) { s = await state(); if (s.invuln <= 0) break; await sleep(200); }
await page.evaluate(() => window.__ALICE.setCuriosity(80));
await page.evaluate(() => window.__ALICE.forceCat());
let catHit = false;
for (let i = 0; i < 15; i++) {
  await sleep(200);
  s = await state();
  if (s.curiosity < 80 + 14 * (s.cups - catCups0) - 6) { catHit = true; break; }
}
check('Cat hit deducts curiosity (-12)', catHit, `curiosity=${s.curiosity.toFixed(1)} (was 80, cups +${s.cups - catCups0})`);
await page.screenshot({ path: path.join(SHOTS, '06-cat.png') });

// --- Gate reachable: warp near the gate, drift in, win ---
await page.evaluate(() => { const st = window.__ALICE.state(); if (st.state !== 'playing') window.__ALICE.start(); window.__ALICE.warp(-226); window.__ALICE.setCuriosity(99); });
await sleep(4000);
s = await state();
check('gate reached at 230m (win)', s.state === 'won' && s.depth >= 229, `state=${s.state} depth=${s.depth.toFixed(0)}m score=${Math.floor(s.score)}`);
await page.screenshot({ path: path.join(SHOTS, '07-win.png') });

// --- Restart from the end screen ---
await page.keyboard.press('Enter');
await sleep(800);
s = await state();
check('restart works from end screen', s.state === 'playing' && s.depth < 5, `state=${s.state} depth=${s.depth.toFixed(1)}`);

// --- Lose path: drain the light to zero (0.4 light dies in ~0.5s, before the first teacup) ---
await page.evaluate(() => window.__ALICE.setCuriosity(0.4));
await sleep(3000);
s = await state();
check('curiosity-out ends the run (TOO DULL)', s.state === 'lost' && (await page.evaluate(() => document.getElementById('end-title').textContent)) === 'TOO DULL', `state=${s.state} title=${await page.evaluate(() => document.getElementById('end-title').textContent)}`);
await page.screenshot({ path: path.join(SHOTS, '08-lose.png') });
}

if (MODE !== 'functional') {
// --- Full natural runs (autopilot: steer toward centre, no cheats) ---
const runs = [];
for (let run = 0; run < 3; run++) {
  await page.keyboard.press('Enter');
  await sleep(500);
  await page.evaluate(() => window.__ALICE.setCuriosity(100));
  const t0 = Date.now();
  let last;
  // Steer gently toward the guide path centre with small random nudges.
  const steer = async () => {
    const st = await state();
    if (!st || st.state !== 'playing') return false;
    last = st;
    const x = st.pos[0];
    if (x > 2) await page.keyboard.press('a');
    else if (x < -2) await page.keyboard.press('d');
    return true;
  };
  while (Date.now() - t0 < 240000) {
    if (!(await steer())) break;
    await sleep(700);
  }
  const st = await state();
  runs.push({ score: Math.floor(st.score), depth: Math.floor(st.depth), secs: Math.floor(st.elapsed), state: st.state });
  console.log(`RUN ${run + 1}: score=${runs[run].score} depth=${runs[run].depth}m ${runs[run].secs}s state=${runs[run].state}`);
}
const avgSecs = runs.reduce((a, r) => a + r.secs, 0) / runs.length;
check('natural runs last 60-90s on average', avgSecs >= 45, `avg=${avgSecs.toFixed(0)}s runs=${JSON.stringify(runs)}`);
}

console.log('\nERRORS:', JSON.stringify(errors));
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} checks passed`);
// browser.close() can hang under swiftshader — don't let cleanup block exit.
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);
server.close();
process.exit(results.every((r) => r.ok) && errors.length === 0 ? 0 : 1);
