import json, math, pickle
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from geo import *

bor = load_boroughs()
ctx = context_land(bor)
nyc = unary_union(list(bor.values()))
allland = unary_union([nyc] + list(ctx.values()))

# ---------- raster land mask ----------
RW, RH = 1200, int(round(1200 * H_KM / W_KM))
x0, y0 = -W_KM / 2, -H_KM / 2


def to_px(x, y):
    return ((x - x0) / W_KM * RW, (H_KM / 2 - y) / H_KM * RH)


def draw_geom(dr, g, fill):
    polys = g.geoms if hasattr(g, 'geoms') else [g]
    for p in polys:
        if p.is_empty:
            continue
        dr.polygon([to_px(*c) for c in p.exterior.coords], fill=fill)
        for h in p.interiors:
            dr.polygon([to_px(*c) for c in h.coords], fill=0)


def mask_of(g, w=RW, h=RH):
    im = Image.new('L', (w, h), 0)
    draw_geom(ImageDraw.Draw(im), g, 255)
    return np.array(im) > 127

land = mask_of(allland)
nycm = mask_of(nyc)
pickle.dump({'allland': allland, 'nyc': nyc, 'bor': bor, 'ctx': ctx, 'RW': RW, 'RH': RH, 'land': land},
            open('' + OUT + '/land.pkl', 'wb'))

# preview
im = Image.new('RGB', (RW, RH), (170, 190, 205))
dr = ImageDraw.Draw(im)
draw_geom(dr, unary_union(list(ctx.values())), (225, 220, 205))
for n, g in bor.items():
    draw_geom(dr, g, (240, 236, 222))
im.save('' + OUT + '/preview_land.png')
print('raster', RW, RH, 'km', W_KM, H_KM, 'land frac', land.mean())
