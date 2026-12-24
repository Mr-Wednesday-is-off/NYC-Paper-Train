"""Seneca Village, 1825 to 1857, and small figures for the scenes of the 1700s and 1800s.
X runs north (uptown) along the village lane, the front edge faces -Y (east). Parts named gYYYY_… grow out of the ground in that year."""

DIO16 = {'d_vgr1': '#a6b678', 'd_vgr2': '#9fb071', 'd_vgr3': '#adba7e', 'd_vdirt': '#c2a57c', 'd_vsoil': '#6e523a', 'd_vrow': '#6f9447', 'd_vrow2': '#87a84f', 'd_vcorn': '#c9b04c', 'd_vrock': '#9b968c', 'd_vrock2': '#86817a', 'd_vwat': '#7fb0bd',
         'd_vclap': '#efe8d8', 'd_vclap2': '#d8c7a3', 'd_vclap3': '#c9a986', 'd_vclap4': '#b9c0b4', 'd_vclap5': '#a58c70', 'd_vline': '#c9bfa9', 'd_vroof': '#6b5a4c', 'd_vroof2': '#7d6a58', 'd_vtin': '#a9b0b1', 'd_vstone': '#a79f92', 'd_vfen': '#8d755a', 'd_vpick': '#f3eee2',
         'd_vpump': '#e07b1f', 'd_vcab': '#5c8f55', 'd_vapp': '#c23b2c', 'd_vleaf': '#6d8f4c', 'd_vleaf2': '#809f57', 'd_vbark': '#6d543e', 'd_vhen': '#b4552f', 'd_vpig': '#dba79a'}
PALETTE.update({k: _lin(v) for k, v in DIO16.items()})


@model('woman')
def m_woman():   # a woman of the 1800s in a long skirt and a headscarf (the dress takes the tint)
    b = B('woman')
    b.cyl('tint', (0, 0, 0.0), (0, 0, 0.98), 0.44, 0.17, 9)
    b.cyl('tint', (0, 0, 0.98), (0, 0, 1.38), 0.17, 0.2, 8)
    b.boxz('d_vpick', 0.17, 0.3, -0.13, 0.13, 0.35, 0.98)
    b.sphere('skin', (0, 0, 1.55), 0.145, 8, 6)
    b.sphere('d_vpick', (-0.03, 0, 1.6), 0.165, 8, 6, 1, 1, 0.9)
    for s in (-1, 1):
        b.bar('tint', (0, s * 0.2, 1.3), (0.16, s * 0.24, 0.92), 0.11)
        b.sphere('skin', (0.18, s * 0.24, 0.88), 0.055, 6, 4)
    b.done()


