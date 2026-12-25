"""The years the map used to skip, and more of Staten Island and Queens: the foot of Wall Street (1711), an orchard on Maiden Lane (1712), City Hall and a print shop (1735),
the African Burial Ground (1750s to today), St. George, Sandy Ground, Flushing (1657), a flying boat (1940) and Louis Armstrong's block. The ground formulas are repeated in site/scenes5.js."""

DIO18 = {'d_kwat': '#7ba0ac', 'd_kwat2': '#6b93a1', 'd_kcob': '#b9b0a0', 'd_kcob2': '#aca392', 'd_kbrk': '#b06a4c', 'd_kbrk2': '#c08a62', 'd_kbrk3': '#96543f', 'd_ktile': '#a35a40', 'd_kslate': '#6f7376', 'd_kstone': '#cfc4ae', 'd_kshut': '#4f6b57', 'd_kshut2': '#7a3a33', 'd_ktim': '#7c5f43', 'd_ktim2': '#5f4833',
         'd_ksnow': '#f1f3f3', 'd_ksnow2': '#e3e9ea', 'd_kplas': '#efe7d5', 'd_kfloor': '#b98f61', 'd_kpaper': '#fbf8ee', 'd_kink': '#2b2826', 'd_krobe': '#a8272b', 'd_kgold': '#d8ab4a', 'd_knight': '#8c9468', 'd_kbud': '#a9b878', 'd_kcof': '#9a7850', 'd_kcof2': '#b08f63', 'd_kfill': '#a3896a', 'd_kfill2': '#94795a',
         'd_kgran': '#3b3e42', 'd_kgran2': '#4c5055', 'd_kglass': '#8fb0c0', 'd_kconc': '#cdc6b9', 'd_kpile': '#5b4a3a', 'd_kdeco': '#eee3cc', 'd_kdeco2': '#d9b25a', 'd_kfish': '#e0b23c', 'd_kalum': '#cfd4d6', 'd_kalum2': '#b3babd', 'd_kpan': '#2c4f7c', 'd_kstraw': '#c9302c', 'd_koys': '#a7a49b', 'd_kice': '#fff7ea', 'd_kpink': '#ef9db0', 'd_ksand': '#dccba4'}
PALETTE.update({k: _lin(v) for k, v in DIO18.items()})


def flat(b, X0, X1, Y0, Y1, BOT, mat, nx, ny, side='d_soil', f=None):
    relief(b, X0, X1, Y0, Y1, nx, ny, f or (lambda x, y: 0.0), mat, BOT, side)


def oldhouse(b, r, w, d, fl, wall, roof, kind=0, shut='d_kshut', shop=False, fh=2.9):
    """A city house of the 1700s, its front facing -Y and centered on x = 0. kind 0: Dutch stepped gable to the street; 1: English, the roof running along the street."""
    H = 0.5 + fl * fh
    b.boxz('d_kstone', -w / 2 - 0.05, w / 2 + 0.05, -0.05, d + 0.05, -0.6, 0.5)
    b.boxz(wall, -w / 2, w / 2, 0, d, 0.5, H)
    if kind == 0:
        HR = H + w * 0.62
        for s in (-1, 1):
            b.prism(roof, [(s * (w / 2 + 0.25), H - 0.2), (0, HR + 0.12), (0, HR - 0.14), (s * (w / 2 + 0.25), H - 0.48)][::s], 0.3, d + 0.2, axes='xzy')
        b.prism(wall, gable(w, H, HR, 5, 0.0), -0.02, 0.4, axes='xzy')
        b.prism(wall, [(-w / 2, H), (0, HR), (w / 2, H)], d - 0.2, d, axes='xzy')
        b.boxz('d_win', -0.4, 0.4, -0.08, 0, H + 0.7, H + 1.9)
        b.boxz('d_kbrk3', -0.45, 0.45, d * 0.6, d * 0.6 + 0.9, HR - 1, HR + 1.3)
    else:
        HR = H + d * 0.42
        for x in (-w / 2, w / 2 - 0.25):
            b.prism(wall, [(0, H), (d / 2, HR), (d, H)], x, x + 0.25, axes='yzx')
            b.boxz('d_kbrk3', x - 0.1, x + 0.6 if x < 0 else x + 0.35, d / 2 - 0.6, d / 2 + 0.6, H, HR + 1.5)
        for s in (-1, 1):
            ye = -0.35 if s < 0 else d + 0.35
            b.prism(roof, [(ye, H - 0.25), (d / 2, HR + 0.02), (d / 2, HR + 0.22), (ye, H - 0.05)], -w / 2 - 0.2, w / 2 + 0.2, axes='yzx')
        for i in range(max(1, int(w / 3.6))):
            x = -w / 2 + (i + 0.5) * w / max(1, int(w / 3.6))
            b.boxz('d_kplas', x - 0.55, x + 0.55, d * 0.08, d * 0.3, H - 0.1, H + 1.35)
            b.boxz('d_win', x - 0.38, x + 0.38, d * 0.08 - 0.05, d * 0.08, H + 0.2, H + 1.1)
            b.prism(roof, [(x - 0.7, H + 1.3), (x, H + 1.9), (x + 0.7, H + 1.3)], d * 0.05, d * 0.36, axes='xzy')
    n = max(2, int(w / 2.2))
    dr = r.randrange(n)
    for f in range(fl):
        z = 0.5 + f * fh + 0.8
        for i in range(n):
            x = -w / 2 + (i + 0.5) * w / n
            if f == 0 and i == dr:
                b.boxz('d_wood', x - 0.5, x + 0.5, -0.08, 0.02, 0.5, 2.8)
                b.boxz('d_kstone', x - 0.8, x + 0.8, -0.9, 0, -0.4, 0.48)
            else:
                b.boxz('d_win', x - 0.42, x + 0.42, -0.08, 0.02, z, z + 1.35)
                b.boxz('d_kplas', x - 0.5, x + 0.5, -0.05, 0.0, z - 0.1, z + 1.45)
                if (f + i) % 3:
                    for s in (-1, 1):
                        b.boxz(shut, x + s * 0.72 - 0.2, x + s * 0.72 + 0.2, -0.1, 0, z, z + 1.35)
            b.boxz('d_win', x - 0.4, x + 0.4, d - 0.02, d + 0.06, z, z + 1.3)
        for y in (d * 0.3, d * 0.7):
            for x in (-w / 2, w / 2):
                b.boxz('d_win', x - 0.05, x + 0.05, y - 0.4, y + 0.4, z, z + 1.3)
    return HR


