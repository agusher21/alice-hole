// main.js — ALICE HOLE v2: the Rabbit House (Meshy Game On)
//
// Loop: title (attract) -> playing -> won / lost -> restart.
// Alice falls through a BRIGHT house shaft. Her Curiosity is her life: it
// drains as she falls, teacups refuel it, and the Wonderland Gate waits at
// 230 m. Eat Me cake grows her (faster fall, faster drain); Drink Me shrinks
// her (slower drain, smaller target). The Cheshire Cat only hunts while
// visible. v2 killed the v1 dark tunnel + light radius (the Lumen Drift
// look): the house is lit by daylight and the meter is a HUD bar only.
// CDP hooks: window.__ALICE = { state(), start(), setCuriosity(v), warp(z),
//   score(), setSize(s), forceCat(), collectNearest(kind) }
// URL param ?auto=1 starts the run automatically (for screenshot capture).

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld, TUNNEL } from './world.js';
import { createAlice } from './alice.js';
import {
  makeCheshire, makeCardSoldier, makeCaterpillar, makeGateDoor, makePottedPlant,
  glowTexture, heroStatus,
} from './creatures.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------------------
// Renderer / scene / composer
// ---------------------------------------------------------------------------
const container = $('game-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6ead0);
scene.fog = new THREE.FogExp2(0xf6ead0, 0.012);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(0, 4, 16);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.4, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const ambient = new THREE.AmbientLight(0xfff2d8, 1.6);
scene.add(ambient);
const hemi = new THREE.HemisphereLight(0xfff8e0, 0x9a8a6a, 0.9);
scene.add(hemi);

// ---------------------------------------------------------------------------
// World, Alice, creatures
// ---------------------------------------------------------------------------
const world = buildWorld(scene);
// Teapot/pocketWatch props are built synchronously (procedural) — their
// async GLB-first wrappers only run when a Meshy file is dropped in, so
// mark those slots resolved here instead of leaving them 'pending'.
heroStatus.teapot = 'procedural';
heroStatus.pocketWatch = 'procedural';
heroStatus.mushroom = 'procedural';
const alice = createAlice(scene);
const [caterpillar, gate] = await Promise.all([makeCaterpillar(), makeGateDoor()]);

// Cheshire Cats x2 — fade in and out; only dangerous while visible.
const cats = [];
for (let i = 0; i < 2; i++) {
  const c = await makeCheshire();
  const z0 = -55 - i * 75;
  c.position.set(i ? 6 : -6, 2 + i, z0);
  c.userData.home = new THREE.Vector3(c.position.x, c.position.y, z0);
  c.userData.mode = 'patrol';
  c.userData.timer = 0;
  c.userData.phase = i * 3.1;
  c.userData.visible = false;
  c.userData.opacity = 0;
  scene.add(c);
  cats.push(c);
}

// Card soldiers x4 — patrol in formation, one row each.
const soldiers = [];
{
  const soldierZ = [-60, -95, -140, -180];
  for (let i = 0; i < 4; i++) {
    const s = await makeCardSoldier();
    const x0 = [-4.5, -1.5, 1.5, 4.5][i];
    s.position.set(x0, 1.5, soldierZ[i]);
    s.userData.homeX = x0;
    s.userData.homeZ = soldierZ[i];
    s.userData.phase = i * 1.7;
    s.userData.stun = 0;
    scene.add(s);
    soldiers.push(s);
  }
}

// The Caterpillar on his potted plant, mid-house, decorative.
caterpillar.position.set(-7, -4.5, -115);
scene.add(caterpillar);
{
  const plant = makePottedPlant();
  plant.position.set(-7, -6.2, -115);
  plant.scale.setScalar(1.6);
  scene.add(plant);
}

// The Wonderland Gate — a giant door with a keyhole at the end of the hole.
gate.position.set(0, TUNNEL.floorY, TUNNEL.gateZ);
scene.add(gate);
const gateGlow = new THREE.PointLight(0xffd76a, 90, 45, 1.6);
gateGlow.position.set(0, TUNNEL.floorY + 6, TUNNEL.gateZ + 5);
scene.add(gateGlow);

// Lingering grins: when a Cat vanishes, its grin stays a moment.
const grins = [];
function spawnGrin(pos) {
  const g = new THREE.Group();
  const grinMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.8, transparent: true });
  const eyeMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x000000, emissive: 0xd8ff3a, emissiveIntensity: 3.0, transparent: true });
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 5, 8, Math.PI * 0.9), grinMat);
  grin.rotation.set(0, Math.PI / 2, Math.PI + 0.35);
  g.add(grin);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 5), eyeMat);
    eye.position.set(0.5, 0.35, s * 0.28);
    g.add(eye);
  }
  g.position.copy(pos);
  g.userData = { life: 0, max: 1.6 };
  scene.add(g);
  grins.push(g);
}

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------
const G = {
  state: 'title', // title | playing | won | lost
  curiosity: 100, // 0..100 — Curiosity: the single resource (HUD bar only)
  score: 0,
  combo: 1,
  comboTimer: 0,
  depth: 0,       // metres fallen (-z + 8)
  time: 0,
  elapsed: 0,
  invuln: 0,
  pulseCd: 0,
  shake: 0,
  cups: 0,
  sizeState: 'normal', // normal | grow | shrink
  markersFired: new Set(),
};

