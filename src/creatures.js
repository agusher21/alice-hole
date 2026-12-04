// creatures.js — Wonderland creatures & props (ALICE HOLE)
// LOW-POLY (v3 update): all procedural heroes and props are faceted
// flat-shaded geometry — low segment counts, flatShading on every standard
// material — in the same visual language as Alice and the house, so
// character and world read as one style.
//
// ONE clean seam for every Meshy slot (same pattern as Lumen Drift's heroes):
//   makeX() tries assets/heroes/<name>.glb via GLTFLoader first.
//   If the GLB is absent (404) or fails to parse, a procedural stand-in is
//   built instead. When Meshy GLBs land in assets/heroes/, they drop in with
//   ZERO code changes — same returned Group shape, same userData contract.
//
// Contract: every Group carries
//   group.userData.kind     — 'cheshire' | 'cardSoldier' | 'caterpillar' |
//                             'gateDoor' | 'teapot' | 'pocketWatch' | 'mushroom'
//   group.userData.source   — 'glb' | 'procedural'
//   group.userData.radius   — collision radius (world units)
//   group.userData.update   — optional (dt, t) animation hook
//
// Attribution: Meshy free-plan output is CC BY 4.0 — when GLBs are swapped
// in, credit "Meshy" in the game credits + entry (see ASSETS.md).

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const HERO_DIR = new URL('../assets/heroes/', import.meta.url).href;

export const heroStatus = {
  cheshire: 'pending',
  cardSoldier: 'pending',
  caterpillar: 'pending',
  gateDoor: 'pending',
  teapot: 'pending',
  pocketWatch: 'pending',
  mushroom: 'pending',
};

const loader = new GLTFLoader();
const glbCache = new Map();
function tryLoadGLB(file) {
  if (!glbCache.has(file)) {
    glbCache.set(file, new Promise((resolve) => {
      loader.load(`${HERO_DIR}${file}`, (gltf) => resolve(gltf.scene), undefined, () => resolve(null));
    }));
  }
  return glbCache.get(file);
}

// Shared radial-glow sprite texture (one canvas, reused everywhere).
let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}

export function makeGlowSprite(color, scale) {
  const m = new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(scale);
  return s;
}

function tag(group, kind, radius, source) {
  group.userData.kind = kind;
  group.userData.source = source;
  group.userData.radius = radius;
  heroStatus[kind] = source;
  return group;
}

// ---------------------------------------------------------------------------
// Small props (procedural only — they are set dressing / pickups)
// ---------------------------------------------------------------------------

export function makeTeacup() {
  const g = new THREE.Group();
  const cupMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2e8d8, emissive: 0xffb3d9, emissiveIntensity: 0.7, roughness: 0.3 });
  const teaMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x3a1c08, emissive: 0x8a5a20, emissiveIntensity: 0.9, roughness: 0.2 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.4, 6), cupMat);
  g.add(cup);
  const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 6), teaMat);
  tea.position.y = 0.17;
  g.add(tea);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 5, 8, Math.PI), cupMat);
  handle.position.set(0.36, 0, 0);
  handle.rotation.z = -Math.PI / 2;
  g.add(handle);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 6), cupMat);
  saucer.position.y = -0.23;
  g.add(saucer);
  const glow = makeGlowSprite(0xffb3d9, 2.0);
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

export function makePocketWatchProp() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.85, roughness: 0.25, emissive: 0xffc46a, emissiveIntensity: 0.5 });
  const faceMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf8f4e8, emissive: 0xfff2c0, emissiveIntensity: 0.7, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 6), gold);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.36, 8), faceMat);
  face.position.z = 0.07;
  g.add(face);
  const handMat = new THREE.MeshBasicMaterial({ color: 0x1a1a22 });
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.01), handMat);
  h1.position.set(0, 0.08, 0.08);
  h1.rotation.z = 0.5;
  g.add(h1);
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.01), handMat);
  h2.position.set(0.06, 0.02, 0.08);
  h2.rotation.z = -1.2;
  g.add(h2);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 6), gold);
  crown.position.y = 0.48;
  g.add(crown);
  const glow = makeGlowSprite(0xffc46a, 2.2);
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

