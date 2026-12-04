// soldier-close.mjs — one-off close capture of a marching card soldier.
// Loads at speed=1 so Alice falls slowly and the soldier stays big in
// frame; two screenshots 400ms apart must show different leg poses.
// Usage: node tools/soldier-close.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = path.join(ROOT, 'tools', 'shots');
const PORT = 8138;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png' };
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
const state = () => page.evaluate(() => window.__ALICE && window.__ALICE.state());
const sleep = (ms) => page.waitForTimeout(ms);
await page.goto(`http://127.0.0.1:${PORT}/?fx=0&speed=1`, { waitUntil: 'load', timeout: 30000 });
await sleep(2500);
await page.keyboard.press('Enter');
await sleep(1000);
// Soldier 1 sits at z=-95, x=-1.5. Warp 3m behind it; at speed 1 Alice
// falls ~1.4m in the 300ms before the first shot, so it stays big.
await page.evaluate(() => { window.__ALICE.warp(-92); window.__ALICE.setCuriosity(99); });
await sleep(300);
const a = (await state()).soldiers[1];
await page.screenshot({ path: path.join(SHOTS, 'soldier-close-a.png') });
await sleep(450);
const b = (await state()).soldiers[1];
await page.screenshot({ path: path.join(SHOTS, 'soldier-close-b.png') });
console.log(`soldier1 legL ${a.legL} -> ${b.legL}, legR ${a.legR} -> ${b.legR}`);
console.log(`PASS march alternates: ${Math.abs(a.legL - b.legL) > 0.1 && Math.abs(a.legR - b.legR) > 0.1}`);
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);
server.close();
process.exit(0);