def clapboard(b, w, d, fl, wall, roof, door=True, chim=1, porch=False, attic=True, found='d_vstone', fh=2.7, shut=None):
    """A wooden house on a stone foundation, its door facing -Y; w along X, d along Y; the origin is the middle of the front."""
    H = 0.4 + fl * fh
    b.boxz(found, -w / 2 - 0.12, w / 2 + 0.12, -0.12, d + 0.12, -1.2, 0.4)
    b.boxz(wall, -w / 2, w / 2, 0, d, 0.4, H)
    n = int(H / 0.42)
    for i in range(1, n):
        z = 0.4 + i * (H - 0.4) / n
        b.boxz('d_vline', -w / 2 - 0.03, w / 2 + 0.03, -0.03, d + 0.03, z - 0.02, z + 0.02)
    HR = H + d * (0.42 if attic else 0.26)
    for x in (-w / 2, w / 2 - 0.12):
        b.prism(wall, [(0, H), (d / 2, HR), (d, H)], x, x + 0.12, axes='yzx')
    for s in (-1, 1):
        ye, ym = (-0.4 if s < 0 else d + 0.4), d / 2
        zt = H - 0.4 * (HR - H) / (d / 2)
        q = [(-w / 2 - 0.35, ye, zt), (w / 2 + 0.35, ye, zt), (w / 2 + 0.35, ym, HR + 0.1), (-w / 2 - 0.35, ym, HR + 0.1)]
        b.prism(roof, [(ye, zt), (ym, HR + 0.02), (ym, HR + 0.2), (ye, zt + 0.18)], -w / 2 - 0.35, w / 2 + 0.35, axes='yzx')
    k = max(2, int(w / 2.3))
    for f in range(fl):
        z = 0.4 + f * fh + 0.85
        for i in range(k):
            x = -w / 2 + (i + 0.5) * w / k
            if f == 0 and door and i == k // 2:
                b.boxz('d_wood', x - 0.45, x + 0.45, -0.08, 0.02, 0.4, 2.5)
                b.boxz('d_vstone', x - 0.7, x + 0.7, -0.75, 0, -0.4, 0.38)
            else:
                b.boxz('d_win', x - 0.4, x + 0.4, -0.07, 0.02, z, z + 1.25)
                b.boxz('d_vpick', x - 0.5, x + 0.5, -0.05, 0.0, z - 0.1, z + 1.35)
                b.boxz('d_vpick', x - 0.03, x + 0.03, -0.09, 0.0, z, z + 1.25)
                if shut:
                    for s in (-1, 1):
                        b.boxz(shut, x + s * 0.72 - 0.2, x + s * 0.72 + 0.2, -0.09, 0, z - 0.05, z + 1.3)
            b.boxz('d_win', x - 0.4, x + 0.4, d - 0.02, d + 0.07, z, z + 1.25)
        for y in (d * 0.3, d * 0.7):
            for x in (-w / 2, w / 2):
                b.boxz('d_win', x - 0.06, x + 0.06, y - 0.4, y + 0.4, z, z + 1.2)
    for c in range(chim):
        x = (w / 2 - 0.9) if c == 0 else -(w / 2 - 0.9)
        b.boxz('d_nbrk3', x - 0.4, x + 0.4, d / 2 - 0.4, d / 2 + 0.4, H, HR + 1.3)
    if porch:
        b.boxz('d_plank', -w / 2, w / 2, -1.9, 0, 0.1, 0.4)
        b.prism(roof, [(-2.2, 2.75), (0, 3.2), (0, 3.32), (-2.2, 2.87)], -w / 2 - 0.2, w / 2 + 0.2, axes='yzx')
        for i in range(4):
            x = -w / 2 + 0.15 + i * (w - 0.3) / 3
            b.boxz('d_vpick', x - 0.07, x + 0.07, -1.9, -1.76, 0.4, 2.8)
    return HR


def tombstones(b, x0, y0, nx, ny, g, r):
    for i in range(nx):
        for j in range(ny):
            if r.random() < 0.85:
                x, y = x0 + i * 1.7 + r.uniform(-0.2, 0.2), y0 + j * 2.0 + r.uniform(-0.2, 0.2)
                z = g(x, y)
                b.box(r.choice(('d_vstone', 'd_vpick', 'd_vfen')), x, y, z + 0.42, 0.62, 0.14, 0.9, r.uniform(-0.12, 0.12), r.uniform(-0.08, 0.08))


def picket(b, pts, g, m='d_vpick', step=0.55, h=0.95):
    for a, c in zip(pts, pts[1:]):
        L = math.hypot(c[0] - a[0], c[1] - a[1])
        n = max(1, int(L / step))
        for i in range(n):
            x, y = a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n
            z = g(x, y)
            b.boxz(m, x - 0.05, x + 0.05, y - 0.05, y + 0.05, z - 0.1, z + h)
        for q in (0.35, 0.75):
            b.bar(m, (a[0], a[1], g(*a) + q), (c[0], c[1], g(*c) + q), 0.07)


