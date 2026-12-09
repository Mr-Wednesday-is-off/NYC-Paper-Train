"""Sharper close-ups: each era's survey maps as a 5 x 5 grid of tiles (~4.8 m per pixel).

The whole-city sheet is about 12 m per pixel, which goes soft when you zoom in close.
These tiles cover every part of the five boroughs at about the sharpness of the old
Manhattan inset. The viewer loads the four tiles around wherever you're looking.
Runs after fetch_maps.py and uses the same eras and mosaic rules.
"""
import concurrent.futures as cf
import os, sys, time

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from common import BBOX, H_KM, W_KM, borough_mask, file_hash, log, read_json, write_json  # noqa: E402
from fetch_maps import MANIFEST, OUT, WINDOWS, export, export_era  # noqa: E402

GRID = 5
TW = 2048
TH = round(TW * H_KM / W_KM)   # every tile is exactly 1/5 of the map in each direction
WORKERS = 4


def tile_bbox(i, j):
    dlon, dlat = BBOX[2] - BBOX[0], BBOX[3] - BBOX[1]
    return (BBOX[0] + dlon * i / GRID, BBOX[3] - dlat * (j + 1) / GRID,
            BBOX[0] + dlon * (i + 1) / GRID, BBOX[3] - dlat * j / GRID)


def wanted_tiles():
    m = borough_mask(GRID * 80, GRID * 80)
    out = []
    for j in range(GRID):
        for i in range(GRID):
            share = m[j * 80:(j + 1) * 80, i * 80:(i + 1) * 80].mean()
            if share > 0.02:
                out.append((i, j))
    return out


def rules_for(era):
    for a, b, smax in WINDOWS:
        if a <= era['date'] <= b:
            rule = {'mosaicMethod': 'esriMosaicAttribute', 'sortField': 'DateCurrent', 'sortValue': str(era['date']),
                    'ascending': True, 'where': f'Map_Scale <= {smax} AND DateCurrent >= {a} AND DateCurrent <= {b}'}
            fb = dict(rule, where=f'Map_Scale <= 250000 AND DateCurrent >= {a - 12} AND DateCurrent <= {b + 12}')
            return rule, fb
    return None, None


def make_tile(era, i, j):
    bb = tile_bbox(i, j)
    if era['id'] == 'ustopo':
        im = export('topo', bb, TW, TH)
    else:
        rule, fb = rules_for(era)
        im = export_era(bb, TW, TH, rule, fb)
    if np.array(im)[..., 3].max() < 16:
        return None
    name = f"{era['id']}_g{i}_{j}.webp"
    im.save(os.path.join(OUT, name), 'WEBP', quality=72, method=5)
    return name


def main():
    man = read_json(MANIFEST)
    if not man or not man.get('eras'):
        log('maptiles: no maps manifest yet, skipping')
        return
    me = file_hash(__file__)
    force = os.environ.get('FORCE', '')
    g = man.get('grid') or {}
    if g.get('script') == me and g.get('maps_built') == man.get('built') and not (force in ('1', 'all') or 'maptiles' in force.split(',')):
        log('maptiles: up to date, skipping (FORCE=maptiles to rebuild)')
        return
    for f in os.listdir(OUT):
        if '_g' in f and f.endswith('.webp'):
            os.remove(os.path.join(OUT, f))
    tiles = wanted_tiles()
    log(f'maptiles: {len(tiles)} of {GRID * GRID} tiles touch the five boroughs; {len(man["eras"])} eras; {TW}x{TH} px each')
    jobs, done = [], {e['id']: [] for e in man['eras']}
    t0 = time.time()
    with cf.ThreadPoolExecutor(WORKERS) as pool:
        for e in man['eras']:
            if e['id'] != 'ustopo' and rules_for(e)[0] is None:
                log(f"maptiles: no window for {e['id']}, skipping")
                continue
            for i, j in tiles:
                jobs.append((e['id'], i, j, pool.submit(make_tile, e, i, j)))
        for n, (eid, i, j, fut) in enumerate(jobs):
            try:
                name = fut.result()
                if name:
                    done[eid].append(f'{i}_{j}')
            except Exception as ex:  # noqa: BLE001
                log(f'maptiles: {eid} tile {i},{j} FAILED: {ex}')
            if (n + 1) % 20 == 0:
                log(f'maptiles: {n + 1}/{len(jobs)} tiles ({time.time() - t0:.0f}s)')
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT) if '_g' in f)
    man['grid'] = {'n': GRID, 'size': [TW, TH], 'tiles': done, 'bytes': total, 'maps_built': man.get('built'),
                   'built': time.strftime('%Y-%m-%d'), 'script': me}
    write_json(MANIFEST, man)
    log(f'maptiles: wrote {sum(len(v) for v in done.values())} tiles, {total / 1e6:.0f} MB')


if __name__ == '__main__':
    main()
