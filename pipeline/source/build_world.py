"""Historical layers: landfill, places, parks, grid, built-up model, boundaries, labels, bridges/tunnels, events."""
import json, math, pickle, base64, io
import numpy as np
from PIL import Image, ImageDraw
from geo import *
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import split

ST = {r['Station ID']: r for r in json.load(open(DATA + '/package/stations.json'))}
at, OFF, V, U, O = manhattan_grid(ST)
d = pickle.load(open('' + OUT + '/land.pkl', 'rb'))
bor, ctx, allland = d['bor'], d['ctx'], d['allland']
man = bor['Manhattan']


def P(lon, lat):
    return to_xy(lon, lat)


def poly_ll(pts):
    return proj(Polygon(pts))


def geom_out(g, tol=0.006):
    g = g.simplify(tol)
    polys = g.geoms if hasattr(g, 'geoms') else [g]
    out = []
    for p in polys:
        if p.is_empty or p.area < 1e-5:
            continue
        rings = [[[round(x, 4), round(y, 4)] for x, y in p.exterior.coords]]
        for h in p.interiors:
            rings.append([[round(x, 4), round(y, 4)] for x, y in h.coords])
        out.append(rings)
    return out


def line_out(pts_ll):
    return [[round(a, 4), round(b, 4)] for a, b in (to_xy(*p) for p in pts_ll)]


W = {}
# ---------------- land layers ----------------
W['land'] = {k: geom_out(g, 0.008) for k, g in bor.items()}
W['ctx'] = {k: geom_out(g, 0.02) for k, g in ctx.items()}

# ---------------- landfill (approximate) ----------------
water = proj(box(*BBOX)).difference(allland)
bpc_line = [(-74.0172, 40.7040), (-74.0160, 40.7080), (-74.0148, 40.7105), (-74.0138, 40.7130), (-74.0130, 40.7155), (-74.0127, 40.7185)]
bpc_poly = poly_ll(bpc_line + [(-74.025, 40.7185), (-74.025, 40.7040)])
BPC = man.intersection(bpc_poly)
pre = man.difference(BPC)
pre_water = proj(box(*BBOX)).difference(pre)
bway = LineString([P(-74.0150, 40.7030), P(-74.0140, 40.7049), P(-74.0060, 40.7128), P(-74.0013, 40.7193), P(-73.9970, 40.7260)])
east_side = poly_ll([(-74.0150, 40.7030), (-74.0140, 40.7049), (-74.0060, 40.7128), (-74.0013, 40.7193), (-73.9970, 40.7260), (-73.96, 40.7260), (-73.96, 40.695), (-74.0150, 40.695)])
west_side = poly_ll([(-74.0150, 40.7030), (-74.0140, 40.7049), (-74.0060, 40.7128), (-74.0013, 40.7193), (-73.9970, 40.7260), (-74.0, 40.742), (-74.03, 40.742), (-74.03, 40.695), (-74.0150, 40.695)])
fills = []


def band(region, d0, d1, side_poly, wat):
    near1 = wat.buffer(d1)
    near0 = wat.buffer(d0) if d0 > 0 else None
    b = pre.intersection(region).intersection(side_poly).intersection(near1)
    if near0 is not None:
        b = b.difference(near0)
    return b

