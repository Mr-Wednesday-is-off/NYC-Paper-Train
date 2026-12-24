// More animated scenes and what moves inside the neighborhood miniatures. Same helpers as scenes.js.
import { CLOCK } from './scenes.js';

export function moreMiniatures2(H) {
  const { THREE, setInst, setInstRoll, hideInst, runTrain, puffs, clamp01, smooth, mobile, look } = H;
  const next = (used, nm) => { const i = used[nm] = used[nm] || 0; used[nm] = i + 1; return i; };
  const trim = (I, used, list) => { for (const nm of list) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i); };
  const fade = (x, a, b, w = 6) => clamp01(Math.min(x - a, b - x) / w);
  const own = id => y => CLOCK[id] ?? y;                      // a scene can run its miniature through the years by itself
  const CARS_OLD = ['#2a2a2e', '#3a3330', '#4b2a26', '#25324a'], CARS_NEW = ['#b03a2e', '#2e5a8a', '#e3c04a', '#3d7a5a', '#dcd6c8', '#2a2a2e', '#8a8f94'];
  const TAGS = ['#d9493b', '#3f7fc4', '#e0b13a', '#7a4fa8', '#3f9a68', '#d8708f', '#4aa3a8', '#c86b2e', '#8896a0'];
  // which cars ran on the IRT's elevated lines, and their color: [model, length, color for car i]
  const irt = y => y < 1949 ? ['car_sub', 16.2, () => '#34443b'] : y < 1970 ? ['car_sub', 16.2, () => '#7b2c25'] : y < 1986 ? ['car_sub', 16.2, i => TAGS[(i * 7 + 2) % TAGS.length]] : y < 2002 ? ['car_sub', 16.2, () => '#93302a'] : ['car_modern', 16.6, () => '#c8352b'];
  const consist = (y, n, seed = 0) => { const [nm, len, col] = irt(y); return Array.from({ length: n }, (_, i) => [nm, len, col(i + seed)]); };
  // cars along X in a lane: [y, dir, speed, spacing, offset]
  const traffic = (I, used, T, y, lanes, lo, hi, n = 3) => { const car = y < 1946 ? 'flivver' : 'auto', CC = y < 1946 ? CARS_OLD : CARS_NEW, span = hi - lo; lanes.forEach(([yy, dir, sp, off], L) => { for (let i = 0; i < n; i++) { const u = (((T * sp + i * span / n + off) % span) + span) % span, x = dir > 0 ? lo + u : hi - u, k = fade(x, lo, hi), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, x, 0.06, yy, dir > 0 ? 0 : Math.PI, k, k, CC[(i * 3 + L * 2) % CC.length]); } }); };
  const parked = (I, used, y, list) => { const car = y < 1946 ? 'flivver' : 'auto', CC = y < 1946 ? CARS_OLD : CARS_NEW; list.forEach(([x, yy, a], i) => setInst(I[car], next(used, car), x, 0.06, yy, a || 0, 1, 1, CC[(i * 5 + 1) % CC.length])); };
  // like setInst, with a nose-up pitch as well: for whales and sinking subway cars
  const E3 = new THREE.Euler(0, 0, 0, 'YZX'), Q3 = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), M3 = new THREE.Matrix4(), C3 = new THREE.Color(), P3C = new THREE.Color();
  const setInst3 = (m, i, x, h, y, yaw, pitch, roll, s, color) => { E3.set(roll, yaw, pitch); Q3.setFromEuler(E3); P3.set(x, h, -y); S3.setScalar(Math.max(1e-5, s)); M3.compose(P3, Q3, S3); m.setMatrixAt(i, M3); if (color != null) m.setColorAt(i, C3.set(color)); };
  // see-through water: a surface at height 0 and tinted sheets on the open sides of the block
  const seaBox = (root, x0, x1, y0, y1, dep) => {
    const mk = (g, o, c = 0x6fa9bb) => { const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.25, side: THREE.DoubleSide, depthWrite: false })); q.renderOrder = 4; root.add(q); return q; };
    const top = mk(new THREE.PlaneGeometry(x1 - x0, y1 - y0), 0.42); top.rotation.x = -Math.PI / 2; top.position.set((x0 + x1) / 2, 0, -(y0 + y1) / 2);
    const fr = mk(new THREE.PlaneGeometry(x1 - x0, dep), 0.2, 0x3f8096); fr.position.set((x0 + x1) / 2, -dep / 2, -y0);
    for (const x of [x0, x1]) { const s = mk(new THREE.PlaneGeometry(y1 - y0, dep), 0.2, 0x3f8096); s.rotation.y = Math.PI / 2; s.position.set(x, -dep / 2, -(y0 + y1) / 2); }
  };
  // a school of little fish turning round a point, opening up when something big comes through
  const school = (I, used, T, n, cx, cy, cz, R, open, s, col) => { for (let i = 0; i < n; i++) { const a = T * (0.5 + (i % 7) * 0.05) + i * 2.399, v = ((i * 0.618) % 1) * 2 - 1, r = R * Math.sqrt(1 - v * v * 0.8) * (0.55 + 0.45 * ((i * 0.377) % 1)) * (1 + open * 1.2); setInst3(I.fish, next(used, 'fish'), cx + r * Math.cos(a), cz + v * R * 0.55 * (1 + open * 0.7) + 0.3 * Math.sin(T * 2 + i), cy + r * Math.sin(a) * 0.8, a + Math.PI / 2, 0.15 * Math.sin(T * 3 + i), 0, s * (0.85 + 0.3 * ((i * 0.71) % 1)), typeof col === 'string' ? col : col[i % col.length]); } };
  const keys = (K, u) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = clamp01((u - a[0]) / (b[0] - a[0])), e = k * k * (3 - 2 * k); return a.map((v, j) => v + (b[j] - v) * (j < 5 ? k * 0.5 + e * 0.5 : e)); };
  // where the retired cars came to rest: x, y, yaw, pitch, roll, the year each one went down
  const WRECKS = [[-52, -14, 0.3, 0.02, 0.1, 2001.64], [-34, -24, -0.5, 0.06, -0.12, 2001.64], [-38, -6, 1.2, -0.05, 0.3, 2001.64], [-12, -20, 0.1, 0.03, 0.06, 2001.7], [4, -30, 0.7, 0.0, -0.4, 2001.8], [-20, 2, -0.2, 0.05, 1.5, 2002], [26, -26, -0.35, 0.02, 0.1, 2002.2], [40, -10, 0.9, -0.06, 0.2, 2002.4], [22, 4, 0.15, 0.04, -1.45, 2002.6], [-66, 10, -0.8, 0.02, 0.1, 2002.8], [-46, 18, 0.05, 0.05, 0.2, 2002.9], [4, 18, 1.4, 0, -0.15, 2003], [44, 22, -0.4, 0.03, 0.1, 2003.1], [70, 26, 0.3, 0, 0.35, 2003.2], [-30, -13, 0.42, 0.19, 0.1, 2003.3]];
  return {
    armory: {
      need: [['car_sub', 12], ['car_modern', 12], ['flivver', 10], ['auto', 10]], year: own('armory'),
      update(d, T, y, I, used) {
        const LO = -18, HI = 96;                             // the 4 crosses at the corner of Jerome Avenue, running along +Y
        for (const [dir, x, off] of [[1, 88.1, 4], [-1, 95.9, 21]]) {
          const C = consist(y, 6, off), t = (T + off) % 36, L = 6 * C[0][1], stop = dir > 0 ? 92 : -10, far = 240;
          const head = t < 9 ? stop - dir * 220 * (1 - t / 9) ** 2 : t < 16 ? stop : t < 27 ? stop + dir * far * ((t - 16) / 11) ** 2 : null;
          if (head == null) continue;
          C.forEach(([nm, len, col], i) => { const yy = head - dir * (i + 0.5) * len, k = fade(yy, LO, HI, 7); const q = next(used, nm); if (k <= 0) hideInst(I[nm], q); else setInst(I[nm], q, x, 9.0, yy, dir > 0 ? Math.PI / 2 : -Math.PI / 2, k, 1, col); });
        }
        traffic(I, used, T, y, [[-11.4, 1, 9, 0], [-5.6, -1, 8, 40]], -131, 131, 3);
        for (let i = 0; i < 3; i++) { const car = y < 1946 ? 'flivver' : 'auto', u = (T * 7 + i * 38) % 114, dir = i % 2 ? 1 : -1, yy = dir > 0 ? LO + u : HI - u, k = fade(yy, LO, HI, 5), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, 92 - dir * 3, 0.06, yy, dir * Math.PI / 2, k, k, (y < 1946 ? CARS_OLD : CARS_NEW)[i]); }
        trim(I, used, ['car_sub', 'car_modern', 'flivver', 'auto']);
      },
    },
    jerome: {
      need: [['car_sub', 30], ['car_modern', 30], ['flivver', 14], ['auto', 16], ['carriage', 2]], year: own('jerome'),
      update(d, T, y, I, used) {
        const LO = -130, HI = 130, n = mobile ? 7 : 10;
        for (const [dir, yy, off] of [[1, -3.9, 0], [-1, 3.9, 15]]) {
          const C = consist(y, n, off), L = n * C[0][1], t = (T + off) % 30, stop = dir > 0 ? 57 : 33;   // the head of the train, in its own direction
          const head = t < 8 ? stop - 300 * (1 - t / 8) ** 2 : t < 14 ? stop : t < 25 ? stop + 420 * ((t - 14) / 11) ** 2 : null;
          if (head != null) runTrain(I, used, head, dir, yy, 9.0, C, LO, HI);
        }
        if (y > 1923) { const t = (T + 9) % 52; if (t < 11) runTrain(I, used, -130 + t * 40, 1, 0, 9.0, consist(y, n, 5), LO, HI); }   // an express on the middle track
        if (y < 1923) { for (let i = 0; i < 2; i++) { const u = (T * 3 + i * 120) % 260, x = i ? 130 - u : -130 + u, k = fade(x, LO, HI); if (k > 0) setInst(I.carriage, next(used, 'carriage'), x, 0.05, i ? 2.6 : -2.6, i ? Math.PI : 0, k, k, '#5a4632'); } traffic(I, used, T, y, [[-2.6, 1, 8, 60]], LO, HI, 1); }
        else { traffic(I, used, T, y, [[-2.7, 1, 7, 0], [2.7, -1, 6, 50]], LO, HI, 3); parked(I, used, y, [[-116, 8.1], [-92, 8.1], [-70, 8.1], [-50, 8.1], [24, 8.1], [48, 8.1], [66, 8.1], [98, 8.1], [-84, -8.1], [84, -8.1]]); }
        trim(I, used, ['car_sub', 'car_modern', 'flivver', 'auto', 'carriage']);
      },
    },
    poe: {
      need: [['carriage', 1], ['gull', 3], ['flivver', 3], ['auto', 3]], year: own('poe'),
      init(d, root) { d.smoke = puffs(root, 40, 0.012); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        if (y < 1913.86) { const u = (T * 1.8) % 140, x = -56 + u, k = fade(x, -46, 46, 4); if (k > 0) setInst(I.carriage, next(used, 'carriage'), x, 0.08, -14.6, 0, k, k, '#3a2f28'); }
        else traffic(I, used, T, y, [[-16.2, 1, 5, 0], [-12.9, -1, 4.6, 30]], -46, 46, 1);
        for (let i = 0; i < 3; i++) { const a = T * (0.34 + i * 0.05) + i * 2.1, rx = 9 + i * 4, ry = 6 + i * 2.6, x = 1 + rx * Math.cos(a), yy = 5 + ry * Math.sin(a); setInstRoll(I.gull, next(used, 'gull'), x, 8.6 + i * 1.1 + Math.sin(T * 0.8 + i) * 0.8, yy, Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)), 0.35 + 0.18 * Math.sin(T * 5 + i), 1.0, '#17181b'); }
        d.e += dt * (look.L.snow > 0.15 || y < 1850 ? 4 : 0); while (d.e > 1) { d.e--; d.smoke.emit(-0.6, 3.2, 7.9, 0.25, 0.1, 0.7, 3.4, [0.86, 0.86, 0.88, 0.42]); }
        d.smoke.step(dt);
        for (const o of d.parts || []) if (o.name.startsWith('v_bloom')) o.visible = y < 1913.86 && look.L.snow < 0.15 && (y % 1 > 0.25 && y % 1 < 0.75);
        trim(I, used, ['carriage', 'gull', 'flivver', 'auto']);
      },
    },
    arthur: {
      need: [['flivver', 14], ['auto', 14], ['carriage', 2]], year: own('arthur'),
      init(d, root) { d.steam = puffs(root, 30, 0.012); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        if (y < 1941.82) { const u = (T * 1.6) % 236, x = -118 + u, k = fade(x, -111, 111); if (k > 0) setInst(I.carriage, next(used, 'carriage'), x, 0.05, -2.2, 0, k, k, '#6b4a2e'); }
        else { traffic(I, used, T, y, [[-2.2, 1, 5, 0]], -111, 111, 3); parked(I, used, y, [[-98, 3.6], [-84, 3.6], [-66, 3.6], [-34, 3.6], [8, 3.6], [22, 3.6], [44, 3.6], [-90, -7.6], [-40, -7.6], [30, -7.6], [84, -7.6]]); }
        d.e += dt * 3; while (d.e > 1) { d.e--; d.steam.emit(-52.4, 27, 17, 0.3, 0.2, 1.1, 3, [0.95, 0.95, 0.93, 0.45]); }
        d.steam.step(dt);
        trim(I, used, ['flivver', 'auto', 'carriage']);
      },
    },
    belden: {
      need: [['gull', 12], ['sloop', 5], ['auto', 14]],
      update(d, T, y, I, used) {
        for (let i = 0; i < 12; i++) { const w = 0.3 + (i % 5) * 0.05, a = T * w * (i % 2 ? 1 : -1) + i * 1.7, rx = 9 + (i % 4) * 7, ry = 6 + (i % 3) * 5, cx = [20, 60, -30, 96][i % 4], cy = [-16, -30, -26, -30][i % 4], s = i % 2 ? 1 : -1, x = cx + rx * Math.cos(a), yy = cy + ry * Math.sin(a); setInstRoll(I.gull, next(used, 'gull'), x, 6 + (i % 5) * 1.7 + Math.sin(T * 0.9 + i) * 1.2, yy, Math.atan2(s * ry * Math.cos(a), -s * rx * Math.sin(a)), s * 0.3 + 0.2 * Math.sin(T * 6 + i), 1.5, i % 5 === 4 ? '#c9cdd2' : '#ffffff'); }
        [[-78, -44, 30, 8, 0.02, 0.62, 0], [20, -46, 46, 9, 0.016, 0.8, 2.2], [92, 16, 14, 24, 0.018, 0.56, 4], [-96, 6, 12, 30, 0.017, 0.5, 1.1], [58, -52, 40, 6, -0.02, 0.6, 5]].forEach(([cx, cy, rx, ry, w, s, p]) => { const a = T * w * 2 + p, q = Math.sign(w), x = cx + rx * Math.cos(a), yy = cy + ry * Math.sin(a); setInstRoll(I.sloop, next(used, 'sloop'), x, -2.3 + Math.sin(T * 1.1 + p) * 0.12, yy, Math.atan2(q * ry * Math.cos(a), -q * rx * Math.sin(a)), 0.1 * Math.sin(T * 0.7 + p), s, null); });
        parked(I, used, y, [[-56, 25, 1.571], [-48, 25, 1.571], [-44, 25, 1.571], [-32, 25, 1.571], [-24, 25, 1.571], [-20, 25, 1.571], [12, 25, 1.571], [20, 25, 1.571], [24, 25, 1.571], [36, 25, 1.571], [44, 25, 1.571]]);
        const u = (T * 4) % 60; setInst(I.auto, next(used, 'auto'), 1.6, 0.08, 49 - u * 0.62, -Math.PI / 2, fade(49 - u * 0.62, 11, 49, 4), 1, '#d8c23a');
        trim(I, used, ['gull', 'sloop', 'auto']);
      },
    },
    gwb: {
      need: [['flivver', 26], ['auto', 44], ['tug', 1], ['sloop', 2], ['gull', 7]], year: own('gwb'),
      update(d, T, y, I, used) {
        const LO = -130, HI = 118, car = y < 1946 ? 'flivver' : 'auto', CC = y < 1946 ? CARS_OLD : CARS_NEW, n = y < 1946 ? 3 : 4;
        const lane = (yy, z, dir, sp, L) => { for (let i = 0; i < n; i++) { const u = (((T * sp + i * 248 / n + L * 23) % 248) + 248) % 248, x = dir > 0 ? LO + u : HI - u, k = fade(x, LO, HI, 5), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, x, z, yy, dir > 0 ? 0 : Math.PI, k, k, CC[(i * 3 + L) % CC.length]); } };
        if (y >= 1931.8) [[-13, 1], [-9, 1], [-5, 1], [5, -1], [9, -1], [13, -1]].forEach(([o, dir], L) => lane(26 + o, 65.05, dir, 15 + L % 3 * 2, L));
        if (y >= 1962.65) [[-10, 1], [-5, 1], [5, -1], [10, -1]].forEach(([o, dir], L) => lane(26 + o, 55.5, dir, 14 + L % 2 * 3, L + 7));
        { const u = (T * 2.4) % 150; const yy = -56 + u, k = fade(yy, -46, 60, 9); if (k > 0) setInst(I.tug, next(used, 'tug'), -74, -2.4, yy, Math.PI / 2, 0.8 * k, 0.8 * k, '#8c2f28'); }
        [[-96, 8, 16, 34, 0.03, 0.55, 0], [-44, -14, 9, 24, -0.03, 0.4, 2]].forEach(([cx, cy, rx, ry, w, s, p]) => { const a = T * w * 2 + p, q = Math.sign(w); setInstRoll(I.sloop, next(used, 'sloop'), cx + rx * Math.cos(a), -2.2, cy + ry * Math.sin(a), Math.atan2(q * ry * Math.cos(a), -q * rx * Math.sin(a)), 0.08 * Math.sin(T + p), s, null); });
        for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, a = s * T * (0.3 + i * 0.03) + i, rx = 8 + i * 4, ry = 6 + i * 3, x = -13 + rx * Math.cos(a), yy = -18 + ry * Math.sin(a); setInstRoll(I.gull, next(used, 'gull'), x, 12 + i * 3 + Math.sin(T + i) * 1.5, yy, Math.atan2(s * ry * Math.cos(a), -s * rx * Math.sin(a)), s * 0.3 + 0.2 * Math.sin(T * 6 + i), 1.5, '#ffffff'); }
        for (const o of d.parts || []) if (o.name.startsWith('u_flag')) o.visible = y >= 1948 && (y % 1 > 0.48 && y % 1 < 0.54 || CLOCK.gwb != null);
        trim(I, used, ['flivver', 'auto', 'tug', 'sloop', 'gull']);
      },
    },
    lake: {
      need: [['rowboat', 9], ['person', 46], ['carriage', 4], ['gull', 5]], year: own('lake'),
      update(d, T, y, I, used) {
        const ice = look.L.snow > 0.15 && y < 1951;           // the Lake froze hard enough to skate on, most winters
        for (const o of d.parts || []) if (o.name.startsWith('ice_')) o.visible = ice;
        if (!ice && look.L.snow < 0.15) for (let i = 0; i < (y < 1870 ? 4 : 9); i++) { const s = i % 2 ? 1 : -1, w = (0.012 + (i % 4) * 0.004) * s, a = T * w * 4 + i * 1.9, cx = [-60, 34, -14, 66, -84, 10, 48, -36, 88][i], cy = [-46, -54, -34, -38, -58, -60, -26, -60, -58][i], rx = 15 + (i % 3) * 6, ry = 6 + (i % 2) * 3, x = cx + rx * Math.cos(a), yy = cy + ry * Math.sin(a), pull = Math.sin(T * 1.6 + i); setInstRoll(I.rowboat, next(used, 'rowboat'), Math.max(-108, Math.min(108, x)), -1.38 + 0.03 * Math.sin(T * 1.3 + i), yy, Math.atan2(s * ry * Math.cos(a), -s * rx * Math.sin(a)) + 0.04 * pull, 0.03 * Math.sin(T * 1.1 + i), 1.15, ['#6a4a9a', '#4f8fc4', '#b8452f', '#e3c04a', '#3f7a55', '#d8708f'][i % 6]); }
        if (ice) for (let i = 0; i < 46; i++) { const s = i % 3 ? 1 : -1, w = (0.1 + (i % 7) * 0.02) * s, a = T * w + i * 2.4, cx = -78 + (i * 37) % 156, cy = -46 + (i * 13) % 22, rx = 9 + (i % 5) * 5, ry = 5 + (i % 4) * 2.4; setInstRoll(I.person, next(used, 'person'), Math.max(-108, Math.min(108, cx + rx * Math.cos(a))), -1.22, cy + ry * Math.sin(a), Math.atan2(s * ry * Math.cos(a), -s * rx * Math.sin(a)), s * 0.14 + 0.1 * Math.sin(T * 2.6 + i), 1, ['#7a2f2a', '#2f3f5a', '#3f5a3f', '#5a4632', '#8a8578', '#c8b28c'][i % 6]); }
        if (y < 1912 || y > 1965) for (let i = 0; i < 3; i++) { const u = (T * 2.2 + i * 90) % 236, x = i % 2 ? 118 - u : -118 + u, k = fade(x, -110, 110); if (k > 0) setInst(I.carriage, next(used, 'carriage'), x, 6.5, i % 2 ? 52 : 49.4, i % 2 ? Math.PI : 0, k, k, ['#2f2a26', '#7a2f2a', '#e8e2d2'][i]); }
        for (let i = 0; i < 5; i++) { const a = T * (0.03 + i * 0.006) + i * 1.3, x = 44 + i * 9 + 5 * Math.cos(a), yy = -24 + 3 * Math.sin(a); if (!ice) setInst(I.gull, next(used, 'gull'), x, -1.2, yy, Math.atan2(3 * Math.cos(a), -5 * Math.sin(a)), 0.55, 0.9, i % 2 ? '#6b5a44' : '#3f6a4a'); }
        trim(I, used, ['rowboat', 'person', 'carriage', 'gull']);
      },
    },
    pond: {
      need: [['carriage', 5], ['flivver', 9], ['auto', 9], ['gull', 7]], year: own('pond'),
      init(d, root) { d.fog = puffs(root, 90, 0.085); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        d.e += dt * (look.L.fog > 0.3 ? 9 : 0); while (d.e > 1) { d.e--; d.fog.emit(-112 + Math.random() * 224, 58 + Math.random() * 16, 62 + Math.random() * 66, 2.2, 0, -0.2, 9, [0.83, 0.84, 0.86, 0.62]); }   // low cloud that swallows the tops of the towers
        d.fog.step(dt);
        const LO = -112, HI = 112;
        if (y < 1912) for (let i = 0; i < 5; i++) { const u = (T * 2.6 + i * 47) % 236, dir = i % 2 ? -1 : 1, x = dir > 0 ? -118 + u : 118 - u, k = fade(x, LO, HI); if (k > 0) setInst(I.carriage, next(used, 'carriage'), x, 3.65, dir > 0 ? 58.6 : 63, dir > 0 ? 0 : Math.PI, k, k, ['#2f2a26', '#7a2f2a', '#3a4a5a'][i % 3]); }
        else { const car = y < 1946 ? 'flivver' : 'auto', CC = y < 1946 ? CARS_OLD : ['#e8b923', '#2a2a2e', '#e8b923', '#dcd6c8', '#e8b923']; for (let i = 0; i < 9; i++) { const u = (T * (6 + i % 3) + i * 25) % 232, dir = i % 2 ? -1 : 1, x = dir > 0 ? LO + u : HI - u, k = fade(x, LO, HI), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, x, 3.66, dir > 0 ? 58.6 : 63, dir > 0 ? 0 : Math.PI, k, k, CC[i % CC.length]); } }
        for (let i = 0; i < 7; i++) { const a = T * (0.03 + i * 0.005) + i, x = (i < 4 ? 26 : -30) + i * 4 + 6 * Math.cos(a), yy = (i < 4 ? -30 : -50) + 4 * Math.sin(a); setInst(I.gull, next(used, 'gull'), x, -1.1, yy, Math.atan2(4 * Math.cos(a), -6 * Math.sin(a)), 0.5, 0.9, i % 2 ? '#6b5a44' : '#3f6a4a'); }   // ducks
        trim(I, used, ['carriage', 'flivver', 'auto', 'gull']);
      },
    },
    columbus: {
      need: [['car_sub', 30], ['car_modern', 34], ['carriage', 6], ['flivver', 10], ['auto', 12]], year: own('columbus'),
      update(d, T, y, I, used) {
        const LO = -122, HI = 122, run = (dir, yy, h, C, off, stop, gap = 30) => { const t = (T + off) % gap, head = t < 8 ? stop - 300 * (1 - t / 8) ** 2 : t < 14 ? stop : t < 25 ? stop + 420 * ((t - 14) / 11) ** 2 : null; if (head != null) runTrain(I, used, head, dir, yy, h, C, LO, HI); };
        if (y >= 1904.82) { const C = y < 1970 ? consist(Math.max(y, 1904) < 1949 ? 1955 : y, 7) : consist(y, 7); run(1, -18.4, -6.95, C, 0, 60); run(-1, -22.6, -6.95, C, 16, 60); }   // the IRT: today's 1 train
        if (y >= 1932.7) { const nm = y < 1968 ? 'car_sub' : 'car_modern', a = y < 1968 ? '#4a4f49' : '#2b62c8', c = y < 1968 ? '#4a4f49' : '#ff7a1a'; run(1, -18.4, -15.75, Array(7).fill([nm, 16.6, a]), 9, 60); run(-1, -22.6, -15.75, Array(7).fill([nm, 16.6, c]), 24, 60); }   // the city's own line: A and C, B and D
        const car = y < 1910 ? 'carriage' : y < 1946 ? 'flivver' : 'auto', n = I[car].count, CC = y < 1910 ? ['#2f2a26', '#7a2f2a'] : y < 1946 ? CARS_OLD : ['#e8b923', '#2a2a2e', '#dcd6c8', '#e8b923', '#b03a2e'];
        for (let i = 0; i < n; i++) { const R = i % 2 ? 18.4 : 22.6, a = T * (y < 1910 ? 0.13 : 0.3) * (i % 2 ? 1 : 0.86) + i * 6.283 / n * 1.7; setInst(I[car], next(used, car), R * Math.cos(a), 0.05, 16 + R * Math.sin(a), a + Math.PI / 2, 1, 1, CC[i % CC.length]); }   // counterclockwise since 1905
        trim(I, used, ['car_sub', 'car_modern', 'carriage', 'flivver', 'auto']);
      },
    },
    harlem: {
      need: [['car_sub', 10], ['car_modern', 10], ['streetcar', 2], ['flivver', 9], ['auto', 9], ['dancer_a', 28], ['dancer_b', 28]], year: own('harlem'),
      update(d, T, y, I, used) {
        const LO = -124, HI = 124, nm = y < 1968 ? 'car_sub' : 'car_modern', C = Array(8).fill([nm, 16.6, y < 1968 ? '#4a5049' : '#2b62c8']);
        { const t = (T + 3) % 27, head = t < 8 ? 64 - 320 * (1 - t / 8) ** 2 : t < 14 ? 64 : t < 25 ? 64 + 420 * ((t - 14) / 11) ** 2 : null; if (head != null) runTrain(I, used, head, 1, -19.4, -8.4, C, LO, HI); }   // the A train
        if (y < 1947.4) for (const dir of [1, -1]) { const u = (T * 5 + (dir > 0 ? 0 : 120)) % 260, x = dir > 0 ? LO + u : HI - u, k = fade(x, LO, HI); if (k > 0) setInst(I.streetcar, next(used, 'streetcar'), x, 0.08, dir > 0 ? -5.6 : -2.4, dir > 0 ? 0 : Math.PI, k, k, '#a6322a'); }
        traffic(I, used, T, y, [[-10.4, 1, 8, 0], [2.6, -1, 7, 60]], LO, HI, 3);
        if (y < 1958.55) for (let i = 0; i < 28; i++) {      // the Lindy Hop: couples swing out, turn, and come back together
          const cx = 20 + (i % 10) * 5.6 + (Math.floor(i / 10) % 2) * 2.4, cy = 15 + Math.floor(i / 10) * 5.4 + (i % 3) * 0.8, b = T * 3.1, ph = i * 0.7, open = 0.55 + 0.6 * Math.max(0, Math.sin(b * 0.5 + ph)), a = b * 0.5 + ph + 0.9 * Math.sin(b * 0.25 + ph), hop = Math.abs(Math.sin(b + ph)) * 0.22;
          for (const s of [-1, 1]) setInstRoll(I[s > 0 ? 'dancer_a' : 'dancer_b'], next(used, s > 0 ? 'dancer_a' : 'dancer_b'), cx + s * open * Math.cos(a), 5.72 + hop * (s > 0 ? 1 : 0.7), cy + s * open * Math.sin(a), a + (s > 0 ? Math.PI : 0), 0.16 * Math.sin(b + ph + s), 0.98, s > 0 ? ['#c8352b', '#f2c230', '#e58aa5', '#2f7d4f', '#f7f5ee', '#6b4a9a', '#2f6fb0'][i % 7] : ['#2a2a2e', '#5a4632', '#34435a', '#7a7466'][i % 4]);
        }
        trim(I, used, ['car_sub', 'car_modern', 'streetcar', 'flivver', 'auto', 'dancer_a', 'dancer_b']);
      },
    },
    chinatown: {
      need: [['lion', 3], ['dragonhead', 1], ['dragonseg', 11], ['carriage', 1], ['flivver', 3], ['auto', 4]], year: own('chinatown'),
      init(d, root) { d.pop = puffs(root, 60, 0.0035); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        // the street: in from the Bowery at x = 72, round the bend, back to Pell Street at y = 48
        const at = s => { if (s < 72) return [72 - s, -13.2, Math.PI]; const a = (s - 72) / 8.2; if (a < Math.PI / 2) return [-8.2 * Math.sin(a), -13.2 + 8.2 * (1 - Math.cos(a)), Math.PI - a]; return [-8.2, -5 + (s - 72 - 8.2 * Math.PI / 2), Math.PI / 2]; };
        const LEN = 137, fr = y % 1, feast = CLOCK.chinatown != null ? y >= 1980 : y >= 1888 && fr > 0.055 && fr < 0.16;
        if (feast) {
          const h = CLOCK.chinatown != null ? 30 + (CLOCK.t - 24) * 6 : (T * 3.4) % (LEN + 26);
          for (let i = 0; i < 12; i++) { const s = h - i * 1.85, k = Math.min(clamp01(s / 4), clamp01((LEN - s) / 4)); if (s < 0 || k <= 0) continue; const [x, yy, a] = at(s), w = 0.9 * Math.sin(s * 0.42), nm = i ? 'dragonseg' : 'dragonhead'; setInst(I[nm], next(used, nm), x - w * Math.sin(a), 0.03 + 0.34 * Math.sin(T * 3 - i * 0.7), yy + w * Math.cos(a), a + 0.36 * Math.cos(s * 0.42), k, k, '#2f8a4a'); }
          [[22, -11.6, 0], [30, -15.4, 1.6], [-28, -17.6, 3]].forEach(([x, yy, p], i) => { const b = T * 3.6 + p, a = -Math.PI / 2 + 0.9 * Math.sin(T * 0.7 + p); setInstRoll(I.lion, next(used, 'lion'), x + 1.6 * Math.sin(T * 0.6 + p), 0.03 + 0.5 * Math.max(0, Math.sin(b)) ** 2, yy + 0.7 * Math.sin(T * 0.9 + p), a, 0.14 * Math.sin(b * 0.5), 1.25, ['#c5281f', '#e5b13a', '#2f6fb0'][i]); });
          d.e += dt * 14; while (d.e > 1) { d.e--; const q = Math.random(); d.pop.emit(16 + Math.random() * 20, -14 + Math.random() * 4, 0.6, (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 1.4, 1.6 + Math.random() * 2.6, 1.7, q < 0.5 ? [0.86, 0.16, 0.12, 0.95] : q < 0.7 ? [0.95, 0.74, 0.2, 0.95] : [0.92, 0.9, 0.88, 0.55]); }
        } else if (y < 1912) { const s = (T * 1.5) % (LEN + 20), k = Math.min(clamp01(s / 5), clamp01((LEN - s) / 5)); if (k > 0) { const [x, yy, a] = at(s); setInst(I.carriage, next(used, 'carriage'), x, 0.03, yy, a, k, k, '#5a4632'); } }
        else for (let i = 0; i < 2; i++) { const s = (T * 3.6 + i * 90) % 180, k = Math.min(clamp01(s / 5), clamp01((LEN - s) / 5)); if (k > 0) { const [x, yy, a] = at(s), car = y < 1946 ? 'flivver' : 'auto'; setInst(I[car], next(used, car), x, 0.05, yy, a, k, k, (y < 1946 ? CARS_OLD : CARS_NEW)[i + 1]); } }
        d.pop.step(dt);
        trim(I, used, ['lion', 'dragonhead', 'dragonseg', 'carriage', 'flivver', 'auto']);
      },
    },
    mulberry: {
      need: [['gennaro', 1], ['person', 70], ['carriage', 2], ['flivver', 12], ['auto', 14]], year: own('mulberry'),
      init(d, root) { d.smoke = puffs(root, 50, 0.006); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        const fr = y % 1, feast = CLOCK.mulberry != null ? (y >= 1926.7 && y < 1926.8) || y >= 2019.69 : y >= 1926.7 && fr > 0.69 && fr < 0.735;
        for (const o of d.parts || []) { if (o.name.startsWith('f_')) o.visible = feast; if (o.name.startsWith('pc_')) o.visible = y >= 1890 && y < 1936 && !feast; }
        if (feast) {
          const x = CLOCK.mulberry == null ? -88 + (T * 1.5) % 176 : y < 2000 ? -26 + (CLOCK.t - 6.8) * 4.6 : 24 + (CLOCK.t - 23.6) * 3, k = fade(x, -79, 79, 6);
          if (k > 0) setInst(I.gennaro, next(used, 'gennaro'), x, 0.03 + 0.05 * Math.sin(T * 3), -5, 0, k, k, null);
          const CC = y < 1960 ? ['#2a2a2e', '#f1ece0', '#5a4632', '#34435a', '#7a2f2a'] : ['#c8352b', '#2f6fb0', '#e3b341', '#f1ece0', '#2f7d4f', '#7a4fa8', '#2a2a2e'];
          for (let i = 0; i < 70; i++) { const near = i < 26, px = near ? x - 5 - (i % 13) * 1.15 - (i % 3) * 0.3 : -78 + ((i * 37.3 + T * (i % 2 ? 0.7 : -0.6)) % 156 + 156) % 156, py = near ? -7.6 + Math.floor(i / 13) * 4.6 + (i % 4) * 0.5 : -11 + (i * 5.3) % 10.6, q = fade(px, -79, 79, 4), blocked = !near && Math.abs(px - x) < 5 && Math.abs(py + 5) < 2.4; if (q > 0 && !blocked) setInst(I.person, next(used, 'person'), px, 0.03, py, near ? 0 : i, q, q, CC[i % CC.length]); }
          d.e += dt * 7; while (d.e > 1) { d.e--; const j = Math.floor(Math.random() * 12), sx = -70 + j * 12.6; if (sx < -8 || sx > 12) d.smoke.emit(sx, 1.4, 1.8, 0.2, 0.1, 0.9, 2.6, [0.93, 0.92, 0.9, 0.4]); }
        } else if (y < 1936) { const u = (T * 1.6) % 190, x = -90 + u, k = fade(x, -79, 79); if (k > 0) setInst(I.carriage, next(used, 'carriage'), x, 0.03, -5, 0, k, k, '#6b4a2e'); }
        else { traffic(I, used, T, y, [[-4.6, 1, 4.6, 0]], -79, 79, 2); parked(I, used, y, [[-70, -10.6], [-58, -10.6], [-40, -10.6], [-26, -10.6], [-4, -10.6], [12, -10.6], [30, -10.6], [48, -10.6], [64, -10.6]]); }
        d.smoke.step(dt);
        trim(I, used, ['gennaro', 'person', 'carriage', 'flivver', 'auto']);
      },
    },
    hells: {
      need: [['loco_freight', 1], ['boxcar', 6], ['rider', 1], ['car_el', 12], ['loco_dummy', 2], ['flivver', 14], ['auto', 20], ['carriage', 3]], year: own('hells'),
      init(d, root) { d.smoke = puffs(root, 80, 0.013); d.e = 0; d.e2 = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        const LO = -26, HI = 58, X = -86, up = Math.PI / 2;
        if (y < 1941.5) {                                    // a freight train at walking pace up the middle of Eleventh Avenue, a rider with a red flag in front
          const h = CLOCK.hells != null ? 20 + (CLOCK.t - 9.5) * 3 : LO + (T * 3.4) % 190, put = (nm, off, h0, col, w = 4) => { const yy = h - off, k = fade(yy, LO, HI, w), q = next(used, nm); if (k <= 0) hideInst(I[nm], q); else setInst(I[nm], q, X, h0, yy, up, k, 1, col); return k; };
          put('rider', 0, 0.05 + 0.12 * Math.abs(Math.sin(T * 5)), '#3a4a63');
          const k = put('loco_freight', 17, 0.14, '#2b2b2b', 8); for (let i = 0; i < 6; i++) put('boxcar', 34 + i * 11.6, 0.14, ['#7a3a2a', '#8a4a30', '#6b3428', '#a8622e', '#5a4632', '#7a3a2a'][i], 6);
          d.e += dt * (k > 0.6 ? 12 : 0); while (d.e > 1) { d.e--; d.smoke.emit(X, h - 12.4, 4.4, (Math.random() - 0.5) * 0.8, -1.2, 2.6, 3.4, [0.42, 0.42, 0.44, 0.6]); }
        }
        if (y < 1940.45) for (const [dir, x, off] of [[1, 84.9, 0], [-1, 77.1, 11]]) {   // the Ninth Avenue el
          const steam = y < 1903.1, C = steam ? [['loco_dummy', 8.2, '#2f3b2c'], ...Array(4).fill(['car_el', 14.2, '#5b4632'])] : Array(5).fill(['car_el', 14.2, '#5b4632']), t = CLOCK.hells != null ? CLOCK.t - (dir > 0 ? 12.5 : 15.5) : (T + off) % 22; if (t < 0) continue;
          let a = (dir > 0 ? LO : HI) + dir * t * 13; for (const [nm, len, col] of C) { const yy = a - dir * len / 2, k = fade(yy, LO, HI, 7), q = next(used, nm); if (k <= 0) hideInst(I[nm], q); else setInst(I[nm], q, x, 9.0, yy, dir * up, k, 1, col); a -= dir * len; }
        }
        if (y < 1912) for (let i = 0; i < 3; i++) { const u = (T * 2.2 + i * 76) % 226, dir = i % 2 ? -1 : 1, x = dir * (-113 + u), k = fade(x, -104, 104); if (k > 0) setInst(I.carriage, next(used, 'carriage'), x, 0.03, dir > 0 ? -15.4 : -8.6, dir > 0 ? 0 : Math.PI, k, k, ['#5a4632', '#2f2a26', '#7a3a2a'][i]); }
        else traffic(I, used, T, y, [[-15.4, 1, 6, 0], [-8.6, -1, 6.6, 70]], -104, 104, 4);
        const car = y < 1946 ? 'flivver' : 'auto', CC = y < 1946 ? CARS_OLD : ['#e8b923', '#dcd6c8', '#2a2a2e', '#b03a2e', '#e8b923', '#2e5a8a'];
        const ave = (x, dir, sp, n, off) => { for (let i = 0; i < n; i++) { const u = (T * sp + i * 84 / n + off) % 84, yy = dir > 0 ? LO + u : HI - u, k = fade(yy, LO, HI, 5), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, x, 0.06, yy, dir * up, k, k, CC[(i + off) % CC.length]); } };
        if (y >= 1941.5) { ave(-88, -1, 7, 2, 0); ave(-78, 1, 7, 2, 1); }
        if (y >= 1940.45) { ave(74, -1, 7, 2, 2); ave(81, -1, 8, 2, 3); ave(88, -1, 7, 2, 4); }
        if (y >= 1937.98) for (const [x, dir] of [[13.4, -1], [17.8, -1], [34.2, 1], [38.6, 1]]) for (let i = 0; i < 1; i++) { const u = (T * 5 + x * 3) % 30, yy = dir > 0 ? -11 + u : 14 - u, k = fade(yy, -12, 13.6, 2.4), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, x, 0.2, yy, dir * up, k, k, CC[Math.round(x) % CC.length]); }
        if (y < 1990) { d.e2 += dt * 5; while (d.e2 > 1) { d.e2--; d.smoke.emit(-28, 20, 38.6, 1.8, 0.2, 1.5, 5, y < 1960 ? [0.4, 0.38, 0.38, 0.55] : [0.8, 0.8, 0.8, 0.4]); } }
        d.smoke.step(dt);
        trim(I, used, ['loco_freight', 'boxcar', 'rider', 'car_el', 'loco_dummy', 'flivver', 'auto', 'carriage']);
      },
    },
    palace: {
      need: [['car_sub', 22], ['car_modern', 22], ['dancer_a', 14], ['dancer_b', 7], ['flivver', 12], ['auto', 16]], year: own('palace'),
      update(d, T, y, I, used) {
        const LO = -46, HI = 42, up = Math.PI / 2, lift = 9.1 * smooth(2022.02, 2022.26, y);   // January to April 2022: thirty feet, a little at a time
        for (const o of d.parts || []) if (o.name.startsWith('pal_')) { if (o.userData.y0 == null) o.userData.y0 = o.position.y; o.position.y = o.userData.y0 + lift; }
        const nm = y < 1966 ? 'car_sub' : 'car_modern';
        const tr = (x, dir, col, off, gap) => { const t = (T + off) % gap, a = (dir > 0 ? LO : HI) + dir * t * 17; if (t > 13) return; for (let i = 0; i < 5; i++) { const yy = a - dir * (i + 0.5) * 16.6, k = fade(yy, LO, HI, 7), q = next(used, nm); if (k <= 0) hideInst(I[nm], q); else setInst(I[nm], q, x, -8.2, yy, dir * up, k, 1, col); } };
        const R = y < 1966 ? '#4a2f2a' : '#c8352b', Y = y < 1966 ? '#5b6340' : '#f2c230';
        tr(-29.8, -1, R, 0, 24); tr(-14.2, 1, R, 13, 24); if (y >= 1919.5) { tr(14.2, -1, Y, 6, 24); tr(29.8, 1, Y, 19, 24); }
        const car = y < 1946 ? 'flivver' : 'auto', CC = y < 1946 ? CARS_OLD : ['#e8b923', '#e8b923', '#2a2a2e', '#dcd6c8', '#e8b923', '#b03a2e'];
        const ave = (x, dir, n, off) => { for (let i = 0; i < n; i++) { const u = (T * 6 + i * 88 / n + off * 9) % 88, yy = dir > 0 ? LO + u : HI - u, k = fade(yy, LO, HI, 5), q = next(used, car); if (k <= 0) hideInst(I[car], q); else setInst(I[car], q, x, 0.06, yy, dir * up, k, k, CC[(i * 2 + off) % CC.length]); } };
        ave(17.5, -1, 3, 0); ave(22.5, -1, 3, 1); ave(27.5, -1, 2, 2); if (y < 2009.4) { ave(-27, -1, 3, 3); ave(-20, -1, 2, 4); }
        const b = T * 4.2;   // a kick line on the Palace stage
        for (let i = 0; i < 14; i++) setInstRoll(I.dancer_a, next(used, 'dancer_a'), 69.5, 1.52 + lift + 0.16 * Math.abs(Math.sin(b)), -26.4 + i * 1.75, Math.PI, 0.12 * Math.sin(b + (i % 2) * 0.4), 0.95, i % 2 ? '#f2c230' : '#e58aa5');
        for (let i = 0; i < 7; i++) setInstRoll(I.dancer_b, next(used, 'dancer_b'), 73.6, 1.52 + lift + 0.12 * Math.abs(Math.sin(b + 0.8)), -25 + i * 3.4, Math.PI + 0.3 * Math.sin(b * 0.5), 0.1 * Math.sin(b), 1, '#2a2a2e');
        trim(I, used, ['car_sub', 'car_modern', 'dancer_a', 'dancer_b', 'flivver', 'auto']);
      },
    },
    wtc: {
      need: [['car_modern', 26], ['gull', 12]], year: own('wtc'),
      init(d, root) {                                        // two beams of light, one over each footprint
        const g = new THREE.CylinderGeometry(25, 17, 1600, 40, 1, true); g.translate(0, 800, 0);
        d.beamU = { uK: { value: 0 } };
        const mt = new THREE.ShaderMaterial({ uniforms: d.beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
          vertexShader: 'varying float vH; varying vec3 vN, vV; void main(){ vH=position.y/1600.; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
          fragmentShader: 'uniform float uK; varying float vH; varying vec3 vN, vV; void main(){ float e=abs(dot(normalize(vN),normalize(vV))); float a=(.55*pow(e,2.2)+.75*pow(e,9.))*pow(1.-vH,1.6)*uK; gl_FragColor=vec4(vec3(.52,.72,1.)*a,a); }' });
        d.beams = [[63, 44], [-63, -44]].map(([x, y]) => { const m = new THREE.Mesh(g, mt); m.position.set(x, -4, -y); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; root.add(m); return m; });
      },
      update(d, T, y, I, used) {
        const LO = -128, HI = 128, sc = CLOCK.wtc != null ? Math.min(CLOCK.t, CLOCK.stopT ?? 1e9) : null, cars = col => Array(6).fill(['car_modern', 16.6, col]);
        const go = (dir, yy, h, col, off, stops, stop) => { const t = (T + off) % 34; let head = t < 8 ? stop - 320 * (1 - t / 8) ** 2 : t < 15 ? stop : t < 26 ? stop + 420 * ((t - 15) / 11) ** 2 : null; if (!stops) head = t < 14 ? -140 + t * 30 : null; if (sc != null && y < 2001.7) { const u = sc - off; head = u < 0 ? null : u < 8 ? stop - 320 * (1 - u / 8) ** 2 : stop; } if (head != null) runTrain(I, used, head, dir, yy, h, cars(col), LO, HI); };
        const old = y < 2001.692;
        if (old || y > 2002.7) go(1, -96.8, -7.7, '#c8352b', old ? 2 : 0, old || y > 2018.68, 52);
        if (old || y > 2003.9) { go(-1, -96.8, -21.2, '#3f6fae', old ? 4 : 11, true, 48); if (!(sc != null && old)) go(1, -83.2, -21.2, '#3f6fae', 23, true, 48); }
        for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, a = s * T * (0.36 + (i % 4) * 0.05) + i * 0.52, rx = 12 + (i % 5) * 5, ry = 9 + (i % 4) * 5, x = 6 + rx * Math.cos(a), yy = -26 + ry * Math.sin(a); setInstRoll(I.gull, next(used, 'gull'), x, 9 + (i % 5) * 2.2, yy, Math.atan2(s * ry * Math.cos(a), -s * rx * Math.sin(a)), s * 0.3 + 0.2 * Math.sin(T * 6 + i), 1.1, i % 3 ? '#8f949a' : '#d9dcde'); }
        const nt = look.U.uNight.value, sept = CLOCK.wtc != null || (y % 1 > 0.685 && y % 1 < 0.7), k = y > 2002 && sept ? smooth(0.45, 0.95, nt) : 0;
        for (const b of d.beams) b.visible = k > 0.01; d.beamU.uK.value = 0.85 * k;
        trim(I, used, ['car_modern', 'gull']);
      },
    },
    southferry: {
      need: [['car_sub', 6], ['car_modern', 22]], year: own('southferry'),
      init(d, root) {
        d.wat = new THREE.Mesh(new THREE.BoxGeometry(141.6, 1, 23.6), new THREE.MeshStandardMaterial({ color: 0x2f7480, emissive: 0x174f5c, transparent: true, opacity: 0.72, roughness: 0.2 })); d.wat.position.set(0, -25, 22); d.wat.visible = false; d.wat.renderOrder = 3; root.add(d.wat);
        d.top = new THREE.Mesh(new THREE.PlaneGeometry(141.4, 23.4), new THREE.MeshStandardMaterial({ color: 0x9fd0d8, emissive: 0x3f7f8a, transparent: true, opacity: 0.8, roughness: 0.3, side: THREE.DoubleSide })); d.top.rotation.x = -Math.PI / 2; d.top.position.set(0, -25, 21.9); d.top.renderOrder = 4; root.add(d.top); d.sp = puffs(root, 220, 0.0045); d.e = 0;
      },
      update(d, T, y, I, used, dt = 0.016) {
        const LO = -70, HI = 70, sc = CLOCK.water, lv = sc != null ? -25.6 + 23.2 * sc : y > 2012.826 && y < 2012.87 ? -2.4 : -26;   // how high the harbor stands in the stations
        d.top.visible = d.wat.visible = lv > -25.5; d.top.position.y = lv + 0.06 * Math.sin(T * 2); if (d.wat.visible) { const h = lv + 25.6; d.wat.scale.y = h; d.wat.position.y = -25.6 + h / 2; }
        const loop = y < 2009.2 || (y > 2013.26 && y < 2017.49), deep = (y >= 2009.2 && y < 2012.826) || y >= 2017.49, off = sc != null && sc > 0;
        for (const o of d.parts || []) if (o.name.startsWith('nl_')) o.visible = deep && !(off && sc > 0.62) && !(sc == null && y > 2012.8 && y < 2017.45);
        if (loop) { const nm = y < 1968 ? 'car_sub' : 'car_modern', col = y < 1949 ? '#34443b' : y < 1968 ? '#7b2c25' : '#c8352b', t = T % 30, h = t < 9 ? 0.45 - 1.6 * (1 - t / 9) ** 2 : t < 17 ? 0.45 : t < 27 ? 0.45 + 1.5 * ((t - 17) / 10) ** 2 : null;
          if (h != null) for (let i = 0; i < 5; i++) { const a = h - (i + 0.5) * 0.187, k = clamp01(Math.min(a + 0.84, 0.84 - a) / 0.1), q = next(used, nm); if (k <= 0) hideInst(I[nm], q); else setInst(I[nm], q, 90 * Math.sin(a), -10.45, 62 - 90 * Math.cos(a), a, k, 1, col); } }
        if (deep && !off) for (const [dir, yy, o] of [[1, -31, 0], [-1, -12.8, 16]]) { const t = (T + o) % 32, head = t < 9 ? 66 - 260 * (1 - t / 9) ** 2 : t < 20 ? 66 : t < 30 ? 66 + 300 * ((t - 20) / 10) ** 2 : null; if (head != null) runTrain(I, used, head, dir, yy, -25.4, Array(8).fill(['car_modern', 16.6, '#c8352b']), LO, HI); }
        if (sc != null && sc > 0 && sc < 0.985) { d.e += dt * 90; while (d.e > 1) { d.e--; const s = Math.random() < 0.5 ? -1 : 1, u = Math.random(); d.sp.emit(s * 34 - 8 + u * 15, -27 + Math.random() * 3.4, -1.4 - u * 9, 2.4 + Math.random() * 2, (Math.random() - 0.5) * 2 - 1.2, -7 - Math.random() * 5, 1.1, [0.86, 0.93, 0.95, 0.75]); } }
        d.sp.step(dt);
        trim(I, used, ['car_sub', 'car_modern']);
      },
    },
    whale: {
      need: [['whale', 3], ['fish', 240], ['gull', 16], ['car_modern', 10]],
      init(d, root) { seaBox(root, -96, 96, -40, 26, 21); d.boat = new THREE.Group(); for (const o of [...root.children]) if (o.name && o.name.startsWith('boat')) d.boat.add(o); root.add(d.boat); d.sp = puffs(root, 200, 0.006); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        d.boat.position.set(-34 + 5 * Math.sin(T * 0.09), 0.12 * Math.sin(T * 1.2), -8); d.boat.rotation.set(0.03 * Math.sin(T * 0.9), 0.05 * Math.sin(T * 0.13), 0.02 * Math.sin(T * 1.3));
        const P = 15, u = ((CLOCK.whale != null ? CLOCK.whale - 9.2 + 0.56 * P : T) % P + P) % P / P;   // one whale lunges up through the school, falls back and goes round again
        const K = [[0, 58, 2, -13, 0, 0, 3.6], [0.2, 40, -16, -15.5, 0, 0, 3.3], [0.4, 24, -15, -14, 0.5, 0, 3.05], [0.5, 18, -13.6, -4, 1.25, 0.1, 3.05], [0.58, 15.4, -13.2, 4.2, 1.15, 0.7, 3.05], [0.65, 12.4, -13, 3.2, 0.35, 1.3, 3.05], [0.72, 9, -12.8, -2.6, -0.4, 0.9, 3.05], [0.84, -4, -8, -11, -0.3, 0.2, 2.7], [1, -30, 6, -13, 0, 0, 2.3]], w = keys(K, u);
        const f0 = clamp01(Math.min(u / 0.06, (1 - u) / 0.06)); setInst3(I.whale, next(used, 'whale'), w[1], w[3], w[2], w[6], w[4], w[5], f0);
        const B = CLOCK.whale != null ? CLOCK.whale + 2.5 : T, a = B * 0.1, x2 = -10 + 62 * Math.cos(a), y2 = -2 + 14 * Math.sin(a), h2 = -3.2 + 1.9 * Math.sin((B - 19) * 0.55 + 1.57), yaw2 = Math.atan2(14 * Math.cos(a), -62 * Math.sin(a));   // a mother and her calf, coming up to breathe
        setInst3(I.whale, next(used, 'whale'), x2, h2, y2, yaw2, 0.16 * Math.cos((B - 19) * 0.55 + 1.57), 0, 0.92); setInst3(I.whale, next(used, 'whale'), x2 - 7 * Math.cos(yaw2) + 5 * Math.sin(yaw2), h2 - 0.4, y2 - 7 * Math.sin(yaw2) - 5 * Math.cos(yaw2), yaw2, 0.16 * Math.cos((B - 19) * 0.55 + 1.17), 0, 0.5);
        const open = Math.exp(-(((u - 0.52) / 0.09) ** 2)); school(I, used, T, mobile ? 110 : 180, 18, -13, -6.5, 7.5, open, 1.15, ['#c9d3d6', '#aeb9bd', '#d8d2bd']); school(I, used, T, mobile ? 30 : 60, -58, -18, -9, 6, 0, 1.0, ['#c9d3d6', '#b4bdbf']);
        for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, b = s * T * (0.4 + (i % 4) * 0.06) + i, near = i < 11, cx = near ? 16 : 70 - i * 9, cy = near ? -12 : 52, rx = 6 + (i % 5) * 3, ry = 5 + (i % 4) * 2.4; setInstRoll(I.gull, next(used, 'gull'), cx + rx * Math.cos(b), 6 + (i % 5) * 1.8 + Math.sin(T + i), cy + ry * Math.sin(b), Math.atan2(s * ry * Math.cos(b), -s * rx * Math.sin(b)), s * 0.35 + 0.22 * Math.sin(T * 7 + i), 1.4, '#ffffff'); }
        const spl = (u > 0.5 && u < 0.6) ? 60 : (u > 0.68 && u < 0.76) ? 160 : 0; d.e += dt * spl; while (d.e > 1) { d.e--; const q = Math.random() * 6.283, v = 1.5 + Math.random() * 4.5; d.sp.emit((u < 0.62 ? 17 : 9.6) + Math.cos(q) * 2, -13 + Math.sin(q) * 2, 0.3, Math.cos(q) * v, Math.sin(q) * v, 3 + Math.random() * 5, 1.5, [0.94, 0.97, 0.98, 0.8]); }
        if (h2 > -1.5 && Math.random() < dt * 40) d.sp.emit(x2 + 4 * Math.cos(yaw2), y2 + 4 * Math.sin(yaw2), 1, 0.4, 0, 4 + Math.random() * 2, 1.4, [0.95, 0.97, 0.98, 0.6]);   // the blow
        d.sp.step(dt);
        { const t = T % 34; if (t < 17) runTrain(I, used, -96 + t * 17, 1, 72.7, 10.7, Array(8).fill(['car_modern', 16.6, '#2b62c8']), -96, 96); }
        trim(I, used, ['whale', 'fish', 'gull', 'car_modern']);
      },
    },
    reef: {
      need: [['car_sub', 40], ['fish', 260]], year: own('reef'),
      init(d, root) { seaBox(root, -100, 100, -44, 43.6, 25); d.sp = puffs(root, 160, 0.004); d.e = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        const barge = y < 2003.9 || (y > 2008.2 && y < 2010.31), age = clamp01((y - 2002) / 9), steel = y > 2008.2;
        for (const o of d.parts || []) if (o.name.startsWith('bg_')) o.visible = barge;
        C3.set('#a63a2c').lerp(P3C.set('#6d5a46'), age); const col = '#' + C3.getHexString();
        for (const [x, yy, a, p, r, t0] of WRECKS) if (y >= t0) setInst3(I.car_sub, next(used, 'car_sub'), x, -24.5 + (Math.abs(r) > 1 ? 1.4 : 0), yy, a, p, r, 1, col);
        if (barge) {
          const cc = steel ? '#c3c9cc' : '#b5392b'; for (let i = 0; i < 12; i++) setInst3(I.car_sub, next(used, 'car_sub'), -31.4 + i * 3.3, 1.75, 13, Math.PI / 2, 0, 0, 1, cc);
          const P = 13, u = CLOCK.reef != null ? Math.max(0, CLOCK.t - 6) % P : T % P, x = 10.6;            // one more goes over the side
          const K = [[0, 13, 1.75, 0, 0], [2.4, -2, 1.75, 0, 0], [3.2, -8, -0.6, -0.5, 0.1], [4.2, -13, -5, -0.72, 0.3], [8.4, -22, -21.5, -0.34, 0.8], [9.6, -24, -24.3, 0, 0.9], [13, -24, -24.3, 0, 0.9]], w = keys(K.map(k => [k[0], k[1], k[2], k[3], k[4], 0]), u);
          setInst3(I.car_sub, next(used, 'car_sub'), x + w[4] * 5, w[2], w[1], -Math.PI / 2 + w[4], w[3], 0, clamp01((P - u) / 1.2), cc);
          const n = u > 2.6 && u < 4 ? 110 : u >= 4 && u < 9.4 ? 34 : 0; d.e += dt * n; while (d.e > 1) { d.e--; if (u < 4) d.sp.emit(x - 2 + Math.random() * 4, -9 + Math.random() * 10 - 4, 0.3, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, 3 + Math.random() * 5, 1.3, [0.94, 0.97, 0.98, 0.8]); else d.sp.emit(x + w[4] * 5 + (Math.random() - 0.5) * 6, w[1] + (Math.random() - 0.5) * 6, w[2] + 3, 0, 0, 4 + Math.random() * 3, 2.4, [0.85, 0.95, 0.97, 0.6]); }
        }
        const n = Math.round((mobile ? 120 : 230) * clamp01(0.12 + (y - 2001.7) / 3)); school(I, used, T * 0.6, Math.floor(n * 0.45), -30, -14, -15.5, 11, 0, 1.0, ['#c9b26a', '#d9c98a', '#8fb0b8']); school(I, used, T * 0.5 + 40, Math.floor(n * 0.35), 26, -12, -17, 9, 0, 1.1, ['#7d8fa3', '#a8b7c2']); school(I, used, T * 0.24, Math.floor(n * 0.12), 0, -14, -20, 22, 0, 2.3, ['#2f3338', '#4a4a4a']);
        d.sp.step(dt);
        trim(I, used, ['car_sub', 'fish']);
      },
    },
  };
}

