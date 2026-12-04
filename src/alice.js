// alice.js — Alice herself, falling through the Rabbit House (ALICE HOLE v3)
//
// A small procedural Alice: blue dress, white apron, blonde hair.
// v3: ARTICULATED RUN CYCLE — she runs (cartoon-style, in the air) instead
// of sliding as one rigid pose. Separate hip/shoulder pivots + knee/elbow
// pivots: legs alternate forward/back with knee bend, arms swing opposite
// to the legs, body bobs on each step, dress + apron sway, hair bounces.
// Cycle speed follows fall speed; grow = bigger stride, shrink = quicker
// smaller steps. A hit triggers a short flinch (tuck + fast burst).
// The cycle lives on an inner `rig` group — the outer group stays free for
// main.js (position, lean, scale), so the two never fight.
// LOW-POLY (v3 update): faceted flat-shaded geometry — low segment counts,
// flatShading on every material, chunky geometric limbs/dress/hair.
// v2: NO light rig — the house is lit by daylight, so there is no
// SpotLight, no glow sprite, no beam, no light radius. Her Curiosity lives
// in the HUD bar only (main.js).
// Size state (normal / grow / shrink) scales the whole group and is driven
// by main.js through setSizeState() with a smooth transition.

import * as THREE from 'three';

const TAU = Math.PI * 2;

