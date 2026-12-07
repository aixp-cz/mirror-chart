(function () {
const THREE = window.__THREE;
const OrbitControls = window.__OrbitControls;

const MC = window.MirrorChart;
const $ = (id) => document.getElementById(id);

/* ---------- předvolby ---------- */
const hory = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23;
  const g = (c, w) => Math.exp(-(((t - c) / w) ** 2));
  return Math.round((4 + 9 * g(0.28, 0.12) + 15 * g(0.62, 0.14) + 7 * g(0.9, 0.08)) * 10) / 10;
});
const PRESETS = {
  rust: { a: [2, 3, 4, 6, 7, 9, 12, 14], b: [14, 12, 9, 7, 6, 4, 3, 2] },
  trzby: { a: [3, 5, 8, 12, 13, 14, 14, 15], b: [2, 2, 3, 5, 9, 14, 19, 25] },
  hory: { a: hory, b: [8, 8, 8, 14, 14, 14, 6, 6, 10, 10, 10, 10, 18, 18, 5, 5, 5, 12, 12, 9, 9, 9, 15, 15] },
  klid: { a: Array(12).fill(6), b: [6, 6, 7, 5, 9, 2, 12, 1, 14, 3, 8, 6] },
};

/* ---------- stav ---------- */
const state = { f: PRESETS.rust.a, g: PRESETS.rust.b, mesh: null, view: 'illusion' };

/* ---------- parsování ---------- */
function parseSeries(text, name) {
  const parts = text.split(/[\s;]+/).filter(Boolean);
  if (parts.length === 0) throw new Error(`Řada ${name} je prázdná.`);
  return parts.map((p) => {
    const v = Number(p.replace(',', '.'));
    if (!Number.isFinite(v)) throw new Error(`Řada ${name}: „${p}“ není číslo.`);
    return v;
  });
}
function eyeMm() {
  const v = +$('eye').value;
  return v >= 210 ? 0 : v * 10;
}
function readParams() {
  return {
    width: +$('width').value,
    height: +$('height').value,
    depth: +$('depth').value,
    thetaDeg: +$('theta').value,
    eyeDistance: eyeMm(),
    exact: eyeMm() > 0,
    plate: $('plate').checked,
  };
}

/* ---------- 3D scéna ---------- */
const viewport = $('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0xe3e6ea);
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.add(new THREE.AmbientLight(0xffffff, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 0.6);
sun.position.set(-40, 120, 150);
scene.add(sun);

// svět v souřadnicích geometrie (x, y, z-nahoru) -> Three (x, z, -y)
const world = new THREE.Group();
world.rotation.x = -Math.PI / 2;
scene.add(world);
let content = new THREE.Group();
world.add(content);

const persp = new THREE.PerspectiveCamera(30, 1.6, 1, 6000);
const ortho = new THREE.OrthographicCamera(-100, 100, 60, -60, 1, 6000);
let camera = ortho;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = false;
controls.addEventListener('change', requestRender);

let box = { min: [0, 0, 0], max: [100, 100, 50] }; // rámeček pro zarámování (geometrické souřadnice)
let half = 60;

const g2t = (x, y, z) => new THREE.Vector3(x, z, -y);

function viewDir(name) {
  const th = (+$('theta').value * Math.PI) / 180;
  if (name === 'side') return g2t(1, 0, 0.0001).normalize();
  if (name === 'top') return g2t(0, -0.03, 1).normalize();
  return g2t(0, -Math.cos(th), Math.sin(th)).normalize();
}

function fitView(name, keepDir) {
  if (name === 'illusion' && !keepDir && camera === persp && state.mesh && eyeMm() > 0) {
    const th = (+$('theta').value * Math.PI) / 180, D = eyeMm();
    const W = +$('width').value, d = +$('depth').value;
    const E = g2t(W / 2, d / 2 - D * Math.cos(th), D * Math.sin(th));
    const c = g2t(W / 2, d / 2, 0);
    controls.target.copy(c);
    camera.up.set(0, 1, 0);
    camera.position.copy(E);
    camera.far = Math.max(6000, D * 3);
    updateFrustum();
    camera.lookAt(c);
    controls.update();
    requestRender();
    return;
  }
  const dir = keepDir ? camera.position.clone().sub(controls.target).normalize() : viewDir(name);
  const c = new THREE.Vector3(
    (box.min[0] + box.max[0]) / 2,
    (box.min[2] + box.max[2]) / 2,
    -(box.min[1] + box.max[1]) / 2
  );
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, dir).normalize();
  const upv = new THREE.Vector3().crossVectors(dir, right).normalize();
  let hx = 0, hy = 0;
  for (const x of [box.min[0], box.max[0]])
    for (const y of [box.min[1], box.max[1]])
      for (const z of [box.min[2], box.max[2]]) {
        const d = g2t(x, y, z).sub(c);
        hx = Math.max(hx, Math.abs(d.dot(right)));
        hy = Math.max(hy, Math.abs(d.dot(upv)));
      }
  const a = viewport.clientWidth / Math.max(1, viewport.clientHeight);
  half = Math.max(hy, hx / a) * 1.06;
  controls.target.copy(c);
  camera.up.set(0, 1, 0);
  const R = camera === persp ? half / Math.tan((persp.fov * Math.PI) / 360) : 1500;
  camera.position.copy(c).addScaledVector(dir, R);
  updateFrustum();
  camera.lookAt(c);
  controls.update();
  requestRender();
}

function updateFrustum() {
  const a = viewport.clientWidth / Math.max(1, viewport.clientHeight);
  if (camera === ortho) {
    ortho.left = -half * a; ortho.right = half * a; ortho.top = half; ortho.bottom = -half;
    ortho.zoom = 1;
  } else {
    persp.aspect = a;
  }
  camera.updateProjectionMatrix();
}

function setView(name) {
  state.view = name;
  fitView(name, false);
}

function resize() {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  updateFrustum();
  requestRender();
}
new ResizeObserver(resize).observe(viewport);

let queued = false;
function requestRender() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; renderer.render(scene, camera); });
}