lower = poly_ll([(-74.03, 40.695), (-73.985, 40.695), (-73.985, 40.7125), (-74.03, 40.7185)])
fills.append(dict(name='Lower Manhattan waterfront (Front St to South St)', year=1810, g=band(lower, 0, 0.07, east_side, pre_water)))
fills.append(dict(name='Lower Manhattan waterfront (Water St to Front St)', year=1780, g=band(lower, 0.07, 0.15, east_side, pre_water)))
fills.append(dict(name='Lower Manhattan waterfront (Pearl St to Water St)', year=1700, g=band(lower, 0.15, 0.24, east_side, pre_water)))
fills.append(dict(name='Hudson waterfront (Washington St to West St)', year=1830, g=band(lower, 0, 0.08, west_side, pre_water)))
fills.append(dict(name='Hudson waterfront (Greenwich St to Washington St)', year=1795, g=band(lower, 0.08, 0.17, west_side, pre_water)))
mid_w = poly_ll([(-74.03, 40.7185), (-74.0, 40.7185), (-73.995, 40.742), (-74.03, 40.742)])
fills.append(dict(name='Lower West Side waterfront', year=1850, g=band(mid_w, 0, 0.11, west_side, pre_water)))
mid_e = poly_ll([(-73.995, 40.7090), (-73.96, 40.7090), (-73.96, 40.742), (-73.985, 40.742)])
fills.append(dict(name='Lower East Side waterfront (Corlears Hook, Stuyvesant Cove)', year=1840, g=band(mid_e, 0, 0.14, east_side.union(mid_e), pre_water)))
fills.append(dict(name='Battery Park City', year=1976, g=BPC))
gi = man.intersection(poly_ll([(-74.03, 40.680), (-74.00, 40.680), (-74.00, 40.6893), (-74.03, 40.6893)]))
fills.append(dict(name='Governors Island expansion (subway excavation fill)', year=1910, g=gi))
W['fills'] = [dict(name=f['name'], year=f['year'], g=geom_out(f['g'], 0.004)) for f in fills if not f['g'].is_empty]
# Marble Hill: pre-1895 land bridge (before Harlem Ship Canal), pre-1914 Spuyten Duyvil Creek water
W['oldLand'] = [dict(name='Marble Hill joined to Manhattan Island', until=1895,
                     g=geom_out(proj(LineString([(-73.9225, 40.8760), (-73.9175, 40.8752), (-73.9125, 40.8738)])).buffer(0.09)))]
W['oldWater'] = [dict(name='Spuyten Duyvil Creek (filled 1914)', until=1914,
                      line=line_out([(-73.9232, 40.8788), (-73.9195, 40.8795), (-73.9150, 40.8790), (-73.9115, 40.8778), (-73.9098, 40.8758), (-73.9100, 40.8740)]), w=0.07),
                 dict(name='Collect Pond', until=1811, poly=geom_out(proj(Point(-74.0013, 40.7162)).buffer(1.0)))]
# Collect pond: ellipse
cp = affinity.scale(proj(Point(-74.0012, 40.7163)).buffer(0.2), 1.25, 0.95)
W['oldWater'][1]['poly'] = geom_out(cp, 0.003)
W['oldWater'].append(dict(name='Canal (Canal Street) 1805–1821', since=1805, until=1821,
                          line=line_out([(-74.0016, 40.7178), (-74.0030, 40.7192), (-74.0062, 40.7213), (-74.0090, 40.7230), (-74.0112, 40.7248)]), w=0.025))
W['oldWater'].append(dict(name="Lispenard's Meadow (marsh)", until=1820,
                          poly=geom_out(affinity.scale(proj(Point(-74.0065, 40.7215)).buffer(0.18), 1.4, 0.9), 0.003), marsh=True))

# ---------------- places ----------------
def gpoly(a1, s1, a2, s2):
    return [at(a1, s1), at(a2, s1), at(a2, s2), at(a1, s2)]

def grid_rect(lon, lat, along, across, a=29):   # a rectangle (km) lined up with the Manhattan grid, centred on lon/lat
    import math as _m
    r = _m.radians(a); U = (_m.sin(r) / 84.37, _m.cos(r) / 110.99); V = (_m.cos(r) / 84.37, -_m.sin(r) / 110.99)
    return [(lon + U[0] * su * along / 2 + V[0] * sv * across / 2, lat + U[1] * su * along / 2 + V[1] * sv * across / 2)
            for su, sv in ((-1, -1), (-1, 1), (1, 1), (1, -1))]

