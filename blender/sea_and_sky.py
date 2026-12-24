"""The World Trade Center, South Ferry, the whales off Rockaway and the subway-car reef, loaded by build_models.py after neighborhoods2.py.
Metres; X runs along the model, the front edge faces -Y, the street (or the sea) is at z = 0."""

DIO14 = {'d_walu': '#d3d7d9', 'd_walu2': '#7d8b95', 'd_wplz': '#d8d1c3', 'd_wplz2': '#c8c0b0', 'd_wfall': '#cfe3ea', 'd_wvoid': '#22282c', 'd_wbrz': '#5b4a3a', 'd_wconc': '#a9a398', 'd_wbath': '#8c8579', 'd_wpit': '#a88d66', 'd_wrail': '#8b8f92',
         'd_wsphr': '#c79a3f', 'd_wstn': '#ece6d6', 'd_wstn2': '#d9b04a', 'd_wnew': '#e8edef', 'd_wbay': '#33302c', 'd_wtun': '#6a645b', 'd_whale': '#4a5560', 'd_whale2': '#e4e7e6', 'd_wgroov': '#b9c0c2', 'd_wseab': '#b8a27c', 'd_wseab2': '#a8926d',
         'd_wdeep': '#2f6f86', 'd_wdeep2': '#255a70', 'd_wsurf': '#6fa3b5', 'd_wsand': '#e7d8b4', 'd_wfoam': '#eef5f6', 'd_wcor1': '#c9705a', 'd_wcor2': '#d9a24a', 'd_wcor3': '#8a6aa0', 'd_wcor4': '#6f9a6a', 'd_wmus': '#33384a', 'd_wrust': '#8a4a34', 'd_wrust2': '#6e3a2a', 'd_wsilv': '#b9c0c4', 'd_wferry': '#e8762c', 'd_wterm': '#cfd9dc'}
PALETTE.update({k: _lin(v) for k, v in DIO14.items()})


