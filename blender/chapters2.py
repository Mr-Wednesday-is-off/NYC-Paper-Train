"""Staten Island and Queens: St. George, Sandy Ground, Flushing, a flying boat and Louis Armstrong's block. Uses the helpers of chapters.py and seneca.py."""


# ---------------- St. George, Staten Island ----------------
@model('dio_stgeorge')
def m_dio_stgeorge():
    """Where the ferry meets the train. X runs along the shore, the front edge is the harbor; the hill of St. George rises behind."""
    import random
    r = random.Random(1886)
    X0, X1, Y0, Y1, BOT = -110.0, 110.0, -170.0, 92.0, -8.0
    g = lambda x, y: -7.6 if y < -8 else 26.0 * smo(34, 84, y + 6 * math.sin(x * 0.03)) + 0.5 * math.sin(x * 0.1) * math.cos(y * 0.13) * smo(34, 50, y)
    b = B('base')
    b.boxz('d_wmud', X0, X1, Y0, -10, BOT, -5.4)
    b.boxz('d_kwat', X0, X1, Y0, -10, -5.4, -1.6)
    relief(b, X0, X1, -10, Y1, 60, 44, lambda x, y: max(0.0, g(x, y)) if y > -9.9 else 0.0, lambda x, y, z=0: 'd_lot2' if y < 32 else ('d_vgr1', 'd_vgr2', 'd_vgr3')[int(abs(math.sin(x * 0.12) * 6 + math.cos(y * 0.2) * 5)) % 3], BOT)
    for x0, x1 in ((-104, -66), (92, 110)):
        for i in range(int((x1 - x0) / 5)):
            b.cyl('d_kpile', (x0 + i * 5, -10.2, -7), (x0 + i * 5, -10.2, 0.8), 0.5, None, 7)
    b.done()
    sl = B('slips')                                                                       # three slips between racks of piles
    for i in range(4):
        x = -58 + i * 30
        for k in range(12):
            for s in (-1, 1):
                sl.cyl('d_kpile', (x + s * 1.1, -14 - k * 3.6, -7), (x + s * 1.1, -14 - k * 3.6, 3.4 - 0.05 * k), 0.55, None, 6)
        sl.boxz('d_ktim2', x - 1.7, x + 1.7, -56, -13, 1.6, 2.1)
        sl.cyl('d_kpile', (x, -57, -7), (x, -57, 4.4), 1.6, 1.2, 9)
    for i in range(3):
        x = -43 + i * 30
        sl.boxz('d_plank', x - 8, x + 8, -14, -6, 1.6, 2.0)                                # the bridges that let down onto the boat
        for s in (-1, 1):
            sl.boxz('d_nsteel', x + s * 8.4 - 0.4, x + s * 8.4 + 0.4, -13.6, -12.8, 0, 10)
        sl.boxz('d_nsteel', x - 8.8, x + 8.8, -13.6, -12.8, 9.4, 10.3)
    sl.done()
    t = B('terminal')                                                                     # the long ferry house, with the trains behind it
    t.boxz('d_kdeco', -66, 40, -6, 12, 0, 9)
    for i in range(3):
        x = -43 + i * 30
        t.prism('d_kdeco', [(x - 9, 9), (x + 9, 9), (x + 9, 11), (x, 15), (x - 9, 11)], -6.4, 12, axes='xzy')
        t.prism('d_nsteel', [(x - 9.6, 10.7), (x, 15.0), (x + 9.6, 10.7), (x + 9.6, 11.1), (x, 15.5), (x - 9.6, 11.1)], -7, 12.4, axes='xzy')
        t.boxz('under', x - 6.6, x + 6.6, -6.55, -6.3, 2.0, 7.6)
        t.boxz('d_sign1', x - 7, x + 7, -6.8, -6.5, 8.4, 10.2)
        letters(t, 'd_vpick', ('STATEN ISLAND', 'ST. GEORGE', 'NEW YORK')[i], x, -6.86, 8.8, 1.35, 0, 0.08)
    for i in range(26):
        x = -64 + i * 4
        t.boxz('d_win', x - 1.2, x + 1.2, 11.95, 12.1, 3, 6.6)
    t.boxz('d_nsteel', -66.6, 40.6, -6.3, 12.6, 9, 9.3)
    for y0 in (17.0, 27.0):                                                               # platforms and their roofs
        t.boxz('d_kconc', -80, 70, y0, y0 + 4, 0, 1.1)
        for i in range(16):
            t.boxz('d_nsteel', -76 + i * 9.4 - 0.15, -76 + i * 9.4 + 0.15, y0 + 1.85, y0 + 2.15, 1.1, 4.8)
        t.prism('d_kslate', [(y0 - 0.6, 5.2), (y0 + 2, 4.7), (y0 + 4.6, 5.2), (y0 + 4.6, 5.45), (y0 + 2, 4.95), (y0 - 0.6, 5.45)], -78, 68, axes='yzx')
    for y in (14.6, 23.0, 25.4):
        for s in (-0.72, 0.72):
            t.boxz('d_rail', X0, X1, y + s - 0.07, y + s + 0.07, 0.12, 0.28)
        for i in range(140):
            t.boxz('d_tie', X0 + 0.6 + i * 1.57, X0 + 1.0 + i * 1.57, y - 1.25, y + 1.25, 0.0, 0.13)
    for x in (-40, 10):                                                                   # the ramp up over the tracks to the street
        t.boxz('d_nsteel', x - 3, x + 3, 12, 36, 8.2, 9)
        for y in (20, 31):
            t.boxz('d_nsteel', x - 2.6, x - 2.2, y, y + 0.4, 0, 8.2)
            t.boxz('d_nsteel', x + 2.2, x + 2.6, y, y + 0.4, 0, 8.2)
    t.done()
    h = B('town')
    for k in range(34):
        x, y = r.uniform(-104, 104), r.uniform(48, 86)
        if -26 < x < 44 and y < 76:
            continue
        with placed(h, x, y, g(x, y + 2) - 0.3, r.uniform(-12, 12)):
            clapboard(h, r.uniform(7, 9.5), r.uniform(6, 8), 2, r.choice(('d_vclap', 'd_vclap2', 'd_vclap4', 'd_bclap2', 'd_bclap3')), r.choice(('d_vroof', 'd_kslate', 'd_ktile')), porch=k % 3 == 0)
    for k in range(40):
        x, y = r.uniform(-106, 106), r.uniform(42, 90)
        tree(h, x, y, g(x, y), r.uniform(7, 11), ('d_vleaf', 'd_vleaf2')[k % 2], r.uniform(2.4, 3.4))
    h.done()
    bh = B('g1906_hall')                                                                  # Borough Hall, 1906, on the hill above the boats
    z = g(8, 58)
    with placed(bh, 8, 52, z - 1.2, 0):
        bh.boxz('d_kstone', -20, 20, -1, 15, -9, 2.4)
        bldg(bh, -18, 18, 0, 14, 14.5, 'd_kbrk', z0=2.2, fh=5.2, bay=4.5, wf=0.42, hf=0.62)
        for s in (-1, 1):
            bh.boxz('d_kstone', s * 18 - 0.5, s * 18 + 0.5, -0.2, 14.2, 2.2, 14.5)
        bh.prism('d_kslate', [(-0.6, 14.4), (7, 20), (14.6, 14.4)], -18.6, 18.6, axes='yzx')
        for i in range(6):
            column(bh, 'd_kstone', -7.5 + i * 3, -1.3, 2.4, 13.6, 0.5, 8)
        bh.boxz('d_kstone', -9, 9, -2, 0.4, 13.4, 14.8)
        bh.boxz('d_kbrk', -3.6, 3.6, 3.6, 10.4, 14, 34)
        for f in ((0, 3.5), ):
            bh.cyl('d_kplas', (0, 3.62, 30.4), (0, 3.44, 30.4), 2.2, None, 20)
            bh.bar('d_kink', (0, 3.38, 30.4), (0, 3.38, 32), 0.2)
            bh.bar('d_kink', (0, 3.38, 30.4), (1.1, 3.38, 30.9), 0.2)
        bh.boxz('d_kstone', -4.1, 4.1, 3.1, 10.9, 33.6, 34.6)
        bh.lathe('d_ncopper', [(4.8, 34.6), (2.2, 40), (0.2, 45)], 4, 0, 7, 1, 1, math.pi / 4)
    bh.done()


