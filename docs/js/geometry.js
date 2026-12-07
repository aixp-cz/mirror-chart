(function () {
  function defaults() {
    return { width: 120, height: 50, depth: 8, thetaDeg: 45, sub: 8, plate: true, plateThickness: 2, plateMargin: 2, eyeDistance: 0, mirrorGap: 25, exact: false };
  }

  function prep(params) {
    const p = Object.assign(defaults(), params || {});
    for (const k of Object.keys(p)) if (p[k] === undefined || p[k] === null) p[k] = defaults()[k];
    const f = Array.from(p.f || []), g = Array.from(p.g || []);
    if (f.length !== g.length || f.length < 2) {
      throw new Error('Řady f a g musí mít stejnou délku, alespoň 2 hodnoty.');
    }
    p.f = f; p.g = g;
    p.sub = Math.max(1, Math.round(p.sub));
    return p;
  }

  function maxY(R, p) {
    let m = p.depth;
    for (const q of R) m = Math.max(m, q.y);
    if (p.plate) {
      const mg = p.plateMargin;
      for (const q of R) m = Math.max(m, Math.max(p.depth, q.y) + mg);
    }
    return m;
  }

  function ridgeAt(p, thF, thB) {
    const n = p.f.length, th = p.thetaDeg * Math.PI / 180;
    const sF = Math.sin(thF), cF = Math.cos(thF), sB = Math.sin(thB), cB = Math.cos(thB);
    let vmax = Math.max.apply(null, p.f.concat(p.g));
    if (!(vmax > 0)) vmax = 1;
    const hmin = p.depth * Math.sin(th) + 2;
    const U = (v) => hmin + (v / vmax) * (p.height - hmin);
    const m = (n - 1) * p.sub + 1;
    const out = [];
    for (let k = 0; k < m; k++) {
      const t = k / p.sub;
      let i = Math.floor(t);
      if (i >= n - 1) i = n - 2;
      const fr = t - i;
      const uf = U(p.f[i]) * (1 - fr) + U(p.f[i + 1]) * fr;
      const ub = U(p.g[i]) * (1 - fr) + U(p.g[i + 1]) * fr;
      const z = (ub - p.depth * sB + uf * sB / sF) / (cB + sB * cF / sF);
      const y = (uf - z * cF) / sF;
      out.push({ x: k / (m - 1) * p.width, y: y, z: z, uf: uf, ub: ub });
    }
    return out;
  }

  function profile(p) {
    const n = p.f.length, th = p.thetaDeg * Math.PI / 180;
    let vmax = Math.max.apply(null, p.f.concat(p.g));
    if (!(vmax > 0)) vmax = 1;
    const hmin = p.depth * Math.sin(th) + 2;
    const U = (v) => hmin + (v / vmax) * (p.height - hmin);
    const m = (n - 1) * p.sub + 1;
    const xs = [], uf = [], ub = [];
    for (let k = 0; k < m; k++) {
      const t = k / p.sub;
      let i = Math.floor(t);
      if (i >= n - 1) i = n - 2;
      const fr = t - i;
      xs.push(k / (m - 1) * p.width);
      uf.push(U(p.f[i]) * (1 - fr) + U(p.f[i + 1]) * fr);
      ub.push(U(p.g[i]) * (1 - fr) + U(p.g[i + 1]) * fr);
    }
    return { xs: xs, uf: uf, ub: ub };
  }

  // Přesný režim: oko v konečné vzdálenosti, hřeben v rovinách obsahujících přímku E-E'.
  function exactRidge(p, Ym, prof) {
    const th = p.thetaDeg * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
    const D = p.eyeDistance, d = p.depth, W = p.width, xc = W / 2;
    const Ey = d / 2 - D * c, h = D * s, Eyp = 2 * Ym - Ey;
    const xs = prof.xs, m = xs.length;
    const lin = (arr, x) => {
      const q = Math.min(Math.max(x, 0), W) / W * (m - 1);
      let i = Math.min(Math.floor(q), m - 2);
      const fr = q - i;
      return arr[i] * (1 - fr) + arr[i + 1] * fr;
    };
    const Hf = (x) => lin(prof.uf, x) / c, Hb = (x) => lin(prof.ub, x) / c;
    let ts = [];
    for (let k = 0; k < m; k++) {
      for (const H of [Hf, Hb]) {
        const den = H(xs[k]) - h;
        if (Math.abs(den) > 1e-12) ts.push((xs[k] - xc) / den);
      }
    }
    const Hlow = (x) => Math.min(Hf(x), Hb(x));
    for (const xe of [0, W]) {
      const den = Hlow(xe) - h;
      if (Math.abs(den) > 1e-12) ts.push((xe - xc) / den);
    }
    ts.sort((a, b) => b - a);
    const tu = [];
    for (const t of ts) if (!tu.length || tu[tu.length - 1] - t >= 1e-9) tu.push(t);
    const clip = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
    function target(H, t) {
      const phi = (x) => x - xc - t * (H(x) - h);
      if (phi(0) > 0) {
        const z = h + (0 - xc) / t;
        if (z > H(0) + 1e-9) return null;
        return [0, Math.max(z, 0)];
      }
      if (phi(W) < 0) {
        const z = h + xc / t;
        if (z > H(W) + 1e-9) return null;
        return [W, Math.max(z, 0)];
      }
      let lo = 0, hi = W;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (phi(mid) < 0) lo = mid; else hi = mid;
      }
      const x = (lo + hi) / 2;
      return [x, H(x)];
    }
    const out = [];
    for (const t of tu) {
      const tf = target(Hf, t), tb = target(Hb, t);
      if (!tf || !tb) continue;
      const zf = tf[1], zb = tb[1];
      const a = zf - h, b = zb - h;
      const det = Ey * b + (d - Eyp) * a;
      const mu = -(Eyp - Ey) * b / det;
      const y = Ey * (1 - mu), z = h + mu * a;
      out.push({ x: xc + t * (z - h), y: y, z: z, uf: c * zf, ub: c * zb, x0: clip(xc - t * h, 0, W) });
    }
    return out;
  }

  function solve(params) {
    const p = prep(params);
    const th = p.thetaDeg * Math.PI / 180;
    let R = ridgeAt(p, th, th);
    let thF = th, thB = th;
    const D = p.eyeDistance;
    if (typeof D === 'number' && isFinite(D) && D > 0) {
      const c = Math.cos(th), s = Math.sin(th), d = p.depth;
      const Ey = d / 2 - D * c, Ez = D * s;
      if (p.exact) {
        const prof = profile(p);
        let Ym = 0;
        for (let it = 0; it < 4; it++) {
          Ym = maxY(R, p) + p.mirrorGap;
          R = exactRidge(p, Ym, prof);
        }
        thF = Math.atan2(Ez, 0 - Ey);
        thB = Math.atan2(Ez, (2 * Ym - Ey) - d);
      } else {
        for (let it = 0; it < 4; it++) {
          const Ym = maxY(R, p) + p.mirrorGap;
          thF = Math.atan2(Ez, 0 - Ey);
          thB = Math.atan2(Ez, (2 * Ym - Ey) - d);
          R = ridgeAt(p, thF, thB);
        }
      }
    }
    return { p: p, R: R, thF: thF, thB: thB };
  }

  function ridge(params) {
    return solve(params).R;
  }

  function buildMesh(params) {
    const sol = solve(params);
    const p = sol.p, R = sol.R;
    const m = R.length;
    const tris = [];
    const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    function tri(a, b, c) { if (same(a, b) || same(b, c) || same(a, c)) return; tris.push(a, b, c); }

    function shell(rings) {
      // rings[k] = array of [x,y,z] in CCW order in (y,z); +x end cap faces +x
      const r = rings[0].length, m = rings.length;
      for (let k = 0; k < m - 1; k++) {
        for (let e = 0; e < r; e++) {
          const u = e, v = (e + 1) % r;
          tri(rings[k][u], rings[k][v], rings[k + 1][v]);
          tri(rings[k][u], rings[k + 1][v], rings[k + 1][u]);
        }
      }
      function cap(ring, flip) {
        for (let i = 1; i < r - 1; i++) {
          if (flip) tri(ring[0], ring[i + 1], ring[i]);
          else tri(ring[0], ring[i], ring[i + 1]);
        }
      }
      cap(rings[0], true);
      cap(rings[m - 1], false);
    }

    const bx = (q) => (q.x0 !== undefined ? q.x0 : q.x);
    const wall = R.map((q) => [[bx(q), 0, 0], [bx(q), p.depth, 0], [q.x, q.y, q.z]]);
    shell(wall);
    const wallTriangleCount = tris.length / 3;

    if (p.plate) {
      const t = p.plateThickness, mg = p.plateMargin;
      const spans = [];
      for (const q of R) {
        const y0 = Math.min(0, q.y) - mg, y1 = Math.max(p.depth, q.y) + mg;
        const last = spans[spans.length - 1];
        if (last && last.x === bx(q)) { last.y0 = Math.min(last.y0, y0); last.y1 = Math.max(last.y1, y1); }
        else spans.push({ x: bx(q), y0: y0, y1: y1 });
      }
      const plate = spans.map((s) => [[s.x, s.y0, -t], [s.x, s.y1, -t], [s.x, s.y1, 0], [s.x, s.y0, 0]]);
      shell(plate);
    }

    const triangleCount = tris.length / 3;
    const positions = new Float32Array(triangleCount * 9);
    const normals = new Float32Array(triangleCount * 9);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < triangleCount; i++) {
      const a = tris[3 * i], b = tris[3 * i + 1], c = tris[3 * i + 2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      [a, b, c].forEach((v, j) => {
        const o = i * 9 + j * 3;
        positions[o] = v[0]; positions[o + 1] = v[1]; positions[o + 2] = v[2];
        normals[o] = nx; normals[o + 1] = ny; normals[o + 2] = nz;
        for (let d = 0; d < 3; d++) {
          if (v[d] < mn[d]) mn[d] = v[d];
          if (v[d] > mx[d]) mx[d] = v[d];
        }
      });
    }
    const deg = 180 / Math.PI;
    return {
      positions, normals, triangleCount, wallTriangleCount, bounds: { min: mn, max: mx }, ridge: R,
      mirrorY: mx[1] + p.mirrorGap, thetaFrontDeg: sol.thF * deg, thetaBackDeg: sol.thB * deg
    };
  }

  function toSTL(mesh, name) {
    const n = mesh.triangleCount;
    const buf = new ArrayBuffer(84 + 50 * n);
    const dv = new DataView(buf);
    const hdr = String(name || 'mirror-chart').slice(0, 79);
    for (let i = 0; i < hdr.length; i++) dv.setUint8(i, hdr.charCodeAt(i) & 0x7f);
    dv.setUint32(80, n, true);
    let o = 84;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) dv.setFloat32(o + 4 * j, mesh.normals[i * 9 + j], true);
      for (let j = 0; j < 9; j++) dv.setFloat32(o + 12 + 4 * j, mesh.positions[i * 9 + j], true);
      dv.setUint16(o + 48, 0, true);
      o += 50;
    }
    return buf;
  }

  const api = { ridge, buildMesh, toSTL, defaults };
  if (typeof window !== 'undefined') window.MirrorChart = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
