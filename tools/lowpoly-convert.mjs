// lowpoly-convert.mjs — one-off transform: make the whole game LOW-POLY.
// Applies faceted flat-shaded geometry everywhere procedural:
//   - every MeshStandardMaterial gets flatShading: true
//   - SphereGeometry radial/height segments -> 7, 5
//   - CylinderGeometry radial segments -> 6
//   - ConeGeometry radial segments >= 7 -> 6 (smaller ones already chunky)
//   - TorusGeometry radial/tubular segments -> 5, 8
//   - CircleGeometry segments -> 8 (octagons)
//   - RingGeometry segments -> 12
// BoxGeometry / PlaneGeometry are already faceted — untouched.
// Run once: node tools/lowpoly-convert.mjs  (idempotent: re-running is a no-op)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const FILES = ['src/alice.js', 'src/world.js', 'src/creatures.js', 'src/main.js'];

const RULES = [
  // flat shading on every standard material
  [/new THREE\.MeshStandardMaterial\(\{(?!\s*flatShading)/g, 'new THREE.MeshStandardMaterial({ flatShading: true,'],
  // spheres -> 7 wide, 5 tall (keeps any extra phi/theta args)
  [/SphereGeometry\(([^,]+),\s*\d+,\s*\d+/g, 'SphereGeometry($1, 7, 5'],
  // cylinders -> 6-sided
  [/CylinderGeometry\(([^,]+,[^,]+,[^,]+,)\s*\d+/g, 'CylinderGeometry($1 6'],
  // cones with radial >= 7 -> 6-sided
  [/ConeGeometry\(([^,]+,[^,]+,)\s*(?:[7-9]|[1-9]\d+)/g, 'ConeGeometry($1 6'],
  // tori -> 5 radial, 8 tubular (keeps any arc arg)
  [/TorusGeometry\(([^,]+,[^,]+,)\s*\d+,\s*\d+/g, 'TorusGeometry($1 5, 8'],
  // circles -> octagons
  [/CircleGeometry\(([^,]+,)\s*\d+/g, 'CircleGeometry($1 8'],
  // rings -> 12 segments
  [/RingGeometry\(([^,]+,[^,]+,)\s*\d+/g, 'RingGeometry($1 12'],
];

for (const f of FILES) {
  const fp = path.join(ROOT, f);
  let src = fs.readFileSync(fp, 'utf8');
  let total = 0;
  for (const [re, rep] of RULES) {
    let n = 0;
    src = src.replace(re, (...a) => { n++; return rep.replace(/\$(\d)/g, (_, i) => a[+i] ?? ''); });
    total += n;
  }
  fs.writeFileSync(fp, src);
  console.log(`${f}: ${total} replacements`);
}