const PLAYER = {
  pos: new THREE.Vector3(0, 1.5, 8),
  speed: 4.6,     // forward fall, units/s — 230 m in ~50 s
  strafe: 8,
  vertical: 6.5,
};

// Size multipliers: grow = bigger + faster fall + faster drain + bigger
// target; shrink = smaller + slower fall + slower drain + smaller target.
const SIZE = {
  normal: { scale: 1, drain: 1.0, speed: 1.0, hitbox: 1.0 },
  grow: { scale: 1.45, drain: 1.6, speed: 1.12, hitbox: 1.35 },
  shrink: { scale: 0.62, drain: 0.55, speed: 0.85, hitbox: 0.7 },
};
const BASE_DRAIN = 0.65; // per second — tuned so a decent run reaches the gate (~50 s)

const keys = {};
const aim = { x: 0, y: 0 };
let mouseActiveUntil = 0; // mouse steers while it moved in the last 1.5 s
const bursts = [];

function burstAt(pos, color, scale) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.position.copy(pos);
  s.scale.setScalar(0.5);
  s.userData = { life: 0, max: 0.55, scale };
  scene.add(s);
  bursts.push(s);
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
const hudTop = $('hud-top');
const hint = $('hint');
const curiosityBar = $('curiosity-bar');
const curiosityNum = $('curiosity-num');
const sizeBadge = $('size-badge');
const scoreEl = $('score');
const depthEl = $('depth');
const cupsEl = $('cups');
const comboEl = $('combo');
const flashEl = $('flash');

function popup(text, color) {
  comboEl.textContent = text;
  comboEl.style.color = color;
  comboEl.style.opacity = 1;
  clearTimeout(popup._t);
  popup._t = setTimeout(() => { comboEl.style.opacity = 0; }, 1100);
}

function updateHUD() {
  const l = clamp(G.curiosity, 0, 100);
  curiosityBar.style.width = `${l}%`;
  curiosityBar.style.background = l > 50
    ? 'linear-gradient(90deg,#e86a92,#ffc46a)'
    : l > 25 ? 'linear-gradient(90deg,#d84a6a,#ffb347)' : 'linear-gradient(90deg,#b02a4a,#ff8a5e)';
  curiosityNum.textContent = `${Math.ceil(l)}`;
  scoreEl.textContent = Math.floor(G.score).toLocaleString('en-US');
  depthEl.textContent = `DEPTH ${Math.floor(G.depth)} m  ·  ${Math.floor(G.elapsed)}s`;
  cupsEl.textContent = `☕ TEACUPS ${G.cups}`;
  const label = G.sizeState === 'grow' ? 'SIZE · GROW 🍰' : G.sizeState === 'shrink' ? 'SIZE · SHRINK 🧪' : 'SIZE · NORMAL';
  sizeBadge.textContent = label;
  sizeBadge.className = G.sizeState === 'grow' ? 'grow' : G.sizeState === 'shrink' ? 'shrink' : '';
  sizeBadge.id = 'size-badge';
  if (G.combo > 1) {
    comboEl.textContent = `COMBO ×${G.combo}`;
    comboEl.style.opacity = 1;
  }
}