function disposeGroup(grp) {
  grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}

function buildScene(mesh, params) {
  world.remove(content);
  disposeGroup(content);
  content = new THREE.Group();
  world.add(content);

  const W = params.width;
  const Ym = mesh.mirrorY;
  const zMin = mesh.bounds.min[2];
  const th = (params.thetaDeg * Math.PI) / 180;
  const zTop = Math.min((mesh.bounds.max[2] + Ym * Math.tan(th)) * 1.15 + 10, 500);
  const mx0 = -12, mx1 = W + 12;

  // stěna a deska zvlášť, aby deska nesplývala s grafem
  const cut = mesh.wallTriangleCount * 9;
  const mkGeo = (a, b) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(mesh.positions.subarray(a, b), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(mesh.normals.subarray(a, b), 3));
    return g;
  };
  const geo = mkGeo(0, cut);
  const plateGeo = mesh.positions.length > cut ? mkGeo(cut, mesh.positions.length) : null;

  const tableGeo = new THREE.PlaneGeometry(W + 60, Ym + 40);
  tableGeo.translate(W / 2, (Ym - 40) / 2, zMin - 0.03);

  const stencilWrite = {
    stencilWrite: true, stencilRef: 1,
    stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  };
  const stencilRead = {
    stencilWrite: true, stencilRef: 1,
    stencilFunc: THREE.EqualStencilFunc,
    stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp,
  };

  const objMat = new THREE.MeshLambertMaterial({ color: 0x1f3a6e });
  const tableMat = new THREE.MeshLambertMaterial({ color: 0xd6dade });
  const objMatR = new THREE.MeshLambertMaterial({ color: 0x5d7fb8, ...stencilRead });
  const tableMatR = new THREE.MeshLambertMaterial({ color: 0xe4e9ee, ...stencilRead });

  const plateMat = new THREE.MeshLambertMaterial({ color: 0xaeb4bb });
  const plateMatR = new THREE.MeshLambertMaterial({ color: 0xc9cfd6, ...stencilRead });
  const real = [new THREE.Mesh(geo, objMat), new THREE.Mesh(tableGeo, tableMat)];
  if (plateGeo) real.push(new THREE.Mesh(plateGeo, plateMat));
  real.forEach((m) => { m.renderOrder = 1; content.add(m); });

  const maskGeo = new THREE.PlaneGeometry(mx1 - mx0, zTop - zMin);
  maskGeo.rotateX(Math.PI / 2);
  maskGeo.translate((mx0 + mx1) / 2, Ym, (zMin + zTop) / 2);
  const mask = new THREE.Mesh(maskGeo, new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, side: THREE.DoubleSide, ...stencilWrite,
  }));
  mask.renderOrder = 2;
  content.add(mask);

  // zrcadlená kopie: scale.y = -1 kolem roviny y = Ym (Three obrátí orientaci stran sám)
  const refl = new THREE.Group();
  refl.scale.set(1, -1, 1);
  refl.position.set(0, 2 * Ym, 0);
  const rObj = new THREE.Mesh(geo, objMatR);
  const rTab = new THREE.Mesh(tableGeo, tableMatR);
  const rAll = [rObj, rTab];
  if (plateGeo) rAll.push(new THREE.Mesh(plateGeo, plateMatR));
  rAll.forEach((m) => { m.renderOrder = 3; refl.add(m); });
  content.add(refl);

  // sklo a rám
  const pane = new THREE.Mesh(maskGeo.clone(), new THREE.MeshBasicMaterial({
    color: 0xcfd8e6, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide,
  }));
  pane.renderOrder = 10;
  content.add(pane);
  const frameMat = new THREE.MeshBasicMaterial({ color: 0x2a2825 });
  const t = 3;
  const bar = (w, h, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, h), frameMat);
    m.position.set(x, Ym + t / 2, z);
    content.add(m);
  };
  const hgt = zTop - zMin;
  bar(t, hgt + 2 * t, mx0 - t / 2, (zMin + zTop) / 2);
  bar(t, hgt + 2 * t, mx1 + t / 2, (zMin + zTop) / 2);
  bar(mx1 - mx0, t, (mx0 + mx1) / 2, zTop + t / 2);
  bar(mx1 - mx0, t, (mx0 + mx1) / 2, zMin - t / 2);

  box = { min: [mx0 - t, -40, zMin - t], max: [mx1 + t, Ym + t, zTop + t] };
}

