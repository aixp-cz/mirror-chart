const { buildMesh, defaults } = require('../docs/js/geometry.js');

const params = { f: [2, 3, 4, 6, 7, 9, 12, 14], g: [14, 12, 9, 7, 6, 4, 3, 2] };
const p = Object.assign(defaults(), params);
let R, Ym;
const th = p.thetaDeg * Math.PI / 180, S = Math.sin(th), Co = Math.cos(th);
const C = [p.width / 2, p.depth / 2, 0];
const dir = [0, -Co, S], right = [1, 0, 0], up = [0, S, Co];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function project(P, D) {
  const rel = [P[0] - C[0], P[1] - C[1], P[2] - C[2]];
  const t = D / (D - dot(rel, dir));
  const E = [D * dir[0], D * dir[1], D * dir[2]]; // relative to C
  const X = [E[0] + t * (rel[0] - E[0]), E[1] + t * (rel[1] - E[1]), E[2] + t * (rel[2] - E[2])];
  return [dot(X, right), dot(X, up)];
}

function interp(xs, ys, x) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
  const t = (x - xs[lo]) / (xs[hi] - xs[lo]);
  return ys[lo] * (1 - t) + ys[hi] * t;
}

function view(D, mirror, mesh) {
  R = mesh.ridge; Ym = mesh.mirrorY;
  const tf = (P) => mirror ? [P[0], 2 * Ym - P[1], P[2]] : P;
  const rp = R.map((q) => project(tf([q.x, q.y, q.z]), D));
  const bp = R.map((q) => project(tf([q.x, mirror ? p.depth : 0, 0]), D));
  // straightness of base
  const a0e = bp[0], a1e = bp[bp.length - 1];
  let straight = 0;
  for (const q of bp) {
    const lb = a0e[1] + (q[0] - a0e[0]) / (a1e[0] - a0e[0]) * (a1e[1] - a0e[1]);
    straight = Math.max(straight, Math.abs(q[1] - lb));
  }
  const ba = bp.map((q) => q[0]), bb = bp.map((q) => q[1]);
  const h = rp.map((q) => q[1] - interp(ba, bb, q[0]));
  const u = R.map((q) => mirror ? q.ub : q.uf);
  const xs = R.map((q) => q.x - p.width / 2);
  // LSQ a = s*xc + a0
  const n = R.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n, ma = rp.reduce((a, q) => a + q[0], 0) / n;
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (rp[i][0] - ma); sxx += (xs[i] - mx) ** 2; }
  const s = sxy / sxx, a0 = ma - s * mx;
  const X = R.map((q) => q.x);
  let mxd = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    const xp = (rp[i][0] - a0) / s + p.width / 2;
    const d = Math.abs(h[i] - s * interp(X, u, xp)) / s;
    mxd = Math.max(mxd, d); sum += d;
  }
  return { max: mxd, mean: sum / n, straight };
}

let ok = true;
const f = (v, w = 8) => v.toFixed(4).padStart(w);
function table(title, corrected) {
  console.log('\n' + title);
  console.log('D[mm]     | front max  mean  | mirror max  mean | max %H front/mirror | mean %H front/mirror | base straight dev front/mirror (mm)');
  for (const D of corrected ? [300, 500, 1000, 2000] : [300, 500, 1000, 2000, 1e7]) {
    const mesh = buildMesh(Object.assign({}, params, corrected ? { eyeDistance: D } : {}));
    const a = view(D, false, mesh), b = view(D, true, mesh);
    const pc = (v) => (v / p.height * 100).toFixed(3).padStart(7) + '%';
    console.log(String(D).padEnd(9), '|', f(a.max), f(a.mean), '|', f(b.max), f(b.mean), '|',
      pc(a.max), pc(b.max), '|', pc(a.mean), pc(b.mean), '|',
      a.straight.toExponential(2), b.straight.toExponential(2));
    if (!corrected && D === 1e7) for (const v of [a.max, a.mean, b.max, b.mean, a.straight, b.straight]) if (!(v < 0.01)) ok = false;
  }
}
table('Bez korekce (eyeDistance = 0, rovnoběžné promítání)', false);
table('S korekcí (eyeDistance = D)', true);
console.log(ok ? '\nCHECK D=1e7: OK (all < 0.01 mm)' : '\nCHECK D=1e7: FAILED');

