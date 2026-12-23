// More of the little scenes that play at big moments: how the boroughs got their names, the East River bridges,
// Brooklyn's first el, and the Bronx. Each one gets the moment `m` and the model scale `vs`, sets itself up, and
// returns a function of the seconds since it began. life.js clears everything away afterwards.
export function moreScenes(H) {
  const { THREE, C, scene, VIG, vlabel, vmesh, crowd, setInst, flush, ground, ll, rng, clamp01, smooth, SEGS, trackY, makePath, BR, bs, look, walkers, CLOTHES, HG, card, base, mobile, DIORAMAS, camPath } = H;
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
      let g0 = ground(C.lmById.yankee1.x, C.lmById.yankee1.y);
      const l = C.lmById.yankee1, b = bs(), a = l.rot * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), W = (x, z) => [l.x + (x * cs - z * sn) / 1000, l.y + (x * sn + z * cs) / 1000];
      // seats that match blender/build_models.py (lm_yankee): along a rounded L behind home plate on three decks, and the outfield bleachers
      const HP = -66, LEG = 96, AR = Math.PI * 10, LT = 2 * LEG + AR, at = (q, u) => { const c = HP + 6; if (q < LEG) return [c + LEG - q, HP - 14 - u]; if (q < LEG + AR) { const e = (q - LEG) / 20; return [c - (20 + u) * Math.sin(e), c - (20 + u) * Math.cos(e)]; } return [HP - 14 - u, c + q - LEG - AR]; }, fence = q => 88 + 61 * Math.sin(2 * q) ** 1.15, r = rng(1923);
      const N = mobile ? 700 : 2200, fans = inst(boxB, new THREE.MeshLambertMaterial({ color: 0xffffff }), N), F = [], FC = ['#2f3a4c', '#e6dcc6', '#6b4a35', '#8a8578', '#3d3d42', '#c8b28c', '#d6cfbf', '#7a2f2a'];
      for (let i = 0; i < N; i++) { const p = r(), u = r(); let x, z, h; if (p < 0.3) { [x, z] = at(1 + r() * (LT - 2), 1 + 21 * u); h = 1.4 + 8.4 * u; } else if (p < 0.52) { [x, z] = at(5 + r() * (LT - 10), 16 + 14 * u); h = 13 + 4.8 * u; } else if (p < 0.78) { [x, z] = at(23 + r() * (LT - 46), 18 + 18 * u); h = 21 + 9.6 * u; } else { const q = 0.12 + 1.33 * r(), k = Math.floor(u * 9), R = fence(q) + 4 + k * 2.4; x = HP + R * Math.cos(q); z = HP + R * Math.sin(q); h = 2.4 + k * 0.95; } F.push([...W(x, z), h * b, r() * 6.28, FC[Math.floor(r() * 8)]]); }
      const line = SEGS.filter(q => /Jerome|Woodlawn/.test(q.line) && q.o < 1924).sort((p, q) => Math.min(...p.pts.map(v => Math.hypot(v[0] - l.x, v[1] - l.y))) - Math.min(...q.pts.map(v => Math.hypot(v[0] - l.x, v[1] - l.y))))[0], tr = await crowd('car_el', 5), ppl = await crowd('person', 60), play = await crowd('person', 12);
      const hb = vmesh(new THREE.SphereGeometry(0.0022, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })), trail = clouds(60, 0.012, true), home = [-66, -66], out = [44, -34];
      const D = [[-65, -65], [-53, -53], [-37, -63], [-40, -44], [-46, -38], [-63, -37], [18, -48], [16, 12], [-46, 16], [-68, -68], [-70, -70], [-36, -68]];
      const lab = vlabel('161st Street and the 4 train', 'end'); let near = null; if (line) { let bd = 9; for (let d = 0; d < line.path.len; d += 0.02) { const q = line.path.at(d), v = Math.hypot(q.x - l.x, q.y - l.y); if (v < bd) { bd = v; near = [d, q]; } } lab.x = near[1].x; lab.y = near[1].y; lab.h = ground(near[1].x, near[1].y) + 0.045; }
      const EH = (x, y) => (ground(x, y) + ground(x + 0.03, y) + ground(x - 0.03, y) + ground(x, y + 0.03) + ground(x, y - 0.03)) / 5 + 0.021;   // top of the rails above River Avenue
      if (near) {   // the elevated line itself: this view hides the transit lines
        const via = inst(boxG, new THREE.MeshStandardMaterial({ color: 0x4d5a50, roughness: 0.85 }), 640); via.castShadow = true; let n = 0; const L0 = 0.022;
        for (let d = Math.max(0, near[0] - 1.1); d < Math.min(line.path.len, near[0] + 1.1); d += L0) { const p = line.path.at(d), h = EH(p.x, p.y), g = ground(p.x, p.y), nx = -Math.sin(p.h), ny = Math.cos(p.h); put(via, n++, p.x, h - 0.0016, p.y, p.h, L0 * 1.08, 0.0024, 0.0135); for (const s of [-1, 1]) put(via, n++, p.x + nx * 0.0052 * s, (g + h) / 2 - 0.001, p.y + ny * 0.0052 * s, p.h, 0.0012, Math.max(1e-4, h - g), 0.0012); } done(via, n);
      }
      return t => {
        g0 = l.g.position.y || g0;
        const cheer = smooth(7.4, 8.2, t) * (1 - smooth(12.5, 14, t));
        F.forEach((f, i) => { const j = Math.max(0, Math.sin(t * (5 + (i % 5)) + f[3])) * (0.15 + cheer); put(fans, i, f[0], g0 + f[2] + 0.9 * j * b, f[1], f[3], 0.00115, 1.25 * b, 0.00115, t < 0.1 ? f[4] : null); }); done(fans, N);
        D.forEach(([x, z], i) => { const run = i === 0 && t > 7.6 ? (t - 7.6) * 0.16 : 0; let px = x, pz = z; if (run) { const B = [[-66, -66], [-38.6, -66], [-38.6, -38.6], [-66, -38.6], [-66, -66]], u = Math.min(3.999, run * 2.2), e = Math.floor(u), f = u - e; px = B[e][0] + (B[e + 1][0] - B[e][0]) * f; pz = B[e][1] + (B[e + 1][1] - B[e][1]) * f; } const [wx, wy] = W(px, pz); setInst(play, i, wx, g0 + 0.9 * b, wy, t * 0.2 + i, 0.0021, null, i === 0 ? '#f7f5ee' : '#b9b4a8'); }); play.count = 12; flush(play);
        const q = (t - 6.6) / 2.2, live = q > 0 && q < 1; hb.visible = live; if (live) { const [bx, by] = W(home[0] + (out[0] - home[0]) * q, home[1] + (out[1] - home[1]) * q), h = g0 + 1.5 * b + 0.085 * 4 * q * (1 - q) + 8 * b * q; hb.position.set(bx, h, -by); trail.emit(bx, h, by, 0, 0, 0, 1.4, [1, 0.9, 0.6, 0.8], t); } trail.step(t);
        const sp = []; for (let i = 0; i < 60; i++) { const an = i / 60 * 6.283, rr = 0.15 + (i % 4) * 0.012; sp.push([l.x + Math.cos(an) * rr, l.y + Math.sin(an) * rr]); } walkers(ppl, sp, t, 4, { colors: CLOTHES, r: 0.012 });
        if (near) { lab.show = t > 1.5 && t < 6.5; const L = line.path.len, d0 = near[0] - 0.5 + ((t * 0.075) % 1.2); let n = 0; for (let i = 0; i < 5; i++) { const d = d0 - i * 0.0245; if (d < 0 || d > L) continue; const p = line.path.at(d); setInst(tr, n++, p.x + Math.sin(p.h) * 0.0032, EH(p.x, p.y), p.y - Math.cos(p.h) * 0.0032, p.h, 0.0017, null, '#7a2f27'); } tr.count = n; flush(tr); }
      };
    },
    // a look at one of the miniatures while it goes about its day, with captions that come and go: [text, x, y, z, from, to]
    async mini(m) {
      const d = DIORAMAS.find(q => q.id === m.dio), L = (m.caps || []).map(c => [vlabel(c[0], 'dio'), c]), p = new THREE.Vector3();
      if (m.path) VIG.ride = { t0: m.path[0][0], t1: m.path[m.path.length - 1][0] - 1.4, near: 0.0016, get: (go => t => d && d.rise > 0.9 ? go(t) : null)(camPath(d, m.path)) };
      return t => { const ok = !!(d && d.rise > 0.95 && d.root); for (const [l, c] of L) { l.show = ok && t > c[4] && t < c[5]; if (l.show) { p.set(c[1], c[3], -c[2]); d.root.localToWorld(p); l.x = p.x; l.h = p.y; l.y = -p.z; } } };
    },
    async monorail(m, vs) { const f = await base.mini(m, vs); CLOCK.mono = 0; VIG.onClear = () => { CLOCK.mono = null; }; return t => { CLOCK.mono = t; f(t); }; },
    async canalst(m, vs) {   // forty years in half a minute
      const f = await base.mini(m, vs), yr = vlabel('1796', 'year'), d = DIORAMAS.find(q => q.id === 'canal'), p = new THREE.Vector3(), K = [[0, 1796.4], [8, 1799], [8.6, 1806], [14.4, 1809], [15, 1812.2], [21, 1817], [21.6, 1819.8], [60, 1820.9]];
      VIG.onClear = () => { CLOCK.canal = null; };
      return t => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const u = clamp01((t - K[i][0]) / (K[i + 1][0] - K[i][0])); const y = K[i][1] + (K[i + 1][1] - K[i][1]) * u; CLOCK.canal = y; yr.el.textContent = Math.floor(y); yr.show = !!(d && d.root && d.rise > 0.95) && t > 2; if (yr.show) { p.set(30, 52, -40); d.root.localToWorld(p); yr.x = p.x; yr.h = p.y; yr.y = -p.z; } f(t); };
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