def barrel(b, x, y, z=0.0, m='d_ktim', s=1.0):
    b.lathe(m, [(0.3 * s, z), (0.4 * s, z + 0.45 * s), (0.3 * s, z + 0.9 * s), (0.01, z + 0.9 * s)], 9, x, y)
    b.cyl('d_kink', (x, y, z + 0.22 * s), (x, y, z + 0.28 * s), 0.385 * s, None, 9)
    b.cyl('d_kink', (x, y, z + 0.62 * s), (x, y, z + 0.68 * s), 0.385 * s, None, 9)


def crate(b, x, y, z, s, r):
    b.box('d_ktim' if r.random() < 0.5 else 'd_plank', x, y, z + s / 2, s, s, s, r.uniform(-0.3, 0.3))


@model('child')
def m_child():   # a child of about eight (the shirt takes the tint)
    b = B('child')
    for s in (-1, 1):
        b.boxz('legs', -0.07, 0.07, s * 0.08 - 0.06, s * 0.08 + 0.06, 0, 0.55)
        b.bar('tint', (0, s * 0.17, 0.92), (0.1, s * 0.22, 0.62), 0.09)
        b.sphere('skin', (0.11, s * 0.225, 0.58), 0.05, 6, 4)
    b.cyl('tint', (0, 0, 0.5), (0, 0, 1.0), 0.19, 0.14, 8)
    b.sphere('skin', (0, 0, 1.15), 0.145, 8, 6)
    b.sphere('hat', (-0.03, 0, 1.2), 0.145, 8, 5, 1, 1, 0.85)
    b.done()


