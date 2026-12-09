"""Every building in the five boroughs, with the year it was finished.

Source: NYC Open Data "Building Footprints" (dataset 5zhs-2jue, maintained by NYC OTI).
Fields used: the_geom, construction_year, height_roof (feet), feature_code.

Each footprint becomes one to four oriented boxes (L- and U-shaped buildings are
split so they keep their shape). Boxes are packed into 3 km tiles of 16-byte
records and gzipped; buildings 60 m and taller also go into one always-loaded
"skyline" file so the towers show even when the whole city is in view.

Construction years: the city says years after 2002 are usually right to within a
year, while older ones come from Department of Finance records and are "accurate
to within a decade, at best", often rounded to years ending in 0 or 5. Where the
year is missing we estimate it from the built-up model and flag it.
"""
import glob, gzip, io, json, math, os, struct, sys, time

import numpy as np
import pandas as pd
import shapely
from shapely.geometry import Polygon

sys.path.insert(0, os.path.dirname(__file__))
from common import (DATA, H_KM, KX, KY, LAT0, LON0, W_KM, built_raster, file_hash, get, log,  # noqa: E402
                    should_skip, write_json)

DATASET = '5zhs-2jue'
SODA = f'https://data.cityofnewyork.us/resource/{DATASET}.csv'
BULK = f'https://data.cityofnewyork.us/api/views/{DATASET}/rows.csv?accessType=DOWNLOAD'
OUT = os.path.join(DATA, 'bldg')
MANIFEST = os.path.join(OUT, 'manifest.json')
CACHE = os.environ.get('BLDG_CACHE', '/tmp/bldg_raw')
TILE = 3.0  # km
TALL_M = 60.0
KEEP = {2100: 0, 1006: 0, 5100: 3, 1000: 1, 1002: 2}  # feature code -> kind (building, parking, tank, under construction)


def download():
    os.makedirs(CACHE, exist_ok=True)
    parts = sorted(glob.glob(os.path.join(CACHE, 'p*.csv')))
    if parts:
        return parts
    sel = 'the_geom,construction_year,height_roof,feature_code,bin'
    off, n, page = 0, 0, 100000
    try:
        while True:
            r = get(SODA, {'$select': sel, '$limit': page, '$offset': off, '$order': ':id'}, timeout=600)
            p = os.path.join(CACHE, f'p{n:03d}.csv')
            open(p, 'wb').write(r.content)
            rows = r.content.count(b'\n') - 1
            log(f'buildings: page {n} rows {rows:,}')
            n += 1
            off += page
            if rows < page:
                break
    except Exception as e:  # noqa: BLE001
        log('buildings: SODA paging failed, trying the bulk export', e)
        for p in glob.glob(os.path.join(CACHE, 'p*.csv')):
            os.remove(p)
        r = get(BULK, timeout=1800, stream=True)
        p = os.path.join(CACHE, 'p000.csv')
        with open(p, 'wb') as f:
            for chunk in r.iter_content(1 << 20):
                f.write(chunk)
    return sorted(glob.glob(os.path.join(CACHE, 'p*.csv')))


def load(parts):
    dfs = []
    for p in parts:
        df = pd.read_csv(p, dtype=str)
        df.columns = [c.strip().lower().replace(' ', '_') for c in df.columns]
        dfs.append(df[[c for c in ('the_geom', 'construction_year', 'height_roof', 'feature_code', 'bin') if c in df.columns]])
    df = pd.concat(dfs, ignore_index=True)
    log(f'buildings: {len(df):,} rows')
    return df


def obb_params(env):
    """Centre, length, width and angle of oriented rectangles (arrays of Polygons)."""
    coords = shapely.get_coordinates(shapely.get_exterior_ring(env))
    c = coords.reshape(-1, 5, 2)[:, :4]
    ctr = c.mean(axis=1)
    e1 = c[:, 1] - c[:, 0]
    e2 = c[:, 2] - c[:, 1]
    l1 = np.hypot(e1[:, 0], e1[:, 1])
    l2 = np.hypot(e2[:, 0], e2[:, 1])
    ang = np.arctan2(e1[:, 1], e1[:, 0]) % np.pi
    return ctr, l1, l2, ang