# ---------------- Sandy Ground, Staten Island ----------------
@model('dio_sandy')
def m_dio_sandy():
    """A village of free Black oystermen and farmers. The shore at Prince's Bay, really more than a mile off, is brought in along the front edge."""
    import random
    r = random.Random(1828)
    X0, X1, Y0, Y1, BOT = -84.0, 84.0, -44.0, 44.0, -5.0
    road = lambda x: 9 + 2.5 * math.sin(x * 0.045)
    g = lambda x, y: -4.4 * smo(-17, -26, y + 2.5 * math.sin(x * 0.06)) + 0.35 * math.sin(x * 0.09) * math.cos(y * 0.11) + 1.6 * smo(24, 44, y)
    def mat(x, y, z=0):
        if y + 2.5 * math.sin(x * 0.06) < -13.5:
            return 'd_ksand'
        if abs(y - road(x)) < 2.0 or (abs(x - 30) < 1.4 and -14 < y < road(x)):
            return 'd_ksand'
        return ('d_vgr1', 'd_vgr3', 'd_vgr2')[int(abs(math.sin(x * 0.2) * 7 + math.cos(y * 0.3) * 5)) % 3]
    b = B('base')
    relief(b, X0, X1, Y0, Y1, 70, 40, g, mat, BOT)
    b.boxz('d_kwat', X0 + 0.02, X1 - 0.02, Y0 + 0.02, -17, -3.2, -1.7)
    b.done()
    H = [(-66, 13.5, 0, 7, 5.6, 1, 'd_vclap', 'd_vroof', 1830), (-46, 14, 0, 7.6, 6, 2, 'd_vclap2', 'd_vroof2', 1835), (-28, 13, 0, 7, 5.6, 1, 'd_vclap4', 'd_vroof', 1838), (52, 14, 0, 8, 6, 2, 'd_vclap', 'd_kslate', 1840),
         (68, 13, 0, 7, 5.6, 1, 'd_vclap3', 'd_vroof', 1843), (-56, 2.0, 180, 7, 5.6, 1, 'd_vclap3', 'd_vroof2', 1845), (-12, 14, 0, 8, 6.4, 2, 'd_vclap', 'd_vroof', 1847), (44, 1.5, 180, 7.4, 5.8, 2, 'd_vclap2', 'd_vroof', 1849), (66, 0.6, 180, 7, 5.6, 1, 'd_vclap', 'd_vroof2', 1852), (-36, 1.0, 180, 7, 5.6, 1, 'd_vclap4', 'd_vroof', 1855), (32, 26, 0, 7, 5.6, 2, 'd_vclap3', 'd_kslate', 1860), (-60, 28, 0, 7, 5.6, 1, 'd_vclap2', 'd_vroof', 1862)]
    for i, (x, y, tn, w, d, fl, wl, rf, yr) in enumerate(H):
        h = B(f'g{yr}_{i:02d}')
        with placed(h, x, y, g(x, y + (3 if tn < 90 else -3)), tn):
            clapboard(h, w, d, fl, wl, rf, porch=i % 2 == 1, shut='d_ngrn' if i % 4 == 1 else None)
        h.done()
    z = B('g1854_zion')                                                                   # the A.M.E. Zion church
    with placed(z, 13, 15, g(13, 18), 0):
        clapboard(z, 9, 13, 2, 'd_vclap', 'd_vroof', chim=0, fh=2.7)
        z.boxz('d_vclap', -1.6, 1.6, -0.6, 2.8, 0.2, 12.4)
        z.boxz('d_wood', -0.7, 0.7, -0.7, -0.58, 0.4, 3.0)
        z.boxz('under', -0.6, 0.6, -0.7, -0.58, 9.6, 11.4)
        z.lathe('d_vroof', [(2.5, 12.4), (0.06, 18.6)], 4, 0, 1.1, 1, 1, math.pi / 4)
        z.boxz('d_vpick', -0.07, 0.07, 1.03, 1.17, 18.4, 20)
        z.boxz('d_vpick', -0.45, 0.45, 1.03, 1.17, 19.2, 19.36)
    tombstones(z, 21, 20, 4, 5, g, r)
    picket(z, [(19.8, 18.8), (28.4, 18.8), (28.4, 31), (19.8, 31), (19.8, 18.8)], g, 'd_vpick', 0.8)
    z.done()
    s = B('g1836_berries')                                                                # strawberries, in rows
    for x0, x1, y0, y1 in ((-24, -4, -9, 1), (2, 24, -9, 1), (-78, -66, -8, 3)):
        zz = g((x0 + x1) / 2, (y0 + y1) / 2)
        s.boxz('d_vsoil', x0, x1, y0, y1, zz - 1.2, zz + 0.1)
        for j in range(int((y1 - y0) / 1.25)):
            for i in range(int((x1 - x0) / 0.9)):
                x, y = x0 + 0.5 + i * 0.9, y0 + 0.7 + j * 1.25
                s.ico('d_vrow' if (i + j) % 2 else 'd_vrow2', (x, y, zz + 0.2), 0.34, 1, 1, 0.9, 0.7)
                if (i * 7 + j * 3) % 4 == 0:
                    s.sphere('d_kstraw', (x + 0.16, y - 0.26, zz + 0.24), 0.11, 6, 4)
    s.done()
    w = B('shore')
    w.boxz('d_plank', 27, 33, -34, -13, -0.5, -0.25)
    for i in range(7):
        for sg in (-1, 1):
            w.cyl('d_kpile', (30 + sg * 2.8, -33 + i * 3.2, -4.6), (30 + sg * 2.8, -33 + i * 3.2, 0.5), 0.22, None, 6)
    with placed(w, 44, -13, -0.6, 0):                                                      # an oyster house
        w.boxz('d_vclap5', -4, 4, 0, 6, -1.5, 3.2)
        w.prism('d_vroof', [(-0.5, 3.0), (3, 5.4), (6.5, 3.0), (6.5, 3.25), (3, 5.7), (-0.5, 3.25)], -4.4, 4.4, axes='yzx')
        w.boxz('under', -1.2, 1.2, -0.08, 0.02, 0, 2.3)
        w.boxz('d_sign2', -3.0, 3.0, -0.12, -0.02, 2.45, 3.05)
        letters(w, 'd_vpick', 'OYSTERS', 0, -0.14, 2.52, 0.5, 0, 0.03)
    for k in range(3):
        w.ico('d_koys', (37.5 + k * 1.3, -15 - (k % 2), g(38 + k, -15) + 0.3), 1.0 - k * 0.15, 1, 1.4, 1, 0.8)
    for k in range(120):
        x, y = 38.4 + r.gauss(0, 1.5), -15.3 + r.gauss(0, 0.9)
        w.box('d_kpaper' if k % 3 else 'd_koys', x, y, g(x, y) + max(0.1, 0.9 - 0.4 * math.hypot(x - 38.4, y + 15.3)), 0.24, 0.16, 0.06, r.uniform(0, 3), r.uniform(-0.6, 0.6))
    for k in range(7):
        x, y = 24 - (k % 4) * 1.1, -14.4 - (k // 4)
        w.lathe('d_ktim', [(0.3, g(x, y)), (0.46, g(x, y) + 0.5), (0.4, g(x, y) + 0.5), (0.26, g(x, y) + 0.4)], 9, x, y)
        w.ico('d_koys', (x, y, g(x, y) + 0.5), 0.36, 1, 1, 1, 0.5)
    w.done()
    t = B('trees')
    for k in range(30):
        x, y = r.uniform(-80, 80), r.uniform(30, 42)
        tree(t, x, y, g(x, y), r.uniform(7, 11), ('d_vleaf', 'd_vleaf2', 'd_leaf2')[k % 3], r.uniform(2.3, 3.3))
    for x, y in ((-78, 20), (-20, 22), (40, 20), (78, 22), (78, -6), (0, 24)):
        tree(t, x, y, g(x, y), 8, 'd_vleaf', 2.6)
    t.done()


@model('skiff')
def m_skiff():   # an oysterman in a flat skiff with his long tongs (about 6.5 m)
    b = B('skiff')
    hull = [(-3.2, -0.8), (1.4, -1.05), (3.4, 0), (1.4, 1.05), (-3.2, 0.8)]
    b.prism('tint', hull, 0.0, 0.62, axes='xyz')
    b.prism('d_ktim', [(x * 0.9, y * 0.84) for x, y in hull], 0.62, 0.66, axes='xyz')
    b.ico('d_koys', (-1.6, 0, 0.7), 0.62, 1, 1.4, 0.9, 0.6)
    b.boxz('legs', 0.3, 0.55, -0.2, 0.2, 0.62, 1.45)
    b.cyl('d_cloth2', (0.42, 0, 1.4), (0.42, 0, 2.05), 0.27, 0.2, 7)
    b.sphere('d_nskin4', (0.42, 0, 2.28), 0.16, 7, 6)
    b.cyl('d_vcorn', (0.42, 0, 2.36), (0.42, 0, 2.4), 0.3, None, 9)
    b.cyl('d_vcorn', (0.42, 0, 2.4), (0.42, 0, 2.52), 0.16, 0.14, 8)
    for s in (-1, 1):
        b.bar('d_plank', (0.9 + s * 0.35, -1.0, 4.6), (0.9 - s * 0.35, -1.9, -2.2), 0.07)
        b.bar('d_cloth2', (0.42, s * 0.22, 1.95), (0.9, -0.95 + s * 0.1, 2.3), 0.1)
    b.done()


# ---------------- Flushing, 1657 to 1663 ----------------
@model('dio_flushing')
def m_dio_flushing():
    """A village in the snow, with one house cut open: the room where thirty neighbors signed. John Bowne's house (1661) comes later, on the right."""
    import random
    r = random.Random(1657)
    X0, X1, Y0, Y1, BOT = -40.0, 40.0, -20.0, 30.0, -3.5
    path = lambda x: -8 + 1.5 * math.sin(x * 0.12)
    g = lambda x, y: 0.4 * math.sin(x * 0.12) * math.cos(y * 0.15) * min(1, abs(y - 3) / 8) + 1.6 * smo(16, 30, y)
    b = B('base')
    relief(b, X0, X1, Y0, Y1, 44, 30, g, lambda x, y, z=0: 'd_kcob' if abs(y - path(x)) < 1.3 else ('d_ksnow' if int(abs(math.sin(x * 0.3) * 6 + math.cos(y * 0.4) * 5)) % 3 else 'd_ksnow2'), BOT)
    b.done()
    h = B('hart')                                                                         # Edward Hart's house. Nobody knows what it looked like
    h.boxz('d_kstone', -12.2, 6.2, -0.2, 10.2, -0.8, 0.2)
    h.boxz('d_kfloor', -12, 6, 0, 10, 0.2, 0.34)
    h.boxz('d_vclap5', -12, -11.7, 0, 10, 0.3, 4.2)
    h.boxz('d_vclap5', 5.7, 6, 0, 10, 0.3, 4.2)
    h.boxz('d_kplas', -12, 6, 9.7, 10, 0.3, 4.2)
    for x in (-12, 5.75):
        h.prism('d_vclap5', [(0, 4.2), (5, 9.0), (10, 4.2)], x, x + 0.25, axes='yzx')
    h.prism('d_ksnow', [(10.5, 3.85), (5, 9.0), (5, 9.4), (10.5, 4.25)], -12.5, 6.5, axes='yzx')
    h.prism('d_ksnow', [(3.4, 7.5), (5, 9.0), (5, 9.4), (3.4, 7.9)], -12.5, 6.5, axes='yzx')
    for i in range(7):                                                                    # rafters and the big ceiling beams
        x = -11.4 + i * 2.8
        h.boxz('d_ktim2', x - 0.14, x + 0.14, 0, 9.8, 3.95, 4.25)
    h.boxz('d_ktim2', -12, 6, -0.05, 0.2, 3.95, 4.3)
    for x in (-12, 5.75):
        h.boxz('d_ktim2', x, x + 0.25, -0.05, 0.2, 0.3, 4.0)
    h.boxz('d_kbrk3', -11.7, -9.6, 3, 7, 0.3, 11)                                          # the hearth
    h.boxz('under', -9.7, -9.55, 3.6, 6.4, 0.34, 2.0)
    h.boxz('d_ktim2', -9.7, -9.3, 3.2, 6.8, 2.1, 2.35)
    for x in (-5, 1):
        h.boxz('d_sky', x - 0.6, x + 0.6, 9.6, 9.72, 1.5, 2.9)
        h.boxz('d_ktim2', x - 0.04, x + 0.04, 9.55, 9.7, 1.5, 2.9)
        h.boxz('d_ktim2', x - 0.6, x + 0.6, 9.55, 9.7, 2.17, 2.23)
    h.boxz('d_ktim', -4.6, -0.6, 3.6, 5.4, 1.12, 1.26)                                     # the table, the letter, the ink, two candles
    for x in (-4.4, -0.8):
        for y in (3.8, 5.2):
            h.boxz('d_ktim2', x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0.34, 1.12)
    h.boxz('d_kpaper', -3.0, -2.1, 3.9, 5.0, 1.26, 1.29)
    for q in range(8):
        h.boxz('d_kink', -2.92, -2.2 - (q % 3) * 0.12, 4.86 - q * 0.09, 4.89 - q * 0.09, 1.29, 1.295)
    h.lathe('d_kink', [(0.1, 1.26), (0.1, 1.4), (0.05, 1.44)], 7, -1.8, 4.7)
    for x, y in ((-4.0, 4.9), (-1.1, 4.0)):
        h.cyl('d_kgold', (x, y, 1.26), (x, y, 1.32), 0.14, None, 8)
        h.cyl('d_kpaper', (x, y, 1.3), (x, y, 1.62), 0.045, None, 6)
        h.cyl('d_lamp', (x, y, 1.62), (x, y, 1.8), 0.05, 0.01, 6)
    h.boxz('d_ktim', -7.4, -6.7, 6.6, 9.4, 0.34, 0.85)
    h.boxz('d_ktim', 2.8, 5.4, 8.8, 9.5, 0.34, 2.6)
    for q in range(5):
        h.cyl('d_kgold' if q % 2 else 'd_kstone', (3.1 + q * 0.5, 9.0, 1.5), (3.1 + q * 0.5, 9.0, 1.8), 0.13, None, 7)
    h.done()
    fi = B('fire')
    for a in range(4):
        fi.cyl('flame', (-10.0, 4.4 + a * 0.4, 0.5), (-10.0, 4.5 + a * 0.35, 1.5 - (a % 2) * 0.3), 0.22, 0.02, 6)
    for a in range(3):
        fi.cyl('d_vbark', (-10.4, 4.3 + a * 0.5, 0.45), (-9.7, 4.5 + a * 0.5, 0.5), 0.12, None, 6)
    fi.done()
    v = B('village')
    for x, y, w, d, wl, tn in ((-30, 4, 7, 6, 'd_vclap3', 6), (-27, 19, 7.4, 6, 'd_vclap2', -4), (-6, 20, 7, 6, 'd_vclap5', 0), (12, 21, 6.6, 5.6, 'd_vclap3', 4), (32, 19, 7, 6, 'd_vclap2', -6)):
        with placed(v, x, y, g(x, y + 2), tn):
            clapboard(v, w, d, 1, wl, 'd_ksnow')
    for k in range(20):
        x, y = r.uniform(-38, 38), r.uniform(26, 29)
        v.cyl('d_vbark', (x, y, g(x, y)), (x, y, g(x, y) + r.uniform(4, 6)), 0.2, 0.05, 5)
        for a in range(5):
            aa = a * 1.26 + x
            v.bar('d_vbark', (x, y, g(x, y) + 2.4 + a * 0.4), (x + 1.4 * math.cos(aa), y + 1.0 * math.sin(aa), g(x, y) + 3.8 + a * 0.5), 0.08)
    for x, y in ((-36, -14), (-20, -14), (30, -15), (37, 4), (-14, 14)):
        v.cyl('trunk', (x, y, g(x, y)), (x, y, g(x, y) + 1), 0.22, None, 5)
        for k in range(3):
            v.cyl('d_vleaf', (x, y, g(x, y) + 0.8 + k * 1.4), (x, y, g(x, y) + 3.0 + k * 1.4), 1.9 - k * 0.45, 0.1, 8)
            v.cyl('d_ksnow', (x, y, g(x, y) + 1.6 + k * 1.4), (x, y, g(x, y) + 3.1 + k * 1.4), 1.2 - k * 0.3, 0.05, 8)
    rail_fence(v, [(-39, -3), (-16, -3)], g)
    v.done()
    w = B('g1661_bowne')                                                                  # the Bowne House, which still stands
    with placed(w, 24, 1.5, g(24, 4), 0):
        clapboard(w, 13, 7, 1, 'd_vclap', 'd_ksnow', chim=1, fh=3.0)
        for x in (-3.4, 0, 3.4):
            w.boxz('d_vclap', x - 0.8, x + 0.8, 0.8, 3.2, 3.4, 5.0)
            w.boxz('d_win', x - 0.5, x + 0.5, 0.72, 0.82, 3.7, 4.7)
            w.prism('d_ksnow', [(x - 1.0, 4.95), (x, 5.8), (x + 1.0, 4.95)], 0.6, 3.6, axes='xzy')
    w.done()


# ---------------- the flying boats, 1940 ----------------
@model('clipper')
def m_clipper():   # the Boeing 314: 46 m from wing to wing, 32 m long, nose toward +X; it sits in the water at height 0
    b = B('clipper')
    S = [(-15.8, 0.25, 4.6, 5.2), (-12, 0.8, 3.0, 5.6), (-6, 1.5, 0.4, 5.9), (0, 1.85, -1.0, 6.0), (6, 1.9, -1.2, 6.0), (11, 1.7, -0.9, 5.6), (14.4, 1.0, 0.4, 4.4), (15.9, 0.15, 2.0, 2.8)]
    rings = []
    for x, w, z0, z1 in S:
        m = (z0 + z1) / 2
        rings.append([b.bm.verts.new((x, y * w, z)) for y, z in ((0, z0), (-0.85, z0 + (m - z0) * 0.5), (-1, m), (-0.8, z1 - (z1 - m) * 0.3), (0, z1), (0.8, z1 - (z1 - m) * 0.3), (1, m), (0.85, z0 + (m - z0) * 0.5))])
    for A, C in zip(rings, rings[1:]):
        for k in range(8):
            f = b.bm.faces.new([A[k], A[(k + 1) % 8], C[(k + 1) % 8], C[k]][::-1])
            f.material_index = b._mi('d_kalum' if k not in (0, 7) else 'd_kalum2')
    b.bm.faces.new(rings[0]).material_index = b._mi('d_kalum')
    b.bm.faces.new(rings[-1][::-1]).material_index = b._mi('d_kalum')
    for s in (-1, 1):
        for i in range(11):
            x = -5 + i * 1.45
            b.boxz('d_win', x - 0.3, x + 0.3, *sorted((s * 1.72, s * 1.95)), 2.3, 2.85)
        b.boxz('d_win', 10.6, 12.6, *sorted((s * 1.2, s * 1.62)), 4.0, 4.7)
        w = [(6.4, 0), (4.6, s * 23), (2.4, s * 23), (-0.6, 0)]                              # wing
        b.prism('d_kalum', w[::s], 6.0, 6.7, axes='xyz')
        b.prism('d_kalum2', [(3.4, s * 1.2), (3.4, s * 5.4), (-2.0, s * 5.4), (-2.0, s * 1.2)][::s], 0.3, 0.9, axes='xyz')   # the stub wing in the water, where passengers step off
        for y in (5.6, 11.4):
            b.cyl('d_kalum2', (3.2, s * y, 6.35), (7.6, s * y, 6.35), 0.95, 0.85, 10)
            b.cyl('d_kink', (7.6, s * y, 6.35), (7.9, s * y, 6.35), 0.5, 0.2, 8)
        b.prism('d_kalum', [(-12.4, s * 0.3), (-13.2, s * 7.6), (-15.4, s * 7.6), (-15.8, s * 0.3)][::s], 5.6, 5.9, axes='xyz')
        b.prism('d_kalum', [(-12.6, 4.8), (-15.9, 4.8), (-16.2, 9.6), (-14.2, 9.6)], s * 5.0 - 0.14, s * 5.0 + 0.14, axes='xzy')
        letters(b, 'd_kpan', 'PAN AMERICAN AIRWAYS SYSTEM', 1.8, s * -1.98, 3.75, 0.95, 0 if s > 0 else 180, 0.06)
    b.prism('d_kalum', [(-12.2, 5.4), (-15.9, 5.4), (-16.4, 10.4), (-14.2, 10.4)], -0.16, 0.16, axes='xzy')
    b.done()


@model('dio_clipper')
def m_dio_clipper():
    """The Marine Air Terminal on Bowery Bay. X runs along the shore, the front edge is the water where the flying boats land."""
    import random
    r = random.Random(1940)
    X0, X1, Y0, Y1, BOT = -150.0, 150.0, -130.0, 76.0, -8.0
    b = B('base')
    b.boxz('d_wmud', X0, X1, Y0, -20, BOT, -6)
    b.boxz('d_kwat', X0, X1, Y0, -20, -6, -2.0)
    b.boxz('d_kconc', X0, X1, -21, -19.2, BOT, 0.5)
    flat(b, X0, X1, -20, Y1, BOT, lambda x, y, z=0: 'd_kconc' if y < -6 or math.hypot(x, (y - 60) * 1.15) < 26 or abs(x) < 6 else ('d_vgr1' if int(x / 9 + y / 7) % 2 else 'd_vgr2') if y < 50 else 'd_nasp', 60, 24)
    b.done()
    t = B('terminal')
    def ring(m, ro, z0, z1, seg=40):
        t.cyl(m, (0, 24, z0), (0, 24, z1), ro, None, seg)
    ring('d_kdeco', 22, 0, 7.2)
    ring('d_kdeco2', 22.3, 6.3, 7.0)
    ring('d_kdeco', 15, 7.2, 13.2)
    ring('d_kdeco2', 15.25, 12.3, 12.9)
    ring('d_kslate', 14.4, 13.2, 13.8)
    ring('d_kglass', 6, 13.8, 15.0, 24)
    for a in range(36):                                                                   # the frieze: golden flying fish on blue
        aa = a * math.pi / 18
        cx, cy = 15.3 * math.cos(aa), 24 + 15.3 * math.sin(aa)
        t.box('d_kpan', cx, cy, 11.1, 0.2, 2.5, 1.9, aa)
        c, s = math.cos(aa), math.sin(aa)
        q = lambda u, z: (cx + c * 0.16 - s * u, cy + s * 0.16 + c * u, z)
        quad(t, 'd_kfish', [q(-0.95, 11.1), q(0.0, 10.75), q(0.8, 11.15), q(0.0, 11.4)])
        quad(t, 'd_kfish', [q(0.1, 11.3), q(-0.35, 11.95), q(-0.6, 11.9), q(-0.3, 11.2)])
    for a in range(22):
        aa = a * math.pi / 11
        if abs(math.sin(aa) + 1) > 0.05:
            t.box('d_glass', 22.02 * math.cos(aa), 24 + 22.02 * math.sin(aa), 3.6, 0.2, 3.0, 3.6, aa)
    for s in (-1, 1):
        t.boxz('d_kdeco', *sorted((s * 20, s * 46)), 15, 33, 0, 6.4)
        t.boxz('d_kdeco2', *sorted((s * 20, s * 46.2)), 14.8, 33.2, 5.4, 6.0)
        for i in range(5):
            t.boxz('d_glass', *sorted((s * (24 + i * 4.4), s * (27 + i * 4.4))), 14.9, 15.05, 1.4, 4.6)
    t.boxz('d_kdeco', -8, 8, -2, 8, 0, 8.4)                                                # the water-side entrance
    t.boxz('d_glass', -5, 5, -2.12, -1.95, 0.4, 6.4)
    t.boxz('d_kdeco2', -8.2, 8.2, -2.2, 8, 7.4, 8.1)
    letters(t, 'd_kpan', 'MARINE AIR TERMINAL', 0, -2.26, 8.8, 1.7, 0, 0.2)
    t.done()
    d = B('dock')
    d.boxz('d_plank', -2.2, 2.2, -58, -19, -0.6, -0.2)
    d.boxz('d_plank', -26, 26, -61, -57, -0.9, -0.5)
    for i in range(12):
        for s in (-1, 1):
            d.cyl('d_kpile', (s * 2.1, -21 - i * 3.3, -7), (s * 2.1, -21 - i * 3.3, 0.7), 0.2, None, 6)
    for s in (-1, 1):
        d.bar('d_nwht', (s * 2.1, -21, 0.7), (s * 2.1, -57, 0.6), 0.08)
    d.done()
    h = B('hangar')
    for x0, x1 in ((-142, -84), (84, 142)):
        m = (x0 + x1) / 2
        w = (x1 - x0) / 2
        h.prism('d_kalum2', [(m + w * math.cos(a * math.pi / 14), 7 + 12 * math.sin(a * math.pi / 14)) for a in range(15)] + [(x0, 0), (x1, 0)], 12, 50, axes='xzy')
        h.prism('d_kglass', [(m + (w - 3) * math.cos(a * math.pi / 14), 6.4 + 10 * math.sin(a * math.pi / 14)) for a in range(15)] + [(x0 + 3, 0.2), (x1 - 3, 0.2)], 11.8, 12.1, axes='xzy')
        for i in range(8):
            h.boxz('d_nsteel', x0 + 4 + i * (2 * w - 8) / 7 - 0.2, x0 + 4 + i * (2 * w - 8) / 7 + 0.2, 11.6, 11.85, 0, 12)
        letters(h, 'd_kpan', 'PAN AMERICAN' if x0 < 0 else 'LA GUARDIA FIELD', m, 11.5, 14.4, 3.0, 0, 0.2)
    for x, y in ((-64, 30), (-56, 44), (60, 30), (68, 42), (-70, 8), (72, 6)):
        tree(h, x, y, 0, 8, 'd_vleaf', 2.8)
    flagpole(h, -14, -8, 0, 16)
    flagpole(h, 14, -8, 0, 16)
    h.done()


# ---------------- 107th Street, Corona ----------------
@model('dio_satchmo')
def m_dio_satchmo():
    """Louis and Lucille Armstrong's block in Corona, Queens, in the 1950s and 60s. The street runs along X; the houses face you."""
    import random
    r = random.Random(1943)
    X0, X1, Y0, Y1, BOT = -40.0, 40.0, -22.0, 24.0, -2.5
    b = B('base')
    flat(b, X0, X1, Y0, Y1, BOT, lambda x, y, z=0: 'd_nasp' if -15.5 < y < -5 else 'd_nwalk' if y < 0.5 else 'd_vgr1', 40, 46)
    for y in (-5, -15.6):
        b.boxz('d_kconc', X0, X1, y - 0.1, y + 0.2, -0.3, 0.18)
    b.done()
    h = B('house')                                                                        # number 34-56: two stories, brick front, a stoop and an awning
    h.boxz('d_kbrk', -5.2, 5.2, 4, 17, 0, 7.6)
    h.boxz('d_kstone', -5.35, 5.35, 3.85, 17.1, 0, 0.9)
    h.boxz('d_kplas', -5.5, 5.5, 3.6, 17.3, 7.4, 8.1)
    for z in (1.9, 4.9):
        for x in (-3.4, 0.2) if z < 3 else (-3.4, 0, 3.4):
            h.boxz('d_win', x - 0.95, x + 0.95, 3.9, 4.02, z, z + 1.8)
            h.boxz('d_kplas', x - 1.1, x + 1.1, 3.94, 4.0, z - 0.16, z + 1.96)
            h.boxz('d_kplas', x - 0.04, x + 0.04, 3.84, 4.0, z, z + 1.8)
    h.boxz('d_nred', 2.7, 4.3, 3.88, 4.02, 1.25, 3.6)
    h.prism('d_ngrn', [(3.9, 4.3), (2.2, 3.7), (2.2, 3.55), (3.9, 4.12)], 2.2, 4.8, axes='yzx')
    for i in range(6):
        h.boxz('d_nstoop', 2.3, 4.7, 4 - 0.42 * (6 - i), 4.0, 0, 1.2 * (i + 1) / 6)
    for x in (2.2, 4.8):
        h.boxz('d_kbrk3', x - 0.16, x + 0.16, 1.4, 4, 0, 1.6)
        h.boxz('d_kstone', x - 0.22, x + 0.22, 1.3, 4, 1.6, 1.75)
    h.boxz('d_kbrk3', -5.2, 1.6, 0.7, 1.0, 0, 0.9)
    for i in range(12):
        h.ico('d_vleaf2' if i % 2 else 'd_vleaf', (-4.9 + i * 0.55, 1.5, 0.7), 0.5, 1)
        if i % 3 == 0:
            h.sphere('d_kpink', (-4.8 + i * 0.55, 1.05, 1.05), 0.16, 6, 4)
    h.done()
    n = B('neighbors')
    x = 6.6
    walls = ('d_vclap4', 'd_kbrk2', 'd_vclap', 'd_kbrk3', 'd_bclap2', 'd_vclap2')
    k = 0
    for s in (1, -1):
        x = 7.6
        while x < 34:
            w = r.uniform(8.2, 9.4)
            with placed(n, s * (x + w / 2 - 0.4), 5, 0, 0):
                clapboard(n, w - 1.8, 11, 2, walls[k % 6], ('d_kslate', 'd_vroof', 'd_ktile')[k % 3], porch=True, fh=2.8)
            x += w
            k += 1
    for x in (-32, -19, -7.5, 9, 21, 33):
        n.cyl('d_vbark', (x, -3.4, 0), (x, -3.4, 4.6), 0.22, 0.15, 6)
        for q in range(4):
            a = q * 1.57 + x
            n.ico('d_vleaf' if q % 2 else 'd_vleaf2', (x + 1.1 * math.cos(a), -3.4 + 1.0 * math.sin(a), 5.6 + 0.5 * (q % 2)), 1.6, 1)
    for x in (-26, 14):
        lamp(n, x, -4.4, 6.4)
    hydrant(n, -12, -4.2)
    n.done()
    tr = B('truck')                                                                       # the ice cream truck
    with placed(tr, 0, 0, 0, 0):
        tr.boxz('d_kice', -3.0, 1.7, -1.1, 1.1, 0.55, 3.0)
        tr.boxz('d_kice', 1.7, 3.1, -1.05, 1.05, 0.55, 1.7)
        tr.boxz('d_win', 1.72, 2.5, -1.08, 1.08, 1.75, 2.5)
        tr.boxz('d_kice', 1.6, 2.4, -1.1, 1.1, 2.5, 2.75)
        tr.boxz('d_kpan', -3.03, 3.12, -1.13, 1.13, 0.95, 1.2)
        tr.boxz('under', -1.9, 0.6, 1.08, 1.16, 1.5, 2.5)
        tr.boxz('d_nwht', -2.0, 0.7, 1.1, 1.6, 1.4, 1.5)
        letters(tr, 'd_nred', 'ICE CREAM', -0.6, 1.14, 2.56, 0.42, 180, 0.04)
        letters(tr, 'd_nred', 'ICE CREAM', -0.6, -1.14, 1.8, 0.7, 0, 0.04)
        tr.cyl('d_kfloor', (-2.2, 0, 3.0), (-2.2, 0, 3.7), 0.05, 0.42, 9)
        tr.sphere('d_kpink', (-2.2, 0, 3.9), 0.46, 9, 7)
        for x in (-2.0, 2.0):
            for s in (-1, 1):
                tr.cyl('d_kink', (x, s * 0.95, 0.42), (x, s * 1.18, 0.42), 0.42, None, 12)
                tr.cyl('d_kalum', (x, s * 1.18, 0.42), (x, s * 1.21, 0.42), 0.2, None, 8)
    tr.done()
    p = B('pops')                                                                         # the man on the top step, trumpet up
    p.boxz('legs', -0.2, 0.35, -0.6, 0.0, 0.0, 0.28)
    p.boxz('legs', -0.2, 0.35, -0.72, -0.5, -0.45, 0.2)
    p.cyl('d_nwht', (0.08, 0.05, 0.1), (0.08, 0.0, 0.85), 0.3, 0.23, 8)
    p.sphere('d_nskin4', (0.08, -0.03, 1.08), 0.19, 8, 7)
    p.sphere('d_kink', (0.08, 0.03, 1.14), 0.19, 8, 6, 1, 1, 0.9)
    for s in (-1, 1):
        p.bar('d_nwht', (0.08 + s * 0.24, 0, 0.75), (0.08 + s * 0.12, -0.42, 0.92), 0.12)
    p.cyl('d_kgold', (0.08, -0.2, 1.04), (0.08, -0.95, 1.22), 0.03, 0.035, 7)
    p.cyl('d_kgold', (0.08, -0.95, 1.22), (0.08, -1.2, 1.28), 0.04, 0.16, 10)
    p.boxz('d_kgold', 0.05, 0.11, -0.62, -0.42, 1.0, 1.16)
    p.done()