export function createAlice(scene) {
  const g = new THREE.Group();
  // Inner rig: everything animated lives here (outer group = main.js).
  const rig = new THREE.Group();
  g.add(rig);

  const dressMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x2a4fd8, emissive: 0x16286a, emissiveIntensity: 0.55, roughness: 0.75, metalness: 0.05 });
  const apronMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2f0e8, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2c9a0, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2c94c, roughness: 0.6, emissive: 0x664411, emissiveIntensity: 0.25 });
  const shoeMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x1a1a22, roughness: 0.5 });
  const stockingMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xf2f0e8, roughness: 0.9 });

  // --- Dress: flared cone on its own pivot so it can sway with the run.
  // Shorter than v2 (hem at knee level) so the running legs read clearly
  // below it instead of hiding inside the skirt.
  const dressPivot = new THREE.Group();
  dressPivot.position.y = 0.15;
  rig.add(dressPivot);
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.05, 6), dressMat);
  dress.position.y = -0.45;
  dressPivot.add(dress);
  // Apron rides the dress pivot — it sways with the skirt.
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.8, 0.08), apronMat);
  apron.position.set(0, -0.4, 0.48);
  apron.rotation.x = 0.12;
  dressPivot.add(apron);
  // Apron bow at the back.
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.1), apronMat);
  bow.position.set(0, 0.05, -0.5);
  dressPivot.add(bow);

  // --- Torso ---
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.55, 6), dressMat);
  torso.position.y = 0.45;
  rig.add(torso);

  // --- Head on a neck pivot (nod + hair lag) ---
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.78;
  rig.add(headGroup);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 7, 5), skinMat);
  head.position.y = 0.27;
  headGroup.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.38, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.y = 0.34;
  headGroup.add(hair);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 5, 8), new THREE.MeshStandardMaterial({ flatShading: true, color: 0x11131c, roughness: 0.4 }));
  band.position.y = 0.4;
  band.rotation.x = Math.PI / 2 - 0.25;
  headGroup.add(band);

  // --- Arms: shoulder pivots + elbow pivots (swing opposite to the legs) ---
  function makeArm(side) { // side: -1 left, +1 right
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.42, 0.68, 0.05);
    shoulder.rotation.z = side * 0.5; // arms held slightly out
    rig.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.7, 6), skinMat);
    upper.position.y = -0.35;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.7;
    shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.6, 6), skinMat);
    fore.position.y = -0.3;
    elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), skinMat);
    hand.position.y = -0.62;
    elbow.add(hand);
    return { shoulder, elbow };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // --- Legs: hip pivots + knee pivots (the run cycle lives here) ---
  function makeLeg(side) { // side: -1 left, +1 right
    const hip = new THREE.Group();
    hip.position.set(side * 0.18, -0.7, 0);
    rig.add(hip);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.55, 6), stockingMat);
    thigh.position.y = -0.27;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.55;
    hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 6), stockingMat);
    shin.position.y = -0.25;
    knee.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.32), shoeMat);
    shoe.position.set(0, -0.52, 0.06);
    knee.add(shoe);
    return { hip, knee };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Pocket watch on a chain at her waist — a plain gold prop now, not a
  // light source (the house is lit by daylight).
  const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 6),
    new THREE.MeshStandardMaterial({ flatShading: true, color: 0xc9a227, metalness: 0.8, roughness: 0.25, emissive: 0x664411, emissiveIntensity: 0.25 }));
  watch.rotation.x = Math.PI / 2;
  watch.position.set(0.3, -0.15, 0.45);
  rig.add(watch);

  scene.add(g);

  const state = {
    group: g,
    // v2: no light radius — the house is lit. Kept as 0 so the HUD/test
    // hook never reads a stale radius.
    lightRadius: 0,
    sizeState: 'normal', // normal | grow | shrink
    sizeScale: 1,
    targetScale: 1,
    phase: 0,      // run-cycle phase (radians) — advances with fall speed
    flinch: 0,     // seconds left of the hit flinch (tuck + fast burst)
  };

  /** v2 no-op (kept for call-site compatibility): curiosity lives in the
   *  HUD bar only — there is no light to drive. */
  function setLight() { /* daylight house: no light rig */ }

  function setSizeState(s) {
    state.sizeState = s;
    state.targetScale = s === 'grow' ? 1.45 : s === 'shrink' ? 0.62 : 1;
  }

  /** Hit flinch: tuck the limbs and burst the cycle for a beat. */
  function flinch() { state.flinch = 0.4; }

  function update(dt, t, aim, fallSpeed = 4.6) {
    // Smooth scale transition toward the target (grow/shrink is VISIBLE).
    state.sizeScale += (state.targetScale - state.sizeScale) * Math.min(1, dt * 5);
    g.scale.setScalar(state.sizeScale);

    // --- Run cycle: frequency follows fall speed; grow strides bigger,
    // shrink steps quicker and smaller. (Alice faces +z; forward swing is
    // negative rotation.x for a limb hanging down -y.)
    const rateMul = state.sizeState === 'grow' ? 0.9 : state.sizeState === 'shrink' ? 1.25 : 1;
    const ampMul = state.sizeState === 'grow' ? 1.25 : state.sizeState === 'shrink' ? 0.7 : 1;
    let freq = TAU * 2.6 * (fallSpeed / 4.6) * rateMul;
    let flinchW = 0;
    if (state.flinch > 0) {
      state.flinch = Math.max(0, state.flinch - dt);
      flinchW = state.flinch / 0.4;
      freq *= 1.8; // fast burst while flinching
    }
    state.phase += dt * freq;
    const ph = state.phase;
    const amp = ampMul;

    // Legs: alternate forward/back; knee bends as the leg swings forward.
    legL.hip.rotation.x = -0.85 * amp * Math.sin(ph);
    legR.hip.rotation.x = 0.85 * amp * Math.sin(ph);
    legL.knee.rotation.x = 0.15 + 1.05 * amp * Math.max(0, Math.sin(ph + 0.3));
    legR.knee.rotation.x = 0.15 + 1.05 * amp * Math.max(0, Math.sin(ph + Math.PI + 0.3));

    // Arms: swing opposite to the same-side leg, elbows bent and pumping.
    armL.shoulder.rotation.x = 0.15 + 0.65 * amp * Math.sin(ph + Math.PI);
    armR.shoulder.rotation.x = 0.15 + 0.65 * amp * Math.sin(ph);
    armL.elbow.rotation.x = -0.75 - 0.3 * amp * Math.sin(ph + Math.PI + 0.5);
    armR.elbow.rotation.x = -0.75 - 0.3 * amp * Math.sin(ph + 0.5);

    // Hit flinch: tuck knees up, arms thrown forward/up.
    if (flinchW > 0) {
      const fw = flinchW;
      legL.hip.rotation.x += (-0.9 - legL.hip.rotation.x) * fw;
      legR.hip.rotation.x += (-0.9 - legR.hip.rotation.x) * fw;
      legL.knee.rotation.x += (1.25 - legL.knee.rotation.x) * fw;
      legR.knee.rotation.x += (1.25 - legR.knee.rotation.x) * fw;
      armL.shoulder.rotation.x += (-1.4 - armL.shoulder.rotation.x) * fw;
      armR.shoulder.rotation.x += (-1.4 - armR.shoulder.rotation.x) * fw;
    }

    // Body bob: one bounce per step (two per full cycle).
    rig.position.y = 0.07 * Math.abs(Math.sin(ph));
    // Slight forward lean, more at higher fall speed.
    rig.rotation.x = 0.1 + 0.04 * (fallSpeed / 4.6);

    // Dress + apron sway with the stride (they ride the dress pivot).
    dressPivot.rotation.x = 0.16 * Math.sin(ph + 0.6);
    dressPivot.rotation.z = 0.05 * Math.sin(ph * 0.5);
    dress.scale.x = 1 + Math.sin(ph * 2) * 0.04;
    dress.scale.z = 1 + Math.cos(ph * 2) * 0.04;

    // Head nod + hair bounce (lagging the stride).
    headGroup.rotation.x = 0.06 * Math.sin(ph + 1.1);
    headGroup.rotation.z = 0.04 * Math.sin(ph * 0.5 + 0.7);
    hair.position.y = 0.34 + 0.04 * Math.abs(Math.sin(ph + 0.9));
    hair.rotation.x = -0.12 * Math.sin(ph + 1.3);

    // Watch chain swings a touch.
    watch.rotation.z = 0.1 * Math.sin(ph + 2);
  }

  /** Current run-cycle pose, for the playtest hooks. */
  function pose() {
    return {
      phase: +state.phase.toFixed(2),
      thighL: +legL.hip.rotation.x.toFixed(2),
      thighR: +legR.hip.rotation.x.toFixed(2),
      shinL: +legL.knee.rotation.x.toFixed(2),
      shinR: +legR.knee.rotation.x.toFixed(2),
      armL: +armL.shoulder.rotation.x.toFixed(2),
      armR: +armR.shoulder.rotation.x.toFixed(2),
      bob: +rig.position.y.toFixed(3),
    };
  }

  return {
    // Live getters: the state object mutates in place, so the returned
    // handle must read it live (a spread would freeze sizeScale at 1).
    get group() { return g; },
    get lightRadius() { return state.lightRadius; },
    get sizeState() { return state.sizeState; },
    get sizeScale() { return state.sizeScale; },
    get targetScale() { return state.targetScale; },
    get phase() { return state.phase; },
    setLight, setSizeState, update, flinch, pose,
  };
}