W['places'] = [
    dict(id='wall', name='The wall of Wall Street', since=1653, until=1699, kind='wall',
         line=line_out([(-74.0072, 40.7057), (-74.0090, 40.7063), (-74.0105, 40.7069), (-74.0118, 40.7076), (-74.0130, 40.7082)])),
    dict(id='fort', name='Fort Amsterdam', since=1625, until=1790, kind='fort', poly=geom_out(proj(Point(-74.0137, 40.7041)).buffer(0.07, cap_style=3))),
    dict(id='cpark1', name='Central Park', since=1857.755, kind='park', poly=geom_out(poly_ll(gpoly('5', 59.3, '8', 106)), 0.001)),
    dict(id='cpark2', name='Central Park (extension to 110th St)', since=1863, kind='park', poly=geom_out(poly_ll(gpoly('5', 106, '8', 110)), 0.001)),
    dict(id='seneca', name='Seneca Village', since=1825, until=1857.755, kind='village', poly=geom_out(poly_ll(gpoly('7', 82, '8', 89)), 0.001)),
    dict(id='resv1', name='Croton Receiving Reservoir', since=1842, until=1931, kind='reservoir', poly=geom_out(poly_ll(gpoly('6', 79, '7', 86)), 0.001)),
    dict(id='lawn', name='Great Lawn', since=1936, kind='lawn', poly=geom_out(poly_ll(gpoly('6', 79.4, '7', 85.6)), 0.001)),
    dict(id='resv2', name='Central Park Reservoir', since=1862, kind='reservoir',
         poly=geom_out(poly_ll([at(OFF['5'] + 0.03, 86.3), at(OFF['8'] - 0.05, 86.6), at(OFF['8'] - 0.08, 93), at(OFF['6'] + 0.05, 95.8), at(OFF['5'] + 0.05, 95.5)]), 0.001)),
    dict(id='pp', name='Prospect Park', since=1867, kind='park', poly=geom_out(poly_ll([(-73.9775, 40.6735), (-73.9690, 40.6745), (-73.9620, 40.6700), (-73.9605, 40.6560),
                                                                                       (-73.9640, 40.6505), (-73.9720, 40.6500), (-73.9785, 40.6570), (-73.9800, 40.6640)]), 0.002)),
    dict(id='wsqf', name="Potter's field (Washington Square)", since=1797.3, until=1826.405, kind='field', poly=geom_out(poly_ll(grid_rect(-73.9973, 40.7308, 0.15, 0.29)), 0.001)),
    dict(id='wsqp', name='Washington Military Parade Ground', since=1826.405, until=1850, kind='parade', poly=geom_out(poly_ll(grid_rect(-73.9973, 40.7308, 0.15, 0.29)), 0.001)),
    dict(id='wsq', name='Washington Square', since=1850, kind='park', poly=geom_out(poly_ll(grid_rect(-73.9973, 40.7308, 0.15, 0.29)), 0.001)),
    dict(id='usq', name='Union Square', since=1839.5, kind='park', poly=geom_out(poly_ll(grid_rect(-73.9903, 40.7359, 0.245, 0.105)), 0.001)),
    dict(id='msq', name='Madison Square', since=1847.36, kind='park', poly=geom_out(poly_ll(grid_rect(-73.9879, 40.742, 0.25, 0.105)), 0.001)),
    dict(id='penn', name='Pennsylvania Station', since=1910, until=1966, kind='building', poly=geom_out(poly_ll(gpoly(OFF['7'] + 0.03, 31.05, OFF['8'] - 0.03, 32.95)), 0.0005)),
    dict(id='msg', name='Madison Square Garden', since=1968, kind='building2', poly=geom_out(proj(Point(*at((OFF['7'] + OFF['8']) / 2, 32))).buffer(0.08), 0.002)),
    dict(id='farley', name='Farley Post Office / Moynihan Train Hall', since=1914, kind='building2', poly=geom_out(poly_ll(gpoly(OFF['8'] + 0.03, 31.05, OFF['9'] - 0.03, 32.95)), 0.0005)),
    dict(id='gcd', name='Grand Central Depot', since=1871, until=1910, kind='building', poly=geom_out(poly_ll(gpoly(OFF['Madison'] + 0.04, 42.1, OFF['Lex'] - 0.04, 45)), 0.0005)),
    dict(id='gct', name='Grand Central Terminal', since=1913, kind='building', poly=geom_out(poly_ll(gpoly(OFF['Madison'] + 0.05, 42.1, OFF['Lex'] - 0.05, 44.6)), 0.0005)),
    dict(id='hline', name='High Line', since=2009, kind='parkline'),
]
W['bronxRiver'] = line_out([(-73.866, 40.903), (-73.869, 40.893), (-73.872, 40.880), (-73.874, 40.868), (-73.876, 40.857), (-73.877, 40.847),
                            (-73.879, 40.838), (-73.878, 40.828), (-73.874, 40.818), (-73.872, 40.810), (-73.870, 40.803)])

