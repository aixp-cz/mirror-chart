'use strict';
const fs = require('fs');
const path = require('path');
const MC = require('../docs/js/geometry.js');

function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const r = rng(42);
const rand12 = Array.from({ length: 12 }, () => Math.round(r() * 100) / 10);
const rand12b = Array.from({ length: 12 }, () => Math.round(r() * 100) / 10);

const cases = [
  ['a', { f: [1, 2, 3, 5, 8, 13], g: [13, 8, 5, 3, 2, 1] }],
  ['b', { f: [5, 5, 5, 5], g: [1, 9, 1, 9] }],
  ['c', { f: [0, 10], g: [10, 0], thetaDeg: 30 }],
  ['d', { f: rand12, g: rand12b, thetaDeg: 60, depth: 12 }],
  ['e', { f: [1, 2, 3, 5, 8, 13], g: [13, 8, 5, 3, 2, 1], plate: false }],
  ['x', { f: [2, 3, 4, 6, 7, 9, 12, 14], g: [14, 12, 9, 7, 6, 4, 3, 2], eyeDistance: 500, exact: true }]
];

let failed = false;
function fail(msg) { console.log('  CHYBA: ' + msg); failed = true; }

function checkShell(P, from, to, label) {
  const ids = new Map();
  const id = (o) => {
    const k = [0, 1, 2].map((d) => Math.round(P[o + d] / 1e-4)).join(',');
    if (!ids.has(k)) ids.set(k, ids.size);
    return ids.get(k);
  };
  const dir = new Map();
  let vol = 0;
  for (let t = from; t < to; t++) {
    const o = t * 9;
    const v = [id(o), id(o + 3), id(o + 6)];
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) fail(label + ': degenerovaný trojúhelník ' + t);
    for (let e = 0; e < 3; e++) {
      const k = v[e] + '>' + v[(e + 1) % 3];
      dir.set(k, (dir.get(k) || 0) + 1);
    }
    const a = [P[o], P[o + 1], P[o + 2]], b = [P[o + 3], P[o + 4], P[o + 5]], c = [P[o + 6], P[o + 7], P[o + 8]];
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  let bad = 0;
  for (const [k, c] of dir) {
    const [a, b] = k.split('>');
    if (c !== 1 || dir.get(b + '>' + a) !== 1) bad++;
  }
  if (bad) fail(label + ': ' + bad + ' hran není sdílených právě dvěma opačně orientovanými trojúhelníky');
  if (!(vol > 0)) fail(label + ': objem ' + vol + ' není kladný');
  return vol;
}

function silhouette(mesh, p, c, th) {
  const P = mesh.positions, s = Math.sin(th), co = Math.cos(th);
  let uf = -Infinity, ub = -Infinity;
  for (let t = 0; t < mesh.triangleCount; t++) {
    for (let e = 0; e < 3; e++) {
      const a = t * 9 + e * 3, b = t * 9 + ((e + 1) % 3) * 3;
      const xa = P[a], xb = P[b];
      if ((xa - c) * (xb - c) > 0 || xa === xb) continue;
      const k = (c - xa) / (xb - xa);
      const y = P[a + 1] + k * (P[b + 1] - P[a + 1]);
      const z = P[a + 2] + k * (P[b + 2] - P[a + 2]);
      uf = Math.max(uf, z * co + y * s);
      ub = Math.max(ub, z * co - (y - p.depth) * s);
    }
  }
  return [uf, ub];
}

for (const [name, params] of cases) {
  console.log('Případ (' + name + ')');
  const p = Object.assign(MC.defaults(), params);
  const mesh = MC.buildMesh(params);
  const P = mesh.positions;
  const th = p.thetaDeg * Math.PI / 180;

  // 1 uzavřenost
  const vw = checkShell(P, 0, mesh.wallTriangleCount, 'stěna');
  let vp = 0;
  if (p.plate) vp = checkShell(P, mesh.wallTriangleCount, mesh.triangleCount, 'deska');
  else if (mesh.triangleCount !== mesh.wallTriangleCount) fail('plate=false, ale síť obsahuje desku');

  // 2 projekce
  const vmax = Math.max.apply(null, p.f.concat(p.g)) || 1;
  const hmin = p.depth * Math.sin(th) + 2;
  const U = (v) => hmin + v / vmax * (p.height - hmin);
  const n = p.f.length;
  const interp = (arr, x) => {
    const tt = x / p.width * (n - 1);
    let i = Math.min(Math.floor(tt), n - 2);
    const fr = tt - i;
    return U(arr[i]) * (1 - fr) + U(arr[i + 1]) * fr;
  };
  let df = 0, db = 0;
  const skip = !!params.exact; // přesný režim: jen uzavřenost, objem, STL
  for (let i = 0; i < 400; i++) {
    const x = (i + 0.5) / 400 * p.width;
    const [uf, ub] = silhouette(mesh, p, x, th);
    df = Math.max(df, Math.abs(uf - interp(p.f, x)));
    db = Math.max(db, Math.abs(ub - interp(p.g, x)));
  }
  if (!skip && !(df <= 0.05)) fail('odchylka zepředu ' + df);
  if (!skip && !(db <= 0.05)) fail('odchylka zezadu ' + db);

  // 3 rovná základna
  for (const q of skip ? [] : mesh.ridge) {
    let hasA = false, hasB = false;
    for (let t = 0; t < mesh.wallTriangleCount * 3; t++) {
      const o = t * 3;
      if (Math.abs(P[o] - q.x) < 1e-3 && Math.abs(P[o + 2]) < 1e-6) {
        if (Math.abs(P[o + 1]) < 1e-6) hasA = true;
        if (Math.abs(P[o + 1] - p.depth) < 1e-5) hasB = true;
      }
    }
    if (!hasA || !hasB) { fail('chybí základna v x=' + q.x); break; }
  }

  // 4 STL
  const stl = MC.toSTL(mesh, name);
  if (stl.byteLength !== 84 + 50 * mesh.triangleCount) fail('délka STL');
  if (new DataView(stl).getUint32(80, true) !== mesh.triangleCount) fail('počet v hlavičce STL');
  if (name === 'a') {
    const out = path.join(__dirname, 'out', 'rust-pokles.stl');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(stl));
  }

  // 5 výpis
  const ys = mesh.ridge.map((q) => q.y);
  const b = mesh.bounds, f1 = (v) => v.toFixed(2);
  console.log('  trojúhelníků ' + mesh.triangleCount + ' (stěna ' + mesh.wallTriangleCount + ')');
  console.log('  rozměry ' + f1(b.max[0] - b.min[0]) + ' x ' + f1(b.max[1] - b.min[1]) + ' x ' + f1(b.max[2] - b.min[2]) + ' mm');
  console.log('  hřeben y min ' + f1(Math.min.apply(null, ys)) + ', max ' + f1(Math.max.apply(null, ys)) + ' mm');
  console.log('  odchylka zepředu ' + df.toFixed(5) + ' mm, zezadu ' + db.toFixed(5) + ' mm');
  console.log('  objem stěny ' + f1(vw) + ', desky ' + f1(vp) + ' mm3');
}

console.log(failed ? 'SELHÁNÍ' : 'VŠE V POŘÁDKU');
process.exit(failed ? 1 : 0);
