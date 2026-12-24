"""More miniatures, loaded by build_models.py (it shares that file's palette, B class and helpers).
Metres; X runs along the model, the front edge faces -Y, the street is at z = 0."""

DIO12 = {'d_nsteel': '#5b6f62', 'd_nsteel2': '#465a4e', 'd_nsteel3': '#77897c', 'd_narm': '#a5533a', 'd_narm2': '#8d432e', 'd_nstone': '#e3d8c2', 'd_ncopper': '#7fae9c', 'd_nglass': '#a9c4c9', 'd_nmetal': '#8f979b', 'd_nroof': '#6f7478',
         'd_nyel': '#f2c230', 'd_nora': '#e6792b', 'd_nred': '#c8352b', 'd_ngrn': '#2f7d4f', 'd_nblu': '#2f6fb0', 'd_npur': '#6b4a9a', 'd_npnk': '#e58aa5', 'd_nwht': '#f7f5ee', 'd_nblk': '#26272a', 'd_ntan': '#d6bd96', 'd_ncrm': '#efe3c8',
         'd_nshin': '#cfc6b4', 'd_npick': '#fbfaf6', 'd_nslat': '#4c5358', 'd_nbrk1': '#b5674a', 'd_nbrk2': '#c98a5e', 'd_nbrk3': '#8e5443', 'd_nbrk4': '#d2b48c', 'd_nbread': '#d59a4c', 'd_nham': '#b5483d', 'd_nchee': '#eec95e', 'd_nice': '#dfeaf0',
         'd_npool': '#3d86c6', 'd_nrock': '#8d8578', 'd_nrock2': '#a59c8d', 'd_nasp': '#6d6a66', 'd_nwalk': '#cfc7b8', 'd_nfield': '#a7b36f', 'd_nblos': '#f3d9df', 'd_nflag1': '#2f8a4a', 'd_nflag2': '#f6f2e6', 'd_nflag3': '#c4362c'}
PALETTE.update({k: _lin(v) for k, v in DIO12.items()})
import random as _random


def nyc_el(b, a, c, zt=9.0, tracks=3, step=14.5, half=6.4, skip=()):
    """An elevated line along X from a to c, centred on y = 0, rail tops at zt: Dual Contracts steel, open to the sky between the ties."""
    zd = zt - 0.55
    w = tracks * 1.95 + 0.6
    n = max(1, int(round((c - a) / step)))
    for i in range(n + 1):
        x = a + (c - a) * i / n
        if any(p <= x <= q for p, q in skip):
            continue
        for s in (-1, 1):                                    # latticed columns that spread at the top like brackets
            b.box('d_nsteel', x, s * half, zd / 2 - 0.6, 0.55, 0.55, zd - 1.2)
            b.box('d_nstone', x, s * half, 0.3, 1.0, 1.0, 0.6)
            b.bar('d_nsteel', (x, s * half, zd - 3.4), (x, s * (half - 2.4), zd - 1.3), 0.3)
            b.bar('d_nsteel', (x - 2.6, s * half, zd - 1.1), (x, s * half, zd - 3.0), 0.24)
            b.bar('d_nsteel', (x + 2.6, s * half, zd - 1.1), (x, s * half, zd - 3.0), 0.24)
        b.box('d_nsteel2', x, 0, zd - 0.95, 0.5, 2 * half + 0.5, 1.1)
    for s in (-1, 1):                                        # the side girders with their stiffeners
        b.boxz('d_nsteel', a, c, s * w - 0.12, s * w + 0.12, zd - 1.2, zd + 0.1)
        m = int((c - a) / 2.4)
        for i in range(m + 1):
            x = a + (c - a) * i / m
            b.box('d_nsteel3', x, s * (w + 0.14), zd - 0.55, 0.14, 0.12, 1.2)
        b.boxz('d_nsteel3', a, c, s * (w + 1.0) - 0.05, s * (w + 1.0) + 0.05, zt + 0.55, zt + 0.65)
        b.boxz('d_plank', a, c, s * (w + 0.55) - 0.45, s * (w + 0.55) + 0.45, zd + 0.02, zd + 0.12)
        for i in range(int((c - a) / 3.6) + 1):
            b.box('d_nsteel3', a + i * 3.6, s * (w + 1.0), zt + 0.05, 0.1, 0.1, 1.1)
    for y in range(tracks):
        yy = (y - (tracks - 1) / 2) * 3.9
        for d in (-1.1, 1.1):
            b.boxz('d_nsteel2', a, c, yy + d - 0.15, yy + d + 0.15, zd - 0.7, zd)
        for d in (-0.72, 0.72):
            b.boxz('d_rail', a, c, yy + d - 0.07, yy + d + 0.07, zd + 0.3, zt)
        b.boxz('d_nmetal', a, c, yy + 1.28, yy + 1.42, zd + 0.3, zt + 0.05)
        for i in range(int((c - a) / 1.15)):
            b.box('d_tie', a + 0.4 + i * 1.15, yy, zd + 0.15, 0.42, 2.8, 0.3)


def el_station(b, a, c, name, zt=9.0, tracks=3, houses=True):
    """Side platforms for nyc_el, with canopies, windscreens and a station house slung under the tracks at one end."""
    w = tracks * 1.95 - 0.35
    zp = zt + 1.05
    for s in (-1, 1):
        y0, y1 = sorted((s * w, s * (w + 3.9)))
        b.boxz('d_plank', a, c, y0, y1, zp - 0.3, zp)
        b.boxz('d_nyel', a, c, *sorted((s * w, s * (w + 0.35))), zp, zp + 0.04)
        b.boxz('d_nsteel2', a, c, *sorted((s * (w + 3.6), s * (w + 3.9))), zp - 1.0, zp - 0.3)
        n = int((c - a) / 6)
        for i in range(n + 1):
            x = a + 0.3 + (c - a - 0.6) * i / n
            if s < 0 and x < a + (c - a) * 0.6:
                b.box('d_nsteel', x, s * (w + 3.6), zp + 0.6, 0.14, 0.14, 1.2)
                continue
            b.box('d_nsteel', x, s * (w + 3.6), zp + 1.6, 0.18, 0.18, 3.2)
            b.bar('d_nsteel', (x, s * (w + 3.6), zp + 2.4), (x, s * (w + 1.9), zp + 3.2), 0.14)
        for i in range(n):                                   # windscreens of coloured panels; the near side is left mostly open so the trains show
            if s < 0 and i % 3 != 1:
                xa, xb = a + 0.3 + (c - a - 0.6) * i / n, a + 0.3 + (c - a - 0.6) * (i + 1) / n
                for zz in (0.55, 1.1):
                    b.boxz('d_nsteel', xa, xb, -(w + 3.72), -(w + 3.64), zp + zz, zp + zz + 0.08)
                continue
            x = a + 0.3 + (c - a - 0.6) * i / n
            x2 = a + 0.3 + (c - a - 0.6) * (i + 1) / n
            b.boxz('d_ncrm', x + 0.2, x2 - 0.2, *sorted((s * (w + 3.68), s * (w + 3.78))), zp, zp + 2.0)
            if i % 3 == 1:
                xm = (x + x2) / 2
                b.boxz('d_nblk', xm - 2.0, xm + 2.0, *sorted((s * (w + 3.4), s * (w + 3.66))), zp + 2.0, zp + 2.75)
                if s > 0:
                    letters(b, 'd_nwht', name, xm, w + 3.36, zp + 2.16, 0.62, 0, 0.08)
                else:
                    letters(b, 'd_nwht', name, xm, -(w + 3.84), zp + 2.16, 0.62, 0, 0.08)
                    b.boxz('d_nblk', xm - 2.0, xm + 2.0, -(w + 3.82), -(w + 3.7), zp + 2.0, zp + 2.75)
        ya, yb = s * (w + 1.0), s * (w + 4.3)
        ca, cc = (a, c) if s > 0 else (a + (c - a) * 0.62, c)
        q = [(ca, ya, zp + 3.55), (cc, ya, zp + 3.55), (cc, yb, zp + 3.1), (ca, yb, zp + 3.1)]
        quad(b, 'd_nroof', q)
        quad(b, 'd_nsteel3', [(x, y, z - 0.12) for x, y, z in q][::-1])
    if houses:                                               # the mezzanine and the stairs down to the pavement
        h0 = c - 17
        b.boxz('d_ncrm', h0, h0 + 12, -6.1, 6.1, zt - 4.9, zt - 1.8)
        b.boxz('d_nsteel2', h0 - 0.4, h0 + 12.4, -6.5, 6.5, zt - 5.2, zt - 4.9)
        for k in range(5):
            for s in (-6.18, 6.12):
                b.boxz('d_win', h0 + 0.9 + k * 2.3, h0 + 2.4 + k * 2.3, s, s + 0.08, zt - 3.8, zt - 2.4)
        for s in (-1, 1):
            for i in range(12):
                q = i / 11
                b.box('d_nsteel2', h0 - 0.5 - q * 7.6, s * (6.4 + 3.1), (zt - 5.0) * (1 - q) + 0.1, 0.8, 1.9, 0.14)
            for d in (-1, 1):
                b.bar('d_nsteel', (h0, s * 9.5 + d * 0.95, zt - 3.9), (h0 - 8.2, s * 9.5 + d * 0.95, 1.2), 0.12)
                b.bar('d_nsteel', (h0, s * 9.5 + d * 0.95, zt - 5.0), (h0 - 8.2, s * 9.5 + d * 0.95, 0.1), 0.2)
            b.boxz('d_nsteel2', h0 - 0.4, h0 + 2.4, *sorted((s * 6.1, s * 10.5)), zt - 5.15, zt - 4.95)