# ---------------- municipal extent ----------------
brx = bor['Bronx']
riv = LineString([P(-73.866, 40.95), P(-73.866, 40.903)] + [tuple(p) for p in W['bronxRiver']][1:] + [P(-73.868, 40.79)])
parts = split(brx, riv)
west, east = [], []
for g in parts.geoms:
    (west if g.centroid.x < riv.interpolate(riv.project(g.centroid)).x else east).append(g)
W['bronxWest'] = geom_out(unary_union(west), 0.01)
W['bronxEast'] = geom_out(unary_union(east), 0.01)

# ---------------- Manhattan grid streets ----------------
gridlines = []
def street_s(lon, lat):
    p = np.array(to_xy(lon, lat)) - O
    return float(p @ V / (V @ V))

FRONTIER = [(1625, street_s(-74.0135, 40.7045)), (1653, street_s(-74.0100, 40.7068)), (1700, street_s(-74.0075, 40.7095)),
            (1730, street_s(-74.0060, 40.7115)), (1760, street_s(-74.0040, 40.7145)), (1790, street_s(-74.0010, 40.7185)),
            (1810, 1.0), (1825, 8), (1840, 14), (1850, 23), (1860, 42), (1870, 59), (1880, 86), (1890, 116), (1900, 145),
            (1910, 181), (1920, 207), (1935, 222)]
W['frontier'] = [[y, round(s_, 2)] for y, s_ in FRONTIER]
W['grid'] = {'O': [float(O[0]), float(O[1])], 'V': [float(V[0]), float(V[1])], 'U': [float(U[0]), float(U[1])], 'off': OFF}


def front_year(stn):
    for (y0, s0), (y1, s1) in zip(FRONTIER, FRONTIER[1:]):
        if s0 <= stn <= s1:
            return y0 + (y1 - y0) * (stn - s0) / (s1 - s0)
    return 1935 if stn > FRONTIER[-1][1] else 1625

village_excl = poly_ll([at('6', 14), at('6', -3), (-74.03, 40.70), (-74.03, 40.745)])
cp_full = poly_ll(gpoly('5', 59.3, '8', 110))
for stn in range(1, 221):
    a = at(OFF['12'] - 0.6, stn); b = at(OFF['D'] + 0.5, stn)
    ln = proj(LineString([a, b])).intersection(man).difference(village_excl)
    if ln.is_empty:
        continue
    segs = []
    for g in (ln.geoms if hasattr(ln, 'geoms') else [ln]):
        if g.geom_type != 'LineString' or g.length < 0.05:
            continue
        c = list(g.coords)
        segs.append([round(c[0][0], 4), round(c[0][1], 4), round(c[-1][0], 4), round(c[-1][1], 4)])
    if segs:
        gridlines.append(dict(k='st', n=stn, plan=1811 if stn <= 155 else 1860, built=round(front_year(stn), 1), segs=segs,
                              major=stn in (14, 23, 34, 42, 57, 72, 79, 86, 96, 110, 116, 125, 135, 145, 155, 181)))
AVES = [('1', 1, 155), ('2', 1, 128), ('3', 7, 130), ('Lex', 21, 131), ('Park', 32, 132), ('Madison', 23, 140), ('4', 14, 32), ('5', 8, 143), ('6', 3.5, 147),
        ('7', 11, 155), ('8', 12, 159), ('9', 14, 110), ('10', 14, 220), ('11', 14, 125), ('12', 26, 135), ('A', 2, 14), ('B', 2, 14), ('C', 2, 23), ('D', 2, 14)]
for name, s0, s1 in AVES:
    n = int(math.ceil((s1 - s0) / 6))
    for i in range(n):
        a_ = s0 + (s1 - s0) * i / n; b_ = s0 + (s1 - s0) * (i + 1) / n
        ln = proj(LineString([at(name, a_), at(name, b_)])).intersection(man)
        if name in ('5', '6', '7', '8') and 59.3 < (a_ + b_) / 2 < 110 and name in ('6', '7'):
            continue
        for g in (ln.geoms if hasattr(ln, 'geoms') else [ln]):
            if g.geom_type != 'LineString' or g.length < 0.03:
                continue
            c = list(g.coords)
            gridlines.append(dict(k='av', n=name, plan=1811, built=round(front_year(a_), 1),
                                  segs=[[round(c[0][0], 4), round(c[0][1], 4), round(c[-1][0], 4), round(c[-1][1], 4)]],
                                  major=name in ('5', '8', 'Park', '3', '1', '10')))