# ---------------- the World Trade Center ----------------
@model('dio_wtc')
def m_dio_wtc():
    """Looking west from Church Street, uptown on the right. True scale. tw_ = 1973 to 2001, pi_ = the cleared pit, me_ = the memorial of 2011.
    The front is cut away to show the 1 train and, deeper, the PATH station (both moved toward you)."""
    r = _random.Random(110)
    X0, X1, Y0, Y1, BOT = -128.0, 128.0, -100.0, 90.0, -26.0
    S = 63.4
    FN, FS = (63.0, 44.0), (-63.0, -44.0)                    # the middles of the North and South Towers
    b = B('base')
    H1 = (FN[0] - 31, FN[0] + 31, FN[1] - 31, FN[1] + 31)
    H2 = (FS[0] - 31, FS[0] + 31, FS[1] - 31, FS[1] + 31)
    for x0, x1, y0, y1 in ((X0, H2[0], Y0, Y1), (H2[0], H2[1], Y0, H2[2]), (H2[0], H2[1], H2[3], Y1), (H2[1], H1[0], Y0, Y1), (H1[0], H1[1], Y0, H1[2]), (H1[0], H1[1], H1[3], Y1), (H1[1], X1, Y0, Y1)):
        b.boxz('d_wplz', x0, x1, y0, y1, -1.2, 0)            # the plaza, with two square holes where the towers stand
        b.boxz('d_wbath', x0, x1, max(y0, -80), y1, -12, -1.2)
    b.boxz('d_wbath', X0, X1, -80, Y1, BOT, -12)
    for z0, z1 in ((-9.0, -7.9), (-14.6, -13.4), (BOT, -21.4)):
        b.boxz('d_wconc', X0, X1, Y0, -80, z0, z1)
    b.boxz('d_wbath', X0, X1, Y0, -80, -13.4, -9.0)
    for i in range(17):
        x = X0 + 4 + i * 15
        b.boxz('d_wrail', x - 0.3, x + 0.3, Y0 + 7, Y0 + 7.6, -7.9, -1.2)
        b.boxz('d_wrail', x - 0.3, x + 0.3, Y0 + 9.6, Y0 + 10.2, -21.4, -14.6)
    for y, z in ((Y0 + 3.2, -7.9), (Y0 + 3.2, -21.4), (Y0 + 16.8, -21.4)):
        for d in (-0.72, 0.72):
            b.boxz('d_rail', X0, X1, y + d - 0.07, y + d + 0.07, z, z + 0.2)
    for i in range(40):                                      # the plaza's paving circles
        a = 2 * math.pi * i / 40
        for R in (24, 31):
            b.box('d_wplz2', R * math.cos(a), R * math.sin(a), 0.01, 0.5, R * 0.13, 0.03, a)
    b.done()

    t = B('tw_towers')
    for (cx, cy), H in ((FN, 417.0), (FS, 415.0)):
        t.boxz('d_walu2', cx - S / 2, cx + S / 2, cy - S / 2, cy + S / 2, -2, H)
        n = 59
        for sgn in (-1, 1):
            for i in range(n):
                q = -S / 2 + (i + 0.5) * S / n
                t.boxz('d_walu', cx + q - 0.28, cx + q + 0.28, cy + sgn * S / 2 - 0.25, cy + sgn * S / 2 + 0.25, 17, H)
                t.boxz('d_walu', cx + sgn * S / 2 - 0.25, cx + sgn * S / 2 + 0.25, cy + q - 0.28, cy + q + 0.28, 17, H)
            for i in range(20):                              # three columns flow together into one, with a pointed arch between
                q = -S / 2 + 0.6 + i * (S - 1.2) / 19
                for ax in (0, 1):
                    f = cy + sgn * S / 2 if ax == 0 else cx + sgn * S / 2
                    if ax == 0:
                        t.boxz('d_walu', cx + q - 0.42, cx + q + 0.42, f - 0.4, f + 0.4, 0, 12)
                        for s in (-1, 1):
                            t.bar('d_walu', (cx + q, f, 11.6), (cx + q + s * 1.35, f, 17.4), 0.6)
                    else:
                        t.boxz('d_walu', f - 0.4, f + 0.4, cy + q - 0.42, cy + q + 0.42, 0, 12)
                        for s in (-1, 1):
                            t.bar('d_walu', (f, cy + q, 11.6), (f, cy + q + s * 1.35, 17.4), 0.6)
        t.boxz('d_win', cx - S / 2 + 1, cx + S / 2 - 1, cy - S / 2 - 0.02, cy + S / 2 + 0.02, 0.1, 9.5)
        t.boxz('d_win', cx - S / 2 - 0.02, cx + S / 2 + 0.02, cy - S / 2 + 1, cy + S / 2 - 1, 0.1, 9.5)
        for z in (27.0, 155.0, 283.0, 404.0):
            t.boxz('d_walu2', cx - S / 2 - 0.35, cx + S / 2 + 0.35, cy - S / 2 - 0.35, cy + S / 2 + 0.35, z, z + 6.5)
        t.boxz('d_walu', cx - S / 2, cx + S / 2, cy - S / 2, cy + S / 2, H, H + 0.6)
    t.boxz('d_walu2', FN[0] - 7, FN[0] + 7, FN[1] - 7, FN[1] + 7, 417.6, 421)
    t.cyl('d_walu', (FN[0], FN[1], 421), (FN[0], FN[1], 470), 2.4, 1.6, 8)
    t.cyl('d_walu', (FN[0], FN[1], 470), (FN[0], FN[1], 527), 1.2, 0.3, 8)
    t.done()
    p = B('tw_plaza')
    bldg(p, -92, -8, 34, 66, 74, 'd_wterm', 'd_win', 3.6, 3.6, faces='sew')      # the hotel between the towers
    p.cyl('d_wplz2', (0, 0, 0), (0, 0, 0.9), 13, None, 40)
    p.cyl('d_wsurf', (0, 0, 0.9), (0, 0, 0.95), 12, None, 40)
    p.cyl('d_nblk', (0, 0, 0.9), (0, 0, 3.0), 4.2, 3.0, 20)
    p.sphere('d_wsphr', (0, 0, 6.6), 4.2, 22, 14)            # Fritz Koenig's Sphere
    for i in range(7):
        a = i * 0.9
        p.cyl('d_wbrz', (3.9 * math.cos(a), 3.9 * math.sin(a), 5.2 + (i % 3) * 1.4), (4.32 * math.cos(a), 4.32 * math.sin(a), 5.2 + (i % 3) * 1.4), 0.7, None, 10)
    for i, (x, y) in enumerate(((-22, -66), (14, -78), (44, -60), (84, -72), (100, -30))):   # coffee carts
        p.boxz('d_nmetal', x - 1.3, x + 1.3, y - 0.8, y + 0.8, 0.5, 2.1)
        p.boxz('d_nwht', x - 1.0, x + 1.0, y - 0.86, y - 0.8, 1.2, 1.9)
        p.cyl(('d_nred', 'd_nblu', 'd_nyel')[i % 3], (x, y, 2.5), (x, y, 3.2), 1.9, 0.08, 8)
        p.cyl('d_nwht', (x, y, 2.0), (x, y, 2.6), 0.05, None, 5)
        for k in range(3):
            person_at(p, x - 1.4 - k * 0.9, y - 1.5 - k * 0.2, 0, ('d_nblu', 'd_nblk', 'd_nwht', 'd_nred')[(i + k) % 4], 1.0)
        person_at(p, x + 0.3, y + 1.2, 0, 'd_nwht', 1.0)
    for i in range(14):                                      # benches and planters
        a = 2 * math.pi * i / 14
        p.box('d_wbrz', 19 * math.cos(a), 19 * math.sin(a), 0.45, 0.7, 3.0, 0.5, a)
        if i % 3 == 0:
            person_at(p, 19 * math.cos(a), 19 * math.sin(a), 0.4, ('d_nblu', 'd_nora', 'd_nblk')[i % 3 - 1], 0.8)
    for x in (100, 106, 112):
        flagpole(p, x, -86, 0, 14)
    p.done()
    u = B('u1_station')                                      # Cortlandt Street on the 1 and 9
    u.boxz('d_wstn', X0 + 40, X1 - 40, Y0 + 6.2, -80, -7.9, -6.85)
    u.boxz('d_nyel', X0 + 40, X1 - 40, Y0 + 6.2, Y0 + 6.6, -6.85, -6.8)
    u.boxz('d_wstn', X0 + 40, X1 - 40, -80.4, -80, -6.8, -1.2)
    u.boxz('d_nblu', X0 + 40, X1 - 40, -80.5, -80.4, -3.4, -2.8)
    for i in range(7):
        x = -72 + i * 24
        u.boxz('d_nblk', x - 3.4, x + 3.4, -80.7, -80.5, -5.4, -4.2)
        letters(u, 'd_nwht', 'CORTLANDT ST', x, -80.76, -5.1, 0.85, 0, 0.06)
        u.boxz('d_bulb', x - 2, x + 2, Y0 + 11, Y0 + 11.5, -1.7, -1.5)
    u.done()
    q = B('ua_path')                                         # the PATH station, seventy feet down
    q.boxz('d_wconc', X0 + 20, X1 - 20, Y0 + 6, Y0 + 13.8, -21.4, -20.25)
    for y in (Y0 + 6, Y0 + 13.4):
        q.boxz('d_nyel', X0 + 20, X1 - 20, y, y + 0.4, -20.25, -20.2)
    for i in range(8):
        x = -98 + i * 28
        q.boxz('d_bulb', x - 3, x + 3, Y0 + 9.6, Y0 + 10.1, -15.1, -14.9)
        q.boxz('d_nblu', x + 10, x + 16, Y0 + 7.1, Y0 + 7.3, -17.4, -16.4)
        letters(q, 'd_nwht', 'PATH', x + 13, Y0 + 7.04, -17.2, 0.85, 0, 0.06)
    q.boxz('d_wstn', X0, X1, -80.3, -80, -21.4, -14.6)
    q.done()
    c = B('pi_pit')                                          # the cleared ground
    for (x0, x1, y0, y1) in (H1, H2):
        c.boxz('d_wpit', x0, x1, y0, y1, -12, -11.6)
        for k in range(5):
            c.boxz('d_wconc', x0, x1, y1 - 0.8, y1, -11.6 + k * 2.3, -11.4 + k * 2.3)
    c.prism('d_wpit', [(H2[0] + 4, -11.6), (H2[1], -11.6), (H2[1], 0)], -30, -22, axes='xzy')   # the ramp
    c.done()
    m = B('me_memorial')
    for (x0, x1, y0, y1) in (H1, H2):
        m.boxz('d_wvoid', x0, x1, y0, y1, -12, -9.2)
        m.boxz('d_wsurf', x0 + 0.6, x1 - 0.6, y0 + 0.6, y1 - 0.6, -9.2, -9.0)
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        m.boxz('d_wvoid', mx - 9, mx + 9, my - 9, my + 9, -9.0, -8.9)
        for i in range(48):                                  # the falls, in ribbons
            for s in (0, 1):
                v = -30.4 + i * 60.8 / 47
                c_ = ('d_wfall', 'd_wfoam')[i % 2]
                e = (y0 + 0.35, y1 - 0.35)[s]
                m.boxz(c_, mx + v - 0.62, mx + v + 0.62, e - 0.2, e + 0.2, -9.0, -0.4)
                e = (x0 + 0.35, x1 - 0.35)[s]
                m.boxz(c_, e - 0.2, e + 0.2, my + v - 0.62, my + v + 0.62, -9.0, -0.4)
        for (a0, a1, b0, b1) in ((x0 - 1.4, x1 + 1.4, y0 - 1.4, y0), (x0 - 1.4, x1 + 1.4, y1, y1 + 1.4), (x0 - 1.4, x0, y0, y1), (x1, x1 + 1.4, y0, y1)):
            m.boxz('d_wbrz', a0, a1, b0, b1, 0, 1.05)        # the bronze edge with the names
            nx = int(max(a1 - a0, b1 - b0) / 2.2)
            for k in range(nx):                              # rows of names, too small to read here
                if a1 - a0 > b1 - b0:
                    m.boxz('d_wsphr', a0 + 1 + k * 2.2, a0 + 2.5 + k * 2.2, (b0 + b1) / 2 - 0.28, (b0 + b1) / 2 + 0.28, 1.05, 1.07)
                else:
                    m.boxz('d_wsphr', (a0 + a1) / 2 - 0.28, (a0 + a1) / 2 + 0.28, b0 + 1 + k * 2.2, b0 + 2.5 + k * 2.2, 1.05, 1.07)
        for k in range(10):                                  # a white rose here and there
            m.sphere('d_nwht', (x0 + 4 + k * 6, y0 - 0.7, 1.25), 0.2, 6, 5)
    m.done()
    w = B('me_trees')                                        # swamp white oaks
    for i in range(26):
        for j in range(18):
            x, y = X0 + 6 + i * 9.6, -92 + j * 10.4
            if r.random() < 0.3 or y < -86:
                continue
            if any(a0 - 5 < x < a1 + 5 and b0 - 5 < y < b1 + 5 for a0, a1, b0, b1 in (H1, H2)):
                continue
            tree(w, x, y, 0, 6.5 + r.random() * 1.8, ('d_leaf', 'd_leaf2', 'd_leaf3')[(i + j) % 3], 2.5)
    w.done()