// ---------------- what moves in the Bronx miniatures and on Canal Street ----------------
export const CLOCK = { canal: null, mono: null };   // set by the moments while they play
export function moreMiniatures(H) {
  const { THREE, setInst, setInstRoll, hideInst, runTrain, puffs, clamp01, smooth, mobile, look } = H;
  const next = (used, nm) => { const i = used[nm] = used[nm] || 0; used[nm] = i + 1; return i; };
  const trim = (I, used, list) => { for (const nm of list) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i); };
  const fade = (x, a, b, w = 6) => clamp01(Math.min(x - a, b - x) / w);
  return {
    fordham: {   // the D train under the Concourse, cars diving under Fordham Road, trolleys on top
      need: [['car_sub', 12], ['car_modern', 12], ['flivver', 12], ['auto', 12], ['streetcar', 2]],
      dip: x => Math.abs(x + 14) < 62 ? -5.2 * clamp01((62 - Math.abs(x + 14)) / 40) : 0,
      update(d, T, y, I, used) {
        const LO = -128, HI = 124, COL = y < 1949 ? '#4a4f49' : y < 1977 ? '#6f7672' : null, nm = COL ? 'car_sub' : 'car_modern', col = COL || '#ff8a2a';
        if (y >= 1933.5) for (const [dir, yy, off] of [[1, -11.2, 0], [-1, 1.2, 17]]) {
          const t = (T + off) % 34, stop = 34, far = HI - LO + 100, head = t < 9 ? LO + (stop + 0 - LO) * (1 - (1 - t / 9) ** 2) : t < 17 ? stop : t < 27 ? stop + far * ((t - 17) / 10) ** 2 : null;
          if (head != null) runTrain(I, used, dir > 0 ? head : -head, dir, yy, -15.2, Array(6).fill([nm, 16.6, col]), LO, HI);
        }
        const car = y < 1946 ? 'flivver' : 'auto', CC = y < 1946 ? ['#2a2a2e', '#3a3330', '#4b2a26', '#25324a'] : ['#b03a2e', '#2e5a8a', '#e3c04a', '#3d7a5a', '#dcd6c8', '#2a2a2e'];
        [[-6.9, 1, 11, 0], [-11.9, -1, 12, 3], [2.6, 1, 6, 1], [6.4, 1, 0, 9]].forEach(([yy, dir, sp, off], L) => { for (let i = 0; i < 3; i++) { const u = sp ? (T * sp + i * 84 + off * 9) % 252 : 20 + i * 41, x = dir > 0 ? LO + u : HI - u, under = yy < -4, z = under ? this.dip(x) : 0, a = under ? Math.atan2(this.dip(x + 2 * dir) - z, 2) : 0, k = fade(x, LO, HI); const q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInstRoll(I[car], q, x, z + 0.08, yy, dir > 0 ? 0 : Math.PI, 0, k, CC[(i + L * 2) % CC.length]); } });
        if (y < 1948.5) for (const dir of [1, -1]) { const u = (T * 5 + (dir > 0 ? 0 : 41)) % 92, yy = dir > 0 ? -15 + u : 66 - u, k = fade(yy, -13, 66, 5), q = next(used, 'streetcar'); if (k <= 0) hideInst(I.streetcar, q); else setInst(I.streetcar, q, -14 + dir * 3.2, 0.08, yy, dir * Math.PI / 2, k, k, dir > 0 ? '#a6322a' : '#c9882e'); }
        trim(I, used, ['car_sub', 'car_modern', 'flivver', 'auto', 'streetcar']);
      },
    },
    cityisland: {   // the Flying Lady, the horsecar over the bridge, and boats
      need: [['flyinglady', 1], ['horsecar', 1], ['sloop', 3], ['flivver', 3], ['auto', 3]],
      init(d, root) { d.dust = puffs(root, 40, 0.012); },
      update(d, T, y, I, used, dt = 0.016) {
        const m = CLOCK.mono, run = m != null || y >= 1910.5 && y < 1914.26;
        if (run) {
          let x, roll = 0, z = 0.36, k = 1, yy = 22;
          if (m != null) { x = -146 + 74 * (m < 2 ? 0 : 1 - (1 - clamp01((m - 2) / 7.5)) ** 1.6) * 0.86; roll = 1.22 * smooth(8.6, 10.0, m) + Math.sin(Math.max(0, m - 5) * 7) * 0.05 * (m < 8.6 ? 1 : 0); yy = 22 - 3.2 * smooth(8.8, 10.0, m); z = 0.36 - 0.2 * smooth(9, 10, m); if (m > 9.6 && m < 10.2) for (let i = 0; i < 2; i++) d.dust.emit(x + (Math.random() - 0.5) * 12, yy - 3, 0.6, (Math.random() - 0.5) * 3, -2, 1.4, 2.6, [0.75, 0.66, 0.5, 0.7]); }
          else { const t = T % 40; x = t < 14 ? -146 + 72 * smooth(0, 14, t) : t < 20 ? -74 : t < 34 ? -74 - 72 * smooth(20, 34, t) : -146; }
          k = clamp01((x + 137) / 7); if (k <= 0) hideInst(I.flyinglady, 0); else setInstRoll(I.flyinglady, 0, x, z, yy, 0, roll, k, '#b8452f'); used.flyinglady = 1;
        }
        d.dust.step(dt);
        if (y >= 1887.4 && y < 1914.63) { const t = (T + 6) % 90, a = t < 40 ? -66 + 190 * t / 40 : t < 45 ? 124 : t < 85 ? 124 - 190 * (t - 45) / 40 : -66, dir = t < 45 ? 0 : Math.PI; setInst(I.horsecar, next(used, 'horsecar'), a, 0.14, 9, dir, 1, 1, '#a8722e'); }
        const car = y < 1946 ? 'flivver' : 'auto'; if (y >= 1912) for (let i = 0; i < 3; i++) { const dir = i % 2 ? -1 : 1, u = (T * 7 + i * 95) % 280, x = dir > 0 ? -136 + u : 132 - u, k = fade(x, -135, 131), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, x, 0.12, 9 - dir * 2.6, dir > 0 ? 0 : Math.PI, k, k, ['#2a2a2e', '#7a2f2a', '#dcd6c8'][i]); }
        [[-24, -22, 26, 9, 0.021, 0.42, 0], [-38, 40, 26, 11, 0.017, 0.5, 2.4], [-6, -37, 34, 6, 0.026, 0.34, 4.2]].forEach(([cx, cy, rx, ry, w, s, p]) => { const a = T * w * 2 + p, x = cx + rx * Math.cos(a), yy = cy + ry * Math.sin(a), h = Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)); setInstRoll(I.sloop, next(used, 'sloop'), x, -2.5 + Math.sin(T * 1.1 + p) * 0.12, yy, h, 0.09 * Math.sin(T * 0.7 + p), s, null); });
        trim(I, used, ['flyinglady', 'horsecar', 'sloop', 'flivver', 'auto']);
      },
    },
    zoo: {   // bison, elephants, sea lions; the African Plains from 1941; the monorail from 1977
      need: [['elephant', 3], ['bison', 9], ['giraffe', 3], ['zebra', 6], ['sealion', 6], ['streetcar', 6]],
      roam(I, used, nm, n, [x0, x1, y0, y1], T, sp, s, seed) {   // slow walks between spots, with long stops to graze
        for (let i = 0; i < n; i++) { const P = k => { const a = Math.sin((k + 1) * 91.7 + i * 47.3 + seed) * 9973, b = Math.sin((k + 1) * 37.1 + i * 71.9 + seed) * 7919; return [x0 + (a - Math.floor(a)) * (x1 - x0), y0 + (b - Math.floor(b)) * (y1 - y0)]; };
          const per = 26, tt = T / per * sp + i * 0.37, k = Math.floor(tt), f = tt - k, a = P(k), b = P(k + 1), q = smooth(0.45, 1, f), h = Math.atan2(b[1] - a[1], b[0] - a[0]), pa = P(k - 1), h0 = Math.atan2(a[1] - pa[1], a[0] - pa[0]); let dh = h - h0; while (dh > Math.PI) dh -= 6.2832; while (dh < -Math.PI) dh += 6.2832;
          setInst(I[nm], next(used, nm), a[0] + (b[0] - a[0]) * q, 0.05 + Math.abs(Math.sin(T * 3 + i)) * 0.06 * (f > 0.45 ? 1 : 0), a[1] + (b[1] - a[1]) * q, h0 + dh * smooth(0.34, 0.46, f), s, s, null); }
      },
      update(d, T, y, I, used) {
        this.roam(I, used, 'bison', mobile ? 6 : 9, [-103, -18, -53, -27], T, 1, 1.25, 3);
        this.roam(I, used, 'elephant', y < 1908.5 ? 0 : 3, [29, 41, 21, 30], T, 0.8, 1.15, 11);
        if (y >= 1941.33) { this.roam(I, used, 'giraffe', 3, [20, 100, -52, -31], T, 0.9, 1.25, 21); this.roam(I, used, 'zebra', 6, [20, 100, -53, -30], T, 1.3, 1.2, 33); }
        for (let i = 0; i < 6; i++) { const w = 0.34 + (i % 3) * 0.06, a = T * w + i * 1.05, rx = 11.5 + (i % 3) * 1.6, ry = 6.4 + (i % 2) * 1.2, up = i === 0 ? (T % 9) / 1.1 : 9, jump = up < 1 ? 4 * up * (1 - up) * 2.2 : 0; setInstRoll(I.sealion, next(used, 'sealion'), rx * Math.cos(a), 0.28 + jump + Math.sin(T * 2 + i) * 0.06, 5 + ry * Math.sin(a), Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)), 0, 1.35, null); }
        if (y >= 1977.6) runTrain(I, used, -118 + (T * 7) % 300, 1, 68.3, 9.0, Array(6).fill(['streetcar', 9.4, '#c8743a']), -110, 110);
        trim(I, used, ['elephant', 'bison', 'giraffe', 'zebra', 'sealion', 'streetcar']);
      },
    },
    nybg: {   // garden railways, every winter since 1992
      need: [['loco_dummy', 2], ['car_el', 8]],
      loop(q) { const L = 62, W = 5, P = 4 * L + 2 * Math.PI * W; let s = ((q % P) + P) % P; if (s < 2 * L) return [-11 - L + s, -42 - W]; s -= 2 * L; if (s < Math.PI * W) return [-11 + L + W * Math.sin(s / W), -42 - W * Math.cos(s / W)]; s -= Math.PI * W; if (s < 2 * L) return [-11 + L - s, -42 + W]; s -= 2 * L; return [-11 - L - W * Math.sin(s / W), -42 + W * Math.cos(s / W)]; },
      update(d, T, y, I, used) {
        if (y >= 1992.88) [0, 140].forEach((off, g) => { const K = 0.3, car = (nm, dist, col) => { const a = this.loop(dist - 0.6), b = this.loop(dist + 0.6); setInst(I[nm], next(used, nm), (a[0] + b[0]) / 2, 1.36, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), K, K, col); }; const h = T * 7 + off; car('loco_dummy', h, g ? '#1f3a5a' : '#2f3b2c'); for (let i = 0; i < 4; i++) car('car_el', h - 3.5 - i * 4.4, g ? '#3f6f9a' : '#a8322a'); });
        const winter = look.L.snow > 0.15; for (const o of d.parts || []) if (o.name.startsWith('fl_')) o.visible = !winter;
        trim(I, used, ['loco_dummy', 'car_el']);
      },
    },
    canal: {   // a rowing boat on the pond, a steamboat trial in 1796, dirt carts, and at last a street
      need: [['canoe', 4], ['carriage', 7]],
      year: y => CLOCK.canal ?? y,
      init(d, root) { d.sm = puffs(root, 40, 0.012); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        if (y < 1804) for (let i = 0; i < 2; i++) { const a = T * 0.06 + i * 2.6, x = 66 + 30 * Math.cos(a) * (i ? 0.8 : 1), yy = 10 + 13 * Math.sin(a); setInst(I.canoe, next(used, 'canoe'), x, -1.6, yy, Math.atan2(13 * Math.cos(a), -30 * Math.sin(a)), 1, 1, i ? '#8a6a45' : '#6f5236'); if (i === 1 && y >= 1796 && y < 1797.9) { d.e += dt * 5; while (d.e > 1) { d.e--; d.sm.emit(x, yy, 1.2, 0.5, 0.3, 1.8, 2.4, [0.9, 0.9, 0.9, 0.6]); } } }
        d.sm.step(dt);
        if (y >= 1811.4 && y < 1819.4) for (let i = 0; i < 2; i++) { const u = (T * 1.6 + i * 110) % 230, x = 120 - u, k = fade(x, -110, 120); setInst(I.canoe, next(used, 'canoe'), x, -1.9, -5.4, Math.PI, 0.9 * k, 0.9 * k, '#7a5c3c'); }
        const n = y >= 1819.5 ? 7 : y >= 1804.5 ? 3 : 0; for (let i = 0; i < n; i++) { const dir = i % 2 ? -1 : 1, u = (T * (2.4 + (i % 3) * 0.5) + i * 63) % 232, x = dir > 0 ? -108 + u : 124 - u, k = fade(x, -108, 124), yy = y >= 1819.5 ? (dir > 0 ? 0.4 : 5.2) : 2.6 + (i % 2) * 3; const q = next(used, 'carriage'); if (k <= 0) hideInst(I.carriage, q); else setInst(I.carriage, q, x, 0.06, yy, dir > 0 ? 0 : Math.PI, k, k, ['#4b3a2c', '#7a5a3a', '#2f3a4a'][i % 3]); }
        trim(I, used, ['canoe', 'carriage']);
      },
    },
  };
}
