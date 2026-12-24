"""Chinatown, Little Italy, Hell's Kitchen and Times Square, loaded by build_models.py after neighborhoods.py.
Metres; X runs along the model, the front edge faces -Y, the street is at z = 0."""

DIO13 = {'d_mlr': '#ff4a3d', 'd_mlw': '#f4f8ff', 'd_mlg': '#39d98a', 'd_mred': '#c5281f', 'd_mred2': '#9c211b', 'd_mgold': '#e5b13a', 'd_mjade': '#3f8f72', 'd_mjade2': '#2f6d5a', 'd_mtile': '#3a7d5c', 'd_mpink': '#e89bb0', 'd_mterra': '#c9724a', 'd_mbasil': '#2f8a4a', 'd_mcream': '#f1e6cc', 'd_mstone': '#d9cdb6',
         'd_mblock': '#79726a', 'd_mstucco': '#e4c79c', 'd_msteel': '#4b5a52', 'd_mrust': '#7b4a35', 'd_msoot': '#8b6a58', 'd_msoot2': '#6f5448', 'd_mslat': '#9aa7ad', 'd_mglass': '#8fb0bd', 'd_mvel': '#8c1f2a', 'd_mvel2': '#6b1620', 'd_mgilt': '#cf9f45',
         'd_mrice1': '#3fa9a0', 'd_mrice2': '#f2c14e', 'd_mrice3': '#e8734a', 'd_mrice4': '#5b7fc7', 'd_msteps': '#d7261e', 'd_mbronz': '#6b7f6c', 'd_mplaz': '#b9b3a8', 'd_mplaz2': '#a8a297',
         'd_ledr': '#ff4a3d', 'd_ledb': '#3f8cff', 'd_ledg': '#39d98a', 'd_ledp': '#c05cff', 'd_ledw': '#f4f8ff', 'd_ledo': '#ffa62b', 'd_ledc': '#38d6e8', 'd_ledk': '#ff6fb1'}
PALETTE.update({k: _lin(v) for k, v in DIO13.items()})


def vsign(b, text, x, y, z, w, step, face, ink, proud=1.6, back=False):
    """A blade sign that hangs out over the pavement, one character above another, readable from both sides and the front edge."""
    h = step * len(text) + 0.5
    b.boxz(face, x - 0.16, x + 0.16, y - proud - w, y - proud, z, z + h)
    b.boxz('d_mgold', x - 0.2, x + 0.2, y - proud - w - 0.08, y - proud - w, z - 0.1, z + h + 0.1)
    for s, t in ((-1, -90), (1, 90)):
        for i, ch in enumerate(text):
            with placed(b, x + s * 0.18, y - proud - w / 2, 0, t):
                letters(b, ink, ch, 0, 0, z + h - (i + 1) * step + step * 0.12, step * 0.92, 0, 0.06)
    b.bar('d_nblk', (x, y, z + h - 0.3), (x, y - proud, z + h - 0.3), 0.09)
    b.bar('d_nblk', (x, y, z + 0.4), (x, y - proud, z + 0.4), 0.09)


def fsign(b, text, x, y, z, w, h, face, ink, size=None):   # a flat sign on a front that faces -Y
    b.boxz(face, x - w / 2, x + w / 2, y - 0.28, y, z, z + h)
    size = size or min(h * 0.86, w / max(1, len(text)) * (1.05 if ord(text[0]) > 255 else 1.5))
    letters(b, ink, text, x, y - 0.32, z + (h - size * 0.74) / 2, size, 0, 0.08)


def lanterns(b, p0, p1, n, sag=1.0, m='d_mred', r=0.34):
    p0, p1 = Vector(p0), Vector(p1)
    pts = [p0.lerp(p1, i / 12) - Vector((0, 0, sag * 4 * (i / 12) * (1 - i / 12))) for i in range(13)]
    for a, c in zip(pts, pts[1:]):
        b.bar('d_nblk', a, c, 0.05)
    for i in range(n):
        t = (i + 0.5) / n
        q = p0.lerp(p1, t) - Vector((0, 0, sag * 4 * t * (1 - t)))
        b.sphere(m, (q.x, q.y, q.z - 0.5), r, 8, 6, 1, 1, 0.85)
        b.cyl('d_mgold', (q.x, q.y, q.z - 0.5 - r), (q.x, q.y, q.z - 0.62 - r), 0.14, None, 6)


