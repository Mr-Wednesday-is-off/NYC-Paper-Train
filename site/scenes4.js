// 1776: what moves in the four battle miniatures, and the scenes that play them. Same helpers as scenes3.js.
import { CLOCK } from './scenes.js';

export function moreMiniatures4(H) {
  const { THREE, setInst, setInstRoll, hideInst, puffs, clamp01, look, mobile } = H;
  const smo = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const next = (used, nm) => { const i = used[nm] = used[nm] || 0; used[nm] = i + 1; return i; };
  const trim = (I, used, list) => { for (const nm of list) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i); };
  const jit = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
  const line = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = clamp01((t - a[0]) / (b[0] - a[0])), e = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * e; };
  const RED = '#b5282c', BLUE = '#2f4468', SHIRT = ['#c8a873', '#b08d5a', '#d3bb8c', '#9a7a4c', '#3f5a7a'], CONT = ['#7a5a3c', '#3f5a7a', '#c8a873', '#5f6b4a', '#8a6f52'];
  const man = (I, used, nm, x, y, h, yaw, col, T, i, run = 0, k = 1) => { const q = next(used, nm); if (q < I[nm].count) setInst(I[nm], q, x, h + (run ? Math.abs(Math.sin(T * 9 + i * 1.7)) * 0.13 * run : 0), y, yaw, k, k, col); };
  const lying = (I, used, x, y, h, yaw, col) => { const q = next(used, 'soldier'); if (q < I.soldier.count) setInstRoll(I.soldier, q, x, h + 0.24, y, yaw, Math.PI / 2, 1, col); };
  const smokeInit = (d, root, n = 260) => { d.smk = puffs(root, mobile ? n * 0.6 | 0 : n, 0.03); d.last = 0; };
  const shot = (d, x, y, h, dx, dy, big = 1) => { d.smk.emit(x, y, h, dx * 2, dy * 2, 0.1, 0.16, [4, 2.2, 0.7, 0.95]); for (let k = 0; k < (big > 1 ? 5 : 1); k++) d.smk.emit(x + dx * k * 0.5, y + dy * k * 0.5, h + 0.15, dx * (0.8 + Math.random() * 1.6) * big + (Math.random() - 0.5), dy * (0.8 + Math.random() * 1.6) * big + (Math.random() - 0.5), 0.7 + Math.random() * 0.6, 2.4 + Math.random() * 1.4, [0.9, 0.89, 0.86, 0.34]); };
  const since = (d, tt, times, fn) => { for (const v of times) if (d.last < v && tt >= v && tt - v < 0.7) fn(v); };
  const clock = (T, len) => CLOCK.war ?? (T % len);
  return {
    // Gowanus, Brooklyn. The front edge faces the creek; the Americans run for it while the Marylanders charge the stone house
    gowanus: {
      need: [['soldier', mobile ? 140 : 190], ['soldierf', 90], ['hessian', 18], ['cannon', 2]],
      g: (x, y) => 0.3 * Math.sin(x * 0.08) * Math.cos(y * 0.1) + 9.5 * smo(20, 52, y + 5 * Math.sin(x * 0.045)) - 1.9 * (1 - smo(-23, -15, y + 3 * Math.sin(x * 0.06 + 1))),
      init(d, root) { smokeInit(d, root); },
      update(d, T, y0, I, used, dt = 0.016) {
        const tt = clock(T, 33), g = this.g, N = 40, A = [-58, -7], B = [-12, 0.5], ax = B[0] - A[0], ay = B[1] - A[1], L = Math.hypot(ax, ay), ux = ax / L, uy = ay / L, fwd = Math.atan2(uy, ux);
        // two charges
        const s = tt < 17 ? line([[0, 0], [5.4, 0], [10.4, 1], [12.8, 0.97], [16.4, 0.08], [17, 0]], tt) : line([[17, 0], [18.8, 0], [23.4, 1.04], [26, 1], [30, 0.1], [33, 0]], tt), back = (tt > 12.8 && tt < 17) || tt > 26, moving = (tt > 5.4 && tt < 10.4) || (tt > 12.8 && tt < 16.6) || (tt > 18.8 && tt < 23.4) || (tt > 26 && tt < 31);
        for (let i = 0; i < N; i++) {
          const r = Math.floor(i / 10), f = i % 10 - 4.5, lost = i % 8 === 3 ? 11.2 + r * 0.4 : i % 7 === 5 ? 24.2 + r * 0.35 : 99, off = -r * 2.1 + jit(i, 1) * 1.4, lat = f * 1.75 + jit(i, 2);
          if (tt > lost) { const S = lost < 17 ? 1 : 1.04, x = A[0] + ax * S + ux * off - uy * lat, y = A[1] + ay * S + uy * off + ux * lat; lying(I, used, x, y, g(x, y), jit(i, 5) * 6, SHIRT[i % 5]); continue; }
          const x = A[0] + ax * s + ux * off - uy * lat, y = A[1] + ay * s + uy * off + ux * lat; man(I, used, back || !moving && tt < 5.4 ? 'soldier' : 'soldierf', x, y, g(x, y), back && moving ? fwd + Math.PI : fwd, SHIRT[i % 5], T, i, moving ? 1.5 : 0);
        }
        // the British line in front of the house, and more behind it
        for (let i = 0; i < 34; i++) { const x = -1.6 + (i % 2) * 1.3, y = -13 + Math.floor(i / 2) * 1.28; man(I, used, 'soldierf', x, y, g(x, y), Math.PI, RED, T, i); }
        for (let i = 0; i < 30; i++) { const x = 21 + Math.floor(i / 6) * 1.9, y = -9 + (i % 6) * 1.7; man(I, used, 'soldier', x, y, g(x, y), Math.PI, RED, T, i); }
        for (let i = 0; i < 32; i++) { const u = (T * 1.25 + i * 2.1) % 68, x = 84 - (i % 2) * 0.2 - u * 0.8, y = 14 - x * 0.05 - 12 + (i % 2) * 1.3 - 0.6, k = clamp01(Math.min(84 - x, x - 31) / 3); if (k > 0) man(I, used, 'soldier', x, y, g(x, y), Math.PI, RED, T, i, 0.6, k); }
        { const p = smo(16, 25, tt); for (let i = 0; i < 16; i++) { const x = -44 + (i % 8) * 1.7 + p * 9, y = 38 - Math.floor(i / 8) * 1.8 - p * 17; man(I, used, 'hessian', x, y, g(x, y), -Math.PI / 2 - 0.5, BLUE, T, i, tt > 16 && tt < 25 ? 0.8 : 0); } }
        [[-2.6, 6.6], [-2.6, -16.2]].forEach(([x, y], q) => setInst(I.cannon, next(used, 'cannon'), x, g(x, y), y, Math.PI, 1.15, 1.15, null));
        // the rest of the army wades across the creek
        for (let i = 0; i < 46; i++) { const u = (T * 0.034 + i / 46 + jit(i, 3) * 0.02 + 1) % 1, x = -46 + ((i * 17.3) % 62) + Math.sin(T * 0.3 + i) * 0.6, y = -11 - u * 36, wet = smo(-17, -22, y), k = clamp01(Math.min(u, 1 - u) * 14); man(I, used, 'soldier', x, y, Math.max(g(x, y), -2.0 + wet * 0.0) + wet * 0.05, -Math.PI / 2 + jit(i, 4) * 0.6, CONT[i % 5], T, i, 1 - wet * 0.6, k); if (wet > 0.8 && Math.random() < dt * 0.8) d.smk.emit(x, y, -1.1, 0, 0, 0.5, 0.7, [0.95, 0.98, 1, 0.5]); }
        for (let i = 0; i < 9; i++) { const u = (T * 0.05 + i / 9) % 1, y = -14 - u * 34, k = clamp01(Math.min(u, 1 - u) * 14); man(I, used, 'soldier', -66, y, 0.02, -Math.PI / 2, CONT[i % 5], T, i, 1, k); }
        since(d, tt, [6.4, 7.7, 8.9, 9.9, 11, 12.1, 19.9, 21.1, 22.3, 23.3, 24.4, 25.6], v => { for (let i = 0; i < 17; i++) if (Math.random() < 0.8) shot(d, -3.0, -13 + i * 1.28, g(-3, 0) + 1.45, -1, 0); if (v !== 6.4 && Math.round(v * 10) % 2) shot(d, -4.4, 6.6, 1.3, -1, 0, 2.2); else shot(d, -4.4, -16.2, 1.3, -1, 0, 2.2); });
        since(d, tt, [10.6, 11.6, 23.7, 25], () => { for (let i = 0; i < 9; i++) shot(d, B[0] + 1.6 + jit(i, 6), B[1] + (i - 4) * 1.9, 1.5, 1, 0.1); });
        d.last = tt; d.smk.step(dt); trim(I, used, ['soldier', 'soldierf', 'hessian', 'cannon']);
      },
    },
    // the Brooklyn ferry, all through the night of August 29. X runs from the river up the shore
    escape: {
      need: [['soldier', 90], ['whaleboat', 7], ['rowboat', 6]],
      g: (x, y) => { const s = x + 3.5 * Math.sin(y * 0.11); return -5.2 + 6.2 * smo(4, 26, s) + 7 * smo(44, 76, s) + 0.25 * Math.sin(x * 0.2) * Math.cos(y * 0.23); },
      init(d, root) {
        smokeInit(d, root, 60); d.fog = puffs(root, mobile ? 90 : 150, 0.34); d.fq = 0;
        const mk = (g, o, c) => { const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false })); q.renderOrder = 3; root.add(q); return q; };
        const top = mk(new THREE.PlaneGeometry(131.8, 73.8), 0.86, 0x47687a); top.rotation.x = -Math.PI / 2; top.position.set(-46, 0, -1);
        const fr = mk(new THREE.PlaneGeometry(131.8, 5.6), 0.5, 0x35566a); fr.position.set(-46, -2.8, 36.02); const sd = mk(new THREE.PlaneGeometry(73.8, 5.6), 0.5, 0x35566a); sd.rotation.y = Math.PI / 2; sd.position.set(-112.02, -2.8, -1);
        d.fire = root.children.filter(o => /^fire\d/.test(o.name || ''));
      },
      update(d, T, y0, I, used, dt = 0.016) {
        const tt = clock(T, 38), g = this.g, dawn = smo(18, 23, tt);
        d.fire.forEach((o, i) => { o.scale.y = 1 + 0.12 * Math.sin(T * 9 + i * 2) + 0.08 * Math.sin(T * 17 + i); if (Math.random() < dt * 2.4) { const p = [[57, -4], [66, 4], [59, 16], [69, -14]][i % 4]; d.smk.emit(p[0], p[1], g(...p) + 1.4, 0.4, 0.3, 1.6, 3.4, [0.5, 0.48, 0.46, 0.35]); } });
        // boats: full ones go, empty ones come back
        const D = [[-10.5, 1.6], [-6.5, -22.4], [1, 15]];
        for (let i = 0; i < 6; i++) {
          const [dx, dy] = D[i % 3], per = 27, t = (T * (CLOCK.war != null ? 1.15 : 0.8) + i * per / 6) % per, ly = dy + (i > 2 ? 3.6 : 0) + Math.sin(T * 0.3 + i) * 0.5, bob = Math.sin(T * 1.6 + i) * 0.07; if (tt > 27.5 && i !== 0) continue;
          if (t < 13) { const x = dx - (t / 13) ** 1.35 * 104, k = clamp01((x + 112) / 9); setInst(I.whaleboat, next(used, 'whaleboat'), x, 0.05 + bob, ly, Math.PI, k, k, ['#6b4a34', '#54636b', '#7a3a2f', '#4f5a44', '#6e5a40', '#3f4a58'][i]); }
          else if (t < 23) { const u = (t - 13) / 10, x = -108 + (dx + 108) * (1 - (1 - u) ** 1.5), k = clamp01((x + 112) / 9) * 1.5; setInst(I.rowboat, next(used, 'rowboat'), x, 0.05 + bob, ly - 4.4, 0, k, k, '#6b5a45'); }
          else setInst(I.whaleboat, next(used, 'whaleboat'), dx, 0.05 + bob, ly, Math.PI, 1, 1, ['#6b4a34', '#54636b', '#7a3a2f', '#4f5a44', '#6e5a40', '#3f4a58'][i]);
        }
        const lastX = tt > 25.5 ? -11 - (Math.max(0, tt - 27) * 1.05) ** 1.45 : -11;   // Washington's boat waits, then goes last
        if (tt > 20.5) setInst(I.whaleboat, next(used, 'whaleboat'), lastX, 0.05 + Math.sin(T * 1.6) * 0.07, 6.6, Math.PI, 1, 1, '#2f4a63');
        const wx = tt < 23.5 ? 3 : tt < 26.4 ? 3 - (tt - 23.5) / 2.9 * 13.6 : lastX + 0.4, wh = tt < 25.8 ? 1.1 : 0.35; man(I, used, 'soldier', wx, tt < 23.5 ? 3.6 : tt < 26.4 ? 3.6 + smo(23.5, 26.4, tt) * 2.6 : 6.6, wh, Math.PI, '#26406b', T, 0, tt > 23.5 && tt < 26.4 ? 0.5 : 0, 1.12);
        // regiments file down to the water without a word
        const n = Math.round(66 * (1 - dawn * 0.75)) * (tt > 25 ? 0 : 1); for (let i = 0; i < n; i++) { const u = (T * 0.95 + i * 2.2) % 74, x = 66 - u, y = 0.7 + (i % 2) * 1.7 + 1.4 * Math.sin(x * 0.09) * smo(22, 44, x), h = x < 21 ? 1.1 : g(x, y), k = clamp01(Math.min(u / 3, (74 - u) / 0.5)); if (k > 0) man(I, used, 'soldier', x, y, h, Math.PI, CONT[(i * 3) % 5], T, i, 0.5, k); }
        // morning: the British find nobody
        if (tt > 30) for (let i = 0; i < 18; i++) { const p = clamp01((tt - 30) / 5), x = 74 - p * 34 - Math.floor(i / 6) * 1.9 + (i % 3) * 0.3, y = -5 + (i % 6) * 2.1; man(I, used, 'soldier', x, y, g(x, y), Math.PI, RED, T, i, p < 1 ? 0.7 : 0, clamp01((74 - x) / 3)); }
        d.fq += dt * (4 + 34 * dawn) * (1 - 0.85 * smo(28, 32, tt)); while (d.fq >= 1) { d.fq--; d.fog.emit(-108 + Math.random() * 150, -34 + Math.random() * 68, 0.5 + Math.random() * 3.5, 1.2, 0.4, 0.12, 8, [0.9, 0.92, 0.94, 0.1 + 0.26 * dawn]); }
        d.fog.step(dt); d.last = tt; d.smk.step(dt); trim(I, used, ['soldier', 'whaleboat', 'rowboat']);
      },
    },
    // Split Rock Road, the Bronx. The British come from the right; Glover's men wait behind one stone wall after another
    pell: {
      need: [['soldier', 120], ['soldierf', 84], ['hessian', 26]],
      rd: x => 2.6 * Math.sin(x * 0.03),
      g(x, y) { return 2.4 * smo(60, -70, x) + 0.4 * Math.sin(x * 0.09 + 1) * Math.cos(y * 0.11) * Math.min(1, Math.abs(y - this.rd(x)) / 8) + 4.5 * smo(20, 44, y) - 0.8 * smo(22, 38, -y) - 4.6 * smo(86, 96, -(x + 2 * Math.sin(y * 0.1))); },
      init(d, root) { smokeInit(d, root, 300); },
      update(d, T, y0, I, used, dt = 0.016) {
        const tt = clock(T, 36), W = [46, 4, -42], N = 26, g = (x, y) => this.g(x, y);
        const F = [[6.2, 8.2, 10.2], [18.2, 20.2, 22.2], [29.2, 31.2, 33.2]], out = [11, 23, 99];
        W.forEach((wx, q) => {
          for (let i = 0; i < N; i++) {
            const side = i % 2 ? 1 : -1, a = 4.4 + Math.floor(i / 2) * 1.75, px = wx - 1.9 - a * (side > 0 ? 0.11 : 0.075), py = this.rd(wx) + side * a, go = clamp01((tt - out[q] - (i % 5) * 0.12) / 5.4);
            if (go <= 0) { const v = F[q].find(v => tt > v - 0.7 && tt < v + 0.75); const up = v ? smo(v - 0.7, v - 0.3, tt) * (1 - smo(v + 0.35, v + 0.75, tt)) : 0; man(I, used, 'soldierf', px, py, g(px, py) - 0.62 * (1 - up), 0, CONT[(i + q) % 5], T, i); }
            else { const X = q ? -76 : W[1] - 32, x = px + (X - px) * go, y = py + (this.rd(x) + side * (2 + (i % 6) * 1.2) - py) * smo(0.1, 0.7, go), k = q ? 1 - smo(0.9, 1, go) : 1 - smo(0.92, 1, go); if (k > 0.02) man(I, used, 'soldier', x, y, g(x, y), Math.PI, CONT[(i + q) % 5], T, i, 1.4, k); }
          }
        });
        const head = line([[0, 112], [6.4, 60], [8, 61], [10.6, 70], [12.5, 68], [18, 19], [20, 20], [22.6, 29], [24.5, 26], [29.2, -26], [31, -25], [33.6, -14], [36, -12]], tt), halt = F.flat().some(v => tt > v && tt < v + 1.6);
        for (let i = 0; i < 76; i++) {
          const row = Math.floor(i / 4), x = head + row * 1.75 + jit(i, 1) * 0.25, f = (i % 4) - 1.5, y = this.rd(x) + f * 1.05, k = clamp01((104 - x) / 5); if (k <= 0) continue;
          const c = row > 12; man(I, used, c ? 'hessian' : row < 3 && halt ? 'soldierf' : 'soldier', x, y, g(x, y), Math.PI, c ? BLUE : RED, T, i, halt ? 0 : 0.8, k);
        }
        [[7, 60, 1.2], [9, 63, -1.6], [10.4, 66, 0.6], [19, 21, 1.8], [21, 24, -1.2], [30, -24, 1.4], [32, -21, -1.5]].forEach(([v, x, o], i) => { if (tt > v) lying(I, used, x, this.rd(x) + o, g(x, this.rd(x) + o), i * 1.7, RED); });
        [[9.6, 43, 9], [21.6, 1, -8]].forEach(([v, x, y], i) => { if (tt > v) lying(I, used, x, y, g(x, y), i * 2 + 1, CONT[i]); });
        F.forEach((V, q) => since(d, tt, V, () => { for (let i = 0; i < N; i++) if (Math.random() < 0.85) { const s = i % 2 ? 1 : -1, a = 4.4 + Math.floor(i / 2) * 1.75, x = W[q] - 0.6, y = this.rd(W[q]) + s * a; shot(d, x, y, g(x, y) + 1.4, 1, -s * 0.25); } }));
        since(d, tt, [7.3, 9.3, 19.3, 21.3, 30.3, 32.3], () => { for (let i = 0; i < 8; i++) shot(d, head - 1.2, this.rd(head) + (i - 3.5) * 0.6, g(head, 0) + 1.4, -1, jit(i, 9) * 0.5); });
        d.last = tt; d.smk.step(dt); trim(I, used, ['soldier', 'soldierf', 'hessian']);
      },
    },
    // the north end of Mount Washington. Two cannon on the ridge; the Hessians climb from the right
    tryon: {
      need: [['soldier', 40], ['soldierf', 30], ['hessian', 64], ['cannon', 2], ['woman', 2]],
      g(x, y) { let z = 19 * (1 - smo(4, 62, x + 3 * Math.sin(y * 0.12))) + 0.9 * Math.sin(x * 0.33 + y * 0.12) * Math.cos(y * 0.27) * smo(2, 14, x) * (1 - smo(56, 70, x)); z *= 1 - 0.92 * smo(24, 42, y); return z * (1 - 0.35 * smo(22, 36, -y)); },
      init(d, root) { smokeInit(d, root, 260); },
      update(d, T, y0, I, used, dt = 0.016) {
        const tt = clock(T, 32), g = (x, y) => this.g(x, y), A = [3, 5.2, 7.6, 14.4, 16.8, 19.2, 21.6, 24], B = [4.1, 6.6, 9.4, 11.8, 15.6, 18, 20.4], guns = [[0.6, -2.9, A], [0.6, 6.5, B]];
        guns.forEach(([x, y, V]) => { let r = 0; for (const v of V) if (tt >= v) r = Math.max(r, Math.exp(-(tt - v) * 2.2)); setInst(I.cannon, next(used, 'cannon'), x - r * 1.1, g(x, y), y, 0, 1.2, 1.2, null); });
        // John Corbin at the near gun, and Margaret, who has carried water and tools to the crews
        const dead = tt > 9.2, go = smo(10.2, 12.8, tt), hurt = tt > 25.4;
        if (!dead) man(I, used, 'soldier', -0.7, -1.5, g(-1, -1.5), 0.1, '#3f5a7a', T, 1); else lying(I, used, -3.6, -4.6, g(-3.6, -4.6), 0.7, '#3f5a7a');
        { const q = next(used, 'woman'), x = -9 + go * 8.2, y = 4 - go * 5.4; if (hurt) setInstRoll(I.woman, q, -1.8, g(-2, -1.4) + 0.22, -1.2, 0.4, Math.PI / 2 * smo(25.4, 26.2, tt), 1, '#9c3b2c'); else setInst(I.woman, q, x + (go >= 1 ? Math.sin(T * 2.2) * 0.35 : 0), g(x, y) + (go > 0 && go < 1 ? Math.abs(Math.sin(T * 10)) * 0.12 : 0), y, go > 0 && go < 1 ? -0.58 : go >= 1 ? 0 : -0.3, 1.02, 1.02, '#9c3b2c'); }
        [[-0.9, -4.4], [-0.8, 5.2], [-1.0, 7.9], [-2.6, 6.4]].forEach(([x, y], i) => man(I, used, 'soldier', x, y, g(x, y), 0.1 * i, '#3f5a7a', T, i + 3));
        for (let i = 0; i < 24; i++) { const y = -13 + i * 1.3; if (Math.abs(y + 2.9) < 1.6 || Math.abs(y - 6.5) < 1.6) continue; const x = 1.7 - Math.max(0, -y - 9) * 0.9; man(I, used, 'soldierf', x, y, g(x, y), 0, ['#7d8a5a', '#b08d5a', '#8f7a4e'][i % 3], T, i); if (tt < 27 && Math.random() < dt * 0.34) shot(d, x + 1.4, y, g(x, y) + 1.45, 1, 0); }
        // the climb: thrown back twice, then up to the top
        const p = line([[0, 0], [7.4, 27], [10, 16], [16.4, 42], [19, 28], [28, 60], [32, 61]], tt);
        for (let i = 0; i < 60; i++) { const row = Math.floor(i / 12), x0 = 76 - p + row * 2.6 + jit(i, 1) * 1.8, x = Math.max(5.6 + row * 0.8, x0), y = -14 + (i % 12) * 2.7 + jit(i, 2) * 1.4, k = clamp01((74 - x) / 5), fell = i % 11 === 4 ? 8.4 : i % 13 === 7 ? 17 : 99; if (k <= 0) continue; if (tt > fell) { const s = fell < 10 ? 76 - 24 + row * 2.6 : 76 - 39 + row * 2.6; lying(I, used, Math.min(70, s), y, g(Math.min(70, s), y), i, BLUE); continue; } man(I, used, 'hessian', x, y, g(x, y), Math.PI, i % 5 ? BLUE : '#3b5a48', T, i, 0.9, k); if (Math.random() < dt * 0.12 && tt < 28) shot(d, x - 1.4, y, g(x, y) + 1.45, -1, 0); }
        guns.forEach(([x, y, V]) => since(d, tt, V, () => { shot(d, x + 1.9, y, g(x, y) + 1.4, 1, 0, 2.6); shot(d, x + 2.2, y, g(x, y) + 1.5, 1, 0.15, 2); const hx = 20 + Math.random() * 18, hy = y + (Math.random() - 0.5) * 16; for (let k = 0; k < 9; k++) d.smk.emit(hx + Math.random() * 2, hy + Math.random() * 2, g(hx, hy) + 0.4, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.4 + Math.random() * 2, 1.8, [0.42, 0.33, 0.24, 0.8]); }));
        d.last = tt; d.smk.step(dt); trim(I, used, ['soldier', 'soldierf', 'hessian', 'cannon', 'woman']);
      },
    },
  };
}

export function moreScenes4(H) {
  const { VIG, look, base } = H;
  return {
    // a miniature with a story clock of its own: m.dawnAt turns night to morning, m.fogAt brings the fog in
    async battle(m, vs) {
      const f = await base.mini(m, vs), quiet = VIG.onClear; let dawn = false; CLOCK.war = 0;
      VIG.onClear = () => { if (quiet) quiet(); CLOCK.war = null; };
      return t => { CLOCK.war = t; if (m.fogAt) { let v = m.fogAt[0][1]; for (const [ft, fv] of m.fogAt) if (t >= ft) v = fv; look.setFog(v); } if (m.dawnAt && t >= m.dawnAt && !dawn) { dawn = true; look.goTo(0, 6); } f(t); };
    },
  };
}
