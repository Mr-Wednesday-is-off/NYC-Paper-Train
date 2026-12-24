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
  };
}

export function moreScenes2(H) {
  const { THREE, C, scene, VIG, vlabel, clamp01, smooth, look, card, base, mobile, DIORAMAS } = H;
  return {
    // a miniature that runs through the years by itself, with the year in big figures: m.clock = [[seconds, year], …]
    async clocked(m, vs) {
      const f = await base.mini(m, vs), d = DIORAMAS.find(q => q.id === m.dio), K = m.clock, yr = document.getElementById('yr'), ex = document.querySelector('#exhibit b');
      let last = '';
      VIG.onClear = () => { CLOCK[m.dio] = null; document.body.classList.remove('clocked'); if (last) { const s = String(Math.floor(C.ST.year)); if (yr.textContent === last) yr.textContent = s; if (ex && ex.textContent === last) ex.textContent = s; } };
      return t => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const u = clamp01((t - K[i][0]) / (K[i + 1][0] - K[i][0])), y = K[i][1] + (K[i + 1][1] - K[i][1]) * u; CLOCK[m.dio] = y;
        const s = String(Math.floor(y)); if (s !== last && d && d.rise > 0.9) { last = s; yr.textContent = s; if (ex) ex.textContent = s; document.body.classList.add('clocked'); } f(t); };
    },
  };
}
