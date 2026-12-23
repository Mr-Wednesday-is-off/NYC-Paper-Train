#!/usr/bin/env python3
"""Adds real park and cemetery outlines to site/data/world.json, and writes site/data/boroughs.json
(buildings standing per year in each borough, community districts of the Bronx).

Outlines: NYC 2010 census tracts, where one tract is exactly one park (nycehs/NYC_geography on GitHub, from NYC Planning).
Usage: python3 tools/build_boroughs.py /path/to/nyc_geography
"""
import sys, os, json, math, gzip, struct
import shapefile
from shapely.geometry import shape, Polygon, MultiPolygon, LineString, Point, mapping
from shapely.ops import unary_union, split
from shapely.prepared import prep
GEO = sys.argv[1]; HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = os.path.join(HERE, 'site/data')
KX, KY, LON0, LAT0 = 84.37, 110.99, -73.98, 40.705
a = 6378137.0; f = 1 / 298.257222101; e2 = 2 * f - f * f; e = math.sqrt(e2); FT = 0.3048006096012192
p1, p2, p0, l0 = [math.radians(v) for v in (40 + 40 / 60, 41 + 2 / 60, 40 + 10 / 60, -74.0)]
m = lambda p: math.cos(p) / math.sqrt(1 - e2 * math.sin(p) ** 2)
t = lambda p: math.tan(math.pi / 4 - p / 2) / ((1 - e * math.sin(p)) / (1 + e * math.sin(p))) ** (e / 2)
n = (math.log(m(p1)) - math.log(m(p2))) / (math.log(t(p1)) - math.log(t(p2))); F = m(p1) / (n * t(p1) ** n); r0 = a * F * t(p0) ** n
def km_ft(c):   # New York Long Island state plane (US feet) -> map kilometres
    X = c[0] * FT - 300000.0; Y = c[1] * FT; rho = math.hypot(X, r0 - Y); lam = math.atan2(X, r0 - Y) / n + l0; T = (rho / (a * F)) ** (1 / n); ph = math.pi / 2 - 2 * math.atan(T)
    for _ in range(6): ph = math.pi / 2 - 2 * math.atan(T * ((1 - e * math.sin(ph)) / (1 + e * math.sin(ph))) ** (e / 2))
    return ((math.degrees(lam) - LON0) * KX, (math.degrees(ph) - LAT0) * KY)