# ---------------- South Ferry ----------------
@model('dio_southferry')
def m_dio_southferry():
    """The bottom tip of Manhattan, looking south at the harbor, west on the right. Two South Ferry stations: the tight loop of 1905 and,
    under it, the station of 2009. The app pours the water in."""
    X0, X1, Y0, Y1, BOT = -72.0, 72.0, -34.0, 46.0, -27.0
    b = B('base')
    b.boxz('d_wbath', X0, X1, -9.8, 36, BOT, -0.4)
    b.boxz('d_wplz2', X0, X1, Y0, 36, -1.0, 0)
    b.boxz('d_wbath', X0, X1, Y0, -9.8, BOT, -25.6)
    b.boxz('d_wsurf', X0, X1, 36, Y1, -3.4, -2.2)
    b.boxz('d_wbath', X0, X1, 36, Y1, BOT, -3.4)
    for z0, z1 in ((-2.2, -1.0), (-13.0, -11.8)):
        b.boxz('d_wconc', X0, X1, Y0, -9.8, z0, z1)
    for x in (X0 + 0.6, X1 - 0.6):
        b.boxz('d_wbath', x - 0.6, x + 0.6, Y0, -9.8, BOT, -1)
    for d in (-0.72, 0.72):
        for y in (-31.0, -12.8):
            b.boxz('d_rail', X0, X1, y + d - 0.07, y + d + 0.07, -25.6, -25.4)
    for i in range(12):
        x = X0 + 5 + i * 12.2
        b.boxz('d_wrail', x - 0.4, x + 0.4, -34, -33.2, -25.6, -13)
        b.boxz('d_wrail', x - 0.4, x + 0.4, -34, -33.2, -11.8, -2.2)
    b.done()
    o = B('ol_loop')                                         # the old loop: a curve so tight that metal plates slide out to fill the gap
    CX, CY, R = 0.0, 62.0, 90.0
    pt = lambda a, rr: (CX + rr * math.cos(a), CY + rr * math.sin(a))
    N = 40
    A0, A1 = math.radians(-90 - 46), math.radians(-90 + 46)
    for k in range(N):
        a, c = A0 + (A1 - A0) * k / N, A0 + (A1 - A0) * (k + 1) / N
        for d in (-0.72, 0.72):
            o.bar('d_rail', (*pt(a, R + d), -10.5), (*pt(c, R + d), -10.5), 0.14)
        if 5 <= k < N - 5:
            q = [pt(a, R - 1.75), pt(c, R - 1.75), pt(c, R - 6.6), pt(a, R - 6.6)]
            o.prism('d_wstn', q, -11.8, -9.45)
            q2 = [pt(a, R - 1.72), pt(c, R - 1.72), pt(c, R - 2.1), pt(a, R - 2.1)]
            o.prism('d_nyel', q2, -9.45, -9.4)
            wq = [pt(a, R - 6.5), pt(c, R - 6.5), pt(c, R - 6.9), pt(a, R - 6.9)]
            o.prism('d_wstn', wq, -9.45, -2.2)
            wq = [pt(a, R - 6.42), pt(c, R - 6.42), pt(c, R - 6.5), pt(a, R - 6.5)]
            o.prism('d_nblu', wq, -4.4, -3.8)
            if k % 4 == 2:
                x, y = pt((a + c) / 2, R - 6.36)
                with placed(o, x, y, 0, math.degrees((a + c) / 2) + 90):
                    o.boxz('d_nblk', -2.6, 2.6, -0.1, 0.05, -7.6, -6.5)
                    letters(o, 'd_nwht', 'SOUTH FERRY', 0, -0.14, -7.35, 0.72, 0, 0.05)
                x, y = pt((a + c) / 2, R - 4)
                o.box('d_bulb', x, y, -2.45, 2.6, 0.4, 0.2, (a + c) / 2 + math.pi / 2)
    o.done()
    n = B('ne_station')                                      # 2009: an island platform eighty feet down
    n.boxz('d_wnew', X0 + 1.2, X1 - 1.2, -29.2, -14.6, -25.6, -24.4)
    for y in (-29.2, -15.0):
        n.boxz('d_nyel', X0 + 1.2, X1 - 1.2, y, y + 0.4, -24.4, -24.35)
    n.boxz('d_wnew', X0 + 1.2, X1 - 1.2, -10.2, -9.8, -25.6, -13)
    for i in range(11):
        x = -62 + i * 12.4
        n.cyl('d_wrail', (x, -22, -24.4), (x, -22, -13), 0.45, None, 10)
        n.boxz('d_nblk', x + 3, x + 9.4, -22.2, -22.0, -17.6, -16.4)
        letters(n, 'd_nwht', 'South Ferry', x + 6.2, -22.24, -17.3, 0.95, 0, 0.05)
    for i in range(22):                                      # tree-shaped shadows in the glass wall
        x = -66 + i * 6.2
        n.bar('d_walu2', (x, -10.3, -25), (x + 0.5, -10.3, -17), 0.35)
        for s in (-1, 1):
            n.bar('d_walu2', (x + 0.3, -10.3, -20), (x + 0.3 + s * 2.1, -10.3, -15.6), 0.22)
            n.bar('d_walu2', (x + 0.2, -10.3, -22), (x + 0.2 + s * 1.5, -10.3, -18.6), 0.18)
    n.done()
    li = B('nl_lights')
    for i in range(20):
        li.boxz('d_bulb', -66 + i * 7, -62.6 + i * 7, -25.4, -25.1, -13.4, -13.2)
        li.boxz('d_bulb', -66 + i * 7, -62.6 + i * 7, -18.4, -18.1, -13.4, -13.2)
    li.done()
    s = B('sw_stairs')                                       # stairs from the plaza straight down
    for x in (-34, 34):
        for i in range(20):
            s.boxz('d_wconc', x - 9 + i * 0.9, x - 8 + i * 0.9, -27, -23.6, -1.6 - i * 0.55, -1.0 - i * 0.55)
        for y in (-27.2, -23.4):
            s.boxz('d_ngrn', x - 9, x + 3, y - 0.06, y + 0.06, 0, 1.2)
        s.boxz('d_nblk', x - 9, x + 6, -27, -23.6, 0.0, 0.03)
        for y in (-27.2, -23.4):
            s.cyl('d_ngrn', (x - 9, y, 0), (x - 9, y, 2.8), 0.1, None, 6)
            s.sphere('d_lamp', (x - 9, y, 3.1), 0.36, 8, 6)
    s.done()
    f0 = B('f0_old')                                         # the old terminal
    f0.boxz('d_mjade2', -44, 44, 4, 34, 0, 12)
    for i in range(3):
        x = -24 + i * 24
        f0.boxz('d_mjade', x - 9, x + 9, 3.2, 4.2, 0, 15)
        f0.cyl('d_win', (x, 3.1, 8), (x, 3.3, 8), 5.4, None, 20)
        f0.boxz('d_win', x - 5.4, x + 5.4, 3.1, 3.3, 0.4, 8)
    f0.boxz('d_mcream', -44.4, 44.4, 3.6, 34.4, 12, 12.9)
    fsign(f0, 'STATEN ISLAND FERRY', 0, 3.2, 12.9, 40, 2.4, 'd_mjade2', 'd_mgold', 2.4)
    f0.done()
    f1 = B('f1_new')                                         # the terminal of 2005: glass, with tall steel letters
    f1.boxz('d_wterm', -44, 44, 6, 34, 0, 6)
    f1.boxz('d_nglass', -44, 44, 5, 34, 6, 19)
    for i in range(23):
        f1.boxz('d_wrail', -44 + i * 4 - 0.15, -44 + i * 4 + 0.15, 4.8, 5.1, 0, 19)
    f1.boxz('d_shop', -40, 40, 5.8, 6.1, 0.4, 5)
    f1.boxz('d_wrail', -45, 45, 3.6, 34.5, 19, 20)
    letters(f1, 'd_ledo', 'STATEN ISLAND FERRY', 0, 4.6, 20.3, 6.0, 0, 0.5)
    f1.done()
    g = B('green')
    for i, (x, y) in enumerate(((-60, -4), (-52, -14), (-60, -24), (-50, -30), (56, -6), (62, -18), (54, -28), (12, -12), (-10, -14))):
        tree(g, x, y, 0, 6.6 + i % 3, ('d_leaf', 'd_leaf2')[i % 2], 2.3)
    for x in range(-60, 70, 24):
        lamp(g, x, -8, 5.6)
    g.done()