def split_boxes(poly, depth=0):
    """Approximate an irregular footprint with up to four oriented boxes."""
    env = shapely.oriented_envelope(poly)
    if env.geom_type != 'Polygon' or env.area <= 0:
        return [env]
    if depth >= 2 or poly.area / env.area >= 0.78 or poly.area < 250e-6:
        return [env]
    c = np.array(env.exterior.coords)[:4]
    e1, e2 = c[1] - c[0], c[2] - c[1]
    best, best_score = None, env.area
    for ax, other in ((e1, e2), (e2, e1)):
        for f in (0.3, 0.42, 0.5, 0.58, 0.7):
            a = Polygon([c[0], c[0] + ax * f, c[0] + ax * f + other, c[0] + other])
            b = Polygon([c[0] + ax * f, c[0] + ax, c[0] + ax + other, c[0] + ax * f + other])
            pa, pb = poly.intersection(a), poly.intersection(b)
            pieces = [g for g in shapely.get_parts([pa, pb]) if g.geom_type == 'Polygon' and g.area > 20e-6]
            if not pieces:
                continue
            score = sum(shapely.oriented_envelope(g).area for g in pieces)
            if score < best_score * 0.97:
                best, best_score = pieces, score
    if not best:
        return [env]
    out = []
    for g in best:
        out += split_boxes(g, depth + 1)
    return out[:4] if depth == 0 else out