W['gridlines'] = gridlines
W['cpPoly'] = geom_out(cp_full, 0.001)

# Old roads (approximate)
W['roads'] = [
    dict(name='Broadway (Heere Wegh, a Lenape trail)', since=1640, line=line_out([(-74.0140, 40.7049), (-74.0118, 40.7077), (-74.0090, 40.7105), (-74.0060, 40.7128),
                                                                                  (-74.0035, 40.7165), (-74.0012, 40.7193), (-73.9970, 40.7255), (-73.9925, 40.7305),
                                                                                  (-73.9905, 40.7360), (-73.9893, 40.7415)])),
    dict(name='Bowery Lane', since=1650, line=line_out([(-73.9982, 40.7136), (-73.9948, 40.7187), (-73.9925, 40.7247), (-73.9910, 40.7290), (-73.9880, 40.7345)])),
    dict(name='Boston Post Road', since=1673, line=line_out([(-73.9880, 40.7345), (-73.9840, 40.7420), (-73.9785, 40.7520), (-73.9715, 40.7640), (-73.9640, 40.7760),
                                                             (-73.9575, 40.7880), (-73.9525, 40.7960), (-73.9475, 40.8030), (-73.9440, 40.8120), (-73.9425, 40.8230),
                                                             (-73.9395, 40.8340), (-73.9350, 40.8460), (-73.9290, 40.8560), (-73.9205, 40.8660), (-73.9105, 40.8780)])),
    dict(name='Bloomingdale Road', since=1703, line=line_out([(-73.9893, 40.7415), (-73.9878, 40.7497), (-73.9865, 40.7560), (-73.9819, 40.7682), (-73.9819, 40.7784),
                                                              (-73.9760, 40.7880), (-73.9724, 40.7939), (-73.9680, 40.8010), (-73.9641, 40.8075)])),
]

