"""Real scanned maps: USGS historical topographic quadrangles, mosaicked by era.

Same sources as Alexander Chen's Paper Terrain: the USGS Historical Topographic
Map Collection (historical1.arcgis.com, Map_Scale <= 65000) and the modern
US Topo basemap (basemap.nationalmap.gov). Everything is exported in EPSG:4326
over the model's bounding box so it drapes onto the relief with no warping.

For every era we write a whole-city sheet (4096 px and 2048 px) and a sharper
inset of Manhattan and downtown Brooklyn (2048 px and 1024 px wide), as WebP
with transparency where no map of that era exists.
"""
import collections, io, json, os, sys, time

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from common import (BBOX, DATA, KX, KY, borough_mask, file_hash, get, log, read_json,  # noqa: E402
                    should_skip, write_json)

HIST = 'https://historical1.arcgis.com/arcgis/rest/services/USGS_Historical_Topographic_Maps/ImageServer'
TOPO = 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/export'
OUT = os.path.join(DATA, 'maps')
MANIFEST = os.path.join(OUT, 'manifest.json')
DET = (-74.036, 40.674, -73.924, 40.816)  # same inset the viewer draws at higher resolution

FULL_W = 4096
FULL_H = round(FULL_W * (BBOX[3] - BBOX[1]) * KY / ((BBOX[2] - BBOX[0]) * KX))
DET_W = 2048
DET_H = round(DET_W * (DET[3] - DET[1]) * KY / ((DET[2] - DET[0]) * KX))

# Era windows (DateCurrent, the map's "current as of" year). Within a window the
# mosaic prefers maps closest to the window's most common year. Early windows
# allow the 1:62,500 fifteen-minute quads; later ones use 1:24,000 sheets.
WINDOWS = [
    (1879, 1904, 65000),
    (1905, 1935, 65000),
    (1936, 1951, 31680),
    (1952, 1962, 31680),
    (1963, 1973, 31680),
    (1974, 1989, 31680),
    (1990, 2008, 31680),
]
MIN_COVER = 0.30  # share of the five boroughs an era must cover to be kept


def catalog():
    env = {'xmin': BBOX[0], 'ymin': BBOX[1], 'xmax': BBOX[2], 'ymax': BBOX[3], 'spatialReference': {'wkid': 4326}}
    rows, off = [], 0
    while True:
        r = get(HIST + '/query', {
            'where': 'Map_Scale <= 65000', 'geometry': json.dumps(env), 'geometryType': 'esriGeometryEnvelope',
            'inSR': 4326, 'spatialRel': 'esriSpatialRelIntersects', 'returnGeometry': 'false',
            'outFields': 'OBJECTID,Map_Name,Map_Scale,DateCurrent,Date_On_Map,Imprint_Year,Survey_Year,Cell_ID',
            'orderByFields': 'DateCurrent', 'resultOffset': off, 'resultRecordCount': 1000, 'f': 'json'}, method='POST')
        j = r.json()
        if 'error' in j:
            raise RuntimeError(j['error'])
        feats = [f['attributes'] for f in j.get('features', [])]
        rows += feats
        if not j.get('exceededTransferLimit') or not feats:
            break
        off += len(feats)
    return rows