/* ---------- 2D grafy ---------- */
function drawChart(el, data, color) {
  const w = 300, h = 150, pl = 28, pr = 8, pt = 10, pb = 18;
  const max = Math.max(...data, 1e-9), min = Math.min(0, ...data);
  const X = (i) => pl + ((w - pl - pr) * i) / (data.length - 1);
  const Y = (v) => pt + (h - pt - pb) * (1 - (v - min) / (max - min || 1));
  const pts = data.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`);
  const base = Y(Math.max(0, min)).toFixed(1);
  const fmt = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Plošný graf řady">
    <line x1="${pl}" y1="${base}" x2="${w - pr}" y2="${base}" stroke="#1c1a17" stroke-width="1"/>
    <line x1="${pl}" y1="${pt}" x2="${pl}" y2="${h - pb}" stroke="#cfc8b8" stroke-width="1"/>
    <polygon points="${X(0).toFixed(1)},${base} ${pts.join(' ')} ${X(data.length - 1).toFixed(1)},${base}" fill="${color}" fill-opacity="0.85"/>
    <text x="${pl - 4}" y="${pt + 4}" text-anchor="end" font-size="10" fill="#5e594f">${fmt(max)}</text>
    <text x="${pl - 4}" y="${h - pb}" text-anchor="end" font-size="10" fill="#5e594f">${fmt(min)}</text>
    <text x="${pl}" y="${h - 4}" font-size="10" fill="#5e594f">1</text>
    <text x="${w - pr}" y="${h - 4}" text-anchor="end" font-size="10" fill="#5e594f">${data.length}</text>
  </svg>`;
}

/* ---------- údaje ---------- */
function showStats(mesh, params) {
  const b = mesh.bounds;
  const d = [0, 1, 2].map((i) => b.max[i] - b.min[i]);
  const f1 = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
  // hřeben je vrchol průřezu; pata leží mezi y = 0 (přední hrana) a y = depth (zadní hrana)
  let fwd = 0, back = 0, maxAng = 0;
  for (const r of mesh.ridge) {
    const over = Math.max(-r.y, r.y - params.depth, 0); // přesah hřebene přes hranu paty
    if (-r.y > 0) fwd = Math.max(fwd, -r.y);
    if (r.y - params.depth > 0) back = Math.max(back, r.y - params.depth);
    if (r.z > 0.5) maxAng = Math.max(maxAng, (Math.atan(over / r.z) * 180) / Math.PI);
  }
  $('stats').innerHTML = `
    <dt>Rozměry (š × h × v)</dt><dd>${f1(d[0])} × ${f1(d[1])} × ${f1(d[2])} mm</dd>
    <dt>Trojúhelníků</dt><dd>${mesh.triangleCount.toLocaleString('cs-CZ')}</dd>
    <dt>Největší předklon hřebene přes patu</dt><dd>${f1(fwd)} mm</dd>
    <dt>Největší záklon hřebene přes patu</dt><dd>${f1(back)} mm</dd>
    <dt>Největší převis od svislice</dt><dd>${f1(maxAng)}°</dd>`;
  const warn = $('warn');
  if (maxAng > 45) {
    warn.hidden = false;
    warn.textContent = `Převis hřebene přes patu dosahuje ${f1(maxAng)}° od svislice (víc než 45°). Tisk bez podpěr nemusí vyjít; zkuste větší tloušťku paty, nižší výšku nebo menší úhel pohledu.`;
  } else {
    warn.hidden = true;
  }
}