# ---------------- built-up model ----------------
CENTERS = [
    ((-73.993, 40.700), [(1646, .1), (1800, .3), (1834, .9), (1855, 2.2), (1870, 3.2), (1890, 5.0), (1900, 6.0), (1910, 7.5), (1920, 9.5), (1930, 12.5), (1950, 15.5), (1970, 17)]),
    ((-73.962, 40.712), [(1800, 0), (1827, .2), (1850, 1.0), (1870, 2.0), (1890, 3.0)]),
    ((-73.958, 40.651), [(1652, .1), (1850, .3), (1890, 1.0), (1900, 2.0), (1910, 3.5)]),
    ((-73.972, 40.597), [(1645, .1), (1880, .3), (1910, 1.5), (1925, 3.0)]),
    ((-73.982, 40.576), [(1870, .2), (1880, .8), (1900, 1.2), (1920, 2.0)]),
    ((-74.000, 40.607), [(1657, .1), (1890, .4), (1915, 2.0)]),
    ((-74.028, 40.633), [(1880, .2), (1900, .8), (1916, 2.0), (1930, 3.0)]),
    ((-73.933, 40.621), [(1647, .1), (1900, .3), (1930, 2.0), (1950, 3.5)]),
    ((-73.900, 40.640), [(1900, .2), (1930, .8), (1960, 2.5)]),
    ((-73.920, 40.700), [(1661, .1), (1850, .4), (1880, 1.5), (1900, 2.5)]),
    ((-73.890, 40.670), [(1835, .1), (1880, .8), (1900, 1.8), (1920, 2.8)]),
    ((-73.925, 40.770), [(1840, .2), (1880, .8), (1900, 1.5), (1920, 3.0), (1930, 4.0)]),
    ((-73.950, 40.745), [(1860, .3), (1880, 1.0), (1910, 2.0)]),
    ((-73.880, 40.738), [(1652, .1), (1900, .6), (1920, 2.0), (1930, 3.5), (1950, 5)]),
    ((-73.885, 40.755), [(1915, .2), (1925, 1.5), (1935, 2.5)]),
    ((-73.830, 40.759), [(1645, .1), (1850, .5), (1900, 1.2), (1928, 2.5), (1950, 5.0)]),
    ((-73.800, 40.703), [(1656, .1), (1850, .5), (1900, 1.5), (1920, 3.0), (1940, 5.0), (1960, 7)]),
    ((-73.845, 40.718), [(1910, .3), (1930, 2.0), (1950, 3.5)]),
    ((-73.900, 40.705), [(1880, .4), (1910, 1.5), (1930, 2.5)]),
    ((-73.850, 40.693), [(1880, .3), (1910, 1.5), (1930, 2.5)]),
    ((-73.770, 40.765), [(1900, .2), (1930, 1.5), (1950, 3.0)]),
    ((-73.770, 40.735), [(1925, .2), (1950, 2.5), (1960, 4)]),
    ((-73.760, 40.690), [(1920, .3), (1950, 3.0), (1960, 4)]),
    ((-73.820, 40.583), [(1880, .3), (1920, 1.5), (1950, 3.0)]),
    ((-73.755, 40.600), [(1870, .3), (1920, 1.2)]),
    ((-73.920, 40.815), [(1840, .2), (1874, .8), (1890, 1.8), (1905, 3.0), (1920, 4.5), (1930, 5.5)]),
    ((-73.890, 40.860), [(1840, .1), (1900, .6), (1920, 2.0), (1930, 3.0)]),
    ((-73.905, 40.878), [(1700, .1), (1900, .4), (1920, 1.5)]),
    ((-73.910, 40.895), [(1860, .2), (1920, .8), (1950, 1.5)]),
    ((-73.843, 40.840), [(1654, .1), (1900, .4), (1920, 1.5), (1940, 2.5)]),
    ((-73.860, 40.880), [(1850, .1), (1905, .6), (1920, 1.8), (1940, 2.5)]),
    ((-73.860, 40.837), [(1939, 0), (1942, .8)]),
    ((-73.820, 40.820), [(1920, .3), (1950, 1.5)]),
    ((-73.828, 40.874), [(1968, 0), (1971, 1.0)]),
    ((-73.865, 40.822), [(1920, .5), (1950, 1.6)]),
    ((-73.885, 40.815), [(1900, .3), (1920, 1.0)]),
    ((-74.077, 40.643), [(1830, .2), (1880, .8), (1920, 1.8), (1950, 2.5), (1970, 3.5)]),
    ((-74.077, 40.627), [(1840, .2), (1900, .8)]),
    ((-74.135, 40.635), [(1840, .2), (1900, .8), (1930, 1.5)]),
    ((-74.117, 40.573), [(1860, .2), (1930, .8), (1965, 2.5), (1980, 3.5)]),
    ((-74.146, 40.571), [(1690, .1)]),
    ((-74.245, 40.510), [(1860, .2), (1950, .5), (1975, 1.5)]),
    ((-74.150, 40.553), [(1900, .1), (1965, 1.5), (1980, 2.5)]),
    ((-74.140, 40.600), [(1964, .3), (1980, 3.0)]),
    ((-74.040, 40.718), [(1804, .2), (1850, 1.0), (1870, 2.5), (1900, 4.0), (1930, 5.5)]),
    ((-74.030, 40.743), [(1804, .1), (1850, .6), (1880, 1.2)]),
    ((-74.172, 40.735), [(1666, .2), (1800, .6), (1850, 1.8), (1880, 3.0), (1910, 5.0), (1930, 6.5)]),
    ((-74.212, 40.663), [(1664, .2), (1850, .8), (1900, 2.0), (1930, 3.0)]),
    ((-74.115, 40.668), [(1860, .3), (1900, 1.5), (1920, 2.5)]),
    ((-74.025, 40.775), [(1860, .3), (1900, 1.5), (1920, 2.5)]),
    ((-73.970, 40.850), [(1900, .3), (1950, 1.5)]),
    ((-74.150, 40.760), [(1870, .4), (1910, 2.0)]),
    ((-73.890, 40.930), [(1850, .6), (1900, 2.0), (1930, 3.5)]),
    ((-73.837, 40.912), [(1850, .3), (1900, 1.5), (1930, 2.5)]),
    ((-73.783, 40.911), [(1850, .3), (1910, 1.5)]),
    ((-73.700, 40.665), [(1920, .5), (1950, 3.0)]),
    ((-73.725, 40.800), [(1910, .3), (1940, 1.5)]),
    ((-73.725, 40.625), [(1890, .3), (1930, 1.5)]),
]
PARKS = [((-73.9690, 40.6602), .9), ((-73.8860, 40.8970), 1.1), ((-73.8080, 40.8650), 1.5), ((-73.8760, 40.8560), .8), ((-73.8560, 40.7020), .9),
         ((-73.8440, 40.7400), 1.2), ((-73.7470, 40.7510), .8), ((-73.9230, 40.5990), .8), ((-73.9910, 40.6540), .65), ((-73.7750, 40.7350), .6),
         ((-74.1900, 40.5780), 2.0), ((-73.7800, 40.6420), 2.6), ((-73.8740, 40.7770), .9), ((-73.8900, 40.5900), 1.0), ((-74.1350, 40.5900), 1.3),
         ((-74.0750, 40.7900), 3.0), ((-73.8770, 40.8760), .5), ((-73.9255, 40.8720), .35), ((-73.9320, 40.8620), .3)]