function flashScreen(color, opacity) {
  flashEl.style.background = color;
  flashEl.style.opacity = opacity;
  setTimeout(() => { flashEl.style.opacity = 0; }, 130);
}

// ---------------------------------------------------------------------------
// Flow
// ---------------------------------------------------------------------------
function resetRun() {
  G.curiosity = 100; G.score = 0; G.combo = 1; G.comboTimer = 0;
  G.depth = 0; G.time = 0; G.elapsed = 0; G.invuln = 0; G.pulseCd = 0; G.shake = 0;
  G.cups = 0; G.sizeState = 'normal'; G.markersFired = new Set();
  PLAYER.pos.set(0, 1.5, 8);
  alice.group.position.copy(PLAYER.pos);
  alice.setSizeState('normal');
  for (const it of world.collectibles) { it.userData.taken = false; it.visible = true; }
  cats.forEach((c, i) => {
    c.position.copy(c.userData.home);
    c.userData.mode = 'patrol';
    c.userData.timer = 0;
    c.userData.visible = false;
    c.userData.opacity = 0;
    if (c.userData.setOpacity) c.userData.setOpacity(0);
  });
  soldiers.forEach((s, i) => {
    s.position.set(s.userData.homeX, 1.5, s.userData.homeZ);
    s.userData.stun = 0;
  });
  
  updateHUD();
}

function startRun() {
  audio.initAudio();
  audio.sfxClick();
  resetRun();
  G.state = 'playing';
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  hudTop.style.display = 'flex';
  hint.style.display = 'block';
}

function endRun(won) {
  G.state = won ? 'won' : 'lost';
  $('end-title').textContent = won ? 'THE GATE OPENS' : 'TOO DULL';
  $('end-sub').textContent = won
    ? 'CURIOSITY CARRIED YOU HOME'
    : 'THE FALL GOT BORING';
  $('end-score').textContent =
    `SCORE ${Math.floor(G.score).toLocaleString('en-US')}  ·  DEPTH ${Math.floor(G.depth)} m  ·  ${Math.floor(G.elapsed)}s`;
  $('end-screen').classList.remove('hidden');
  hudTop.style.display = 'none';
  hint.style.display = 'none';
  if (won) { audio.sfxWin(); audio.sfxGate(); } else audio.sfxLose();
  audio.setDanger(0);
}

function setSize(s) {
  if (G.sizeState === s) return;
  G.sizeState = s;
  alice.setSizeState(s);
  if (s === 'grow') { audio.sfxGrow(); popup('🍰 EAT ME — YOU GREW!', '#ffd76a'); }
  else if (s === 'shrink') { audio.sfxShrink(); popup('🧪 DRINK ME — YOU SHRANK!', '#8ef0ff'); }
  else popup('SIZE · NORMAL', '#cfe8ff');
  updateHUD();
}

