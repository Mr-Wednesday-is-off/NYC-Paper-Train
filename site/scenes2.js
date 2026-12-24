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
  };
}

export function moreScenes2(H) {
  const { THREE, C, scene, VIG, vlabel, clamp01, smooth, look, card, base, mobile, DIORAMAS } = H;
  return {
    // a miniature that runs through the years by itself, with the year in big figures: m.clock = [[seconds, year], …]
    async clocked(m, vs) {
      const f = await base.mini(m, vs), d = DIORAMAS.find(q => q.id === m.dio), K = m.clock, yr = document.getElementById('yr'), ex = document.querySelector('#exhibit b');
      let last = ''; const quiet = VIG.onClear;
      VIG.onClear = () => { if (quiet) quiet(); C.skyYear(null); CLOCK[m.dio] = null; document.body.classList.remove('clocked'); if (last) { const s = String(Math.floor(C.ST.year)); if (yr.textContent === last) yr.textContent = s; if (ex && ex.textContent === last) ex.textContent = s; } };
      return t => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const u = clamp01((t - K[i][0]) / (K[i + 1][0] - K[i][0])), y = K[i][1] + (K[i + 1][1] - K[i][1]) * u; CLOCK[m.dio] = y; CLOCK.t = t;
        const s = String(Math.floor(y)); if (s !== last && d && d.rise > 0.9) { last = s; yr.textContent = s; if (ex) ex.textContent = s; document.body.classList.add('clocked'); } if (d && d.rise > 0.5) C.skyYear(y); if (m.fogAt) { let v = m.fogAt[0][1]; for (const [ft, fv] of m.fogAt) if (t >= ft) v = fv; look.setFog(v); } f(t); };
    },
  };
}