def walkup(b, x0, x1, y, depth, floors, wall, r, trim='d_nstone', shops=0, signs=(), deco=False, z=0.16, escapes=True, fh=3.1, back=False):
    """A Bronx or Manhattan walk-up whose front faces -Y at the plane y. shops = number of storefronts; signs = their names."""
    gf = 4.6 if shops else 1.0
    H = z + gf + floors * fh + 0.8
    b.boxz(wall, x0 + 0.03, x1 - 0.03, y, y + depth, 0, H)
    b.boxz('d_nroof', x0 + 0.4, x1 - 0.4, y + 0.4, y + depth - 0.4, H, H + 0.1)
    b.boxz(trim, x0 - 0.02, x1 + 0.02, y - 0.35, y + 0.4, H - 0.5, H + 0.35)
    w = x1 - x0
    n = max(3, int(round(w / 2.7)))
    if deco:                                                 # Concourse style: bands of brick, corner windows, a stepped crown
        for f in range(floors):
            b.boxz(trim, x0, x1, y - 0.06, y, z + gf + f * fh + 0.5, z + gf + f * fh + 0.75)
        m = (x0 + x1) / 2
        for i, q in enumerate((3.0, 2.0, 1.0)):
            b.boxz(trim, m - q, m + q, y - 0.2 - i * 0.06, y + 0.5, z + gf, H + 0.6 + i * 0.7)
    for f in range(floors):
        zz = z + gf + f * fh + 0.8
        for i in range(n):
            cx = x0 + (i + 0.5) * w / n
            b.boxz('d_win', cx - 0.5, cx + 0.5, y - 0.08, y + 0.05, zz, zz + 1.6)
            b.boxz(trim, cx - 0.62, cx + 0.62, y - 0.14, y, zz - 0.18, zz)
            if not deco:
                b.boxz(trim, cx - 0.62, cx + 0.62, y - 0.1, y, zz + 1.6, zz + 1.85)
        if back:
            for i in range(n):
                cx = x0 + (i + 0.5) * w / n
                b.boxz('d_win', cx - 0.45, cx + 0.45, y + depth - 0.05, y + depth + 0.05, zz, zz + 1.5)
    if escapes and floors > 2:
        for ec in ([x0 + w * 0.5] if w < 14 else [x0 + w * 0.27, x0 + w * 0.73]):
            for f in range(1, floors):
                zz = z + gf + f * fh + 0.45
                b.boxz('d_nblk', ec - 2.1, ec + 2.1, y - 1.05, y - 0.02, zz - 0.08, zz)
                b.boxz('d_nblk', ec - 2.1, ec + 2.1, y - 1.05, y - 1.0, zz + 0.85, zz + 0.92)
                for k in range(8):
                    b.box('d_nblk', ec - 2.1 + k * 0.6, y - 1.02, zz + 0.45, 0.04, 0.04, 0.9)
                if f < floors - 1:
                    b.bar('d_nblk', (ec - 1.3 if f % 2 else ec + 1.3, y - 0.6, zz), (ec + 0.9 if f % 2 else ec - 0.9, y - 0.6, zz + fh), 0.07)
    if shops:
        store_row(b, x0 + 0.2, x1 - 0.2, y, z, gf - 0.4, shops, r, signs)
    return H


SIGN_FACE = (('d_nred', 'd_nwht'), ('d_nyel', 'd_nblk'), ('d_ngrn', 'd_nwht'), ('d_nblu', 'd_nwht'), ('d_nwht', 'd_nred'), ('d_nora', 'd_nblk'), ('d_npur', 'd_nwht'), ('d_nblk', 'd_nyel'))


def store_row(b, x0, x1, y, z, h, n, r, signs=(), aw=0.5, face=None):
    """A row of storefronts with glass, doors, goods outside, bright signs and some awnings, facing -Y."""
    w = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * w
        b.boxz('d_shop', a + 0.25, a + w - 0.25, y - 0.1, y + 0.06, z + 0.45, z + h - 1.0)
        b.boxz('d_nmetal', a + 0.15, a + w - 0.15, y - 0.14, y + 0.02, z, z + 0.45)
        dx = a + w * (0.5 if i % 3 else 0.24)
        b.boxz('d_nblk', dx - 0.5, dx + 0.5, y - 0.16, y, z, z + h - 1.1)
        t = signs[i] if i < len(signs) else ''
        f, ink = (face or SIGN_FACE)[(i * 3 + int(abs(x0))) % len(face or SIGN_FACE)] if t else (r.choice(('d_sign1', 'd_sign2', 'd_sign3')), 'd_nwht')
        b.boxz(f, a + 0.12, a + w - 0.12, y - 0.32, y, z + h - 0.95, z + h + 0.15)
        if t:
            sz = min(0.95, (w - 0.8) / len(t) * 1.55)
            letters(b, ink, t, a + w / 2, y - 0.36, z + h - 0.4 - sz * 0.36, sz, 0, 0.1)
        if r.random() < aw:
            m = r.choice(('d_aw1', 'd_aw2', 'd_aw3', 'd_aw4', 'd_aw5'))
            q = [(a + 0.3, y - 0.3, z + h - 1.0), (a + w - 0.3, y - 0.3, z + h - 1.0), (a + w - 0.3, y - 1.9, z + h - 1.75), (a + 0.3, y - 1.9, z + h - 1.75)]
            quad(b, m, q)
            quad(b, m, q[::-1])
        elif r.random() < 0.6:                               # fruit stands and racks on the pavement
            for k in range(4):
                b.box(('d_good1', 'd_good2', 'd_good3', 'd_good4', 'd_nblu', 'd_npnk')[r.randrange(6)], a + 0.9 + k * (w - 1.6) / 4, y - 0.75, z + 0.65, (w - 1.8) / 4.4, 0.8, 0.35)
            b.boxz('d_wood', a + 0.5, a + w - 0.6, y - 1.15, y - 0.35, z, z + 0.5)


def avenue(b, x0, x1, y0, y1, walk=3.5, m='d_nasp', soil=-3.0):
    """A paved street along X with kerbs and pavements outside y0..y1."""
    b.boxz(m, x0, x1, y0, y1, -0.3, 0.02)
    for a, c in ((y0 - walk, y0), (y1, y1 + walk)):
        if walk:
            b.boxz('d_nwalk', x0, x1, a, c, -0.3, 0.16)


def slab(b, X0, X1, Y0, Y1, BOT, top='d_lot2', soil='d_soil', rock='d_schist', zr=None):
    zr = BOT * 0.55 if zr is None else zr
    b.boxz(rock, X0, X1, Y0, Y1, BOT, zr)
    b.boxz(soil, X0, X1, Y0, Y1, zr, -0.3)
    b.boxz(top, X0, X1, Y0, Y1, -0.32, -0.02)


def lamp(b, x, y, h=6.0, m='d_nblk'):
    b.cyl(m, (x, y, 0), (x, y, h), 0.13, 0.08, 6)
    b.sphere('d_lamp', (x, y, h + 0.3), 0.42, 8, 6)


def hydrant(b, x, y):
    b.cyl('d_nred', (x, y, 0.1), (x, y, 0.85), 0.2, 0.16, 6)


def flagpole(b, x, y, z, h, cols=('d_nred', 'd_nwht', 'd_nblu')):
    b.cyl('d_nwht', (x, y, z), (x, y, z + h), 0.09, 0.05, 6)
    for i, c in enumerate(cols):
        b.boxz(c, x + 0.05, x + 2.6, y - 0.03, y + 0.03, z + h - 0.6 - i * 0.55, z + h - 0.05 - i * 0.55)


def person_at(b, x, y, z, m, s=1.0):
    b.cyl(m, (x, y, z), (x, y, z + 1.25 * s), 0.3 * s, 0.2 * s, 6)
    b.sphere('d_ntan', (x, y, z + 1.52 * s), 0.19 * s, 6, 5)


