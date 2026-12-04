// world.js — the rabbit hole (ALICE HOLE)
//
// A 250-unit tunnel along -Z: layered parallax walls (earth + brick + roots),
// floating Wonderland objects drifting past, dust motes, light shafts, and
// the collectibles on a winding guide path. The palette shifts with depth:
// dark tunnel browns -> teal/violet -> gold/pink Wonderland glow.
// Everything procedural; zero network. Instanced meshes keep draw calls low.

import * as THREE from 'three';
import {
  makeGlowSprite, makeTeacup, makePocketWatchProp, makeKeyProp, makeCake,
  makeBottle, makeDoorProp, makeBookProp, makeCardProp, makeMushroomProp, makeTeapotProp,
} from './creatures.js';

export const TUNNEL = {
  length: 250,      // z from +10 (start) to -240 (gate)
  halfWidth: 13,
  floorY: -7,
  ceilY: 15,
  gateZ: -228,
};

// Depth palette stops (fraction of the 230 m fall).
const PALETTE = [
  { f: 0.0, bg: new THREE.Color(0x0d0805), fog: new THREE.Color(0x0d0805), amb: new THREE.Color(0x241a10) },
  { f: 0.45, bg: new THREE.Color(0x061420), fog: new THREE.Color(0x061420), amb: new THREE.Color(0x0d1c2e) },
  { f: 1.0, bg: new THREE.Color(0x180a1e), fog: new THREE.Color(0x180a1e), amb: new THREE.Color(0x2a1230) },
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function tunnelTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  // Earth base.
  g.fillStyle = '#241708';
  g.fillRect(0, 0, 512, 512);
  // Brick bands.
  for (let y = 0; y < 512; y += 42) {
    g.fillStyle = y % 84 === 0 ? '#31200e' : '#2a1a0b';
    g.fillRect(0, y, 512, 40);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(0, y + 40, 512, 2);
    // Staggered vertical joints.
    const off = (y / 42) % 2 ? 32 : 0;
    for (let x = off; x < 512; x += 64) {
      g.fillRect(x, y, 2, 40);
    }
  }
  // Roots: dark wandering strokes.
  g.strokeStyle = 'rgba(12,6,2,0.85)';
  g.lineWidth = 5;
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    g.moveTo(x, y);
    for (let j = 0; j < 5; j++) {
      x += (Math.random() - 0.5) * 90;
      y += Math.random() * 70;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // Gold dust flecks.
  g.fillStyle = 'rgba(255,210,110,0.28)';
  for (let i = 0; i < 220; i++) {
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene) {
  const rand = seededRand(0xa11ce5);

  // --- Tunnel shell: big cylinder, inside faces visible -------------------
  const shellGeo = new THREE.CylinderGeometry(17, 17, 280, 24, 1, true);
  const shell = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({
    map: tunnelTexture(), roughness: 1, metalness: 0, side: THREE.BackSide,
    emissive: 0x2a1c0a, emissiveIntensity: 0.55,
  }));
  shell.name = 'shell';
  shell.rotation.x = Math.PI / 2;
  shell.position.set(0, 4, -115);
  scene.add(shell);

  // --- Wall rocks: instanced dark boulders hugging the shell ---------------
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x181008, roughness: 1, flatShading: true });
  const rockCount = 220;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  let ri = 0;
  for (let i = 0; i < rockCount; i++) {
    const a = rand() * Math.PI * 2;
    const z = 12 - rand() * 260;
    const r = 14.5 + rand() * 2.5;
    const s = 1.0 + rand() * 3.2;
    dummy.position.set(Math.cos(a) * r, 4 + Math.sin(a) * r, z);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(s, s * (0.7 + rand() * 0.6), s);
    dummy.updateMatrix();
    rocks.setMatrixAt(ri++, dummy.matrix);
  }
  rocks.count = ri;
  scene.add(rocks);

  // --- Thorn / root clusters jutting into the path (collision in main.js) ---
  const thornGeo = new THREE.ConeGeometry(0.5, 3.4, 8);
  const thornMat = new THREE.MeshStandardMaterial({ color: 0x0e1a12, emissive: 0x1a4a2a, emissiveIntensity: 0.4, roughness: 0.9, flatShading: true });
  const thornCount = 16;
  const thorns = new THREE.InstancedMesh(thornGeo, thornMat, thornCount);
  const thornSpots = [];
  for (let i = 0; i < thornCount; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -18 - i * 14 - rand() * 6;
    const x = side * (7.5 + rand() * 3.5);
    const y = -2 + rand() * 10;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, side * (Math.PI / 2 + (rand() - 0.5) * 0.6));
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    thorns.setMatrixAt(i, dummy.matrix);
    thornSpots.push({ pos: new THREE.Vector3(x - side * 1.6, y, z), radius: 1.6 });
  }
  scene.add(thorns);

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

  // --- Floating Wonderland objects (decorative drifters, 3 parallax depths) -
  const drifters = [];
  const drifterMakers = [
    () => makeTeapotProp(), () => makePocketWatchProp(), () => makeKeyProp(),
    () => makeBookProp(), () => makeCardProp(rand() > 0.5), () => makeMushroomProp(1.1),
    () => makeTeacup(), () => makeDoorProp(),
  ];
  for (let i = 0; i < 44; i++) {
    const maker = drifterMakers[i % drifterMakers.length];
    const d = maker();
    const layer = i % 3; // 0 near wall (slow), 1 mid, 2 near path (fast)
    const z = 8 - (i / 44) * 245 - rand() * 4;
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

  // --- Dust motes: gold points, two depths ----------------------------------
  const moteCount = 700;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() * 2 - 1) * 26;
    motePos[i * 3 + 1] = -7 + rand() * 22;
    motePos[i * 3 + 2] = 12 - rand() * 255;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: 0xffd76a, size: 0.13, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  scene.add(motes);

  // --- Light shafts from the hole above (faint — they must not read as solid) --
  const shafts = [];
  const shaftGroup = new THREE.Group();
  shaftGroup.name = 'shafts';
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xffc46a, transparent: true, opacity: 0.012,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 5; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.5 + rand() * 2, 34, 12, 1, true), shaftMat.clone());
    cone.position.set((rand() * 2 - 1) * 8, 9, -20 - i * 46);
    cone.rotation.z = (rand() - 0.5) * 0.35;
    cone.userData.phase = rand() * Math.PI * 2;
    shaftGroup.add(cone);
    shafts.push(cone);
  }
  scene.add(shaftGroup);

  // --- Ambient glow lights (cheap, static, breathe) --------------------------
  const glowLight1 = new THREE.PointLight(0x2fd4ff, 55, 55, 1.8);
  glowLight1.position.set(-8, 2, -80);
  scene.add(glowLight1);
  const glowLight2 = new THREE.PointLight(0xff5fa8, 45, 55, 1.8);
  glowLight2.position.set(9, 3, -160);
  scene.add(glowLight2);
  const glowLight3 = new THREE.PointLight(0xffd76a, 70, 60, 1.8);
  glowLight3.position.set(0, 4, -222);
  scene.add(glowLight3);
  const glowLight4 = new THREE.PointLight(0xffc46a, 45, 50, 1.8);
  glowLight4.position.set(0, 3, -40);
  scene.add(glowLight4);
  const glowLight5 = new THREE.PointLight(0xff5fa8, 40, 50, 1.8);
  glowLight5.position.set(0, 3, -195);
  scene.add(glowLight5);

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
    glowLight1.intensity = 55 + Math.sin(t * 0.7) * 12;
    glowLight2.intensity = 45 + Math.sin(t * 0.9 + 2) * 10;
    glowLight3.intensity = 70 + Math.sin(t * 1.1) * 14;
  }

  return {
    teacups, watches, keys, cakes, bottles, collectibles,
    drifters, doors, thornSpots, update, applyDepthPalette,
  };
}
