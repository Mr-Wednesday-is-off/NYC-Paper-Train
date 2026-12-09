"""Schematic relief model for NYC: regional base surface + named ridges/peaks, tapered to the shore.
Heights in meters. This is a hand-built approximation from known high points, not LiDAR."""
import pickle, json, base64, io
import numpy as np
from PIL import Image
from scipy import ndimage
from geo import *

d = pickle.load(open('' + OUT + '/land.pkl', 'rb'))
allland = d['allland']

TW, TH = 640, 624  # heightmap resolution
xs = np.linspace(-W_KM / 2, W_KM / 2, TW)
ys = np.linspace(H_KM / 2, -H_KM / 2, TH)
X, Y = np.meshgrid(xs, ys)

# land mask at heightmap res
from PIL import ImageDraw
im = Image.new('L', (TW, TH), 0)
dr = ImageDraw.Draw(im)
def px(x, y): return ((x + W_KM / 2) / W_KM * (TW - 1), (H_KM / 2 - y) / H_KM * (TH - 1))
for p in (allland.geoms if hasattr(allland, 'geoms') else [allland]):
    dr.polygon([px(*c) for c in p.exterior.coords], fill=255)
    for h in p.interiors:
        dr.polygon([px(*c) for c in h.coords], fill=0)
land = np.array(im) > 127
cell_km = W_KM / TW
dist_km = ndimage.distance_transform_edt(land) * cell_km

# ---- regional base (IDW) ----
BASE = [  # lon, lat, meters
    (-73.982, 40.574, 3), (-73.944, 40.588, 4), (-73.958, 40.620, 10), (-73.958, 40.645, 16), (-73.900, 40.640, 4),
    (-73.890, 40.625, 2), (-73.840, 40.660, 3), (-73.815, 40.585, 4), (-73.780, 40.680, 8), (-73.745, 40.665, 6),
    (-73.935, 40.690, 18), (-73.955, 40.712, 8), (-73.950, 40.728, 5), (-73.945, 40.745, 5), (-73.915, 40.765, 16),
    (-73.885, 40.750, 18), (-73.830, 40.760, 8), (-73.775, 40.765, 25), (-73.790, 40.735, 25), (-73.985, 40.755, 16),
    (-73.958, 40.772, 22), (-73.975, 40.787, 25), (-73.945, 40.810, 6), (-74.008, 40.712, 8), (-73.920, 40.815, 10),
    (-73.890, 40.850, 30), (-73.850, 40.835, 15), (-73.900, 40.895, 40), (-73.820, 40.860, 18), (-74.090, 40.630, 20),
    (-74.150, 40.560, 10), (-74.200, 40.590, 5), (-74.230, 40.520, 12), (-74.065, 40.730, 22), (-74.032, 40.745, 4),
    (-74.090, 40.780, 2), (-74.180, 40.740, 18), (-74.210, 40.665, 12), (-74.115, 40.665, 8), (-73.880, 40.915, 45),
    (-73.715, 40.720, 28), (-73.720, 40.800, 30), (-73.760, 40.890, 25), (-73.795, 40.800, 15), (-73.870, 40.815, 6),
    (-73.890, 40.700, 25), (-74.130, 40.700, 2), (-74.000, 40.680, 10), (-73.985, 40.700, 12), (-74.020, 40.630, 20),
    (-74.065, 40.600, 10), (-74.180, 40.630, 8), (-73.995, 40.735, 10), (-73.930, 40.860, 25), (-74.000, 40.850, 60),
]
bx = np.array([to_xy(a, b)[0] for a, b, _ in BASE]); by = np.array([to_xy(a, b)[1] for a, b, _ in BASE])
bh = np.array([h for *_, h in BASE], float)
D2 = (X[..., None] - bx) ** 2 + (Y[..., None] - by) ** 2 + 0.25
Wt = 1.0 / D2 ** 1.6
base = (Wt * bh).sum(-1) / Wt.sum(-1)