/* ---------- aktualizace ---------- */
function showError(msg) {
  const e = $('error');
  e.hidden = !msg;
  e.textContent = msg || '';
}

function update(refit = true) {
  let f, g;
  try {
    f = parseSeries($('seriesA').value, 'A');
    g = parseSeries($('seriesB').value, 'B');
    if (f.length < 2 || f.length > 40) throw new Error('Řady musí mít 2 až 40 hodnot.');
    if (f.length !== g.length) throw new Error(`Řady mají různý počet hodnot (A: ${f.length}, B: ${g.length}).`);
  } catch (err) {
    showError(err.message + ' Zobrazeno je poslední platné těleso.');
    return;
  }
  const params = readParams();
  let mesh;
  try {
    mesh = MC.buildMesh({ f, g, ...params });
  } catch (err) {
    showError((err && err.message ? err.message : 'Těleso se nepodařilo sestavit.') + ' Zobrazeno je poslední platné těleso.');
    return;
  }
  showError('');
  state.f = f; state.g = g; state.mesh = mesh;
  drawChart($('chartA'), f, '#1f3a6e');
  drawChart($('chartB'), g, '#b3261e');
  buildScene(mesh, params);
  showStats(mesh, params);
  if (refit) fitView(state.view, state.userOrbited);
  else requestRender();
}

/* ---------- události ---------- */
function setSeries(a, b) {
  $('seriesA').value = a.map(String).join(' ');
  $('seriesB').value = b.map(String).join(' ');
}
document.querySelectorAll('[data-preset]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const p = PRESETS[btn.dataset.preset];
    setSeries(p.a, p.b);
    update();
  })
);
document.querySelectorAll('[data-view]').forEach((btn) =>
  btn.addEventListener('click', () => { state.userOrbited = false; setView(btn.dataset.view); })
);
controls.addEventListener('start', () => { state.userOrbited = true; });

let timer;
const debounced = () => { clearTimeout(timer); timer = setTimeout(update, 150); };
$('seriesA').addEventListener('input', debounced);
$('seriesB').addEventListener('input', debounced);

function fmtOut(id) {
  if (id === 'eye' && +$('eye').value >= 210) return '∞ (rovnoběžně)';
  return $(id).value.replace('.', ',') + outs[id];
}
const outs = { width: ' mm', height: ' mm', depth: ' mm', theta: '°', eye: ' cm' };
for (const id of Object.keys(outs)) {
  const el = $(id), out = $('o-' + id);
  const sync = () => { out.textContent = fmtOut(id); };
  sync();
  el.addEventListener('input', () => {
    sync();
    if (id === 'theta' || id === 'eye') { state.userOrbited = false; state.view = 'illusion'; }
    debounced();
  });
}
$('plate').addEventListener('change', update);
$('persp').addEventListener('change', () => {
  camera = $('persp').checked ? persp : ortho;
  controls.object = camera;
  fitView(state.view, false);
});
$('download').addEventListener('click', () => {
  if (!state.mesh) return;
  const blob = new Blob([MC.toSTL(state.mesh, 'graf-v-zrcadle')], { type: 'model/stl' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'graf-v-zrcadle.stl';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

/* ---------- start ---------- */
(function init() {
  if (!MC) {
    showError('Nepodařilo se načíst geometrii (js/geometry.js).');
    return;
  }
  const d = MC.defaults();
  for (const k of ['width', 'height', 'depth']) $(k).value = d[k];
  $('theta').value = d.thetaDeg;
  $('plate').checked = d.plate;
  for (const id of Object.keys(outs)) $('o-' + id).textContent = fmtOut(id);
  setSeries(PRESETS.rust.a, PRESETS.rust.b);
  resize();
  update();
  setView('illusion');
})();

})();
