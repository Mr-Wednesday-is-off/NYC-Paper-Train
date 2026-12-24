// Grand Central's miniature, and map scenes that show why a line was built or closed. Same helpers as scenes2.js.
import { CLOCK } from './scenes.js';

export function moreMiniatures3(H) {
  const { THREE, setInst, hideInst, runTrain, puffs, clamp01, smooth, makeCuts, stepCuts, look } = H;
  const next = (used, nm) => { const i = used[nm] = used[nm] || 0; used[nm] = i + 1; return i; };
  const trim = (I, used, list) => { for (const nm of list) for (let i = used[nm] || 0; i < I[nm].count; i++) hideInst(I[nm], i); };
  const fade = (x, a, b, w = 6) => clamp01(Math.min(x - a, b - x) / w);
  return {
    // Seneca Village: X runs north along the lane, the front faces east. Every part named gYYYY grows in its year
    seneca: {
      need: [['person', 46], ['woman', 34], ['cow', 3], ['carriage', 1], ['gull', 4]], year: y => CLOCK.seneca ?? y,
      lane: x => 1 + 4.5 * Math.sin(x * 0.034 + 0.4),
      walkY(x, yy) { return this.lane(x) + yy; },
      walkH(x, y) {   // the same ground as in blender/seneca.py
        const d = ((x + 77) / 21) ** 2 + ((y - 33) / 14) ** 2; let z = 0.35 * Math.sin(x * 0.07 + 1) * Math.cos(y * 0.09) + Math.max(0, y - 22) * 0.06 + 11 * Math.exp(-d * 1.15) + 0.9 * Math.sin(x * 0.9) * Math.cos(y * 0.7) * Math.exp(-d);
        z += 4.2 * Math.exp(-(((x - 84) / 13) ** 2 + ((y - 37) / 9) ** 2)) + 2.2 * Math.exp(-(((x + 8) / 9) ** 2 + ((y + 32) / 5) ** 2)); return (x + 60) ** 2 + (y - 14.5) ** 2 < 16 ? z - 0.8 : z;
      },
      CHIM: [[34.6, 13.7, 7.9, 1826], [52.1, 15.5, 7.7, 1826], [-19.7, 12.2, 6.6, 1828], [36.4, -11.3, 6.6, 1830], [17.7, -12, 7.6, 1832], [-43.2, -9, 7.6, 1842], [-39.9, 16.8, 10.6, 1846], [4.8, 16.7, 6.4, 1846], [-65, -10.5, 6.2, 1848], [27, -25.8, 6.6, 1849]],
      init(d, root) { d.grow = root.children.map(o => { const m = /^g(\d{4})/.exec(o.name || ''); return m ? [o, +m[1] + 0.05] : null; }).filter(Boolean); d.wild = root.children.find(o => (o.name || '').startsWith('n_')); d.smoke = puffs(root, 90, 0.013); d.sq = 0; },
      update(d, T, y, I, used, dt = 0.016) {
        for (const [o, a] of d.grow) { const u = clamp01((y - a) / 0.7), k = u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; o.visible = u > 0; o.scale.y = Math.max(0.001, k); }
        if (d.wild) { const k = 1 - smooth(1826, 1834, y); d.wild.visible = k > 0.02; d.wild.scale.y = Math.max(0.01, k); }
        const G = (x, yy) => this.walkH(x, yy), DR = ['#8c3b2e', '#3f5f7a', '#6d5a86', '#4f6b4a', '#a8793a', '#7a7f86', '#5a3d32'], CO = ['#3b352e', '#5a4632', '#38424d', '#6b5a45', '#2f2c2a', '#7a6a52'];
        const man = (x, yy, yaw, i, k = 1, c) => { const j = next(used, 'person'); if (j < I.person.count) setInst(I.person, j, x, G(x, yy) + 0.05, yy, yaw, k, k, c || CO[i % CO.length]); };
        const lady = (x, yy, yaw, i, k = 1, up = 0) => { const j = next(used, 'woman'); if (j < I.woman.count) setInst(I.woman, j, x, G(x, yy) + 0.05 + up, yy, yaw, k, k, DR[i % DR.length]); };
        if (y < 1826.6) { man(29.6, 7.2, 5.1 + Math.sin(T * 0.7) * 0.2, 0, 1, '#7a3a2a'); lady(31.0, 7.5, 4.5, 1); man(48, 9.8, 4.9, 2, 1, '#2f3f55'); man(50, 9.6, 4.2 + Math.sin(T * 0.5) * 0.3, 3); lady(47, 10.8, 5.2, 2); }
        if (y > 1827) {   // on the lane, both ways
          const n = Math.min(10, Math.floor((y - 1825) / 2.6)); for (let i = 0; i < n; i++) { const dir = i % 2 ? 1 : -1, u = ((T * (1.0 + (i % 3) * 0.14) + i * 23.7) % 186) - 93, x = dir * u, k = fade(x, -96, 96), yy = this.lane(x) - 0.9 + (i % 3) * 0.7; if (k > 0.2) lady(x, yy, dir > 0 ? 0 : Math.PI, i, 1, Math.abs(Math.sin(T * 6 + i)) * 0.03); }
        }
        const work = [[30, 24.4, 1.2, 1828], [48, 23, 2.8, 1828], [38, -17, 0.4, 1834], [21, -17.6, 2.0, 1834], [64, 22.6, 1.0, 1834], [-29, -16.4, 0.7, 1845], [-3, -15.4, 2.2, 1845], [57, -17, 1.6, 1845], [-46, -30, 0.3, 1851], [31, -32, 1.9, 1851], [11.4, -12.6, 1.4, 1835], [50.6, 24, 2.4, 1835], [-15, -9.6, 1.5, 1835], [78, 8.6, 3.6, 1839], [-64, -12.4, 4.4, 1849], [62.5, 9.2, 4.6, 1830], [66, 9.4, 4.9, 1830], [-40.4, 11.6, 4.7, 1847]];
        work.forEach(([x, yy, a, y0], i) => { if (y > y0) { const w = a + Math.sin(T * 0.8 + i * 2.1) * 0.35; if (i % 3 === 1) man(x, yy, w, i); else lady(x, yy, w, i + 3); } });
        if (y > 1829) { const u = (T * 0.055) % 1, f = u < 0.42 ? u / 0.42 : u < 0.5 ? 1 : u < 0.92 ? 1 - (u - 0.5) / 0.42 : 0, x = -44 - 13.4 * f, yy = 10.6 + 1.6 * f; lady(x, yy, u < 0.45 ? Math.PI : 0, 4); if (y > 1846) man(x + 2, yy - 0.6, u < 0.45 ? Math.PI : 0, 1, 0.68); }   // to Tanner's Spring and back
        if (y > 1846.9) { for (let i = 0; i < 9; i++) { const a = T * 0.55 + i * 0.698, x = 9.6 + 2.5 * Math.cos(a), yy = 8.8 + 2.1 * Math.sin(a); (i % 2 ? man : lady)(x, yy, a + 1.57, i * 2 + 1, 0.64); } lady(4.6, 11.4, 5.0, 0); for (let i = 0; i < 4; i++) { const p = (T * 2.2 + i * 1.7) % 16, x = -1 + Math.abs(p - 8) * 1.1; man(x, 7.2 + i * 0.35, p < 8 ? Math.PI : 0, i + 2, 0.62); } }   // the school yard
        if (y > 1853.9) for (let i = 0; i < 12; i++) { const u = (T * 0.03 + i / 12) % 1, yy = 3.2 + u * 9.2, x = 21.5 + (i % 2 ? 0.7 : -0.7), k = clamp01(Math.min(u, 1 - u) * 10); const up = yy > 11.6 ? 0 : 0; (i % 3 === 0 ? man : lady)(x, yy, Math.PI / 2, i + 1, k, up); }   // Sunday at AME Zion
        if (y > 1830) for (let i = 0; i < 3; i++) { const a = [0.4, 2.7, 4.9][i], x = -82 + i * 6, yy = -22 + (i % 2) * 5; setInst(I.cow, next(used, 'cow'), x, G(x, yy), yy, a + Math.sin(T * 0.15 + i) * 0.3, 1, 1, ['#7a4a30', '#efe6d6', '#4a3428'][i]); }
        if (y > 1829) { const u = (T * 2.6) % 210 - 105, k = fade(u, -98, 98, 8), yy = this.lane(u), h = Math.atan2(this.lane(u + 1) - this.lane(u - 1), 2); if (k > 0) setInst(I.carriage, next(used, 'carriage'), u, G(u, yy) + 0.05, yy, h, k, k, '#6b4a30'); }
        d.sq += dt * 11; while (d.sq >= 1) { d.sq--; const c = this.CHIM[Math.floor(Math.random() * this.CHIM.length)]; if (y > c[3] + 0.8) d.smoke.emit(c[0], c[1], c[2] + G(c[0], c[1]), 0.8, 0.5, 1.2 + Math.random() * 0.5, 5, [0.88, 0.87, 0.85, 0.34]); }
        d.smoke.step(dt); trim(I, used, ['person', 'woman', 'cow', 'carriage', 'gull']);
      },
    },
    // X runs north, up Park Avenue; the open side faces east. 42nd Street is at the left end
    grand: {
      need: [['loco_freight', 6], ['coach', 34], ['smotor', 6], ['mncar', 20], ['streetcar', 4], ['flivver', 14], ['auto', 14], ['crane', 2]],
      year: y => CLOCK.grand ?? y,
      CUT: {
        e1_: [[20, 176, -20, 22], [[1908.2, 4], [1909.9, -13.5]]], e2_: [[20, 176, 22, 66], [[1909.6, 4], [1911.1, -13.5]]], e3_: [[-35, 20, -20, 66], [[1910.9, 4], [1911.5, -13.5]]],
        o1_: [[-31, 20, -18, 62], [[1910.45, 48], [1911.0, -2]]], o2_: [[21, 91, -15, 60], [[1907.8, 34], [1908.3, -1]]], o3_: [[20, 176, -18, 21], [[1908.1, 12], [1908.3, -1]]], o4_: [[20, 176, 24, 66], [[1909.4, 12], [1909.65, -1]]],
        u1_: [[38, 176, -20, 66], [[1909.2, -14], [1910.4, -5.4], [1911.6, 2]]], u2_: [[-35, 38, -20, 66], [[1911.4, -14], [1912.0, -2]]], b1_: [[-4, 38, -20, 66], [[1911.5, -5], [1913.0, 50]]], b2_: [[-34, -4, -20, 66], [[1911.7, -2], [1913.05, 42]]],
        w1_: [[41, 75, -15, 60], [[1913.3, 0], [1914.4, 27], [1960.3, 27], [1960.9, 0]]], p1_: [[85, 142, -14, 8], [[1915.5, 0], [1917.3, 68]]], p2_: [[85, 142, 36, 62], [[1919.5, 0], [1921.2, 66]]], p3_: [[151, 174, -15, 60], [[1927.2, 0], [1929.1, 176]]], q1_: [[40, 78, -15, 60], [[1960.9, 0], [1963.1, 250]]],
      },
      init(d, root) {
        makeCuts(d, root, this.CUT); d.dust = puffs(root, 90, 0.022); d.smoke = puffs(root, 340, 0.05); d.sq = 0;
        d.tower = root.children.find(o => (o.name || '').startsWith('t1_'));
        // sunlight falling from the south windows onto the concourse floor
        const pos = [], col = [], idx = [];
        for (let j = 0; j < 5; j++) for (const dy of [-3.1, 0, 3.1]) {
          const m = -20 + 0.6 + j * 15.8 + 7.9 + dy, Q = [[m - 1.3, 10], [m - 1.3, 16.2], [m + 1.3, 16.2], [m + 1.3, 10]];
          for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4], v = pos.length / 3; for (const [q, e] of [[a, 0], [b, 0], [b, 1], [a, 1]]) { const L = e ? (q[1] + 3.5) * 1.25 : 0; pos.push(-2.6 + L, q[1] - L / 1.25, -(q[0] + L * 0.12)); col.push(1, 0.9, 0.68, e ? 0.03 : 0.42); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
        d.beams = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); d.beams.renderOrder = 4; root.add(d.beams);
        // hand-painted signs for the people who came to save the building
        d.signs = new THREE.Group(); root.add(d.signs);
        [['SAVE', 'GRAND CENTRAL'], ['NO TOWER', 'ON OUR STATION'], ['REMEMBER', 'PENN STATION'], ['KEEP IT', 'GRAND'], ['HANDS OFF', 'GRAND CENTRAL'], ['NOT AGAIN', '']].forEach((w, i) => {
          const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d'); x.fillStyle = ['#fffdf5', '#ffe9a8', '#fffdf5', '#dff0e6', '#ffd9cf', '#fffdf5'][i]; x.fillRect(0, 0, 256, 160); x.fillStyle = ['#b3261e', '#1c1b19', '#1f4f9a'][i % 3]; x.textAlign = 'center'; x.font = '800 54px "Inter Tight", Arial, sans-serif'; x.fillText(w[0], 128, w[1] ? 72 : 98, 236); x.font = '800 34px "Inter Tight", Arial, sans-serif'; x.fillText(w[1], 128, 122, 236);
          const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.7), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })), p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 5), new THREE.MeshBasicMaterial({ color: 0x7a5a3a })); s.rotation.y = -Math.PI / 2; p.position.y = -1.6; s.add(p);
          s.position.set(-45.4 - (i % 2) * 2.6, 3.4 + (i % 3) * 0.35, -(6 + i * 5.6)); d.signs.add(s); s.userData.h = s.position.y;
        });
      },
      update(d, T, y, I, used, dt = 0.016) {
        const X0 = -66, X1 = 176; stepCuts(d, y, dt);
        // ---- the smoky yard, and later the quiet electric engines
        const steam = y < 1906.95, green = '#3a4a3c', dark = '#4a3a30', emit = [];
        if (y < 1909.4) {
          const east = y < 1908.1, W = y < 1907.8 ? 96 : 26;
          const L = [[-12.6, 0, 1, 150], [-8.2, 19, 1, 126], [0.6, 33, 1, 142], [9.4, 9, 0, 104], [28.8, 26, 1, 134], [37.6, 14, 1, 150], [46.4, 40, 0, 116]];
          for (const [yy, off, moves, park] of L) {
            if (yy < 22 && !east) continue;
            const t = (T + off) % 46, stop = 34, far = 280, h = !moves ? park - 60 : t < 14 ? stop + far * (1 - t / 14) ** 2 : t < 24 ? stop : t < 40 ? stop + far * ((t - 24) / 16) ** 2 : null; if (h == null) continue;
            const eng = steam || (off % 3 === 0 && y < 1907.5) ? ['loco_freight', 17, '#23211f'] : ['smotor', 12, '#2c3530'];
            runTrain(I, used, h, -1, yy, 0.26, [eng, ...Array(moves ? 4 : 2).fill(['coach', 24.1, off % 2 ? green : dark])], 22, X1);
            if (eng[0] === 'loco_freight' && h + 3 < X1) emit.push([h + 3.2, yy, moves && t > 14 && t < 24 ? 0.7 : 1]);
          }
        }
        if (emit.length) { d.sq += dt * 34; while (d.sq >= 1) { d.sq--; const e = emit[Math.floor(Math.random() * emit.length)]; if (Math.random() < e[2]) { const g = 0.28 + Math.random() * 0.22; d.smoke.emit(e[0] + (Math.random() - 0.5), e[1] + (Math.random() - 0.5), 5.0, -1.4 - Math.random(), 0.8, 2.3 + Math.random() * 1.6, 7.5, [g, g * 0.97, g * 0.93, 0.62]); } } }
        d.smoke.step(dt);
        // ---- two buried levels: every track ends here, so each train backs out the way it came
        if (y >= 1912.95) {
          const run = (yy, z, off, set) => { const t = (T + off) % 52, Ln = set.reduce((q, c) => q + c[1], 0), far = X1 - 42 + Ln + 6, h = t < 12 ? 42 + far * (1 - t / 12) ** 2 : t < 28 ? 42 : t < 42 ? 42 + far * ((t - 28) / 14) ** 2 : null; if (h != null) runTrain(I, used, h, -1, yy, z, set, 40, X1); };
          const set = (k, c) => y < 1968 ? [['smotor', 12, '#2c3530'], ...Array(3).fill(['coach', 24.1, y < 1948 ? green : '#5d6468'])] : y < 1984 ? [['smotor', 12, '#22262a'], ...Array(3).fill(['coach', 24.1, '#39424a'])] : Array(k).fill(['mncar', 26, c]);
          run(-14.25, -4.8, 0, set(4, '#1f4f9a')); run(-1.2, -4.8, 27, set(4, '#b3202c')); run(-14.25, -11.6, 34, set(4, '#b3202c')); run(-1.2, -11.6, 9, set(4, '#1f4f9a'));
        }
        // ---- 42nd Street and Park Avenue
        const car = y < 1942 ? 'flivver' : 'auto', CC = car === 'auto' ? ['#e0b02c', '#3d5a73', '#8c3a32', '#e0b02c', '#d9d4c6', '#44503f'] : ['#2a2a2c', '#7a2622', '#d9a520', '#2f4a63', '#2a2a2c', '#d9a520'];
        const laneY = (nm, xx, dir, sp, off, h, col) => { const u = (T * sp + off) % 104 - 7, yy = dir > 0 ? -20 + u : 70 - u, k = fade(yy, -20, 70), i = next(used, nm); if (k <= 0) hideInst(I[nm], i); else setInst(I[nm], i, xx, h, yy, dir > 0 ? Math.PI / 2 : -Math.PI / 2, k, k, col); };
        const laneX = (nm, yy, dir, sp, off, a, b, col) => { const S = b - a + 10, u = (T * sp + off) % S - 5, x = dir > 0 ? a + u : b - u, k = fade(x, a, b), i = next(used, nm); if (k <= 0) hideInst(I[nm], i); else setInst(I[nm], i, x, 0.03, yy, dir > 0 ? 0 : Math.PI, k, k, col); };
        if (y < 1946) { laneY('streetcar', -54.6, 1, 5, 0, 0.04, '#8f2f27'); laneY('streetcar', -50.2, -1, 5, 48, 0.04, '#2f5140'); laneY('streetcar', -54.6, 1, 5, 54, 0.04, '#8a6a2a'); }
        if (y > 1905) for (let j = 0; j < 4; j++) laneY(car, [-58, -46.6, -57.6, -47][j], j % 2 ? -1 : 1, 7 + j * 0.6, j * 29, 0.03, CC[j]);
        if (y >= 1919.3) for (let j = 0; j < 3; j++) laneY(car, [-39.8, -37.2, -39.6][j], j % 2 ? -1 : 1, 7.4 + j, j * 37 + 11, 6.57, CC[j + 2]);
        if (y >= 1913.2) for (let j = 0; j < 6; j++) laneX(car, j % 2 ? 30.5 : 13.5, j % 2 ? 1 : -1, 8 + (j % 3), j * 23, y < 1929 ? 78 : 80, y < 1929 ? X1 : 148, CC[j]);
        // ---- the digging
        const dig = y > 1908.3 && y < 1912.6; if (dig) { setInst(I.crane, 0, 120, y < 1910 ? -12 : -4.6, 10, Math.PI * 0.8 + Math.sin(T * 0.25) * 0.8, 0.8, 0.8, '#5a6a52'); setInst(I.crane, 1, 62, y < 1910 ? 0.1 : -4.6, 40, -0.6 + Math.sin(T * 0.2 + 2) * 0.7, 0.8, 0.8, '#7a4a30'); if (Math.random() < dt * 5 && y < 1911.2) d.dust.emit(60 + Math.random() * 90, y < 1909.8 ? -10 + Math.random() * 26 : 26 + Math.random() * 34, -9, 1, 0.4, 2, 3.4, [0.6, 0.5, 0.4, 0.45]); } else { hideInst(I.crane, 0); hideInst(I.crane, 1); }
        // ---- light, signs, and the tower that was never built
        { const n = look.U.uNight.value, gold = Math.max(0, 1 - Math.abs(look.L.h - 1) * 1.4); d.beams.visible = y >= 1913.02 && n < 0.6; d.beams.material.opacity = (0.075 + 0.1 * gold) * (1 - n) * (1 - 0.9 * look.L.rain) * (y > 1950 && y < 1998 ? 0.55 : 1); }
        d.signs.visible = y > 1975.1 && y < 1978.75; if (d.signs.visible) d.signs.children.forEach((s, i) => { s.position.y = s.userData.h + Math.abs(Math.sin(T * 2.6 + i * 1.3)) * 0.35; });
        if (d.tower) { const a = smooth(1968.45, 1969.5, y), b = smooth(1978.484, 1979.0, y); d.tower.visible = y > 1968.45 && y < 1979.0; d.tower.position.y = 260 * (1 - a) + 420 * b * b; const s = Math.max(0.02, a * (1 - b)); d.tower.scale.set(0.6 + 0.4 * s, s, 0.6 + 0.4 * s); }
        trim(I, used, ['loco_freight', 'coach', 'smotor', 'mncar', 'streetcar', 'flivver', 'auto']);
      },
    },
  };
}