# ---------------- the whales off Rockaway ----------------
def fluke(b, m, x, z, s):
    for q in (-1, 1):
        sheet(b, m, [(x, 0, z), (x - 1.3 * s, q * 2.3 * s, z + 0.1), (x - 2.0 * s, q * 2.4 * s, z + 0.1), (x - 1.2 * s, q * 0.7 * s, z), (x - 1.0 * s, 0, z)], 0.09)


@model('whale')
def m_whale():   # a humpback, about 13 m, nose toward +X
    b = B('whale')
    prof = [(-6.6, 0.16, 0.2, 0.1), (-5.6, 0.36, 0.46, 0.06), (-4.2, 0.72, 0.86, 0), (-2.4, 1.22, 1.3, -0.04), (-0.4, 1.56, 1.6, -0.06), (1.6, 1.62, 1.6, -0.06), (3.4, 1.44, 1.32, -0.02), (4.8, 1.12, 0.96, 0.02), (5.9, 0.72, 0.56, 0.06), (6.5, 0.26, 0.2, 0.08)]
    rings = [[(x, ry * math.cos(2 * math.pi * k / 16), cz + rz * math.sin(2 * math.pi * k / 16)) for k in range(16)] for x, ry, rz, cz in prof]
    for a, c in zip(rings, rings[1:]):
        for k in range(16):
            j = (k + 1) % 16
            low = 9 <= k <= 14
            quad(b, 'd_whale2' if low and a[0][0] > -1 else 'd_whale', [a[k], c[k], c[j], a[j]])
    for i in range(9):                                       # the pleats under the throat
        y = -1.0 + i * 0.25
        b.bar('d_wgroov', (-0.2, y, -1.62 + 0.34 * abs(y)), (4.6, y * 0.66, -0.94 + 0.2 * abs(y)), 0.07)
    for s in (-1, 1):                                        # flippers as long as a car
        sheet(b, 'd_whale2', [(2.6, s * 1.3, -0.6), (1.6, s * 2.6, -1.1), (0.2, s * 4.6, -1.5), (-0.6, s * 5.0, -1.55), (-0.2, s * 4.2, -1.4), (0.7, s * 2.5, -1.05), (1.5, s * 1.3, -0.65)], 0.1)
        b.sphere('d_nblk', (3.7, s * 1.36, 0.06), 0.11, 6, 5)
        for i in range(5):
            b.sphere('d_whale', (4.4 + i * 0.36, s * (0.72 - i * 0.1), 0.78 - i * 0.11), 0.09, 5, 4)
    b.prism('d_whale', [(-2.6, 1.05), (-2.1, 1.72), (-1.1, 1.36)], -0.12, 0.12, axes='xzy')
    fluke(b, 'd_whale', -6.3, 0.12, 1.0)
    b.done()