def tiles(bbox, w, h, nx, ny):
    tw, th = -(-w // nx), -(-h // ny)
    for j in range(ny):
        for i in range(nx):
            x0, y0 = i * tw, j * th
            x1, y1 = min(w, x0 + tw), min(h, y0 + th)
            lon0 = bbox[0] + (bbox[2] - bbox[0]) * x0 / w
            lon1 = bbox[0] + (bbox[2] - bbox[0]) * x1 / w
            lat1 = bbox[3] - (bbox[3] - bbox[1]) * y0 / h
            lat0 = bbox[3] - (bbox[3] - bbox[1]) * y1 / h
            yield (x0, y0, x1 - x0, y1 - y0), (lon0, lat0, lon1, lat1)


def export(kind, bbox, w, h, rule=None):
    """Stitch an RGBA image over bbox from 2048-px requests, then resample to w x h.

    ArcGIS keeps output pixels square in the output spatial reference (degrees here) and
    silently grows the extent if the requested size has a different shape. So we request
    square-degree pixels and resample to the model's square-kilometre grid afterwards
    (both are linear in longitude and latitude, so this is exact)."""
    dlon, dlat = bbox[2] - bbox[0], bbox[3] - bbox[1]
    if h * dlon / dlat >= w:
        rw, rh = round(h * dlon / dlat), h
    else:
        rw, rh = w, round(w * dlat / dlon)
    canvas = Image.new('RGBA', (rw, rh), (0, 0, 0, 0))
    nx, ny = -(-rw // 2048), -(-rh // 2048)
    for (x, y, tw, th), bb in tiles(bbox, rw, rh, nx, ny):
        if kind == 'hist':
            p = {'bbox': ','.join(f'{v:.6f}' for v in bb), 'bboxSR': 4326, 'imageSR': 4326, 'size': f'{tw},{th}',
                 'format': 'png32', 'interpolation': 'RSP_BilinearInterpolation', 'mosaicRule': json.dumps(rule), 'f': 'image'}
            r = get(HIST + '/exportImage', p, timeout=300)
        else:
            p = {'bbox': ','.join(f'{v:.6f}' for v in bb), 'bboxSR': 4326, 'imageSR': 4326, 'size': f'{tw},{th}',
                 'format': 'png32', 'transparent': 'false', 'dpi': 96, 'f': 'image'}
            r = get(TOPO, p, timeout=300)
        if not r.content.startswith(b'\x89PNG'):
            raise RuntimeError('not a PNG: ' + r.text[:300])
        im = Image.open(io.BytesIO(r.content)).convert('RGBA')
        if im.size != (tw, th):
            im = im.resize((tw, th), Image.LANCZOS)
        canvas.paste(im, (x, y))
        time.sleep(0.5)
    return canvas.resize((w, h), Image.LANCZOS) if (rw, rh) != (w, h) else canvas


def export_era(bbox, w, h, rule, fallback):
    """The era's own sheets, with the nearest-dated sheets of any scale filling the gaps."""
    im = export('hist', bbox, w, h, rule)
    if fallback is not None and np.array(im)[..., 3].min() < 32:
        under = export('hist', bbox, w, h, fallback)
        under.alpha_composite(im)
        im = under
    return im


def coverage(im, mask):
    a = np.array(im.resize((mask.shape[1], mask.shape[0]), Image.BILINEAR))[..., 3] > 32
    return float((a & mask).sum() / max(1, mask.sum()))


def save_set(eid, full, det):
    files = {}
    def put(im, name, w):
        if im.width != w:
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, name), 'WEBP', quality=74, method=5)
        files[name] = os.path.getsize(os.path.join(OUT, name))
        return name
    return {
        'full': put(full, f'{eid}_4k.webp', 4096), 'half': put(full, f'{eid}_2k.webp', 2048),
        'det': put(det, f'{eid}_det.webp', 2048), 'det_half': put(det, f'{eid}_det1k.webp', 1024),
    }, files


