// The living layer: trains running on the lines, ferries and sailboats, trees that give way to the
// city, 3-D bridges and landmark models built in Blender, and the "big moments" — pauses where the
// camera moves in and a small scene plays out.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';

const COLORS = {
  roof: 0xa8a49e, win: 0x24272c, under: 0x1e1e1e, steel: 0xc6cacd, iron: 0x2b2b2b, brass: 0xb8954a, door: 0x33363a,
  horse: 0x6b4428, mane: 0x2a1c12, skin: 0xd9ae8c, hat: 0x222020, legs: 0x34343a, flag: 0xc8231b, pole: 0x6b5638,
  roofd: 0x5a4c44, trunk: 0x6a4a2e, cabin: 0xf3efe4, stack: 0x2a2a2a, sail: 0xf6f2e6, hull: 0x5a4030,
  stone: 0xece5d6, granite: 0xe6dccb, struct: 0xd2d6d9, cable: 0x55575a, deck: 0xa39c90, flame: 0xf2c14e,
  copper: 0x7fbfa6, glass: 0x9aa3aa, wall: 0xf0ebe0, tint: 0xffffff, tint2: 0xffffff, leaf: 0xffffff,
};
const THIN = /cable|susp|stay/;
const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function inRings(poly, x, y) {   // even-odd test over every ring of a [polygon][ring][pt] list
  let inside = false;
  for (const p of poly) for (const ring of p) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function polyBox(poly) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of poly) for (const r of p) for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
function polyArea(poly) { let s = 0; for (const p of poly) for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); }

// a polyline in km with distance lookups
function makePath(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1];
  function at(d) {
    d = Math.max(0, Math.min(len, d));
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
    const a = pts[lo], b = pts[hi], seg = cum[hi] - cum[lo] || 1, t = (d - cum[lo]) / seg;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, h: Math.atan2(b[1] - a[1], b[0] - a[0]), i: lo };
  }
  return { pts, cum, len, at };
}