def garden(b, x0, x1, y0, y1, g, r, kind):
    for x in (x0, x1):
        pass
    z0 = max(g(x0, y0), g(x1, y1), g(x0, y1), g(x1, y0))
    b.boxz('d_vsoil', x0, x1, y0, y1, z0 - 1.4, z0 + 0.07)
    n = max(2, int((y1 - y0) / 1.15))
    for j in range(n):
        y = y0 + 0.55 + j * (y1 - y0 - 0.6) / n
        m = max(2, int((x1 - x0) / 0.95))
        for i in range(m):
            x = x0 + 0.5 + i * (x1 - x0 - 0.6) / m
            if kind == 'corn':
                b.cyl('d_vrow2', (x, y, z0), (x + r.uniform(-0.1, 0.1), y, z0 + r.uniform(1.5, 2.1)), 0.2, 0.05, 5)
                b.sphere('d_vcorn', (x, y - 0.1, z0 + 1.1), 0.12, 5, 4, 1, 1, 1.8)
            elif kind == 'cab':
                b.ico('d_vcab', (x, y, z0 + 0.2), 0.3, 1, 1, 1, 0.8)
            elif kind == 'pump':
                b.ico('d_vrow', (x, y, z0 + 0.14), 0.36, 1, 1.2, 1, 0.5)
                if (i + j) % 3 == 0:
                    b.sphere('d_vpump', (x + 0.25, y - 0.2, z0 + 0.25), 0.26, 8, 6, 1, 1, 0.8)
            else:
                b.ico('d_vrow' if (i + j) % 2 else 'd_vrow2', (x, y, z0 + 0.2), 0.27, 1, 1, 1, 1.2)


def fruit_tree(b, x, y, z, h, r, fruit=True):
    b.cyl('d_vbark', (x, y, z - 0.3), (x, y, z + h * 0.45), 0.2, 0.13, 6)
    for k in range(4):
        a = k * 1.7 + x
        b.ico('d_vleaf' if k % 2 else 'd_vleaf2', (x + math.cos(a) * h * 0.17, y + math.sin(a) * h * 0.17, z + h * (0.6 + 0.09 * k)), h * 0.24, 1)
    if fruit:
        for k in range(8):
            a = k * 0.9 + y
            b.sphere('d_vapp', (x + math.cos(a) * h * 0.34, y + math.sin(a) * h * 0.34, z + h * (0.52 + 0.05 * (k % 5))), 0.13, 5, 4)


def laundry(b, p, q, z, r):
    for x, y in (p, q):
        b.cyl('d_wood', (x, y, z - 0.4), (x, y, z + 2.0), 0.07, None, 5)
    b.bar('d_vpick', (*p, z + 1.9), (*q, z + 1.9), 0.03)
    n = 6
    for i in range(n):
        t = (i + 0.6) / n
        x, y = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t
        b.box(CLOTHS[(i * 3 + int(abs(p[0]))) % 5], x, y, z + 1.5, 0.62 if abs(q[0] - p[0]) > 1 else 0.05, 0.05 if abs(q[0] - p[0]) > 1 else 0.62, 0.78)


