// What moves in the miniatures of chapters.js: Wall Street in 1711, Maiden Lane in 1712, Zenger's trial, the African Burial Ground, St. George, Sandy Ground, Flushing, a flying boat and Louis Armstrong's block.
// Times come from CLOCK.war (seconds into the scene) while a scene plays, and loop on their own the rest of the time.
import { CLOCK } from './scenes.js';

export function moreMiniatures5(H) {
  const { THREE, setInst, setInstRoll, hideInst, puffs, runTrain, clamp01, look, mobile } = H;
  const smo = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const next = (used, nm) => { const i = used[nm] = used[nm] || 0; used[nm] = i + 1; return i; };
  const trim = (I, used) => { for (const nm in I) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i); };
  const jit = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
  const line = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = clamp01((t - a[0]) / (b[0] - a[0])), e = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * e; };
  // along a path of [seconds, x, y]: where someone is, which way they face and whether they are walking
  const walk = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = clamp01((t - a[0]) / (b[0] - a[0])), dx = b[1] - a[1], dy = b[2] - a[2]; return { x: a[1] + dx * u, y: a[2] + dy * u, yaw: Math.hypot(dx, dy) > 0.01 ? Math.atan2(dy, dx) : a[3] ?? 0, go: u > 0 && u < 1 && Math.hypot(dx, dy) > 0.01 ? 1 : 0 }; };
  const put = (I, used, nm, x, y, h, yaw, col, T = 0, i = 0, go = 0, k = 1) => { if (k <= 0.02) return; const q = next(used, nm); if (q < I[nm].count) setInst(I[nm], q, x, h + (go ? Math.abs(Math.sin(T * 7 + i * 1.7)) * 0.07 * go : 0), y, yaw, k, k, col); };
  const cyc = (T, len) => CLOCK.war ?? CLOCK.t ?? (T % len);
  const CO = ['#5a4632', '#38424d', '#6b5a45', '#4a3a30', '#7a6a52', '#3f4a3c', '#6d4a3a'], DR = ['#8c5a4a', '#5f6f7a', '#7a6a58', '#6d5a6a', '#8a7a4a'], KID = ['#d8452f', '#f2c230', '#2f7fb8', '#3f9a5a', '#e07fa0', '#f1ebdd', '#7a5ab0', '#e8803a'];
  const node = (d, root, n) => d.parts?.find(o => o.name === n) || root.children.find(o => (o.name || '') === n);
  const own = id => y => CLOCK[id] ?? y;
  return {
    // the foot of Wall Street. X runs along the river, the front edge is the water
    slip: {
      need: [['person', mobile ? 34 : 50, 0.10, 'townM'], ['woman', 16, 0.10, 'townW'], ['person', 22, 0.08, 'heldM'], ['woman', 12, 0.08, 'heldW'], ['child', 4, 0.08, 'heldC'], ['sloop', 2], ['carriage', 2], ['gull', 5]], year: own('slip'),
      init(d, root) { d.market = node(d, root, 'market'); },
      update(d, T, y, I, used) {
        const up = y < 1711.85 ? 0 : 1 - smo(1762.0, 1762.35, y); d.market.visible = up > 0.01; d.market.scale.y = Math.max(0.001, up);
        // the people who are for hire or for sale stand and sit under the roof
        if (up > 0.5) {
          const S = [[-5.6, 4.2, 0], [-4.4, 4.1, 0], [-1.2, 3.9, 1], [0.2, 4.1, 0], [1.4, 4.2, 0], [4.0, 4.1, 0], [5.4, 4.0, 0], [-2.8, 2.3, 0], [2.6, 2.0, 0], [5.8, 1.6, 0], [-0.4, 1.4, 1], [3.6, 0.6, 0]];
          S.forEach(([x, yy, c], i) => { const w = -Math.PI / 2 + jit(i, 3) * 0.9 + Math.sin(T * 0.4 + i) * 0.08; put(I, used, i % 3 === 1 ? 'heldW' : 'heldM', x, yy, 0.32, w, (i % 3 === 1 ? DR : CO)[i % 5], T, i); if (c) put(I, used, 'heldC', x + 0.6, yy - 0.3, 0.32, w, CO[(i + 2) % 7], T, i); });
          // buyers look them over; every so often somebody is led away up Wall Street
          for (let i = 0; i < 5; i++) { const u = (T * 0.05 + i * 0.2) % 1, x = -9 + u * 18; put(I, used, 'townM', x, -1.6 + (i % 2) * 0.8, 0.32 * (Math.abs(x) < 7.4 ? 1 : 0), Math.PI / 2, ['#2b2a33', '#4a2f2a', '#26404a'][i % 3], T, i, Math.sin(u * 40) > 0.2 ? 1 : 0, clamp01(Math.min(u, 1 - u) * 12)); }
          for (let i = 0; i < 2; i++) { const u = (T / 26 + i * 0.5) % 1, yy = 6.5 + u * 42, x = 3.4 + 1.4 * Math.sin(u * 5), k = clamp01(Math.min(u, 1 - u) * 14); put(I, used, 'townM', x, yy + 1.6, 0, Math.PI / 2, '#3a2a26', T, i, 1, k); put(I, used, i ? 'heldW' : 'heldM', x + 0.2, yy, 0, Math.PI / 2, i ? DR[0] : CO[4], T, i + 3, 1, k); }
        }
        // the work of the port: loading and unloading, all day
        for (let i = 0; i < 7; i++) { const u = (T * 0.045 + i / 7) % 1, f = u < 0.5 ? u * 2 : 2 - u * 2, x = 30 + (i % 2 ? 0.8 : -0.8), yy = -25 + f * 24; put(I, used, 'heldM', x, yy, 0.12, u < 0.5 ? Math.PI / 2 : -Math.PI / 2, CO[i], T, i, 1); }
        // everybody else walks past
        for (let i = 0; i < 26; i++) { const dir = i % 2 ? 1 : -1, x = dir * (((T * (0.8 + (i % 4) * 0.12) + i * 9.7) % 124) - 62), yy = 8.2 + (i % 5) * 0.75 - (Math.abs(x) < 9 ? 0 : (i % 3) * 1.2), k = clamp01((62 - Math.abs(x)) / 3); put(I, used, i % 4 === 1 ? 'townW' : 'townM', x, yy, 0, dir > 0 ? 0 : Math.PI, i % 4 === 1 ? ['#7a8fa0', '#a06a5a', '#c9b58a', '#6a7a5a'][(i >> 2) % 4] : ['#3a4a5c', '#6a2f2a', '#4a4438', '#2f3a30', '#7a6a4c'][i % 5], T, i, 1, k); }
        for (let i = 0; i < 12; i++) { const u = (T * 0.022 + i / 12) % 1, dir = i % 2 ? 1 : -1, yy = dir > 0 ? 11 + u * 39 : 50 - u * 39; put(I, used, i % 3 === 0 ? 'townW' : 'townM', -4.4 + (i % 6) * 1.5 + jit(i, 1), yy, 0, dir * Math.PI / 2, CO[(i * 3) % 7], T, i, 1, clamp01(Math.min(u, 1 - u) * 14)); }
        { const u = (T * 1.5) % 130 - 65, k = clamp01((63 - Math.abs(u)) / 5); if (k > 0) setInst(I.carriage, next(used, 'carriage'), u, 0, 10.6, 0, k, k, '#4a3a2c'); }
        [[-54, -26, 0.4], [48, -22, 2.8]].forEach(([x, yy, a], i) => setInst(I.sloop, next(used, 'sloop'), x + Math.sin(T * 0.12 + i) * 2, -1.7 + Math.sin(T * 1.1 + i) * 0.08, yy, a, 1, 1, '#ffffff'));
        for (let i = 0; i < 5; i++) { const a = T * 0.22 + i * 1.3; setInst(I.gull, next(used, 'gull'), 26 * Math.cos(a) + i * 4, 13 + 2 * Math.sin(T * 0.7 + i), -20 + 10 * Math.sin(a), a + 1.57, 1.3, 1.3, '#ffffff'); }
        trim(I, used);
      },
    },
    // an orchard on Maiden Lane, at night. The fight itself is told, not shown
    orchard: {
      need: [['person', 24, 0.08, 'rebM'], ['woman', 5, 0.08, 'rebW'], ['person', 16, 0.10, 'townM'], ['soldier', 26, 0.10]],
      g: (x, y) => 0.35 * Math.sin(x * 0.11) * Math.cos(y * 0.13) + 1.4 * smo(10, 40, x),
      init(d, root) { d.fl = root.children.filter(o => /^flame\d/.test(o.name || '')); d.smk = puffs(root, 150, 0.03); d.glow = puffs(root, 120, 0.05); d.q = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        const tt = cyc(T, 36), g = this.g, fire = smo(12.5, 16, tt) * (1 - 0.75 * smo(29, 34, tt));
        const lantern = (x, yy, h) => d.glow.emit(x, yy, h, 0, 0, 0, 0.3, [3.4, 2.2, 0.8, 0.45]);
        d.fl.forEach((o, i) => { o.visible = fire > 0.02; o.scale.y = Math.max(0.01, 0.82 * fire * (1 + 0.16 * Math.sin(T * 11 + i * 2) + 0.1 * Math.sin(T * 19 + i))); });
        for (let i = 0; i < 24; i++) {   // more than twenty people come through the trees from every side and stand together
          const a = i * 2.399, r = 0.9 + (i % 5) * 0.62, X = 14 + r * Math.cos(a) * 1.25, Y = -11 + r * Math.sin(a), far = [[46, -20], [44, 2], [-6, -24], [30, -25], [10, 5]][i % 5], t0 = 0.6 + (i % 8) * 0.55, run = i < 3;
          const K = run ? [[t0, ...far], [t0 + 5.4, X, Y], [9.6, X, Y], [12.4, -11.5 + i, -6.6 - i * 0.6], [15.4, -11 + i, -7.6], [21, 2, -20], [27, 47, -18 + i]] : [[t0, ...far], [t0 + 5.4, X, Y], [19.5 + (i % 6) * 0.35, X, Y], [27 + (i % 6) * 0.5, 47, -20 + (i % 7) * 2.6]];
          const w = walk(K, tt), k = clamp01((47 - w.x) / 2.5) * clamp01((tt - t0 + 0.3) / 0.6), yaw = w.go ? w.yaw : a + Math.PI; put(I, used, i % 6 === 4 ? 'rebW' : 'rebM', w.x, w.y, g(w.x, w.y), yaw, (i % 6 === 4 ? DR : CO)[i % 5], T, i, w.go * (tt > 19 ? 1.6 : 1), k);
          if (i === 7 && tt < 19) lantern(w.x + 0.4, w.y - 0.3, g(w.x, w.y) + 1.0);
        }
        for (let i = 0; i < 12; i++) { const t0 = 15.2 + (i % 6) * 0.5, w = walk([[t0, -44 + (i % 4) * 8, 11], [t0 + 5 + (i % 3) * 0.6, -21 + (i % 6) * 2.0, 1.5 + (i >> 2)], [40, -21 + (i % 6) * 2.0, 1.5 + (i >> 2)]], tt); if (tt > t0) put(I, used, 'townM', w.x, w.y, g(w.x, w.y), w.go ? w.yaw : -1.2 - jit(i, 2), ['#4a4438', '#3a4a5c', '#6a4a3a'][i % 3], T, i, 1.4); }   // neighbors run to put out the fire
        for (let i = 0; i < 26; i++) { const x = -50 + (tt - 24) * 5.6 - Math.floor(i / 2) * 1.7, yy = 8.4 + (i % 2) * 1.3 + 1.5 * Math.sin(x * 0.07), k = clamp01((x + 48) / 2) * clamp01((47 - x) / 2); if (tt > 23 && k > 0) { put(I, used, 'soldier', x, yy, g(x, yy), 0, '#a8302c', T, i, 0.9, k); if (i % 5 === 0) lantern(x + 0.5, yy - 0.5, g(x, yy) + 1.2); } }
        if (tt > 37) { const x = -46 + (tt - 37) * 1.1; put(I, used, 'rebM', x, 8.6, g(x, 8.6), 0, CO[4], T, 1, 1); lantern(x + 0.45, 8.2, g(x, 8.6) + 0.9); }
        if (fire > 0.05) { d.q += dt * 16 * fire; while (d.q >= 1) { d.q--; const x = -16 + (Math.random() - 0.5) * 5, yy = -3.5 + (Math.random() - 0.5) * 3; d.smk.emit(x, yy, 5 + Math.random() * 2, 0.8, 0.4, 2.6 + Math.random(), 4.5, Math.random() < 0.25 ? [1.5, 0.6, 0.2, 0.4] : [0.35, 0.3, 0.28, 0.5]); } }
        d.smk.step(dt); d.glow.step(dt); trim(I, used);
      },
    },
    // Zenger's print shop (left) and the courtroom upstairs in City Hall (right)
    zenger: {
      need: [['person', 34, 0.10, 'court'], ['woman', 7, 0.10, 'ladies'], ['person', 34, 0.02, 'street'], ['woman', 8, 0.02, 'streetW']],
      init(d, root) { d.pl = node(d, root, 'platen'); d.bd = node(d, root, 'bed'); },
      update(d, T, y, I, used) {
        const tt = cyc(T, 36), c = (T % 4.2) / 4.2, slide = smo(0, 0.2, c) * (1 - smo(0.62, 0.82, c)), press = smo(0.24, 0.36, c) * (1 - smo(0.44, 0.56, c));
        d.bd.position.z = -2.1 * slide; d.pl.position.y = -0.27 * press;
        // Anna Zenger and the apprentices keep the paper going
        put(I, used, 'ladies', -16.2, 3.7, 0.3, Math.PI * 0.95 + press * 0.25, '#3f6a8a', T, 0); put(I, used, 'court', -20.6, 2.6 + 0.3 * slide, 0.3, 0.3, '#7a6a52', T, 1); put(I, used, 'court', -23.2, 7.3, 0.3, Math.PI / 2 + Math.sin(T * 1.4) * 0.25, '#8a5a40', T, 2); { const u = (T * 0.09) % 1, f = u < 0.5 ? u * 2 : 2 - u * 2; put(I, used, 'court', -16.6 + f * 7.6, 5.3, 0.3, u < 0.5 ? 0 : Math.PI, '#4a5a4c', T, 3, 1); }
        const F = 5.3, cheer = tt > 26.6 && tt < 33 ? Math.max(0, Math.sin((tt - 26.6) * 2.95)) : 0, hop = i => cheer * (0.35 + 0.25 * Math.abs(jit(i, 4)));
        put(I, used, 'court', 7.6, 8.0, F, tt > 26 ? -0.9 : 0, '#6d5a40', T, 4, 0); { const s = Math.sin(T * 1.7) * 0.5 * (tt < 18 ? 1 : 0.2); put(I, used, 'court', 13.2 + s, 5.9, F, tt < 9 ? Math.PI / 2 : 0.1 + s * 0.4, '#2f3a4c', T, 5); }   // Zenger, and Andrew Hamilton on his feet
        put(I, used, 'court', 10.4, 9.8, F, 0.2, '#5a2a2a', T, 6);
        for (let i = 0; i < 12; i++) {   // the jury goes out, and it does not take long
          const q = Math.floor(i / 4), X = 19.75 + q * 1.35, Y = 4.7 + (i % 4) * 1.6, out = 16.4 + i * 0.22, back = 20.6 + i * 0.22, w = tt < out + 0.01 ? { x: X, y: Y, yaw: Math.PI, go: 0 } : tt < back ? walk([[out, X, Y], [out + 0.9, X, 11], [out + 2, 21.4, 13.4]], tt) : walk([[back, 21.4, 13.4], [back + 1.1, X, 11], [back + 2, X, Y, Math.PI]], tt);
          const k = tt < out ? 1 : tt < back ? 1 - smo(out + 1.6, out + 2, tt) : smo(back, back + 0.4, tt), fore = i === 0 && tt > 24.6 ? smo(24.6, 25.2, tt) * 0.35 : 0; put(I, used, 'court', w.x, w.y, F + q * 0.42 + fore + (w.go ? 0 : hop(i) * 0.4), w.go ? w.yaw : Math.PI, CO[i % 7], T, i, w.go, k);
        }
        for (let i = 0; i < 13; i++) { const x = 6.4 + (i % 7) * 1.7 + (i > 6 ? 0.8 : 0), yy = 1.2 + Math.floor(i / 7) * 1.25; put(I, used, i % 5 === 2 ? 'ladies' : 'court', x, yy, F + hop(i + 20), Math.PI / 2 + jit(i, 1) * 0.5, (i % 5 === 2 ? DR : CO)[i % 5], T, i); }
        for (let i = 0; i < 26; i++) { const x = 3 + (i % 9) * 2.9 + jit(i, 2) * 1.6, yy = -2.4 - Math.floor(i / 9) * 1.9 + jit(i, 3), w = tt < 24 ? 0.12 : 0; put(I, used, i % 5 === 1 ? 'streetW' : 'street', x + Math.sin(T * 0.3 + i) * w * 4, yy, hop(i + 40), Math.PI / 2 + jit(i, 5) * 0.9, (i % 5 === 1 ? DR : CO)[i % 5], T, i); }
        for (let i = 0; i < 8; i++) { const dir = i % 2 ? 1 : -1, x = dir * (((T * (0.9 + (i % 3) * 0.1) + i * 9) % 66) - 33), k = clamp01((33 - Math.abs(x)) / 2); put(I, used, i % 4 === 1 ? 'streetW' : 'street', x, -10.6 - (i % 3), 0, dir > 0 ? 0 : Math.PI, CO[(i * 2) % 7], T, i, 1, k); }
        trim(I, used);
      },
    },
    // the African Burial Ground: funerals, two centuries of forgetting, the dig, and the memorial
    abg: {
      need: [['person', 18, 0.08, 'mournM'], ['woman', 16, 0.08, 'mournW'], ['child', 4, 0.08, 'mournC'], ['person', 14, 0.06, 'digM'], ['person', mobile ? 44 : 70, 0.04, 'crowdM'], ['lady', 20, 0.08, 'crowdW'], ['auto', 6]], year: own('abg'), FILL: 6.2,
      g: (x, y) => 0.35 * Math.sin(x * 0.13) * Math.cos(y * 0.17) + 1.3 * smo(26, 46, x) - 1.3 * smo(26, 46, -x),
      init(d, root) {
        const P = {}; for (const o of root.children) if (o.name) P[o.name] = o; d.P = P;
        d.cof = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 0.42, 0.6), look.patch(new THREE.MeshStandardMaterial({ color: 0x9a7850, roughness: 0.9 }), { flood: 0.4 }), 8); d.cof.castShadow = true; d.cof.frustumCulled = false; root.add(d.cof); d.glow = puffs(root, 90, 0.03);
      },
      update(d, T, y, I, used, dt = 0.016) {
        const P = d.P, F = this.FILL, g = this.g, show = (n, k) => { const o = P[n]; if (o) { o.visible = k > 0.01; o.scale.y = Math.max(0.001, k); } }, pop = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
        const fill = smo(1795, 1801.5, y) * (y < 1991.35 ? 1 : 1 - smo(1991.35, 1991.55, y) + smo(1992.9, 1993.4, y)), field = y < 1797 || (y > 1991.45 && y < 1993.1);
        show('x1795_field', y < 1797 ? 1 - smo(1794.6, 1796.6, y) : 0); show('x1761_palisade', smo(1745, 1745.6, y) * (1 - smo(1760, 1761, y))); show('fill', Math.min(1, fill)); show('g1802_houses', pop((y - 1802) / 3) * (1 - smo(1882, 1884, y))); show('g1885_lofts', pop((y - 1884.5) / 4) * (1 - smo(1990.6, 1991.3, y)));
        show('dig', smo(1991.55, 1991.7, y) * (1 - smo(1992.75, 1992.95, y))); show('g1992_city', pop((y - 1993.5) / 0.6)); show('g1993_tower', pop((y - 1993.6) / 0.9)); show('g2007_memorial', pop((y - 2006.9) / 0.5));
        const box = (i, x, yy, h, a, s = 1) => setInst(d.cof, i, x, h, yy, a, s, s); for (let i = 0; i < 8; i++) box(i, 0, 0, 0, 0, 0);
        if (y < 1795) {   // twelve people, the most the law allowed, by daylight
          const u = CLOCK.abg != null ? clamp01(((CLOCK.t ?? 0) - 2.4) / 9) : (T * 0.03) % 1.3, head = -38 + Math.min(1, u) * 37;
          for (let i = 0; i < 13; i++) {
            const r = Math.floor(i / 2), s = i % 2 ? 1 : -1, x0 = head - r * 1.7, at = clamp01((x0 + 7) / 6), a = i * 0.5 + 0.4, X = x0 + (1.4 + 3.4 * Math.cos(a) - x0) * at, Y = 1.5 + s * 0.6 + (-3.6 + 2.0 * Math.abs(Math.sin(a)) - 1.5 - s * 0.6 + 1.6) * at; if (i === 12) { if (x0 > -40) put(I, used, 'mournC', X, Y + 0.7, g(X, Y), at > 0.9 ? -Math.PI / 2 : 0, CO[1], T, i, at < 0.95 ? 1 : 0); continue; }
            put(I, used, i < 4 || i % 3 ? 'mournM' : 'mournW', X, Y, g(X, Y), at > 0.95 ? -Math.PI / 2 + jit(i, 2) * 0.6 : -0.1 * at, (i % 3 ? CO : DR)[i % 5], T, i, at < 0.95 && u < 1 ? 0.8 : 0, clamp01((X + 41) / 2));
          }
          const cx = Math.min(head - 0.85, 0.7), low = smo(-8, 0.7, cx); box(0, cx, 1.5 - 6.4 * low, g(cx, 1.5) + 1.25 - 0.9 * low, 0, clamp01((cx + 40) / 2));
        }
        if (y > 1804 && y < 1991.2) { const m = y > 1920; for (let i = 0; i < 26; i++) { const dir = i % 2 ? 1 : -1, x = dir * (((T * (1 + (i % 3) * 0.1) + i * 7.7) % 90) - 45); put(I, used, 'crowdM', x, 3.2 + (i % 3) * 0.6 - (i % 2 ? 0 : 1.4), F, dir > 0 ? 0 : Math.PI, CO[i % 7], T, i, 1, clamp01((45 - Math.abs(x)) / 2)); } if (m) for (let i = 0; i < 5; i++) { const dir = i % 2 ? 1 : -1, x = dir * (((T * 6 + i * 19) % 92) - 46), k = clamp01((45 - Math.abs(x)) / 4); if (k > 0) setInst(I.auto, next(used, 'auto'), x, F, -4 - (i % 2 ? 4.4 : 0), dir > 0 ? 0 : Math.PI, k, k, ['#2f4a63', '#8a3b2e', '#d9b04a', '#e8e2d2', '#4a5a4c'][i]); } }   // two hundred years of people walking over it, not knowing
        if (y > 1991.6 && y < 1992.9) { for (let i = 0; i < 12; i++) { const x = -7.5 + (i % 5) * 5 + 1.9 * (i % 2 ? 1 : -1), yy = -7.2 + Math.floor(i / 5) * 3.4; put(I, used, 'digM', x, yy, g(x, yy) - 0.35, jit(i, 1) * 6, ['#3f6a8a', '#d9b04a', '#8a8f86', '#b8452f'][i % 4], T, i, 0, 1); } for (let i = 0; i < 44; i++) { const x = -42 + (i % 22) * 3.9 + jit(i, 1), yy = 14 + Math.floor(i / 22) * 2 + jit(i, 2); put(I, used, 'crowdM', x, yy, g(x, yy), -Math.PI / 2 + jit(i, 3) * 0.6, KID[(i * 3) % 8], T, i, 0); } }   // the people who said: stop
        if (y > 2003.6 && y < 2006.9) { for (let i = 0; i < 7; i++) box(i, -9 + i * 3.6, -4, F + 0.5, Math.PI / 2, 1.1); for (let i = 0; i < 60; i++) { const a = i * 0.62, r = 7 + (i % 4) * 1.5, x = 2 + r * 2.1 * Math.cos(a), yy = -2.4 + r * 0.95 * Math.sin(a); if (yy < -13.2 || Math.abs(yy + 4) < 1.8 && Math.abs(x - 2) < 13) continue; put(I, used, i % 3 === 0 ? 'crowdW' : 'crowdM', x, yy, F, Math.atan2(-3 - yy, 2 - x), i % 2 ? '#f6f2e6' : KID[(i * 5) % 8], T, i, 0); if (i % 4 === 0 && Math.random() < 0.6) d.glow.emit(x, yy - 0.4, F + 1.2, 0, 0, 0.1, 0.4, [2.8, 1.9, 0.8, 0.6]); } }
        if (y > 2007.5) for (let i = 0; i < 20; i++) { const a = T * 0.05 * (i % 2 ? 1 : -1) + i * 0.9, x = 17.4 + (3 + (i % 4)) * Math.cos(a) - (i % 5 === 0 ? 22 : 0), yy = -2.2 + (2.4 + (i % 4) * 0.9) * Math.sin(a); put(I, used, 'crowdM', x, yy, F + 0.2, a + (i % 2 ? 1.57 : -1.57), KID[(i * 3) % 8], T, i, 0.6); }
        d.cof.instanceMatrix.needsUpdate = true; d.glow.step(dt); trim(I, used);
      },
    },
    // St. George: X runs along the shore, the harbor is in front
    stgeorge: {
      need: [['ferry', 3], ['loco_dummy', 3], ['car_el', 9], ['car_sub', 8], ['person', mobile ? 70 : 110], ['woman', 20], ['streetcar', 2], ['carriage', 3], ['gull', 8], ['sloop', 3], ['tug', 1]], year: own('stgeorge'), S: [-43, -13, 17],
      init(d, root) { d.smk = puffs(root, 170, 0.05); d.q = 0; d.hall = root.children.find(o => /^g1906/.test(o.name || '')); },
      ferryY(tt, i) { const L = 44, u = CLOCK.war != null ? (i === 1 ? CLOCK.war : (CLOCK.war + 15 + i * 9) % L) : (tt + i * 14.6) % L; return [u < 12 ? -148 + 101.4 * (1 - (1 - u / 12) ** 1.7) : u < 27 ? -46.6 : -46.6 - 104 * ((u - 27) / 15) ** 1.8, u]; },
      update(d, T, y, I, used, dt = 0.016) {
        if (d.hall) { const k = clamp01((y - 1904.6) / 1.4); d.hall.visible = k > 0; d.hall.scale.y = Math.max(0.01, k); }
        const muni = y >= 1905.8, el = y >= 1925.5; d.q += dt * 9; const puff = d.q >= 1; if (puff) d.q = 0;
        for (let i = 0; i < 3; i++) {
          const [yy, u] = this.ferryY(T, i), k = clamp01((yy + 150) / 14), x = this.S[i]; if (k <= 0) continue;
          setInst(I.ferry, next(used, 'ferry'), x, -1.9 + Math.sin(T * 0.9 + i) * 0.12, yy, Math.PI / 2, k, k, muni ? '#f2efe4' : '#7a4a34'); if (puff) for (const s of [-4, 4]) d.smk.emit(x, yy + s, 14, 1.4, 0.8, 2.6, 6, [0.28, 0.27, 0.27, 0.34]);
          if (u > 12.5 && u < 27) for (let q = 0; q < 26; q++) { const t = u - 12.6 - q * 0.36, off = q % 2 ? 1 : -1; if (t < 0 || t > 12) continue; const wy = -15 + t * 3.9, wx = x + off * (1 + (q % 5) * 0.9) + jit(q, i) * 1.4, h = wy < -6 ? 2.0 : wy < 12 ? 0.4 : wy < 16 ? 0 : 1.1; if (wy > -6 && wy < 12.4) continue; put(I, used, q % 4 === 1 ? 'woman' : 'person', wx + (wy > 12 ? off * (wy - 12) * 0.5 : 0), Math.min(wy, 19 + (q % 3)), h, wy > 19 ? off > 0 ? 0 : Math.PI : Math.PI / 2, (q % 4 === 1 ? DR : CO)[q % 5], T, q, 1, 1 - smo(10.6, 12, t)); }
        }
        // trains wait behind the ferry house, then run down the island. Steam until 1925
        const con = el ? [['car_sub', 20.4, '#5a3f34'], ['car_sub', 20.4, '#5a3f34'], ['car_sub', 20.4, '#5a3f34']] : [['loco_dummy', 9.2, '#2c3a34'], ['car_el', 14.6, '#7a3a2c'], ['car_el', 14.6, '#7a3a2c'], ['car_el', 14.6, '#7a3a2c']];
        [[14.6, -1, 0], [25.4, 1, 21]].forEach(([yy, dir, off], q) => { const u = CLOCK.war != null ? CLOCK.war + (q ? 8 : 0) : (T + off) % 44, h = dir * (u < 9 ? -190 + 208 * (1 - (1 - u / 9) ** 2) : u < 26 ? 18 : 18 + 190 * ((u - 26) / 12) ** 2); runTrain(I, used, h, dir, yy, 0.28, con, -108, 108); if (!el && puff && Math.abs(h) < 104) d.smk.emit(h - dir * 2, yy, 5, -dir * 1.5, 0.6, 2.2, 4, [0.82, 0.81, 0.8, 0.4]); });
        for (let i = 0; i < 30; i++) { const x = -70 + (i * 4.7) % 134, yy = (i % 2 ? 19 : 29) + jit(i, 1) * 2.2; put(I, used, i % 4 === 2 ? 'woman' : 'person', x, yy, 1.1, jit(i, 2) * 6, (i % 4 === 2 ? DR : CO)[i % 5], T, i); }
        for (let i = 0; i < 2; i++) { const dir = i ? 1 : -1, x = dir * ((T * 4 + i * 80) % 216 - 108), k = clamp01((106 - Math.abs(x)) / 8); if (k > 0) setInst(I.streetcar, next(used, 'streetcar'), x, 0, 36.5 + i * 3.4, dir > 0 ? 0 : Math.PI, k, k, '#b8452f'); }
        [[-88, -90, 0.7], [76, -112, 2.3], [96, -60, 1.1]].forEach(([x, yy, a], i) => setInst(I.sloop, next(used, 'sloop'), x + Math.sin(T * 0.07 + i) * 8, -1.8, yy, a, 1.2, 1.2, '#ffffff')); setInst(I.tug, next(used, 'tug'), 60 + 30 * Math.sin(T * 0.06), -1.8, -130, Math.cos(T * 0.06) > 0 ? 0 : Math.PI, 1, 1, '#8a3b2e');
        for (let i = 0; i < 8; i++) { const a = T * 0.2 + i * 0.8; setInst(I.gull, next(used, 'gull'), 40 * Math.cos(a) - 10 + i * 5, 17 + 3 * Math.sin(T * 0.6 + i), -60 + 24 * Math.sin(a), a + 1.57, 1.7, 1.7, '#ffffff'); }
        d.smk.step(dt); trim(I, used);
      },
    },
    // Sandy Ground: the village road, the strawberry rows, and the oyster boats
    sandy: {
      need: [['person', 30, 0.08, 'men'], ['woman', 26, 0.08, 'women'], ['child', 14, 0.08, 'kids'], ['skiff', 6], ['carriage', 2], ['cow', 3], ['gull', 7], ['sloop', 2]], year: own('sandy'),
      road: x => 9 + 2.5 * Math.sin(x * 0.045), g: (x, y) => -4.4 * smo(17, 26, -(y + 2.5 * Math.sin(x * 0.06))) + 0.35 * Math.sin(x * 0.09) * Math.cos(y * 0.11) + 1.6 * smo(24, 44, y),
      init(d, root) { d.grow = root.children.map(o => { const m = /^g(\d{4})/.exec(o.name || ''); return m ? [o, +m[1]] : null; }).filter(Boolean); d.smk = puffs(root, 60, 0.02); d.q = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        for (const [o, a] of d.grow) { const u = clamp01((y - a) / 0.8), k = u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; o.visible = u > 0; o.scale.y = Math.max(0.001, k); }
        const g = this.g, R = this.road;
        const boats = y < 1916 ? 6 : 1; [[-50, -31, 0.2], [-26, -36, -0.3], [2, -30, 0.4], [18, -38, 3.0], [54, -33, 2.8], [70, -29, 3.4]].slice(0, boats).forEach(([x, yy, a], i) => setInstRoll(I.skiff, next(used, 'skiff'), x + Math.sin(T * 0.1 + i) * 1.6, -1.75 + Math.sin(T * 1.2 + i * 2) * 0.07, yy, a + Math.sin(T * 0.2 + i) * 0.12, Math.sin(T * 1.6 + i * 1.3) * 0.09, 1, ['#6b8a7a', '#8a5a3c', '#5a6f86', '#7a7a5a', '#8c3b2e', '#d9cdb0'][i]));
        for (let i = 0; i < 5; i++) { const u = (T * 0.05 + i / 5) % 1, f = u < 0.5 ? u * 2 : 2 - u * 2, yy = -32 + f * 19, x = 30 + (i % 2 ? 0.9 : -0.9) + smo(0.7, 1, f) * 6; if (y > 1836) put(I, used, 'men', x, yy, yy < -14 ? -0.25 : g(x, yy), u < 0.5 ? Math.PI / 2 : -Math.PI / 2, CO[i], T, i, 1); }   // baskets off the boats, up to the oyster house
        if (y > 1837) for (let i = 0; i < 14; i++) { const x = (i < 7 ? -22.6 : 3.4) + (i % 7) * 2.9 + jit(i, 1), yy = -7.6 + ((i * 3) % 7) * 1.25; put(I, used, i % 3 === 0 ? 'kids' : i % 3 === 1 ? 'women' : 'men', x + Math.sin(T * 0.25 + i) * 0.5, yy, g(x, yy) - 0.12, (i % 2 ? 0 : Math.PI) + Math.sin(T * 0.6 + i) * 0.5, (i % 3 === 0 ? KID : DR)[i % 5], T, i); }   // picking strawberries
        for (let i = 0; i < 14; i++) { const dir = i % 2 ? 1 : -1, x = dir * (((T * (0.9 + (i % 3) * 0.12) + i * 12.3) % 164) - 82), yy = R(x) - 0.9 + (i % 3) * 0.8, k = clamp01((82 - Math.abs(x)) / 3); if (i < (y - 1826) * 0.6) put(I, used, i % 3 ? 'men' : 'women', x, yy, g(x, yy), dir > 0 ? 0 : Math.PI, (i % 3 ? CO : DR)[i % 5], T, i, 1, k); }
        if (y > 1854.9) for (let i = 0; i < 10; i++) { const u = (T * 0.028 + i / 10) % 1, yy = 10 + u * 5, x = 13 + (i % 2 ? 0.7 : -0.7) + (1 - u) * (i % 2 ? 6 : -6); put(I, used, i % 2 ? 'women' : 'men', x, yy, g(x, yy) + 0.1, Math.PI / 2, (i % 2 ? DR : CO)[i % 5], T, i, 1, clamp01(Math.min(u, 1 - u) * 9)); }
        for (let i = 0; i < 7; i++) { const a = T * 0.8 + i * 0.9, x = -40 + 3.2 * Math.cos(a), yy = 5.2 + 1.8 * Math.sin(a); if (y > 1846) put(I, used, 'kids', x, yy, g(x, yy), a + 1.57, KID[i], T, i, 1.6); }
        for (let i = 0; i < 3; i++) { const x = 62 + i * 5, yy = -9 + (i % 2) * 3; setInst(I.cow, next(used, 'cow'), x, g(x, yy), yy, 0.6 + i * 2 + Math.sin(T * 0.14 + i) * 0.3, 1, 1, ['#7a4a30', '#efe6d6', '#4a3428'][i]); }
        { const u = (T * 2.4) % 180 - 90, k = clamp01((80 - Math.abs(u)) / 6), yy = R(u); if (k > 0) setInst(I.carriage, next(used, 'carriage'), u, g(u, yy), yy, Math.atan2(R(u + 1) - R(u - 1), 2), k, k, '#6b4a30'); }
        [[-70, -40, 0.3], [74, -41, 2.9]].forEach(([x, yy, a], i) => setInst(I.sloop, next(used, 'sloop'), x + Math.sin(T * 0.09 + i) * 4, -1.7, yy, a, 0.9, 0.9, '#ffffff'));
        for (let i = 0; i < 7; i++) { const a = T * 0.24 + i * 0.9; setInst(I.gull, next(used, 'gull'), 36 + 13 * Math.cos(a) - i * 3, 6 + 2 * Math.sin(T * 0.7 + i), -22 + 9 * Math.sin(a), a + 1.57, 1.1, 1.1, '#ffffff'); }
        d.smk.step(dt); trim(I, used);
      },
    },
    // Flushing in the snow. A letter is signed by candlelight, and later John Bowne pays for the same idea
    flushing: {
      need: [['person', 30, 0.10], ['woman', 8, 0.10], ['soldier', 4, 0.10], ['cow', 2]], year: own('flushing'),
      g: (x, y) => 0.4 * Math.sin(x * 0.12) * Math.cos(y * 0.15) * Math.min(1, Math.abs(y - 3) / 8) + 1.6 * smo(16, 30, y), path: x => -8 + 1.5 * Math.sin(x * 0.12),
      init(d, root) { d.fire = node(d, root, 'fire'); d.bowne = node(d, root, 'g1661_bowne'); d.glow = puffs(root, 90, 0.04); d.smk = puffs(root, 60, 0.03); d.q = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        const tt = cyc(T, 40), g = this.g, P = this.path, sign = y < 1660;
        d.fire.scale.y = 1 + 0.14 * Math.sin(T * 10) + 0.08 * Math.sin(T * 17); { const u = clamp01((y - 1660.6) / 0.6); d.bowne.visible = u > 0; d.bowne.scale.y = Math.max(0.001, u); }
        if (Math.random() < dt * 40) { d.glow.emit(-4.0, 4.9, 1.95, 0, 0, 0.02, 0.2, [3.2, 2.1, 0.8, 0.5]); d.glow.emit(-1.1, 4.0, 1.95, 0, 0, 0.02, 0.2, [3.2, 2.1, 0.8, 0.5]); d.glow.emit(-9.6, 5 + jit(T | 0, 1), 1.0, 0.1, 0, 0.2, 0.3, [3.4, 1.5, 0.4, 0.45]); }
        d.q += dt * 5; if (d.q >= 1) { d.q = 0; d.smk.emit(-10.6, 5, 11.4, 0.6, 0.3, 1.3, 5, [0.8, 0.8, 0.82, 0.36]); if (y > 1661.3) d.smk.emit(29.6, 5, 8.2, 0.6, 0.3, 1.3, 5, [0.8, 0.8, 0.82, 0.36]); }
        const HX = 0.34;
        if (sign) {   // one after another they come up to the table and sign
          put(I, used, 'person', -5.4, 5.1, HX, -0.4, '#38424d', T, 0);
          for (let i = 0; i < 16; i++) { const t0 = 3 + i * 1.75, wait = [1.4 + (i % 5) * 0.85 - (i > 9 ? 0.4 : 0), 2.4 + Math.floor(i / 5) * 1.5 + jit(i, 2) * 0.3], after = [-8.2 + (i % 6) * 1.15, 7.4 + Math.floor(i / 6) * 0.95]; const w = walk([[t0, ...wait], [t0 + 1.1, -2.3, 3.0], [t0 + 2.1, -2.3, 3.0], [t0 + 3.6, -6.0, 3.0], [t0 + 4.8, ...after]], tt), at = tt > t0 + 1.1 && tt < t0 + 2.1; put(I, used, 'person', w.x, w.y, HX, at ? Math.PI / 2 : w.go ? w.yaw : tt < t0 ? Math.PI * 0.9 : -0.9, CO[(i * 3) % 7], T, i, w.go); }
          put(I, used, 'woman', -8.4, 6.0, HX, 2.8, DR[2], T, 1); put(I, used, 'woman', 3.8, 7.6, HX, -2.2, DR[1], T, 2);
        } else {
          put(I, used, 'person', -5.4, 5.1, HX, -0.4, '#38424d', T, 0); put(I, used, 'woman', -8.4, 6.0, HX, 2.8, DR[2], T, 1);
          if (y > 1661.4) {   // neighbors come to pray at the Bownes'; soldiers come for John Bowne; in 1664 he walks home
            const t0 = CLOCK.t ?? 99, take = clamp01((t0 - 26.4) / 6);
            for (let i = 0; i < 8; i++) { const u = clamp01((t0 - 21.6 - i * 0.45) / 3.2), x = 16 + u * 8, yy = -7 + u * 7.4; if (t0 < 26) put(I, used, i % 3 === 1 ? 'woman' : 'person', x, yy, g(x, yy) * (1 - u) + 0.1, 0.75, (i % 3 === 1 ? DR : CO)[i % 5], T, i, u < 1 ? 1 : 0, smo(0, 0.1, u) * (1 - smo(0.92, 1, u))); }
            if (t0 > 25.4 && t0 < 33.4) { const back = x => [x, P(x) + 0.4], X = 24 - take * 34, [bx, by] = take < 0.12 ? [24, 0.4 - take * 50] : back(X); put(I, used, 'person', bx, by, g(bx, by), Math.PI, '#5a4632', T, 3, take > 0 ? 1 : 0); for (let i = 0; i < 3; i++) put(I, used, 'soldier', bx + [1.6, -1.6, 0.4][i], by + [0.6, 0.6, -1.2][i], g(bx, by), Math.PI, '#c98a3a', T, i, take > 0 ? 1 : 0); put(I, used, 'woman', 22.6, 0.2, 0.1, -2.4, '#6d7f8c', T, 4); }
            if (t0 >= 33.4) { const u = clamp01((t0 - 34) / 5), x = -14 + u * 37.6, yy = u < 0.8 ? P(x) : P(x) + (u - 0.8) * 5 * (0.4 - P(x)); put(I, used, 'person', x, yy, g(x, yy), u < 0.8 ? 0 : 0.9, '#5a4632', T, 3, u < 1 ? 1 : 0); put(I, used, 'woman', 24.6, 0.3, 0.1, -2.6, '#6d7f8c', T, 4); }
          }
        }
        for (let i = 0; i < 7; i++) { const dir = i % 2 ? 1 : -1, x = dir * (((T * 0.9 + i * 11.7) % 78) - 39), yy = P(x) + (i % 2 ? 0.6 : -0.5), k = clamp01((39 - Math.abs(x)) / 2.5); put(I, used, i % 3 === 0 ? 'woman' : 'person', x, yy, g(x, yy), dir > 0 ? 0 : Math.PI, CO[(i * 2) % 7], T, i, 1, k); }
        [[-34, -13, 0.6], [-30, -15, 2.4]].forEach(([x, yy, a], i) => setInst(I.cow, next(used, 'cow'), x, g(x, yy), yy, a, 1, 1, ['#7a4a30', '#efe6d6'][i])); d.glow.step(dt); d.smk.step(dt); trim(I, used);
      },
    },
    // the Marine Air Terminal. The runway is the water
    clipper: {
      need: [['clipper', 2], ['person', mobile ? 90 : 150, 0.02], ['lady', 26, 0.02, 'woman'], ['auto', 8], ['gull', 5]], LEN: 48,
      init(d, root) {
        d.spray = puffs(root, 200, 0.05); d.q = 0; const m = new THREE.MeshStandardMaterial({ color: 0x2b2826, roughness: 0.6 });
        d.props = [5.6, 11.4, -5.6, -11.4].map(y => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.6, 0.36), m); p.userData.y = y; root.add(p); return p; }); d.hub = new THREE.Object3D(); root.add(d.hub); d.e = new THREE.Euler(); d.v = new THREE.Vector3();
      },
      // where the plane is: [x, y, height, heading, nose up, speed of the propellers]
      at(t) {
        if (t < 13) return [0, -69, 0, 0, 0, smo(10.5, 13, t)];
        if (t < 21) { const u = (t - 13) / 8, a = u * Math.PI; return [0 + 26 * Math.sin(a) - 96 * smo(0.3, 1, u), -69 - 34 * (1 - Math.cos(a)) / 2 * 1.0, 0, -a, 0, 1]; }
        if (t < 23.5) { const u = (t - 21) / 2.5; return [-96 - 8 * Math.sin(u * Math.PI), -103 + 6 * u, 0, -Math.PI - u * Math.PI, 0, 1]; }
        const u = t - 23.5, x = -96 + 2.3 * u * u, air = Math.max(0, u - 7.4); return [x, -97, Math.max(0, 1.05 * air * air), -2 * Math.PI, 0.06 * smo(3, 7, u) + 0.1 * smo(7, 9, u), 1];
      },
      update(d, T, y, I, used, dt = 0.016) {
        const t = CLOCK.war ?? (T % this.LEN), q = this.at(t), [x, yy, h, a, up, sp] = q, gone = t > 37.5, bob = h > 0 ? 0 : Math.sin(T * 1.1) * 0.12, i0 = next(used, 'clipper');
        d.e.set(0, a, up, 'YXZ'); d.hub.position.set(x, -1.0 + h + bob, -yy); d.hub.rotation.copy(d.e); d.hub.updateMatrix(); if (gone) hideInst(I.clipper, i0); else { d.hub.scale.setScalar(1); I.clipper.setMatrixAt(i0, d.hub.matrix); }
        d.props.forEach((p, i) => { p.visible = !gone; d.v.set(8.0, 6.35, -p.userData.y).applyMatrix4(d.hub.matrix); p.position.copy(d.v); p.rotation.copy(d.e); p.rotateX(T * 34 * sp + i); });
        setInst(I.clipper, next(used, 'clipper'), 112, -1.0 + Math.sin(T * 0.9 + 2) * 0.12, -48, Math.PI * 0.94, 1, 1);
        // passengers walk out along the dock and step onto the little wing
        for (let i = 0; i < 9; i++) { const u = clamp01((t - 1.5 - i * 0.7) / 6.2), p = u < 0.8 ? u / 0.8 : 1, yy2 = -4 - p * 55, x2 = u > 0.8 ? (u - 0.8) * 5 * 2.4 : 0; put(I, used, i % 3 === 1 ? 'woman' : 'person', x2 + (i % 2 ? 0.5 : -0.5), yy2, yy2 < -19 ? -0.2 : 0, -Math.PI / 2, i % 3 === 1 ? ['#b8452f', '#3f6a8a', '#d9b04a'][i % 3] : CO[i % 7], T, i, u < 1 ? 1 : 0, u < 1 ? 1 : 0); }
        const n = mobile ? 78 : 138; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, X = s * (5 + (i >> 1) * 1.45 % 72 + jit(i, 1)), Y = -16.6 + (i % 5) * 1.5 + jit(i, 2) * 0.6, look = Math.atan2(yy - Y, x - X); put(I, used, i % 6 === 3 ? 'woman' : 'person', X, Y, t > 26 && t < 36 ? Math.max(0, Math.sin(T * 5 + i)) * 0.16 : 0, look, i % 6 === 3 ? ['#b8452f', '#3f6a8a', '#d9b04a', '#7a9a6a'][i % 4] : CO[i % 7], T, i); }   // tens of thousands came to watch
        for (let i = 0; i < 6; i++) { const X = -40 + i * 15; setInst(I.auto, next(used, 'auto'), X, 0, 58, 0, 1, 1, ['#26272a', '#3a4a5c', '#6a2f2a', '#4a4438', '#26404a', '#8a7a5a'][i]); }
        if (!gone && sp > 0.3 && h < 1.5 && t > 13) { d.q += dt * (t > 24 ? 90 : 22); while (d.q >= 1) { d.q--; const s = Math.random() < 0.5 ? 1 : -1, b = -6 - Math.random() * 10, c = Math.cos(a), si = Math.sin(a), v = t > 24 ? 6 : 1.5; d.spray.emit(x + b * c - s * 2.4 * si, yy + b * si + s * 2.4 * c, -1.6, -c * v - s * si * 3, -si * v + s * c * 3, t > 24 ? 2.6 : 0.6, 1.5, [0.97, 0.99, 1, 0.55]); } }
        for (let i = 0; i < 5; i++) { const b = T * 0.2 + i * 1.3; setInst(I.gull, next(used, 'gull'), 50 * Math.cos(b), 18 + 3 * Math.sin(T * 0.6 + i), -40 + 20 * Math.sin(b), b + 1.57, 1.8, 1.8, '#ffffff'); }
        d.spray.step(dt); trim(I, used);
      },
    },
    // 107th Street, Corona. Kids run over when they hear the horn
    satchmo: {
      need: [['child', 22, 0.06], ['person', 14, 0.06, 'person', true], ['lady', 5, 0.08, 'woman'], ['auto', 9], ['gull', 3]],
      init(d, root) { d.pops = node(d, root, 'pops'); d.truck = node(d, root, 'truck'); d.pops.position.set(3.1, 1.2, -3.35); d.notes = puffs(root, 90, 0.0011); d.q = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        const t = CLOCK.war ?? (T % 44), play = t < 21, tx = t < 21 ? -60 : -60 + 55.5 * (1 - (1 - clamp01((t - 21) / 5)) ** 2), leave = t > 41 ? (t - 41) ** 2 * 3 : 0;
        d.pops.rotation.set(play ? -0.12 - 0.1 * Math.sin(T * 3.1) : 0, play ? Math.sin(T * 0.9) * 0.3 : -0.2, 0); d.truck.visible = t > 21 && tx + leave < 38; d.truck.position.set(tx + leave, 0, 7.0); const s = 1; d.truck.scale.setScalar(s);
        if (play) { d.q += dt * 5; while (d.q >= 1) { d.q--; d.notes.emit(3.2, 2.0, 2.5, (Math.random() - 0.5) * 1.6, -1.0 - Math.random(), 0.8 + Math.random() * 0.7, 2.4, [[1, 0.72, 0.2, 1], [0.95, 0.35, 0.25, 1], [0.3, 0.6, 0.95, 1]][Math.random() * 3 | 0]); } }
        const N = 16, seat = [[4.05, 3.0, 0.8], [2.6, 2.75, 0.6], [4.2, 2.6, 0.6], [3.4, 2.3, 0.4]];
        for (let i = 0; i < N; i++) {
          const t0 = 1.4 + i * 0.55, from = i % 2 ? [38, -2 - (i % 3)] : [-38, -2 - (i % 3)], spot = i < 4 ? seat[i] : [3.2 + Math.cos(3.5 + i * 0.32) * (3.2 + (i % 3)), 1.0 + Math.sin(3.5 + i * 0.32) * (1.6 + (i % 3) * 0.8), 0], go = 24.6 + i * 0.22, q = [tx - 3.4 + (i % 8) * 0.95, -5.2 + Math.floor(i / 8) * 1.0];
          const w = t < go ? walk([[t0, ...from], [t0 + 5.2, spot[0], spot[1]], [go, spot[0], spot[1]]], t) : walk([[go, spot[0], spot[1]], [go + 2.2, ...q], [60, ...q]], t), sit = i < 4 && t > t0 + 5.2 && t < go, dance = !w.go && !sit && play;
          put(I, used, 'child', w.x, w.y, (sit ? spot[2] - 0.35 : 0) + (dance ? Math.abs(Math.sin(T * 4.6 + i)) * 0.12 : 0), w.go ? w.yaw : t < go ? Math.atan2(3.2 - w.y, 3.1 - w.x) + (dance ? Math.sin(T * 2.3 + i) * 0.5 : 0) : -Math.PI / 2, KID[i % 8], T, i, w.go * 1.6);
        }
        put(I, used, 'woman', 3.6, 3.75, 1.2, -Math.PI / 2 - 0.2, '#c9506a', T, 0);   // Lucille, at the door
        [[-9.5, 3.4, 0], [-14, 3.2, 1], [11.6, 3.4, 0], [17, 3.3, 1], [22, 3.3, 0], [-21, 3.2, 0]].forEach(([x, yy, w], i) => put(I, used, w ? 'woman' : 'person', x, yy, 0.35, Math.atan2(3 - yy, 3 - x), (w ? DR : KID)[i % 5], T, i));
        for (let i = 0; i < 6; i++) { const dir = i % 2 ? 1 : -1, x = dir * (((T * 0.9 + i * 13) % 76) - 38), k = clamp01((38 - Math.abs(x)) / 2); put(I, used, 'person', x, -3.6 - (i % 2) * 0.7, 0, dir > 0 ? 0 : Math.PI, CO[i], T, i, 1, k); }
        [[-30, -6.4], [-22, -6.4], [16, -6.4], [25, -6.4], [-12, -14.4], [8, -14.4], [29, -14.4]].forEach(([x, yy], i) => setInst(I.auto, next(used, 'auto'), x, 0, yy, yy < -10 ? Math.PI : 0, 1, 1, ['#2f6fb0', '#b8452f', '#4f8a6a', '#e8e2d2', '#d9b04a', '#3a4a5c', '#8a5a7a'][i]));
        d.notes.step(dt); trim(I, used);
      },
    },
  };
}
