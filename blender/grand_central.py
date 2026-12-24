"""Grand Central: the smoky yard of 1902, the digging, the 1913 terminal with its two buried levels, and Park Avenue on top.
Metres; X runs NORTH (uptown), so the open side at -Y faces EAST and shows the section. 42nd Street is at the left end. Street level is z = 0."""

DIO15 = {'d_gsten': '#e6dcc6', 'd_gsten2': '#d2c6ac', 'd_gsten3': '#bcae92', 'd_gtrim': '#f0e8d6', 'd_gsteel': '#4a5257', 'd_gsteel2': '#6b757a', 'd_gbrick': '#b98f6a', 'd_gbrick2': '#a77d5a', 'd_gbrick3': '#c8a37c', 'd_gcop': '#6f9f8a', 'd_ggilt': '#d8ae4a',
         'd_gplat': '#a9a498', 'd_gtrk': '#5f5a52', 'd_gstuc': '#cfc4ac', 'd_gstuc2': '#b8ab90', 'd_gmans': '#59605f', 'd_gmall': '#7f9a5e', 'd_gpan': '#c9cbc6', 'd_gpan2': '#8d9498', 'd_gghost': '#d9d3f0', 'd_gghost2': '#8c7bc4',
         'di_gwall': '#ead9b4', 'di_gwall2': '#d9c396', 'di_gsky': '#3f8f88', 'di_gsky2': '#34807a', 'di_gsoot': '#5b5d50', 'di_gsoot2': '#525447', 'di_gsoot3': '#747359', 'di_gstar': '#f0d27a', 'di_gfloor': '#d9ccb4', 'di_gfloor2': '#c4b596', 'di_etile1': '#cdb083', 'di_etile2': '#b99b6e', 'di_gred': '#b5332b'}
PALETTE.update({k: _lin(v) for k, v in DIO15.items()})


@model('smotor')
def m_smotor():   # the New York Central's S-motor of 1906: a cab in the middle, a sloping hood at each end (about 12 m)
    b = B('loco')
    b.boxz('under', -5.9, 5.9, -1.35, 1.35, 0.85, 1.35)
    for s in (-1, 1):
        xa, xb = sorted((s * 1.9, s * 5.7))
        b.prism('tint', [(-1.15, 1.35), (1.15, 1.35), (1.15, 2.5), (0.8, 2.75), (-0.8, 2.75), (-1.15, 2.5)], xa, xb, axes='yzx')
        b.cyl('d_bulb', (s * 5.7, 0, 2.3), (s * 5.86, 0, 2.3), 0.2, None, 8)
        for x in (3.0, 4.9):
            for y in (-1.02, 1.02):
                b.cyl('iron', (s * x, y - 0.07, 0.46), (s * x, y + 0.07, 0.46), 0.45, None, 10)
    b.boxz('tint', -1.95, 1.95, -1.45, 1.45, 1.35, 3.7)
    b.prism('roofd', [(-1.5, 3.7), (1.5, 3.7), (1.0, 4.05), (-1.0, 4.05)], -2.15, 2.15, axes='yzx')
    window_row(b, -1.7, 1.7, 2.5, 3.35, 1.45, 3, 'win', 0.35)
    for s in (-1, 1):
        for y in (-0.8, 0.8):
            b.boxz('d_win', s * 1.96 - 0.02, s * 1.96 + 0.02, y - 0.4, y + 0.4, 2.8, 3.4)
    for x in (-1.0, 1.0):
        for y in (-1.02, 1.02):
            b.cyl('iron', (x, y - 0.07, 0.56), (x, y + 0.07, 0.56), 0.55, None, 12)
    b.done()


@model('mncar')
def m_mncar():   # a Metro-North electric car of today, about 25.9 m: stainless steel, a colored band and a dark window line
    b, L, W = B('car'), 25.4, 3.1
    b.prism('d_monel', [(-W / 2, 1.0), (W / 2, 1.0), (W / 2, 3.5), (1.25, 3.95), (-1.25, 3.95), (-W / 2, 3.5)], -L / 2, L / 2, axes='yzx')
    for s in (-1, 1):
        b.boxz('tint', -L / 2 + 0.1, L / 2 - 0.1, *sorted((s * W / 2, s * (W / 2 + 0.03))), 1.45, 1.8)
        b.boxz('win', -L / 2 + 1.4, L / 2 - 1.4, *sorted((s * W / 2, s * (W / 2 + 0.03))), 2.15, 3.0)
        for x in (-6.2, 6.2):
            b.boxz('d_monel2', x - 0.9, x + 0.9, *sorted((s * W / 2, s * (W / 2 + 0.05))), 1.05, 3.2)
        b.boxz('d_win', s * L / 2 - 0.03, s * L / 2 + 0.03, -1.1, 1.1, 2.15, 3.2)
        b.boxz('tint', s * L / 2 - 0.02, s * L / 2 + 0.02, -1.4, 1.4, 1.05, 1.9)
        for y in (-1.0, 1.0):
            b.cyl('d_bulb', (s * L / 2 - 0.05, y, 1.65), (s * L / 2 + 0.08, y, 1.65), 0.13, None, 8)
        for x in (2.4, 4.6):
            for y in (-1.02, 1.02):
                b.cyl('iron', (s * (L / 2 - x), y - 0.06, 0.45), (s * (L / 2 - x), y + 0.06, 0.45), 0.44, None, 9)
    b.boxz('under', -L / 2 + 0.3, L / 2 - 0.3, -1.2, 1.2, 0.6, 1.0)
    b.done()


