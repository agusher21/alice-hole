// alice.js — Alice herself, falling through the Rabbit House (ALICE HOLE v2)
//
// A small procedural Alice: blue dress, white apron, blonde hair, falling
// pose with the dress flaring. v2: NO light rig — the house is lit by
// daylight, so there is no SpotLight, no glow sprite, no beam, no light
// radius. Her Curiosity lives in the HUD bar only (main.js).
// Size state (normal / grow / shrink) scales the whole group and is driven
// by main.js through setSizeState() with a smooth transition.

import * as THREE from 'three';

export function createAlice(scene) {
  const g = new THREE.Group();

  const dressMat = new THREE.MeshStandardMaterial({ color: 0x2a4fd8, emissive: 0x16286a, emissiveIntensity: 0.55, roughness: 0.75, metalness: 0.05 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c9a0, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6, emissive: 0x664411, emissiveIntensity: 0.25 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.5 });

  // Dress: flared cone (wide at the bottom — she is falling, dress billows).
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 14), dressMat);
  dress.position.y = -0.55;
  g.add(dress);
  // Apron: flattened white panel on the front of the dress.
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 0.08), apronMat);
  apron.position.set(0, -0.5, 0.5);
  apron.rotation.x = 0.12;
  g.add(apron);
  // Apron bow at the back.
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.1), apronMat);
  bow.position.set(0, 0.05, -0.52);
  g.add(bow);
  // Torso + arms (reaching out as she falls).
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.55, 12), dressMat);
  torso.position.y = 0.45;
  g.add(torso);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.85, 8), skinMat);
    arm.position.set(s * 0.55, 0.55, 0.1);
    arm.rotation.z = s * 1.1;
    g.add(arm);
  }
  // Head + blonde hair (bob + headband).
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), skinMat);
  head.position.y = 1.05;
  g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.y = 1.12;
  g.add(hair);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 24), new THREE.MeshStandardMaterial({ color: 0x11131c, roughness: 0.4 }));
  band.position.y = 1.18;
  band.rotation.x = Math.PI / 2 - 0.25;
  g.add(band);
  // Legs + shoes, tucked as she falls.
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.9 }));
    leg.position.set(s * 0.18, -1.25, 0.15);
    leg.rotation.x = 0.5;
    g.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.3), shoeMat);
    shoe.position.set(s * 0.18, -1.5, 0.42);
    g.add(shoe);
  }
  // Pocket watch on a chain at her waist — a plain gold prop now, not a
  // light source (the house is lit by daylight).
  const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.25, emissive: 0x664411, emissiveIntensity: 0.25 }));
  watch.rotation.x = Math.PI / 2;
  watch.position.set(0.3, -0.15, 0.45);
  g.add(watch);

  scene.add(g);

  const state = {
    group: g,
    // v2: no light radius — the house is lit. Kept as 0 so the HUD/test
    // hook never reads a stale radius.
    lightRadius: 0,
    sizeState: 'normal', // normal | grow | shrink
    sizeScale: 1,
    targetScale: 1,
  };

  /** v2 no-op (kept for call-site compatibility): curiosity lives in the
   *  HUD bar only — there is no light to drive. */
  function setLight() { /* daylight house: no light rig */ }

  function setSizeState(s) {
    state.sizeState = s;
    state.targetScale = s === 'grow' ? 1.45 : s === 'shrink' ? 0.62 : 1;
  }

  function update(dt, t, aim) {
    // Smooth scale transition toward the target (grow/shrink is VISIBLE).
    state.sizeScale += (state.targetScale - state.sizeScale) * Math.min(1, dt * 5);
    g.scale.setScalar(state.sizeScale);
    // Falling bob + dress sway.
    g.rotation.z = Math.sin(t * 1.1) * 0.06;
    dress.scale.x = 1 + Math.sin(t * 2.2) * 0.05;
    dress.scale.z = 1 + Math.cos(t * 1.9) * 0.05;
  }

  return {
    // Live getters: the state object mutates in place, so the returned
    // handle must read it live (a spread would freeze sizeScale at 1).
    get group() { return g; },
    get lightRadius() { return state.lightRadius; },
    get sizeState() { return state.sizeState; },
    get sizeScale() { return state.sizeScale; },
    get targetScale() { return state.targetScale; },
    setLight, setSizeState, update,
  };
}