@model('fish')
def m_fish():   # a menhaden (or, bigger, a sea bass)
    b = B('fish')
    b.sphere('tint', (0, 0, 0), 0.5, 8, 6, 1.0, 0.26, 0.5)
    b.prism('tint', [(-0.42, 0), (-0.78, 0.24), (-0.66, 0), (-0.78, -0.24)], -0.02, 0.02, axes='xzy')
    b.done()


@model('dio_whale')
def m_dio_whale():
    """The sea off Rockaway Beach, cut open. The beach, the boardwalk and the A train are at the back."""
    r = _random.Random(272)
    X0, X1, Y0, Y1, BOT = -96.0, 96.0, -40.0, 76.0, -24.0
    b = B('base')
    relief(b, X0, X1, Y0, 26, 32, 11, lambda x, y: -20.4 + 0.5 * math.sin(x * 0.12 + y * 0.09) + 0.35 * math.sin(x * 0.31) + max(0, y - 6) * 0.35, lambda x, y, z: 'd_wseab' if math.sin(x * 0.11 + 1.3 * math.sin(y * 0.13)) > -0.35 else 'd_wseab2', BOT, 'd_wseab2')
    b.boxz('d_wdeep', X0, X1, 26, 26.4, -8, -0.05)
    b.boxz('d_wdeep2', X0, X1, 26, 26.4, -16, -8)
    b.boxz('d_wseab2', X0, X1, 26, Y1, BOT, -3)
    b.boxz('d_wsurf', X0, X1, 26, 47, -3, 0)
    relief(b, X0, X1, 45, Y1, 24, 8, lambda x, y: min(2.4, (y - 47) * 0.22), lambda x, y, z: 'd_wsand', -3, 'd_wsand')
    for i in range(34):                                      # the line of surf
        x = X0 + 3 + i * 5.7
        b.box('d_wfoam', x, 46.4 + 0.8 * math.sin(i * 0.9), 0.12, 5.4, 0.8, 0.2, 0.1 * math.sin(i))
    b.done()
    s = B('shore')
    s.boxz('d_wood', X0, X1, 59, 62, 2.9, 3.2)               # the boardwalk
    for i in range(33):
        s.boxz('d_wood', X0 + 1 + i * 6, X0 + 1.3 + i * 6, 59, 62, 2, 2.9)
    for i in range(20):                                      # umbrellas
        x, y = r.uniform(X0 + 4, X1 - 4), r.uniform(51, 57)
        z = (y - 47) * 0.22
        s.cyl('d_nwht', (x, y, z), (x, y, z + 2), 0.05, None, 5)
        s.cyl(('d_nred', 'd_nyel', 'd_nblu', 'd_nora', 'd_ngrn')[i % 5], (x, y, z + 1.8), (x, y, z + 2.4), 1.4, 0.08, 8)
        person_at(s, x + 1.2, y, z, ('d_nblu', 'd_nora', 'd_npnk')[i % 3], 0.8)
    x = X0 + 2
    while x < X1 - 12:
        w_ = r.choice((8, 10, 14))
        h = r.choice((7, 8, 9, 16, 22))
        bldg(s, x, x + w_, 64, 69, 2 + h, r.choice(('d_nbrk2', 'd_nbrk4', 'd_mcream', 'd_mstucco', 'd_wterm')), fh=3.2, bay=3, z0=1.5, faces='s')
        x += w_ + r.choice((1.5, 4))
    for i in range(17):                                      # the concrete viaduct of the A
        s.boxz('d_wconc', X0 + 1 + i * 12, X0 + 2.4 + i * 12, 71, 74.4, 1.5, 9.4)
    s.boxz('d_wconc', X0, X1, 70.4, 75, 9.4, 10.6)
    s.done()
    bo = B('boat')                                           # a whale-watching boat
    b2 = bo
    b2.prism('d_nwht', [(-13, -3), (9, -3), (14, 0), (9, 3), (-13, 3)], -0.9, 1.6)
    b2.prism('d_nblu', [(-13.05, -3.05), (9, -3.05), (14.1, 0), (9, 3.05), (-13.05, 3.05)], 0.9, 1.2)
    b2.boxz('d_nwht', -10, 5, -2.4, 2.4, 1.6, 4.0)
    b2.boxz('d_win', -9.4, 4.6, -2.46, 2.46, 2.4, 3.4)
    b2.boxz('d_nwht', -10, 5.6, -2.7, 2.7, 4.0, 4.2)
    b2.boxz('d_nwht', 0.6, 4.2, -1.8, 1.8, 4.2, 6.0)
    b2.boxz('d_win', 0.5, 4.3, -1.86, 1.86, 4.9, 5.6)
    for i in range(26):
        b2.boxz('d_nmetal', -10 + i * 0.6 - 0.03, -10 + i * 0.6 + 0.03, -2.66, -2.6, 4.2, 5.2)
    b2.boxz('d_nmetal', -10, 5.4, -2.68, -2.58, 5.15, 5.25)
    for i in range(16):
        person_at(b2, -9.4 + i * 0.62, -2.1 + (i % 3) * 0.5, 4.2, ('d_nora', 'd_nyel', 'd_nred', 'd_nblu', 'd_ngrn')[i % 5], 0.95)
    for i in range(7):
        person_at(b2, 6 + (i % 4) * 1.1, -1.5 + i * 0.5, 1.6, ('d_nora', 'd_nyel', 'd_nred')[i % 3], 0.95)
    b2.cyl('d_nmetal', (-2, 0, 4.2), (-2, 0, 9), 0.08, None, 5)
    bo.done()