// ---- Odchylka od desky (nezávislá metrika) ----
const vmaxP = Math.max.apply(null, p.f.concat(p.g)) || 1;
const hminP = p.depth * S + 2;
const UP = (v) => hminP + v / vmaxP * (p.height - hminP);
function Hprof(arr, x) {
  const n = arr.length;
  const q = Math.min(Math.max(x, 0), p.width) / p.width * (n - 1);
  const i = Math.min(Math.floor(q), n - 2), fr = q - i;
  return (UP(arr[i]) * (1 - fr) + UP(arr[i + 1]) * fr) / Co;
}
function proj2(P, D, mesh, mirror) {
  const Ey = p.depth / 2 - D * Co, h = D * S, Ym = mesh.mirrorY;
  const ey = mirror ? 2 * Ym - Ey : Ey, plane = mirror ? p.depth : 0;
  const lam = (plane - ey) / (P[1] - ey);
  return [p.width / 2 + lam * (P[0] - p.width / 2), h + lam * (P[2] - h)];
}
function plateDev(D, mesh, mirror) {
  const arr = mirror ? p.g : p.f, eps = 1e-9;
  let mx = 0, sum = 0, cnt = 0;
  for (const q of mesh.ridge) {
    const [x, z] = proj2([q.x, q.y, q.z], D, mesh, mirror);
    if (x < -eps || x > p.width + eps) continue;
    const d = Math.abs(z - Hprof(arr, x));
    mx = Math.max(mx, d); sum += d; cnt++;
  }
  let over = -Infinity, side = 0;
  const P = mesh.positions;
  for (let i = 0; i < mesh.wallTriangleCount * 3; i++) {
    const [x, z] = proj2([P[3 * i], P[3 * i + 1], P[3 * i + 2]], D, mesh, mirror);
    if (x < 0 || x > p.width) { side = Math.max(side, x < 0 ? -x : x - p.width); continue; }
    over = Math.max(over, z - Hprof(arr, x));
  }
  let xmin = Infinity, xmax = -Infinity;
  for (const q of mesh.ridge) {
    const [x] = proj2([q.x, q.y, q.z], D, mesh, mirror);
    xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
  }
  const cut = Math.max(xmin - 0, p.width - xmax);
  return { max: mx, mean: cnt ? sum / cnt : NaN, over, side, cut };
}
const MODES = [['bez korekce', { eyeDistance: 0 }], ['korekce uhlu', {}], ['presne', { exact: true }]];
let exactOk = true;
console.log('\nOdchylka od desky (mm): hreben zepredu max/stred | hreben v zrcadle max/stred | presah nad obrys zepredu/zrcadlo | presah do stran zepredu/zrcadlo | useknuty roh zepredu/zrcadlo');
for (const D of [300, 500, 1000, 2000]) {
  for (const [name, extra] of MODES) {
    const mesh = buildMesh(Object.assign({}, params, { eyeDistance: D }, extra));
    const a = plateDev(D, mesh, false), b = plateDev(D, mesh, true);
    const g = (v) => v.toFixed(4).padStart(9);
    console.log(String(D).padEnd(5), name.padEnd(13), '|', g(a.max), g(a.mean), '|', g(b.max), g(b.mean), '|',
      g(a.over), g(b.over), '|', g(a.side), g(b.side), '|', g(a.cut), g(b.cut));
    if (extra.exact && !(a.max < 0.05 && b.max < 0.05)) exactOk = false;
  }
}
console.log(exactOk ? 'EXACT <0.05 mm: OK' : 'EXACT <0.05 mm: FAILED');