@model('dio_seneca')
def m_dio_seneca():
    import random
    r = random.Random(1825)
    X0, X1, Y0, Y1, BOT = -100.0, 100.0, -40.0, 48.0, -6.0
    lane = lambda x: 1.0 + 4.5 * math.sin(x * 0.034 + 0.4)

    def g(x, y):
        z = 0.35 * math.sin(x * 0.07 + 1) * math.cos(y * 0.09) + max(0, y - 22) * 0.06
        d = ((x + 77) / 21) ** 2 + ((y - 33) / 14) ** 2
        z += 11.0 * math.exp(-d * 1.15) + (0.9 * math.sin(x * 0.9) * math.cos(y * 0.7) * math.exp(-d))
        z += 4.2 * math.exp(-(((x - 84) / 13) ** 2 + ((y - 37) / 9) ** 2))
        z += 2.2 * math.exp(-(((x + 8) / 9) ** 2 + ((y + 32) / 5) ** 2))
        if (x + 60) ** 2 + (y - 14.5) ** 2 < 16:
            z -= 0.8
        return z

    def mat(x, y, z):
        d = ((x + 77) / 21) ** 2 + ((y - 33) / 14) ** 2
        if d < 0.95 or ((x - 84) / 10) ** 2 + ((y - 37) / 7) ** 2 < 0.7 or ((x + 8) / 8) ** 2 + ((y + 32) / 4.4) ** 2 < 0.8:
            return 'd_vrock' if int(x * 0.7 + y * 1.3) % 3 else 'd_vrock2'
        if abs(y - lane(x)) < 1.7 or (abs(x - 14.5) < 1.5 and y > lane(x)) or (abs(x + 33) < 1.3 and y < lane(x)) or (abs(x + 60 - (y - 14) * -0.6) < 1.0 and lane(x) < y < 13):
            return 'd_vdirt'
        return ('d_vgr1', 'd_vgr2', 'd_vgr1', 'd_vgr3')[int(abs(math.sin(x * 0.21) * 7 + math.cos(y * 0.33) * 5)) % 4]
    base = B('base')
    relief(base, X0, X1, Y0, Y1, 100, 44, g, mat, BOT)
    for k in range(60):
        x, y = r.uniform(X0 + 3, X1 - 3), r.uniform(Y0 + 2, Y1 - 2)
        if mat(x, y, 0) != 'd_vdirt' and abs(y - lane(x)) > 3:
            base.ico('d_vrock2' if k % 2 else 'd_vrock', (x, y, g(x, y)), r.uniform(0.3, 0.9), 1, 1.3, 1, 0.7)
    base.cyl('d_vwat', (-60, 14.5, g(-60, 14.5) + 0.25), (-60, 14.5, g(-60, 14.5) + 0.33), 2.7, None, 18)       # Tanner's Spring
    for a in range(11):
        aa = a * 0.571
        base.ico('d_vrock', (-60 + 3.0 * math.cos(aa), 14.5 + 3.0 * math.sin(aa), g(-60, 14.5) + 0.35), 0.6, 1, 1.2, 1, 0.7)
    base.done()

    tr = B('trees')
    for x, y, h in ((-96, 14, 9), (-92, -10, 8), (-88, -28, 9), (-50, 40, 10), (-40, 44, 9), (-24, 41, 8), (-2, 44, 10), (24, 43, 9), (44, 42, 10), (62, 44, 9), (95, 20, 9), (94, -8, 10), (88, -30, 8), (70, -34, 9), (-66, -34, 8), (-100 + 6, 44, 8), (30, -36, 7)):
        tree(tr, x, y, g(x, y), h, ('d_vleaf', 'd_leaf2', 'd_vleaf2')[int(abs(x)) % 3], h * 0.3)
    tr.done()
    fo = B('n_forest')                                          # what was here before: brush and more trees, cleared as people move in
    for k in range(34):
        x, y = r.uniform(-52, 84), r.uniform(-32, 28)
        if abs(y - lane(x)) > 4:
            fo.ico(('d_vleaf', 'd_vleaf2', 'd_leaf2')[k % 3], (x, y, g(x, y) + 0.6), r.uniform(0.9, 1.8), 1, 1, 1, 0.9)
            if k % 3 == 0:
                tree(fo, x + 2, y + 1, g(x + 2, y + 1), r.uniform(5, 8), 'd_vleaf2', 1.9)
    fo.done()

    # x, y of the front, turn, width, depth, floors, wall, roof, year, extras
    H = [
        (31, 10.5, 0, 9.0, 6.4, 2, 'd_vclap', 'd_vroof', 1826, 'williams'), (49, 12.5, 0, 8.0, 6, 2, 'd_vclap2', 'd_vroof2', 1826, 'shut'),
        (-22, 9.5, 0, 6.4, 5.4, 1, 'd_vclap3', 'd_vroof', 1828, ''), (64, 11.0, 4, 7.4, 6, 1, 'd_vclap', 'd_vroof2', 1829, 'porch'),
        (40, -8.5, 180, 7.0, 5.6, 1, 'd_vclap4', 'd_vroof', 1830, ''), (-4, -7.0, 178, 6.6, 5.4, 1, 'd_vclap2', 'd_vroof', 1831, ''), (21, -9.0, 180, 7.6, 6, 2, 'd_vclap3', 'd_vroof2', 1832, ''), (76, 10.5, -4, 6.4, 5.4, 1, 'd_vclap4', 'd_vroof', 1832, ''),
        (-29, -7.4, 182, 7.0, 5.6, 1, 'd_vclap', 'd_vroof2', 1836, ''), (56, -8.6, 180, 8.0, 6, 2, 'd_vclap2', 'd_vroof', 1837, 'shut'), (40, 27, 0, 7.0, 5.6, 1, 'd_vclap5', 'd_vroof', 1838, ''), (58, 27, 2, 7.4, 5.6, 1, 'd_vclap', 'd_vroof2', 1839, ''),
        (-46, -6.0, 184, 7.4, 6, 2, 'd_vclap4', 'd_vroof', 1842, ''), (72, -9.4, 176, 6.4, 5.4, 1, 'd_vclap3', 'd_vroof2', 1843, ''), (24, 28, 0, 6.6, 5.4, 1, 'd_vclap2', 'd_vroof', 1844, ''), (-32, 26, 0, 7.0, 5.6, 1, 'd_vclap', 'd_vroof', 1845, ''),
        (-14, 29, 0, 6.4, 5.2, 1, 'd_vclap5', 'd_vroof2', 1847, ''), (-62, -8.0, 184, 6.0, 5, 1, 'd_vclap5', 'd_vroof', 1848, ''), (30, -23, 180, 7.0, 5.6, 1, 'd_vclap', 'd_vroof', 1849, ''), (48, -22, 178, 7.0, 5.6, 1, 'd_vclap4', 'd_vroof2', 1850, ''),
        (-46, -21, 180, 6.4, 5.4, 1, 'd_vclap2', 'd_vroof', 1850, ''), (-70, 6.0, 8, 5.4, 4.6, 1, 'd_vclap5', 'd_vroof2', 1850, ''), (66, -23, 184, 6.0, 5, 1, 'd_vclap3', 'd_vroof', 1851, ''), (12, -22, 180, 6.6, 5.4, 1, 'd_vclap', 'd_vroof2', 1852, '')]
    for i, (x, y, tn, w, d, fl, wall, roof, yr, ex) in enumerate(H):
        b = B(f'g{yr}_{i:02d}')
        with placed(b, x, y, g(x, y + (3 if tn < 90 or tn > 270 else -3)), tn):
            clapboard(b, w, d, fl, wall, roof, porch=ex == 'porch', shut='d_ngrn' if ex in ('shut', 'williams') else None, attic=fl == 1 or i % 2 == 0)
            b.boxz('d_vfen', w / 2 + 1.2, w / 2 + 2.2, d + 1.0, d + 2.0, -0.8, 1.9)                     # the outhouse
            b.prism('d_vroof', [(w / 2 + 1.0, 1.9), (w / 2 + 2.4, 2.3), (w / 2 + 2.4, 2.4), (w / 2 + 1.0, 2.0)], d + 0.8, d + 2.2, axes='xzy')
            for q in range(7):                                                                        # firewood
                b.cyl('d_vbark', (-w / 2 - 1.2, d * 0.3 + (q % 4) * 0.36, 0.15 + (q // 4) * 0.3), (-w / 2 - 0.2, d * 0.3 + (q % 4) * 0.36, 0.15 + (q // 4) * 0.3), 0.17, None, 6)
        b.done()
    wl = B('g1846_wilson')                                       # the Wilsons' house: three floors, a stone cellar and a metal roof. Its footings were found in 2011
    with placed(wl, -43, 13.5, g(-43, 16), 0):
        clapboard(wl, 8.0, 6.6, 3, 'd_vclap2', 'd_vtin', chim=1, attic=False, fh=2.6)
    wl.done()

    au = B('g1840_union')                                         # the African Union Church, with the school in the rooms below
    with placed(au, -9, 11.5, g(-9, 14), 0):
        clapboard(au, 9.0, 12.5, 2, 'd_vclap', 'd_vroof', chim=0, fh=2.6)
        au.boxz('d_vclap', -1.5, 1.5, 0.2, 3.2, 5.6, 11.0)
        for f in (1,):
            au.boxz('d_win', -0.5, 0.5, 0.12, 0.22, 8.4, 9.8)
        au.prism('d_vroof', [(-1.8, 11.0), (0, 13.6), (1.8, 11.0)], 0.0, 3.4, axes='xzy')
        au.boxz('d_vpick', -0.1, 0.1, 1.6, 1.8, 13.4, 15.4)
        au.boxz('d_vpick', -0.6, 0.6, 1.6, 1.8, 14.5, 14.7)
    au.done()
    sc = B('g1846_school')
    with placed(sc, 2.5, 13.0, g(2.5, 14), 0):
        clapboard(sc, 6.4, 7.4, 1, 'd_vclap4', 'd_vroof2', chim=1, fh=3.1)
        sc.boxz('d_sign1', -1.7, 1.7, -0.62, -0.5, 2.66, 3.24)
        letters(sc, 'd_vpick', 'SCHOOL', 0, -0.64, 2.75, 0.52, 0, 0.04)
        sc.boxz('d_vpick', -0.35, 0.35, 0.6, 1.3, 5.4, 6.6)
        sc.lathe('d_iron', [(0.26, 6.6), (0.22, 6.8), (0.1, 7.0)], 8, 0, 0.95)
    sc.done()
    aa = B('g1849_angels')                                         # All Angels', on 84th Street, where Black and white neighbors prayed together
    with placed(aa, -57, 27.5, g(-57, 27.5), 10):
        aa.boxz('d_vstone', -4.2, 4.2, -0.1, 13.1, -2.4, 0.6)
        aa.boxz('d_vclap5', -4, 4, 0, 13, 0.6, 5.4)
        for z in (1.2, 1.8, 2.4, 3.0, 3.6, 4.2, 4.8):
            aa.boxz('d_vline', -4.03, 4.03, -0.03, 13.03, z - 0.02, z + 0.02)
        aa.prism('d_vroof', [(-4.5, 5.1), (0, 10.4), (4.5, 5.1), (4.5, 5.35), (0, 10.7), (-4.5, 5.35)], -0.5, 13.5, axes='xzy')
        for y in (0.0, 12.9):
            aa.prism('d_vclap5', [(-4, 5.4), (0, 10.2), (4, 5.4)], y, y + 0.1, axes='xzy')
        aa.boxz('d_vclap5', -0.9, 0.9, 0.2, 1.8, 9.4, 12.4)
        aa.prism('d_vroof', [(-1.2, 12.4), (0, 15.4), (1.2, 12.4)], -0.1, 2.1, axes='xzy')
        aa.boxz('under', -0.5, 0.5, 0.1, 0.24, 10.6, 12.0)
        for x in (-2.6, 2.6):
            aa.prism('d_win', [(x - 0.5, 1.6), (x + 0.5, 1.6), (x + 0.5, 3.6), (x, 4.5), (x - 0.5, 3.6)], -0.08, 0.02, axes='xzy')
        aa.prism('d_wood', [(-0.9, 0.6), (0.9, 0.6), (0.9, 2.8), (0, 4.0), (-0.9, 2.8)], -0.08, 0.02, axes='xzy')
        for y in (2.5, 5.2, 7.9, 10.6):
            for x in (-4.0, 4.0):
                aa.boxz('d_win', x - 0.07, x + 0.07, y - 0.45, y + 0.45, 1.8, 4.2)
    aa.done()
    z = B('g1853_zion')                                            # AME Zion's new church: the biggest thing the village ever built
    with placed(z, 21.5, 14.0, g(21.5, 17), 0):
        z.boxz('d_vstone', -5.7, 5.7, -0.2, 17.2, -1.4, 1.4)
        z.boxz('d_vclap', -5.5, 5.5, 0, 17, 1.4, 8.4)
        for i in range(15):
            z.boxz('d_vline', -5.53, 5.53, -0.03, 17.03, 1.8 + i * 0.45, 1.84 + i * 0.45)
        z.prism('d_vroof', [(-6.0, 8.2), (0, 12.6), (6.0, 8.2), (6.0, 8.5), (0, 12.95), (-6.0, 8.5)], -0.5, 17.5, axes='xzy')
        for y in (0.0, 16.9):
            z.prism('d_vclap', [(-5.5, 8.4), (0, 12.4), (5.5, 8.4)], y, y + 0.1, axes='xzy')
        z.boxz('d_vclap', -1.9, 1.9, -0.6, 3.2, 1.4, 14.2)
        z.boxz('d_vpick', -2.1, 2.1, -0.8, 3.4, 14.0, 14.4)
        z.boxz('d_vclap', -1.4, 1.4, -0.1, 2.7, 14.4, 17.0)
        for x in (-0.75, 0.75):
            z.boxz('under', x - 0.4, x + 0.4, -0.2, 0, 14.8, 16.6)
        z.lathe('d_vroof2', [(2.1, 17.0), (0.08, 24.5)], 4, 0, 1.3, 1, 1, math.pi / 4)
        for x in (-3.8, 3.8):
            z.boxz('d_win', x - 0.6, x + 0.6, -0.08, 0.02, 3.2, 6.8)
            z.boxz('d_vpick', x - 0.05, x + 0.05, -0.12, 0, 3.2, 6.8)
        z.boxz('d_wood', -0.9, 0.9, -0.7, -0.58, 1.4, 4.2)
        for i in range(5):
            z.boxz('d_vstone', -1.8, 1.8, -0.6 - (5 - i) * 0.42, -0.6, -1.0, 1.4 * (i + 1) / 5)
        for y in (3.5, 7.0, 10.5, 14.0):
            for x in (-5.5, 5.5):
                z.boxz('d_win', x - 0.08, x + 0.08, y - 0.6, y + 0.6, 3.2, 6.8)
                z.boxz('d_vpick', x - 0.11, x + 0.11, y - 0.05, y + 0.05, 3.2, 6.8)
                z.boxz('d_win', x - 0.24, x + 0.24, y - 0.5, y + 0.5, 0.2, 1.0)
    z.done()

    for nm, items in (('g1827_g', [(27, 36, 21.5, 27, 'corn'), (44, 53, 21, 25, 'cab')]), ('g1833_g', [(34, 46, -18.5, -15.5, 'cab'), (60, 70, 20, 25, 'pump'), (15, 26, -19, -16, 'mix')]), ('g1844_g', [(51, 62, -18.5, -15.8, 'corn'), (-35, -23, -18.5, -14.5, 'pump'), (-9, 3, -17.5, -13.5, 'cab'), (70, 81, 20, 26, 'mix')]), ('g1850_g', [(-52, -40, -33, -28, 'corn'), (24, 38, -34, -30, 'pump'), (56, 72, -33, -29.5, 'cab')])):
        b = B(nm)
        for x0, x1, y0, y1, kind in items:
            garden(b, x0, x1, y0, y1, g, r, kind)
            picket(b, [(x0 - 0.6, y0 - 0.6), (x1 + 0.6, y0 - 0.6), (x1 + 0.6, y1 + 0.6), (x0 - 0.6, y1 + 0.6), (x0 - 0.6, y0 - 0.6)], g, 'd_vfen', 1.1, 0.9)
        b.done()
    orc = B('g1836_orchard')
    for i in range(4):
        for j in range(2):
            x, y = 85 - i * 5.2, -17.5 - j * 5.4
            fruit_tree(orc, x, y, g(x, y), 4.2 + (i + j) % 2 * 0.6, r)
    orc.done()
    ce = B('g1828_graves')
    tombstones(ce, 7.0, 30, 5, 4, g, r)
    picket(ce, [(5.8, 28.6), (15.2, 28.6), (15.2, 38), (5.8, 38), (5.8, 28.6)], g, 'd_vpick', 0.8)
    ce.done()
    c2 = B('g1850_graves')
    tombstones(c2, -50.5, 32, 4, 4, g, r)
    c2.done()
    ba = B('g1838_barn')
    with placed(ba, 86, 12, g(86, 14), -6):
        ba.boxz('d_vfen', -4.6, 4.6, 0, 8, -0.8, 4.4)
        for i in range(10):
            ba.boxz('d_vbark', -4.63, 4.63, -0.03, 8.03, -0.2 + i * 0.45, -0.17 + i * 0.45)
        ba.prism('d_vroof2', [(-5.0, 4.2), (0, 8.2), (5.0, 4.2), (5.0, 4.45), (0, 8.5), (-5.0, 4.45)], -0.4, 8.4, axes='xzy')
        for y in (0, 7.9):
            ba.prism('d_vfen', [(-4.6, 4.4), (0, 8.0), (4.6, 4.4)], y, y + 0.1, axes='xzy')
        ba.boxz('d_wood', -1.6, 1.6, -0.1, 0.02, -0.2, 3.2)
        ba.boxz('d_vcorn', -1.2, 1.2, -0.14, 0.0, 4.8, 6.2)
    for k in range(5):
        x, y = 76 + k * 1.7, 5.5 + (k % 2) * 1.4
        ba.ico('d_vhen' if k % 2 else 'd_vpick', (x, y, g(x, y) + 0.24), 0.22, 1, 1.3, 1, 1)
        ba.ico('d_vhen' if k % 2 else 'd_vpick', (x + 0.22, y, g(x, y) + 0.44), 0.11, 1)
        ba.ico('d_vapp', (x + 0.24, y, g(x, y) + 0.56), 0.05, 1)
    picket(ba, [(78, -1), (96, -1)], g, 'd_vfen', 2.2, 1.1)
    for k in range(3):
        x, y = -66 + k * 2.4, -14 - (k % 2) * 1.5
        ba.ico('d_vpig', (x, y, g(x, y) + 0.45), 0.42, 1, 1.6, 1, 1)
        ba.ico('d_vpig', (x + 0.75, y, g(x, y) + 0.5), 0.26, 1)
    ba.done()
    la = B('g1834_lines')
    laundry(la, (15, -11), (8, -12), g(11, -11), r)
    laundry(la, (53, 23), (47.5, 28.5), g(50, 25), r)
    laundry(la, (-18.5, -8), (-12, -9), g(-15, -8), r)
    for x, y in ((38, 9), (-26.6, 14)):                              # wells
        zz = g(x, y)
        la.lathe('d_vstone', [(0.9, zz - 0.4), (0.9, zz + 0.8), (0.65, zz + 0.8), (0.65, zz + 0.2)], 10, x, y)
        for s in (-1, 1):
            la.boxz('d_wood', x + s * 0.85 - 0.07, x + s * 0.85 + 0.07, y - 0.07, y + 0.07, zz, zz + 2.2)
        la.prism('d_vroof', [(-0.9, 2.2), (0, 2.8), (0.9, 2.2)], 0, 0.01, axes='yzx') if False else la.boxz('d_vroof', x - 1.2, x + 1.2, y - 0.7, y + 0.7, zz + 2.2, zz + 2.34)
        la.cyl('d_vbark', (x - 0.85, y, zz + 1.6), (x + 0.85, y, zz + 1.6), 0.1, None, 6)
    la.done()