BW, BH = 400, int(400 * H_KM / W_KM)
bxs = np.linspace(-W_KM / 2, W_KM / 2, BW); bys = np.linspace(H_KM / 2, -H_KM / 2, BH)
BX, BY = np.meshgrid(bxs, bys)
dev = np.full(BX.shape, 9999.0)
from scipy import ndimage as _nd
_rng = np.random.default_rng(11)
def _noise(o):
    g = _rng.standard_normal((o, o)); return _nd.zoom(g, (BH / o, BW / o), order=3)[:BH, :BW]
WARP = 0.55 * _noise(14) + 0.3 * _noise(36) + 0.15 * _noise(90)
for (lon, lat), sched in CENTERS:
    cx, cy = to_xy(lon, lat)
    dist = np.hypot(BX - cx, BY - cy) * (1 + 0.22 * WARP) + 0.18 * WARP
    yrs = np.array([y for y, _ in sched], float); rs = np.array([r for _, r in sched], float)
    if len(sched) == 1:
        yrs = np.array([yrs[0], 2100]); rs = np.array([rs[0], rs[0]])
    # year when radius reaches dist: invert piecewise-linear r(t)
    t = np.interp(dist, np.maximum.accumulate(rs), yrs, right=9999)
    t[dist > rs.max()] = 9999
    dev = np.minimum(dev, t)
# Manhattan via frontier
mx = np.zeros_like(BX)
p0 = np.stack([BX - O[0], BY - O[1]], -1)
sgrid = (p0 @ V) / (V @ V)
fy = np.interp(sgrid, [s_ for _, s_ in FRONTIER], [y for y, _ in FRONTIER])
from PIL import ImageDraw as _D
def maskg(g):
    im = Image.new('L', (BW, BH), 0); dr = _D.Draw(im)
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        dr.polygon([((x + W_KM / 2) / W_KM * (BW - 1), (H_KM / 2 - y) / H_KM * (BH - 1)) for x, y in p.exterior.coords], fill=255)
    return np.array(im) > 127
manm = maskg(man.buffer(0.05))
dev = np.where(manm, fy, dev)
# transit effect (after 1880): within ~0.7 km of a station, built by open+8
L = json.load(open('' + OUT + '/lines.json'))
for stn in L['stations']:
    y = int(stn['open'][:4])
    if y < 1880:
        continue
    dist = np.hypot(BX - stn['x'], BY - stn['y']) * (1 + 0.3 * WARP)
    dev = np.where(dist < 0.7, np.minimum(dev, y + 8 + dist * 6), dev)
for (lon, lat), r in PARKS:
    cx, cy = to_xy(lon, lat)
    dev = np.where(np.hypot(BX - cx, BY - cy) * (1 + 0.35 * WARP) < r, 9999, dev)
cpm = maskg(cp_full)
dev = np.where(cpm & (dev > 1857), 9999, dev)
landm = maskg(allland)
dev = np.where(landm, dev, 9999)
enc = np.where(dev >= 2100, 255, np.clip((dev - 1600) / 2, 0, 254)).astype(np.uint8)
buf = io.BytesIO(); Image.fromarray(enc).save(buf, 'PNG', optimize=True)
W['built'] = {'w': BW, 'h': BH, 'png': base64.b64encode(buf.getvalue()).decode()}

json.dump(W, open('' + OUT + '/world.json', 'w'), separators=(',', ':'))
print('world.json', len(json.dumps(W)) // 1024, 'KB', 'gridlines', len(gridlines))
