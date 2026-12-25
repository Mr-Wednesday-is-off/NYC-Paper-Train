// The living layer: trains running on the lines, ferries and sailboats, trees that give way to the
// city, 3-D bridges and landmark models built in Blender, and the "big moments" — pauses where the
// camera moves in and a small scene plays out.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { moreScenes, moreMiniatures, CLOCK } from './scenes.js';
import { moreScenes2, moreMiniatures2 } from './scenes2.js';
import { moreScenes3, moreMiniatures3 } from './scenes3.js';
import { moreScenes4, moreMiniatures4 } from './scenes4.js';
import { initVoice } from './voice.js';
import { moreMiniatures5 } from './scenes5.js';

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
  const { scene, camera, controls, ST, gy, HG, ll, dy, SEGS, look } = C;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), COL = new THREE.Color();
  const PV = new THREE.Vector3();
  const camDist = () => camera.position.distanceTo(controls.target);
  const bs = () => C.bScale() / 1000;

  // ---------------- model loading ----------------
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cache = new Map();
  function load(name) {
    if (!cache.has(name)) cache.set(name, (async () => {
      const url = `data/models/${name}.${C.b64 ? 'b64.txt' : 'glb'}?v=${C.ver || 1}`; let raw, buf;
      for (let k = 0; raw == null; k++) {   // a slow or dropped connection gets three tries
        try { const r = await fetch(url, AbortSignal.timeout ? { signal: AbortSignal.timeout(40000) } : {}); if (!r.ok) throw new Error(name + ' ' + r.status); raw = C.b64 ? await r.text() : await r.arrayBuffer(); }
        catch (e) { if (k >= 2) throw e; await new Promise(f => setTimeout(f, 700 * (k + 1))); }
      }
      if (C.b64) { const t = atob(raw.trim()); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); buf = u.buffer; }
      else buf = raw;
      return (await loader.parseAsync(buf, '')).scene;
    })().catch(e => { cache.delete(name); throw e; }));
    return cache.get(name);
  }
  const mats = new Map();
  const BULB = { d_mlr: [1, 0.16, 0.1], d_mlg: [0.1, 0.8, 0.38], d_mlw: [0.9, 0.95, 1] }, LED = { d_ledr: [1, 0.16, 0.1], d_ledb: [0.12, 0.34, 1], d_ledg: [0.1, 0.8, 0.38], d_ledp: [0.55, 0.16, 1], d_ledw: [0.9, 0.95, 1], d_ledo: [1, 0.46, 0.06], d_ledc: [0.1, 0.72, 0.85], d_ledk: [1, 0.24, 0.5] };   // video screens and colored bulbs
  // how a named part behaves after dark: bulbs and lamps glow, windows light up, the rest gets a soft floodlight
  const lookOf = (n, flood) => /^di_/.test(n) ? { flood: /^di_(d|rail2|fut)/.test(n) ? 0.34 : 0.78 } : n === 'd_sky' ? { pane: 0.55, flood: 0.3, snow: 0.7 } : n === 'd_cut' ? { flood: 0.4 } : n === 'd_bulba' ? { lamp: true, blink: 0, snow: 0 } : n === 'd_bulbb' ? { lamp: true, blink: 0.5, snow: 0 } : n === 'd_neonr' ? { lamp: true, glow: [1, 0.16, 0.1], snow: 0 } : n === 'd_neonb' ? { lamp: true, glow: [0.2, 0.55, 1], snow: 0 } : BULB[n] ? { lamp: true, glow: BULB[n], gain: 4, snow: 0 } : LED[n] ? { lamp: true, glow: LED[n], gain: 0.9, snow: 0 } : /^(d_bulb|d_lamp|flame)$/.test(n) ? { lamp: true, snow: 0 } : /^(win|glass|d_win|d_shop)$/.test(n) ? { win: n === 'd_shop' ? 2.6 : 1.9, flood } : n === 'cable' ? { neck: true, flood, snow: 0.3 } : /water|sea|soil/.test(n) ? { flood: flood * 0.5, snow: 0 } : /^d_leaf[23]?$/.test(n) ? { flood, leaf: true } : { flood };
  function paper(name, own) {   // named parts take the app's palette; anything else keeps the colour it was modelled with
    if (!mats.has(name)) mats.set(name, maskify(look.patch(new THREE.MeshStandardMaterial({ color: COLORS[name] ?? own ?? 0xe8e2d6, roughness: name === 'flame' ? 0.4 : 0.85, metalness: 0, emissive: name === 'flame' ? 0x6a4a10 : 0x000000 }), /sail/.test(name) ? { flood: 0.17, thin: 0.42 } : lookOf(name, 0.17))));
    return mats.get(name);
  }
  function dress(root, shadows = true, whole = false) {   // whole: a landmark model, hidden all at once under a diorama rather than clipped
    root.traverse(m => {
      if (!m.isMesh) return;
      const n = m.material.name || '';
      if (whole) { m.material = dioMat(n, m.material.color, /^d_(owtc|alu)2?$/.test(n)); m.userData.matName = n; } else { m.material = paper(n, m.material.color); m.userData.matName = n; m.customDepthMaterial = maskDepth; }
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
        const n = g.attributes.position.count, nm = m.material.name || '', c = COLORS[nm] != null ? new THREE.Color(COLORS[nm]) : (m.material.color ? m.material.color.clone() : new THREE.Color(0xdddddd)), tint = nm === 'skin' ? 0.02 : /^(tint|leaf|roof)/.test(nm) ? 1 : /^(win|glass|d_win)$/.test(nm) ? -1 : /^(d_bulb|d_lamp|flame)$/.test(nm) ? -2 : 0;   // negative: lights up at night
        const col = new Float32Array(n * 4); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b, tint], i * 4);
        if (/sail/.test(nm) && g.attributes.normal) { const N = g.attributes.normal; for (let i = 0; i < n; i++) { const x = N.getX(i) * 0.45, y = N.getY(i) * 0.45 + 1, z = N.getZ(i) * 0.45, q = Math.hypot(x, y, z); N.setXYZ(i, x / q, y / q, z / q); } }   // thin canvas: bright on both sides, whichever way the sun falls
        g.setAttribute('color', new THREE.BufferAttribute(col, 4)); geos.push(g);
      });
      const g = mergeGeometries(geos, false); g.computeBoundingBox(); return g;
    }));
    return mergedCache.get(name);
  }
  // people come in every shade. A small code on the skin says how mixed a crowd is: 0.02 the city before the 1960s, 0.04 a mostly Black neighborhood, 0.06 the city since, 0.08 all Black, 0.10 all white
  function skinned(g0, w) { const g = g0.clone(), c = g.attributes.color; for (let i = 0; i < c.count; i++) if (c.getW(i) > 0.01 && c.getW(i) < 0.11) c.setW(i, w); return g; }
  // after about 1962 most people stop wearing hats
  let bareP = null; const bare = () => bareP || (bareP = merged('fella').then(g => skinned(g, 0.06)));
  const tintChunk = `#if defined( USE_COLOR_ALPHA )
  vColor = vec4( color.xyz, 1.0 );
  #ifdef USE_INSTANCING_COLOR
    vColor.xyz = mix( color.xyz, color.xyz * instanceColor.xyz, max( color.w, 0.0 ) );
    if ( color.w > 0.01 && color.w < 0.11 ) {
      float hs = fract( sin( float( gl_InstanceID ) * 12.9898 + 4.1 ) * 43758.5453 ), dk = color.w < 0.03 ? 0.22 : color.w < 0.05 ? 0.8 : color.w < 0.07 ? 0.55 : color.w < 0.09 ? 1.1 : -1.0, q = fract( hs * 7.31 );
      vColor.xyz = hs < dk ? ( q < 0.33 ? vec3( .102, .042, .021 ) : q < 0.7 ? vec3( .185, .074, .035 ) : vec3( .31, .138, .066 ) ) : ( q < 0.5 ? vec3( .69, .42, .27 ) : vec3( .79, .53, .37 ) );
    }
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
  // inside the footprint of a raised diorama, the map's own models (bridges, boats, trains, trees) step aside
  function maskify(mat) {
    const prev = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      sh.uniforms.uMask = C.ribbonU.uMask; sh.uniforms.uMaskH = C.ribbonU.uMaskH;
      sh.vertexShader = 'varying vec2 vMaskP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 mw = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    mw = instanceMatrix * mw;
  #endif
    mw = modelMatrix * mw; vMaskP = vec2( mw.x, -mw.z ); }`);
      sh.fragmentShader = 'uniform vec4 uMask; uniform vec3 uMaskH; varying vec2 vMaskP;\n' + sh.fragmentShader.replace('void main() {', `void main() {
  if ( uMaskH.z > 0.5 ) { vec2 dm = vMaskP - uMask.xy; if ( abs( dm.x * uMask.z + dm.y * uMask.w ) < uMaskH.x && abs( -dm.x * uMask.w + dm.y * uMask.z ) < uMaskH.y ) discard; }`);
    };
    const key = 'mask|' + (Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey() : prev ? prev.toString() : '');
    mat.customProgramCacheKey = () => key;
    return mat;
  }
  look.patch(tintMat, { em: true, flood: 0.14 }); maskify(tintMat);
  const maskDepth = maskify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  // the dioramas' own materials: never masked, and they keep their modelled colours
  const dioMats = new Map();
  function dioMat(name0, own, offices) {   // offices: a tower whose windows are drawn by the shader
    const name = offices ? name0 + '|windows' : name0;
    if (!dioMats.has(name)) {
      const bulb = /^d_(bulb|neon)/.test(name), flame = name === 'flame';
      dioMats.set(name, name0 === 'd_sky' ? look.patch(new THREE.MeshStandardMaterial({ color: own ?? 0xcfe6ea, roughness: 0.25, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }), lookOf(name0, 0.3)) : look.patch(new THREE.MeshStandardMaterial({ color: COLORS[name0] ?? own ?? 0xe8e2d6, roughness: bulb || flame ? 0.45 : 0.85, metalness: 0, emissive: bulb ? (/neon/.test(name) ? 0x331511 : 0x6b5a2a) : flame ? 0x6a4a10 : /^di_e/.test(name) && own ? new THREE.Color(own).multiplyScalar(0.17) : 0x000000, side: /^di_e(ceil|tile)/.test(name) ? THREE.DoubleSide : THREE.FrontSide }), offices ? { flood: 0.12, grid: true } : lookOf(name0, 0.2)));
    }
    return dioMats.get(name);
  }
  const dioTint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  dioTint.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', tintChunk); };
  look.patch(dioTint, { em: true, flood: 0.24 });
  function instanced(geo, n, mat = tintMat) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    m.frustumCulled = false; m.count = 0; scene.add(m);
    return m;
  }
  const thinned = i => ST.thin < 1 && i > 7 && (i * 0.618034) % 1 > ST.thin;   // on a phone that cannot keep up, some of the crowd stays home
  function setInst(m, i, x, yb, y, yaw, s, sy, color) {
    if (ST.thin < 1 && m.userData.crowd && thinned(i)) s = sy = 0;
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
    if (VIG.m && VIG.m.trains === 'off') { for (const m of Object.values(TR.mesh)) m.visible = false; return; }
    if (VIG.m && VIG.m.trains === 'stop' && VIG.t > (VIG.m.stopAt || 0)) dt = 0;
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
  // Harbour traffic follows routes found through the water: a search over a grid of the map's water joins a
  // few anchor points, keeping to the middle of the channel, so boats run up the rivers instead of over land.
  // Ships also tie up at the piers, and from 1956 container ships work Port Newark.
  const toKm = pts => pts.map(p => ll(p[0], p[1]));
  const BT = { ready: false, built: false, m: {}, lanes: {}, fer: [], docks: [], grid: null };
  const VL = { sloop: 13, ferry: 64, freighter: 125, tug: 28, carfloat: 95, boxship: 210 };   // lengths in metres
  const VCOUNT = { sloop: 12, ferry: 12, freighter: 18, tug: 10, carfloat: 8, boxship: 10 };
  const FERRY_PTS = (C.FERRIES || []).map(([n, a, b, pts]) => ({ n, o: dy(a), c: dy(b), pts: pts.map(p => ll(p[0], p[1])) }));
  const LANES = {   // anchor points (lon, lat), joined through the water
    hudson: [[-74.045, 40.60], [-74.03, 40.69], [-74.017, 40.745], [-73.99, 40.80], [-73.955, 40.85], [-73.93, 40.905]],
    east: [[-74.012, 40.699], [-73.997, 40.7055], [-73.975, 40.711], [-73.968, 40.735], [-73.955, 40.758], [-73.937, 40.778], [-73.915, 40.792], [-73.88, 40.799], [-73.84, 40.803], [-73.79, 40.80]],
    kvk: [[-74.04, 40.655], [-74.09, 40.643], [-74.135, 40.652], [-74.148, 40.685]],
    sea: [[-74.045, 40.60], [-74.02, 40.565], [-73.97, 40.53]],
    harbor: [[-74.06, 40.655], [-74.045, 40.68], [-74.025, 40.695]],
  };
  const TRAFFIC = [   // [lane, vessel, from, to, how many, speed, colour, size]
    ['hudson', 'sloop', 1609, 1611, 1, 0.8, null, 1.6],   // Henry Hudson's Half Moon
    ['hudson', 'sloop', 1624, 1900, 2, 0.8], ['east', 'sloop', 1640, 1890, 2, 0.8], ['harbor', 'sloop', 1624, 1880, 2, 0.7], ['sea', 'sloop', 1660, 1880, 1, 0.8],
    ['hudson', 'ferry', 1825, 1950, 1, 1.2, '#f3efe4'],   // river steamboats
    ['hudson', 'freighter', 1875, 1975, 2, 1], ['east', 'freighter', 1875, 1965, 2, 1], ['sea', 'freighter', 1875, 2000, 3, 1], ['kvk', 'freighter', 1915, 1975, 1, 1],
    ['hudson', 'tug', 1880, 2027, 2, 1.2, '#c8402f'], ['east', 'tug', 1880, 2027, 2, 1.2, '#2f4a7a'], ['kvk', 'tug', 1900, 2027, 1, 1.2, '#c8402f'],
    ['sea', 'boxship', 1957, 2027, 2, 1], ['kvk', 'boxship', 1957, 2027, 2, 0.9],
  ];
  const DOCKS = [   // ships at their piers: lon, lat, vessel, from, to
    [-74.0118, 40.7372, 'freighter', 1880, 1970], [-74.0108, 40.7442, 'freighter', 1880, 1970], [-74.0072, 40.7528, 'freighter', 1890, 1970],
    [-74.0035, 40.6935, 'freighter', 1880, 1980], [-74.0135, 40.6830, 'freighter', 1880, 1980], [-74.0268, 40.7418, 'freighter', 1880, 1970],
    [-74.1455, 40.6905, 'freighter', 1915, 1960], [-74.1505, 40.6820, 'boxship', 1956.3, 2027], [-74.1525, 40.6720, 'boxship', 1962, 2027], [-74.1545, 40.6630, 'boxship', 1975, 2027],
  ];
  Promise.all(Object.keys(VL).map(n => merged(n))).then(gs => {
    Object.keys(VL).forEach((n, i) => { BT.m[n] = instanced(gs[i], VCOUNT[n]); BT.m[n].castShadow = true; });
    BT.ready = true;
  }).catch(e => console.warn('boats unavailable', e));

  function buildWater() {   // the water grid, how far each cell is from land, and the route finder
    const X0 = -17, Y0 = -23, S = 0.05, W = Math.ceil(34 / S), H = Math.ceil(46 / S);
    const wet = new Uint8Array(W * H), low = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const h = HG(X0 + (i + 0.5) * S, Y0 + (j + 0.5) * S); wet[j * W + i] = h <= 0.05 ? 1 : 0; low[j * W + i] = h < 4 ? 1 : 0; }
    const D = new Float32Array(W * H);
    for (let k = 0; k < W * H; k++) D[k] = wet[k] ? 1e6 : 0;
    const R2 = Math.SQRT2;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (!D[k]) continue; let v = D[k];
      if (i > 0) v = Math.min(v, D[k - 1] + 1); if (j > 0) { v = Math.min(v, D[k - W] + 1); if (i > 0) v = Math.min(v, D[k - W - 1] + R2); if (i < W - 1) v = Math.min(v, D[k - W + 1] + R2); } D[k] = v; }
    for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; if (!D[k]) continue; let v = D[k];
      if (i < W - 1) v = Math.min(v, D[k + 1] + 1); if (j < H - 1) { v = Math.min(v, D[k + W] + 1); if (i < W - 1) v = Math.min(v, D[k + W + 1] + R2); if (i > 0) v = Math.min(v, D[k + W - 1] + R2); } D[k] = v; }
    const cell = (x, y) => { const i = Math.floor((x - X0) / S), j = Math.floor((y - Y0) / S); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
    const ctr = k => [X0 + (k % W + 0.5) * S, Y0 + (Math.floor(k / W) + 0.5) * S];
    function snap(x, y, minD = 2, maxD = 1e6, r = 14) {   // the nearest water cell at least minD cells from land
      const k0 = cell(x, y); if (k0 < 0) return -1;
      const i0 = k0 % W, j0 = Math.floor(k0 / W); let best = -1, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= W || j >= H) continue; const k = j * W + i;
        if (D[k] >= minD && D[k] <= maxD) { const dd = di * di + dj * dj - D[k] * 0.02; if (dd < bd) { bd = dd; best = k; } } }
      return best;
    }
    function route(a, b, minD, wade = false) {   // A* from cell a to cell b through water, preferring the middle of the channel
      // (wade: may cross a sliver of low shore at a high price, where the height map closes a narrow channel)
      const N = W * H, g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
      const heap = [], push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
      const bi = b % W, bj = Math.floor(b / W), hh = k => Math.hypot(k % W - bi, Math.floor(k / W) - bj);
      g[a] = 0; push(a, hh(a));
      const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, R2], [1, -1, R2], [-1, 1, R2], [-1, -1, R2]];
      while (heap.length) {
        const k = pop(); if (done[k]) continue; done[k] = 1; if (k === b) break;
        const i = k % W, j = Math.floor(k / W);
        for (const [di, dj, c] of NB) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const n = jj * W + ii;
          if (done[n]) continue; const land = D[n] < minD; if (land && !(wade && low[n])) continue;
          const ng = g[k] + c * (land ? 40 : 1 + 3 / (0.5 + D[n])); if (ng < g[n]) { g[n] = ng; from[n] = k; push(n, ng + hh(n)); } }
      }
      if (from[b] < 0 && a !== b) return null;
      const out = []; for (let k = b; k >= 0; k = from[k]) { out.push(ctr(k)); if (k === a) break; }
      return out.reverse();
    }
    function smoothPath(pts) {   // thin the grid steps out, then round the corners
      let p = pts.filter((_, i) => i % 5 === 0 || i === pts.length - 1);
      for (let it = 0; it < 2; it++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1]; q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]); } q.push(p[p.length - 1]); p = q; }
      return p;
    }
    function join(anchors, minD = 2) {
      const ks = anchors.map(([x, y]) => snap(x, y, minD)); if (ks.some(k => k < 0)) return null;
      let pts = [];
      for (let i = 0; i < ks.length - 1; i++) { const seg = route(ks[i], ks[i + 1], minD) || route(ks[i], ks[i + 1], 1) || route(ks[i], ks[i + 1], 0.5) || route(ks[i], ks[i + 1], 0.5, true); if (!seg) return null; pts = pts.concat(i ? seg.slice(1) : seg); }
      if (pts.length < 2) return null;
      const sp = smoothPath(pts), P = makePath(sp); P.pts = sp; return P;
    }
    const gradHeading = k => { const i = k % W, j = Math.floor(k / W), d = (ii, jj) => D[Math.max(0, Math.min(H - 1, jj)) * W + Math.max(0, Math.min(W - 1, ii))]; return Math.atan2(d(i, j + 1) - d(i, j - 1), d(i + 1, j) - d(i - 1, j)) + Math.PI / 2; };
    return { cell, ctr, snap, join, route, D, W, H, gradHeading, distAt: (x, y) => { const k = cell(x, y); return k < 0 ? 0 : D[k] * S; } };
  }
  // The routes are worked out once and shipped in data/boats.json, so phones don't have to search the water grid
  // on start-up; if the file is missing they are worked out here instead.
  const RT = { tried: false, data: null };
  fetch('data/boats.json').then(r => r.ok ? r.json() : null).then(j => { RT.data = j; }).catch(() => {}).finally(() => { RT.tried = true; });
  const mk = pts => { const P = makePath(pts); P.pts = pts; return P; };
  function buildRoutes() {
    if (!RT.tried) return false;
    if (RT.data && RT.data.v === 1) {
      for (const [name, pts] of Object.entries(RT.data.lanes)) BT.lanes[name] = mk(pts);
      BT.fer = RT.data.fer.map(f => ({ ...f, path: mk(f.pts) }));
      BT.docks = RT.data.docks;
      BT.built = true; return true;
    }
    if (!(HG(-0.33, 8.7) > 1)) return false;   // wait for the terrain (a point in Central Park should be land)
    const G = BT.grid = buildWater();
    for (const [name, a] of Object.entries(LANES)) { const P = G.join(a.map(p => ll(p[0], p[1]))); if (P) BT.lanes[name] = P; }
    BT.fer = FERRY_PTS.map(f => ({ ...f, path: G.join(f.pts, 1) })).filter(f => f.path);
    BT.docks = DOCKS.map(([lon, lat, v, o, c]) => { const [x, y] = ll(lon, lat), k = G.snap(x, y, 1, 4, 18); if (k < 0) return null; const [cx, cy] = G.ctr(k); return { x: cx, y: cy, h: G.gradHeading(k), v, o, c }; }).filter(Boolean);
    BT.built = true; return true;
  }
  const boatState = new Map();
  function updateBoats(now, dt) {
    if (!BT.ready) return;
    const y = ST.year, dist = camDist(), on = ST.layers.trains !== false && dist < 34 && !ST.flat;
    for (const m of Object.values(BT.m)) m.visible = on;
    if (!on) return;
    if (!BT.built && !buildRoutes()) return;
    const kb = Math.max(1.4, Math.min(23, dist * 0.9)), minL = 0.03 + dist * 0.012, maxL = Math.min(1.0, 0.15 + dist * 0.045);
    const scaleFor = (v, size = 1) => { const L = VL[v] / 1000, Lv = Math.max(minL * Math.min(1, VL[v] / 60 + 0.4), Math.min(maxL, L * kb * size)); return [Lv / VL[v], Lv]; };
    const cnt = {}; for (const n in VL) cnt[n] = 0;
    const put = (v, x, yy, h, s, col) => { const m = BT.m[v], i = cnt[v]; if (i >= VCOUNT[v]) return; setInst(m, i, x, 0.004, yy, h, s, s * 1.2, col); cnt[v] = i + 1; };
    const sp = 0.035 + dist * 0.008;
    // through traffic: each boat runs the lane end to end, fading in and out at the ends, then comes back the other way
    TRAFFIC.forEach(([lane, v, o, c, n, rel, col, size], ti) => {
      const P = BT.lanes[lane]; if (!P || y < o || y >= c) return;
      for (let j = 0; j < n; j++) {
        const key = 't' + ti + '_' + j; let st = boatState.get(key);
        if (!st) { st = { u: (j + Math.random() * 0.5) / n, dir: j % 2 ? -1 : 1 }; boatState.set(key, st); }
        st.u += st.dir * sp * rel * dt / P.len;
        if (st.u > 1) { st.u = 1; st.dir = -1; } else if (st.u < 0) { st.u = 0; st.dir = 1; }
        const a = P.at(st.u * P.len), fade = smooth(0, 0.04, Math.min(st.u, 1 - st.u));
        const [s] = scaleFor(v, size); const h = a.h + (st.dir < 0 ? Math.PI : 0);
        put(v, a.x, a.y, h, s * Math.max(0.001, fade), col ?? null);
        if (v === 'tug' && y < 1975 && j === 0) {   // a car float lashed alongside, carrying freight cars across the harbour
          const [s2, Lv2] = scaleFor('carfloat'); const off = (Lv2 * 14 / 95 + s * 8000 / 1000) * 0.55;
          put('carfloat', a.x - Math.sin(h) * off, a.y + Math.cos(h) * off, h, s2 * Math.max(0.001, fade), null);
        }
      }
    });
    // ferries: back and forth between their landings, pausing at each, never running up onto the shore
    BT.fer.forEach((f, i) => {
      if (y < f.o || y >= f.c) return;
      const P = f.path, [s, Lv] = scaleFor('ferry'), lo = Math.min(P.len / 2, Lv * 0.55), hi = Math.max(P.len / 2, P.len - Lv * 0.55);
      for (let j = 0; j < 2; j++) {
        const key = 'f' + i + j; let st = boatState.get(key);
        if (!st) { st = { d: lo + (hi - lo) * (j ? 0.75 : 0.25), dir: j ? -1 : 1, wait: 0 }; boatState.set(key, st); }
        if (st.wait > 0) st.wait -= dt; else st.d += st.dir * sp * 1.2 * dt;
        if (st.d > hi) { st.d = hi; st.dir = -1; st.wait = 3; } else if (st.d < lo) { st.d = lo; st.dir = 1; st.wait = 3; }
        const a = P.at(st.d);
        put('ferry', a.x, a.y, a.h + (st.dir < 0 ? Math.PI : 0), s, /Staten/.test(f.n) && y >= 1981 ? '#e46a1f' : y >= 1880 ? '#f3efe4' : '#6a4a34');
      }
    });
    // ships tied up at the piers (kept close to true size so they sit at the waterfront)
    if (dist < 16) for (const d of BT.docks) {
      if (y < d.o || y >= d.c) continue;
      const s = Math.min(3, Math.max(1.2, dist * 0.35)) / 1000;
      put(d.v, d.x, d.y, d.h, s, null);
    }
    for (const n in VL) { BT.m[n].count = cnt[n]; flush(BT.m[n]); }
  }

  // ---------------- trees ----------------
  const TREES = { mesh: null, n: 0, key: '', ready: false, built: false };
  const treeU = { uYear: { value: ST.year }, uVS: { value: 1 } };
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
  treeMat.onBeforeCompile = sh => {
    sh.uniforms.uYear = treeU.uYear; sh.uniforms.uVS = treeU.uVS; sh.uniforms.uFallV = look.U.uFall;
    sh.vertexShader = 'uniform float uYear, uVS, uFallV; attribute vec2 aLife;\n' + sh.vertexShader
      .replace('#include <color_vertex>', tintChunk + `
  if(uFallV>.01 && color.a>.5){ float hf=fract(sin(dot(instanceMatrix[3].xz,vec2(127.1,311.7)))*43758.5453); vec3 ac=hf<.3?vec3(.72,.42,.07):hf<.6?vec3(.66,.23,.05):hf<.84?vec3(.52,.10,.045):vColor.rgb; vColor.rgb=mix(vColor.rgb,ac*(.8+.45*fract(hf*17.)),uFallV*.93); }   // autumn: gold, orange, red, and a few evergreens`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  float tk = clamp((uYear - aLife.x) / 6.0, 0., 1.) * (1.0 - clamp((uYear - aLife.y) / 5.0, 0., 1.));
  transformed *= tk; transformed.y *= uVS;`);
  };
  look.patch(treeMat, { flood: 0.03 }); maskify(treeMat);
  const treeDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });   // a tree that has not been planted yet, or has been cleared, casts no shadow
  treeDepth.onBeforeCompile = sh => {
    sh.uniforms.uYear = treeU.uYear; sh.uniforms.uVS = treeU.uVS;
    sh.vertexShader = 'uniform float uYear, uVS; attribute vec2 aLife;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float tk = clamp((uYear - aLife.x) / 6.0, 0., 1.) * (1.0 - clamp((uYear - aLife.y) / 5.0, 0., 1.));
  transformed *= tk; transformed.y *= uVS;`);
  };
  maskify(treeDepth);
  function treeGeo() {   // a faceted paper tree: icosahedron crown on a little trunk
    const crown = new THREE.IcosahedronGeometry(4.2, 0); crown.translate(0, 8.2, 0); crown.scale(1, 1.05, 1);
    const trunk = new THREE.CylinderGeometry(0.45, 0.6, 5, 4, 1, true); trunk.translate(0, 2.5, 0);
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
      const box = polyBox(p.poly), n = Math.round(polyArea(p.poly) * (p.dens || 520) * (C.MOBILE ? 0.42 : 1));
      for (let i = 0, tries = 0; i < n && tries < n * 5; tries++) {
        const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]);
        if (!inRings(p.poly, x, y) || holes.some(h => inRings(h, x, y))) continue;
        treePts.push({ x, y, born: p.ct ? p.since - 40 + r() * 60 : p.since + 2 + r() * 16, gone: 9999, s: 0.7 + r() * 0.5, c: r(), park: true }); i++;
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
    TREES.mesh = instanced(g, treePts.length, treeMat); TREES.mesh.castShadow = true; TREES.mesh.receiveShadow = true; TREES.mesh.customDepthMaterial = treeDepth;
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
      if (br.lm) { C.attachLandmark(br.lm.id, root, y => stageParts(br, (y - br.start) / Math.max(0.1, br.open - br.start))); br.g = br.lm.g; br.lm.clipOK = true; }   // bridges are clipped at a diorama's edge, not hidden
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
      const vis = on && y >= br.start && y < br.until && !DIORAMAS.some(d => d.hide === br.model && d.rise > 0.15);   // a miniature of the bridge itself takes its place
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
  const LM_MODELS = { liberty: { model: 'liberty', rot: -45 }, flatiron: { model: 'lm_flatiron' }, esb: { model: 'lm_esb' }, chrysler: { model: 'lm_chrysler' },
    singer: { model: 'lm_singer' }, metlife: { model: 'lm_metlife' }, woolworth: { model: 'lm_woolworth' }, wtc: { model: 'lm_wtc' }, owtc: { model: 'lm_owtc' }, yankee1: { model: 'lm_yankee' } };
  const libStage = { p: null, green: null, root: null };   // p: build progress during the moment; green: patina override
  for (const [id, cfg] of Object.entries(LM_MODELS)) {
    const l = C.lmById[id]; if (!l) continue;
    load(cfg.model).then(root => {
      root = root.clone(true); dress(root, true, true);
      const parts = {}; for (const ch of root.children) parts[ch.name] = ch;
      if (id !== 'liberty') {   // rises with construction; the Chrysler spire appears all at once, as it did on October 23, 1929
        C.attachLandmark(id, root, (y, L) => {
          const k = Math.max(0.02, L.forceK ?? L.k ?? 1);
          for (const ch of root.children) ch.scale.y = k;
          if (parts.spire) parts.spire.visible = L.forceK != null ? L.forceK > 0.97 : y >= 1929.81;
          if (parts.antenna) parts.antenna.visible = (L.forceK == null || L.forceK > 0.97) && y >= 1978.5;   // the North Tower's antenna, 1978
        }, cfg.rot);
        return;
      }
      libStage.root = root;
      const copperM = look.patch(new THREE.MeshStandardMaterial({ color: COLORS.copper, roughness: 0.6 }), { flood: 0.42, snow: 0.8 }); root.traverse(m => { if (m.isMesh && m.userData.matName === 'copper') m.material = copperM; });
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
        copperM.color.copy(A).lerp(B, libStage.green ?? smooth(1900, 1906.5, y));   // shiny copper in 1886; green all over by 1906
      }, cfg.rot);
    }).catch(e => console.warn('landmark model', id, e));
  }

  // ---------------- dioramas: miniature street scenes that rise out of the map when you come close ----------------
  // Each one is a Blender model in its own metres (X along its street, +Y to the left, Z up) on a stacked-paper stand.
  // Objects whose names start with a phase prefix (dl_, ruin_, od_) show only in that phase's years.
  // DIO_FX moves what lives in a scene: trains, boats, carriages, chute boats.
  const DIORAMAS = (C.DIORAMAS || []).map(d => ({ ...d, g: null, root: null, loading: false, rise: 0, want: false, people: null, I: {}, labels: [], parts: [], off: [0, 0], half: [0, 0], c: d.xy }));
  const sheetTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#efe9dd'; x.fillRect(0, 0, 4, 64); for (let i = 0; i < 64; i += 4) { x.fillStyle = i % 16 === 0 ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.055)'; x.fillRect(0, i, 4, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const Q2 = new THREE.Quaternion(), E2 = new THREE.Euler();
  function setInstQ(m, i, x, h, y, yaw, pitch, s, color) {   // like setInst, with a nose-down pitch (boats on a chute)
    E2.set(0, yaw, pitch, 'YXZ'); Q2.setFromEuler(E2); V.set(x, h, -y); S3.set(s, s, s);
    M4.compose(V, Q2, S3); m.setMatrixAt(i, M4); if (color != null) { COL.set(color); m.setColorAt(i, COL); }
  }
  function setInstRoll(m, i, x, h, y, yaw, roll, s, color) {   // turned about its own long axis: windmill sails, a ship rocking at anchor
    E2.set(roll, yaw, 0, 'YXZ'); Q2.setFromEuler(E2); V.set(x, h, -y); S3.set(s, s, s);
    M4.compose(V, Q2, S3); m.setMatrixAt(i, M4); if (color != null) { COL.set(color); m.setColorAt(i, COL); }
  }
  const hideInst = (m, i) => { M4.makeScale(0, 0, 0); m.setMatrixAt(i, M4); };
  const edgeK = (x, half, lo, hi) => clamp01(Math.min(x - half - lo, hi - x - half) / 6 + 1);   // shrinks a mover as it sails off the stand
  // a train of cars along X: head position, direction, consist [[mesh, length, colour]], visible between lo and hi
  function runTrain(I, used, x0, dir, y, h, consist, lo, hi, yaw0 = 0) {
    let o = 0;
    for (const [name, len, col] of consist) {
      const m = I[name], i = used[name] = (used[name] || 0);
      const x = x0 - dir * (o + len / 2); o += len;
      const k = edgeK(x, len / 2, lo, hi);
      if (k <= 0) hideInst(m, i); else setInst(m, i, x, h, y, (dir > 0 ? 0 : Math.PI) + yaw0, k, k, col);
      used[name] = i + 1;
    }
  }
  function runTrainY(I, used, y0, dir, x, h, consist, lo, hi) {   // the same, running along Y
    let o = 0;
    for (const [name, len, col] of consist) {
      const m = I[name], i = used[name] = (used[name] || 0);
      const y = y0 - dir * (o + len / 2); o += len;
      const k = edgeK(y, len / 2, lo, hi);
      if (k <= 0) hideInst(m, i); else setInst(m, i, x, h, y, dir > 0 ? Math.PI / 2 : -Math.PI / 2, k, k, col);
      used[name] = i + 1;
    }
  }
  const ELCAR = '#5b4632';
  // the Cyclone's circuit, as built in blender/build_models.py (CY_TRACK and CY_PROFILE there)
  const CY = (() => {
    const xa = -18, xb = 14, yc = -35, R = 12, Ls = xb - xa, La = Math.PI * R, P = 2 * Ls + 2 * La;
    const PROF = [[0, 2.2], [8, 2.2], [30, 24], [44, 2], [60, 15], [69.7, 6], [78, 14], [88, 4], [95, 10], [101.7, 3.5], [112, 9], [125, 3], [139.4, 2.2]];
    function at(d) {
      d = ((d % P) + P) % P; let x, y, hx, hy;
      if (d < Ls) { x = xa + d; y = yc + R; hx = 1; hy = 0; }
      else if (d < Ls + La) { const a = (d - Ls) / R; x = xb + R * Math.sin(a); y = yc + R * Math.cos(a); hx = Math.cos(a); hy = -Math.sin(a); }
      else if (d < 2 * Ls + La) { x = xb - (d - Ls - La); y = yc - R; hx = -1; hy = 0; }
      else { const a = (d - 2 * Ls - La) / R; x = xa - R * Math.sin(a); y = yc - R * Math.cos(a); hx = -Math.cos(a); hy = Math.sin(a); }
      let z = 2.2;
      for (let i = 0; i < PROF.length - 1; i++) { const [d0, z0] = PROF[i], [d1, z1] = PROF[i + 1]; if (d >= d0 && d <= d1) { z = z0 + (z1 - z0) * (1 - Math.cos(Math.PI * (d - d0) / (d1 - d0))) / 2; break; } }
      return { x, y, z, hx, hy };
    }
    return { P, at };
  })();
  const BALL = { p: null };   // the New Year's ball during its moment: 0 at the top, 1 landed
  const PENN = { y: null, eagle: null, crowd: false };   // Penn Station during its moments: its own clock, the eagle on the crane's hook, extra visitors
  const keyed = (K, y) => { if (y <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (y < K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (y - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K[K.length - 1][1]; };
  // ---- shared by the miniatures: parts that go up and come down, and puffs of dust, steam and smoke
  // table: { prefix: [[x0, x1, y0, y1], [[year, height]…]] }. Each part is cut off above a ragged height that follows its keys.
  function makeCuts(d, root, table) {
    d.cuts = [];
    const cutMat = (mat, u) => {
      const c = mat.clone(), base = mat.onBeforeCompile, key = mat.customProgramCacheKey(); c.side = THREE.DoubleSide;
      c.onBeforeCompile = (sh, r) => {
        base(sh, r); sh.uniforms.uCutY = u;
        sh.vertexShader = 'varying vec3 vCutW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vCutW=(modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = 'uniform float uCutY; varying vec3 vCutW; float cutH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }\n' + sh.fragmentShader.replace('void main() {', `void main() {
 { vec2 g=vec2(vCutW.x*.875-vCutW.z*.485,vCutW.x*.485+vCutW.z*.875)*1000.; float jag=(cutH(floor(g/7.))-.5)*11.+(cutH(floor(g/2.1)+9.)-.5)*4.5; if(vCutW.y>uCutY+jag*.001) discard; }`);
      };
      c.customProgramCacheKey = () => 'cut|' + key; return c;
    };
    for (const o of root.children) {
      const K = table[(o.name || '').slice(0, 3)]; if (!K) continue;
      const u = { value: 1e3 }, ms = new Map(), meshes = [];
      o.traverse(m => { if (!m.isMesh) return; if (!ms.has(m.material)) ms.set(m.material, cutMat(m.material, u)); m.material = ms.get(m.material); m.userData.cs = m.castShadow; meshes.push(m); });
      d.cuts.push({ o, u, r: K[0], k: K[1], meshes, lo: Math.min(...K[1].map(q => q[1])), hi: Math.max(...K[1].map(q => q[1])), z: null });
    }
    d.dq = 0;
  }
  function stepCuts(d, y, dt) {
    const S = d.k / 1000, wy = d.g.position.y + d.base, busy = [], rnd = Math.random;
    for (const c of d.cuts) {
      const z = keyed(c.k, y), full = z >= c.hi - 0.01, gone = z <= c.lo + 0.01, last = c.k[c.k.length - 1];
      c.o.visible = !gone; c.u.value = full ? 1e3 : wy + z * S;
      const cs = z > c.lo + (c.hi - c.lo) * 0.72; if (c.cs !== cs) { c.cs = cs; for (const m of c.meshes) m.castShadow = cs && m.userData.cs; }
      if (c.z != null && c.z - z > 1e-4 && !gone && !full && last[1] <= c.lo + 0.01 && y > c.k[Math.floor(c.k.length / 2)][0] - 0.1) busy.push([c, z]);
      c.z = z;
    }
    d.dq = busy.length ? Math.min(1.5, d.dq + dt * 26) : 0;   // dust only while something is coming down
    if (d.dust) { while (d.dq >= 1) { d.dq--; const [c, z] = busy[Math.floor(rnd() * busy.length)]; d.dust.emit(c.r[0] + (c.r[1] - c.r[0]) * rnd(), c.r[2] + (c.r[3] - c.r[2]) * rnd() * 0.7, z + (rnd() - 0.5) * 6, 1.2 + rnd(), 0, 1.5 + rnd() * 2, 3.2, [0.80, 0.74, 0.68, 0.5]); } d.dust.step(dt); }
  }
  let puffTex = null;
  function puffs(root, N, size) {   // soft round puffs in a miniature's own metres: emit(x, y, height, drift x, drift y, rise, seconds, [r, g, b, a])
    if (!puffTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); puffTex = new THREE.CanvasTexture(cv); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3).fill(-1e4), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: puffTex, size, vertexColors: true, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5; root.add(m);
    const P = Array.from({ length: N }, () => ({ t: 1, L: 1 })); let next = 0;
    return { mesh: m,
      emit(x, y, z, vx, vy, vz, L, c) { if (ST.thin < 1 && Math.random() > ST.thin) return; Object.assign(P[next], { t: 0, L, x, y, z, vx, vy, vz, c }); next = (next + 1) % N; },
      step(dt) {
        const pa = g.attributes.position, ca = g.attributes.color, dim = 1 - 0.72 * look.U.uNight.value;
        P.forEach((p, i) => { p.t += dt; const k = p.t / p.L; if (k >= 1) { pa.setXYZ(i, 0, -1e4, 0); return; } const e = p.t * (1 - 0.35 * k); pa.setXYZ(i, p.x + p.vx * e, p.z + p.vz * e, -(p.y + p.vy * e)); ca.setXYZW(i, p.c[0] * dim, p.c[1] * dim, p.c[2] * dim, p.c[3] * Math.min(1, k * 8) * (1 - k)); });
        pa.needsUpdate = ca.needsUpdate = true;
      } };
  }
  const FXD = -76, FYD = 50;   // the middle of Fort Amsterdam on its miniature
  const DUTCH = { t: null, up: false };   // New Amsterdam during the English takeover: seconds into the scene
  const ELLIS = { t: null, open: false };   // Ellis Island during its moment
  const FAIR = { t: null, open: false, rays: 0, dark: false };   // the World's Fair during its moment: the ball, the lights on the Trylon, the blown fuse
  const V2C = new THREE.Color(), FCL = ['#f1ebdd', '#e8dcc0', '#c9d6df', '#b8452f', '#2f4a63', '#d9b04a', '#f1ebdd', '#7a5a44', '#a9c0a6', '#40444c'];   // summer clothes, 1939
  // a camera path through a miniature: [seconds, camera x, y, height, looking at x, y, height], in the model's own metres
  function camPath(d, K, upright = 1.2) {
    const p = new THREE.Vector3(), q = new THREE.Vector3();
    // slows down into each stop and never swings past it (a fast swoop used to carry the camera through people and walls)
    const slope = (a, b, c, j) => { const h0 = b[0] - a[0], h1 = c[0] - b[0]; if (h0 <= 0) return (c[j] - b[j]) / h1; if (h1 <= 0) return (b[j] - a[j]) / h0; const s0 = (b[j] - a[j]) / h0, s1 = (c[j] - b[j]) / h1; if (s0 * s1 <= 0) return 0; const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; return (w0 + w1) / (w0 / s0 + w1 / s1); };
    const at = (t, j) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], e = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], u = clamp01((t - b[0]) / h), m0 = slope(a, b, c, j) * h, m1 = slope(b, c, e, j) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[j] + (u3 - u2) * m1; };
    const go = t => { if (!d || !d.root) return null; q.set(at(t, 4), at(t, 6), -at(t, 5)); p.set(at(t, 1), at(t, 3), -at(t, 2)); if (innerHeight > innerWidth * 1.15) p.sub(q).multiplyScalar(upright).add(q); d.root.localToWorld(p); d.root.localToWorld(q); return { p, q }; };
    go.stay = true; return go;   // may linger on the last view
  }
  const labelOn = d => (L, x, y, z) => { if (!d || !d.root) return; V.set(x, z, -y); d.root.localToWorld(V); L.x = V.x; L.y = -V.z; L.h = V.y; };
  // fireworks over a miniature: n bursts at at(i) = [x, y, height] in its own metres, repeating while the scene lasts
  const MOBILE_FX = !!C.MOBILE;
  function skyShow(n, at, d, R) {
    const per = MOBILE_FX ? 70 : 130, N = n * per, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4), r = rng(1939), PAL = [[2, 1.4, .6], [2, .5, .45], [.8, 1.3, 2.2], [2, 2, 1.5], [1.1, 2, .9]], dirs = [];
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 4.2 * Math.min(2, devicePixelRatio || 1), sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts); VIG.objs.push(pts);
    for (let i = 0; i < per; i++) { const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u), k = 0.82 + r() * 0.18; dirs.push([s * Math.cos(a) * k, u * k, s * Math.sin(a) * k]); }
    const o = new THREE.Vector3(), CY = n * 0.5 + 1.5;
    return t => { const tt = t > 0 ? t % CY : -1; for (let b = 0; b < n; b++) { const age = tt - b * 0.5, live = t > 0 && age > 0 && age < 2.3 && d && d.root; if (live) { const [x, y, z] = at(b); o.set(x, z, -y); d.root.localToWorld(o); } const sp = R * (1 - Math.exp(-Math.max(0, age) * 2.4)) * (0.75 + 0.5 * ((b * 0.37) % 1)), c = PAL[b % 5];
      for (let i = 0; i < per; i++) { const j = b * per + i, v = dirs[i]; pos[j * 3] = live ? o.x + v[0] * sp : 0; pos[j * 3 + 1] = live ? o.y + v[1] * sp - 0.009 * age * age : -10; pos[j * 3 + 2] = live ? o.z + v[2] * sp : 0; const a = live ? (1 - age / 2.3) ** 1.3 : 0; col[j * 4] = c[0]; col[j * 4 + 1] = c[1]; col[j * 4 + 2] = c[2]; col[j * 4 + 3] = a; } }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; };
  }
  const RIDE = { s: null };   // the el train on the 110th Street curve during its moment: how far along the track its front is
  const DIO_FX = {
    les: {   // the Second Avenue El: a steam engine and three cars each way (steam ran on the Manhattan els until 1903), four electric cars after
      need: [['loco_dummy', 2], ['car_el', 8]],
      update(d, T, y, I, used) {
        const steam = y < 1903, per = 30, span = 150;
        [[38.5, -1, 0], [42.5, 1, 13]].forEach(([yy, dir, off]) => {
          const head = -span / 2 + ((T + off) % per) / per * span;   // walking-pace el, a train each way every half minute
          runTrain(I, used, dir > 0 ? head : -head, dir, yy, 11.3, steam ? [['loco_dummy', 8.2, '#2f3b2c'], ['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR]] : Array(4).fill(['car_el', 14.2, ELCAR]), -52, 52);
        });
      },
    },
    bridge: {   // cable cars (from September 1883), carriages on the roadways, the Fulton ferry, sailboats on the river
      need: [['car_el', 4], ['carriage', 6], ['ferry', 2], ['sloop', 2]],
      walkY(x, yy) { return Math.abs(x) < 13.5 ? Math.sign(yy) * 4.6 : yy; },   // the promenade splits around the tower's middle pier
      update(d, T, y, I, used) {
        const DH = 36.5, X0 = -92, X1 = 70;
        if (y >= 1883.73) {
          [[6, -1, 0], [-6, 1, 13]].forEach(([yy, dir, off]) => {
            const span = 200, p = ((T + off) % 26) / 26, head = dir > 0 ? X0 - 20 + p * span : X1 + 20 - p * span;
            runTrain(I, used, head, dir, yy, DH + 0.24, [['car_el', 14.2, '#6b4a32'], ['car_el', 14.2, '#6b4a32']], X0, X1);
          });
        }
        const CAR = ['#2d2b28', '#5a2e24', '#2f3e4f'];
        [[10.6, -1], [-10.6, 1]].forEach(([yy, dir], k) => {
          for (let j = 0; j < 3; j++) {
            const span = 176, p = ((T * 3.2 + j * span / 3 + k * 40) % span), x = dir > 0 ? X0 - 7 + p : X1 + 7 - p;
            const kk = edgeK(x, 3.2, X0, X1), i = used.carriage = (used.carriage || 0);
            if (kk <= 0) hideInst(I.carriage, i); else setInst(I.carriage, i, x, DH + 0.08, yy, dir > 0 ? 0 : Math.PI, kk, kk, CAR[(j + k) % 3]);
            used.carriage++;
          }
        });
        // the Fulton ferry: loads at the slip, steams off toward Manhattan, comes back; her sister waits in the next slip
        const P = 80, t = T % P;
        let fx = -3;
        if (t > 14 && t < 40) fx = -3 - 125 * smooth(14, 40, t);
        else if (t >= 40 && t < 52) fx = -200;
        else if (t >= 52) fx = -128 + 125 * smooth(52, 78, t);
        const fk = edgeK(fx, 32, X0, 200);
        if (fk <= 0) hideInst(I.ferry, 0); else setInst(I.ferry, 0, fx, -0.1, -39, 0, fk, fk, '#f1ede2');
        setInst(I.ferry, 1, -3, -0.1, -56, 0, 1, 1, '#f1ede2');
        [[-58, 1, 0, 52], [-30, -1, 20, 64]].forEach(([xx, dir, off, per], i) => {
          const p = ((T + off) % per) / per, yy = dir > 0 ? -80 + p * 155 : 75 - p * 155, k = edgeK(yy, 6.5, -68, 62);
          if (k <= 0) hideInst(I.sloop, i); else setInst(I.sloop, i, xx, -0.05, yy, dir > 0 ? Math.PI / 2 : -Math.PI / 2, k, k, null);
        });
      },
    },
    cityhall: {   // round the City Hall loop: a five-car train stops at the curved platform (until 1945), then just loops through
      need: [['car_el', 5]],
      C: [0, 55], R: 55,
      bend(s, r) { const a = s / r; return [r * Math.sin(a), 55 - r * Math.cos(a), a]; },
      update(d, T, y, I) {
        const R = 55, D2R = Math.PI / 180, open = y < 1946;
        let head = null;
        if (open) { const t = T % 40; head = t < 11 ? -95 + 128 * (1 - (1 - t / 11) ** 2) : t < 23 ? 33 : t < 33 ? 33 + 77 * ((t - 23) / 10) ** 2 : null; }
        else { const t = T % 26; head = t < 16 ? -95 + 205 * t / 16 : null; }
        const col = y < 1946 ? '#6b3a2a' : y < 1985 ? '#56695c' : y < 2001 ? '#a8342a' : '#c4c8cc';
        for (let i = 0; i < 5; i++) {
          if (head == null) { hideInst(I.car_el, i); continue; }
          const ad = head - (i + 0.5) * 13.4 / R / D2R, k = clamp01((70 - Math.abs(ad)) / 6);
          if (k <= 0) { hideInst(I.car_el, i); continue; }
          const a = ad * D2R;
          setInst(I.car_el, i, R * Math.sin(a), -11.0, 55 - R * Math.cos(a), a, 0.9 * k, 0.9 * k, col);
        }
      },
    },
    ellis: {   // Ellis Island: barges and the ferry in the slip, families walking up from the quay, the lines in the great hall. The front opens like a doll's house when you come close
      need: [['eiferry', 2], ['eibarge', 2], ['tug', 2], ['family', 46], ['person', 250]],
      init(d, root) { d.smoke = puffs(root, 80, 0.016); d.cq = 0; d.open = 0; d.fl = root.getObjectByName('fl_leaf'); d.fr = root.getObjectByName('fr_leaf'); d.cp = root.getObjectByName('cp_canopy'); d.mu = root.getObjectByName('mu_museum'); },
      // how busy it was: full until the First World War, busy again after it, nearly empty once the quotas of 1924 took hold
      BUSY: [[1900.96, 0.8], [1907, 1], [1914.6, 1], [1915.2, 0.3], [1919, 0.3], [1920.5, 0.85], [1924.4, 0.75], [1925, 0.14], [1954.8, 0.08]],
      update(d, T, y, I, used, dt = 0.016) {
        const SEA = -2.4, F2 = 6.3, t = ELLIS.t, work = y < 1954.87, museum = y >= 1990.69, busy = work ? keyed(this.BUSY, y) : 0, bob = i => Math.sin(T * 0.8 + i * 1.7) * 0.12;
        // the doll's-house front
        V.copy(controls.target); d.root.worldToLocal(V); const near = camDist() < 0.36 && Math.abs(V.x) < 52 && -V.z > -36 && -V.z < 50;
        const want = t != null ? ELLIS.open : near && (work || museum); d.open = clamp01(d.open + (want ? 1 : -1) * dt / 1.9);
        const e = d.open * d.open * (3 - 2 * d.open), a = e * 1.66;
        for (const [o, px, th] of [[d.fl, -27, -a], [d.fr, 27, a]]) if (o) { o.rotation.y = th; o.position.set(px - px * Math.cos(th), 0, px * Math.sin(th)); }
        for (const o of [d.cp, d.mu]) if (o) o.scale.y = Math.max(0.001, 1 - smooth(0, 0.35, d.open));
        if (!d.rl) d.rl = d.labels.find(L => /^The Registry Room/.test(L.el.textContent)); if (d.rl) { const s = d.open > 0.6; if (d.rl.on !== s) { d.rl.on = s; d.rl.el.textContent = s ? 'The Registry Room, 200 feet long' : 'The Registry Room is behind these arches'; d.rl.h = s ? 19.4 : 14; } }
        // ---- boats
        const FE = I.eiferry, sail = (tt, x1, far = 200) => tt < 16 ? x1 + (far - x1) * (1 - tt / 16) ** 2 : tt < 38 ? x1 : tt < 54 ? x1 + (far - x1) * ((tt - 38) / 16) ** 2 : far;
        let fx = null;
        if (y >= 1904.42 && y < 1954.91) { const x = fx = sail((T + 20) % 66, -76), k = edgeK(x, 25, -150, 142); if (k > 0) setInst(FE, 0, x, SEA + bob(0), -61.5, 0, k, k, '#b5432f'); else { hideInst(FE, 0); fx = null; } }
        else if (y >= 1954.91 && y < 1968.62) setInst(FE, 0, -76, SEA + bob(0) * 0.5, -61.5, 0, 1, 1, '#8a6a58');        // tied up and forgotten
        else if (y >= 1968.62 && y < 2009.85) setInstRoll(FE, 0, -76, SEA - 4.6, -61.5, 0.02, 0.13, 1, '#7a6a5e');        // sunk at her berth in August 1968
        else hideInst(FE, 0);
        if (museum) { const x = sail((T + 5) % 70, 16), k = edgeK(x, 25, -150, 142); if (k > 0) setInst(FE, 1, x, SEA + bob(1), -47, 0, k, k, '#2f6ea5'); else hideInst(FE, 1); } else hideInst(FE, 1);
        let tugAt = null;
        for (let b = 0; b < 2; b++) {
          const on = y < 1924.6 && (busy > 0.5 || b === 0), tt = t != null ? (b ? 28 : Math.min(30, t + 7)) : (T + b * 41 + 9) % 82, x1 = [15, 60][b], x = tt < 62 ? sail(Math.min(tt, 30), x1) : sail(38 + (tt - 62) * 0.85, x1), slide = smooth(200, x1, x), yy = -55 + 11.2 * smooth(0.82, 1, slide), k = edgeK(x, 17, -150, 142);
          if (!on || k <= 0) { hideInst(I.eibarge, b); hideInst(I.tug, b); continue; }
          setInst(I.eibarge, b, x, SEA + bob(b + 2), yy, 0, k, k, ['#7a3b30', '#3b5a4a'][b]); setInst(I.tug, b, x - 4, SEA + bob(b + 4), yy - 8.6, Math.PI, k * 0.9, k * 0.9, null); if (Math.abs(x - x1) > 1 && k > 0.9) tugAt = [x - 4, yy - 8.6];
        }
        // ---- people
        const P = I.person, G = I.family, C6 = ['#4a3f38', '#6b5140', '#2f3440', '#7a6a55', '#58443a', '#3d4a40']; let n = 0, g = 0;
        const man = (x, h, yy, yaw, i, k = 1, c) => { if (n < P.count) setInst(P, n++, x, h, yy, yaw, k, k, c || C6[i % 6]); }, step = i => Math.abs(Math.sin(T * 7 + i)) * 0.05;
        const along = (Q, s) => { for (let i = 1; i < Q.length; i++) { const L = Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (s <= L || i === Q.length - 1) { const u = Math.min(1, s / L); return [Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * u, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * u, Math.atan2(Q[i][1] - Q[i - 1][1], Q[i][0] - Q[i - 1][0])]; } s -= L; } };
        const fam = (x, yy, yaw, i, k = 1) => { if (g < G.count) setInst(G, g++, x, 0.05 + step(i) * 0.6, yy, yaw, k * 1.15, k * 1.15, ['#7a3b30', '#3f5a52', '#6b5a7a', '#8a6a3c', '#4a4f63'][i % 5]); };
        if (work) {
          const A = [[60, -35], [16, -34.2], [0, -29], [0, 0.6]], LA = 89.4, nA = Math.round(24 * busy);
          for (let i = 0; i < nA; i++) { const s = (T * 1.15 + i * LA / nA) % LA, [x, yy, w] = along(A, s); fam(x, yy + Math.sin(i * 5) * 0.8, w, i, clamp01(Math.min(s, LA - s) * 0.7)); }
          const B2 = [[-8, -2], [-34, -31], [-76, -35.5]], LB = 81, nB = Math.max(1, Math.round(9 * busy)); for (let i = 0; i < nB; i++) { const s = (T * 1.2 + i * LB / nB) % LB, [x, yy, w] = along(B2, s); fam(x, yy + Math.sin(i * 3) * 0.7, w, i + 2, clamp01(Math.min(s, LB - s) * 0.7)); }
          for (let i = 0; i < Math.round(12 * busy); i++) fam(6 + i * 4.6 + Math.sin(i * 9) * 1.2, -33 + Math.sin(i * 4) * 1.6, i * 1.9, i + 1);
          // up the stairs, two by two
          const nS = Math.round(18 * busy); for (let i = 0; i < nS; i++) { const u = (T * 0.055 + i / nS) % 1, s = u * 21, yy = 1 + s, h = F2 * clamp01((yy - 5) / 14.5); man((i % 2 ? 1.5 : -1.5) + Math.sin(i * 7) * 0.3, h + step(i), yy, Math.PI / 2, i, clamp01(Math.min(u, 1 - u) * 14)); }
          if (y < 1911.9) { const q = Math.round(12 * busy); for (const s of [-1, 1]) for (let k = 0; k < 8; k++) for (let i = 0; i < q; i++) { const u = (i * 14.4 / q + T * 0.24 + k * 0.53) % 14.4; man(s * (5.8 + u), F2 + step(i * 3 + k) * 0.3, 5.27 + k * 3.35 + Math.sin(i * 11 + k) * 0.35, s > 0 ? 0 : Math.PI, i * 3 + k * 5 + (s > 0 ? 1 : 0), clamp01(Math.min(u, 14.4 - u) * 3)); } }
          else for (const s of [-1, 1]) for (let k = 0; k < 8; k++) for (const xb of [8.6, 15.8]) for (let i = 0; i < 5; i++) { if (Math.sin(i * 12.9 + k * 78 + xb * 3 + s) * 0.5 + 0.5 > busy) continue; man(s * xb - 2.3 + i * 1.15, F2 - 0.34, 5.0 + k * 3.35 - 0.35, -Math.PI / 2, i * 3 + k * 5); }
          for (const s of [-1, 1]) for (let k = 0; k < 8; k++) if (busy > 0.5 || k % 3 === 0) man(s * 22.9, F2 + 0.35, 5.2 + k * 3.35, s > 0 ? Math.PI : 0, k, 1, '#24324c');
          for (let i = 0; i < Math.round(20 * busy); i++) { const s = i % 2 ? 1 : -1; man(s * (7 + (i * 3.7) % 17) + Math.sin(T * 0.3 + i) * 0.6, 0.06, 3 + (i * 5.3) % 28, i * 2.2, i); }
        } else if (museum) {
          const A = [[16, -36], [2, -31], [0, -24], [0, 1]], LA = 46.5; for (let i = 0; i < 26; i++) { const u = i % 2 ? 1 : -1, s0 = (T * 1.2 + i * 3.7) % LA, s = u > 0 ? s0 : LA - s0, [x, yy, w] = along(A, s); man(x + Math.sin(i * 5) * 1.6, 0.05 + step(i), yy, w + (u > 0 ? 0 : Math.PI), i, clamp01(Math.min(s, LA - s)), CLOTHES[i % CLOTHES.length]); }
          for (let i = 0; i < 44; i++) { const a1 = Math.sin(i * 91.7) * 0.5 + 0.5, b1 = Math.sin(i * 47.3) * 0.5 + 0.5; man((i % 2 ? 1 : -1) * (5 + a1 * 14) + Math.sin(T * 0.15 + i) * 1.5, F2, 4 + b1 * 28 + Math.cos(T * 0.12 + i * 2) * 1.2, i * 1.7 + Math.sin(T * 0.2 + i), i, 1, CLOTHES[(i * 3) % CLOTHES.length]); }
          for (let i = 0; i < 22; i++) man(66 + (i * 7.3) % 28, 0.05, 26 + (i * 5.1) % 24, i * 2.1, i, 1, CLOTHES[(i * 5) % CLOTHES.length]);
        }
        for (; n < P.count; n++) hideInst(P, n); for (; g < G.count; g++) hideInst(G, g);
        // ---- smoke
        if (work) { d.cq += dt * 8; while (d.cq >= 1) { d.cq--; const r = Math.random(); if (r < 0.55) d.smoke.emit(-80, 42, 34.6, 2.6, 0.6, 2.2, 6, [0.42, 0.41, 0.40, 0.42]); else if (r < 0.8 && fx != null && y < 1954.9) d.smoke.emit(fx, -61.5, 17.6, 1.4, 0.4, 1.9, 4, [0.45, 0.44, 0.43, 0.4]); else if (tugAt) d.smoke.emit(tugAt[0], tugAt[1], 9, 1.4, 0.4, 1.8, 4, [0.35, 0.34, 0.34, 0.45]); } }
        d.smoke.step(dt);
      },
    },
    fair: {   // the 1939 World's Fair: it goes up from an ash dump in 1938 and comes down in 1940–41. Come close and the Perisphere slides open, and the roof rolls off Futurama
      need: [['car_sub', 12], ['auto', 58], ['fairtram', 4], ['person', 210], ['s1wheel', 8], ['fchair', 22], ['chute', 11]],
      CUT: (() => { const T = (r, a, b, h, c = 1940.86, e = 1941.15, lo = -3) => [r, [[a, lo], [b, h], [c, h], [e, lo]]]; return {
        try: T([-64, -40, 12, 36], 1938.0, 1938.75, 196, 1940.9, 1941.25), hel: T([-54, 54, -54, 54], 1938.6, 1938.95, 24, 1940.86, 1941.0), col: T([-14, 14, -14, 14], 1938.0, 1938.15, 20, 1941.15, 1941.25), ps_: T([-28, 28, -28, 28], 1938.15, 1938.8, 66, 1940.88, 1941.2), pd_: T([-28, 28, -28, 28], 1938.15, 1938.8, 66, 1940.88, 1941.2),
        dem: T([-20, 20, -20, 20], 1938.85, 1938.95, 66, 1940.83, 1940.88), br1: T([-20, 20, -20, 20], 1938.85, 1938.95, 66, 1940.83, 1940.88), br2: T([-20, 20, -20, 20], 1938.85, 1938.95, 66, 1940.83, 1940.88),
        mal: T([60, 146, -16, 16], 1938.6, 1939.1, 28, 1940.9, 1941.1), pav: T([-84, 146, -45, 98], 1938.0, 1938.9, 48, 1940.88, 1941.3), nat: T([150, 232, -58, 61], 1938.2, 1939.1, 48, 1940.88, 1941.25), su_: T([153, 203, 77, 98], 1938.4, 1939.2, 78, 1939.9, 1940.12), ac_: T([153, 203, 77, 98], 1940.2, 1940.35, 16, 1940.86, 1940.95), par: T([90, 118, -80, -52], 1938.8, 1939.2, 86, 1940.84, 1941.05),
        gm: T([-202, -128, -38, 58], 1938.0, 1938.8, 26, 1940.9, 1941.3), gl_: T([-202, -128, -38, 58], 1938.7, 1938.85, 26, 1940.84, 1940.9), fut: T([-198, -132, -33, 54], 1938.8, 1939.0, 26, 1940.83, 1940.88), s1: T([-90, -42, -72, -60], 1939.05, 1939.15, 12, 1940.83, 1940.86), rai: T([-92, -50, -45, -25], 1938.3, 1938.9, 26, 1940.9, 1941.2), ind: T([-206, 236, -98, -68], 1937.8, 1939.0, 22, 1941.04, 1941.35), gre: T([-206, 236, -78, 105], 1938.3, 1939.1, 14, 1945, 1946) }; })(),
      HEL: q => { const a = (152 + 288 * q) * Math.PI / 180, r = 36.5 + 15.5 * q ** 0.8; return [r * Math.cos(a), r * Math.sin(a), 16.05 * (1 - q) ** 1.05 + 0.1, a]; },
      init(d, root) {
        makeCuts(d, root, this.CUT); d.dust = puffs(root, 90, 0.02); d.steam = puffs(root, 50, 0.012); d.open = d.lid = 0; d.sq = 0;
        const by = n => root.getObjectByName(n); d.door = by('pd_door'); d.gl = by('gl_lid'); d.r1 = by('br1_ring'); d.r2 = by('br2_ring');
        d.ball = []; for (const n of ['ps_shell', 'pd_door']) by(n)?.traverse(m => { if (m.isMesh && /d_fw/.test(m.material.name || m.userData.matName || '') || (m.isMesh && m.material.color && m.material.color.r > 0.8)) d.ball.push(m.material); });
        d.door?.traverse(m => { if (m.isMesh) m.userData.cs = true; });
        // fountains: plumes of paper-white water that take colour at night. [x, y, foot, height, swing, group]
        const J = d.jets = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; J.push([19 * Math.cos(a), 19 * Math.sin(a), 0.5, 7.4, 0.8, 0]); } for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * 6.2832; J.push([31 * Math.cos(a), 31 * Math.sin(a), 0.5, 3.6, 0.6, 0]); }
        for (const [x0, x1, z] of [[76, 90, 0.8], [100, 112, 0.65], [114, 127, 0.5]]) for (let i = 0; i < 4; i++) J.push([x0 + (x1 - x0) * (i + 0.5) / 4, 0, z, 4.6, 0.9, 1]);
        J.push([180, 0, 0.45, 25, 5, 2]); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; J.push([180 + 8 * Math.cos(a), 10 * Math.sin(a), 0.45, 13, 4, 3]); } for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; J.push([180 + 20 * Math.cos(a), 29 * Math.sin(a), 0.45, 6.5, 2.4, 4]); }
        const g = new THREE.LatheGeometry([[0.05, 0], [0.12, 0.3], [0.2, 0.62], [0.3, 0.84], [0.24, 0.96], [0.0, 1.0]].map(p => new THREE.Vector2(...p)), 9);
        d.jm = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false }), J.length); d.jm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(J.length * 3).fill(1), 3); d.jm.frustumCulled = false; d.jm.renderOrder = 3; root.add(d.jm);
        // ten bands of light that climb the Trylon on opening night
        d.rays = []; for (let i = 0; i < 10; i++) { const pos = [], z0 = 9 + i * 17.4, z1 = z0 + 13, P = z => [-90, 30, 150].map(a => { const r = 11.2 * (1 - z / 186) * 1.05 + 0.25; return [-52 + r * Math.cos(a * Math.PI / 180), 24 + r * Math.sin(a * Math.PI / 180), z]; }), A = P(z0), B = P(z1); for (let j = 0; j < 3; j++) { const q = (j + 1) % 3; for (const v of [A[j], A[q], B[q], A[j], B[q], B[j]]) pos.push(v[0], v[2], -v[1]); } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 1.15, 2.1), side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); m.visible = false; root.add(m); d.rays.push(m); }
      },
      update(d, T, y, I, used, dt = 0.016) {
        stepCuts(d, y, dt);
        const night = look.U.uNight.value, dark = FAIR.dark ? 0 : 1, open = y >= 1939.32 && y < 1939.84 || y >= 1940.36 && y < 1940.83, busy = open ? 1 : 0;
        V.copy(controls.target); d.root.worldToLocal(V); const D = camDist(), r0 = Math.hypot(V.x, V.z), ready = y >= 1938.95 && y < 1940.83;
        const w1 = FAIR.t != null ? FAIR.open : ready && D < 0.4 && r0 < 62, w2 = FAIR.t != null ? false : ready && D < 0.46 && Math.hypot(V.x + 165, V.z + 10) < 72;
        d.open = clamp01(d.open + (w1 ? 1 : -1) * dt / 2.2); d.lid = clamp01(d.lid + (w2 ? 1 : -1) * dt / 1.8); const e = d.open * d.open * (3 - 2 * d.open), l = d.lid * d.lid * (3 - 2 * d.lid);
        if (d.door) d.door.rotation.y = e * 112 * Math.PI / 180; if (d.gl) { const s = Math.max(0.02, 1 - l * 0.98); d.gl.scale.x = s; d.gl.position.x = -202 * (1 - s); }
        if (d.r1) d.r1.rotation.y = T * 0.05; if (d.r2) d.r2.rotation.y = -T * 0.05;
        { const h = (T * 0.035) % 1, k = night * dark * (0.34 + 0.08 * Math.sin(T * 0.7)); COL.setHSL(h, 0.55, 0.5); for (const m of d.ball) { m.emissive.copy(COL); m.emissiveIntensity = k; } }
        d.rays.forEach((m, i) => { m.visible = i < FAIR.rays && !FAIR.dark; });
        // ---- fountains
        d.jm.visible = y >= 1939.3 && y < 1940.83 && !FAIR.dark;
        if (d.jm.visible) { d.jets.forEach(([x, yy, z, h, sw, gr], i) => {
          const show = gr >= 2 ? 0.55 + 0.45 * Math.sin(T * (gr === 4 ? 0.9 : 0.6) + (gr === 4 ? i * 0.48 : gr * 1.4)) : 1, hh = Math.max(0.6, (h + sw * Math.sin(T * 1.7 + i * 1.3)) * (1 + 0.25 * night * (gr >= 2)) * show), w = gr === 2 ? 5.5 : gr === 3 ? 3.4 : gr === 0 ? 4.2 : 2.6;
          Q.identity(); M4.compose(V.set(x, z, -yy), Q, S3.set(w, hh, w)); d.jm.setMatrixAt(i, M4);
          COL.setRGB(0.93, 0.98, 1).multiplyScalar(1 - 0.35 * night); if (night > 0.1) { const c = V2C.setHSL((T * 0.05 + gr * 0.17 + (gr === 4 ? i * 0.02 : 0)) % 1, 0.85, 0.55); COL.lerp(c.multiplyScalar(1.9), night * 0.85); } d.jm.setColorAt(i, COL); });
          d.jm.instanceMatrix.needsUpdate = true; d.jm.instanceColor.needsUpdate = true; }
        // ---- the World's Fair Railroad: the city's own subway cars, on a line that lasted two summers
        if (open) for (const [off, yy] of [[0, -90.6], [39, -85.4]]) { const tt = (T + off) % 78, far = 330, head = tt < 15 ? 226 - (226 + far) * (1 - tt / 15) ** 2 + 0 : tt < 36 ? 226 : tt < 51 ? 226 - (226 + far) * ((tt - 36) / 15) ** 2 : null; if (head != null) runTrain(I, used, head, 1, yy, 6.2, Array(6).fill(['car_sub', 16.4, '#3f5b4e']), -206, 236); }
        // ---- cars on the parkway, and on the superhighways of Futurama
        const A = I.auto, CC = ['#2a2a2c', '#7a2622', '#d9b04a', '#2f4a63', '#5a6a58', '#8a7a66']; let n = 0;
        for (let i = 0; i < 12; i++) { const L = i % 4, dir = L < 2 ? 1 : -1, u = (T * (9 + L) + i * 41) % 200, yy = dir > 0 ? -86 + u : 112 - u, k = edgeK(yy, 2.5, -82, 106); if (k <= 0) hideInst(A, n++); else setInst(A, n++, [-103, -107.4, -115, -119.4][L], 0.08, yy, dir > 0 ? Math.PI / 2 : -Math.PI / 2, k, k, CC[(i * 5) % 6]); }
        if (d.lid > 0.02) for (let i = 0; i < 44; i++) { const dir = i % 2 ? 1 : -1, ln = (i >> 1) % 4, u = (T * (2.2 + ln * 0.9) + i * 17.3) % 65, x = dir > 0 ? -197.5 + u : -132.5 - u; setInst(A, n++, x, 1.8, (dir > 0 ? 8.2 : 4.0) - 1.28 + ln * 0.85, dir > 0 ? 0 : Math.PI, 0.3, 0.3, ['#f4f1e8', '#e09a54', '#7fa9c9', '#c0392b', '#f4f1e8'][i % 5]); }
        for (; n < A.count; n++) hideInst(A, n);
        for (let i = 0; i < I.fchair.count; i++) { const u = (T * 0.55 + i * 3) % 66; if (d.lid > 0.02) setInst(I.fchair, i, -132 - u, 7.42, 54.3, Math.PI, 1.25 * clamp01(Math.min(u, 66 - u) * 1.2), null, '#4f7ba8'); else hideInst(I.fchair, i); }
        // ---- the S1's driving wheels, and its steam
        const s1 = y >= 1939.32 && y < 1940.83; [11.4, 9.0, 6.4, 4.0].forEach((x, i) => [-1, 1].forEach((s, j) => { const q = i * 2 + j; if (s1) setInstQ(I.s1wheel, q, -66 + x, 1.1 + 1.07, -66 + s * 1.72, 0, -(open ? T * 11 : 0) - i * 0.4, 1, null); else hideInst(I.s1wheel, q); }));
        if (open) { d.sq += dt * 9; while (d.sq >= 1) { d.sq--; Math.random() < 0.6 ? d.steam.emit(-51.5, -66, 5.9, -2.4, 0.4, 2.6, 2.6, [0.95, 0.95, 0.95, 0.5]) : d.steam.emit(-55 - Math.random() * 6, -68.2, 1.6, -0.8, -1.2, 0.5, 1.4, [0.95, 0.95, 0.95, 0.4]); } } d.steam.step(dt);
        // ---- parachutes: slowly up, then let go
        for (let i = 0; i < 11; i++) { if (!open) { hideInst(I.chute, i); continue; } const a = (i + 0.5) / 11 * 6.2832, c = (T + i * 7.7) % 34, h = c < 17 ? 1 + 60 * c / 17 : c < 19 ? 61 : c < 27 ? 61 - 60 * ((c - 19) / 8) ** 0.92 : 1; setInst(I.chute, i, 104 + 13 * Math.cos(a), h, -66 + 13 * Math.sin(a), a, 0.62, c < 19 ? 0.62 : 0.72, ['#c0392b', '#2f6ea5', '#d9a441', '#3f7a4f'][i % 4]); }
        for (let i = 0; i < 4; i++) { const dir = i % 2 ? 1 : -1, u = (T * 3.1 + i * 78) % 300, x = dir > 0 ? -88 + u : 206 - u, k = open ? edgeK(x, 7, -94, 208) : 0; if (k <= 0) hideInst(I.fairtram, i); else setInst(I.fairtram, i, x, 0.06, [-47.8, -53.6, 64.4, 69.8][i], dir > 0 ? 0 : Math.PI, k, k, null); }
        // ---- people: down the Helicline, round the balconies, round the pool, on the station's platform
        const P = I.person; let m = 0; const man = (x, h, yy, yaw, i, k = 1) => { if (m < P.count) setInst(P, m++, x, h, yy, yaw, k, k, FCL[i % FCL.length]); };
        if (busy) {
          for (let i = 0; i < 58; i++) { const q = (T * 0.0052 + i / 58) % 1, [x, yy, z, a] = this.HEL(q), o = Math.sin(i * 7) * 1.7; man(x + o * Math.cos(a), z + Math.abs(Math.sin(T * 7 + i)) * 0.05, yy + o * Math.sin(a), a + Math.PI / 2, i, clamp01(Math.min(q, 1 - q) * 40)); }
          if (d.open > 0.02) for (let i = 0; i < 64; i++) { const up = i % 2, a = i / 64 * 6.2832 + (up ? -1 : 1) * T * 0.05, r = (up ? 20.5 : 22.5) + (i % 3) * 0.5; man(r * Math.cos(a), 31.6 + (up ? 6.0 : 0.4), r * Math.sin(a), a + Math.PI, i); }
          for (let i = 0; i < 66; i++) { const a = i * 2.39996 + (i % 5 ? T * 0.012 * (i % 2 ? 1 : -1) : 0), r = i % 3 ? 53 + (i * 3.7) % 7 : 38.4 + (i % 2); const y0 = r * Math.sin(a); if (r < 45 && a % 6.2832 > 5.8) continue; man(r * Math.cos(a), 0.1, y0, a + (i % 2 ? 1.57 : -1.57), i); }
        }
        for (; m < P.count; m++) hideInst(P, m);
        for (let i = used.car_sub || 0; i < I.car_sub.count; i++) hideInst(I.car_sub, i);
      },
    },
    dutch: {   // New Amsterdam: ships at anchor, the windmill turning, canoes, cows, chimney smoke, and in 1664 four English warships
      need: [['galleon', 6], ['sloop', 2], ['millsail', 1], ['canoe', 3], ['cow', 11], ['person', 64]],
      year: y => DUTCH.t == null ? y : DUTCH.t < 19.5 ? 1664.68 : 1664.7,
      CHIM: [[-14, 13], [-2, 13], [11, 13], [22, 22], [22, 50], [58, 47], [58, 25], [74, 13], [92, 12], [108, 12], [4, 46], [84, 47], [110, 46], [-6, 74], [90, 74], [-89.5, 49]],
      init(d, root) { d.smoke = puffs(root, 90, 0.0135); d.cq = 0; d.f1 = root.getObjectByName('f1_dutch'); d.f2 = root.getObjectByName('f2_english'); if (d.f1) d.f1y = d.f1.position.y; if (d.f2) d.f2y = d.f2.position.y; },
      update(d, T, y, I, used, dt = 0.016) {
        const SEA = -2.0, rock = i => Math.sin(T * 0.9 + i * 2.1) * 0.035, bob = i => Math.sin(T * 0.7 + i * 1.7) * 0.16, NL = '#d9782f', EN = '#a8302c', t = DUTCH.t; let n = 0;
        // ships: two Dutch merchantmen at anchor; the English squadron sails in and stays a while
        const ship = (x, yy, yaw, s, c) => { if (n < I.galleon.count) { setInstRoll(I.galleon, n, x, SEA + bob(n), yy, yaw, rock(n), s, c); n++; } };
        ship(24, -44, 0.12, 0.86, y < 1664.69 ? NL : EN); ship(74, -36, -0.1, 0.72, y < 1664.69 ? NL : EN);
        if (t != null || (y >= 1664.66 && y < 1665.2)) [[-98, -30, 0.1, 0], [-54, -43, 0.02, 1.1], [-24, -24, 0.12, 2.0], [-118, -50, 0.06, 3.0]].forEach(([x, yy, a, lag]) => { const k = t == null ? 1 : 1 - (1 - clamp01((t - lag * 0.6) / 8)) ** 2.4, xx = -150 + (x + 150) * k, e = clamp01((xx + 158) / 22); if (e > 0.02) ship(xx, yy, a, 0.86 * e, EN); });
        for (; n < I.galleon.count; n++) hideInst(I.galleon, n);
        [[-1, 0, 0.9], [1, 0.45, 0.8]].forEach(([dir, off, s], i) => { const u = (T / 95 + off) % 1, x = dir > 0 ? -150 + u * 320 : 170 - u * 320, k = edgeK(x, 7, -138, 166); if (k <= 0 || (t != null && i === 1)) hideInst(I.sloop, i); else setInstRoll(I.sloop, i, x, SEA, i ? -56 : -20, dir > 0 ? 0 : Math.PI, rock(i + 5), k * s, null); });
        // canoes along the shore
        for (let i = 0; i < 3; i++) { const u = (T / 70 + i * 0.31) % 1, x = -134 + u * 150, yy = -21 - 5 * Math.sin(u * 5 + i) - i * 3, k = edgeK(x, 4, -138, 18); if (k <= 0) hideInst(I.canoe, i); else setInst(I.canoe, i, x, SEA - 0.05 + bob(i) * 0.3, yy, 0.12 * Math.cos(u * 5 + i), k * 1.1, k * 1.1, null); }
        // the mill turns until it wears out about 1662–64
        if (y < 1663.6) setInstRoll(I.millsail, 0, -103.0, 12.9, 88.1, -52 * Math.PI / 180, T * 0.75, 1, null); else if (y < 1664.7) setInstRoll(I.millsail, 0, -103.0, 12.9, 88.1, -52 * Math.PI / 180, 0.62, 1, null); else hideInst(I.millsail, 0);
        // cows on the common by the fort and beyond the wall
        for (let i = 0; i < 11; i++) { const a = Math.sin(i * 73.1) * 0.5 + 0.5, b = Math.sin(i * 31.7) * 0.5 + 0.5, w = Math.sin(T * 0.07 + i * 2) * 2.4, far = i > 7; setInst(I.cow, i, (far ? 150 + a * 12 : -116 + a * 12) + w, 0, far ? -4 + b * 100 : 6 + b * 72, i * 1.3 + Math.sin(T * 0.05 + i) * 0.6, 1.1, 1.1, ['#8a5a3c', '#e8dfcf', '#4a3a30', '#a8744a'][i % 4]); }
        // people along the canal and in the market; the lanes in stories.js fill the other streets
        const P = I.person; let m = 0; const man = (x, h, yy, yaw, i, c, s = 1) => { if (m < P.count) setInst(P, m++, x, h, yy, yaw, s, s, c || ['#2c2a2a', '#5a3a2c', '#7a6a4a', '#3a4a5a', '#8a3a2c', '#d8cdb4'][i % 6]); };
        for (let i = 0; i < 18; i++) { const dir = i % 2 ? 1 : -1, u = (T * (0.8 + (i % 4) * 0.15) + i * 9.3) % 88, yy = dir > 0 ? u : 88 - u; man((i % 3 ? 47.6 : 32.2) + (i % 4) * 0.5, 0.03 + Math.abs(Math.sin(T * 7 + i)) * 0.05, yy, dir > 0 ? Math.PI / 2 : -Math.PI / 2, i); }
        for (let i = 0; i < 16; i++) { const a = Math.sin(i * 57.3) * 0.5 + 0.5, b = Math.sin(i * 19.9) * 0.5 + 0.5; man(-41 + a * 13, 0.03, 16 + b * 66 + Math.sin(T * 0.3 + i) * 0.7, i * 2.1, i + 2); }
        if (t != null) {   // soldiers on the wall and townspeople on the shore; then the garrison marches out and away
          const go = clamp01((t - 21.5) / 10);
          for (let i = 0; i < 12; i++) { if (go <= 0) man(FXD - 26 + i * 4.6, 5.7, FYD - 26.5, -Math.PI / 2, i, '#8a5a2c'); else { const p = go * 62 - i * 1.7; if (p > 0) man(-44 + Math.min(p, 14) * 0.9, 0.05 + Math.abs(Math.sin(T * 7 + i)) * 0.05, 50 - Math.max(0, p - 4) * 0.94, -Math.PI / 2, i, '#8a5a2c'); } }
          man(FXD - 26, 5.7, FYD - 35, -Math.PI / 2, 0, '#1c1a1c', 1.35);
          for (let i = 0; i < 14; i++) man(-14 + i * 3.1 + Math.sin(i * 7) * 0.8, 0.05, -5.4 + Math.sin(i * 3) * 0.9, -Math.PI / 2, i + 1);
        }
        for (; m < P.count; m++) hideInst(P, m);
        // flags on the great staff: one comes down, the other goes up
        if (d.f1 && d.f2) { const k = t == null ? null : clamp01((t - 16) / 3.4), k2 = t == null ? null : clamp01((t - 19.6) / 3.2); d.f1.position.y = d.f1y - (k == null ? 0 : 13.5 * k); d.f2.position.y = d.f2y - (k2 == null ? 0 : 13.5 * (1 - k2)); }
        // smoke from the chimneys, leaning with the wind
        d.cq += dt * 9; while (d.cq >= 1) { d.cq--; const [x, yy] = this.CHIM[Math.floor(Math.random() * this.CHIM.length)]; d.smoke.emit(x + (Math.random() - 0.5) * 1.5, yy + (Math.random() - 0.5) * 1.5, x === -89.5 ? 13 : 9.5, 1.4, 0.5, 1.5 + Math.random() * 0.6, 5, [0.86, 0.85, 0.83, 0.4]); }
        d.smoke.step(dt);
      },
    },
    curve: {   // the Ninth Avenue El swinging from Columbus to Eighth Avenue, 63 feet up: steam until 1903, then electric, with expresses on top from 1917
      need: [['loco_dummy', 2], ['car_el', 15], ['horsecar', 2], ['carriage', 5], ['streetcar', 2], ['flivver', 6]],
      R: 34, X: 122, Z: 19.2, Y0: -62, Y1: 92,
      CUT: { el_: [[-124, 124, -40, 40], [[1879.62, 0], [1879.7, 27], [1940.6, 27], [1940.92, 0]]], s_s: [[-46, 46, -12, 12], [[1903.1, 0], [1903.4, 34], [1940.5, 34], [1940.8, 0]]], x3_: [[-124, 124, -30, 30], [[1916.7, 18], [1917.02, 27], [1940.5, 27], [1940.7, 18]]] },
      get L() { return (-this.R - this.Y0) + Math.PI * this.R + 2 * (this.X - this.R) + (this.Y1 - this.R); },
      at(s) {   // the same path as el_path() in blender/build_models.py: [x, y, heading]
        const { R, X, Y0 } = this, L1 = -R - Y0, La = Math.PI / 2 * R, L2 = 2 * (X - R);
        if (s < L1) return [-X, Y0 + s, Math.PI / 2]; s -= L1;
        if (s < La) { const a = s / R; return [-X + R - R * Math.cos(a), -R + R * Math.sin(a), Math.PI / 2 - a]; } s -= La;
        if (s < L2) return [-X + R + s, 0, 0]; s -= L2;
        if (s < La) { const a = s / R; return [X - R + R * Math.sin(a), R - R * Math.cos(a), a]; } s -= La;
        return [X, R + s, Math.PI / 2];
      },
      init(d, root) { makeCuts(d, root, this.CUT); d.dust = puffs(root, 90, 0.02); d.steam = puffs(root, 70, 0.0125); d.sq = 0; },
      train(I, used, head, dir, off, z, cars) {   // head: metres along the path (uptown when dir = 1)
        const L = this.L, T = L; let o = 0, first = null;
        for (const [nm, len, col] of cars) {
          const c = dir > 0 ? head - o - len / 2 : T - head + o + len / 2; o += len;
          const i = used[nm] = used[nm] || 0; used[nm] = i + 1;
          const k = clamp01(Math.min(c - len / 2, L - c - len / 2) / 6 + 1); if (k <= 0) { hideInst(I[nm], i); continue; }
          const w = len * 0.32, a = this.at(Math.max(0, Math.min(L, c - w))), b = this.at(Math.max(0, Math.min(L, c + w))), h = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const x = (a[0] + b[0]) / 2 - Math.sin(h) * off, y = (a[1] + b[1]) / 2 + Math.cos(h) * off;
          setInst(I[nm], i, x, z, y, dir > 0 ? h : h + Math.PI, k, k, col); if (!first) first = [x, y, h, k];
        }
        return first;
      },
      update(d, T, y, I, used, dt = 0.016) {
        stepCuts(d, y, dt);
        const L = this.L, steam = y < 1903.47, stops = y >= 1903.42, on = y >= 1879.712 && y < 1940.445;
        const set = steam ? [['loco_dummy', 8.4, '#2f3b2c'], ...Array(3).fill(['car_el', 14.0, '#7a3a2c'])] : Array(4).fill(['car_el', 14.0, y < 1912 ? '#7a3a2c' : '#4d3a2c']);
        const TL = set.reduce((q, c) => q + c[1], 0);
        if (on) [[1, -2.15, 0], [-1, 2.15, 21]].forEach(([dir, off, sh]) => {
          const per = stops ? 44 : 38, t = (T + sh) % per, mid = L / 2 + TL / 2; let head;
          if (stops) head = t < 13 ? mid - mid * (1 - t / 13) ** 1.8 : t < 19 ? mid : t < 33 ? mid + (L + TL + 10 - mid) * ((t - 19) / 14) ** 1.8 : null; else head = t < 32 ? t / 32 * (L + TL + 10) : null;
          if (dir > 0 && RIDE.s != null) head = RIDE.s;
          if (head == null) return;
          const f = this.train(I, used, head, dir, off, this.Z, set);
          if (steam && f && f[3] > 0.5) { d.sq += dt * 7; while (d.sq >= 1) { d.sq--; const c = Math.cos(f[2]) * dir, s = Math.sin(f[2]) * dir; d.steam.emit(f[0] + c * 2.6, f[1] + s * 2.6, this.Z + 4.1, 0.8 - c * 1.5, 0.6 - s * 1.5, 2.6, 3.0, [0.95, 0.95, 0.94, 0.62]); } }
        });
        d.steam.step(dt);
        if (y >= 1917.04 && on) { const p = 30, t = T % p, dir = Math.floor(T / p) % 2 ? 1 : -1, XL = 5 * 14; if (t < 17) this.train(I, used, t / 17 * (L + XL + 10), dir, 0, this.Z + 6.2, Array(5).fill(['car_el', 14.0, '#5b2f28'])); }
        // the street far below
        const lane = (nm, yy, dir, sp, off, len, col, xa = -108, xb = 170) => { const u = (T * sp + off) % (xb - xa + 12) - 6, x = dir > 0 ? xa + u : xb - u, k = edgeK(x, len / 2, xa, xb), i = used[nm] = used[nm] || 0; used[nm] = i + 1; if (k <= 0) hideInst(I[nm], i); else setInst(I[nm], i, x, 0.06, yy, dir > 0 ? 0 : Math.PI, k, k, col); };
        if (y < 1899) { lane('horsecar', 3.2, 1, 3, 0, 9, '#b5432f'); lane('horsecar', -3.2, -1, 3, 120, 9, '#d8a13a'); } else if (y < 1936) { lane('streetcar', -3.2, 1, 5, 0, 11, '#8f2f27'); lane('streetcar', 3.2, -1, 5, 130, 11, '#2f5140'); }
        if (y < 1912) for (let i = 0; i < 5; i++) lane('carriage', [6.6, -6.6, 7.4, -7.2, 6.9][i], i % 2 ? 1 : -1, 2.4 + i * 0.3, i * 61, 6, ['#2d2b28', '#5a2e24', '#2f3e4f'][i % 3]);
        else for (let i = 0; i < 6; i++) lane('flivver', [6.6, -6.6, 8.2, -8.2, 6.9, -7][i], i % 2 ? 1 : -1, 6 + i * 0.6, i * 47, 4, ['#d9a520', '#2a2a2c', '#7a2622', '#2f4a63', '#d9a520', '#2a2a2c'][i]);
        for (const nm of ['loco_dummy', 'car_el', 'horsecar', 'carriage', 'streetcar', 'flivver']) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i);
      },
    },
    penn: {   // trains 45 feet down, crowds on the stairs, and a cutting height that raises each part in 1908–1910 and takes it down in 1963–1966
      need: [['dd1', 2], ['gg1', 2], ['coach', 10], ['mp54', 10], ['person', 116], ['streetcar', 4], ['flivver', 8], ['auto', 8], ['crane', 2], ['penn_eagle', 1]],
      // name: [x0, x1, y0, y1], then [year, height] keys in metres
      CUT: {
        a1_: [[119, 124, -10, 66], [[1910.0, 14], [1910.15, 27], [1963.83, 27], [1964.0, 14]]],
        a2_: [[-76, 18, -16, 48], [[1909.7, -6], [1910.1, 40], [1964.0, 40], [1964.5, 4]]],
        a3_: [[-18, 18, -16, 49], [[1909.3, 20], [1909.9, 48], [1964.25, 48], [1964.85, 20]]],
        a4_: [[-18, 18, -16, 49], [[1908.5, -6], [1909.5, 47], [1964.6, 47], [1965.25, -6]]],
        a5_: [[-76, -18, -16, 48], [[1908.0, -6], [1908.8, 22], [1964.75, 22], [1965.45, -6]]],
        a6_: [[-120, -76, -16, 66], [[1908.5, -6], [1909.4, 24], [1965.0, 24], [1965.75, -6]]],
        a7_: [[18, 116, -16, 66], [[1908.5, -6], [1909.45, 25], [1965.2, 25], [1966.05, -6]]],
        a8_: [[116, 124, -16, 66], [[1908.5, -6], [1909.55, 25], [1965.95, 25], [1966.45, -6]]],
      },
      year: y => PENN.y ?? y,
      init(d, root) {
        makeCuts(d, root, this.CUT);
        // sunbeams from the thermal windows: soft slanting shafts, strongest at golden hour
        const pos = [], col = [], idx = [];
        for (const ym of [0, 32]) for (const [xo, w] of [[-9.6, 4.6], [0, 4.4], [9.6, 4.6]]) {
          const P = []; for (const [dy, z] of [[-w, 22], [-w, 22 + 15 * Math.sqrt(Math.max(0, 1 - ((Math.abs(xo) + w * 0.9) / 14.4) ** 2)) * 0.96], [w, 22 + 15 * Math.sqrt(Math.max(0, 1 - ((Math.abs(xo) + w * 0.4) / 14.4) ** 2)) * 0.96], [w, 22]]) P.push([ym + xo + dy, z]);
          for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], v = pos.length / 3; for (const [q, e] of [[a, 0], [b, 0], [b, 1], [a, 1]]) { const L = e ? Math.min((q[1] + 5.4) / 1.05, 31.5) : 0; pos.push(-16.2 + L, q[1] - L * 1.05, -(q[0] + L * 0.16)); col.push(1, 0.9, 0.7, e ? 0.02 : 0.5); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
        }
        const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); bg.setIndex(idx);
        d.beams = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); d.beams.renderOrder = 4; root.add(d.beams);
        // the crane's cable, and dust
        d.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 5), new THREE.MeshBasicMaterial({ color: 0x2c2f31 })); d.cable.visible = false; root.add(d.cable);
        d.dust = puffs(root, 110, 0.021);
      },
      update(d, T, y, I, used, dt = 0.016) {
        const X0 = -142, X1 = 142;
        stepCuts(d, y, dt);
        const up = y >= 1910.2 && y < 1964.2;
        { const n = look.U.uNight.value, gold = Math.max(0, 1 - Math.abs(look.L.h - 1) * 1.4); d.beams.visible = up && n < 0.6; d.beams.material.opacity = (0.16 + 0.34 * gold) * (1 - n) * (1 - 0.9 * look.L.rain) * (1 - 0.5 * look.L.snow); }
        // ---- trains: the Pennsylvania's on the two near tracks, the Long Island's behind them
        const open = y >= 1910.69;
        if (open) {
          const run = (yy, dir, off, per, stop, L, consist) => {
            const t = (T + off) % per, far = 150 + L + stop, head = t < 11 ? stop - far * (1 - t / 11) ** 2 : t < 23 ? stop : t < 35 ? stop + (150 + L - stop) * ((t - 23) / 12) ** 2 : null;
            if (head != null) runTrain(I, used, dir > 0 ? head : -head, dir, yy, -13.7, consist, X0, X1);
          };
          const loco = y < 1935 ? ['dd1', 19.8, '#2b3531'] : ['gg1', 24.6, '#23392f'], TUS = '#7a2f28';
          if (y >= 1910.9) { run(-9.4, 1, 0, 47, 62, 118, [loco, ...Array(4).fill(['coach', 24.1, TUS])]); run(-5.2, -1, 24, 47, 66, 118, [loco, ...Array(4).fill(['coach', 24.1, y > 1930 ? '#4a5a4a' : TUS])]); }
          run(5.4, 1, 31, 41, 52, 98, Array(5).fill(['mp54', 19.6, '#74382b'])); run(9.6, -1, 12, 41, 52, 98, Array(5).fill(['mp54', 19.6, '#74382b']));
        }
        // ---- Seventh and Eighth Avenues
        const lane = (nm, xx, dir, sp, off, len, col) => { const span = 100, u = ((T * sp + off) % span) - 6, yy = dir > 0 ? -17 + u : 70 - u, k = edgeK(yy, len / 2, -17, 70), i = used[nm] = used[nm] || 0; if (k <= 0) hideInst(I[nm], i); else setInst(I[nm], i, xx, 0.05, yy, dir > 0 ? Math.PI / 2 : -Math.PI / 2, k, k, col); used[nm] = i + 1; };
        if (y < 1936) { lane('streetcar', 133.2, 1, 5, 0, 11, '#8f2f27'); lane('streetcar', 137.4, -1, 5, 40, 11, '#2f5140'); lane('streetcar', -133.6, 1, 5, 20, 11, '#8a6a2a'); lane('streetcar', -137.8, -1, 5, 66, 11, '#8f2f27'); }
        const car = y < 1942 ? 'flivver' : 'auto', CC = car === 'auto' ? ['#e0b02c', '#3d5a73', '#8c3a32', '#e0b02c', '#d9d4c6', '#44503f'] : ['#2a2a2c', '#7a2622', '#d9a520', '#2f4a63', '#2a2a2c', '#d9a520'];
        for (let j = 0; j < 6; j++) lane(car, [130.6, 140.2, -130.6, -140.4, 135.3, -135.6][j], j % 2 ? -1 : 1, 6.5 + j * 0.7, j * 31, 4, CC[j]);
        // ---- people on the move: down the stairs to the platform, down the grand stairway, along the avenues
        const Pm = I.person; let n = 0; const man = (x, h, yy, yaw, i, k = 1, c) => { if (n < Pm.count) setInst(Pm, n++, x, h + Math.abs(Math.sin(T * 7 + i)) * 0.05, yy, yaw, k, k, c || CLOTHES[i % CLOTHES.length]); };
        if (open && y < 1964.9) {
          [[-66, -54, -14.8, 1], [-28, -40, -14.8, -1], [-60, -48, 0.1, 1]].forEach(([xa, xb, yy, dir], s) => { for (let i = 0; i < 7; i++) {
            const down = i % 3 !== 0, u = ((T * 0.045 + i / 7 + s * 0.21) % 1), v = down ? u : 1 - u, L = 34, p = v * L, st = 12;   // concourse, then the steps, then the platform
            const x = p < 8 ? xa - dir * (8 - p) : p < 8 + st ? xa + dir * (p - 8) : xb + dir * (p - 8 - st), h = p < 8 ? -5.5 : p < 8 + st ? -5.5 - 7 * (p - 8) / st : -12.5;
            man(x, h, yy + (i % 2 ? 0.6 : -0.6), (dir > 0) === down ? 0 : Math.PI, i + s * 7, clamp01(Math.min(u, 1 - u) * 12)); } });
          if (y < 1963.83) for (let i = 0; i < 12; i++) { const down = i % 4 !== 0, u = (T * 0.04 + i / 12) % 1, v = down ? u : 1 - u, p = v * 46, x = 34 - p, h = p < 3.4 ? 0.02 : p < 15 ? 0.02 - 5.5 * (p - 3.4) / 11.6 : -5.48; man(x, h, -4 + (i * 2.3) % 8.6, down ? Math.PI : 0, i + 3, clamp01(Math.min(u, 1 - u) * 12)); }
        }
        for (let i = 0; i < 16; i++) { const e = i < 11, dir = i % 2 ? 1 : -1, u = (T * (0.9 + (i % 5) * 0.12) + i * 13.7) % 86, yy = dir > 0 ? -16 + u : 69 - u; man((e ? 125.6 : -124.4) + (i % 3) * 0.6, 0.17, yy, dir > 0 ? Math.PI / 2 : -Math.PI / 2, i + 5); }
        if (PENN.crowd) for (let i = 0; i < 58; i++) {   // opening day: sightseers fill the hall and the pavement
          const a = Math.sin(i * 91.7) * 0.5 + 0.5, b = Math.sin(i * 47.3) * 0.5 + 0.5, sway = Math.sin(T * 0.5 + i) * 0.4;
          if (i < 40) man(-13 + a * 26 + sway, -5.48, -15 + b * 34, i * 1.3, i); else man(124 + a * 3.6, 0.17, -14 + b * 40 + sway, Math.PI + (a - 0.5), i);
        }
        if (PENN.eagle != null) for (let i = 0; i < 16; i++) { const a = Math.sin(i * 17.1) * 0.5 + 0.5; man(126.4 + a * 1.2, 0.17, -15.5 + i * 0.85 - (i > 7 ? 0 : 0), Math.PI, i, 1, '#17171a'); }   // picketers in black, watching
        for (; n < Pm.count; n++) hideInst(Pm, n);
        // ---- cranes, and the first eagle coming down
        const dem = y >= 1963.81 && y < 1966.56;
        if (dem) {
          const k1 = PENN.eagle != null ? 0 : smooth(1963.9, 1964.2, y), sw = Math.sin(T * 0.24) * 0.55 * k1, cx = 139.2 + (60 - 139.2) * smooth(1964.9, 1965.6, y) * (y < 1965.0 ? 0 : 1), ch = y >= 1965.05 ? -4.8 : 0.03, x1 = y >= 1965.05 ? 20 : 139.2;
          setInst(I.crane, 0, x1, ch, 6.6, Math.PI + sw, 0.86, 0.86, '#d8a32a'); setInst(I.crane, 1, y >= 1965.05 ? -60 : -137, y >= 1965.05 ? -4.8 : 0.03, 30, (y >= 1965.05 ? 0.6 : 0) + Math.sin(T * 0.2 + 2) * 0.7, 0.86, 0.86, '#b5432f');
          const e = PENN.eagle; d.cable.visible = e != null && e < 1;
          if (d.cable.visible) { const z = 19.6 - 18.6 * smooth(0.12, 1, e) + (e > 0.02 ? 0.6 * smooth(0.02, 0.12, e) * (1 - smooth(0.12, 0.2, e)) : 0), tip = 0.03 + 34 * 0.86, xx = 139.2 - 21 * 0.86 + 3.4 * smooth(0.05, 0.3, e); setInst(I.penn_eagle, 0, xx, z, 6.6, Math.sin(T * 0.7) * 0.5, 2.1, 2.1, null); d.cable.position.set(xx, (tip + z + 8.8) / 2, -6.6); d.cable.scale.y = Math.max(0.1, tip - z - 8.8); } else hideInst(I.penn_eagle, 0);
        } else { hideInst(I.crane, 0); hideInst(I.crane, 1); hideInst(I.penn_eagle, 0); d.cable.visible = false; }
        for (const nm of ['dd1', 'gg1', 'coach', 'mp54', 'streetcar', 'flivver', 'auto']) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i);
      },
    },
    tsquare: {   // the subway under 42nd Street, streetcars and taxis above, the New Year's ball, and the zipper
      need: [['car_sub', 8], ['streetcar', 6], ['flivver', 16], ['carriage', 6], ['nyball', 1]],
      T: [[-9, 15], [8.7, 15], [-2.92, 59], [-9, 59]],
      init(d, root) {   // the moving headlines wrap the tower as one long strip of light
        const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 32; const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
        const P = this.T.map(([x, y]) => [x + (x > -5 ? 1.05 : -1.05), y + (y > 30 ? 1.05 : -1.05)]), pos = [], uv = [], idx = []; let L = 0;
        for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = pos.length / 3; for (const [q, u] of [[a, L], [b, L + l]]) for (const z of [14.75, 17.25]) { pos.push(q[0], z, -q[1]); uv.push(u / 160, z > 16 ? 1 : 0); } idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); L += l; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); root.add(m); d.zip = { cv, tex, m, y: -1 };
      },
      headlines(d, y) {
        const c = d.zip.cv, x = c.getContext('2d'); x.fillStyle = '#17110a'; x.fillRect(0, 0, c.width, c.height);
        const ev = (typeof EVENTS !== 'undefined' ? EVENTS : []).filter(e => e[0] <= y && e[0] > y - 9).slice(-5).map(e => e[3].toUpperCase()); let txt = `${y}  *  ` + (ev.length ? ev : ['TIMES SQUARE']).join('  *  ') + '  *  ';
        x.font = '800 25px "Inter Tight", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillStyle = '#ffc766'; if ('letterSpacing' in x) x.letterSpacing = '2px';
        let px = 0; while (px < c.width) { x.fillText(txt, px, 17); px += Math.max(60, x.measureText(txt).width); }
        x.fillStyle = 'rgba(15,10,5,.62)'; for (let i = 0; i < c.width; i += 3) x.fillRect(i, 0, 1, 32); for (let j = 0; j < 32; j += 3) x.fillRect(0, j, c.width, 1);   // little bulbs
        d.zip.tex.needsUpdate = true;
      },
      update(d, T, y, I, used) {
        const X0 = -62, X1 = 62, iy = Math.floor(y);
        if (d.zip) { d.zip.m.visible = y >= 1928.85; if (d.zip.m.visible) { if (d.zip.y !== iy) { d.zip.y = iy; this.headlines(d, iy); } d.zip.tex.offset.x = (T * 0.045) % 1; d.zip.m.material.color.setScalar(0.9 + 1.9 * look.U.uNight.value); } }
        // two subway tracks: a train pulls in, waits with its doors open, pulls out
        const col = y < 1948 ? '#6e2b22' : '#4a5c50';
        [[2.4, -1, 0], [6.0, 1, 17]].forEach(([yy, dir, off]) => {
          const t = (T + off) % 34, S = 33, far = 135, head = t < 9 ? S - (S + far) * (1 - t / 9) ** 2 : t < 18 ? S : t < 28 ? S + far * ((t - 18) / 10) ** 2 : 999;
          runTrain(I, used, dir > 0 ? head : -head, dir, yy, -8.14, Array(4).fill(['car_sub', 16.2, col]), X0, X1);
        });
        const sc = (on, f) => { if (on) f(); };
        sc(y < 1946.9, () => [[4.2, -1, 0, '#8f2f27'], [8.0, 1, 11, '#2f5140']].forEach(([yy, dir, off, c]) => { const p = ((T + off) % 26) / 26, head = dir > 0 ? X0 - 12 + p * 150 : X1 + 12 - p * 150; runTrain(I, used, head, dir, yy, 0.05, [['streetcar', 11, c]], X0, X1); }));
        sc(y < 1936.3, () => [[-24.6, -1, 4, '#8a6a2a'], [-20.4, 1, 17, '#8f2f27']].forEach(([xx, dir, off, c]) => { const p = ((T + off) % 30) / 30, y0 = dir > 0 ? 2 + p * 126 : 122 - p * 126; runTrainY(I, used, y0, dir, xx, 0.05, [['streetcar', 11, c]], 11, 111); }));
        // Broadway slants through the square: carriages at first, then taxis
        const TX = ['#d9a520', '#2a2a2c', '#d9a520', '#7a2622', '#2f4a63'], n = y < 1909 ? 5 : y < 1920 ? 9 : 15; let ci = 0, fi = 0;
        for (let j = 0; j < 15; j++) {
          const dir = j % 2 ? 1 : -1, lane = (dir > 0 ? 3.1 : -3.1) + (j % 4 > 1 ? 2.5 * dir : 0), v = 5.2 + (j % 3) * 0.9, u = ((T * v + j * 97 / n * 1.7) % 104), yy = dir > 0 ? 10 + u : 114 - u, xx = 22 - 0.264 * (yy - 15) + lane, h = Math.atan2(dir, -0.264 * dir), k = edgeK(yy, 2, 10, 111);
          const horse = y < 1912 && j % 3 !== 0; if (j >= n || k <= 0) continue;
          if (horse) { if (ci < 6) setInst(I.carriage, ci++, xx, 0.05, yy, h, k, k, ['#2d2b28', '#5a2e24', '#2f3e4f'][j % 3]); } else if (fi < 16) setInst(I.flivver, fi++, xx, 0.05, yy, h, k * 1.12, k * 1.12, TX[j % 5]);
        }
        for (; ci < 6; ci++) hideInst(I.carriage, ci); for (; fi < 16; fi++) hideInst(I.flivver, fi);
        for (const nm of ['streetcar', 'car_sub']) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i);
        // the ball waits at the top of the flagpole each New Year's Eve; during the 1907 moment it comes down
        if (y >= 1907.97) { const z = BALL.p != null ? 129.2 - 15.6 * BALL.p : y % 1 > 0.99 ? 129.2 : 113.6; setInst(I.nyball, 0, -1.4, z, 24, T * 0.25, 2.1, 2.1, '#ffffff'); } else hideInst(I.nyball, 0);
      },
    },
    coney: {   // trolleys on Surf Avenue, trains at the Culver Depot, Shoot-the-Chutes boats, a sailboat offshore
      need: [['trolley', 4], ['car_el', 9], ['chuteboat', 2], ['sloop', 1], ['wwrim', 1], ['wwcar', 24], ['cycar', 3]],
      update(d, T, y, I, used) {
        const X0 = -86, X1 = 86;
        [[2.5, 1, 0, '#b5432f'], [2.5, 1, 15, '#2f5a3a'], [-2.5, -1, 7, '#2f5a3a'], [-2.5, -1, 22, '#b5432f']].forEach(([yy, dir, off, col]) => {
          const span = 200, p = ((T + off) % 30) / 30, head = dir > 0 ? X0 - 14 + p * span : X1 + 14 - p * span;
          runTrain(I, used, head, dir, yy, 0.12, [['trolley', 11, col]], X0, X1);
        });
        // the depot: trains waiting on two tracks, one arriving and leaving on a third (until the trains moved to Stillwell Avenue in 1920)
        if (y < 1920.4) {
          runTrainY(I, used, 20, -1, 54, 0.22, [['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR]], -100, 60);
          runTrainY(I, used, 20, -1, 68, 0.22, [['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR]], -100, 60);
          const t = T % 44, head = t < 12 ? 20 + 60 * (1 - smooth(0, 12, t)) : t < 30 ? 20 : 20 + 60 * smooth(30, 42, t);
          runTrainY(I, used, head, -1, 61, 0.22, [['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR], ['car_el', 14.2, ELCAR]], -100, 60);
        } else for (let i = 0; i < 9; i++) hideInst(I.car_el, i);
        // the Wonder Wheel (1920): eight cars ride the rim; sixteen slide out toward it at the top and bottom of the turn
        if (y >= 1920.41) {
          const [WX, WY, HZ] = [-66, -40, 24], a = T * 2 * Math.PI / 50;
          setInstQ(I.wwrim, 0, WX, HZ, WY, 0, a, 1, null);
          for (let k = 0; k < 24; k++) {
            const fixed = k % 3 === 0, th = a + (fixed ? k / 3 * Math.PI / 4 : (k + 0.5) * Math.PI / 12), rr = fixed ? 19.5 : 13.2 + 5.8 * Math.abs(Math.sin(th));
            setInst(I.wwcar, k, WX + rr * Math.cos(th), HZ + rr * Math.sin(th), WY, 0, 1, 1, fixed ? '#f1ece0' : k % 2 ? '#c8423a' : '#3d63a6');
          }
        } else { hideInst(I.wwrim, 0); for (let k = 0; k < 24; k++) hideInst(I.wwcar, k); }
        // the Cyclone (1927): wait at the station, clank up the lift, then let gravity do the rest
        if (y >= 1927.48) {
          const c = d.cy || (d.cy = { s: 2, wait: 3, last: T }), dt = Math.min(0.1, Math.max(0, T - c.last)); c.last = T;
          if (c.wait > 0) { c.wait -= dt; } else {
            const z = CY.at(c.s).z, v = c.s < 8 ? 2.2 : c.s < 30 ? 2.6 : Math.max(3, 0.92 * Math.sqrt(2.6 * 2.6 + 2 * 9.8 * Math.max(0, 24 - z)));
            c.s += v * dt * 0.6;
            if (c.s >= CY.P + 2) { c.s = 2; c.wait = 4; }
          }
          for (let k = 0; k < 3; k++) {
            const sk = c.s - k * 3.7, p = CY.at(sk), q = CY.at(sk + 0.6), b = CY.at(sk - 0.6);
            setInstQ(I.cycar, k, p.x, p.z + 0.3, p.y, Math.atan2(p.hy, p.hx), Math.atan2(q.z - b.z, 1.2), 1, '#c23b2e');
          }
        } else for (let k = 0; k < 3; k++) hideInst(I.cycar, k);
        // Shoot-the-Chutes: Luna Park's always; Dreamland's while Dreamland stands
        const chute = (i, x, ytop, ybot, dir, ztop, off, on) => {
          const t = (T + off) % 12;
          if (!on || t > 8.6) { hideInst(I.chuteboat, i); return; }
          const pitch = Math.atan2(ztop - 0.35, Math.abs(ytop - ybot)), yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          if (t < 2.2) { const k = smooth(0, 0.6, t); setInstQ(I.chuteboat, i, x, ztop + 0.4, ytop, yaw, -pitch, k, '#d9a441'); }
          else if (t < 4.2) { const u = ((t - 2.2) / 2.0) ** 2; setInstQ(I.chuteboat, i, x, ztop + 0.4 + (0.35 - ztop) * u, ytop + (ybot - ytop) * u, yaw, -pitch, 1, '#d9a441'); }
          else { const u = t - 4.2, run = 7 * (1 - Math.exp(-u * 1.2)), hop = Math.abs(Math.sin(u * 5)) * Math.exp(-u * 1.6) * 0.9;
            setInstQ(I.chuteboat, i, x, 0.1 + hop, ybot + dir * run, yaw, 0, clamp01((8.6 - t) / 0.6), '#d9a441'); }
        };
        chute(0, -56, 56, 36, -1, 16.4, 0, true);
        chute(1, 25, -56, -38, 1, 15.4, 5, y >= 1904.37 && y < 1911.4);
        const p = (T % 90) / 90, sx = X0 - 8 + p * 190, sk = edgeK(sx, 6.5, X0, X1);
        if (sk <= 0) hideInst(I.sloop, 0); else setInst(I.sloop, 0, sx, -0.1, -88, 0, sk, sk, null);
      },
    },
  };
  function dressDio(root) {
    root.traverse(m => {
      if (!m.isMesh) return;
      const n = m.material.name || '';
      m.material = dioMat(n, m.material.color); m.castShadow = n !== 'd_sky' && !/cable|suspender|bulb/.test(n + m.name) || n === 'd_cable' && /cables/.test(m.parent ? m.parent.name : ''); m.receiveShadow = true;
    });
    return root;
  }
  function buildDiorama(d) {
    d.loading = true;
    const r = rng(d.id.length * 7919); d.walkers = [];
    for (const [yy, n, mode, h = 0.16, xa = -50, xb = 50, y0 = -1e9, y1 = 1e9] of d.lanes || [])
      for (let i = 0; i < n; i++) { const still = /still/.test(mode); d.walkers.push({ y: yy, sp: still ? 0 : (r() > 0.5 ? 1 : -1) * (0.9 + r() * 0.6), ph: r() * 100, still, arc: /arc/.test(mode), h, xa, xb, y0, y1, face: r() * 6.283 }); }
    const fx = DIO_FX[d.fx || d.id] || { need: [], update() {} };
    Promise.all([load(d.model), merged('person'), bare(), ...fx.need.map(([n]) => merged(n))]).then(([root, pg, pb, ...gs]) => {
      if (d.skin) { pg = skinned(pg, d.skin); pb = skinned(pb, d.skin); gs = gs.map(g => skinned(g, d.skin)); }
      d.hats = fx.need.map((q, i) => q[0] === 'person' && (q[3] || q[4]) ? [q[3] || 'person', skinned(gs[i], q[2] || 0.02), skinned(pb, q[2] || 0.06), !!q[4]] : null).filter(Boolean);
      gs = gs.map((g, i) => fx.need[i][2] ? skinned(g, fx.need[i][2]) : g);   // a group of its own: [model, count, skin code, its name here]
      d.hat = [pg, pb];
      root = dressDio(root.clone(true));
      const box = new THREE.Box3().setFromObject(root), k = d.k / 1000;
      const sx = (box.max.x - box.min.x) * k, sz = (box.max.z - box.min.z) * k, ox = (box.max.x + box.min.x) / 2, oz = (box.max.z + box.min.z) / 2;
      d.off = [ox, -oz];   // the stand's centre in the model's own metres (X, Y)
      const g = new THREE.Group(), [cx, cy] = d.xy;
      g.position.set(cx, Math.max(0, HG(cx, cy)) * ST.exag / 1000, -cy); g.rotation.y = d.rot * Math.PI / 180;
      if (d.seat) {   // on uneven ground: sit it on the highest spot under it, and fill in below
        let hi = -1e9, lo = 1e9; const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
        for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) { const u = ox * k + (i / 12 - 0.5) * sx, v = -oz * k + (j / 8 - 0.5) * sz, h = Math.max(0, HG(cx + u * c - v * s, cy + u * s + v * c)) * ST.exag / 1000; hi = Math.max(hi, h); lo = Math.min(lo, h); }
        const y = Math.max(g.position.y, hi - d.base * 0.8), drop = y - lo + 0.004; g.position.y = y;
        const m = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.998, drop, sz * 0.998), look.patch(new THREE.MeshStandardMaterial({ color: 0x7a5a42, roughness: 1 }), { flood: 0.2 })); m.position.set(ox * k, -drop / 2 + 0.0002, oz * k); m.castShadow = m.receiveShadow = true; g.add(m);
      }
      const side = sheetTex.clone(); side.repeat.set(1, d.base / 0.06); side.needsUpdate = true;
      const sideM = look.patch(new THREE.MeshStandardMaterial({ map: side, roughness: 1 }), { flood: 0.2 }), topM = look.patch(new THREE.MeshStandardMaterial({ color: 0xefe9dd, roughness: 1 }), { flood: 0.2 });
      if (d.stand !== false) {
        const ped = new THREE.Mesh(new THREE.BoxGeometry(sx * 1.02, d.base, sz * 1.02), [sideM, sideM, topM, topM, sideM, sideM]);
        ped.position.set(ox * k, d.base / 2, oz * k); ped.castShadow = ped.receiveShadow = true; g.add(ped);
      }
      root.scale.setScalar(k); root.position.y = d.base; g.add(root);
      const pm = new THREE.InstancedMesh(pg, dioTint, Math.max(1, d.walkers.length)); pm.castShadow = true; pm.visible = d.walkers.length > 0; pm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(pm.count * 3), 3); pm.frustumCulled = false; root.add(pm);
      fx.need.forEach(([n, cnt, , as], i) => {
        const m = new THREE.InstancedMesh(gs[i], dioTint, cnt); m.userData.crowd = /^(person|woman|soldier|soldierf|hessian|child)$/.test(n); m.castShadow = true; m.frustumCulled = false;
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cnt * 3).fill(1), 3);
        for (let j = 0; j < cnt; j++) hideInst(m, j);
        root.add(m); d.I[as || n] = m;
      });
      if (fx.init) try { fx.init(d, root); } catch (e) { console.warn('diorama extras', e); }
      d.fx = fx; d.people = pm; d.root = root; d.g = g; d.half = [sx / 2, sz / 2];
      d.parts = root.children.filter(o => o.name);
      const c = Math.cos(g.rotation.y), s2 = Math.sin(g.rotation.y);
      d.c = [cx + (d.off[0] * c - d.off[1] * s2) * k, cy + (d.off[0] * s2 + d.off[1] * c) * k];
      g.scale.y = 0.0001; g.visible = false; scene.add(g);
      d.labels = (d.tags || []).map(([text, x, y, h, y0 = -1e9, y1 = 1e9]) => { const el = document.createElement('div'); el.className = 'vlabel dio'; el.textContent = text; C.pinsEl.appendChild(el); return { el, x, y, h, y0, y1 }; });
    }).catch(e => { console.warn('diorama', d.id, e); setTimeout(() => { d.loading = null; }, 4000); });   // and may try again later
  }
  const QV = new THREE.Vector3();
  function updateDioramas(now, dt) {
    const y = ST.year, dist = camDist(), tx = controls.target.x, ty = -controls.target.z;
    let mask = null, best = null, bestD = 1e9;   // only the nearest one rises
    if (ST.layers.landmarks && !ST.flat && dist < 6.5) for (const d of DIORAMAS) {
      const dd = Math.hypot(tx - d.c[0], ty - d.c[1]);
      if (y >= d.years[0] && y < d.years[1] && dd < Math.max(1.8, dist * 0.9) && dd < bestD) { best = d; bestD = dd; }
    }
    if (VIG.m && VIG.m.dio) { const q = DIORAMAS.find(d => d.id === VIG.m.dio); if (q && y >= q.years[0] && y < q.years[1]) best = q; }   // a scene always gets its own miniature
    for (const d of DIORAMAS) {
      const [cx, cy] = d.c;
      d.want = d === best;
      if (d.want && !d.loading) buildDiorama(d);
      if (!d.g) continue;
      d.rise = Math.max(0, Math.min(1, d.rise + (d.want ? dt / 0.9 : -dt / 0.5)));
      const vis = d.rise > 0.001; d.g.visible = vis;
      for (const L of d.labels) L.el.style.display = 'none';
      if (!vis) continue;
      const t = d.rise, back = d.want ? 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) : t * t;   // springs up, sinks quietly
      d.g.scale.y = Math.max(0.0001, back);
      const bk = (d.back || 0) / 2, fr = (d.front || 0) / 2 - bk, ra = d.rot * Math.PI / 180;   // clear a little more ground on the open side, so nothing stands in front
      const wd = d.wide || [0, 0], we = (wd[0] - wd[1]) / 2, wh = (wd[0] + wd[1]) / 2;
      mask = { cx: cx + Math.sin(ra) * fr - Math.cos(ra) * we, cy: cy - Math.cos(ra) * fr - Math.sin(ra) * we, rot: ra, hx: d.half[0] * (d.clear || 1.04) + wh, hy: d.half[1] * (d.clear || 1.04) + fr + 2 * bk };
      const ye = d.fx.year ? d.fx.year(y) : y;   // a moment can run a miniature's own clock ahead
      for (const o of d.parts) { const ph = (d.phases || []).find(p => o.name.startsWith(p[0])); if (ph) o.visible = (ye >= ph[1] && ye < ph[2]) || (ph[3] != null && ye >= ph[3]); }
      { const g = d.hat[ye >= 1962 ? 1 : 0]; if (d.people.geometry !== g) d.people.geometry = g; if (d.I.person && d.I.person.geometry !== g && !d.hats.length) d.I.person.geometry = g; for (const [nm, hat, hair, always] of d.hats) { const q = always || ye >= 1962 ? hair : hat; if (d.I[nm].geometry !== q) d.I[nm].geometry = q; } }
      // people: walking along their lanes (wrapping at the lane's ends), or standing still
      const T = (CLOCK.stopAt ?? now) / 1000;   // one scene stops every clock
      d.walkers.forEach((w, i) => {
        if (ye < w.y0 || ye >= w.y1) { hideInst(d.people, i); return; }
        const L = (w.xb - w.xa) / 2, mid = (w.xa + w.xb) / 2;
        const x = mid + (w.still ? ((w.ph * 97) % (2 * L)) - L : ((((w.ph * 37 + T * w.sp) % (2 * L)) + 2 * L) % (2 * L)) - L);
        const bob = w.still ? 0 : Math.abs(Math.sin(T * 7 + i)) * 0.05;
        let yy = w.y + Math.sin(i * 1.7) * 0.6; if (d.fx.walkY) yy = d.fx.walkY(x, yy); const wh = w.h + (d.fx.walkH ? d.fx.walkH(x, yy) : 0);
        if (w.arc && d.fx.bend) { const [bx, by, a] = d.fx.bend(x, yy); setInst(d.people, i, bx, w.h + bob, by, w.still ? w.face : a + (w.sp < 0 ? Math.PI : 0), 1, 1, CLOTHES[i % CLOTHES.length]); return; }
        setInst(d.people, i, x, wh + bob, yy, w.still ? w.face : w.sp < 0 ? Math.PI : 0, 1, 1, CLOTHES[i % CLOTHES.length]);
      });
      flush(d.people);
      const used = {};
      d.fx.update(d, T, ye, d.I, used, dt);
      for (const m of Object.values(d.I)) flush(m);
      // labels on the model: only when close, and never on top of each other
      const taken = []; let title = true;   // from further off, only the miniature's own name
      for (const L of d.labels) {
        if (t < 0.95 || ye < L.y0 || ye >= L.y1 || dist > (d.labelDist || 2.6) || (VIG.m && VIG.m.noTags)) continue;
        if (!title && dist > (d.labelDist || 2.6) * 0.68) continue; title = false;
        QV.set(L.x, L.h, -L.y); d.root.localToWorld(QV); QV.project(camera);
        if (QV.z > 1) continue;
        { const px = (QV.x * 0.5 + 0.5) * innerWidth, py = (-QV.y * 0.5 + 0.5) * innerHeight, hw = L.el.textContent.length * 3.3 + 10; if (taken.some(b => Math.abs(b[0] - px) < b[2] + hw && Math.abs(b[1] - py) < 22)) continue; taken.push([px, py, hw]); }
        L.el.style.display = ''; L.el.style.transform = `translate(${(QV.x * 0.5 + 0.5) * innerWidth}px,${(-QV.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`;
      }
    }
    MASK = mask; C.setBuildingMask(mask);
    { const du = !!(best && best.id === 'dutch' && best.rise > 0.02); if (du || DUTCH.up) C.setWallVisible(!du); DUTCH.up = du; }   // the map's own wall steps aside for the miniature's
  }

  // ---------------- vignette helpers ----------------
  const VIG = { m: null, t: 0, objs: [], labels: [], upd: null, cam: null, card: null, hold: 0, paused: false, manual: false, ended: true };
  function vlabel(text, cls = '') {
    const el = document.createElement('div'); el.className = 'vlabel ' + cls; el.textContent = text; C.pinsEl.appendChild(el);
    const L = { el, x: 0, y: 0, h: 0, show: false, edge: cls === 'end' }; VIG.labels.push(L); return L;
  }
  function placeLabels() {
    for (const L of VIG.labels) {
      if (!L.show) { L.el.style.display = 'none'; continue; }
      PV.set(L.x, L.h, -L.y).project(camera);
      if (PV.z > 1) { L.el.style.display = 'none'; continue; }
      let px = (PV.x * 0.5 + 0.5) * innerWidth, py = (-PV.y * 0.5 + 0.5) * innerHeight; L.el.style.display = '';
      if (L.edge && px > -innerWidth * 0.2 && px < innerWidth * 1.2) { const w = L.el.offsetWidth / 2 + 8; px = Math.max(w, Math.min(innerWidth - w, px)); py = Math.max(96, py); }   // the names of places stay on the screen
      L.el.style.transform = `translate(${px}px,${py}px) translate(-50%,-100%)`;
    }
  }
  async function crowd(name, n) { const g = await merged(name); const m = instanced(g, n); m.castShadow = true; VIG.objs.push(m); return m; }
  function vmesh(geo, mat) { const m = new THREE.Mesh(geo, mat); scene.add(m); VIG.objs.push(m); return m; }
  const ground = (x, y) => Math.max(0, gy(x, y));
  // a sheet of colour draped over the terrain on a four-cornered patch (corners: u0v0, u0v1, u1v1, u1v0, in km),
  // revealed by a wipe along u: everything past uRev is cut away, with a darker band at the moving edge
  function drape(c, nu, nv, color, edge, lift = 0.0025) {
    const pos = [], au = [], av = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv;
      const x = (1 - u) * ((1 - v) * c[0][0] + v * c[1][0]) + u * ((1 - v) * c[3][0] + v * c[2][0]);
      const y = (1 - u) * ((1 - v) * c[0][1] + v * c[1][1]) + u * ((1 - v) * c[3][1] + v * c[2][1]);
      pos.push(x, ground(x, y) + lift, -y); au.push(u); av.push(v);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aV', new THREE.Float32BufferAttribute(av, 1));
    g.setIndex(idx); g.computeVertexNormals();
    const U = { uRev: { value: -1 }, uHole: { value: new THREE.Vector4(2, 2, 2, 2) }, uEdge: { value: new THREE.Color(edge) } };
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute float aU; attribute float aV; varying float vU; varying float vV;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = aU; vV = aV;');
      sh.fragmentShader = 'uniform float uRev; uniform vec4 uHole; uniform vec3 uEdge; varying float vU; varying float vV;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
        '#include <dithering_fragment>\nif (vU > uRev || (vU > uHole.x && vU < uHole.y && vV > uHole.z && vV < uHole.w)) discard;\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uEdge, smoothstep(uRev - 0.03, uRev, vU) * 0.85);');
    };
    const m = vmesh(g, mat); m.receiveShadow = true; m.frustumCulled = false;
    const at = (u, v) => [(1 - u) * ((1 - v) * c[0][0] + v * c[1][0]) + u * ((1 - v) * c[3][0] + v * c[2][0]), (1 - u) * ((1 - v) * c[0][1] + v * c[1][1]) + u * ((1 - v) * c[3][1] + v * c[2][1])];
    const uvOf = (x, y) => {   // corners make a parallelogram, so this is exact
      const e1 = [c[3][0] - c[0][0], c[3][1] - c[0][1]], e2 = [c[1][0] - c[0][0], c[1][1] - c[0][1]], px = x - c[0][0], py = y - c[0][1], det = e1[0] * e2[1] - e1[1] * e2[0];
      return [(px * e2[1] - py * e2[0]) / det, (e1[0] * py - e1[1] * px) / det];
    };
    return { m, U, at, uvOf };
  }
  // a rectangle lined up with the Manhattan grid: `along` the avenues and `across` them (km); u runs along `wipe`
  function gridRect(lon, lat, along, across, wipeAcross) {
    const [cx, cy] = ll(lon, lat), a = 29 * Math.PI / 180, A = [Math.sin(a), Math.cos(a)], X = [Math.cos(a), -Math.sin(a)];
    const p = (sa, sx) => [cx + A[0] * sa * along / 2 + X[0] * sx * across / 2, cy + A[1] * sa * along / 2 + X[1] * sx * across / 2];
    return wipeAcross ? [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)] : [p(-1, -1), p(-1, 1), p(1, 1), p(1, -1)];
  }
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
  const SQB = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([1, 1, 1, 1 - g.attributes.position.getY(i)], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; })();
  const VIGNETTES = {
    async wall(m, vs) {
      const pl = C.WD.places.find(p => p.id === 'wall'), P = makePath(pl.line.slice().reverse());
      const plank = new THREE.BoxGeometry(1, 1, 1); plank.translate(0, 0.5, 0);
      const pm = new THREE.InstancedMesh(plank, paper('trunk'), 200); pm.count = 0; pm.frustumCulled = false; scene.add(pm); VIG.objs.push(pm); pm.castShadow = true;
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
      const posts = new THREE.InstancedMesh(postG, paper('stone'), 400); posts.count = 0; posts.frustumCulled = false; scene.add(posts); VIG.objs.push(posts);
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
        const ph = Math.max(0, t - 0.5) % 21, back = ph > 10.5, a = P.at(P.len * (back ? 1 - smooth(10.5, 21, ph) : smooth(0, 10.5, ph)));   // up the Bowery and back, for as long as the card is up
        setInst(car, 0, a.x, ground(a.x, a.y), a.y, a.h + (back ? Math.PI : 0), 0.001 * vs, null, '#c9a34a'); car.count = 1; flush(car);
        walkers(ppl, spots, t, vs, { colors: CLOTHES, still: true });
      };
    },
    async seneca(m, vs) {
      const [cx, cy] = ll(-73.9697, 40.7843), ax = 29 * Math.PI / 180 + Math.PI / 2;
      const r = rng(1825), spots = [];
      for (let i = 0; i < 14; i++) { const u = (r() - 0.5) * 0.55, v = (r() - 0.5) * 0.16; spots.push([cx + Math.cos(ax) * u - Math.sin(ax) * v, cy + Math.sin(ax) * u + Math.cos(ax) * v, r()]); }
      const houses = await crowd('house', 12), church = await crowd('church', 2), ppl = await crowd('person', 18), workers = await crowd('person', 20);
      ppl.geometry = skinned(ppl.geometry, 0.04);
      const HC = ['#efe6d2', '#d9c8a8', '#e8dcc4', '#cbb89a', '#f1ece0', '#d6c4a0'];
      // Central Park could only begin once the village and its neighbours were gone: here it spreads north from
      // 59th Street to 106th as green paper over the land (the old receiving reservoir was already there)
      const pk = C.WD.places.find(p => p.id === 'cpark1'), rv = C.WD.places.find(p => p.id === 'resv1');
      const park = drape(pk.poly[0][0].slice(0, 4), 60, 10, 0xa9c08b, 0x4f6e36, 0.003);
      if (rv) { const uv = rv.poly[0][0].slice(0, 4).map(q => park.uvOf(q[0], q[1])); park.U.uHole.value.set(Math.min(...uv.map(q => q[0])), Math.max(...uv.map(q => q[0])), Math.min(...uv.map(q => q[1])), Math.max(...uv.map(q => q[1]))); }
      const W0 = 15, W1 = 22.5;   // when the green starts and reaches 106th Street
      const lab = vlabel('Seneca Village, 1825–1857', 'dio'), lab2 = vlabel('1857: the city takes the land', 'old'), lab3 = vlabel('Central Park, 59th to 106th Street', 'dio'), lab4 = vlabel('Seneca Village was here', 'old');
      const [pcx, pcy] = park.at(0.5, 0.5);
      return t => {
        const gone = i => smooth(7.6 + i * 0.27, 8.5 + i * 0.27, t);
        spots.slice(0, 12).forEach((p, i) => { const g = Math.max(0.0001, 1 - gone(i)); setInst(houses, i, p[0], ground(p[0], p[1]), p[1], ax + p[2] * 0.5, 0.001 * vs * 0.7 * Math.sqrt(g), 0.001 * vs * 0.7 * g, HC[i % HC.length]); });
        houses.count = 12; flush(houses);
        spots.slice(12, 14).forEach((p, i) => { const g = Math.max(0.0001, 1 - gone(5 + i * 3)); setInst(church, i, p[0], ground(p[0], p[1]), p[1], ax, 0.001 * vs * 0.7 * Math.sqrt(g), 0.001 * vs * 0.7 * g, '#f4efe4'); });
        church.count = 2; flush(church);
        const leave = smooth(7.8, 13.5, t);
        walkers(ppl, Array.from({ length: 18 }, (_, i) => { const p = spots[i % 14], dir = i * 2.4; return [p[0] + Math.cos(dir) * (0.02 + leave * 0.6), p[1] + Math.sin(dir) * (0.02 + leave * 0.6), Math.max(0.001, 1 - smooth(11.5, 13.5, t))]; }), t, vs, { colors: CLOTHES });
        // the park grows north, with a line of workers at its edge
        const u = smooth(W0, W1, t) * 1.04 - 0.02; park.U.uRev.value = t < W0 ? -1 : u;
        const wk = t > W0 - 0.5 && t < W1 + 0.6 ? 1.7 : 0.0001;
        walkers(workers, Array.from({ length: 20 }, (_, i) => { const q = park.at(clamp01(u), (i + 0.5) / 20); return [q[0], q[1], wk]; }), t, vs, { colors: ['#6b5a45', '#4a3b2a', '#5a4a3a', '#3a3530'], still: true });
        const h0 = ground(cx, cy);
        lab.x = cx; lab.y = cy; lab.h = h0 + 0.06; lab.show = t > 1.6 && t < 7.4;
        lab2.x = cx; lab2.y = cy; lab2.h = h0 + 0.06; lab2.show = t >= 7.4 && t < 12.5;
        lab4.x = cx; lab4.y = cy; lab4.h = h0 + 0.03; lab4.show = t >= 13;
        lab3.x = pcx; lab3.y = pcy; lab3.h = ground(pcx, pcy) + 0.12; lab3.show = t > W1 + 0.3;
      };
    },
    async wsq(m, vs) {
      // Washington Square: the potter's field, covered over as a parade ground in 1826
      const c = gridRect(-73.9973, 40.7308, 0.15, 0.29, true), sq = drape(c, 12, 6, 0xdccca8, 0x9a8258, 0.0022);
      const r = rng(1797), N = 96;
      const stone = new THREE.BoxGeometry(1, 1, 1); stone.translate(0, 0.5, 0);
      const st = new THREE.InstancedMesh(stone, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), N); st.frustumCulled = false; scene.add(st); VIG.objs.push(st);
      const graves = Array.from({ length: N }, (_, i) => { const u = 0.06 + 0.88 * ((i % 16) + r() * 0.5) / 16, v = 0.1 + 0.8 * (Math.floor(i / 16) + r() * 0.4) / 6; const [x, y] = sq.at(u, v); return { x, y, u, s: 0.7 + r() * 0.6, a: (r() - 0.5) * 0.5, c: r() }; });
      const soldiers = await crowd('person', 24);
      const a = 29 * Math.PI / 180;
      const lab = vlabel('Potter\'s field, 1797–1825', 'dio'), lab2 = vlabel('More than 20,000 people are buried here', 'old'), lab3 = vlabel('Washington Military Parade Ground, 1826', 'dio');
      const [mx, my] = sq.at(0.5, 0.5);
      return t => {
        const u = smooth(6.5, 10.5, t) * 1.06 - 0.03; sq.U.uRev.value = t < 6.5 ? -1 : u;
        graves.forEach((g, i) => {
          const up = smooth(1.2 + g.c * 1.5, 2.2 + g.c * 1.5, t), down = 1 - smooth(-0.04, 0.02, u - g.u);
          const h = 0.0011 * vs * g.s * up * down + 0.00001;
          M4.compose(V.set(g.x, ground(g.x, g.y), -g.y), Q.setFromAxisAngle(UP, a + g.a), S3.set(0.0011 * vs, h, 0.00035 * vs)); st.setMatrixAt(i, M4);
          COL.setHSL(0.1, 0.05, 0.72 + g.c * 0.14); st.setColorAt(i, COL);
        });
        st.count = N; st.instanceMatrix.needsUpdate = true; if (st.instanceColor) st.instanceColor.needsUpdate = true;
        // soldiers drill across the new ground, four ranks of six
        const k = smooth(11, 18.5, t), on = t > 10.6 ? 1 : 0.0001;
        walkers(soldiers, Array.from({ length: 24 }, (_, i) => { const q = sq.at(0.1 + 0.8 * k + (i % 6) * 0.025 - 0.07, 0.35 + Math.floor(i / 6) * 0.1); return [q[0], q[1], on]; }), t * (t > 11 ? 2.4 : 0), vs, { colors: ['#2f3f6a'], still: true });
        const h0 = ground(mx, my);
        lab.x = mx; lab.y = my; lab.h = h0 + 0.05; lab.show = t > 1.5 && t < 9;
        lab2.x = mx; lab2.y = my; lab2.h = h0 + 0.022; lab2.show = t > 3.2;
        lab3.x = mx; lab3.y = my; lab3.h = h0 + 0.05; lab3.show = t >= 10.5;
      };
    },
    async squares(m, vs) {
      // Broadway, older than the grid, traced from Union Square to Columbus Circle; a square pops up at every avenue it crosses
      const BW = typeof BROADWAY_KM !== 'undefined' ? BROADWAY_KM : [];
      const SQ = [['Union Square · 1839', -73.9903, 40.7359], ['Madison Square · 1847', -73.9879, 40.742], ['Herald Square · 1894', -73.9877, 40.7497], ['Times Square · 1904', -73.9855, 40.758], ['Columbus Circle', -73.9819, 40.7681]].map(([n, lon, lat]) => { const [x, y] = ll(lon, lat); return { n, x, y }; });
      const near = q => { let bi = 0, bd = 1e9; BW.forEach((p, i) => { const d = Math.hypot(p[0] - q.x, p[1] - q.y); if (d < bd) { bd = d; bi = i; } }); return bi; };
      const i0 = Math.max(0, near(SQ[0]) - 1), i1 = Math.min(BW.length - 1, near(SQ[4]) + 1);
      const P = makePath(BW.slice(i0, i1 + 1));
      const step = 0.015, n = Math.max(2, Math.ceil(P.len / step)), w = 0.016, pos = [], idx = [];
      for (let i = 0; i <= n; i++) { const a = P.at(P.len * i / n), ox = -Math.sin(a.h) * w, oy = Math.cos(a.h) * w; for (const sgn of [1, -1]) { const x = a.x + ox * sgn, y = a.y + oy * sgn; pos.push(x, ground(x, y) + 0.004, -y); } }
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const road = vmesh(g, new THREE.MeshBasicMaterial({ color: 0xf0a83a, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      road.frustumCulled = false; road.renderOrder = 3;
      const ax = 29 * Math.PI / 180, avG = new THREE.PlaneGeometry(0.012, 0.6); avG.rotateX(-Math.PI / 2);
      const ringG = new THREE.RingGeometry(0.045, 0.062, 40); ringG.rotateX(-Math.PI / 2);
      for (const q of SQ) {
        let bd = 1e9; for (let i = 0; i <= 200; i++) { const a = P.at(P.len * i / 200), d = Math.hypot(a.x - q.x, a.y - q.y); if (d < bd) { bd = d; q.d = P.len * i / 200; } }
        const h = ground(q.x, q.y) + 0.005;
        q.av = vmesh(avG, new THREE.MeshBasicMaterial({ color: 0x3a4f7a, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
        q.av.position.set(q.x, h, -q.y); q.av.rotation.y = -ax; q.av.renderOrder = 2; q.av.frustumCulled = false;
        q.ring = vmesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
        q.ring.position.set(q.x, h + 0.002, -q.y); q.ring.renderOrder = 4; q.ring.frustumCulled = false;
        q.lab = vlabel(q.n, 'sq'); q.beam = vmesh(SQB, new THREE.MeshBasicMaterial({ color: 0xffd98a, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); q.beam.position.set(q.x, h, -q.y); q.beam.frustumCulled = false; q.beam.renderOrder = 6; q.r2 = vmesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffb52e, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); q.r2.position.set(q.x, h + 0.004, -q.y); q.r2.frustumCulled = false; q.r2.renderOrder = 6; q.lab.x = q.x; q.lab.y = q.y; q.lab.h = h + 0.09;
      }
      const T0 = 2.8, T1 = 12.5, words = card.querySelectorAll('p .w');
      return t => {
        const d = P.len * clamp01((t - T0) / (T1 - T0));
        road.geometry.setDrawRange(0, Math.floor(n * d / P.len) * 6);
        for (const q of SQ) {
          const since = t - (T0 + (T1 - T0) * q.d / P.len), on = since > 0;
          q.av.scale.set(1, 1, Math.max(0.001, smooth(0, 0.8, since))); q.av.visible = on;
          const pulse = on ? 1 + 0.6 * Math.exp(-since * 2.2) * Math.sin(since * 9) : 0.001; q.ring.scale.set(pulse, 1, pulse); q.ring.visible = on;
          q.ring.material.opacity = on ? 0.55 + 0.45 * Math.exp(-since * 1.2) : 0;
          q.lab.show = on; q.lab.el.classList.toggle('in', on);
          const up = on ? 1 - Math.exp(-since * 5) : 0, fl = on ? 0.42 + 0.58 * Math.exp(-since * 0.9) : 0; q.beam.visible = on; q.beam.scale.set(0.085, Math.max(1e-4, 1.15 * up), 0.085); q.beam.material.opacity = fl;
          const w2 = on ? (since * 0.55) % 1 : 0; q.r2.visible = on && since < 7; q.r2.scale.setScalar(1 + w2 * 5); q.r2.material.opacity = 0.9 * (1 - w2) * Math.exp(-since * 0.25);
          const word = words[q.w ?? SQ.indexOf(q)]; if (word) word.classList.toggle('lit', on);
        }
      };
    },
    async holland(m, vs) {
      // A cut-away of the Holland Tunnel rises out of the river: sandhogs drive steel shields from both shores
      // through the mud of the riverbed, meet in the middle, and then the cars come. Depths are stretched
      // about fourteen times so you can see them.
      const J = ll(-74.0395, 40.7277), M = ll(-74.0062, 40.7253);
      const L = Math.hypot(M[0] - J[0], M[1] - J[1]), ux = (M[0] - J[0]) / L, uy = (M[1] - J[1]) / L, nx = uy, ny = -ux;   // n: toward the camera (south)
      let sW = L * 0.3, sE = L * 0.78;
      { let first = -1, last = -1; for (let i = 0; i <= 400; i++) { const s = L * i / 400; if (HG(J[0] + ux * s, J[1] + uy * s) <= 0) { if (first < 0) first = s; last = s; } } if (first > 0 && last > first + 0.5) { sW = first; sE = last; } }
      const VX = 0.014, ZT = 0.14, ZB = -0.48, H = ZT - ZB, LIFT = -ZB + 0.02, R = 4.5 * VX, LAND = 3 * VX;
      const bedD = s => s <= sW || s >= sE ? 0 : 4 + 12 * Math.pow(Math.sin(Math.PI * (s - sW) / (sE - sW)), 0.6);   // metres of water
      const zc = s => -VX * (2 + 22 * smooth(0.04 * L, 0.33 * L, s) * (1 - smooth(0.67 * L, 0.96 * L, s)));         // the tube's centre
      const s0 = 0.035 * L, s1 = 0.965 * L, sM = (sW + sE) / 2, DIG0 = 5.4, DIG1 = 13;
      const digT = s => s < s0 || s > s1 ? 3 : s <= sW ? 3 + 2.2 * (s - s0) / (sW - s0) : s >= sE ? 3 + 2.2 * (s1 - s) / (s1 - sE) : s <= sM ? DIG0 + (DIG1 - DIG0) * (s - sW) / (sM - sW) : DIG0 + (DIG1 - DIG0) * (sE - s) / (sE - sM);
      const grp = new THREE.Group(); grp.position.set(J[0], 0, -J[1]); grp.rotation.y = Math.atan2(uy, ux); scene.add(grp); VIG.objs.push(grp);
      // the painted card: sky, land, water, silt and rock
      const CW = 2048, CH = Math.round(CW * H / L), cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
      const g = cv.getContext('2d'), X = s => s / L * CW, Y = z => (ZT - z) / H * CH;
      g.fillStyle = '#f3eee2'; g.fillRect(0, 0, CW, CH);
      g.fillStyle = '#bcad90'; g.fillRect(0, Y(0), CW, CH);
      const rr = rng(1924);
      for (let i = 0; i < 2600; i++) { g.fillStyle = rr() < 0.5 ? 'rgba(90,75,55,.22)' : 'rgba(255,250,235,.25)'; g.fillRect(rr() * CW, Y(0) + rr() * (CH - Y(0)), 2 + rr() * 3, 1.5); }
      g.fillStyle = '#8e877c'; g.beginPath(); g.moveTo(X(0.5 * L), CH); for (let i = 0; i <= 40; i++) { const s = 0.5 * L + 0.5 * L * i / 40; g.lineTo(X(s), Y(-VX * (34 - 22 * Math.pow(i / 40, 0.8) + 1.5 * Math.sin(i * 1.3)))); } g.lineTo(CW, CH); g.closePath(); g.fill();   // bedrock under the Manhattan side
      g.strokeStyle = 'rgba(40,35,30,.25)'; g.lineWidth = 2; for (let x = X(0.55 * L); x < CW; x += 26) { g.beginPath(); g.moveTo(x, CH); g.lineTo(x + 30, CH - 40); g.stroke(); }
      g.fillStyle = '#cdb994';   // land at both ends
      for (const [a, b] of [[0, sW], [sE, L]]) { g.beginPath(); g.moveTo(X(a), Y(LAND)); g.lineTo(X(b), Y(LAND)); g.lineTo(X(b), Y(-VX * 6)); g.lineTo(X(a), Y(-VX * 6)); g.closePath(); g.fill(); }
      const wg = g.createLinearGradient(0, Y(0), 0, Y(-VX * 16)); wg.addColorStop(0, '#a9c7da'); wg.addColorStop(1, '#7ea4bd');
      g.fillStyle = wg; g.beginPath(); g.moveTo(X(sW), Y(0)); for (let i = 0; i <= 80; i++) { const s = sW + (sE - sW) * i / 80; g.lineTo(X(s), Y(-VX * bedD(s))); } g.lineTo(X(sE), Y(0)); g.closePath(); g.fill();
      g.strokeStyle = '#5f86a3'; g.lineWidth = 3; g.beginPath(); for (let x = X(sW); x <= X(sE); x += 4) { const yy = Y(0) + Math.sin(x * 0.09) * 2; x === X(sW) ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke();
      g.strokeStyle = '#7b6a50'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 80; i++) { const s = sW + (sE - sW) * i / 80; i ? g.lineTo(X(s), Y(-VX * bedD(s))) : g.moveTo(X(s), Y(-VX * bedD(s))); } g.stroke();
      g.fillStyle = 'rgba(120,112,100,.55)';   // low buildings along both shores
      for (const [a, b] of [[0.01 * L, sW - 0.12], [sE + 0.12, 0.99 * L]]) for (let s = a; s < b; s += 0.045 + rr() * 0.03) { const hh = (6 + rr() * 9) * VX * 0.55; g.fillRect(X(s), Y(LAND + hh), X(0.03 + rr() * 0.02), Y(LAND) - Y(LAND + hh)); }
      const vents = [[sW - 0.07, LAND], [sW + 0.28, 0], [sE - 0.28, 0], [sE + 0.07, LAND]];   // ventilation buildings, two on land and two out in the river
      for (const [s, z0] of vents) {
        const w = 0.07, hh = 0.105;
        if (z0 === 0) { g.fillStyle = '#9b9182'; g.fillRect(X(s - w * 0.7), Y(0.004), X(w * 1.4), Y(-VX * 7) - Y(0.004)); }
        g.fillStyle = '#a2917a'; g.fillRect(X(s - w / 2), Y(z0 + hh), X(w), Y(z0) - Y(z0 + hh));
        g.fillStyle = '#6f6253'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(X(s), Y(z0 + hh * (0.25 + k * 0.27)), X(0.011), 0, 7); g.fill(); }
      }
      g.strokeStyle = '#5a5146'; g.lineWidth = 4; g.strokeRect(2, 2, CW - 4, CH - 4);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const cardG = new THREE.PlaneGeometry(L, H); cardG.translate(L / 2, LIFT + (ZT + ZB) / 2, 0);
      const card = new THREE.Mesh(cardG, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); card.castShadow = true; grp.add(card);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(L + 0.05, 0.022, 0.07), new THREE.MeshStandardMaterial({ color: 0xe4dccb, roughness: 1 })); stand.position.set(L / 2, 0.011, 0); grp.add(stand);
      // the tube, dug a bit at a time (dark inside), and its iron-and-concrete lining following behind
      const band = (r, z, color, lag) => {
        const N = 260, pos = [], at = [], idx = [];
        for (let i = 0; i <= N; i++) { const s = L * i / N, c0 = LIFT + zc(s); pos.push(s, c0 + r, z, s, c0 - r, z); const tt = digT(s) + lag; at.push(tt, tt); }
        for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1)); bg.setIndex(idx);
        const U = { uTime: { value: 0 } }, mt = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
        mt.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.vertexShader = 'attribute float aT; varying float vT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT;'); sh.fragmentShader = 'uniform float uTime; varying float vT;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (vT > uTime) discard;'); };
        const me = new THREE.Mesh(bg, mt); me.frustumCulled = false; grp.add(me); U.mat = mt; return U;
      };
      const lining = band(R * 1.32, 0.0012, 0x8d877c, 1.0), hole = band(R, 0.0024, 0x3a332c, 0), DARK = new THREE.Color(0x3a332c), TILE = new THREE.Color(0xeeebe2);   // finished, the tube is lined with white tiles
      // the shields
      const shG = new THREE.CylinderGeometry(R * 1.2, R * 1.2, 0.05, 24); shG.rotateZ(Math.PI / 2);
      const shields = [0, 1].map(() => { const sh = new THREE.Mesh(shG, new THREE.MeshStandardMaterial({ color: 0x5a6672, roughness: 0.5, metalness: 0.4 })); const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 1.2, R * 0.12, 6, 24), new THREE.MeshBasicMaterial({ color: 0xe0782f })); rim.rotation.y = Math.PI / 2; sh.add(rim); grp.add(sh); return { sh, rim }; });
      const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), 24); bubbles.frustumCulled = false; grp.add(bubbles);
      const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 14); cars.frustumCulled = false; grp.add(cars);
      const flash = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flash.position.z = 0.008; grp.add(flash);
      const hogs = await crowd('person', 8); grp.add(hogs);
      const ZAX = new THREE.Vector3(0, 0, 1), CARC = ['#e8b830', '#c2392b', '#2f5f9a', '#2a2a2e', '#3f7a45', '#e9e4d8', '#7a4a8a'];
      const W = (s, y, z = 0) => [J[0] + ux * s + nx * z, J[1] + uy * s + ny * z];   // a point on the card, on the map
      const labs = [['New Jersey', 0.1 * L, LIFT + ZT + 0.05, 2.4, 99], ['Manhattan', 0.92 * L, LIFT + ZT + 0.05, 2.4, 99], ['Hudson River', (sW + sE) / 2, LIFT - VX * 3, 2.4, DIG1 + 5.3],
        ['mud and silt', sW + 0.2 * (sE - sW), LIFT + ZB * 0.9 + 0.02, 2.6, DIG0 + 1], ['rock', 0.93 * L, LIFT + ZB * 0.9 + 0.02, 2.6, DIG0 + 1],
        ['Steel shields push from both shores', (sW + sE) / 2, LIFT + ZT + 0.05, DIG0 + 0.4, DIG1 - 0.3], ['Compressed air holds back the river', sW + 0.3 * (sE - sW), LIFT - VX * 8, DIG0 + 2, DIG1 - 0.6],
        ['Holed through! October 29, 1924', sM, LIFT + zc(sM) + R + 0.035, DIG1, DIG1 + 3.4], ['Open! November 13, 1927', (sW + sM) / 2, LIFT + zc((sW + sM) / 2) + R + 0.035, DIG1 + 3.6, 99], ['84 fans: fresh air every 90 seconds', sE - 0.28, LIFT + 0.03, DIG1 + 5.5, 99]]
        .map(([txt, s, h, a, b]) => ({ L: vlabel(txt, h < LIFT - 0.1 ? 'old' : 'dio'), s, h, a, b }));
      return t => {
        const rise = smooth(0.4, 2.2, t) * (1 - smooth((m.hold || 28) - 1.3, (m.hold || 28) - 0.2, t)); grp.scale.y = Math.max(0.001, rise); grp.visible = rise > 0.002;
        hole.uTime.value = t; lining.uTime.value = t; hole.mat.color.copy(DARK).lerp(TILE, smooth(DIG1 + 1.6, DIG1 + 3.2, t));
        const k = clamp01((t - DIG0) / (DIG1 - DIG0)), fronts = [sW + (sM - sW) * k, sE - (sE - sM) * k], digging = t > DIG0 && t < DIG1 + 0.15;
        shields.forEach((o, i) => {
          const s = fronts[i], dz = (zc(s + 0.01) - zc(s - 0.01)) / 0.02;
          o.sh.visible = digging; o.sh.position.set(s + (i ? -0.02 : 0.02), LIFT + zc(s), 0.006); o.sh.rotation.z = Math.atan(dz);
        });
        for (let i = 0; i < 24; i++) {   // air escaping up through the riverbed
          const side = i % 2, s = fronts[side] + ((i * 0.37) % 1 - 0.5) * 0.05, ph = ((t * 0.55 + i * 0.137) % 1), zb = -VX * bedD(s);
          const on = digging && s > sW + 0.02 && s < sE - 0.02;
          M4.compose(V.set(s, LIFT + zb + (0 - zb) * ph, 0.004), Q.identity(), S3.setScalar(on ? 0.004 + 0.007 * ph : 0)); bubbles.setMatrixAt(i, M4);
        }
        bubbles.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < 8; i++) {   // sandhogs at work behind each shield
          const side = i % 2, dir = side ? -1 : 1, s = fronts[side] - dir * (0.06 + Math.floor(i / 2) * 0.045 + Math.sin(t * 2 + i) * 0.006);
          const sc = digging && t > DIG0 + 0.6 ? 0.016 : 0.00001;
          M4.compose(V.set(s, LIFT + zc(s) - R * 0.85, 0.005), Q.setFromAxisAngle(UP, dir > 0 ? 0 : Math.PI), S3.setScalar(sc)); hogs.setMatrixAt(i, M4);
          COL.set(CLOTHES[i % CLOTHES.length]); hogs.setColorAt(i, COL);
        }
        hogs.count = 8; hogs.instanceMatrix.needsUpdate = true; if (hogs.instanceColor) hogs.instanceColor.needsUpdate = true;
        const fk = t - DIG1; flash.visible = fk > 0 && fk < 1.4; flash.position.set(sM, LIFT + zc(sM), 0.008); flash.scale.setScalar(Math.max(0.001, R * (1 + fk * 5))); flash.material.opacity = clamp01(1 - fk / 1.4);
        const open = t > DIG1 + 3.4;
        for (let i = 0; i < 14; i++) {   // the eastbound tube: cars head for Manhattan
          const sp = 0.16, s = s0 + ((t * sp + i * (s1 - s0) / 14) % (s1 - s0)), dz = (zc(s + 0.01) - zc(s - 0.01)) / 0.02;
          M4.compose(V.set(s, LIFT + zc(s) - R + 0.0115, 0.0035), Q.setFromAxisAngle(ZAX, Math.atan(dz)), S3.set(open ? 0.03 : 0.00001, 0.019, 0.002)); cars.setMatrixAt(i, M4);
          COL.set(CARC[i % CARC.length]); cars.setColorAt(i, COL);
        }
        cars.instanceMatrix.needsUpdate = true; if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
        for (const o of labs) { const [x, y] = W(o.s, 0, 0.01); o.L.x = x; o.L.y = y; o.L.h = o.h * rise; o.L.show = rise > 0.95 && t > o.a && t < o.b; }
      };
    },
    async eltrain(m, vs) {
      const s = SEGS.find(q => q.id === 'n9-1') || nearSeg(...ll(-74.0125, 40.709), 1868.6, 1);
      const car = await crowd('car_el', 1), ppl = await crowd('person', 16);
      const via = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paper('iron'), 80); via.frustumCulled = false; scene.add(via); VIG.objs.push(via); via.count = 0;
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
      const br = BR.find(b => b.name === (m.bridge || 'Brooklyn Bridge')), N = 900;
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
        const tt = t % 12;   // the show repeats while the card is up
        bursts.forEach((b, bi) => {
          const age = tt - b.t, cx = br.cx + br.ux * b.u * 0.45, cy = br.cy + br.uy * b.u * 0.45, h0 = br.deckM * bs() + b.h;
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
      // the finale: fast-forward twenty years, and the copper pops to patina green with a fanfare
      const POP = 19.4, N = 220, top = () => ground(l.x, l.y) + (l.top || 93) * C.bScale() / 1000;
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false }));
      pts.frustumCulled = false; scene.add(pts); VIG.objs.push(pts);
      const r = rng(1906), bits = Array.from({ length: N }, () => { const a = r() * 6.283, u = r() * 0.9 + 0.1; return { vx: Math.cos(a) * u, vy: Math.sin(a) * u, vz: 0.6 + r() * 1.2, h: 0.45 + r() * 0.5, c: r() < 0.55 ? [0.25, 0.7, 0.5] : r() < 0.6 ? [1, 0.75, 0.15] : [0.95, 0.35, 0.3] }; });
      const cap = vlabel('Fast-forward about 20 years…', 'big'), cap2 = vlabel('Patina green! (all over by 1906)', 'boro');
      let fired = 0;
      return t => {
        libStage.p = smooth(0.4, 10.5, t);
        for (let i = 0; i < 4; i++) { const a = t * 0.05 + i * 1.57, R = 0.42 + i * 0.05, x = l.x + Math.cos(a) * R, y = l.y + Math.sin(a) * R * 0.8; setInst(ships, i, x, 0.004, y, a + Math.PI / 2, 0.001 * vs * 1.1, null, null); }
        ships.count = 4; flush(ships);
        const fx = l.x + 0.6 - t * 0.02, fy = l.y + 0.5; setInst(ferry, 0, fx, 0.004, fy, Math.PI, 0.001 * vs * 0.45, null, '#f3efe4'); ferry.count = 1; flush(ferry);
        const h0 = top();
        cap.x = l.x; cap.y = l.y; cap.h = h0 * 1.12; cap.show = t > POP - 4 && t < POP;
        cap2.x = l.x; cap2.y = l.y; cap2.h = h0 * 1.12; cap2.show = t >= POP; cap2.el.classList.toggle('in', t >= POP + 0.05);
        if (!fired && t > POP - 1.4) fired = C.fanfare ? (C.fanfare() || 1) : 1;   // the fanfare's big note lands on the pop
        // squash and stretch: a wobble of anticipation, a crouch, then boing
        let sy = 1;
        if (t > POP - 2.4 && t < POP) { const k = (t - (POP - 2.4)) / 2.4; sy = 1 - 0.1 * k * k + 0.025 * Math.sin(t * 40) * k; }
        else if (t >= POP) { const k = t - POP; sy = 1 + 0.24 * Math.exp(-k * 3.2) * Math.cos(k * 13); }
        if (libStage.root) libStage.root.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
        libStage.green = t >= POP ? 1 : null;
        // confetti: green and gold flecks thrown up from the torch and drifting down
        const k = t - POP, live = k > 0 && k < 4, sc = h0 * 0.45;
        bits.forEach((b, i) => {
          const sp = sc * (1 - Math.exp(-k * 3)), g0 = ground(l.x, l.y);
          pos[i * 3] = l.x + b.vx * sp; pos[i * 3 + 1] = live ? Math.max(g0, h0 * (0.75 + 0.25 * b.h) + b.vz * sc * 0.5 * (1 - Math.exp(-k * 3)) - k * k * sc * 0.1) : -10; pos[i * 3 + 2] = -(l.y + b.vy * sp);
          col[i * 4] = b.c[0]; col[i * 4 + 1] = b.c[1]; col[i * 4 + 2] = b.c[2]; col[i * 4 + 3] = live ? Math.min(1, (4 - k) / 1.5) : 0;
        });
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
        C.refreshLandmarks();
      };
    },
    async boroughs(m, vs) {
      const B = [['Manhattan', -73.971, 40.78], ['Brooklyn', -73.95, 40.65], ['Queens', -73.8, 40.725], ['The Bronx', -73.865, 40.85], ['Richmond (Staten Island)', -74.145, 40.585]];
      const ringG = new THREE.RingGeometry(0.92, 1, 64); ringG.rotateX(-Math.PI / 2);
      const rings = B.map(() => vmesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false })));
      const labs = B.map(([n]) => vlabel(n, 'boro'));
      return t => {
        B.forEach(([, lon, lat], i) => {
          const [x, y] = ll(lon, lat), a0 = t - 0.8 - i * 1.3, a = a0 > 0 ? a0 % 8 : a0, k = clamp01(a / 1.6);
          rings[i].position.set(x, 0.25, -y); rings[i].scale.setScalar(0.3 + k * 4.5); rings[i].material.opacity = a > 0 ? 0.75 * (1 - k) : 0;
          labs[i].x = x; labs[i].y = y; labs[i].h = 0.3; labs[i].show = a0 > 0; labs[i].el.classList.toggle('in', a0 > 0);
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
          const d = d0 + dir * (0.02 + (Math.max(0, t - 3) % 9) * 0.022 * vs * 0.25);   // a train leaves every nine seconds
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
      const viaG = new THREE.BoxGeometry(1, 1, 1); const via = new THREE.InstancedMesh(viaG, paper('struct'), 40); via.frustumCulled = false; scene.add(via); VIG.objs.push(via); via.count = 0;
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
        train(high, high.len * 0.15 + (Math.max(0, t - 8) % 11) * 0.014 * vs * 0.6, hl * k2, 1, Math.max(0.001, k2));
        loco.count = 2; box.count = 10; flush(loco); flush(box);
        walkers(ppl, spots, t, vs * 0.8, { colors: CLOTHES, still: true });
      };
    },
    async hlpark(m, vs) {   // the old freight viaduct turns green, section by section, and fills with people
      const high = pathFrom([[-74.0080, 40.7398], [-74.0071, 40.7436], [-74.0052, 40.7476], [-74.0045, 40.7500], [-74.0040, 40.7520], [-74.0030, 40.7536], [-74.0021, 40.7552], [-74.0040, 40.7560], [-74.0068, 40.7548]]);
      const hl = 0.0034 * vs, box = new THREE.BoxGeometry(1, 1, 1);
      const via = new THREE.InstancedMesh(box, paper('struct'), 60); via.count = 0; via.frustumCulled = false; scene.add(via); VIG.objs.push(via); via.castShadow = true;
      const gm = maskify(new THREE.MeshStandardMaterial({ color: 0x86a95e, roughness: 0.95 }));
      const beds = new THREE.InstancedMesh(box, gm, 90); beds.count = 0; beds.frustumCulled = false; scene.add(beds); VIG.objs.push(beds);
      const trees = await crowd('tree', 22), ppl = await crowd('person', 40);
      const r = rng(2009), bedU = Array.from({ length: 90 }, (_, i) => [(i + r()) / 90, (r() - 0.5) * 0.5, 0.4 + r() * 0.6]);
      const sections = [[0, 0.42, 0], [0.42, 0.78, 1], [0.78, 1, 2]];   // 2009, 2011, 2014
      return t => {
        let n = 0; for (let i = 0; i <= 26; i++) { const a = high.at(high.len * i / 26), g0 = ground(a.x, a.y);
          M4.compose(V.set(a.x, g0 + hl - 0.0006 * vs, -a.y), Q.setFromAxisAngle(UP, a.h), S3.set(high.len / 26 * 1.04, 0.0012 * vs, 0.0055 * vs * 0.5)); via.setMatrixAt(n++, M4);
          M4.compose(V.set(a.x, g0 + hl * 0.5, -a.y), Q.setFromAxisAngle(UP, a.h), S3.set(0.0012 * vs, hl, 0.0012 * vs)); via.setMatrixAt(n++, M4); }
        via.count = n; via.instanceMatrix.needsUpdate = true;
        const open = u => { const sc = sections.find(q => u >= q[0] && u <= q[1]); return smooth(0.6 + sc[2] * 2.6, 2.2 + sc[2] * 2.6, t); };
        let k = 0; for (const [u, o, sz] of bedU) { const g = open(u); if (g <= 0.01) continue; const a = high.at(high.len * u), g0 = ground(a.x, a.y);
          M4.compose(V.set(a.x - Math.sin(a.h) * o * 0.0045 * vs, g0 + hl + 0.0002 * vs, -(a.y + Math.cos(a.h) * o * 0.0045 * vs)), Q.setFromAxisAngle(UP, a.h), S3.set(0.006 * vs * sz, 0.0006 * vs * g, 0.0016 * vs)); beds.setMatrixAt(k++, M4); }
        beds.count = k; beds.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < 22; i++) { const u = (i + 0.5) / 22, g = open(u), a = high.at(high.len * u), side = i % 2 ? 1 : -1;
          setInst(trees, i, a.x - Math.sin(a.h) * side * 0.0018 * vs, ground(a.x, a.y) + hl, a.y + Math.cos(a.h) * side * 0.0018 * vs, i, 0.00045 * vs * Math.max(0.001, g), null, '#6f9a4a'); }
        trees.count = 22; flush(trees);
        for (let i = 0; i < 40; i++) { const u = ((i / 40 + t * 0.006 * (i % 2 ? 1 : -1)) % 1 + 1) % 1, a = high.at(high.len * u), vis = open(u) > 0.9 ? 1 : 0.001;
          setInst(ppl, i, a.x + Math.sin(a.h) * (i % 3 - 1) * 0.0009 * vs, ground(a.x, a.y) + hl + 0.0003 * vs, a.y - Math.cos(a.h) * (i % 3 - 1) * 0.0009 * vs, a.h + (i % 2 ? Math.PI : 0), 0.001 * vs * 0.8 * vis, null, CLOTHES[i % CLOTHES.length]); }
        ppl.count = 40; flush(ppl);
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
    async blizzard(m, vs) {
      // March 12, 1888: an el train stuck fast in the snow, with drifts climbing the street and a ladder for hire
      const [cx, cy] = ll(...m.ll), s = nearSeg(cx, cy, 1888.2, 1.2) || segPath(() => true, 1888.2), P = s.path; let d0 = 0, bd = 1e9; for (let i = 0; i <= 300; i++) { const a = P.at(P.len * i / 300), d = Math.hypot(a.x - cx, a.y - cy); if (d < bd) { bd = d; d0 = P.len * i / 300; } }
      const k = 0.001 * vs * 0.95, engine = await crowd('loco_dummy', 1), cars = await crowd('car_el', 4), ppl = await crowd('person', 26), hc = await crowd('horsecar', 1);
      const A = P.at(d0), side = [Math.cos(A.h - Math.PI / 2), Math.sin(A.h - Math.PI / 2)], fwd = [Math.cos(A.h), Math.sin(A.h)], top = trackY(s, A.x, A.y, A.i), g0 = ground(A.x, A.y);
      const drift = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 10), look.patch(new THREE.MeshStandardMaterial({ color: 0xf2f5f9, roughness: 1 })), 70); drift.frustumCulled = false; drift.receiveShadow = true; scene.add(drift); VIG.objs.push(drift);
      const r = rng(1888), D = Array.from({ length: 70 }, (_, i) => { const u = (r() - 0.5) * 0.95, o = (i % 2 ? 1 : -1) * (0.014 + r() * 0.055) * vs * 0.32; return { x: A.x + fwd[0] * u + side[0] * o, y: A.y + fwd[1] * u + side[1] * o, s: (0.006 + r() * 0.010) * vs * 0.62, h: 0.07 + r() * 0.16, a: A.h + (r() - 0.5) * 0.7, t: r() * 5 }; });
      // the elevated structure itself (the transit lines may be switched off in this view)
      const via = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), look.patch(new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 })), 220); via.frustumCulled = false; via.castShadow = true; scene.add(via); VIG.objs.push(via);
      { let n = 0; const L = 0.034, half = 1.1; for (let u = -half; u <= half && n < 214; u += L) { const du = d0 + u; if (du < 0 || du > P.len) continue; const a = P.at(du), y1 = trackY(s, a.x, a.y, a.i) - k * 0.55, gg = ground(a.x, a.y); M4.compose(V.set(a.x, y1, -a.y), Q.setFromAxisAngle(UP, a.h), S3.set(L * 1.04, k * 0.9, k * 3.6)); via.setMatrixAt(n++, M4); for (const w of [-1, 1]) { const px = a.x - Math.sin(a.h) * w * k * 1.6, py = a.y + Math.cos(a.h) * w * k * 1.6; M4.compose(V.set(px, (gg + y1) / 2, -py), Q.setFromAxisAngle(UP, a.h), S3.set(k * 0.5, Math.max(1e-4, y1 - gg), k * 0.5)); via.setMatrixAt(n++, M4); } } via.count = n; via.instanceMatrix.needsUpdate = true; }
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a5c34, roughness: 0.9 }), lad = new THREE.Group(), out = 0.0092 * vs, H = Math.max(0.004, top - g0 + k * 1.2), rung = new THREE.BoxGeometry(1, 1, 1);
      const foot = [A.x + side[0] * out * 1.65, A.y + side[1] * out * 1.65], head = [A.x + side[0] * k * 1.7, A.y + side[1] * k * 1.7];
      for (const w of [-1, 1]) { const o = w * k * 0.55, a = new THREE.Vector3(foot[0] + fwd[0] * o, g0, -(foot[1] + fwd[1] * o)), b = new THREE.Vector3(head[0] + fwd[0] * o, g0 + H, -(head[1] + fwd[1] * o)), m1 = new THREE.Mesh(rung, wood); m1.position.copy(a).lerp(b, 0.5); m1.scale.set(k * 0.18, a.distanceTo(b), k * 0.18); m1.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); lad.add(m1); }
      for (let i = 1; i < 12; i++) { const u = i / 12, m1 = new THREE.Mesh(rung, wood); m1.position.set(foot[0] + (head[0] - foot[0]) * u, g0 + H * u, -(foot[1] + (head[1] - foot[1]) * u)); m1.rotation.y = A.h; m1.scale.set(k * 1.2, k * 0.14, k * 0.14); lad.add(m1); }
      scene.add(lad); VIG.objs.push(lad);
      const l1 = vlabel('Stuck for hours in the snow', 'dio'), l2 = vlabel('25¢ to climb down', 'big'), l3 = vlabel('Drifts 15 to 30 feet high', 'old');
      const walk = Array.from({ length: 22 }, (_, i) => ({ u: (r() - 0.5) * 0.7, o: (i % 2 ? 1 : -1) * (0.010 + r() * 0.012) * vs * 0.55, v: (0.004 + r() * 0.004) * (r() > 0.5 ? 1 : -1) }));
      return t => {
        const crawl = -0.05 * (1 - smooth(0, 5, t)), jig = t < 6 ? Math.sin(t * 9) * 0.0002 * (1 - t / 6) : 0; let o = 0;
        const at = (len, mesh, i, col) => { const a = P.at(Math.max(0, Math.min(P.len, d0 + 1.6 * 14.2 * k + crawl + jig - (o + len / 2) * k))); setInst(mesh, i, a.x, trackY(s, a.x, a.y, a.i), a.y, a.h, k, k, col); o += len + 0.4; };
        at(8.2, engine, 0, '#2f3b2c'); for (let i = 0; i < 3; i++) at(14.2, cars, i, '#5b4632'); engine.count = 1; cars.count = 3; flush(engine); flush(cars);
        D.forEach((q, i) => { const g = smooth(q.t * 0.5, 7 + q.t, t); M4.compose(V.set(q.x, ground(q.x, q.y) - q.s * 0.1, -q.y), Q.setFromAxisAngle(UP, q.a), S3.set(q.s * (1.0 + 0.9 * g), q.s * q.h * 1.5 * g + 1e-5, q.s * (0.5 + 0.45 * g))); drift.setMatrixAt(i, M4); }); drift.instanceMatrix.needsUpdate = true;
        const spots = walk.map(w => { const u = ((w.u + w.v * t + 0.35) % 0.7 + 0.7) % 0.7 - 0.35; return [A.x + fwd[0] * u + side[0] * w.o, A.y + fwd[1] * u + side[1] * w.o]; });
        walkers(ppl, spots, t * 0.6, vs * 0.9, { colors: CLOTHES });
        let n = ppl.count; for (let i = 0; i < 3; i++) { const u = ((t * 0.16 + i / 3) % 1), y0 = g0 + H * (1 - u); if (t > 5 && n < 26) setInst(ppl, n++, head[0] + (foot[0] - head[0]) * u, y0, head[1] + (foot[1] - head[1]) * u, A.h + Math.PI / 2, k * 1.05, null, CLOTHES[(i * 3 + 1) % CLOTHES.length]); } ppl.count = n; flush(ppl);
        const hx = A.x - side[0] * out * 1.3 + fwd[0] * 0.09, hy = A.y - side[1] * out * 1.3 + fwd[1] * 0.09; setInst(hc, 0, hx, ground(hx, hy) - k * 0.5, hy, A.h + 0.25, k * 0.95, null, '#b5432f'); hc.count = 1; flush(hc);
        l1.x = A.x; l1.y = A.y; l1.h = top + k * 9; l1.show = t > 2.5 && t < 9.5; l2.x = foot[0] - fwd[0] * 0.085; l2.y = foot[1] - fwd[1] * 0.085; l2.h = g0 + H * 0.42; l2.show = t > 6; l3.x = A.x - side[0] * out * 2.4; l3.y = A.y - side[1] * out * 2.4; l3.h = g0 + k * 8; l3.show = t > 9.5;
      };
    },
    async balldrop(m, vs) {
      // New Year's Eve, 1907. The Times Square miniature carries the scene; this lowers the ball and counts it down.
      const d = DIORAMAS.find(q => q.id === 'tsquare'), N = 260, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4), top = new THREE.Vector3();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 3.4, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts); VIG.objs.push(pts);
      const r = rng(1908), bits = Array.from({ length: N }, () => ({ a: r() * 6.283, u: 0.1 + r() * 0.9, h: r(), s: r() * 6, c: [[1, 0.8, 0.35], [1, 1, 0.9], [0.95, 0.35, 0.3], [0.45, 0.7, 1]][Math.floor(r() * 4)] }));
      const lab = vlabel('Iron and wood, 5 feet across, 100 bulbs', 'dio'), cnt = vlabel('10', 'big'), hur = vlabel('Hurrah for 1908!', 'big'); const T0 = 7.5, T1 = 17.5; let fired = 0;
      return t => {
        const p = clamp01((t - T0) / (T1 - T0)); BALL.p = p;
        if (d && d.root) { top.set(-1.4, 129.2 - 15.6 * p, -24); d.root.localToWorld(top); }
        const s = 0.0022; for (const L of [lab, cnt, hur]) { L.x = top.x; L.y = -top.z; L.h = top.y + 0.02; }
        lab.show = t > 3 && t < T0 && !!(d && d.rise > 0.95); const n = Math.ceil((1 - p) * 10); cnt.show = t >= T0 && t < T1; if (cnt.el.textContent !== String(n)) cnt.el.textContent = String(n); hur.show = t >= T1;
        if (!fired && t > T1 - 1.02) fired = C.fanfare ? (C.fanfare() || 1) : 1;
        const k = t - T1, live = k > 0 && k < 11;
        bits.forEach((b, i) => { const spread = 0.17 * b.u * (1 - Math.exp(-k * 1.6)), y0 = top.y + 0.05 * (1 - Math.exp(-k * 3)) * b.h - k * (0.022 + 0.014 * b.h), g = d && d.g ? d.g.position.y + 0.045 : 0; pos[i * 3] = top.x + Math.cos(b.a + Math.sin(k + b.s) * 0.1) * spread; pos[i * 3 + 1] = live ? Math.max(g, y0) : -20; pos[i * 3 + 2] = top.z + Math.sin(b.a) * spread; col[i * 4] = b.c[0]; col[i * 4 + 1] = b.c[1]; col[i * 4 + 2] = b.c[2]; col[i * 4 + 3] = live ? Math.min(1, (11 - k) / 3) : 0; });
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      };
    },
    async blackout(m, vs) {
      // November 9, 1965, 5:27 p.m.: the lights go out from the north; Staten Island and a corner of Brooklyn stay lit.
      // Power came back to Brooklyn first, by midnight, and to the whole city by about seven the next morning.
      const [cx, cy] = ll(-73.86, 40.90), a = vlabel('5:27 p.m.', 'big'), b = vlabel('More than 800,000 people stuck in the subway', 'dio'), c = vlabel('Staten Island stays lit', 'old'), d = vlabel('A bright full moon', 'old'), e = vlabel('Brooklyn has power again by midnight', 'dio'), f = vlabel('Nearly 7 a.m.: the whole city is back', 'dio');
      const put = (L, lon, lat, h, on) => { const [x, y] = ll(lon, lat); L.x = x; L.y = y; L.h = ground(x, y) + h; L.show = on; };
      return t => {
        const R = 33 * smooth(4.2, 9.5, t) - 13 * smooth(17, 20, t) - 24 * smooth(21.5, 25, t); look.blackout([cx, cy, R - 2.5]);
        put(a, -73.965, 40.775, 0.9, t > 3.2 && t < 8); put(b, -73.955, 40.715, 0.5, t > 9.8 && t < 17); put(c, -74.14, 40.595, 0.4, t > 9.8 && t < 17); put(d, -73.90, 40.835, 0.5, t > 11.5 && t < 17); put(e, -73.95, 40.645, 0.5, t > 17.6 && t < 21.6); put(f, -73.96, 40.765, 0.7, t > 24);
      };
    },
    async ellis(m, vs) {   // April 17, 1907, the busiest day of all: walk in with the newcomers, up the stairs and into the great hall
      const d = DIORAMAS.find(q => q.id === 'ellis'), l1 = vlabel('A barge brings families from their ship', 'dio'), l2 = vlabel('Doctors watch as everyone climbs the stairs', 'dio'), l3 = vlabel('The Registry Room: 200 feet long', 'dio'), l4 = vlabel('11,747 people in one day', 'big');
      const put = labelOn(d); ELLIS.t = 0; ELLIS.open = false;
      VIG.ride = { t0: 9.4, t1: 26.6, near: 0.0011, get: camPath(d, [[9.4, 30, -84, 25, 0, 6, 9], [12.4, 10, -50, 11, 0, 6, 8], [15, 0.4, -17, 4.6, 0, 8, 4.6], [17, 0.2, 2.4, 3.5, 0, 15, 6.4], [18.8, 0, 13.4, 8.1, 0, 30, 11.8], [20.6, -2, 21.5, 11.2, 4, 31, 12.6], [22.6, -13, 27, 14.6, 10, 17, 9.4], [25.6, -23.5, 30.2, 16.1, 12, 13, 8.2], [28, -24, 30.4, 16.2, 12, 13, 8.2]], 1.0) };
      return t => { ELLIS.t = t; ELLIS.open = t > 8.4; const ok = !!(d && d.rise > 0.95);
        put(l1, 15, -44, 11); put(l2, 0, 11, 9.6); put(l3, 8, 18, 14.2); put(l4, 0, 18, 46);
        l1.show = ok && t > 3.4 && t < 9.2; l2.show = ok && t > 13.4 && t < 17; l3.show = ok && t > 22.6 && t < 26; l4.show = ok && t > 28.2; };
    },
    async worldsfair(m, vs) {   // April 30, 1939: inside the Perisphere, then opening night, when Einstein threw the switch and blew the fuses
      const d = DIORAMAS.find(q => q.id === 'fair'), l1 = vlabel('Democracity: a town of the future', 'dio'), l2 = vlabel('Albert Einstein is lighting up the fair…', 'dio'), l3 = vlabel('Oops! A short circuit', 'big'), l4 = vlabel('The World of Tomorrow', 'big'), l5 = vlabel('Trylon', 'dio'), l6 = vlabel('Perisphere', 'dio');
      const put = labelOn(d), [fx, fy] = d.xy; FAIR.t = 0; FAIR.open = false; FAIR.rays = 0; FAIR.dark = false; let eve = 0, lit = 0;
      const show = skyShow(14, i => [40 + 150 * ((i * 0.618) % 1), -10 + 70 * ((i * 0.37) % 1), 95 + 60 * ((i * 0.77) % 1)], d, 0.055);
      VIG.ride = { t0: 6.2, t1: 33.5, near: 0.002, get: camPath(d, [[6.2, 66, -205, 66, 0, 0, 36], [9.6, 26, -86, 44, 0, 0, 31], [12.6, 9, -43, 43, 0, 1, 26], [15.4, -11, -33, 38, 2, 3, 23], [18.4, 18, -74, 40, -4, 2, 30], [22, 84, -270, 64, -14, 14, 58], [27.6, 122, -288, 76, 4, 14, 54], [33.5, 200, -236, 96, 74, 10, 22], [36, 206, -240, 98, 74, 10, 22]], 1.25) };
      return t => { FAIR.t = t; FAIR.open = t > 8 && t < 18.6; const ok = !!(d && d.rise > 0.95);
        if (!eve && t > 16.6) { eve = 1; look.goTo(2, 4.2); }
        FAIR.rays = t > 22.4 ? Math.min(10, 1 + Math.floor((t - 22.4) / 0.42)) : 0; FAIR.dark = t > 26.9 && t < 28.9; look.blackout(FAIR.dark ? [fx, fy, 2.3] : null);
        if (t > 28.9 && !lit) { lit = 1; if (C.fanfare) C.fanfare(); }
        show(t - 29.2);
        put(l1, 0, 0, 39); put(l2, -52, 24, 92); put(l3, -20, 0, 74); put(l4, 80, 20, 88); put(l5, -52, 24, 150); put(l6, 6, 0, 66);
        l5.show = l6.show = ok && t > 2.4 && t < 7; l1.show = ok && t > 11.2 && t < 17; l2.show = ok && t > 20.6 && t < 26.6; l3.show = ok && FAIR.dark; l4.show = ok && t > 31; };
    },
    async english(m, vs) {   // September 1664: four English warships, a stubborn director with a wooden leg, and a change of flags
      const d = DIORAMAS.find(q => q.id === 'dutch'), l1 = vlabel('Four English warships', 'dio'), l2 = vlabel('Peter Stuyvesant wants to fight. The people do not.', 'dio'), l3 = vlabel('New York', 'big'), l4 = vlabel('New Amsterdam', 'big');
      const put = (L, x, y, z) => { if (!d || !d.root) return; V.set(x, z, -y); d.root.localToWorld(V); L.x = V.x; L.y = -V.z; L.h = V.y; }; let fired = 0;
      return t => { DUTCH.t = t; const ok = !!(d && d.rise > 0.95);
        put(l1, -58, -40, 27); put(l2, FXD - 24, FYD - 34, 9.5); put(l3, FXD - 31, FYD - 31, 34); put(l4, FXD - 31, FYD - 31, 34);
        l1.show = ok && t > 4.5 && t < 10; l2.show = ok && t > 11.5 && t < 16; l4.show = ok && t > 12 && t < 19.4 && t > 16; l3.show = ok && t > 22.4;
        if (!fired && t > 21.2) fired = C.fanfare ? (C.fanfare() || 1) : 1; };
    },
    async ride110(m, vs) {   // September 1879: see the whole S, then climb aboard and ride it
      const d = DIORAMAS.find(q => q.id === 'curve'), F = DIO_FX.curve, la = vlabel('63 feet up, as high as a six-story building', 'dio'), lb = vlabel('All aboard!', 'big');
      const W = (x, y, z, out) => { out.set(x, z, -y); d.root.localToWorld(out); return out; }, p = new THREE.Vector3(), q = new THREE.Vector3(), T0 = 7.5, T1 = 25;
      const head = t => t < T0 ? 6 + 44 * t / T0 : 50 + (F.L - 14 - 50) * clamp01((t - T0) / (T1 - T0)) ** 0.96;
      VIG.ride = { t0: T0, t1: T1, get: t => {
        if (!d || !d.root) return null; const s = head(t) - 52, cl = v => Math.max(0, Math.min(F.L, v)), a = F.at(cl(s)), b = F.at(cl(s + 9)), c = F.at(cl(s + 62));
        const bx = a[0] + (s < 0 ? 0 : 0), by = a[1] + (s < 0 ? s : 0), hx = (a[0] + b[0]) / 2, hy = (by + b[1]) / 2;
        W(hx + Math.sin(a[2]) * 4.4, hy - Math.cos(a[2]) * 4.4, F.Z + 8.6, p); W(c[0] + Math.sin(c[2]) * 1.2, c[1] - Math.cos(c[2]) * 1.2, F.Z + 1.2, q); return { p, q };
      } };
      RIDE.s = head(0);
      return t => { RIDE.s = t < T1 + 3 ? head(t) + Math.max(0, t - T1) * 14 : null; const ok = !!(d && d.rise > 0.95);
        if (d && d.root) { const f = F.at(Math.max(0, Math.min(F.L, head(t)))); W(-20, -8, F.Z + 9, V); la.x = V.x; la.y = -V.z; la.h = V.y; W(0, 0, F.Z + 24, V); lb.x = V.x; lb.y = -V.z; lb.h = V.y; }
        la.show = ok && t > 2.6 && t < 6.8; lb.show = ok && t > 6.6 && t < 9.4; };
    },
    async pennopen(m, vs) {   // November 27, 1910: down among the trains first, then up and back to see the whole station
      const d = DIORAMAS.find(q => q.id === 'penn'), l1 = vlabel('Through trains from under the Hudson River', 'dio'), l2 = vlabel('100,000 people on day one', 'big');
      const put = (L, x, y, z) => { if (!d || !d.root) return; V.set(x, z, -y); d.root.localToWorld(V); L.x = V.x; L.y = -V.z; L.h = V.y; };
      PENN.crowd = true;
      return t => { const ok = !!(d && d.rise > 0.95); put(l1, -52, -17, -6.6); put(l2, 0, -17, 49.5); l1.show = ok && t > 3 && t < 9; l2.show = ok && t > 13.5; };
    },
    async pennfall(m, vs) {   // October 28, 1963: the first eagle comes down in the rain; then three years of demolition in twelve seconds, the trains running all the while
      const d = DIORAMAS.find(q => q.id === 'penn'), la = vlabel('The first eagle comes down', 'dio'), lb = vlabel('Picketers in black armbands watch in silence', 'dio'), yr = vlabel('1963', 'big'), le = vlabel('The trains never stop', 'dio');
      const put = (L, x, y, z) => { if (!d || !d.root) return; V.set(x, z, -y); d.root.localToWorld(V); L.x = V.x; L.y = -V.z; L.h = V.y; };
      PENN.y = 1963.83; PENN.eagle = 0;
      return t => {
        const ok = !!(d && d.rise > 0.95); PENN.eagle = t < 10.5 ? clamp01((t - 3) / 6.5) : null; PENN.y = t < 10.5 ? 1963.83 : 1963.83 + (1966.5 - 1963.83) * clamp01((t - 10.5) / 13);
        put(la, 121, 6.6, 33); put(lb, 134, -17, -10.5); put(yr, 0, -17, 51); put(le, -20, -17, -7);
        la.show = ok && t > 3.2 && t < 9.5; lb.show = ok && t > 4.5 && t < 10; yr.show = ok && t > 10.5; const s = String(Math.floor(PENN.y)); if (yr.el.textContent !== s) yr.el.textContent = s; le.show = ok && t > 20;
      };
    },
    async tall(m, vs) {
      const l = m.lm, prev = m.prev; const b = bs();
      const H = l.h[1], g0 = Math.max(0, HG(l.x, l.y)) * ST.exag / 1000;
      const ruler = vmesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x1c1b19 }));
      const tickG = new THREE.BoxGeometry(1, 1, 1); const ticks = new THREE.InstancedMesh(tickG, new THREE.MeshBasicMaterial({ color: 0x1c1b19 }), 20); ticks.frustumCulled = false; scene.add(ticks); VIG.objs.push(ticks);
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
  card.innerHTML = `<span class="mk"></span><h2></h2><p></p><div class="mbtns"><button class="btn mnext">Continue ▸</button><button class="btn ghost mread" aria-pressed="false"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M3 7.5v5h3l4 3.5V4L6 7.5z" fill="currentColor"/><path d="M12.5 7a4 4 0 010 6M14.7 4.8a7 7 0 010 10.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>Read to me</span></button><button class="btn ghost mmore">Read more</button><span class="mstory"><button class="btn ghost" data-lk="again">Another story</button><button class="btn ghost" data-lk="share">Share this one</button><button class="btn ghost" data-lk="end">End story</button></span></div><i class="mbar"><b></b></i>`;
  document.body.appendChild(card);
  card.querySelector('.mnext').onclick = () => endMoment();
  // read aloud: one sentence at a time, and the scene waits for the voice
  const voice = initVoice({ b64: C.b64, ver: C.ver }), readBtn = card.querySelector('.mread'); readBtn.hidden = !voice.ok;
  function showRead() { readBtn.setAttribute('aria-pressed', !!ST.read); readBtn.querySelector('span').textContent = ST.read ? 'Stop reading' : 'Read to me'; }
  function warmNext(m) { voice.warm(m.id); let b = null; for (const q of ALL) if (q.t > m.t && (!b || q.t < b.t) && (!C.momentIn || C.momentIn(q)) && (!C.inTour || C.inTour(q))) b = q; if (b) setTimeout(() => { if (ST.read) voice.warm(b.id); }, 6000); }
  function readNow() {
    const m = VIG.m; if (!m || !voice.ok) return; VIG.spoke = true; const p = card.querySelector('p'), S = [...p.querySelectorAll('span.s')]; if (C.hush) C.hush(true); document.body.classList.toggle('reading', S.length > 0);
    voice.read(m.title, S.length ? S.map(e => e.textContent) : voice.sentences(m.text), i => S.forEach((e, k) => e.classList.toggle('now', k === Math.max(0, i))), err => { if (C.hush) C.hush(false); document.body.classList.remove('reading'); if (err) { ST.read = false; showRead(); } }, m.id);
  }
  function hushRead() { const b = voice.busy(); voice.stop(); document.body.classList.remove('reading'); if (b && C.hush) C.hush(false); }
  function setRead(on) { ST.read = !!on; showRead(); if (C.savePlay) C.savePlay(); if (on) { voice.prime(); if (VIG.m) warmNext(VIG.m); readNow(); } else hushRead(); }
  readBtn.onclick = () => setRead(!ST.read);
  card.querySelector('.mmore').onclick = () => { const m = VIG.m; if (m) C.momentMore(m); };
  card.querySelector('p').addEventListener('click', () => card.classList.toggle('full'));   // phones show three lines; tap for the rest
  card.addEventListener('pointerenter', () => { VIG.paused = true; }); card.addEventListener('pointerleave', () => { VIG.paused = false; });
  const HANDS = { down: false, at: 0, p: new THREE.Vector3(), q: new THREE.Vector3(), b: 1, bp: new THREE.Vector3(), bq: new THREE.Vector3() };
  controls.addEventListener('start', () => { const c = VIG.cam; if (!c) return; if (!c.user) { HANDS.p.copy(camera.position); HANDS.q.copy(controls.target); } HANDS.down = true; HANDS.at = performance.now(); c.user = true; });
  controls.addEventListener('end', () => { HANDS.down = false; HANDS.at = performance.now(); const c = VIG.cam; if (c && camera.position.distanceTo(HANDS.p) + controls.target.distanceTo(HANDS.q) < 0.004 * camDist()) c.user = false; });
  const LOOK_AROUND = 3500;   // ms without touching the map before the scene's own camera comes back

  Object.assign(VIGNETTES, moreScenes({ THREE, C, scene, VIG, vlabel, vmesh, crowd, setInst, flush, ground, ll, rng, clamp01, smooth, SEGS, trackY, makePath, BR, bs, look, walkers, CLOTHES, HG, card, base: VIGNETTES, mobile: C.MOBILE, DIORAMAS, camPath }));
  Object.assign(DIO_FX, moreMiniatures({ look, THREE, setInst, setInstRoll, hideInst, runTrain, puffs, clamp01, smooth, mobile: C.MOBILE }));
  Object.assign(VIGNETTES, moreScenes2({ THREE, C, scene, VIG, vlabel, vmesh, crowd, setInst, flush, ground, ll, rng, clamp01, smooth, SEGS, trackY, makePath, BR, bs, look, walkers, CLOTHES, HG, card, base: VIGNETTES, mobile: C.MOBILE, DIORAMAS, camPath, puffs }));
  Object.assign(DIO_FX, moreMiniatures2({ look, THREE, setInst, setInstRoll, hideInst, runTrain, puffs, clamp01, smooth, mobile: C.MOBILE }));
  Object.assign(VIGNETTES, moreScenes3({ THREE, C, scene, VIG, vlabel, vmesh, clamp01, smooth, ll, ground, SEGS }));
  Object.assign(DIO_FX, moreMiniatures3({ look, THREE, setInst, setInstRoll, hideInst, runTrain, puffs, clamp01, smooth, makeCuts, stepCuts, mobile: C.MOBILE }));
  Object.assign(VIGNETTES, moreScenes4({ VIG, look, base: VIGNETTES }));
  Object.assign(DIO_FX, moreMiniatures4({ look, THREE, setInst, setInstRoll, hideInst, puffs, clamp01, mobile: C.MOBILE }));
  Object.assign(DIO_FX, moreMiniatures5({ look, THREE, setInst, setInstRoll, hideInst, puffs, runTrain, clamp01, mobile: C.MOBILE }));
  const tallMoments = [];
  { let best = null; for (const l of [...C.LMS].filter(l => l.h).sort((a, b) => a.done - b.done)) { if (!best || l.h[0] > best.h[0]) { if (/tallest/i.test(l.record || '') && !/Brooklyn/.test(l.record)) tallMoments.push({ t: l.done, id: 'tall-' + l.id, vig: 'tall', lm: l, prev: best, title: /Towers/.test(l.name) ? 'The Twin Towers top out' : `${/Church|^\d/.test(l.name) ? '' : 'The '}${l.name.replace(/ \(.*\)$/, '')} tops out`, text: `${l.record.replace(/, (\d{4})–(\d{4})/, ' from $1 to $2')}. ${/Towers/.test(l.name) ? 'They rise' : 'It rises'} ${l.h[0].toLocaleString()} feet (${l.h[1]} m)${best ? `, higher than ${/^(\d|One |St\.)/.test(best.name) ? '' : 'the '}${best.name.replace(/ \(.*\)$/, '')} (${best.h[0].toLocaleString()} ft)` : ''}.`, ll: null, xy: [l.x, l.y], dist: Math.max(1.3, 0.9 + l.h[1] * 0.0042), elev: 22, azim: 205 }); best = l; } } }
  const ALL = [...(C.MOMENTS || []), ...tallMoments].sort((a, b) => a.t - b.t);
  const momentById = Object.fromEntries(ALL.map(m => [m.id, m]));

  function nextMoment(y0, y1) { for (const m of ALL) if (y0 < m.t && y1 >= m.t && (!C.momentIn || C.momentIn(m)) && (!C.inTour || C.inTour(m))) return m; return null; }
  async function startMoment(m, opts = {}) {
    if (!m.story && C.storyOff) C.storyOff();   // a scene picked by hand ends a running story
    if (VIG.m) clearVig();
    look.borrow(m.light || m.snow != null || m.rain != null || m.fog != null || m.fall != null ? { light: m.light, snow: m.snow, storm: m.storm, rain: m.rain, fog: m.fog, fall: m.fall, blue: m.blue, dur: 2.6 } : null);
    VIG.m = m; VIG.t = 0; VIG.wait = 0; VIG.manual = !!opts.manual; VIG.paused = false; VIG.upd = null; VIG.ended = false; VIG.late = 0;
    if (ST.autoExag) C.setExag(C.exFor(m.dist || 2)); ST.holdExag = true;   // the ground takes its final height first, so nothing in the scene is left floating
    const P = m.up && innerHeight > innerWidth * 1.15 ? { ...m, ...m.up } : m;   // upright phones: another framing
    const [tx, ty] = P.xy || ll(...P.ll);
    const off = camera.position.clone().sub(controls.target), d0 = off.length();
    VIG.cam = { t: 0, dur: 2.6, x0: controls.target.x, y0: -controls.target.z, l0: Math.log(d0), az0: Math.atan2(off.x, -off.z), el0: Math.asin(Math.min(1, off.y / d0)),
      x1: tx, y1: ty, l1: Math.log(P.dist || 2), az1: (P.azim ?? 200) * Math.PI / 180, el1: (P.elev ?? 30) * Math.PI / 180, user: false };
    const c = VIG.cam; let da = c.az1 - c.az0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; c.az1 = c.az0 + da;
    c.hop = Math.min(Math.log(1.6), Math.max(0, Math.log(Math.hypot(tx - c.x0, ty - c.y0) * 1.1 / (1.3 * Math.max(d0, m.dist || 2)))) * 0.8);
    HANDS.b = 1; HANDS.down = false;
    if (ST.flat) { VIG.was2d = true; C.setFlat(false); }
    C.cancelFly();
    const dateTxt = m.date || C.fmtYear(m.t);
    card.querySelector('.mk').textContent = m.eyebrow || (m.vig === 'tall' ? 'A new record · ' : 'A big moment · ') + dateTxt;
    if (C.stopNo) { const n = C.stopNo(m); if (n) card.querySelector('.mk').textContent += ' · ' + n; }
    hushRead(); VIG.spoke = false; showRead(); card.classList.remove('ready'); if (ST.read) warmNext(m);
    card.querySelector('h2').textContent = m.title; { const p = card.querySelector('p'); p.textContent = m.words ? m.text : ''; if (!m.words) for (const s of voice.sentences(m.text)) { const e = document.createElement('span'); e.className = 's'; e.textContent = s; p.append(e); } }
    if (m.words) { const p = card.querySelector('p'), i0 = m.text.lastIndexOf(m.words[0]); let rest = m.text.slice(i0), h = []; p.textContent = m.text.slice(0, i0); for (const w of m.words) { const k = rest.indexOf(w); p.append(rest.slice(0, k)); const e = document.createElement('b'); e.className = 'w'; e.textContent = w; p.append(e); rest = rest.slice(k + w.length); } p.append(rest); }
    card.querySelector('.mmore').hidden = !C.momentHasMore(m);
    VIG.hold = (m.hold ?? Math.min(16, Math.max(10, m.text.length * 0.06))) / Math.max(0.6, ST.camSpeed || 1);
    card.classList.remove('full'); document.body.classList.add('inmoment');
    card.hidden = false; requestAnimationFrame(() => card.classList.add('on'));
    const vs = Math.max(3.4, Math.min(10, (m.dist || 2) * 4.6));
    // one scene at a time: if the last one was still loading when it was skipped, let it finish and clean up first
    const prev = VIG.pend; let done; VIG.pend = new Promise(r => { done = r; });
    try {
      if (prev) await Promise.race([prev, new Promise(r => setTimeout(r, 9000))]); const f = VIGNETTES[m.vig];
      if (f && VIG.m === m) { const u = await f(m, vs); if (VIG.m === m) VIG.upd = u; else { clearVigObjs(); VIG.ride = null; if (VIG.onClear) { try { VIG.onClear(); } catch (e) { } VIG.onClear = null; } } }
    } catch (e) { console.warn('vignette', m.vig, e); }
    done();
  }
  function clearVigObjs() { for (const o of VIG.objs) { scene.remove(o); } VIG.objs = []; for (const L of VIG.labels) L.el.remove(); VIG.labels = []; }
  function clearVig() {
    look.L.lampK = 1; clearVigObjs(); if (C.spotBoro) C.spotBoro(null); if (VIG.onClear) { try { VIG.onClear(); } catch (e) { } VIG.onClear = null; }
    if (VIG.m && VIG.m.vig === 'liberty') { libStage.p = null; libStage.green = null; if (libStage.root) libStage.root.scale.set(1, 1, 1); C.refreshLandmarks(); }
    if (VIG.m && VIG.m.vig === 'balldrop') BALL.p = null;
    PENN.y = null; PENN.eagle = null; PENN.crowd = false; RIDE.s = null; DUTCH.t = null; freeLook(false); ELLIS.t = null; ELLIS.open = false; FAIR.t = null; FAIR.open = false; FAIR.rays = 0; FAIR.dark = false; VIG.ride = null; look.L.sharp = false; look.L.near = 0;
    if (VIG.m && VIG.m.vig === 'tall') C.setLandmarkK(VIG.m.lm.id, null);
  }
  function endMoment() {
    if (!VIG.m) return;
    hushRead(); clearVig(); look.borrow(null); const m = VIG.m; VIG.m = null; VIG.cam = null; VIG.ended = true; ST.holdExag = false;
    card.classList.remove('on', 'ready'); document.body.classList.remove('inmoment'); setTimeout(() => { if (!VIG.m) card.hidden = true; }, 350);
    C.momentEnded(m, VIG.manual);
    if (VIG.was2d && !VIG.m) { VIG.was2d = false; C.setFlat(true); }
  }
  // the orbit controls never look level or upward, or come very close; a ride has to do both
  const LIM = { on: false, p: 0, d: 0 };
  function freeLook(on) { if (on === LIM.on) return; LIM.on = on; document.body.classList.toggle('riding', on); if (on) { LIM.p = controls.maxPolarAngle; LIM.d = controls.minDistance; controls.maxPolarAngle = Math.PI * 0.97; controls.minDistance = 0.01; } else { controls.maxPolarAngle = LIM.p; controls.minDistance = LIM.d; } }
  function updateMoment(now, dt) {
    if (!VIG.m) return;
    VIG.t += dt; if (VIG.m.dio && VIG.t > 2 && (VIG.wait || 0) < 12) { const q = DIORAMAS.find(o => o.id === VIG.m.dio); if (q && !(q.root && q.rise > 0.96)) { VIG.t = 2; VIG.wait = (VIG.wait || 0) + dt; } }   // hold until the miniature has loaded and risen
    const c = VIG.cam;
    if (c && c.user && !HANDS.down && performance.now() - HANDS.at > LOOK_AROUND) { c.user = false; HANDS.b = 0; HANDS.bp.copy(camera.position); HANDS.bq.copy(controls.target); }
    if (c && !c.user) {
      c.t = Math.min(1, c.t + dt / c.dur); const e = easeIO(c.t);
      let x = c.x0 + (c.x1 - c.x0) * e, y = c.y0 + (c.y1 - c.y0) * e;
      let d = Math.exp(c.l0 + (c.l1 - c.l0) * e + c.hop * Math.sin(Math.PI * e));
      let az = 0; const orb = VIG.m.orbit ?? 0.035; az = c.az0 + (c.az1 - c.az0) * e + Math.max(0, VIG.t - c.dur) * orb;
      let el = c.el0 + (c.el1 - c.el0) * e + (VIG.m.orbit ? Math.sin(Math.max(0, VIG.t - c.dur) * 0.3) * 0.06 : 0);
      if (VIG.m.pull) {   // later in the moment the camera pulls back to show more (and may move over)
        let [p0, p1, pd, plon, plat, pel, paz] = VIG.m.pull; if (VIG.m.mid && innerHeight > innerWidth * 1.15) { [plon, plat] = VIG.m.mid; pd *= 1.35; }   // upright phones: keep the subject in the middle
        const k = easeIO(clamp01((VIG.t - p0) / (p1 - p0)));
        if (k > 0) { const [px, py] = ll(plon, plat); x += (px - x) * k; y += (py - y) * k; d *= Math.exp(Math.log(pd / d) * k); if (pel != null) el += (pel * Math.PI / 180 - el) * k; if (paz != null) az += (paz - (VIG.m.azim ?? 200)) * Math.PI / 180 * k; }
      }
      const gyv = Math.max(0, gy(x, y)) + (VIG.m.lift || 0) * clamp01(c.t * 1.5);
      controls.target.set(x, gyv, -y);
      camera.position.set(x + d * Math.cos(el) * Math.sin(az), gyv + d * Math.sin(el), -y - d * Math.cos(el) * Math.cos(az));
      if (innerHeight > innerWidth * 1.15) {   // a phone held upright: the moment's card covers the lower half, so lift the subject into the top half
        const D = -0.2 * d * Math.tan(camera.fov * Math.PI / 360) * clamp01(c.t * 1.5);
        V.set(-Math.sin(el) * Math.sin(az), Math.cos(el), Math.sin(el) * Math.cos(az)).multiplyScalar(D);
        controls.target.add(V); camera.position.add(V);
      }
    }
    look.L.sharp = false; look.L.near = 0; let riding = false;
    const rd = VIG.ride; if (rd && rd.get.stay && VIG.t > rd.t1 - 0.6 && (voice.busy() || ST.wait)) VIG.late = VIG.t - (rd.t1 - 0.6);   // still reading, or waiting for a tap: stay with the last view
    const rt1 = rd ? rd.t1 + (VIG.late || 0) : 0;
    if (rd && c && !c.user && VIG.t > rd.t0 && VIG.t < rt1 + 2) {   // riding along: the camera leaves its usual path and comes back to it
      const r = VIG.ride.get(VIG.t), k = smooth(VIG.ride.t0, VIG.ride.t0 + 2.6, VIG.t) * (1 - smooth(rt1 - 0.6, rt1 + 2, VIG.t));
      if (r && k > 0) { const dir = r.q.clone().sub(r.p).normalize(), far = Math.max(r.far || 0.28, camera.position.distanceTo(controls.target) * (1 - k)); r.q.copy(r.p).addScaledVector(dir, far); camera.position.lerp(r.p, k); controls.target.lerp(r.q, k); look.L.sharp = k > 0.05; if (k > 0.02) { look.L.near = VIG.ride.near || 0; riding = true; } }
    }
    if (c && !c.user && HANDS.b < 1) { HANDS.b = Math.min(1, HANDS.b + dt / 1.8); const k = easeIO(HANDS.b); camera.position.lerpVectors(HANDS.bp, V.copy(camera.position), k); controls.target.lerpVectors(HANDS.bq, V.copy(controls.target), k); }   // glide back
    freeLook(riding);
    if (VIG.upd) { try { VIG.upd(VIG.t); } catch (e) { console.warn(e); VIG.upd = null; } }
    placeLabels();
    if (!VIG.paused && !(c && c.user)) {
      const left = VIG.hold - VIG.t, whole = ST.read && voice.has(VIG.m.id) ? Math.max(VIG.hold, voice.len(VIG.m.id) + 1.6) : VIG.hold; card.querySelector('.mbar b').style.width = Math.max(0, Math.min(100, VIG.t / whole * 100)) + '%';
      if (ST.read && !VIG.spoke && VIG.t > 1.2) readNow();
      if (left <= 0 && !voice.busy()) { if (ST.wait) card.classList.add('ready'); else endMoment(); }   // wait for the voice, or for a tap
    }
  }

  return {
    update(now, dt) {
      updateMoment(now, dt);
      if (CLOCK.stopAt == null) { updateTrains(now, dt); updateBoats(now, dt); } updateTrees(); updateBridges(); updateDioramas(now, dt);
    },
    voice, setRead, nextMoment, startMoment, endMoment, momentActive: () => !!VIG.m, momentQuiet: () => !!(VIG.m && VIG.m.quiet && VIG.t > 1.5), momentXY: () => VIG.m ? (VIG.m.xy || ll(...VIG.m.ll)) : null, moments: ALL, momentById,
    bridgeProfile, bridges: BR, trains: TR, trees: TREES, dioramas: DIORAMAS,
    seek: t => { if (VIG.m) { VIG.t = t; if (VIG.cam) VIG.cam.t = 1; } },
    boatGrid: () => BT.grid, laneAnchors: LANES,
    exportBoats: () => { const r4 = p => [+p[0].toFixed(4), +p[1].toFixed(4)]; return BT.built ? { v: 1, lanes: Object.fromEntries(Object.entries(BT.lanes).map(([k, P]) => [k, P.pts.map(r4)])), fer: BT.fer.map(f => ({ n: f.n, o: f.o, c: f.c, pts: f.path.pts.map(r4) })), docks: BT.docks.map(d => ({ x: +d.x.toFixed(4), y: +d.y.toFixed(4), h: +d.h.toFixed(3), v: d.v, o: d.o, c: d.c })) } : null; },
    debug: () => ({ m: VIG.m && VIG.m.id, t: VIG.t, hands: !!(VIG.cam && VIG.cam.user), mini: DIORAMAS.filter(d => d.rise > 0.9).map(d => d.id).join(), objs: VIG.objs.length, objInfo: VIG.objs.map(o => [o.type, o.count, o.visible, o.material && o.material.type, o.instanceMatrix && Array.from(o.instanceMatrix.array.slice(12, 15)).map(v => +v.toFixed(3))]), labels: VIG.labels.length, upd: !!VIG.upd, cam: VIG.cam && { t: VIG.cam.t, user: VIG.cam.user } }),
  };
}