# ---- ridges: list of [(lon, lat, height_m, halfwidth_km)] ----
RIDGES = {
    'Manhattan spine': [(-74.012, 40.706, 10, .35), (-74.004, 40.716, 12, .4), (-73.997, 40.728, 14, .45), (-73.990, 40.740, 15, .45),
                        (-73.981, 40.749, 26, .45), (-73.977, 40.758, 20, .45), (-73.972, 40.768, 22, .5)],
    'Central Park rocks': [(-73.9705, 40.7835, 40, .25), (-73.969, 40.7794, 36, .2), (-73.9578, 40.7975, 40, .25), (-73.9545, 40.7965, 34, .2), (-73.972, 40.773, 30, .25)],
    'Carnegie Hill': [(-73.955, 40.785, 34, .35)],
    'Morningside Heights': [(-73.966, 40.800, 34, .3), (-73.962, 40.806, 40, .3), (-73.959, 40.812, 38, .28), (-73.955, 40.818, 34, .28)],
    'Hamilton Heights': [(-73.950, 40.820, 36, .28), (-73.946, 40.827, 46, .3), (-73.942, 40.834, 46, .3), (-73.939, 40.841, 52, .3)],
    'Washington Heights': [(-73.939, 40.845, 58, .35), (-73.937, 40.851, 72, .35), (-73.936, 40.857, 81, .32), (-73.932, 40.862, 74, .3)],
    'Inwood Hill': [(-73.927, 40.869, 50, .25), (-73.924, 40.872, 60, .25), (-73.921, 40.875, 44, .22)],
    'Riverdale ridge': [(-73.914, 40.880, 50, .45), (-73.908, 40.890, 76, .5), (-73.905, 40.900, 86, .5), (-73.902, 40.912, 72, .5)],
    'Kingsbridge Heights': [(-73.900, 40.868, 50, .4), (-73.893, 40.879, 56, .45), (-73.887, 40.890, 50, .5)],
    'University Heights': [(-73.926, 40.841, 44, .35), (-73.913, 40.855, 50, .35), (-73.905, 40.865, 44, .35)],
    'Concourse ridge': [(-73.925, 40.820, 25, .4), (-73.917, 40.835, 40, .45), (-73.905, 40.850, 45, .45), (-73.893, 40.866, 45, .45)],
    'East Bronx hills': [(-73.865, 40.846, 28, .7), (-73.860, 40.870, 45, .8), (-73.848, 40.888, 48, .8)],
    'Terminal moraine': [(-74.032, 40.612, 22, .7), (-74.024, 40.628, 32, .8), (-74.006, 40.645, 46, .8), (-73.993, 40.656, 66, .7),
                         (-73.972, 40.661, 57, .75), (-73.958, 40.671, 50, .75), (-73.935, 40.676, 40, .8), (-73.905, 40.682, 52, .8),
                         (-73.880, 40.690, 56, .85), (-73.855, 40.701, 50, .9), (-73.830, 40.710, 46, .9), (-73.800, 40.718, 52, .9),
                         (-73.770, 40.726, 56, .9), (-73.740, 40.736, 62, .9), (-73.715, 40.745, 60, .9), (-73.690, 40.752, 55, .9)],
    'Brooklyn Heights bluff': [(-73.997, 40.694, 22, .3), (-73.995, 40.700, 20, .25)],
    'Northern Queens hills': [(-73.905, 40.768, 32, .6), (-73.803, 40.760, 34, .6), (-73.770, 40.766, 40, .6), (-73.742, 40.772, 50, .55)],
    'Staten Island serpentine ridge': [(-74.078, 40.640, 45, .5), (-74.090, 40.630, 72, .55), (-74.096, 40.618, 92, .6), (-74.104, 40.611, 98, .6),
                                       (-74.113, 40.599, 125, .65), (-74.128, 40.588, 100, .65), (-74.145, 40.575, 60, .7), (-74.160, 40.565, 30, .7)],
    'Palisades': [(-73.937, 40.918, 125, .55), (-73.946, 40.890, 115, .55), (-73.957, 40.872, 105, .5), (-73.968, 40.852, 92, .5),
                  (-73.981, 40.830, 75, .5), (-73.997, 40.808, 62, .5), (-74.012, 40.789, 55, .5), (-74.027, 40.772, 52, .5),
                  (-74.040, 40.752, 42, .6), (-74.052, 40.735, 32, .7), (-74.062, 40.715, 26, .8), (-74.075, 40.693, 16, .9)],
    'Westchester hills': [(-73.875, 40.915, 60, 1.2), (-73.800, 40.912, 40, 1.2)],
}


def ridge_field(pts):
    P = np.array([to_xy(a, b) for a, b, _, _ in pts])
    Hh = np.array([h for *_, h, _ in pts], float); Ww = np.array([w for *_, w in pts], float)
    best = np.zeros_like(X)
    if len(P) == 1:
        dd = np.hypot(X - P[0, 0], Y - P[0, 1])
        return Hh[0] * np.exp(-(dd / Ww[0]) ** 2)
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]
        ab = b - a; L2 = (ab ** 2).sum()
        t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1]) / L2, 0, 1)
        cx = a[0] + t * ab[0]; cy = a[1] + t * ab[1]
        dd = np.hypot(X - cx, Y - cy)
        h = Hh[i] + (Hh[i + 1] - Hh[i]) * t
        w = Ww[i] + (Ww[i + 1] - Ww[i]) * t
        best = np.maximum(best, h * np.exp(-(dd / w) ** 2))
    return best

feat = np.zeros_like(X)
for name, pts in RIDGES.items():
    feat = np.maximum(feat, ridge_field(pts))

# fractal noise for texture
rng = np.random.default_rng(7)
noise = np.zeros_like(X)
for oct_, amp in [(16, 1.0), (40, 0.55), (100, 0.3), (220, 0.15)]:
    g = rng.standard_normal((oct_, oct_))
    up = ndimage.zoom(g, (TH / oct_, TW / oct_), order=3)[:TH, :TW]
    noise += amp * up

h = np.maximum(base, 0) + feat * 0.92 + base * 0.15
h = h + noise * (1.6 + 0.06 * h)
taper = np.clip(dist_km / 0.35, 0, 1)
taper = taper * taper * (3 - 2 * taper)
h = 0.6 + (h - 0.6) * taper
h = np.where(land, np.maximum(h, 0.4), 0.0)
h = ndimage.gaussian_filter(h, 0.8)
h = np.where(land, h, 0.0)
print('height range', h.min(), h.max(), 'mean land', h[land].mean())

enc = np.clip(h * 500, 0, 65535).astype(np.uint16)
rgb = np.zeros((TH, TW, 3), np.uint8)
rgb[..., 0] = enc >> 8
rgb[..., 1] = enc & 255
rgb[..., 2] = np.where(land, 255, 0)
Image.fromarray(rgb).save('' + OUT + '/height.png', optimize=True)
# hillshade preview
gy, gx = np.gradient(h * 6, cell_km * 1000)
shade = np.clip(0.6 + (-gx * 0.7 + gy * 0.7) * 4, 0, 1)
prev = (np.stack([shade * 235, shade * 228, shade * 210], -1) * land[..., None] + (~land[..., None]) * np.array([170, 190, 205]))
Image.fromarray(prev.astype(np.uint8)).save('' + OUT + '/preview_height.png')
np.save('' + OUT + '/height.npy', h)
json.dump({'TW': TW, 'TH': TH}, open('' + OUT + '/height_meta.json', 'w'))
