"""Shared geography helpers for the NYC Paper Terrain build."""
import json, math, os
from shapely.geometry import shape, Polygon, MultiPolygon, LineString, Point, box, mapping
from shapely.ops import unary_union, transform
from shapely import affinity

BBOX = (-74.27, 40.49, -73.69, 40.92)  # lonMin, latMin, lonMax, latMax
LAT0 = (BBOX[1] + BBOX[3]) / 2
LON0 = (BBOX[0] + BBOX[2]) / 2
KX = 111.32 * math.cos(math.radians(LAT0))  # km per degree lon
KY = 110.99                                  # km per degree lat
W_KM = (BBOX[2] - BBOX[0]) * KX
H_KM = (BBOX[3] - BBOX[1]) * KY

OUT = os.environ.get('NPT_OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out'))
os.makedirs(OUT, exist_ok=True)
DATA = os.environ.get('NPT_INPUTS', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'inputs'))


def to_xy(lon, lat):
    return ((lon - LON0) * KX, (lat - LAT0) * KY)


def to_ll(x, y):
    return (x / KX + LON0, y / KY + LAT0)


def proj(geom):
    return transform(lambda x, y, z=None: ((x - LON0) * KX, (y - LAT0) * KY), geom)


def unproj(geom):
    return transform(lambda x, y, z=None: (x / KX + LON0, y / KY + LAT0), geom)


def load_boroughs():
    d = json.load(open(f'{DATA}/new-york-city-boroughs.geojson'))
    out = {}
    for f in d['features']:
        out[f['properties']['name']] = proj(shape(f['geometry']).buffer(0))
    return out


# ---- Hand-drawn context land (approximate shorelines) ----
NJ_PTS = [
    (-74.27, 40.92), (-73.927, 40.92), (-73.933, 40.905), (-73.941, 40.888), (-73.950, 40.872),
    (-73.958, 40.860), (-73.964, 40.851), (-73.971, 40.838), (-73.979, 40.825), (-73.988, 40.812),
    (-73.997, 40.800), (-74.006, 40.789), (-74.012, 40.779), (-74.017, 40.769), (-74.021, 40.760),
    (-74.024, 40.752), (-74.026, 40.744), (-74.027, 40.737), (-74.030, 40.729), (-74.032, 40.722),
    (-74.033, 40.715), (-74.036, 40.709), (-74.041, 40.703), (-74.046, 40.698), (-74.052, 40.692),
    (-74.058, 40.686), (-74.064, 40.679), (-74.060, 40.672), (-74.056, 40.668), (-74.064, 40.664),
    (-74.074, 40.661), (-74.086, 40.655), (-74.098, 40.651), (-74.112, 40.648), (-74.126, 40.6465),
    (-74.140, 40.6445), (-74.152, 40.6435), (-74.166, 40.6445), (-74.180, 40.6455), (-74.192, 40.641),
    (-74.199, 40.633), (-74.204, 40.622), (-74.207, 40.610), (-74.208, 40.598), (-74.211, 40.586),
    (-74.215, 40.575), (-74.222, 40.564), (-74.232, 40.553), (-74.244, 40.543), (-74.254, 40.533),
    (-74.260, 40.522), (-74.264, 40.510), (-74.27, 40.502),
]
NEWARK_BAY = [
    (-74.140, 40.638), (-74.162, 40.638), (-74.172, 40.652), (-74.170, 40.665), (-74.160, 40.680),
    (-74.148, 40.695), (-74.135, 40.708), (-74.118, 40.719), (-74.106, 40.720), (-74.101, 40.712),
    (-74.110, 40.696), (-74.121, 40.679), (-74.131, 40.664), (-74.138, 40.654),
]
PASSAIC = [(-74.128, 40.712), (-74.140, 40.722), (-74.152, 40.728), (-74.162, 40.732), (-74.166, 40.740),
           (-74.164, 40.752), (-74.158, 40.765), (-74.150, 40.780)]
HACKENSACK = [(-74.104, 40.718), (-74.100, 40.732), (-74.094, 40.748), (-74.086, 40.764), (-74.077, 40.782),
              (-74.068, 40.800), (-74.056, 40.822), (-74.046, 40.845), (-74.040, 40.870)]
MORRIS_CANAL_BASIN = []

WESTCHESTER_PTS = [  # land north of the Bronx (approx)
    (-73.905, 40.92), (-73.69, 40.92), (-73.69, 40.905), (-73.735, 40.895), (-73.770, 40.885),
    (-73.790, 40.873), (-73.803, 40.868), (-73.82, 40.875), (-73.86, 40.90), (-73.91, 40.905),
]
NASSAU_POLYS = [
    [(-73.745, 40.778), (-73.752, 40.795), (-73.758, 40.808), (-73.752, 40.818), (-73.738, 40.823),
     (-73.720, 40.818), (-73.705, 40.811), (-73.69, 40.806), (-73.69, 40.776)],
    [(-73.69, 40.585), (-73.745, 40.5848), (-73.745, 40.5905), (-73.69, 40.5915)],
]