def main():
    if should_skip(MANIFEST, __file__):
        log('maps: up to date, skipping (FORCE=maps to rebuild)')
        return
    os.makedirs(OUT, exist_ok=True)
    log('maps: reading the USGS historical catalog for the bounding box')
    cat = catalog()
    write_json(os.path.join(os.path.dirname(__file__), 'logs', 'usgs_catalog.json'), cat)
    by = collections.Counter((c['DateCurrent'], c['Map_Scale']) for c in cat)
    log(f'maps: {len(cat)} sheets. By year/scale:', ', '.join(f'{y}@1:{s}×{n}' for (y, s), n in sorted(by.items())))
    mask = borough_mask(512, round(512 * FULL_H / FULL_W))
    eras = []
    for a, b, smax in WINDOWS:
        sel = [c for c in cat if c['DateCurrent'] and a <= c['DateCurrent'] <= b and c['Map_Scale'] <= smax]
        if not sel:
            log(f'maps: no sheets {a}-{b}')
            continue
        target = collections.Counter(c['DateCurrent'] for c in sel).most_common(1)[0][0]
        scale = collections.Counter(c['Map_Scale'] for c in sel).most_common(1)[0][0]
        rule = {'mosaicMethod': 'esriMosaicAttribute', 'sortField': 'DateCurrent', 'sortValue': str(target), 'ascending': True,
                'where': f'Map_Scale <= {smax} AND DateCurrent >= {a} AND DateCurrent <= {b}'}
        log(f'maps: era {a}-{b}: {len(sel)} sheets, centred on {target}, mostly 1:{scale:,}')
        fb = dict(rule, where=f'Map_Scale <= 250000 AND DateCurrent >= {a - 12} AND DateCurrent <= {b + 12}')
        try:
            own = export('hist', BBOX, FULL_W, FULL_H, rule)
            cov = coverage(own, mask)
            log(f'maps:   its own sheets cover {cov:.0%} of the five boroughs')
            if cov < MIN_COVER:
                continue
            full = own
            if cov < 0.995:
                under = export('hist', BBOX, FULL_W, FULL_H, fb)
                under.alpha_composite(own)
                full = under
                log(f'maps:   with nearest-dated sheets filling gaps: {coverage(full, mask):.0%}')
            det = export_era(DET, DET_W, DET_H, rule, fb)
        except Exception as e:  # noqa: BLE001
            log('maps:   FAILED', e)
            continue
        eid = f'usgs_{target}'
        names, sizes = save_set(eid, full, det)
        years = sorted({c['DateCurrent'] for c in sel})
        eras.append({'id': eid, 'date': target, 'from': target, 'years': [years[0], years[-1]], 'scale': scale, 'own_coverage': round(cov, 3),
                     'coverage': round(coverage(full, mask), 3), 'files': names, 'bytes': sizes,
                     'label': f'USGS topographic survey, {target} (1:{scale:,})',
                     'names': sorted({c['Map_Name'] for c in sel})[:40]})
        write_json(MANIFEST + '.partial', {'eras': eras})
    log('maps: modern US Topo')
    try:
        full = export('topo', BBOX, FULL_W, FULL_H)
        det = export('topo', DET, DET_W, DET_H)
        names, sizes = save_set('ustopo', full, det)
        last = eras[-1]['date'] if eras else 1990
        eras.append({'id': 'ustopo', 'date': int(time.strftime('%Y')), 'from': max(last + 8, 2008), 'scale': 24000,
                     'coverage': 1.0, 'files': names, 'bytes': sizes, 'label': 'USGS The National Map — US Topo (current)'})
    except Exception as e:  # noqa: BLE001
        log('maps: US Topo FAILED', e)
    for i, e in enumerate(eras):  # an era shows until the next one takes over
        e['until'] = eras[i + 1]['from'] if i + 1 < len(eras) else 9999
    write_json(MANIFEST, {
        'bbox': BBOX, 'det_bbox': DET, 'size': [FULL_W, FULL_H], 'det_size': [DET_W, DET_H], 'eras': eras,
        'source': 'USGS Historical Topographic Map Collection and The National Map US Topo — public domain',
        'built': time.strftime('%Y-%m-%d'), 'script': file_hash(__file__),
    })
    try:
        os.remove(MANIFEST + '.partial')
    except OSError:
        pass
    log(f'maps: wrote {len(eras)} eras:', ', '.join(f"{e['id']} ({e['coverage']:.0%})" for e in eras))


if __name__ == '__main__':
    main()