def pagoda_roof(b, x0, x1, y0, y1, z, h=1.6, out=1.4, m='d_mtile', lift=0.9):
    """A tiled roof whose corners turn up."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    A = [(x0 - out, y0 - out), (x1 + out, y0 - out), (x1 + out, y1 + out), (x0 - out, y1 + out)]
    C = [(x0 + (x1 - x0) * 0.18, y0 + (y1 - y0) * 0.18), (x1 - (x1 - x0) * 0.18, y0 + (y1 - y0) * 0.18), (x1 - (x1 - x0) * 0.18, y1 - (y1 - y0) * 0.18), (x0 + (x1 - x0) * 0.18, y1 - (y1 - y0) * 0.18)]
    for k in range(4):
        a, c, d, e = A[k], A[(k + 1) % 4], C[(k + 1) % 4], C[k]
        N = 6
        prev = None
        for i in range(N + 1):
            t = i / N
            up = lift * (2 * t - 1) ** 4
            lo = (a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, z + up)
            hi = (e[0] + (d[0] - e[0]) * t, e[1] + (d[1] - e[1]) * t, z + h)
            if prev:
                sheet(b, m, [prev[0], lo, hi, prev[1]], 0.09)
                b.bar('d_mgold', prev[0], lo, 0.16)
            prev = (lo, hi)
    b.boxz(m, C[0][0], C[2][0], C[0][1], C[2][1], z + h - 0.1, z + h + 0.15)


def pushcart(b, x, y, goods, turn=0.0, umb=None):
    with placed(b, x, y, 0.02, turn):
        b.boxz('d_wood', -1.1, 1.1, -0.55, 0.55, 0.75, 0.95)
        for dx in (-0.6, 0.6):
            for dy in (-0.62, 0.62):
                b.cyl('d_wagon', (dx, dy - 0.04, 0.45), (dx, dy + 0.04, 0.45), 0.45, None, 10)
        for i in range(4):
            b.ico(goods[i % len(goods)], (-0.82 + i * 0.54, 0, 1.0), 0.36, 1, 1, 1.2, 0.6)
        if umb:
            b.cyl('d_wood', (0, 0.5, 0.9), (0, 0.5, 2.5), 0.05, None, 5)
            b.cyl(umb, (0, 0.2, 2.35), (0, 0.2, 2.95), 1.5, 0.06, 8)


# ---------------- Chinatown ----------------
@model('lion')
def m_lion():   # a lion for the lion dance: a big bobbing head, a cloth back, and four trousered legs under it
    b = B('lion')
    b.sphere('tint', (1.25, 0, 1.75), 0.62, 12, 9, 1, 1.05, 0.95)
    b.sphere('d_mgold', (1.55, 0, 2.28), 0.2, 8, 6)
    for s in (-1, 1):
        b.sphere('d_nwht', (1.68, s * 0.3, 1.98), 0.2, 8, 6)
        b.sphere('d_nblk', (1.84, s * 0.31, 2.0), 0.09, 6, 5)
        b.sphere('tint', (1.05, s * 0.62, 2.15), 0.2, 7, 5, 0.6, 0.5, 1.3)
        b.cyl('d_mgold', (1.62, s * 0.18, 1.62), (1.95, s * 0.2, 1.6), 0.1, 0.05, 6)
    b.boxz('d_nwht', 1.35, 1.92, -0.42, 0.42, 1.28, 1.42)
    b.boxz('d_mred', 1.3, 1.86, -0.38, 0.38, 1.1, 1.24)
    for i in range(9):
        a = math.pi * i / 8
        b.sphere('d_mgold', (1.0, 0.72 * math.cos(a), 1.6 + 0.8 * math.sin(a)), 0.17, 6, 5)
    pr = [(1.0, 1.75), (0.4, 1.95), (-0.4, 1.8), (-1.2, 1.62), (-1.7, 1.45)]
    for (xa, za), (xb, zb) in zip(pr, pr[1:]):
        for s in (-1, 1):
            sheet(b, 'tint', [(xa, 0, za), (xb, 0, zb), (xb, s * 0.52, zb - 0.5), (xa, s * 0.58, za - 0.5)], 0.03)
            sheet(b, 'd_mgold', [(xa, s * 0.58, za - 0.5), (xb, s * 0.52, zb - 0.5), (xb, s * 0.52, zb - 0.72), (xa, s * 0.58, za - 0.72)], 0.03)
    b.cyl('d_nwht', (-1.7, 0, 1.4), (-2.05, 0, 1.75), 0.1, 0.16, 6)
    for x in (0.75, -1.05):
        b.cyl('d_nblk', (x, 0, 0.8), (x, 0, 1.4), 0.24, None, 7)
        for s in (-0.17, 0.17):
            b.cyl('tint', (x, s, 0.12), (x, s, 0.85), 0.13, 0.15, 6)
            b.boxz('d_nblk', x - 0.12, x + 0.2, s - 0.09, s + 0.09, 0, 0.13)
    b.done()


@model('dragonhead')
def m_dragonhead():   # the head of the parade dragon, on its pole
    b = B('dragon')
    b.sphere('tint', (0.3, 0, 2.7), 0.55, 10, 8, 1.3, 1, 0.8)
    b.sphere('tint', (1.0, 0, 2.55), 0.36, 10, 7, 1.2, 1, 0.6)
    b.boxz('d_mred', 0.6, 1.35, -0.26, 0.26, 2.2, 2.32)
    for s in (-1, 1):
        b.sphere('d_nwht', (0.68, s * 0.3, 2.98), 0.16, 7, 5)
        b.sphere('d_nblk', (0.82, s * 0.3, 3.0), 0.08, 6, 5)
        b.bar('d_mgold', (0.1, s * 0.25, 3.0), (-0.6, s * 0.5, 3.75), 0.14)
        b.bar('d_mgold', (1.35, s * 0.18, 2.5), (1.9, s * 0.75, 2.75), 0.06)
        sheet(b, 'd_mgold', [(-0.1, s * 0.5, 2.9), (-0.9, s * 0.95, 3.2), (-0.9, s * 0.9, 2.5), (-0.1, s * 0.5, 2.4)], 0.03)
    b.cyl('d_wood', (0, 0, 0.9), (0, 0, 2.5), 0.05, None, 5)
    person_at(b, 0, 0.1, 0, 'd_mred', 1.0)
    b.done()


@model('dragonseg')
def m_dragonseg():   # one length of the dragon's body, with the person who carries it
    b = B('dragon')
    b.cyl('tint', (-0.95, 0, 2.6), (0.95, 0, 2.6), 0.42, None, 10)
    for x in (-0.6, 0, 0.6):
        b.prism('d_mgold', [(x - 0.28, 2.98), (x + 0.1, 3.4), (x + 0.28, 2.98)], -0.04, 0.04, axes='xzy')
        b.cyl('d_mgold', (x - 0.06, 0, 2.6), (x + 0.06, 0, 2.6), 0.44, None, 10)
    b.cyl('d_wood', (0, 0, 0.9), (0, 0, 2.3), 0.05, None, 5)
    person_at(b, 0, 0.1, 0, 'd_mred', 1.0)
    b.done()


@model('dio_chinatown')
def m_dio_chinatown():
    """Doyers Street: in from Chatham Square on the right, a sharp bend in the middle, then back to Pell Street. The near side is taken away.
    The Chinese Theatre (1893-1911) is cut open. The On Leong building, really at Mott and Canal, stands at the left end."""
    r = _random.Random(1893)
    X0, X1, Y0, Y1, BOT = -76.0, 72.0, -24.0, 50.0, -6.0
    b = B('base')
    slab(b, X0, X1, Y0, Y1, BOT, 'd_mstone', 'd_soil', 'd_soil')
    b.boxz('d_mblock', -13, X1, -18, -8.4, -0.3, 0.02)       # the street in from the Bowery
    b.boxz('d_mblock', -13, -3.4, -8.4, Y1, -0.3, 0.02)      # and back to Pell
    b.boxz('d_mblock', X0, -13, -21, -15.6, -0.3, 0.02)
    for (x0, x1, y0, y1) in ((-1, X1, -8.4, -6), (X0, -15.4, -15.6, -12), (-15.4, -13, -15.6, Y1), (-3.4, -1, -8.4, Y1), (-13, X1, -20.4, -18)):
        b.boxz('d_nwalk', x0, x1, y0, y1, -0.3, 0.16)
    b.done()

    w = B('row')                                             # the inside of the bend
    walkup(w, -1, 15, -6, 22, 4, 'd_nbrk1', r, shops=3, signs=('TEAS', 'GIFTS', 'HERBS'))
    fsign(w, '茶莊', 4, -6.02, 9.0, 4.6, 2.3, 'd_mred', 'd_mgold')
    w.boxz('d_mcream', 15.1, 28.9, -6, 14, 0, 8.6)           # the tea parlor: two low floors, red and yellow
    w.boxz('d_nroof', 15.4, 28.6, -5.6, 13.6, 8.6, 8.7)
    w.boxz('d_mred', 15, 29, -6.5, -5.6, 8.2, 9.0)
    for i in range(5):
        w.boxz('d_win', 16.2 + i * 2.5, 17.7 + i * 2.5, -6.08, -5.95, 5.6, 7.4)
    w.boxz('d_shop', 15.8, 21.4, -6.1, -5.94, 0.6, 3.1)
    w.boxz('d_nblk', 21.7, 22.9, -6.14, -5.94, 0.1, 2.9)
    w.boxz('d_shop', 23.2, 28.4, -6.1, -5.94, 0.6, 3.1)
    fsign(w, 'NOM WAH TEA PARLOR', 21.2, -6.05, 3.4, 11.8, 1.6, 'd_mgold', 'd_mred2')
    vsign(w, '南華茶室', 28.2, -6, 4.8, 1.5, 1.5, 'd_mred', 'd_mgold', 0.7)
    walkup(w, 29.1, 44, -6, 20, 4, 'd_nbrk3', r, shops=3, signs=('BARBER', 'BARBER', 'NOODLES'))
    fsign(w, '理髮', 33, -6.02, 9.0, 4.2, 2.1, 'd_nblu', 'd_nwht')
    for x in (30.0, 34.8):                                   # barber poles: Doyers is full of barbers
        for i in range(5):
            w.cyl(('d_nred', 'd_nwht', 'd_nblu')[i % 3], (x, -6.5, 1.0 + i * 0.4), (x, -6.5, 1.4 + i * 0.4), 0.17, None, 8)
    walkup(w, 44.1, 58, -6, 22, 3, 'd_mstucco', r, shops=2, signs=('POST OFFICE', 'LAUNDRY'))
    walkup(w, 58.1, 71.5, -6, 22, 5, 'd_nbrk2', r, shops=2, signs=('CHOP SUEY', 'IMPORTS'))
    vsign(w, '餐館', 58.6, -6, 6.4, 2.2, 2.3, 'd_mjade2', 'd_mgold', 1.0)
    vsign(w, '麵', 43.6, -6, 6.0, 2.0, 2.1, 'd_mred', 'd_nwht', 1.0)
    for i in range(3):                                       # the side wall round the bend
        for f in range(4):
            w.boxz('d_win', -1.1, -0.95, -2 + i * 6, -0.8 + i * 6, 5.6 + f * 3.1, 7.2 + f * 3.1)
    fsign(w, '福', 11.4, -6.02, 9.0, 2.3, 2.3, 'd_mgold', 'd_mred2')
    w.done()

    p = B('pell')                                            # Pell Street and the roofs behind
    x = X0 + 1
    k = 0
    while x < X1 - 8:
        wd = r.choice((9, 10, 12))
        if x < -1 and x + wd > -15.4:
            x = -0.8
            continue
        wd = min(wd, X1 - 0.5 - x)
        walkup(p, x, x + wd - 0.1, 32 + (k % 2) * 0.4, 16, r.choice((4, 5, 5, 6)), ('d_nbrk1', 'd_nbrk4', 'd_nbrk3', 'd_nbrk2')[k % 4], r, shops=0)
        x += wd
        k += 1
    vsign(p, '中國', -15.2, 34, 7, 2.2, 2.3, 'd_mred', 'd_mgold', 1.2)
    vsign(p, '酒樓', -0.9, 34, 6, 2.2, 2.3, 'd_mjade', 'd_nwht', 1.2)
    p.done()

    t = B('th_theatre')                                      # the Chinese Theatre with its front wall off
    a0, a1, F, HT = -48.0, -15.6, -12.0, 12.4
    t.boxz('d_nbrk3', a0, a1, 14, 15, 0, HT)
    t.boxz('d_nbrk3', a0, a0 + 0.6, F, 15, 0, HT)
    t.boxz('d_nbrk3', a1 - 0.6, a1, F, 15, 0, HT)
    t.boxz('d_nroof', a0 - 0.2, a1 + 0.2, 3, 15.2, HT, HT + 0.5)
    t.boxz('d_nfloor', a0 + 0.6, a1 - 0.6, F, 14, 0, 0.3)
    t.boxz('d_mvel', a0 + 0.6, a1 - 0.6, 13.6, 14, 0.3, HT)
    t.boxz('d_wood', a0 + 5, a1 - 5, 5.4, 13.6, 0.3, 1.7)    # the stage
    t.boxz('d_mgold', a0 + 5, a1 - 5, 5.3, 5.42, 1.45, 1.75)
    for i in range(6):                                       # embroidered hangings
        t.boxz(('d_mred', 'd_mjade', 'd_mgold')[i % 3], a0 + 6 + i * 3.6, a0 + 9 + i * 3.6, 13.3, 13.6, 2.2, 8.4)
        t.sphere('d_mgold', (a0 + 7.5 + i * 3.6, 13.25, 5.4), 0.8, 10, 7, 1, 0.12, 1)
    for x in (a0 + 5.4, a1 - 5.4):
        t.cyl('d_mred', (x, 5.8, 1.7), (x, 5.8, 9.6), 0.3, None, 8)
    pagoda_roof(t, a0 + 5, a1 - 5, 5.6, 8.4, 9.6, 1.2, 0.8, 'd_mjade2', 0.7)
    for i, (dx, dy, m) in enumerate(((9, 8, 'd_mred'), (12.4, 7, 'd_mgold'), (16, 8.6, 'd_nblu'), (19.4, 7, 'd_mjade'), (22.6, 8.4, 'd_npur'))):
        t.cyl(m, (a0 + dx, dy, 1.7), (a0 + dx, dy, 3.1), 0.62, 0.24, 8)   # opera costumes: wide robes, flags on the back
        t.sphere('d_nwht', (a0 + dx, dy, 3.35), 0.22, 7, 6)
        t.boxz('d_nblk', a0 + dx - 0.2, a0 + dx + 0.2, dy - 0.16, dy + 0.2, 3.5, 3.72)
        for s in (-1, 1):
            t.bar(m, (a0 + dx, dy, 2.8), (a0 + dx + s * 0.95, dy - 0.3, 3.0 + 0.3 * (i % 2)), 0.18)
            if i % 2 == 0:
                t.boxz('d_mgold', a0 + dx + s * 0.35 - 0.12, a0 + dx + s * 0.35 + 0.12, dy + 0.2, dy + 0.26, 3.4, 4.3)
    for j in range(4):                                       # the audience: almost all men
        t.boxz('d_wood', a0 + 3, a1 - 3, -9.4 + j * 3.4, -8.9 + j * 3.4, 0.3, 0.75)
        for i in range(15):
            if r.random() < 0.88:
                person_at(t, a0 + 4 + i * 1.75, -9.1 + j * 3.4, 0.45, ('d_nblk', 'd_nblu', 'd_nslat')[r.randrange(3)], 0.8, 'd_nskin1')
    for i in range(5):
        t.sphere('d_bulb', (a0 + 5 + i * 5.6, 1.5, 9.6), 0.4, 8, 6)
        t.cyl('d_nblk', (a0 + 5 + i * 5.6, 1.5, 9.9), (a0 + 5 + i * 5.6, 1.5, HT), 0.04, None, 4)
    fsign(t, 'CHINESE THEATRE', (a0 + a1) / 2, F, HT - 1.9, 26, 1.9, 'd_mred2', 'd_mgold')
    t.boxz('d_mred2', a0, a1, F - 0.2, F + 0.4, HT - 0.1, HT + 0.5)
    t.done()

    z_ = B('x1_later')                                       # what came after
    walkup(z_, -48, -32, -12, 26, 4, 'd_nbrk3', r, shops=3, signs=('MISSION', 'BOOKS', 'SHOES'))
    walkup(z_, -31.9, -15.6, -12, 26, 5, 'd_nbrk1', r, shops=3, signs=('COFFEE', 'TAILOR', 'RESTAURANT'))
    fsign(z_, '飯店', -20, -12.02, 9.0, 4.4, 2.2, 'd_mred', 'd_mgold')
    vsign(z_, '燒臘', -32, -12, 6.2, 2.1, 2.2, 'd_mgold', 'd_mred2', 0.8)
    z_.done()

    o = B('o0_corner')
    walkup(o, X0 + 0.4, -48.1, -12, 26, 5, 'd_nbrk2', r, shops=4, signs=('GROCER', 'CIGARS', 'SILK', 'TEA'))
    o.done()
    g = B('ol_onleong')                                      # 1950: a modern building in Chinese dress
    o0, o1, H = X0 + 0.4, -48.1, 22.0
    g.boxz('d_mcream', o0, o1, -12, 12, 0, H)
    store_row(g, o0 + 0.3, o1 - 0.3, -12, 0.16, 4.2, 4, r, ('BANK', 'JEWELRY', 'GINSENG', 'GIFTS'), 0)
    for f in range(4):
        z = 5.4 + f * 4.1
        g.boxz('d_mred', o0 + 1.6, o1 - 1.6, -13.3, -12, z - 0.35, z)
        g.boxz('d_mjade', o0 + 1.6, o1 - 1.6, -13.35, -13.25, z, z + 1.0)
        for i in range(9):
            x = o0 + 2 + i * (o1 - o0 - 4) / 8
            g.cyl('d_mred', (x, -13.2, z), (x, -13.2, z + 3.7), 0.16, None, 7)
        for i in range(8):
            x = o0 + 2 + (i + 0.5) * (o1 - o0 - 4) / 8
            g.boxz('d_win', x - 1.0, x + 1.0, -12.08, -11.95, z + 0.2, z + 3.0)
        g.boxz('d_mgold', o0 + 1.6, o1 - 1.6, -13.4, -13.1, z + 3.45, z + 3.75)
    pagoda_roof(g, o0 + 0.6, o1 - 0.6, -12.6, 11.6, H, 1.5, 1.2)
    pagoda_roof(g, o0 + 9, o1 - 9, -8, 6, H + 4.6, 2.0, 1.4)
    g.boxz('d_mcream', o0 + 9.6, o1 - 9.6, -7.4, 5.4, H + 1.4, H + 4.8)
    g.boxz('d_win', o0 + 11, o1 - 11, -7.5, -7.3, H + 2.2, H + 4.2)
    fsign(g, '安良工商會', (o0 + o1) / 2, -13.3, H - 1.4, 12, 1.9, 'd_mred', 'd_mgold')
    g.done()

    d = B('dress')                                           # lanterns and banners across the street
    for x in (4, 20, 36, 52, 66):
        lanterns(d, (x, -6.4, 8.8), (x - 1.5, -19.5, 7.6), 6, 0.9)
    for y in (4, 16, 27):
        lanterns(d, (-1.2, y, 9.6), (-15.2, y, 9.6), 6, 0.9)
    for i in range(5):
        lamp(d, -1 + i * 17, -19.4, 5.0, 'd_mred2')
    d.done()
    q = B('pb_booths')                                       # telephone booths with pagoda roofs
    for x, y in ((14.5, -7.4), (57.6, -7.4), (-30, -14.4)):
        q.boxz('d_mred', x - 0.55, x + 0.55, y - 0.45, y + 0.45, 0.16, 0.4)
        for sx in (-0.5, 0.5):
            for sy in (-0.4, 0.4):
                q.boxz('d_mred', x + sx - 0.06, x + sx + 0.06, y + sy - 0.06, y + sy + 0.06, 0.4, 2.5)
        q.boxz('d_nglass', x - 0.5, x + 0.5, y + 0.36, y + 0.42, 0.5, 2.4)
        q.boxz('d_nmetal', x - 0.2, x + 0.2, y + 0.1, y + 0.34, 1.2, 1.9)
        pagoda_roof(q, x - 0.6, x + 0.6, y - 0.5, y + 0.5, 2.5, 0.55, 0.35, 'd_mjade', 0.35)
    q.done()
    m = B('mu_mural')                                        # "Rice Terraces", painted on the street in 2021
    for i in range(40):
        x = -2.6 + i * 1.8
        for j in range(4):
            y = -17.6 + j * 2.3
            q = 0.7 * math.sin(i * 0.5 + j)
            c = ('d_mrice1', 'd_mrice2', 'd_mrice3', 'd_mrice4')[(j + int((i + j * 3) / 5)) % 4]
            q2 = 0.7 * math.sin((i + 1) * 0.5 + j)
            m.prism(c, [(x, max(-17.9, y + q)), (x + 1.8, max(-17.9, y + q2)), (x + 1.8, min(-8.5, y + 2.2 + q2)), (x, min(-8.5, y + 2.2 + q))], 0.021, 0.05)
    m.done()


# ---------------- Little Italy ----------------
@model('gennaro')
def m_gennaro():   # San Gennaro carried through the street: the saint under a canopy, on the shoulders of eight men, with money pinned to his ribbons
    b = B('saint')
    b.boxz('d_wood', -2.4, 2.4, -0.75, 0.75, 1.42, 1.55)
    b.boxz('d_mvel', -0.9, 0.9, -0.7, 0.7, 1.55, 2.0)
    for sx in (-0.85, 0.85):
        for sy in (-0.65, 0.65):
            b.cyl('d_mgold', (sx, sy, 2.0), (sx, sy, 4.2), 0.05, None, 5)
    b.boxz('d_mgold', -1.0, 1.0, -0.8, 0.8, 4.2, 4.35)
    b.cyl('d_mred', (0, 0, 4.35), (0, 0, 4.9), 0.9, 0.12, 8)
    b.cyl('d_mred', (0, 0, 2.0), (0, 0, 3.2), 0.42, 0.24, 9)
    b.sphere('d_nskin1', (0, 0, 3.42), 0.18, 8, 6)
    b.prism('d_mgold', [(-0.2, 3.52), (0, 4.02), (0.2, 3.52)], -0.12, 0.12, axes='yzx')
    for s in (-1, 1):
        sheet(b, 'd_nwht', [(0.45, s * 0.3, 3.0), (0.5, s * 0.45, 3.0), (0.62, s * 0.7, 1.7), (0.5, s * 0.5, 1.7)], 0.02)
        for i in range(4):
            b.boxz('d_mbasil', 0.52, 0.6, s * (0.36 + i * 0.08) - 0.08, s * (0.36 + i * 0.08) + 0.08, 2.7 - i * 0.28, 2.82 - i * 0.28)
        for x in (-2.1, -1.4, 1.4, 2.1):
            person_at(b, x, s * 0.7, 0, ('d_nwht', 'd_nblk')[int(x > 0)], 1.0, 'd_nskin1')
    b.done()


@model('dio_mulberry')
def m_dio_mulberry():
    """Mulberry Street in Little Italy, looking at the block with the side door of the Church of the Most Precious Blood."""
    r = _random.Random(1926)
    X0, X1, Y0, Y1, BOT = -80.0, 80.0, -17.0, 34.0, -5.0
    b = B('base')
    slab(b, X0, X1, Y0, Y1, BOT, 'd_mstone', 'd_soil', 'd_soil')
    b.boxz('d_mblock', X0, X1, -12, 2.4, -0.3, 0.02)
    b.boxz('d_nwalk', X0, X1, 2.4, 6.2, -0.3, 0.16)
    b.boxz('d_nwalk', X0, X1, Y0, -12, -0.3, 0.16)
    b.done()
    F = 6.0
    BL = [(-79, -64, 5, 'd_nbrk1', ('PASTICCERIA', 'GROCERIA')), (-64, -50, 5, 'd_nbrk4', ('CAFFE', 'BARBIERE')), (-50, -35, 6, 'd_nbrk3', ('BANCA', 'SALUMERIA')), (-35, -21, 5, 'd_nbrk2', ('RISTORANTE', 'VINO')),
          (-21, -7, 6, 'd_nbrk1', ('LATTICINI', 'PANE')), (11, 25, 5, 'd_nbrk3', ('TRATTORIA', 'OLIO')), (25, 39, 6, 'd_nbrk4', ('CAFFE', 'MUSICA')), (39, 53, 5, 'd_nbrk1', ('PIZZERIA', 'GELATI')), (53, 66, 5, 'd_nbrk2', ('FRUTTA', 'SCARPE')), (66, 79, 6, 'd_nbrk3', ('RISTORANTE', 'PASTA'))]
    CH = {0: ('SEAFOOD', 'BAKERY', '海鮮'), 1: ('JEWELRY', 'HERBS', '珠寶'), 7: ('NOODLES', 'PHONES', '粉麵'), 8: ('BUBBLE TEA', 'NAILS', '奶茶'), 9: ('DUMPLINGS', 'GIFTS', '餃子')}
    w, si, sc = B('row'), B('it_signs'), B('cs_signs')
    IT = (('d_mbasil', 'd_nwht'), ('d_nwht', 'd_mred'), ('d_mred', 'd_nwht'), ('d_mgold', 'd_nblk'))
    for i, (x0, x1, fl, m, sg) in enumerate(BL):
        walkup(w, x0 + 0.05, x1 - 0.05, F, 20, fl, m, r, shops=2, signs=() if i in CH else sg, trim='d_mcream')
        if i in CH:
            mid = (x0 + x1) / 2
            for j in range(2):
                a = x0 + 0.4 + j * (x1 - x0) / 2
                f, ink = IT[(i + j) % 4]
                fsign(si, sg[j], a + (x1 - x0) / 4 - 0.4, F - 0.34, 3.35, (x1 - x0) / 2 - 0.5, 1.15, f, ink)
                f, ink = (('d_mgold', 'd_mred2'), ('d_mred', 'd_mgold'), ('d_mjade2', 'd_nwht'))[(i + j) % 3]
                fsign(sc, CH[i][j], a + (x1 - x0) / 4 - 0.4, F - 0.34, 3.35, (x1 - x0) / 2 - 0.5, 1.15, f, ink)
            vsign(sc, CH[i][2], x0 + 0.8, F, 5.8, 1.9, 2.0, 'd_mred', 'd_mgold', 0.8)
        for f in range(1, fl):                               # laundry on some of the fire escapes, flower pots on others
            if r.random() < 0.6:
                cx = (x0 + x1) / 2
                for k in range(4):
                    w.boxz(('d_cloth1', 'd_cloth2', 'd_cloth3', 'd_cloth4')[r.randrange(4)], cx - 1.8 + k * 0.95, cx - 1.1 + k * 0.95, F - 1.12, F - 1.06, 4.76 + f * 3.1 + 0.1, 4.76 + f * 3.1 + 1.2)
            else:
                for k in range(3):
                    w.boxz('d_mterra', (x0 + x1) / 2 - 1.4 + k * 1.2, (x0 + x1) / 2 - 1.0 + k * 1.2, F - 1.0, F - 0.6, 5.0 + f * 3.1, 5.3 + f * 3.1)
                    w.sphere('d_mbasil', ((x0 + x1) / 2 - 1.2 + k * 1.2, F - 0.8, 5.5 + f * 3.1), 0.28, 6, 5)
    w.done()
    si.done()
    sc.done()
    c = B('church')                                          # the Mulberry Street door of the church, with its little courtyard
    c0, c1 = -7.0, 11.0
    c.boxz('d_mstucco', c0 + 0.1, c1 - 0.1, F + 7, F + 26, 0, 15)
    c.prism('d_mstucco', [(c0 + 0.1, 15), (2, 20.5), (c1 - 0.1, 15)], F + 7, F + 26, axes='xzy')
    for s in (-1, 1):
        sheet(c, 'd_mterra', [(2, F + 6.4, 20.8), (2 + s * 9.6, F + 6.4, 14.6), (2 + s * 9.6, F + 26, 14.6), (2, F + 26, 20.8)], 0.15)
    for x in (c0 + 1.6, c0 + 5.6, c1 - 5.6, c1 - 1.6):
        c.boxz('d_mcream', x - 0.5, x + 0.5, F + 6.6, F + 7, 0.3, 13.8)
    c.boxz('d_mcream', c0, c1, F + 6.4, F + 7, 13.8, 14.8)
    c.cyl('d_ndome' if 'd_ndome' in PALETTE else 'd_nblu', (2, F + 6.9, 11.2), (2, F + 6.7, 11.2), 1.7, None, 20)
    c.cyl('d_mcream', (2, F + 7.0, 11.2), (2, F + 6.85, 11.2), 2.1, None, 20)
    c.boxz('d_mvel2', 0.2, 3.8, F + 6.8, F + 7, 0.4, 5.6)
    c.cyl('d_mvel2', (2, F + 6.8, 5.6), (2, F + 7, 5.6), 1.8, None, 16)
    c.boxz('d_mgold', 1.85, 2.15, F + 7.4, F + 7.7, 20.6, 23.4)
    c.boxz('d_mgold', 1.1, 2.9, F + 7.4, F + 7.7, 22.2, 22.5)
    for k in range(4):
        c.boxz('d_mstone', c0 + 3, c1 - 3, F + 3.6 + k * 0.8, F + 7, 0.16 + k * 0.16, 0.32 + k * 0.16)
    for x in (c0 + 0.4, c1 - 0.4):
        c.boxz('d_mcream', x - 0.4, x + 0.4, F - 0.4, F + 0.4, 0.1, 3.4)
        c.sphere('d_mcream', (x, F, 3.7), 0.4, 8, 6)
    for i in range(24):
        x = c0 + 1.2 + i * 0.68
        if abs(x - 2) > 1.8:
            c.cyl('d_nblk', (x, F, 0.16), (x, F, 2.4), 0.05, 0.03, 4)
    c.boxz('d_nblk', c0 + 0.8, 0.3, F - 0.05, F + 0.05, 1.9, 2.0)
    c.boxz('d_nblk', 3.7, c1 - 0.8, F - 0.05, F + 0.05, 1.9, 2.0)
    c.done()
    p = B('pc_carts')                                        # pushcarts, nose to tail
    G = (('d_good1', 'd_good1'), ('d_good2', 'd_nyel'), ('d_good3', 'd_mred'), ('d_good4', 'd_mcream'), ('d_mbasil', 'd_good3'), ('d_nchee', 'd_nbread'))
    for i in range(24):
        x = -76 + i * 6.5 + r.uniform(-0.5, 0.5)
        pushcart(p, x, 0.9, G[i % 6], r.uniform(-6, 6), ('d_umb', 'd_aw1', None, 'd_aw2')[i % 4])
        person_at(p, x + 1.7, 1.6, 0.02, ('d_nblk', 'd_nbrk3', 'd_nblu')[i % 3], 0.95, 'd_nskin1')
        if i % 3:
            pushcart(p, x + 2, -10.4, G[(i + 2) % 6], r.uniform(-6, 6), (None, 'd_umb', 'd_aw4')[i % 3])
            person_at(p, x + 0.2, -11.0, 0.02, ('d_nwht', 'd_mvel', 'd_nslat')[i % 3], 0.95, 'd_nskin1')
    p.done()
    a = B('f_arches')                                        # the feast: arches of electric light over the whole street
    for i in range(11):
        x = -75 + i * 15
        for y in (-12.6, 3.0):
            a.boxz('d_nwht', x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0, 7.4)
        P = [(x, -4.8 + 7.8 * math.cos(math.pi * k / 20), 7.2 + 3.6 * math.sin(math.pi * k / 20)) for k in range(21)]
        for q0, q1 in zip(P, P[1:]):
            a.bar('d_nwht', q0, q1, 0.16)
        for k, (px, py, pz) in enumerate(P):
            a.box(('d_mlr', 'd_mlw', 'd_mlg')[k % 3], px, py, pz + 0.3, 0.42, 0.42, 0.42)
        for k in range(9):
            a.box(('d_mlg', 'd_mlw', 'd_mlr')[k % 3], x, -11.2 + k * 1.6, 7.3, 0.36, 0.36, 0.36)
        a.bar('d_nwht', (x, -12.6, 7.1), (x, 3.0, 7.1), 0.12)
        for k in range(8):                                   # a star in the middle
            an = math.pi * k / 4
            a.bar(('d_bulba', 'd_bulbb')[k % 2], (x, -4.8, 8.9), (x, -4.8 + 1.1 * math.cos(an), 8.9 + 1.1 * math.sin(an)), 0.16)
    for i in range(12):                                      # food stands
        x = -70 + i * 12.6
        if -8 < x < 12:
            continue
        a.boxz(('d_mred', 'd_mbasil', 'd_nwht')[i % 3], x - 2, x + 2, 0.6, 2.2, 0.1, 1.1)
        for sx in (-1.9, 1.9):
            a.boxz('d_nwht', x + sx - 0.06, x + sx + 0.06, 0.6, 0.72, 1.1, 2.7)
        for k in range(4):
            sheet(a, ('d_mred', 'd_nwht')[k % 2], [(x - 2.2 + k * 1.1, 0.1, 2.6), (x - 1.1 + k * 1.1, 0.1, 2.6), (x - 1.1 + k * 1.1, 2.4, 3.2), (x - 2.2 + k * 1.1, 2.4, 3.2)], 0.03)
        for k in range(5):
            a.cyl(('d_nham', 'd_nbread')[i % 2], (x - 1.4 + k * 0.6, 0.8, 1.2), (x - 1.2 + k * 0.6, 1.6, 1.2), 0.13, None, 6)
        person_at(a, x + 0.6, 2.0, 0.16, 'd_nwht', 1.0, 'd_nskin1')
    a.done()
    t = B('ca_tables')                                       # tables on the pavement, and red-white-green on everything
    for i, (x0, x1, fl, m, sg) in enumerate(BL):
        if i in CH:
            continue
        for k in range(4):
            x = x0 + 2 + k * 3.2
            t.cyl('d_nwht', (x, 4.4, 0.85), (x, 4.4, 0.92), 0.5, None, 10)
            t.cyl('d_nblk', (x, 4.4, 0.16), (x, 4.4, 0.85), 0.05, None, 5)
            for s in (-0.8, 0.8):
                t.boxz('d_mbasil', x + s - 0.2, x + s + 0.2, 4.2, 4.6, 0.16, 0.6)
                if r.random() < 0.6:
                    person_at(t, x + s, 4.4, 0.2, ('d_nred', 'd_nblu', 'd_nora', 'd_npur')[r.randrange(4)], 0.85)
        for k in range(5):
            sheet(t, ('d_mbasil', 'd_nwht', 'd_mred')[k % 3], [(x0 + 0.6 + k * 2.6, F - 0.4, 4.2), (x0 + 3.2 + k * 2.6, F - 0.4, 4.2), (x0 + 3.2 + k * 2.6, F - 2.6, 3.2), (x0 + 0.6 + k * 2.6, F - 2.6, 3.2)], 0.03)
    t.done()
    l = B('lamps')
    for i in range(7):
        lamp(l, -72 + i * 24, 3.0, 5.4)
    l.done()


# ---------------- Hell's Kitchen ----------------
@model('dio_hells')
def m_dio_hells():
    """Hell's Kitchen between its two railroads: freight trains in the street on Eleventh Avenue (left), the el over Ninth Avenue (right).
    X runs east along the north side of a cross street; two very long blocks are squeezed into one."""
    r = _random.Random(1881)
    X0, X1, Y0, Y1, BOT = -104.0, 104.0, -26.0, 58.0, -6.5
    b = B('base')
    slab(b, X0, X1, Y0, Y1, BOT, 'd_mstone', 'd_soil', 'd_schist')
    b.boxz('d_mblock', X0, X1, -20, -4, -0.3, 0.02)          # the cross street
    b.boxz('d_mblock', -98, -68, Y0, Y1, -0.3, 0.03)         # Eleventh Avenue
    b.boxz('d_mblock', 64, 98, Y0, Y1, -0.3, 0.03)           # Ninth Avenue
    b.boxz('d_nwalk', -68, 64, -4, -0.4, -0.3, 0.16)
    b.boxz('d_nwalk', -68, 64, Y0, -20, -0.3, 0.16)
    for x0, x1 in ((X0, -98), (-68, -64.5), (60.5, 64), (98, X1)):
        b.boxz('d_nwalk', x0, x1, -4, Y1, -0.3, 0.16)
    b.done()
    t = B('st_tracks')                                       # the New York Central, right in the street
    for c in (-86.0, -80.6):
        for d in (-0.72, 0.72):
            t.boxz('d_rail', c + d - 0.08, c + d + 0.08, Y0, Y1, 0.03, 0.14)
        t.boxz('d_mplaz2', c - 1.4, c + 1.4, Y0, Y1, 0.03, 0.06)
    t.done()
    e = B('el_ninth')                                        # the Ninth Avenue el
    with placed(e, 81, 16, 0, 90):
        nyc_el(e, -42, 42, 9.0, 3, 14.0, 6.6)
    e.done()
    m = B('pm_market')                                       # Paddy's Market under it, by torchlight on Saturday nights
    G = (('d_good1', 'd_good1'), ('d_good2', 'd_nyel'), ('d_good3', 'd_mred'), ('d_good4', 'd_mcream'), ('d_mslat', 'd_nice'), ('d_nham', 'd_nbread'))
    for i in range(12):
        y = -2 + i * 5.0
        for s, x in ((1, 70.4), (-1, 91.6)):
            pushcart(m, x + r.uniform(-0.3, 0.3), y, G[(i + (s > 0) * 2) % 6], 90 + r.uniform(-8, 8), ('d_umb', None, 'd_aw2', 'd_aw1')[i % 4])
            person_at(m, x - s * 1.3, y + 0.8, 0.03, ('d_nblk', 'd_nbrk3', 'd_nslat')[i % 3], 0.95, 'd_nskin1')
            if i % 2 == 0:
                m.cyl('d_wood', (x + s * 0.5, y + 1.1, 0.9), (x + s * 0.5, y + 1.1, 2.3), 0.05, None, 4)
                m.sphere('flame', (x + s * 0.5, y + 1.1, 2.5), 0.24, 7, 5, 1, 1, 1.5)
    m.done()
    F = -0.4
    w = B('row')
    walkup(w, -64, -50, F, 24, 5, 'd_msoot', r, shops=2, signs=('SALOON', 'COAL AND ICE'))
    walkup(w, -21.8, -8, F, 22, 5, 'd_nbrk3', r, shops=2, signs=('BUTCHER', 'SHOES'))
    walkup(w, -7.9, 6, F, 22, 5, 'd_msoot2', r, shops=2, signs=('BAKERY', 'LAUNDRY'))
    walkup(w, 46, 60, F, 24, 5, 'd_nbrk1', r, shops=3, signs=('SPICES', 'CHEESE', 'FISH'))
    for i in range(4):                                       # a second row behind, across the yards
        walkup(w, -62 + i * 13, -49.2 + i * 13, 40, 16, 5, ('d_msoot2', 'd_nbrk1', 'd_msoot', 'd_nbrk3')[i], r)
    for i in range(9):                                       # washing lines over the yards
        y = 24 + (i % 3) * 4.6
        x0 = -48 + (i // 3) * 18
        w.bar('d_nblk', (x0, y, 6 + i % 4 * 2.4), (x0 + 15, y, 6 + i % 4 * 2.4), 0.05)
        for k in range(8):
            w.boxz(('d_cloth1', 'd_cloth2', 'd_cloth3', 'd_cloth4', 'd_cloth5')[(i + k) % 5], x0 + 1 + k * 1.7, x0 + 2.1 + k * 1.7, y - 0.03, y + 0.03, 4.7 + i % 4 * 2.4, 6 + i % 4 * 2.4)
    for x in range(-60, 62, 20):
        lamp(w, x, -3.0, 5.2)
    w.done()
    f = B('fa_works')                                        # a factory and its smokestack
    f.boxz('d_nbrk1', -49.8, -22, F, 26, 0, 16.5)
    for k in range(4):
        for i in range(8):
            f.boxz('d_win', -48.6 + i * 3.4, -46.4 + i * 3.4, F - 0.08, F + 0.05, 1.4 + k * 3.9, 4.0 + k * 3.9)
    f.boxz('d_mstone', -50, -21.8, F - 0.3, F + 0.4, 16.2, 17.2)
    fsign(f, 'PIANO WORKS', -36, F - 0.05, 4.05, 22, 1.2, 'd_nwht', 'd_nblk', 1.3)
    f.cyl('d_msoot', (-28, 20, 0), (-28, 20, 38), 2.0, 1.4, 14)
    f.cyl('d_msoot2', (-28, 20, 37), (-28, 20, 38.4), 1.7, 1.7, 14)
    for s in (-1, 1):
        f.boxz('d_wood', -44 + s * 1.4 - 0.1, -44 + s * 1.4 + 0.1, 11, 14, 17, 19.6)
    f.cyl('d_wood', (-44, 12.5, 19.4), (-44, 12.5, 23.4), 2.2, 2.0, 12)
    f.cyl('d_nroof', (-44, 12.5, 23.4), (-44, 12.5, 24.8), 2.3, 0.1, 12)
    f.done()
    a = B('ta_homes')                                        # the houses that came down for the tunnel, and a lot where children play
    walkup(a, 21, 33, F, 22, 5, 'd_nbrk2', r, shops=2, signs=('GROCER', 'BARBER'))
    walkup(a, 33.1, 45.9, F, 22, 5, 'd_msoot', r, shops=2, signs=('SALOON', 'DRUGS'))
    a.boxz('d_mrust', 6.2, 20.8, 1, 22, 0, 0.1)
    for i in range(14):
        a.boxz('d_wood', 6.4 + i * 1.04, 7.3 + i * 1.04, F, F + 0.1, 0.16, 2.2 if i not in (5, 6) else 0.8)
    for x, y, c in ((9, 6, 'd_nwht'), (12, 9, 'd_nred'), (15, 5, 'd_nblu'), (17.4, 11, 'd_nwht'), (11, 14, 'd_ngrn')):
        person_at(a, x, y, 0.1, c, 0.7, 'd_nskin1')
    a.sphere('d_nwht', (13.6, 7.4, 1.6), 0.16, 6, 5)
    a.done()
    l = B('lt_tunnel')                                       # the Lincoln Tunnel, 1937
    l.boxz('d_mstone', 6.3, 45.8, 14, 24, 0, 9.4)
    l.boxz('d_mcream', 6.1, 46, 13.6, 14.4, 8.4, 10.2)
    fsign(l, 'LINCOLN TUNNEL', 26, 13.6, 8.0, 24, 1.7, 'd_mcream', 'd_nblk')
    for x in (15.6, 36.4):
        l.boxz('d_bdark', x - 5, x + 5, 13.9, 14.02, 0.06, 5.0)
        l.cyl('d_bdark', (x, 13.9, 5.0), (x, 14.02, 5.0), 5.0, None, 20)
        l.boxz('d_bulb', x - 3, x + 3, 13.7, 13.95, 5.6, 5.9)
        l.boxz('d_nasp', x - 5.4, x + 5.4, -4, 14, 0.0, 0.18)
    l.boxz('d_mstone', 24.6, 27.4, F, 14, 0, 1.1)
    for x in (6.6, 45.4):
        l.boxz('d_mstone', x - 0.4, x + 0.4, F, 14, 0, 3.0)
    l.done()
    g = B('gt_towers')                                       # glass where the factory was
    g.boxz('d_mglass', -49.6, -22.2, F + 1, 24, 0, 12)
    g.boxz('d_mglass', -46, -27, F + 3, 21, 12, 92)
    for k in range(27):
        g.boxz('d_nwht', -46.1, -26.9, F + 2.9, 21.1, 12.2 + k * 3, 12.55 + k * 3)
    for i in range(7):
        g.boxz('d_mslat', -46 + i * 3.16 - 0.08, -46 + i * 3.16 + 0.08, F + 2.85, F + 3, 12, 92)
    store_row(g, -49.4, -22.4, F + 1, 0.16, 4.6, 4, r, ('GYM', 'RAMEN', 'TAPAS', 'THAI'), 0.3)
    g.done()
    s = B('rs_food')                                         # Ninth Avenue now: every kitchen in the world
    for i, (nm, c) in enumerate((('CUBAN', 'd_nora'), ('PIZZA', 'd_nred'), ('GREEK', 'd_nblu'))):
        esign(s, nm, 48.6 + i * 4.6, F - 1.6, 5.0, 4.2, 1.6, c)
    s.done()


# ---------------- Times Square and the Palace ----------------
@model('dio_palace')
def m_dio_palace():
    """Times Square looking north at 46th to 47th Street: Broadway on the left, Seventh Avenue on the right, Father Duffy's triangle between them, and the
    Palace Theatre cut open on the right. The two subways run underneath, toward you. pal_ parts are lifted 9 m in the app in 2022."""
    r = _random.Random(1913)
    X0, X1, Y0, Y1, BOT = -80.0, 84.0, -46.0, 42.0, -10.5
    b = B('base')
    b.boxz('d_schist', X0, X1, Y0, Y1, BOT, -9.0)
    b.boxz('d_soil', X0, -36, Y0, Y1, -9.0, -0.3)
    b.boxz('d_soil', -8, 8, Y0, Y1, -9.0, -0.3)
    b.boxz('d_soil', 36, X1, Y0, Y1, -9.0, -0.3)
    for c, col in ((-22.0, 'd_nred'), (22.0, 'd_nyel')):     # two four-track tunnels
        b.boxz('d_bconc2', c - 14, c + 14, Y0, Y1, -9.0, -8.4)
        b.boxz('d_bconc2', c - 14, c + 14, Y0, Y1, -3.0, -0.3)
        b.boxz('d_btile', c - 14, c - 13.6, Y0, Y1, -8.4, -3.0)
        b.boxz('d_btile', c + 13.6, c + 14, Y0, Y1, -8.4, -3.0)
        for k in range(4):
            for d in (-0.72, 0.72):
                b.boxz('d_rail', c - 7.8 + k * 5.2 + d - 0.07, c - 7.8 + k * 5.2 + d + 0.07, Y0, Y1, -8.4, -8.2)
        for k in range(3):
            for j in range(12):
                b.boxz(col, c - 5.35 + k * 5.2, c - 5.05 + k * 5.2, Y0 + 1 + j * 7.4, Y0 + 1.3 + j * 7.4, -8.4, -3.0)
        b.boxz('d_bulb', c - 0.2, c + 0.2, Y0, Y0 + 60, -3.3, -3.1)
    b.boxz('d_nasp', X0, X1, Y0, Y1, -0.3, 0.02)
    b.boxz('d_nwalk', X0, -34, Y0, 12, -0.3, 0.16)
    b.boxz('d_nwalk', 32, X1, Y0, 12, -0.3, 0.16)
    b.boxz('d_nwalk', X0, X1, 24, Y1, -0.3, 0.16)
    b.prism('d_nwalk', [(-3, Y0), (3, Y0), (11, 11), (-11, 11)], -0.3, 0.16)
    b.done()

    s = B('statue')                                          # Father Duffy in front of his granite cross
    s.boxz('d_mstone', -2.4, 2.4, -12, -8.4, 0.16, 1.2)
    s.boxz('d_mbronz', -0.6, 0.6, -9.4, -8.8, 1.2, 7.0)
    s.boxz('d_mbronz', -2.0, 2.0, -9.4, -8.8, 4.7, 5.7)
    s.cyl('d_mbronz', (0, -10.4, 1.2), (0, -10.4, 3.4), 0.6, 0.35, 8)
    s.sphere('d_mbronz', (0, -10.4, 3.75), 0.32, 8, 6)
    s.done()
    co = B('sc_cohan')
    co.boxz('d_mstone', -1, 1, -38, -36, 0.16, 1.8)
    co.cyl('d_mbronz', (0, -37, 1.8), (0, -37, 3.6), 0.45, 0.3, 8)
    co.sphere('d_mbronz', (0, -37, 3.95), 0.28, 8, 6)
    co.bar('d_mbronz', (0.3, -37, 3.0), (0.9, -37.3, 1.9), 0.1)
    co.done()
    tk = B('tk_booth')                                       # the first ticket booth, 1973: pipes and canvas
    for x in (-5, -2.5, 0, 2.5, 5):
        for y in (-1, 6):
            tk.cyl('d_nmetal', (x, y, 0.16), (x, y, 7.4), 0.08, None, 6)
    for z in (3.8, 7.4):
        for y in (-1, 6):
            tk.cyl('d_nmetal', (-5, y, z), (5, y, z), 0.08, None, 6)
    for i, ch in enumerate('TKTS'):
        tk.boxz('d_nwht', -4.9 + i * 2.5, -2.6 + i * 2.5, -1.2, -1.0, 4.1, 7.1)
        letters(tk, 'd_nred', ch, -3.75 + i * 2.5, -1.24, 4.6, 2.9, 0, 0.08)
    tk.boxz('d_nwht', -4.6, 4.6, 0, 5.4, 0.16, 3.1)
    tk.boxz('d_win', -4.2, 4.2, -0.1, 0.02, 1.3, 2.4)
    for i in range(18):
        person_at(tk, -7 + (i % 6) * 0.9 - (i // 6) * 0.4, -4 - (i // 6) * 1.6, 0.16, ('d_nred', 'd_nblu', 'd_nora', 'd_ngrn', 'd_npur')[r.randrange(5)], 0.95)
    tk.done()
    rs = B('rs_steps')                                       # 2008: twenty-seven glowing red steps on top of the booth
    for k in range(27):
        q = k / 26
        hw = 5.6 + 3.4 * q
        rs.boxz('d_msteps', -hw, hw, -4 + k * 0.5, -3.4 + k * 0.5, 0.16, 0.42 + k * 0.19)
        if k % 2:
            rs.boxz('d_ledr', -hw, hw, -4.03 + k * 0.5, -4.0 + k * 0.5, 0.2 + k * 0.19, 0.3 + k * 0.19)
        for i in range(8):
            if r.random() < 0.34 and k > 1:
                person_at(rs, -hw + 0.8 + i * (2 * hw - 1.6) / 7, -3.7 + k * 0.5, 0.42 + k * 0.19, ('d_nblu', 'd_nora', 'd_ngrn', 'd_npur', 'd_nwht', 'd_nyel', 'd_nblk')[r.randrange(7)], 0.72)
    rs.boxz('d_nglass', -9.1, 9.1, 9.6, 10.6, 0.16, 5.6)
    for i, ch in enumerate('tkts'):
        letters(rs, 'd_ledw', ch, -4.4 + i * 2.9, 9.4, 5.9, 2.6, 0, 0.2)
    rs.done()
    pl = B('pl_plaza')                                       # 2009: tables and chairs where the cars were
    pl.boxz('d_mplaz', -33.8, -12, Y0, 12, 0.02, 0.17)
    for i in range(30):
        x, y = r.uniform(-32, -14), r.uniform(-44, 8)
        pl.cyl('d_nred', (x, y, 0.8), (x, y, 0.86), 0.45, None, 9)
        pl.cyl('d_nmetal', (x, y, 0.17), (x, y, 0.8), 0.05, None, 5)
        for q in (-0.75, 0.75):
            pl.boxz('d_nred', x + q - 0.18, x + q + 0.18, y - 0.18, y + 0.18, 0.17, 0.6)
            if r.random() < 0.6:
                person_at(pl, x + q, y, 0.2, ('d_nblu', 'd_nora', 'd_ngrn', 'd_npur', 'd_nwht')[r.randrange(5)], 0.85)
    pl.done()

    # ---- the Palace, cut open along the front: lobby and marquee on Seventh Avenue at the left, seats facing right, the stage at the right end
    P0, P1, F, D = 34.0, 82.0, -30.0, 6.0
    p = B('pal_house')
    p.boxz('d_nbrk4', P0, P1, D - 1, D, 0, 24)
    p.boxz('d_nbrk4', P1 - 0.8, P1, F, D, 0, 24)
    p.boxz('d_mslat', P0, P1, F, D, -0.02, 0.3)
    p.boxz('d_nroof', P0, P1, F + 16, D, 24, 24.8)
    p.boxz('d_mvel2', P0 + 1, P1 - 0.8, D - 1.3, D - 1, 0.3, 24)
    p.boxz('d_mcream', P0, P0 + 0.8, F, D, 0, 24)
    n = 13                                                   # the orchestra floor slopes down to the stage
    for k in range(n):
        x = 43.0 + k * 1.75
        z = 3.2 - k * 0.2
        p.boxz('d_mvel2', x, x + 1.75, F + 0.6, D - 1.3, 0.3, z)
        for j in range(15):
            y = F + 1.6 + j * 2.1
            p.boxz('d_mvel', x + 0.5, x + 0.72, y - 0.8, y + 0.8, z, z + 1.0)
            if r.random() < 0.8:
                person_at(p, x + 1.05, y, z, ('d_nblk', 'd_nwht', 'd_nblu', 'd_npnk', 'd_nora', 'd_ngrn', 'd_npur')[r.randrange(7)], 0.72)
    for lv, (zz, x1, m) in enumerate(((8.2, 57.0, 9), (14.4, 53.5, 8))):   # two balconies
        for k in range(m):
            x = 42.4 + k * (x1 - 42.4) / m
            z = zz + (m - 1 - k) * 0.52
            p.boxz('d_mcream', x, x + (x1 - 42.4) / m, F + 0.6, D - 1.3, z - 0.55, z)
            for j in range(15):
                y = F + 1.6 + j * 2.1
                if r.random() < 0.62:
                    person_at(p, x + 0.8, y, z, ('d_nblk', 'd_nwht', 'd_nblu', 'd_nred', 'd_nora', 'd_nyel')[r.randrange(6)], 0.68)
        p.boxz('d_mgilt', x1, x1 + 0.4, F + 0.4, D - 1.3, zz - 0.8, zz + 0.9)
        for j in range(16):
            p.sphere('d_bulb', (x1 + 0.5, F + 1.4 + j * 2.1, zz + 0.1), 0.2, 6, 5)
    p.boxz('d_mgilt', 65.6, 66.8, F + 0.4, D - 1, 17.4, 22.4)  # the gilded frame of the stage, seen from the side
    p.boxz('d_mgilt', 65.6, 66.8, D - 5, D - 1, 0.3, 22.4)
    for k in range(5):                                       # the curtain, drawn back
        p.cyl('d_mvel', (67.4, D - 6.2 + k * 0.9, 1.5), (67.4, D - 6.2 + k * 0.9, 17.6), 0.5, None, 8)
    p.boxz('d_mvel', 67.0, 67.8, F + 0.4, D - 2, 16.4, 18.2)
    p.boxz('d_nfloor', 65.0, P1 - 0.8, F + 0.4, D - 1.3, 0.3, 1.5)   # the stage
    for k in range(8):
        p.sphere('d_bulb', (65.0, F + 2.4 + k * 4, 1.7), 0.22, 6, 5)
    p.boxz('d_nblu', P1 - 1.1, P1 - 0.8, F + 0.6, D - 1.4, 1.5, 16)  # a painted sky, and a skyline in front of it
    for k in range(10):
        h = 5 + (k * 37) % 6
        p.boxz(('d_mpink', 'd_npur', 'd_mgold')[k % 3], P1 - 1.7, P1 - 1.3, F + 1.2 + k * 3.3, F + 3.9 + k * 3.3, 1.5, 1.5 + h)
    p.boxz('d_ledo', 66.4, 67.0, F + 1, D - 5, 16.0, 16.4)
    p.cyl('d_mgold', (54.5, -12, 22.6), (54.5, -12, 23.8), 2.6, 1.0, 14)   # the chandelier
    for k in range(12):
        p.sphere('d_bulb', (54.5 + 2.3 * math.cos(k * 0.5236), -12 + 2.3 * math.sin(k * 0.5236), 22.4), 0.26, 6, 5)
    p.done()
    lo = B('lob_front')                                      # the old front on Seventh Avenue
    lo.boxz('d_mcream', P0, 42.2, F, D, 0, 8)
    for i in range(3):
        lo.boxz('d_shop', P0 - 0.1, P0 + 0.05, F + 4 + i * 9, F + 10 + i * 9, 0.3, 3.8)
    lo.boxz('d_nwht', P0 - 4.2, P0, F + 6, D - 8, 4.2, 5.6)
    with placed(lo, P0 - 2.1, F + 5.9, 0, 0):
        letters(lo, 'd_nred', 'PALACE', 0, -0.05, 4.4, 1.0, 0, 0.1)
    for i in range(9):
        lo.box(('d_bulba', 'd_bulbb')[i % 2], P0 - 4.0 + i * 0.5, F + 5.85, 4.15, 0.24, 0.24, 0.24)
    lo.done()
    sg = B('ps_sign')                                        # its tall electric sign
    sg.boxz('d_nblk', P0 - 1.2, P0 + 1.2, F - 0.6, F, 7, 25)
    for i, ch in enumerate('PALACE'):
        letters(sg, 'd_ledo', ch, P0, F - 0.7, 22.0 - i * 2.8, 2.7, 0, 0.16)
    for i in range(19):
        for q in (-1.1, 1.1):
            sg.box(('d_bulba', 'd_bulbb')[i % 2], P0 + q, F - 0.7, 7.2 + i * 0.98, 0.24, 0.24, 0.24)
    sg.done()
    old = B('o1_above')                                      # an office block stood over the theater
    bldg(old, P0, P0 + 16, D + 0.2, D + 6, 40, 'd_nbrk4', faces='sw')
    old.done()
    tw = B('ts_tower')                                       # TSX Broadway, wrapped round and under the raised theater
    tw.boxz('d_mslat', P0, P1, D, D + 6, 0, 150)
    tw.boxz('d_mglass', P0, P1, F + 4, D + 6, 37, 150)
    for k in range(28):
        tw.boxz('d_nwht', P0 - 0.1, P1 + 0.1, F + 3.9, D + 6.1, 38 + k * 4, 38.5 + k * 4)
    for (z0, z1, c) in ((38, 58, 'd_ledc'), (59, 78, 'd_ledk')):
        tw.boxz(c, P0 + 1, P1 - 1, F + 3.4, F + 3.9, z0, z1)
        tw.boxz(c, P0 - 0.5, P0, F + 5, D + 4, z0, z1)
    for i in range(5):
        tw.sphere(('d_ledo', 'd_ledw', 'd_ledp', 'd_ledb', 'd_ledr')[i], (42 + i * 8, F + 3.4, 48 + (i % 2) * 5), 3.4, 14, 9, 1, 0.06, 1)
        tw.boxz(('d_ledb', 'd_ledw', 'd_ledo', 'd_ledp', 'd_ledg')[i], 38 + i * 9, 44 + i * 9, F + 3.2, F + 3.4, 61 + (i * 3) % 7, 67 + (i * 3) % 7)
    for x in (P0 + 1, 50, 66, P1 - 1):                       # the posts that hold the theater 30 feet up
        for y in (F + 1, D - 2):
            tw.boxz('d_nmetal', x - 0.7, x + 0.7, y - 0.7, y + 0.7, 0, 9.4)
    store_row(tw, P0, P1, F + 7, 0.2, 7.4, 6, r, ('SNEAKERS', 'CANDY', 'PHONES', 'PIZZA', 'TOYS', 'TICKETS'), 0, (('d_ledr', 'd_nwht'), ('d_ledb', 'd_nwht'), ('d_ledo', 'd_nblk')))
    tw.done()

    # ---- the north end: the wall of signs
    nb = B('n0_low')
    bldg(nb, -13, 13, 25, 40, 22, 'd_nbrk2', faces='s')
    for x in range(-12, 13, 4):
        nb.bar('d_nblk', (x, 27, 22), (x, 27, 44), 0.2)
    esign(nb, 'COLA', 0, 24.6, 30, 22, 8, 'd_nred', 0, 6.4)
    esign(nb, 'IT IS COLD', 0, 24.6, 24, 18, 4.4, 'd_ngrn', 0, 2.3)
    nb.done()
    n2 = B('n2_two')                                         # Two Times Square, 1990, with its stack of screens
    n2.boxz('d_nslat', -13, 13, 25, 40, 0, 112)
    for k, (z0, z1, c, c2) in enumerate(((8, 22, 'd_ledr', 'd_ledw'), (23.5, 41, 'd_ledb', 'd_ledo'), (42.5, 58, 'd_ledg', 'd_ledw'), (59.5, 78, 'd_ledp', 'd_ledk'), (79.5, 96, 'd_ledo', 'd_ledr'))):
        n2.boxz(c, -12, 12, 24.2, 25, z0, z1)
        for i in range(3):
            n2.sphere(c2, (-7 + i * 7, 24.2, (z0 + z1) / 2 + (i % 2) * 2), 2.6, 14, 9, 1, 0.08, 1)
    n2.done()
    for nm, x0, x1, H0, c in (('w', -80, -36, 34, 'd_nbrk4'), ('nw', -78, -20, 30, 'd_mstucco'), ('ne', 22, 80, 32, 'd_nbrk1')):
        q = B('l0_' + nm)
        y0, y1 = (F, 8) if nm == 'w' else (26, 41)
        bldg(q, x0, x1, y0, y1, H0, c, faces='se' if nm == 'w' else 's')
        q.done()
    l1 = B('l1_signs')                                       # big signs of the 1920s to 1980s
    store_row(l1, -79.5, -36.5, F, 0.16, 5, 6, r, ('HATS', 'RECORDS', 'CAFETERIA', 'SHOES', 'DANCE', 'CIGARS'), 0.4)
    esign(l1, 'BIG BANDS', -58, F - 0.8, 24, 34, 6, 'd_nblu', 0, 4.4)
    esign(l1, 'SHOW NIGHTLY', -58, F - 0.8, 16, 30, 4.6, 'd_mred2', 0, 2.9)
    esign(l1, 'CHOP SUEY', -46, 25.4, 20, 26, 5, 'd_ngrn', 0, 3.6)
    esign(l1, 'GIRLS GIRLS', 44, 25.4, 14, 26, 4.4, 'd_npur', 0, 2.8)
    esign(l1, 'PEANUTS', 46, 25.4, 22, 26, 6, 'd_nyel', 0, 4.4)
    l1.done()
    l2 = B('l2_screens')                                     # and the screens of today
    y = F
    for (x0, x1, yy, H) in ((-80, -36, F, 74), (-78, -20, 26, 96), (22, 80, 26, 84)):
        l2.boxz('d_nglas3', x0, x1, yy, yy + 14, 0, H)
        for k in range(int(H / 4)):
            l2.boxz('d_nglas2', x0 - 0.05, x1 + 0.05, yy - 0.05, yy + 14.05, 2 + k * 4, 2.5 + k * 4)
    C = ('d_ledb', 'd_ledr', 'd_ledc', 'd_ledp', 'd_ledo', 'd_ledg', 'd_ledk', 'd_ledw')
    k = 0
    for (x0, x1, yy, z0, z1, n) in ((-79, -37, F - 0.6, 8, 22, 2), (-79, -37, F - 0.6, 24, 46, 1), (-77, -21, 25.4, 40, 66, 2), (23, 79, 25.4, 40, 62, 3), (23, 79, 25.4, 64, 80, 2)):
        for i in range(n):
            a, c = x0 + i * (x1 - x0) / n + 0.4, x0 + (i + 1) * (x1 - x0) / n - 0.4
            l2.boxz(C[k % 8], a, c, yy, yy + 0.6, z0, z1)
            w_ = (c - a) / 5
            for j in range(3):
                l2.boxz(C[(k + 3 + j) % 8], a + w_ * (0.6 + j * 1.5), a + w_ * (1.5 + j * 1.5), yy - 0.1, yy, z0 + 1.5 + (j * 5) % 4, z1 - 2 - (j * 3) % 5)
            k += 1
    l2.boxz('d_ledb', -36.4, -35.9, F + 2, 6, 14, 40)        # one that turns the corner
    store_row(l2, -79.5, -36.5, F, 0.16, 6, 5, r, ('BURGERS', 'SODA', 'GAMES', 'COFFEE', 'SOUVENIRS'), 0, (('d_ledo', 'd_nblk'), ('d_ledc', 'd_nblk'), ('d_ledr', 'd_nwht')))
    l2.done()