export function makeKeyProp() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xd8b23a, metalness: 0.85, roughness: 0.25, emissive: 0xffd76a, emissiveIntensity: 0.8 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 5, 8), gold);
  g.add(bow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), gold);
  shaft.position.y = -0.6;
  g.add(shaft);
  for (const y of [-0.85, -1.0]) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.08), gold);
    tooth.position.set(0.12, y, 0);
    g.add(tooth);
  }
  const glow = makeGlowSprite(0xffd76a, 2.0);
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

export function makeCake() {
  const g = new THREE.Group();
  const cakeMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xd86a92, emissive: 0xa03a62, emissiveIntensity: 0.5, roughness: 0.6 });
  const frostMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xfff2f6, emissive: 0xffb3d9, emissiveIntensity: 0.5, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.4, 6), cakeMat);
  g.add(body);
  const frost = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 5, 8), frostMat);
  frost.rotation.x = Math.PI / 2;
  frost.position.y = 0.2;
  g.add(frost);
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 5),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc02030, emissive: 0xff3040, emissiveIntensity: 1.2 }));
  cherry.position.y = 0.32;
  g.add(cherry);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 6), frostMat);
  plate.position.y = -0.23;
  g.add(plate);
  const glow = makeGlowSprite(0xff8ab0, 2.4);
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

export function makeBottle() {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({ flatShading: true,
    color: 0x2a7fd8, emissive: 0x2a7fd8, emissiveIntensity: 0.7,
    transparent: true, opacity: 0.75, roughness: 0.15, metalness: 0.1,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.7, 6), glassMat);
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.35, 6), glassMat);
  neck.position.y = 0.5;
  g.add(neck);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0x8a6a3a, roughness: 0.9 }));
  cork.position.y = 0.72;
  g.add(cork);
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.02),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf8f4e8, emissive: 0xfff2c0, emissiveIntensity: 0.5 }));
  label.position.set(0, -0.05, 0.28);
  g.add(label);
  const glow = makeGlowSprite(0x46a8ff, 2.2);
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

export function makeDoorProp() {
  const g = new THREE.Group();
  const panelMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x14524a, emissive: 0x0e3a34, emissiveIntensity: 0.6, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.7, roughness: 0.3, emissive: 0xffd76a, emissiveIntensity: 0.4 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 0.16), panelMat);
  g.add(panel);
  for (const [x, y, w, h] of [[0, 1.32, 1.9, 0.12], [0, -1.32, 1.9, 0.12], [-0.88, 0, 0.12, 2.75], [0.88, 0, 0.12, 2.75]]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), trimMat);
    trim.position.set(x, y, 0);
    g.add(trim);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 5), trimMat);
  knob.position.set(0.6, 0, 0.14);
  g.add(knob);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  hole.position.set(0, 0.35, 0.09);
  g.add(hole);
  return g;
}

export function makeBookProp() {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x7a1e2e, roughness: 0.7 });
  const pageMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2ecd8, roughness: 0.9 });
  for (const s of [-1, 1]) {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.9), coverMat);
    cover.position.set(s * 0.33, 0.08, 0);
    cover.rotation.z = s * 0.28;
    g.add(cover);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.82), pageMat);
    pages.position.set(s * 0.3, 0.13, 0);
    pages.rotation.z = s * 0.28;
    g.add(pages);
  }
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), coverMat);
  spine.rotation.x = Math.PI / 2;
  g.add(spine);
  return g;
}

export function makeCardProp(red = true) {
  const g = new THREE.Group();
  const cardMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf8f4e8, roughness: 0.6, side: THREE.DoubleSide });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.04), cardMat);
  g.add(card);
  const pipMat = new THREE.MeshBasicMaterial({ color: red ? 0xd02030 : 0x1a1a22, side: THREE.DoubleSide });
  const pip = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8), pipMat);
  pip.position.z = 0.03;
  g.add(pip);
  const pip2 = pip.clone();
  pip2.position.z = -0.03;
  pip2.rotation.y = Math.PI;
  g.add(pip2);
  return g;
}

