// More of the little scenes that play at big moments: how the boroughs got their names, the East River bridges,
// Brooklyn's first el, and the Bronx. Each one gets the moment `m` and the model scale `vs`, sets itself up, and
// returns a function of the seconds since it began. life.js clears everything away afterwards.
export function moreScenes(H) {
  const { THREE, C, scene, VIG, vlabel, vmesh, crowd, setInst, flush, ground, ll, rng, clamp01, smooth, SEGS, trackY, makePath, BR, bs, look, walkers, CLOTHES, HG, card, base, mobile } = H;
  const ST = C.ST, UP = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), COL = new THREE.Color();
  const boxG = new THREE.BoxGeometry(1, 1, 1), boxB = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m); VIG.objs.push(m); return m; };
  const put = (m, i, x, h, y, yaw, sx, sy, sz, col) => { M4.compose(V.set(x, h, -y), Q.setFromAxisAngle(UP, yaw), S3.set(sx, sy, sz)); m.setMatrixAt(i, M4); if (col != null) { COL.set(col); m.setColorAt(i, COL); } };
  const done = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  const glow = (color, op = 0.8) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // plain boxes with rows of windows: su and sv are the window spacing across and up, in map kilometres
  const winMat = (su, sv, lit = 0) => { const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vWp,vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n vWp=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vWn=normal;\n#endif');
    sh.fragmentShader = 'varying vec3 vWp,vWn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n if(abs(vWn.y)<.5){ float u=(abs(vWn.x)>.5?vWp.z:vWp.x)/${su.toFixed(5)}, v=vWp.y/${sv.toFixed(5)}; vec2 q=vec2(fract(u+.5)-.5,fract(v)-.52); float aa=1.-smoothstep(.25,.7,max(fwidth(u),fwidth(v))); float w=step(abs(q.x),.21)*step(abs(q.y),.29); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.06,.075),mix(.3,w*.82,aa)); }`); }; m.customProgramCacheKey = () => 'win' + su + sv; return m; };
  const flatRing = (() => { const g = new THREE.RingGeometry(0.9, 1, 72); g.rotateX(-Math.PI / 2); return g; })();
  let softTex = null; const soft = () => { if (!softTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); softTex = new THREE.CanvasTexture(c); } return softTex; };
  // soft clouds in map kilometres: smoke, steam
  function clouds(N, size, additive) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3).fill(-99), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: soft(), size, vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); VIG.objs.push(m);
    const P = Array.from({ length: N }, () => null); let next = 0;
    return { emit(x, h, y, vx, vh, vy, L, c, t) { P[next] = [x, h, y, vx, vh, vy, L, c, t]; next = (next + 1) % N; },
      step(t) { const a = g.attributes.position, b = g.attributes.color; P.forEach((p, i) => { if (!p) return; const q = t - p[8], k = q / p[6]; if (k < 0 || k > 1) { a.setXYZ(i, 0, -99, 0); return; } a.setXYZ(i, p[0] + p[3] * q, p[1] + p[4] * q * (1 - 0.3 * k), -(p[2] + p[5] * q)); b.setXYZW(i, p[7][0], p[7][1], p[7][2], p[7][3] * Math.min(1, k * 6) * (1 - k)); }); a.needsUpdate = b.needsUpdate = true; } };
  }
  // a column of light standing on the map
  const beamG = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([1, 1, 1, 1 - g.attributes.position.getY(i)], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; })();
  function beam(x, y, r, h, color) { const m = vmesh(beamG, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.set(x, ground(x, y), -y); m.userData.s = [r, h]; m.renderOrder = 5; m.frustumCulled = false; return m; }
  const beamSet = (m, k, op) => { m.visible = k > 0.002; m.scale.set(m.userData.s[0], Math.max(1e-4, m.userData.s[1] * k), m.userData.s[0]); m.material.opacity = op; };
  // a flat ribbon draped over the ground along a list of points
  function drapeLine(pts, w, lift, mat) {
    const n = pts.length, pos = new Float32Array(n * 6), idx = [];
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; for (const s of [0, 1]) { const x = p[0] - dy * w * (s ? 1 : -1), y = p[1] + dx * w * (s ? 1 : -1); pos.set([x, ground(x, y) + lift, -y], (i * 2 + s) * 3); } if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); const m = vmesh(g, mat); m.frustumCulled = false; m.userData.n = n; return m;
  }
  // the two ends of a crossing: what it connects, with light running between them
  function ends(A, B, liftAt) {
    const E = [A, B].map(([x, y, name]) => { const r = vmesh(flatRing, glow(0xffc861)), l = vlabel(name, 'end'); r.position.set(x, ground(x, y) + 0.03, -y); r.frustumCulled = false; r.renderOrder = 5; l.x = x; l.y = y; l.h = ground(x, y) + 0.06; return { r, l }; });
    const N = 26, dots = inst(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), N), D = Math.hypot(B[0] - A[0], B[1] - A[1]);
    return (t, on = 1) => {
      E.forEach((e, i) => { const q = t - 0.6 - i * 1.6, k = clamp01(q / 0.6), pu = (q * 0.8) % 1; e.l.show = q > 0 && on > 0; e.r.visible = q > 0 && on > 0; e.r.scale.setScalar(D * (0.05 + 0.1 * pu) * k + 1e-4); e.r.material.opacity = 0.9 * (1 - pu); });
      const n = on > 0 ? Math.floor(N * clamp01((t - 1) / 1.6)) : 0;
      for (let i = 0; i < n; i++) { const u = ((i / N) + t * 0.12) % 1, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u; put(dots, i, x, Math.max(ground(x, y), liftAt ? liftAt(u) : 0) + 0.012, y, 0, D * 0.0055, D * 0.0055, D * 0.0055); }
      done(dots, n);
    };
  }
  const HOODS = [[2, 'Hunts Point & Longwood', -73.8890, 40.8160, [99493, 34399, 39443, 46824, 52246]], [3, 'Morrisania', -73.9010, 40.8300, [150636, 53635, 57162, 68574, 79762]], [6, 'East Tremont', -73.8860, 40.8430, [114137, 65016, 68061, 75688, 83268]], [1, 'Mott Haven & Melrose', -73.9180, 40.8130, [138557, 78441, 77214, 82159, 91497]]];
  const popAt = (P, y) => { const k = Math.max(0, Math.min(3.999, (y - 1970) / 10)), i = Math.floor(k); return Math.round(P[i] + (P[i + 1] - P[i]) * (k - i)); };

  return {
    // a borough steps forward while the rest of the city turns to plain paper, and its name changes from the oldest spelling to today's
    async bname(m) {
      const rings = C.WD.land[m.land].map(p => p[0]).filter(r => { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(a / 2) > 2; });
      const lines = rings.map(r => { const P = makePath(r), n = Math.min(1400, Math.ceil(P.len / 0.05)), pts = []; for (let i = 0; i <= n; i++) { const a = P.at(P.len * i / n); pts.push([a.x, a.y]); } return drapeLine(pts, m.dist * 0.0032, 0.05, glow(0xffc04d, 0.95)); });
      const lab = vlabel(m.names[0], 'bname'), [x, y] = ll(...m.at), N = m.names.length, step = (m.hold - 4.2) / N; lab.x = x; lab.y = y; lab.h = ground(x, y) + 0.4; let last = -1;
      return t => {
        C.spotBoro(m.boro[0], smooth(0.2, 2, t) * (1 - smooth(m.hold - 1.2, m.hold, t)));
        const k = smooth(0.4, 4.2, t); for (const L of lines) { L.geometry.setDrawRange(0, Math.floor((L.userData.n - 1) * k) * 6); L.material.opacity = 0.72 + 0.23 * Math.sin(t * 2.4); }
        const i = Math.min(N - 1, Math.floor((t - 1.8) / step)); lab.show = t > 1.8;
        if (i >= 0 && i !== last) { last = i; lab.el.textContent = m.names[i]; lab.el.classList.toggle('fin', i === N - 1); lab.el.classList.remove('in'); void lab.el.offsetWidth; lab.el.classList.add('in'); }
      };
    },
    // a big East River bridge on its opening day: what it connects, people and trolleys crossing, fireworks if there were any
    async span(m, vs) {
      const br = BR.find(b => b.name === m.bridge), c = C.CR.find(q => q.name === m.bridge), E = CROSSENDS[m.bridge], P0 = c.pts[0], P1 = c.pts[c.pts.length - 1];
      const near = m.endsAt ? m.endsAt.map(q => ll(...q)) : [P0, P1], dk = br ? br.deckM * bs() : 0.05, run = ends([...near[0], E[0]], [...near[1], E[1]], u => dk * Math.min(1, Math.min(u, 1 - u) * 5));
      const fire = m.show ? await base.fireworks({ ...m, bridge: m.bridge }, vs) : null, ppl = m.show || !br ? null : await crowd('person', 40), cars = br ? await crowd('streetcar', 4) : null;
      return t => {
        run(t); if (fire) fire(t);
        if (ppl) walkers(ppl, Array.from({ length: 40 }, (_, i) => { const u = (((i / 40) + t * 0.007 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 - 0.5; return [br.cx + br.ux * u * br.half * 1.7 + br.uy * (i % 3 - 1) * 0.005, br.cy + br.uy * u * br.half * 1.7 - br.ux * (i % 3 - 1) * 0.005]; }), t, vs * 0.8, { colors: CLOTHES, h: dk, r: 0.0005 });
        if (cars) { for (let i = 0; i < 4; i++) { const dir = i % 2 ? 1 : -1, u = ((i / 4 + t * 0.03) % 1) * 1.7 - 0.85, x = br.cx + br.ux * u * dir * br.half + br.uy * 0.006 * dir, y = br.cy + br.uy * u * dir * br.half - br.ux * 0.006 * dir; setInst(cars, i, x, dk, y, Math.atan2(br.uy, br.ux) + (dir > 0 ? 0 : Math.PI), 0.001 * vs * 0.55, null, ['#7a2f24', '#2f5a4a'][i % 2]); } cars.count = 4; flush(cars); }
      };
    },
    // May 13, 1885: a steam train on Brooklyn's first elevated line, from the bridge out to Broadway
    async bkel(m, vs) {
      const segs = ['lx-1', 'lx-2'].map(id => SEGS.find(s => s.id === id)).filter(Boolean), all = []; let up = null;
      for (const s of segs) { let L = []; for (let d = 0; d <= s.path.len; d += 0.02) { const a = s.path.at(d); L.push([a.x, a.y, trackY(s, a.x, a.y, a.i)]); } if (up && Math.hypot(L[0][0] - up[0], L[0][1] - up[1]) > Math.hypot(L[L.length - 1][0] - up[0], L[L.length - 1][1] - up[1])) L.reverse(); if (!up) { const [bx, by] = ll(-73.9870, 40.7012); if (Math.hypot(L[0][0] - bx, L[0][1] - by) > Math.hypot(L[L.length - 1][0] - bx, L[L.length - 1][1] - by)) L.reverse(); } all.push(...L); up = L[L.length - 1]; }
      const P = makePath(all.map(q => [q[0], q[1]])), K = 0.0042, UPH = 0.036;   // everything about four times life size, so it reads from above
      const HT = all.map(q => ground(q[0], q[1])); for (let n = 0; n < 5; n++) for (let i = 1; i < HT.length - 1; i++) HT[i] = (HT[i - 1] + HT[i] * 2 + HT[i + 1]) / 4;
      const hAt = d => { const q = Math.max(0, Math.min(HT.length - 1.001, d / P.len * (HT.length - 1))), i = Math.floor(q); return HT[i] + (HT[i + 1] - HT[i]) * (q - i) + UPH; };
      const N = Math.floor(P.len / 0.028), via = inst(boxG, new THREE.MeshStandardMaterial({ color: 0x4a433c, roughness: 0.85 }), N * 5 + 8), w = 0.013; via.castShadow = true; let n = 0;
      for (let i = 0; i < N; i++) { const d = P.len * (i + 0.5) / N, a = P.at(d), h = hAt(d), nx = -Math.sin(a.h), ny = Math.cos(a.h), g = ground(a.x, a.y), L = P.len / N * 1.06; for (const s of [-1, 1]) { put(via, n++, a.x + nx * w * 0.42 * s, h - 0.0022, a.y + ny * w * 0.42 * s, a.h, L, 0.0034, 0.0012); put(via, n++, a.x + nx * w * 0.42 * s, (g + h) / 2, a.y + ny * w * 0.42 * s, a.h, 0.0017, Math.max(1e-4, h - g), 0.0017); } put(via, n++, a.x, h - 0.0008, a.y, a.h, L, 0.0006, w); } done(via, n);
      const loco = await crowd('loco_dummy', 1), cars = await crowd('car_el', 3), ppl = await crowd('person', 40), st = clouds(110, 0.05), r = rng(1885);
      const HN = Math.floor(P.len / 0.042) * 2, rows = inst(boxB, winMat(0.0094, 0.0098), HN), RC = ['#a65f45', '#8f4f3a', '#b98560', '#c9a37c', '#93604a', '#7d5443']; rows.castShadow = true; let hn = 0;   // rows of houses along the way: made up, but the right kind
      for (let i = 0; i < HN / 2; i++) for (const s of [-1, 1]) { if (r() < 0.12) continue; const a = P.at((i + 0.5) * 0.042), o = 0.036 + r() * 0.003, x = a.x - Math.sin(a.h) * o * s, y = a.y + Math.cos(a.h) * o * s; put(rows, hn++, x, ground(x, y), y, a.h, 0.0375, 0.022 + r() * 0.016, 0.026, RC[Math.floor(r() * 6)]); } done(rows, hn);
      const spots = Array.from({ length: 40 }, () => { const d = P.len * (0.02 + r() * 0.9), a = P.at(d), o = (r() > 0.5 ? 1 : -1) * 0.017; return [a.x - Math.sin(a.h) * o, a.y + Math.cos(a.h) * o]; });
      const A = P.at(0), B = P.at(P.len), la = vlabel('York & Washington Streets, by the bridge', 'end'), lb = vlabel('Gates Avenue & Broadway', 'end'); la.x = A.x; la.y = A.y; la.h = hAt(0) + 0.03; lb.x = B.x; lb.y = B.y; lb.h = hAt(P.len) + 0.03;
      const pos = t => P.len * (0.05 + 0.88 * clamp01((t - 1) / (m.hold - 2))); let lastE = 0;
      const at = d => { d = Math.max(0, Math.min(P.len, d)); const a = P.at(d); return [a.x, a.y, hAt(d), a.h]; };
      VIG.ride = { t0: 6.5, t1: m.hold - 6.5, near: 0.01, get: t => { const d = pos(t), b = at(d - 0.31), f = at(d + 0.12); return { p: new THREE.Vector3(b[0], b[2] + 0.062, -b[1]), q: new THREE.Vector3(f[0], f[2] + 0.004, -f[1]) }; } };
      return t => {
        const d = pos(t), e = at(d); setInst(loco, 0, e[0], e[2], e[1], e[3], K, null, '#2f3b2c'); loco.count = 1; flush(loco);
        for (let i = 0; i < 3; i++) { const q = at(d - (0.0118 + i * 0.0146) * K * 1000); setInst(cars, i, q[0], q[2], q[1], q[3], K, null, '#7a3a2c'); } cars.count = 3; flush(cars);
        if (t - lastE > 0.09 || t < lastE) { lastE = t; st.emit(e[0], e[2] + 0.021, e[1], 0.004, 0.035, 0.006, 2.4, [0.95, 0.95, 0.94, 0.6], t); } st.step(t);
        walkers(ppl, spots, t, 4, { colors: CLOTHES, r: 0.004 }); la.show = t > 1 && t < 7 || t > m.hold - 4.5; lb.show = t > 2.2 && t < 7 || t > m.hold - 4.5;
      };
    },
    // opening day at the House That Ruth Built
    async ballgame(m, vs) {
      const l = C.lmById.yankee1, b = bs(), a = l.rot * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), g0 = ground(l.x, l.y), W = (x, z) => [l.x + (x * cs - z * sn) / 1000, l.y + (x * sn + z * cs) / 1000];
      const s = 215, poly = [[0, 0], [s, 0], [s, s * 0.55], [s * 0.55, s], [0, s]].map(([x, z]) => [x - s / 2, z - s / 2]), cx = poly.reduce((q, p) => q + p[0], 0) / 5, cz = poly.reduce((q, p) => q + p[1], 0) / 5, r = rng(1923);
      const N = mobile ? 420 : 1100, fans = inst(boxB, new THREE.MeshLambertMaterial({ color: 0xffffff }), N), F = []; const FC = ['#2f3a4c', '#d9cdb6', '#6b4a35', '#8a8578', '#3d3d42', '#b8a27c', '#c9c2b2', '#7a2f2a'];
      for (let i = 0; i < N; i++) { const e = Math.floor(r() * 5), u = r(), p = poly[e], q = poly[(e + 1) % 5], k = 0.70 + r() * 0.27, x = cx + (p[0] + (q[0] - p[0]) * u - cx) * k, z = cz + (p[1] + (q[1] - p[1]) * u - cz) * k; F.push([...W(x, z), 36 * b, r() * 6.28, FC[Math.floor(r() * 8)], e]); }
      const line = SEGS.filter(q => /Jerome|Woodlawn/.test(q.line) && q.o < 1924).sort((p, q) => Math.min(...p.pts.map(v => Math.hypot(v[0] - l.x, v[1] - l.y))) - Math.min(...q.pts.map(v => Math.hypot(v[0] - l.x, v[1] - l.y))))[0], tr = await crowd('car_el', 5), ppl = await crowd('person', 60), play = await crowd('person', 12);
      const hb = vmesh(new THREE.SphereGeometry(0.0035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })), trail = clouds(60, 0.02, true), home = [-72, -72], out = [104, 30];
      const D = [[-72, -72], [-55, -60], [-45, -72], [-72, -45], [-45, -45], [-54, -40], [-20, -55], [-58, -14], [10, 0], [40, -40], [-40, 40], [-60, -66]];
      const lab = vlabel('161st Street and the 4 train', 'end'); let near = null; if (line) { let bd = 9; for (let d = 0; d < line.path.len; d += 0.02) { const q = line.path.at(d), v = Math.hypot(q.x - l.x, q.y - l.y); if (v < bd) { bd = v; near = [d, q]; } } lab.x = near[1].x; lab.y = near[1].y; lab.h = trackY(line, near[1].x, near[1].y, near[1].i) + 0.03; }
      return t => {
        const cheer = smooth(7.4, 8.2, t) * (1 - smooth(12.5, 14, t));
        F.forEach((f, i) => { const j = Math.max(0, Math.sin(t * (5 + (i % 5)) + f[3])) * (0.15 + cheer); put(fans, i, f[0], g0 + f[2] + 1.2 * j * b, f[1], f[3], 0.0016, 1.6 * b, 0.0016, t < 0.1 ? f[4] : null); }); done(fans, N);
        D.forEach(([x, z], i) => { const run = i === 0 && t > 7.6 ? (t - 7.6) * 0.16 : 0; let px = x, pz = z; if (run) { const B = [[-72, -72], [-45, -72], [-45, -45], [-72, -45], [-72, -72]], u = Math.min(3.999, run * 2.2), e = Math.floor(u), f = u - e; px = B[e][0] + (B[e + 1][0] - B[e][0]) * f; pz = B[e][1] + (B[e + 1][1] - B[e][1]) * f; } const [wx, wy] = W(px, pz); setInst(play, i, wx, g0 + 0.002, wy, t * 0.2 + i, 0.0034, null, i === 0 ? '#f7f5ee' : '#b9b4a8'); }); play.count = 12; flush(play);
        const q = (t - 6.6) / 2.2, live = q > 0 && q < 1; hb.visible = live; if (live) { const [bx, by] = W(home[0] + (out[0] - home[0]) * q, home[1] + (out[1] - home[1]) * q), h = g0 + 0.01 + 0.13 * 4 * q * (1 - q) + 0.02 * q; hb.position.set(bx, h, -by); trail.emit(bx, h, by, 0, 0, 0, 1.4, [1, 0.9, 0.6, 0.8], t); } trail.step(t);
        const sp = []; for (let i = 0; i < 60; i++) { const an = i / 60 * 6.283, rr = 0.15 + (i % 4) * 0.012; sp.push([l.x + Math.cos(an) * rr, l.y + Math.sin(an) * rr]); } walkers(ppl, sp, t, 4, { colors: CLOTHES, r: 0.012 });
        if (near) { lab.show = t > 1.5 && t < 6.5; const L = line.path.len, d0 = near[0] - 0.5 + ((t * 0.075) % 1.2); let n = 0; for (let i = 0; i < 5; i++) { const d = d0 - i * 0.0162 * 2; if (d < 0 || d > L) continue; const p = line.path.at(d); setInst(tr, n++, p.x, trackY(line, p.x, p.y, p.i), p.y, p.h, 0.002, null, '#5a2d27'); } tr.count = n; flush(tr); }
      };
    },
    // Robert Moses's Bronx: every highway drawn in the year it opened
    async roads(m) {
      const RD = new Map(), T0 = 1.5, T1 = m.hold - 4.5, Y0 = 1925, Y1 = 1964;
      for (const h of C.HW || []) { if (h.o > Y1) continue; const L = h.lines.filter(q => { const c = q[Math.floor(q.length / 2)]; return C.boroAt(c[0], c[1]) === 'bronx'; }); if (!L.length) continue; const k = h.name + '|' + h.o; RD.set(k, { name: h.name, o: h.o, moses: h.moses, L }); }
      const R = [...RD.values()].sort((a, b) => a.o - b.o), said = new Set();
      for (const q of R) { q.m = q.L.map(p => p.length > 1 ? drapeLine(p, 0.045, 0.035, new THREE.MeshBasicMaterial({ color: q.moses ? 0xd1481f : 0x8d8579, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })) : null).filter(Boolean); q.len = q.L.reduce((a, p) => a + p.length, 0); if (!said.has(q.name) && q.len > 12) { said.add(q.name); const big = q.L.slice().sort((a, b) => b.length - a.length)[0], c = big[Math.floor(big.length / 2)]; q.lab = vlabel(q.name, 'end'); q.lab.x = c[0]; q.lab.y = c[1]; q.lab.h = ground(c[0], c[1]) + 0.12; } }
      const yr = vlabel('1925', 'year'), [yx, yy] = ll(-73.792, 40.870); yr.x = yx; yr.y = yy; yr.h = 0.9;
      return t => { const y = Y0 + (Y1 - Y0) * clamp01((t - T0) / (T1 - T0)); yr.show = t > 1; yr.el.textContent = Math.floor(y); for (const q of R) { const k = clamp01((y - q.o + 0.6) / 1.8); for (const g of q.m) { g.visible = k > 0; g.geometry.setDrawRange(0, Math.ceil((g.userData.n - 1) * k) * 6); g.material.opacity = 0.78 + 0.22 * Math.max(0, 1 - (y - q.o) / 4); } if (q.lab) q.lab.show = k > 0 && (y - q.o < 9 || y >= Y1 - 0.01); } };
    },
    // August 11, 1973: rings of sound from a recreation room
    async party(m) {
      const l = C.lmById.sedgwick, b = bs(), g0 = ground(l.x, l.y), a = l.rot * Math.PI / 180, BPM = 104, beatT = 60 / BPM, HUE = [0xff5a8a, 0x5ad1ff, 0xffc94d, 0x9b6bff, 0x59e39a];
      const rings = Array.from({ length: 7 }, (_, i) => { const r = vmesh(flatRing, glow(HUE[i % 5])); r.frustumCulled = false; r.renderOrder = 6; return r; });
      const win = inst(boxG, new THREE.MeshBasicMaterial({ color: 0xffffff }), 40), ppl = await crowd('person', 54), R = rng(1973), P = Array.from({ length: 54 }, () => { const q = R() * 6.283, d = 0.022 + R() * 0.05; return [l.x + Math.cos(q) * d, l.y + Math.sin(q) * d, R()]; });
      const lab = vlabel('1520 Sedgwick Avenue', 'end'); lab.x = l.x; lab.y = l.y; lab.h = g0 + 55 * b + 0.02;
      const far = [[-73.9030, 40.8330], [-73.8880, 40.8260], [-73.9170, 40.8230], [-73.8990, 40.8560], [-73.8960, 40.8395], [-73.8600, 40.8300], [-73.8720, 40.8660]].map((q, i) => { const [x, y] = ll(...q), g = beam(x, y, 0.05, 1.1, HUE[i % 5]), r = vmesh(flatRing, glow(HUE[i % 5])); r.position.set(x, ground(x, y) + 0.12, -y); r.frustumCulled = false; return { g, r, t: 9 + i * 0.8 }; });
      const stop = C.beat ? C.beat(BPM, m.hold) : null; VIG.onClear = () => { if (stop) stop(); };
      return t => {
        const k = t / beatT, bt = k % 1, hit = Math.exp(-bt * 5);
        rings.forEach((r, i) => { const q = ((k / 4 + i / 7) % 1), R2 = 0.03 + q * 0.62; r.position.set(l.x, g0 + 0.075 + 0.02 * q, -l.y); r.scale.setScalar(t > 1.2 ? R2 : 1e-4); r.material.opacity = 0.55 * (1 - q) * (0.55 + 0.45 * hit); });
        let n = 0; for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const u = (i / 17 - 0.5) * 0.068, x = l.x + Math.cos(a) * u - Math.sin(a) * 0.0101 * s, y = l.y + Math.sin(a) * u + Math.cos(a) * 0.0101 * s; put(win, n++, x, g0 + 2.4 * b, y, a, 0.0028, 2.4 * b, 0.0006, HUE[(i + Math.floor(k)) % 5]); } done(win, n);
        P.forEach((p, i) => { const hop = Math.abs(Math.sin((k + p[2] * 0.5) * Math.PI)) * 0.0016; setInst(ppl, i, p[0] + Math.sin(k * 1.57 + i) * 0.0012, ground(p[0], p[1]) + hop, p[1], k * 0.7 + i, 0.0036, null, ['#e0574f', '#3f7fc4', '#e3b23c', '#6b4fa0', '#4d9a6a', '#dadada'][i % 6]); }); ppl.count = 54; flush(ppl);
        lab.show = t > 1.6; for (const f of far) { const q = clamp01((t - f.t) / 0.7), pu = (k / 2) % 1; beamSet(f.g, q, 0.55 * q * (0.6 + 0.4 * hit)); f.r.scale.setScalar(q > 0 ? 0.05 + pu * 0.3 : 1e-4); f.r.material.opacity = 0.8 * (1 - pu); }
      };
    },
    // the 1970s: tenements on lots that would later be built on again. Which ones burned in which year is not recorded here, only how many people each district lost
    async fires(m) {
      const L = (C.BJ && C.BJ.bronxLots) || [], n = Math.min(L.length, mobile ? 1500 : 4108), r = rng(1977), b = bs(), T0 = 2.6, T1 = m.hold - 5, YA = 1970, YB = 1981;
      const homes = inst(boxB, winMat(0.0042, 3.3 * b), n), fl = inst(new THREE.ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }), 420), smoke = clouds(mobile ? 160 : 420, 0.24), glare = clouds(320, 0.26, true); homes.castShadow = true;
      const BR2 = ['#a9553c', '#b86a4c', '#94492f', '#c07f5c', '#a86048'], H = [];
      for (let i = 0; i < n; i++) { const q = L[i], u = (r() + r() + r()) / 3; H.push({ x: q[0], y: q[1], w: Math.max(9, q[2]) / 1000, d: Math.max(9, q[3]) / 1000, a: q[4] * Math.PI / 180, h: (16 + r() * 6) * b, t: YA + (YB - YA) * u, c: BR2[i % 5], g: ground(q[0], q[1]), puff: -1 }); }
      look.L.lampK = 0.1; const yr = vlabel('1970', 'year'), [yx, yy] = ll(-73.8848, 40.8262); yr.x = yx; yr.y = yy; yr.h = 0.5; const labs = HOODS.map(([, name, lo, la, P]) => { const e = vlabel('', 'hoodn'), [x, y] = ll(lo, la); e.x = x; e.y = y; e.h = ground(x, y) + 0.16; e.name = name; e.P = P; return e; });
      let first = true;
      return t => {
        const y = YA + (YB - YA) * clamp01((t - T0) / (T1 - T0)), rise = smooth(0.2, 2, t); let f = 0;
        for (let i = 0; i < n; i++) { const h = H[i], q = (y - h.t) / 0.45, k = q < 0 ? 1 : q > 1 ? 0.1 : 1 - 0.9 * q * q; put(homes, i, h.x, h.g, h.y, h.a, h.w, Math.max(1e-4, h.h * k * rise), h.d, first ? h.c : q > 0 ? (q > 1 ? '#3b3531' : q > 0.5 ? '#5a3426' : '#d9622b') : null);
          if (q > 0 && q < 1.25 && f < 420) { const s = Math.sin(t * 13 + i * 1.7) * 0.25 + 0.9, z = (1 - q * 0.75) * s; put(fl, f++, h.x, h.g + h.h * k * 0.55, h.y, i, h.w * 1.1 * z, h.h * 1.7 * z, h.d * 1.3 * z, i % 3 ? '#ff8a2a' : '#ffd25a'); if (h.puff < 0 || t < h.puff) { h.puff = t; smoke.emit(h.x, h.g + h.h, h.y, 0.02 + r() * 0.03, 0.09, 0.012, 2.6, [0.34, 0.25, 0.23, 0.55], t); glare.emit(h.x, h.g + h.h * 0.8, h.y, 0, 0.012, 0, 1.5, [1, 0.40, 0.09, 1], t); } } }
        first = false; done(homes, n); done(fl, f); smoke.step(t); glare.step(t); yr.show = t > 1.6; yr.el.textContent = Math.floor(y);
        for (const e of labs) { e.show = t > 2; e.el.innerHTML = `${e.name}<b>${popAt(e.P, Math.min(1980, y)).toLocaleString()}</b>people`; }
      };
    },
    // the same lots, with the real buildings that stand there now going up in their own years
    async rebuild(m) {
      const L = (C.BJ && C.BJ.bronxLots) || [], n = Math.min(L.length, mobile ? 1500 : 4108), b = bs(), T0 = 2, T1 = m.hold - 4, YA = 1978, YB = 2012, r = rng(1986);
      const homes = inst(boxB, winMat(0.0042, 3.3 * b), n), H = L.slice(0, n).map(q => ({ x: q[0], y: q[1], w: q[2] / 1000, d: q[3] / 1000, a: q[4] * Math.PI / 180, h: Math.max(6, q[7]) * b, t: q[5] + r(), g: ground(q[0], q[1]) })); homes.castShadow = true;
      const yr = vlabel('1978', 'year'), [yx, yy] = ll(-73.8760, 40.8385); yr.x = yx; yr.y = yy; yr.h = 0.5; const labs = HOODS.map(([, name, lo, la, P]) => { const e = vlabel('', 'hoodn'), [x, y] = ll(lo, la); e.x = x; e.y = y; e.h = ground(x, y) + 0.16; e.name = name; e.P = P; return e; });
      const marks = [['Kelly Street', -73.8985, 40.8178, 1978], ['Charlotte Gardens', -73.8925, 40.8365, 1984]].map(([s, lo, la, y0]) => { const e = vlabel(s, 'end'), [x, y] = ll(lo, la); e.x = x; e.y = y; e.h = ground(x, y) + 0.05; const g = beam(x, y, 0.035, 0.7, 0x9be27a); return { e, g, y0 }; });
      const A = new THREE.Color('#79b85a'), B = new THREE.Color('#d9c7a6'), c = new THREE.Color();
      return t => {
        const y = YA + (YB - YA) * clamp01((t - T0) / (T1 - T0));
        for (let i = 0; i < n; i++) { const h = H[i], q = clamp01((y - h.t) / 1.6), k = q > 0 ? 0.1 + 0.9 * (1 - (1 - q) ** 3) : 0.02; c.copy(q > 0 ? A : c.set('#6f675e')); if (q >= 1) c.lerp(B, clamp01((y - h.t - 2) / 9)); put(homes, i, h.x, h.g, h.y, h.a, h.w, h.h * k, h.d); homes.setColorAt(i, c); }
        done(homes, n); yr.show = t > 1.2; yr.el.textContent = Math.floor(y);
        for (const e of labs) { e.show = t > 1.6; e.el.innerHTML = `${e.name}<b>${popAt(e.P, Math.max(1980, Math.min(2010, y))).toLocaleString()}</b>people`; }
        for (const q of marks) { const k = clamp01((y - q.y0 + 0.5) / 1.5); q.e.show = k > 0; beamSet(q.g, k, 0.6 * k * (1 - smooth(q.y0 + 14, q.y0 + 20, y))); }
      };
    },
  };
}