function doPulse() {
  if (G.state !== 'playing' || G.pulseCd > 0 || G.curiosity <= 8) return;
  G.curiosity -= 6;
  G.pulseCd = 1.5;
  audio.sfxPulse();
  burstAt(alice.group.position, 0xffc46a, 26);
  flashScreen('#ffc46a', 0.14);
  for (const c of cats) {
    const d = c.position.distanceTo(alice.group.position);
    if (d < 16) {
      const push = c.position.clone().sub(alice.group.position).normalize().multiplyScalar(20);
      c.position.add(push);
      c.userData.mode = 'stunned';
      c.userData.timer = 1.6;
      c.userData.visible = false;
      c.userData.opacity = 0;
      if (c.userData.setOpacity) c.userData.setOpacity(0);
    }
  }
  for (const s of soldiers) {
    const d = s.position.distanceTo(alice.group.position);
    if (d < 12) s.userData.stun = 1.2;
  }
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  if (e.key === 'Enter') {
    if (G.state === 'title' || G.state === 'won' || G.state === 'lost') startRun();
  }
  if (e.key === ' ') doPulse();
  if (e.key.toLowerCase() === 'r' && G.state === 'playing') startRun();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('mousemove', (e) => {
  aim.x = (e.clientX / window.innerWidth) * 2 - 1;
  aim.y = (e.clientY / window.innerHeight) * 2 - 1;
  mouseActiveUntil = performance.now() + 1500;
});
window.addEventListener('mousedown', () => { if (G.state === 'playing') doPulse(); });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// Per-frame update
// ---------------------------------------------------------------------------
const camTarget = new THREE.Vector3();
const camPos = new THREE.Vector3();
const DEPTH_MARKERS = [
  [50, '50 m — THE HOUSE KEEPS GOING DOWN'],
  [100, '100 m — BOOKSHELVES EVERYWHERE'],
  [150, '150 m — THE CAT IS WATCHING'],
  [200, '200 m — THE GATE IS NEAR'],
];

function collectItem(it) {
  const kind = it.userData.kind;
  it.userData.taken = true;
  it.visible = false;
  if (kind === 'teacup') {
    G.curiosity = clamp(G.curiosity + 14, 0, 100);
    G.cups += 1;
    G.combo = Math.min(G.combo + (G.comboTimer > 0 ? 1 : 0), 5);
    G.comboTimer = 3.5;
    const pts = 100 * G.combo;
    G.score += pts;
    burstAt(it.position, 0xffb3d9, 6);
    audio.sfxPickup(G.combo);
    popup(`+${pts}  ·  ☕ TEACUP ×${G.combo}`, '#ffb3d9');
  } else if (kind === 'watch') {
    G.score += 150;
    burstAt(it.position, 0xffd76a, 5);
    audio.sfxWatch();
    popup('+150  ·  ⌚ POCKET WATCH', '#ffd76a');
  } else if (kind === 'key') {
    G.score += 150;
    burstAt(it.position, 0xffd76a, 5);
    audio.sfxWatch();
    popup('+150  ·  🗝️ LITTLE KEY', '#ffd76a');
  } else if (kind === 'cake') {
    G.score += 50;
    burstAt(it.position, 0xff8ab0, 8);
    setSize('grow');
  } else if (kind === 'bottle') {
    G.score += 50;
    burstAt(it.position, 0x46a8ff, 8);
    setSize('shrink');
  }
}

function hitPlayer(dmg, label) {
  if (G.invuln > 0) return;
  G.curiosity = clamp(G.curiosity - dmg, 0, 100);
  G.invuln = 1.2;
  G.shake = 0.9;
  G.combo = 1;
  alice.flinch(); // tuck + fast cycle burst on a hit (v3)
  flashScreen('#ff2a7a', 0.3);
  audio.sfxHit();
  popup(`−${dmg}  ·  ${label}`, '#ff6a8a');
  if (G.curiosity <= 0) endRun(false);
}

function updatePlaying(dt) {
  G.elapsed += dt;
  G.time += dt;
  const sz = SIZE[G.sizeState];

  // --- Movement: auto-fall + steer (keys, or mouse when no key held) ---
  const mx = (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
  const my = (keys['w'] || keys['arrowup'] ? 1 : 0) + (keys['s'] || keys['arrowdown'] ? -1 : 0);
  PLAYER.pos.x = clamp(PLAYER.pos.x + mx * PLAYER.strafe * dt, -TUNNEL.halfWidth + 2, TUNNEL.halfWidth - 2);
  PLAYER.pos.y = clamp(PLAYER.pos.y + my * PLAYER.vertical * dt, TUNNEL.floorY + 1.5, TUNNEL.ceilY - 1.5);
  if (mx === 0 && my === 0 && performance.now() < mouseActiveUntil) {
    const tx = aim.x * 10;
    const ty = 1.5 + (-aim.y) * 6;
    PLAYER.pos.x = clamp(PLAYER.pos.x + (tx - PLAYER.pos.x) * Math.min(1, dt * 2.5), -TUNNEL.halfWidth + 2, TUNNEL.halfWidth - 2);
    PLAYER.pos.y = clamp(PLAYER.pos.y + (ty - PLAYER.pos.y) * Math.min(1, dt * 2.5), TUNNEL.floorY + 1.5, TUNNEL.ceilY - 1.5);
  }
  PLAYER.pos.z -= PLAYER.speed * sz.speed * dt;
  alice.group.position.copy(PLAYER.pos);
  alice.group.rotation.z = lerp(alice.group.rotation.z, -mx * 0.22, dt * 6);
  alice.group.rotation.x = lerp(alice.group.rotation.x, my * 0.14, dt * 6);

  // --- Curiosity: the single resource ---
  G.curiosity -= BASE_DRAIN * sz.drain * dt;
  if (G.curiosity <= 0) { G.curiosity = 0; endRun(false); return; }
  
  audio.setDanger(G.curiosity < 35 ? 1 - G.curiosity / 35 : 0);

  if (G.comboTimer > 0) {
    G.comboTimer -= dt;
    if (G.comboTimer <= 0) G.combo = 1;
  }
  if (G.pulseCd > 0) G.pulseCd -= dt;
  if (G.invuln > 0) G.invuln -= dt;

  // --- Depth + score trickle + markers ---
  G.depth = Math.max(G.depth, -PLAYER.pos.z + 8);
  G.score += PLAYER.speed * sz.speed * dt * 0.6;
  for (const [d, text] of DEPTH_MARKERS) {
    if (G.depth >= d && !G.markersFired.has(d)) {
      G.markersFired.add(d);
      popup(text, '#8ef0ff');
    }
  }

  // --- Collectibles ---
  const hitbox = 1.2 * sz.hitbox;
  for (const it of world.collectibles) {
    if (it.userData.taken) continue;
    if (it.position.distanceTo(alice.group.position) < 2.6 + hitbox * 0.5) collectItem(it);
  }

  // --- Cheshire Cats: fade cycle, lunge, hit ---
  for (const c of cats) {
    const toPlayer = alice.group.position.clone().sub(c.position);
    const dist = toPlayer.length();
    c.userData.timer -= dt;
    const cycle = (G.time + c.userData.phase) % 6;
    const wasVisible = c.userData.visible;
    let targetOp = 0;
    if (c.userData.forceVisible > 0) {
      c.userData.forceVisible -= dt;
      targetOp = 1;
    } else if (c.userData.mode === 'stunned') {
      targetOp = 0;
      if (c.userData.timer <= 0) c.userData.mode = 'patrol';
    } else if (cycle < 3.5) {
      targetOp = 1;
    } else if (cycle < 5) {
      targetOp = 1 - (cycle - 3.5) / 1.5;
    } else {
      targetOp = 0;
    }
    c.userData.visible = targetOp > 0.6;
    if (wasVisible && !c.userData.visible) spawnGrin(c.position);
    c.userData.opacity += (targetOp - c.userData.opacity) * Math.min(1, dt * 3);
    c.userData._op = c.userData.opacity;
    if (c.userData.setOpacity) c.userData.setOpacity(Math.max(0.02, c.userData.opacity));
    if (c.userData.visible && c.userData.mode !== 'lunge' && dist < 11 && G.time > (c.userData.coolUntil || 0)) {
      c.userData.mode = 'lunge';
      c.userData.timer = 1.2;
      audio.sfxCat();
    } else if (c.userData.mode === 'lunge') {
      c.position.add(toPlayer.normalize().multiplyScalar(10 * dt));
      if (c.userData.timer <= 0) { c.userData.mode = 'patrol'; c.userData.timer = 2.0; }
    } else if (c.userData.mode === 'patrol') {
      const t = G.time + c.userData.phase;
      c.position.x = c.userData.home.x + Math.sin(t * 0.5) * 5;
      c.position.y = c.userData.home.y + Math.sin(t * 0.8) * 1.8;
      c.position.z = c.userData.home.z + Math.sin(t * 0.3) * 4;
    }
    const look = dist < 20 ? alice.group.position : c.position.clone().add(new THREE.Vector3(0, 0, 6));
    c.lookAt(look);
    if (c.userData.visible && dist < 2.4 * sz.hitbox + 1.2 && G.invuln <= 0) {
      hitPlayer(12, 'CHESHIRE CAT!');
      c.position.add(c.position.clone().sub(alice.group.position).normalize().multiplyScalar(9));
      c.userData.mode = 'patrol';
      c.userData.timer = 2.5;
      // One hit per pass: without this the Cat re-lunges the very next
      // frame (the lunge trigger never checked the timer) and hits twice
      // for -24 before Alice can fall past it.
      c.userData.coolUntil = G.time + 3;
      if (G.state !== 'playing') return;
    }
    if (c.userData.update) c.userData.update(dt, G.time + c.userData.phase);
  }

  // --- Card soldiers: formation patrol, hit ---
  for (const s of soldiers) {
    if (s.userData.stun > 0) {
      s.userData.stun -= dt;
    } else {
      const t = G.time + s.userData.phase;
      s.position.x = s.userData.homeX + Math.sin(t * 0.6) * 3.5;
      s.position.y = 1.5 + Math.sin(t * 1.1) * 0.8;
    }
    const d = s.position.distanceTo(alice.group.position);
    if (d < 1.6 * sz.hitbox + 1.2 && G.invuln <= 0) {
      hitPlayer(10, 'CARD SOLDIER!');
      s.position.x += (s.position.x > alice.group.position.x ? 3 : -3);
      if (G.state !== 'playing') return;
    }
    if (s.userData.update) s.userData.update(dt, G.time + s.userData.phase);
  }

  // --- Floating doors: solid obstacles ---
  for (const d of world.doors) {
    if (d.position.distanceTo(alice.group.position) < 2.4 && G.invuln <= 0) {
      hitPlayer(6, 'A DOOR IN THE WAY!');
      PLAYER.pos.z += 3;
      if (G.state !== 'playing') return;
    }
  }
  // --- Book stacks: toppling piles jutting into the path ---
  for (const th of world.bookSpots) {
    if (th.pos.distanceTo(alice.group.position) < th.radius + 1.0 * sz.hitbox && G.invuln <= 0) {
      hitPlayer(6, 'BOOK STACK!');
      if (G.state !== 'playing') return;
    }
  }

  // --- Caterpillar + gate idle animation ---
  if (caterpillar.userData.update) caterpillar.userData.update(dt, G.time);
  if (gate.userData.update) gate.userData.update(dt, G.time);

  // --- Gate: win ---
  if (PLAYER.pos.z <= TUNNEL.gateZ + 6) {
    G.score += 500;
    endRun(true);
    return;
  }

  // --- Lingering grins fade ---
  for (let i = grins.length - 1; i >= 0; i--) {
    const gr = grins[i];
    gr.userData.life += dt;
    const f = gr.userData.life / gr.userData.max;
    if (f >= 1) {
      scene.remove(gr);
      grins.splice(i, 1);
    } else {
      gr.traverse((m) => { if (m.isMesh) m.material.opacity = 0.9 * (1 - f); });
    }
  }

  // --- Depth palette: browns -> teal -> gold/pink ---
  world.applyDepthPalette(G.depth / 230, scene, scene.fog, ambient);

  // --- Camera: chase + mouse parallax + shake ---
  // v3: closer than v2 (z +8.0 not +10.5) so Alice's run cycle reads
  // clearly in frame — the fix is only real if a human can SEE her legs.
  camTarget.set(PLAYER.pos.x * 0.55 + aim.x * 1.6, PLAYER.pos.y * 0.55 + 1.0 - aim.y * 1.0, PLAYER.pos.z - 6);
  camPos.set(
    PLAYER.pos.x * 0.75 + aim.x * 1.2,
    PLAYER.pos.y + 2.9 - aim.y * 0.8,
    PLAYER.pos.z + 8.0,
  );
  camera.position.lerp(camPos, Math.min(1, dt * 4));
  camera.lookAt(camTarget);
  if (G.shake > 0) {
    G.shake = Math.max(0, G.shake - dt * 1.8);
    camera.position.x += (Math.random() - 0.5) * G.shake * 0.7;
    camera.position.y += (Math.random() - 0.5) * G.shake * 0.7;
  }
}

function updateTitle(dt) {
  G.time += dt;
  const t = G.time * 0.12;
  camera.position.set(6.5 + Math.sin(t) * 1.5, 4 + Math.sin(t * 0.7) * 0.6, 15);
  camera.lookAt(0, 1.5, -10);
  alice.group.position.set(Math.sin(t * 0.8) * 2, 1.5 + Math.sin(t * 1.3) * 0.4, 8);

  alice.update(dt, G.time, aim, 3.2); // title: gentle jog in place
  if (gate.userData.update) gate.userData.update(dt, G.time);
  if (caterpillar.userData.update) caterpillar.userData.update(dt, G.time);
}

function updateBursts(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.userData.life += dt;
    const f = b.userData.life / b.userData.max;
    if (f >= 1) {
      scene.remove(b);
      b.material.dispose();
      bursts.splice(i, 1);
    } else {
      b.scale.setScalar(0.5 + f * b.userData.scale);
      b.material.opacity = 0.9 * (1 - f);
    }
  }
}

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
// Test hooks (URL params, default off): ?fx=0 skips the bloom composer
// (software rendering), ?speed=N multiplies game time for automation.
const PARAMS = new URLSearchParams(location.search);
const FX_ON = PARAMS.get('fx') !== '0';
const SPEED = Math.max(0.5, Math.min(16, parseFloat(PARAMS.get('speed') || '1') || 1));

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05) * SPEED;
  const t = clock.elapsedTime;
  world.update(dt, t, G.depth / 230);
  // Run cycle follows fall speed (title: gentle jog in place).
  alice.update(dt, t, aim, G.state === 'playing' ? PLAYER.speed * SIZE[G.sizeState].speed : 3.2);
  if (G.state === 'playing') updatePlaying(dt);
  else if (G.state === 'title') updateTitle(dt);
  updateBursts(dt);
  if (G.state === 'playing') updateHUD();
  if (FX_ON) composer.render();
  else renderer.render(scene, camera);
}