export function makeMushroomProp(scale = 1) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.3 * scale, 0.7 * scale, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xe8dcc0, roughness: 0.8 }));
  stem.position.y = 0.35 * scale;
  g.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62 * scale, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc02030, emissive: 0x80202e, emissiveIntensity: 0.5, roughness: 0.5 }));
  cap.position.y = 0.68 * scale;
  g.add(cap);
  const dotMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xffffff, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07 * scale, 7, 5), dotMat);
    dot.position.set(Math.cos(a) * 0.38 * scale, (0.95 + (i % 2) * 0.12) * scale, Math.sin(a) * 0.38 * scale);
    g.add(dot);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Procedural heroes (used until the Meshy GLBs arrive)
// ---------------------------------------------------------------------------

function proceduralCheshire() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x7a3aaa, emissive: 0x6a3aaa, emissiveIntensity: 0.7, roughness: 0.8, transparent: true });
  const stripeMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xd86ad8, emissive: 0xb44ac0, emissiveIntensity: 1.6, roughness: 0.7, transparent: true });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.05, 7, 5), bodyMat);
  body.scale.set(1.5, 0.9, 0.85);
  g.add(body);
  // Pink stripes: three bands around the body.
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.0 - i * 0.12, 0.09, 5, 8), stripeMat);
    band.position.x = -0.7 + i * 0.7;
    band.rotation.y = Math.PI / 2;
    band.scale.set(1, 1, 0.9);
    g.add(band);
  }
  // Head: round, with tall ears and the famous grin.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 7, 5), bodyMat);
  head.position.set(1.55, 0.35, 0);
  g.add(head);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 6), bodyMat);
    ear.position.set(1.5, 1.05, s * 0.35);
    ear.rotation.z = -0.2;
    g.add(ear);
  }
  // Eyes: big glowing yellow-green.
  const eyeMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x000000, emissive: 0xd8ff3a, emissiveIntensity: 3.5, transparent: true });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 5), eyeMat);
    eye.position.set(2.05, 0.55, s * 0.28);
    g.add(eye);
  }
  // The grin: a wide white arc (torus segment) — the part that lingers.
  const grinMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.6, transparent: true });
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 5, 8, Math.PI * 0.9), grinMat);
  grin.position.set(2.18, 0.18, 0);
  grin.rotation.set(0, Math.PI / 2, Math.PI + 0.35);
  g.add(grin);
  // Tail: long curving striped tail.
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.16, 5, 8, Math.PI * 1.2), stripeMat);
  tail.position.set(-1.5, 0.35, 0);
  tail.rotation.z = 0.6;
  g.add(tail);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 5), stripeMat);
  tailTip.position.set(-2.2, 1.05, 0);
  g.add(tailTip);
  const glow = makeGlowSprite(0xb44ac0, 4.6);
  g.add(glow);
  g.userData.glow = glow;
  g.userData.grin = grin;
  g.userData.inner = null; // set below, once the inner group exists
  g.userData.setOpacity = (o) => {
    g.traverse((m) => {
      if (m.isMesh && m.material && m.material.transparent) m.material.opacity = o;
    });
    glow.material.opacity = o * 0.7;
  };
  g.userData.update = (dt, t) => {
    // Tail sway (as before) + a slow float bob so the Cat never sits
    // frozen while it waits — the bob rides the inner group so it never
    // fights main.js, which drives the outer group position.
    tail.rotation.z = 0.6 + Math.sin(t * 1.8) * 0.25;
    glow.material.opacity = (g.userData._op ?? 1) * (0.55 + Math.sin(t * 2.6) * 0.15);
    const inner = g.userData.inner;
    if (inner) {
      inner.position.y = Math.sin(t * 1.1) * 0.18;
      inner.rotation.z = Math.sin(t * 0.7) * 0.04;
    }
  };
  const inner = new THREE.Group();
  while (g.children.length) inner.add(g.children[0]);
  inner.rotation.y = -Math.PI / 2;
  g.add(inner);
  g.userData.inner = inner;
  return g;
}