# ---------------- Kingsbridge: the armory ----------------
@model('dio_armory')
def m_dio_armory():
    """The Kingsbridge Armory, 1917, from Kingsbridge Road. X runs east-south-east along the road; Jerome Avenue and its el cross at x = 92.
    Part of the great roof is opened so you can see the drill floor."""
    r = _random.Random(258)
    X0, X1, Y0, Y1, BOT = -132.0, 132.0, -18.0, 96.0, -8.5
    JX = 92.0
    base = B('base')
    slab(base, X0, X1, Y0, Y1, BOT)
    avenue(base, X0, X1, -14.0, -3.0, 4.0)
    base.boxz('d_nwalk', X0, X1, Y0, -14.0, -0.3, 0.16)
    base.boxz('d_nasp', JX - 9.5, JX + 9.5, Y0, Y1, -0.3, 0.03)
    for a, c in ((JX - 13.5, JX - 9.5), (JX + 9.5, JX + 13.5)):
        base.boxz('d_nwalk', a, c, 1.0, Y1, -0.3, 0.17)
    base.boxz('d_lawn', X0, JX - 13.5, 1.0, 9.0, -0.3, 0.2)
    base.boxz('d_nwalk', -34, -10, 1.0, 9.0, 0.0, 0.24)
    base.boxz('d_nwalk', X0, JX - 13.5, 9.0, Y1, -0.3, 0.1)
    for i in range(16):
        base.boxz('d_nwht', JX - 8 + i * 1.1, JX - 7.4 + i * 1.1, -3.2, -0.4, 0.03, 0.05)
    base.done()

    AX0, AX1, CX = -118.0, 74.0, -22.0                       # the building, and the middle of its front
    hd = B('headhouse')                                     # the south front: brick, towers with cone roofs, an arch with iron gates
    f = 11.0
    hd.boxz('d_narm', AX0, AX1, f, f + 16, 0, 11)
    hd.boxz('d_nstone', AX0 - 0.2, AX1 + 0.2, f - 0.25, f + 16, 0, 1.6)
    hd.boxz('d_nstone', AX0 - 0.2, AX1 + 0.2, f - 0.3, f + 16, 9.6, 10.1)
    hd.boxz('d_narm', CX - 24, CX + 24, f - 1.5, f + 17, 0, 17.5)
    hd.boxz('d_nstone', CX - 24.2, CX + 24.2, f - 1.8, f + 17, 15.6, 16.1)

    def battlement(x0, x1, y, z, t=0.9):
        n = int((x1 - x0) / 2.0)
        for i in range(n):
            a = x0 + (i + 0.2) * (x1 - x0) / n
            hd.boxz('d_narm', a, a + 1.15, y - t / 2, y + t / 2, z, z + 1.2)
            hd.boxz('d_nstone', a - 0.08, a + 1.23, y - t / 2 - 0.1, y + t / 2 + 0.1, z + 1.2, z + 1.45)
    battlement(AX0, CX - 24, f + 0.3, 11)
    battlement(CX + 24, AX1, f + 0.3, 11)
    battlement(CX - 24, CX + 24, f - 1.1, 17.5)
    for s in (-1, 1):                                        # the two great round towers
        tx = CX + s * 13.5
        hd.cyl('d_narm', (tx, f - 1, 0), (tx, f - 1, 27), 5.6, 5.4, 24)
        hd.cyl('d_nstone', (tx, f - 1, 0), (tx, f - 1, 2.2), 6.0, 5.8, 24)
        for z in (14.8, 21.4):
            hd.cyl('d_nstone', (tx, f - 1, z), (tx, f - 1, z + 0.6), 5.75, None, 24)
        hd.cyl('d_narm2', (tx, f - 1, 27), (tx, f - 1, 29.4), 6.3, None, 24)
        hd.cyl('d_nstone', (tx, f - 1, 26.4), (tx, f - 1, 27), 5.6, 6.3, 24)
        for k in range(16):
            an = k * math.pi / 8
            hd.box('d_nstone', tx + 6.0 * math.cos(an), f - 1 + 6.0 * math.sin(an), 29.9, 1.1, 1.3, 1.1, an)
        hd.cyl('d_ncopper', (tx, f - 1, 29.4), (tx, f - 1, 40.5), 5.5, 0.12, 24)
        hd.sphere('d_bgold', (tx, f - 1, 40.7), 0.4, 8, 6)
        for z in (5, 9.4, 17, 23):
            for k in range(-2, 3):
                an = -math.pi / 2 + k * 0.42
                hd.box('d_win', tx + 5.55 * math.cos(an), f - 1 + 5.55 * math.sin(an), z + 1.2, 0.3, 0.75, 2.6, an)
    arch = [(CX - 4.2, 1.0)] + [(CX + 4.2 * math.cos(math.pi - q * math.pi / 14), 7.2 + 4.2 * math.sin(math.pi - q * math.pi / 14)) for q in range(15)] + [(CX + 4.2, 1.0)]
    hd.prism('d_nstone', [(CX - 6, 0.5)] + [(CX + 6 * math.cos(math.pi - q * math.pi / 14), 7.2 + 6 * math.sin(math.pi - q * math.pi / 14)) for q in range(15)] + [(CX + 6, 0.5)], f - 2.0, f - 1.4, axes='xzy')
    hd.prism('d_nblk', arch, f - 2.15, f - 1.95, axes='xzy')
    for k in range(9):
        hd.bar('d_nmetal', (CX - 3.8 + k * 0.95, f - 2.3, 1.0), (CX - 3.8 + k * 0.95, f - 2.3, 7.0 + 3.6 * math.sin(math.acos(max(-1, min(1, (-3.8 + k * 0.95) / 4.2))))), 0.14)
    for i in range(6):                                       # steps up to the door
        hd.boxz('d_nstone', CX - 6.5 + i * 0.2, CX + 6.5 - i * 0.2, f - 6.6 + i * 0.75, f - 1.4, 0.2, 0.36 + i * 0.16)
    letters(hd, 'd_nstone', 'EIGHTH REGIMENT ARMORY', CX, f - 1.95, 14.0, 1.25, 0, 0.2)
    for s, a, c in ((-1, AX0 + 3, CX - 26), (1, CX + 26, AX1 - 3)):
        n = int((c - a) / 4.4)
        for i in range(n):
            x = a + (i + 0.5) * (c - a) / n
            hd.boxz('d_win', x - 0.9, x + 0.9, f - 0.1, f + 0.05, 2.6, 5.4)
            hd.prism('d_win', [(x + 0.9 * math.cos(q * math.pi / 6), 7.6 + 0.9 * math.sin(q * math.pi / 6)) for q in range(7)] + [(x - 0.9, 6.4), (x + 0.9, 6.4)], f - 0.1, f + 0.05, axes='xzy')
            hd.boxz('d_nstone', x - 1.1, x + 1.1, f - 0.2, f, 2.2, 2.6)
            if i % 3 == 2 and i < n - 1:
                hd.boxz('d_narm2', x + 1.7, x + 2.7, f - 0.9, f, 0, 8.6)
                hd.prism('d_nstone', [(f - 0.9, 8.6), (f, 9.4), (f, 8.6)], x + 1.7, x + 2.7, axes='yzx')
    for tx in (AX0 + 2.5, AX1 - 2.5):                        # square corner towers
        hd.boxz('d_narm', tx - 4, tx + 4, f - 1.4, f + 7, 0, 16)
        hd.boxz('d_nstone', tx - 4.3, tx + 4.3, f - 1.7, f + 7.3, 14.6, 15.2)
        for k in range(4):
            hd.boxz('d_nstone', tx - 4 + k * 2.2, tx - 2.8 + k * 2.2, f - 1.6, f - 0.6, 16, 17.2)
        for z in (3, 7.4, 11.4):
            for q in (-1.6, 1.6):
                hd.boxz('d_win', tx + q - 0.6, tx + q + 0.6, f - 1.5, f - 1.3, z, z + 2.2)
    flagpole(hd, CX, f + 4, 17.5, 11)
    hd.done()

    HX0, HX1, HY0, HY1, SP, RISE = AX0, AX1, f + 16, Y1 - 2.5, 13.0, 17.5   # the drill hall
    CYH, HALF = (HY0 + HY1) / 2, (HY1 - HY0) / 2
    prof = lambda q: (CYH - HALF * math.cos(q), SP + RISE * math.sin(q) ** 0.82)
    CUT = (6.0, 62.0)
    hl = B('hall')
    hl.boxz('d_narm', HX0, HX1, HY1 - 1, HY1, 0, SP)
    hl.boxz('d_narm', HX0, HX1, HY0 - 0.5, HY0 + 0.5, 0, SP + 1.5)
    for x in (HX0, HX1 - 1.2):                               # end walls with a big arched window
        hl.prism('d_narm', [(HY0, 0)] + [prof(math.pi * i / 24) for i in range(25)] + [(HY1, 0)], x, x + 1.2, axes='yzx')
    for q in range(-3, 4):
        yy = CYH + q * 6.6
        for x in (HX0 - 0.1, HX1 + 0.1):
            hl.boxz('d_win', x - 0.1, x + 0.1, yy - 2.4, yy + 2.4, SP - 1, SP + 8 - abs(q) * 1.9)
            hl.boxz('d_nstone', x - 0.14, x + 0.14, yy - 0.15, yy + 0.15, SP - 1, SP + 8 - abs(q) * 1.9)
    N = 24
    for a, c, lo, hi in ((HX0 + 1.2, CUT[0], 0, N), (CUT[1], HX1 - 1.2, 0, N), (CUT[0], CUT[1], 13, N)):   # the roof, opened toward you between x = 6 and 62
        for i in range(lo, hi):
            (y0, z0), (y1, z1) = prof(math.pi * i / N), prof(math.pi * (i + 1) / N)
            m = 'd_nglass' if i in (7, 8, 15, 16) else 'd_nroof'
            quad(hl, m, [(a, y0, z0), (c, y0, z0), (c, y1, z1), (a, y1, z1)])
            quad(hl, 'd_nsteel3', [(a, y1, z1 - 0.15), (c, y1, z1 - 0.15), (c, y0, z0 - 0.15), (a, y0, z0 - 0.15)])
    for k in range(13):                                      # ribs on the outside, trusses where the roof is open
        x = HX0 + 8 + k * 15.2
        if x > HX1 - 4:
            break
        if CUT[0] - 1 < x < CUT[1] + 1:
            continue
        for i in range(N):
            (y0, z0), (y1, z1) = prof(math.pi * i / N), prof(math.pi * (i + 1) / N)
            hl.bar('d_nslat', (x, y0, z0 + 0.12), (x, y1, z1 + 0.12), 0.5)
    for k in range(5):
        x = CUT[0] + 0.3 + k * (CUT[1] - CUT[0] - 0.6) / 4
        P = [prof(math.pi * i / N) for i in range(N + 1)]
        Q = [(CYH + (y - CYH) * 0.9, max(1.5, SP + (z - SP) * 0.84 - 1.4)) for y, z in P]
        for i in range(N):
            hl.bar('d_nsteel', (x, *P[i]), (x, *P[i + 1]), 0.42)
            hl.bar('d_nsteel', (x, *Q[i]), (x, *Q[i + 1]), 0.36)
            hl.bar('d_nsteel3', (x, *P[i]), (x, *Q[i + 1 if i % 2 else i]), 0.2)
        for s in (0, N):
            hl.bar('d_nsteel', (x, *Q[s]), (x, Q[s][0], 0.2), 0.45)
    for i in (3, 6, 9, 12):
        y, z = prof(math.pi * i / N)
        hl.bar('d_nsteel3', (CUT[0], y, z), (CUT[1], y, z), 0.24)
    hl.boxz('d_bwood', HX0 + 1.2, HX1 - 1.2, HY0 + 0.5, HY1 - 1, 0.1, 0.3)
    for i in range(6):                                       # tiers of seats along the far wall
        hl.boxz('d_ntan', HX0 + 2, HX1 - 2, HY1 - 2 - i * 0.9, HY1 - 1, 0.3, 6.0 - i * 0.9)
    for i in range(5):
        hl.boxz('d_bulb', CUT[0] + 4 + i * 11.5, CUT[0] + 6.4 + i * 11.5, CYH - 6, CYH - 5.2, SP + 6, SP + 6.3)
    hl.done()

    g = B('a1_guns')                                        # the field artillery drilling indoors
    for i in range(5):
        for j in range(2):
            x, y = 14 + i * 10, CYH - 10 + j * 15
            with placed(g, x, y, 0.3, 0):
                for s in (-0.9, 0.9):
                    g.cyl('d_wagon', (0, s, 0.75), (0, s + 0.14, 0.75), 0.75, None, 12)
                g.box('d_bgrn', 0.2, 0, 1.0, 1.3, 0.8, 0.5)
                g.cyl('d_bgrn', (-0.4, 0, 1.15), (2.6, 0, 1.6), 0.18, 0.13, 8)
                g.box('d_bgrn', 0.6, 0, 1.3, 0.1, 1.6, 1.1)
                g.bar('d_bgrn', (-0.2, 0, 0.8), (-2.8, 0, 0.15), 0.22)
                for q in ((-1.8, 1.3), (-1.9, -1.3), (0, 1.8)):
                    person_at(g, q[0], q[1], 0, 'd_btan')
    g.done()
    bt = B('a2_boats')                                      # a boat show
    for i in range(6):
        for j in range(3):
            x, y = 11 + i * 9, CYH - 14 + j * 12
            c = ('d_nwht', 'd_nblu', 'd_nred', 'd_nyel', 'd_ngrn')[(i * 2 + j) % 5]
            bt.prism(c, [(-3 + x, y - 1), (1.5 + x, y - 1), (3.4 + x, y), (1.5 + x, y + 1), (-3 + x, y + 1)], 0.8, 1.9)
            bt.boxz('d_bwood', x - 2.7, x + 1.2, y - 0.8, y + 0.8, 1.9, 1.96)
            bt.boxz('d_nmetal', x - 1.8, x - 1.4, y - 0.8, y + 0.8, 0.3, 0.8)
            bt.boxz('d_nmetal', x + 0.6, x + 1.0, y - 0.8, y + 0.8, 0.3, 0.8)
            if (i + j) % 2:
                bt.boxz('d_nglass', x + 0.2, x + 0.3, y - 0.7, y + 0.7, 1.9, 2.6)
    for i in range(9):
        for c, q in (('d_nred', 0), ('d_nwht', 1), ('d_nblu', 2)):
            bt.boxz(c, 8 + i * 6 + q * 1.4, 9.2 + i * 6 + q * 1.4, CYH + 20, CYH + 20.1, 9, 11)
    bt.done()

    el = B('el')
    with placed(el, JX, (Y0 + Y1) / 2, 0, 90):
        L = (Y1 - Y0) / 2
        nyc_el(el, -L, L, 9.0, 3, 14.2, 6.6, ((-L + 5, -L + 14),))
    with placed(el, JX, 48, 0, 90):
        el_station(el, -40, 46, 'KINGSBRIDGE RD')
    el.done()

    bl = B('blocks')                                        # shops and apartments across Jerome Avenue
    with placed(bl, JX + 13.5, 0, 0, 90):
        pass
    for i, (y0, y1, fl, m) in enumerate(((2, 24, 5, 'd_nbrk2'), (24.5, 46, 5, 'd_nbrk1'), (46.5, 70, 0, 'd_nstone'), (70.5, 95, 4, 'd_nbrk4'))):
        with placed(bl, JX + 13.6, (y0 + y1) / 2, 0, -90):   # fronts face the avenue (west)
            w = (y1 - y0) / 2
            if fl:
                walkup(bl, -w, w, 0, 25.5, fl, m, r, shops=4, signs=(('DRUGS', 'BAKERY', 'SHOES', 'HARDWARE'), ('MARKET', 'BARBER', 'CANDY', 'PIZZA'), (), ('LAUNDRY', 'DELI', 'FLOWERS', 'BAR'))[i], deco=i % 2 == 1)
            else:
                bl.boxz(m, -w, w, 0, 22, 0, 5.4)
                store_row(bl, -w + 0.2, w - 0.2, 0, 0.16, 4.8, 5, r, ('FRUIT', 'TAILOR', 'RADIOS', 'MEATS', 'BANK'))
    for i, x in enumerate((-126, -112, -92, -76, -58, -46, 4, 18, 34, 48, 62)):
        tree(bl, x, 5.4, 0.2, 7.5 + (i % 3), ('d_leaf', 'd_leaf2', 'd_leaf3')[i % 3], 2.6)
    for x in range(-124, 80, 24):
        lamp(bl, x + 6, -2.2, 6.2)
    for i in range(46):
        x = X0 + 3 + i * 4.6
        if x > JX - 14 or -30 < x < -14:
            continue
        bl.boxz('d_nblk', x, x + 4.5, 1.1, 1.18, 1.1, 1.2)
        for k in range(4):
            bl.boxz('d_nblk', x + k * 1.12, x + 0.07 + k * 1.12, 1.1, 1.18, 0.2, 1.3)
    bl.done()