alice.group.position.copy(PLAYER.pos);

animate();

// ---------------------------------------------------------------------------
// CDP / automation hooks (screenshots + playtest)
// ---------------------------------------------------------------------------
window.__ALICE = {
  state: () => ({
    ...G, heroStatus, pos: PLAYER.pos.toArray(),
    sizeScale: alice.sizeScale, lightRadius: alice.lightRadius,
    alicePose: alice.pose(),
    soldiers: soldiers.map((s) => ({
      legL: s.userData.legL ? +s.userData.legL.rotation.x.toFixed(2) : null,
      legR: s.userData.legR ? +s.userData.legR.rotation.x.toFixed(2) : null,
    })),
    cats: cats.map((c) => ({ visible: c.userData.visible, opacity: +c.userData.opacity.toFixed(2), mode: c.userData.mode, pos: c.position.toArray().map((v) => +v.toFixed(1)) })),
  }),
  start: () => startRun(),
  setCuriosity: (v) => { G.curiosity = clamp(v, 0, 100); },
  setLight: (v) => { G.curiosity = clamp(v, 0, 100); }, // v1 alias
  // Brightness probe for the playtest: background luminance must read
  // bright (v1's dark tunnel was ~0.05; the house is ~0.9).
  sceneInfo: () => {
    const c = scene.background;
    const lum = (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b);
    return { bg: '#' + c.getHexString(), luminance: +lum.toFixed(2), ambient: +ambient.intensity.toFixed(2) };
  },
  warp: (z) => { PLAYER.pos.z = z; alice.group.position.copy(PLAYER.pos); },
  score: () => Math.floor(G.score),
  setSize: (s) => setSize(s),
  size: () => G.sizeState,
  forceCat: () => {
    const c = cats[0];
    c.position.set(PLAYER.pos.x + 2, PLAYER.pos.y, PLAYER.pos.z - 6);
    c.userData.visible = true;
    c.userData.opacity = 1;
    c.userData._op = 1;
    c.userData.forceVisible = 2.5;
    if (c.userData.setOpacity) c.userData.setOpacity(1);
    c.userData.mode = 'lunge';
    c.userData.timer = 2;
  },
  collectNearest: (kind) => {
    const list = kind === 'teacup' ? world.teacups : kind === 'cake' ? world.cakes : kind === 'bottle' ? world.bottles : kind === 'watch' ? world.watches : world.keys;
    const it = list.find((x) => !x.userData.taken);
    if (!it) return false;
    it.position.copy(alice.group.position);
    // The bob in world.update resets y to baseY every frame — pin baseY
    // to Alice's height or the teleported item snaps away and never collides.
    it.userData.baseY = alice.group.position.y;
    return true;
  },
  // Debug: hide/show scene objects by name (shafts, shell, beam).
  hide(name) {
    let n = 0;
    scene.traverse(o => { if (o.name === name) { o.visible = false; n++; } });
    return n;
  },
  show(name) {
    let n = 0;
    scene.traverse(o => { if (o.name === name) { o.visible = true; n++; } });
    return n;
  },
};

if (new URLSearchParams(location.search).get('auto') === '1') {
  setTimeout(startRun, 800);
}

console.log('[ALICE HOLE] booted — heroes:', JSON.stringify(heroStatus));
