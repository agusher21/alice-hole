// world.js — the Rabbit House (ALICE HOLE v2)
//
// A BRIGHT, warm house interior shaft along -Z: wallpapered walls,
// bookshelves full of books, framed pictures, furniture drifting past
// (chairs, tables, clocks, jars, cupboards), sun motes in warm daylight.
// The world is LIT — full visibility everywhere, no darkness, no tunnel
// walls, no murky void. The depth palette shifts between warm daylight
// rooms: cream -> sage-cream -> dusty-rose cream. Everything procedural;
// zero network. Instanced meshes keep draw calls low.
// LOW-POLY (v3 update): every mesh is faceted flat-shaded geometry in the
// same visual language as Alice — boxes, 6-sided cylinders/cones, octagon
// circles, flatShading on every standard material.

import * as THREE from 'three';
import {
  makeGlowSprite, makeTeacup, makePocketWatchProp, makeKeyProp, makeCake,
  makeBottle, makeDoorProp, makeBookProp, makeCardProp, makeTeapotProp,
  makeChairProp, makeTableProp, makeClockProp, makeJarProp, makePictureProp,
  makeCupboardProp, makePottedPlant, makeBookStack,
} from './creatures.js';

export const TUNNEL = {
  length: 250,      // z from +10 (start) to -240 (gate)
  halfWidth: 13,
  floorY: -7,
  ceilY: 15,
  gateZ: -228,
};