function proceduralCardSoldier() {
  const g = new THREE.Group();
  const cardMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf8f4e8, roughness: 0.55, side: THREE.DoubleSide });
  const redMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xd02030, emissive: 0x801020, emissiveIntensity: 0.5, roughness: 0.5 });
  const blackMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x1a1a22, roughness: 0.5 });
  // Body group (bobs with the march; legs stay planted on the pivots).
  const bodyG = new THREE.Group();
  g.add(bodyG);
  // Card body (tall, like a playing card standing up).
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.08), cardMat);
  body.position.y = 1.15;
  bodyG.add(body);
  // Red heart pip on the chest.
  const pip = new THREE.Mesh(new THREE.CircleGeometry(0.3, 8), new THREE.MeshBasicMaterial({ color: 0xd02030, side: THREE.DoubleSide }));
  pip.position.set(0, 1.35, 0.06);
  bodyG.add(pip);
  const pip2 = pip.clone();
  pip2.position.z = -0.06;
  pip2.rotation.y = Math.PI;
  bodyG.add(pip2);
  // Spade helmet.
  const helm = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 4), blackMat);
  helm.position.y = 2.45;
  helm.rotation.y = Math.PI / 4;
  bodyG.add(helm);
  // Eyes: two black dots under the helmet.
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 5), blackMat);
    eye.position.set(s * 0.2, 1.85, 0.06);
    bodyG.add(eye);
  }
  // Arms on shoulder pivots so they can swing with the march. The right
  // arm carries the spear — it rides the pivot, so the spear marches too.
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.62, 1.85, 0);
    bodyG.add(pivot);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.85, 6), blackMat);
    arm.position.y = -0.42;
    pivot.add(arm);
    return pivot;
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);
  const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), blackMat);
  spear.position.set(0.12, -0.5, 0);
  armR.add(spear);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 6), redMat);
  tip.position.set(0.12, 0.95, 0);
  armR.add(tip);
  // Marching legs on hip pivots (v3: they step instead of sliding).
  function makeLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.25, 0.5, 0);
    g.add(pivot);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), blackMat);
    leg.position.y = -0.25;
    pivot.add(leg);
    return pivot;
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  const glow = makeGlowSprite(0xd02030, 2.6);
  glow.position.y = 1.2;
  g.add(glow);
  g.userData.glow = glow;
  g.userData.legL = legL;
  g.userData.legR = legR;
  g.userData.armL = armL;
  g.userData.armR = armR;
  // March step: legs alternate, arms swing opposite, body bobs per step.
  g.userData.update = (dt, t) => {
    const ph = t * 9;
    legL.rotation.x = 0.55 * Math.sin(ph);
    legR.rotation.x = 0.55 * Math.sin(ph + Math.PI);
    armL.rotation.x = 0.4 * Math.sin(ph + Math.PI);
    armR.rotation.x = 0.4 * Math.sin(ph);
    bodyG.position.y = 0.05 * Math.abs(Math.cos(ph));
    bodyG.rotation.z = 0.03 * Math.sin(ph);
  };
  return g;
}

function proceduralCaterpillar() {
  const g = new THREE.Group();
  const segMats = [0x2a8a6a, 0x35a07a, 0x2a8a6a, 0x40b088, 0x2a8a6a].map((c) => new THREE.MeshStandardMaterial({ flatShading: true, color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.6 }));
  const segs = [];
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.55 - i * 0.04, 7, 5), segMats[i]);
    seg.position.set(-i * 0.85, 0.1 + Math.sin(i * 0.9) * 0.15, 0);
    seg.scale.y = 0.85;
    g.add(seg);
    segs.push(seg);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 7, 5), segMats[1]);
  head.position.set(0.85, 0.35, 0);
  g.add(head);
  const eyeMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x000000, emissive: 0xffe9a8, emissiveIntensity: 2.5 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), eyeMat);
    eye.position.set(1.2, 0.55, s * 0.2);
    g.add(eye);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), segMats[1]);
    ant.position.set(1.05, 0.9, s * 0.18);
    ant.rotation.z = -0.5;
    g.add(ant);
  }
  // Hookah pipe.
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0x8a6a2f, metalness: 0.5, roughness: 0.4 }));
  pipe.position.set(0.6, 0.1, 0.5);
  pipe.rotation.x = 0.7;
  g.add(pipe);
  // Smoke rings: expanding torus meshes, animated by update().
  const rings = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 5, 8), ringMat.clone());
    ring.position.set(0.9, 1.3 + i * 0.5, 0.7);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    rings.push(ring);
  }
  g.userData.update = (dt, t) => {
    segs.forEach((s, i) => { s.position.y = 0.1 + Math.sin(i * 0.9) * 0.15 + Math.sin(t * 1.2 + i * 0.8) * 0.08; });
    rings.forEach((r, i) => {
      const ph = ((t * 0.35 + i / 3) % 1);
      r.scale.setScalar(0.6 + ph * 2.2);
      r.material.opacity = 0.45 * (1 - ph);
      r.position.y = 1.3 + ph * 1.6;
    });
  };
  return g;
}

