"""1776: four small battlefields and the figures that move over them. Soldiers face +X. The ground formulas are repeated in site/scenes4.js."""

DIO17 = {'d_wbrass': '#d1a043', 'd_wbronz': '#8a6a3a', 'd_wbelt': '#f2ecdd', 'd_wboot': '#2a2622', 'd_wmusk': '#5a3d28', 'd_waut1': '#d98a34', 'd_waut2': '#c25a2e', 'd_waut3': '#e2b347', 'd_waut4': '#a8472c', 'd_wgr1': '#aeb27a', 'd_wgr2': '#a3a86c', 'd_wgr3': '#b8b486',
         'd_wdry': '#c0ab78', 'd_wwall': '#a9a296', 'd_wwall2': '#8f887c', 'd_wmud': '#8e7a5e', 'd_wreed': '#9aa35a', 'd_wtile': '#a5533c', 'd_wbrick': '#a8573f', 'd_wriv': '#6f93a3', 'd_wriv2': '#5b7f90', 'd_wearth': '#a38560', 'd_wsand': '#d3c19a', 'd_wcanv': '#ece2ca', 'd_wpal': '#7f8a86'}
PALETTE.update({k: _lin(v) for k, v in DIO17.items()})


def smo(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def trooper(b, fire=False, mitre=False):
    for s in (-1, 1):
        b.cyl('d_wboot', (0.05 * s, 0.1 * s, 0), (0.03 * s, 0.1 * s, 0.42), 0.085, 0.075, 6)
        b.cyl('d_wbelt', (0.03 * s, 0.1 * s, 0.42), (0, 0.09 * s, 0.86), 0.085, 0.1, 6)
    b.cyl('tint', (0, 0, 0.62), (0, 0, 1.4), 0.27, 0.19, 8)
    b.boxz('tint', -0.3, -0.12, -0.2, 0.2, 0.45, 0.95)
    b.bar('d_wbelt', (0.215, -0.16, 1.36), (0.24, 0.17, 0.86), 0.06)
    b.bar('d_wbelt', (0.215, 0.16, 1.36), (0.24, -0.17, 0.86), 0.06)
    b.sphere('skin', (0, 0, 1.56), 0.14, 8, 6)
    b.sphere('d_wbelt', (-0.06, 0, 1.55), 0.13, 6, 5)
    if mitre:
        b.prism('d_wbrass', [(-0.17, 1.62), (0.17, 1.62), (0.1, 1.95), (0, 2.08), (-0.1, 1.95)], 0.05, 0.13, axes='yzx')
        b.cyl('d_wtile', (-0.02, 0, 1.62), (0.02, 0, 1.98), 0.15, 0.05, 7)
    else:
        b.prism('hat', [(0.27, 0), (-0.17, 0.25), (-0.17, -0.25)], 1.63, 1.74, axes='xyz')
        b.sphere('hat', (0, 0, 1.68), 0.14, 7, 5, 1, 1, 0.9)
    if fire:
        b.bar('d_wmusk', (-0.12, -0.12, 1.36), (1.0, -0.12, 1.44), 0.06)
        b.bar('steel', (1.0, -0.12, 1.44), (1.42, -0.12, 1.47), 0.028)
        b.bar('tint', (0.02, -0.2, 1.3), (0.4, -0.13, 1.36), 0.1)
        b.bar('tint', (0.02, 0.2, 1.3), (0.62, -0.09, 1.36), 0.1)
        b.sphere('skin', (0.64, -0.1, 1.36), 0.055, 6, 4)
    else:
        b.bar('d_wmusk', (0.18, -0.22, 0.8), (-0.05, -0.26, 1.95), 0.06)
        b.bar('steel', (-0.05, -0.26, 1.95), (-0.13, -0.27, 2.36), 0.028)
        b.bar('tint', (0, -0.21, 1.32), (0.2, -0.25, 0.98), 0.1)
        b.bar('tint', (0, 0.21, 1.32), (0.05, 0.27, 0.86), 0.1)


@model('soldier')
def m_soldier():   # a foot soldier of 1776 with his musket on his shoulder (the coat takes the tint)
    b = B('soldier')
    trooper(b)
    b.done()


@model('soldierf')
def m_soldierf():   # the same man taking aim
    b = B('soldier')
    trooper(b, True)
    b.done()


@model('hessian')
def m_hessian():   # a German grenadier in a tall brass cap
    b = B('soldier')
    trooper(b, True, True)
    b.done()


@model('cannon')
def m_cannon():   # a field gun pointing along +X
    b = B('gun')
    b.cyl('d_wbronz', (-0.75, 0, 1.0), (0.5, 0, 1.03), 0.17, 0.14, 12)
    b.cyl('d_wbronz', (0.5, 0, 1.03), (1.3, 0, 1.05), 0.135, 0.11, 12)
    b.cyl('d_wbronz', (1.24, 0, 1.05), (1.36, 0, 1.05), 0.15, None, 12)
    b.sphere('d_wbronz', (-0.84, 0, 1.0), 0.09, 8, 6)
    for s in (-1, 1):
        b.bar('d_wmusk', (0.25, s * 0.2, 0.9), (-2.1, s * 0.1, 0.16), 0.14)
        for a in range(12):
            t0, t1 = a * math.pi / 6, (a + 1) * math.pi / 6
            b.bar('d_wmusk', (0.72 * math.cos(t0), s * 0.62, 0.74 + 0.72 * math.sin(t0)), (0.72 * math.cos(t1), s * 0.62, 0.74 + 0.72 * math.sin(t1)), 0.1)
            if a % 2 == 0:
                b.bar('d_wmusk', (0, s * 0.62, 0.74), (0.7 * math.cos(t0), s * 0.62, 0.74 + 0.7 * math.sin(t0)), 0.06)
        b.cyl('iron', (0, s * 0.5, 0.74), (0, s * 0.74, 0.74), 0.1, None, 8)
    b.bar('iron', (0, -0.62, 0.74), (0, 0.62, 0.74), 0.09)
    b.done()


@model('whaleboat')
def m_whaleboat():   # a big rowing boat, about 9 m, full of soldiers; the fishermen of Marblehead are at the oars
    b = B('boat')
    n = 12
    def sec(i):
        t = i / n * 2 - 1
        w = 1.15 * (1 - abs(t) ** 2.6) + 0.05
        return t * 4.6, w, 0.32 + 0.42 * abs(t) ** 3
    for i in range(n):
        (x0, w0, z0), (x1, w1, z1) = sec(i), sec(i + 1)
        for s in (-1, 1):
            q = [(x0, s * w0, z0 + 0.3), (x1, s * w1, z1 + 0.3), (x1, s * w1 * 0.55, -0.25), (x0, s * w0 * 0.55, -0.25)]
            quad(b, 'tint', q if s < 0 else q[::-1])
            quad(b, 'd_wmusk', [(x, y * 0.93, z) for x, y, z in (q[::-1] if s < 0 else q)])
            b.bar('d_wmusk', (x0, s * w0, z0 + 0.3), (x1, s * w1, z1 + 0.3), 0.09)
        quad(b, 'd_wmusk', [(x0, -w0 * 0.7, -0.05), (x1, -w1 * 0.7, -0.05), (x1, w1 * 0.7, -0.05), (x0, w0 * 0.7, -0.05)])
    for i in range(4):
        x = -2.6 + i * 1.6
        b.boxz('d_wmusk', x - 0.15, x + 0.15, -0.95, 0.95, 0.24, 0.32)
        for s in (-1, 1):
            b.cyl(('d_nblu', 'd_brown1', 'd_nblu', 'd_wmusk')[i], (x, s * 0.5, 0.3), (x, s * 0.5, 0.98), 0.21, 0.15, 7)
            b.sphere('skin' if (i + (s > 0)) % 2 else 'd_wbronz', (x, s * 0.5, 1.13), 0.13, 7, 5)
            b.sphere('hat', (x, s * 0.5, 1.2), 0.13, 7, 5, 1, 1, 0.6)
            b.bar('d_plank', (x + 0.3, s * 0.45, 0.72), (x - 0.55, s * 3.1, -0.12), 0.06)
            b.boxz('d_plank', x - 0.72, x - 0.4, s * 3.1 - 0.35, s * 3.1 + 0.35, -0.16, -0.1)
    k = 0
    for x in (-3.4, -1.8, -0.2, 1.4, 2.8, 3.5):
        for y in ((-0.12, 0.28) if abs(x) > 3 else (-0.05,)):
            with placed(b, x, y, -0.02, 20 * (k % 3) - 20):
                b.cyl(('d_ngrn', 'd_brown1', 'd_wdry', 'd_nblu')[k % 4], (0, 0, 0), (0, 0, 1.35), 0.24, 0.18, 7)
                b.sphere('skin', (0, 0, 1.5), 0.13, 7, 5)
                b.prism('hat', [(0.25, 0), (-0.16, 0.23), (-0.16, -0.23)], 1.57, 1.67, axes='xyz')
                b.bar('d_wmusk', (0.1, -0.2, 0.7), (-0.02, -0.22, 1.95), 0.05)
            k += 1
    b.done()


def rail_fence(b, pts, g, step=3.0):
    for a, c in zip(pts, pts[1:]):
        L = math.hypot(c[0] - a[0], c[1] - a[1])
        n = max(1, int(L / step))
        P = [(a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n) for i in range(n + 1)]
        for i, (x, y) in enumerate(P):
            b.boxz('d_vfen', x - 0.09, x + 0.09, y - 0.09, y + 0.09, g(x, y) - 0.2, g(x, y) + 1.25)
            if i:
                p = P[i - 1]
                for h in (0.4, 0.75, 1.1):
                    b.bar('d_vfen', (*p, g(*p) + h), (x, y, g(x, y) + h), 0.1)


def drywall(b, x0, y0, x1, y1, g, r, h=1.15):   # a farmer's stone wall
    L = math.hypot(x1 - x0, y1 - y0)
    n = int(L / 0.62)
    for i in range(n):
        for lay in range(3):
            t = (i + 0.5 + (lay % 2) * 0.4) / n
            if t > 1:
                continue
            x, y = x0 + (x1 - x0) * t + r.uniform(-0.12, 0.12), y0 + (y1 - y0) * t + r.uniform(-0.12, 0.12)
            b.box('d_wwall' if (i + lay) % 3 else 'd_wwall2', x, y, g(x, y) + 0.16 + lay * h / 3.1, r.uniform(0.55, 0.85), r.uniform(0.5, 0.75), h / 2.7, r.uniform(-0.4, 0.4), r.uniform(-0.12, 0.12))


@model('dio_gowanus')
def m_dio_gowanus():
    """The Vechte farmhouse in Gowanus, Brooklyn, on August 27, 1776. The creek is in front, the hills behind."""
    import random
    r = random.Random(1776)
    X0, X1, Y0, Y1, BOT = -86.0, 86.0, -50.0, 50.0, -5.0

    def g(x, y):
        z = 0.3 * math.sin(x * 0.08) * math.cos(y * 0.1)
        z += 9.5 * smo(20, 52, y + 5 * math.sin(x * 0.045)) - 1.9 * smo(-15, -23, y + 3 * math.sin(x * 0.06 + 1))
        return z

    def mat(x, y, z):
        if z < -1.2:
            return 'd_wmud'
        if y < -14 + 3 * math.sin(x * 0.06 + 2):
            return 'd_wreed' if int(x * 0.5 + y) % 2 else 'd_vgr2'
        if abs(y - (14 - x * 0.05) + 12) < 1.7:
            return 'd_vdirt'
        return ('d_vgr1', 'd_vgr2', 'd_vgr1', 'd_vgr3')[int(abs(math.sin(x * 0.17) * 6 + math.cos(y * 0.27) * 5)) % 4]
    base = B('base')
    relief(base, X0, X1, Y0, Y1, 72, 44, g, mat, BOT)
    base.boxz('d_wriv', X0 + 0.02, X1 - 0.02, Y0 + 0.02, -17.5, -1.25, -1.15)
    for k in range(120):
        x, y = r.uniform(X0 + 2, X1 - 2), r.uniform(-27, -14)
        z = g(x, y)
        for q in range(3):
            b0 = (x + r.uniform(-0.5, 0.5), y + r.uniform(-0.5, 0.5))
            base.bar('d_wreed', (*b0, z - 0.1), (b0[0] + r.uniform(-0.3, 0.3), b0[1], z + r.uniform(0.9, 1.7)), 0.07)
    base.done()
    h = B('house')                                                        # two floors of stone, brick at the gable ends, a steep Dutch roof
    x0, x1, y0, y1, H, HR = 2.0, 17.0, 9.0, 18.0, 5.6, 11.6
    h.boxz('d_wwall2', x0 - 0.15, x1 + 0.15, y0 - 0.15, y1 + 0.15, -1.0, 0.5)
    h.boxz('d_wwall', x0, x1, y0, y1, 0.3, H)
    for k in range(150):
        f = k % 4
        z = r.uniform(0.7, H - 0.3)
        m = 'd_wwall2' if k % 2 else 'd_vstone'
        if f == 0:
            h.box(m, r.uniform(x0 + 0.5, x1 - 0.5), y0 - 0.02, z, r.uniform(0.4, 0.9), 0.08, r.uniform(0.25, 0.45))
        elif f == 1:
            h.box(m, r.uniform(x0 + 0.5, x1 - 0.5), y1 + 0.02, z, r.uniform(0.4, 0.9), 0.08, r.uniform(0.25, 0.45))
        else:
            h.box(m, x0 - 0.02 if f == 2 else x1 + 0.02, r.uniform(y0 + 0.5, y1 - 0.5), z, 0.08, r.uniform(0.4, 0.9), r.uniform(0.25, 0.45))
    ym = (y0 + y1) / 2
    for x in (x0, x1 - 0.5):
        h.prism('d_wbrick', [(y0, H), (ym, HR + 0.5), (y1, H)], x, x + 0.5, axes='yzx')
        h.boxz('d_wbrick', x - 0.1, x + 0.6, ym - 0.8, ym + 0.8, HR - 1, HR + 2.0)
    for s, ye in ((-1, y0 - 0.5), (1, y1 + 0.5)):
        zt = H - 0.5 * (HR - H) / (ym - y0)
        h.prism('d_wtile', [(ye, zt), (ym, HR), (ym, HR + 0.22), (ye, zt + 0.2)], x0 + 0.4, x1 - 0.4, axes='yzx')
        for i in range(9):
            t = i / 9
            h.boxz('d_vroof', x0 + 0.42, x1 - 0.42, ye + (ym - ye) * t - 0.04, ye + (ym - ye) * t + 0.04, zt + (HR - zt) * t + 0.2, zt + (HR - zt) * t + 0.27)
    for i, x in enumerate((4.2, 7.2, 11.8, 14.8)):
        h.boxz('d_win', x - 0.55, x + 0.55, y0 - 0.1, y0 + 0.05, 3.3, 4.8)
        for s in (-1, 1):
            h.boxz('d_ngrn', x + s * 0.85 - 0.26, x + s * 0.85 + 0.26, y0 - 0.12, y0, 3.2, 4.9)
        if i in (0, 3):
            h.boxz('d_win', x - 0.55, x + 0.55, y0 - 0.1, y0 + 0.05, 1.0, 2.4)
    h.boxz('d_wood', 8.8, 10.2, y0 - 0.1, y0 + 0.05, 0.4, 2.8)
    h.boxz('d_wwall2', 8.4, 10.6, y0 - 1.0, y0, -0.3, 0.4)
    for y in (11.5, 15.5):
        for x in (x0, x1):
            h.boxz('d_win', x - 0.06, x + 0.06, y - 0.45, y + 0.45, 3.2, 4.6)
    with placed(h, x0 - 0.02, ym, 0, -90):
        letters(h, 'd_vpick', '1699', 0, 0, H + 1.0, 1.1, 0, 0.1)
    h.done()
    o = B('farm')
    with placed(o, 44, 15, g(44, 17), -8):
        o.boxz('d_vfen', -6, 6, 0, 9, -0.6, 4.2)
        o.prism('d_vroof2', [(-6.5, 4.0), (0, 8.8), (6.5, 4.0), (6.5, 4.3), (0, 9.1), (-6.5, 4.3)], -0.4, 9.4, axes='xzy')
        for y in (0, 8.9):
            o.prism('d_vfen', [(-6, 4.2), (0, 8.6), (6, 4.2)], y, y + 0.1, axes='xzy')
        o.boxz('d_wood', -1.9, 1.9, -0.1, 0.05, -0.2, 3.5)
    rail_fence(o, [(-80, 14), (-52, 16), (-28, 20), (-8, 20)], g)
    rail_fence(o, [(24, 6), (24, 24), (36, 26)], g)
    rail_fence(o, [(60, 4), (82, 2)], g)
    for i in range(4):
        for j in range(2):
            fruit_tree(o, 60 + i * 5.6, 14 + j * 6, g(60 + i * 5.6, 14 + j * 6), 4.6, r)
    for x, y, hh in ((-78, 30, 11), (-62, 40, 12), (-44, 34, 10), (-26, 42, 12), (-6, 36, 11), (18, 42, 12), (34, 40, 10), (52, 38, 12), (70, 42, 11), (80, 30, 10), (-80, -8, 8), (78, -10, 9)):
        tree(o, x, y, g(x, y), hh, ('d_vleaf', 'd_leaf2', 'd_vleaf2')[int(abs(x)) % 3], hh * 0.3)
    drywall(o, -20, 1.5, -2, -1.5, g, r, 0.95)
    o.done()
    m = B('mill')                                                          # the mill dam that gave some of them a way across
    for i in range(24):
        y = -49 + i * 1.35
        m.box('d_wearth' if i % 2 else 'd_wmud', -66, y, -0.75, 4.4, 1.5, 1.5, r.uniform(-0.1, 0.1))
    m.boxz('d_vfen', -73, -65, -13, -6, -0.6, 5.0)
    m.prism('d_vroof', [(-13.6, 4.8), (-9.5, 8.4), (-5.4, 4.8), (-5.4, 5.1), (-9.5, 8.7), (-13.6, 5.1)], -73.5, -64.5, axes='yzx')
    for a in range(12):
        t = a * math.pi / 6
        m.bar('d_wood', (-63.8, -12, 0.4), (-63.8, -12 + 2.6 * math.cos(t), 0.4 + 2.6 * math.sin(t)), 0.14)
        m.box('d_wood', -63.8, -12 + 2.6 * math.cos(t), 0.4 + 2.6 * math.sin(t), 1.3, 0.75, 0.1, 0, 0)
    m.done()


@model('dio_escape')
def m_dio_escape():
    """The Brooklyn ferry landing on the night of August 29, 1776. X runs from the river (left) up the shore; the river surface is added by the app."""
    import random
    r = random.Random(830)
    X0, X1, Y0, Y1, BOT = -112.0, 74.0, -36.0, 38.0, -7.0

    def g(x, y):
        s = x + 3.5 * math.sin(y * 0.11)
        return -5.2 + 6.2 * smo(4, 26, s) + 7.0 * smo(44, 76, s) + 0.25 * math.sin(x * 0.2) * math.cos(y * 0.23)

    def mat(x, y, z):
        if z < 0.55:
            return 'd_wsand' if z > -1.2 else 'd_wmud'
        if abs(y - 1.5) < 2.3 + 0.03 * max(0, x - 20):
            return 'd_vdirt'
        return ('d_vgr1', 'd_vgr2', 'd_vgr3')[int(abs(math.sin(x * 0.2) * 6 + math.cos(y * 0.3) * 5)) % 3]
    base = B('base')
    relief(base, X0, X1, Y0, Y1, 80, 32, g, mat, BOT, 'd_wmud')
    base.done()
    p = B('landing')
    p.boxz('d_plank', -8, 21, -1.6, 4.6, 0.85, 1.1)                          # the ferry stairs and wharf
    for i in range(8):
        for y in (-1.4, 4.4):
            p.cyl('d_wmusk', (-7.6 + i * 3.9, y, -5), (-7.6 + i * 3.9, y, 1.7), 0.2, None, 7)
    for i in range(5):
        p.boxz('d_plank', -8.0 - (i + 1) * 0.5, -8.0 - i * 0.5, -0.6, 3.6, 0.7 - i * 0.24, 0.85 - i * 0.24)
    p.boxz('d_plank', -3, 17, -24, -20.6, 0.7, 0.95)
    for i in range(5):
        for y in (-23.8, -20.8):
            p.cyl('d_wmusk', (-2.6 + i * 4.6, y, -5), (-2.6 + i * 4.6, y, 1.4), 0.18, None, 7)
    p.done()
    t = B('town')                                                             # the ferry house, a stone tavern, and a few Dutch roofs
    def dutch(x, y, tn, w, d, hh, wall, roof):
        with placed(t, x, y, g(x, y + 2), tn):
            t.boxz('d_wwall2', -w / 2 - 0.1, w / 2 + 0.1, -0.1, d + 0.1, -1.5, 0.4)
            t.boxz(wall, -w / 2, w / 2, 0, d, 0.3, hh)
            HR = hh + d * 0.62
            for x2 in (-w / 2, w / 2 - 0.3):
                t.prism(wall, [(0, hh), (d / 2, HR), (d, hh)], x2, x2 + 0.3, axes='yzx')
            for s in (-1, 1):
                ye = -0.5 if s < 0 else d + 0.5
                zt = hh - 0.5 * (HR - hh) / (d / 2)
                t.prism(roof, [(ye, zt), (d / 2, HR), (d / 2, HR + 0.2), (ye, zt + 0.2)], -w / 2 - 0.3, w / 2 + 0.3, axes='yzx')
            t.boxz('d_wbrick', w / 2 - 1.3, w / 2 - 0.4, d / 2 - 0.5, d / 2 + 0.5, hh, HR + 1.4)
            k = max(2, int(w / 2.6))
            for i in range(k):
                x2 = -w / 2 + (i + 0.5) * w / k
                if i == k // 2:
                    t.boxz('d_wood', x2 - 0.5, x2 + 0.5, -0.08, 0.02, 0.3, 2.5)
                else:
                    t.boxz('d_win', x2 - 0.45, x2 + 0.45, -0.08, 0.02, 1.0, 2.3)
                if hh > 4:
                    t.boxz('d_win', x2 - 0.45, x2 + 0.45, -0.08, 0.02, 3.4, 4.7)
    dutch(33, 9, 0, 13, 8, 5.4, 'd_wwall', 'd_wtile')
    dutch(50, 12, -4, 9, 7, 3.2, 'd_vclap2', 'd_vroof')
    dutch(30, 26, 6, 8, 6.4, 3.0, 'd_vclap3', 'd_vroof2')
    dutch(38, -16, 182, 9, 6.6, 3.2, 'd_vclap', 'd_vroof')
    dutch(56, -18, 176, 8, 6.4, 3.0, 'd_vclap4', 'd_vroof2')
    for x, y, hh in ((44, 30, 10), (62, 27, 11), (68, -30, 10), (46, -31, 9), (70, 12, 10), (20, 33, 8)):
        tree(t, x, y, g(x, y), hh, 'd_vleaf', hh * 0.3)
    t.done()
    c = B('camp')                                                              # the empty camp on the hill: tents and trenches
    for k in range(9):
        x, y = 60 + (k % 3) * 5, -11 + (k // 3) * 5.2 + (8 if k > 5 else 0)
        z = g(x, y)
        c.prism('d_wcanv', [(y - 1.5, z), (y + 1.5, z), (y, z + 2.1)], x - 1.8, x + 1.8, axes='yzx')
        c.boxz('under', x - 1.83, x - 1.8, y - 0.35, y + 0.35, z, z + 1.3)
    c.done()
    for i, (x, y) in enumerate(((57, -4), (66, 4), (59, 16), (69, -14))):
        f = B(f'fire{i}')
        z = g(x, y)
        for a in range(5):
            f.cyl('d_wmusk', (x + 0.8 * math.cos(a * 1.257), y + 0.8 * math.sin(a * 1.257), z), (x, y, z + 0.8), 0.11, None, 6)
        for a in range(3):
            f.cyl('flame', (x + 0.25 * math.cos(a * 2.1), y + 0.25 * math.sin(a * 2.1), z + 0.1), (x, y, z + 1.3 - a * 0.2), 0.34, 0.02, 6)
        f.done()


@model('dio_pell')
def m_dio_pell():
    """Split Rock Road in what is now Pelham Bay Park, the Bronx, on October 18, 1776. The British come from the right (+X)."""
    import random
    r = random.Random(1018)
    X0, X1, Y0, Y1, BOT = -104.0, 104.0, -38.0, 44.0, -5.0
    rd = lambda x: 2.6 * math.sin(x * 0.03)

    def g(x, y):
        z = 2.4 * smo(60, -70, x) + 0.4 * math.sin(x * 0.09 + 1) * math.cos(y * 0.11) * min(1, abs(y - rd(x)) / 8)
        z += 4.5 * smo(20, 44, y) - 0.8 * smo(-22, -38, y)
        z -= 4.6 * smo(-86, -96, x + 2 * math.sin(y * 0.1))
        return z
    WALLS = (46, 4, -42)

    def mat(x, y, z):
        if x + 2 * math.sin(y * 0.1) < -92:
            return 'd_wmud'
        if abs(y - rd(x)) < 2.1:
            return 'd_vdirt'
        k = int(abs(math.sin(x * 0.15) * 6 + math.cos(y * 0.25) * 5)) % 5
        return ('d_wgr1', 'd_wgr2', 'd_wgr3', 'd_wdry', 'd_wgr1')[k]
    base = B('base')
    relief(base, X0, X1, Y0, Y1, 84, 34, g, mat, BOT)
    base.boxz('d_wriv', X0 + 0.02, -93.4, Y0 + 0.02, Y1 - 0.02, -1.5, -1.35)      # the Hutchinson River
    base.done()
    w = B('walls')
    for wx in WALLS:
        drywall(w, wx, rd(wx) + 2.6, wx - 3, 30, g, r)
        drywall(w, wx, rd(wx) - 2.6, wx - 2, -30, g, r)
    for x0 in range(-88, 100, 24):
        for s in (-1, 1):
            if min(abs(x0 + 11 - wx) for wx in WALLS) > 9:
                drywall(w, x0, rd(x0) + s * 3.0, x0 + 22, rd(x0 + 22) + s * 3.0, g, r, 0.85)
    w.done()
    t = B('trees')
    COL = ('d_waut1', 'd_waut2', 'd_waut3', 'd_waut4', 'd_waut1', 'd_vleaf2')
    for k in range(64):
        x, y = r.uniform(X0 + 14, X1 - 4), r.choice((r.uniform(12, 42), r.uniform(18, 42), r.uniform(-36, -15)))
        if min(abs(x - wx) for wx in WALLS) < 3.4 or (y < 0 and k % 3):
            continue
        tree(t, x, y, g(x, y), r.uniform(6.5, 11), COL[k % 6], r.uniform(2.2, 3.2))
    for k in range(420):                                                       # fallen leaves
        x, y = r.uniform(X0 + 14, X1 - 2), r.uniform(Y0 + 1, Y1 - 1)
        t.box(COL[k % 5], x, y, g(x, y) + 0.05, 0.5, 0.4, 0.05, r.uniform(0, 3))
    t.done()
    k = B('rock')                                                              # Glover's Rock, a boulder left by a glacier
    zz = g(70, -13)
    k.ico('d_wwall2', (70, -13, zz + 1.4), 3.6, 2, 1.35, 1.0, 0.72)
    k.ico('d_wwall', (72.6, -14.4, zz + 0.7), 1.9, 1, 1.2, 1, 0.8)
    k.ico('d_wwall', (66.4, -11.8, zz + 0.5), 1.4, 1, 1.2, 1, 0.8)
    for x, y in ((-20, 18), (24, -18), (-66, -14), (88, 14)):
        k.ico('d_wwall2', (x, y, g(x, y) + 0.4), 1.5, 1, 1.3, 1, 0.8)
    k.done()
    br = B('bridge')                                                           # the bridge over the river, which Glover's men took up behind them
    br.boxz('d_plank', -104, -88, rd(-96) - 1.8, rd(-96) + 1.8, 0.6, 0.85)
    for x in (-101, -95, -90):
        for y in (-1.6, 1.6):
            br.cyl('d_wmusk', (x, rd(-96) + y, -4), (x, rd(-96) + y, 1.5), 0.18, None, 6)
    br.done()


@model('dio_tryon')
def m_dio_tryon():
    """The outpost at the north end of Mount Washington, now Fort Tryon Park, on November 16, 1776. X runs north, down the slope the Hessians climbed."""
    import random
    r = random.Random(1116)
    X0, X1, Y0, Y1, BOT = -62.0, 74.0, -36.0, 46.0, -5.0

    def g(x, y):
        z = 19.0 * (1 - smo(4, 62, x + 3 * math.sin(y * 0.12))) + 0.9 * math.sin(x * 0.33 + y * 0.12) * math.cos(y * 0.27) * smo(2, 14, x) * (1 - smo(56, 70, x))
        z *= 1 - 0.92 * smo(24, 42, y)
        z *= 1 - 0.35 * smo(-22, -36, y)
        return z

    def mat(x, y, z):
        if y > 39:
            return 'd_wmud'
        s = abs(g(x + 1, y) - g(x - 1, y)) + abs(g(x, y + 1) - g(x, y - 1))
        if s > 1.25 or (s > 0.8 and int(x * 0.5 + y * 0.8) % 2):
            return 'd_schist' if int(x + y * 1.7) % 3 else 'd_schist2'
        return ('d_wgr2', 'd_wdry', 'd_wgr3')[int(abs(math.sin(x * 0.2) * 6 + math.cos(y * 0.3) * 5)) % 3]
    base = B('base')
    relief(base, X0, X1, Y0, Y1, 68, 42, g, mat, BOT)
    base.boxz('d_wriv', X0 + 0.02, X1 - 0.02, 40.6, Y1 - 0.02, 0.6, 0.75)
    base.done()
    rk = B('rocks')
    for k in range(90):
        x, y = r.uniform(6, 70), r.uniform(-34, 30)
        rk.ico('d_schist' if k % 2 else 'd_schist2', (x, y, g(x, y) + 0.1), r.uniform(0.5, 1.9), 1, 1.3, 1, 0.75)
    for x, y, hh in ((-50, 30, 9), (-34, -30, 9), (-56, -20, 8), (24, 30, 8), (44, -30, 9), (60, 20, 8), (34, 22, 7), (66, -16, 8), (52, 8, 7), (-18, 32, 8)):
        rk.cyl('d_vbark', (x, y, g(x, y) - 0.3), (x, y, g(x, y) + hh * 0.7), 0.28, 0.12, 6)          # bare November trees
        for a in range(7):
            t = a * 0.9 + x
            z0 = g(x, y) + hh * (0.35 + 0.05 * a)
            rk.bar('d_vbark', (x, y, z0), (x + math.cos(t) * hh * 0.24, y + math.sin(t) * hh * 0.24, z0 + hh * 0.26), 0.13)
        for a in range(5):
            t = a * 1.3 + y
            rk.box(('d_waut4', 'd_waut1')[a % 2], x + math.cos(t) * hh * 0.24, y + math.sin(t) * hh * 0.24, g(x, y) + hh * 0.75, 0.5, 0.5, 0.3, t)
    rk.done()
    e = B('redoubt')                                                             # an earth wall with gaps for the two guns
    P = [(-26, -15), (-4, -15), (3.5, -9), (3.5, -4.2), None, (3.5, -1.6), (3.5, 5.2), None, (3.5, 7.8), (3.5, 13), (-4, 18), (-26, 18)]
    for a, c in zip(P, P[1:]):
        if a is None or c is None:
            continue
        L = math.hypot(c[0] - a[0], c[1] - a[1])
        n = max(1, int(L / 1.1))
        for i in range(n):
            t = (i + 0.5) / n
            x, y = a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t
            z = g(x, y)
            e.box('d_wearth' if i % 2 else 'd_wmud', x, y, z + 0.55, L / n * 1.15 if abs(c[0] - a[0]) > abs(c[1] - a[1]) else 2.3, 2.3 if abs(c[0] - a[0]) > abs(c[1] - a[1]) else L / n * 1.15, 1.5, 0, 0)
            nx, ny = (c[1] - a[1]) / L, -(c[0] - a[0]) / L
            e.bar('d_wmusk', (x + nx * 1.0, y + ny * 1.0, z + 0.9), (x + nx * 2.6, y + ny * 2.6, z + 1.4), 0.12)   # sharpened stakes
    e.done()
    c = B('camp')
    for k, (x, y) in enumerate(((-20, -7), (-20, 0), (-20, 10), (-30, -10), (-30, 4), (-40, -2), (-40, 10))):
        z = g(x, y)
        c.prism('d_wcanv', [(y - 1.6, z), (y + 1.6, z), (y, z + 2.2)], x - 2, x + 2, axes='yzx')
        c.boxz('under', x + 2.0, x + 2.03, y - 0.4, y + 0.4, z, z + 1.4)
    z = g(-9, 9)
    for q in range(5):                                                           # powder kegs, buckets and shot
        c.cyl('d_wmusk', (-9 + (q % 3) * 0.9, 9 + (q // 3) * 0.9, z), (-9 + (q % 3) * 0.9, 9 + (q // 3) * 0.9, z + 0.9), 0.36, 0.33, 9)
    for q in range(14):
        c.sphere('iron', (-2.4 + (q % 4) * 0.3, 1.8 + (q // 4 % 3) * 0.3, g(-2, 2) + 0.14 + (q // 12) * 0.22), 0.14, 6, 4)
    z = g(-14, 2)
    c.cyl('d_wood', (-14, 2, z), (-14, 2, z + 10.5), 0.12, 0.07, 7)
    for i in range(13):
        c.boxz('d_red' if i % 2 == 0 else 'd_white', -13.95, -9.6, 1.96, 2.04, z + 7.4 + i * 0.22, z + 7.62 + i * 0.22)
    c.boxz('d_nblu', -13.95, -11.9, 1.93, 2.07, z + 8.72, z + 10.26)
    c.done()