# ---------------- the reef ----------------
@model('dio_reef')
def m_dio_reef():
    """Old subway cars on the bottom of the Atlantic. The cars themselves, the fish and the falling car are added in the app."""
    r = _random.Random(714)
    X0, X1, Y0, Y1, BOT = -100.0, 100.0, -44.0, 44.0, -30.0
    fl = lambda x, y: -24.6 + 0.6 * math.sin(x * 0.09 + y * 0.07) + 0.3 * math.sin(x * 0.27 - y * 0.2)
    b = B('base')
    relief(b, X0, X1, Y0, Y1, 36, 16, fl, lambda x, y, z: 'd_wseab' if math.sin(x * 0.1 + 1.6 * math.sin(y * 0.12)) > -0.35 else 'd_wseab2', BOT, 'd_wseab2')
    b.boxz('d_wdeep', X0, X1, Y1 - 0.4, Y1, -12, -0.05)
    b.boxz('d_wdeep2', X0, X1, Y1 - 0.4, Y1, -27, -12)
    b.done()
    g = B('gr_growth')                                       # what grows once the cars have been there for a while
    for i in range(230):
        x, y = r.uniform(-70, 70), r.uniform(-34, 34)
        z = fl(x, y) + r.choice((0, 0, 0, 3.6))
        k = i % 5
        c = ('d_wcor1', 'd_wcor2', 'd_wcor3', 'd_wcor4', 'd_wmus')[k]
        if k == 4:
            for q in range(3):
                g.ico(c, (x + r.uniform(-0.7, 0.7), y + r.uniform(-0.7, 0.7), z + 0.15), 0.3, 1, 1.3, 0.8, 0.7)
        elif k == 3:
            for q in range(4):
                g.bar(c, (x + q * 0.25, y, z), (x + q * 0.25 + r.uniform(-0.5, 0.5), y + r.uniform(-0.3, 0.3), z + r.uniform(1.2, 2.4)), 0.12)
        else:
            for q in range(4):
                an = r.uniform(0, 6.28)
                g.cyl(c, (x, y, z), (x + 0.8 * math.cos(an), y + 0.8 * math.sin(an), z + r.uniform(0.7, 1.5)), 0.13, 0.28, 6)
    g.done()
    s = B('ss_steel')                                        # stainless steel cars that fell apart within months
    for i in range(7):
        x, y = 62 + r.uniform(-14, 22), -14 + r.uniform(-14, 22)
        z = fl(x, y)
        for k in range(5):
            s.box('d_wsilv', x + r.uniform(-4, 4), y + r.uniform(-3, 3), z + 0.3 + k * 0.28, r.uniform(4, 9), r.uniform(1.4, 2.8), 0.16, r.uniform(0, 3), r.uniform(-0.3, 0.3))
        for k in range(4):
            s.bar('d_wsilv', (x + r.uniform(-4, 4), y + r.uniform(-3, 3), z), (x + r.uniform(-4, 4), y + r.uniform(-3, 3), z + r.uniform(1, 3)), 0.2)
    s.done()
    f = B('bg_barge')                                        # the barge, with a loader that pushes the cars over the side
    f.boxz('d_wrust2', -34, 34, 4, 22, -2.2, 1.6)
    f.boxz('d_wrust', -34.2, 34.2, 3.8, 22.2, 1.0, 1.7)
    f.boxz('d_nyel', 20, 24.6, 10.2, 13.2, 2.4, 5.0)
    f.boxz('d_win', 20.6, 24, 10.1, 13.3, 3.7, 4.7)
    for x in (20.4, 24.2):
        for y in (10, 13.4):
            f.cyl('d_nblk', (x, y - 0.3, 2.3), (x, y + 0.3, 2.3), 0.75, None, 12)
    for y in (11, 12.4):
        f.bar('d_nyel', (20, y, 3.2), (17.4, y, 2.6), 0.3)
    f.boxz('d_wrail', 17.0, 17.4, 9.6, 13.8, 1.9, 3.2)
    for i in range(4):
        person_at(f, 27 + i * 1.6, 8 + i * 2, 1.7, 'd_nora', 1.0)
    f.done()
    d = B('dv_divers')
    for x, y, z, a in ((-30, -26, -15, 20), (-24, -30, -17, -10), (22, -30, -14, 160)):
        with placed(d, x, y, z, a):
            d.cyl('d_nblk', (-0.9, 0, 0), (0.5, 0, 0.15), 0.26, 0.3, 8)
            d.sphere('d_nskin2', (0.8, 0, 0.25), 0.2, 7, 6)
            d.cyl('d_nyel', (-0.4, 0, 0.38), (0.4, 0, 0.46), 0.17, None, 8)
            d.boxz('d_nblu', 0.86, 1.02, -0.16, 0.16, 0.2, 0.36)
            for s_ in (-0.16, 0.16):
                d.cyl('d_nblk', (-0.9, s_, 0), (-1.8, s_ * 2, -0.1), 0.13, 0.1, 6)
                sheet(d, 'd_nora', [(-1.8, s_ * 2 - 0.12, -0.1), (-1.8, s_ * 2 + 0.12, -0.1), (-2.5, s_ * 2 + 0.2, -0.16), (-2.5, s_ * 2 - 0.2, -0.16)], 0.02)
    d.done()