function proceduralGateDoor() {
  const g = new THREE.Group();
  const panelMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x0f4a44, emissive: 0x0e3a34, emissiveIntensity: 0.7, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.75, roughness: 0.25, emissive: 0xffd76a, emissiveIntensity: 0.7 });
  const pinkMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x3a0f2a, emissive: 0xff5fa8, emissiveIntensity: 1.2, roughness: 0.6 });
  // Two door panels.
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9.5, 0.5), panelMat);
    panel.position.set(s * 1.75, 4.75, 0);
    g.add(panel);
    // Panel inset.
    const inset = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.5, 0.12), new THREE.MeshStandardMaterial({ flatShading: true, color: 0x0a3630, emissive: 0x0e2a26, emissiveIntensity: 0.8, roughness: 0.6 }));
    inset.position.set(s * 1.75, 4.75, 0.3);
    g.add(inset);
  }
  // Gold frame: side posts + top arch (half torus).
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10.4, 0.8), trimMat);
    post.position.set(s * 3.8, 5.2, 0);
    g.add(post);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.35, 5, 8, Math.PI), trimMat);
  arch.position.y = 10.2;
  g.add(arch);
  // Keyhole: glowing gold circle + triangle, dead centre.
  const holeMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x000000, emissive: 0xffd76a, emissiveIntensity: 2.5 });
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.5, 8), holeMat);
  hole.position.set(0, 5.0, 0.32);
  g.add(hole);
  const holeTri = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 3), holeMat);
  holeTri.position.set(0, 4.4, 0.32);
  holeTri.rotation.z = Math.PI;
  g.add(holeTri);
  // Pink glow ring at the gate mouth + big glow sprite.
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.6, 12),
    new THREE.MeshBasicMaterial({ color: 0xff5fa8, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.15, 2.5);
  g.add(ring);
  const glow = makeGlowSprite(0xffd76a, 10);
  glow.position.set(0, 6, 1);
  g.add(glow);
  const gateLight = new THREE.PointLight(0xffd76a, 90, 45, 1.6);
  gateLight.position.set(0, 6, 4);
  g.add(gateLight);
  g.userData.glow = glow;
  g.userData.update = (dt, t) => {
    glow.material.opacity = 0.55 + Math.sin(t * 2.0) * 0.2;
    ring.material.opacity = 0.4 + Math.sin(t * 2.0) * 0.15;
    gateLight.intensity = 90 + Math.sin(t * 1.4) * 18;
  };
  return g;
}

// ---------------------------------------------------------------------------
// House props — "Rumah Kelinci": the bright Rabbit House (v2 rework).
// Warm wood, cream, brass. These are set dressing / drifters / obstacles
// for the house-shaft fall. No light rigs, no glow — the house is lit.
// ---------------------------------------------------------------------------

export function makeChairProp() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x7a4a22, roughness: 0.8 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), wood);
  seat.position.y = 0.55;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.1), wood);
  back.position.set(0, 1.1, -0.42);
  g.add(back);
  for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), wood);
    leg.position.set(x, 0.27, z);
    g.add(leg);
  }
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.8),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc46a7a, roughness: 0.9 }));
  cushion.position.y = 0.65;
  g.add(cushion);
  return g;
}

export function makeTableProp() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x8a5a2e, roughness: 0.75 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 6), wood);
  top.position.y = 0.85;
  g.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.85, 6), wood);
  leg.position.y = 0.42;
  g.add(leg);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.08, 6), wood);
  base.position.y = 0.04;
  g.add(base);
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.95, 0.25, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2e8d8, roughness: 0.95 }));
  cloth.position.y = 0.78;
  g.add(cloth);
  return g;
}