# ---------------- Jerome Avenue under the 4 train ----------------
@model('dio_jerome')
def m_dio_jerome():
    """Jerome Avenue at 183rd Street. X runs north up the avenue, the el down the middle, stores and apartments on the far side.
    f1_ = 1917, fields and frame houses; b1_ = the wall of buildings that followed in the 1920s; s1_/s2_/s3_ = signs through the years."""
    r = _random.Random(183)
    X0, X1, Y0, Y1, BOT = -130.0, 130.0, -14.0, 46.0, -7.5
    base = B('base')
    slab(base, X0, X1, Y0, Y1, BOT)
    avenue(base, X0, X1, -9.6, 9.6, 4.4)
    base.boxz('d_nasp', -8, 4, 9.6, Y1, -0.3, 0.03)          # 183rd Street
    for a, c in ((-11, -8), (4, 7)):
        base.boxz('d_nwalk', a, c, 9.6, Y1, -0.3, 0.17)
    for i in range(9):
        base.boxz('d_nwht', -7.4 + i * 1.3, -6.8 + i * 1.3, 9.9, 12.6, 0.03, 0.05)
    base.done()
    el = B('el')
    nyc_el(el, X0, X1, 9.0, 3, 14.45, 6.4)
    el_station(el, -34, 58, '183 ST')
    for i in range(8):                                       # lamps under the structure
        x = X0 + 10 + i * 33
        for s in (-1, 1):
            el.bar('d_nsteel2', (x, s * 6.4, 5.4), (x, s * 9.6, 5.8), 0.14)
            el.box('d_lamp', x, s * 9.7, 5.7, 0.9, 0.5, 0.22)
    el.done()

    f1 = B('f1_fields')                                     # 1917: the train is here before the city is
    f1.boxz('d_nfield', X0, -11, 14.0, Y1, -0.1, 0.12)
    f1.boxz('d_nfield', 7, X1, 14.0, Y1, -0.1, 0.12)
    for x, w, c in ((-108, 8, 'd_bclap'), (-52, 9, 'd_bclap3'), (36, 8, 'd_bclap2'), (92, 9, 'd_bclap4')):
        clap_house(f1, x, x + w, 22, 9, 2, c, 'd_bshing', r)
    for i in range(34):
        x = r.uniform(X0 + 4, X1 - 4)
        if -14 < x < 10:
            continue
        tree(f1, x, r.uniform(30, Y1 - 3), 0, r.uniform(5, 9), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(2, 3))
    for x0, x1 in ((-92, -62), (12, 32), (56, 86)):          # vegetable rows and a fence
        for i in range(5):
            for k in range(int((x1 - x0) / 1.6)):
                f1.ico('d_good1', (x0 + k * 1.6, 17 + i * 2.4, 0.25), 0.5, 1, 1, 1, 0.7)
    for i in range(52):
        x = X0 + 1 + i * 5
        if -13 < x < 8:
            continue
        f1.boxz('d_fence', x, x + 5, 14.4, 14.5, 0.7, 0.82)
        f1.boxz('d_fence', x, x + 0.16, 14.36, 14.54, 0, 1.1)
    f1.boxz('d_nwht', 16.5, 30.5, 14.9, 15.1, 1.8, 5.2)
    letters(f1, 'd_nred', 'LOTS FOR SALE', 23.5, 14.8, 3.6, 1.35, 0, 0.1)
    letters(f1, 'd_nblk', 'NEAR THE NEW SUBWAY', 23.5, 14.8, 2.3, 0.86, 0, 0.1)
    f1.boxz('d_wood', 17, 17.3, 15.1, 15.3, 0, 5.2)
    f1.boxz('d_wood', 29.7, 30, 15.1, 15.3, 0, 5.2)
    f1.done()

    blocks = ((-129, -105, 5, 'd_nbrk1', 4, False), (-104.7, -80, 5, 'd_nbrk4', 4, True), (-79.7, -44, 0, 'd_nstone', 6, False), (-43.7, -11.2, 5, 'd_nbrk2', 5, True),
              (7.2, 38, 5, 'd_nbrk3', 5, False), (38.3, 74, 0, 'd_ncrm', 6, False), (74.3, 101, 5, 'd_nbrk1', 4, True), (101.3, 129, 4, 'd_nbrk4', 5, False))
    b1 = B('b1_blocks')
    for a, c, fl, m, n, deco in blocks:
        if fl:
            walkup(b1, a, c, 14.0, 22, fl, m, r, deco=deco, shops=0, escapes=False)
            H = 0.16 + 1.0 + fl * 3.1 + 0.8
        else:                                                # one-storey "taxpayers": shops put up just to cover the taxes
            b1.boxz(m, a, c, 14.0, 34, 0, 5.8)
            b1.boxz('d_nroof', a + 0.4, c - 0.4, 14.4, 33.6, 5.8, 5.9)
            for i in range(int((c - a) / 5) + 1):
                b1.boxz('d_nstone', a + i * (c - a) / int((c - a) / 5) - 0.35, a + i * (c - a) / int((c - a) / 5) + 0.35, 13.8, 14.2, 0, 6.6)
            for i in range(3):
                b1.box('d_nmetal', a + 6 + i * 9, 26, 6.6, 2.0, 1.6, 1.4)
            H = 5.9
    for x in (-118, 22, 88):
        b1.cyl('d_wood', (x, 28, 20.8), (x, 28, 25), 2.1, 2.0, 12)
        b1.cyl('d_nslat', (x, 28, 25), (x, 28, 26.4), 2.3, 0.15, 12)
        for sx in (-1.2, 1.2):
            for sy in (-1.2, 1.2):
                b1.cyl('d_nblk', (x + sx, 28 + sy, 17), (x + sx, 28 + sy, 20.8), 0.12, None, 5)
    for i in range(18):                                      # laundry and roof doors
        a, c, fl, *_ = blocks[(0, 1, 3, 4, 6, 7)[i % 6]]
        x = r.uniform(a + 3, c - 6)
        z = 0.16 + 1.0 + fl * 3.1 + 0.9
        b1.boxz(('d_cloth1', 'd_cloth2', 'd_cloth3', 'd_cloth4')[i % 4], x, x + 1.1, 24 + (i % 3) * 2, 24.05 + (i % 3) * 2, z + 0.8, z + 2.0)
    for a, c, fl, m, n, deco in blocks:
        if fl:
            b1.boxz('d_nblk', (a + c) / 2 - 1.4, (a + c) / 2 + 1.4, 30, 32.6, 0, 0.16 + 1 + fl * 3.1 + 3.2)
    b1.done()
    S = {'s1_': (('HATS', 'BAKERY', 'BUTCHER', 'DRUGS'), ('RADIOS', 'KOSHER DELI', 'TAILOR', 'FURS'), ('FRUIT', 'CANDY', 'SHOE REPAIR', 'HARDWARE', 'FISH', 'BARBER'), ('MILLINERY', 'BANK', 'CORSETS', 'CIGARS', 'BAKERY'),
                 ('DRUGS', 'ICE CREAM', 'MARKET', 'FLORIST', 'TOYS'), ('GARAGE', 'TIRES', 'BATTERIES', 'AUTO GLASS', 'LUNCH', 'COAL'), ('DAIRY', 'MEATS', 'SHOES', 'LAUNDRY'), ('BAR', 'PAINTS', 'KEYS', 'STATIONER', 'BREAD')),
         's2_': (('BOTANICA', 'PIZZA', 'RECORDS', 'DISCOUNT'), ('CUCHIFRITOS', 'TRAVEL', 'WIGS', 'SHOES'), ('FLAT FIX', 'AUTO GLASS', 'MUFFLERS', 'BODEGA', 'TOYS', 'BARBER'), ('LAUNDROMAT', '99 CENTS', 'DONUTS', 'UNISEX', 'FURNITURE'),
                 ('PHARMACY', 'FRIED CHICKEN', 'BODEGA', 'PHONES', 'NAILS'), ('LIVE POULTRY', 'TIRES', 'FLAT FIX', 'PIZZA', 'GROCERY', 'FISH'), ('AFRICAN BRAIDS', 'HALAL', 'JEWELRY', 'PATTIES'), ('MOFONGO', 'BAKERY', 'FLOWERS', 'KEYS', 'TAXES'))}
    faces = {'s1_': (('d_sign1', 'd_bgold'), ('d_sign2', 'd_nwht'), ('d_nblk', 'd_nwht'), ('d_ngrn', 'd_bgold')), 's2_': None}
    for p, rows in S.items():
        sg = B(p + 'signs')
        for (a, c, fl, m, n, deco), names in zip(blocks, rows):
            store_row(sg, a + 0.4, c - 0.4, 13.95, 0.16, 4.3, n, r, names, 0.55 if p == 's1_' else 0.25, faces[p])
        if p == 's2_':                                      # murals and billboards
            sg.boxz('d_nyel', -70, -54, 20, 20.4, 7.2, 12.6)
            letters(sg, 'd_nred', 'THE BRONX', -62, 19.8, 9.9, 2.2, 0, 0.1)
            letters(sg, 'd_nblu', 'IS UP', -62, 19.8, 7.8, 1.8, 0, 0.1)
            for x in (-68, -56):
                sg.boxz('d_nblk', x - 0.15, x + 0.15, 20.4, 20.7, 5.8, 7.4)
        else:
            sg.boxz('d_nwht', 46, 64, 20, 20.4, 7.2, 12.2)
            letters(sg, 'd_nblu', 'FRESH MILK', 55, 19.8, 9.6, 2.1, 0, 0.1)
            letters(sg, 'd_nred', 'EVERY MORNING', 55, 19.8, 7.9, 1.2, 0, 0.1)
            for x in (48, 62):
                sg.boxz('d_nblk', x - 0.15, x + 0.15, 20.4, 20.7, 5.8, 7.4)
        sg.done()
    ex = B('b1_escapes')
    for a, c, fl, m, n, deco in blocks:
        if fl and not deco:
            for ec in (a + (c - a) * 0.27, a + (c - a) * 0.73):
                for f in range(1, fl):
                    zz = 0.16 + 1.0 + f * 3.1 + 0.45
                    if zz < 5:
                        continue
                    ex.boxz('d_nblk', ec - 2.1, ec + 2.1, 12.95, 13.98, zz - 0.08, zz)
                    ex.boxz('d_nblk', ec - 2.1, ec + 2.1, 12.95, 13.0, zz + 0.85, zz + 0.92)
                    for k in range(8):
                        ex.box('d_nblk', ec - 2.1 + k * 0.6, 12.98, zz + 0.45, 0.04, 0.04, 0.9)
                    if f < fl - 1:
                        ex.bar('d_nblk', (ec - 1.3 if f % 2 else ec + 1.3, 13.4, zz), (ec + 0.9 if f % 2 else ec - 0.9, 13.4, zz + 3.1), 0.07)
    ex.done()