ll = lambda lo, la: ((lo - LON0) * KX, (la - LAT0) * KY)
def polys(g): return [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']
def to_km(sh, fn):
    P = []
    for poly in (sh['coordinates'] if sh['type'] == 'MultiPolygon' else [sh['coordinates']]): P.append(Polygon([fn(c) for c in poly[0]], [[fn(c) for c in h] for h in poly[1:]]).buffer(0))
    return unary_union(P)
W = json.load(open(os.path.join(D, 'world.json')))
def land(k):
    return unary_union([Polygon(p[0], p[1:]).buffer(0) for p in W['land'][k]])
LAND = {k: land(k) for k in W['land']}
r = shapefile.Reader(os.path.join(GEO, 'nyct2010_20a/nyct2010')); CT = {}
for sr in r.iterShapeRecords():
    d = sr.record.as_dict(); CT[(d['BoroCode'], d['CTLabel'])] = sr.shape.__geo_interface__
tract = lambda b, c: to_km(CT[(str(b), c)], km_ft)
NTA = {f['properties']['NTACode']: f['geometry'] for f in json.load(open(os.path.join(GEO, 'NTA.geo.json')))['features']}
def nta_part(code, lon, lat):
    q = Point(ll(lon, lat))
    for poly in NTA[code]['coordinates']:
        g = Polygon([ll(*c) for c in poly[0]]).buffer(0)
        if g.contains(q) or g.distance(q) < 0.05: return g
    raise SystemExit(code)
vc = tract(2, '435'); cut = LineString([ll(-73.8842, 40.8720), ll(-73.8792, 40.8835), ll(-73.8718, 40.9010)]); halves = sorted(split(vc, cut).geoms, key=lambda g: g.centroid.x)
# id, name, borough, since, geometry, trees per km2
P = [('vcpark', 'Van Cortlandt Park', 'Bronx', 1888, unary_union(halves[:-1]), 430), ('woodlawn', 'Woodlawn Cemetery', 'Bronx', 1863, halves[-1], 420), ('bxpark', 'Bronx Park: the zoo and the botanical garden', 'Bronx', 1888, tract(2, '334'), 760),
     ('pelham', 'Pelham Bay Park', 'Bronx', 1888, nta_part('BX99', -73.8061, 40.8651), 330), ('crotona', 'Crotona Park', 'Bronx', 1888, tract(2, '163'), 700), ('claremont', 'Claremont Park', 'Bronx', 1888, nta_part('BX99', -73.9078, 40.8406), 700),
     ('stmarys', "St. Mary's Park", 'Bronx', 1888, tract(2, '37'), 700), ('soundview', 'Soundview Park', 'Bronx', 1937, tract(2, '24'), 300), ('ferrypt', "St. Raymond's Cemetery and Ferry Point Park", 'Bronx', 1937, tract(2, '110'), 220),
     ('inwood', 'Inwood Hill Park', 'Manhattan', 1926, tract(1, '297'), 700), ('fttryon', 'Fort Tryon Park', 'Manhattan', 1935, tract(1, '287'), 600), ('hbpark', 'Highbridge Park', 'Manhattan', 1888, nta_part('MN99', -73.9306, 40.8462), 600), ('randalls', "Randall's and Wards Islands", 'Manhattan', 1936, nta_part('MN99', -73.9257, 40.7932), 220),
     ('greenwood', 'Green-Wood Cemetery', 'Brooklyn', 1838, tract(3, '175'), 420), ('evergreens', 'Cemetery of the Evergreens', 'Brooklyn', 1849, nta_part('BK99', -73.9017, 40.6843), 300), ('dyker', 'Dyker Beach Park', 'Brooklyn', 1934, tract(3, '154'), 260), ('marinepk', 'Marine Park', 'Brooklyn', 1937, tract(3, '666'), 90),
     ('forestpk', 'Forest Park', 'Queens', 1895, tract(4, '641.02'), 480), ('cypress', 'Cypress Hills Cemetery', 'Queens', 1848, tract(4, '561'), 220), ('fmcp', 'Flushing Meadows–Corona Park', 'Queens', 1939, tract(4, '383.02'), 200), ('cunningham', 'Cunningham Park', 'Queens', 1928, tract(4, '1283'), 420), ('kissena', 'Kissena Park', 'Queens', 1906, tract(4, '1211'), 420), ('alleypond', 'Alley Pond Park', 'Queens', 1935, tract(4, '1385.02'), 400), ('astoriapk', 'Astoria Park', 'Queens', 1913, tract(4, '99'), 500), ('calvary', 'Calvary Cemetery', 'Queens', 1848, tract(4, '199'), 60), ('stjohns', "St. John's Cemetery", 'Queens', 1879, tract(4, '655.01'), 120), ('mtolivet', 'Mount Olivet Cemetery', 'Queens', 1850, tract(4, '607.01'), 120),
     ('greatkills', 'Great Kills Park', 'Staten Island', 1949, tract(5, '154'), 260)]
W['places'] = [p for p in W['places'] if not p.get('ct')]
rnd = lambda ring: [[round(x, 4), round(y, 4)] for x, y in ring]
for i, name, boro, since, g, dens in P:
    g = g.intersection(LAND[boro].buffer(0.02)).simplify(0.004)
    q = [p for p in polys(g) if p.area > 0.004]
    print(f'{i:11s} {sum(p.area for p in q):6.2f} km2  {len(q)} parts  about {int(sum(p.area for p in q) * dens)} trees')
    W['places'].append({'id': i, 'name': name, 'since': since, 'kind': 'park', 'dens': dens, 'ct': 1, 'boro': boro, 'poly': [[rnd(p.exterior.coords)] + [rnd(h.coords) for h in p.interiors] for p in q]})
# water traced from the USGS US Topo sheet: pixel corners in a crop of 848 x 1412 covering 73.905-73.875 W, 40.865-40.903 N
px = lambda q: ll(-73.905 + q[0] / 848 * .030, 40.903 - q[1] / 1412 * .038)
WAT = [('jpres', 'Jerome Park Reservoir', 1906, None, [(255, 815), (445, 780), (410, 850), (345, 945), (265, 1040), (258, 1090), (212, 1152), (195, 1110), (140, 1060), (145, 1020), (190, 930), (235, 870)]),
       ('vclake', 'Van Cortlandt Lake', 1700, None, [(440, 400), (468, 415), (472, 468), (440, 498), (385, 515), (330, 512), (340, 490), (405, 480), (430, 450)]),
       ('wbres', 'Williamsbridge Reservoir', 1890, 1934, [(782 + 58 * math.cos(q / 12 * math.pi) * (1.05 if q % 24 in range(18, 24) else 1), 945 + 57 * math.sin(q / 12 * math.pi)) for q in range(24)])]
for i, name, a_, b_, pts in WAT:
    ring = [px(q) for q in pts]; ring.append(ring[0]); W['places'].append({'id': i, 'name': name, 'since': a_, 'kind': 'reservoir', 'ct': 1, 'boro': 'Bronx', 'poly': [[rnd(ring)]], **({'until': b_} if b_ else {})})
json.dump(W, open(os.path.join(D, 'world.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
# buildings standing in each borough by year, from the same tiles the map draws
M = json.load(open(os.path.join(D, 'bldg/manifest.json'))); names = list(LAND); PR = {k: prep(v.buffer(0.05)) for k, v in LAND.items()}; Y0 = M.get('by_year_from', 1600)
CD = [f for f in json.load(open(os.path.join(GEO, 'CD.geo.json')))['features'] if f['properties']['BOROUGH'] == 'Bronx']; CDG = {f['properties']['GEOCODE']: to_km(f['geometry'], lambda c: ll(*c)) for f in CD}
cnt = {k: [0] * len(M['by_year']) for k in names}
import glob, random
random.seed(1977); LOTS = []; CDP = {k: prep(v) for k, v in CDG.items() if k in (201, 202, 203, 204, 205, 206)}
for fn in sorted(glob.glob(os.path.join(D, 'bldg/*.bin.gz'))):
    b = gzip.open(fn).read(); N, = struct.unpack_from('<I', b, 4); ox, oy, u = struct.unpack_from('<fff', b, 8)
    last = names[0]
    for j in range(N):
        x, y, w, d, h, an, yr, fl = struct.unpack_from('<8H', b, 24 + j * 16)
        p = Point(ox + x * u, oy + y * u)
        if not PR[last].contains(p):
            for k in names:
                if PR[k].contains(p): last = k; break
        if 0 <= yr - Y0 < len(M['by_year']): cnt[last][yr - Y0] += 1
        # lots in the districts that lost the most people whose buildings date from after the fires: where homes were lost and later rebuilt (an estimate, not a record of each fire)
        if last == 'Bronx' and 1978 <= yr <= 2015 and w * d > 5500 and h > 40:
            for k, g in CDP.items():
                if g.contains(p): LOTS.append([round(p.x, 4), round(p.y, 4), min(30, round(w / 10)), min(26, round(d / 10)), round(an / 65535 * 180), yr, k - 200, round(h / 10)]); break
tot = sum(map(sum, cnt.values())); out = {'from': Y0, 'boxes': tot, 'by_year': {}}
scale = M['by_year'][-1] / tot; print('boxes', tot, 'buildings', M['by_year'][-1], 'scale', round(scale, 4))
for k in names:
    c = 0; a_ = []
    for v in cnt[k]: c += v; a_.append(round(c * scale))
    out['by_year'][k] = a_; print(k, a_[1900 - Y0], a_[1950 - Y0], a_[-1])
out['bronxCD'] = {str(k): [rnd(p.exterior.coords) for p in polys(g.intersection(LAND['Bronx']).simplify(0.01)) if p.area > 0.02] for k, g in CDG.items()}
from collections import Counter
print('lots', len(LOTS), Counter(q[6] for q in LOTS), Counter(q[5] // 5 * 5 for q in LOTS))
seen = set(); keep = []
for q in sorted(LOTS, key=lambda q: -q[2] * q[3]):   # one per 14 m cell, biggest first
    c = (int(q[0] / .014), int(q[1] / .014))
    if c in seen: continue
    seen.add(c); keep.append(q)
random.shuffle(keep); out['bronxLots'] = keep[:4200]; print('kept', len(out['bronxLots']), 'of', len(keep))
json.dump(out, open(os.path.join(D, 'boroughs.json'), 'w'), separators=(',', ':'))