export function makeClockProp() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.09, 5, 8),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0x6a4a1a, metalness: 0.6, roughness: 0.35 }));
  g.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.48, 8),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf8f4e8, roughness: 0.4 }));
  g.add(face);
  const handMat = new THREE.MeshBasicMaterial({ color: 0x1a1a22 });
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.01), handMat);
  h1.position.set(0.08, 0.08, 0.02);
  h1.rotation.z = -0.9;
  g.add(h1);
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.01), handMat);
  h2.position.set(-0.05, 0.05, 0.02);
  h2.rotation.z = 0.6;
  g.add(h2);
  const pin = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), handMat);
  pin.position.z = 0.03;
  g.add(pin);
  return g;
}

export function makeJarProp() {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xcfe8e0, transparent: true, opacity: 0.55, roughness: 0.15 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.7, 6), glass);
  g.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.7, roughness: 0.3 }));
  lid.position.y = 0.4;
  g.add(lid);
  const jam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc03048, roughness: 0.4 }));
  jam.position.y = -0.1;
  g.add(jam);
  return g;
}

export function makePictureProp() {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.1),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0x6a4a1a, metalness: 0.5, roughness: 0.4 }));
  g.add(frame);
  // A tiny painted landscape: sky, hills, sun.
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const c = canvas.getContext('2d');
  c.fillStyle = '#a8d8e8';
  c.fillRect(0, 0, 128, 100);
  c.fillStyle = '#ffd76a';
  c.beginPath(); c.arc(100, 28, 14, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#7ab86a';
  c.fillRect(0, 95, 128, 65);
  c.fillStyle = '#4a8a4a';
  c.beginPath(); c.moveTo(0, 100); c.lineTo(40, 60); c.lineTo(80, 100); c.closePath(); c.fill();
  c.fillStyle = '#c46a7a';
  c.fillRect(52, 110, 24, 22);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7),
    new THREE.MeshStandardMaterial({ flatShading: true, map: tex, roughness: 0.85 }));
  art.position.z = 0.06;
  g.add(art);
  return g;
}

export function makeCupboardProp() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x6a3e1e, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.7), wood);
  g.add(body);
  const doorMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x8a5a2e, roughness: 0.75 });
  for (const s of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.9, 0.06), doorMat);
    door.position.set(s * 0.38, 0, 0.38);
    g.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 5),
      new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.8, roughness: 0.25 }));
    knob.position.set(s * 0.1, 0, 0.44);
    g.add(knob);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.85), wood);
  top.position.y = 1.15;
  g.add(top);
  return g;
}

export function makePottedPlant() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.6, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xb06030, roughness: 0.85 }));
  pot.position.y = 0.3;
  g.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x4a8a4a, roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 6), leafMat);
    leaf.position.set(Math.cos(a) * 0.25, 1.0, Math.sin(a) * 0.25);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5);
    g.add(leaf);
  }
  return g;
}

// A toppling stack of books — the house obstacle (replaces thorn clusters).
export function makeBookStack() {
  const g = new THREE.Group();
  const colors = [0x7a1e2e, 0x2a4a7a, 0x4a7a3a, 0xc9a227, 0x6a3a7a];
  for (let i = 0; i < 4; i++) {
    const book = new THREE.Mesh(new THREE.BoxGeometry(1.1 - i * 0.12, 0.22, 0.8),
      new THREE.MeshStandardMaterial({ flatShading: true, color: colors[i % colors.length], roughness: 0.75 }));
    book.position.set((Math.random() - 0.5) * 0.2, 0.12 + i * 0.24, (Math.random() - 0.5) * 0.15);
    book.rotation.y = (Math.random() - 0.5) * 0.7;
    book.rotation.z = (Math.random() - 0.5) * 0.12;
    g.add(book);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.0 - i * 0.12, 0.16, 0.72),
      new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2ecd8, roughness: 0.95 }));
    pages.position.copy(book.position);
    pages.position.x += 0.04;
    pages.rotation.copy(book.rotation);
    g.add(pages);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Public loaders — GLB first, procedural fallback
// ---------------------------------------------------------------------------