// ---------------------------------------------------------------- why a line was built, or closed, told on the map itself
export function moreScenes3(H) {
  const { THREE, C, scene, VIG, vlabel, vmesh, clamp01, smooth, ll, ground, SEGS } = H;
  const ease = u => u * u * (3 - 2 * u), num = v => v >= 1e6 ? (v / 1e6).toFixed(2) + ' million' : Math.round(v / 1000) + ',000';
  const hit = (q, s) => (!q.ids || q.ids.includes(s.id)) && (!q.ops || q.ops.includes(s.ops[0][1])) && (!q.opened || (s.o >= q.opened[0] && s.o < q.opened[1])) && (!q.closed || (s.close && s.c >= q.closed[0] && s.c < q.closed[1])) && (!q.group || q.group.includes(s.group)) && (!q.not || !q.not.includes(s.id)) && (q.rail || !s.rail);
  return {
    // m.lines: [{ which segments (ids, ops, opened, closed, group) or pts: [[lon, lat]…], color, t: [from, to], how: 'draw' | 'sink' | 'dash' | 'still' }]
    // m.crowd: { at: [lon, lat], r: km, n, to: [[lon, lat, km]…], t: [leave, arrive] }   people who are packed together, then spread out
    // m.homes: [[lon, lat, km, how many, second]]   houses that go up around a new line
    // m.bars: { t: [a, b], v: [[lon, lat, name, from, to]…] }   how many people live in each borough
    // m.caps: [[text, lon, lat, from, to, kind]]
    async why(m) {
      const D = m.dist || 10, tall = innerHeight > innerWidth * 1.15, R = D * (tall ? 0.0032 : 0.0025), rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(m.id.length * 7919 + 11);
      const flat = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op });
      const at = (x, y, up = 0) => new THREE.Vector3(x, Math.max(0, ground(x, y)) + up, -y), tubes = [];
      const tube = (pts, color, t0, t1, how, wide = 1) => {
        if (pts.length < 2) return; const st = Math.max(1, Math.floor(pts.length / 46)), P = pts.filter((_, i) => i % st === 0 || i === pts.length - 1).map(([x, y]) => at(x, y, D * 0.006)); if (P.length < 2) return;
        if (how === 'dash') { const cu = new THREE.CatmullRomCurve3(P), L = cu.getLength(), n = Math.max(4, Math.round(L / (D * 0.026))), g = new THREE.CylinderGeometry(R * 1.2, R * 1.2, L / n * 0.55, 6); for (let i = 0; i < n; i++) { const a = cu.getPointAt((i + 0.25) / n), b = cu.getPointAt(Math.min(1, (i + 0.75) / n)), q = vmesh(g, flat(color)); q.position.copy(a).add(b).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); q.frustumCulled = false; q.visible = false; tubes.push({ q, dash: true, a: t0 + (t1 - t0) * i / n, off: m.fade }); } return; }
        const seg = Math.min(90, Math.max(6, P.length * 2)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), seg, R * wide, 6), q = vmesh(g, flat(color, 0.999)); q.frustumCulled = false; q.renderOrder = 5; tubes.push({ q, n: seg, t0, t1, how, color });
      };
      for (const q of m.lines || []) {
        const [a, b] = q.t || [0, 0]; if (q.pts) { tube(q.pts.map(p => ll(...p)), q.color, a, b, q.how || 'draw', q.wide); continue; }
        const S = SEGS.filter(s => hit(q, s)).sort((s, u) => q.closed ? s.c - u.c : s.o - u.o), lo = S.length ? (q.closed ? S[0].c : S[0].o) : 0, hi = S.length ? (q.closed ? S[S.length - 1].c : S[S.length - 1].o) : 1;
        S.forEach((s, i) => { const k = S.length < 2 ? 0 : 0.5 * i / (S.length - 1) + 0.5 * ((q.closed ? s.c : s.o) - lo) / Math.max(0.01, hi - lo), dur = Math.min(2.2, Math.max(0.9, (b - a) * 0.3)), t0 = a + k * Math.max(0, b - a - dur); tube(s.pts, q.color, t0, t0 + dur, q.how || 'draw', q.wide); });
      }
      // people as little dots
      let dots = null, DP = []; const dummy = new THREE.Object3D(), col = new THREE.Color();
      if (m.crowd) {
        const c = m.crowd, [cx, cy] = ll(...c.at), n = Math.round(c.n * (C.MOBILE ? 0.6 : 1)); dots = new THREE.InstancedMesh(new THREE.SphereGeometry(D * 0.0034, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n); dots.frustumCulled = false; dots.renderOrder = 6; scene.add(dots); VIG.objs.push(dots);
        for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = c.r * Math.sqrt(rnd()), go = c.to && rnd() < (c.share ?? 0.8), g = go ? c.to[Math.floor(rnd() * c.to.length)] : null, b = rnd() * 6.283, e = g ? g[2] * Math.sqrt(rnd()) : 0, [gx, gy] = g ? ll(g[0], g[1]) : [0, 0]; DP.push({ x: cx + r * Math.cos(a) * (c.sx || 1), y: cy + r * Math.sin(a), gx: gx + e * Math.cos(b), gy: gy + e * Math.sin(b), go, d: rnd(), ph: rnd() * 6.28 }); dots.setColorAt(i, col.set(['#ffcf5e', '#ff9a4a', '#ffe3a0', '#f27d52'][i % 4])); }
      }
      // houses
      let homes = null, HP = [];
      if (m.homes) {
        for (const [lon, lat, r, n, t] of m.homes) { const [x, y] = ll(lon, lat); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = r * Math.sqrt(rnd()); HP.push({ x: x + q * Math.cos(a), y: y + q * Math.sin(a), t: t + rnd() * 2.6, h: 0.7 + rnd() * 1.1, a: 0.5 + (rnd() < 0.5 ? 0 : 1.5708), c: ['#b0663f', '#9c4a36', '#d9b98c', '#c8a37c', '#e8dfcf'][i % 5] }); } }
        const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); homes = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9 }), HP.length); homes.frustumCulled = false; homes.castShadow = true; scene.add(homes); VIG.objs.push(homes); HP.forEach((h, i) => homes.setColorAt(i, col.set(h.c)));
      }
      const bars = m.bars ? m.bars.v.map(([lon, lat, name, a, b]) => { const [x, y] = ll(lon, lat), q = vmesh(new THREE.CylinderGeometry(D * 0.011, D * 0.011, 1, 20).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xd8573f, roughness: 0.6 })); q.castShadow = true; q.position.copy(at(x, y)); const l = vlabel('', 'big'); l.x = x; l.y = y; l.edge = true; return { q, l, name, a, b, h0: q.position.y, last: '' }; }) : [];
      const caps = (m.caps || []).map(c => { const l = vlabel(c[0], c[5] || 'dio'), [x, y] = ll(c[1], c[2]); l.edge = tall; l.x = x; l.y = y; l.h = Math.max(0, ground(x, y)) + D * 0.03; return [l, c]; });
      return t => {
        for (const o of tubes) {
          if (o.dash) { o.q.visible = t > o.a; if (o.off && t > o.off[0]) o.q.visible = t < o.off[0] + (o.off[1] - o.off[0]) * ((o.a * 7.31) % 1); continue; }
          const u = ease(clamp01((t - o.t0) / Math.max(0.01, o.t1 - o.t0))), F = 36;
          if (o.how === 'still') { o.q.visible = true; continue; }
          if (o.how === 'sink') { o.q.visible = u < 1; o.q.material.opacity = u > 0 ? 0.35 + 0.6 * (1 - u) * (0.6 + 0.4 * Math.sin(t * 9)) : 0.98; o.q.geometry.setDrawRange(0, Math.ceil(o.n * (1 - u)) * F); continue; }
          o.q.visible = u > 0; o.q.geometry.setDrawRange(0, Math.ceil(o.n * u) * F);
        }
        if (dots) { const [a, b] = m.crowd.t || [1e9, 1e9 + 1]; DP.forEach((p, i) => { const u = p.go ? ease(clamp01((t - a - p.d * (b - a) * 0.6) / ((b - a) * 0.4))) : 0, j = (1 - u) * D * 0.0028, x = p.x + (p.gx - p.x) * u + Math.sin(t * 2.4 + p.ph) * j, y = p.y + (p.gy - p.y) * u + Math.cos(t * 2.1 + p.ph * 1.7) * j; dummy.position.copy(at(x, y, D * (0.004 + 0.05 * Math.sin(Math.PI * u)))); dummy.scale.setScalar(clamp01((t - 0.6 - p.d) * 2) || 1e-4); dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix); }); dots.instanceMatrix.needsUpdate = true; }
        if (homes) { const s = D * 0.0075; HP.forEach((h, i) => { const u = clamp01((t - h.t) / 0.7), k = u < 1 ? 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 : 1; dummy.position.copy(at(h.x, h.y)); dummy.rotation.set(0, h.a, 0); dummy.scale.set(u > 0 ? s : 1e-5, Math.max(1e-5, s * h.h * k), u > 0 ? s * 0.8 : 1e-5); dummy.updateMatrix(); homes.setMatrixAt(i, dummy.matrix); }); dummy.rotation.set(0, 0, 0); homes.instanceMatrix.needsUpdate = true; }
        for (const b of bars) { const u = ease(clamp01((t - m.bars.t[0] - 1) / (m.bars.t[1] - m.bars.t[0] - 1))), up = smooth(m.bars.t[0], m.bars.t[0] + 1, t), v = b.a + (b.b - b.a) * u; b.q.scale.y = Math.max(1e-5, up * v / 2.6e6 * D * 0.19); b.q.visible = up > 0; b.l.show = up > 0.9; b.l.h = b.h0 + b.q.scale.y + D * 0.008; const s = b.name + ' ' + num(v); if (s !== b.last) { b.last = s; b.l.el.textContent = s; } }
        for (const [l, c] of caps) l.show = t > c[3] && t < c[4];
      };
    },
  };
}