// Depth palette stops (fraction of the 230 m fall) — all BRIGHT daylight.
const PALETTE = [
  { f: 0.0, bg: new THREE.Color(0xf6ead0), fog: new THREE.Color(0xf6ead0), amb: new THREE.Color(0xfff2d8) },
  { f: 0.45, bg: new THREE.Color(0xe9e8c8), fog: new THREE.Color(0xe9e8c8), amb: new THREE.Color(0xfff8e0) },
  { f: 1.0, bg: new THREE.Color(0xf2d8c8), fog: new THREE.Color(0xf2d8c8), amb: new THREE.Color(0xffe8d8) },
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Wallpaper: warm cream, vertical dusty-rose / sage stripes, gold
// pinstripes, tiny floral sprigs. Reads as a house at first sight.
function wallpaperTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f6ead0';
  g.fillRect(0, 0, 512, 512);
  // Wide stripes.
  const stripeColors = ['#ecd9b8', '#e2d9b8', '#f0dcc0'];
  for (let x = 0, i = 0; x < 512; x += 64, i++) {
    g.fillStyle = stripeColors[i % stripeColors.length];
    g.fillRect(x, 0, 64, 512);
  }
  // Thin gold pinstripes on the stripe borders.
  g.fillStyle = 'rgba(201,162,39,0.55)';
  for (let x = 0; x < 512; x += 64) {
    g.fillRect(x - 1, 0, 2, 512);
    g.fillRect(x + 62, 0, 2, 512);
  }
  // Floral sprigs: small dusty-rose petals + sage leaves, scattered.
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    g.fillStyle = 'rgba(196,106,122,0.5)';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 2.5, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(122,154,90,0.55)';
    g.beginPath();
    g.ellipse(x + 8, y + 8, 6, 2.5, 0.7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,214,106,0.7)';
    g.beginPath();
    g.arc(x, y, 2.5, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Warm wood floor planks.
function floorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#a8763e';
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    g.fillStyle = (y / 64) % 2 ? '#9c6c38' : '#b08048';
    g.fillRect(0, y, 512, 62);
    g.fillStyle = 'rgba(60,35,10,0.6)';
    g.fillRect(0, y + 62, 512, 2);
    const off = (y / 64) % 2 ? 170 : 0;
    for (let x = off; x < 512; x += 256) {
      g.fillRect(x, y, 2, 62);
    }
  }
  // Wood grain streaks.
  g.strokeStyle = 'rgba(80,50,15,0.25)';
  g.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const y = Math.random() * 512;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 3);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene) {
  const rand = seededRand(0xa11ce5);

  // --- House shaft: big box, inside faces visible, wallpapered -----------
  const shellGeo = new THREE.BoxGeometry(26, 22, 280);
  const shell = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({ flatShading: true,
    map: wallpaperTexture(), roughness: 0.95, metalness: 0, side: THREE.BackSide,
  }));
  shell.name = 'shell';
  shell.position.set(0, 4, -115);
  scene.add(shell);

  // --- Wood floor (the bottom of the shaft) --------------------------------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 280),
    new THREE.MeshStandardMaterial({ flatShading: true, map: floorTexture(), roughness: 0.85 }));
  floor.name = 'floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, TUNNEL.floorY, -115);
  scene.add(floor);

  // --- Ceiling beams: dark wood, running along the shaft -------------------
  const beamGeo = new THREE.BoxGeometry(0.7, 0.7, 280);
  const beamMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x5a3a1a, roughness: 0.85 });
  const beams = new THREE.InstancedMesh(beamGeo, beamMat, 4);
  const dummy = new THREE.Object3D();
  [[-10, 14.6], [-3.4, 14.6], [3.4, 14.6], [10, 14.6]].forEach(([x, y], i) => {
    dummy.position.set(x, y, -115);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    beams.setMatrixAt(i, dummy.matrix);
  });
  scene.add(beams);

  // --- Bookshelves: shelf boards + books along both side walls ------------
  // Shelf boards (instanced boxes, warm wood).
  const boardGeo = new THREE.BoxGeometry(0.5, 0.16, 7);
  const boardMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x7a4a22, roughness: 0.8 });
  const shelfRows = [];
  for (let z = 6; z > -236; z -= 9) {
    for (const side of [-1, 1]) {
      for (let r = 0; r < 3; r++) {
        shelfRows.push({ x: side * 12.4, y: -3.5 + r * 4.2, z });
      }
    }
  }
  const boards = new THREE.InstancedMesh(boardGeo, boardMat, shelfRows.length);
  shelfRows.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    boards.setMatrixAt(i, dummy.matrix);
  });
  scene.add(boards);
  // Books (instanced, per-instance colour — dusty reds, blues, greens, gold).
  const bookGeo = new THREE.BoxGeometry(0.42, 1.0, 0.55);
  const bookMat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.75 });
  const bookColors = [0x7a1e2e, 0x2a4a7a, 0x4a7a3a, 0xc9a227, 0x6a3a7a, 0xb06030, 0x3a6a6a];
  const bookCount = shelfRows.length * 9;
  const books = new THREE.InstancedMesh(bookGeo, bookMat, bookCount);
  const bookColor = new THREE.Color();
  let bi = 0;
  for (const s of shelfRows) {
    for (let b = 0; b < 9; b++) {
      const zz = s.z - 3 + b * 0.72 + (rand() - 0.5) * 0.12;
      dummy.position.set(s.x, s.y + 0.58, zz);
      dummy.rotation.set(0, (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.08);
      dummy.scale.set(1, 0.85 + rand() * 0.35, 1);
      dummy.updateMatrix();
      books.setMatrixAt(bi, dummy.matrix);
      books.setColorAt(bi, bookColor.setHex(bookColors[Math.floor(rand() * bookColors.length)]));
      bi++;
    }
  }
  books.count = bi;
  scene.add(books);

  // --- Framed pictures on the walls (house art) ----------------------------
  const pictures = [];
  for (let i = 0; i < 10; i++) {
    const p = makePictureProp();
    const side = i % 2 ? 1 : -1;
    p.position.set(side * 12.55, -1 + (i % 4) * 3.2, 0 - i * 24 - rand() * 6);
    p.rotation.y = side * Math.PI / 2;
    p.scale.setScalar(1.1 + rand() * 0.4);
    scene.add(p);
    pictures.push(p);
  }

  // --- Toppling book stacks jutting into the path (collision in main.js) ---
  const bookSpots = [];
  for (let i = 0; i < 16; i++) {
    const stack = makeBookStack();
    const side = i % 2 ? 1 : -1;
    const z = -18 - i * 14 - rand() * 6;
    const x = side * (7.5 + rand() * 3.5);
    const y = -6.2 + rand() * 2;
    stack.position.set(x, y, z);
    stack.rotation.y = rand() * Math.PI;
    scene.add(stack);
    bookSpots.push({ pos: new THREE.Vector3(x - side * 1.6, y + 0.6, z), radius: 1.6 });
  }

  // --- Floating doors (obstacles, collision in main.js) ---------------------
  const doors = [];
  const doorZ = [-34, -72, -118, -162, -198];
  doorZ.forEach((z, i) => {
    const d = makeDoorProp();
    d.position.set(i % 2 ? 5.5 : -5.5, 1 + (i % 3) * 2.5, z);
    d.rotation.y = (i % 2 ? -0.5 : 0.5);
    d.rotation.z = (rand() - 0.5) * 0.2;
    d.userData.baseY = d.position.y;
    d.userData.phase = rand() * Math.PI * 2;
    scene.add(d);
    doors.push(d);
  });

  // --- Floating house furniture (decorative drifters, 3 parallax depths) ---
  const drifters = [];
  const drifterMakers = [
    () => makeChairProp(), () => makeTableProp(), () => makeClockProp(),
    () => makeJarProp(), () => makePictureProp(), () => makeCupboardProp(),
    () => makeTeapotProp(), () => makePocketWatchProp(), () => makeKeyProp(),
    () => makeBookProp(), () => makeCardProp(rand() > 0.5),
    () => makeTeacup(), () => makeDoorProp(), () => makePottedPlant(),
  ];
  for (let i = 0; i < 56; i++) {
    const maker = drifterMakers[i % drifterMakers.length];
    const d = maker();
    const layer = i % 3; // 0 near wall (slow), 1 mid, 2 near path (fast)
    const z = 8 - (i / 56) * 245 - rand() * 4;
    const x = layer === 0 ? (rand() > 0.5 ? 1 : -1) * (10 + rand() * 2.5)
      : layer === 1 ? (rand() * 2 - 1) * 9
      : (rand() * 2 - 1) * 6;
    const y = -4 + rand() * 15;
    d.position.set(x, y, z);
    d.scale.setScalar(0.7 + rand() * 0.5);
    d.userData = { baseY: y, phase: rand() * Math.PI * 2, spin: (rand() - 0.5) * 0.6, layer };
    scene.add(d);
    drifters.push(d);
  }

  // --- Sun motes: warm dust in the daylight ---------------------------------
  const moteCount = 500;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() * 2 - 1) * 24;
    motePos[i * 3 + 1] = -7 + rand() * 22;
    motePos[i * 3 + 2] = 12 - rand() * 255;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: 0xfff2c0, size: 0.16, transparent: true, opacity: 0.55,
    depthWrite: false, sizeAttenuation: true,
  }));
  scene.add(motes);

  // --- Sunbeams from the hole above (soft, warm — daylight, not a lamp) ----
  const shafts = [];
  const shaftGroup = new THREE.Group();
  shaftGroup.name = 'shafts';
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xfff2c0, transparent: true, opacity: 0.02,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 5; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.5 + rand() * 2, 34, 6, 1, true), shaftMat.clone());
    cone.position.set((rand() * 2 - 1) * 8, 9, -20 - i * 46);
    cone.rotation.z = (rand() - 0.5) * 0.35;
    cone.userData.phase = rand() * Math.PI * 2;
    shaftGroup.add(cone);
    shafts.push(cone);
  }
  scene.add(shaftGroup);

  // --- Warm accent lights (the house is already lit — these are accents) ----
  const glowLight1 = new THREE.PointLight(0xffd9a0, 30, 55, 1.8);
  glowLight1.position.set(-8, 2, -80);
  scene.add(glowLight1);
  const glowLight2 = new THREE.PointLight(0xffc0d0, 25, 55, 1.8);
  glowLight2.position.set(9, 3, -160);
  scene.add(glowLight2);
  const glowLight3 = new THREE.PointLight(0xffd76a, 35, 60, 1.8);
  glowLight3.position.set(0, 4, -222);
  scene.add(glowLight3);
  const glowLight4 = new THREE.PointLight(0xcfe8b0, 22, 50, 1.8);
  glowLight4.position.set(0, 3, -40);
  scene.add(glowLight4);

  // --- Collectibles ----------------------------------------------------------
  function placeCollectible(make, z, x, y) {
    const it = make();
    it.position.set(x, y, z);
    it.userData.taken = false;
    it.userData.baseY = y;
    it.userData.phase = rand() * Math.PI * 2;
    it.userData.spin = (rand() - 0.5) * 0.8;
    scene.add(it);
    return it;
  }

  // Teacups: the fuel, on a winding guide path (26).
  const teacups = [];
  for (let i = 0; i < 26; i++) {
    const f = i / 25;
    const z = 2 - f * 216;
    const x = Math.sin(f * Math.PI * 3.2) * 8;
    const y = 1.5 + Math.sin(f * Math.PI * 2.1) * 4.5;
    const cup = placeCollectible(makeTeacup, z, x, y);
    cup.userData.kind = 'teacup';
    teacups.push(cup);
  }
  // Pocket watches: +score (10).
  const watches = [];
  for (let i = 0; i < 10; i++) {
    const z = -12 - i * 21 - rand() * 6;
    const w = placeCollectible(makePocketWatchProp, z, (rand() * 2 - 1) * 9, -2 + rand() * 12);
    w.userData.kind = 'watch';
    watches.push(w);
  }
  // Keys: +score (8).
  const keys = [];
  for (let i = 0; i < 8; i++) {
    const z = -20 - i * 26 - rand() * 8;
    const k = placeCollectible(makeKeyProp, z, (rand() * 2 - 1) * 9, -2 + rand() * 12);
    k.userData.kind = 'key';
    keys.push(k);
  }
  // Eat Me cakes: GROW (6).
  const cakes = [];
  for (let i = 0; i < 6; i++) {
    const z = -30 - i * 34 - rand() * 8;
    const c = placeCollectible(makeCake, z, (rand() * 2 - 1) * 8, -1 + rand() * 10);
    c.userData.kind = 'cake';
    cakes.push(c);
  }
  // Drink Me bottles: SHRINK (6).
  const bottles = [];
  for (let i = 0; i < 6; i++) {
    const z = -48 - i * 34 - rand() * 8;
    const b = placeCollectible(makeBottle, z, (rand() * 2 - 1) * 8, -1 + rand() * 10);
    b.userData.kind = 'bottle';
    bottles.push(b);
  }
  const collectibles = [...teacups, ...watches, ...keys, ...cakes, ...bottles];

  // --- Depth palette ---------------------------------------------------------
  const tmpColor = new THREE.Color();
  function applyDepthPalette(f, sceneRef, fogRef, ambRef) {
    const clamped = Math.max(0, Math.min(1, f));
    let a = PALETTE[0];
    let b = PALETTE[1];
    let t = 0;
    if (clamped < 0.45) {
      a = PALETTE[0]; b = PALETTE[1]; t = clamped / 0.45;
    } else {
      a = PALETTE[1]; b = PALETTE[2]; t = (clamped - 0.45) / 0.55;
    }
    sceneRef.background.lerpColors(a.bg, b.bg, t);
    fogRef.color.lerpColors(a.fog, b.fog, t);
    ambRef.color.lerpColors(a.amb, b.amb, t);
    tmpColor.lerpColors(a.bg, b.bg, t);
    return tmpColor;
  }

  function update(dt, t, depthFrac) {
    // Drifters bob + spin slowly (each layer reads at its own parallax).
    for (const d of drifters) {
      d.position.y = d.userData.baseY + Math.sin(t * 0.9 + d.userData.phase) * 0.5;
      d.rotation.y += d.userData.spin * dt;
      d.rotation.x += d.userData.spin * 0.4 * dt;
    }
    for (const d of doors) {
      d.position.y = d.userData.baseY + Math.sin(t * 0.8 + d.userData.phase) * 0.4;
    }
    // Collectibles bob + spin their glow.
    for (const it of collectibles) {
      if (it.userData.taken) continue;
      it.position.y = it.userData.baseY + Math.sin(t * 1.6 + it.userData.phase) * 0.35;
      it.rotation.y += it.userData.spin * dt;
      if (it.userData.glow) it.userData.glow.material.opacity = 0.75 + Math.sin(t * 2.4 + it.userData.phase) * 0.25;
    }
    for (const s of shafts) {
      s.rotation.z = Math.sin(t * 0.12 + s.userData.phase) * 0.12;
    }
    motes.position.x = Math.sin(t * 0.05) * 2.5;
    motes.position.y = Math.sin(t * 0.08) * 0.6;
    glowLight1.intensity = 30 + Math.sin(t * 0.7) * 6;
    glowLight2.intensity = 25 + Math.sin(t * 0.9 + 2) * 5;
    glowLight3.intensity = 35 + Math.sin(t * 1.1) * 7;
  }

  return {
    teacups, watches, keys, cakes, bottles, collectibles,
    drifters, doors, bookSpots, update, applyDepthPalette,
  };
}