def main():
    if should_skip(MANIFEST, __file__) and not os.environ.get('REFRESH_BUILDINGS'):
        log('buildings: up to date, skipping (FORCE=buildings to rebuild)')
        return
    df = load(download())
    fc = pd.to_numeric(df['feature_code'], errors='coerce').fillna(2100).astype(int)
    df = df[fc.isin(KEEP.keys()) & df['the_geom'].notna()].copy()
    df['kind'] = fc[df.index].map(KEEP).astype(int)
    log(f'buildings: {len(df):,} after dropping garages, sheds, canopies and placeholders')

    geoms = shapely.from_wkt(df['the_geom'].values, on_invalid='ignore')
    ok = ~shapely.is_missing(geoms)
    df, geoms = df[ok], geoms[ok]
    # multipolygons -> largest part
    parts, idx = shapely.get_parts(geoms, return_index=True)
    areas = shapely.area(parts)
    order = np.lexsort((-areas, idx))
    first = np.ones(len(order), bool)
    first[1:] = idx[order][1:] != idx[order][:-1]
    keep = order[first]
    polys = np.empty(len(geoms), object)
    polys[idx[keep]] = parts[keep]

    def proj(c):
        return np.column_stack(((c[:, 0] - LON0) * KX, (c[:, 1] - LAT0) * KY))
    polys = shapely.transform(polys, proj)
    polys = shapely.make_valid(polys)
    def one(p):
        if p is None or p.is_empty:
            return None
        if p.geom_type == 'Polygon':
            return p
        cand = [g for g in shapely.get_parts(p) if g.geom_type == 'Polygon']
        return max(cand, key=lambda g: g.area) if cand else None
    polys = np.array([one(p) for p in polys], object)
    area_m2 = np.nan_to_num(shapely.area(polys) * 1e6)
    good = area_m2 >= 15
    df, polys, area_m2 = df[good], polys[good], area_m2[good]
    log(f'buildings: {len(df):,} footprints projected')

    # heights (feet above ground -> metres)
    h = pd.to_numeric(df['height_roof'], errors='coerce').values * 0.3048
    kind = df['kind'].values
    default_h = np.where(kind == 1, 6.0, np.where(area_m2 > 1500, 12.0, 8.0))
    h = np.where(np.isfinite(h) & (h > 2.0), np.minimum(h, 600.0), default_h)

    # years
    yr = pd.to_numeric(df['construction_year'], errors='coerce').values
    valid = np.isfinite(yr) & (yr >= 1600) & (yr <= 2027)
    braster, bw, bh = built_raster()
    cen = shapely.get_coordinates(shapely.centroid(polys))
    bi = np.clip(((cen[:, 0] + W_KM / 2) / W_KM * bw).astype(int), 0, bw - 1)
    bj = np.clip(((H_KM / 2 - cen[:, 1]) / H_KM * bh).astype(int), 0, bh - 1)
    bv = braster[bj, bi].astype(float)
    est = np.where(bv >= 255, 1960, np.minimum(2026, 1600 + 2 * bv + 15))
    year = np.where(valid, yr, est).astype(int)
    this_year = int(time.strftime('%Y'))
    year = np.where(kind == 3, np.maximum(year, this_year), year)
    flags_est = (~valid).astype(int)
    log(f'buildings: {valid.mean():.1%} have a recorded construction year; the rest are estimated')

    # boxes
    env = shapely.oriented_envelope(polys)
    fill = area_m2 / np.maximum(shapely.area(env) * 1e6, 1e-9)
    irregular = (fill < 0.72) & (area_m2 > 500)
    log(f'buildings: splitting {irregular.sum():,} irregular footprints into boxes')
    box_geom, box_src = [], []
    for i in np.nonzero(~irregular)[0]:
        box_geom.append(env[i]); box_src.append(i)
    t0 = time.time()
    for n, i in enumerate(np.nonzero(irregular)[0]):
        for b in split_boxes(polys[i]):
            if b.geom_type == 'Polygon':
                box_geom.append(b); box_src.append(i)
        if n % 20000 == 0 and n:
            log(f'  {n:,} split ({time.time() - t0:.0f}s)')
    box_geom = np.array(box_geom, object)
    box_src = np.array(box_src)
    good = np.array([len(g.exterior.coords) == 5 for g in box_geom])
    box_geom, box_src = box_geom[good], box_src[good]
    ctr, l1, l2, ang = obb_params(box_geom)
    log(f'buildings: {len(box_geom):,} boxes from {len(polys):,} buildings')

    # pack
    for p in glob.glob(os.path.join(OUT, '*.bin.gz')):
        os.remove(p)
    os.makedirs(OUT, exist_ok=True)
    hb = h[box_src]
    rec = np.zeros((len(box_geom), 8), np.uint16)
    rec[:, 2] = np.clip(np.round(l1 * 1e4), 10, 65535)
    rec[:, 3] = np.clip(np.round(l2 * 1e4), 10, 65535)
    rec[:, 4] = np.clip(np.round(hb * 10), 20, 65535)
    rec[:, 5] = np.clip(np.round(ang / np.pi * 65535), 0, 65535)
    rec[:, 6] = year[box_src]
    rec[:, 7] = flags_est[box_src] | (kind[box_src] << 1)

    def write(name, sel, ox, oy, unit):
        r = rec[sel].copy()
        r[:, 0] = np.clip(np.round((ctr[sel, 0] - ox) / unit), 0, 65535)
        r[:, 1] = np.clip(np.round((ctr[sel, 1] - oy) / unit), 0, 65535)
        r = r[np.argsort(r[:, 6], kind='stable')]
        head = b'NPB1' + struct.pack('<Ifff', len(r), ox, oy, unit) + b'\0' * 4
        raw = head + r.astype('<u2').tobytes()
        with open(os.path.join(OUT, name), 'wb') as f:
            f.write(gzip.compress(raw, 9, mtime=0))
        return len(r)

    tall = hb >= TALL_M
    ox0, oy0 = -W_KM / 2, -H_KM / 2
    ix = np.floor((ctr[:, 0] - ox0) / TILE).astype(int)
    iy = np.floor((ctr[:, 1] - oy0) / TILE).astype(int)
    tiles = {}
    for key in sorted(set(zip(ix[~tall], iy[~tall]))):
        sel = (~tall) & (ix == key[0]) & (iy == key[1])
        n = write(f't_{key[0]}_{key[1]}.bin.gz', sel, ox0 + key[0] * TILE, oy0 + key[1] * TILE, 1e-4)
        tiles[f'{key[0]}_{key[1]}'] = n
    ntall = write('tall.bin.gz', tall, ox0, oy0, 1e-3)
    total = sum(os.path.getsize(p) for p in glob.glob(os.path.join(OUT, '*.bin.gz')))
    # how many of today's buildings were standing in each year, 1600..this year (cumulative)
    hist = np.bincount(np.clip(year - 1600, 0, this_year - 1600), minlength=this_year - 1600 + 1)
    by_year = np.cumsum(hist).tolist()
    ver = file_hash(*sorted(glob.glob(os.path.join(OUT, '*.bin.gz'))))
    write_json(MANIFEST, {
        'tile_km': TILE, 'ox': ox0, 'oy': oy0, 'nx': math.ceil(W_KM / TILE), 'ny': math.ceil(H_KM / TILE),
        'tiles': tiles, 'tall': {'file': 'tall.bin.gz', 'count': ntall, 'min_m': TALL_M},
        'by_year_from': 1600, 'by_year': by_year,
        'buildings': int(len(polys)), 'boxes': int(len(box_geom)), 'recorded_year_share': round(float(valid.mean()), 3),
        'bytes': total, 'version': ver, 'built': time.strftime('%Y-%m-%d'),
        'source': 'NYC Open Data — Building Footprints (NYC Office of Technology and Innovation), dataset 5zhs-2jue',
        'record': 'uint16 x8: x, y (tile units), length dm, width dm, height dm, angle (0-65535 = 0-180 deg), year, flags (bit0 estimated year, bits1-2 kind)',
        'script': file_hash(__file__),
    })
    log(f'buildings: wrote {len(tiles)} tiles + skyline ({ntall:,} tall boxes), {total / 1e6:.1f} MB gzipped')


if __name__ == '__main__':
    main()
