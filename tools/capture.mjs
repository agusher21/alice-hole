// capture.mjs — Alice Hole REAL motion footage (1280x720, 15fps).
// Same proven technique as Lumen Drift's capture-motion2.mjs: hijack the
// clock. Before page scripts run, override performance.now() with a fake
// clock and queue requestAnimationFrame callbacks. The driver steps the game
// 1/15 game-second at a time and screenshots after every step.
// Run: node tools/capture.mjs  (from the project root) — ~8 min.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'tools', 'video-frames');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8137;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png' };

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
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

// --- fake clock + manual rAF, installed before any page script runs ---
await page.addInitScript(() => {
  let fakeNow = 1000;
  const queue = [];
  window.__rafQueue = queue;
  performance.now = () => fakeNow;
  window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
  window.cancelAnimationFrame = () => {};
  window.__step = (ms) => {
    fakeNow += ms;
    const cb = queue.shift();
    if (!cb) return false;
    cb(fakeNow);
    return true;
  };
});

const state = () => page.evaluate(() => window.__ALICE && window.__ALICE.state());

async function captureScene(scene, frames) {
  const dir = path.join(OUT, scene);
  fs.mkdirSync(dir, { recursive: true });
  let stepped = 0;
  for (let i = 1; i <= frames; i++) {
    const ok = await page.evaluate(() => window.__step(1000 / 15));
    if (!ok) { console.log(`scene ${scene}: rAF queue empty at frame ${i}`); break; }
    stepped = i;
    const buf = await page.screenshot({ type: 'jpeg', quality: 82 });
    fs.writeFileSync(path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), buf);
  }
  console.log(`scene ${scene}: ${stepped} frames, state=${JSON.stringify(await state())}`);
  return stepped;
}

await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(3000);
await page.evaluate(() => window.__step(1000 / 15));
console.log('STATE after load:', JSON.stringify(await state()));

// S1 title card (still, for the zoompan title segment) — the title screen
await page.screenshot({ path: path.join(OUT, 'title.png') });

// S2 descent — start the run, fall 6 game-seconds (90 frames @15fps)
await page.evaluate(() => { window.__ALICE.start(); window.__ALICE.setCuriosity(99); });
await captureScene('descent', 90);

// S3 teacups — warp to the cup path, collect, ~4.5 game-seconds
await page.evaluate(() => { const s = window.__ALICE.state(); if (s.state !== 'playing') window.__ALICE.start(); window.__ALICE.warp(-28); window.__ALICE.setCuriosity(99); });
await captureScene('teacups', 68);

// S4 grow — warp to a cake, eat it, grown Alice falls, 5 game-seconds
await page.evaluate(() => { const s = window.__ALICE.state(); if (s.state !== 'playing') window.__ALICE.start(); window.__ALICE.warp(-58); window.__ALICE.setCuriosity(99); window.__ALICE.collectNearest('cake'); });
await captureScene('grow', 75);

// S5 shrink + Cat — warp near the Cat, drink, Cat fades in and lunges, 7 s
await page.evaluate(() => { const s = window.__ALICE.state(); if (s.state !== 'playing') window.__ALICE.start(); window.__ALICE.warp(-48); window.__ALICE.setCuriosity(99); window.__ALICE.collectNearest('bottle'); window.__ALICE.forceCat(); });
await captureScene('cat', 105);

// S6 gate — warp near the gate, drift in, win, 7 game-seconds
await page.evaluate(() => { const s = window.__ALICE.state(); if (s.state !== 'playing') window.__ALICE.start(); window.__ALICE.warp(-212); window.__ALICE.setCuriosity(99); });
await captureScene('gate', 105);

// S7 end card — the win screen, held
await page.screenshot({ path: path.join(OUT, 'win.png') });

console.log('ERRORS:', JSON.stringify(errors));
await browser.close();
server.close();
process.exit(0);