export function initLife(C) {
  const { scene, camera, controls, ST, gy, HG, ll, dy, SEGS } = C;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), COL = new THREE.Color();
  const PV = new THREE.Vector3();
  const camDist = () => camera.position.distanceTo(controls.target);
  const bs = () => C.bScale() / 1000;

  // ---------------- model loading ----------------
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cache = new Map();
  function load(name) {
    if (!cache.has(name)) cache.set(name, (async () => {
      const r = await fetch(`data/models/${name}.${C.b64 ? 'b64.txt' : 'glb'}?v=${C.ver || 1}`);
      if (!r.ok) throw new Error(name + ' ' + r.status);
      let buf;
      if (C.b64) { const t = atob((await r.text()).trim()); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); buf = u.buffer; }
      else buf = await r.arrayBuffer();
      return (await loader.parseAsync(buf, '')).scene;
    })());
    return cache.get(name);
  }
  const mats = new Map();
  function paper(name, own) {   // named parts take the app's palette; anything else keeps the colour it was modelled with
    if (!mats.has(name)) mats.set(name, new THREE.MeshStandardMaterial({ color: COLORS[name] ?? own ?? 0xe8e2d6, roughness: name === 'flame' ? 0.4 : 0.85, metalness: 0, emissive: name === 'flame' ? 0x6a4a10 : 0x000000 }));
    return mats.get(name);
  }
  function dress(root, shadows = true) {
    root.traverse(m => {
      if (!m.isMesh) return;
      const n = m.material.name || '';
      m.material = paper(n, m.material.color); m.userData.matName = n;
      m.castShadow = shadows && !THIN.test(n) && !THIN.test(m.name); m.receiveShadow = true;
    });
    return root;
  }
  function toFloat(g) {
    const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal']) {
      const a = g.attributes[k]; if (!a) continue;
      const arr = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) { arr[i * 3] = a.getX(i); arr[i * 3 + 1] = a.getY(i); arr[i * 3 + 2] = a.getZ(i); }
      out.setAttribute(k, new THREE.BufferAttribute(arr, 3));
    }
    if (g.index) out.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index.array), 1));
    return out;
  }
  // one geometry with per-vertex colour; alpha 1 marks parts that take the instance colour
  const mergedCache = new Map();
  function merged(name) {
    if (!mergedCache.has(name)) mergedCache.set(name, load(name).then(root => {
      root.updateMatrixWorld(true); const geos = [];
      root.traverse(m => {
        if (!m.isMesh) return;
        const g = toFloat(m.geometry); g.applyMatrix4(m.matrixWorld);
        const n = g.attributes.position.count, nm = m.material.name || '', c = new THREE.Color(COLORS[nm] ?? 0xdddddd), tint = /^(tint|leaf|roof)/.test(nm) ? 1 : 0;
        const col = new Float32Array(n * 4); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b, tint], i * 4);
        g.setAttribute('color', new THREE.BufferAttribute(col, 4)); geos.push(g);
      });
      const g = mergeGeometries(geos, false); g.computeBoundingBox(); return g;
    }));
    return mergedCache.get(name);
  }
  const tintChunk = `#if defined( USE_COLOR_ALPHA )
  vColor = vec4( color.xyz, 1.0 );
  #ifdef USE_INSTANCING_COLOR
    vColor.xyz = mix( color.xyz, color.xyz * instanceColor.xyz, color.w );
  #endif
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
  vColor = vec3( 1.0 );
  #ifdef USE_COLOR
    vColor *= color;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vColor.xyz *= instanceColor.xyz;
  #endif
#endif`;
  const tintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  tintMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', tintChunk); };
  function instanced(geo, n, mat = tintMat) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    m.frustumCulled = false; m.count = 0; scene.add(m);
    return m;
  }
  function setInst(m, i, x, yb, y, yaw, s, sy, color) {
    Q.setFromAxisAngle(UP, yaw); V.set(x, yb, -y); S3.set(s, sy ?? s, s);
    M4.compose(V, Q, S3); m.setMatrixAt(i, M4);
    if (color != null) { COL.set(color); m.setColorAt(i, COL); }
  }
  const flush = m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };

  // ---------------- trains ----------------
  const LEN = { car_el: 14.2, car_sub: 16.2, car_modern: 16.2, loco_dummy: 8.2 };
  const MAXT = C.MOBILE ? 50 : 130;
  const TR = { mesh: {}, ready: false, trains: new Map(), t: 0, y: -1, tx: 1e9, ty: 1e9 };
  Promise.all(Object.keys(LEN).map(n => merged(n).then(g => [n, g]))).then(list => {
    for (const [n, g] of list) TR.mesh[n] = instanced(g, MAXT * 6);
    TR.ready = true;
  }).catch(e => console.warn('trains unavailable', e));
  for (const s of SEGS) s.path = makePath(s.pts);
  const SUBCOL = { irt: '#6e2b22', city_irt: '#6e2b22', brt: '#5b6340', bmt: '#5b6340', city_bmt: '#5b6340', ind: '#3f5b4e', city_ind: '#3f5b4e', hm: '#2f2f31', sir: '#3e5568', mry: '#5b4632', bkel: '#5a5f3c', bridge: '#5b4632' };
  function consist(s, y) {
    const g = s.group, op = C.opAt(s, Math.min(y, s.c - 0.01));
    if (g === 'Manhattan els' || g === 'Brooklyn els') {
      const steamEnd = g === 'Manhattan els' ? 1903 : 1900;
      const wood = g === 'Manhattan els' ? '#5b4632' : '#5a5f3c';
      if (y < steamEnd) return [['loco_dummy', '#2f3b2c'], ['car_el', wood], ['car_el', wood], ['car_el', wood]];
      if (y < 1950) return Array(4).fill(['car_el', wood]);
    }
    if (g === 'IRT subway' && y >= 1984 && y < 2003) return Array(5).fill(['car_sub', '#b22a1f']);
    if (y >= 1964 || op === 'path' || op === 'mta') return Array(5).fill(['car_modern', C.segColor(s, Math.min(y, s.c - 0.01)) || '#888888']);
    return Array(5).fill(['car_sub', SUBCOL[op] || '#4f5550']);
  }
  function assignTrains(y) {
    const tx = controls.target.x, ty = -controls.target.z, R = Math.max(5, camDist() * 1.5);
    const cand = [];
    for (const s of SEGS) {
      if (s.rail || y < s.o + 0.15 || y >= s.c || s.path.len < 0.5) continue;
      const dx = Math.max(s.bb[0] - tx, 0, tx - s.bb[2]), dd = Math.max(s.bb[1] - ty, 0, ty - s.bb[3]), d = Math.hypot(dx, dd);
      if (d <= R) cand.push([d, s]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    const want = new Map(); let left = MAXT;
    for (const [, s] of cand) {
      const n = Math.max(1, Math.min(5, Math.round(s.path.len / 2.4)));
      for (let i = 0; i < n && left > 0; i++, left--) want.set(s.id + ':' + i, [s, i, n]);
      if (left <= 0) break;
    }
    for (const k of [...TR.trains.keys()]) if (!want.has(k)) TR.trains.delete(k);
    const r = rng(Math.floor(y) * 7919);
    for (const [k, [s, i, n]] of want) if (!TR.trains.has(k)) TR.trains.set(k, { s, d: s.path.len * (i + 0.2 + r() * 0.6) / n, dir: (i + (r() > 0.5 ? 1 : 0)) % 2 ? -1 : 1, wait: 0 });
    TR.y = Math.floor(y); TR.tx = tx; TR.ty = ty;
  }
  function trackY(s, x, y, i) {
    const p = s.pts[Math.min(i, s.pts.length - 1)];
    const lift = (C.LIFT[p[2]] ?? 0.02) * C.ribbonU.uElH.value;
    return (p[3] > 0.5 ? 0 : gy(x, y)) + 0.014 + lift;
  }
  let MASK = null;   // the footprint of a raised diorama: nothing else is drawn inside it
  const inMask = (x, y) => { if (!MASK) return false; const dx = x - MASK.cx, dy = y - MASK.cy, c = Math.cos(MASK.rot), s = Math.sin(MASK.rot); return Math.abs(dx * c + dy * s) < MASK.hx && Math.abs(-dx * s + dy * c) < MASK.hy; };
  function updateTrains(now, dt) {
    if (!TR.ready) return;
    const y = ST.year, dist = camDist();
    const on = ST.layers.lines && ST.layers.trains !== false && dist < 26 && !ST.flat;
    for (const m of Object.values(TR.mesh)) m.visible = on;
    if (!on) return;
    if (now - TR.t > 1600 || Math.floor(y) !== TR.y || Math.hypot(controls.target.x - TR.tx, -controls.target.z - TR.ty) > dist * 0.4) { assignTrains(y); TR.t = now; }
    const w = C.ribbonU.uWidth.value, k = Math.max(1, 0.6 * w * 1000 / 2.8), sc = k / 1000;
    const cnt = { car_el: 0, car_sub: 0, car_modern: 0, loco_dummy: 0 };
    const v = 3.2 * w;
    for (const t of TR.trains.values()) {
      const s = t.s; if (y < s.o || y >= s.c) continue;
      let cars = consist(s, y); if (k > 8) cars = cars.slice(0, 4); if (k > 14) cars = cars.slice(0, 3); if (k > 24) cars = cars.slice(0, 2);
      const offs = []; let L = 0; for (const [n] of cars) { offs.push(L + LEN[n] * sc / 2); L += LEN[n] * sc; }
      const P = s.path; if (P.len < L * 1.25) continue;
      if (t.wait > 0) t.wait -= dt; else t.d += t.dir * v * dt;
      if (t.dir > 0 && t.d > P.len) { t.dir = -1; t.d = P.len - L; t.wait = 1.2; }
      else if (t.dir < 0 && t.d < 0) { t.dir = 1; t.d = L; t.wait = 1.2; }
      if (t.dir > 0 && t.d < L) t.d = L; if (t.dir < 0 && t.d > P.len - L) t.d = P.len - L;
      cars.forEach(([n, col], ci) => {
        const a = P.at(t.d - t.dir * offs[ci]);
        const m = TR.mesh[n]; if (cnt[n] >= MAXT * 6 || inMask(a.x, a.y)) return;
        const yaw = a.h + (t.dir < 0 ? Math.PI : 0);
        setInst(m, cnt[n]++, a.x, trackY(s, a.x, a.y, a.i), a.y, yaw, sc, sc, col);
      });
    }
    for (const [n, m] of Object.entries(TR.mesh)) { m.count = cnt[n]; flush(m); }
  }

  // ---------------- boats ----------------
  const BT = { ferry: null, sloop: null, ready: false };
  const toKm = pts => pts.map(p => ll(p[0], p[1]));
  const FER = (C.FERRIES || []).map(([n, a, b, pts]) => ({ n, o: dy(a), c: dy(b), path: makePath(toKm(pts)) }));
  const SAILS = [   // harbour traffic before steam took over; Henry Hudson's Half Moon in 1609
    { o: 1609, c: 1611, big: 1.6, path: makePath(toKm([[-74.04, 40.6], [-74.047, 40.655], [-74.03, 40.698], [-74.018, 40.74], [-74.0, 40.79], [-73.973, 40.835], [-73.945, 40.88]])) },
    { o: 1624, c: 1880, path: makePath(toKm([[-74.06, 40.655], [-74.045, 40.68], [-74.025, 40.695], [-74.035, 40.672], [-74.06, 40.655]])) },
    { o: 1624, c: 1880, path: makePath(toKm([[-74.018, 40.705], [-74.022, 40.73], [-74.015, 40.76], [-74.0, 40.79]])) },
    { o: 1640, c: 1880, path: makePath(toKm([[-74.003, 40.701], [-73.985, 40.707], [-73.97, 40.722], [-73.963, 40.742], [-73.95, 40.762]])) },
    { o: 1660, c: 1900, path: makePath(toKm([[-74.03, 40.62], [-74.04, 40.64], [-74.06, 40.645], [-74.075, 40.632]])) },
    { o: 1700, c: 1880, path: makePath(toKm([[-74.07, 40.64], [-74.05, 40.664], [-74.03, 40.69]])) },
  ];
  Promise.all([merged('ferry'), merged('sloop')]).then(([f, s]) => { BT.ferry = instanced(f, 12); BT.sloop = instanced(s, 12); BT.ready = true; }).catch(e => console.warn('boats unavailable', e));
  const boatState = new Map();
  function updateBoats(now, dt) {
    if (!BT.ready) return;
    const y = ST.year, dist = camDist(), on = ST.layers.trains !== false && dist < 34 && !ST.flat;
    BT.ferry.visible = BT.sloop.visible = on; if (!on) return;
    const w = C.ribbonU.uWidth.value, k = Math.max(1, 0.32 * w * 1000 / 2.8), sc = k / 1000;
    let nf = 0, ns = 0;
    const run = (key, P, speed, pause) => {
      let st = boatState.get(key); if (!st) { st = { d: Math.random() * P.len, dir: Math.random() > 0.5 ? 1 : -1, wait: 0 }; boatState.set(key, st); }
      if (st.wait > 0) st.wait -= dt; else st.d += st.dir * speed * dt;
      if (st.d > P.len) { st.d = P.len; st.dir = -1; st.wait = pause; } else if (st.d < 0) { st.d = 0; st.dir = 1; st.wait = pause; }
      const a = P.at(st.d); return [a, a.h + (st.dir < 0 ? Math.PI : 0)];
    };
    FER.forEach((f, i) => {
      if (y < f.o || y >= f.c) return;
      for (let j = 0; j < 2; j++) { const [a, h] = run('f' + i + j, f.path, 1.4 * w, 2.5); setInst(BT.ferry, nf++, a.x, 0.004, a.y, h, sc, sc * 1.2, /Staten/.test(f.n) && y >= 1981 ? '#e46a1f' : y >= 1880 ? '#f3efe4' : '#6a4a34'); }
    });
    SAILS.forEach((s, i) => {
      if (y < s.o || y >= s.c) return;
      const [a, h] = run('s' + i, s.path, 0.9 * w, 4); const ks = sc * 2.2 * (s.big || 1);
      setInst(BT.sloop, ns++, a.x, 0.004, a.y, h, ks, ks * 1.2, null);
    });
    BT.ferry.count = nf; BT.sloop.count = ns; flush(BT.ferry); flush(BT.sloop);
  }

  // ---------------- trees ----------------
  const TREES = { mesh: null, n: 0, key: '', ready: false, built: false };
  const treeU = { uYear: { value: ST.year }, uVS: { value: 1 } };
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
  treeMat.onBeforeCompile = sh => {
    sh.uniforms.uYear = treeU.uYear; sh.uniforms.uVS = treeU.uVS;
    sh.vertexShader = 'uniform float uYear, uVS; attribute vec2 aLife;\n' + sh.vertexShader
      .replace('#include <color_vertex>', tintChunk)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  float tk = clamp((uYear - aLife.x) / 6.0, 0., 1.) * (1.0 - clamp((uYear - aLife.y) / 5.0, 0., 1.));
  transformed *= tk; transformed.y *= uVS;`);
  };
  function treeGeo() {   // a faceted paper tree: icosahedron crown on a little trunk
    const crown = new THREE.IcosahedronGeometry(4.2, 0); crown.translate(0, 8.2, 0); crown.scale(1, 1.05, 1);
    const trunk = new THREE.CylinderGeometry(0.45, 0.6, 5, 5); trunk.translate(0, 2.5, 0);
    const parts = [[crown, 0x6f9a4a, 1], [trunk, 0x6a4a2e, 0]].map(([g, c, t]) => {
      g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, cc = new THREE.Color(c), col = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) col.set([cc.r, cc.g, cc.b, t], i * 4); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.deleteAttribute('uv'); return g;
    });
    return mergeGeometries(parts, false);
  }
  const treePts = [];
  function plantTrees() {
    const r = rng(1609), WD = C.WD, N = C.MOBILE ? 5000 : 13000;
    const lands = Object.entries(WD.land).map(([k, poly]) => ({ k, poly, box: polyBox(poly), a: polyArea(poly) }));
    const tot = lands.reduce((a, l) => a + l.a * (l.k === 'Manhattan' ? 3.5 : 1), 0);
    const holes = WD.places.filter(p => p.kind === 'reservoir' && p.poly).map(p => p.poly);
    for (const L of lands) {
      const want = Math.round(N * L.a * (L.k === 'Manhattan' ? 3.5 : 1) / tot);
      let got = 0, tries = 0;
      while (got < want && tries++ < want * 6) {
        const x = L.box[0] + r() * (L.box[2] - L.box[0]), y = L.box[1] + r() * (L.box[3] - L.box[1]);
        if (!inRings(L.poly, x, y) || HG(x, y) < 0.8) continue;
        treePts.push({ x, y, born: 1500, gone: 9999, s: 0.75 + r() * 0.55, c: r() }); got++;
      }
    }
    for (const p of WD.places.filter(q => q.kind === 'park' && q.poly)) {   // parks get planted after they open
      const box = polyBox(p.poly), n = Math.round(polyArea(p.poly) * (C.MOBILE ? 220 : 520));
      for (let i = 0, tries = 0; i < n && tries < n * 5; tries++) {
        const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]);
        if (!inRings(p.poly, x, y) || holes.some(h => inRings(h, x, y))) continue;
        treePts.push({ x, y, born: p.since + 2 + r() * 16, gone: 9999, s: 0.7 + r() * 0.5, c: r(), park: true }); i++;
      }
    }
  }
  function placeTrees() {
    const m = TREES.mesh, ex = ST.exag / 1000, life = m.geometry.getAttribute('aLife');
    treePts.forEach((p, i) => {
      if (!p.park && TREES.built) { const by = C.builtAt(p.x, p.y); p.gone = by == null ? 9999 : by + 1; }
      const k = 0.0021 * p.s;
      setInst(m, i, p.x, Math.max(0, HG(p.x, p.y)) * ex, p.y, p.c * 6.28, k, k, null);
      const g = 0.32 + p.c * 0.22; COL.setHSL(0.24 + (p.c - 0.5) * 0.09, 0.36 + p.c * 0.12, g * 0.82); if (p.c > 0.93) COL.setHSL(0.09, 0.55, 0.42);
      m.setColorAt(i, COL); life.setXY(i, p.born, p.gone);
    });
    life.needsUpdate = true; flush(m); m.count = treePts.length;
  }
  function initTrees() {
    plantTrees();
    const g = treeGeo(); g.setAttribute('aLife', new THREE.InstancedBufferAttribute(new Float32Array(treePts.length * 2), 2));
    TREES.mesh = instanced(g, treePts.length, treeMat); TREES.mesh.castShadow = true; TREES.mesh.receiveShadow = true;
    TREES.ready = true;
  }
  try { initTrees(); } catch (e) { console.warn('trees unavailable', e); }
  function updateTrees() {
    if (!TREES.ready) return;
    const on = ST.layers.trees !== false;
    TREES.mesh.visible = on; if (!on) return;
    treeU.uYear.value = ST.year; treeU.uVS.value = C.bScale() * 0.75;
    if (!TREES.built && C.builtAt(0, 0) !== undefined) { TREES.built = true; TREES.key = ''; }
    const key = ST.exag + '|' + TREES.built;
    if (key !== TREES.key) { TREES.key = key; placeTrees(); }
  }

  // ---------------- bridges ----------------
  // [crossing name, model, deck height m, construction start, options]
  const BRIDGES = [
    ['Brooklyn Bridge', 'br_brooklyn', 38.7, 1870, { lm: 'bbtowers' }],
    ['Williamsburg Bridge', 'br_williamsburg', 41.1, 1896.8], ['Queensboro Bridge', 'br_queensboro', 41.1, 1901.6],
    ['Manhattan Bridge', 'br_manhattan', 41.1, 1901.8], ['Hell Gate Bridge', 'br_hellgate', 41.0, 1912.5],
    ['George Washington Bridge', 'br_gwb', 64.9, 1927.8], ['Bayonne Bridge', 'br_bayonne', 46.0, 1928.7],
    ['Goethals Bridge', 'br_goethals', 41.1, 1926.5], ['Outerbridge Crossing', 'br_outerbridge', 43.6, 1926.5],
    ['Triborough (RFK) Bridge', 'br_triborough', 43.6, 1929.8, { leg: 'last' }], ['Henry Hudson Bridge', 'br_henryhudson', 43.4, 1935.4],
    ['Bronx–Whitestone Bridge', 'br_whitestone', 41.1, 1937.5], ['Throgs Neck Bridge', 'br_throgs', 43.3, 1957.8],
    ['Verrazzano-Narrows Bridge', 'br_verrazzano', 69.5, 1959.6], ['Washington Bridge', 'br_washington', 46.0, 1886.5],
    ['Alexander Hamilton Bridge', 'br_hamilton', 31.0, 1958.5],
    ['High Bridge', 'br_highbridge', 42.0, 1839, { until: 1927.6 }], ['High Bridge', 'br_highbridge1928', 42.0, 1927.6, { from: 1927.6 }],
  ];
  const BR = [];
  for (const [name, model, deckM, start, opt = {}] of BRIDGES) {
    const c = (C.CR || []).find(q => q.name === name); if (!c) continue;
    let a = c.pts[0], b = c.pts[c.pts.length - 1];
    if (opt.leg === 'last') a = c.pts[c.pts.length - 2];
    const lm = opt.lm ? C.lmById[opt.lm] : null;
    const cx = lm ? lm.x : (a[0] + b[0]) / 2, cy = lm ? lm.y : (a[1] + b[1]) / 2;
    const rot = lm ? (lm.rot || 0) * Math.PI / 180 : Math.atan2(b[1] - a[1], b[0] - a[0]);
    BR.push({ c, name, model, deckM, start, open: opt.from ?? c.o, until: opt.until ?? c.c, lm, cx, cy, rot, ux: Math.cos(rot), uy: Math.sin(rot), half: 0, g: null, loading: false, parts: {}, key: '' });
  }
  function stageParts(br, p) {   // p: 0 = start of construction, 1 = open
    const P = br.parts, up = smooth(0, 0.55, p);
    for (const [n, o] of Object.entries(P)) {
      let vis = true, sy = 1;
      if (/tower|arch|truss|arches/.test(n)) sy = Math.max(0.02, up);
      else if (/anchor/.test(n)) sy = Math.max(0.02, smooth(0.1, 0.5, p));
      else if (/cable/.test(n)) vis = p >= 0.55;
      else if (/susp/.test(n)) vis = p >= 0.72;
      else if (/deck/.test(n)) { vis = p >= 0.7; sy = 1; }
      else if (/stay/.test(n)) vis = p >= 0.86;
      o.visible = vis; o.scale.y = sy;
    }
  }
  function loadBridge(br) {
    br.loading = true;
    load(br.model).then(root => {
      root = root.clone(true); dress(root);
      const box = new THREE.Box3().setFromObject(root); br.half = Math.max(-box.min.x, box.max.x) / 1000;
      for (const ch of root.children) br.parts[ch.name || ('p' + Object.keys(br.parts).length)] = ch;
      if (br.lm) { C.attachLandmark(br.lm.id, root, y => stageParts(br, (y - br.start) / Math.max(0.1, br.open - br.start))); br.g = br.lm.g; }
      else { const g = new THREE.Group(); g.add(root); g.rotation.y = br.rot; g.visible = false; scene.add(g); br.g = g; }
      br.key = ''; C.bridgesChanged();
    }).catch(e => { console.warn('bridge model', br.model, e); });
  }
  function updateBridges() {
    const y = ST.year, on = ST.layers.cross;
    for (const br of BR) {
      const want = on && y >= br.start - 1.5 && y < br.until;
      if (want && !br.loading) loadBridge(br);
      if (!br.g || br.lm) continue;
      const vis = on && y >= br.start && y < br.until;
      br.g.visible = vis; if (!vis) continue;
      const key = Math.round(y * 40) + '|' + ST.exag;
      if (key === br.key) continue; br.key = key;
      br.g.position.set(br.cx, 0, -br.cy); br.g.scale.set(0.001, bs(), 0.001);
      stageParts(br, (y - br.start) / Math.max(0.1, br.open - br.start));
    }
  }
  // for the flat crossing ribbons: where a model carries the road, the ribbon steps aside
  function bridgeProfile(c) {
    const br = BR.find(b => b.c === c && b.g && b.half);
    if (!br) return null;
    return { cx: br.cx, cy: br.cy, ux: br.ux, uy: br.uy, half: br.half, deck: br.deckM * bs() };
  }

  // ---------------- landmark models ----------------
  // Statue of Liberty (built in stages) and close-up skyscrapers that rise floor by floor
  const LM_MODELS = { liberty: { model: 'liberty', rot: -45 }, flatiron: { model: 'lm_flatiron' }, esb: { model: 'lm_esb' }, chrysler: { model: 'lm_chrysler' } };
  const libStage = { p: null };
  for (const [id, cfg] of Object.entries(LM_MODELS)) {
    const l = C.lmById[id]; if (!l) continue;
    load(cfg.model).then(root => {
      root = root.clone(true); dress(root);
      const parts = {}; for (const ch of root.children) parts[ch.name] = ch;
      if (id !== 'liberty') {   // rises with construction; the Chrysler spire appears all at once, as it did on October 23, 1929
        C.attachLandmark(id, root, (y, L) => {
          const k = Math.max(0.02, L.forceK ?? L.k ?? 1);
          for (const ch of root.children) ch.scale.y = k;
          if (parts.spire) parts.spire.visible = L.forceK != null ? L.forceK > 0.97 : y >= 1929.81;
        }, cfg.rot);
        return;
      }
      const copperM = paper('copper').clone(); root.traverse(m => { if (m.isMesh && m.userData.matName === 'copper') m.material = copperM; });
      const A = new THREE.Color(0xb06a3c), B = new THREE.Color(0x7fbfa6);
      C.attachLandmark(id, root, y => {
        const yr = libStage.p != null ? l.start + libStage.p * (l.done - l.start) : y;
        const set = (n, v, sy = 1) => { if (parts[n]) { parts[n].visible = v; parts[n].scale.y = sy; } };
        set('fort', true);
        set('pedestal', yr >= l.start, Math.max(0.03, smooth(1884.55, 1886.3, yr)));
        set('pylon', yr >= 1886.33);
        set('robe1', yr >= 1886.42); set('robe2', yr >= 1886.52); set('robe3', yr >= 1886.6);
        set('head', yr >= 1886.66); set('crown', yr >= 1886.7); set('arm', yr >= 1886.7);
        set('torch', yr >= 1886.76); set('tablet', yr >= 1886.74);
        copperM.color.copy(A).lerp(B, smooth(1895, 1915, y));
      }, cfg.rot);
    }).catch(e => console.warn('landmark model', id, e));
  }

  // ---------------- dioramas: miniature street scenes that rise out of the map when you come close ----------------
  const DIORAMAS = (C.DIORAMAS || []).map(d => ({ ...d, g: null, root: null, loading: false, rise: 0, want: false, people: null, trains: null, labels: [] }));
  const sheetTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#efe9dd'; x.fillRect(0, 0, 4, 64); for (let i = 0; i < 64; i += 4) { x.fillStyle = i % 16 === 0 ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.055)'; x.fillRect(0, i, 4, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  function buildDiorama(d) {
    d.loading = true;
    const r = rng(d.id.length * 7919); d.walkers = [];
    for (const [yy, n, mode] of d.lanes || []) for (let i = 0; i < n; i++) d.walkers.push([yy, mode === 'still' ? 0 : (r() > 0.5 ? 1 : -1) * (0.9 + r() * 0.6), r() * 100, mode === 'still']);
    Promise.all([load(d.model), merged('person'), merged('loco_dummy'), merged('car_el')]).then(([root, pg, lg, cg]) => {
      root = dress(root.clone(true));
      const box = new THREE.Box3().setFromObject(root), sx = (box.max.x - box.min.x) / 1000 * d.k, sz = (box.max.z - box.min.z) / 1000 * d.k;
      const g = new THREE.Group(), [cx, cy] = d.xy;
      g.position.set(cx, Math.max(0, HG(cx, cy)) * ST.exag / 1000, -cy); g.rotation.y = d.rot * Math.PI / 180;
      const side = sheetTex.clone(); side.repeat.set(1, d.base / 0.06); side.needsUpdate = true;
      const sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 1 }), topM = new THREE.MeshStandardMaterial({ color: 0xefe9dd, roughness: 1 });
      const ped = new THREE.Mesh(new THREE.BoxGeometry(sx * 1.02, d.base, sz * 1.02), [sideM, sideM, topM, topM, sideM, sideM]);
      ped.position.y = d.base / 2; ped.castShadow = ped.receiveShadow = true; g.add(ped);
      root.scale.setScalar(d.k / 1000); root.position.y = d.base; g.add(root);
      // people strolling the sidewalks and the market, and the el train overhead, all in the scene's own metres
      const pm = new THREE.InstancedMesh(pg, tintMat, d.walkers.length); pm.castShadow = true; pm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(d.walkers.length * 3), 3); root.add(pm);
      const lm = new THREE.InstancedMesh(lg, tintMat, 2), cm = new THREE.InstancedMesh(cg, tintMat, 8);
      for (const m of [lm, cm]) { m.castShadow = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3), 3); m.frustumCulled = false; root.add(m); }
      pm.frustumCulled = false;
      d.people = pm; d.trains = [lm, cm]; d.root = root; d.g = g; d.half = [sx / 2, sz / 2];
      g.scale.y = 0.0001; g.visible = false; scene.add(g);
      d.labels = (d.tags || []).map(([text, x, y, h]) => { const el = document.createElement('div'); el.className = 'vlabel dio'; el.textContent = text; C.pinsEl.appendChild(el); return { el, x, y, h }; });
    }).catch(e => { console.warn('diorama', d.id, e); });
  }
  const QV = new THREE.Vector3();
  function updateDioramas(now, dt) {
    const y = ST.year, dist = camDist(), tx = controls.target.x, ty = -controls.target.z;
    let mask = null;
    for (const d of DIORAMAS) {
      const [cx, cy] = d.xy;
      d.want = ST.layers.landmarks && !ST.flat && y >= d.years[0] && y < d.years[1] && dist < 6.5 && Math.hypot(tx - cx, ty - cy) < Math.max(1.8, dist * 0.9);
      if (d.want && !d.loading) buildDiorama(d);
      if (!d.g) continue;
      d.rise = Math.max(0, Math.min(1, d.rise + (d.want ? dt / 0.9 : -dt / 0.5)));
      const vis = d.rise > 0.001; d.g.visible = vis;
      for (const L of d.labels) L.el.style.display = 'none';
      if (!vis) continue;
      const t = d.rise, back = d.want ? 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) : t * t;   // springs up, sinks quietly
      d.g.scale.y = Math.max(0.0001, back);
      mask = { cx, cy, rot: d.rot * Math.PI / 180, hx: d.half[0] * 1.05, hy: d.half[1] * 1.05 };
      // walkers: along the street axis, wrapping at the edges of the cutaway
      const T = now / 1000;
      d.walkers.forEach(([y0, sp, ph, still], i) => {
        const L = 50, x = still ? ((ph * 97) % (2 * L)) - L : ((((ph * 37 + T * sp) % (2 * L)) + 2 * L) % (2 * L)) - L;
        const bob = still ? 0 : Math.abs(Math.sin(T * 7 + i)) * 0.05;
        setInst(d.people, i, x, 0.16 + bob, y0 + Math.sin(i * 1.7) * 0.6, sp < 0 ? Math.PI : 0, 1, 1, CLOTHES[i % CLOTHES.length]);
      });
      flush(d.people);
      // the Second Avenue El: a steam engine and three cars each way (steam ran on the Manhattan els until 1903), four electric cars after
      const [lm, cm] = d.trains, steam = y < 1903, per = 30, span = 150;
      let nc = 0;
      [[38.5, -1, 0], [42.5, 1, 13]].forEach(([yy, dir, off], k) => {
        const head = -span / 2 + ((T + off) % per) / per * span;   // walking-pace el, a train each way every half minute
        const hx = dir > 0 ? head : -head;
        const parts = steam ? [['l', 8.2], ['c', 14.2], ['c', 14.2], ['c', 14.2]] : [['c', 14.2], ['c', 14.2], ['c', 14.2], ['c', 14.2]];
        let o = 0;
        for (const [kind, len] of parts) {
          const x = hx - dir * (o + len / 2); o += len;
          const inside = Math.abs(x) < 52 - len / 2, sc = inside ? 1 : 0.0001;
          if (kind === 'l') setInst(lm, k, x, 11.3, yy, dir > 0 ? 0 : Math.PI, sc, sc, '#2f3b2c');
          else if (nc < 8) setInst(cm, nc++, x, 11.3, yy, dir > 0 ? 0 : Math.PI, sc, sc, '#5b4632');
        }
        if (!steam) setInst(lm, k, 0, -50, 0, 0, 0.0001, 0.0001, '#2f3b2c');
      });
      lm.count = 2; cm.count = nc; flush(lm); flush(cm);
      // street names on the model
      for (const L of d.labels) {
        if (t < 0.95) continue;
        QV.set(L.x, L.h, -L.y); d.root.localToWorld(QV); QV.project(camera);
        if (QV.z > 1) continue;
        L.el.style.display = ''; L.el.style.transform = `translate(${(QV.x * 0.5 + 0.5) * innerWidth}px,${(-QV.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`;
      }
    }
    MASK = mask; C.setBuildingMask(mask);
  }

  // ---------------- vignette helpers ----------------
  const VIG = { m: null, t: 0, objs: [], labels: [], upd: null, cam: null, card: null, hold: 0, paused: false, manual: false, ended: true };
  function vlabel(text, cls = '') {
    const el = document.createElement('div'); el.className = 'vlabel ' + cls; el.textContent = text; C.pinsEl.appendChild(el);
    const L = { el, x: 0, y: 0, h: 0, show: false }; VIG.labels.push(L); return L;
  }
  function placeLabels() {
    for (const L of VIG.labels) {
      if (!L.show) { L.el.style.display = 'none'; continue; }
      PV.set(L.x, L.h, -L.y).project(camera);
      if (PV.z > 1) { L.el.style.display = 'none'; continue; }
      L.el.style.display = ''; L.el.style.transform = `translate(${(PV.x * 0.5 + 0.5) * innerWidth}px,${(-PV.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
    }
  }
  async function crowd(name, n) { const g = await merged(name); const m = instanced(g, n); m.castShadow = true; VIG.objs.push(m); return m; }
  function vmesh(geo, mat) { const m = new THREE.Mesh(geo, mat); scene.add(m); VIG.objs.push(m); return m; }
  const ground = (x, y) => Math.max(0, gy(x, y));
  function pathFrom(lonlat) { return makePath(toKm(lonlat)); }
  function segPath(test, year) {   // the longest open segment passing a test, as a path
    let best = null;
    for (const s of SEGS) if (s.o <= year + 0.01 && s.c > year && test(s) && (!best || s.path.len > best.path.len)) best = s;
    return best;
  }
  function nearSeg(x, y, year, maxD, filter = () => true) {
    let best = null, bd = maxD;
    for (const s of SEGS) {
      if (s.o > year + 0.01 || s.c <= year || s.rail || !filter(s)) continue;
      for (const p of s.pts) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = s; } }
    }
    return best;
  }
  function walkers(m, pts, t, vs, opts = {}) {   // people strolling back and forth around given points
    pts.forEach((p, i) => {
      const ph = i * 1.7, r = opts.r ?? 0.012 * vs;
      const x = p[0] + Math.cos(t * 0.35 + ph) * r * (opts.still ? 0.1 : 1), y = p[1] + Math.sin(t * 0.3 + ph * 1.3) * r * (opts.still ? 0.1 : 1);
      const bob = Math.abs(Math.sin(t * 6 + ph)) * 0.00015 * vs;
      setInst(m, i, x, ground(x, y) + bob + (opts.h || 0), y, t * 0.35 + ph + Math.PI / 2, 0.001 * vs * (p[2] || 1), null, opts.colors ? opts.colors[i % opts.colors.length] : null);
    });
    m.count = pts.length; flush(m);
  }
  const CLOTHES = ['#3b4a6b', '#6b3b3b', '#4a5a3a', '#2f2f35', '#7a5a3a', '#5a3b5e', '#8a7a5a', '#33505a'];

  // ---------------- vignettes, one per kind of moment ----------------
  const VIGNETTES = {
    async wall(m, vs) {
      const pl = C.WD.places.find(p => p.id === 'wall'), P = makePath(pl.line.slice().reverse());
      const plank = new THREE.BoxGeometry(1, 1, 1); plank.translate(0, 0.5, 0);
      const pm = new THREE.InstancedMesh(plank, paper('trunk'), 200); pm.count = 0; scene.add(pm); VIG.objs.push(pm); pm.castShadow = true;
      const ppl = await crowd('person', 10);
      const n = Math.min(200, Math.floor(P.len / (0.0032 * vs * 0.6)));
      return t => {
        const k = Math.min(n, Math.floor(n * smooth(0.5, 8.5, t)));
        C.setWallVisible(t > 9.5);
        for (let i = 0; i < k; i++) { const a = P.at(P.len * i / n); M4.compose(V.set(a.x, ground(a.x, a.y), -a.y), Q.setFromAxisAngle(UP, a.h), S3.set(0.0019 * vs * 0.6, 0.0021 * vs * (0.92 + (i % 3) * 0.05), 0.0009 * vs)); pm.setMatrixAt(i, M4); }
        pm.count = k; pm.instanceMatrix.needsUpdate = true;
        walkers(ppl, Array.from({ length: 10 }, (_, i) => { const a = P.at(Math.max(0, P.len * k / n - (i % 5) * 0.012 * vs * 0.4)); return [a.x + (i < 5 ? 0.004 : -0.004) * vs, a.y + (i < 5 ? -0.003 : 0.003) * vs]; }), t, vs, { colors: ['#6b5a45', '#4a3b2a', '#5a4a3a', '#3a3530'], r: 0.003 * vs });
      };
    },
    async grid(m, vs) {
      const ax = [Math.sin(29 * Math.PI / 180), Math.cos(29 * Math.PI / 180)], px = [ax[1], -ax[0]];
      const [sx, sy] = ll(-73.997, 40.7245), L = 12.6;
      const bg = new THREE.PlaneGeometry(5.2, 0.35); bg.rotateX(-Math.PI / 2);
      const beam = vmesh(bg, new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.55, depthWrite: false }));
      const postG = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); postG.translate(0, 0.5, 0);
      const posts = new THREE.InstancedMesh(postG, paper('stone'), 400); posts.count = 0; scene.add(posts); VIG.objs.push(posts);
      const grid = []; for (let j = 0; j < 32; j++) for (let i = -5; i <= 6; i++) { const d = j * L / 31, o = i * 0.27 - 0.2; const x = sx + ax[0] * d + px[0] * o, y = sy + ax[1] * d + px[1] * o; if (HG(x, y) > 0.5) grid.push([x, y, d]); }
      return t => {
        const d = L * smooth(0.6, 9, t), cx = sx + ax[0] * d, cy = sy + ax[1] * d;
        beam.position.set(cx, ground(cx, cy) + 0.03, -cy); beam.rotation.y = Math.atan2(px[1], px[0]); beam.material.opacity = 0.5 * (1 - smooth(9, 10.5, t));
        let k = 0; for (const [x, y, dd] of grid) { if (dd > d) continue; const g = smooth(0, 0.8, d - dd); M4.compose(V.set(x, ground(x, y), -y), Q.identity(), S3.set(0.045, 0.22 * g + 0.001, 0.045)); posts.setMatrixAt(k++, M4); }
        posts.count = k; posts.instanceMatrix.needsUpdate = true;
      };
    },
    async horsecar(m, vs) {
      const P = pathFrom([[-73.9937, 40.7224], [-73.9922, 40.7262], [-73.9908, 40.7292], [-73.9898, 40.7322], [-73.9893, 40.7345]]);
      const car = await crowd('horsecar', 1), ppl = await crowd('person', 14);
      const spots = Array.from({ length: 14 }, (_, i) => { const a = P.at(P.len * (i + 0.5) / 14), o = (i % 2 ? 1 : -1) * 0.012 * vs * 0.5; return [a.x + Math.cos(a.h + Math.PI / 2) * o, a.y + Math.sin(a.h + Math.PI / 2) * o]; });
      return t => {
        const a = P.at(P.len * smooth(0.5, 11, t));
        setInst(car, 0, a.x, ground(a.x, a.y), a.y, a.h, 0.001 * vs, null, '#c9a34a'); car.count = 1; flush(car);
        walkers(ppl, spots, t, vs, { colors: CLOTHES, still: true });
      };
    },
    async seneca(m, vs) {
      const [cx, cy] = ll(-73.9697, 40.7843), ax = 29 * Math.PI / 180 + Math.PI / 2;
      const r = rng(1825), spots = [];
      for (let i = 0; i < 14; i++) { const u = (r() - 0.5) * 0.55, v = (r() - 0.5) * 0.16; spots.push([cx + Math.cos(ax) * u - Math.sin(ax) * v, cy + Math.sin(ax) * u + Math.cos(ax) * v, r()]); }
      const houses = await crowd('house', 12), church = await crowd('church', 2), ppl = await crowd('person', 18), trees = await crowd('tree', 14);
      const HC = ['#efe6d2', '#d9c8a8', '#e8dcc4', '#cbb89a', '#f1ece0', '#d6c4a0'];
      return t => {
        const gone = i => smooth(4.5 + i * 0.32, 5.4 + i * 0.32, t);
        spots.slice(0, 12).forEach((p, i) => { const g = Math.max(0.0001, 1 - gone(i)); setInst(houses, i, p[0], ground(p[0], p[1]), p[1], ax + p[2] * 0.5, 0.001 * vs * 0.7 * Math.sqrt(g), 0.001 * vs * 0.7 * g, HC[i % HC.length]); });
        houses.count = 12; flush(houses);
        spots.slice(12, 14).forEach((p, i) => { const g = Math.max(0.0001, 1 - gone(5 + i * 3)); setInst(church, i, p[0], ground(p[0], p[1]), p[1], ax, 0.001 * vs * 0.7 * Math.sqrt(g), 0.001 * vs * 0.7 * g, '#f4efe4'); });
        church.count = 2; flush(church);
        const leave = smooth(5, 11, t);
        walkers(ppl, Array.from({ length: 18 }, (_, i) => { const p = spots[i % 14], dir = i * 2.4; return [p[0] + Math.cos(dir) * (0.02 + leave * 0.5), p[1] + Math.sin(dir) * (0.02 + leave * 0.5), 1 - leave * 0.6]; }), t, vs, { colors: CLOTHES });
        spots.forEach((p, i) => { const g = smooth(7 + i * 0.2, 9 + i * 0.2, t); setInst(trees, i, p[0] + 0.01, ground(p[0], p[1]), p[1] - 0.01, i, 0.001 * vs * 0.8 * Math.max(0.001, g), null, '#6f9a4a'); });
        trees.count = 14; flush(trees);
      };
    },
    async eltrain(m, vs) {
      const s = SEGS.find(q => q.id === 'n9-1') || nearSeg(...ll(-74.0125, 40.709), 1868.6, 1);
      const car = await crowd('car_el', 1), ppl = await crowd('person', 16);
      const via = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paper('iron'), 80); scene.add(via); VIG.objs.push(via); via.count = 0;
      const P = s.path, spots = Array.from({ length: 16 }, (_, i) => { const a = P.at(P.len * (i + 0.5) / 16), o = (i % 2 ? 1 : -1) * 0.006 * vs; return [a.x + Math.cos(a.h + Math.PI / 2) * o, a.y + Math.sin(a.h + Math.PI / 2) * o]; });
      return t => {
        let n = 0; const N = 24;   // Harvey's single-track structure: a girder on one row of columns
        for (let i = 0; i <= N; i++) { const b = P.at(P.len * i / N), top = trackY(s, b.x, b.y, b.i), g0 = ground(b.x, b.y);
          M4.compose(V.set(b.x, top - 0.0006 * vs, -b.y), Q.setFromAxisAngle(UP, b.h), S3.set(P.len / N * 1.05, 0.0012 * vs, 0.0016 * vs)); via.setMatrixAt(n++, M4);
          if (i % 2 === 0) { M4.compose(V.set(b.x, (g0 + top) / 2, -b.y), Q.identity(), S3.set(0.0006 * vs, Math.max(0.0001, top - g0), 0.0006 * vs)); via.setMatrixAt(n++, M4); } }
        via.count = n; via.instanceMatrix.needsUpdate = true;
        const ph = (t * 0.09) % 2, d = P.len * (ph < 1 ? ph : 2 - ph) * 0.8 + P.len * 0.1, a = P.at(d);
        setInst(car, 0, a.x, trackY(s, a.x, a.y, a.i), a.y, a.h, 0.001 * vs * 0.8, null, '#5b4632'); car.count = 1; flush(car);
        walkers(ppl, spots, t, vs * 0.8, { colors: CLOTHES, still: true });
      };
    },
    async fireworks(m, vs) {
      const br = BR.find(b => b.name === 'Brooklyn Bridge'), N = 900;
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      pts.frustumCulled = false; scene.add(pts); VIG.objs.push(pts);
      const r = rng(1883), bursts = [];
      const PAL = [[1, .75, .35], [1, .35, .3], [.55, .8, 1], [1, 1, .85], [.7, 1, .6]];
      for (let i = 0; i < 18; i++) bursts.push({ t: 0.6 + i * 0.55 + r() * 0.3, u: (r() - 0.5) * 0.9, h: 0.12 + r() * 0.12, c: PAL[Math.floor(r() * PAL.length)] });
      const per = Math.floor(N / bursts.length), dirs = []; for (let i = 0; i < per; i++) { const u = r() * 2 - 1, a = r() * 6.283, s2 = Math.sqrt(1 - u * u); dirs.push([s2 * Math.cos(a), u, s2 * Math.sin(a)]); }
      const ppl = await crowd('person', 30);
      return t => {
        bursts.forEach((b, bi) => {
          const age = t - b.t, cx = br.cx + br.ux * b.u * 0.45, cy = br.cy + br.uy * b.u * 0.45, h0 = br.deckM * bs() + b.h;
          for (let i = 0; i < per; i++) {
            const j = (bi * per + i), d = dirs[i], sp = 0.11 * (1 - Math.exp(-age * 2.5));
            const live = age > 0 && age < 2.4;
            pos[j * 3] = cx + d[0] * sp; pos[j * 3 + 1] = live ? h0 + d[1] * sp - 0.02 * age * age : -10; pos[j * 3 + 2] = -(cy + d[2] * sp);
            const a = live ? Math.max(0, 1 - age / 2.4) : 0; col[j * 4] = b.c[0]; col[j * 4 + 1] = b.c[1]; col[j * 4 + 2] = b.c[2]; col[j * 4 + 3] = a;
          }
        });
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
        const dk = br.deckM * bs();
        walkers(ppl, Array.from({ length: 30 }, (_, i) => { const u = ((i / 30) + t * 0.008 * (i % 2 ? 1 : -1)) % 1, uu = (u < 0 ? u + 1 : u) - 0.5; return [br.cx + br.ux * uu * br.half * 1.6 + br.uy * (i % 3 - 1) * 0.004, br.cy + br.uy * uu * br.half * 1.6 - br.ux * (i % 3 - 1) * 0.004]; }), t, vs * 0.8, { colors: CLOTHES, h: dk, r: 0.0005 });
      };
    },
    async liberty(m, vs) {
      const l = C.lmById.liberty; const ships = await crowd('sloop', 4), ferry = await crowd('ferry', 1);
      return t => {
        libStage.p = smooth(0.4, 10.5, t); C.refreshLandmarks();
        for (let i = 0; i < 4; i++) { const a = t * 0.05 + i * 1.57, R = 0.42 + i * 0.05, x = l.x + Math.cos(a) * R, y = l.y + Math.sin(a) * R * 0.8; setInst(ships, i, x, 0.004, y, a + Math.PI / 2, 0.001 * vs * 1.1, null, null); }
        ships.count = 4; flush(ships);
        const fx = l.x + 0.6 - t * 0.02, fy = l.y + 0.5; setInst(ferry, 0, fx, 0.004, fy, Math.PI, 0.001 * vs * 0.45, null, '#f3efe4'); ferry.count = 1; flush(ferry);
      };
    },
    async boroughs(m, vs) {
      const B = [['Manhattan', -73.971, 40.78], ['Brooklyn', -73.95, 40.65], ['Queens', -73.8, 40.725], ['The Bronx', -73.865, 40.85], ['Richmond (Staten Island)', -74.145, 40.585]];
      const ringG = new THREE.RingGeometry(0.92, 1, 64); ringG.rotateX(-Math.PI / 2);
      const rings = B.map(() => vmesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false })));
      const labs = B.map(([n]) => vlabel(n, 'boro'));
      return t => {
        B.forEach(([, lon, lat], i) => {
          const [x, y] = ll(lon, lat), a = t - 0.8 - i * 1.3, k = clamp01(a / 1.6);
          rings[i].position.set(x, 0.25, -y); rings[i].scale.setScalar(0.3 + k * 4.5); rings[i].material.opacity = a > 0 ? 0.75 * (1 - k) : 0;
          labs[i].x = x; labs[i].y = y; labs[i].h = 0.3; labs[i].show = a > 0; labs[i].el.classList.toggle('pop', a > 0);
        });
      };
    },
    async subway(m, vs) {
      const [hx, hy] = ll(-74.0069, 40.7134);
      const s = nearSeg(hx, hy, 1904.83, 0.6, q => q.group === 'IRT subway') || nearSeg(hx, hy, 1904.83, 2);
      const cars = await crowd('car_sub', 5), ppl = await crowd('person', 36);
      const r = rng(1904), start = []; for (let i = 0; i < 36; i++) { const a = r() * 6.283, d = 0.05 + r() * 0.18; start.push([hx + Math.cos(a) * d, hy + Math.sin(a) * d]); }
      const fare = vlabel('5¢', 'big');
      const P = s ? s.path : null; let i0 = 0;
      if (P) { let bd = 1e9; s.pts.forEach((p, i) => { const d = Math.hypot(p[0] - hx, p[1] - hy); if (d < bd) { bd = d; i0 = i; } }); }
      const d0 = P ? P.cum[i0] : 0, dir = P && P.len - d0 > d0 ? 1 : -1;
      return t => {
        const go = smooth(0, 6, t);
        walkers(ppl, start.map(([x, y]) => [x + (hx - x) * go * 0.85, y + (hy - y) * go * 0.85]), t, vs, { colors: CLOTHES, r: 0.002 * vs * (1 - go) });
        fare.x = hx; fare.y = hy; fare.h = 0.12; fare.show = t > 2.5 && t < 10;
        if (P) {
          const d = d0 + dir * (0.02 + Math.max(0, t - 3) * 0.022 * vs * 0.25);
          for (let k = 0; k < 5; k++) { const a = P.at(d - dir * k * 0.0162 * vs * 0.8); setInst(cars, k, a.x, trackY(s, a.x, a.y, a.i), a.y, a.h + (dir < 0 ? Math.PI : 0), 0.001 * vs * 0.8, null, '#6e2b22'); }
          cars.count = 5; flush(cars);
        }
      };
    },
    async cowboy(m, vs) {
      const street = pathFrom([[-74.0075, 40.7465], [-74.0046, 40.7506], [-74.0018, 40.7545], [-73.9991, 40.7584]]);
      const high = pathFrom([[-74.0089, 40.7397], [-74.0071, 40.7436], [-74.0052, 40.7476], [-74.0038, 40.7512], [-74.0024, 40.7537]]);
      const loco = await crowd('loco_freight', 2), box = await crowd('boxcar', 10), rider = await crowd('rider', 1), ppl = await crowd('person', 12);
      const hl = 0.0034 * vs;   // a quick elevated viaduct for the High Line
      const viaG = new THREE.BoxGeometry(1, 1, 1); const via = new THREE.InstancedMesh(viaG, paper('struct'), 40); scene.add(via); VIG.objs.push(via); via.count = 0;
      const spots = Array.from({ length: 12 }, (_, i) => { const a = street.at(street.len * (i + 0.5) / 12), o = (i % 2 ? 1 : -1) * 0.01 * vs * 0.5; return [a.x + Math.cos(a.h + Math.PI / 2) * o, a.y + Math.sin(a.h + Math.PI / 2) * o]; });
      const train = (P, d, h, idx, alpha) => {
        const a = P.at(d); setInst(loco, idx, a.x, ground(a.x, a.y) + h, a.y, a.h, 0.001 * vs * 0.8 * alpha, null, '#2b2b2b');
        for (let k = 0; k < 5; k++) { const b = P.at(d - (0.016 + k * 0.012) * vs * 0.8); setInst(box, idx * 5 + k, b.x, ground(b.x, b.y) + h, b.y, b.h, 0.001 * vs * 0.8 * alpha, null, ['#7a3b2a', '#6b4a32', '#5a3b30', '#7a5a3a', '#4a3b30'][k]); }
      };
      return t => {
        const k1 = 1 - smooth(6.5, 7.3, t), k2 = smooth(7.2, 8, t);
        const d1 = street.len * 0.12 + Math.min(street.len * 0.8, t * 0.016 * vs * 0.6);
        train(street, d1, 0, 0, Math.max(0.001, k1));
        const ar = street.at(d1 + 0.02 * vs * 0.8); setInst(rider, 0, ar.x, ground(ar.x, ar.y), ar.y, ar.h, 0.001 * vs * 0.8 * Math.max(0.001, k1), null, '#4a3b2a'); rider.count = 1; flush(rider);
        let n = 0; for (let i = 0; i <= 18; i++) { const a = high.at(high.len * i / 18), g0 = ground(a.x, a.y); M4.compose(V.set(a.x, g0 + hl * k2 - 0.0012 * vs * 0.5, -a.y), Q.setFromAxisAngle(UP, a.h), S3.set(high.len / 18 * 1.04, 0.0012 * vs * Math.max(0.01, k2), 0.0055 * vs * 0.5)); via.setMatrixAt(n++, M4);
          M4.compose(V.set(a.x, g0 + hl * k2 * 0.5, -a.y), Q.setFromAxisAngle(UP, a.h), S3.set(0.0012 * vs, Math.max(0.0001, hl * k2), 0.0012 * vs)); via.setMatrixAt(n++, M4); }
        via.count = n; via.instanceMatrix.needsUpdate = true;
        train(high, high.len * 0.15 + Math.max(0, t - 8) * 0.014 * vs * 0.6, hl * k2, 1, Math.max(0.001, k2));
        loco.count = 2; box.count = 10; flush(loco); flush(box);
        walkers(ppl, spots, t, vs * 0.8, { colors: CLOTHES, still: true });
      };
    },
    async highway(m, vs) {
      let P = pathFrom([[-73.9282, 40.8466], [-73.917, 40.8458], [-73.906, 40.8445], [-73.8975, 40.8428], [-73.8885, 40.8412], [-73.879, 40.8386], [-73.866, 40.8335], [-73.851, 40.8318], [-73.836, 40.8292]]);
      const cbx = C.HWJ && C.HWJ.roads.find(r => r.name === 'Cross Bronx Expressway');
      if (cbx) {   // the real route: average both carriageways into one centre line, west to east
        const bins = new Map();
        for (const ln of cbx.lines) for (const [x, y] of ln) { const k = Math.round(x / 0.12); const b = bins.get(k) || [0, 0, 0]; b[0] += x; b[1] += y; b[2]++; bins.set(k, b); }
        const pts = [...bins.entries()].sort((a, b) => a[0] - b[0]).map(([, b]) => [b[0] / b[2], b[1] / b[2]]);
        if (pts.length > 8) P = makePath(pts);
      }
      const N = 160, W2 = 0.035;
      const pos = new Float32Array((N + 1) * 2 * 3), idx = [];
      for (let i = 0; i <= N; i++) { const a = P.at(P.len * i / N), nx = -Math.sin(a.h), ny = Math.cos(a.h); for (const sd of [-1, 1]) { const x = a.x + nx * W2 * sd, y = a.y + ny * W2 * sd; pos.set([x, ground(x, y) + 0.02, -y], (i * 2 + (sd > 0 ? 1 : 0)) * 3); } if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
      const road = vmesh(rg, new THREE.MeshStandardMaterial({ color: 0x5a5752, roughness: 0.9, side: THREE.DoubleSide }));
      const houses = await crowd('house', 40), autos = await crowd('auto', 16);
      const r = rng(1955), H = []; for (let i = 0; i < 40; i++) { const u = (i + 0.5) / 40, a = P.at(P.len * u), o = (i % 2 ? 1 : -1) * (0.012 + r() * 0.02); H.push([a.x - Math.sin(a.h) * o, a.y + Math.cos(a.h) * o, u, a.h]); }
      const HC = ['#c9b8a0', '#b5a58e', '#d8cbb5', '#a8957c', '#c4ae92'];
      return t => {
        const prog = smooth(0.5, 9, t);
        rg.setDrawRange(0, Math.floor(N * prog) * 6);
        H.forEach(([x, y, u, h], i) => { const g = Math.max(0.0001, 1 - smooth(u - 0.04, u + 0.01, prog)); setInst(houses, i, x, ground(x, y), y, h, 0.001 * vs * 0.9 * Math.sqrt(g), 0.001 * vs * 0.9 * 1.6 * g, HC[i % HC.length]); });
        houses.count = 40; flush(houses);
        let k = 0; if (t > 8.5) for (let i = 0; i < 16; i++) { const u = ((i / 16) + (t - 8.5) * 0.02 * (i % 2 ? 1 : -1) + 1) % 1, a = P.at(P.len * u), o = (i % 2 ? 1 : -1) * W2 * 0.45; setInst(autos, k++, a.x - Math.sin(a.h) * o, ground(a.x, a.y) + 0.02, a.y + Math.cos(a.h) * o, a.h + (i % 2 ? Math.PI : 0), 0.001 * vs * 0.9, null, ['#b03a2e', '#2e5a8a', '#e0c050', '#3a7a5a', '#f0ece0'][i % 5]); }
        autos.count = k; flush(autos);
      };
    },
    async subway2(m, vs) {
      const s = segPath(q => /Second Av/.test(q.line), 2017.01);
      const cars = await crowd('car_modern', 6), ppl = await crowd('person', 24);
      if (!s) return () => {};
      const P = s.path, spots = []; for (let i = 0; i < 24; i++) { const a = P.at(P.len * ((i % 3) + 0.5) / 3 + (Math.floor(i / 3) - 4) * 0.004), o = 0.008 * (i % 2 ? 1 : -1); spots.push([a.x + Math.cos(a.h + Math.PI / 2) * o * vs * 0.4, a.y + Math.sin(a.h + Math.PI / 2) * o * vs * 0.4]); }
      return t => {
        const d = P.len * 0.3 + ((t * 0.05 * vs * 0.25) % (P.len * 0.65));
        for (let k = 0; k < 6; k++) { const a = P.at(d - k * 0.0162 * vs * 0.8); setInst(cars, k, a.x, trackY(s, a.x, a.y, a.i), a.y, a.h, 0.001 * vs * 0.8, null, '#FCCC0A'); }
        cars.count = 6; flush(cars);
        walkers(ppl, spots, t, vs * 0.8, { colors: CLOTHES });
      };
    },
    async tall(m, vs) {
      const l = m.lm, prev = m.prev; const b = bs();
      const H = l.h[1], g0 = Math.max(0, HG(l.x, l.y)) * ST.exag / 1000;
      const ruler = vmesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x1c1b19 }));
      const tickG = new THREE.BoxGeometry(1, 1, 1); const ticks = new THREE.InstancedMesh(tickG, new THREE.MeshBasicMaterial({ color: 0x1c1b19 }), 20); scene.add(ticks); VIG.objs.push(ticks);
      const off = 0.07 + (l.excl || 40) / 1000, rx = l.x + off * Math.cos((l.rot || 0) * Math.PI / 180 + Math.PI / 2), ry = l.y + off * Math.sin((l.rot || 0) * Math.PI / 180 + Math.PI / 2);
      const lab = vlabel('', 'ruler'), pl = prev ? vlabel(`Old record: ${prev.name.replace(/ \(.*\)$/, '')}, ${prev.h[0].toLocaleString()} ft`, 'old') : null;
      return t => {
        const k = smooth(0.4, 6.5, t); C.setLandmarkK(l.id, Math.max(0.02, k));
        const h = H * b * k; ruler.position.set(rx, g0, -ry); ruler.scale.set(0.004, Math.max(1e-4, h), 0.004);
        const ft = Math.round(l.h[0] * k); let n = 0;
        for (let f = 100; f <= l.h[0] * k && n < 20; f += 100) { M4.compose(V.set(rx, g0 + f * 0.3048 * b, -ry), Q.identity(), S3.set(0.02, 0.0015, 0.02)); ticks.setMatrixAt(n++, M4); }
        ticks.count = n; ticks.instanceMatrix.needsUpdate = true;
        lab.el.textContent = ft.toLocaleString() + ' ft'; lab.x = rx; lab.y = ry; lab.h = g0 + h + 0.01; lab.show = t > 0.6;
        if (pl) { pl.x = prev.x; pl.y = prev.y; pl.h = Math.max(0, HG(prev.x, prev.y)) * ST.exag / 1000 + prev.top * b + 0.01; pl.show = t > 3; }
      };
    },
  };

  // ---------------- moments ----------------
  const card = document.createElement('div'); card.id = 'moment'; card.hidden = true;
  card.innerHTML = `<span class="mk"></span><h2></h2><p></p><div class="mbtns"><button class="btn mnext">Continue ▸</button><button class="btn ghost mmore">Read more</button><label class="moff"><input type="checkbox"> Don't stop for moments</label></div><i class="mbar"><b></b></i>`;
  document.body.appendChild(card);
  card.querySelector('.mnext').onclick = () => endMoment();
  card.querySelector('.mmore').onclick = () => { const m = VIG.m; if (m) C.momentMore(m); };
  card.querySelector('.moff input').onchange = ev => { ST.moments = !ev.target.checked; C.savePlay(); };
  card.addEventListener('pointerenter', () => { VIG.paused = true; }); card.addEventListener('pointerleave', () => { VIG.paused = false; });
  controls.addEventListener('start', () => { if (VIG.cam) VIG.cam.user = true; });

  const tallMoments = [];
  { let best = null; for (const l of [...C.LMS].filter(l => l.h).sort((a, b) => a.done - b.done)) { if (!best || l.h[0] > best.h[0]) { if (/tallest/i.test(l.record || '') && !/Brooklyn/.test(l.record)) tallMoments.push({ t: l.done, id: 'tall-' + l.id, vig: 'tall', lm: l, prev: best, title: `${l.name.replace(/ \(.*\)$/, '')} tops out`, text: `${l.record}. ${l.h[0].toLocaleString()} feet (${l.h[1]} m)${best ? ` — it beats ${/^(\d|One )/.test(best.name) ? '' : 'the '}${best.name.replace(/ \(.*\)$/, '')} (${best.h[0].toLocaleString()} ft)` : ''}.`, ll: null, xy: [l.x, l.y], dist: Math.max(1.3, 0.9 + l.h[1] * 0.0042), elev: 22, azim: 205 }); best = l; } } }
  const ALL = [...(C.MOMENTS || []), ...tallMoments].sort((a, b) => a.t - b.t);
  const momentById = Object.fromEntries(ALL.map(m => [m.id, m]));

  function nextMoment(y0, y1) { for (const m of ALL) if (y0 < m.t && y1 >= m.t) return m; return null; }
  async function startMoment(m, opts = {}) {
    if (VIG.m) clearVig();
    VIG.m = m; VIG.t = 0; VIG.manual = !!opts.manual; VIG.paused = false; VIG.upd = null; VIG.ended = false;
    const [tx, ty] = m.xy || ll(...m.ll);
    const off = camera.position.clone().sub(controls.target), d0 = off.length();
    VIG.cam = { t: 0, dur: 2.6, x0: controls.target.x, y0: -controls.target.z, l0: Math.log(d0), az0: Math.atan2(off.x, -off.z), el0: Math.asin(Math.min(1, off.y / d0)),
      x1: tx, y1: ty, l1: Math.log(m.dist || 2), az1: (m.azim ?? 200) * Math.PI / 180, el1: (m.elev ?? 30) * Math.PI / 180, user: false };
    const c = VIG.cam; let da = c.az1 - c.az0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; c.az1 = c.az0 + da;
    c.hop = Math.min(Math.log(1.6), Math.max(0, Math.log(Math.hypot(tx - c.x0, ty - c.y0) * 1.1 / (1.3 * Math.max(d0, m.dist || 2)))) * 0.8);
    C.cancelFly();
    const dateTxt = m.date || C.fmtYear(m.t);
    card.querySelector('.mk').textContent = (m.vig === 'tall' ? 'A new record · ' : 'A big moment · ') + dateTxt;
    card.querySelector('h2').textContent = m.title; card.querySelector('p').textContent = m.text;
    card.querySelector('.moff input').checked = !ST.moments; card.querySelector('.mmore').hidden = !C.momentHasMore(m);
    VIG.hold = Math.min(16, Math.max(10, m.text.length * 0.06)) / Math.max(0.6, ST.camSpeed || 1);
    card.hidden = false; requestAnimationFrame(() => card.classList.add('on'));
    const vs = Math.max(3.4, Math.min(10, (m.dist || 2) * 4.6));
    try { const f = VIGNETTES[m.vig]; if (f) { const id = m; const u = await f(m, vs); if (VIG.m === id) VIG.upd = u; else clearVigObjs(); } } catch (e) { console.warn('vignette', m.vig, e); }
  }
  function clearVigObjs() { for (const o of VIG.objs) { scene.remove(o); } VIG.objs = []; for (const L of VIG.labels) L.el.remove(); VIG.labels = []; }
  function clearVig() {
    clearVigObjs();
    if (VIG.m && VIG.m.vig === 'liberty') { libStage.p = null; C.refreshLandmarks(); }
    if (VIG.m && VIG.m.vig === 'tall') C.setLandmarkK(VIG.m.lm.id, null);
  }
  function endMoment() {
    if (!VIG.m) return;
    clearVig(); const m = VIG.m; VIG.m = null; VIG.cam = null; VIG.ended = true;
    card.classList.remove('on'); setTimeout(() => { if (!VIG.m) card.hidden = true; }, 350);
    C.momentEnded(m, VIG.manual);
  }
  function updateMoment(now, dt) {
    if (!VIG.m) return;
    VIG.t += dt;
    const c = VIG.cam;
    if (c && !c.user) {
      c.t = Math.min(1, c.t + dt / c.dur); const e = easeIO(c.t);
      const x = c.x0 + (c.x1 - c.x0) * e, y = c.y0 + (c.y1 - c.y0) * e;
      const d = Math.exp(c.l0 + (c.l1 - c.l0) * e + c.hop * Math.sin(Math.PI * e));
      const az = c.az0 + (c.az1 - c.az0) * e + (c.t >= 1 ? 0 : 0) + Math.max(0, VIG.t - c.dur) * 0.035, el = c.el0 + (c.el1 - c.el0) * e;
      const gyv = Math.max(0, gy(x, y));
      controls.target.set(x, gyv, -y);
      camera.position.set(x + d * Math.cos(el) * Math.sin(az), gyv + d * Math.sin(el), -y - d * Math.cos(el) * Math.cos(az));
    }
    if (VIG.upd) { try { VIG.upd(VIG.t); } catch (e) { console.warn(e); VIG.upd = null; } }
    placeLabels();
    if (!VIG.paused) {
      const left = VIG.hold - VIG.t; card.querySelector('.mbar b').style.width = Math.max(0, Math.min(100, VIG.t / VIG.hold * 100)) + '%';
      if (left <= 0) endMoment();
    }
  }

  return {
    update(now, dt) {
      updateMoment(now, dt);
      updateTrains(now, dt); updateBoats(now, dt); updateTrees(); updateBridges(); updateDioramas(now, dt);
    },
    nextMoment, startMoment, endMoment, momentActive: () => !!VIG.m, moments: ALL, momentById,
    bridgeProfile, bridges: BR, trains: TR, trees: TREES, dioramas: DIORAMAS,
    seek: t => { if (VIG.m) { VIG.t = t; if (VIG.cam) VIG.cam.t = 1; } },
    debug: () => ({ m: VIG.m && VIG.m.id, t: VIG.t, objs: VIG.objs.length, labels: VIG.labels.length, upd: !!VIG.upd, cam: VIG.cam && { t: VIG.cam.t, user: VIG.cam.user } }),
  };
}