# ---------------- Poe Cottage ----------------
@model('dio_poe')
def m_dio_poe():
    """Edgar Allan Poe's last home, at about a third of the usual size range (everything here is small). X runs along Kingsbridge Road, +Y north.
    v_ = Fordham village in the 1840s; p_ = Poe Park from 1913; n_ = the visitor center of 2008."""
    r = _random.Random(1846)
    X0, X1, Y0, Y1, BOT = -46.0, 46.0, -20.0, 28.0, -4.0
    base = B('base')
    slab(base, X0, X1, Y0, Y1, BOT, 'd_lawn')
    base.boxz('d_lawn', X0, X1, -11, Y1, -0.3, 0.05)
    base.done()
    h = B('cottage')                                        # one and a half storeys, white clapboard, with a porch and a kitchen wing
    x0, x1, y0, y1 = -5.2, 4.2, 0.0, 6.4
    H = 3.7
    h.boxz('d_nrock2', x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, 0, 0.45)
    h.boxz('d_npick', x0, x1, y0, y1, 0.45, H)
    for i in range(14):                                      # clapboards
        h.boxz('d_nshin', x0 - 0.02, x1 + 0.02, y0 - 0.025, y1 + 0.025, 0.62 + i * 0.22, 0.64 + i * 0.22)
    ym, HR = (y0 + y1) / 2, 6.6
    for x in (x0, x1 - 0.15):
        h.prism('d_npick', [(y0, H), (ym, HR), (y1, H)], x, x + 0.15, axes='yzx')
    for s, ya in ((-1, y0 - 0.45), (1, y1 + 0.45)):
        zt = H - 0.45 * (HR - H) / (ym - y0)
        q = [(x0 - 0.35, ya, zt), (x1 + 0.35, ya, zt), (x1 + 0.35, ym, HR + 0.05), (x0 - 0.35, ym, HR + 0.05)]
        quad(h, 'd_bshing', q if s < 0 else q[::-1])
        quad(h, 'd_bshing', [(a, b, c - 0.14) for a, b, c in (q[::-1] if s < 0 else q)])
    h.boxz('d_npick', 4.2, 8.4, 1.2, 5.6, 0, 2.9)            # the kitchen
    for s, ya in ((-1, 0.9), (1, 5.9)):
        q = [(4.2, ya, 2.75), (8.7, ya, 2.75), (8.7, 3.4, 4.3), (4.2, 3.4, 4.3)]
        quad(h, 'd_bshing', q if s < 0 else q[::-1])
        quad(h, 'd_bshing', [(a, b, c - 0.12) for a, b, c in (q[::-1] if s < 0 else q)])
    h.prism('d_npick', [(1.2, 2.9), (3.4, 4.2), (5.6, 2.9)], 8.25, 8.4, axes='yzx')
    for cx, cy, z in ((-0.6, ym, HR - 0.4), (7.6, 3.4, 3.8)):
        h.boxz('d_nbrk3', cx - 0.42, cx + 0.42, cy - 0.35, cy + 0.35, z - 1.0, z + 1.35)
        h.boxz('d_nstone', cx - 0.5, cx + 0.5, cy - 0.43, cy + 0.43, z + 1.2, z + 1.42)
    def window(cx, z, w=0.42, hh=1.25, shut=True):           # panes, frame and dark green shutters
        h.boxz('d_win', cx - w, cx + w, y0 - 0.07, y0 + 0.02, z, z + hh)
        h.boxz('d_npick', cx - w - 0.09, cx + w + 0.09, y0 - 0.05, y0, z - 0.1, z + hh + 0.1)
        h.boxz('d_npick', cx - 0.025, cx + 0.025, y0 - 0.1, y0, z, z + hh)
        for k in (0.33, 0.66):
            h.boxz('d_npick', cx - w, cx + w, y0 - 0.1, y0, z + hh * k - 0.02, z + hh * k + 0.02)
        if shut:
            for s in (-1, 1):
                a, c = sorted((cx + s * (w + 0.1), cx + s * (w + 0.52)))
                h.boxz('d_ngrn', a, c, y0 - 0.12, y0 - 0.04, z - 0.06, z + hh + 0.06)
    for cx in (-3.9, -1.9, 2.6):
        window(cx, 1.25)
    h.boxz('d_ngrn', 0.05, 1.05, y0 - 0.09, y0 + 0.02, 0.5, 2.6)
    h.boxz('d_npick', -0.06, 1.16, y0 - 0.06, y0, 0.45, 2.75)
    h.boxz('d_bwood2', -5.4, 4.4, -1.9, 0.0, 0.2, 0.42)      # the porch
    q = [(-5.6, -2.2, 2.72), (4.6, -2.2, 2.72), (4.6, 0, 3.3), (-5.6, 0, 3.3)]
    quad(h, 'd_bshing', [(a, b, c + 0.08) for a, b, c in q])
    quad(h, 'd_npick', [(a, b, c - 0.1) for a, b, c in q[::-1]])
    for i in range(5):
        x = -5.2 + i * 2.35
        h.boxz('d_npick', x - 0.07, x + 0.07, -1.95, -1.81, 0.42, 2.75)
    for k in (-3.2, -0.9, 1.7):                              # little attic windows under the eaves
        h.boxz('d_win', k - 0.36, k + 0.36, y0 - 0.06, y0 + 0.02, 3.34, 3.62)
    for x in (x0 - 0.05,):
        h.boxz('d_win', x - 0.02, x + 0.05, ym - 0.4, ym + 0.4, 4.2, 5.4)
        h.boxz('d_win', x - 0.02, x + 0.05, 1.2, 2.0, 1.3, 2.5)
        h.boxz('d_win', x - 0.02, x + 0.05, 4.4, 5.2, 1.3, 2.5)
    h.done()
    w = B('glow')                                           # the lamp he wrote by
    w.boxz('d_bulb', -1.98, -1.84, y0 - 0.085, y0 - 0.075, 1.5, 1.78)
    w.done()

    v = B('v_village')                                      # the 1840s: cherry trees, a well, a dirt road, a rail fence and the ledge he liked to sit on
    v.boxz('d_dirt', X0, X1, -18, -11, -0.1, 0.06)
    for i in range(int((X1 - X0) / 2.4)):
        x = X0 + 0.4 + i * 2.4
        if -1.6 < x < 1.6:
            continue
        v.boxz('d_fence', x - 0.07, x + 0.07, -9.6, -9.46, 0, 1.15)
        for z in (0.45, 0.95):
            v.box('d_fence', x + 1.2, -9.5, z, 2.4, 0.07, 0.1, 0, 0.02 * ((i % 3) - 1))
    v.boxz('d_nwalk', -0.2, 1.3, -10, -1.9, 0, 0.09)
    for x, y, hh in ((-14, 3, 6.4), (-19, 10, 7), (-10, 13, 6), (14, 9, 6.6), (21, 3, 7), (28, 12, 6.2), (-31, 6, 6.6), (37, 5, 6)):
        v.cyl('trunk', (x, y, 0), (x, y, hh * 0.55), 0.24, 0.15, 6)
        for k in range(6):
            an = k * 1.05 + x
            v.cyl('trunk', (x, y, hh * (0.36 + k * 0.03)), (x + 1.3 * math.cos(an), y + 1.3 * math.sin(an), hh * 0.72 + k * 0.14), 0.09, 0.03, 4)
    for i in range(12):
        x = r.uniform(X0 + 3, X1 - 3)
        tree(v, x, r.uniform(19, Y1 - 2), 0, r.uniform(7, 10), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(2.2, 3.2))
    for i in range(7):
        v.ico('d_nrock' if i % 2 else 'd_nrock2', (30 + r.uniform(-7, 7), 20 + r.uniform(-3, 4), 0.3), r.uniform(1.4, 3.0), 1, 1.3, 1, 0.75)
    v.cyl('d_nrock2', (12, -4, 0), (12, -4, 0.9), 0.85, None, 10)
    for s in (-1, 1):
        v.boxz('d_wood', 12 + s * 0.9 - 0.06, 12 + s * 0.9 + 0.06, -4.06, -3.94, 0, 2.3)
    v.bar('d_wood', (11, -4, 2.2), (13, -4, 2.2), 0.12)
    v.cyl('d_wood', (12, -4, 1.2), (12, -4, 1.55), 0.2, None, 8)
    v.done()
    v = B('v_bloom')                                        # blossom and flowers: hidden in winter
    for x, y, hh in ((-14, 3, 6.4), (-19, 10, 7), (-10, 13, 6), (14, 9, 6.6), (21, 3, 7), (28, 12, 6.2), (-31, 6, 6.6), (37, 5, 6)):
        for k in range(3):
            v.ico('d_nblos', (x + r.uniform(-1, 1), y + r.uniform(-1, 1), hh * 0.62 + k * 0.7), 1.7 - k * 0.3, 1)
    for i in range(18):                                      # dahlias and heliotrope by the porch
        v.ico(('d_bflow1', 'd_bflow3', 'd_npnk')[i % 3], (-5.4 + (i % 9) * 1.05 + (0.9 if i > 8 and i % 9 > 4 else 0), -2.6 - (i // 9) * 0.6, 0.32), 0.27, 1)
    v.done()
    v = B('v_neighbor')
    clap_house(v, -40, -33, 14, 7, 2, 'd_bclap3', 'd_bshing', r)
    v.done()

    p = B('p_park')
    avenue(p, X0, X1, -18.0, -11.0, 0)
    p.boxz('d_nwalk', X0, X1, Y0, -18, -0.3, 0.16)
    p.boxz('d_nwalk', X0, X1, -11, -8, -0.3, 0.16)
    for poly in ([(-24, -8), (-20, -8), (-8, 11), (-12, 11)], [(24, -8), (28, -8), (16, 11), (12, 11)], [(-46, 11), (46, 11), (46, 14), (-46, 14)], [(-46, 24), (46, 24), (46, 26), (-46, 26)]):
        p.prism('d_nwalk', poly, 0.0, 0.1)
    for x in range(-44, 46, 2):                              # an iron fence round the cottage and the park
        if abs(x) < 3:
            continue
        p.boxz('d_nblk', x - 1, x + 1, -7.6, -7.54, 1.0, 1.08)
        p.boxz('d_nblk', x - 1, x + 1, -7.6, -7.54, 0.25, 0.32)
        for k in range(5):
            p.boxz('d_nblk', x - 1 + k * 0.4, x - 0.95 + k * 0.4, -7.6, -7.55, 0, 1.25)
    for s in (-1, 1):
        for k in range(20):
            y = -6 + k * 0.85
            p.boxz('d_nblk', s * 10.6 - 0.03, s * 10.6 + 0.03, y, y + 0.05, 0, 1.0)
        p.boxz('d_nblk', s * 10.6 - 0.04, s * 10.6 + 0.04, -6, 10.4, 0.92, 1.0)
    bx, by = 29.0, 18.5                                      # the bandstand, where the big bands played on summer nights
    p.cyl('d_nstone', (bx, by, 0), (bx, by, 1.1), 5.4, 5.2, 20)
    p.cyl('d_ntan', (bx, by, 1.1), (bx, by, 1.16), 5.0, None, 20)
    for k in range(8):
        an = k * math.pi / 4 + 0.39
        p.cyl('d_nwht', (bx + 4.6 * math.cos(an), by + 4.6 * math.sin(an), 1.1), (bx + 4.6 * math.cos(an), by + 4.6 * math.sin(an), 4.7), 0.2, 0.17, 8)
    p.cyl('d_nwht', (bx, by, 4.7), (bx, by, 5.2), 5.4, None, 20)
    p.cyl('d_ncopper', (bx, by, 5.2), (bx, by, 7.6), 5.6, 0.5, 20)
    p.sphere('d_bgold', (bx, by, 7.9), 0.35, 8, 6)
    for k in range(20):
        an = k * math.pi / 10
        p.box('d_bulb', bx + 5.45 * math.cos(an), by + 5.45 * math.sin(an), 4.72, 0.16, 0.16, 0.16)
    for x, y, hh in ((-38, 4, 9), (-30, 8, 10), (-34, 19, 9), (-16, 19, 9.5), (-3, 20, 10), (14, 21, 9), (40, 4, 9.5), (34, 7, 9), (18, 3, 8), (41, 20, 9), (-43, 21, 9)):
        tree(p, x, y, 0, hh, ('d_leaf', 'd_leaf2', 'd_leaf3')[(x + 60) % 3], 2.7)
    for x, y in ((-26, 9.6), (-20, 9.6), (20, 9.6), (4, 15.4), (-6, 15.4)):
        p.boxz('d_ngrn', x - 1.2, x + 1.2, y, y + 0.5, 0.42, 0.52)
        p.boxz('d_ngrn', x - 1.2, x + 1.2, y + 0.46, y + 0.54, 0.55, 1.05)
        for s in (-1, 1):
            p.boxz('d_nblk', x + s * 1.0 - 0.05, x + s * 1.0 + 0.05, y, y + 0.5, 0.05, 0.42)
    for x in (-36, -13, 13, 36):
        lamp(p, x, -8.4, 4.6)
    with placed(p, 39, -9.4, 0, 0):                          # the subway stairs at Kingsbridge Road
        p.boxz('d_nblk', -3, 2.4, -0.9, 0.9, 0.17, 0.2)
        for y in (-1, 1):
            p.boxz('d_ngrn', -3, 2.4, y - 0.05, y + 0.05, 0.16, 1.25)
            p.cyl('d_ngrn', (2.4, y, 0), (2.4, y, 2.3), 0.08, None, 6)
            p.sphere('d_lamp', (2.4, y, 2.5), 0.27, 8, 6)
        p.boxz('d_ngrn', 2.35, 2.45, -1, 1, 1.9, 2.4)
    p.done()
    n = B('n_center')                                       # the visitor center: dark slate and a roof like a bird's wings
    cx, cy = -33.0, 1.0
    n.boxz('d_nslat', cx - 5, cx + 5, cy, cy + 5.5, 0, 3.0)
    n.boxz('d_nglass', cx - 4.6, cx + 4.6, cy - 0.06, cy, 0.4, 2.7)
    for s in (-1, 1):
        q = [(cx, cy - 1.5, 3.3), (cx + s * 7.0, cy - 1.5, 5.0), (cx + s * 7.0, cy + 6.6, 5.0), (cx, cy + 6.6, 3.3)]
        q = q if s > 0 else q[::-1]
        quad(n, 'd_nblk', q)
        quad(n, 'd_nslat', [(a, b, c - 0.25) for a, b, c in q[::-1]])
        n.prism('d_nslat', [(cx, 3.0), (cx + s * 5, 3.0), (cx + s * 5, 4.4), (cx, 3.1)][::s], cy, cy + 5.5, axes='xzy')
    n.done()


# ---------------- Arthur Avenue ----------------
@model('dio_arthur')
def m_dio_arthur():
    """Arthur Avenue at 187th Street, Belmont. X runs north-east along the avenue; the front faces the south-east. The bakery's wall is cut away to show the oven.
    c1_ = the pushcart years; m1_ = the indoor market of 1941; t_ = today's tables and lights."""
    r = _random.Random(187)
    X0, X1, Y0, Y1, BOT = -112.0, 112.0, -15.0, 44.0, -6.0
    base = B('base')
    slab(base, X0, X1, Y0, Y1, BOT)
    avenue(base, X0, X1, -9.0, 5.0, 5.0)
    base.boxz('d_nwalk', X0, X1, Y0, -14.0, -0.3, 0.16)
    base.boxz('d_nasp', 60, 72, 5, Y1, -0.3, 0.03)           # 187th Street
    base.boxz('d_nwalk', 56.5, 60, 5, Y1, -0.3, 0.17)
    base.boxz('d_nwalk', 72, 75.5, 5, Y1, -0.3, 0.17)
    base.done()
    F = 10.0
    b = B('row')
    # the bakery: cut open on its left side
    bx0, bx1 = -58.0, -41.0
    walkup(b, bx0, bx1, F + 12.0, 16, 3, 'd_nbrk1', r, shops=0)
    b.boxz('d_nbrk1', bx0, bx1, F, F + 12, 4.7, 5.6)
    b.boxz('d_nroof', bx0 + 0.3, bx1 - 0.3, F + 0.3, F + 12, 5.6, 5.7)
    b.boxz('d_nbrk1', bx1 - 0.4, bx1, F, F + 12, 0, 4.7)
    b.boxz('d_nbrk1', bx0, bx0 + 0.4, F, F + 12, 0, 4.7)
    b.boxz('d_btile', bx0 + 0.4, bx1 - 0.4, F + 11.4, F + 12, 0, 4.7)
    b.boxz('d_ntan', bx0 + 0.4, bx1 - 0.4, F, F + 12, 0, 0.22)
    b.boxz('d_ngrn', bx0 + 0.1, bx1 - 0.1, F - 0.4, F + 0.1, 3.9, 5.5)
    letters(b, 'd_nwht', 'MADONIA BAKERY', (bx0 + bx1) / 2, F - 0.46, 4.35, 1.35, 0, 0.12)
    ox = bx0 + 5.4                                           # a brick oven, its mouth aglow
    b.boxz('d_nbrk3', ox - 3.6, ox + 3.6, F + 7.6, F + 11.6, 0.2, 3.9)
    b.prism('d_nblk', [(ox - 1.5, 1.3), (ox + 1.5, 1.3)] + [(ox + 1.5 * math.cos(q * math.pi / 8), 2.0 + 0.8 * math.sin(q * math.pi / 8)) for q in range(9)], F + 7.5, F + 7.62, axes='xzy')
    b.prism('d_bulba', [(ox - 1.2, 1.35), (ox + 1.2, 1.35)] + [(ox + 1.2 * math.cos(q * math.pi / 8), 1.8 + 0.5 * math.sin(q * math.pi / 8)) for q in range(9)], F + 7.44, F + 7.52, axes='xzy')
    b.boxz('d_wood', ox - 3.2, ox + 3.2, F + 3.4, F + 5.0, 0.95, 1.1)
    for s in (-3, 3):
        for y in (3.5, 4.8):
            b.boxz('d_wood', ox + s - 0.08, ox + s + 0.08, F + y - 0.08, F + y + 0.08, 0.2, 0.95)
    for i in range(9):
        b.sphere('d_nbread', (ox - 2.8 + i * 0.7, F + 4.2 + (i % 2) * 0.4, 1.24), 0.3, 8, 5, 1.2, 0.8, 0.65)
    for z in (1.0, 1.8, 2.6):                                # shelves of loaves and a glass counter
        b.boxz('d_wood', bx0 + 9.6, bx1 - 0.6, F + 10.6, F + 11.5, z, z + 0.08)
        for i in range(12):
            b.sphere('d_nbread', (bx0 + 10 + i * 0.52, F + 11, z + 0.24), 0.24, 8, 5, 0.9, 1.5, 0.8)
    b.boxz('d_nglass', bx0 + 9.6, bx1 - 1.8, F + 3.2, F + 4.4, 0.2, 1.3)
    b.boxz('d_nmetal', bx0 + 9.5, bx1 - 1.7, F + 3.1, F + 4.5, 1.3, 1.38)
    for i in range(3):
        b.box('d_bulb', bx0 + 4 + i * 4.6, F + 5, 4.5, 0.9, 0.4, 0.14)
    for x, y, m in ((ox + 0.2, F + 6.4, 'd_nwht'), (ox - 2.4, F + 2.8, 'd_nwht'), (bx1 - 4.6, F + 5.4, 'd_nwht'), (bx1 - 5, F + 1.8, 'd_nblu'), (bx1 - 6.8, F + 2, 'd_nred')):
        person_at(b, x, y, 0.22, m)
    b.bar('d_wood', (ox + 0.2, F + 6.6, 1.5), (ox + 0.1, F + 8.2, 1.6), 0.08)

    rows = ((-111, -93, 4, 'd_nbrk3', 3, ('FISH MARKET', 'CLAMS', 'PORK STORE')), (-92.6, -76, 3, 'd_nbrk2', 3, ('SALUMERIA', 'WINES', 'CAFFE')), (-75.6, -58.4, 5, 'd_nbrk4', 3, ('GROCERY', 'OLIVE OIL', 'CHEESE')),
            (31, 56.2, 4, 'd_nbrk3', 4, ('RAVIOLI', 'PASTICCERIA', 'BARBER', 'PIZZERIA')), (76, 111, 5, 'd_nbrk1', 6, ('CAFFE', 'BUTCHER', 'ESPRESSO', 'FLORIST', 'RISTORANTE', 'GELATO')))
    for a, c, fl, m, n, t in rows:
        walkup(b, a, c, F, 24, fl, m, r, shops=n, signs=t)
    # hams and cheeses in the windows, and the fish on ice outside
    for x in (-83.6, -86, -81.4, 84, 86.4):
        for k in range(4):
            b.cyl('d_nham', (x + k * 0.5, F - 0.55, 2.5), (x + k * 0.5, F - 0.55, 3.3), 0.13, 0.1, 6)
    for x in (-64.4, -62.6, -60.8):
        b.sphere('d_nchee', (x, F - 0.6, 2.7), 0.32, 8, 6, 1, 1, 1.35)
    b.boxz('d_nmetal', -110, -100, F - 2.0, F - 0.6, 0.7, 0.85)
    b.boxz('d_nice', -109.8, -100.2, F - 1.9, F - 0.7, 0.85, 1.0)
    for i in range(16):
        b.sphere(('d_nmetal', 'd_npnk', 'd_nred')[i % 3], (-109.4 + i * 0.58, F - 1.3 + (i % 2) * 0.35, 1.08), 0.2, 6, 4, 1.7, 0.7, 0.5)
    b.done()

    ch = B('church')                                        # Our Lady of Mount Carmel, round the corner on 187th Street (turned to face you)
    cx, cw = 66.0, 9.0
    ch.boxz('d_nbrk4', cx - cw, cx + cw, 30, Y1, 0, 13)
    ch.prism('d_nbrk4', [(cx - cw, 13), (cx, 19.5), (cx + cw, 13)], 30, Y1, axes='xzy')
    ch.boxz('d_nstone', cx - cw - 0.2, cx + cw + 0.2, 29.7, 30, 5.6, 6.0)
    for s in (-1, 1):
        ch.boxz('d_nbrk4', cx + s * (cw + 1.2) - 2.2, cx + s * (cw + 1.2) + 2.2, 29.6, 34, 0, 18)
        ch.cyl('d_ncopper', (cx + s * (cw + 1.2), 31.8, 18), (cx + s * (cw + 1.2), 31.8, 22.4), 3.1, 0.1, 4)
        ch.boxz('d_win', cx + s * (cw + 1.2) - 0.7, cx + s * (cw + 1.2) + 0.7, 29.5, 29.7, 13, 16)
        ch.boxz('d_win', cx + s * 5.4 - 0.8, cx + s * 5.4 + 0.8, 29.85, 30.1, 7, 11)
        ch.boxz('d_bwood2', cx + s * 5.4 - 1.0, cx + s * 5.4 + 1.0, 29.85, 30.1, 0.6, 3.6)
    ch.prism('d_npur', [(cx + 1.9 * math.cos(q * math.pi / 8), 10.2 + 1.9 * math.sin(q * math.pi / 8)) for q in range(16)], 29.7, 30.1, axes='xzy')
    ch.boxz('d_bwood2', cx - 1.5, cx + 1.5, 29.7, 30.1, 0.6, 4.6)
    ch.boxz('d_nwht', cx - 0.12, cx + 0.12, 30.0, 30.3, 19.4, 22)
    ch.boxz('d_nwht', cx - 0.7, cx + 0.7, 30.0, 30.3, 20.8, 21.05)
    for i in range(4):
        ch.boxz('d_nstone', cx - 7 + i * 0.3, cx + 7 - i * 0.3, 27.6 + i * 0.6, 30, 0, 0.15 + i * 0.15)
    ch.done()

    m1 = B('m1_market')                                     # the retail market: one big brick hall with a sawtooth of skylights
    a, c = -40.0, 30.4
    m1.boxz('d_nbrk2', a, c, F, F + 26, 0, 6.6)
    m1.boxz('d_nstone', a - 0.1, c + 0.1, F - 0.3, F + 0.2, 6.0, 7.0)
    m1.boxz('d_nroof', a + 0.4, c - 0.4, F + 0.4, F + 25.6, 6.6, 6.7)
    for i in range(9):
        x = a + 4 + i * 7.2
        m1.prism('d_nroof', [(x, 6.6), (x + 5.4, 6.6), (x + 5.4, 8.4)], F + 4, F + 23, axes='xzy')
        quad(m1, 'd_nglass', [(x, F + 4, 6.75), (x + 5.38, F + 4, 8.5), (x + 5.38, F + 23, 8.5), (x, F + 23, 6.75)])
    lit_sign(m1, 'ARTHUR AVENUE RETAIL MARKET', -4.8, F - 0.5, 4.5, 1.7, 40, 2.1, 'd_nred', 'd_nwht')
    for i in range(11):
        x = a + 2 + i * 6.2
        if -9 < x < -1:
            m1.boxz('d_nblk', x, x + 4.6, F - 0.1, F + 0.05, 0.2, 3.6)
        else:
            m1.boxz('d_shop', x, x + 4.8, F - 0.1, F + 0.05, 0.7, 3.9)
    for i in range(26):
        x = a + 1.6 + i * 2.6
        if -9 < x < 0:
            continue
        m1.boxz('d_wood', x, x + 2.2, F - 1.7, F - 0.4, 0.2, 0.7)
        m1.boxz(('d_good1', 'd_good2', 'd_good3', 'd_good4', 'd_npur')[i % 5], x + 0.1, x + 2.1, F - 1.6, F - 0.5, 0.7, 0.95)
    for i, cc in enumerate(('d_nflag1', 'd_nflag2', 'd_nflag3')):
        m1.boxz(cc, -7 + i * 1.5, -5.5 + i * 1.5, F - 0.9, F - 0.86, 7.2, 9.6)
    m1.done()

    c1 = B('c1_carts')                                      # before 1941: an open lot and a street full of pushcarts
    walkup(c1, -39.6, -20, F, 24, 4, 'd_nbrk2', r, shops=3, signs=('PANE', 'BANCA', 'FARMACIA'))
    walkup(c1, -19.6, 4, F, 24, 3, 'd_nbrk4', r, shops=4, signs=('MACELLERIA', 'SHOES', 'VINO', 'TAILOR'))
    walkup(c1, 4.4, 30.4, F, 24, 4, 'd_nbrk1', r, shops=4, signs=('LATTE', 'HARDWARE', 'FRUTTA', 'COAL'))
    for side, y in ((0, 3.9), (1, -7.9)):
        for i in range(30):
            x = X0 + 5 + i * 7.3 + side * 3
            if 56 < x < 76 or x > X1 - 4:
                continue
            c1.boxz('d_wagon', x - 1.5, x + 1.5, y - 0.75, y + 0.75, 0.8, 1.0)
            for s in (-0.8, 0.8):
                c1.cyl('d_wagon', (x + 0.6, y + s, 0.5), (x + 0.6, y + s + 0.08, 0.5), 0.5, None, 10)
            for k in range(6):
                c1.ico(('d_good1', 'd_good2', 'd_good3', 'd_good4')[(i + k // 3) % 4], (x - 1.2 + k * 0.48, y + (k % 2) * 0.4 - 0.2, 1.15), 0.28, 1)
            if i % 2:
                c1.cyl('d_wood', (x, y, 1.0), (x, y, 2.7), 0.05, None, 4)
                c1.cyl(('d_umb', 'd_aw1', 'd_aw2')[i % 3], (x, y, 2.5), (x, y, 3.2), 1.6, 0.05, 8)
    c1.done()

    t = B('t_lights')                                       # tables outside and lights across the street
    for i in range(11):
        x = X0 + 10 + i * 20
        for k in range(15):
            y = -12.4 + k * (F + 11.8) / 14
            zz = 7.6 - 1.5 * math.sin(math.pi * k / 14)
            t.box(('d_bulb', 'd_nflag1', 'd_nflag3')[k % 3], x, y, zz, 0.24, 0.24, 0.24)
        t.cyl('d_nblk', (x, -12.6, 0), (x, -12.6, 7.7), 0.09, 0.06, 6)
    for i in range(16):
        x = -92 + i * 1.0 if False else (78 + i * 2.1)
        if x > X1 - 2:
            break
        y = F - 3.2 + (i % 2) * 0.9
        t.cyl('d_nwht', (x, y, 0.85), (x, y, 0.93), 0.5, None, 10)
        t.cyl('d_nblk', (x, y, 0.16), (x, y, 0.85), 0.06, None, 5)
        for s in (-1, 1):
            t.boxz('d_ngrn', x + s * 0.8 - 0.2, x + s * 0.8 + 0.2, y - 0.2, y + 0.2, 0.5, 0.58)
            t.boxz('d_ngrn', x + s * 1.0 - 0.03, x + s * 1.0 + 0.03, y - 0.2, y + 0.2, 0.5, 1.05)
    for x in (80, 86, 92, 98, 104):
        t.cyl('d_wood', (x, F - 2.8, 0), (x, F - 2.8, 2.9), 0.05, None, 5)
        t.cyl(('d_nflag1', 'd_nwht', 'd_nflag3')[(x // 6) % 3], (x, F - 2.8, 2.5), (x, F - 2.8, 3.3), 1.9, 0.05, 8)
    t.done()
    for i, x in enumerate((-101, -70, -30, -12, 14, 42, 94)):
        pass
    tr = B('trees')
    for i, x in enumerate((-100, -72, -30, 18, 46, 98)):
        tree(tr, x, -11.6, 0.1, 6.4 + i % 3, ('d_leaf', 'd_leaf2', 'd_leaf3')[i % 3], 2.2)
    for x in (-86, -60, -14, 34, 80):
        lamp(tr, x, 5.9, 6)
    tr.done()


# ---------------- the tip of City Island ----------------
@model('dio_belden')
def m_dio_belden():
    """Belden Point, where City Island Avenue runs out of island. X runs west to east seen from the water; the restaurants look over the Sound.
    j_ = Johnny's Reef (1974), s_ = Sammy's Fish Box (1966). The Stepping Stones lighthouse has been moved much closer."""
    r = _random.Random(1974)
    X0, X1, Y0, Y1, WL, BOT = -120.0, 124.0, -62.0, 50.0, -2.2, -9.5
    b = B('base')
    b.boxz('d_bmud', X0, X1, Y0, Y1, BOT, -7.4)
    b.boxz('d_water2', X0, X1, Y0, Y1, -7.4, WL - 0.25)
    b.boxz('d_water', X0, X1, Y0, Y1, WL - 0.25, WL)
    isl = [(-70, Y1), (-72, 24), (-64, 2), (-46, -13), (-10, -18), (30, -17), (52, -8), (62, 10), (66, 30), (64, Y1)]
    b.prism('d_lot2', isl, -7.6, 0.0)
    big = [(-73, Y1), (-75, 24), (-66.6, 0), (-47.4, -15.6), (-10, -20.8), (31, -19.8), (54.4, -10), (65, 9), (69, 30), (67, Y1)]
    b.prism('d_nrock', big, -7.6, -1.2)
    for i in range(80):                                      # riprap along the shore
        q = r.random() * (len(big) - 1)
        k = int(q)
        f = q - k
        x, y = big[k][0] * (1 - f) + big[k + 1][0] * f, big[k][1] * (1 - f) + big[k + 1][1] * f
        if y > Y1 - 2:
            continue
        b.ico(('d_nrock', 'd_nrock2')[i % 2], (x + r.uniform(-1, 1), y + r.uniform(-1, 1), -1.2 + r.uniform(-0.6, 0.5)), r.uniform(0.7, 1.5), 1, 1, 1, 0.7)
    b.boxz('d_nasp', -7, 5, 8, Y1, 0, 0.06)                  # City Island Avenue, down to its last few feet
    b.boxz('d_nasp', -62, 58, 14, 30, 0, 0.05)               # the parking lots
    for i in range(30):
        x = -58 + i * 4
        if -9 < x < 6:
            continue
        b.boxz('d_nwht', x - 0.06, x + 0.06, 22.5, 27.5, 0.05, 0.08)
    for a, c in ((-10, -7), (5, 8)):
        b.boxz('d_nwalk', a, c, 8, Y1, 0, 0.16)
    b.done()

    hs = B('houses')
    walls = ('d_bclap', 'd_bclap2', 'd_bclap3', 'd_bclap4')
    for i, x in enumerate((-60, -47, -34, 14, 27, 40, 52)):
        clap_house(hs, x, x + 8.5, 35, 9, 2, walls[i % 4], 'd_bshing', r)
    for i in range(16):
        x = r.uniform(-66, 60)
        if -10 < x < 9:
            continue
        tree(hs, x, r.uniform(46, 48.5), 0, r.uniform(5, 8), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(1.8, 2.6))
    for x in (-9, 7):
        lamp(hs, x, 12, 6)
        lamp(hs, x, 32, 6)
    hs.done()

    j = B('j_johnnys')                                      # a long low white building, and rows of blue tables by the water
    a, c = 8.0, 50.0
    j.boxz('d_nwht', a, c, 0, 12, 0, 5.2)
    j.boxz('d_nblu', a - 0.3, c + 0.3, -0.5, 12.2, 5.2, 6.4)
    j.boxz('d_nroof', a + 0.5, c - 0.5, 0.4, 11.6, 6.4, 6.5)
    for i in range(9):
        j.boxz('d_nglass', a + 1.0 + i * 4.6, a + 4.8 + i * 4.6, -0.12, 0.05, 1.1, 4.3)
        j.boxz('d_nblu', a + 0.2 + i * 4.6, a + 0.6 + i * 4.6, -0.2, 0.05, 0, 5.2)
    lit_sign(j, "JOHNNY'S REEF", 29, -0.9, 6.9, 3.0, 28, 3.6, 'd_nblu', 'd_nwht')
    lit_sign(j, 'FRIED SHRIMP  CLAMS  FISH', 29, -0.6, 4.35, 0.75, 20, 0.95, 'd_nred', 'd_nwht')
    j.prism('d_nstone', [(-14, -17), (30, -16), (50, -7), (52, -0.5), (-14, -0.5)], 0.0, 0.14)
    for i in range(12):
        for k in range(3):
            x, y = -11 + i * 5.0, -3.4 - k * 4.0
            if x > 42 and k > 0 or x > 32 and k > 1:
                continue
            j.boxz('d_npool', x - 1.2, x + 1.2, y - 0.5, y + 0.5, 0.85, 0.97)
            for s in (-1, 1):
                j.boxz('d_npool', x - 1.2, x + 1.2, y + s * 1.05 - 0.2, y + s * 1.05 + 0.2, 0.52, 0.62)
                j.bar('d_npool', (x + s * 0.8, y - 0.9, 0.1), (x + s * 0.8, y + 0.4, 0.88), 0.12)
                j.bar('d_npool', (x + s * 0.8, y + 0.9, 0.1), (x + s * 0.8, y - 0.4, 0.88), 0.12)
            if (i + k) % 3 == 0:
                j.cyl('d_nwht', (x, y, 0.9), (x, y, 3.1), 0.05, None, 5)
                j.cyl(('d_nred', 'd_nwht', 'd_nblu')[(i + k) % 9 // 3], (x, y, 2.7), (x, y, 3.5), 1.7, 0.05, 8)
            if (i * 7 + k * 3) % 4:
                j.box('d_nred', x - 0.4, y, 1.03, 0.5, 0.35, 0.1)
                j.sphere('d_nbread', (x - 0.4, y, 1.12), 0.14, 6, 4)
                person_at(j, x + 0.3, y - 1.0, 0.15, ('d_nred', 'd_nblu', 'd_nwht', 'd_nyel', 'd_ngrn')[(i + k) % 5], 0.86)
                person_at(j, x - 0.6, y + 1.0, 0.15, ('d_npur', 'd_nora', 'd_nblk', 'd_npnk')[(i + 2 * k) % 4], 0.86)
    for i in range(26):                                      # a railing at the edge
        q = i / 25
        x = -14 + 44 * q if q <= 1 else 30
        j.boxz('d_nwht', x - 0.05, x + 0.05, -17.1 + q, -17 + q, 0, 1.1)
    j.bar('d_nwht', (-14, -17.05, 1.08), (30, -16.05, 1.08), 0.08)
    j.bar('d_nwht', (30, -16.05, 1.08), (50, -7.05, 1.08), 0.08)
    j.done()

    s = B('s_sammys')                                       # the Fish Box: brick and timber, a big red sign, a fish on the roof
    a, c = -56.0, -18.0
    s.boxz('d_nbrk1', a, c, -4, 12, 0, 6.4)
    s.boxz('d_nroof', a + 0.5, c - 0.5, -3.6, 11.6, 6.4, 6.5)
    s.boxz('d_bwood2', a - 0.3, c + 0.3, -4.4, -3.9, 5.2, 7.2)
    s.boxz('d_bwood2', a - 0.3, c + 0.3, 12.0, 12.4, 5.2, 7.2)
    lit_sign(s, "SAMMY'S FISH BOX", -37, -4.7, 5.5, 2.3, 26, 2.8, 'd_nred', 'd_nwht')
    for i in range(8):
        s.boxz('d_nglass', a + 1.2 + i * 4.6, a + 4.6 + i * 4.6, -4.12, -3.95, 1.0, 4.4)
        q = [(a + 0.9 + i * 4.6, -4.1, 5.0), (a + 4.9 + i * 4.6, -4.1, 5.0), (a + 4.9 + i * 4.6, -5.6, 4.2), (a + 0.9 + i * 4.6, -5.6, 4.2)]
        quad(s, ('d_nred', 'd_nwht')[i % 2], q)
        quad(s, ('d_nred', 'd_nwht')[i % 2], q[::-1])
    s.sphere('d_nred', (-37, 3, 9.6), 1.0, 12, 8, 3.4, 0.5, 1.25)   # a big red snapper
    s.prism('d_nred', [(-40.0, 9.6), (-42.4, 11.2), (-41.8, 9.6), (-42.4, 8.0)], 2.75, 3.25, axes='xzy')
    s.prism('d_nora', [(-38.4, 10.6), (-36.4, 12.0), (-35.4, 10.7)], 2.85, 3.15, axes='xzy')
    s.sphere('d_nwht', (-34.6, 2.5, 9.9), 0.24, 8, 6)
    s.sphere('d_nblk', (-34.55, 2.32, 9.9), 0.12, 6, 5)
    for x in (-39, -35):
        s.cyl('d_nblk', (x, 3, 6.4), (x, 3, 8.8), 0.12, None, 5)
    s.prism('d_plank', [(-56, -9.5), (-46, -12.4), (-18, -16), (-18, -4), (-56, -4)], 0.0, 0.2)
    for i in range(7):
        x, y = -52 + i * 5.2, -7.0 - (i % 2) * 0.8
        s.cyl('d_nwht', (x, y, 0.85), (x, y, 0.95), 0.9, None, 12)
        s.cyl('d_nblk', (x, y, 0.2), (x, y, 0.85), 0.08, None, 5)
        s.ico('d_nred', (x, y, 1.05), 0.22, 1, 1.6, 0.8, 0.5)
        for q in (0, 2.1, 4.2):
            person_at(s, x + 1.35 * math.cos(q + i), y + 1.35 * math.sin(q + i), 0.2, ('d_nblu', 'd_nwht', 'd_npur', 'd_ngrn')[(i + int(q)) % 4], 0.86)
    s.done()

    l = B('lighthouse')                                     # Stepping Stones, 1877: a brick house with a mansard roof and a lamp, on a pile of rocks
    lx, ly = 98.0, -30.0
    for i in range(46):
        an, d = r.uniform(0, 6.28), r.uniform(0, 10)
        l.ico(('d_nrock', 'd_nrock2')[i % 2], (lx + d * math.cos(an), ly + d * 0.8 * math.sin(an), WL - 0.2 + max(0, 9 - d) * 0.12), r.uniform(1.2, 2.2), 1, 1, 1, 0.7)
    l.cyl('d_nstone', (lx, ly, WL), (lx, ly, 1.8), 6.6, 6.2, 20)
    l.boxz('d_nbrk1', lx - 4.3, lx + 4.3, ly - 4.3, ly + 4.3, 1.8, 8.2)
    l.prism('d_nslat', [(lx - 4.8, 8.2), (lx - 3.7, 11.0), (lx + 3.7, 11.0), (lx + 4.8, 8.2)], ly - 4.4, ly + 4.4, axes='xzy')
    l.boxz('d_nstone', lx - 4.7, lx + 4.7, ly - 4.7, ly + 4.7, 7.9, 8.3)
    l.boxz('d_nbrk1', lx - 1.7, lx + 1.7, ly - 5.4, ly - 2.0, 1.8, 11.6)
    l.boxz('d_nstone', lx - 2.0, lx + 2.0, ly - 5.7, ly - 1.7, 11.4, 11.9)
    l.cyl('d_nglass', (lx, ly - 3.7, 11.9), (lx, ly - 3.7, 14.2), 1.05, None, 10)
    l.cyl('d_bulb', (lx, ly - 3.7, 12.3), (lx, ly - 3.7, 13.7), 0.5, None, 8)
    l.cyl('d_nblk', (lx, ly - 3.7, 14.2), (lx, ly - 3.7, 15.6), 1.35, 0.1, 10)
    for q in range(10):
        an = q * math.pi / 5
        l.bar('d_nwht', (lx + 1.9 * math.cos(an), ly - 3.7 + 1.9 * math.sin(an), 11.9), (lx + 1.9 * math.cos(an), ly - 3.7 + 1.9 * math.sin(an), 12.8), 0.07)
    for z in (2.9, 5.6):
        for x in (-3.1, 3.1):
            l.boxz('d_win', lx + x - 0.5, lx + x + 0.5, ly - 4.4, ly - 4.25, z, z + 1.6)
        l.boxz('d_win', lx - 0.5, lx + 0.5, ly - 5.5, ly - 5.35, z, z + 1.6)
    l.done()


@model('gull')
def m_gull():   # a seagull on the wing, 1.4 m across (the tint makes it a raven)
    b = B('tint_gull')
    b.sphere('tint', (0, 0, 0), 0.17, 8, 6, 2.2, 1, 0.9)
    b.sphere('tint', (0.42, 0, 0.07), 0.11, 7, 5, 1.2, 1, 1)
    b.cyl('d_nora', (0.52, 0, 0.06), (0.68, 0, 0.03), 0.035, 0.01, 5)
    for s in (-1, 1):
        for a, c in (([(0.16, s * 0.1, 0.05), (-0.14, s * 0.1, 0.05), (-0.12, s * 0.46, 0.24), (0.12, s * 0.46, 0.24)], 'tint'), ([(0.12, s * 0.46, 0.24), (-0.12, s * 0.46, 0.24), (-0.2, s * 0.86, 0.14), (-0.08, s * 0.86, 0.14)], 'tint')):
            quad(b, c, a); quad(b, c, a[::-1])
    quad(b, 'tint', [(-0.3, -0.05, 0), (-0.3, 0.05, 0), (-0.56, 0.12, 0.02), (-0.56, -0.12, 0.02)])
    b.done()