@model('dio_grand')
def m_dio_grand():
    import random
    r = random.Random(1913)
    X0, X1, Y0, Y1, BOT = -66.0, 176.0, -20.0, 70.0, -17.0
    CY = 22.0                                    # Park Avenue's centre line
    FLR, RU, SU = -3.6, -4.8, -5.6               # the concourse and upper platforms, the upper rails, the slab below them
    PL, RL = -10.4, -11.6                        # the lower platforms and rails
    GR = -12.2                                   # the bottom of the dig
    XB0, XB1 = -34.0, 36.0                       # the terminal building
    WY = 66.0
    cloth = lambda i: CLOTHS[i % len(CLOTHS)]

    # ---------------------------------------------------------------- what is always there: rock, 42nd Street, Vanderbilt Avenue
    base = B('base')
    base.boxz('d_rock2', X0, X1, Y0, Y1, BOT, BOT + 0.6)
    base.boxz('d_rock', X0, X1, Y0, Y1, BOT + 0.6, GR)
    for k in range(34):
        base.box('d_rock2', r.uniform(X0 + 6, X1 - 6), Y0 - 0.02, r.uniform(BOT + 1.2, GR - 0.6), r.uniform(4, 9), 0.1, 0.2, 0, r.uniform(-0.2, 0.2))
    base.boxz('d_soil', X0, XB0 - 1, Y0, Y1, GR, -0.3)
    base.boxz('d_rock', X0 + 0.01, XB0 - 1.01, Y0 - 0.02, Y0 + 0.5, GR, -8.4)
    base.boxz('d_nasp', -61, -43, Y0, Y1, -0.3, 0.02)                    # 42nd Street
    base.boxz('d_walk', X0, -61, Y0, Y1, -0.3, 0.17)
    base.boxz('d_walk', -43, XB0 - 1, Y0, Y1, -0.3, 0.17)
    base.boxz('d_walk', XB0 - 1, X1, WY, Y1, GR, 0.17)
    for x in (-54.6, -50.2):
        for d in (-0.72, 0.72):
            base.boxz('d_rail', x + d - 0.06, x + d + 0.06, Y0, Y1, 0.02, 0.05)
    for y in range(-14, 70, 14):
        for x in (-62.0, -42.2):
            lamp(base, x, y, 5.4)
    base.done()
    for nm, x0, x1, z0, z1, tile, col in (('s1_irt', -60.5, -47.5, -6.4, -2.4, 'd_blue', 'd_brick2'), ('s2_flu', -59.0, -49.0, -14.6, -10.6, 'd_blue', 'd_brick3')):
        s = B(nm)                                                         # the first subway (1904) and the line to Queens (1915), under the street
        s.boxz('d_ash', x0 - 0.5, x1 + 0.5, Y0 - 0.06, Y0 + 10, z0 - 0.5, z1 + 0.5)
        s.boxz('under', x0, x1, Y0 - 0.08, Y0 + 9.8, z0, z1)
        for x in (x0, x1 - 0.12):
            s.boxz('d_gtile', x, x + 0.12, Y0 - 0.1, Y0 + 10, z0, z1)
        for k in (0.27, 0.73):
            xm = x0 + (x1 - x0) * k
            s.boxz(col, xm - 1.4, xm + 1.4, Y0 - 0.35, Y0 + 8, z0 + 0.35, z1 - 0.4)
            for dx in (-0.8, 0, 0.8):
                s.boxz('d_win', xm + dx - 0.3, xm + dx + 0.3, Y0 - 0.41, Y0 - 0.35, z0 + 2.0, z0 + 2.9)
            for dx in (-0.9, 0.9):
                s.sphere('d_bulb', (xm + dx, Y0 - 0.41, z0 + 1.1), 0.17, 6, 4)
        s.done()

    # ---------------------------------------------------------------- before 1903: solid ground, a yard full of tracks, the old station
    def earth(nm, xa, xb, ya, yb):
        e = B(nm)
        e.boxz('d_rock', xa, xb, ya, yb, GR, -6.4)
        e.boxz('d_soil', xa, xb, ya, yb, -6.4, -0.25)
        e.boxz('d_ash', xa, xb, ya, yb, -0.25, 0.0)
        if ya == Y0:
            for k in range(int((xb - xa) / 6)):
                e.box('d_soil2', r.uniform(xa + 3, xb - 3), Y0 - 0.02, r.uniform(-5.8, -1.0), r.uniform(2, 6), 0.1, 0.25, 0, r.uniform(-0.2, 0.2))
                e.ico('d_rock2', (r.uniform(xa + 2, xb - 2), Y0 - 0.02, r.uniform(-11.6, -6.6)), r.uniform(0.3, 0.9), 1, 1.4, 0.3, 0.8)
        e.done()
    earth('e1_east', 20, X1, Y0, CY)
    earth('e2_west', 20, X1, CY, WY)
    earth('e3_under', XB0 - 1, 20, Y0, WY)
    for nm, ya, yb in (('o3_yard', -17.0, CY - 1), ('o4_yard', CY + 2.4, WY - 1)):
        t = B(nm)
        y = ya
        i = 0
        while y < yb:
            xs = 20.0 if i % 3 else 26.0
            for d in (-0.72, 0.72):
                t.boxz('d_rail', xs, X1, y + d - 0.07, y + d + 0.07, 0.12, 0.26)
            for k in range(int((X1 - xs) / (2.4 if ya < 0 else 4.4))):
                q = xs + 0.6 + k * (2.4 if ya < 0 else 4.4)
                t.boxz('d_wood', q, q + 0.4, y - 1.3, y + 1.3, 0.0, 0.12)
            y += 4.4
            i += 1
        if ya < 0:                                                        # signal cabin, water tank, coal bunker, and the footbridge people had to climb to cross
            t.boxz('d_gbrick2', 118, 126, 16.4, 20.2, 0, 4.2)
            t.boxz('d_wood', 117.4, 126.6, 15.8, 20.8, 4.2, 7.4)
            window_row(t, 118, 126, 5.0, 6.7, 15.75 * 1.0, 5, 'd_win', 0.3) if False else None
            for k in range(5):
                t.boxz('d_win', 118.0 + k * 1.7, 119.2 + k * 1.7, 15.72, 15.82, 5.0, 6.8)
            t.prism('d_gmans', [(15.2, 7.4), (21.4, 7.4), (18.3, 9.6)], 116.8, 127.2, axes='yzx')
        else:
            for x in (90.0,):
                for y2 in (-17.6, CY + 1, WY - 1):
                    for dx in (-1.2, 1.2):
                        t.bar('d_gsteel', (x + dx, y2, 0), (x + dx, y2, 7.0), 0.3)
                for dx in (-1.3, 1.3):
                    t.bar('d_gsteel', (x + dx, -18, 7.0), (x + dx, WY, 7.0), 0.3)
                    t.bar('d_gsteel', (x + dx, -18, 8.3), (x + dx, WY, 8.3), 0.16)
                    for k in range(28):
                        t.bar('d_gsteel2', (x + dx, -18 + k * 3, 7.0), (x + dx, -15 + k * 3, 8.3), 0.1)
                t.boxz('d_wood', x - 1.3, x + 1.3, -18, WY, 6.95, 7.1)
                for k in range(18):                                       # stairs down at the near end
                    t.boxz('d_wood', x + 1.4 + k * 0.5, x + 1.9 + k * 0.5, -18.6, -16.8, 6.6 - k * 0.38, 6.75 - k * 0.38)
        t.done()

    ol = B('o1_station')                                                  # Grand Central Station as rebuilt in 1900: stucco, domed towers, clocks and iron eagles
    bldg(ol, -31, 20, -18, 62, 25, 'd_gstuc', 'd_win', 4.1, 3.6, 0.42, 0.55, roof='d_gmans')
    for z in (4.6, 21.0, 25.0):
        ol.boxz('d_gstuc2', -31.6, 20.5, -18.6, 62.6, z, z + 0.7)
    ol.prism('d_gmans', [(-31, 25.7), (-26, 30.5), (15, 30.5), (20, 25.7)], -16, 60, axes='xzy')
    for (tx, ty, w, h) in ((-26, -13, 10, 33), (-26, 57, 10, 33), (-26, CY, 14, 37), (14, -13, 9, 31)):
        ol.boxz('d_gstuc', tx - w / 2, tx + w / 2, ty - w / 2, ty + w / 2, 0, h)
        ol.boxz('d_gstuc2', tx - w / 2 - 0.5, tx + w / 2 + 0.5, ty - w / 2 - 0.5, ty + w / 2 + 0.5, h - 0.8, h)
        for f in range(5):
            for k in (-1, 0, 1):
                for ax in 'xy':
                    c = k * w * 0.28
                    if ax == 'x':
                        ol.boxz('d_win', tx - w / 2 - 0.08, tx - w / 2 + 0.1, ty + c - 0.7, ty + c + 0.7, 2 + f * 4.6, 4.6 + f * 4.6)
                    else:
                        ol.boxz('d_win', tx + c - 0.7, tx + c + 0.7, ty - w / 2 - 0.08, ty - w / 2 + 0.1, 2 + f * 4.6, 4.6 + f * 4.6)
        ol.lathe('d_gmans', [(w * 0.5, h), (w * 0.5, h + 1.4), (w * 0.43, h + 3.4), (w * 0.27, h + 5.2), (w * 0.12, h + 6.0)], 12, tx, ty)
        ol.cyl('d_lamp', (tx - w / 2 - 0.12, ty, h - 3.6), (tx - w / 2 + 0.1, ty, h - 3.6), 1.7, None, 18)
        ol.cyl('d_lamp', (tx, ty - w / 2 - 0.12, h - 3.6), (tx, ty - w / 2 + 0.1, h - 3.6), 1.7, None, 18)
        eagle(ol, 'd_iron', tx, ty, h + 5.8, 1.5, -1)
    with placed(ol, -31.7, CY, 0, -90):
        letters(ol, 'd_iron', 'GRAND CENTRAL STATION', 0, 0, 21.9, 2.0, 0, 0.2)
    ol.done()
    sh = B('o2_shed')                                                      # the great iron and glass train shed behind it
    A = arc(CY + 1, 6.0, 38.0, 22.0, 26)
    for i in range(12):
        x = 21 + i * 6.4
        for a, c in zip(A, A[1:]):
            sh.bar('d_gsteel2', (x, a[0], a[1]), (x, c[0], c[1]), 0.42)
        for s in (-1, 1):
            sh.bar('d_gsteel2', (x, CY + 1 + s * 38, 0), (x, CY + 1 + s * 38, 6), 0.5)
    for i, (a, c) in enumerate(zip(A, A[1:])):
        if i % 3 != 1:
            quad(sh, 'd_sky', [(21, a[0], a[1]), (91.4, a[0], a[1]), (91.4, c[0], c[1]), (21, c[0], c[1])])
        else:
            sh.prism('d_gmans', [(a[0], a[1]), (c[0], c[1]), (c[0] * 0.995, c[1] + 0.25), (a[0] * 0.995, a[1] + 0.25)], 21, 91.4, axes='yzx')
        sh.bar('d_gsteel2', (21, a[0], a[1]), (91.4, a[0], a[1]), 0.2)
    sh.done()

    # ---------------------------------------------------------------- the two buried levels
    def levels(nm, xa, xb):
        u = B(nm)
        u.boxz('d_ash', xa, xb, Y0, WY, GR, RL - 0.15)
        u.boxz('d_gsteel2', xa, xb, Y0 - 0.02, WY, SU, SU + 0.55)          # the slab between them
        u.boxz('d_ash', xa, xb, Y0 + 0.02, WY, SU + 0.55, RU - 0.12)
        y = Y0
        g = 0
        while y < WY - 6:
            pw = 4.0 if g == 0 else 5.4                                     # platform, then a pair of tracks
            for zp, rl in ((FLR, RU), (PL, RL)):
                u.boxz('d_gplat', xa + 4, xb, y, y + pw, rl - 0.1, zp)
                u.boxz('d_white', xa + 4, xb, y + pw - 0.35, y + pw, zp, zp + 0.03)
                if g:
                    u.boxz('d_white', xa + 4, xb, y, y + 0.35, zp, zp + 0.03)
                for ty in (y + pw + 1.75, y + pw + 5.9):
                    for d in (-0.72, 0.72):
                        u.boxz('d_rail', xa + 2, xb, ty + d - 0.07, ty + d + 0.07, rl - 0.12, rl)
                    if g < 2:
                        for k in range(int((xb - xa - 2) / 2)):
                            u.boxz('d_wood', xa + 2.4 + k * 2.0, xa + 2.85 + k * 2.0, ty - 1.3, ty + 1.3, rl - 0.17, rl - 0.1)
                    u.boxz('d_red', xa + 1.6, xa + 2.4, ty - 1.2, ty + 1.2, rl, rl + 1.1)      # the bumper at the end of the line
                    u.sphere('d_bulb', (xa + 1.5, ty, rl + 1.3), 0.2, 6, 4)
            for k in range(int((xb - xa) / 8.0) + 1):
                x = xa + 5 + k * 8.0
                if x > xb - 1:
                    break
                yc = y + 0.45 if g == 0 else y + pw / 2
                u.boxz('d_gsteel', x - 0.22, x + 0.22, yc - 0.22, yc + 0.22, PL, SU)
                u.boxz('d_gsteel', x - 0.55, x + 0.55, yc - 0.32, yc + 0.32, SU - 0.45, SU)
                u.boxz('d_gsteel', x - 0.22, x + 0.22, yc - 0.22, yc + 0.22, FLR, -0.7)
                u.boxz('d_gsteel', x - 0.55, x + 0.55, yc - 0.32, yc + 0.32, -1.15, -0.7)
                if g < 2 and k % 2 == 0:
                    for zz in (SU - 0.75, -1.4):
                        u.sphere('d_lamp', (x + 4.0, yc, zz), 0.3, 8, 5)
            y += pw + 7.65
            g += 1
        for yy in (Y0 + 0.4, -4.0, 10.0, 24.0, 38.0, 52.0):                  # girders that will carry the street
            u.bar('d_gsteel', (xa, yy, -0.95), (xb, yy, -0.95), 0.5)
        u.done()
    levels('u1_tracks', 38.0, X1)
    lc = B('u2_lower')                                                     # under the building: the lower concourse and the Oyster Bar
    lc.boxz('d_ash', XB0 - 1, 38, Y0, WY, GR, PL - 0.3)
    lc.boxz('di_gfloor2', XB0 - 1, 38, Y0, WY, PL - 0.3, PL)
    for i in range(9):
        for j in range(20):
            if (i + j) % 2:
                lc.boxz('di_gfloor', -3 + i * 4.0, 1 + i * 4.0, Y0 + 0.02 + j * 4.2, Y0 + 4.22 + j * 4.2, PL, PL + 0.02)
    lc.boxz('di_gwall2', XB0 - 1, XB0, Y0, WY, PL, SU)
    lc.boxz('di_gwall2', -4.6, -3.6, Y0 + 6, WY, PL, SU)
    lc.boxz('di_gwall2', 36.4, 38, Y0, WY, PL, SU)
    for k in range(7):                                                      # gates to the lower tracks
        lc.boxz('under', 36.3, 36.45, -16 + k * 11.5, -11.6 + k * 11.5, PL, PL + 3.4)
        lc.boxz('d_lamp', 36.2, 36.4, -15 + k * 11.5, -12.6 + k * 11.5, PL + 3.6, PL + 4.2)
    lc.boxz('d_cut', XB0 - 1, 38, Y0 - 0.02, Y0 + 0.5, SU, FLR - 0.05)
    lc.boxz('d_gsteel2', XB0 - 1, 38, Y0 + 0.5, WY, SU, SU + 0.4)
    for x in (4.6, 14.5, 24.4):
        for y in (-18.6, -6, 7, 20, 33, 46, 59):
            lc.boxz('di_gwall', x - 0.6, x + 0.6, y - 0.6, y + 0.6, PL, SU)
            lc.sphere('d_lamp', (x + 4.9, y + 3, SU - 0.8), 0.34, 8, 5)
    for j in range(5):                                                      # the Oyster Bar's tile vaults (the whispering gallery is just outside)
        ya, yb = Y0 + j * 9.0, Y0 + 9.0 + j * 9.0
        for i in range(3):
            xa, xb = -34 + i * 9.8, -24.2 + i * 9.8
            V = arc((xa + xb) / 2, PL + 2.7, 4.7, 2.0, 8)
            for (u1, z1), (u2, z2) in zip(V, V[1:]):
                lc.prism('di_etile1' if (i + j) % 2 else 'di_etile2', [(u1, z1), (u2, z2), (u2, z2 + 0.16), (u1, z1 + 0.16)], ya, yb, axes='xzy')
            for (u1, z1) in V[1:-1]:
                lc.sphere('d_lamp', (u1, ya + 0.3, z1 - 0.1), 0.13, 6, 4)
            for x in (xa + 0.2, xb - 0.2):
                lc.boxz('di_etile2', x - 0.35, x + 0.35, ya - 0.3, ya + 0.3, PL, PL + 2.8)
            for q in range(2):
                tx, ty = xa + 2.9 + q * 4.0, ya + 4.0
                lc.cyl('d_white', (tx, ty, PL + 0.75), (tx, ty, PL + 0.82), 0.8, None, 10)
                lc.cyl('di_gred', (tx, ty, PL + 0.82), (tx, ty, PL + 0.85), 0.55, None, 8)
                lc.cyl('d_iron', (tx, ty, PL), (tx, ty, PL + 0.75), 0.1, None, 6)
                for a in (0.4, 2.5, 4.6):
                    if j < 2:
                        figure(lc, tx + 1.15 * math.cos(a), ty + 1.15 * math.sin(a), PL, cloth(i * 5 + q * 3 + j + int(a * 2)), 1.0, True)
    lc.done()

    # ---------------------------------------------------------------- the terminal, 1913
    XC, HW, ZS, VH = 14.5, 17.2, 19.0, 14.5                                  # the concourse vault: centre, half width, springing, rise
    b = B('b1_hall')
    b.boxz('di_gfloor', -4, 36.4, Y0, WY - 3, FLR - 0.5, FLR)
    for i in range(9):
        for j in range(20):
            if (i + j) % 2:
                b.boxz('di_gfloor2', -2.6 + i * 3.8, 1.2 + i * 3.8, Y0 + 0.02 + j * 4.1, Y0 + 4.1 + j * 4.1, FLR, FLR + 0.02)
    b.boxz('d_cut', -4, 38, Y0 - 0.03, Y0 + 0.4, FLR - 0.55, FLR - 0.02)
    for s in (-1, 1):                                                       # the long walls, with ticket windows on one side and train gates on the other
        xi, xo = XC + s * HW, XC + s * (HW + 1.7)
        b.boxz('di_gwall', *sorted((xi, xo)), Y0 + 0.5, WY - 3, FLR, ZS + 2.6)
        b.boxz('d_cut', *sorted((xi, xo)), Y0 - 0.03, Y0 + 0.5, FLR, ZS + 2.6)
        for z, h, p in ((FLR + 7.0, 0.8, 0.5), (ZS - 1.4, 1.4, 0.7)):
            b.boxz('di_gwall2', *sorted((xi - s * p, xi)), Y0, WY - 3, z, z + h)
        for j in range(6):                                                  # tall square piers, five bays of windows and lights between them
            y = Y0 + 0.6 + j * 15.8
            b.boxz('di_gwall2', *sorted((xi - s * 0.7, xi)), y - 1.7, y + 1.7, FLR, ZS - 1.4)
            if j < 5:
                m = y + 7.9
                P = [(m - 4.4, ZS - 9.0), (m + 4.4, ZS - 9.0), (m + 4.4, ZS - 5.6)] + arc(m, ZS - 5.6, 4.4, 3.8, 10, 0, math.pi)[1:-1] + [(m - 4.4, ZS - 5.6)]
                b.prism('d_shop', P, *sorted((xi - s * 0.1, xi)), axes='yzx')
                for q in (-2.2, 0, 2.2):
                    b.boxz('d_ggilt', *sorted((xi - s * 0.2, xi)), m + q - 0.08, m + q + 0.08, ZS - 9.0, ZS - 2.2)
                b.boxz('d_ggilt', *sorted((xi - s * 0.2, xi)), m - 4.4, m + 4.4, ZS - 5.7, ZS - 5.5)
                hx = xi - s * 2.2                                              # a gilded lamp of bare bulbs, showing off that everything here ran on electricity
                b.bar('d_ggilt', (hx, m, FLR + 12.6), (hx, m, ZS - 2), 0.1)
                b.sphere('d_ggilt', (hx, m, FLR + 11.6), 1.0, 10, 8, 1, 1, 1.15)
                for a in range(10):
                    aa = a * math.pi / 5
                    b.sphere('d_lamp', (hx + 1.05 * math.cos(aa), m + 1.05 * math.sin(aa), FLR + 11.5), 0.2, 6, 4)
                if s < 0:
                    for q in range(4):
                        yy = m - 5.0 + q * 3.3
                        b.boxz('d_ggilt', xi, xi + 0.12, yy - 1.2, yy + 1.2, FLR + 0.9, FLR + 3.9)
                        b.boxz('d_shop', xi + 0.1, xi + 0.2, yy - 0.9, yy + 0.9, FLR + 1.3, FLR + 3.5)
                    b.boxz('di_gwall2', xi, xi + 0.7, m - 6.6, m + 6.6, FLR, FLR + 1.0)
                else:
                    for q in (-3.6, 3.6):
                        b.prism('under', [(m + q - 1.7, FLR), (m + q + 1.7, FLR), (m + q + 1.7, FLR + 3.6), (m + q, FLR + 4.6), (m + q - 1.7, FLR + 3.6)], xi - 0.1, xi, axes='yzx')
                        b.boxz('d_iron', xi - 0.24, xi - 0.1, m + q - 1.5, m + q + 1.5, FLR + 4.9, FLR + 6.3)
                        with placed(b, xi - 0.26, m + q, 0, -90):
                            letters(b, 'd_bulb', str(int(23 + j * 2 + (q < 0))), 0, 0, FLR + 5.1, 1.1, 0, 0.05)
    EY = WY - 3.0                                                           # the west end: three windows as tall as a six-storey house
    ring = [(XC - HW - 1.7, FLR), (XC - HW - 1.7, 36.6), (XC + HW + 1.7, 36.6), (XC + HW + 1.7, FLR)]
    b.prism('di_gwall', ring, EY + 1.2, EY + 1.9, axes='xzy')
    for dx in (-11.2, 0, 11.2):
        P = [(XC + dx - 4.2, 3.2), (XC + dx + 4.2, 3.2), (XC + dx + 4.2, 17.4)] + arc(XC + dx, 17.4, 4.2, 4.4, 12, 0, math.pi)[1:-1] + [(XC + dx - 4.2, 17.4)]
        b.prism('d_shop', P, EY + 1.0, EY + 1.2, axes='xzy')
        for q in (-2.1, 0, 2.1):
            b.boxz('d_gsteel', XC + dx + q - 0.1, XC + dx + q + 0.1, EY + 0.86, EY + 1.0, 3.2, 21.0 if q == 0 else 20.4)
        for z in (6.2, 9.2, 12.2, 15.2, 18.2):
            b.boxz('d_gsteel', XC + dx - 4.2, XC + dx + 4.2, EY + 0.86, EY + 1.0, z - 0.09, z + 0.09)
        for s in (-1, 1):
            b.boxz('di_gwall2', XC + dx + s * 5.6 - 0.9, XC + dx + s * 5.6 + 0.9, EY + 0.4, EY + 1.2, FLR, 24)
    for i in range(13):                                                     # the marble stairs
        for s in (-1, 1):
            b.boxz('di_gwall', *sorted((XC + s * 3.0, XC + s * 11.0)), EY - 8.0 + i * 0.6, EY + 1.0, FLR, FLR + 4.6 * (i + 1) / 13)
    for s in (-1, 1):
        for q in (3.0, 11.0):
            b.prism('di_gwall2', [(EY - 8.4, FLR), (EY + 1, FLR), (EY + 1, FLR + 5.8), (EY - 0.2, FLR + 5.8), (EY - 8.4, FLR + 1.2)], XC + s * q - 0.3, XC + s * q + 0.3, axes='yzx')
    b.boxz('di_gwall2', XC - 17, XC + 17, EY - 0.2, EY + 1.0, FLR + 4.2, FLR + 4.62)
    # the information booth and its clock with four faces
    b.lathe('di_gwall2', [(2.7, FLR), (2.7, FLR + 1.1), (2.9, FLR + 1.2), (2.9, FLR + 1.35)], 18, XC, CY)
    b.lathe('d_shop', [(2.4, FLR + 1.35), (2.4, FLR + 2.7)], 18, XC, CY)
    b.lathe('d_ggilt', [(2.75, FLR + 2.7), (2.75, FLR + 3.1), (1.2, FLR + 3.6), (0.5, FLR + 4.1), (0.45, FLR + 4.7)], 18, XC, CY)
    b.sphere('d_ggilt', (XC, CY, FLR + 5.5), 0.95, 12, 8)
    for a in range(4):
        aa = a * math.pi / 2 + math.pi / 4
        c = Vector((math.cos(aa), math.sin(aa), 0))
        p = Vector((XC, CY, FLR + 5.5))
        b.cyl('d_ggilt', p + c * 0.5, p + c * 1.02, 0.92, None, 16)
        b.cyl('d_lamp', p + c * 1.0, p + c * 1.08, 0.78, None, 16)
        k = Vector((-c.y, c.x, 0))
        b.bar('d_iron', p + c * 1.1, p + c * 1.1 + Vector((0, 0, 0.6)), 0.09)
        b.bar('d_iron', p + c * 1.1, p + c * 1.1 + k * 0.42, 0.09)
    b.lathe('d_ggilt', [(0.3, FLR + 6.4), (0.42, FLR + 6.7), (0.24, FLR + 7.1), (0.05, FLR + 7.3)], 10, XC, CY)
    # the vault itself, sliced open
    A = arc(XC, ZS, HW, VH, 30)
    b.prism('d_cut', [(XC - HW - 1.7, ZS), (XC - HW - 1.7, 36.6), (XC + HW + 1.7, 36.6), (XC + HW + 1.7, ZS), (XC + HW, ZS)] + arc(XC, ZS, HW, VH, 30, 0, math.pi)[1:-1] + [(XC - HW, ZS)], Y0 - 0.03, Y0 + 0.6, axes='xzy')
    b.boxz('d_gsten2', XC - HW - 1.9, XC + HW + 1.9, Y0 - 0.05, WY - 1, 36.6, 37.3)
    b.prism('d_gcop', [(XC - HW - 1.4, 37.3), (XC, 40.4), (XC + HW + 1.4, 37.3)], Y0 + 0.1, WY - 1.4, axes='xzy')
    for i in range(20):
        for s in (-1, 1):
            b.bar('d_gsteel2', (XC, Y0 + 1 + i * 4.3, 40.46), (XC + s * (HW + 1.4), Y0 + 1 + i * 4.3, 37.36), 0.12)
    b.boxz('d_gsten', XC + HW + 1.7, 37.6, Y0 + 0.3, WY, -0.05, 36.5)
    b.boxz('d_gsten', XC - HW - 1.85, XC - HW - 1.5, Y0 + 0.3, WY - 1, 28.0, 36.6)
    b.boxz('d_gsten', XC - HW - 1.8, XC + HW + 1.8, WY - 1.2, WY - 0.8, 20.0, 36.6)
    for i in range(20):
        b.boxz('d_win', 37.55, 37.7, Y0 + 2 + i * 4.3, Y0 + 4.2 + i * 4.3, 14, 18)
        b.boxz('d_win', 37.55, 37.7, Y0 + 2 + i * 4.3, Y0 + 4.2 + i * 4.3, 21, 25)
    b.boxz('d_gsten2', XC + HW + 1.6, 38.2, Y0 + 0.2, WY + 0.4, 36.4, 37.3)
    b.boxz('d_cut', XC + HW + 1.7, 37.6, Y0 - 0.03, Y0 + 0.3, -0.05, 36.5)
    b.done()

    def ceiling(nm, m1, m2, star, line):                                     # a painted winter sky, with the stars the wrong way round
        c = B(nm)
        N = 28
        A = arc(XC, ZS, HW - 0.02, VH - 0.02, N)
        for i, (p, q) in enumerate(zip(A, A[1:])):
            c.prism(m1 if i % 2 else m2, [p, q, (q[0], q[1] + 0.12), (p[0], p[1] + 0.12)], Y0 + 0.02, EY + 1.2, axes='xzy')
        def at(u, v):                                                          # u along the hall 0…1, v across -1…1
            a = math.pi / 2 - v * 1.12
            return (XC + (HW - 0.2) * math.cos(a), Y0 + 4 + u * (EY - Y0 - 6), ZS + (VH - 0.2) * math.sin(a))
        rs = random.Random(7)
        for k in range(170):
            c.ico(star, at(rs.random(), rs.uniform(-1, 1)), rs.choice((0.09, 0.12, 0.17)), 1) if star else None
        FIG = [  # rough shapes: Orion, Taurus, Gemini, Aries, Pegasus, Cancer
            ([(0.24, -0.50), (0.22, -0.22), (0.255, -0.18), (0.30, -0.20), (0.33, -0.48), (0.29, -0.44), (0.24, -0.50)], 1), ([(0.255, -0.18), (0.25, 0.08), (0.31, 0.10), (0.30, -0.20)], 1), ([(0.22, -0.22), (0.31, -0.16)], 1), ([(0.25, 0.08), (0.20, 0.22), (0.16, 0.30)], 1),
            ([(0.42, 0.40), (0.47, 0.16), (0.50, 0.05), (0.53, 0.18), (0.62, 0.42)], 1), ([(0.50, 0.05), (0.57, -0.10)], 1), ([(0.10, 0.55), (0.12, 0.20), (0.11, -0.05)], 1), ([(0.17, 0.62), (0.18, 0.40)], 1), ([(0.10, 0.55), (0.17, 0.62)], 1),
            ([(0.68, 0.10), (0.72, 0.16), (0.76, 0.02)], 1), ([(0.82, -0.50), (0.82, -0.12), (0.93, -0.14), (0.94, -0.48), (0.82, -0.50)], 1), ([(0.82, -0.12), (0.77, -0.02)], 1), ([(0.03, -0.42), (0.06, -0.16), (0.02, 0.02)], 1), ([(0.66, -0.55), (0.70, -0.30), (0.64, -0.12)], 1)]
        for pts, _ in FIG:
            for p, q in zip(pts, pts[1:]):
                a1, a2 = at(*p), at(*q)
                n = 4
                for i in range(n):
                    u0, u1 = i / n, (i + 1) / n
                    c.bar(line, at(p[0] + (q[0] - p[0]) * u0, p[1] + (q[1] - p[1]) * u0), at(p[0] + (q[0] - p[0]) * u1, p[1] + (q[1] - p[1]) * u1), 0.13)
            for p in pts:
                c.sphere(line if not star else star, at(*p), 0.3, 8, 5)
        c.done()
    ceiling('ca_clean', 'di_gsky', 'di_gsky2', 'd_lamp', 'di_gstar')
    ceiling('cb_dirty', 'di_gsoot', 'di_gsoot2', 'di_gsoot3', 'di_gsoot3')

    f = B('b2_front')                                                       # the front block: waiting room, offices, and the famous face on 42nd Street
    FX = -30.0
    LV = [(-0.4, 13.0), (13.7, 18.2), (18.8, 23.2), (23.8, 30.0)]
    f.boxz('d_gsten', FX, -4, Y0 + 7.4, WY, -0.4, 30.4)
    for z0, z1 in LV:
        f.boxz('d_cut', FX, -4, Y0 - 0.03, Y0 + 7.6, z1, z1 + 0.65)
        f.boxz('di_gfloor', FX, -4, Y0, Y0 + 7.6, z0 - 0.3, z0)
        f.boxz('di_gwall', FX + 0.6, -4.4, Y0 + 7.2, Y0 + 7.5, z0, z1)
        for x in (FX, -4.7):
            f.boxz('d_cut', x, x + 0.7, Y0 - 0.03, Y0 + 7.5, z0, z1)
    for i in range(3):                                                      # the great waiting room, with its benches and lamps
        x = -24.5 + i * 7.6
        f.boxz('d_wood', x - 0.5, x + 0.5, Y0 + 1.5, Y0 + 6.2, 0, 1.2)
        for q in range(4):
            figure(f, x - 0.75, Y0 + 2.0 + q * 1.15, -0.4, cloth(q + i * 4), 1.0, True)
        f.bar('d_ggilt', (x, Y0 + 3.6, 9.4), (x, Y0 + 3.6, 13.0), 0.09)
        f.sphere('d_ggilt', (x, Y0 + 3.6, 8.7), 0.8, 10, 7)
        for a in range(8):
            f.sphere('d_lamp', (x + 0.85 * math.cos(a * 0.785), Y0 + 3.6 + 0.85 * math.sin(a * 0.785), 8.6), 0.18, 6, 4)
    for z0, z1 in LV[1:]:
        for i in range(3):
            x = FX + 0.7 + (i + 1) * 8.4
            if i < 2:
                f.boxz('d_cut', x - 0.2, x + 0.2, Y0 - 0.03, Y0 + 7.4, z0, z1)
            f.sphere('d_lamp', (x - 4.4, Y0 + 3, z1 - 0.6), 0.33, 8, 5)
            f.boxz('d_wood', x - 6, x - 3, Y0 + 2.4, Y0 + 3.4, z0 + 0.72, z0 + 0.84)
            figure(f, x - 4.6, Y0 + 4.0, z0, cloth(i + int(z0)), 1.0, True)
            f.boxz('d_shop', x - 6.4, x - 2.6, Y0 + 7.1, Y0 + 7.2, z0 + 1.2, z0 + 3.2)
    Fx = XB0                                                                # the plane of the front
    f.boxz('d_gsten2', Fx - 0.6, FX + 0.2, Y0 - 0.03, WY + 0.4, 0, 6.6)                          # granite base with stores
    f.boxz('d_gtrim', Fx - 0.9, FX + 0.2, Y0 - 0.05, WY + 0.6, 6.4, 7.2)
    for k in range(13):
        y = -17.4 + k * 6.6
        f.boxz('d_shop', Fx - 0.7, Fx - 0.58, y - 2.2, y + 2.2, 0.5, 4.2)
        f.boxz(('d_aw2', 'd_sign2', 'd_sign1')[k % 3], Fx - 0.9, Fx - 0.6, y - 2.4, y + 2.4, 4.4, 5.3)
    HOL = [CY - 17.5, CY, CY + 17.5]
    prev = CY - 29.5
    f.boxz('d_gsten', Fx, FX, Y0 - 0.03, CY - 29.5 + 0.02, 7.2, 27.0) if CY - 29.5 > Y0 else None
    f.boxz('d_gsten', Fx, FX, CY + 29.5, WY, 7.2, 27.0)
    for hy in HOL:                                                          # three arched windows, 60 feet high
        f.boxz('d_gsten', Fx, FX, prev, hy - 4.7, 7.2, 23.4)
        prev = hy + 4.7
        f.prism('d_gsten', [(hy - 4.7, 17.4)] + arc(hy, 17.4, 4.7, 4.7, 14, math.pi, 0) + [(hy + 4.7, 23.4), (hy - 4.7, 23.4)], Fx, FX, axes='yzx')
        P = [(hy - 4.7, 7.6), (hy + 4.7, 7.6), (hy + 4.7, 17.4)] + arc(hy, 17.4, 4.7, 4.7, 14, 0, math.pi)[1:-1] + [(hy - 4.7, 17.4)]
        f.prism('d_shop', P, Fx + 1.6, Fx + 1.8, axes='yzx')
        for q in (-3.1, -1.55, 0, 1.55, 3.1):
            f.boxz('d_gsteel', Fx + 1.45, Fx + 1.62, hy + q - 0.09, hy + q + 0.09, 7.6, 17.4 + math.sqrt(max(0, 4.7 ** 2 - q * q)))
        for z in (10.2, 12.6, 15.0, 17.4):
            f.boxz('d_gsteel', Fx + 1.45, Fx + 1.62, hy - 4.7, hy + 4.7, z - 0.09, z + 0.09)
        a = arc(hy, 17.4, 5.2, 5.2, 14, math.pi, 0)
        for p, q in zip(a, a[1:]):
            f.bar('d_gtrim', (Fx - 0.1, *p), (Fx - 0.1, *q), 0.5)
    f.boxz('d_gsten', Fx, FX, prev, CY + 29.5, 7.2, 23.4)
    for yc in (CY - 26.0, CY - 8.75, CY + 8.75, CY + 26.0):                    # pairs of fluted Doric columns
        for d in (-1.75, 1.75):
            column(f, 'd_gtrim', Fx - 1.5, yc + d, 7.2, 23.4, 1.05, 16)
            for a in range(8):
                aa = math.pi / 2 + a * math.pi / 7
                f.bar('d_gsten3', (Fx - 1.5 + 1.03 * math.cos(aa), yc + d + 1.03 * math.sin(aa), 8.4), (Fx - 1.5 + 0.9 * math.cos(aa), yc + d + 0.9 * math.sin(aa), 22.2), 0.09)
        f.boxz('d_gsten2', Fx - 2.9, Fx, yc - 3.5, yc + 3.5, 7.0, 7.5)
    f.boxz('d_gtrim', Fx - 2.8, FX, CY - 30.2, CY + 30.2, 23.4, 24.6)
    f.boxz('d_gsten', Fx - 2.4, FX, CY - 30.0, CY + 30.0, 24.6, 26.6)
    with placed(f, Fx - 2.45, CY, 0, -90):
        letters(f, 'd_gsten3', 'GRAND CENTRAL TERMINAL', 0, 0, 24.8, 1.7, 0, 0.12)
    f.boxz('d_gtrim', Fx - 3.4, FX, CY - 30.8, CY + 30.8, 26.6, 27.6)
    f.boxz('d_gsten', Fx - 0.6, FX + 1.5, CY - 29.6, CY + 29.6, 27.6, 31.2)
    f.boxz('d_gtrim', Fx - 1.0, FX + 1.8, CY - 30.0, CY + 30.0, 31.2, 32.0)
    for ya, yb in ((Y0, CY - 30.2), (CY + 30.2, WY + 0.2)):
        if yb - ya < 1:
            continue
        f.boxz('d_gtrim', Fx - 0.6, FX, ya, yb, 27.0, 28.0)
        for k in range(max(1, int((yb - ya) / 4.2))):
            y = ya + 2.2 + k * 4.2
            for z in (9.0, 14.4, 20.0):
                f.boxz('d_win', Fx - 0.06, Fx + 0.1, y - 1.0, y + 1.0, z, z + 3.4)
    for k in range(9):                                                       # the west side, on Vanderbilt Avenue
        x = -26 + k * 7.2
        f.boxz('d_win', x, x + 3.6, WY, WY + 0.12, 9, 21)
        f.boxz('d_gtrim', x - 1.8, x - 1.0, WY, WY + 0.5, 7.2, 26)
    f.boxz('d_roofl', FX, -4, Y0 + 0.2, WY, 30.65, 30.8)
    for x, y in ((-22, 0), (-14, 10), (-22, 36), (-12, 50), (-20, 58)):
        f.boxz('d_gsten2', x - 2, x + 2, y - 2, y + 2, 30.8, 33)
        f.boxz('d_gsteel2', x - 1.4, x + 1.4, y - 1.4, y + 1.4, 33, 33.5)
    f.done()

    g = B('g1_glory')                                                       # Mercury, Hercules and Minerva around the clock: 48 feet high, set up in 1914
    gx = Fx - 1.6
    g.boxz('d_gtrim', gx - 0.4, Fx + 2, CY - 8.6, CY + 8.6, 31.9, 33.0)
    g.cyl('d_gtrim', (gx - 0.1, CY, 35.0), (gx + 1.8, CY, 35.0), 2.6, None, 24)
    g.cyl('d_ggilt', (gx - 0.22, CY, 35.0), (gx - 0.1, CY, 35.0), 2.2, None, 24)
    g.cyl('d_lamp', (gx - 0.32, CY, 35.0), (gx - 0.2, CY, 35.0), 1.75, None, 24)
    g.bar('d_iron', (gx - 0.4, CY, 35.0), (gx - 0.4, CY, 36.4), 0.16)
    g.bar('d_iron', (gx - 0.4, CY, 35.0), (gx - 0.4, CY - 0.95, 35.3), 0.18)
    g.lathe('d_gtrim', [(1.0, 37.4), (0.75, 39.6), (0.62, 41.6), (0.95, 43.2), (0.4, 44.2)], 9, gx + 0.8, CY)     # Mercury
    g.ico('d_gtrim', (gx + 0.8, CY, 45.0), 0.62, 2)
    for s in (-1, 1):
        g.bar('d_gtrim', (gx + 0.8, CY + s * 0.15, 45.2), (gx + 0.8, CY + s * 1.0, 45.8), 0.16)
        g.bar('d_gtrim', (gx + 0.8, CY + s * 0.7, 43.0), (gx + 0.5, CY + s * 2.3, 43.8 if s > 0 else 41.8), 0.42)
        g.lathe('d_gtrim', [(1.5, 33.0), (1.35, 34.6), (0.85, 36.4), (1.0, 37.8), (0.35, 38.7)], 9, gx + 0.9, CY + s * 4.4)     # Hercules and Minerva
        g.ico('d_gtrim', (gx + 0.8, CY + s * 4.5, 39.3), 0.6, 2)
        g.bar('d_gtrim', (gx + 0.5, CY + s * 4.4, 35.2), (gx + 0.3, CY + s * 7.8, 33.6), 1.0)
        g.bar('d_gtrim', (gx + 0.8, CY + s * 3.8, 37.6), (gx + 0.6, CY + s * 2.4, 36.8), 0.5)
    eagle(g, 'd_gtrim', gx + 1.0, CY + 2.6, 37.2, 1.3, -1)
    for y in (CY - 28, CY + 28):
        eagle(g, 'd_gtrim', Fx - 0.2, y, 32.0, 1.5, -1)
    g.done()

    # ---------------------------------------------------------------- the street over the tracks, and what the railroad built there
    d = B('d1_deck')
    d.boxz('d_cut', 38, X1, Y0 - 0.02, Y0 + 0.3, -0.7, -0.02)
    d.boxz('d_gsteel2', 38, X1, Y0 + 0.3, WY, -0.7, -0.05)
    d.boxz('d_nasp', 38, X1, Y0, WY, -0.05, 0.02)
    d.boxz('d_walk', 38, X1, Y0, -15.6, 0.0, 0.17)
    for xa, xb in ((38, 77), (83, 143), (150, X1)):
        d.boxz('d_walk', xa, xb, -16, 8.5, 0.0, 0.17)
        d.boxz('d_walk', xa, xb, 35.5, WY, 0.0, 0.17)
    for xa, xb in ((83, 143),):                                              # the garden down the middle of Park Avenue
        d.boxz('d_curb', xa, xb, 18.4, 25.6, 0.0, 0.2)
        d.boxz('d_gmall', xa + 0.4, xb - 0.4, 18.8, 25.2, 0.2, 0.32)
        for k in range(12):
            x = xa + 3 + k * 5
            d.ico(('d_leaf', 'd_leaf2', 'd_leaf')[k % 3], (x, 20.4 + (k % 2) * 3.2, 1.0), 0.9, 1)
    d.done()
    of = B('w1_office')                                                      # a low office and mail building right behind the terminal, until 1960
    bldg(of, 41, 75, -15.6, 60, 24, 'd_gsten2', 'd_win', 4.0, 4.2, 0.5, 0.6, roof='d_roofl')
    of.boxz('d_gtrim', 40.5, 75.5, -16.1, 60.5, 23.6, 24.6)
    of.boxz('d_gtrim', 40.6, 75.4, -16.0, 60.4, 4.6, 5.2)
    of.done()
    for nm, blocks in (('p1_park', ((85, 112, -14, 8, 48, 'd_gbrick'), (116, 142, -14, 8, 55, 'd_gbrick3'))), ('p2_park', ((85, 112, 36, 62, 52, 'd_gbrick2'), (116, 142, 36, 62, 46, 'd_gbrick')))):
        p = B(nm)
        for xa, xb, ya, yb, h, m in blocks:
            bldg(p, xa, xb, ya, yb, h, m, 'd_win', 3.6, 3.3, 0.42, 0.56, roof='d_roofl')
            for z in (7.4, h - 4.4, h):
                p.boxz('d_gtrim', xa - 0.4, xb + 0.4, ya - 0.4, yb + 0.4, z, z + 0.8)
            p.boxz('d_gtrim', xa - 0.06, xb + 0.06, ya - 0.06, yb + 0.06, 0.17, 3.0)
            for k in range(3):
                x = xa + 5 + k * 8
                p.boxz('d_aw2' if m != 'd_gbrick3' else 'd_sign2', x - 1.4, x + 1.4, *((yb, yb + 2.6) if ya < 0 else (ya - 2.6, ya)), 3.0, 3.4)
            p.cyl('d_wood', ((xa + xb) / 2, (ya + yb) / 2, h + 3.4), ((xa + xb) / 2, (ya + yb) / 2, h + 7.2), 2.0, 1.9, 12)
            p.cyl('d_wood', ((xa + xb) / 2, (ya + yb) / 2, h + 7.2), ((xa + xb) / 2, (ya + yb) / 2, h + 8.8), 2.1, 0.2, 12)
            for a in range(4):
                p.bar('d_gsteel', ((xa + xb) / 2 + 1.4 * math.cos(a * 1.571 + 0.78), (ya + yb) / 2 + 1.4 * math.sin(a * 1.571 + 0.78), h), ((xa + xb) / 2 + 1.4 * math.cos(a * 1.571 + 0.78), (ya + yb) / 2 + 1.4 * math.sin(a * 1.571 + 0.78), h + 3.4), 0.2)
        p.done()
    h = B('p3_nyc')                                                          # the New York Central Building, 1929: the avenue drives straight through it
    for ya, yb in ((-15, 11), (33, 60)):
        bldg(h, 151, 174, ya, yb, 58, 'd_gsten', 'd_win', 3.8, 3.2, 0.44, 0.56, roof='d_roofl')
        h.boxz('d_gtrim', 150.6, 174.4, ya - 0.4, yb + 0.4, 57.4, 58.6)
    bldg(h, 151, 174, 11, 33, 58, 'd_gsten', 'd_win', 3.8, 3.2, 0.44, 0.56, z0=16, roof='d_roofl')
    for y in (17, 27):
        h.boxz('under', 150.9, 174.1, y - 3.6, y + 3.6, 0.1, 10)
    h.boxz('d_gsten2', 150.8, 174.2, 11, 13.2, 0, 16)
    h.boxz('d_gsten2', 150.8, 174.2, 20.8, 23.2, 0, 16)
    h.boxz('d_gsten2', 150.8, 174.2, 30.8, 33, 0, 16)
    bldg(h, 153, 172, 3, 41, 128, 'd_gsten', 'd_win', 3.8, 3.0, 0.42, 0.6, z0=58, roof='d_roofl')
    h.boxz('d_gtrim', 152.4, 172.6, 2.4, 41.6, 127, 129)
    h.prism('d_gcop', [(3.0, 129), (41.0, 129), (29, 146), (15, 146)], 153, 172, axes='yzx')
    h.lathe('d_gcop', [(5.2, 146), (5.0, 152), (4.0, 156), (2.0, 161), (0.6, 166), (0.1, 172)], 10, 162.5, CY)
    h.sphere('d_lamp', (162.5, CY, 158.6), 1.6, 10, 6)
    h.done()
    v = B('v1_viaduct')                                                      # 1919: Park Avenue climbs over 42nd Street and around the terminal
    v.boxz('d_gsten2', -42.4, Fx - 0.6, Y0 - 0.03, Y1, 5.4, 6.5)
    v.boxz('d_nasp', -41.6, Fx - 1.0, Y0, Y1, 6.5, 6.56)
    for k in range(11):
        v.boxz('d_gsten2', -42.3, -41.3, -19.4 + k * 8.6, -17.8 + k * 8.6, 0.17, 5.4)
    v.boxz('d_gsten2', -42.6, -42.1, Y0 - 0.03, CY - 7.4, 6.5, 7.5)
    v.boxz('d_gsten2', -42.6, -42.1, CY + 7.4, Y1, 6.5, 7.5)
    v.boxz('d_gsten2', X0, -42.4, CY - 7.4, CY + 7.4, 5.7, 6.5)
    v.boxz('d_nasp', X0, -42.0, CY - 6.6, CY + 6.6, 6.5, 6.56)
    for s in (-1, 1):
        yy = CY + s * 7.2
        v.boxz('d_gsteel', X0, -42.4, yy - 0.2, yy + 0.2, 6.5, 7.4)
        v.boxz('d_gsten2', -62.4, -60.6, yy - 0.8, yy + 0.8, 0.17, 6.5)
        a = arc(-51.8, 2.4, 9.2, 3.1, 14)
        for p, q in zip(a, a[1:]):
            v.bar('d_gsteel', (p[0], yy, p[1]), (q[0], yy, q[1]), 0.5)
        for p in a[1:-1]:
            v.bar('d_gsteel', (p[0], yy, p[1]), (p[0], yy, 5.8), 0.24)
    v.done()

    # ---------------------------------------------------------------- the 1960s: the Pan Am Building, and the tower that was never built
    pa = B('q1_panam')
    O = [(42, 10), (47, -12), (47, -12.1), (71, -12.1), (76, 10), (76, 34), (71, 56.1), (47, 56.1), (42, 34)]
    O = [(42, 8), (48, -12), (70, -12), (76, 8), (76, 36), (70, 56), (48, 56), (42, 36)]
    pa.prism('d_gpan', O, 26, 238, axes='xyz')
    pa.boxz('d_gpan', 40, 78, -15.6, 60, 0.17, 26)
    pa.boxz('d_gpan2', 39.9, 78.1, -15.7, 60.1, 4, 5)
    for k in range(6):
        pa.boxz('d_win', 39.88, 78.12, -15.72, 60.12, 7 + k * 3.1, 8.7 + k * 3.1)
    facade_windows(pa, O, 28, 226, 5.6, 4.4, 'd_win', 0.12, 0.62, 0.5)
    for z0 in (108, 180):
        pa.prism('d_gpan2', [(x + (0.2 if x > 60 else -0.2), y + (0.2 if y > 22 else -0.2)) for x, y in O], z0, z0 + 5, axes='xyz')
    pa.prism('d_gpan', [(x + (0.25 if x > 60 else -0.25), y + (0.25 if y > 22 else -0.25)) for x, y in O], 226, 246, axes='xyz')
    pa.done()
    for nm, txt in (('q2_pan', 'PAN AM'), ('q3_met', 'MetLife')):
        s = B(nm)
        with placed(s, 41.7, CY, 0, -90):
            letters(s, 'd_bulb', txt, 0, 0, 231, 10.5, 0, 0.5)
        s.done()
    t = B('t1_tower')                                                        # Marcel Breuer's 1968 plan: a 55-storey slab standing on the terminal's roof
    xa, xb, ya, yb, z0, z1 = -26.0, 8.0, -19.0, 63.0, 46.0, 290.0
    for (p, q) in (((xa, ya), (xb, ya)), ((xb, ya), (xb, yb)), ((xb, yb), (xa, yb)), ((xa, yb), (xa, ya))):
        quad(t, 'd_sky', [(*p, z0), (*q, z0), (*q, z1), (*p, z1)])
    quad(t, 'd_sky', [(xa, ya, z1), (xb, ya, z1), (xb, yb, z1), (xa, yb, z1)])
    for z in [z0 + k * (z1 - z0) / 30 for k in range(31)]:
        w = 0.7 if z in (z0, z1) else 0.32
        for p, q in (((xa, ya), (xb, ya)), ((xb, ya), (xb, yb)), ((xa, yb), (xa, ya))):
            t.bar('d_gghost2', (*p, z), (*q, z), w)
    for k in range(9):
        y = ya + (yb - ya) * k / 8
        t.bar('d_gghost2', (xa, y, z0), (xa, y, z1), 0.55)
    for k in range(4):
        x = xa + (xb - xa) * k / 3
        t.bar('d_gghost2', (x, ya, z0), (x, ya, z1), 0.55)
    for y in (ya + 6, CY, yb - 6):                                             # the legs that would have come down through the building
        for x in (xa + 3, xb - 3):
            t.bar('d_gghost2', (x, y, 30), (x, y, z0), 1.6)
    t.done()