def context_land(boroughs):
    nyc = unary_union(list(boroughs.values()))
    nj = proj(Polygon(NJ_PTS)).buffer(0)
    nj = nj.difference(proj(Polygon(NEWARK_BAY)))
    nj = nj.difference(proj(LineString(PASSAIC)).buffer(0.09))
    nj = nj.difference(proj(LineString(HACKENSACK)).buffer(0.11))
    nj = nj.difference(boroughs['Staten Island'].buffer(0.28))
    nj = nj.difference(nyc.buffer(0.35))
    wc = proj(Polygon(WESTCHESTER_PTS)).buffer(0).difference(nyc.buffer(0.02))
    # Inland Nassau: box east of Queens minus Queens, keeping 40.645..40.776
    q = boroughs['Queens']
    nas = proj(box(-73.80, 40.648, -73.69, 40.776)).difference(q.buffer(0.01))
    # keep only the eastern piece(s) adjacent to bbox edge
    if isinstance(nas, MultiPolygon):
        parts = [p for p in nas.geoms if p.area > 0.5]
        nas = unary_union(parts)
    five = proj(box(-73.752, 40.602, -73.69, 40.650)).difference(q.buffer(0.06))
    five = five.difference(proj(Polygon([(-73.752, 40.602), (-73.69, 40.597), (-73.69, 40.606), (-73.752, 40.6085)])))
    nas = unary_union([nas, five] + [proj(Polygon(p)) for p in NASSAU_POLYS]).difference(nyc.buffer(0.02))
    return {'New Jersey': nj, 'Westchester': wc, 'Nassau': nas}


# ---- Manhattan grid model, fitted to subway stations at known intersections ----
_grid = None


def manhattan_grid(stations):
    """Return f(avenue_offset_km, street) -> (lon,lat) and avenue offsets dict."""
    import numpy as np
    global _grid
    if _grid:
        return _grid

    def P(i):
        r = stations[str(i)]
        return to_xy(float(r['GTFS Longitude']), float(r['GTFS Latitude']))
    anchors = {  # avenue: [(station, street)]
        '8': [(166, 14), (165, 23), (164, 34), (163, 42), (162, 50), (160, 72), (159, 81), (158, 86), (157, 96), (156, 103), (155, 110)],
        '6': [(229, 14), (228, 23), (227, 34), (226, 42), (225, 48.5), (440, 116), (439, 125), (438, 135)],
        '7': [(322, 14), (321, 18), (320, 23), (319, 28), (318, 34)],
        'Lex': [(401, 51), (400, 59.5), (399, 68), (398, 77), (397, 86), (396, 96), (395, 103), (394, 110), (393, 116), (392, 125)],
        '4': [(405, 23), (404, 28), (403, 33), (117, 14)],
        '1': [(119, 14)], '3': [(118, 14)],
    }
    # Step 1: street direction from avenue lines (pooled regression with per-avenue intercepts)
    rows, ys = [], []
    names = list(anchors)
    for k, lst in anchors.items():
        for sid, st in lst:
            x, y = P(sid)
            rows.append((k, st, x, y))
    # unknowns: Vx, Vy, and per-avenue (ax, ay) intercepts
    import numpy as np
    n = len(names)
    A = []
    b = []
    for k, st, x, y in rows:
        i = names.index(k)
        r1 = [0] * (2 + 2 * n); r1[0] = st; r1[2 + 2 * i] = 1; A.append(r1); b.append(x)
        r2 = [0] * (2 + 2 * n); r2[1] = st; r2[3 + 2 * i] = 1; A.append(r2); b.append(y)
    sol, *_ = np.linalg.lstsq(np.array(A, float), np.array(b, float), rcond=None)
    V = np.array(sol[:2])
    vn = V / np.linalg.norm(V)
    U = np.array([vn[1], -vn[0]])  # perpendicular, pointing roughly east
    if U[0] < 0:
        U = -U
    inter = {k: np.array(sol[2 + 2 * i:4 + 2 * i]) for i, k in enumerate(names)}
    O = inter['8']
    off = {k: float((inter[k] - O) @ U) for k in names}
    # derived avenues (offsets in km along U; 8th Ave = 0, east positive)
    s87 = off['7'] - off['8']
    s76 = off['6'] - off['7']
    off['5'] = off['6'] + s76
    off['9'] = off['8'] - s87
    off['10'] = off['9'] - s87
    off['11'] = off['10'] - s87
    off['12'] = off['11'] - s87
    off['2'] = (off['1'] + off['3']) / 2
    off['Madison'] = (off['5'] + off['4']) / 2
    off['Park'] = off['4']
    sA = off['1'] - off['2']
    off['A'] = off['1'] + sA
    off['B'] = off['A'] + sA
    off['C'] = off['B'] + sA
    off['D'] = off['C'] + sA

    def at(ave, street):
        a = off[ave] if isinstance(ave, str) else ave
        p = O + a * U + street * V
        return to_ll(float(p[0]), float(p[1]))
    _grid = (at, off, V, U, O)
    return _grid