export function moreScenes2(H) {
  const { THREE, C, scene, VIG, vlabel, clamp01, smooth, look, card, base, mobile, DIORAMAS, ll, vmesh, ground, puffs } = H;
  const ringG = new THREE.RingGeometry(0.9, 1, 72).rotateX(-Math.PI / 2), glowM = (color, op = 0.8) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), flatM = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op });
  return {
    // "I feel lucky": pins in the map and a red thread from one stop to the next. m.stops, m.upto = how many stops the thread has reached, m.from/m.to = the years it runs through
    async thread(m) {
      const D = (m.dist || 8) * (innerHeight > innerWidth * 1.15 ? 0.8 : 1), S = m.stops.map(q => { const [x, y] = ll(...q.ll); return { ...q, x, y, h: ground(x, y) }; });
      const string = (A, B, old) => { const sep = Math.hypot(A.x - B.x, A.y - B.y), hi = Math.max(D * 0.05, Math.min(D * 0.24, sep * 0.34)), a = new THREE.Vector3(A.x, A.h + D * 0.03, -A.y), b = new THREE.Vector3(B.x, B.h + D * 0.03, -B.y), c = a.clone().add(b).multiplyScalar(0.5); c.y += hi * 2; const cu = new THREE.QuadraticBezierCurve3(a, c, b), g = new THREE.TubeGeometry(cu, 72, D * (old ? 0.0021 : 0.003), 6), q = vmesh(g, flatM(old ? 0xb5493c : 0xd8402f)); q.frustumCulled = false; q.castShadow = true; q.userData.n = 72 * 36; return { q, cu }; };
      for (let i = 1; i < m.upto - (m.all ? 0 : 1); i++) string(S[i - 1], S[i], !m.all);
      const cur = !m.all && m.upto > 1 ? string(S[m.upto - 2], S[m.upto - 1], false) : null, bead = cur ? vmesh(new THREE.SphereGeometry(D * 0.0075, 14, 10), flatM(0xffcf5e)) : null;
      const pinH = new THREE.CylinderGeometry(D * 0.0011, D * 0.0011, D * 0.03, 6), pinB = new THREE.SphereGeometry(D * 0.0062, 14, 10);
      const P = S.map((s, i) => { const k = m.all || i < m.upto, p = vmesh(pinH, flatM(0x3a3632)), b = vmesh(pinB, flatM(k ? 0xffcf5e : 0xe9e2d2)); p.position.set(s.x, s.h + D * 0.015, -s.y); b.position.set(s.x, s.h + D * 0.03, -s.y); const l = vlabel('', 'stop' + (m.all || i === m.upto - 1 ? '' : ' old')), n = document.createElement('b'); n.textContent = i + 1; l.el.append(n, k ? s.name : '?'); l.x = s.x; l.y = s.y; l.h = s.h + D * (0.042 + 0.042 * S.slice(0, i).filter(o => Math.hypot(o.x - s.x, o.y - s.y) < D * 0.1).length); return { l, b }; });
      return t => {
        const u = clamp01((t - 0.9) / 2.7), e = u * u * (3 - 2 * u);
        if (cur) { cur.q.geometry.setDrawRange(0, Math.ceil(72 * e) * 36); cur.cu.getPoint(e, bead.position); bead.visible = e > 0 && e < 1; if (C.storyYear && m.from != null && u > 0 && !m.done) { if (u >= 1) m.done = true; if (u >= 1 || t - (m.lastY || 0) > 0.09) { m.lastY = t; C.storyYear(m.from + (m.to - m.from) * e); } } }
        P.forEach((p, i) => { p.l.show = m.all ? t > 0.6 + i * 0.35 : i < m.upto - 1 ? t > 0.4 : i === m.upto - 1 && m.upto > 0 ? (cur ? u >= 1 : t > 0.5) : m.upto === 0 && t > 0.8 + i * 0.3; });
      };
    },
    // a short stop: rings, a name and, if there was a fire, smoke
    async place(m) {
      const [x, y] = ll(...m.ll), h = ground(x, y), D = m.dist || 2, R = [0, 1, 2].map(() => { const r = vmesh(ringG, glowM(m.fire ? 0xff7a3a : 0xffc861)); r.position.set(x, h + D * 0.012, -y); r.frustumCulled = false; r.renderOrder = 6; return r; });
      const pole = vmesh(new THREE.CylinderGeometry(D * 0.0016, D * 0.0016, D * 0.11, 6), flatM(0x3a3632)), l = vlabel(m.place || m.title, 'end'); pole.position.set(x, h + D * 0.055, -y); l.x = x; l.y = y; l.h = h + D * 0.115;
      let sm = null, last = 0, acc = 0; if (m.fire) { const g = new THREE.Group(); g.position.set(x, h, -y); scene.add(g); VIG.objs.push(g); sm = puffs(g, 130, D * 0.085); }
      return t => {
        const dt = Math.min(0.05, Math.max(0, t - last)); last = t; l.show = t > 1.2;
        R.forEach((r, i) => { const q = (t * 0.32 + i / 3) % 1; r.scale.setScalar(t > 1 ? D * (0.02 + q * 0.11) : 1e-4); r.material.opacity = 0.75 * (1 - q); });
        if (sm) { if (t > 1) acc += dt * 24; while (acc > 1) { acc--; const a = Math.random() * 6.283, r = D * 0.03 * Math.sqrt(Math.random()), f = Math.random() < 0.45; sm.emit(r * Math.cos(a), r * Math.sin(a), D * 0.008, D * 0.008, D * 0.004, D * (f ? 0.018 : 0.034), f ? 1.6 : 5, f ? [3.6, 1.6, 0.5, 0.9] : [0.42, 0.38, 0.38, 0.5]); } sm.step(dt); }
      };
    },
    // a miniature that runs through the years by itself, with the year in big figures: m.clock = [[seconds, year], …]
    async clocked(m, vs) {
      if (m.tall && innerHeight > innerWidth * 1.15) m = { ...m, path: m.path.map(k => m.tall[k[0]] || k) };   // upright phones: another framing
      const f = await base.mini(m, vs), d = DIORAMAS.find(q => q.id === m.dio), K = m.clock, yr = document.getElementById('yr'), ex = document.querySelector('#exhibit b');
      if (m.far && VIG.ride) { const g0 = VIG.ride.get; VIG.ride.get = t => { const q = g0(t); if (q) q.far = Math.min(1.1, q.p.distanceTo(q.q) * 0.8); return q; }; }
      let last = '', dark = false; const quiet = VIG.onClear; if (m.stopAt) { CLOCK.stopAt = null; CLOCK.stopT = null; }
      VIG.onClear = () => { if (quiet) quiet(); if (m.stopAt) { if (CLOCK.stopAt != null || VIG.t > m.stopAt) { if (C.hush) C.hush(false); } CLOCK.stopAt = null; CLOCK.stopT = null; } C.skyYear(null); CLOCK[m.dio] = null; document.body.classList.remove('clocked'); if (last) { const s = String(Math.floor(C.ST.year)); if (yr.textContent === last) yr.textContent = s; if (ex && ex.textContent === last) ex.textContent = s; } };
      return t => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const u = clamp01((t - K[i][0]) / (K[i + 1][0] - K[i][0])), y = K[i][1] + (K[i + 1][1] - K[i][1]) * u; CLOCK[m.dio] = y; CLOCK.t = t;
        const s = String(Math.floor(y)); if (s !== last && d && d.rise > 0.9) { last = s; yr.textContent = s; if (ex) ex.textContent = s; document.body.classList.add('clocked'); } if (d && d.rise > 0.5) C.skyYear(y); if (m.fogAt) { let v = m.fogAt[0][1]; for (const [ft, fv] of m.fogAt) if (t >= ft) v = fv; look.setFog(v); }
        if (m.stopAt) { CLOCK.stopT = m.stopAt; if (t >= m.stopAt && t < m.goAt) { if (CLOCK.stopAt == null) { CLOCK.stopAt = performance.now(); if (C.hush) C.hush(true); } } else CLOCK.stopAt = null; }   // everything holds still, and the music with it
        if (m.nightAt && t >= m.nightAt && !dark) { dark = true; look.goTo(2, 3.2); look.L.lampK = 0.3; }
        f(t); };
    },
    async whales(m, vs) { const f = await base.mini(m, vs); CLOCK.whale = 0; VIG.onClear = () => { CLOCK.whale = null; }; return t => { CLOCK.whale = t; f(t); }; },
    // October 29, 2012: the lights of lower Manhattan go out, then the harbor comes down the subway stairs
    async sandy(m, vs) {
      const d = DIORAMAS.find(q => q.id === m.dio), A = d.rot * Math.PI / 180, k = d.k / 1000, at = (lon, lat, h) => { const [x, y] = ll(lon, lat), dx = (x - d.xy[0]) / k, dy = (y - d.xy[1]) / k; return [dx * Math.cos(A) + dy * Math.sin(A), dy * Math.cos(A) - dx * Math.sin(A), h / k]; };
      const far = [[2.2, [-73.9560, 40.7000, 1.9], [-73.9900, 40.7330, 0.1]], [7, [-73.9620, 40.7030, 1.35], [-73.9880, 40.7320, 0.15]], [13, [-73.9800, 40.6960, 1.5], [-73.9950, 40.7300, 0.1]], [16, [-74.0020, 40.6990, 0.8], [-74.0110, 40.7060, 0.05]]].map(([t, a, b]) => [t, ...at(...a), ...at(...b)]);
      const f = await base.mini({ ...m, path: [...far, ...m.path] }, vs), L = m.marks.map(q => [vlabel(q[0], q[6] || 'dio'), q]);
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(150,235,255,.8)'); gr.addColorStop(1, 'rgba(60,160,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })), [fx, fy] = ll(-73.9737, 40.7275); fl.position.set(fx, 0.06, -fy); scene.add(fl); VIG.objs.push(fl);
      const g0 = VIG.ride && VIG.ride.get; if (g0) VIG.ride.get = t => { const q = g0(t); if (q && t < 18) q.far = q.p.distanceTo(q.q) * (t < 15 ? 1 : 0.5); return q; };   // keep the haze in step with the distance
      CLOCK.southferry = 2012.82; CLOCK.water = 0; VIG.onClear = () => { CLOCK.southferry = null; CLOCK.water = null; look.blackout(null); };
      return t => {
        const F = 7.6, b = t > F && t < F + 1.5 ? (0.55 + 0.45 * Math.sin(t * 46)) * (1 - (t - F) / 1.5) + (t < F + 0.25 ? 0.6 : 0) : 0; fl.visible = b > 0; fl.scale.setScalar(0.3 + 1.7 * b); fl.material.opacity = Math.min(1, b);
        look.blackout(t > F + 0.5 && (t < 18.4 || CLOCK.water > 0.62) ? [clamp01((t - F - 0.5) / 2.6), 0, 0, 2] : null);
        CLOCK.water = smooth(17.4, 31, t); for (const [l, q] of L) { const [x, y] = ll(q[1], q[2]); l.x = x; l.y = y; l.h = q[3]; l.show = t > q[4] && t < q[5]; }
        f(t);
      };
    },
  };
}
