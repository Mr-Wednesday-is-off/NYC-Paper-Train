import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { initLife } from './life.js';
import { createMusic } from './music.js';
import { createLook } from './look.js';

{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MOBILE = matchMedia('(max-width: 820px)').matches || /Mobi|Android/i.test(navigator.userAgent);

// ---------------- geography (must match build scripts) ----------------
const BBOX = [-74.27, 40.49, -73.69, 40.92];
const LAT0 = (BBOX[1] + BBOX[3]) / 2, LON0 = (BBOX[0] + BBOX[2]) / 2;
const KX = 111.32 * Math.cos(LAT0 * Math.PI / 180), KY = 110.99;
const W = (BBOX[2] - BBOX[0]) * KX, H = (BBOX[3] - BBOX[1]) * KY;
const ll = (lon, lat) => [(lon - LON0) * KX, (lat - LAT0) * KY];
const Y0 = 1609, Y1 = 2026;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
function dy(s) {
  if (s == null) return 9999;
  s = String(s).replace('~', ''); const y = +s.slice(0, 4);
  if (s.length === 4) return y + 0.5;
  const m = +s.slice(5, 7);
  if (s.length === 7) return y + (m - 0.5) / 12;
  return y + (CUM[m - 1] + (+s.slice(8, 10)) - 0.5) / 365;
}
function fmtD(s) {
  if (s == null) return '';
  s = String(s); if (s[0] === '~') return 'c. ' + s.slice(1); if (s.length === 4) return s;
  const m = MONTHS[+s.slice(5, 7) - 1];
  if (s.length === 7) return `${m} ${s.slice(0, 4)}`;
  return `${m} ${+s.slice(8, 10)}, ${s.slice(0, 4)}`;
}

// ---------------- palettes ----------------
const OPS = {
  horse: ['#8b6d3f', 'Horse-drawn street railway'], steam: ['#7b5a3c', 'Steam excursion railroad'], bridge: ['#8a6a4a', 'Brooklyn Bridge railway'],
  mry: ['#a23b2a', 'Manhattan Railway (elevated)'], irt: ['#d63a2f', 'IRT'], city_irt: ['#d63a2f', 'City of New York — IRT Division'],
  bkel: ['#9c7a14', 'Brooklyn elevated companies'], brt: ['#e39a0d', 'BRT (Brooklyn Rapid Transit)'], bmt: ['#efbf0b', 'BMT'], city_bmt: ['#efbf0b', 'City of New York — BMT Division'],
  ind: ['#2b62c8', 'IND (city-owned)'], city_ind: ['#2b62c8', 'City of New York — IND Division'], mta: ['#2b62c8', 'MTA'],
  hm: ['#13897f', 'Hudson & Manhattan Railroad'], path: ['#13897f', 'PATH (Port Authority)'], sir: ['#6b3fa0', 'Staten Island Railway'],
  lirr: ['#8f98a0', 'Long Island Rail Road'], nyh: ['#8f98a0', 'New York & Harlem Railroad'], nyc: ['#8f98a0', 'New York Central'], hrrr: ['#8f98a0', 'Hudson River Railroad'],
  nh: ['#8f98a0', 'New Haven Railroad'], prr: ['#8f98a0', 'Pennsylvania Railroad'], pc: ['#8f98a0', 'Penn Central'], conrail: ['#8f98a0', 'Conrail'], mn: ['#8f98a0', 'Metro-North'],
  amtrak: ['#8f98a0', 'Amtrak'], nywb: ['#8f98a0', 'New York, Westchester & Boston'], airtrain: ['#4a4a4a', 'Port Authority AirTrain'], tram: ['#4a4a4a', 'Roosevelt Island Tramway'], park: ['#5d8f45', 'NYC Parks'],
};
const TRUNK = {
  '8av': '#0039A6', '6av': '#FF6319', xtown: '#6CBE45', canarsie: '#A7A9AC', nassau: '#996633', bway: '#FCCC0A', '7av': '#EE352E', lex: '#00933C',
  flush: '#B933AD', shuttle: '#808183', sir: '#1d4fa8', path: '#13897f', rail: '#8f98a0', el: '#8a2a22', airtrain: '#4a4a4a', park: '#5d8f45',
};
const TRUNK_NAMES = { '8av': '8 Av (A C E)', '6av': '6 Av (B D F M)', xtown: 'Crosstown (G)', canarsie: '14 St–Canarsie (L)', nassau: 'Nassau St (J Z)', bway: 'Broadway (N Q R W)', '7av': '7 Av (1 2 3)', lex: 'Lexington Av (4 5 6)', flush: 'Flushing (7)', shuttle: 'Shuttles (S)' };
const STRUCT_COL = { el: '#8a2a22', sub: '#2b62c8', open: '#2f8f8a', surf: '#c9a25a', emb: '#c9a25a' };
const LIFT = { el: 1, emb: 0.28, surf: 0.05, open: 0.02, sub: 0.02 };
const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// ---------------- state ----------------
const ST = {
  year: 1609, playing: false, speed: 1, exag: 14, autoExag: true, widthMul: 1, mode: 'auto', hi: -1, view: 'mta',
  lay: {
    mta: { lines: true, pillars: true, stations: true, ghosts: true, rail: true, cross: true, grid: true, built: true, limits: true, labels: true, spots: true, callouts: true, contours: true, buildings: false, landmarks: true, scans: false, markers: true, trains: true, trees: true, btex: true, highways: true },
    paper: { lines: false, pillars: true, stations: false, ghosts: true, rail: false, cross: true, grid: true, built: true, limits: true, labels: true, spots: true, callouts: true, contours: true, buildings: true, landmarks: true, scans: true, markers: true, trains: true, trees: true, btex: true, highways: true },
  },
};
try {
  const old = JSON.parse(localStorage.getItem('npt-layers') || 'null'); if (old) Object.assign(ST.lay.mta, old);
  const sv = JSON.parse(localStorage.getItem('npt-layers2') || 'null'); if (sv) { Object.assign(ST.lay.mta, sv.mta || {}); Object.assign(ST.lay.paper, sv.paper || {}); }
  const v = localStorage.getItem('npt-view'); if (v === 'paper' || v === 'mta') ST.view = v;
  const ly = parseFloat(localStorage.getItem('npt-year')); if (ly >= 1609 && ly <= 2027) ST.year = ly;   // first visit starts in 1609; after that, where you left off
} catch (e) {}
{ const q = new URLSearchParams(location.search); if (q.get('view') === 'paper' || q.get('view') === 'mta') ST.view = q.get('view'); if (q.get('year')) ST.year = +q.get('year') + 0.5; const b = q.get('borough'); ST.boro = typeof BOROUGHS !== 'undefined' && BOROUGHS[b] ? b : null; if (ST.boro && !q.get('view')) ST.view = 'paper'; }
ST.layers = ST.lay[ST.view];
const saveLayers = () => { try { localStorage.setItem('npt-layers2', JSON.stringify(ST.lay)); localStorage.setItem('npt-view', ST.view); } catch (e) {} };

// ---------------- loading ----------------
const lbar = $('#lbar'), lmsg = $('#lmsg');
let loaded = 0; const TOTAL = 1150000;
async function getJSON(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const rd = r.body.getReader(); const chunks = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); loaded += value.length; lbar.style.width = Math.min(98, loaded / TOTAL * 100) + '%'; lmsg.textContent = `Loading map data · ${(loaded / 1e6).toFixed(1)} MB`; }
  const all = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0)); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  return JSON.parse(new TextDecoder().decode(all));
}
function getImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }

const optJSON = url => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
Promise.all([getJSON('data/lines.json'), getJSON('data/world.json'), getImg('data/height.png'),
  optJSON('data/maps/manifest.json'), optJSON('data/bldg/manifest.json'), optJSON('data/terrain.json'), optJSON('data/highways.json'), optJSON('data/boroughs.json'),
  document.fonts.load('600 40px "Inter Tight"').catch(() => {}), document.fonts.load('italic 500 40px "EB Garamond"').catch(() => {})])
  .then(([L, Wd, him, MM, BM, TM, HWJ, BJ]) => start(L, Wd, him, MM, BM, TM, HWJ, BJ))
  .catch(err => { lmsg.textContent = 'Could not load the map data: ' + err.message; console.error(err); });

function start(L, WD, him, MM, BM, TM, HWJ, BJ) {
  let life = null;   // the living layer (trains, boats, trees, models, moments), set up once the scene exists
  // ---------- height field ----------
  const hc = document.createElement('canvas'); hc.width = him.width; hc.height = him.height;
  const hx = hc.getContext('2d', { willReadFrequently: true }); hx.drawImage(him, 0, 0);
  const hd = hx.getImageData(0, 0, hc.width, hc.height).data;
  const TW = hc.width, TH = hc.height, HF = new Float32Array(TW * TH);
  const HSC = (TM && TM.scale) || 500;   // metres = stored value / HSC
  for (let i = 0; i < TW * TH; i++) HF[i] = (hd[i * 4] * 256 + hd[i * 4 + 1]) / HSC;
  function hAt(x, y) {
    const u = (x + W / 2) / W * (TW - 1), v = (H / 2 - y) / H * (TH - 1);
    const i = Math.max(0, Math.min(TW - 2, Math.floor(u))), j = Math.max(0, Math.min(TH - 2, Math.floor(v)));
    const fu = Math.min(1, Math.max(0, u - i)), fv = Math.min(1, Math.max(0, v - j));
    const a = HF[j * TW + i], b = HF[j * TW + i + 1], c = HF[(j + 1) * TW + i], d = HF[(j + 1) * TW + i + 1];
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv;
  }
  let HG = hAt;   // ground height in metres; switches to the slab mesh's own surface once it exists
  const gy = (x, y) => HG(x, y) * ST.exag / 1000;
  const elH = () => 0.06 + 0.011 * ST.exag;

  // ---------- renderer / scene ----------
  const stage = $('#stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.05, 600);
  // 32° tall is a gentle lens on a wide screen, but on a phone held upright it leaves only ~15° across: everything
  // looks zoomed in and every camera move feels twitchy. In portrait, widen the lens so at least ~30° fits across.
  function fitLens() {
    const a = innerWidth / innerHeight;
    camera.aspect = a;
    camera.fov = a >= 1 ? 32 : Math.min(62, Math.max(32, 2 * Math.atan(Math.tan(15 * Math.PI / 180) / a) * 180 / Math.PI));
    camera.updateProjectionMatrix();
  }
  fitLens();
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 0.14; controls.maxDistance = 150;
  controls.maxPolarAngle = 1.42; controls.screenSpacePanning = false; controls.zoomSpeed = 1.2;
  const look = createLook({ renderer, scene, camera, controls, ST, MOBILE, W, H });
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(-38, 50, 21); sun.castShadow = true;
  const SM = MOBILE ? 2048 : 4096;
  sun.shadow.mapSize.set(SM, SM);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 160 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);
  const SUN_DIR = sun.position.clone().normalize(), LF = SUN_DIR.clone().negate(), LR = new THREE.Vector3(), LU = new THREE.Vector3();
  let shKey = '';
  const FS = { half: 0, c: new THREE.Vector3(), t: 0, n: 0, y: -1 };   // what the shadow map covers now, and when it was last drawn
  look.bindSun(sun, d => { SUN_DIR.copy(d); LF.copy(d).negate(); LR.crossVectors(LF, new THREE.Vector3(0, 1, 0)).normalize(); LU.crossVectors(LR, LF); shKey = ''; });
  look.applyNow();
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  function fitShadow(target, dist) {
    // keep the same shadow frame while the view stays well inside it, so shadows don't crawl and don't need redrawing
    const want = Math.min(36, Math.max(0.9, dist * 0.85));
    if (!(FS.half && FS.c.distanceTo(target) < FS.half * 0.16 && FS.half > want * 0.98 && FS.half < want * 1.5)) { FS.half = Math.min(36, want * 1.18); FS.c.copy(target); }
    const half = FS.half, texel = 2 * half / SM;
    let t = half >= 35 ? new THREE.Vector3(0, 0, 0) : FS.c.clone();
    const a = Math.round(t.dot(LR) / texel) * texel, b = Math.round(t.dot(LU) / texel) * texel, c = t.dot(LF);   // snap to shadow texels so edges don't crawl
    t = LR.clone().multiplyScalar(a).addScaledVector(LU, b).addScaledVector(LF, c);
    const key = a.toFixed(4) + b.toFixed(4) + half.toFixed(3); if (key === shKey) return false; shKey = key;
    sun.target.position.copy(t); sun.position.copy(t).addScaledVector(SUN_DIR, 70);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 70 + Math.max(40, half * 2.2) });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = texel * 1.2; sun.shadow.bias = -texel * 1.2 / (sun.shadow.camera.far - 1);
    sun.target.updateMatrixWorld(); return true;
  }

  // ---------- map canvases: a whole-city sheet plus a sharper inset for Manhattan & downtown Brooklyn ----------
  const C = { water: '#aebfca', ctx: '#e2ddd1', land: '#f2ece0', ink: '#2a2824' };
  function pathOf(polys) { const p = new Path2D(); for (const poly of polys) for (const ring of poly) { ring.forEach((pt, i) => i ? p.lineTo(pt[0], pt[1]) : p.moveTo(pt[0], pt[1])); p.closePath(); } return p; }
  function pathLine(pts) { const p = new Path2D(); pts.forEach((pt, i) => i ? p.lineTo(pt[0], pt[1]) : p.moveTo(pt[0], pt[1])); return p; }
  const P = {
    bor: Object.fromEntries(Object.entries(WD.land).map(([k, v]) => [k, pathOf(v)])),
    ctx: Object.values(WD.ctx).map(pathOf),
    bxW: pathOf(WD.bronxWest), bxE: pathOf(WD.bronxEast),
    fills: WD.fills.map(f => ({ ...f, p: pathOf(f.g) })),
    oldLand: WD.oldLand.map(f => ({ ...f, p: pathOf(f.g) })),
    oldWater: WD.oldWater.map(f => ({ ...f, p: f.poly ? pathOf(f.poly) : pathLine(f.line) })),
    places: WD.places.map(f => ({ ...f, p: f.poly ? pathOf(f.poly) : f.line ? pathLine(f.line) : null })),
    roads: WD.roads.map(r => ({ ...r, p: pathLine(r.line) })),
    ferries: FERRIES.map(([n, a, b, pts]) => ({ n, o: dy(a), c: dy(b), p: pathLine(pts.map(q => ll(...q))) })),
    tunnels: CROSSINGS.filter(c => c[1] === 'tunnel').map(([n, t, a, b, pts]) => ({ o: dy(a), c: dy(b), p: pathLine(pts.map(q => ll(...q))) })),
  };
  function makeSheet(x0, y0, x1, y1, pw, lineK) {
    const s = pw / (x1 - x0), ph = Math.round((y1 - y0) * s);
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph;
    const base = document.createElement('canvas'); base.width = pw; base.height = ph;
    const sh = { x0, y0, x1, y1, s, pw, ph, cv, ctx: cv.getContext('2d'), base, lk: lineK };
    const b = base.getContext('2d');
    b.fillStyle = C.water; b.fillRect(0, 0, pw, ph);
    b.setTransform(s, 0, 0, -s, -x0 * s, y1 * s);
    b.strokeStyle = 'rgba(40,70,90,.06)'; b.lineWidth = 0.012;
    for (let y = Math.floor(y0 / 0.09) * 0.09; y < y1; y += 0.09) { b.beginPath(); b.moveTo(x0, y); b.lineTo(x1, y); b.stroke(); }
    b.fillStyle = C.ctx; for (const p of P.ctx) b.fill(p, 'evenodd');
    b.fillStyle = C.land; for (const p of Object.values(P.bor)) b.fill(p, 'evenodd');
    b.strokeStyle = 'rgba(40,55,70,.45)'; b.lineWidth = 0.02 * lineK;
    for (const p of [...P.ctx, ...Object.values(P.bor)]) b.stroke(p);
    sh.tex = new THREE.CanvasTexture(cv); sh.tex.colorSpace = THREE.SRGBColorSpace; sh.tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return sh;
  }
  const CW = MOBILE ? 2560 : 4096;
  const sheetMain = makeSheet(-W / 2, -H / 2, W / 2, H / 2, CW, 1);
  const [dx0, dy0] = ll(-74.036, 40.674), [dx1, dy1] = ll(-73.924, 40.816);
  const sheetDet = makeSheet(dx0, dy0, dx1, dy1, MOBILE ? 1100 : 2048, 0.7);
  const mapTex = sheetMain.tex;

  // built-up raster
  const builtIm = new Image(); let builtVals = null; const BW = WD.built.w, BH = WD.built.h;
  const builtC = document.createElement('canvas'); builtC.width = BW; builtC.height = BH; const bctx = builtC.getContext('2d');
  const builtImg = bctx.createImageData(BW, BH);
  builtIm.onload = () => { const t = document.createElement('canvas'); t.width = BW; t.height = BH; const x = t.getContext('2d'); x.drawImage(builtIm, 0, 0); const d = x.getImageData(0, 0, BW, BH).data; builtVals = new Uint8Array(BW * BH); for (let i = 0; i < BW * BH; i++) builtVals[i] = d[i * 4]; mapDirty = true; };
  builtIm.src = 'data:image/png;base64,' + WD.built.png;
  let builtYear = -1;
  const builtTex = new THREE.DataTexture(new Uint8Array(BW * BH), BW, BH, THREE.RedFormat); builtTex.magFilter = builtTex.minFilter = THREE.LinearFilter; builtTex.needsUpdate = true; look.U.uBuiltT.value = builtTex;
  function updateBuilt(y) {
    if (!builtVals || builtYear === y) return; builtYear = y;
    const d = builtImg.data;
    for (let i = 0; i < BW * BH; i++) {
      const v = builtVals[i]; let a = 0;
      if (v !== 255) { a = Math.max(0, Math.min(1, (y - (1600 + v * 2)) / 8)); }
      d[i * 4] = 200; d[i * 4 + 1] = 118; d[i * 4 + 2] = 100; d[i * 4 + 3] = a * 50;
      builtTex.image.data[(BH - 1 - Math.floor(i / BW)) * BW + i % BW] = a * 255;
    }
    builtTex.needsUpdate = true;
    bctx.putImageData(builtImg, 0, 0);
  }
  function inCity(region, y) {
    if (y < 1625) return false;
    if (region === 'Manhattan') return true;
    if (region === 'bxW') return y >= 1874;
    if (region === 'bxE') return y >= 1895;
    return y >= 1898;
  }
  const REGS = [['Manhattan', P.bor.Manhattan], ['bxW', P.bxW], ['bxE', P.bxE], ['Brooklyn', P.bor.Brooklyn], ['Queens', P.bor.Queens], ['Staten Island', P.bor['Staten Island']]];
  // ---------- borough maps: one borough in full colour, the rest of the city as plain paper ----------
  const BKEYS = Object.keys(BOROUGHS), BM_W = 1240, BM_H = Math.round(BM_W * H / W);
  const boroIdx = (() => {   // which borough a spot belongs to, as a small raster
    const c = document.createElement('canvas'); c.width = BM_W; c.height = BM_H; const x = c.getContext('2d', { willReadFrequently: true }), k = BM_W / W;
    x.setTransform(k, 0, 0, -k, BM_W / 2, BM_H / 2); BKEYS.forEach((b, i) => { x.fillStyle = `rgb(${(i + 1) * 40},0,0)`; x.fill(P.bor[BOROUGHS[b].land], 'evenodd'); });
    const d = x.getImageData(0, 0, BM_W, BM_H).data, a = new Uint8Array(BM_W * BM_H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 200 ? Math.round(d[i * 4] / 40) : 0; return a;
  })();
  const boroAt = (x, y) => { const i = Math.round((x + W / 2) / W * BM_W), j = Math.round((H / 2 - y) / H * BM_H); return i < 0 || j < 0 || i >= BM_W || j >= BM_H ? null : BKEYS[boroIdx[j * BM_W + i] - 1] || null; };
  const boroNear = (x, y, pad) => { const s = new Set(), b = boroAt(x, y); if (b) s.add(b); for (const r of [pad * 0.5, pad]) for (let k = 0; k < 12; k++) { const q = boroAt(x + r * Math.cos(k * Math.PI / 6), y + r * Math.sin(k * Math.PI / 6)); if (q) s.add(q); } return s; };
  const inB = (x, y, pad = 0.3) => !ST.boro || boroNear(x, y, pad).has(ST.boro);
  const CITYWIDE = /Greater New York|Counties created|Blizzard|Sandy|Dual Contracts|Unification|Congestion|blackout|OMNY|MetroCard|Fifteen cents|fiscal crisis|Transit Authority|MTA/i;
  const evB = new Map();
  const evIn = e => { if (!ST.boro) return true; let b = evB.get(e); if (!b) { if (e[7]) b = new Set(e[7]); else if (e[5] == null || CITYWIDE.test(e[3])) b = new Set(BKEYS); else { const [x, y] = ll(e[5], e[6]); b = boroNear(x, y, /bridge|tunnel/.test(e[2]) ? 1.3 : 0.3); } evB.set(e, b); } return b.has(ST.boro); };
  const boroC = document.createElement('canvas'); boroC.width = BM_W; boroC.height = BM_H; const boroTex = new THREE.CanvasTexture(boroC); boroTex.colorSpace = THREE.NoColorSpace; boroTex.magFilter = THREE.LinearFilter; boroTex.minFilter = THREE.LinearFilter; boroTex.generateMipmaps = false;
  look.U.uBoroT = { value: boroTex }; look.U.uBoroOn = { value: 0 }; look.U.uBoroH = { value: new THREE.Vector2(W / 2, H / 2) };
  function paintBoro() {
    const x = boroC.getContext('2d'), k = BM_W / W; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, BM_W, BM_H); look.U.uBoroOn.value = ST.boro ? 1 : 0; if (!ST.boro) { boroTex.needsUpdate = true; return; }
    x.setTransform(k, 0, 0, -k, BM_W / 2, BM_H / 2); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 0.12; x.lineJoin = 'round'; const p = P.bor[BOROUGHS[ST.boro].land]; x.fill(p, 'evenodd'); x.stroke(p); boroTex.needsUpdate = true;
  }
  const boroBox = id => { let a = [1e9, 1e9, -1e9, -1e9]; for (const poly of WD.land[BOROUGHS[id].land]) for (const [x, y] of poly[0]) a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; return a; };
  const wallP = P.places.find(p => p.id === 'wall');
  const BW_KM = typeof BROADWAY_KM !== 'undefined' ? BROADWAY_KM : [];
  // today's expressways (OpenStreetMap), each drawn from its (approximate) opening year
  const HW = [];
  if (HWJ && typeof HIGHWAYS !== 'undefined') for (const r of HWJ.roads) {
    const rule = HIGHWAYS.find(h => h.re.test(r.name)); if (!rule) continue;
    const byYear = new Map();
    for (const line of r.lines) {
      let periods = rule.periods || [[rule.open, 9999]];
      if (rule.byLon) { const mid = line[Math.floor(line.length / 2)][0] / KX + LON0; periods = [[rule.byLon.find(([lon]) => mid >= lon)[1], 9999]]; }
      for (const [o, c] of periods) { const k = o + '|' + c; if (!byYear.has(k)) byYear.set(k, { name: r.name, o, c, moses: !!rule.moses, kind: r.kind, lines: [] }); byYear.get(k).lines.push(line); }
    }
    for (const h of byYear.values()) { const p = new Path2D(); for (const ln of h.lines) ln.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); h.p = p; HW.push(h); }
  }
  function drawSheet(sh, y) {
    const m = sh.ctx, s = sh.s, lk = sh.lk;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.drawImage(sh.base, 0, 0);
    m.setTransform(s, 0, 0, -s, -sh.x0 * s, sh.y1 * s);
    const k = W / 4096;  // km per main-sheet pixel
    const lw = n => n * k * lk;
    for (const [r, p] of REGS) if (!inCity(r, y)) { m.fillStyle = 'rgba(95,90,80,.10)'; m.fill(p, 'evenodd'); }
    if (ST.layers.built && builtVals) {
      m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.imageSmoothingEnabled = true; m.imageSmoothingQuality = 'high';
      m.drawImage(builtC, (-W / 2 - sh.x0) * s, (sh.y1 - H / 2) * s, W * s, H * s); m.restore();
    }
    for (const pl of P.places) {
      if (!pl.p || y < (pl.since ?? -1e9) || y >= (pl.until ?? 1e9)) continue;
      const kd = pl.kind;
      if (kd === 'park') { m.fillStyle = 'rgba(120,160,86,.55)'; m.fill(pl.p); m.strokeStyle = 'rgba(60,95,40,.6)'; m.lineWidth = lw(1.5); m.stroke(pl.p); }
      else if (kd === 'lawn') { m.fillStyle = 'rgba(150,190,110,.85)'; m.fill(pl.p); }
      else if (kd === 'reservoir') { m.fillStyle = C.water; m.fill(pl.p); m.strokeStyle = 'rgba(40,55,70,.5)'; m.lineWidth = lw(1.2); m.stroke(pl.p); }
      else if (kd === 'village') {
        m.save(); m.clip(pl.p); m.strokeStyle = 'rgba(120,70,40,.8)'; m.lineWidth = lw(1.6);
        const [cx, cy] = ll(-73.9695, 40.7845);
        for (let t = -0.8; t < 0.8; t += 0.05) { m.beginPath(); m.moveTo(cx + t - 0.6, cy - 0.6); m.lineTo(cx + t + 0.6, cy + 0.6); m.stroke(); }
        m.restore(); m.strokeStyle = 'rgba(120,70,40,.9)'; m.lineWidth = lw(2); m.stroke(pl.p);
      }
      else if (kd === 'field') {   // a potter's field: pale earth with rows of little marks
        m.save(); m.fillStyle = 'rgba(165,150,120,.38)'; m.fill(pl.p); m.clip(pl.p); m.strokeStyle = 'rgba(90,80,65,.45)'; m.lineWidth = lw(0.9);
        const r0 = pl.poly[0][0]; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const [qx, qy] of r0) { bx0 = Math.min(bx0, qx); by0 = Math.min(by0, qy); bx1 = Math.max(bx1, qx); by1 = Math.max(by1, qy); }
        m.beginPath(); for (let qy = by0; qy < by1; qy += 0.018) for (let qx = bx0 + ((qy * 97) % 0.01); qx < bx1; qx += 0.02) { m.moveTo(qx - 0.003, qy); m.lineTo(qx + 0.003, qy); m.moveTo(qx, qy - 0.002); m.lineTo(qx, qy + 0.005); } m.stroke();
        m.restore(); m.setLineDash([lw(3), lw(3)]); m.strokeStyle = 'rgba(90,80,65,.6)'; m.lineWidth = lw(1.2); m.stroke(pl.p); m.setLineDash([]);
      }
      else if (kd === 'parade') { m.fillStyle = 'rgba(205,180,125,.55)'; m.fill(pl.p); m.strokeStyle = 'rgba(150,120,70,.6)'; m.lineWidth = lw(1.3); m.stroke(pl.p); }
      else if (kd === 'building' || kd === 'building2') { m.fillStyle = kd === 'building' ? 'rgba(60,50,40,.88)' : 'rgba(110,95,80,.78)'; m.fill(pl.p); }
      else if (kd === 'fort') { m.strokeStyle = 'rgba(80,60,40,.9)'; m.lineWidth = lw(3); m.stroke(pl.p); }
    }
    if (ST.layers.grid && y >= 1811) {
      for (const g of WD.gridlines) {
        if (y < g.plan) continue;
        const built = y >= g.built;
        m.strokeStyle = built ? 'rgba(42,40,36,.5)' : 'rgba(42,40,36,.26)';
        m.lineWidth = lw(built ? (g.major ? 2.2 : 1.1) : 0.9);
        m.setLineDash(built ? [] : [lw(3), lw(5)]);
        m.beginPath(); for (const q of g.segs) { m.moveTo(q[0], q[1]); m.lineTo(q[2], q[3]); } m.stroke();
      }
      m.setLineDash([]);
    }
    for (const r of P.roads) if (y >= r.since && !(y >= 1811 && /^(Broadway|Bloomingdale)/.test(r.name))) { m.strokeStyle = 'rgba(120,80,40,.75)'; m.lineWidth = lw(2.4); m.stroke(r.p); }
    if (ST.layers.highways && HW.length && y >= 1925) {
      const ms = spotById.moses, moses = ST.spotlights !== false && ms && y >= ms.years[0] && y < ms.years[1] + 1;
      for (const pass of [0, 1]) for (const h of HW) {
        if (y < h.o || y >= h.c) continue;
        const wdt = h.kind === 'motorway' ? 3.4 : 2.7;
        if (!pass) { m.strokeStyle = 'rgba(250,247,240,.85)'; m.lineWidth = lw(wdt + 2.2); }
        else { m.strokeStyle = moses ? (h.moses ? 'rgba(196,84,30,.95)' : 'rgba(92,88,82,.45)') : (y - h.o < 2 ? 'rgba(206,120,50,.95)' : 'rgba(84,80,74,.8)'); m.lineWidth = lw(wdt); }
        m.lineCap = 'round'; m.stroke(h.p); m.lineCap = 'butt';
      }
    }
    if (y >= 1811 && BW_KM.length) {   // Broadway keeps its old diagonal across the grid
      const n = broadwayN(y);
      m.strokeStyle = 'rgba(150,88,36,.92)'; m.lineWidth = lw(3.4); m.lineCap = 'round'; m.lineJoin = 'round';
      m.beginPath(); for (let i = 0; i < n; i++) i ? m.lineTo(BW_KM[i][0], BW_KM[i][1]) : m.moveTo(BW_KM[i][0], BW_KM[i][1]); m.stroke(); m.lineCap = 'butt'; m.lineJoin = 'miter';
    }
    if (ST.layers.limits && y >= 1625) {
      m.strokeStyle = 'rgba(150,40,30,.6)'; m.lineWidth = lw(3); m.setLineDash([lw(14), lw(7)]);
      for (const [r, p] of REGS) if (inCity(r, y)) m.stroke(p);
      m.setLineDash([]);
    }
    for (const f of P.fills) if (y < f.year) { m.fillStyle = C.water; m.fill(f.p, 'evenodd'); }
    for (const f of P.oldLand) if (y < f.until) { m.fillStyle = C.land; m.fill(f.p); }
    for (const f of P.oldWater) {
      if (y >= f.until || (f.since && y < f.since)) continue;
      if (f.poly) { m.fillStyle = f.marsh ? 'rgba(130,160,120,.55)' : C.water; m.fill(f.p); if (!f.marsh) { m.strokeStyle = 'rgba(40,55,70,.5)'; m.lineWidth = lw(1.2); m.stroke(f.p); } }
      else { m.strokeStyle = C.water; m.lineCap = 'round'; m.lineWidth = f.w; m.stroke(f.p); m.lineCap = 'butt'; }
    }
    if (y >= 1653 && y < 1699) { m.strokeStyle = 'rgba(74,47,26,.8)'; m.lineWidth = Math.min(0.03, Math.max(0.012, lw(2.6))); m.stroke(wallP.p); }
    for (const f of P.ferries) { if (y < f.o || y >= f.c) continue; m.strokeStyle = 'rgba(30,50,70,.55)'; m.lineWidth = lw(2); m.setLineDash([lw(8), lw(7)]); m.stroke(f.p); m.setLineDash([]); }
    if (ST.layers.cross) for (const t of P.tunnels) { if (y < t.o || y >= t.c) continue; m.strokeStyle = 'rgba(110,60,30,.8)'; m.lineWidth = lw(3.5); m.setLineDash([lw(10), lw(6)]); m.stroke(t.p); m.setLineDash([]); }
    if (y >= 1811 && BW_KM.length && ST.layers.labels) {   // engrave Broadway's name along it
      const n = broadwayN(y);
      m.setTransform(1, 0, 0, 1, 0, 0); m.textAlign = 'center'; m.textBaseline = 'middle';
      for (const [i0, i1, name] of [[5, 6, 'BROADWAY'], [12, 14, 'BROADWAY'], [18, 21, y < 1868 ? 'BLOOMINGDALE ROAD' : y < 1899 ? 'THE BOULEVARD' : 'BROADWAY']]) {
        if (i1 >= n) continue;
        const a = BW_KM[i0], b = BW_KM[i1], X0 = (a[0] - sh.x0) * s, Y0 = (sh.y1 - a[1]) * s, X1 = (b[0] - sh.x0) * s, Y1b = (sh.y1 - b[1]) * s;
        let ang = Math.atan2(Y1b - Y0, X1 - X0); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
        const fs = 0.06 * s; if (fs < 5) continue;
        m.save(); m.translate((X0 + X1) / 2, (Y0 + Y1b) / 2); m.rotate(ang);
        m.font = `600 ${fs}px "Inter Tight", sans-serif`; if ('letterSpacing' in m) m.letterSpacing = (fs * 0.18) + 'px';
        m.lineWidth = fs * 0.35; m.strokeStyle = 'rgba(242,236,224,.9)'; m.fillStyle = 'rgba(120,66,24,.95)'; m.strokeText(name, 0, -fs * 0.9); m.fillText(name, 0, -fs * 0.9);
        m.restore();
      }
      if ('letterSpacing' in m) m.letterSpacing = '0px';
    }
    // engraved water names stay on the paper; place names are screen labels
    if (ST.layers.labels) {
      m.setTransform(1, 0, 0, 1, 0, 0); m.textAlign = 'center'; m.textBaseline = 'middle';
      for (const [t, lon, lat, a, b, kind, size] of LABELS) {
        if (kind !== 'water' || y < a || y >= b + 1) continue;
        const [x, yy] = ll(lon, lat); const fs = size * 30 * (s * k) ;
        const X = (x - sh.x0) * s, Yp = (sh.y1 - yy) * s;
        if (X < -400 || X > sh.pw + 400 || Yp < -200 || Yp > sh.ph + 200) continue;
        m.font = `italic 500 ${fs}px "EB Garamond", Georgia, serif`; if ('letterSpacing' in m) m.letterSpacing = (fs * 0.1) + 'px';
        m.lineWidth = fs * 0.2; m.strokeStyle = 'rgba(174,191,202,.8)'; m.fillStyle = 'rgba(35,60,80,.78)';
        m.strokeText(t, X, Yp); m.fillText(t, X, Yp);
      }
      if ('letterSpacing' in m) m.letterSpacing = '0px';
    }
    sh.tex.needsUpdate = true;
  }
  function broadwayN(y) { return y < 1868 ? 23 : y < 1899 ? 26 : BW_KM.length; }   // Bloomingdale Road to 117th; the Boulevard to 155th; one Broadway from 1899
  // distance to the shoreline (km, positive over water), as the shore stood in the year shown: it draws the water,
  // its shore lines, and the city lights reflected in it
  const SEA_W = MOBILE ? 640 : 1280, SEA_H = Math.round(SEA_W * H / W), seaC = document.createElement('canvas'); seaC.width = SEA_W; seaC.height = SEA_H;
  const seaX = seaC.getContext('2d', { willReadFrequently: true }), seaTex = new THREE.DataTexture(new Uint16Array(SEA_W * SEA_H), SEA_W, SEA_H, THREE.RedFormat, THREE.HalfFloatType);
  seaTex.magFilter = seaTex.minFilter = THREE.LinearFilter; look.U.uSea.value = seaTex; let seaKey = '';
  function updateSea(y) {
    const fills = P.fills.filter(f => y < f.year), old = P.oldLand.filter(f => y < f.until), ow = P.oldWater.filter(f => !f.marsh && y < f.until && !(f.since && y < f.since)), res = P.places.filter(p => p.kind === 'reservoir' && p.p && y >= (p.since ?? -1e9) && y < (p.until ?? 1e9));
    const key = [fills.length, old.length, ow.map(f => P.oldWater.indexOf(f)).join('.'), res.length].join('|'); if (key === seaKey) return; seaKey = key;
    const s = SEA_W / W, m = seaX; m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#fff'; m.fillRect(0, 0, SEA_W, SEA_H); m.setTransform(s, 0, 0, -s, W / 2 * s, H / 2 * s);
    m.fillStyle = '#000'; for (const p of [...P.ctx, ...Object.values(P.bor)]) m.fill(p, 'evenodd');
    m.fillStyle = '#fff'; for (const f of fills) m.fill(f.p, 'evenodd'); m.fillStyle = '#000'; for (const f of old) m.fill(f.p);
    m.fillStyle = m.strokeStyle = '#fff'; for (const f of ow) { if (f.poly) m.fill(f.p); else { m.lineWidth = Math.max(f.w, 1.6 / s); m.lineCap = 'round'; m.stroke(f.p); } } for (const p of res) m.fill(p.p);
    const d = m.getImageData(0, 0, SEA_W, SEA_H).data, n = SEA_W * SEA_H, a = new Float32Array(n), b = new Float32Array(n), R2 = Math.SQRT2;
    for (let i = 0; i < n; i++) { const c = d[i * 4] / 255; a[i] = c <= 0.02 ? 0 : c >= 0.98 ? 1e6 : c; b[i] = c >= 0.98 ? 0 : c <= 0.02 ? 1e6 : 1 - c; }   // a: distance into the water; b: distance into the land
    for (const q of [a, b]) {
      for (let j = 0; j < SEA_H; j++) for (let i = 0; i < SEA_W; i++) { const k = j * SEA_W + i; let v = q[k]; if (v < 1) continue; if (i) v = Math.min(v, q[k - 1] + 1); if (j) { v = Math.min(v, q[k - SEA_W] + 1); if (i) v = Math.min(v, q[k - SEA_W - 1] + R2); if (i < SEA_W - 1) v = Math.min(v, q[k - SEA_W + 1] + R2); } q[k] = v; }
      for (let j = SEA_H - 1; j >= 0; j--) for (let i = SEA_W - 1; i >= 0; i--) { const k = j * SEA_W + i; let v = q[k]; if (v < 1) continue; if (i < SEA_W - 1) v = Math.min(v, q[k + 1] + 1); if (j < SEA_H - 1) { v = Math.min(v, q[k + SEA_W] + 1); if (i < SEA_W - 1) v = Math.min(v, q[k + SEA_W + 1] + R2); if (i) v = Math.min(v, q[k + SEA_W - 1] + R2); } q[k] = v; }
    }
    const out = seaTex.image.data, HF16 = THREE.DataUtils.toHalfFloat, km = 1 / s;
    for (let j = 0; j < SEA_H; j++) for (let i = 0; i < SEA_W; i++) { const k = j * SEA_W + i, v = (a[k] - b[k]) * km * 0.5 * (a[k] > 0 && b[k] > 0 ? 1 : 2); out[(SEA_H - 1 - j) * SEA_W + i] = HF16(Math.max(-4, Math.min(4, v))); }
    seaTex.needsUpdate = true;
  }
  function drawMap(year) { updateSea(year); updateBuilt(Math.floor(year)); drawSheet(sheetMain, year); drawSheet(sheetDet, year); }

  // ---------- slab ----------
  const NX = MOBILE ? 230 : 400, NY = Math.round(NX * H / W);
  const slabGeo = new THREE.BufferGeometry();
  const nV = (NX + 1) * (NY + 1);
  const sPos = new Float32Array(nV * 3), sUv = new Float32Array(nV * 2), sH = new Float32Array(nV);
  for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
    const x = -W / 2 + i / NX * W, y = H / 2 - j / NY * H;
    sH[k] = hAt(x, y); sPos[k * 3] = x; sPos[k * 3 + 2] = -y; sUv[k * 2] = i / NX; sUv[k * 2 + 1] = 1 - j / NY;
  }
  const idx = new Uint32Array(NX * NY * 6);
  for (let j = 0, q = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6; }
  slabGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  slabGeo.setAttribute('uv', new THREE.BufferAttribute(sUv, 2));
  slabGeo.setAttribute('aH', new THREE.BufferAttribute(sH, 1));
  // sample the surface exactly as the mesh draws it, so lines, buildings and landmarks sit on the paper
  function meshH(x, y) {
    const u = (x + W / 2) / W * NX, v = (H / 2 - y) / H * NY;
    const i = Math.max(0, Math.min(NX - 1, Math.floor(u))), j = Math.max(0, Math.min(NY - 1, Math.floor(v)));
    const fu = Math.min(1, Math.max(0, u - i)), fv = Math.min(1, Math.max(0, v - j)), r = NX + 1;
    const a = sH[j * r + i], b = sH[j * r + i + 1], c = sH[(j + 1) * r + i], d = sH[(j + 1) * r + i + 1];
    return fu + fv <= 1 ? a + (b - a) * fu + (c - a) * fv : d + (c - d) * (1 - fu) + (b - d) * (1 - fv);
  }
  HG = meshH;
  slabGeo.setIndex(new THREE.BufferAttribute(idx, 1));
  const blankTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blankTex.needsUpdate = true;
  const scanU = { uScanA: { value: blankTex }, uScanB: { value: blankTex }, uScanDA: { value: blankTex }, uScanDB: { value: blankTex },
    uScanM: { value: 0 }, uScanAmt: { value: 0 }, uScanDetOn: { value: 0 }, uHalf: { value: new THREE.Vector2(W / 2, H / 2) },
    uSDet: { value: new THREE.Vector4(sheetDet.x0, sheetDet.y0, sheetDet.x1, sheetDet.y1) } };
  const slabMat = new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.96, metalness: 0 });
  let slabShader = null;
  slabMat.onBeforeCompile = sh => {
    sh.uniforms.uContour = { value: 1 };
    sh.uniforms.uDetail = { value: sheetDet.tex };
    sh.uniforms.uDet = { value: new THREE.Vector4(sheetDet.x0, sheetDet.y0, sheetDet.x1, sheetDet.y1) };
    Object.assign(sh.uniforms, scanU, look.U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; varying float vH; varying vec2 vXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = aH; vXZ = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uContour; uniform sampler2D uDetail; uniform vec4 uDet; varying float vH; varying vec2 vXZ;
uniform sampler2D uBoroT; uniform float uBoroOn; uniform vec2 uBoroH; uniform sampler2D uScanA, uScanB, uScanDA, uScanDB; uniform float uScanM, uScanAmt, uScanDetOn; uniform vec2 uHalf; uniform vec4 uSDet;
float hsh(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vno(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+1.),f.x),f.y);}
float paperH=0.;
` + look.terrain.head)
      .replace('#include <map_fragment>', `#include <map_fragment>
{ float du=(vXZ.x-uDet.x)/(uDet.z-uDet.x); float dv=(-vXZ.y-uDet.y)/(uDet.w-uDet.y);
  float de=min(min(du,1.-du),min(dv,1.-dv));
  if(de>0.){ vec4 dc=texture2D(uDetail,vec2(du,dv)); diffuseColor.rgb=mix(diffuseColor.rgb,dc.rgb,smoothstep(0.,.02,de)); } }