function normaliseGLB(scene, kind, radius) {
  const src = scene.clone();
  const box = new THREE.Box3().setFromObject(src);
  const size = new THREE.Vector3();
  box.getSize(size);
  const centre = new THREE.Vector3();
  box.getCenter(centre);
  src.position.sub(centre);
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const target = kind === 'cheshire' ? 3.4 : kind === 'cardSoldier' ? 2.6 : kind === 'caterpillar' ? 4.5 : kind === 'gateDoor' ? 16 : kind === 'teapot' ? 1.6 : kind === 'pocketWatch' ? 1.4 : 3;
  src.scale.setScalar(target / maxDim);
  const g = new THREE.Group();
  g.add(src);
  const sbox = new THREE.Box3().setFromObject(src);
  const glow = makeGlowSprite(kind === 'cheshire' ? 0xb44ac0 : kind === 'gateDoor' ? 0xffd76a : 0x8ef0ff, kind === 'gateDoor' ? 10 : 3);
  glow.position.set(0, sbox.max.y * 0.7, 0);
  g.add(glow);
  g.userData.glow = glow;
  if (kind === 'cheshire') {
    // The Cat must fade in/out: make its materials transparent + give it
    // the same setOpacity hook the procedural Cat carries.
    g.traverse((o) => { if (o.isMesh && o.material) { o.material.transparent = true; } });
    g.userData.setOpacity = (o) => {
      g.traverse((m) => { if (m.isMesh && m.material && m.material.transparent) m.material.opacity = o; });
      glow.material.opacity = o * 0.7;
    };
  }
  return tag(g, kind, radius, 'glb');
}

export async function makeCheshire() {
  const glb = await tryLoadGLB('cheshire-cat.glb');
  if (glb) return normaliseGLB(glb, 'cheshire', 2.4);
  return tag(proceduralCheshire(), 'cheshire', 2.4, 'procedural');
}

export async function makeCardSoldier() {
  const glb = await tryLoadGLB('card-soldier.glb');
  if (glb) return normaliseGLB(glb, 'cardSoldier', 1.6);
  return tag(proceduralCardSoldier(), 'cardSoldier', 1.6, 'procedural');
}

export async function makeCaterpillar() {
  const glb = await tryLoadGLB('caterpillar.glb');
  if (glb) return normaliseGLB(glb, 'caterpillar', 2.2);
  return tag(proceduralCaterpillar(), 'caterpillar', 2.2, 'procedural');
}

export async function makeGateDoor() {
  const glb = await tryLoadGLB('wonderland-gate.glb');
  if (glb) return normaliseGLB(glb, 'gateDoor', 7.5);
  return tag(proceduralGateDoor(), 'gateDoor', 7.5, 'procedural');
}

export function makeTeapotProp() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 7, 5),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0x2a6f8f, emissive: 0x2a6f8f, emissiveIntensity: 0.5, roughness: 0.3 }));
  body.scale.y = 0.8;
  g.add(body);
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0x2a6f8f, roughness: 0.3 }));
  spout.position.set(0.6, 0.15, 0);
  spout.rotation.z = -0.9;
  g.add(spout);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 5, 8, Math.PI),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.7, roughness: 0.3 }));
  handle.position.set(-0.55, 0.1, 0);
  handle.rotation.z = Math.PI / 2;
  g.add(handle);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.12, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.7, roughness: 0.3 }));
  lid.position.y = 0.48;
  g.add(lid);
  return g;
}

export async function makeTeapot() {
  const glb = await tryLoadGLB('teapot.glb');
  if (glb) return normaliseGLB(glb, 'teapot', 1.0);
  return tag(makeTeapotProp(), 'teapot', 1.0, 'procedural');
}

export async function makePocketWatch() {
  const glb = await tryLoadGLB('pocket-watch.glb');
  if (glb) return normaliseGLB(glb, 'pocketWatch', 0.9);
  return tag(makePocketWatchProp(), 'pocketWatch', 0.9, 'procedural');
}

export async function makeMushroom() {
  const glb = await tryLoadGLB('mushroom.glb');
  if (glb) return normaliseGLB(glb, 'mushroom', 1.6);
  return tag(makeMushroomProp(1.6), 'mushroom', 1.6, 'procedural');
}

/** Load the big slots in parallel. Resolves to { cheshire, cardSoldier, caterpillar, gateDoor }. */
export async function loadSlots() {
  const [cheshire, cardSoldier, caterpillar, gateDoor] = await Promise.all([
    makeCheshire(), makeCardSoldier(), makeCaterpillar(), makeGateDoor(),
  ]);
  return { cheshire, cardSoldier, caterpillar, gateDoor };
}
