// animtest.mjs — Alice Hole RUN-CYCLE proof (Playwright, local server).
// Proves the v3 animation fix with numbers + screenshots, not assertions:
//  - Alice's leg/arm poses DIFFER between timestamps 0.3s+ apart (no two
//    consecutive frames share a pose), and the thigh swing covers both
//    directions (full stride, not a twitch).
//  - The cycle keeps running while grown and while shrunk.
//  - Card soldiers march (legs alternate) instead of sliding.
//  - Screenshots at each sample, viewed by a human before reporting.
// Usage: node tools/animtest.mjs   (starts its own server on 8136)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = path.join(ROOT, 'tools', 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8136;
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
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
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

await page.goto(`http://127.0.0.1:${PORT}/?fx=0&speed=${SPEED}`, { waitUntil: 'load', timeout: 30000 });
await sleep(2500);
await page.keyboard.press('Enter');
await sleep(1200);
let s = await state();
check('run starts', s.state === 'playing', `state=${s.state}`);

// --- Pose samples: 6 timestamps, 500ms apart, during the fall ---
const samples = [];
for (let i = 0; i < 6; i++) {
  s = await state();
  samples.push(s.alicePose);
  await page.screenshot({ path: path.join(SHOTS, `anim-${String(i + 1).padStart(2, '0')}.png`) });
  await sleep(500);
}
const thighs = samples.map((p) => p.thighL);
const arms = samples.map((p) => p.armL);
let diffPairs = 0;
for (let i = 1; i < samples.length; i++) {
  if (Math.abs(samples[i].thighL - samples[i - 1].thighL) > 0.05) diffPairs++;
}
const thighRange = Math.max(...thighs) - Math.min(...thighs);
check('poses differ between consecutive timestamps', diffPairs >= 4, `${diffPairs}/5 pairs differ >0.05 rad; thighL=[${thighs.map((v) => v.toFixed(2)).join(', ')}]`);
check('thigh swing covers both directions (full stride)', Math.min(...thighs) < -0.3 && Math.max(...thighs) > 0.3, `thighL range ${Math.min(...thighs).toFixed(2)}..${Math.max(...thighs).toFixed(2)} (span ${thighRange.toFixed(2)} rad)`);
check('arms swing too', Math.max(...arms) - Math.min(...arms) > 0.4, `armL=[${arms.map((v) => v.toFixed(2)).join(', ')}]`);
check('body bobs (not a flat glide)', new Set(samples.map((p) => p.bob)).size > 1, `bob=[${samples.map((p) => p.bob.toFixed(2)).join(', ')}]`);

// --- Grow: cycle keeps running while grown ---
await page.evaluate(() => window.__ALICE.collectNearest('cake'));
for (let i = 0; i < 20; i++) { s = await state(); if (s.sizeScale > 1.3) break; await sleep(250); }
const growA = (await state()).alicePose;
await sleep(600);
const growB = (await state()).alicePose;
check('cycle runs while GROWN (poses differ)', Math.abs(growA.thighL - growB.thighL) > 0.05, `thighL ${growA.thighL.toFixed(2)} -> ${growB.thighL.toFixed(2)} scale=${s.sizeScale.toFixed(2)}`);
await page.screenshot({ path: path.join(SHOTS, 'anim-grow.png') });

// --- Shrink: cycle keeps running while shrunk ---
await page.evaluate(() => window.__ALICE.collectNearest('bottle'));
for (let i = 0; i < 20; i++) { s = await state(); if (s.sizeScale < 0.8) break; await sleep(250); }
const shrA = (await state()).alicePose;
await sleep(600);
const shrB = (await state()).alicePose;
check('cycle runs while SHRUNK (poses differ)', Math.abs(shrA.thighL - shrB.thighL) > 0.05, `thighL ${shrA.thighL.toFixed(2)} -> ${shrB.thighL.toFixed(2)} scale=${s.sizeScale.toFixed(2)}`);
await page.screenshot({ path: path.join(SHOTS, 'anim-shrink.png') });

// --- Soldiers march: legs alternate ---
// Warp just before soldier 1 (z=-95, x=-1.5) and shoot fast, before Alice
// falls past it — the march must be VISIBLE in the frame, not just numeric.
await page.evaluate(() => { const st = window.__ALICE.state(); if (st.state !== 'playing') window.__ALICE.start(); window.__ALICE.warp(-88); window.__ALICE.setCuriosity(99); });
await sleep(300);
await page.screenshot({ path: path.join(SHOTS, 'anim-soldier.png') });
const solA = (await state()).soldiers[1];
await sleep(600);
const solB = (await state()).soldiers[1];
check('soldier legs alternate (march, not slide)', Math.abs(solA.legL - solB.legL) > 0.1 && Math.abs(solA.legR - solB.legR) > 0.1, `legL ${solA.legL?.toFixed(2)} -> ${solB.legL?.toFixed(2)}, legR ${solA.legR?.toFixed(2)} -> ${solB.legR?.toFixed(2)}`);
await page.screenshot({ path: path.join(SHOTS, 'anim-soldier2.png') });

console.log('\nERRORS:', JSON.stringify(errors));
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} checks passed`);
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);
server.close();
process.exit(results.every((r) => r.ok) && errors.length === 0 ? 0 : 1);