float scanCov = 0.0;
if (uScanAmt > 0.001) {
  vec2 suv = vec2((vXZ.x + uHalf.x) / (2.0 * uHalf.x), (-vXZ.y + uHalf.y) / (2.0 * uHalf.y));
  vec4 sa = texture2D(uScanA, suv), sb = texture2D(uScanB, suv);
  float du=(vXZ.x-uSDet.x)/(uSDet.z-uSDet.x); float dv=(-vXZ.y-uSDet.y)/(uSDet.w-uSDet.y);
  float de=min(min(du,1.-du),min(dv,1.-dv));
  if (uScanDetOn > 0.5 && de > 0.) { float k = smoothstep(0., .015, de); sa = mix(sa, texture2D(uScanDA, vec2(du,dv)), k); sb = mix(sb, texture2D(uScanDB, vec2(du,dv)), k); }
  float wa = sa.a * (1. - uScanM), wb = sb.a * uScanM, ws = wa + wb;
  if (ws > 0.002) {
    vec3 sc = (sa.rgb * wa + sb.rgb * wb) / ws;
    sc = mix(vec3(dot(sc, vec3(.3333))), sc, .74) * vec3(1.0, .975, .93);
    sc = mix(sc, vec3(.95, .93, .88), .1);
    scanCov = clamp(ws, 0., 1.) * uScanAmt;
    { float iu=(vXZ.x-uDet.x)/(uDet.z-uDet.x), iv=(-vXZ.y-uDet.y)/(uDet.w-uDet.y); float ie=smoothstep(0.,.05,min(min(iu,1.-iu),min(iv,1.-iv)));
      scanCov *= mix(mix(.4, 1., smoothstep(1., 3.2, uDist)), mix(.06, 1., smoothstep(1.5, 4.6, uDist)), ie); }   // right up close the old survey is only a blur: let the crisp drawn sheet through
    diffuseColor.rgb = mix(diffuseColor.rgb, sc, scanCov);
  }
}
if (uContour > 0.5 && vH > 1.0 && scanCov < 0.98) {
  float f = vH / 10.0; float w = max(fwidth(f), 1e-4);
  float d = abs(fract(f + 0.5) - 0.5);
  float l = 1.0 - smoothstep(0.0, w * 1.3, d);
  float f2 = vH / 50.0; float w2 = max(fwidth(f2), 1e-4);
  float l2 = 1.0 - smoothstep(0.0, w2 * 1.8, abs(fract(f2 + 0.5) - 0.5));
  diffuseColor.rgb *= 1.0 - (l * 0.09 + l2 * 0.12) * (1.0 - scanCov);
}
{ float bo=(1.-texture2D(uBoroT,vec2((vXZ.x+uBoroH.x)/(2.*uBoroH.x),(-vXZ.y+uBoroH.y)/(2.*uBoroH.y))).r)*uBoroOn; float bl=dot(diffuseColor.rgb,vec3(.3333)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.775,.72)*(.86+.2*bl),bo*.9); }
` + look.terrain.map + `
// paper: soft mottling and fine fibres at the scale of a tabletop model, faded out wherever
// they would be smaller than a pixel so nothing shimmers
{ vec2 pp = vXZ * 9.0; float fw = max(fwidth(pp.x), fwidth(pp.y));
  float mott = vno(vXZ * 1.1) * 0.6 + vno(vXZ * 2.9 + 7.0) * 0.4;
  float fa = vno(vec2(pp.x * 0.94 + pp.y * 0.34, pp.y * 0.94 - pp.x * 0.34) * vec2(1.0, 7.0));
  float fb = vno(vec2(pp.x * 0.5 - pp.y * 0.87, pp.y * 0.5 + pp.x * 0.87) * vec2(1.0, 7.0) + 3.1);
  float fineK = 1.0 - smoothstep(0.25, 0.8, fw);
  float tooth = (hsh(floor(pp * 4.0)) - 0.5) * (1.0 - smoothstep(0.06, 0.2, fw));
  paperH = ((fa + fb) * 0.5 - 0.5) * fineK;
  diffuseColor.rgb *= 0.986 + 0.022 * mott + 0.03 * paperH + 0.014 * tooth; }`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{ float k = 0.9; normal = normalize(normal + vec3(dFdx(paperH), dFdy(paperH), 0.0) * k); }`)
      .replace('#include <opaque_fragment>', look.terrain.light + '\n#include <opaque_fragment>');
    slabShader = sh;
  };
  const slab = new THREE.Mesh(slabGeo, slabMat); slab.receiveShadow = true; slab.castShadow = true; scene.add(slab);
  const SKIRT = 0.9;
  // skirt (stacked paper sheets)
  const sheetC = document.createElement('canvas'); sheetC.width = 4; sheetC.height = 64; {
    const s = sheetC.getContext('2d'); s.fillStyle = '#efe9dd'; s.fillRect(0, 0, 4, 64);
    for (let i = 0; i < 64; i += 4) { s.fillStyle = i % 16 === 0 ? 'rgba(0,0,0,.10)' : 'rgba(0,0,0,.05)'; s.fillRect(0, i, 4, 1); }
  }
  const sheetTex = new THREE.CanvasTexture(sheetC); sheetTex.wrapS = sheetTex.wrapT = THREE.RepeatWrapping; sheetTex.colorSpace = THREE.SRGBColorSpace;
  const skirtGeo = new THREE.BufferGeometry();
  const edges = [];
  for (let i = 0; i <= NX; i++) edges.push([-W / 2 + i / NX * W, -H / 2]);
  for (let j = 1; j <= NY; j++) edges.push([W / 2, -H / 2 + j / NY * H]);
  for (let i = NX - 1; i >= 0; i--) edges.push([-W / 2 + i / NX * W, H / 2]);
  for (let j = NY - 1; j >= 0; j--) edges.push([-W / 2, -H / 2 + j / NY * H]);
  // a stack of SHEETS cardstock sheets: each one's edge wanders a little in and out, with a shadowed notch between
  const SHEETS = 12, ROWS = 1 + SHEETS * 3;
  const skPos = new Float32Array(edges.length * ROWS * 3), skUv = new Float32Array(edges.length * ROWS * 2), skCol = new Float32Array(edges.length * ROWS * 3);
  const skIdx = [];
  for (let e = 0; e < edges.length - 1; e++) for (let r = 0; r < ROWS - 1; r++) { const a = e * ROWS + r, b = a + 1, c = a + ROWS, d = c + 1; skIdx.push(a, b, c, c, b, d); }
  const skOut = edges.map(([x, y]) => { const ox = Math.abs(x - W / 2) < 1e-6 ? 1 : Math.abs(x + W / 2) < 1e-6 ? -1 : 0, oy = Math.abs(y - H / 2) < 1e-6 ? 1 : Math.abs(y + H / 2) < 1e-6 ? -1 : 0; const l = Math.hypot(ox, oy) || 1; return [ox / l, oy / l]; });
  const skHash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const skNoise = (t, k) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return skHash(i, k) * (1 - u) + skHash(i + 1, k) * u; };
  skirtGeo.setAttribute('position', new THREE.BufferAttribute(skPos, 3));
  skirtGeo.setAttribute('uv', new THREE.BufferAttribute(skUv, 2));
  skirtGeo.setAttribute('color', new THREE.BufferAttribute(skCol, 3));
  skirtGeo.setIndex(skIdx);
  const skirt = new THREE.Mesh(skirtGeo, look.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { flood: 0.05 }));
  skirt.castShadow = true; skirt.receiveShadow = true; scene.add(skirt);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: 0.22, fog: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -SKIRT; floor.receiveShadow = true; scene.add(floor);
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const pad = 42;
    g.filter = 'blur(18px)'; g.fillStyle = 'rgba(40,32,22,.55)'; g.fillRect(pad, pad, 256 - pad * 2, 256 - pad * 2);
    const t = new THREE.CanvasTexture(c); const pool = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.42, H * 1.42), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = -SKIRT + 0.002; pool.renderOrder = -1; scene.add(pool); }

  function rebuildHeights() {
    const ex = ST.exag / 1000;
    for (let k = 0; k < nV; k++) sPos[k * 3 + 1] = sH[k] * ex;
    slabGeo.attributes.position.needsUpdate = true; slabGeo.computeVertexNormals(); slabGeo.computeBoundingSphere();
    let dist = 0;
    edges.forEach(([x, y], e) => {
      const top = hAt(x, y) * ex;
      if (e) dist += Math.hypot(x - edges[e - 1][0], y - edges[e - 1][1]);
      const [ox, oy] = skOut[e], st = SKIRT / SHEETS;
      const put = (r, z, out, shade) => { const i = e * ROWS + r; skPos.set([x + ox * out, z, -(y + oy * out)], i * 3); skUv.set([dist / 2, z], i * 2); const c = shade; skCol.set([0.937 * c, 0.914 * c, 0.867 * c], i * 3); };
      put(0, top, 0.012, 1.0);
      for (let k = 0; k < SHEETS; k++) {
        const z0 = -k * st, z1 = -(k + 1) * st, o = 0.006 + 0.03 * skNoise(dist * 0.9, k) + (k % 3) * 0.004, tone = 0.97 + 0.04 * skHash(k, 3);
        put(1 + k * 3, Math.min(z0, top) - st * 0.04, o, tone); put(2 + k * 3, z1 + st * 0.22, o, tone * 0.98); put(3 + k * 3, z1 + st * 0.02, o * 0.15 - 0.01, 0.8);
      }
    });
    skirtGeo.attributes.position.needsUpdate = true; skirtGeo.attributes.uv.needsUpdate = true; skirtGeo.attributes.color.needsUpdate = true; skirtGeo.computeVertexNormals(); skirtGeo.computeBoundingSphere();
    updateRibbonGround(); updatePillars(); updateCrossings(); stationDirty = true; look.groundTraffic();
  }

  // ---------- transit ribbons ----------
  const SEGS = L.segments, STNS = L.stations;
  const FAMS = LINEINFO.map((f, i) => ({ ...f, i, segs: [] }));
  function famOf(line) { for (const f of FAMS) if (f.match.includes(line)) return f; for (const f of FAMS) for (const m of f.match) if (line.startsWith(m)) return f; return null; }
  for (const s of SEGS) { let f = famOf(s.line); if (!f) { f = { name: s.line, match: [s.line], built: '', idea: '', facts: [], i: FAMS.length, segs: [] }; FAMS.push(f); } f.segs.push(s); s.fam = f; }
  for (const s of SEGS) {   // densify paths so ribbons follow the relief between stations
    const out = [];
    for (let i = 0; i < s.pts.length - 1; i++) { const a = s.pts[i], b = s.pts[i + 1]; out.push(a); const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15); for (let k = 1; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2], a[3]]); }
    out.push(s.pts[s.pts.length - 1]); s.pts = out;
  }
  for (const s of SEGS) {
    s.o = dy(s.open); s.c = dy(s.close); s.li = s.fam.i;
    s.rail = s.group === 'Commuter rail' || s.group === 'Parks';
    s.kmBy = { el: 0, sub: 0, surf: 0 };
    for (let i = 0; i < s.pts.length - 1; i++) {
      const a = s.pts[i], b = s.pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const st = a[2] === 'el' ? 'el' : (a[2] === 'sub' || a[2] === 'open') ? 'sub' : 'surf';
      s.kmBy[st] += d;
    }
    let mx = 0, my = 0; s.pts.forEach(p => { mx += p[0]; my += p[1]; }); s.mid = [mx / s.pts.length, my / s.pts.length];
    const xs = s.pts.map(p => p[0]), ys = s.pts.map(p => p[1]); s.bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  const stnById = Object.fromEntries(STNS.map(s => [s.id, s]));
  for (const s of STNS) { s.o = dy(s.open); s.c = dy(s.close); }

  // named pushes ("spotlights"): which segments each one built or closed, as a bitmask per segment
  const SPOT = (typeof SPOTLIGHTS !== 'undefined' ? SPOTLIGHTS : []).map((sp, i) => ({ ...sp, bit: 2 ** i }));
  const spotById = Object.fromEntries(SPOT.map(sp => [sp.id, sp]));
  function spotMatch(sp, s) {
    const m = sp.match; if (!m || s.rail) return false;
    if (m.struct && !s.pts.some(p => p[2] === m.struct)) return false;
    if (m.opened && !(s.o >= m.opened[0] && s.o < m.opened[1] + 1)) return false;
    if (m.closed && !(s.c >= m.closed[0] && s.c < m.closed[1] + 1)) return false;
    if (m.ops && !m.ops.includes(s.ops[0][1])) return false;
    if (m.names && !m.names.some(n => s.line.includes(n))) return false;
    return true;
  }
  for (const s of SEGS) s.spot = SPOT.reduce((a, sp) => a + (spotMatch(sp, s) ? sp.bit : 0), 0);
  let nRV = 0; for (const s of SEGS) nRV += s.pts.length * 2;
  const rPos = new Float32Array(nRV * 3), rPerp = new Float32Array(nRV * 2), rSide = new Float32Array(nRV), rOpen = new Float32Array(nRV), rClose = new Float32Array(nRV);
  const rT = new Float32Array(nRV), rDist = new Float32Array(nRV), rLift = new Float32Array(nRV), rWet = new Float32Array(nRV), rSeg = new Float32Array(nRV), rW = new Float32Array(nRV), rCol = new Float32Array(nRV * 3), rSpot = new Float32Array(nRV);
  const rIdx = []; const segVStart = [];
  {
    let v = 0;
    for (const s of SEGS) {
      segVStart.push(v);
      const pts = s.pts, n = pts.length; let tot = 0; const cum = [0];
      for (let i = 1; i < n; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(tot); }
      for (let i = 0; i < n; i++) {
        const p = pts[i]; const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        let dx = b[0] - a[0], dz = -(b[1] - a[1]); const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
        const px = -dz, pz = dx;
        for (const side of [-1, 1]) {
          rPos[v * 3] = p[0]; rPos[v * 3 + 2] = -p[1];
          rPerp[v * 2] = px; rPerp[v * 2 + 1] = pz; rSide[v] = side;
          rOpen[v] = s.o; rClose[v] = s.c; rT[v] = tot ? cum[i] / tot : 0; rDist[v] = cum[i];
          rLift[v] = LIFT[p[2]] ?? 0.02; rWet[v] = p[3]; rSeg[v] = s.li; rW[v] = s.rail ? 0.45 : 1; rSpot[v] = s.spot;
          v++;
        }
        if (i < n - 1) { const q = v - 2; rIdx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
      }
    }
  }
  const rGeo = new THREE.BufferGeometry();
  const BA = (a, n) => new THREE.BufferAttribute(a, n);
  rGeo.setAttribute('position', BA(rPos, 3)); rGeo.setAttribute('aPerp', BA(rPerp, 2)); rGeo.setAttribute('aSide', BA(rSide, 1));
  rGeo.setAttribute('aOpen', BA(rOpen, 1)); rGeo.setAttribute('aClose', BA(rClose, 1)); rGeo.setAttribute('aT', BA(rT, 1)); rGeo.setAttribute('aDist', BA(rDist, 1));
  rGeo.setAttribute('aLift', BA(rLift, 1)); rGeo.setAttribute('aWet', BA(rWet, 1)); rGeo.setAttribute('aSeg', BA(rSeg, 1)); rGeo.setAttribute('aW', BA(rW, 1)); rGeo.setAttribute('aColor', BA(rCol, 3)); rGeo.setAttribute('aSpot', BA(rSpot, 1));
  rGeo.setIndex(rIdx);
  const ribbonU = { uYear: { value: ST.year }, uWidth: { value: 0.2 }, uElH: { value: elH() }, uGhost: { value: 1 }, uHi: { value: -1 }, uRail: { value: 1 }, uSpot: { value: 0 }, uMask: { value: new THREE.Vector4() }, uMaskH: { value: new THREE.Vector3() }, ...look.lineFog.u };
  look.setMask(ribbonU);
  const ribbonMat = new THREE.ShaderMaterial({
    uniforms: ribbonU, transparent: true, side: THREE.DoubleSide, depthWrite: true,
    vertexShader: `uniform float uYear,uWidth,uElH,uHi,uRail,uSpot; uniform vec4 uMask; uniform vec3 uMaskH;
attribute vec2 aPerp; attribute float aSide,aOpen,aClose,aT,aDist,aLift,aWet,aSeg,aW,aSpot; attribute vec3 aColor;
varying vec3 vColor; varying float vT,vGrow,vCloseK,vDist,vWet,vSide,vDim,vLift,vRail,vRailW; varying vec2 vMXZ; ${look.lineFog.vHead}
void main(){
  float grow=clamp((uYear-aOpen)/0.55,0.,1.);
  float closeK=clamp((uYear-aClose)/0.6,0.,1.);
  vec3 p=position; float w=uWidth*aW*mix(1.,.55,closeK);
  p.x+=aPerp.x*aSide*w*.5; p.z+=aPerp.y*aSide*w*.5;
  float lift = closeK>=1. ? 0.0 : aLift*(1.-closeK);
  p.y+=0.012+lift*uElH+(aW<.9?-.003:0.);
  vMXZ=vec2(p.x,-p.z);
  vColor=aColor; vT=aT; vGrow=grow; vCloseK=closeK; vDist=aDist; vWet=aWet; vSide=aSide; vLift=aLift; vRail=(aW<.9?1.:0.)*(1.-uRail); vRailW=aW<.9?1.:0.;
  float inSpot=uSpot>.5?mod(floor(aSpot/uSpot+.5),2.):1.;
  vDim=uHi<0.?(inSpot>.5?0.:.5):(abs(aSeg-uHi)<.5?0.:1.); ${look.lineFog.v}
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,
    fragmentShader: `uniform float uGhost; ${look.lineFog.fHead} uniform vec4 uMask; uniform vec3 uMaskH;
varying vec3 vColor; varying float vT,vGrow,vCloseK,vDist,vWet,vSide,vDim,vLift,vRail,vRailW; varying vec2 vMXZ;
void main(){
  if(vRail>.5) discard;
  if(uMaskH.z>.5){ vec2 d=vMXZ-uMask.xy; if(abs(d.x*uMask.z+d.y*uMask.w)<uMaskH.x&&abs(-d.x*uMask.w+d.y*uMask.z)<uMaskH.y) discard; }
  if(vGrow<=0.||vT>vGrow+1e-4) discard;
  vec3 c=vColor; float a=1.;
  if(vCloseK>=.999){ if(uGhost<.5) discard; if(fract(vDist/.16)>.5) discard; c=vec3(.42,.40,.37); a=.42; }
  else if(vCloseK>0.){ a=1.-vCloseK*.6; }
  if(vWet>.5&&vLift<.5&&vCloseK<.999){ if(fract(vDist/.13)>.6) discard; c*=.82; }
  float e=abs(vSide); c*=mix(1.,vRailW>.5?.9:.62,smoothstep(.5,1.,e));
  if(vDim>.75){ c=mix(c,vec3(.78,.76,.72),.72); a*=.4; } else if(vDim>.25){ c=mix(c,vec3(.8,.78,.74),.55); a*=.5; }
  if(uNight>.01){ float mc=max(c.r,max(c.g,c.b))+1e-4; c=mix(c,mc*pow(c/mc,vec3(1.55)),uNight); }   // deepen the hue first, so bright orange stays orange
  if(vCloseK<.999&&vRailW<.5&&vDim<.25) c*=mix(1.-.7*uNight,1.+uNight*(1.-.55*smoothstep(.2,1.,e)),powL(vMXZ));   // the lines glow after dark
  else c*=1.-.45*uNight;
  gl_FragColor=vec4(c,a);
  ${look.lineFog.f}
}`,
  });
  const ribbons = new THREE.Mesh(rGeo, ribbonMat); ribbons.renderOrder = 2; ribbons.frustumCulled = false; scene.add(ribbons);
  function updateRibbonGround() {
    for (let v = 0; v < nRV; v++) { const x = rPos[v * 3], y = -rPos[v * 3 + 2]; rPos[v * 3 + 1] = rWet[v] > 0.5 ? 0 : gy(x, y); }
    rGeo.attributes.position.needsUpdate = true; ribbonU.uElH.value = elH();
  }
  function opAt(s, y) { let k = s.ops[0][1]; for (const [d, o] of s.ops) if (dy(d) <= y) k = o; return k; }
  function segColor(s, y) {
    const mode = ST.mode;
    if (mode === 'structure') return null;
    const op = opAt(s, y);
    const opColor = () => { if (op === 'mta') return s.group.startsWith('IRT') ? OPS.irt[0] : s.group.startsWith('BMT') ? OPS.bmt[0] : OPS.ind[0]; return (OPS[op] || ['#777'])[0]; };
    if (mode === 'operator') return opColor();
    if (mode === 'modern') return TRUNK[s.trunk] || opColor();
    // auto: operators until 1979, then trunk colors for lines still running
    if (y >= 1979 && TRUNK[s.trunk] && s.trunk !== 'el') return TRUNK[s.trunk];
    return opColor();
  }
  let colorKey = '';
  function updateColors(force) {
    const y = ST.year;
    const key = ST.mode + '|' + SEGS.map(s => opAt(s, y)).join(',') + '|' + (y >= 1979);
    if (!force && key === colorKey) return; colorKey = key;
    SEGS.forEach((s, si) => {
      const c = segColor(s, y); const v0 = segVStart[si], n = s.pts.length * 2;
      for (let k = 0; k < n; k++) {
        const v = v0 + k; let col;
        if (c) col = c; else { const st = s.pts[k >> 1][2]; col = s.rail ? '#7d8791' : STRUCT_COL[st] || '#888'; }
        const [r, g, b] = hex(col); rCol[v * 3] = r; rCol[v * 3 + 1] = g; rCol[v * 3 + 2] = b;
      }
    });
    rGeo.attributes.aColor.needsUpdate = true;
    if (typeof drawLegend === 'function') drawLegend();
  }

  // ---------- el pillars ----------
  const pil = [];
  for (const s of SEGS) {
    if (s.rail && s.line.indexOf('High Line') < 0) continue;
    const pts = s.pts; let acc = 0.15, tot = 0; const cum = [0];
    for (let i = 1; i < pts.length; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(tot); }
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]; const d = cum[i] - cum[i - 1];
      if (a[2] !== 'el' || b[2] !== 'el' || a[3] || b[3]) continue;
      while (acc < cum[i]) { const t = (acc - cum[i - 1]) / (d || 1); if (t >= 0) pil.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, s.o + (tot ? acc / tot : 0) * 0.55, s.c]); acc += 0.28; }
    }
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pGeo = new THREE.InstancedBufferGeometry(); pGeo.index = box.index; pGeo.attributes.position = box.attributes.position; pGeo.attributes.normal = box.attributes.normal;
  const iBase = new Float32Array(pil.length * 3), iOpen = new Float32Array(pil.length), iClose = new Float32Array(pil.length);
  pil.forEach((p, i) => { iOpen[i] = p[2]; iClose[i] = p[3]; });
  pGeo.setAttribute('iBase', new THREE.InstancedBufferAttribute(iBase, 3)); pGeo.setAttribute('iOpen', new THREE.InstancedBufferAttribute(iOpen, 1)); pGeo.setAttribute('iClose', new THREE.InstancedBufferAttribute(iClose, 1));
  pGeo.instanceCount = pil.length;
  const pilU = { uYear: ribbonU.uYear, uElH: ribbonU.uElH, uWidth: ribbonU.uWidth, uMask: ribbonU.uMask, uMaskH: ribbonU.uMaskH, ...look.lineFog.u };
  const pillars = new THREE.Mesh(pGeo, new THREE.ShaderMaterial({
    uniforms: pilU,
    vertexShader: `uniform float uYear,uElH,uWidth; uniform vec4 uMask; uniform vec3 uMaskH; attribute vec3 iBase; attribute float iOpen,iClose; varying float vS; ${look.lineFog.vHead}
void main(){ float vis=step(iOpen,uYear);
 if(uMaskH.z>.5){ vec2 d=vec2(iBase.x-uMask.x,-iBase.z-uMask.y); float mu=d.x*uMask.z+d.y*uMask.w, mv=-d.x*uMask.w+d.y*uMask.z; if(abs(mu)<uMaskH.x&&abs(mv)<uMaskH.y) vis=0.; } float ck=clamp((uYear-iClose)/0.6,0.,1.); float h=uElH*(1.-ck)*vis;
 vec3 p=position; float s=uWidth*.22*vis*(1.-ck); p.x*=s; p.z*=s; p.y=(p.y+.5)*h+0.006; p+=iBase;
 vS=.55+.45*max(dot(normal,normalize(vec3(-.5,.75,-.4))),0.); ${look.lineFog.v} gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying float vS; ${look.lineFog.fHead} void main(){ gl_FragColor=vec4(vec3(.25,.23,.21)*vS*(1.-.6*uNight),1.); ${look.lineFog.f} }`,
  }));
  pillars.frustumCulled = false; scene.add(pillars);
  function updatePillars() { pil.forEach((p, i) => { iBase[i * 3] = p[0]; iBase[i * 3 + 1] = gy(p[0], p[1]); iBase[i * 3 + 2] = -p[1]; }); pGeo.attributes.iBase.needsUpdate = true; }

  // ---------- stations ----------
  const stGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
  const stMatOf = (color, night) => {   // station dots: softer at night, and out of the way of a raised miniature
    const m = new THREE.MeshBasicMaterial({ color });
    m.onBeforeCompile = sh => {
      sh.uniforms.uMask = ribbonU.uMask; sh.uniforms.uMaskH = ribbonU.uMaskH; sh.uniforms.uNight = look.U.uNight;
      sh.vertexShader = 'varying vec2 vStP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 sw=modelMatrix*instanceMatrix*vec4(transformed,1.); vStP=vec2(sw.x,-sw.z); }');
      sh.fragmentShader = 'uniform float uNight; uniform vec4 uMask; uniform vec3 uMaskH; varying vec2 vStP;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if(uMaskH.z>.5){ vec2 d=vStP-uMask.xy; if(abs(d.x*uMask.z+d.y*uMask.w)<uMaskH.x&&abs(-d.x*uMask.w+d.y*uMask.z)<uMaskH.y) discard; }')
        .replace('#include <color_fragment>', `#include <color_fragment>\n  diffuseColor.rgb*=mix(vec3(1.),${night},uNight);`);
    };
    m.customProgramCacheKey = () => 'stn' + night; return m;
  };
  const stMesh = new THREE.InstancedMesh(stGeo, stMatOf(0xffffff, 'vec3(.62,.58,.5)'), STNS.length);
  const stRim = new THREE.InstancedMesh(stGeo, stMatOf(0x1c1b19, 'vec3(1.)'), STNS.length);
  stMesh.frustumCulled = stRim.frustumCulled = false; stMesh.renderOrder = 4; stRim.renderOrder = 3; scene.add(stRim); scene.add(stMesh);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), SC = new THREE.Vector3();
  let stationDirty = true, lastStW = 0;
  const stationPos = STNS.map(() => new THREE.Vector3());
  function stVisible(s, y) { if (y < s.o + 0.3 || y >= s.c) return false; if (s.gap && y >= dy(s.gap[0]) && y < dy(s.gap[1])) return false; return true; }
  function updateStations() {
    const y = ST.year, w = ribbonU.uWidth.value, eh = elH();
    STNS.forEach((s, i) => {
      const lift = s.st === 'el' ? eh : 0;
      const g = gy(s.x, s.y);
      stationPos[i].set(s.x, g + lift + 0.03, -s.y);
      const vis = ST.layers.stations && stVisible(s, y);
      const r = vis ? w * 0.42 : 0;
      SC.set(r, vis ? 0.018 : 0, r); V3.set(s.x, g + lift + 0.026, -s.y); M4.compose(V3, Q, SC); stMesh.setMatrixAt(i, M4);
      SC.set(r * 1.45, vis ? 0.012 : 0, r * 1.45); V3.y -= 0.004; M4.compose(V3, Q, SC); stRim.setMatrixAt(i, M4);
    });
    stMesh.instanceMatrix.needsUpdate = true; stRim.instanceMatrix.needsUpdate = true; stationDirty = false; lastStW = w;
  }

  // ---------- bridges & tunnels (3D) ----------
  const crossGroup = new THREE.Group(); scene.add(crossGroup);
  const crossU = { uYear: ribbonU.uYear, uWidth: ribbonU.uWidth, uMask: ribbonU.uMask, uMaskH: ribbonU.uMaskH, ...look.lineFog.u };
  const CR = CROSSINGS.map(([name, type, o, c, pts, fact]) => ({ name, type, o: dy(o), c: dy(c), open: o, close: c, fact, pts: pts.map(p => ll(...p)) }));
  const crossMat = new THREE.ShaderMaterial({
    uniforms: crossU, transparent: true, side: THREE.DoubleSide,
    vertexShader: `uniform float uYear,uWidth; attribute float aOpen,aClose,aT,aSide,aTun; attribute vec2 aPerp; varying float vG,vC,vT,vS,vTun,vD; varying vec2 vXZ; attribute float aDist; ${look.lineFog.vHead}
void main(){ vG=clamp((uYear-aOpen)/.5,0.,1.); vC=step(aClose,uYear); vT=aT; vS=aSide; vTun=aTun; vD=aDist; vec3 p=position; vXZ=vec2(p.x,-p.z); float w=uWidth*(aTun>.5?.6:.7);
 p.x+=aPerp.x*aSide*w*.5; p.z+=aPerp.y*aSide*w*.5; ${look.lineFog.v} gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying float vG,vC,vT,vS,vTun,vD; varying vec2 vXZ; uniform vec4 uMask; uniform vec3 uMaskH; ${look.lineFog.fHead} void main(){ if(vG<=0.||vT>vG||vC>.5) discard; if(uMaskH.z>.5){ vec2 d=vXZ-uMask.xy; if(abs(d.x*uMask.z+d.y*uMask.w)<uMaskH.x&&abs(-d.x*uMask.w+d.y*uMask.z)<uMaskH.y) discard; } vec3 c=vTun>.5?vec3(.47,.27,.14):vec3(.36,.34,.31);
 if(vTun>.5&&fract(vD/.12)>.55) discard; c*=mix(1.,.7,smoothstep(.5,1.,abs(vS)))*(1.-.5*uNight); gl_FragColor=vec4(c,1.); ${look.lineFog.f} }`,
  });
  let crossGeo = null;
  function updateCrossings() {
    const pos = [], perp = [], side = [], op = [], cl = [], tt = [], tun = [], dist = [], index = [];
    let v = 0;
    for (const c of CR) {
      const dense = [];
      for (let i = 0; i < c.pts.length - 1; i++) { const a = c.pts[i], b = c.pts[i + 1]; const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)); for (let k = 0; k < n; k++) dense.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      dense.push(c.pts[c.pts.length - 1]);
      let tot = 0; const cum = [0]; for (let i = 1; i < dense.length; i++) { tot += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]); cum.push(tot); }
      const g0 = gy(...dense[0]), g1 = gy(...dense[dense.length - 1]);
      const arch = c.type === 'bridge' ? 0.05 + Math.min(0.5, tot * 0.12) + elH() * 0.4 : 0;
      const prof = life && c.type === 'bridge' ? life.bridgeProfile(c) : null;
      const uOf = p => prof ? (p[0] - prof.cx) * prof.ux + (p[1] - prof.cy) * prof.uy : 0;
      const uA = uOf(dense[0]), uB = uOf(dense[dense.length - 1]);
      let prev = false;
      dense.forEach((p, i) => {
        const t = tot ? cum[i] / tot : 0; const a = dense[Math.max(0, i - 1)], b = dense[Math.min(dense.length - 1, i + 1)];
        let dx = b[0] - a[0], dz = -(b[1] - a[1]); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        let yb = c.type === 'bridge' ? (g0 + (g1 - g0) * t) + Math.sin(Math.PI * t) * arch + 0.03 : Math.max(gy(...p), 0) + 0.02;
        if (prof) {   // the model carries the middle; the ribbon only ramps up to its deck
          const u = uOf(p), au = Math.abs(u);
          if (au < prof.half - 0.004) { prev = false; return; }
          const endU = (u < 0) === (uA < 0) ? Math.abs(uA) : Math.abs(uB), g = (u < 0) === (uA < 0) ? g0 : g1;
          const k = endU > prof.half ? Math.max(0, Math.min(1, (endU - au) / (endU - prof.half))) : 1;
          yb = g + (prof.deck - g) * k + 0.004;
        }
        for (const sd of [-1, 1]) { pos.push(p[0], yb, -p[1]); perp.push(-dz, dx); side.push(sd); op.push(c.o); cl.push(c.c); tt.push(t); tun.push(c.type === 'tunnel' ? 1 : 0); dist.push(cum[i]); v++; }
        if (prev) { const q = v - 4; index.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
        prev = true;
      });
    }
    if (crossGeo) crossGeo.dispose();
    crossGeo = new THREE.BufferGeometry();
    crossGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); crossGeo.setAttribute('aPerp', new THREE.Float32BufferAttribute(perp, 2));
    crossGeo.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); crossGeo.setAttribute('aOpen', new THREE.Float32BufferAttribute(op, 1));
    crossGeo.setAttribute('aClose', new THREE.Float32BufferAttribute(cl, 1)); crossGeo.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1));
    crossGeo.setAttribute('aTun', new THREE.Float32BufferAttribute(tun, 1)); crossGeo.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
    crossGeo.setIndex(index);
    crossGroup.clear(); const m = new THREE.Mesh(crossGeo, crossMat); m.frustumCulled = false; m.renderOrder = 1; crossGroup.add(m);
  }
  // the wall (1653–1699), drawn as a raised palisade
  const wallPl = WD.places.find(p => p.id === 'wall');
  const wallMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.9, side: THREE.DoubleSide }));
  wallMesh.castShadow = true; scene.add(wallMesh);
  function updateWall() {
    const pos = [], index = []; const pts = wallPl.line;
    pts.forEach((p, i) => { const g = gy(p[0], p[1]); pos.push(p[0], g, -p[1], p[0], g + 0.02 + 0.0035 * ST.exag, -p[1]); if (i) { const q = (i - 1) * 2; index.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } });
    wallMesh.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); wallMesh.geometry = g;
  }

  // ---------- scanned USGS maps (Paper map view) ----------
  const ERAS_M = (MM && MM.eras || []).filter(e => e.files);
  const scanTex = new Map();
  let scanDirty = true, scanKey = '', scanInfo = { label: '', loading: false, era: null };
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  function loadScan(file) {
    let e = scanTex.get(file); if (e) return e;
    e = { tex: null, failed: false }; scanTex.set(file, e);
    new THREE.TextureLoader().load(`data/maps/${file}?v=${MM.built || ''}`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; e.tex = t; scanDirty = true; }, undefined, () => { e.failed = true; scanDirty = true; });
    return e;
  }
  const scanFiles = era => era ? [MOBILE ? era.files.half : era.files.full, MOBILE ? era.files.det_half : era.files.det] : [];
  // Sharper close-ups: the 2 x 2 block of grid tiles around the view, stitched into one texture per era.
  const GRID = MM && MM.grid && MM.grid.n ? MM.grid : null;
  const GTW = GRID ? (MOBILE ? GRID.size[0] / 2 : GRID.size[0]) : 0, GTH = GRID ? Math.round(MOBILE ? GRID.size[1] / 2 : GRID.size[1]) : 0;
  const gImg = new Map();   // file -> {img, ok, failed, t}
  const gComp = new Map();  // era id -> {canvas, tex, blk}
  let gBlk = null;
  function gridImg(file) {
    let e = gImg.get(file); if (e) { e.t = performance.now(); return e; }
    e = { img: new Image(), ok: false, failed: false, t: performance.now() }; gImg.set(file, e);
    e.img.onload = () => { e.ok = true; scanDirty = true; }; e.img.onerror = () => { e.failed = true; scanDirty = true; };
    e.img.src = `data/maps/${file}?v=${GRID.built || ''}`;
    if (gImg.size > 20) { const old = [...gImg.entries()].sort((a, b) => a[1].t - b[1].t).slice(0, gImg.size - 20); for (const [f] of old) gImg.delete(f); }
    return e;
  }
  function gridBlock() {
    const n = GRID.n, tx = controls.target.x, ty = -controls.target.z;
    const u = (tx + W / 2) / (W / n), v = (H / 2 - ty) / (H / n);
    let i0 = Math.max(0, Math.min(n - 2, Math.floor(u - 0.5))), j0 = Math.max(0, Math.min(n - 2, Math.floor(v - 0.5)));
    if (gBlk && Math.abs(u - (gBlk[0] + 1)) < 1.2 && Math.abs(v - (gBlk[1] + 1)) < 1.2) [i0, j0] = gBlk;   // hysteresis
    gBlk = [i0, j0]; return gBlk;
  }
  function gridComp(era, blk) {
    const list = GRID.tiles[era.id]; if (!list || !list.length) return null;
    const key = blk.join('_');
    let c = gComp.get(era.id);
    if (c && c.blk === key) return c.tex;
    const cells = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [blk[0] + a, blk[1] + b]).filter(([i, j]) => list.includes(`${i}_${j}`));
    const imgs = cells.map(([i, j]) => [i, j, gridImg(`${era.id}_g${i}_${j}.webp`)]);
    if (imgs.some(([, , e]) => !e.ok && !e.failed)) return c && c.blk === key ? c.tex : null;
    if (!c) { const cv = document.createElement('canvas'); cv.width = GTW * 2; cv.height = GTH * 2; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso; c = { canvas: cv, tex, blk: '' }; gComp.set(era.id, c); }
    const g2 = c.canvas.getContext('2d'); g2.clearRect(0, 0, c.canvas.width, c.canvas.height);
    for (const [i, j, e] of imgs) if (e.ok) g2.drawImage(e.img, (i - blk[0]) * GTW, (j - blk[1]) * GTH, GTW, GTH);
    c.blk = key; c.tex.needsUpdate = true; return c.tex;
  }
  function updateScans() {
    const on = ST.layers.scans && ERAS_M.length;
    const y = ST.year;
    let c = -1; ERAS_M.forEach((e, i) => { if (e.from - 2 <= y) c = i; });
    const camD = camera.position.distanceTo(controls.target), useGrid = !!(GRID && camD < 30);
    const blk = useGrid ? gridBlock() : null;
    const key = [on, c, Math.round(y * 20), useGrid, blk && blk.join('_')].join('|');
    if (!scanDirty && key === scanKey) return; scanKey = key; scanDirty = false;
    if (!on || c < 0) { scanU.uScanAmt.value = 0; scanInfo = { label: '', loading: false, era: null, next: ERAS_M[0] }; return; }
    const cur = ERAS_M[c], prev = c > 0 ? ERAS_M[c - 1] : null;
    const m = Math.min(1, Math.max(0, (y - (cur.from - 2)) / 4)), ms = m * m * (3 - 2 * m);
    const want = new Set([...scanFiles(cur), ...scanFiles(prev)]);
    const nxt = ERAS_M[c + 1]; if (nxt && y > nxt.from - 8) scanFiles(nxt).forEach(f => want.add(f));
    for (const f of want) loadScan(f);
    for (const [f, e] of scanTex) if (!want.has(f)) { if (e.tex) e.tex.dispose(); scanTex.delete(f); }
    const [cf, cd] = scanFiles(cur).map(f => scanTex.get(f)); const [pf, pd] = scanFiles(prev).map(f => scanTex.get(f));
    const curOK = cf && cf.tex, prevOK = pf && pf.tex;
    let A = null, B = null, mix = 0, amt = 1, DA = null, DB = null;
    if (prev && prevOK && curOK) { A = pf.tex; B = cf.tex; mix = ms; DA = pd && pd.tex; DB = cd && cd.tex; }
    else if (curOK) { A = B = cf.tex; mix = 1; DA = DB = cd && cd.tex; amt = prev ? 1 : ms; }
    else if (prevOK) { A = B = pf.tex; DA = DB = pd && pd.tex; }
    else { scanU.uScanAmt.value = 0; scanInfo = { label: cur.label, loading: true, era: cur }; return; }
    scanU.uScanA.value = A; scanU.uScanB.value = B; scanU.uScanM.value = mix; scanU.uScanAmt.value = amt;
    if (useGrid) {   // swap the old Manhattan inset for the stitched tiles around the view
      const ea = A === B ? (curOK ? cur : prev) : prev, eb = A === B ? ea : cur;
      const ta = gridComp(ea, blk), tb = eb === ea ? ta : gridComp(eb, blk);
      if (ta && tb) {
        DA = ta; DB = tb;
        const n = GRID.n, x0 = -W / 2 + blk[0] * W / n, y1 = H / 2 - blk[1] * H / n;
        scanU.uSDet.value.set(x0, y1 - 2 * H / n, x0 + 2 * W / n, y1);
      } else { DA = DB = null; }
      for (const [id, cc] of gComp) if (id !== ea.id && id !== eb.id) { cc.tex.dispose(); gComp.delete(id); }
    } else scanU.uSDet.value.set(sheetDet.x0, sheetDet.y0, sheetDet.x1, sheetDet.y1);
    scanU.uScanDetOn.value = DA && DB ? 1 : 0; if (DA && DB) { scanU.uScanDA.value = DA; scanU.uScanDB.value = DB; }
    const shown = mix > 0.5 || !prev ? cur : prev;
    scanInfo = { label: shown.label, loading: !curOK, era: shown };
  }

  // ---------- building scale ----------
  const bScale = () => TM ? 1 + Math.max(0, ST.exag - 3) * 0.2 : 1 + Math.max(0, ST.exag - 4) * 0.12;   // buildings get a gentler vertical stretch than the land

  // ---------- landmarks ----------
  const LMS = (typeof LANDMARKS !== 'undefined' ? LANDMARKS : []).map(l => {
    const [x, y] = ll(l.lon, l.lat);
    const top = Math.max(...l.parts.map(p => { const t = p[0]; if (typeof p[p.length - 1] === 'object' && !Array.isArray(p[p.length - 1])) p = p.slice(0, -1); if (t === 'box') return (p[6] || 0) + p[3]; if (t === 'cyl') return (p[5] || 0) + p[2]; if (t === 'pyr') return (p[5] || 0) + p[2]; if (t === 'barrel') return (p[6] || 0) + p[3]; if (t === 'sph') return p[4] + p[1]; if (t === 'prism') return (p[3] || 0) + p[2]; if (t === 'stadium') return p[2]; if (t === 'ring') return p[5] + p[1]; return 2; }));
    return { ...l, x, y, top, end: l.gone ?? (l.razed ? l.razed[1] : 9999) };
  });
  const lmById = Object.fromEntries(LMS.map(l => [l.id, l]));
  const lmGroup = new THREE.Group(); scene.add(lmGroup);
  const lmMat = look.patch(new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.82, metalness: 0 }), { flood: 0.2 });
  const lmTower = look.patch(new THREE.MeshStandardMaterial({ color: 0xe9e1d0, roughness: 0.85, metalness: 0 }), { flood: 0.1, grid: true });   // tall offices get rows of windows
  const lmGhost = new THREE.MeshBasicMaterial({ color: 0x5f5950, transparent: true, opacity: 0.2, depthWrite: false });
  const fieldMat = look.patch(new THREE.MeshStandardMaterial({ color: 0x8eac68, roughness: 1 }), { flood: 0.25 });
  const poolMat = new THREE.MeshStandardMaterial({ color: 0x29323a, roughness: 0.35 });
  const TINT = {};
  function tinted(color, grid) { const k = (color || '#f6f2e8') + (grid ? '+' : ''); return TINT[k] || (TINT[k] = look.patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(color || '#f6f2e8'), roughness: 0.84, metalness: 0 }), { flood: grid ? 0.1 : 0.2, grid: !!grid })); }
  function partMesh(p) {
    if (p[0] === 'barrel') {   // a long arched roof: ['barrel', length, span, height, x, z, y0]
      const last = p[p.length - 1], o = typeof last === 'object' ? last : {}, [, w, d, h, x = 0, z = 0, y0 = 0] = p, sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); for (let i = 1; i <= 14; i++) { const a = Math.PI * (1 - i / 14); sh.lineTo(d / 2 * Math.cos(a), h * Math.sin(a)); }
      const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, tinted(o.color)); m.position.set(x - w / 2, y0, -z); m.castShadow = m.receiveShadow = m.userData.lmShadow = true; m.userData.since = o.since; return [m];
    }
    let opts = {}; if (p.length && typeof p[p.length - 1] === 'object' && !Array.isArray(p[p.length - 1])) { opts = p[p.length - 1]; p = p.slice(0, -1); }
    const t = p[0]; let g, mat = lmMat, pos = [0, 0, 0], extra = null;
    if (t === 'box') { const [, w, d, h, x = 0, z = 0, y0 = 0] = p; g = new THREE.BoxGeometry(w, h, d); pos = [x, y0 + h / 2, -z]; }
    else if (t === 'cyl') { const [, r, h, x = 0, z = 0, y0 = 0, rt = r, seg = 16] = p; g = new THREE.CylinderGeometry(rt, r, h, seg); if (seg === 4) { g.rotateY(Math.PI / 4); g = g.toNonIndexed(); g.computeVertexNormals(); } pos = [x, y0 + h / 2, -z]; }
    else if (t === 'pyr') { const [, w, h, x = 0, z = 0, y0 = 0] = p; g = new THREE.ConeGeometry(w / Math.SQRT2, h, 4); g.rotateY(Math.PI / 4); pos = [x, y0 + h / 2, -z]; }
    else if (t === 'sph') { const [, r, x = 0, z = 0, y = 0] = p; g = new THREE.SphereGeometry(r, 20, 14); pos = [x, y, -z]; }
    else if (t === 'prism' || t === 'stadium') {
      const pts = p[1], h = p[2], y0 = t === 'prism' ? (p[3] || 0) : 0;
      const shape = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
      if (t === 'stadium') {
        const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
        const inner = pts.map(([a, b]) => new THREE.Vector2(cx + (a - cx) * 0.68, cz + (b - cz) * 0.68));
        shape.holes.push(new THREE.Path(inner.slice().reverse()));
        const fg = new THREE.ShapeGeometry(new THREE.Shape(inner)); fg.rotateX(-Math.PI / 2); fg.translate(0, 0.6, 0);
        extra = new THREE.Mesh(fg, fieldMat); extra.receiveShadow = true;
      }
      g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); pos = [0, y0, 0];
    }
    else if (t === 'ring') { const [, R, tube, x = 0, z = 0, y = 0, turn = 0] = p; g = new THREE.TorusGeometry(R, tube, 6, 40); g.rotateY(turn * Math.PI / 180); pos = [x, y, -z]; }
    else if (t === 'pool') { const [, w, d, x = 0, z = 0] = p; g = new THREE.BoxGeometry(w, 1.2, d); pos = [x, 0.3, -z]; mat = poolMat; }
    const m = new THREE.Mesh(g, opts.color ? tinted(opts.color, t === 'box' && p[3] > 40) : mat); m.position.set(...pos); m.castShadow = mat === lmMat; m.receiveShadow = true; m.userData.since = opts.since; if (opts.color) m.castShadow = m.userData.lmShadow = true;
    const out = [m]; if (extra) out.push(extra); return out;
  }
  for (const l of LMS) {
    const g = new THREE.Group(); g.rotation.y = (l.rot || 0) * Math.PI / 180;
    const tall = l.top > 70 && /skyscraper|office|tower|headquarters/i.test(`${l.kind} ${l.name}`) && !/bridge|church|cathedral|parachute|perisphere/i.test(`${l.kind} ${l.name}`);
    for (const p of l.parts) for (const m of partMesh(p)) { if (tall && m.material === lmMat && !(m.geometry.type === 'ConeGeometry' || m.geometry.type === 'SphereGeometry')) { m.material = lmTower; m.castShadow = true; m.userData.lmShadow = true; } g.add(m); }
    g.userData.lm = l; l.g = g; g.visible = false; lmGroup.add(g);
  }
  let lmKey = '';
  const DMASK = { key: '', m: null };
  const underDiorama = l => { const m = DMASK.m; if (!m || l.clipOK) return false; const dx = l.x - m.cx, dy = l.y - m.cy, c = Math.cos(m.rot), s2 = Math.sin(m.rot);
    return Math.abs(dx * c + dy * s2) < m.hx + 0.02 && Math.abs(-dx * s2 + dy * c) < m.hy + 0.02; };
  function updateLandmarks(force) {
    const y = ST.skyYear ?? ST.year, on = ST.layers.landmarks, ex = ST.exag / 1000, bs = bScale() / 1000;
    const key = [on, Math.round(y * 50), ST.exag, ST.layers.ghosts].join('|');
    if (!force && key === lmKey) return; lmKey = key;
    for (const l of LMS) {
      const g = l.g; let k = 0, ghost = false;
      if (on && y >= l.start) {
        if (y < l.done) k = Math.max(0.03, (y - l.start) / Math.max(0.05, l.done - l.start));
        else k = 1;
        if (l.razed && y >= l.razed[0]) k = Math.max(0, 1 - (y - l.razed[0]) / (l.razed[1] - l.razed[0]));
        if (y >= l.end) { k = 0; if (ST.layers.ghosts && !l.noGhost) ghost = true; }
      }
      l.k = k; l.ghost = ghost;
      g.visible = (k > 0.001 || ghost || (on && l.forceK != null)) && !underDiorama(l);
      if (!g.visible) continue;
      if (l.hg == null) { l.hg = HG(l.x, l.y); if (l.parts.some(p => p[0] === 'stadium')) for (let i = 0; i < 24; i++) { const q = i / 24 * 6.2832, d = (i % 2 ? 0.12 : 0.07); l.hg = Math.max(l.hg, HG(l.x + d * Math.cos(q), l.y + d * Math.sin(q))); } }   // a ballpark stands on the highest ground under it, so its field stays flat
      g.position.set(l.x, Math.max(0, l.hg) * ex, -l.y);
      g.scale.set(0.001, bs * (ghost || l.stage ? 1 : (l.forceK ?? k)), 0.001);
      g.traverse(m => { if (!m.isMesh) return; if (m.userData.baseMat === undefined) m.userData.baseMat = m.material; m.material = ghost ? lmGhost : m.userData.baseMat; m.castShadow = !ghost && (m.userData.baseMat === lmMat || !!m.userData.lmShadow); m.visible = !(m.userData.since && y < m.userData.since); });
      if (l.stage && !ghost) l.stage(y, l);
    }
  }
  const lmTopY = l => Math.max(0, HG(l.x, l.y)) * ST.exag / 1000 + l.top * bScale() / 1000;
  function attachLandmark(id, root, stage, rotDeg) {   // swap a landmark's paper massing for a Blender model
    const l = lmById[id]; if (!l) return;
    l.g.clear(); l.g.add(root); l.stage = stage;
    if (rotDeg != null) { l.rot = rotDeg; l.g.rotation.y = rotDeg * Math.PI / 180; }
    root.traverse(m => { if (m.isMesh) { m.userData.lmShadow = m.castShadow; m.userData.baseMat = undefined; } });
    updateLandmarks(true);
  }
  function setLandmarkK(id, k) { const l = lmById[id]; if (!l) return; l.forceK = k; updateLandmarks(true); }
  // footprints that a landmark model replaces (so the two don't overlap)
  const EXCL = LMS.filter(l => l.excl).map(l => [l.x, l.y, l.excl / 1000]);
  // The city's building file sometimes gives a new tower the date of the house that stood on its lot before. These are the
  // towers' own completion years, matched by the recorded year and height (metres).
  const REAL_YEAR = {
    '1661|153.6': 2021 /* 77 Greenwich St */, '1663|131.4': 1930 /* 120 Wall St */, '1741|262.4': 2011 /* 8 Spruce St */, '1779|243.8': 2019 /* One Manhattan Square */, '1783|162.6': 1974 /* 33 Thomas St */,
    '1811|100.3': 2019, '1811|87.5': 2019 /* 565 Broome St */, '1851|227.1': 2020 /* Brooklyn Point */, '1857|126.5': 2021 /* 196 Willoughby St */, '1867|151.5': 2016, '1869|131.6': 1968 /* 2 Penn Plaza */, '1869|78.6': 1969 /* 450 W 33rd St */,
    '1873|173.2': 1956 /* Socony-Mobil Building */, '1873|182.3': 2010 /* 11 Times Square */, '1881|134.6': 1975 /* Clinton Towers */, '1881|196.6': 2003 /* 1745 Broadway */, '1885|103.0': 2018, '1885|130.8': 2019 /* Waterline Square */, '1885|144.5': 1928 /* 26 Broadway */,
    '1887|129.2': 2006, '1887|149.0': 1985 /* Tower 67 */, '1889|146.0': 1988 /* One East River Place */, '1890|120.5': 1930 /* San Remo */, '1897|129.2': 1975 /* Ruppert Towers */, '1902|133.5': 1985 /* 452 Fifth Ave */, '1902|134.4': 1910 /* Greater Whitehall */,
    '1723|18.4': 1773 /* Joseph Rose House, 273 Water St */, '1910|141.4': 1986, '1912|171.7': 1914 /* Municipal Building */, '1913|146.0': 2018 /* 20 Times Square */, '1914|141.1': 1932 /* 32 Avenue of the Americas */, '1922|225.9': 2018 /* ARO */, '1924|435.3': 2021 /* 111 W 57th St */, '1924|169.8': 1990 /* tower behind Saks */, '1924|137.6': 1984,
    '1929|220.5': 1931 /* 20 Exchange Place */, '1937|193.9': 1990 /* 712 Fifth Ave */, '1940|189.0': 2020 /* 11 Hoyt */, '1950|180.4': 1991 /* Trump Palace */, '1877|97.2': 2019, '1875|93.4': 2010, '1809|59.2': 2012, '1891|64.0': 2021, '1891|76.2': 2021, '1893|65.2': 2010, '1900|95.1': 2010, '1903|95.4': 2017,
  };
  // before 1766 almost every date in the file is wrong too (it has a tower in 1639). The survivors are known: the Wyckoff House (1652), the Bowne
  // House (1661), the Conference House, Fraunces Tavern, a few farmhouses. Anything big, tall, or in lower Manhattan is moved out of the colonial years.
  const notColonial = (x, y, w, d, h, yr) => yr < 1766 && !(yr === 1719 && h > 14 && h < 15) && !(yr === 1765 && h < 12) && (yr < 1652 || w * d > 500 || h > 13.5 || (x < -1.603 && y > -1.887 && y < 1.165));
  const REAL_OLD = new Set(['1894|58.1', '1894|62.2', '1894|67.1', '1894|82.3', '1895|61.8', '1895|88.9', '1896|58.5', '1896|68.1', '1896|99.6', '1897|79.2']);   // genuine early skyscrapers (American Surety, American Tract Society, Postal Telegraph, Home Life …)
  // anything else too tall for its date is shown as a low building until 1905, 1925 or 1985, depending on its height
  const riseCode = (yr, h) => (yr <= 1884 && h > 31) || (yr <= 1897 && h > 58 && !REAL_OLD.has(yr + '|' + h.toFixed(1))) ? (h > 85 ? 3 : h > 58 ? 2 : 1) : 0;
  const excluded = (x, y) => { for (const [ex, ey, r] of EXCL) { const dx = x - ex, dy2 = y - ey; if (dx * dx + dy2 * dy2 < r * r) return true; } return false; };

  // ---------- buildings (every building standing today, rising in the year it was finished) ----------
  const canGunzip = typeof DecompressionStream !== 'undefined';
  const BLD = { tiles: new Map(), loading: 0, count: 0, tall: null, failed: 0 };
  const bldU = { uYear: ribbonU.uYear, uEx: { value: ST.exag / 1000 }, uBs: { value: bScale() / 1000 }, uTex: { value: 1 }, uMask: ribbonU.uMask, uMaskH: ribbonU.uMaskH };
  // each building is one instanced box: iA = x, z, ground height, turn; iB = width, depth (km), height (m), year and kind
  const bldHead = `uniform float uYear,uEx,uBs; uniform vec4 uMask; uniform vec3 uMaskH; attribute vec4 iA,iB; attribute float aTier; vec3 bW,bN,bL; float bG,bYr,bFl,bH; bool bHid=false;
void bldCalc(){
  float bC=floor(iB.w/32768.), bw=iB.w-bC*32768.; bYr=floor(bw/8.); bFl=bw-bYr*8.; bG=clamp((uYear-bYr+.9)/.9,0.,1.); if(bG<=0.) bHid=true;
  // the city's records give some modern towers a colonial or Victorian build date: until 1905 show those as an ordinary low building
  bH=iB.z; if(bC>.5){ float ry=bC>2.5?1985.:bC>1.5?1925.:1905.; bH=mix(min(bH,9.+6.*fract(iA.x*37.)),bH,smoothstep(ry-1.,ry+1.,uYear)); }
  if(uMaskH.z>.5){ vec2 d=vec2(iA.x-uMask.x,-iA.y-uMask.y); float mu=d.x*uMask.z+d.y*uMask.w, mv=-d.x*uMask.w+d.y*uMask.z; if(abs(mu)<uMaskH.x&&abs(mv)<uMaskH.y) bHid=true; }
  float c=cos(iA.w), s=sin(iA.w), st=step(1916.,bYr)*step(bYr,1961.);   // towers built under the 1916 zoning law step back as they rise
  vec3 q=position; float k=1.-st*aTier*.2; bL=vec3(q.x*iB.x*k,q.y,q.z*iB.y*k); float h=bH*uBs*(bG*bG*(3.-2.*bG));
  bW=vec3(iA.x+bL.x*c+bL.z*s, iA.z*uEx+q.y*h, iA.y-bL.x*s+bL.z*c); bN=vec3(normal.x*c+normal.z*s, normal.y, -normal.x*s+normal.z*c);
}`;
  const bldMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  bldMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, bldU, look.U);
    sh.vertexShader = bldHead + '\nvarying float vTop,vNew,vKind,vWH,vWU,vWall,vYr,vHt,vSeed; varying vec2 vPk,vRf,vHalf;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'bldCalc(); vec3 objectNormal=bN;')
      .replace('#include <begin_vertex>', `vec3 transformed=bW;
  vTop=position.y; vNew=clamp(1.-(uYear-bYr)/2.5,0.,1.); vKind=floor(bFl/2.); vWH=position.y*bH; vHt=bH; vYr=bYr; vWall=1.-abs(normal.y); vWU=(abs(normal.x)>.5?bL.z:bL.x)*1000.;
  vSeed=fract(sin(dot(iA.xy,vec2(12.9898,78.233)))*43758.5453); vPk=vec2(bW.x,-bW.z); vRf=vec2(position.x,position.z)*2.; vHalf=vec2(iB.x,iB.y)*500.*(1.-step(1916.,bYr)*step(bYr,1961.)*aTier*.2);`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  if(bHid) gl_Position=vec4(2.,2.,2.,1.);');
    sh.fragmentShader = look.head + '\nuniform float uTex; uniform sampler2D uBoroT; uniform float uBoroOn; uniform vec2 uBoroH; varying float vTop,vNew,vKind,vWH,vWU,vWall,vYr,vHt,vSeed; varying vec2 vPk,vRf,vHalf; vec3 bGlow=vec3(0.);\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 b=vec3(.965,.952,.918); if(vKind>.5&&vKind<1.5) b=vec3(.8,.79,.76); if(vKind>2.5) b=vec3(.88,.86,.8);
  float pw=powerAt(vPk), rf=1.-step(.5,vWall);
  if(uTex>.5){
    // a paper-model palette by age and height: brick rowhouses, limestone towers, glass curtain walls
    vec3 t=vec3(.95,.93,.89); float s2=fract(vSeed*7.3);
    if(vHt<35.&&vYr<1945.) t=s2<.34?mix(vec3(.80,.60,.50),vec3(.86,.70,.60),vSeed):s2<.62?mix(vec3(.90,.82,.70),vec3(.94,.88,.78),vSeed):s2<.86?mix(vec3(.84,.72,.62),vec3(.91,.83,.73),vSeed):vec3(.72,.55,.47);
    else if(vYr<1955.) t=mix(vec3(.94,.90,.81),vec3(.86,.81,.72),vSeed);
    else if(vHt>45.) t=mix(vec3(.76,.83,.87),vec3(.87,.89,.9),vSeed);
    b*=mix(vec3(1.),t/.95,.9);
    // windows: one row per floor, a bay every few metres; they fade out with distance so nothing shimmers
    float fh=vYr<1900.?3.9:(vYr<1955.?3.6:3.8); float glass=(vHt>45.&&vYr>1955.)?1.:0.;
    vec2 q=vec2(vWU/(glass>.5?1.6:2.7),vWH/fh); vec2 f=fract(q);
    float w=glass>.5?step(.18,f.y)*step(f.y,.86):step(.24,f.x)*step(f.x,.76)*step(.3,f.y)*step(f.y,.8);
    float body=step(3.6,vWH)*step(vWH,vHt-1.6); w*=body;
    float aa=clamp(1.6-max(fwidth(q.x),fwidth(q.y))*2.2,0.,1.);
    b=mix(b,glass>.5?vec3(.40,.50,.57):vec3(.33,.35,.39),w*aa*vWall*(glass>.5?.5:.55));
    // cornices on the older walk-ups, a string course on taller stone fronts, shopfronts and awnings along the street
    float fa=clamp(1.4-fwidth(vWH)*1.1,0.,1.);
    float corn=step(vYr,1935.)*step(9.,vHt)*step(vHt,46.)*smoothstep(vHt-1.5,vHt-1.25,vWH);
    b=mix(b,s2<.5?vec3(.42,.34,.29):vec3(.72,.66,.56),corn*vWall*fa*.85);
    float shop=step(9.,vHt)*step(vWH,3.7)*step(.5,fract(vSeed*3.7))*step(1850.,vYr);
    float ah=fract(vSeed*11.+floor(vWU/7.)*.37); vec3 aw=ah<.25?vec3(.62,.23,.18):ah<.5?vec3(.24,.40,.33):ah<.75?vec3(.27,.36,.52):vec3(.80,.62,.30);
    vec3 sf=vWH>2.7?mix(aw,vec3(.93,.90,.82),step(.5,fract(vWU*.9))*.6):vec3(.27,.30,.32); b=mix(b,sf,shop*vWall*fa*.8);
    // roofs: a raised parapet round a darker deck
    vec2 ed=(1.-abs(vRf))*vHalf; float em=min(ed.x,ed.y), ra=clamp(1.3-max(fwidth(ed.x),fwidth(ed.y))*.9,0.,1.);
    vec3 deck=vYr<1960.?mix(vec3(.60,.56,.51),vec3(.70,.66,.60),fract(vSeed*5.)):mix(vec3(.74,.75,.75),vec3(.84,.84,.82),fract(vSeed*5.));
    b=mix(b,mix(b*.82,deck,.55),rf*smoothstep(.55,.85,em)*ra); b*=1.-rf*ra*.18*(1.-smoothstep(.85,2.4,em))*smoothstep(.5,.85,em);
    // after dark: some windows lit, more of them as the years go by; far away they blend into a soft average
    if(uNight>.01){
      vec2 c=floor(q); float hh=h12(c+floor(vSeed*919.)), fl=h12(vec2(c.y,floor(vSeed*811.)));
      float share=uLit*(glass>.5?1.35:1.)*(.55+.9*fract(vSeed*13.)); float lit=glass>.5?step(1.-share,mix(hh,fl,.55)):step(1.-share,hh);
      float slow=step(.12,fract(hh*7.+uTime*.004)); vec3 wc=mix(uLampC*uLampC,vec3(1.,.86,.62),fract(hh*17.)*.6); if(glass>.5) wc=mix(wc,vec3(.78,.9,1.),step(.55,fract(vSeed*29.))*.7);
      float near=w*lit*slow*(.9+1.3*fract(hh*31.)), far=body*farWin(q,min(.7,share*.8),floor(vSeed*919.))*(glass>.5?.7:.5)*(.55+.7*fract(vSeed*47.));
      bGlow=wc*uLampI*uNight*vWall*mix(far,near,aa); bGlow+=uLampC*uLampC*shop*vWall*step(vWH,2.7)*uNight*uLampI*.85*mix(.5,1.,fa); bGlow*=pw;
      bGlow+=uLampC*uLampC*uLampI*uNight*pw*vWall*.12*exp(-vWH*.12);   // street light washing up the walls
    }
  }
  b=mix(b,vec3(.98,.76,.52),vNew*.8*(1.-.5*uNight)); float ao=mix(.72,1.,smoothstep(0.,.35,vTop+vWH*.02));
  { float bo=(1.-texture2D(uBoroT,(vPk+uBoroH)/(2.*uBoroH)).r)*uBoroOn; b=mix(b,vec3(.93,.915,.88),bo*.93); bGlow*=1.-.8*bo; }
  diffuseColor.rgb=pow(b,vec3(2.2))*mix(1.,ao,vWall)*cloudShade(vPk);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),uSnow*rf*.92); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),uSnow*vWall*.35*smoothstep(1.6,.2,vWH));
}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=bGlow;');
  };
  const bldDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  bldDepth.onBeforeCompile = sh => { Object.assign(sh.uniforms, bldU); sh.vertexShader = bldHead + '\n' + sh.vertexShader.replace('#include <begin_vertex>', 'bldCalc(); vec3 transformed=bW;').replace('#include <project_vertex>', '#include <project_vertex>\n  if(bHid) gl_Position=vec4(2.,2.,2.,1.);'); };
  const bBox = new THREE.BoxGeometry(1, 1, 1); bBox.translate(0, 0.5, 0);
  // the skyline tile uses three stacked tiers, so towers of the 1916–1961 zoning years can step back like wedding cakes
  const bTier = (() => {
    const pos = [], nor = [], tier = [], idx = []; let v = 0;
    [[0, 0.5], [0.5, 0.78], [0.78, 1]].forEach(([a, b], t) => { const P = bBox.attributes.position, N = bBox.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), a + P.getY(i) * (b - a), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); tier.push(t); } for (let i = 0; i < bBox.index.count; i++) idx.push(bBox.index.getX(i) + v); v += P.count; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aTier', new THREE.Float32BufferAttribute(tier, 1)); g.setIndex(idx); return g;
  })();
  // wooden water tanks on the older roofs, the city's best-loved piece of roof furniture
  const tankGeo = (() => {
    const pos = [], nor = [], col = [], idx = []; let v = 0;
    const add = (g, c) => { g = g.index ? g : g; const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(...c); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + v); v += P.count; };
    for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) add(new THREE.BoxGeometry(0.28, 3, 0.28).translate(a, 1.5, b), [0.06, 0.055, 0.05]);
    add(new THREE.BoxGeometry(3.4, 0.25, 3.4).translate(0, 3, 0), [0.07, 0.06, 0.05]); add(new THREE.CylinderGeometry(1.85, 1.95, 3.5, 9).translate(0, 4.85, 0), [0.26, 0.13, 0.065]); add(new THREE.ConeGeometry(2.15, 1.5, 9).translate(0, 7.3, 0), [0.12, 0.085, 0.06]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  })();
  const tankMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  tankMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, bldU, { uSnow: look.U.uSnow });
    sh.vertexShader = 'uniform float uYear,uEx,uBs; uniform vec4 uMask; uniform vec3 uMaskH; attribute vec4 iA,iT;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `float g=clamp((uYear-iT.w-.6)/.5,0.,1.); if(uMaskH.z>.5){ vec2 d=vec2(iA.x-uMask.x,-iA.y-uMask.y); if(abs(d.x*uMask.z+d.y*uMask.w)<uMaskH.x&&abs(-d.x*uMask.w+d.y*uMask.z)<uMaskH.y) g=0.; }
  float c=cos(iA.w), s=sin(iA.w); vec2 o=iT.xy; float k=.00135*g; vec3 transformed=vec3(iA.x+o.x*c+o.y*s+position.x*k, iA.z*uEx+iT.z*uBs+position.y*k*uBs*1000., iA.y-o.x*s+o.y*c+position.z*k);`);
    sh.fragmentShader = 'uniform float uSnow;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float up=dot(normalize(normal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.95),uSnow*smoothstep(.3,.7,up)*.9); }');
  };
  async function fetchBld(file, tiers = false) {
    // hosts that won't serve binary files get the same tiles as base64 text (manifest flag b64)
    const name = BM.b64 ? file.replace(/\.bin\.gz$/, '.b64.txt') : file;
    const r = await fetch(`data/bldg/${name}?v=${BM.version}`); if (!r.ok) throw new Error(name + ' ' + r.status);
    let buf;
    if (BM.b64) { const t = atob((await r.text()).trim()); buf = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) buf[i] = t.charCodeAt(i); }
    else buf = new Uint8Array(await r.arrayBuffer());
    if (buf[0] === 0x1f && buf[1] === 0x8b) { const st = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')); buf = new Uint8Array(await new Response(st).arrayBuffer()); }
    if (buf[0] !== 78 || buf[1] !== 80 || buf[2] !== 66) throw new Error('bad tile ' + file);
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const n = dv.getUint32(4, true), ox = dv.getFloat32(8, true), oy = dv.getFloat32(12, true), unit = dv.getFloat32(16, true);
    const rec = new Uint16Array(buf.buffer.slice(buf.byteOffset + 24, buf.byteOffset + 24 + n * 16));
    const iA = new Float32Array(n * 4), iB = new Float32Array(n * 4), tkA = [], tkT = []; let m = 0;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      const o = i * 8, x = ox + rec[o] * unit, y = oy + rec[o + 1] * unit;
      if (excluded(x, y)) continue;
      iA[m * 4] = x; iA[m * 4 + 1] = -y; iA[m * 4 + 2] = Math.max(0, HG(x, y)); iA[m * 4 + 3] = rec[o + 5] / 65535 * Math.PI;
      iB[m * 4] = rec[o + 2] / 1e4; iB[m * 4 + 1] = rec[o + 3] / 1e4; iB[m * 4 + 2] = rec[o + 4] / 10; { const h = rec[o + 4] / 10, was = rec[o + 6], yr = REAL_YEAR[was + '|' + h.toFixed(1)] || (notColonial(x, y, rec[o + 2] / 10, rec[o + 3] / 10, h, was) ? 1930 : was); if (yr !== was) rec[o + 6] = yr; iB[m * 4 + 3] = yr * 8 + rec[o + 7] + 32768 * riseCode(yr, h); }
      { const w = rec[o + 2] / 1e4, d = rec[o + 3] / 1e4, h = rec[o + 4] / 10, yr = rec[o + 6], r = Math.abs(Math.sin(x * 91.7 + y * 47.3) * 9973) % 1;   // a tank on about a third of the pre-1955 buildings over six storeys
        if (h > 19 && h < 120 && yr >= 1884 && yr < 1955 && Math.min(w, d) > 0.0095 && r < 0.36 && Math.floor(rec[o + 7] / 2) === 0) { const r2 = r * 37 % 1, r3 = r * 91 % 1, tk = yr >= 1916 && tiers ? 0.6 : 1; tkA.push(x, -y, iA[m * 4 + 2], iA[m * 4 + 3]); tkT.push((r2 - 0.5) * (w * tk - 0.0065), (r3 - 0.5) * (d * tk - 0.0065), h, yr); } }
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; m++;
    }
    const geo = new THREE.InstancedBufferGeometry(); { const src = tiers ? bTier : bBox; geo.index = src.index; geo.attributes.position = src.attributes.position; geo.attributes.normal = src.attributes.normal; if (tiers) geo.attributes.aTier = src.attributes.aTier; }
    geo.setAttribute('iA', new THREE.InstancedBufferAttribute(iA.subarray(0, m * 4), 4)); geo.setAttribute('iB', new THREE.InstancedBufferAttribute(iB.subarray(0, m * 4), 4));
    geo.instanceCount = m;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, 0.4, -(y0 + y1) / 2), Math.hypot(x1 - x0, y1 - y0) / 2 + 0.8);
    const mesh = new THREE.Mesh(geo, bldMat); mesh.renderOrder = 0; mesh.customDepthMaterial = bldDepth; mesh.receiveShadow = !MOBILE; scene.add(mesh);
    let tanks = null;
    if (tkA.length) {
      const tg = new THREE.InstancedBufferGeometry(); tg.index = tankGeo.index; for (const k of ['position', 'normal', 'color']) tg.attributes[k] = tankGeo.attributes[k];
      tg.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(tkA), 4)); tg.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(tkT), 4)); tg.instanceCount = tkA.length / 4; tg.boundingSphere = geo.boundingSphere;
      tanks = new THREE.Mesh(tg, tankMat); tanks.visible = false; scene.add(tanks);
    }
    return { mesh, tanks, n: m };
  }
  const BUDGET = MOBILE ? 160000 : 520000;
  let bldT = 0;
  function updateBuildings(now) {
    const on = !!(BM && canGunzip && ST.layers.buildings);
    bldU.uEx.value = ST.exag / 1000; bldU.uBs.value = bScale() / 1000; bldU.uTex.value = ST.layers.btex === false ? 0 : 1;
    if (!on) { for (const t of [...BLD.tiles.values(), BLD.tall]) if (t && t.mesh) { t.mesh.visible = false; if (t.tanks) t.tanks.visible = false; } return; }
    if (!BLD.tall) { BLD.tall = { loading: true }; fetchBld(BM.tall.file, true).then(r => { BLD.tall = r; }).catch(() => { BLD.tall = { failed: true }; }); }
    const cdist = camera.position.distanceTo(controls.target), high = look.L.quality === 'high' && !MOBILE, casts = high && cdist < 15, tanksOn = cdist < (MOBILE ? 2.6 : 5.2) && ST.layers.btex !== false;
    if (BLD.tall.mesh) { BLD.tall.mesh.visible = true; BLD.tall.mesh.castShadow = high && cdist < 30; if (BLD.tall.tanks) BLD.tall.tanks.visible = tanksOn; }
    for (const t of BLD.tiles.values()) if (t.mesh) { t.mesh.castShadow = casts; if (t.tanks) t.tanks.visible = tanksOn && t.mesh.visible; }
    if (now - bldT < 250) return; bldT = now;
    const tx = controls.target.x, ty = -controls.target.z, dist = camera.position.distanceTo(controls.target);
    const R = dist > 48 ? 0 : Math.min(MOBILE ? 7 : 12, Math.max(2.5, dist * 0.8));
    const T = BM.tile_km, want = [];
    for (const [k, n] of Object.entries(BM.tiles)) {
      const [i, j] = k.split('_').map(Number); const x0 = BM.ox + i * T, y0 = BM.oy + j * T;
      const dx = Math.max(x0 - tx, 0, tx - (x0 + T)), dy2 = Math.max(y0 - ty, 0, ty - (y0 + T)); const d = Math.hypot(dx, dy2);
      const t = BLD.tiles.get(k); if (t && t.mesh) t.mesh.visible = R > 0 && d <= R * 1.25 + 0.5;
      if (d <= R) want.push([d, k, n]);
    }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, k] of want) {
      if (BLD.loading >= 3) break; if (BLD.tiles.has(k)) continue;
      const t = { loading: true }; BLD.tiles.set(k, t); BLD.loading++;
      fetchBld(`t_${k}.bin.gz`).then(r => { Object.assign(t, r, { loading: false }); BLD.count += r.n; }).catch(() => { t.failed = true; BLD.failed++; }).finally(() => { BLD.loading--; });
    }
    if (BLD.count > BUDGET) {
      const loaded = [...BLD.tiles.entries()].filter(([, t]) => t.mesh).map(([k, t]) => { const [i, j] = k.split('_').map(Number); return [Math.hypot(BM.ox + (i + 0.5) * T - tx, BM.oy + (j + 0.5) * T - ty), k, t]; }).sort((a, b) => b[0] - a[0]);
      for (const [d, k, t] of loaded) { if (BLD.count <= BUDGET * 0.85 || d < R) break; scene.remove(t.mesh); t.mesh.geometry.dispose(); if (t.tanks) { scene.remove(t.tanks); t.tanks.geometry.dispose(); } BLD.count -= t.n; BLD.tiles.delete(k); }
    }
  }
  const NOT_COLONIAL = [...Array(10).fill(1639), 1659, 1659, 1661, 1663, 1667, 1667, 1675, 1675, 1685, 1685, 1685, 1685, 1693, 1693, 1693, 1707, 1709, 1715, 1717, 1729, 1730, 1733, 1739, 1739, 1741, 1743, 1747, 1747, 1749, 1755, 1755, 1763, 1763];   // left out of the early counts (see notColonial)
  const standingAt = y => { if (ST.boro && BJ) { const a = BJ.by_year[BOROUGHS[ST.boro].land], q = a[Math.max(0, Math.min(a.length - 1, Math.floor(y) - BJ.from))]; return y < 1800 ? null : q; } if (!BM || !BM.by_year) return null; const i = Math.max(0, Math.min(BM.by_year.length - 1, Math.floor(y) - (BM.by_year_from || 1600))); return BM.by_year[i] - (y < 1930 ? NOT_COLONIAL.filter(q => q <= y).length : 0); };

  // ---------- timeline chart ----------
  const tlc = $('#tlc'), tl = $('#tl'); const tctx = tlc.getContext('2d');
  const SPLIT = 1800, SPF = 0.13;
  const yToF = y => y < SPLIT ? (y - Y0) / (SPLIT - Y0) * SPF : SPF + (y - SPLIT) / (Y1 - SPLIT) * (1 - SPF);
  const fToY = f => f < SPF ? Y0 + f / SPF * (SPLIT - Y0) : SPLIT + (f - SPF) / (1 - SPF) * (Y1 - SPLIT);
  const series = [];
  for (let y = 1800; y <= 2026; y++) {
    let el = 0, sub = 0, surf = 0, rail = 0, stn = 0;
    for (const s of SEGS) { if (s.o > y + 0.999 || s.c <= y + 0.5) continue; if (s.rail) { rail += s.km; continue; } el += s.kmBy.el; sub += s.kmBy.sub; surf += s.kmBy.surf; }
    series.push({ y, el, sub, surf, rail });
  }
  const peakEl = series.reduce((a, b) => b.el > a.el ? b : a);
  $('#peak').textContent = `Elevated lines peaked at about ${Math.round(peakEl.el)} km of route in ${peakEl.y}.`;
  function statsFor(y) { const r = series[Math.max(0, Math.min(series.length - 1, Math.floor(y) - 1800))]; return y < 1800 ? { el: 0, sub: 0, surf: 0, rail: 0 } : r; }
  function drawTimeline() {
    const r = tl.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio);
    if (!r.width) return; if (tlc.width !== Math.round(r.width * dpr) || tlc.height !== Math.round(r.height * dpr)) { tlc.width = Math.round(r.width * dpr); tlc.height = Math.round(r.height * dpr); }
    const Wt = r.width, Ht = r.height; tctx.setTransform(dpr, 0, 0, dpr, 0, 0); tctx.clearRect(0, 0, Wt, Ht);
    const slim = Ht < 50, dk = document.body.classList.contains('dark'), top = slim ? 4 : 6, bot = Ht - (slim ? 12 : 16), base = slim ? top + (bot - top) * 0.54 : Ht * 0.52, INK = dk ? '#f1e9d8' : '#1c1b19', SUB = dk ? '#c5c9d8' : '#55524c';
    const maxUp = Math.max(...series.map(s => s.el + s.surf)), maxDn = Math.max(...series.map(s => s.sub));
    const sc = Math.min((base - top) / maxUp, (bot - base) / maxDn);
    const X = y => yToF(y) * Wt;
    // early-centuries band
    tctx.fillStyle = dk ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.035)'; tctx.fillRect(0, top, X(1800), bot - top);
    const area = (fn, off, col) => { tctx.beginPath(); tctx.moveTo(X(1800), base - off(series[0]) * sc); series.forEach(s => tctx.lineTo(X(s.y + 0.5), base - (off(s) + fn(s)) * sc)); for (let i = series.length - 1; i >= 0; i--) tctx.lineTo(X(series[i].y + 0.5), base - off(series[i]) * sc); tctx.closePath(); tctx.fillStyle = col; tctx.fill(); };
    area(s => s.el, () => 0, dk ? '#d0584a' : '#8a2a22');
    area(s => s.surf, s => s.el, '#c9a25a');
    area(s => -s.sub, () => 0, dk ? '#5a8bf0' : '#2b62c8');
    tctx.beginPath(); series.forEach((s, i) => { const yy = base + 1 + (s.rail * sc * 0.25); i ? tctx.lineTo(X(s.y + 0.5), yy) : tctx.moveTo(X(s.y + 0.5), yy); }); tctx.strokeStyle = 'rgba(125,135,145,.0)'; tctx.stroke();
    tctx.fillStyle = dk ? 'rgba(241,233,216,.35)' : 'rgba(28,27,25,.35)'; tctx.fillRect(0, base, Wt, 1);
    // ticks
    tctx.font = `500 ${slim ? 10.5 : 11.5}px "Inter Tight", sans-serif`; tctx.fillStyle = SUB; tctx.textBaseline = 'alphabetic';
    const ticks = Wt < 300 ? [1609, 1900, 2000] : Wt < 520 ? [1609, 1850, 1900, 1950, 2000] : Wt < 800 ? [1609, 1800, 1850, 1900, 1950, 2000, 2026] : [1609, 1700, 1800, 1825, 1850, 1875, 1900, 1925, 1950, 1975, 2000, 2026];
    ticks.forEach(t => { const x = X(t); tctx.fillRect(x, bot - 2, 1, 4); tctx.textAlign = t === 1609 ? 'left' : t === 2026 ? 'right' : 'center'; tctx.fillText(String(t), x, Ht - (slim ? 1 : 2)); });
    tctx.textAlign = 'left'; tctx.fillStyle = SUB; tctx.font = '500 11px "Inter Tight", sans-serif';
    if (Wt > 520 && !slim) { tctx.fillText('elevated ↑', X(1806), top + 10); tctx.fillText('underground ↓', X(1806), bot - 8); }
    // event ticks
    tctx.fillStyle = dk ? 'rgba(241,233,216,.3)' : 'rgba(28,27,25,.28)';
    for (const e of EVENTS) { if (!evIn(e)) continue; const x = X(e[0] + 0.5); tctx.fillRect(x, base - 3, 1, 6); }
    // big pushes: coloured bands along the top edge
    SPOT.forEach((sp, i) => { const x0 = X(sp.years[0]), x1 = X(sp.years[1] + 1); tctx.globalAlpha = spotKey.split(',').includes(sp.id) ? 1 : 0.6; tctx.fillStyle = sp.color; tctx.fillRect(x0, slim ? (i % 2) * 2.5 : 1 + (i % 2) * 4, Math.max(2, x1 - x0), slim ? 2 : 3); });
    tctx.globalAlpha = 1;
    // cursor
    const cx = X(ST.year);
    tctx.fillStyle = INK; tctx.fillRect(cx - 1, Math.max(0, top - 4), 2, bot - top + 6);
    tctx.beginPath(); tctx.arc(cx, base, slim ? 5 : 6, 0, Math.PI * 2); tctx.fillStyle = dk ? '#1c1b19' : '#fff'; tctx.fill(); tctx.lineWidth = 2.5; tctx.strokeStyle = INK; tctx.stroke();
  }
  // ---------- slim bars: the timeline has three sizes, and the controls step aside while something plays ----------
  const DOCKS = ['min', 'slim', 'full'], dockEl = $('#dock'); let dock = 'slim'; try { const d = localStorage.getItem('npt-dock'); if (DOCKS.includes(d)) dock = d; } catch (e) { }
  function setDock(d, save = true) { dock = d; for (const k of DOCKS) document.body.classList.toggle('dock-' + k, k === d); if (save) try { localStorage.setItem('npt-dock', d); } catch (e) { } fitDock(); }
  function fitDock() { const h = dockEl.offsetHeight; if (h) document.documentElement.style.setProperty('--dock', h + 'px'); hudT = 0; drawTimeline(); }
  $('#dUp').onclick = () => setDock(dock === 'min' ? 'slim' : 'full'); $('#dDn').onclick = () => setDock(dock === 'full' ? 'slim' : 'min');
  { let dk = null; new MutationObserver(() => { const n = document.body.classList.contains('dark'); if (n !== dk) { dk = n; drawTimeline(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); if (window.ResizeObserver) new ResizeObserver(() => fitDock()).observe(dockEl); }
  const tools = $('#tools'), moreBtn = $('#moreBtn'), foldTools = open => { if (open === tools.classList.contains('open')) return; tools.style.maxWidth = open && innerWidth > 600 ? tools.offsetWidth + 'px' : ''; tools.classList.toggle('open', open); moreBtn.setAttribute('aria-expanded', open); document.documentElement.style.setProperty('--tools', tools.offsetHeight + 'px'); hudT = 0; };
  moreBtn.onclick = ev => { ev.stopPropagation(); for (const p of document.querySelectorAll('.pop')) p.hidden = true; foldTools(!tools.classList.contains('open')); };
  let lastTouch = performance.now(), swallow = false;
  const awake = ev => { lastTouch = performance.now(); if (document.body.classList.contains('idle')) { document.body.classList.remove('idle'); if (ev.type === 'pointerdown' && ev.pointerType === 'touch' && ev.target.tagName === 'CANVAS') { swallow = true; setTimeout(() => { swallow = false; }, 600); } } };
  for (const k of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart']) addEventListener(k, awake, { passive: true, capture: true });
  addEventListener('click', ev => { if (swallow) { swallow = false; ev.stopPropagation(); ev.preventDefault(); } }, true);   // the first tap only brings the controls back
  addEventListener('pointerdown', ev => { if (tools.classList.contains('open') && !ev.target.closest('#tools') && !ev.target.closest('.pop')) foldTools(false); });
  setInterval(() => { const busy = ST.playing || (life && life.momentActive()), open = tools.classList.contains('open') || document.querySelector('.pop:not([hidden]), #tools :focus-visible, #dock :focus-visible, #mapctl :focus-visible'); document.body.classList.toggle('idle', !!busy && !open && !tlDrag && performance.now() - lastTouch > 3500); }, 300);
  let tlDrag = false;
  const tlSet = ev => { const r = tl.getBoundingClientRect(); const f = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); setYear(fToY(f)); };
  tl.addEventListener('pointerdown', ev => { tlDrag = true; tl.setPointerCapture(ev.pointerId); stopTour(); tlSet(ev); });
  tl.addEventListener('pointermove', ev => { if (tlDrag) tlSet(ev); });
  tl.addEventListener('pointerup', () => { tlDrag = false; });

  // ---------- eras ----------
  const ERAS = [[1500, 'Lenapehoking — the Lenape homeland'], [1624, 'New Netherland'], [1664, 'Colonial New York'], [1775, 'Revolution and a new nation'], [1800, 'A port city grows north'],
    [1811, 'The grid is drawn'], [1832, 'Horsecars and steam railroads'], [1868, 'The elevated era'], [1898, 'Greater New York'], [1904, 'The subway arrives'],
    [1913, 'Dual Contracts: the great expansion'], [1932, 'Three rival systems'], [1940, 'Unification — the els come down'], [1953, 'The Transit Authority years'], [1968, 'The MTA era'],
    [1975, 'Fiscal crisis and rebuilding'], [1990, 'Recovery'], [2012, 'Sandy, repair and new lines']];
  const eraOf = y => { let e = ERAS[0][1]; for (const [a, t] of ERAS) if (y >= a) e = t; return e; };

  // ---------- pins (HTML overlay) ----------
  const pinsEl = $('#pins');
  const spotEls = Object.entries(SPOTS).map(([id, s]) => {
    const el = document.createElement('button'); el.className = 'spot'; el.innerHTML = `i<span>${esc(s.title)}</span>`; el.setAttribute('aria-label', s.title);
    el.addEventListener('click', ev => { ev.stopPropagation(); showSpot(id); });
    pinsEl.appendChild(el); const [x, y] = ll(s.lon, s.lat); return { id, el, x, y, first: s.timeline?.[0]?.[0] ?? 1600 };
  });
  const labelEls = LABELS.filter(l => l[5] !== 'water').map(([t, lon, lat, a, b, kind, size]) => {
    const el = document.createElement('div'); el.className = 'mlabel ' + kind; el.textContent = t; el.style.fontSize = (kind === 'boro' ? 11 + size * 2.6 : kind === 'nj' ? 10 + size * 2.2 : 10.5 + size * 3) + 'px';
    pinsEl.appendChild(el); const [x, y] = ll(lon, lat); return { el, x, y, a, b, kind, far: kind === 'hood' ? (size > 0.5 ? 14 : 7) : 1e9, pri: kind === 'boro' ? 3 + size : kind === 'nj' ? 1 + size : kind === 'hood' ? size - 0.3 : size, w: t.length };
  }).sort((p, q) => q.pri - p.pri);
  const lmLabels = LMS.filter(l => l.id !== 'memorial').map(l => { const el = document.createElement('div'); el.className = 'mlabel lm'; el.textContent = l.name.replace(/ \(.*\)$/, ''); pinsEl.appendChild(el); return { el, l, w: el.textContent.length }; });
  // little markers where things happened; newer ones pop, older ones stay quietly in place
  const EV_ICON = e => {
    const t = e[3];
    if (/fire/i.test(t)) return '🔥'; if (/blizzard|snow/i.test(t)) return '❄️'; if (/Sandy|hurricane|flood/i.test(t)) return '🌊';
    if (/Liberty/.test(t)) return '🗽'; if (/World.?s Fair/i.test(t)) return '🎡'; if (/airport|Idlewild|LaGuardia/i.test(t)) return '✈️';
    if (/battle|British|Revolution|riot|war\b/i.test(t)) return '⚔️'; if (/stadium|Yankee|Dodgers|Mets|baseball/i.test(t)) return '⚾';
    if (/Expressway|highway|Moses/i.test(t)) return '🛣️'; if (/Seneca/.test(t)) return '🏡'; if (/skat/i.test(t)) return '⛸️';
    return ({ wall: '🧱', bridge: '🌉', canal: '⛵', grid: '📐', transit: e[0] < 1904 ? '🚂' : '🚇', park: '🌳', tunnel: '⛏️', station: '🚉', landmark: '🏛️', unify: '🤝', bronx: '🏘️', city: e[0] < 1800 ? '⚓' : '🏙️' })[e[2]] || '📍';
  };
  const evMarks = EVENTS.filter(e => e[5] != null).map(e => {
    const el = document.createElement('button'); el.className = 'evm'; el.textContent = EV_ICON(e); el.title = `${e[1] ? fmtD(e[1]) : e[0]} · ${e[3]}`; el.setAttribute('aria-label', el.title);
    el.addEventListener('click', ev => { ev.stopPropagation(); showEvent(e); });
    pinsEl.appendChild(el); const [x, y] = ll(e[5], e[6]); return { e, el, x, y, t: e[1] ? dy(e[1]) : e[0] + 0.5, isNew: false };
  });
  const lmIn = l => { if (!ST.boro) return true; if (!l.bset) l.bset = boroNear(l.x, l.y, 0.35); return l.bset.has(ST.boro); };
  const segIn = s => { if (!ST.boro) return true; if (!s.bset) { s.bset = new Set(); for (const p of s.pts) { const b = boroAt(p[0], p[1]); if (b) s.bset.add(b); } } return s.bset.has(ST.boro); };
  const pinIn = s => { if (!ST.boro) return true; if (!s.bset) { const q = SPOTS[s.id]; s.bset = q.boro ? new Set(q.boro) : boroNear(s.x, s.y, /crossings|bridge/.test(s.id) ? 1.2 : 0.3); } return s.bset.has(ST.boro); };
  const labIn = L => { if (!ST.boro || L.kind === 'water') return true; if (!L.bset) L.bset = boroNear(L.x, L.y, 0.4); return L.kind === 'boro' ? L.bset.has(ST.boro) : L.bset.has(ST.boro); };
  const momentIn = m => { if (!ST.boro) return true; if (m.boro) return m.boro.includes(ST.boro); if (CITYWIDE.test(m.title)) return true; const [x, y] = m.xy || ll(...m.ll); return boroNear(x, y, 0.5).has(ST.boro); };
  // what a new bridge, tunnel or line connects: a line of light between its two ends, with their names
  const evLink = e => { const q = typeof EVLINKS !== 'undefined' && EVLINKS[e[3]]; if (!q) return null; if (typeof q !== 'string') return q; const c = CROSSINGS.find(k => k[0] === q), n = CROSSENDS[q]; if (!c || !n) return null; const a = c[4][0], b = c[4][c[4].length - 1]; return [[a[0], a[1], n[0]], [b[0], b[1], n[1]], n[2]]; };
  const short = t => { if (!t) return ''; let q = t.split(/(?<=[.!?])\s/)[0]; if (q.length > 118) q = q.slice(0, 114).replace(/\s\S*$/, '') + '…'; return `<em>${esc(q)}</em>`; };
  const lkMat = new THREE.MeshBasicMaterial({ color: 0xffc14d, transparent: true, opacity: 0.95, depthTest: false }), lkDot = new THREE.MeshBasicMaterial({ color: 0xfff1c9, transparent: true, depthTest: false });
  function linkFx(a, b, names) {
    const D = Math.max(0.05, Math.hypot(b[0] - a[0], b[1] - a[1])), ha = gy(a[0], a[1]), hb = gy(b[0], b[1]), r = Math.min(0.035, Math.max(0.006, D * 0.008)), g = new THREE.Group();
    if (names) { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0], ha + 0.02, -a[1]), new THREE.Vector3((a[0] + b[0]) / 2, Math.max(ha, hb) + D * 0.34, -(a[1] + b[1]) / 2), new THREE.Vector3(b[0], hb + 0.02, -b[1])); const tube = new THREE.Mesh(new THREE.TubeGeometry(cv, 40, r, 6), lkMat); tube.renderOrder = 7; g.add(tube); }
    for (const [p, h] of [[a, ha], [b, hb]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 2.6, 14, 10), lkDot); s.position.set(p[0], h + 0.02, -p[1]); s.renderOrder = 8; g.add(s); }
    scene.add(g); const labs = names ? names.map((n, i) => { const el = document.createElement('div'); el.className = 'lkend'; el.innerHTML = `<b>${esc(n)}</b>`; pinsEl.appendChild(el); return [el, i ? b : a]; }) : [];
    return { place(put, hide) { g.visible = !hide; let far = true; if (labs.length && !hide) { PV.set(a[0], ha, -a[1]).project(camera); const x = PV.x, y = PV.y; PV.set(b[0], hb, -b[1]).project(camera); far = Math.hypot((PV.x - x) * innerWidth / 2, (PV.y - y) * innerHeight / 2) > 130; } for (const [el, p] of labs) { if (hide || !far) el.style.display = 'none'; else put(el, p[0], p[1], 0.03); } }, drop() { scene.remove(g); g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); for (const [el] of labs) el.remove(); } };
  }
  let callouts = [];
  let lastCallY = -1e9;
  function clearCallouts() { for (const c of callouts) { c.el.remove(); if (c.link) c.link.drop(); } callouts = []; }
  function restackCallouts() { callouts.sort((a, b) => a.born - b.born).forEach((c, k) => c.el.style.setProperty('--h', (34 + (callouts.length - 1 - k) * 40) + 'px')); }
  function updateCallouts() {
    if (!ST.layers.callouts) { clearCallouts(); return; }
    const y = Math.floor(ST.year), max = MOBILE ? 1 : 3, now = performance.now();
    if (y < lastCallY || y > lastCallY + 40) clearCallouts();   // scrubbed backwards or jumped far: start fresh
    lastCallY = y;
    const seenF = new Set();
    const lms = ST.layers.landmarks ? LMS.filter(l => lmIn(l) && Math.floor(l.done) === y && l.done <= ST.year + 0.02 && l.id !== 'memorial') : [];
    const ops = !ST.layers.lines ? [] : SEGS.filter(s => segIn(s) && Math.floor(s.o) === y && s.o <= ST.year + 0.02 && !(s.rail && !ST.layers.rail)).filter(s => { if (seenF.has(s.fam)) return false; seenF.add(s.fam); return true; }).slice(-2);
    const lmNames = lms.map(l => l.name.toLowerCase().replace(/ \(.*\)$/, ''));
    const evs = EVENTS.filter(e => evIn(e) && e[0] <= y && e[0] >= y - (y < 1800 ? 12 : 1) && e[5] != null && !lmNames.some(n => e[3].toLowerCase().includes(n))).slice(-(max - Math.min(ops.length, max - 1)));
    const items = [...lms.map(l => ({ l, key: 'l' + l.id })), ...ops.map(s => ({ s, key: 's' + s.fam.i + s.open })), ...evs.map(e => ({ e, key: 'e' + e[0] + e[3] }))].slice(0, max);
    const have = new Set(callouts.map(c => c.key));
    for (const it of items) {
      if (have.has(it.key)) { const c = callouts.find(q => q.key === it.key); c.yr = y; continue; }
      const el = document.createElement('div'); el.className = 'pin';
      let entry;
      if (it.l) {
        const l = it.l;
        el.innerHTML = `<div class="stem"></div><div class="base"></div><div class="card op" style="--c:#8c7b62"><span>Finished ${esc(l.date.length < 24 ? l.date : String(Math.floor(l.done)))}</span><b>${esc(l.name)}</b><em>${esc([htTxt(l), l.record].filter(Boolean).join(' · ') || l.kind)}</em><i>Tap for the full card</i></div>`;
        el.addEventListener('click', () => openLm(l.id, false));
        entry = { el, x: l.x, y: l.y, lm: l };
      } else if (it.s) {
        const s = it.s, f = s.fam, col = segColor(s, s.o + .01) || '#888';
        const ft = segFromTo(s), w = Math.abs(s.o - f.o) < 0.01 && whyOf(f.name) ? firstOf(whyOf(f.name).need, MOBILE ? 110 : 170) : '', fact = w ? '' : segWhy(s) || f.facts[0] || '';
        el.innerHTML = `<div class="stem"></div><div class="base"></div><div class="card op" style="--c:${col}"><span>Opens ${esc(fmtD(s.open))}</span><b>${esc(f.name)}</b>${ft ? `<em class="ft">${esc(ft)}</em>` : ''}${fact ? `<em>${esc(fact.length > 110 ? fact.slice(0, 107).replace(/\s\S*$/, '') + '…' : fact)}</em>` : ''}${w ? `<em class="why"><b>Why?</b> ${esc(w)}</em>` : ''}<i>Tap for the full card</i></div>`;
        el.addEventListener('click', () => openFam(f, false));
        const pa = s.pts[0], pb = s.pts[s.pts.length - 1]; entry = { el, x: s.mid[0], y: s.mid[1], link: linkFx([pa[0], pa[1]], [pb[0], pb[1]], null) };
      } else {
        const e = it.e;
        el.innerHTML = `<div class="stem"></div><div class="base"></div><div class="card"><span>${e[1] ? fmtD(e[1]) : e[0]}</span><b>${esc(e[3])}</b>${eventWhy(e) ? `<em class="why"><b>Why?</b> ${esc(eventWhy(e))}</em>` : short(e[4])}</div>`; const lk = evLink(e);
        el.addEventListener('click', () => showEvent(e));
        let [x, yy] = ll(e[5], e[6]); if (ST.boro && !inB(x, yy, 1.4)) { const v = BOROUGHS[ST.boro].view; [x, yy] = ll(...v.ll); } entry = { el, x, y: yy, link: lk ? linkFx(ll(lk[0][0], lk[0][1]), ll(lk[1][0], lk[1][1]), [lk[0][2], lk[1][2]]) : null };
      }
      el.addEventListener('pointerenter', () => { entry.hover = true; }); el.addEventListener('pointerleave', () => { entry.hover = false; entry.born = Math.max(entry.born, performance.now() - (ST.hold || 3) * 500); });
      Object.assign(entry, { key: it.key, yr: y, born: now }); pinsEl.appendChild(el); callouts.push(entry);
    }
    while (callouts.length > max) {   // too many on screen: drop the oldest from an earlier year
      const old = callouts.filter(c => c.yr < y).sort((a, b) => a.born - b.born)[0] || callouts.slice().sort((a, b) => a.born - b.born)[0];
      old.el.remove(); if (old.link) old.link.drop(); callouts.splice(callouts.indexOf(old), 1);
    }
    restackCallouts();
  }
  function expireCallouts(now) {   // captions from past years fade after the chosen hold time
    const y = Math.floor(ST.year), hold = (ST.hold || 3) * 1000; let changed = false;
    for (const c of callouts.slice()) if (c.yr < y && !c.hover && now - c.born > hold) { c.el.classList.add('out'); if (now - c.born > hold + 400) { c.el.remove(); if (c.link) c.link.drop(); callouts.splice(callouts.indexOf(c), 1); changed = true; } }
    if (changed) restackCallouts();
  }
  const PV = new THREE.Vector3();
  let hudRects = [], hudT = 0;
  const inHud = (x, y) => hudRects.some(r => x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14);
  function placePins() {
    if (performance.now() - hudT > 500) { hudT = performance.now(); hudRects = ['#title .year', '#title .era', '#stats', '#stats2', '#mapsrc', '#spotChips .spotChip', '#panel', '#dock', '#tools', '#mapctl'].map(s => document.querySelector(s)).filter(e => e && e.offsetParent !== null).map(e => e.getBoundingClientRect()).filter(r => r.width > 0); }
    const wpx = innerWidth, hpx = innerHeight;
    const put = (el, x, y, lift) => {
      PV.set(x, gy(x, y) + lift, -y).project(camera);
      if (PV.z > 1 || PV.x < -1.1 || PV.x > 1.1 || PV.y < -1.1 || PV.y > 1.1) { el.style.display = 'none'; return; }
      el.style.display = ''; el.style.transform = `translate(${(PV.x * 0.5 + 0.5) * wpx}px,${(-PV.y * 0.5 + 0.5) * hpx}px)`;
    };
    const placed = [], quiet = !!(life && life.momentQuiet && life.momentQuiet());   // a moment that fills the screen hides the map's labels and pins
    const inDio = (x, y) => { const m = DMASK.m; if (!m) return false; const dx = x - m.cx, dy = y - m.cy, c = Math.cos(m.rot), s2 = Math.sin(m.rot); return Math.abs(dx * c + dy * s2) < m.hx && Math.abs(-dx * s2 + dy * c) < m.hy; };
    const boxes = [];   // everything placed so far, as [centre x, centre y, half width, half height]
    const hits = (x, y, hw, hh) => boxes.some(b => Math.abs(b[0] - x) < b[2] + hw && Math.abs(b[1] - y) < b[3] + hh);
    for (const s of spotEls) {
      if (quiet || !ST.layers.spots || ST.year < s.first || !pinIn(s)) { s.el.style.display = 'none'; continue; }
      PV.set(s.x, gy(s.x, s.y) + 0.05, -s.y).project(camera);
      const sx = (PV.x * 0.5 + 0.5) * wpx, sy = (-PV.y * 0.5 + 0.5) * hpx;
      if (PV.z > 1 || inHud(sx, sy) || placed.some(([a, b]) => Math.hypot(a - sx, b - sy) < 58)) { s.el.style.display = 'none'; continue; }
      placed.push([sx, sy]); boxes.push([sx, sy, 13, 13]); s.el.style.display = ''; s.el.style.transform = `translate(${sx}px,${sy}px)`;
    }
    const cdist0 = camera.position.distanceTo(controls.target), win = cdist0 < 5 ? 1e4 : cdist0 < 14 ? 120 : cdist0 < 40 ? 40 : 12;
    const mxy = life && life.momentXY ? life.momentXY() : null;   // during a moment, keep markers off its subject
    const nearM = (x, y) => mxy && Math.hypot(x - mxy[0], y - mxy[1]) < 0.9;
    let evLeft = MOBILE ? 9 : 16; const gap = MOBILE ? 46 : 40;
    for (let ei = evMarks.length - 1; ei >= 0; ei--) {   // newest first, so the latest events win the space
      const m = evMarks[ei], age = ST.year - m.t;
      if (quiet || !ST.layers.markers || !evIn(m.e) || age < 0 || age > win || evLeft <= 0 || nearM(m.x, m.y) || inDio(m.x, m.y)) { m.el.style.display = 'none'; continue; }
      PV.set(m.x, gy(m.x, m.y) + 0.03, -m.y).project(camera);
      const sx = (PV.x * 0.5 + 0.5) * wpx, sy = (-PV.y * 0.5 + 0.5) * hpx;
      if (PV.z > 1 || sx < 0 || sx > wpx || sy < 0 || sy > hpx || inHud(sx, sy) || placed.some(([a, b]) => Math.hypot(a - sx, b - sy) < gap)) { m.el.style.display = 'none'; continue; }
      placed.push([sx, sy]); boxes.push([sx, sy, 12, 12]); evLeft--; m.el.style.display = ''; m.el.style.transform = `translate(${sx}px,${sy}px)`;
      const nw = age < 1.2; if (nw !== m.isNew) { m.isNew = nw; m.el.classList.toggle('new', nw); }
      m.el.style.opacity = nw ? 1 : Math.max(0.55, 1 - age / 200);
    }
    const cb = [];
    for (const c of callouts) if (c.link) c.link.place(put, quiet || !!mxy);
    for (const c of callouts) { if (mxy || inDio(c.x, c.y)) { c.el.style.display = 'none'; continue; } put(c.el, c.x, c.y, c.lm ? c.lm.top * bScale() / 1000 + 0.02 : 0.05); if (c.el.style.display === 'none') continue; const r = c.el.querySelector('.card').getBoundingClientRect(); if (r.top < 4 || r.right > innerWidth - 4 || inHud(r.left + 10, r.top + 10) || inHud(r.right - 10, r.top + 10) || cb.some(q => !(r.right < q.left || r.left > q.right || r.bottom < q.top || r.top > q.bottom))) c.el.style.display = 'none'; else { cb.push(r); boxes.push([(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width / 2 + 4, r.height / 2 + 4]); } }
    const yr = ST.year; const cdist = camera.position.distanceTo(controls.target);
    for (const L of lmLabels) {
      const l = L.l;
      if (quiet || !lmIn(l) || !ST.layers.landmarks || !ST.layers.labels || cdist > (ST.boro ? 8 : ST.view === 'paper' ? 26 : 9) || !l.g.visible || l.ghost || l.k < 0.999) { L.el.style.display = 'none'; continue; }
      PV.set(l.x, lmTopY(l) + 0.03, -l.y).project(camera);
      if (PV.z > 1) { L.el.style.display = 'none'; continue; }
      const hw = L.w * 3.5 + 9, hh = 10; let sx = (PV.x * 0.5 + 0.5) * wpx, sy = (-PV.y * 0.5 + 0.5) * hpx - 8;
      if (sx < 0 || sx > wpx || sy < 0 || sy > hpx) { L.el.style.display = 'none'; continue; }
      const spot = [[0, 0], [0, -22], [hw + 16, 6], [-hw - 16, 6]].find(([ox, oy]) => !inHud(sx + ox - hw * 0.8, sy + oy) && !inHud(sx + ox + hw * 0.8, sy + oy) && !hits(sx + ox, sy + oy - 10, hw, hh));   // above, higher, right, left: the first free place
      if (!spot) { L.el.style.display = 'none'; continue; } sx += spot[0]; sy += spot[1];
      boxes.push([sx, sy - 10, hw, hh]); L.el.style.display = ''; L.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-100%)`;
    }
    for (const L of labelEls) {
      if (quiet || !ST.layers.labels || yr < L.a || yr >= L.b + 1 || cdist > L.far * (ST.boro ? 2.3 : 1) || !labIn(L)) { L.el.style.display = 'none'; continue; }
      PV.set(L.x, gy(L.x, L.y) + 0.02, -L.y).project(camera);
      if (PV.z > 1) { L.el.style.display = 'none'; continue; }
      const sx = (PV.x * 0.5 + 0.5) * wpx, sy = (-PV.y * 0.5 + 0.5) * hpx; const hw = L.w * parseFloat(L.el.style.fontSize) * 0.36 + 6, hh = 10;
      if (sx < -50 || sx > wpx + 50 || sy < 0 || sy > hpx || inHud(sx, sy) || boxes.some(b => Math.abs(b[0] - sx) < b[2] + hw && Math.abs(b[1] - sy) < b[3] + hh)) { L.el.style.display = 'none'; continue; }
      boxes.push([sx, sy, hw, hh]); L.el.style.display = ''; L.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-50%)`;
    }
  }

  // ---------- panel ----------
  const pbody = $('#pbody'); let tab = 'year';
  const tabs = { year: $('#tabYear'), lines: $('#tabLines'), cars: $('#tabCars'), cos: $('#tabCos'), places: $('#tabPlaces'), story: $('#tabStory') };
  const panelEl = $('#panel'); const sheetMode = () => innerWidth <= 980;
  function openPanel() { if (sheetMode()) panelEl.classList.add('open'); else document.body.classList.remove('pclosed'); hudT = 0; }
  function closePanel() { if (sheetMode()) panelEl.classList.remove('open'); else document.body.classList.add('pclosed'); hudT = 0; }
  const panelOpen = () => sheetMode() ? panelEl.classList.contains('open') : !document.body.classList.contains('pclosed');
  function setTab(t) { tab = t; for (const [k, b] of Object.entries(tabs)) b.setAttribute('aria-selected', k === t); renderPanel(); openPanel(); }
  $('#pclose').onclick = closePanel;
  tabs.year.onclick = () => setTab('year'); tabs.lines.onclick = () => setTab('lines'); tabs.cars.onclick = () => setTab('cars'); tabs.cos.onclick = () => setTab('cos'); tabs.places.onclick = () => setTab('places'); tabs.story.onclick = () => { story = story || { kind: 'intro' }; setTab('story'); };
  $('#sheetbtn').onclick = () => panelOpen() ? closePanel() : openPanel();
  let story = { kind: 'intro' }; const back = [];
  const NOW = 2026.95;
  const yrs = n => `${n} year${n === 1 ? '' : 's'}`;
  const mi = km => (km * 0.621371);
  const dotOf = s => `<i class="dot" style="background:${segColor(s, Math.max(Math.min(ST.year, s.c - 0.01), s.o + 0.01)) || STRUCT_COL[s.pts[0][2]]}"></i>`;
  const segWhy = s => (SEGINFO[s.id] && SEGINFO[s.id][2]) || s.note || '', closeWhy = s => CLOSEINFO[s.id] || '';
  const segFromTo = s => { const q = SEGINFO[s.id]; if (q) return `${q[0]} → ${q[1]}`; const st = s.stations.map(i => stnById[i]?.name).filter(Boolean); return st.length >= 2 ? `${st[0]} → ${st[st.length - 1]}` : ''; };
  const coKey = op => COMPANY_ALIAS[op] || op;
  const coName = op => (COMPANIES[coKey(op)] || {}).name || (OPS[op] || [, op])[1];
  const opLink = (op, label) => `<button class="lnk" data-co="${esc(coKey(op))}">${esc(label || (OPS[op] || [, op])[1])}</button>`;
  const famLink = (f, label) => `<button class="lnk" data-fam="${f.i}">${esc(label || f.name)}</button>`;
  const stnLink = (id, label) => `<button class="lnk" data-stn="${id}">${esc(label || stnById[id]?.name || '')}</button>`;
  function fareAt(y) { let c = null; for (const [d, v] of FARES) if (dy(d) <= y) c = v; return c; }
  const fareTxt = c => c == null ? '' : c < 100 ? `${c}¢` : `$${(c / 100).toFixed(2)}`;
  function rivalryAt(y) { for (const [a, b, t] of RIVALRIES) if (y >= a && y < b) return t; return ''; }
  function statusAt(key, y) { const c = COMPANIES[key]; if (!c) return []; return (c.status || []).filter(([a, b]) => y >= a && y < b).map(x => x[2]); }
  const isTrouble = t => /receiver|bankrupt|losing|crisis/i.test(t);

  // per-family derived numbers
  for (const f of FAMS) {
    f.o = Math.min(...f.segs.map(s => s.o)); f.alive = f.segs.some(s => !s.close); f.c = f.alive ? null : Math.max(...f.segs.map(s => s.c));
    f.group = f.segs[0].group;
    f.stations = [...new Set(f.segs.flatMap(s => s.stations))].map(id => stnById[id]).filter(Boolean).sort((a, b) => a.o - b.o);
    let best = 0, by = Math.floor(f.o), today = 0;
    for (let y = Math.floor(f.o); y <= 2026; y++) { let k = 0; for (const s of f.segs) if (s.o <= y + 0.99 && s.c > y + 0.99) k += s.km; if (k > best + 1e-6) { best = k; by = y; } if (y === 2026) today = k; }
    f.kmMax = best; f.kmYear = by; f.kmToday = today;
    let el = 0, all = 0; for (const s of f.segs) { el += s.kmBy.el; all += s.km; } f.elShare = all ? el / all : 0;
    const per = new Map();
    for (const s of f.segs) s.ops.forEach(([d, o], i) => { const a = Math.max(dy(d), s.o), b = Math.min(i + 1 < s.ops.length ? dy(s.ops[i + 1][0]) : 9999, s.c); if (b <= a) return; const n = (OPS[o] || [, o])[1]; const e = per.get(n) || { op: o, a, b }; e.a = Math.min(e.a, a); e.b = Math.max(e.b, b); per.set(n, e); });
    f.owners = [...per.entries()].map(([n, e]) => ({ n, ...e })).sort((p, q) => p.a - q.a);
  }
  const famsByGroup = g => FAMS.filter(f => f.group === g).sort((a, b) => a.o - b.o);

  function ledgerHTML() {
    const y = Math.floor(ST.year);
    const items = [];
    for (const e of EVENTS) if (e[0] === y && evIn(e)) items.push({ k: e[1] ? dy(e[1]) : e[0] + 0.5, d: e[1] ? fmtD(e[1]) : String(y), t: e[3], x: (evLink(e) ? `Connects ${evLink(e)[0][2]} and ${evLink(e)[1][2]}. ` : '') + (e[4] || ''), why: eventWhy(e), col: e[2] === 'unify' ? '#1c1b19' : '#9a8f80', ev: e });
    const opened = SEGS.filter(s => Math.floor(s.o) === y && segIn(s)), closed = SEGS.filter(s => s.close && Math.floor(s.c) === y && segIn(s));
    const byFam = (arr, verb) => { const m = new Map(); for (const s of arr) { if (!m.has(s.fam)) m.set(s.fam, []); m.get(s.fam).push(s); } return [...m].map(([f, ss]) => ({ k: verb === 'Opened' ? ss[0].o : ss[0].c, d: fmtD(verb === 'Opened' ? ss[0].open : ss[0].close), t: `${verb}: ${f.name}`, x: (verb === 'Opened' ? ([...new Set(ss.map(segFromTo).filter(Boolean))].slice(0, 3).join('; ') + '. ' + (ss.map(segWhy).find(Boolean) || '')).replace(/^\. /, '') : ([...new Set(ss.map(segFromTo).filter(Boolean))].slice(0, 3).join('; ') + '. ' + (ss.map(closeWhy).find(Boolean) || '')).replace(/^\. /, '')) || '', why: verb === 'Opened' ? (Math.abs(ss[0].o - f.o) < 0.01 && whyOf(f.name) ? firstOf(whyOf(f.name).need, 190) : '') : (f.c && Math.abs(ss[0].c - f.c) < 1 && whyOf(f.name) && !ss.some(closeWhy) ? firstOf(whyOf(f.name).gone, 190) : ''), col: segColor(ss[0], verb === 'Opened' ? ss[0].o + .01 : ss[0].c - .01) || '#888', fam: f, more: true })); };
    items.push(...byFam(opened, 'Opened'), ...byFam(closed, 'Closed'));
    const ch = new Map(); const approx = new Set();
    for (const s of SEGS) s.ops.forEach(([d, o], i) => { if (i && Math.floor(dy(d)) === y && s.o < dy(d)) { const key = `${(OPS[s.ops[i - 1][1]] || [, s.ops[i - 1][1]])[1]} → ${(OPS[o] || [, o])[1]}`; if (!ch.has(key)) ch.set(key, { lines: new Set(), op: o }); ch.get(key).lines.add(s.fam.name); if (String(d)[0] === '~') approx.add(key); } });
    for (const [k, v] of ch) { const arr = [...v.lines]; items.push({ k: y + 0.5, d: approx.has(k) ? 'c. ' + y : String(y), t: 'New owner: ' + k, x: arr.length > 6 ? `${arr.length} lines, including ${arr.slice(0, 5).join(', ')}` : arr.join(', '), col: (OPS[v.op] || ['#555'])[0], co: coKey(v.op), more: true }); }
    const lmShort = l => l.name.toLowerCase().replace(/ \(.*\)$/, '');
    const evT = EVENTS.filter(e => e[0] === y).map(e => e[3].toLowerCase());
    if (ST.layers.landmarks) for (const l of LMS.filter(lmIn)) {
      if (Math.floor(l.done) === y && !evT.some(t => t.includes(lmShort(l)))) items.push({ k: l.done, d: l.date.length < 24 ? l.date : String(y), t: `Finished: ${l.name}`, x: [htTxt(l), l.record].filter(Boolean).join(' · '), col: '#8c7b62', lm: l.id, more: true });
      if (l.razed && Math.floor(l.razed[0]) === y) items.push({ k: l.razed[0], d: String(y), t: `Demolition begins: ${l.name}`, x: '', col: '#b3261e', lm: l.id, more: true });
    }
    for (const [d, c] of FARES) if (Math.floor(dy(d)) === y) items.push({ k: dy(d), d: fmtD(d), t: `Subway fare: ${fareTxt(c)}`, x: y === 1904 ? 'The first subway fare. It stayed a nickel for 44 years.' : '', col: '#1c1b19' });
    for (const [k, c] of Object.entries(COMPANIES)) for (const [a, , t] of c.status || []) if (Math.floor(a) === y) items.push({ k: a, d: String(y), t: `${c.name}: ${t}`, x: '', col: isTrouble(t) ? '#b3261e' : '#55524c', co: k, more: true });
    items.sort((a, b) => a.k - b.k);
    const st = statsFor(ST.year), fare = fareAt(ST.year);
    let h = `<h3>${y}</h3><p style="color:var(--ink2)">${esc(eraOf(ST.year))}${fare ? ` · Subway fare ${fareTxt(fare)}` : ''}</p>`;
    if (!items.length) h += `<p class="empty">Nothing opened or closed this year. Press play or drag the timeline — tick marks show the years with events. The Companies tab shows who owned what in ${y}.</p>`;
    else h += `<ul class="led">${items.map((it, i) => `<li data-i="${i}"><i class="bar" style="background:${it.col}"></i><div><div class="d">${esc(it.d)}</div><div class="t">${esc(it.t)}</div>${it.x ? `<div class="x">${esc(it.x)}</div>` : ''}${it.why ? `<div class="x why"><b>Why?</b> ${esc(it.why)}</div>` : ''}${it.more ? '<div class="go">Open the full card ›</div>' : ''}</div></li>`).join('')}</ul>`;
    if (y >= 1832) h += `<h5>Network this year</h5><p>${Math.round(st.el)} km elevated · ${Math.round(st.sub)} km underground · ${Math.round(st.surf)} km surface/embankment rapid transit · ${Math.round(st.rail)} km commuter rail shown</p>`;
    ledgerItems = items;
    return h;
  }
  let ledgerItems = [];
  const GROUPS = ['Manhattan els', 'Brooklyn els', 'IRT subway', 'BMT subway', 'IND subway', 'PATH', 'Staten Island Railway', 'Commuter rail', 'Parks'];
  function ridersSVG() {   // subway rides per year, 1901 to 2025
    const W0 = 360, H0 = 150, X = y => 30 + (y - 1901) / 124 * (W0 - 40), Y = v => H0 - 22 - v / 2200 * (H0 - 40), P = RIDERS.map(([y, v]) => `${X(y).toFixed(1)},${Y(v).toFixed(1)}`).join(' '), now = Math.min(2025, Math.max(1901, ST.year)), i = Math.max(0, RIDERS.findIndex(q => q[0] > now) - 1), at = now >= 2025 ? RIDERS[RIDERS.length - 1] : RIDERS[i];
    return `<svg class="riders" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Subway rides per year from 1901 to 2025">${[0, 500, 1000, 1500, 2000].map(v => `<line x1="30" x2="${W0 - 10}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(0,0,0,.1)"/><text x="26" y="${Y(v) + 3.5}" text-anchor="end">${v ? v / 1000 : 0}</text>`).join('')}<polygon points="30,${Y(0)} ${P} ${X(2025)},${Y(0)}" fill="rgba(43,98,200,.16)"/><polyline points="${P}" fill="none" stroke="#2b62c8" stroke-width="2" stroke-linejoin="round"/>${[1904, 1946, 1982, 2015].map(y => { const v = (RIDERS.find(q => q[0] === y) || [0, 0])[1]; return `<text x="${X(y)}" y="${H0 - 6}" text-anchor="middle">${y}</text>${v ? `<circle cx="${X(y)}" cy="${Y(v)}" r="3" fill="#fff" stroke="#2b62c8" stroke-width="1.8"/>` : ''}`; }).join('')}${ST.year >= 1901 ? `<line x1="${X(at[0])}" x2="${X(at[0])}" y1="8" y2="${Y(0)}" stroke="#b3261e" stroke-dasharray="3 3"/><circle cx="${X(at[0])}" cy="${Y(at[1])}" r="4" fill="#b3261e"/>` : ''}</svg><p class="kbd">Billions of rides a year on the subway and els. ${ST.year >= 1901 ? `<b>${at[0]}: ${at[1] >= 1000 ? (at[1] / 1000).toFixed(2) + ' billion' : at[1] + ' million'}.</b> ` : ''}The most ever was 2.07 billion in 1946. The least since the 1910s, before the pandemic, was in 1982.</p>`;
  }
  function carsHTML() {
    const y = ST.year, fy = Math.floor(y), run = CARS.filter(c => y >= c.y[0] && y < c.y[1] + 1), later = CARS.filter(c => y < c.y[0]), gone = CARS.filter(c => y >= c.y[1] + 1), big = CARS.filter(c => c.cap && c.tr).map(c => ({ c, n: c.cap * c.tr })).sort((a, b) => b.n - a.n), mx = big[0].n;
    const one = c => `<article class="cc"><header><b>${esc(c.name)}</b>${c.nick ? `<i>${esc(c.nick)}</i>` : ''}<span>${esc(c.built)}</span></header>${drawCar(c)}<div class="spec"><span><b>${c.ft[0].toFixed(c.ft[0] % 1 ? 1 : 0)} ft</b> long</span><span><b>${c.ft[1].toFixed(1)} ft</b> wide</span>${c.seats ? `<span><b>${c.seats}</b> seats</span>` : ''}${c.cap ? `<span><b>${c.cap}</b> people, packed</span>` : ''}${c.n ? `<span><b>${c.n.toLocaleString()}</b> built</span>` : ''}</div><p class="ran"><b>Where:</b> ${esc(c.ran)}</p><ul class="fl">${c.facts.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="kbd">${esc(c.div)} · built by ${esc(c.maker)}${c.mus ? ' · <b>see one at the Transit Museum in Brooklyn</b>' : ''}</p></article>`;
    return `<h3>The trains</h3><p style="color:var(--ink2);font-size:14px">Every drawing is to the same scale. Letter lines (the B Division) use cars 10 feet wide. Number lines (the A Division) use cars almost 9 feet wide and 51 feet long, because the first tunnels were dug narrower. That is why an A train can never run on the 1.</p>
      <details class="hold"><summary>Which trains held the most people?</summary><div class="bars">${big.map(({ c, n }) => `<div><span>${esc(c.name)}</span><i style="width:${(n / mx * 100).toFixed(0)}%"></i><b>${n.toLocaleString()}</b></div>`).join('')}</div><p class="kbd">Seats plus standing room, for a full train of ${'the usual length'}. The city planned the old IND cars for very tight crowds, so they come out on top.</p></details>
      ${run.length ? `<h5>Running in ${fy}</h5>${run.map(one).join('')}` : `<p class="empty">No subway or el cars yet in ${fy}.</p>`}${later.length ? `<h5>Still to come</h5>${later.map(one).join('')}` : ''}${gone.length ? `<h5>Retired by ${fy}</h5>${gone.slice().reverse().map(one).join('')}` : ''}`;
  }
  function linesHTML() {
    let h = `<h5 style="margin-top:0">How many people rode</h5>${ridersSVG()}<p style="color:var(--ink2);font-size:14px">Every line's card: who built it, where the idea came from, how big and how old it is, who owned it, and every opening and closing. You can also click any line, station or bridge on the map.</p><div class="lines">`;
    for (const g of GROUPS) {
      const fs = famsByGroup(g); if (!fs.length) continue;
      h += `<details ${g.includes('els') || g.includes('subway') ? 'open' : ''}><summary>${esc(g)}<span class="kbd">${fs.length}</span></summary>`;
      for (const f of fs) h += `<div class="ln ${ST.hi === f.i ? 'on' : ''}" data-fam="${f.i}">${dotOf(f.segs[0])}<span>${esc(f.name)}</span><span class="yr">${Math.floor(f.o)}–${f.c ? Math.floor(f.c) : ''}</span></div>`;
      h += `</details>`;
    }
    return h + `</div>`;
  }
  function cosHTML() {
    const y = ST.year, fy = Math.floor(y);
    const m = new Map();
    for (const s of SEGS) { if (s.o > y || s.c <= y) continue; const op = opAt(s, y); if (op === 'park') continue; const k = coKey(op); const e = m.get(k) || { k, op, km: 0, fams: new Set(), rail: s.rail }; e.km += s.km; e.fams.add(s.fam); m.set(k, e); }
    const list = [...m.values()].sort((a, b) => (a.rail - b.rail) || (b.km - a.km));
    const fare = fareAt(y), riv = rivalryAt(y);
    let h = `<h3>Who owns what in ${fy}</h3>`;
    h += fare ? `<p><span class="chip">Subway fare: ${fareTxt(fare)}</span></p>` : fy >= 1868 ? `<p class="kbd">No subway yet — the els charged their own fares.</p>` : '';
    if (riv) h += `<div class="riv"><b>The competition</b><p>${esc(riv)}</p></div>`;
    if (!list.length) return h + `<p class="empty">No railways or rapid transit yet in ${fy}. The first street railway arrives in 1832.</p>`;
    h += `<ul class="cos">${list.map(e => { const c = COMPANIES[e.k]; const sts = statusAt(e.k, y); const trouble = sts.some(isTrouble);
      return `<li data-co="${esc(e.k)}"><div class="cohead"><i class="dot" style="background:${(OPS[e.op] || ['#777'])[0]}"></i><b>${esc(c ? c.name : coName(e.op))}</b>${trouble ? '<span class="warn">Money trouble</span>' : ''}</div>
        <div class="x">${Math.round(e.km)} km of line · ${e.fams.size} line${e.fams.size === 1 ? '' : 's'}: ${esc([...e.fams].map(f => f.name).slice(0, 4).join(', '))}${e.fams.size > 4 ? '…' : ''}</div>
        ${sts.map(t => `<div class="x st ${isTrouble(t) ? 'bad' : ''}">${esc(t)}</div>`).join('')}<div class="go">Company card ›</div></li>`; }).join('')}</ul>`;
    return h;
  }
  // why a line was built, who pushed for it, what it changed, and why it closed
  const whyOf = name => (typeof WHY !== 'undefined' && WHY[name]) || null;
  function whyBox(name) { const w = whyOf(name); if (!w) return ''; return `<div class="whybox"><h5>Why was it built?</h5><p>${esc(w.need)}</p>${w.push ? `<h6>Who wanted it</h6><p>${esc(w.push)}</p>` : ''}${w.after ? `<h6>What it changed</h6><p>${esc(w.after)}</p>` : ''}${w.gone ? `<h6 class="gone">Why it closed</h6><p>${esc(w.gone)}</p>` : ''}</div>`; }
  const eventWhy = e => (typeof EVENT_WHY !== 'undefined' && EVENT_WHY[e[3]]) || '', pushWhy = id => (typeof PUSH_WHY !== 'undefined' && PUSH_WHY[id]) || {};
  const firstOf = (t, n) => { if (!t) return ''; if (t.length <= n) return t; const S = t.match(/[^.!?]+[.!?]+/g) || [t]; let o = ''; for (const q of S) { if (o && (o + q).length > n) break; o += q; } return o.trim(); };
  function famCard(f) {
    const age = f.alive ? `Opened ${Math.floor(f.o)} — ${yrs(Math.floor(NOW - f.o))} ago` : `Ran ${Math.floor(f.o)}–${Math.floor(f.c)} (${yrs(Math.round(f.c - f.o))}); gone for ${yrs(Math.floor(NOW - f.c))}`;
    const evs = [];
    for (const s of f.segs) {
      evs.push({ y: s.o, d: s.open, t: `Opens${segFromTo(s) ? ': ' + segFromTo(s) : (s.line !== f.name ? ': ' + s.line : '')}`, n: segWhy(s), col: segColor(s, s.o + .01) || '#888' });
      if (s.close) evs.push({ y: s.c, d: s.close, t: `Closes${segFromTo(s) ? ': ' + segFromTo(s) : (s.line !== f.name ? ': ' + s.line : '')}`, n: closeWhy(s), col: segColor(s, s.c - .01) || '#888', cl: true });
      s.ops.forEach(([d, o], i) => { if (i && dy(d) < s.c && dy(d) > s.o) evs.push({ y: dy(d), d, t: `Now run by ${(OPS[o] || [, o])[1]}`, col: (OPS[o] || ['#888'])[0] }); });
    }
    evs.sort((a, b) => a.y - b.y);
    const seen = new Set(); const uniq = evs.filter(e => { const k = e.d + e.t; if (seen.has(k)) return false; seen.add(k); return true; });
    const nSt = f.stations.length, nOpen = f.stations.filter(s => !s.close).length;
    return `<h3>${esc(f.name)}</h3><p><span class="chip">${esc(f.group)}</span> <span class="chip">${f.alive ? 'Still running' : 'Gone since ' + Math.floor(f.c)}</span></p>
      ${whyBox(f.name)}
      <div class="facts">
        <div><span>Age</span><b>${esc(age)}</b></div>
        <div><span>Size</span><b>${f.kmMax.toFixed(1)} km (${mi(f.kmMax).toFixed(1)} mi) of route at its largest${f.kmYear ? ` (${f.kmYear})` : ''}${f.alive && Math.abs(f.kmToday - f.kmMax) > 0.2 ? `; ${f.kmToday.toFixed(1)} km today` : ''}${f.elShare > 0.05 ? ` · ${Math.round(f.elShare * 100)}% elevated` : ''}</b></div>
        ${nSt ? `<div><span>Stations</span><b>${nSt} on today's map${nOpen < nSt ? `, ${nOpen} still open` : ''}</b></div>` : ''}
        ${f.built ? `<div><span>Built by</span><b>${esc(f.built)}</b></div>` : ''}
        ${f.idea && !whyOf(f.name) ? `<div><span>The idea</span><b>${esc(f.idea)}</b></div>` : ''}
      </div>
      <div class="storybtns"><button class="btn" data-act="play" data-y="${f.o - 0.3}">Watch it from ${Math.floor(f.o)}</button><button class="btn" data-act="frame">Fly to it</button><button class="btn" data-act="clear">Clear highlight</button></div>
      ${f.facts.length ? `<h5>Did you know?</h5><ul class="fl">${f.facts.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <h5>Who ran it</h5><ul class="own">${f.owners.map(o => `<li><i class="dot" style="background:${(OPS[o.op] || ['#777'])[0]}"></i>${opLink(o.op, o.n)}<span class="yr">${Math.floor(o.a)}–${o.b > 2100 ? 'today' : Math.floor(o.b)}</span></li>`).join('')}</ul>
      <h5>Year by year</h5><ul class="chron">${uniq.map(e => `<li class="${e.cl ? 'cl' : ''}" style="--c:${e.col}"><b>${esc(fmtD(e.d))}</b> — ${esc(e.t)}${e.n ? `<div class="note">${esc(e.n)}</div>` : ''}</li>`).join('')}</ul>
      ${nSt ? `<h5>Stations (opening year)</h5><div class="stl">${f.stations.map(s => `${stnLink(s.id, s.name)}<span class="yr">${esc(String(s.open).slice(0, 4))}${s.close ? '–' + String(s.close).slice(0, 4) : ''}</span>`).join('')}</div>` : ''}`;
  }
  function coCard(k) {
    const c = COMPANIES[k]; if (!c) return '<p class="empty">No profile yet.</p>';
    const ops = Object.keys(OPS).filter(o => coKey(o) === k);
    const fams = FAMS.filter(f => f.segs.some(s => s.ops.some(([, o]) => ops.includes(o)))).sort((a, b) => a.o - b.o);
    const y = ST.year, sts = statusAt(k, y);
    return `<h3>${esc(c.name)}</h3><p>${c.years ? `<span class="chip">${esc(c.years)}</span>` : ''}</p>
      ${sts.length ? `<div class="riv ${sts.some(isTrouble) ? 'bad' : ''}"><b>In ${Math.floor(y)}</b><p>${esc(sts.join('. '))}</p></div>` : ''}
      ${c.people ? `<div class="facts"><div><span>Key people</span><b>${esc(c.people)}</b></div>${c.rivals ? `<div><span>Rivals</span><b>${esc(c.rivals)}</b></div>` : ''}</div>` : c.rivals ? `<div class="facts"><div><span>Rivals</span><b>${esc(c.rivals)}</b></div></div>` : ''}
      ${c.body.map(p => `<p>${esc(p)}</p>`).join('')}
      ${(c.status || []).length ? `<h5>Milestones and money troubles</h5><ul class="chron">${c.status.map(([a, b, t]) => `<li style="--c:${isTrouble(t) ? '#b3261e' : '#1c1b19'}"><b>${Math.floor(a)}${Math.floor(b) > Math.floor(a) ? '–' + Math.floor(b) : ''}</b> — ${esc(t)}</li>`).join('')}</ul>` : ''}
      ${fams.length ? `<h5>Lines it ran</h5><div class="stl">${fams.map(f => `${famLink(f)}<span class="yr">${Math.floor(f.o)}</span>`).join('')}</div>` : ''}`;
  }
  function stnCard(id) {
    const s = stnById[id]; if (!s) return '';
    const segs = SEGS.filter(g => g.stations.includes(id));
    const first = segs.filter(g => Math.abs(g.o - s.o) < 0.01)[0] || segs[0];
    const op = first ? opAt(first, s.o + 0.01) : null;
    const STR = { el: 'Elevated', sub: 'Underground', open: 'Open cut (below street, open to the sky)', surf: 'At street level / embankment' };
    const age = s.close ? `Open ${String(s.open).slice(0, 4)}–${String(s.close).slice(0, 4)}` : `Opened ${fmtD(s.open)} — ${yrs(Math.floor(NOW - s.o))} ago`;
    const routes = Array.isArray(s.routes) ? s.routes.join(' ') : s.routes;
    return `<h3>${esc(s.name)}</h3><p><span class="chip">${esc(s.line)} line</span> <span class="chip">${esc(STR[s.st] || s.st)}</span></p>
      ${STATIONFACTS[id] ? `<div class="riv"><p>${esc(STATIONFACTS[id])}</p></div>` : ''}
      <div class="facts"><div><span>Age</span><b>${esc(age)}</b></div>
      ${op ? `<div><span>Opened by</span><b>${opLink(op)}</b></div>` : ''}
      ${routes && !s.close ? `<div><span>Trains today</span><b>${esc(routes)}</b></div>` : ''}
      ${s.gap ? `<div><span>Closed</span><b>${esc(fmtD(s.gap[0]))} to ${esc(fmtD(s.gap[1]))}</b></div>` : ''}
      <div><span>Line</span><b>${[...new Set(segs.map(g => g.fam))].map(f => famLink(f)).join(', ')}</b></div></div>
      <div class="storybtns"><button class="btn" data-act="year" data-y="${s.o + 0.4}">Go to ${String(s.open).slice(0, 4)}</button></div>
      <p class="kbd">Station positions and today's trains come from the MTA's station list. Older stations that have closed (on vanished els) aren't drawn.</p>`;
  }
  function crossCard(c) {
    const st = CROSSSTATS[c.name] || [];
    const age = c.close ? `Open ${Math.floor(c.o)}–${Math.floor(c.c)}` : `Opened ${fmtD(c.open)} — ${yrs(Math.floor(NOW - c.o))} ago`;
    return `<h3>${esc(c.name)}</h3><p><span class="chip">${c.type === 'bridge' ? 'Bridge' : 'Road tunnel'}</span></p>
      <div class="facts">${CROSSENDS[c.name] ? `<div><span>Connects</span><b>${esc(CROSSENDS[c.name][0])} ↔ ${esc(CROSSENDS[c.name][1])}</b></div><div><span>Carries</span><b>${esc(CROSSENDS[c.name][2])}</b></div>` : ''}<div><span>Age</span><b>${esc(age)}</b></div>${st[0] ? `<div><span>Size</span><b>${esc(st[0])}</b></div>` : ''}${st[1] ? `<div><span>Designed by</span><b>${esc(st[1])}</b></div>` : ''}</div>
      ${c.fact ? `<p>${esc(c.fact)}</p>` : ''}<div class="storybtns"><button class="btn" data-act="year" data-y="${c.o + 0.3}">Go to ${Math.floor(c.o)}</button></div>`;
  }
  const htTxt = l => l.h ? `${l.h[0].toLocaleString()} ft (${l.h[1]} m)${l.tip ? ` · ${l.tip[0].toLocaleString()} ft (${l.tip[1]} m) to the tip` : ''}` : '';
  function placesHTML() {
    const y = ST.year, fy = Math.floor(y), n = standingAt(y);
    let h = `<h3>Landmarks and buildings</h3><p style="color:var(--ink2);font-size:14px">${ST.view === 'paper' ? 'You are in Paper map view' : 'Switch to <b>Paper map</b> (top right)'}: real USGS survey maps on real terrain, with every building that stands today rising in the year it was finished. The landmark models below include famous buildings that are gone. Click any of them, on the map or here, for its card.</p>`;
    if (BM && n != null) h += `<div class="facts"><div><span>In ${fy}</span><b>${n.toLocaleString()} of today's ${BM.buildings.toLocaleString()} buildings were already standing</b></div><div><span>Source</span><b>NYC Open Data building footprints (updated ${esc(BM.built)}). Years before 2002 are approximate — the city says "accurate to within a decade, at best" — and ${Math.round((1 - BM.recorded_year_share) * 100)}% had no year, so we estimated it from when the area was built up. Buildings that were torn down aren't in the data; only the landmark models show those.</b></div></div>`;
    else h += `<p class="kbd">The building data hasn't been downloaded yet — it is built automatically on GitHub.</p>`;
    const row = l => `<div class="ln" data-lm="${l.id}"><span>${esc(l.name)}</span><span class="yr">${l.h ? l.h[0].toLocaleString() + ' ft · ' : ''}${Math.floor(l.done)}${l.end < 9000 ? '–' + Math.floor(l.end) : ''}</span></div>`;
    const LMQ = LMS.filter(lmIn), building = LMQ.filter(l => y >= l.start && y < l.done), standing = LMQ.filter(l => y >= l.done && y < l.end).sort((a, b) => a.done - b.done);
    const gone = LMQ.filter(l => y >= l.end).sort((a, b) => a.end - b.end), later = LMQ.filter(l => y < l.start).sort((a, b) => a.done - b.done);
    h += `<div class="lines">`;
    if (building.length) h += `<h5>Being built in ${fy}</h5>${building.map(row).join('')}`;
    h += `<h5>Standing in ${fy}</h5>${standing.length ? standing.map(row).join('') : '<p class="empty">No landmark models yet — the first is City Hall, finished in 1812.</p>'}`;
    if (gone.length) h += `<h5>Gone by ${fy}</h5>${gone.map(row).join('')}`;
    if (later.length) h += `<h5>Still to come</h5>${later.map(row).join('')}`;
    h += `</div>`;
    if (ERAS_M.length) h += `<h5>Survey maps</h5><p class="kbd">Open any of them flat and full-screen, then zoom to street level. They are made from ${ERAS_M.reduce((a, e) => a + (e.names || []).length, 0)} USGS map sheets.</p><div class="mvlist">${ERAS_M.map(e => `<button class="mvrow" data-act="mapview" data-id="${e.id}"><b>${e.id === 'ustopo' ? 'Today' : e.date}</b><span>${esc(e.label)}</span><i>Open map ›</i></button>`).join('')}</div><p class="kbd">On the 3D model the map fades from one survey to the next. Before ${ERAS_M[0].from} the paper map is drawn from historical sources.</p>`;
    return h;
  }
  function lmCard(id) {
    const l = lmById[id]; if (!l) return '';
    const alive = l.end > 9000, d0 = Math.floor(l.done);
    const age = alive ? `Finished ${d0} — ${yrs(Math.floor(NOW - l.done))} ago` : `Stood ${d0}–${Math.floor(l.end)} (${yrs(Math.round(l.end - l.done))})`;
    const cmp = l.h && l.h[0] >= 500 ? `About ${(l.h[0] / 305).toFixed(1)} times as tall as the Statue of Liberty (305 ft, pedestal included)` : '';
    return `<h3>${esc(l.name)}</h3><p><span class="chip">${esc(l.kind)}</span> <span class="chip">${alive ? 'Still standing' : 'Gone since ' + Math.floor(l.end)}</span></p>
      <div class="facts"><div><span>When</span><b>${esc(l.date)}</b></div><div><span>Age</span><b>${esc(age)}</b></div>
      ${l.h ? `<div><span>Height</span><b>${esc(htTxt(l))}${cmp ? `<br><span class="kbd">${esc(cmp)}</span>` : ''}</b></div>` : ''}
      <div><span>Built by</span><b>${esc(l.by)}</b></div>${l.record ? `<div><span>Record</span><b>${esc(l.record)}</b></div>` : ''}</div>
      <div class="storybtns"><button class="btn" data-act="lmwatch" data-id="${l.id}">Watch it go up</button><button class="btn" data-act="lmfly" data-id="${l.id}">Fly to it</button>${l.spot ? `<button class="btn" data-act="spotgo" data-id="${l.spot}">The full story</button>` : ''}${l.cross ? `<button class="btn" data-act="crossgo" data-id="${esc(l.cross)}">Bridge card</button>` : ''}</div>
      <h5>Did you know?</h5><ul class="fl">${l.facts.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="kbd">Model is a simplified paper massing; height is the official figure.</p>`;
  }
  function storyHTML() {
    const bk = back.length ? `<button class="lnk backl" data-act="back">‹ Back</button>` : '';
    if (story.kind === 'fam') return bk + famCard(FAMS[story.i]);
    if (story.kind === 'co') return bk + coCard(story.k);
    if (story.kind === 'stn') return bk + stnCard(story.id);
    if (story.kind === 'cross') return bk + crossCard(story.c);
    if (story.kind === 'lm') return bk + lmCard(story.id);
    if (story.kind === 'spot') {
      const s = SPOTS[story.id];
      return bk + `<h3>${esc(s.title)}</h3>${(s.views || (s.view ? [s.view] : [])).length ? `<div class="storybtns">${(s.views || [s.view]).map((v, i) => `<button class="btn" data-act="spotview" data-id="${esc(story.id)}" data-i="${i}">${esc(v.label || 'Fly there')}</button>`).join('')}</div>` : ''}${s.body.map(p => `<p>${esc(p)}</p>`).join('')}<h5>Timeline</h5><ul class="chron">${s.timeline.map(([y, t]) => `<li style="--c:#1c1b19"><b>${y}</b> — ${esc(t)} <button class="btn" style="min-height:28px;padding:2px 8px;font-size:12px" data-act="year" data-y="${y + 0.95}">Go</button></li>`).join('')}</ul>`;
    }
    if (story.kind === 'event') {
      const e = story.e, mo = momentForEvent(e);
      return bk + `<h3>${esc(e[3])}</h3><p class="kbd">${esc(e[1] ? fmtD(e[1]) : e[0])}</p>${evLink(e) ? `<div class="facts"><div><span>Connects</span><b>${esc(evLink(e)[0][2])} ↔ ${esc(evLink(e)[1][2])}</b></div>${evLink(e)[2] ? `<div><span>Carries today</span><b>${esc(evLink(e)[2])}</b></div>` : ''}</div>` : ''}<p>${esc(e[4] || '')}</p>${eventWhy(e) ? `<div class="whybox"><h5>Why?</h5><p>${esc(eventWhy(e))}</p></div>` : ''}<div class="storybtns"><button class="btn" data-act="year" data-y="${e[0] + 0.95}">Go to ${e[0]}</button>${mo ? `<button class="btn" data-act="moment" data-id="${esc(mo.id)}">▶ Watch the moment</button>` : ''}</div>`;
    }
    if (story.kind === 'tour') return tourHTML();
    if (story.kind === 'spotlight') {
      const sp = spotById[story.id]; if (!sp) return bk;
      return bk + `<h3><i class="dot" style="background:${sp.color}"></i> ${esc(sp.name)}</h3><p class="kbd">A big push, ${sp.years[0]}–${sp.years[1]}</p>${pushWhy(sp.id).need ? `<div class="whybox"><h5>Why then?</h5><p>${esc(pushWhy(sp.id).need)}</p></div>` : ''}${sp.body.map(p => `<p>${esc(p)}</p>`).join('')}
        <div class="storybtns"><button class="btn" data-act="chapter" data-id="${sp.id}">▶ Play this chapter</button>${sp.spot && SPOTS[sp.spot] ? `<button class="btn" data-act="spotgo" data-id="${sp.spot}">The full story</button>` : ''}</div>
        ${sp.match ? '<p class="kbd">While it plays, the lines this push built (or closed) stay bright and the rest of the network fades back.</p>' : ''}`;
    }
    return `<h3>How to read this map</h3>
      <p>This is a paper relief model of the five boroughs. Drag the timeline (or press play) and watch New York build itself: shorelines creep outward over landfill, the street grid fills in, the city limits jump in 1874, 1895 and 1898, and the rapid-transit network grows line by line.</p>
      <p><b>Two views</b> (top right). <b>Transit</b> shows every railway line by line. <b>Paper map</b> is the classic Paper Terrain look: real USGS survey maps from each era draped over the terrain, and every building that stands today rising in the year it was finished, plus models of famous landmarks — some long gone.</p>
      <div class="storybtns"><button class="btn" data-act="view" data-v="paper">Try the Paper map</button><button class="btn" data-act="view" data-v="mta">Transit view</button></div>
      <p><b>Click anything.</b> Every line, station, bridge and tunnel on the map opens a card: who built it, where the idea came from, how big and how old it is, who owned it and when. Company names inside cards open company cards — who they competed with and when they went broke. The <b>Companies</b> tab shows who owned what in any year.</p>
      <p><b>Raised lines on little columns are elevated railways.</b> Flat lines are subways and surface lines; dashed lines over water are tunnels. When a line closes it sinks and turns into a faint dashed "ghost". Colors follow who ran each line, then switch to today's trunk-line colors in 1979.</p>
      <div class="storybtns"><button class="btn" data-act="tour">Start the transit tour</button></div>
      <h5>Big pushes</h5><p class="kbd">Times when the city put real money and muscle behind one idea. Each has a chapter you can play.</p>
      <ul class="pushes">${SPOT.map(sp => `<li><button class="lnk" data-act="spotlight" data-id="${sp.id}"><i class="dot" style="background:${sp.color}"></i>${esc(sp.name)}</button> <span class="kbd">${sp.years[0]}–${sp.years[1]}</span></li>`).join('')}</ul>
      <h5>Big moments</h5><p class="kbd">While playing, the timeline stops for these: the camera moves in and a little scene plays out. Watch any of them here.</p>
      <ul class="pushes">${(life ? life.moments : []).map(m => `<li><button class="lnk" data-act="moment" data-id="${esc(m.id)}">▶ ${esc(m.title)}</button> <span class="kbd">${Math.floor(m.t)}</span></li>`).join('')}</ul>
      <h5>What's exact and what's approximate</h5>
      <p>Opening and closing dates for every subway and elevated segment come from each line's Wikipedia article and nycsubway.org (checked December 2026); 249 segments in all. Company, money and builder facts come from Wikipedia's articles on the IRT, BRT, BMT, IND, Dual Contracts, Hudson & Manhattan and LIRR, plus period sources. Station positions are the MTA's official coordinates. Vanished els are traced along their streets with a street-grid model fitted to those stations (accurate to roughly a block). Dates marked "c." are approximate.</p>
      <p>${TM ? `Terrain: ${esc(TM.source)}, downloaded ${esc(TM.built)}.` : 'Terrain: a hand-built relief from known high points such as Todt Hill (125 m); the real USGS elevation data replaces it once the data pipeline has run.'} ${ERAS_M.length ? `Survey maps: ${ERAS_M.length} USGS map sets from ${ERAS_M[0].from} to today, from the USGS Historical Topographic Map Collection.` : ''} ${BM ? `Buildings: ${BM.buildings.toLocaleString()} footprints from NYC Open Data, with construction years that are approximate before 2002.` : ''}</p>
      <p>Approximate: historic shorelines and landfill, the built-up tint (a model), simplified commuter-rail routes, and the landmark models (simple massings at their official heights). Buildings and landmarks are drawn with a gentler vertical stretch than the land. Route lengths are measured along the drawn lines.</p>
      <p>Models and moving things: the bridges, the Statue of Liberty and the close-up skyscrapers (Flatiron, Empire State, Chrysler) were built in Blender from published dimensions — main span, tower height, deck clearance, height to the roof. Trains, boats, people and houses are toy-sized and enlarged so you can see them; trains run on whatever lines were open that year, with era-style cars, not real schedules. The trees are decoration that gives way to the built-up model. The city's file dates some new towers by the house that stood on the lot before (it puts 8 Spruce Street in 1741). About forty of those have been given the tower's own year by hand; other buildings far too tall for their recorded year stay low until later. Night lighting, clouds and snow are for looks: how many windows glow, and in what colour, follows the lighting of the time only roughly. Expressways come from OpenStreetMap; their opening years are approximate, since most opened in stages.</p>`;
  }
  function renderPanel() {
    pbody.innerHTML = tab === 'year' ? ledgerHTML() : tab === 'lines' ? linesHTML() : tab === 'cars' ? carsHTML() : tab === 'cos' ? cosHTML() : tab === 'places' ? placesHTML() : storyHTML();
    pbody.scrollTop = 0;
  }
  function openStory(s, fly) { if (tab === 'story' && story && story.kind !== 'intro' && story.kind !== 'tour') back.push(story); if (back.length > 20) back.shift(); story = s; setTab('story'); }
  function openFam(f, fly) { highlight(f.i); openStory({ kind: 'fam', i: f.i }); if (fly) frameSeg(f.segs); }
  function openCo(k) { openStory({ kind: 'co', k }); }
  function openStn(id) { openStory({ kind: 'stn', id }); }
  function flyLm(l) { flyTo({ xy: [l.x, l.y], dist: Math.max(2.2, 1.2 + l.top / 120), elev: 34 }); }
  function openLm(id, fly) { const l = lmById[id]; if (!l) return; openStory({ kind: 'lm', id }); if (fly) flyLm(l); }
  pbody.addEventListener('click', ev => {
    const lk = ev.target.closest('[data-fam],[data-co],[data-stn],[data-lm]');
    if (lk && !lk.matches('.led li')) {
      if (lk.dataset.lm) return openLm(lk.dataset.lm, true);
      if (lk.dataset.fam != null) return openFam(FAMS[+lk.dataset.fam], lk.classList.contains('ln'));
      if (lk.dataset.co) return openCo(lk.dataset.co);
      if (lk.dataset.stn) { const s = stnById[+lk.dataset.stn]; openStn(+lk.dataset.stn); if (s) flyTo({ xy: [s.x, s.y], dist: 4, elev: 48 }); return; }
    }
    const li = ev.target.closest('.led li'); if (li) { const it = ledgerItems[+li.dataset.i]; if (it?.fam) openFam(it.fam, true); else if (it?.lm) openLm(it.lm, true); else if (it?.co) openCo(it.co); else if (it?.ev) showEvent(it.ev); return; }
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act; const f = story.kind === 'fam' ? FAMS[story.i] : null;
    if (act === 'play' && f) { setYear(+b.dataset.y); frameSeg(f.segs); setPlaying(true); }
    else if (act === 'frame' && f) frameSeg(f.segs);
    else if (act === 'clear') { highlight(null); renderPanel(); }
    else if (act === 'year') setYear(+b.dataset.y);
    else if (act === 'back') { story = back.pop() || { kind: 'intro' }; renderPanel(); }
    else if (act === 'tour') startTour();
    else if (act === 'lmwatch') { const l = lmById[b.dataset.id]; if (l) { setYear(l.start - 0.4); flyLm(l); setPlaying(true); } }
    else if (act === 'lmfly') { const l = lmById[b.dataset.id]; if (l) flyLm(l); }
    else if (act === 'spotgo') showSpot(b.dataset.id);
    else if (act === 'spotlight') openStory({ kind: 'spotlight', id: b.dataset.id });
    else if (act === 'spotview') { const sp = SPOTS[b.dataset.id], v = (sp.views || [sp.view])[+b.dataset.i || 0]; if (v.year && (ST.year < v.year[0] || ST.year >= v.year[1])) setYear(v.year[2]); if (v.light && LK.light !== v.light) { LK.light = v.light; saveLook(); applyLook(); } stopTour(); FOL.pausedUntil = performance.now() + 15000; flyTo(v); if (sheetMode()) closePanel(); }
    else if (act === 'chapter') playChapter(b.dataset.id);
    else if (act === 'moment') watchMoment(b.dataset.id);
    else if (act === 'crossgo') { const c = CR.find(q => q.name === b.dataset.id); if (c) openStory({ kind: 'cross', c }); }
    else if (act === 'view') setView(b.dataset.v);
    else if (act === 'mapview') openMapView(b.dataset.id);
    else if (act === 'tprev') tourGo(tourI - 1); else if (act === 'tnext') tourGo(tourI + 1); else if (act === 'tstop') { stopTour(); story = { kind: 'intro' }; renderPanel(); }
    else if (act === 'tauto') { tourAuto = !tourAuto; tourTimer = 0; renderPanel(); }
  });
  function highlight(i) { ST.hi = i == null ? -1 : i; ribbonU.uHi.value = ST.hi; }
  // ---------- spotlights and moments ----------
  const SPOT_B = { grid: ['manhattan'], cp: ['manhattan'], els: ['manhattan', 'brooklyn', 'bronx', 'queens'], contract1: ['manhattan', 'bronx', 'brooklyn'], dual: ['manhattan', 'brooklyn', 'queens', 'bronx'], ind: ['manhattan', 'brooklyn', 'queens', 'bronx'], landmarks: ['manhattan'], sas: ['manhattan'] };
  function activeSpots(y) { return SPOT.filter(sp => (!ST.boro || !SPOT_B[sp.id] || SPOT_B[sp.id].includes(ST.boro)) && y >= sp.years[0] && y < sp.years[1] + 1).sort((a, b) => b.years[0] - a.years[0]); }
  let spotShown = null, spotKey = '', SHORT_DONE = false;
  // the short tour: the dozen scenes to see first, from every borough, and shorter lists for the borough maps
  const fullStops = () => (life ? life.moments : []).filter(momentIn);
  function shortStops() { const L = fullStops(), ids = SHORT_TOUR[ST.boro || 'all'] || [], S = L.filter(m => ids.includes(m.id)); return S.length > 2 ? S : L; }
  const inTour = m => !ST.short || shortStops().includes(m);
  function shortRate(y) { const T = [Y0, ...shortStops().map(m => m.t), Y1 + 0.95]; let i = 0; while (i < T.length - 2 && y >= T[i + 1] - 1e-6) i++; return Math.max(0.4, (T[i + 1] - T[i]) / 6.5); }   // years per second: about six seconds from one stop to the next
  const stopNo = m => { if (!ST.short || !ST.playing) return ''; const S = shortStops(), i = S.indexOf(m); return i < 0 ? '' : `Stop ${i + 1} of ${S.length}`; };
  function updateSpot() {
    const list = ST.spotlights === false ? [] : activeSpots(ST.year), sp = list[0] || null;
    const lit = list.find(q => q.match);
    ribbonU.uSpot.value = lit && ST.layers.lines ? lit.bit : 0;
    const sw = life && ST.moments && !ST.playing && !LS.on, key = list.map(q => q.id).join(',') + (ST.moments ? '' : '|off') + (sw ? `|${ST.short}${SHORT_DONE}${ST.boro}` : '');
    spotShown = sp; if (key === spotKey) return; spotKey = key; mapDirty = true;
    $('#spotChips').innerHTML = (ST.moments ? '' : '<button class="spotChip" data-off="1" style="--c:#b3261e"><i></i><span>Scenes are off</span><b>Turn them on</b></button>') + (sw ? `<div class="tourSw" role="group" aria-label="Length of the tour">${SHORT_DONE ? '<p>That was the short tour.</p>' : ''}<button data-tour="full" aria-pressed="${!ST.short}">Full tour<small>${fullStops().length} scenes</small></button><button data-tour="short" aria-pressed="${ST.short}">Short tour<small>${shortStops().length} scenes, about ${Math.round(shortStops().reduce((s, m) => s + (m.hold || 14) + 7, 7) / 60)} min</small></button></div>` : '') + list.slice(0, 2).map(q => `<button class="spotChip" data-id="${q.id}" style="--c:${q.color}" title="Read about this big push"><i></i><span>Big push</span><b>${esc(q.name)}</b><em>${q.years[0]}–${q.years[1]}</em>${pushWhy(q.id).chip ? `<small>Why: ${esc(pushWhy(q.id).chip)}</small>` : ''}</button>`).join('');
  }
  function playChapter(id) {
    const sp = spotById[id]; if (!sp) return;
    stopTour(); setYear(sp.years[0] - 0.4); if (sp.view) flyTo(sp.view); ST.chapterEnd = sp.years[1] + 0.95; FOL.pausedUntil = performance.now() + 2500; setPlaying(true);
  }
  const MOMENT_SPOT = { remonstrance: 'remonstrance', market1711: 'market1711', revolt1712: 'revolt1712', zenger: 'zenger', abg: 'abg', sandyground: 'sandy', sir1860: 'sir1860', siferry: 'stgeorge', clipper: 'clipper', satchmo: 'satchmo', verrazzano: 'crossings', brooklyn76: 'oldstone', escape76: 'escape76', pell76: 'pell76', corbin76: 'corbin76', senecaup: 'seneca', senecalife: 'seneca', gctopen: 'gct', gctsaved: 'gct', whyels: 'els', lastel: 'sas', sept11: 'wtc', sandy: 'southferry', whales: 'whale', reef: 'reef', exclusion: 'chinatown', gennaro: 'mulberry', kitchen: 'hells', palace: 'palace', ellis: 'ellis', fair: 'fair', english: 'dutch', ride110: 'curve', pennopen: 'penn', pennfall: 'penn', balldrop: 'tsquare', blizzard: 'blizzard', blackout: 'blackout', holland: 'crossings', squares: 'squares', wsq: 'wsq', luna: 'coney', hlpark: 'highline', wall: 'wall', grid: 'grid', seneca: 'seneca', firstel: 'els', bbridge: 'bbridge', highline: 'deathave', crossbronx: 'moses', sas: 'sas', nameX: 'bronx', ystadium: 'ystadium', mosesbx: 'mosesbx', hiphop: 'hiphop', fires: 'fires', rebuild: 'longwood', williamsburg: 'crossings', manhattanbr: 'crossings', canalst: 'canal', lighthouse: 'gwb', skating: 'lake', angel: 'lake', pondrain: 'pond', circle: 'columbus', apollo: 'harlem', el4: 'jerome', armoryopen: 'armory', poewinter: 'poe', arthurave: 'arthur', johnnys: 'belden', monorail: 'cityisland', zoocourt: 'zoo', dtrain: 'fordhamrd', trainshow: 'nybg', subway: 'cityhall' };
  function momentHasMore(m) { return m.vig === 'tall' || m.vig === 'liberty' || !!(MOMENT_SPOT[m.id] && SPOTS[MOMENT_SPOT[m.id]]); }
  function momentMore(m) { if (m.vig === 'tall') openLm(m.lm.id, false); else if (m.vig === 'liberty') openLm('liberty', false); else if (MOMENT_SPOT[m.id] && SPOTS[MOMENT_SPOT[m.id]]) openStory({ kind: 'spot', id: MOMENT_SPOT[m.id] }); }
  function momentForEvent(e) { if (!life) return null; const t = e[1] ? dy(e[1]) : e[0] + 0.5; return life.moments.find(m => Math.abs(m.t - t) < 0.6 && Math.floor(m.t) === e[0]) || null; }
  function watchMoment(id) { if (!life) return; const m = life.momentById[id]; if (!m) return; stopTour(); setPlaying(false); setYear(m.t + 0.002); if (sheetMode()) closePanel(); life.startMoment(m, { manual: true }); }
  // ---------- I feel lucky: a new story every time (the stops and the sentences are in lucky.js) ----------
  const LS = { on: false, items: [], i: 0, story: null, boros: [], idea: null };
  const stopById = id => (life && life.momentById[id]) || LUCKY_PLACES.find(p => p.id === id);
  const seenStops = () => { try { return JSON.parse(localStorage.getItem('npt-lucky') || '[]'); } catch (e) { return []; } };
  function tellStory(st) {
    if (!life) return; st = st || luckyStory({ idea: LS.idea, boros: LS.boros, seen: seenStops(), byId: stopById }); if (!st || st.stops.length < 2) return;
    try { localStorage.setItem('npt-lucky', JSON.stringify([...st.stops, ...seenStops()].slice(0, 22))); } catch (e) { }
    stopTour(); setPlaying(false); if (ST.exhibit) setExhibit(false); if (ST.flat) setFlat(false); if (ST.boro) setBoro(null, false); if (ST.view !== 'paper') setView('paper'); closePanel();
    const I = LUCKY_IDEAS[st.idea], M = st.stops.map(stopById), N = M.length, tall = innerHeight > innerWidth * 1.15, S = M.map(m => ({ ll: m.ll, name: m.place || m.title }));
    const who = st.boros ? st.boros.map(b => BOROUGHS[b].name.replace(/^The /, '')).join(' + ') : 'All five boroughs', head = 'I feel lucky · ';
    const frame = L => { const P = L.map(m => ll(...m.ll)), X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), d = Math.max(3.2, Math.max((x1 - x0) * (tall ? 3.2 : 1.5), (y1 - y0) * 2.2) + 1.8); return { xy: [(x0 + x1) / 2 - (tall ? 0 : d * 0.05), (y0 + y1) / 2 - (tall ? 0 : d * 0.045)], dist: Math.min(62, d), elev: 44, azim: 196 }; };
    const gap = (a, b) => { const n = Math.floor(b.t) - Math.floor(a.t); return n > 1 ? n + ' years later' : n === 1 ? 'One year later' : b.t - a.t > 0.02 ? 'A few months later' : 'That same week'; };
    const line = i => (i && LUCKY_PAIRS[st.stops[i - 1] + '>' + st.stops[i]]) || LUCKY_STOPS[st.stops[i]][1][st.idea] || '';
    const items = [{ id: 'lk0', story: true, vig: 'thread', stops: S, upto: 0, t: M[0].t, title: I.name, text: `${N} stops, ${Math.floor(M[0].t)} to ${Math.floor(M[N - 1].t)}. ${I.intro}`, eyebrow: head + who, light: 'day', quiet: true, orbit: 0.02, hold: 7.5, ...frame(M) }];
    M.forEach((m, i) => {
      items.push(i ? { id: 'lk' + i, story: true, link: true, vig: 'thread', stops: S, upto: i + 1, t: M[i - 1].t, from: M[i - 1].t, to: m.t, title: gap(M[i - 1], m), text: line(i), eyebrow: head + I.name, light: 'day', quiet: true, orbit: 0.01, hold: 5.6, ...frame([M[i - 1], m]) }
        : { id: 'lkf', story: true, vig: 'thread', stops: S, upto: 1, t: m.t, title: String(Math.floor(m.t)), text: line(0), eyebrow: head + I.name, light: 'day', quiet: true, orbit: 0.01, hold: 4.6, xy: ll(...m.ll), dist: 6, elev: 40, azim: 196 });
      items.push({ ...m, story: true, vig: m.vig || 'place', orbit: m.vig ? m.orbit : 0.03, quiet: true, hold: m.vig ? m.hold : Math.max(15, m.text.length * 0.052), eyebrow: `${I.name} · ${i + 1} of ${N} · ${m.date || fmtYear(m.t)}` });
    });
    items.push({ id: 'lkz', story: true, last: true, vig: 'thread', all: true, stops: S, upto: N, t: M[N - 1].t, title: `${N} stops, ${Math.floor(M[N - 1].t) - Math.floor(M[0].t)} years, one city`, text: I.end, eyebrow: head + I.name, light: 'day', quiet: true, orbit: 0.02, hold: 45, ...frame(M) });
    Object.assign(LS, { on: true, items, i: -1, story: st }); document.body.classList.add('lucky'); storyNext();
  }
  function storyNext() {
    const m = LS.items[++LS.i]; if (!LS.on || !m) { storyOff(); return; }
    if (!m.link) setYear(m.t + 0.002); const q = $('#moment'), b = k => q.querySelector(`[data-lk="${k}"]`); b('again').hidden = b('share').hidden = !m.last; b('end').hidden = !!m.last; b('share').textContent = 'Share this one'; q.querySelector('.mnext').hidden = !!m.last;
    life.startMoment(m, { manual: true });
  }
  function storyOff() { if (!LS.on && !document.body.classList.contains('lucky')) return; LS.on = false; document.body.classList.remove('lucky'); const n = document.querySelector('#moment .mnext'); if (n) n.hidden = false; }
  function endStory() { if (!LS.on) return; storyOff(); if (life.momentActive()) life.endMoment(); }
  async function shareStory(btn) {
    const home = /^(localhost|127\.|nyc-paper-train\.)/.test(location.hostname) ? location.origin + location.pathname : 'https://nyc-paper-train.shaheim.workers.dev/', url = home + '?story=' + luckyCode(LS.story);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'NYC Paper Train: ' + LUCKY_IDEAS[LS.story.idea].name, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied'; } catch (e) { const p = document.querySelector('#moment p'); p.textContent = url; p.style.userSelect = 'text'; }
  }
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-lk]'); if (!b) return; if (b.dataset.lk === 'end') endStory(); else if (b.dataset.lk === 'again') { storyOff(); tellStory(); } else shareStory(b); });
  document.addEventListener('click', ev => { if (LS.on && ev.target.closest('[data-v],[data-boro],#viewSeg [data-view],#tourBtn,#exBtn,[data-ex],#play,[data-act]')) endStory(); }, true);
  function momentEnded(m, manual) { if (LS.on && LS.items[LS.i] === m) { storyNext(); return; } wallMesh.visible = ST.year >= 1653 && ST.year < 1699; FOL.force = true; FOL.pausedUntil = 0; FOL.shot = null; if (!manual && ST.playing) setYear(Math.max(m.t + 0.003, m.after || 0), true); else if (m.after && ST.year < m.after) setYear(m.after); if (m.after) { drawMap(ST.year); lastMapY = Math.floor(ST.year); mapDirty = false; } }
  function fmtYear(t) { const y = Math.floor(t), mo = Math.min(11, Math.floor((t - y) * 12)); return t - y < 0.01 ? String(y) : `${MONTHS[mo]} ${y}`; }
  function builtAt(x, y) {
    if (!builtVals) return undefined;
    const px = Math.floor((x + W / 2) / W * BW), py = Math.floor((H / 2 - y) / H * BH);
    if (px < 0 || py < 0 || px >= BW || py >= BH) return null;
    const v = builtVals[py * BW + px]; return v === 255 ? null : 1600 + v * 2;
  }
  function showSpot(id) { openStory({ kind: 'spot', id }); const s = SPOTS[id], v = s.views && s.views[0], [x, y] = ll(s.lon, s.lat), t = controls.target;
    if (Math.hypot(t.x - x, -t.z - y) < 1 && camera.position.distanceTo(t) < 3) return;   // already looking at it: just open the story
    if (v && v.year && ST.year >= v.year[0] && ST.year < v.year[1]) flyTo(v); else flyTo({ ll: [s.lon, s.lat], dist: 6.5, elev: 48 }); }
  function showEvent(e) { openStory({ kind: 'event', e }); if (e[5] != null) flyTo({ ll: [e[5], e[6]], dist: 10, elev: 50 }); }

  // ---------- camera ----------
  let fly = null;
  function sph(target, dist, elev, azim) { const el = elev * Math.PI / 180, az = azim * Math.PI / 180; return new THREE.Vector3(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z - dist * Math.cos(el) * Math.cos(az)); }
  const exFor = d => TM ? Math.round(Math.max(3, Math.min(8, 2 + d * 0.07))) : Math.round(Math.max(4, Math.min(14, 3 + d * 0.16)));
  function setExag(tx) {   // flatten or raise the relief, and keep the camera at the same height above the ground
    if (tx === ST.exag) return; const g0 = Math.max(0, gy(controls.target.x, -controls.target.z)); ST.exag = tx; lastExT = performance.now(); rebuildHeights(); updateWall();
    if (!fly && camera.position.distanceTo(controls.target) < 30) { const dy = Math.max(0, gy(controls.target.x, -controls.target.z)) - g0; controls.target.y += dy; camera.position.y += dy; }
    const ev = document.getElementById('exv'); if (ev) { ev.textContent = tx + '×'; document.getElementById('exag').value = tx; }
  }
  function flyTo({ ll: lonlat, xy, dist = 10, elev = 50, azim = null, up = 0 }) {   // up: aim this far above the ground (km), for a close look into something tall
    const [x, y] = xy || ll(...lonlat);
    const tgt = new THREE.Vector3(x, Math.max(0, gy(x, y)) * (ST.autoExag ? exFor(dist) / ST.exag : 1) + up, -y);   // the relief flattens as you come closer: aim for where the ground will be
    const off = camera.position.clone().sub(controls.target); const curAz = Math.atan2(off.x, -off.z) * 180 / Math.PI;
    const pos = sph(tgt, dist, elev, azim ?? curAz);
    fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: tgt };
  }
  function frameSeg(ss) {
    const bb = ss.reduce((a, s) => [Math.min(a[0], s.bb[0]), Math.min(a[1], s.bb[1]), Math.max(a[2], s.bb[2]), Math.max(a[3], s.bb[3])], [1e9, 1e9, -1e9, -1e9]);
    const span = Math.max(bb[2] - bb[0], bb[3] - bb[1]);
    flyTo({ xy: [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2], dist: Math.max(4, span * 2.1), elev: 52 });
  }
  const VIEWS = [
    ['Whole city', { xy: [innerWidth > 980 ? 5.5 : 0, -2], dist: innerWidth > 980 ? 86 : 104, elev: 57, azim: 180 }], ['Lower Manhattan', { ll: [-74.008, 40.711], dist: 6, elev: 42, azim: 200 }],
    ['Midtown', { ll: [-73.985, 40.753], dist: 7.5, elev: 45, azim: 210 }], ['Central Park & Harlem', { ll: [-73.958, 40.795], dist: 11, elev: 50, azim: 215 }],
    ['The Bronx', { ll: [-73.89, 40.845], dist: 17, elev: 52, azim: 200 }], ['Downtown Brooklyn', { ll: [-73.985, 40.692], dist: 6.5, elev: 45, azim: 170 }],
    ['Brooklyn to Coney Island', { ll: [-73.965, 40.63], dist: 20, elev: 55, azim: 190 }], ['Queens', { ll: [-73.85, 40.73], dist: 22, elev: 52, azim: 200 }],
    ['Jamaica Bay & Rockaways', { ll: [-73.83, 40.615], dist: 17, elev: 50, azim: 180 }], ['Staten Island', { ll: [-74.135, 40.59], dist: 22, elev: 52, azim: 160 }],
    ['Hudson & Jersey City', { ll: [-74.03, 40.73], dist: 11, elev: 45, azim: 120 }],
    ['Close-up: Statue of Liberty', { ll: [-74.0445, 40.6892], dist: 1.5, elev: 22, azim: 225 }], ['Close-up: Brooklyn Bridge', { ll: [-73.9969, 40.7061], dist: 2.2, elev: 24, azim: 250 }],
    ["Close-up: Hell's Kitchen & the West Side", { ll: [-73.996, 40.761], dist: 3.0, elev: 34, azim: 215 }], ['Close-up: Flatiron & Madison Square', { ll: [-73.9897, 40.7411], dist: 1.5, elev: 28, azim: 200 }],
    ['Close-up: Lower East Side, 1900 (miniature)', { ll: [-73.9887, 40.7182], dist: 1.25, elev: 26, azim: 205, year: [1880, 1931, 1900.5] }],
    ['Close-up: City Hall station, 1904 (miniature)', { ll: [-74.0066, 40.7128], dist: 0.75, elev: 30, azim: 200, year: [1904.82, 2027, 1904.85] }],
    ['Close-up: Brooklyn Bridge, opening day 1883 (miniature)', { ll: [-73.9949, 40.70437], dist: 1.3, elev: 24, azim: 215, year: [1883.39, 1898, 1883.4] }],
    ['Close-up: New Amsterdam, 1660 (miniature)', { ll: [-74.0112, 40.7042], dist: 0.8, elev: 19, azim: 150, year: [1655.1, 1698.9, 1660.5] }],
    ['Close-up: the elevated curve at 110th Street, 1880 (miniature)', { ll: [-73.9591, 40.8013], dist: 0.6, elev: 13, azim: 190, year: [1879.72, 1940.4, 1880.5] }],
    ['Close-up: Ellis Island, 1907 (miniature, opens up)', { ll: [-74.0394, 40.6989], dist: 0.6, elev: 19, azim: 222, year: [1900.97, 2027, 1907.29] }],
    ["Close-up: the 1939 World's Fair (miniature, opens up)", { ll: [-73.8446, 40.7466], dist: 0.72, elev: 20, azim: 164, year: [1939.33, 1940.8, 1939.5] }],
    ['Close-up: Pennsylvania Station, 1910 (miniature, cut open)', { ll: [-73.9934, 40.7506], dist: 0.66, elev: 13, azim: 196, year: [1910.7, 1963.8, 1912.5] }],
    ["Close-up: Times Square, New Year's Eve 1907 (miniature)", { ll: [-73.98665, 40.7566], dist: 1.0, elev: 13, azim: 203, year: [1904.82, 1963.8, 1907.99] }],
    ['Close-up: Coney Island, 1910 (miniature)', { ll: [-73.97695, 40.57598], dist: 1.4, elev: 28, azim: 200, year: [1903.37, 1920.33, 1910.55] }],
    ['Close-up: Canal Street, from pond to street (miniature, cut open)', { ll: [-74.0035, 40.7197], dist: 0.62, elev: 12, azim: 224, year: [1640, 1845, 1815.5] }],
    ['Close-up: Fordham and the Concourse (miniature, cut open)', { ll: [-73.8975, 40.8625], dist: 0.52, elev: 9, azim: 120, year: [1933.8, 2027, 1952.5] }],
    ['Close-up: City Island and its monorail, 1910 (miniature)', { ll: [-73.7928, 40.8562], dist: 0.62, elev: 17, azim: 218, year: [1910.6, 2027, 1911.5] }],
    ['Close-up: The Bronx Zoo (miniature)', { ll: [-73.8777, 40.8533], dist: 0.66, elev: 24, azim: 208, year: [1907, 2027, 1950.5] }],
    ['Close-up: The Botanical Garden and its train show (miniature)', { ll: [-73.8809, 40.8659], dist: 0.66, elev: 22, azim: 150, year: [1902.5, 2027, 1993.5] }],
    ['Close-up: The World Trade Center, before and after (miniature)', { ll: [-74.0129, 40.7112], dist: 1.3, elev: 12, azim: 119, year: [1973.4, 2027, 1995.5] }],
    ['Close-up: South Ferry, two stations deep (miniature, cut open)', { ll: [-74.0131, 40.7017], dist: 0.42, elev: 8, azim: 20, year: [1905.6, 2027, 2010.5] }],
    ['Close-up: The whales off Rockaway (miniature)', { ll: [-73.8405, 40.5662], dist: 0.44, elev: 10, azim: 160, year: [2010.6, 2027, 2018.6] }],
    ['Close-up: The subway-car reef (miniature)', { ll: [-73.93, 40.5335], dist: 0.46, elev: 7, azim: 170, year: [2001.7, 2027, 2002.6] }],
    ['Close-up: Times Square and the Palace Theatre (miniature, cut open)', { ll: [-73.9848, 40.7586], dist: 0.55, elev: 16, azim: 209, year: [1964.8, 2027, 2024.5] }],
    ['Close-up: Hell\'s Kitchen (miniature)', { ll: [-73.9965, 40.7592], dist: 0.66, elev: 20, azim: 209, year: [1896.3, 2027, 1911.5] }],
    ['Close-up: Chinatown, Doyers Street (miniature)', { ll: [-73.9981, 40.7144], dist: 0.42, elev: 15, azim: 205, year: [1893.3, 2027, 1985.12] }],
    ['Close-up: Little Italy, Mulberry Street (miniature)', { ll: [-73.9983, 40.7180], dist: 0.4, elev: 13, azim: 110, year: [1895.2, 2027, 1965.715] }],
    ['Close-up: The great gray bridge and the little red lighthouse (miniature)', { ll: [-73.9465, 40.8503], dist: 0.95, elev: 12, azim: 212, year: [1921.6, 2027, 1952.5] }],
    ['Close-up: Harlem, 125th Street (miniature, cut open)', { ll: [-73.9500, 40.8099], dist: 0.58, elev: 13, azim: 209, year: [1934.1, 2027, 1938.5] }],
    ['Close-up: The Lake and Bethesda Terrace (miniature)', { ll: [-73.9710, 40.7746], dist: 0.5, elev: 9, azim: 16, year: [1863.6, 2027, 2021.8] }],
    ['Close-up: The Pond from Gapstow Bridge (miniature)', { ll: [-73.9737, 40.7664], dist: 0.48, elev: 9, azim: 342, year: [1896.6, 2027, 2023.33] }],
    ['Close-up: Columbus Circle and its two subways (miniature, cut open)', { ll: [-73.9816, 40.7681], dist: 0.62, elev: 15, azim: 119, year: [1892.9, 2027, 2010.5] }],
    ['Close-up: The 4 train over Jerome Avenue (miniature)', { ll: [-73.9037, 40.8582], dist: 0.6, elev: 14, azim: 120, year: [1968, 2027, 2010.5] }],
    ['Close-up: The Kingsbridge Armory (miniature)', { ll: [-73.8985, 40.8686], dist: 0.62, elev: 22, azim: 206, year: [1917.5, 2027, 1950.5] }],
    ['Close-up: Edgar Allan Poe\'s cottage (miniature)', { ll: [-73.8944, 40.8653], dist: 0.42, elev: 14, azim: 208, year: [1844, 2027, 1847.5] }],
    ['Close-up: Arthur Avenue (miniature)', { ll: [-73.8879, 40.8552], dist: 0.55, elev: 16, azim: 123, year: [1915, 2027, 2012.5] }],
    ['Close-up: Johnny\'s, Sammy\'s and the Sound (miniature)', { ll: [-73.7826, 40.8366], dist: 0.62, elev: 16, azim: 165, year: [1974.3, 2027, 1995.5] }],
    ['Close-up: Yankee Stadium', { ll: [-73.9274, 40.8276], dist: 0.66, elev: 27, azim: 205, year: [1923.4, 2009.4, 1927.6] }],
    ['Close-up: Tracey Towers', { ll: [-73.8864, 40.8796], dist: 1.35, elev: 24, azim: 160, year: [1972.6, 2027, 2010.5] }],
    ['Close-up: Empire State & Midtown', { ll: [-73.9857, 40.7484], dist: 2.6, elev: 26, azim: 210 }], ['Close-up: Cross Bronx Expressway', { ll: [-73.888, 40.842], dist: 4.5, elev: 40, azim: 200 }],
  ];

  // ---------- choosing a borough ----------
  function boroView(id) { const B = BOROUGHS[id], v = B.view, up = innerWidth < innerHeight ? 1.25 : 1; return { ...v, dist: v.dist * up }; }
  const BLIM = { id: null, box: null };
  function keepInBoro() {   // the camera stays over the chosen borough
    if (BLIM.id !== ST.boro) { BLIM.id = ST.boro; const b = boroBox(ST.boro); BLIM.box = [b[0] - 0.6, b[1] - 0.6, b[2] + 0.6, b[3] + 0.6]; }
    if (life && life.momentActive()) return;
    const t = controls.target, b = BLIM.box, x = Math.max(b[0], Math.min(b[2], t.x)), z = Math.max(-b[3], Math.min(-b[1], t.z)), dx = x - t.x, dz = z - t.z;
    if (dx || dz) { t.x = x; t.z = z; camera.position.x += dx; camera.position.z += dz; }
  }
  function boroTour(id) {   // its own written tour, or one made from its big moments
    if (BOROUGHS[id].tour) return BOROUGHS[id].tour;
    const L = (life ? life.moments : []).filter(m => m.boro ? m.boro.includes(id) && m.boro.length < 5 : momentIn(m)).map(m => [m.t + 0.01, { xy: m.xy || ll(...m.ll), dist: Math.max(2.2, m.dist || 5), elev: 42, azim: m.azim ?? 200 }, m.title, m.text]);
    return [[1900.5, boroView(id), BOROUGHS[id].name, BOROUGHS[id].named], ...L, [2026, boroView(id), 'Today', `${BOROUGHS[id].name}: ${BOROUGHS[id].pop[BOROUGHS[id].pop.length - 1][1].toLocaleString()} people in the 2020 census.`]].sort((a, b) => a[0] - b[0]);
  }
  function setBoro(id, fly = true) {
    stopTour(); ST.boro = id && BOROUGHS[id] ? id : null; paintBoro(); clearCallouts(); lastCallY = -1e9;
    controls.maxDistance = ST.boro ? BOROUGHS[ST.boro].view.dist * (innerWidth < innerHeight ? 2.2 : 1.7) : 150;
    const B = BOROUGHS[ST.boro]; $('#title .name').textContent = B ? `NYC Paper Train · ${B.name}, ${B.from}–2026` : 'NYC Paper Train · five boroughs, 1609–2026';
    $('#boroBtn').innerHTML = `<span>${B ? esc(B.name) : 'Boroughs'}</span> ▾`; $('#boroBtn').classList.toggle('on', !!B);
    $('#tourBtn').textContent = B ? B.name.replace(/^The /, '') + ' tour' : 'Transit tour'; document.body.dataset.boro = ST.boro || '';
    document.title = B ? `${B.name} · NYC Paper Train` : 'NYC Paper Train';
    try { const u = new URL(location.href); if (B) u.searchParams.set('borough', ST.boro); else u.searchParams.delete('borough'); history.replaceState(null, '', u); } catch (e) {}
    renderViews(); spotKey = '-'; updateSpot(); mapDirty = true; FOL.shot = null; FOL.pausedUntil = 0; updateHud(); drawTimeline(); updateCallouts(); if (life && life.refreshTrees) life.refreshTrees();
    if (tab === 'story' && story && story.kind === 'intro' || tab !== 'story') renderPanel();
    if (fly) flyTo(B ? boroView(ST.boro) : VIEWS[0][1]);
  }
  // ---------- tour ----------
  let TOUR = null;
  const CITY_TOUR = [
    [1609.7, VIEWS[0][1], 'Before the city', 'Mannahatta, homeland of the Lenape. Henry Hudson sails up the river in 1609. Notice the hills — Brooklyn\'s long glacial ridge, the Palisades across the river, and Staten Island\'s Todt Hill.'],
    [1660, { ll: [-74.010, 40.706], dist: 3.2, elev: 40, azim: 190 }, 'The wall of Wall Street', 'New Amsterdam builds a timber wall across the island in 1653 (the dark line). Pearl Street is the shoreline. Everything east of it is still river.', 'wall'],
    [1812, { ll: [-73.98, 40.76], dist: 13, elev: 52, azim: 205 }, 'The grid', 'The 1811 plan draws 155 streets across farms and hills. Dotted streets are only planned; solid ones are built. Watch the grid fill in as you move forward.', 'grid'],
    [1833, { ll: [-73.993, 40.725], dist: 4, elev: 45, azim: 200 }, 'The first streetcar', 'November 1832: horses pull cars on rails along the Bowery — the first street railway anywhere. Why rails? One horse can pull many more people on a smooth track.', null, 'horsecar'],
    [1855.3, { ll: [-73.9697, 40.7843], dist: 1.1, elev: 28, azim: 122 }, 'Seneca Village', 'Free Black New Yorkers have been building this village since 1825: homes, gardens, three churches and a school. Owning land here is also how a Black man gets to vote.', 'seneca', 'senecalife'],
    [1858, { ll: [-73.966, 40.783], dist: 6, elev: 50, azim: 215 }, 'Central Park and Seneca Village', 'Seneca Village (hatched) is removed in 1857 to build the park.', 'cp'],
    [1869, { ll: [-74.011, 40.715], dist: 3.6, elev: 38, azim: 200 }, 'The first el', 'July 1868: a cable-pulled elevated railway runs over Greenwich Street. Why up there? The streets are jammed with wagons and horsecars, and nobody will pay for a tunnel.', null, 'firstel'],
    [1884, { ll: [-73.995, 40.705], dist: 5, elev: 42, azim: 150 }, 'Brooklyn Bridge', 'The bridge opens in 1883. A railway soon runs across, and Brooklyn starts building its own els.', 'bbridge'],
    [1895, { ll: [-73.975, 40.745], dist: 20, elev: 54, azim: 200 }, 'The elevated era', 'Four Manhattan els and five Brooklyn els carry the city. Steam engines drip cinders on the streets below. Why so many at once? Private companies are racing each other, and the city can only grow in one direction.', 'els', 'whyels'],
    [1905, { ll: [-73.975, 40.78], dist: 16, elev: 52, azim: 205 }, 'The subway!', 'October 27, 1904: the IRT opens from City Hall to 145th Street for a nickel. Why the zigzag at 42nd Street? Property owners on Broadway went to court and kept it off their street.', 'cityhall', 'whysub'],
    [1909, { ll: [-74.012, 40.72], dist: 7, elev: 45, azim: 120 }, 'Under the rivers', 'The Joralemon Street Tunnel reaches Brooklyn and the Hudson Tubes reach New Jersey (1908). Why dig? Until now everyone had to take a ferry, and fog and ice could stop the boats.', 'hudson', 'whytubes'],
    [1913.2, { ll: [-73.9764, 40.7533], dist: 3.2, elev: 42, azim: 124 }, 'Grand Central goes underground', 'February 2, 1913. Why bury a railroad? Because of smoke. After a deadly crash in a dark tunnel, steam engines are banned from Manhattan. Electric trains can run below the street, and the land on top can be rented.', 'gct', 'gctopen'],
    [1921, VIEWS[0][1], 'Dual Contracts', 'Between 1915 and 1920 the IRT and BRT open line after line into the Bronx, Brooklyn and Queens. Why send trains to open land? To pull people out of the packed tenements downtown.', null, 'whydual'],
    [1933, { ll: [-73.97, 40.76], dist: 18, elev: 52, azim: 200 }, 'The IND', 'The city opens its own subway under Eighth Avenue (1932), often one block from an older line. Why so close? The mayor wants the city to beat the private companies.', null, 'whyind'],
    [1940.6, VIEWS[0][1], 'Unification', 'June 1940: the city buys the BMT and the IRT. Watch the Sixth, Ninth and Second Avenue els vanish. Why sell? The fare has been five cents since 1904, and both companies are broke.', 'unify', 'whyunify'],
    [1956, { ll: [-73.975, 40.76], dist: 16, elev: 52, azim: 200 }, 'Last els in Manhattan', 'The Third Avenue El closes in Manhattan in 1955. Only ghosts remain. Why close it? Landlords want light and quiet. The subway that was promised in its place takes 62 more years.', null, 'lastel'],
    [1964, { ll: [-73.99, 40.75], dist: 3.5, elev: 45, azim: 210 }, 'Penn Station falls', 'Demolition begins in 1963; the outcry creates the Landmarks Preservation Commission. Why tear it down? People drive and fly now. The railroad is losing money, and the space above its tracks is worth a fortune.', 'penn', 'pennfall'],
    [1968.6, { ll: [-73.99, 40.715], dist: 6, elev: 45, azim: 200 }, 'Chrystie Street', 'New connections tie the IND and BMT together across the Manhattan Bridge. Why did it take so long? They were built by two rivals who never wanted to share passengers.'],
    [1975.9, { ll: [-73.92, 40.76], dist: 20, elev: 50, azim: 203 }, 'The work stops', 'September 1975: the city is nearly bankrupt, and the mayor stops work on the Second Avenue subway. Half as many people ride as in 1946.', null, 'whystop'],
    [1978.6, { ll: [-73.9764, 40.7533], dist: 3, elev: 40, azim: 150 }, 'Grand Central is saved', 'June 26, 1978: the owner wanted to stand a 55-story tower on the roof. The Supreme Court says the city may protect its landmarks.', 'gct', 'gctsaved'],
    [2017.3, { ll: [-73.955, 40.775], dist: 5, elev: 45, azim: 200 }, 'Second Avenue Subway', 'Promised since 1929, it opens on New Year\'s Day 2017. Why here? When the old els came down, one line was left to do all the work.', 'sas', 'sas'],
    [2026, VIEWS[0][1], 'Today', 'About 472 stations and the network you ride today. Switch the color mode in Layers, or pick any line in the Lines tab to see its whole history.'],
  ];
  TOUR = CITY_TOUR;
  let tourI = -1, tourAuto = true, tourTimer = 0, tourAnim = null;
  function tourHTML() {
    const s = TOUR[tourI];
    return `<p class="kbd">${ST.boro ? esc(BOROUGHS[ST.boro].name.replace(/^The /, '')) + ' tour' : 'Transit tour'} · ${tourI + 1} of ${TOUR.length}</p><h3>${esc(s[2])}</h3><p>${esc(s[3])}</p>
      <div class="storybtns"><button class="btn" data-act="tprev" ${tourI ? '' : 'disabled'}>Back</button><button class="btn" data-act="tnext">${tourI < TOUR.length - 1 ? 'Next' : 'Finish'}</button><button class="btn" data-act="tauto" aria-pressed="${tourAuto}">${tourAuto ? 'Auto: on' : 'Auto: off'}</button>${s[5] && life && life.momentById[s[5]] ? `<button class="btn" data-act="moment" data-id="${s[5]}">▶ Watch it happen</button>` : ''}<button class="btn" data-act="tstop">End tour</button></div>
      ${s[4] && SPOTS[s[4]] ? `<div class="sep"></div>${SPOTS[s[4]].body.slice(0, 2).map(p => `<p>${esc(p)}</p>`).join('')}` : ''}`;
  }
  function startTour() { TOUR = ST.boro ? boroTour(ST.boro) : CITY_TOUR; if (!ST.boro && ST.view !== 'mta') setView('mta'); if (ST.boro && ST.view !== 'paper') setView('paper'); tourI = -1; tourAuto = true; $('#tourBtn').setAttribute('aria-pressed', 'true'); tourGo(0); }
  function stopTour() { if (tourI < 0) return; tourI = -1; tourAnim = null; $('#tourBtn').setAttribute('aria-pressed', 'false'); }
  function tourGo(i) {
    if (i >= TOUR.length) { stopTour(); story = { kind: 'intro' }; renderPanel(); return; }
    if (i < 0) return;
    tourI = i; tourTimer = 0; setPlaying(false);
    const s = TOUR[i]; flyTo(s[1]);
    tourAnim = { from: ST.year, to: s[0], t: 0 };
    story = { kind: 'tour' }; setTab('story');
  }
  $('#tourBtn').onclick = () => tourI >= 0 ? (stopTour(), story = { kind: 'intro' }, renderPanel()) : startTour();

  // ---------- popovers ----------
  const popL = $('#popLayers'), popV = $('#popViews'), popK = $('#popLook');
  const music = createMusic();
  try { ST.sfx = localStorage.getItem('npt-sfx') !== '0'; } catch (e) { ST.sfx = true; }
  function placePop(pop, btn) { const r = btn.getBoundingClientRect(); pop.style.top = (r.bottom + 8) + 'px'; pop.style.right = Math.max(16, Math.min(innerWidth - r.right, innerWidth - pop.offsetWidth - 16)) + 'px'; }
  const LAYER_NAMES = [['lines', 'Transit lines'], ['pillars', 'Elevated columns'], ['stations', 'Stations'], ['ghosts', 'Ghosts of vanished lines'], ['rail', 'Commuter & intercity railroads'], ['cross', 'Bridges & road tunnels'], ['grid', 'Manhattan street grid'], ['built', 'Built-up area (model)'], ['limits', 'City limits'], ['labels', 'Place names'], ['spots', 'Story pins'], ['callouts', 'Event callouts'], ['contours', 'Contour lines'], ['scans', 'Scanned USGS survey maps'], ['buildings', "Buildings (today's, rising the year they were finished)"], ['btex', 'Building windows & colour'], ['landmarks', 'Landmark & bridge models'], ['highways', 'Expressways & parkways (opening years approximate)'], ['markers', 'Event markers'], ['trains', 'Moving trains & boats'], ['trees', 'Trees']];
  function drawLegend() {
    const el = $('#legend'); if (!el) return;
    const y = ST.year; let items = [];
    if (ST.mode === 'structure') items = [['#8a2a22', 'Elevated'], ['#2b62c8', 'Subway'], ['#2f8f8a', 'Open cut'], ['#c9a25a', 'Surface / embankment'], ['#7d8791', 'Commuter rail']];
    else if (ST.mode === 'modern' || (ST.mode === 'auto' && y >= 1979)) items = Object.entries(TRUNK_NAMES).map(([k, n]) => [TRUNK[k], n]).concat([['#13897f', 'PATH'], ['#1d4fa8', 'Staten Island Railway']]);
    else { const seen = new Map(); for (const s of SEGS) if (s.o <= y && s.c > y) { const o = opAt(s, y); const c = segColor(s, y); const n = s.rail && o !== 'park' && o !== 'airtrain' && o !== 'tram' ? 'Commuter railroads' : (OPS[o] || [, o])[1]; if (!seen.has(n)) seen.set(n, c); } items = [...seen].map(([n, c]) => [c, n]); }
    el.innerHTML = items.map(([c, n]) => `<span><i class="dot" style="background:${c}"></i>${esc(n)}</span>`).join('');
  }
  function renderLayers() {
    popL.innerHTML = `<button class="popx" aria-label="Close">×</button><label><input type="checkbox" id="musicChk" ${music.on ? 'checked' : ''}><span>♪ Music: <i>In the Hall of the Mountain King</i> (Grieg, 1875)</span></label><label><input type="checkbox" id="sfxChk" ${ST.sfx ? 'checked' : ''}><span>Sound effects (a fanfare now and then)</span></label><label><input type="checkbox" id="fpsChk" ${FPS.on ? 'checked' : ''}><span>Show the frame rate (for testing speed)</span></label><div class="sep"></div><h4>${ST.view === 'paper' ? 'Paper map view' : 'Transit view'} · layers are remembered for each view</h4><div class="sep"></div><h4>Color lines by</h4>
      ${[['auto', 'History (company, then 1979 colors)'], ['operator', 'Operating company'], ['modern', "Today's trunk-line colors"], ['structure', 'Structure: el, subway, surface']].map(([k, n]) => `<label><input type="radio" name="cm" value="${k}" ${ST.mode === k ? 'checked' : ''}>${n}</label>`).join('')}
      <div class="legend" id="legend" style="margin:6px 0 4px"></div><div class="sep"></div><h4>Show</h4>
      ${LAYER_NAMES.map(([k, n]) => { const na = (k === 'scans' && !ERAS_M.length) || (k === 'buildings' && !(BM && canGunzip)); return `<label${na ? ' class="na"' : ''}><input type="checkbox" data-l="${k}" ${ST.layers[k] ? 'checked' : ''} ${na ? 'disabled' : ''}>${n}${na ? ' <span class="kbd">(data not downloaded yet)</span>' : ''}</label>`; }).join('')}
      <div class="sep"></div><h4>Relief exaggeration · <span id="exv">${ST.exag}×</span></h4><label><input type="checkbox" id="autoex" ${ST.autoExag ? 'checked' : ''}>Adjust automatically with zoom</label><input type="range" id="exag" min="1" max="40" step="1" value="${ST.exag}">
      <h4 style="margin-top:8px">Line width</h4><input type="range" id="lw" min="0.4" max="2.2" step="0.1" value="${ST.widthMul}">`;
    drawLegend();
  }
  popL.addEventListener('change', ev => {
    const t = ev.target;
    if (t.name === 'cm') { ST.mode = t.value; updateColors(true); renderPanel(); }
    if (t.id === 'autoex') { ST.autoExag = t.checked; return; }
    if (t.id === 'musicChk') { if (t.checked !== music.on) toggleMusic(); return; }
    if (t.id === 'fpsChk') { showFps(t.checked); return; } if (t.id === 'sfxChk') { ST.sfx = t.checked; try { localStorage.setItem('npt-sfx', t.checked ? '1' : '0'); } catch (e) { } return; }
    if (t.dataset.l) { ST.layers[t.dataset.l] = t.checked; saveLayers(); applyLayers(); }
  });
  popL.addEventListener('input', ev => {
    if (ev.target.id === 'exag') { ST.autoExag = false; const ae = document.getElementById('autoex'); if (ae) ae.checked = false; ST.exag = +ev.target.value; $('#exv').textContent = ST.exag + '×'; rebuildHeights(); updateWall(); }
    if (ev.target.id === 'lw') ST.widthMul = +ev.target.value;
  });
  function applyLayers() {
    ribbons.visible = ST.layers.lines; pillars.visible = ST.layers.lines && ST.layers.pillars; ribbonU.uGhost.value = ST.layers.ghosts ? 1 : 0; ribbonU.uRail.value = ST.layers.rail ? 1 : 0;
    crossGroup.visible = ST.layers.cross; if (slabShader) slabShader.uniforms.uContour.value = ST.layers.contours ? 1 : 0;
    stationDirty = true; mapDirty = true; scanDirty = true; updateCallouts(); updateLandmarks(true); updateHud();
  }
  function renderViews() {
    const L = VIEWS.map((v, i) => [v, i]).filter(([[n, v]], i) => !ST.boro || (v.ll && boroNear(...ll(...v.ll), 0.25).has(ST.boro)) || (ST.boro && i === 0));
    popV.innerHTML = `<button class="popx" aria-label="Close">×</button><h4>Fly to</h4><div class="row">${L.map(([[n], i]) => `<button class="btn" data-v="${i}">${esc(ST.boro && i === 0 ? 'All of ' + BOROUGHS[ST.boro].name : n)}</button>`).join('')}</div>`;
  }
  renderViews();
  popV.addEventListener('click', ev => { const b = ev.target.closest('[data-ex]'); if (!b) return; popV.hidden = true; if (b.dataset.ex === '1') startTour(); else if (b.dataset.ex === '2') setExhibit(true); else toggleMusic(); });
  popV.addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b) { const v = ST.boro && +b.dataset.v === 0 ? boroView(ST.boro) : VIEWS[+b.dataset.v][1]; if (v.year && (ST.year < v.year[0] || ST.year >= v.year[1])) setYear(v.year[2]); FOL.pausedUntil = performance.now() + 15000; flyTo(v); popV.hidden = true; } });
  const popB = $('#popBoro');
  function renderBoros() { popB.innerHTML = `<button class="popx" aria-label="Close">×</button><h4>Which map?</h4><div class="blist">${[[null, 'All five boroughs', 'The whole city, 1609 to today'], ...BKEYS.map(k => [k, BOROUGHS[k].name, BOROUGHS[k].line])].map(([k, n, d]) => `<button data-boro="${k || ''}" class="${(ST.boro || null) === k ? 'on' : ''}"><b>${esc(n)}</b><span>${esc(d)}</span></button>`).join('')}</div><p class="kbd">A borough map keeps the camera, the timeline, the big moments and the stories to that borough. Its link works on its own, so you can share it or install it as its own app.</p>`; }
  $('#boroBtn').onclick = ev => { ev.stopPropagation(); popU.hidden = popL.hidden = popV.hidden = popK.hidden = true; popB.hidden = !popB.hidden; if (!popB.hidden) { renderBoros(); placePop(popB, $('#boroBtn')); } };
  popB.addEventListener('click', ev => { if (ev.target.closest('.popx')) { popB.hidden = true; return; } const b = ev.target.closest('[data-boro]'); if (b) { popB.hidden = true; if (b.dataset.boro && ST.view !== 'paper') setView('paper'); setBoro(b.dataset.boro || null); } });
  document.addEventListener('pointerdown', ev => { if (!ev.target.closest('.pop') && !ev.target.closest('#tools')) popB.hidden = popU.hidden = true; });
  const popU = $('#popLucky');
  function renderLucky() {
    const by = stopById, ok = k => luckyPool(k, LS.boros, by).length >= 2;
    if (LS.idea && !ok(LS.idea)) LS.idea = null;
    popU.innerHTML = `<button class="popx" aria-label="Close">×</button><h4>I feel lucky</h4><p>A new story every time: a few places, one idea, and a thread between them.</p><button class="btn go" data-lucky="go">✦ Surprise me</button><h5>Only these boroughs</h5><div class="chips">${BKEYS.map(k => `<button data-lb="${k}" class="${LS.boros.includes(k) ? 'on' : ''}" aria-pressed="${LS.boros.includes(k)}">${esc(BOROUGHS[k].name.replace(/^The /, ''))}</button>`).join('')}</div><h5>Only this idea</h5><div class="chips">${Object.keys(LUCKY_IDEAS).filter(ok).map(k => `<button data-li="${k}" class="${LS.idea === k ? 'on' : ''}" aria-pressed="${LS.idea === k}">${esc(LUCKY_IDEAS[k].name)}</button>`).join('')}</div>`;
  }
  $('#luckyBtn').onclick = ev => { ev.stopPropagation(); popB.hidden = popL.hidden = popV.hidden = popK.hidden = true; popU.hidden = !popU.hidden; if (!popU.hidden) { renderLucky(); placePop(popU, $('#luckyBtn')); } };
  popU.addEventListener('click', ev => {
    if (ev.target.closest('.popx')) { popU.hidden = true; return; }
    const b = ev.target.closest('[data-lb]'), i = ev.target.closest('[data-li]');
    if (b) { const k = b.dataset.lb; LS.boros = LS.boros.includes(k) ? LS.boros.filter(x => x !== k) : [...LS.boros, k]; renderLucky(); } else if (i) { LS.idea = LS.idea === i.dataset.li ? null : i.dataset.li; renderLucky(); } else if (ev.target.closest('[data-lucky]')) { popU.hidden = true; storyOff(); tellStory(); }
  });
  $('#layerBtn').onclick = ev => { ev.stopPropagation(); popU.hidden = popB.hidden = popV.hidden = popK.hidden = true; popL.hidden = !popL.hidden; if (!popL.hidden) { renderLayers(); placePop(popL, $('#layerBtn')); } };
  $('#viewBtn').onclick = ev => { ev.stopPropagation(); popU.hidden = popB.hidden = popL.hidden = popK.hidden = true; popV.hidden = !popV.hidden; if (!popV.hidden) placePop(popV, $('#viewBtn')); };
  document.addEventListener('pointerdown', ev => { if (!ev.target.closest('.pop') && !ev.target.closest('#tools')) { popL.hidden = true; popV.hidden = true; popK.hidden = true; } });
  for (const p of [popL, popV]) p.addEventListener('click', ev => { if (ev.target.closest('.popx')) p.hidden = true; });

  // ---------- light, weather and detail ----------
  const LK = { light: 'day', wx: 'clear', clouds: true, q: 'auto' }, WX = { clear: 'Clear', rain: 'Rain', fog: 'Fog', autumn: 'Autumn', snow: 'Snow' };
  try { Object.assign(LK, JSON.parse(localStorage.getItem('npt-look') || '{}')); if (LK.snow) LK.wx = 'snow'; delete LK.snow; if (!WX[LK.wx]) LK.wx = 'clear'; } catch (e) {}
  const LIGHT_NAMES = { day: 'Day', gold: 'Golden hour', night: 'Night', drift: 'A day every two minutes' };
  const saveLook = () => { try { localStorage.setItem('npt-look', JSON.stringify(LK)); } catch (e) {} };
  function applyLook(first) {
    if (first && LK.light !== 'day' && LK.light !== 'drift') look.goTo({ gold: 1, night: 2 }[LK.light], 0.01);
    look.setLight(LK.light); if (!(life && life.momentActive())) { look.setSnow(LK.wx === 'snow'); look.setRain(LK.wx === 'rain'); look.setFog(LK.wx === 'fog'); look.setFall(LK.wx === 'autumn'); } look.setClouds(LK.clouds); if (LK.q !== 'auto') look.setQuality(LK.q); else if (!first) look.setQuality('high');
    const b = $('#lookBtn'); if (b) { b.querySelector('i').textContent = { day: '☀', gold: '◐', night: '☾', drift: '↻' }[LK.light]; b.classList.toggle('on', LK.light !== 'day' || LK.wx !== 'clear'); }
  }
  function renderLook() {
    const opt = (k, v, label, on) => `<button class="opt${on ? ' on' : ''}" data-k="${k}" data-v="${v}">${label}</button>`;
    popK.innerHTML = `<button class="popx" aria-label="Close">×</button><h4>Light</h4><div class="row">${Object.entries(LIGHT_NAMES).map(([k, n]) => opt('light', k, n, LK.light === k)).join('')}</div>
      <p class="kbd">After dark the city is lit the way it was in the year shown: candles and gas lamps, then electric light from 1882. Play the years at night and watch the lights spread.</p>
      <h4>Weather</h4><div class="row">${Object.entries(WX).map(([k, n]) => opt('wx', k, n, LK.wx === k)).join('')}</div>
      <h4>Paper clouds</h4><div class="row">${opt('clouds', 1, 'On', LK.clouds)}${opt('clouds', 0, 'Off', !LK.clouds)}</div>
      <h4>Detail</h4><div class="row">${opt('q', 'auto', 'Automatic', LK.q === 'auto')}${opt('q', 'high', 'Best', LK.q === 'high')}${opt('q', 'fast', 'Fastest', LK.q === 'fast')}</div>
      <p class="kbd">Automatic lowers the detail by itself if the map starts to stutter. Keys: L light · S weather</p>`;
  }
  popK.addEventListener('click', ev => {
    ev.stopPropagation(); if (ev.target.closest('.popx')) { popK.hidden = true; return; }
    const b = ev.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, v = b.dataset.v;
    LK[k] = k === 'clouds' ? v === '1' : v; saveLook(); applyLook(); renderLook();
  });
  $('#lookBtn').onclick = ev => { ev.stopPropagation(); popU.hidden = popB.hidden = popL.hidden = popV.hidden = popS.hidden = true; popK.hidden = !popK.hidden; if (!popK.hidden) { renderLook(); placePop(popK, $('#lookBtn')); } };
  addEventListener('keydown', ev => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || (ev.target.closest && ev.target.closest('input,textarea'))) return;
    const k = ev.key.toLowerCase(); if (k !== 'l' && k !== 's') return;
    if (k === 'l') { const o = Object.keys(LIGHT_NAMES); LK.light = o[(o.indexOf(LK.light) + 1) % o.length]; } else { const o = Object.keys(WX); LK.wx = o[(o.indexOf(LK.wx) + 1) % o.length]; }
    saveLook(); applyLook(); if (!popK.hidden) renderLook();
    banner.innerHTML = k === 'l' ? `<span>Light</span><b>${LIGHT_NAMES[LK.light]}</b>` : `<span>Weather</span><b>${WX[LK.wx]}</b>`; banner.classList.add('on'); bannerT = performance.now();
  });

  // ---------- view: transit vs paper map ----------
  const segBtns = [...document.querySelectorAll('#viewSeg [data-view]')];
  function setView(v) {
    if (v !== 'mta' && v !== 'paper') return;
    ST.view = v; ST.layers = ST.lay[v]; saveLayers();
    document.body.dataset.view = v;
    for (const b of segBtns) b.setAttribute('aria-pressed', b.dataset.view === v);
    applyLayers(); updateColors(true); renderPanel(); if (!popL.hidden) renderLayers();
  }
  for (const b of segBtns) b.onclick = () => { setView(b.dataset.view); if (b.dataset.view === 'paper' && tab === 'lines') setTab('places'); };
  // two record holders that have no model of their own; St. Patrick's counts only once its spires were up (October 1888)
  const TALL_ALSO = [{ name: 'Manhattan Life Building', h: [348], done: 1894.4, end: 1930 }, { name: 'Park Row Building', h: [391], done: 1899.5, end: 9999 }];
  function tallestAt(y) { let best = null; for (const l of ST.boro ? LMS.filter(lmIn) : [...LMS, ...TALL_ALSO]) if (l.h && y >= (l.id === 'stpat' ? 1888.8 : l.done) && y < l.end && (!best || l.h[0] > best.h[0])) best = l; return best; }
  function updateHud() {
    const paper = ST.view === 'paper', y = ST.year;
    $('#stats').hidden = paper; $('#stats2').hidden = !paper; $('#mapsrc').hidden = !paper;
    if (paper) {
      const n = standingAt(y), t = tallestAt(y), bp = ST.boro && y >= 1900 ? BOROUGHS[ST.boro].pop.filter(q => q[0] <= y).pop() : null;
      $('#stats2').innerHTML = (n != null ? `<span><b>${n.toLocaleString()}</b> of today's buildings standing${n === 1 && !ST.boro ? ': the Wyckoff House' : ''}</span>` : '') + (bp ? `<span><b>${bp[1].toLocaleString()}</b> people (${bp[0]} census)</span>` : '') + (t ? `<span>Tallest: <b>${esc(t.name)}</b>, ${t.h[0].toLocaleString()} ft</span>` : '') + (BM && ST.layers.buildings ? '<span class="newk"><i></i>finished in the last 2 years</span>' : '');
    }
    lastMapSrc = '';
  }
  let lastMapSrc = '';
  function updateMapSrc() {
    if (ST.view !== 'paper') return;
    let t;
    if (!ST.layers.scans) t = 'Scanned maps are switched off in Layers';
    else if (!ERAS_M.length) t = 'Scanned USGS maps: not downloaded yet';
    else if (scanInfo.era) t = 'Map: ' + scanInfo.label + (scanInfo.loading ? ' · loading…' : ' · open ›');
    else if (scanInfo.loading) t = 'Loading ' + scanInfo.label + '…';
    else t = `Map: drawn from period sources · USGS surveys begin in ${ERAS_M[0].from}`;
    if (t !== lastMapSrc) { $('#mapsrc').textContent = t; lastMapSrc = t; }
    const eid = scanInfo.era && !scanInfo.loading ? scanInfo.era.id : '';
    if (eid && eid !== lastEra && lastEra !== null && (ST.playing || tourAnim)) { banner.innerHTML = `<span>New survey map</span><b>${esc(scanInfo.era.label)}</b>`; banner.classList.add('on'); bannerT = performance.now(); }
    lastEra = eid;
  }
  let lastEra = null;

  // ---------- playback ----------
  const playIcon = $('#playIcon');
  function setPlaying(p) { if (p) SHORT_DONE = false; ST.playing = p; if (life) updateSpot(); try { music.hold(!p); } catch (e) { } playIcon.setAttribute('d', p ? 'M5 3h4v14H5zM11 3h4v14h-4z' : 'M5 3l12 7-12 7z'); $('#play').setAttribute('aria-label', p ? 'Pause' : 'Play'); if (!p) mapDirty = true; }
  $('#play').onclick = () => { stopTour(); if (life && ST.read) life.voice.prime(); if (!ST.playing && ST.year >= Y1 - 0.01) setYear(ST.smart ? Y0 : 1830); setPlaying(!ST.playing); };
  const SPEEDS = [0.5, 1, 2, 4];
  Object.assign(ST, { smart: true, cam: 'follow', blur: false, camSpeed: 1, hold: 3, flat: false, moments: true, spotlights: true, short: false, read: false, wait: false, thin: +(new URLSearchParams(location.search).get('thin')) || 1 });
  try { const pp = JSON.parse(localStorage.getItem('npt-play') || 'null'); if (pp) { if (SPEEDS.includes(pp.speed)) ST.speed = pp.speed; ST.smart = pp.smart !== false; ST.cam = ['follow', 'cine', 'off'].includes(pp.cam) ? pp.cam : (pp.follow === false ? 'off' : 'follow'); ST.blur = !!pp.blur; if (pp.camSpeed) ST.camSpeed = pp.camSpeed; if (pp.hold) ST.hold = pp.hold; if (pp.spotlights === false) ST.spotlights = false; for (const k of ['short', 'read', 'wait']) ST[k] = pp[k] === true; } } catch (e) {}
  const popS = $('#popSpeed');
  const savePlay = () => { try { localStorage.setItem('npt-play', JSON.stringify({ speed: ST.speed, smart: ST.smart, cam: ST.cam, blur: ST.blur, camSpeed: ST.camSpeed, hold: ST.hold, spotlights: ST.spotlights, short: ST.short, read: ST.read, wait: ST.wait })); } catch (e) {} };
  const speedLabel = () => { $('#speed').textContent = (ST.speed === 0.5 ? '½' : ST.speed) + '× ▾'; };
  function renderSpeed() {
    const opt = (k, v, label, on) => `<button class="opt${on ? ' on' : ''}" data-k="${k}" data-v="${v}">${label}</button>`;
    popS.innerHTML = `<button class="popx" aria-label="Close">×</button><h4>Speed</h4><div class="row">${SPEEDS.map(v => opt('speed', v, (v === 0.5 ? '½' : v) + '×', ST.speed === v)).join('')}</div>
      <h4>Pace</h4><div class="row">${opt('smart', 1, 'Smart', ST.smart)}${opt('smart', 0, 'Steady', !ST.smart)}</div>
      <p class="kbd">${ST.smart ? 'Zips through quiet years and slows down when a lot is happening.' : 'An even pace: fast before 1800, then about a year and a half per second.'}</p>
      <h4>Camera</h4><div class="row">${opt('cam', 'follow', 'Follow the action', ST.cam === 'follow')}${opt('cam', 'cine', 'Cinematic', ST.cam === 'cine')}${opt('cam', 'off', 'Stay put', ST.cam === 'off')}</div>
      <p class="kbd">${ST.cam === 'cine' ? 'Follows the action from a low angle while slowly circling, like a film of a paper model.' : ST.cam === 'follow' ? 'While playing, the camera glides to where things are happening.' : 'The camera only moves when you move it.'} ${ST.cam !== 'off' ? 'Drag or zoom anytime to take over; it picks up again a few seconds later.' : ''}</p>
      <label class="sl"><span>Camera speed</span><input type="range" min="0.5" max="2" step="0.25" value="${ST.camSpeed}" data-r="camSpeed"><b>${ST.camSpeed}×</b></label>
      <h4>Scenes</h4><div class="row">${opt('tour', 'full', `All ${fullStops().length}`, ST.moments && !ST.short)}${opt('tour', 'short', `Short tour: ${shortStops().length}`, ST.moments && ST.short)}${opt('tour', 'none', 'None', !ST.moments)}</div>
      <h4>When a scene ends</h4><div class="row">${opt('wait', 0, 'Move on', !ST.wait)}${opt('wait', 1, 'Wait for my tap', ST.wait)}</div>
      ${life && life.voice.ok ? `<h4>Read the scenes to me</h4><div class="row">${opt('read', 0, 'Off', !ST.read)}${opt('read', 1, 'On', ST.read)}</div><p class="kbd">Read in the map maker’s own voice, made with ElevenLabs.</p>` : ''}
      <p class="kbd">At firsts and turning points (the wall, the first subway, the Brooklyn Bridge, new tallest buildings) the timeline pauses, the camera moves in and a little scene plays. The short tour stops only for the best ones and hurries through the years in between.</p>
      <h4>Big pushes</h4><div class="row">${opt('spotlights', 1, 'Spotlight them', ST.spotlights)}${opt('spotlights', 0, 'Off', !ST.spotlights)}</div>
      <p class="kbd">During a named push, like the Dual Contracts, the lines it built stay bright and a chip names it.</p>
      <h4>Look</h4><div class="row">${opt('blur', 1, 'Miniature blur', ST.blur)}${opt('blur', 0, 'Sharp everywhere', !ST.blur)}</div>
      <p class="kbd">Miniature blur keeps the spot you're looking at sharp and softens the near and far edges, like a photo of a tabletop model. Strongest at low angles.</p>
      <h4>Captions</h4>
      <label class="sl"><span>Caption hold</span><input type="range" min="1" max="8" step="0.5" value="${ST.hold}" data-r="hold"><b>${ST.hold} s</b></label>
      <p class="kbd">How long a caption stays on the map after its year has passed.</p>
      <p class="kbd">Keys: Space play · ← → step a year · F follow · C cinematic · B blur · X exhibition mode (Esc leaves) · M music · R a random story · L light · S weather · T size of the timeline</p>`;
  }
  $('#speed').onclick = ev => { ev.stopPropagation(); popL.hidden = popV.hidden = popK.hidden = true; popS.hidden = !popS.hidden; if (!popS.hidden) renderSpeed(); };
  popS.addEventListener('click', ev => {
    ev.stopPropagation();
    if (ev.target.closest('.popx')) { popS.hidden = true; return; }
    const b = ev.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k;
    if (k === 'speed') ST.speed = +b.dataset.v;
    else if (k === 'cam') { const was = ST.cam; ST.cam = b.dataset.v; FOL.pausedUntil = 0; if (ST.cam === 'cine' && was !== 'cine') ST.blur = true; if (was === 'cine' && ST.cam !== 'cine') ST.blur = false; }
    else if (k === 'tour') { ST.moments = b.dataset.v !== 'none'; if (ST.moments) ST.short = b.dataset.v === 'short'; spotKey = '-'; updateSpot(); }
    else if (k === 'read' && life) life.setRead(b.dataset.v === '1');
    else ST[k] = b.dataset.v === '1';
    if (k === 'spotlights') { spotKey = '-'; updateSpot(); }
    savePlay(); speedLabel(); renderSpeed();
  });
  popS.addEventListener('input', ev => { const r = ev.target.closest('[data-r]'); if (!r) return; ST[r.dataset.r] = +r.value; r.nextElementSibling.textContent = r.value + (r.dataset.r === 'hold' ? ' s' : '×'); savePlay(); });
  addEventListener('click', ev => { if (!popS.hidden && !ev.target.closest('#popSpeed,#speed')) popS.hidden = true; });
  speedLabel();
  $('#prevY').onclick = () => stepYear(-1); $('#nextY').onclick = () => stepYear(1);
  addEventListener('keydown', ev => {
    if (ev.target.closest && ev.target.closest('input,textarea')) return;
    if (ev.key === 'Escape' && ST.exhibit) { setExhibit(false); return; }
    if (ev.key === 'Escape') { if (!popL.hidden || !popV.hidden || !popS.hidden || !popK.hidden) { popL.hidden = popV.hidden = popS.hidden = popK.hidden = true; } else closePanel(); return; }
    const note = (a, b) => { savePlay(); if (!popS.hidden) renderSpeed(); banner.innerHTML = `<span>${a}</span><b>${b}</b>`; banner.classList.add('on'); bannerT = performance.now(); };
    if (ev.key === 'f' || ev.key === 'F') { ST.cam = ST.cam === 'off' ? 'follow' : 'off'; FOL.pausedUntil = 0; return note('Camera', ST.cam === 'off' ? 'Staying put' : 'Following the action'); }
    if (ev.key === 'c' || ev.key === 'C') { ST.cam = ST.cam === 'cine' ? 'follow' : 'cine'; ST.blur = ST.cam === 'cine'; FOL.pausedUntil = 0; return note('Camera', ST.cam === 'cine' ? 'Cinematic' : 'Following the action'); }
    if (ev.key === 'b' || ev.key === 'B') { ST.blur = !ST.blur; return note('Look', ST.blur ? 'Miniature blur' : 'Sharp everywhere'); }
    if (ev.key === 'x' || ev.key === 'X') { setExhibit(!ST.exhibit); return; }
    if (ev.key === 'm' || ev.key === 'M') { toggleMusic(); return; }
    if (ev.key === 'r' || ev.key === 'R') { storyOff(); tellStory(); return; }
    if (ev.key === 't' || ev.key === 'T') { setDock(DOCKS[(DOCKS.indexOf(dock) + 2) % 3]); return; }
    if (ev.code === 'Space') { ev.preventDefault(); $('#play').click(); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); stepYear(1); }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepYear(-1); }
  });
  const banner = $('#banner'); let bannerT = 0;
  const BANNERS = [[1653.5, 'The wall', 'New Amsterdam builds its wall'], [1811.2, '1811', 'The grid is drawn'], [1868.5, 'July 1868', 'The first elevated railway'], [1883.4, 'May 1883', 'The Brooklyn Bridge opens'], [1898.0, 'January 1, 1898', 'Greater New York: five boroughs'], [1904.82, 'October 27, 1904', 'The subway opens'], [1932.7, 'September 1932', 'The IND opens'], [1940.42, 'June 1940', 'Unification: the city owns every line'], [1955.37, 'May 1955', 'The last Manhattan el closes'], [2017.0, 'January 1, 2017', 'Second Avenue Subway']];
  let mapDirty = true, lastMapY = -1, lastMapT = 0, lastFloor = -1;
  const PLACE_T = [...new Set(P.places.flatMap(p => [p.since, p.until]).filter(v => v != null && v % 1 !== 0))];   // fractional years when a place appears or goes
  function setYear(y, fromPlay) {
    const prev = ST.year;
    for (const t of PLACE_T) if ((prev < t) !== (Math.max(Y0, Math.min(Y1 + 0.99, y)) < t)) { mapDirty = true; break; } y = Math.max(Y0, Math.min(Y1 + 0.99, y)); ST.year = y; ribbonU.uYear.value = y;
    if (fromPlay) for (const [by, t, s] of BANNERS) if (prev < by && y >= by && !(ST.moments && life && life.moments.some(m => Math.abs(m.t - by) < 0.4))) { banner.innerHTML = `<span>${esc(t)}</span><b>${esc(s)}</b>`; banner.classList.add('on'); bannerT = performance.now(); }
    const f = Math.floor(y);
    $('#yr').textContent = f; $('#era').textContent = eraOf(y);
    if (f !== lastFloor) {
      lastFloor = f; const st = statsFor(y);
      $('#stEl').textContent = Math.round(st.el); $('#stSub').textContent = Math.round(st.sub);
      $('#stStn').textContent = STNS.filter(s => stVisible(s, y)).length; { let fc = null; for (const [d, v] of FARES) if (dy(d) <= y) fc = v; $('#stFare').textContent = fc == null ? '—' : fc < 100 ? fc + '¢' : '$' + (fc / 100).toFixed(2); }
      if (tab === 'cos' || tab === 'places' || tab === 'cars' && f % 5 === 0) renderPanel();
      updateColors(); updateCallouts(); if (tab === 'year') renderPanel(); mapDirty = true;
      wallMesh.visible = y >= 1653 && y < 1699;
      updateHud(); updateSpot();
    }
    stationDirty = true; drawTimeline();
  }

  // ---------- hover ----------
  const tip = $('#tip'); let hoverEv = null, dragging = false;
  renderer.domElement.addEventListener('pointerdown', () => { dragging = true; tip.hidden = true; });
  addEventListener('pointerup', () => { dragging = false; });
  renderer.domElement.addEventListener('pointermove', ev => { hoverEv = ev; });
  renderer.domElement.addEventListener('pointerleave', () => { hoverEv = null; tip.hidden = true; });
  function pickAt(mx, my) {
    const wpx = innerWidth, hpx = innerHeight, y = ST.year;
    let best = null, bd = 13 * 13;
    if (ST.layers.stations) STNS.forEach((s, i) => { if (!stVisible(s, y)) return; PV.copy(stationPos[i]).project(camera); if (PV.z > 1) return; const dx = (PV.x * .5 + .5) * wpx - mx, dy2 = (-PV.y * .5 + .5) * hpx - my, d = dx * dx + dy2 * dy2; if (d < bd) { bd = d; best = { s }; } });
    if (!best && ST.layers.landmarks) {
      bd = 16 * 16; const bs = bScale() / 1000;
      for (const l of LMS) {
        if (!l.g.visible) continue;
        const g0 = Math.max(0, HG(l.x, l.y)) * ST.exag / 1000, hh = l.top * bs * (l.ghost ? 1 : l.k);
        for (const f of [0.1, 0.5, 0.92]) { PV.set(l.x, g0 + hh * f, -l.y).project(camera); if (PV.z > 1) continue; const dx = (PV.x * .5 + .5) * wpx - mx, dy2 = (-PV.y * .5 + .5) * hpx - my, d = dx * dx + dy2 * dy2; if (d < bd) { bd = d; best = { lm: l }; } }
      }
    }
    if (!best && ST.layers.lines) {
      bd = 10 * 10;
      for (const s of SEGS) {
        if (y < s.o || (y >= s.c + 0.6 && !ST.layers.ghosts) || (s.rail && !ST.layers.rail)) continue;
        for (let i = 0; i < s.pts.length; i += 1) { const p = s.pts[i]; const lift = y < s.c && p[2] === 'el' ? elH() : 0; PV.set(p[0], (p[3] ? 0 : gy(p[0], p[1])) + lift, -p[1]).project(camera); if (PV.z > 1) continue; const dx = (PV.x * .5 + .5) * wpx - mx, dy2 = (-PV.y * .5 + .5) * hpx - my, d = dx * dx + dy2 * dy2; if (d < bd) { bd = d; best = { g: s }; } }
      }
    }
    if (!best && ST.layers.cross) {
      bd = 11 * 11;
      for (const c of CR) { if (y < c.o || y >= c.c) continue; for (const p of c.pts) { PV.set(p[0], gy(...p), -p[1]).project(camera); const dx = (PV.x * .5 + .5) * wpx - mx, dy2 = (-PV.y * .5 + .5) * hpx - my, d = dx * dx + dy2 * dy2; if (d < bd) { bd = d; best = { c }; } } }
    }
    return best;
  }
  function doHover() {
    if (!hoverEv || dragging || MOBILE) return; const ev = hoverEv; hoverEv = null;
    const mx = ev.clientX, my = ev.clientY, y = ST.year;
    const best = pickAt(mx, my);
    renderer.domElement.style.cursor = best ? 'pointer' : '';
    if (!best) { tip.hidden = true; return; }
    let h = '';
    if (best.s) { const s = best.s; h = `<b>${esc(s.name)}</b><div class="s">${esc(s.line)} line · opened ${esc(fmtD(s.open))}${s.close ? ' · closed ' + esc(fmtD(s.close)) : ''}</div>${Array.isArray(s.routes) && s.routes.length && !s.close ? `<div class="s">Today: ${esc(s.routes.join(' '))}</div>` : ''}`; }
    else if (best.lm) { const l = best.lm; h = `<b>${esc(l.name)}</b><div class="s">${esc(l.kind)} · ${esc(l.date)}</div>${l.h ? `<div class="s">${esc(htTxt(l))}</div>` : ''}`; }
    else if (best.g) { const s = best.g; const ft = segFromTo(s); h = `<b>${esc(s.fam.name)}</b>${ft ? `<div class="s">${esc(ft)}</div>` : ''}<div class="s">${esc(fmtD(s.open))} – ${s.close ? esc(fmtD(s.close)) : 'today'} · ${esc((OPS[opAt(s, Math.min(y, s.c - .01))] || [, ''])[1])}</div>`; }
    else { const c = best.c, ce = CROSSENDS[c.name]; h = `<b>${esc(c.name)}</b>${ce ? `<div class="s">${esc(ce[0])} ↔ ${esc(ce[1])}</div>` : ''}<div class="s">${c.type === 'bridge' ? 'Bridge' : 'Road tunnel'} · opened ${esc(fmtD(c.open))}${c.close ? ' · gone ' + esc(fmtD(c.close)) : ''}</div>${c.fact ? `<div class="s">${esc(c.fact)}</div>` : ''}`; }
    tip.innerHTML = h + '<div class="s" style="margin-top:3px;opacity:.65">Click for the full card</div>'; tip.hidden = false; tip.style.left = Math.min(mx, innerWidth - 300) + 'px'; tip.style.top = my + 'px';
  }
  let downXY = null;
  renderer.domElement.addEventListener('pointerdown', ev => { downXY = [ev.clientX, ev.clientY, performance.now()]; });
  renderer.domElement.addEventListener('pointerup', ev => {
    if (!downXY) return; const [x0, y0, t0] = downXY; downXY = null;
    if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6 || performance.now() - t0 > 600) return;
    const best = pickAt(ev.clientX, ev.clientY); if (!best) { if (sheetMode()) closePanel(); return; }
    tip.hidden = true;
    if (best.s) openStn(best.s.id); else if (best.lm) openLm(best.lm.id, false); else if (best.g) openFam(best.g.fam, false); else openStory({ kind: 'cross', c: best.c });
  });

  // ---------- boot ----------
  const wide = innerWidth > 980; const t0 = new THREE.Vector3(wide ? 5.5 : 0, 0, wide ? 2 : 3);
  camera.position.copy(sph(t0, wide ? 86 : 104, 57, 180)); controls.target.copy(t0); controls.update();
  if (TM) ST.exag = 8;
  rebuildHeights(); updateWall();
  document.body.dataset.view = ST.view; for (const b of segBtns) b.setAttribute('aria-pressed', b.dataset.view === ST.view);
  setYear(ST.year); updateColors(true); applyLayers(); renderPanel();
  drawMap(Math.floor(ST.year)); lastMapY = Math.floor(ST.year);
  paintBoro();
  lbar.style.width = '100%';
  setTimeout(() => { $('#loader').remove(); }, 150);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); fitLens(); drawTimeline(); });

  // ---------- pacing: fast through quiet years, slow through busy ones ----------
  const ACT = new Float32Array(Y1 - Y0 + 3);
  {
    const add = (yr, w) => { const i = Math.floor(yr) - Y0; if (i >= 0 && i < ACT.length) ACT[i] += w; };
    const so = new Set(), sc = new Set();
    for (const s of SEGS) {
      const ko = s.fam.i + '|' + s.open; if (!so.has(ko)) { so.add(ko); add(s.o, 1); }
      if (s.c < 9000) { const kc = s.fam.i + '|' + Math.floor(s.c); if (!sc.has(kc)) { sc.add(kc); add(s.c, 0.7); } }
    }
    for (const e of EVENTS) add(e[0] + 0.5, 1);
    for (const l of LMS) add(l.done, 0.6);
    for (const [d] of FARES) add(dy(d), 0.4);
  }
  // look ahead a little so play slows down before a busy stretch, and lingers a moment after
  const ACTS = ACT.map((a, i) => Math.max(a, 0.55 * (ACT[i + 1] || 0), 0.25 * (ACT[i + 2] || 0), 0.35 * (ACT[i - 1] || 0)));
  function paceRate(y) {
    if (!ST.smart) return y < 1800 ? 14 : y < 1830 ? 4 : 1.5;
    const i = Math.floor(y) - Y0, f = y - Math.floor(y);
    const s = (ACTS[i] || 0) * (1 - f) + (ACTS[i + 1] || 0) * f;
    return Math.min(9, Math.max(0.32, 9 / (1 + 4.5 * s)));   // years per second at 1x
  }

  // ---------- follow-the-action camera ----------
  // how far the camera may pull back when nothing is happening: it stays local and only widens as the city grows
  const eraCap = y => y < 1800 ? 9 : y < 1870 ? 14 : y < 1898 ? 18 : 24;
  const curView = () => FOL.shot || { x: controls.target.x, y: -controls.target.z, d: camera.position.distanceTo(controls.target) };
  const WIDE = /Greater New York|Counties created|Blizzard|Sandy|Nassau County|swallows Kings|Bronx County|Richmond becomes|Battle of Long Island|Erie Canal|Verrazzano reaches|Henry Hudson|Dual Contracts|Unification|Congestion/;
  function evDist(e) { if (WIDE.test(e[3])) return 40; if (e[2] === 'grid') return 16; if (e[2] === 'wall' || e[2] === 'canal') return 5; if (e[2] === 'bridge' || e[2] === 'tunnel') return 8; if (e[2] === 'transit' || e[2] === 'unify') return 10; return 9; }
  // The camera works like a film director: it picks a shot from what is about to happen,
  // makes one smooth move there, then holds the frame before picking the next shot.
  function upcomingItems(y0, y1) {
    const items = [];   // [time, x, y, weight, preferred distance]
    if (ST.layers.lines) for (const s of SEGS) { if (!segIn(s)) continue;
      for (const [t, w] of [[s.o, 1], [s.c < 9000 ? s.c : null, 0.7]]) {
        if (t == null || t < y0 || t >= y1) continue;
        const span = Math.max(s.bb[2] - s.bb[0], s.bb[3] - s.bb[1]), P = s.path ? s.path.at(s.path.len * 0.4) : { x: s.mid[0], y: s.mid[1] };
        items.push([t, P.x, P.y, w, Math.min(14, Math.max(6, span * 1.3))]);
      }
    }
    for (const e of EVENTS) {
      if (e[5] == null || !evIn(e)) continue; const t = e[1] ? dy(e[1]) : e[0] + 0.5;
      if (t < y0 || t >= y1) continue; const [x, yy] = ll(e[5], e[6]); items.push([t, x, yy, 1.3, evDist(e)]);
    }
    if (ST.layers.landmarks) for (const l of LMS) if (lmIn(l) && l.done >= y0 && l.done < y1) items.push([l.done, l.x, l.y, ST.view === 'paper' ? 1.4 : 0.8, ST.view === 'paper' ? 6 : 9]);
    return items.sort((a, b) => a[0] - b[0]);
  }
  function pickShot(y) {
    let group, cap = 20;
    if (!ST.playing) {   // stepping a year: frame everything that happened in it
      group = upcomingItems(Math.floor(y), Math.floor(y) + 1); if (!group.length) return null; cap = 30;
    } else {   // playing: look ahead about 2.5 seconds so the camera arrives before things happen
      const ahead = Math.max(0.6, paceRate(y) * ST.speed * 2.5);
      const all = upcomingItems(y - 0.15, y + ahead); if (!all.length) return null;
      const soon = all.filter(it => it[0] <= all[0][0] + Math.max(0.5, ahead * 0.5));
      // anchor on the most important thing about to happen, preferring what is already near the camera,
      // and frame only what is close to it; anything elsewhere gets its own shot afterwards
      const cur = curView(); let anchor = soon[0], best = -1e9;
      for (const it of soon) { const sc = it[3] + (Math.hypot(it[1] - cur.x, it[2] - cur.y) < cur.d * 0.6 ? 0.8 : 0) - (it[0] - soon[0][0]) * 0.5; if (sc > best) { best = sc; anchor = it; } }
      const R = Math.max(2.2, anchor[4] * 0.45);
      group = soon.filter(it => Math.hypot(it[1] - anchor[1], it[2] - anchor[2]) <= R);
      if (anchor[4] >= 30) cap = 42;   // a citywide event (five boroughs, a blizzard) may pull back
    }
    const t0 = group[0][0];
    let W = 0, X = 0, Yy = 0, D = 0;
    for (const [, x, yy, w, d] of group) { W += w; X += x * w; Yy += yy * w; D += d * w; }
    X /= W; Yy /= W; D /= W;
    let sp = 0; for (const [, x, yy] of group) sp = Math.max(sp, Math.hypot(x - X, yy - Yy));
    return { x: X, y: Yy, d: Math.min(ST.boro ? Math.min(cap, BOROUGHS[ST.boro].dist) : cap, Math.max(D, ST.boro ? 2.4 : 4, sp * 2.4 + 3)), t: t0 };
  }
  const FOL = { shot: null, move: null, holdUntil: 0, quiet: 0, pausedUntil: 0, stepUntil: 0, force: false };
  controls.addEventListener('start', () => { FOL.pausedUntil = performance.now() + 9000; fly = null; FOL.move = null; FOL.shot = null; });
  const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function startMove(shot, now) {
    const tgt = controls.target, d0 = camera.position.distanceTo(tgt);
    const sep = Math.hypot(shot.x - tgt.x, shot.y + tgt.z);
    // a far jump rises just enough to keep both ends in view, as one smooth arc
    const hop = Math.min(Math.log(1.45), Math.max(0, Math.log((sep * 1.15) / (1.3 * Math.max(d0, shot.d)))) * 0.8);   // never balloons out to the whole map
    const dur = Math.min(3.4, Math.max(1.7, 1.7 + 0.45 * Math.log2(1 + sep / Math.min(d0, shot.d)))) / (ST.camSpeed || 1);
    FOL.move = { x0: tgt.x, y0: -tgt.z, l0: Math.log(d0), x1: shot.x, y1: shot.y, l1: Math.log(shot.d), hop, t: 0, dur };
    FOL.shot = shot; FOL.holdUntil = Infinity;
  }
  function worthMoving(shot) {
    const cur = FOL.shot || { x: controls.target.x, y: -controls.target.z, d: camera.position.distanceTo(controls.target) };
    const sep = Math.hypot(shot.x - cur.x, shot.y - cur.y), r = shot.d / cur.d;
    return sep > cur.d * 0.3 || r < 0.68 || r > 1.5;   // already in frame at about the right zoom? stay put
  }
  function followCamera(now, dt) {
    const active = ST.cam !== 'off' && tourI < 0 && !fly && !(life && life.momentActive()) && (ST.playing || now < FOL.stepUntil) && now > FOL.pausedUntil;
    if (!active) { FOL.move = null; if (!ST.playing || fly) { FOL.shot = null; FOL.holdUntil = 0; } return; }
    const sp = ST.camSpeed || 1, dwell = 4000 / sp;
    if (!FOL.move && (FOL.force || !FOL.shot || now >= FOL.holdUntil)) {
      const shot = pickShot(ST.year);
      if (shot) {
        FOL.quiet = 0;
        if (FOL.force || worthMoving(shot)) startMove(shot, now);
        else { FOL.shot = FOL.shot || { x: controls.target.x, y: -controls.target.z, d: camera.position.distanceTo(controls.target) }; FOL.holdUntil = now + dwell * 0.5; }
      } else {
        FOL.quiet += dt;
        if (FOL.quiet > 6 / sp) {   // nothing right now: go and wait where the next thing will happen, framed close
          const nxt = upcomingItems(ST.year, ST.year + 30)[0], c = curView();
          const b = nxt ? { x: nxt[1], y: nxt[2], d: Math.min(16, Math.max(6, nxt[4])), t: ST.year } : { x: c.x, y: c.y, d: Math.min(eraCap(ST.year), c.d * 1.25), t: ST.year };
          if (worthMoving(b)) startMove(b, now); FOL.quiet = 0;
        }
      }
      FOL.force = false;
    }
    const tgt = controls.target, off = camera.position.clone().sub(tgt), dist = off.length();
    let x, y, d;
    if (FOL.move) {
      const m = FOL.move; m.t = Math.min(1, m.t + dt / m.dur); const e = easeIO(m.t);
      x = m.x0 + (m.x1 - m.x0) * e; y = m.y0 + (m.y1 - m.y0) * e;
      d = Math.exp(m.l0 + (m.l1 - m.l0) * e + m.hop * Math.sin(Math.PI * e));
      if (m.t >= 1) { FOL.move = null; FOL.holdUntil = now + dwell; }
    } else if (FOL.shot) { x = FOL.shot.x; y = FOL.shot.y; d = FOL.shot.d; }
    else return;
    if (ST.cam === 'cine' && !ST.flat && ST.playing) {   // low angle, slow circling
      let az = Math.atan2(off.x, -off.z), el = Math.asin(Math.min(1, off.y / dist));
      az += dt * sp * 0.045; el += (0.47 - el) * (1 - Math.exp(-dt * sp / 2.5));
      off.set(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)).multiplyScalar(dist);
    }
    const gyNow = Math.max(0, gy(x, y)), ty = FOL.move ? gyNow : tgt.y + (gyNow - tgt.y) * Math.min(1, dt * 3);
    tgt.set(x, ty, -y); camera.position.copy(tgt).add(off.multiplyScalar(d / dist));
  }
  function stepYear(d) {
    stopTour(); setPlaying(false);
    setYear(d > 0 ? Math.floor(ST.year) + 1.95 : Math.floor(ST.year) - 0.05);
    FOL.stepUntil = performance.now() + 3600; FOL.pausedUntil = 0; FOL.move = null; FOL.force = true;
  }

  // ---------- miniature blur: sharp where you're looking, soft nearer and farther (drawn by look.js) ----------
  function blurAmount() {
    if (ST.flat || !(ST.blur || ST.exhibit || (life && life.momentActive()))) return 0;
    const off = camera.position.clone().sub(controls.target), el = Math.asin(Math.min(1, off.y / off.length())) * 180 / Math.PI;
    const portrait = innerWidth < innerHeight ? 0.55 : 1;   // a tall screen sees from foreground to horizon: blur less of it
    return Math.max(0.25, 1 - el / 85) ** 1.1 * (MOBILE ? 7 : 11) * portrait * renderer.getPixelRatio();
  }
  // ---------- exhibition mode: no interface, the model plays itself (cinematic camera, big moments, macro focus) ----------
  const EX = { prev: null, endT: 0, moveT: 0 };
  function setExhibit(on) {
    if (on === !!ST.exhibit) return;
    if (on) {
      EX.prev = { cam: ST.cam, moments: ST.moments, layers: { ...ST.layers } };
      stopTour(); closePanel(); popL.hidden = popV.hidden = popS.hidden = popK.hidden = true;
      if (LK.light === 'day') look.setLight('drift');   // the exhibit drifts through day and night
      ST.exhibit = true; ST.cam = 'cine'; ST.moments = true; FOL.force = true; FOL.pausedUntil = 0;
      document.body.classList.add('exhibit'); EX.moveT = performance.now();
      if (ST.year >= Y1 + 0.5) setYear(1609);
      setPlaying(true); updateExhibit(performance.now(), true);
      try { document.documentElement.requestFullscreen && !document.fullscreenElement && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
    } else {
      ST.exhibit = false; document.body.classList.remove('exhibit');
      if (EX.prev) { ST.cam = EX.prev.cam; ST.moments = EX.prev.moments; } applyLook();
      try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
      dispatchEvent(new Event('resize'));
    }
  }
  function updateExhibit(now, force) {
    const el = $('#exhibit');
    if (force || Math.floor(ST.year) !== EX.y) { EX.y = Math.floor(ST.year); el.querySelector('b').textContent = EX.y; el.querySelector('span').textContent = $('#era').textContent; }
    el.classList.toggle('awake', now - EX.moveT < 2600);
    if (EX.endT && now - EX.endT > 7000) { EX.endT = 0; setYear(1609); FOL.force = true; setPlaying(true); }   // loop back to the start, like a gallery film
  }
  addEventListener('pointermove', () => { if (ST.exhibit) EX.moveT = performance.now(); });
  function renderFrame() { look.render(blurAmount()); }

  // ---------- map buttons: save picture, compass, 2D/3D, zoom ----------
  const DEF_POLAR = controls.maxPolarAngle;
  function setTouch3D() {   // on touch screens, one finger moves the map and two fingers zoom and turn it, like a map app
    if (MOBILE || matchMedia('(pointer: coarse)').matches) { controls.touches.ONE = THREE.TOUCH.PAN; controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE; }
    else { controls.touches.ONE = THREE.TOUCH.ROTATE; controls.touches.TWO = THREE.TOUCH.DOLLY_PAN; }
  }
  setTouch3D();
  if (matchMedia('(pointer: coarse)').matches) { const k = document.querySelector('#tlnote .kbd'); if (k) k.textContent = 'One finger moves the map · two fingers zoom and turn it · tap a marker for its story'; }
  function setFlat(on) {
    ST.flat = on; $('#dimBtn').textContent = on ? '3D' : '2D'; $('#dimBtn').setAttribute('aria-label', on ? 'Switch to 3D' : 'Switch to flat 2D map');
    const off = camera.position.clone().sub(controls.target), d = off.length(), az = Math.atan2(off.x, -off.z) * 180 / Math.PI;
    if (on) {
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN; controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE; controls.touches.ONE = THREE.TOUCH.PAN; controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
      fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: sph(controls.target, d, 89.95, az), t1: controls.target.clone(), done: () => { controls.maxPolarAngle = 0.0001; } };
    } else {
      controls.maxPolarAngle = DEF_POLAR;
      controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE; controls.mouseButtons.RIGHT = THREE.MOUSE.PAN; setTouch3D();
      fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: sph(controls.target, d, 50, az), t1: controls.target.clone() };
    }
  }
  $('#dimBtn').onclick = () => { if (life && life.momentActive()) { life.endMoment(); setFlat(true); } else setFlat(!ST.flat); };
  $('#compass').onclick = () => {
    const off = camera.position.clone().sub(controls.target), d = off.length(), el = Math.asin(Math.min(1, off.y / d)) * 180 / Math.PI;
    fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: sph(controls.target, d, el, 180), t1: controls.target.clone() };
  };
  const zoomBy = f => { const off = camera.position.clone().sub(controls.target); const d = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * f)); FOL.pausedUntil = performance.now() + 9000; fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: controls.target.clone().add(off.setLength(d)), t1: controls.target.clone() }; };
  $('#zin').onclick = () => zoomBy(0.62); $('#zout').onclick = () => zoomBy(1.6);
  const needle = $('#compass svg');
  let lastAz = 999;
  function updateCompass() {
    const off = camera.position.clone().sub(controls.target), az = Math.atan2(off.x, -off.z) * 180 / Math.PI;
    if (Math.abs(az - lastAz) > 0.5) { needle.style.transform = `rotate(${180 - az}deg)`; lastAz = az; }
  }
  async function savePicture() {
    const btn = $('#saveBtn'); btn.disabled = true;
    try {
      renderFrame();
      const src = renderer.domElement, dpr = renderer.getPixelRatio(), out = document.createElement('canvas');
      out.width = src.width; out.height = src.height;
      const g = out.getContext('2d');
      g.fillStyle = look.bg(); g.fillRect(0, 0, out.width, out.height);
      g.drawImage(src, 0, 0);
      g.scale(dpr, dpr); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const el of pinsEl.querySelectorAll('.mlabel')) {   // place and landmark labels
        if (el.style.display === 'none' || !el.offsetParent) continue;
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        if (r.width < 2) continue;
        if (cs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; g.beginPath(); g.roundRect ? g.roundRect(r.left, r.top, r.width, r.height, r.height / 2) : g.rect(r.left, r.top, r.width, r.height); g.fill(); }
        g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = cs.color;
        try { g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch (e) {}
        const t = cs.textTransform === 'uppercase' ? el.textContent.toUpperCase() : el.textContent;
        g.fillText(t, r.left + r.width / 2, r.top + r.height / 2);
      }
      try { g.letterSpacing = '0px'; } catch (e) {}
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      for (const c of callouts) {   // the caption cards and their beams
        if (c.el.style.display === 'none') continue;
        const card = c.el.querySelector('.card'), base = c.el.querySelector('.base'); if (!card || !base) continue;
        const r = card.getBoundingClientRect(), b = base.getBoundingClientRect();
        const grd = g.createLinearGradient(0, b.top, 0, r.bottom); grd.addColorStop(0, 'rgba(255,232,180,.95)'); grd.addColorStop(1, 'rgba(255,232,180,0)');
        g.fillStyle = grd; g.fillRect(b.left + b.width / 2 - 1.5, r.bottom, 3, b.top - r.bottom + b.height / 2);
        g.fillStyle = 'rgba(20,20,22,.8)'; g.beginPath(); g.roundRect ? g.roundRect(r.left, r.top, r.width, r.height, 10) : g.rect(r.left, r.top, r.width, r.height); g.fill();
        const sp = card.querySelector('span'), bb = card.querySelector('b');
        g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '500 12px "Inter Tight", sans-serif'; if (sp) g.fillText(sp.textContent, r.left + 10, r.top + 18);
        g.fillStyle = '#fff'; g.font = '600 13.5px "Inter Tight", sans-serif'; if (bb) g.fillText(bb.textContent.slice(0, 60), r.left + 10, r.top + 36);
      }
      const W0 = out.width / dpr, H0 = out.height / dpr, fy = Math.floor(ST.year);
      const sub = ST.view === 'paper' ? lastMapSrc : `${$('#stEl').textContent} km elevated · ${$('#stSub').textContent} km underground · ${$('#stStn').textContent} stations`;
      const bw = Math.min(W0 - 32, 470), bh = 104, top = H0 - bh - 16;
      g.fillStyle = 'rgba(250,248,243,.9)'; g.beginPath(); g.roundRect ? g.roundRect(16, top, bw, bh, 14) : g.rect(16, top, bw, bh); g.fill();
      g.fillStyle = '#1c1b19'; g.font = '700 50px "Inter Tight", sans-serif'; g.fillText(String(fy), 30, top + 52);
      const yw = g.measureText(String(fy)).width;
      g.font = '600 15px "Inter Tight", sans-serif'; g.fillText('NYC Paper Train', 30 + yw + 14, top + 30);
      g.font = '500 13.5px "Inter Tight", sans-serif'; g.fillStyle = '#4a4740'; g.fillText(String(eraOf(ST.year)).slice(0, 44), 30 + yw + 14, top + 50);
      g.fillText(String(sub || '').slice(0, 72), 30, top + 76);
      g.font = '500 11px "Inter Tight", sans-serif'; g.fillStyle = '#6d695f'; g.fillText('Sources: USGS, NYC Open Data, MTA · after Alexander Chen\u2019s Paper Terrain', 30, top + 94);
      const blob = await new Promise(r => out.toBlob(r, 'image/png'));
      const name = `NYC-Paper-Train-${fy}${ST.view === 'paper' ? '-paper' : ''}.png`;
      const file = new File([blob], name, { type: 'image/png' });
      if (MOBILE && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'NYC Paper Train ' + fy }); } catch (e) {} }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      banner.innerHTML = `<span>Picture saved</span><b>${esc(name)}</b>`; banner.classList.add('on'); bannerT = performance.now();
    } catch (e) { console.error(e); banner.innerHTML = '<span>Couldn’t save the picture</span><b>Your browser blocked it</b>'; banner.classList.add('on'); bannerT = performance.now(); }
    finally { btn.disabled = false; }
  }
  $('#saveBtn').onclick = savePicture;

  const saveYear = () => { try { localStorage.setItem('npt-year', ST.year.toFixed(2)); } catch (e) {} };
  setInterval(saveYear, 4000); addEventListener('pagehide', saveYear); document.addEventListener('visibilitychange', () => { if (document.hidden) saveYear(); });
  // ---------- map viewer: open any survey map flat and full-screen ----------
  const MV = { el: $('#mapview'), era: null, s: 1, tx: 0, ty: 0, cw: 1, ch: 1, ptrs: new Map(), tiles: new Map() };
  const mvStage = $('#mvStage'), mvBox = $('#mvBox'), mvImg = $('#mvImg');
  const mvFull = e => MOBILE ? e.files.half : e.files.full;
  function mvLayout(keep) {
    const r = mvStage.getBoundingClientRect(), [iw, ih] = (MM && MM.size) || [4096, 3992];
    const cw = Math.min(r.width, r.height * iw / ih), ch = cw * ih / iw;
    if (!keep) { MV.s = 1; MV.tx = (r.width - cw) / 2; MV.ty = (r.height - ch) / 2; }
    MV.cw = cw; MV.ch = ch; mvBox.style.width = cw + 'px'; mvBox.style.height = ch + 'px'; mvApply();
  }
  function mvApply() {
    const r = mvStage.getBoundingClientRect();
    MV.s = Math.min(14, Math.max(1, MV.s));
    const w = MV.cw * MV.s, h = MV.ch * MV.s;   // keep the map on screen
    MV.tx = w <= r.width ? (r.width - w) / 2 : Math.min(0, Math.max(r.width - w, MV.tx));
    MV.ty = h <= r.height ? (r.height - h) / 2 : Math.min(0, Math.max(r.height - h, MV.ty));
    mvBox.style.transform = `translate(${MV.tx}px,${MV.ty}px) scale(${MV.s})`;
    mvTiles();
  }
  function mvTiles() {   // sharp tiles for the part you're looking at, once zoomed in
    const G = MM && MM.grid, list = G && MV.era && G.tiles[MV.era.id];
    if (!list || MV.s < 1.8) { for (const t of MV.tiles.values()) t.style.display = 'none'; return; }
    const r = mvStage.getBoundingClientRect(), n = G.n;
    const u0 = -MV.tx / (MV.cw * MV.s), u1 = (r.width - MV.tx) / (MV.cw * MV.s), v0 = -MV.ty / (MV.ch * MV.s), v1 = (r.height - MV.ty) / (MV.ch * MV.s);
    for (const [k, t] of MV.tiles) if (!k.startsWith(MV.era.id + ':')) { t.remove(); MV.tiles.delete(k); }
    for (const key of list) {
      const [i, j] = key.split('_').map(Number), vis = (i + 1) / n > u0 && i / n < u1 && (j + 1) / n > v0 && j / n < v1;
      const k = MV.era.id + ':' + key; let t = MV.tiles.get(k);
      if (!vis) { if (t) t.style.display = 'none'; continue; }
      if (!t) { t = document.createElement('img'); t.className = 'mvt'; t.alt = ''; t.decoding = 'async'; Object.assign(t.style, { left: i * 100 / n + '%', top: j * 100 / n + '%', width: 100 / n + 0.15 + '%', height: 100 / n + 0.15 + '%' }); t.src = `data/maps/${MV.era.id}_g${key}.webp?v=${G.built || ''}`; mvBox.appendChild(t); MV.tiles.set(k, t); }
      t.style.display = '';
    }
  }
  function mvRender() {
    const e = MV.era;
    $('#mvTitle').textContent = e.label;
    const yrs = e.years ? (e.years[0] === e.years[1] ? e.years[0] : `${e.years[0]}–${e.years[1]}`) : 'current';
    const names = e.names || [];
    $('#mvMeta').innerHTML = `Surveyed ${esc(String(yrs))} · scale 1:${e.scale.toLocaleString()} · ${names.length ? names.length + ' map sheets' : 'one seamless modern map'} · USGS, public domain` +
      (names.length ? ` <details><summary>Which sheets?</summary>${names.map(esc).join(', ')}</details>` : '');
    $('#mvEras').innerHTML = ERAS_M.map(x => `<button data-mv="${x.id}" aria-pressed="${x.id === e.id}">${x.id === 'ustopo' ? 'Today' : x.date}</button>`).join('');
    $('#mvSave').href = `data/maps/${e.files.full}`; $('#mvSave').download = `NYC-USGS-${e.id === 'ustopo' ? 'today' : e.date}.webp`;
    mvImg.src = `data/maps/${mvFull(e)}?v=${MM.built || ''}`;
    mvTiles();
  }
  function openMapView(id) {
    const e = ERAS_M.find(x => x.id === id) || ERAS_M[ERAS_M.length - 1]; if (!e) return;
    const fresh = MV.el.hidden; MV.era = e; MV.el.hidden = false; setPlaying(false);
    mvRender(); requestAnimationFrame(() => mvLayout(!fresh));
  }
  const closeMapView = () => { MV.el.hidden = true; };
  $('#mvClose').onclick = closeMapView;
  $('#mvEras').addEventListener('click', ev => { const b = ev.target.closest('[data-mv]'); if (b) openMapView(b.dataset.mv); });   // keeps your zoom, so you can compare eras
  $('#mvGo').onclick = () => { const e = MV.era; closeMapView(); if (ST.view !== 'paper') setView('paper'); setYear(e.id === 'ustopo' ? 2026.5 : e.from + 2.5); };
  const mvZoomAt = (f, x, y) => { const s0 = MV.s; MV.s = Math.min(14, Math.max(1, MV.s * f)); const k = MV.s / s0; MV.tx = x - (x - MV.tx) * k; MV.ty = y - (y - MV.ty) * k; mvApply(); };
  const mvCenter = () => { const r = mvStage.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };
  $('#mvIn').onclick = () => mvZoomAt(1.8, ...mvCenter()); $('#mvOut').onclick = () => mvZoomAt(1 / 1.8, ...mvCenter());
  mvStage.addEventListener('wheel', ev => { ev.preventDefault(); const r = mvStage.getBoundingClientRect(); mvZoomAt(Math.exp(-ev.deltaY * 0.0022), ev.clientX - r.left, ev.clientY - r.top); }, { passive: false });
  mvStage.addEventListener('dblclick', ev => { const r = mvStage.getBoundingClientRect(); mvZoomAt(2, ev.clientX - r.left, ev.clientY - r.top); });
  let mvPinch = null;
  mvStage.addEventListener('pointerdown', ev => { mvStage.setPointerCapture(ev.pointerId); MV.ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]); mvPinch = null; });
  mvStage.addEventListener('pointermove', ev => {
    const p = MV.ptrs.get(ev.pointerId); if (!p) return;
    const r = mvStage.getBoundingClientRect();
    if (MV.ptrs.size === 1) { MV.tx += ev.clientX - p[0]; MV.ty += ev.clientY - p[1]; MV.ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]); mvApply(); return; }
    MV.ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
    const [a, b] = [...MV.ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2 - r.left, my = (a[1] + b[1]) / 2 - r.top;
    if (mvPinch) { MV.tx += mx - mvPinch.mx; MV.ty += my - mvPinch.my; mvZoomAt(d / mvPinch.d, mx, my); }
    mvPinch = { d, mx, my };
  });
  const mvUp = ev => { MV.ptrs.delete(ev.pointerId); mvPinch = null; };
  mvStage.addEventListener('pointerup', mvUp); mvStage.addEventListener('pointercancel', mvUp);
  addEventListener('resize', () => { if (!MV.el.hidden) mvLayout(true); });
  addEventListener('keydown', ev => { if (!MV.el.hidden && ev.key === 'Escape') { ev.stopImmediatePropagation(); closeMapView(); } }, true);
  $('#mapsrc').addEventListener('click', () => { if (scanInfo.era) openMapView(scanInfo.era.id); else if (ERAS_M.length) openMapView(ERAS_M[0].id); });

  {   // headlights and tail lights for the avenues (from the automobile years) and the expressways as they open
    const lines = [];
    for (const h of HW) for (const ln of h.lines) if (ln.length > 1) lines.push({ pts: ln, o: Math.max(1915, h.o), c: h.c, w: h.kind === 'motorway' ? 1 : 0.8 });
    for (const g of WD.gridlines) if (g.major) { let run = null; for (const q of g.segs) { if (run && Math.hypot(run[run.length - 1][0] - q[0], run[run.length - 1][1] - q[1]) < 0.03) run.push([q[2], q[3]]); else { if (run) lines.push({ pts: run, o: Math.max(1910, g.built), c: 9999, w: 0.72 }); run = [[q[0], q[1]], [q[2], q[3]]]; } } if (run) lines.push({ pts: run, o: Math.max(1910, g.built), c: 9999, w: 0.72 }); }
    if (BW_KM.length) lines.push({ pts: BW_KM, o: 1908, c: 9999, w: 0.8 });
    try { look.setStreets(WD.gridlines, (x, y) => gy(x, y)); look.setTraffic(lines, (x, y) => gy(x, y)); } catch (e) { console.warn('traffic', e); }
  }
  const spotB = { id: null }; const spotBoro = (id, k = 1) => { if (ST.boro) return; if (id == null) { if (spotB.id) { spotB.id = null; paintBoro(); } return; } if (spotB.id !== id) { spotB.id = id; ST.boro = id; paintBoro(); ST.boro = null; } look.U.uBoroOn.value = k; };
  let skyF = null; const skyYear = y => { ST.skyYear = y; ribbonU.uYear.value = y ?? ST.year; const f = y == null ? null : Math.floor(y * 2); if (f !== skyF) { skyF = f; updateLandmarks(true); } };   // a scene can show the skyline of another year
  life = initLife({ storyOff, storyYear: y => setYear(y, true), hush: h => { try { music.hold(h || !ST.playing); } catch (e) { } }, setExag, exFor, skyYear, momentIn, spotBoro, boroAt, HW, BJ, beat: (bpm, s, kind = 'beat') => { try { return ST.sfx ? music[kind](bpm, s) : null; } catch (e) { return null; } }, look, fanfare: () => { try { return ST.sfx ? music.fanfare() : 0; } catch (e) { return 0; } }, scene, camera, controls, ST, gy, HG: (x, y) => HG(x, y), ll, dy, SEGS, CR, LMS, lmById, WD, FERRIES, MOMENTS: typeof MOMENTS !== 'undefined' ? MOMENTS : [],
    MOBILE, b64: !!(BM && BM.b64), ver: '19', HWJ, DIORAMAS: typeof DIORAMAS !== 'undefined' ? DIORAMAS : [],
    setBuildingMask: m => {
      const key = m ? m.cx.toFixed(3) + ',' + m.cy.toFixed(3) : '';
      if (key !== DMASK.key) { DMASK.key = key; DMASK.m = m; updateLandmarks(true); }   // landmarks under a diorama step aside whole
      if (!m) { bldU.uMaskH.value.z = 0; return; } bldU.uMask.value.set(m.cx, m.cy, Math.cos(m.rot), Math.sin(m.rot)); bldU.uMaskH.value.set(m.hx, m.hy, 1); }, pinsEl, ribbonU, LIFT, bScale, opAt, segColor, builtAt, attachLandmark, setLandmarkK, refreshLandmarks: () => updateLandmarks(true),
    bridgesChanged: () => updateCrossings(), setWallVisible: v => { wallMesh.visible = v && ST.year >= 1653 && ST.year < 1699; }, cancelFly: () => { fly = null; FOL.move = null; }, setFlat, fmtYear, savePlay, inTour, stopNo, momentMore, momentHasMore, momentEnded });
  if (ST.boro) { setBoro(ST.boro, false); if (ST.year < BOROUGHS[ST.boro].from) setYear(BOROUGHS[ST.boro].from); const v = boroView(ST.boro), [bx, by] = v.xy || ll(...v.ll), tb = new THREE.Vector3(bx, 0, -by); camera.position.copy(sph(tb, v.dist, v.elev, v.azim)); controls.target.copy(tb); controls.update(); }
  setDock(dock, false);
  updateSpot(); if (tab === 'story') renderPanel();
  applyLook(true);
  $('#spotChips').addEventListener('click', ev => { if (ev.target.closest('[data-off]')) { ST.moments = true; updateSpot(); return; } const tb = ev.target.closest('[data-tour]'); if (tb) { ST.short = tb.dataset.tour === 'short'; SHORT_DONE = false; savePlay(); updateSpot(); return; } const b = ev.target.closest('[data-id]'); if (b) openStory({ kind: 'spotlight', id: b.dataset.id }); });
  let last = performance.now(), lastExT = 0;
  // keep the motion smooth: when frames run slow, first lower the drawing resolution, then drop the costlier effects
  // (building shadows, contact shading, clouds); when there is room again, bring the resolution back
  const PR = { max: Math.min(devicePixelRatio, MOBILE ? 1.5 : 2), min: MOBILE ? 0.85 : 0.9, acc: 0, n: 0, slow: 0 };
  PR.cur = PR.max;
  function adaptResolution(ms) {
    if (document.hidden || ms > 250 || LK.q === 'high' || navigator.webdriver) return;
    PR.acc += ms; PR.n++;
    if (PR.acc < 2500) return;
    const avg = PR.acc / PR.n; PR.acc = PR.n = 0;
    const next = avg > 30 ? Math.max(PR.min, PR.cur - 0.2) : avg < 18.5 ? Math.min(PR.max, PR.cur + 0.1) : PR.cur;
    if (avg > 34 && PR.cur <= PR.min + 0.01 && life && life.momentActive()) ST.thin = Math.max(0.35, ST.thin - 0.25);   // still slow in a busy scene: draw fewer people and less smoke
    if (avg > 34 && PR.cur <= PR.min + 0.01) { if (++PR.slow >= 2 && LK.q === 'auto') look.setQuality('fast'); } else PR.slow = 0;
    if (Math.abs(next - PR.cur) > 0.01) { PR.cur = next; renderer.setPixelRatio(next); renderer.setSize(innerWidth, innerHeight); }
  }
  // a frame-rate meter for testing (add ?fps to the address, or tick it in Layers): frames per second, the slowest
  // frame in the last half second, the drawing resolution, and how many draw calls each frame takes
  const FPS = { on: false, el: null, n: 0, t0: 0, worst: 0 };
  function showFps(on) {
    FPS.on = on;
    if (on && !FPS.el) { FPS.el = document.createElement('div'); FPS.el.id = 'fpsMeter'; FPS.el.textContent = '… fps'; document.body.appendChild(FPS.el); }
    if (FPS.el) FPS.el.hidden = !on;
  }
  if (new URLSearchParams(location.search).has('fps')) showFps(true);
  function frame(now) {
    if (FPS.on) {
      FPS.n++; FPS.worst = Math.max(FPS.worst, now - last);
      if (now - FPS.t0 > 500) { const fps = FPS.n * 1000 / (now - FPS.t0); FPS.el.textContent = `${fps.toFixed(0)} fps · slowest ${FPS.worst.toFixed(0)} ms · ${renderer.getPixelRatio().toFixed(2)}× · ${renderer.info.render.calls} draws`; FPS.n = 0; FPS.t0 = now; FPS.worst = 0; }
    }
    adaptResolution(now - last);
    const dt = Math.min(ST.dtMax || 0.1, (now - last) / 1000); last = now;
    if (ST.playing && !(life && life.momentActive())) {
      const brisk = ST.short && ST.moments && !ST.chapterEnd;
      let ny = ST.year + dt * (brisk ? shortRate(ST.year) : paceRate(ST.year)) * ST.speed; if (ny >= Y1 + 0.95) { ny = Y1 + 0.95; setPlaying(false); if (brisk) { SHORT_DONE = true; updateSpot(); } if (ST.exhibit) EX.endT = now; }
      if (ST.chapterEnd && ny >= ST.chapterEnd) { ny = ST.chapterEnd; ST.chapterEnd = null; setPlaying(false); banner.innerHTML = '<span>End of the chapter</span><b>Press play to keep going</b>'; banner.classList.add('on'); bannerT = performance.now(); }
      const mo = life && ST.moments && tourI < 0 ? life.nextMoment(ST.year, ny) : null;
      if (mo) { setYear(mo.t, true); life.startMoment(mo); } else setYear(ny, true);
    }
    if (tourAnim) { tourAnim.t = Math.min(1, tourAnim.t + dt / 2.2); const e = tourAnim.t < .5 ? 2 * tourAnim.t ** 2 : 1 - (-2 * tourAnim.t + 2) ** 2 / 2; setYear(tourAnim.from + (tourAnim.to - tourAnim.from) * e, true); if (tourAnim.t >= 1) tourAnim = null; }
    if (tourI >= 0 && tourAuto && !tourAnim) { tourTimer += dt; if (tourTimer > 11) tourGo(tourI + 1); }
    if (fly) { fly.t = Math.min(1, fly.t + dt / 1.4); const e = 1 - Math.pow(1 - fly.t, 3); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.t >= 1) { const done = fly.done; fly = null; if (done) done(); } }
    followCamera(now, dt);
    if (life) life.update(now, dt);
    controls.update(); if (ST.boro) keepInBoro();
    const dist = camera.position.distanceTo(controls.target);
    const w = Math.max(0.03, Math.min(0.34, dist * 0.0046)) * ST.widthMul;
    if (ST.autoExag && !ST.holdExag && now - lastExT > 300) setExag(exFor(dist)); ribbonU.uWidth.value = w;
    if (Math.abs(w - lastStW) / w > 0.04) stationDirty = true;
    if (stationDirty) updateStations();
    updateScans(); updateBuildings(now); updateLandmarks(); updateMapSrc();
    expireCallouts(now);
    const fy = Math.floor(ST.year);
    if ((mapDirty || fy !== lastMapY) && now - lastMapT > (ST.playing || tourAnim ? 180 : 0)) { drawMap(ST.year); lastMapY = fy; lastMapT = now; mapDirty = false; }
    if (bannerT && now - bannerT > 3200) { banner.classList.remove('on'); bannerT = 0; }
    doHover(); placePins();
    look.update(now, dt);
    { const live = dist < 7 || (life && life.momentActive()); FS.n++;   // redraw shadows when the frame, the light or the year changes, and every other frame close up where things move
      if (fitShadow(controls.target, dist) || look.L.moved || (live && FS.n % (ST.thin < 1 ? 5 : 2) === 0) || Math.abs(ST.year - FS.y) > 0.03 || now - FS.t > 380) { renderer.shadowMap.needsUpdate = true; FS.t = now; FS.y = ST.year; } }
    if (ST.exhibit) updateExhibit(now);
    renderFrame(); updateCompass();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  $('#exBtn').onclick = () => setExhibit(true);
  // music: In the Hall of the Mountain King, synthesised in the browser (M)
  const musicBtn = $('#musicBtn');
  const toggleMusic = () => { let on = false; try { if (!music.on) music.hold(false); on = music.toggle(); } catch (e) { console.warn('music', e); } if (musicBtn) { musicBtn.classList.toggle('on', on); musicBtn.setAttribute('aria-pressed', on); } const mc = document.getElementById('musicChk'); if (mc) mc.checked = on; };
  if (musicBtn) musicBtn.onclick = toggleMusic;
  $('#exhibit .exit').onclick = () => setExhibit(false);
  { const st = luckyParse(new URLSearchParams(location.search).get('story'), stopById); if (st) setTimeout(() => tellStory(st), 1400); }   // a shared story
  window.__npt = { tellStory, LS, cam: camera, ctl: controls, look, LK, applyLook,  HG: (x, y) => HG(x, y), setExhibit, life: () => life, playChapter, watchMoment, openMapView, simCam: (secs, dt = 1 / 30) => { const out = []; let now = performance.now(); ST.playing = true; if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; } FOL.shot = null; FOL.move = null; FOL.holdUntil = 0; for (let t = 0; t < secs; t += dt) { now += dt * 1000; setYear(ST.year + dt * paceRate(ST.year) * ST.speed, true); followCamera(now, dt); out.push([t, ST.year, camera.position.distanceTo(controls.target), controls.target.x, -controls.target.z]); } ST.playing = false; return out; }, camState: () => [camera.position.distanceTo(controls.target), controls.target.x, -controls.target.z], paceRate, ACTS, followState: () => FOL, savePicture, setFlat, callouts: () => callouts.map(c => ({ key: c.key, x: c.x, y: c.y, yr: c.yr, disp: c.el.style.display })), setView, BLD, LMS, scanInfo: () => scanInfo, openLm, setYear, flyTo, ST, startTour, renderPanel, setTab, highlight, SEGS, FAMS, openStn, openFam, openCo, openStory, CR };
}
}