# ---------------- the foot of Wall Street, 1711 to 1762 ----------------
@model('dio_slip')
def m_dio_slip():
    """X runs along the East River waterfront, the front edge is the river; Wall Street goes up behind the market house, away from you."""
    import random
    r = random.Random(1711)
    X0, X1, Y0, Y1, BOT = -64.0, 64.0, -36.0, 52.0, -6.0
    b = B('base')
    b.boxz('d_wmud', X0, X1, Y0, -6.5, BOT, -2.6)
    b.boxz('d_kwat', X0, X1, Y0, -6.5, -2.6, -1.5)
    flat(b, X0, X1, -6.5, Y1, BOT, lambda x, y, z=0: ('d_kcob' if int(x * 0.9 + y * 0.6) % 3 else 'd_kcob2') if y < 11 or abs(x) < 7.5 else ('d_dirt' if int(x / 3 + y / 4) % 2 else 'd_lot'), 64, 30)
    for i in range(43):
        b.cyl('d_kpile', (X0 + 1.5 + i * 3, -6.6, -5), (X0 + 1.5 + i * 3, -6.6, 0.5), 0.32, None, 7)
    b.boxz('d_ktim2', X0, X1, -7.0, -6.4, -1.0, 0.1)
    for px, L in ((30, 22), (-46, 14)):                                                 # wharves
        b.boxz('d_plank', px - 3, px + 3, -6.5 - L, -6.0, -0.15, 0.12)
        for i in range(int(L / 4) + 1):
            for s in (-1, 1):
                b.cyl('d_kpile', (px + s * 2.8, -8 - i * 4, -5), (px + s * 2.8, -8 - i * 4, 0.9), 0.26, None, 6)
    b.done()
    m = B('market')                                                                      # the Meal Market: a roof on posts at the water's edge
    m.boxz('d_ktim', -7.4, 7.4, -3.0, 6.0, 0.0, 0.32)
    for i in range(5):
        for y in (-2.6, 5.6):
            m.boxz('d_ktim2', -7.1 + i * 3.55 - 0.16, -7.1 + i * 3.55 + 0.16, y - 0.16, y + 0.16, 0.3, 3.7)
            if i < 4:
                m.bar('d_ktim2', (-7.1 + i * 3.55, y, 3.0), (-6.3 + i * 3.55, y, 3.7), 0.14)
                m.bar('d_ktim2', (-3.55 + i * 3.55, y, 3.0), (-4.35 + i * 3.55, y, 3.7), 0.14)
    m.boxz('d_ktim2', -7.4, 7.4, -2.8, -2.4, 3.6, 3.95)
    m.boxz('d_ktim2', -7.4, 7.4, 5.4, 5.8, 3.6, 3.95)
    for s in (-1, 1):
        ye = 1.5 + s * 5.4
        m.prism('d_vroof', [(ye, 3.7), (1.5, 6.9), (1.5, 7.15), (ye, 3.95)], -8.2, 8.2, axes='yzx')
    for x in (-7.3, 7.1):
        m.prism('d_vclap5', [(-2.6, 3.9), (1.5, 6.6), (5.6, 3.9)], x, x + 0.2, axes='yzx')
    for x in (-4.6, 0.6, 4.6):                                                           # benches and sacks of meal
        m.boxz('d_ktim', x - 1.3, x + 1.3, 4.3, 4.8, 0.32, 0.8)
    for k in range(6):
        m.ico('d_wcanv', (-6.2 + (k % 3) * 0.75, 3.4 + (k // 3) * 0.7, 0.65), 0.42, 1, 1, 0.8, 1.1)
    m.done()
    h = B('houses')
    walls = ('d_kbrk', 'd_kbrk2', 'd_kbrk3', 'd_vclap2', 'd_kstone')
    x = 9.0
    for sgn in (1, -1):
        x = 9.0
        i = 0
        while x < 61:
            w = r.uniform(6.2, 8.6)
            if x + w > 63:
                break
            with placed(h, sgn * (x + w / 2), 12.5 + r.uniform(0, 0.5), 0, 0):
                oldhouse(h, r, w - 0.15, r.uniform(9, 11), 2 if i % 3 else 3, walls[(i + (sgn > 0)) % 5], ('d_ktile', 'd_kslate', 'd_vroof')[i % 3], 0 if (i + (sgn > 0)) % 2 else 1, 'd_kshut' if i % 2 else 'd_kshut2')
            x += w
            i += 1
        y = 24.5
        for i in range(3):                                                              # up Wall Street
            w = r.uniform(7, 8.4)
            with placed(h, sgn * 8.2, y + w / 2, 0, 90 if sgn < 0 else -90):
                oldhouse(h, r, w - 0.15, 9, 2 + (i + (sgn > 0)) % 2, walls[(i * 2 + 1 + (sgn > 0)) % 5], ('d_kslate', 'd_ktile')[i % 2], (i + (sgn > 0)) % 2, 'd_kshut2')
            y += w
        for i in range(4):
            tree(h, sgn * (24 + i * 10), 36 + (i % 2) * 7, 0, 8 + i % 3, 'd_vleaf2', 2.6)
    h.done()
    g = B('goods')
    for k in range(16):
        x, y = r.choice((r.uniform(12, 27), r.uniform(-42, -12))), r.uniform(-4.4, 1.5)
        if k % 3 == 0:
            crate(g, x, y, 0.1, r.uniform(0.7, 1.1), r)
        else:
            barrel(g, x, y, 0.05, 'd_ktim' if k % 2 else 'd_ktim2')
    g.cyl('d_ktim2', (24, -3.5, 0), (24, -3.5, 7.5), 0.24, 0.18, 7)                      # a wharf crane
    g.bar('d_ktim2', (24, -3.5, 6.8), (27.5, -9.5, 8.4), 0.26)
    g.bar('d_ktim2', (24, -3.5, 4.0), (26.4, -7.6, 7.6), 0.16)
    g.bar('d_cable', (27.5, -9.5, 8.4), (27.5, -9.5, 2.4), 0.06)
    crate(g, 27.5, -9.5, 1.5, 1.0, r)
    ship(g, -34, -4, -21.5)
    g.done()


# ---------------- Maiden Lane, April 1712 ----------------
@model('dio_orchard')
def m_dio_orchard():
    """An orchard at the north edge of the town, at night. X runs along Maiden Lane; town is at the left and behind."""
    import random
    r = random.Random(1712)
    X0, X1, Y0, Y1, BOT = -48.0, 48.0, -26.0, 34.0, -4.0
    g = lambda x, y: 0.35 * math.sin(x * 0.11) * math.cos(y * 0.13) + 1.4 * smo(10, 40, x)
    b = B('base')
    relief(b, X0, X1, Y0, Y1, 48, 30, g, lambda x, y, z=0: 'd_vdirt' if abs(y - 9 - 1.5 * math.sin(x * 0.07)) < 2.2 else ('d_knight', 'd_vgr2', 'd_vgr1')[int(abs(math.sin(x * 0.3) * 5 + math.cos(y * 0.4) * 4)) % 3], BOT)
    b.done()
    t = B('trees')
    for i in range(7):
        for j in range(4):
            x, y = 2 + i * 6.4 + r.uniform(-0.6, 0.6), -21 + j * 6.4 + r.uniform(-0.6, 0.6)
            if x > 45 or (i in (1, 2) and j in (1, 2)):
                continue
            z = g(x, y)
            t.cyl('d_vbark', (x, y, z - 0.3), (x, y, z + 1.9), 0.2, 0.14, 6)
            for k in range(4):
                a = k * 1.57 + x
                e = (x + 1.3 * math.cos(a), y + 1.3 * math.sin(a), z + 3.4 + 0.3 * (k % 2))
                t.bar('d_vbark', (x, y, z + 1.6), e, 0.12)
                t.ico('d_kbud' if (i + k) % 2 else 'd_nblos', e, 0.85, 1, 1, 1, 0.8)
    rail_fence(t, [(-2, -25), (-2, 5.5), (47, 5.5)], g)
    t.done()
    h = B('houses')
    for i, (x, y, w, d, fl, wl, rf, kd) in enumerate(((-40, 14, 7, 8, 2, 'd_kbrk', 'd_ktile', 0), (-31.5, 14.4, 8, 8, 2, 'd_kbrk2', 'd_kslate', 1), (-22.6, 14, 6.6, 8, 2, 'd_vclap2', 'd_ktile', 0), (-13, 14.6, 8, 7.4, 1, 'd_kbrk3', 'd_vroof', 1), (4, 16, 7.4, 7, 1, 'd_vclap3', 'd_vroof2', 1), (-40, 26, 8, 7, 2, 'd_kbrk3', 'd_kslate', 1), (-26, 26.5, 7, 7, 2, 'd_kbrk', 'd_ktile', 0))):
        with placed(h, x, y, g(x, y), 0):
            oldhouse(h, r, w, d, fl, wl, rf, kd)
    for x, y, hh in ((18, 20, 8), (30, 24, 9), (42, 18, 8), (-6, 28, 9)):
        tree(h, x, y, g(x, y), hh, 'd_kbud', 2.6)
    h.done()
    s = B('shed')                                                                        # the outbuilding they set on fire
    with placed(s, -16, -6, g(-16, -4), 0):
        s.boxz('d_vfen', -3, 3, 0, 4.6, -0.4, 2.8)
        for i in range(7):
            s.boxz('d_vbark', -3.03, 3.03, -0.03, 4.63, 0.2 + i * 0.4, 0.23 + i * 0.4)
        s.prism('d_vroof2', [(-3.4, 2.6), (0, 5.2), (3.4, 2.6), (3.4, 2.85), (0, 5.5), (-3.4, 2.85)], -0.3, 4.9, axes='xzy')
        for y in (0, 4.5):
            s.prism('d_vfen', [(-3, 2.8), (0, 5.0), (3, 2.8)], y, y + 0.1, axes='xzy')
        s.boxz('under', -0.8, 0.8, -0.08, 0.02, 0, 2.1)
    s.done()
    for k in range(5):
        f = B(f'flame{k}')
        x, y = -18 + k * 1.05, -4.5 + (k % 3) * 1.4
        for a in range(3):
            f.cyl('flame', (x + 0.4 * math.cos(a * 2.1), y + 0.4 * math.sin(a * 2.1), g(x, y) + 2.2), (x + 0.2 * math.cos(a), y, g(x, y) + 6.2 + (k % 3) * 0.8 - a * 0.7), 0.75, 0.03, 6)
        f.done()


# ---------------- City Hall and the print shop, 1735 ----------------
@model('dio_zenger')
def m_dio_zenger():
    """Cut open so you can look in: the courtroom upstairs in the old City Hall on Wall Street (right), and Zenger's print shop on Smith Street (left), brought next door."""
    import random
    r = random.Random(1735)
    X0, X1, Y0, Y1, BOT = -34.0, 34.0, -14.0, 24.0, -3.0
    b = B('base')
    flat(b, X0, X1, Y0, Y1, BOT, lambda x, y, z=0: 'd_kcob' if int(x * 1.1 + y * 0.7) % 3 else 'd_kcob2', 40, 22)
    b.done()
    c = B('hall')
    # wings and back wall; the middle front is open upstairs
    for x0, x1 in ((-2, 5.4), (22.6, 30)):
        c.boxz('d_kbrk', x0, x1, 0, 15, 0, 10.4)
        c.boxz('d_kstone', x0 - 0.12, x1 + 0.12, -0.12, 15.12, 5.0, 5.35)
        c.boxz('d_kstone', x0 - 0.3, x1 + 0.3, -0.3, 15.3, 10.2, 10.6)
        for f, z in ((0, 1.6), (1, 6.4)):
            for i in range(2):
                x = x0 + 2.0 + i * 3.4
                c.boxz('d_win', x - 0.6, x + 0.6, -0.1, 0.02, z, z + 2.4)
                c.boxz('d_kplas', x - 0.74, x + 0.74, -0.06, 0.0, z - 0.14, z + 2.54)
                c.boxz('d_kplas', x - 0.03, x + 0.03, -0.13, 0.0, z, z + 2.4)
                c.boxz('d_kplas', x - 0.6, x + 0.6, -0.13, 0.0, z + 1.2, z + 1.26)
        m = (x0 + x1) / 2
        c.lathe('d_kslate', [(5.9, 10.6), (0.6, 14.6)], 4, m, 7.5, 0.75, 1.75, math.pi / 4)
        c.boxz('d_kbrk3', m - 0.6, m + 0.6, 10, 11.2, 11, 16)
    c.boxz('d_kbrk', 5.4, 22.6, 14.6, 15, 0, 10.4)
    c.boxz('d_kfloor', 5.4, 22.6, 0.2, 14.6, 4.9, 5.3)
    c.boxz('d_kstone', 5.4, 22.6, -0.1, 0.3, 4.6, 5.35)
    for i in range(6):                                                                   # the arches people walked under, below the court
        x = 5.4 + i * 3.44
        c.boxz('d_kstone', x - 0.45, x + 0.45, 0, 0.9, 0, 3.4)
        if i < 5:
            c.prism('d_kstone', [(x + 0.45, 3.0)] + [(x + 1.72 - 1.27 * math.cos(a * math.pi / 8), 3.0 + 1.27 * math.sin(a * math.pi / 8)) for a in range(9)] + [(x + 2.99, 3.0), (x + 3.44, 3.0), (x + 3.44, 4.7), (x, 4.7), (x, 3.0)], 0.1, 0.8, axes='xzy')
    c.boxz('d_kplas', 5.4, 22.6, 14.3, 14.6, 5.3, 10.4)
    for x in (8, 14, 20):
        c.boxz('d_sky', x - 0.7, x + 0.7, 14.22, 14.32, 6.9, 9.4)
        c.boxz('d_kplas', x - 0.04, x + 0.04, 14.16, 14.3, 6.9, 9.4)
    c.prism('d_kslate', [(8.6, 10.4), (15.2, 10.4), (11.6, 13.4)], 5.4, 22.6, axes='yzx')
    c.boxz('d_kplas', 12.6, 15.4, 10.6, 13.4, 12.4, 15.2)                                 # the cupola
    c.lathe('d_kslate', [(1.9, 15.2), (1.2, 16.4), (0.1, 18.2)], 8, 14, 12)
    c.boxz('d_kgold', 13.92, 14.08, 11.92, 12.08, 18, 19.4)
    # the court
    c.boxz('d_ktim2', 9.4, 18.6, 11.6, 13.4, 5.3, 6.7)
    c.boxz('d_ktim', 9.2, 18.8, 11.3, 11.7, 5.3, 7.7)
    c.boxz('d_krobe', 11.4, 16.6, 13.9, 14.2, 7.4, 10.2)
    c.boxz('d_kgold', 13.3, 14.7, 13.8, 13.95, 8.5, 9.8)
    for x in (12.2, 15.6):                                                                # two judges in red
        c.cyl('d_krobe', (x, 12.5, 6.7), (x, 12.5, 8.6), 0.6, 0.32, 8)
        c.sphere('d_nskin1', (x, 12.4, 8.95), 0.27, 8, 6)
        c.sphere('d_kpaper', (x, 12.62, 9.0), 0.34, 8, 6, 1, 0.8, 1.2)
    for q in range(3):                                                                    # the jury's benches, along the right
        c.boxz('d_ktim', 18.4 + q * 1.35, 19.4 + q * 1.35, 4.0, 10.4, 5.3 + q * 0.42, 5.8 + q * 0.42)
    c.boxz('d_ktim2', 17.9, 18.1, 3.7, 10.7, 5.3, 6.3)
    c.boxz('d_ktim', 11.6, 14.4, 7.6, 8.8, 6.0, 6.15)
    for x in (11.8, 14.2):
        c.boxz('d_ktim2', x - 0.1, x + 0.1, 7.8, 8.6, 5.3, 6.0)
    c.boxz('d_kpaper', 12.2, 12.9, 7.9, 8.5, 6.15, 6.2)
    c.boxz('d_ktim2', 6.6, 8.6, 9.0, 9.2, 5.3, 6.4)                                       # where Zenger stands
    c.boxz('d_ktim2', 6.6, 8.6, 6.8, 7.0, 5.3, 6.4)
    c.done()
    p = B('shop')
    p.boxz('d_vclap2', -28, -6, 11.6, 12, 0, 7.4)
    p.boxz('d_vclap2', -28, -27.6, 0, 12, 0, 7.4)
    p.boxz('d_vclap2', -6.4, -6, 0, 12, 0, 7.4)
    p.boxz('d_kfloor', -27.6, -6.4, 0, 11.6, 0.05, 0.3)
    p.boxz('d_ktim2', -28, -6, 0, 0.35, 3.9, 4.3)
    p.boxz('d_kfloor', -27.6, -6.4, 3.2, 11.6, 3.95, 4.15)
    for s in (-1, 1):
        ye = 6 + s * 6.6
        if s > 0:
            p.prism('d_ktile', [(ye, 7.1), (6, 12.2), (6, 12.45), (ye, 7.35)], -28.4, -5.6, axes='yzx')
    for x in (-28, -6.25):
        p.prism('d_vclap2', [(0, 7.4), (6, 12.2), (12, 7.4)], x, x + 0.25, axes='yzx')
    for x in (-24, -17, -10):
        p.boxz('d_sky', x - 0.7, x + 0.7, 11.52, 11.62, 1.4, 3.2)
        p.boxz('d_ktim2', x - 0.05, x + 0.05, 11.46, 11.6, 1.4, 3.2)
    p.boxz('d_kbrk3', -9.6, -7.2, 9.6, 11.6, 0.3, 13.6)
    p.boxz('under', -9.2, -7.6, 9.5, 9.62, 0.3, 1.6)
    # the press: two posts, a crossbeam, and the bed that slides under it
    for x in (-19.6, -17.4):
        p.boxz('d_ktim2', x - 0.18, x + 0.18, 4.6, 5.1, 0.3, 3.75)
    p.boxz('d_ktim2', -19.8, -17.2, 4.55, 5.15, 3.4, 3.8)
    p.boxz('d_ktim2', -19.8, -17.2, 4.55, 5.15, 2.55, 2.8)
    for y in (2.4, 6.6):
        p.boxz('d_ktim2', -19.2, -19.0, y - 0.1, y + 0.1, 0.3, 1.15)
        p.boxz('d_ktim2', -18.0, -17.8, y - 0.1, y + 0.1, 0.3, 1.15)
    p.boxz('d_ktim', -19.3, -19.05, 1.8, 7.0, 1.12, 1.24)
    p.boxz('d_ktim', -17.95, -17.7, 1.8, 7.0, 1.12, 1.24)
    for k in range(3):                                                                    # type cases on slanted stands
        x = -25.6 + k * 2.6
        p.prism('d_ktim', [(8.4, 1.3), (10.2, 2.1), (10.2, 0.3), (8.4, 0.3)], x - 1.05, x + 1.05, axes='yzx')
        for i in range(5):
            p.prism('d_ktim2', [(8.45, 1.33), (10.15, 2.09), (10.15, 2.13), (8.45, 1.37)], x - 0.95 + i * 0.45, x - 0.9 + i * 0.45, axes='yzx')
    for j in range(2):                                                                    # sheets hung up to dry
        y = 6.5 + j * 2.2
        p.bar('d_ktim2', (-16.2, y, 3.35), (-6.6, y, 3.35), 0.06)
        for i in range(9):
            p.boxz('d_kpaper', -15.8 + i * 1.02, -15.1 + i * 1.02, y - 0.02, y + 0.02, 2.4, 3.35)
            for q in range(5):
                p.boxz('d_kink', -15.72 + i * 1.02, -15.18 + i * 1.02, y - 0.03, y - 0.02, 2.55 + q * 0.13, 2.59 + q * 0.13)
    p.boxz('d_ktim', -14.6, -11.4, 3.0, 4.4, 1.1, 1.25)
    for x in (-14.4, -11.6):
        p.boxz('d_ktim2', x - 0.08, x + 0.08, 3.2, 4.2, 0.3, 1.1)
    for q in range(4):
        p.boxz('d_kpaper', -14.2, -13.4, 3.3, 4.0, 1.25, 1.35 + q * 0.06)
    p.boxz('d_sign2', -20.5, -13.5, -0.1, 0.0, 3.92, 4.28)
    letters(p, 'd_kgold', 'J. P. ZENGER, PRINTER', -17, -0.12, 3.98, 0.32, 0, 0.03)
    p.done()
    pl = B('platen')                                                                      # comes down on the paper
    pl.boxz('d_ktim', -19.05, -17.95, 4.3, 5.4, 1.75, 1.95)
    pl.cyl('d_iron', (-18.5, 4.85, 1.95), (-18.5, 4.85, 3.4), 0.12, None, 7)
    pl.bar('d_ktim2', (-18.5, 4.85, 2.4), (-16.7, 4.1, 2.4), 0.1)
    pl.done()
    bd = B('bed')                                                                         # slides in and out with the type and the sheet
    bd.boxz('d_ktim2', -19.1, -17.9, 2.0, 3.6, 1.24, 1.42)
    bd.boxz('d_kpaper', -18.9, -18.1, 2.2, 3.4, 1.42, 1.46)
    for q in range(6):
        bd.boxz('d_kink', -18.82, -18.18, 2.34 + q * 0.17, 2.4 + q * 0.17, 1.46, 1.47)
    bd.done()


# ---------------- the African Burial Ground, 1750s to today ----------------
@model('dio_abg')
def m_dio_abg():
    """A slice of the ground near today's Duane and Elk Streets. The front edge is a cut through the earth. g…, x… parts come and go with the years."""
    import random
    r = random.Random(1754)
    X0, X1, Y0, Y1, BOT = -46.0, 46.0, -14.0, 26.0, -8.0
    FILL = 6.2
    g = lambda x, y: 0.35 * math.sin(x * 0.13) * math.cos(y * 0.17) + 1.3 * smo(26, 46, x) - 1.3 * smo(-26, -46, x)
    b = B('base')
    relief(b, X0, X1, Y0, Y1, 46, 20, g, lambda x, y, z=0: 'd_vdirt' if abs(y - 1.5) < 1.1 and x > -40 else ('d_vgr1', 'd_vgr2', 'd_vgr3')[int(abs(math.sin(x * 0.25) * 6 + math.cos(y * 0.3) * 5)) % 3], BOT, 'd_vsoil')
    r2 = random.Random(7)
    for row, z in ((0, -1.9), (1, -3.3), (2, -4.7)):                                      # the graves, seen in the cut: plain wooden coffins, heads to the west
        x = -38 + row * 2.2
        while x < 36:
            L = r2.choice((1.95, 1.95, 1.8, 1.1, 0.85))                                  # nearly half were children
            if r2.random() < 0.82:
                zz = z + g(x, Y0) + r2.uniform(-0.18, 0.18)
                b.prism('d_kcof' if r2.random() < 0.6 else 'd_kcof2', [(x, zz), (x + L * 0.3, zz + L * 0.12), (x + L, zz + L * 0.07), (x + L, zz - L * 0.07), (x + L * 0.3, zz - L * 0.12)], Y0 - 0.22, Y0 + 0.4, axes='xzy')
            x += L + r2.uniform(0.7, 2.2)
    b.done()
    f = B('x1795_field')                                                                  # the field: a few stones and wooden markers, trees, the town far behind
    for k in range(26):
        x, y = r.uniform(-34, 34), r.uniform(-11, 14)
        if abs(y - 1.5) > 2.2 and not (-6 < x < 8 and -10 < y < 0):
            z = g(x, y)
            f.ico('d_vsoil', (x, y, z), 0.9, 1, 1.25, 0.55, 0.32)
            if k % 2:
                f.box('d_vrock' if k % 4 == 1 else 'd_vfen', x - 1.0, y, z + 0.35, 0.16, 0.5, 0.8, 0, r.uniform(-0.1, 0.1))
    for x, y, h in ((-40, 18, 9), (-30, 22, 8), (18, 21, 9), (34, 17, 10), (42, -6, 8), (-42, -4, 8)):
        tree(f, x, y, g(x, y), h, 'd_vleaf', 2.8)
    f.ico('d_vsoil', (3.6, -5.0, g(3, -5) + 0.2), 1.3, 1, 1.0, 0.8, 0.6)                   # one open grave
    f.boxz('under', -0.6, 2.0, -5.6, -4.4, g(0, -5) - 0.1, g(0, -5) + 0.05)
    f.done()
    pal = B('x1761_palisade')                                                             # the log wall the town built straight across it in 1745
    for i in range(72):
        x = X0 + 2 + i * 1.27
        pal.cyl('d_ktim', (x, 24, g(x, 24) - 0.3), (x, 24, g(x, 24) + 4.2), 0.42, None, 6)
        pal.cyl('d_ktim', (x, 24, g(x, 24) + 4.2), (x, 24, g(x, 24) + 4.9), 0.42, 0.03, 6)
    pal.done()
    fi = B('fill')                                                                        # up to 25 feet of dirt dumped on top
    fi.boxz('d_kfill', X0, X1, Y0, Y1, -1.4, 2.2)
    fi.boxz('d_kfill2', X0, X1, Y0, Y1, 2.2, 4.2)
    fi.boxz('d_kfill', X0, X1, Y0, Y1, 4.2, FILL - 0.25)
    fi.boxz('d_kcob', X0, X1, Y0, Y1, FILL - 0.25, FILL)
    for k in range(34):
        fi.box(r.choice(('d_kbrk', 'd_kstone', 'd_koys', 'd_ktim')), r.uniform(X0 + 2, X1 - 2), Y0 - 0.05, r.uniform(0.4, FILL - 1), r.uniform(0.3, 0.8), 0.2, r.uniform(0.2, 0.4), 0, r.uniform(-0.5, 0.5))
    fi.done()
    h = B('g1802_houses')
    x = X0 + 3
    i = 0
    while x < 42:
        w = r.uniform(6.6, 7.8)
        if x + w > X1 - 1:
            break
        with placed(h, x + w / 2, 6.5, FILL, 0):
            oldhouse(h, r, w - 0.1, 10, 3, ('d_kbrk', 'd_kbrk3', 'd_kbrk2')[i % 3], 'd_kslate', 1)
        x += w
        i += 1
    h.done()
    lo = B('g1885_lofts')                                                                 # shops and offices, with nobody told what was underneath
    for x0, x1, hh, wl in ((-44, -28, 24, 'd_kbrk3'), (-27.8, -12, 30, 'd_kstone'), (-11.8, 6, 21, 'd_kbrk'), (6.2, 24, 34, 'd_kbrk2'), (24.2, 44, 27, 'd_kstone')):
        bldg(lo, x0, x1, 5, 24, FILL + hh, wl, z0=FILL, fh=4.1, bay=3.4, wf=0.6, hf=0.62, faces='sew')
        lo.boxz('d_kplas', x0 - 0.2, x1 + 0.2, 4.6, 5.2, FILL + hh - 1.2, FILL + hh + 0.4)
        lo.boxz('d_glass', x0 + 0.8, x1 - 0.8, 4.9, 5.02, FILL + 0.5, FILL + 3.6)
    lo.done()
    tw = B('g1993_tower')                                                                 # the federal office tower at 290 Broadway
    bldg(tw, -45, -14, 8, 25, FILL + 84, 'd_kconc', 'd_kglass', z0=FILL, fh=3.8, bay=3.4, wf=0.72, hf=0.68)
    tw.boxz('d_kconc', -46, -13, 7.6, 25.4, FILL + 82, FILL + 86)
    tw.done()
    ne = B('g1992_city')
    bldg(ne, 26, 45, 9, 25, FILL + 40, 'd_kbrk2', z0=FILL, fh=4.0, bay=3.6)
    bldg(ne, -13, 25.5, 19, 25.5, FILL + 26, 'd_kstone', z0=FILL, fh=4.0, bay=3.4)
    ne.done()
    dg = B('dig')                                                                         # the archaeologists' tent and tables, 1991 and 1992
    for x in (-9, 3, 15):
        for y in (-9, 3):
            dg.cyl('d_nwht', (x, y, 0.4), (x, y, 5.2), 0.14, None, 6)
    dg.prism('d_vclap2', [(-10, 5.0), (-3, 7.2), (4, 5.0), (4, 5.12), (-3, 7.32), (-10, 5.12)], -9.6, 15.6, axes='yzx')
    for k in range(10):
        x, y = -7.5 + (k % 5) * 5.0, -7.2 + (k // 5) * 6.4
        for a, c in (((x - 1.6, y - 1), (x + 1.6, y - 1)), ((x + 1.6, y - 1), (x + 1.6, y + 1)), ((x + 1.6, y + 1), (x - 1.6, y + 1)), ((x - 1.6, y + 1), (x - 1.6, y - 1))):
            dg.bar('d_nyel', (*a, 0.62), (*c, 0.62), 0.06)
    dg.done()
    me = B('g2007_memorial')                                                              # the memorial of 2007: a stone chamber like a ship, a sunken court, and seven grassy mounds
    me.boxz('d_vgr1', -13, 25.5, Y0 + 0.2, 18.8, FILL - 0.3, FILL + 0.06)
    for k in range(7):
        me.ico('d_vgr3', (-11 + k * 2.6, 13.6, FILL), 1.0, 2, 1.0, 2.1, 0.75)
    for k in range(4):
        me.boxz('d_kgran', -11.6 + k * 5.4, -11.0 + k * 5.4, 9.8, 10.4, FILL, FILL + 2.6)
    me.prism('d_kgran', [(3.0, -7.0), (12.0, -2.2), (3.0, 2.6)], FILL, FILL + 7.3, axes='xyz')
    me.prism('d_kgran2', [(2.8, -7.4), (13.0, -2.2), (2.8, 3.0)], FILL + 7.3, FILL + 7.7, axes='xyz')
    me.prism('under', [(-3.4, FILL), (-1.0, FILL), (-2.2, FILL + 5.4)], 2.9, 3.02, axes='yzx')
    me.cyl('d_kgran2', (17.4, -2.2, FILL), (17.4, -2.2, FILL + 0.14), 6.6, None, 30)
    me.cyl('d_kstone', (17.4, -2.2, FILL + 0.14), (17.4, -2.2, FILL + 0.2), 4.6, None, 30)
    me.cyl('d_kgran', (17.4, -2.2, FILL + 0.2), (17.4, -2.2, FILL + 0.24), 2.4, None, 24)
    for a in range(14):
        aa = a * math.pi / 13 - math.pi / 2
        me.box('d_kgran', 17.4 + 6.6 * math.cos(aa), -2.2 + 6.6 * math.sin(aa), FILL + 0.8, 0.4, 1.55, 1.6, aa)
    for x, y in ((-10, -9), (-4, -10), (24, 12)):
        tree(me, x, y, FILL, 7, 'd_vleaf', 2.3)
    me.done()


@model('fella')
def m_fella():   # a grown-up with no hat on: most people since the 1960s (the coat takes the tint)
    b = B('fella')
    b.boxz('legs', -0.1, 0.1, -0.17, -0.015, 0, 0.82)
    b.boxz('legs', -0.1, 0.1, 0.015, 0.17, 0, 0.82)
    b.cyl('tint', (0, 0, 0.72), (0, 0, 1.42), 0.235, 0.195, 8)
    for s in (-1, 1):
        b.bar('tint', (0, s * 0.235, 1.34), (0.05, s * 0.27, 0.86), 0.11)
        b.sphere('skin', (0.055, s * 0.272, 0.81), 0.055, 6, 4)
    b.sphere('skin', (0, 0, 1.56), 0.15, 8, 6)
    b.sphere('hat', (-0.035, 0, 1.61), 0.15, 8, 6, 1, 1, 0.86)
    b.done()


@model('lady')
def m_lady():   # a woman since about 1920: a knee-length dress and short hair (the dress takes the tint)
    b = B('lady')
    for s in (-1, 1):
        b.boxz('skin', -0.055, 0.055, s * 0.09 - 0.05, s * 0.09 + 0.05, 0.05, 0.6)
        b.boxz('legs', -0.07, 0.11, s * 0.09 - 0.055, s * 0.09 + 0.055, 0, 0.09)
        b.bar('tint', (0, s * 0.2, 1.3), (0.07, s * 0.24, 1.08), 0.11)
        b.bar('skin', (0.07, s * 0.24, 1.08), (0.17, s * 0.23, 0.88), 0.075)
        b.sphere('skin', (0.18, s * 0.23, 0.86), 0.05, 6, 4)
    b.cyl('tint', (0, 0, 0.52), (0, 0, 0.98), 0.32, 0.155, 9)
    b.cyl('tint', (0, 0, 0.98), (0, 0, 1.38), 0.155, 0.19, 8)
    b.sphere('skin', (0, 0, 1.53), 0.14, 8, 6)
    b.sphere('hat', (-0.045, 0, 1.55), 0.165, 8, 6, 1, 1.02, 1.02)
    b.done()
