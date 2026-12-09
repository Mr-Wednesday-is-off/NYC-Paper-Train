"""Real terrain: USGS 3DEP bare-earth elevation for the whole map, as height.png.

Same source Alexander Chen's Paper Terrain uses (elevation.nationalmap.gov).
Output encoding matches the viewer: R = high byte and G = low byte of
round(metres * 500); B = land mask. Water is set to 0 m.
"""
import io, os, sys, time

import numpy as np
import tifffile
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from common import BBOX, DATA, W_KM, H_KM, get, land_mask, log, file_hash, write_json, should_skip  # noqa: E402

URL = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
TW = 1280
TH = round(TW * H_KM / W_KM)
MANIFEST = os.path.join(DATA, 'terrain.json')


def main():
    if should_skip(MANIFEST, __file__):
        log('terrain: up to date, skipping (FORCE=dem to rebuild)')
        return
    log(f'terrain: requesting 3DEP {TW}x{TH} over {BBOX}')
    p = dict(bbox=','.join(map(str, BBOX)), bboxSR=4326, imageSR=4326, size=f'{TW},{TH}', format='tiff',
             pixelType='F32', noData='', noDataInterpretation='esriNoDataMatchAny',
             interpolation='RSP_BilinearInterpolation', compression='None', f='image')
    r = get(URL, p, timeout=300)
    if not r.content[:4] in (b'II*\x00', b'MM\x00*'):
        raise RuntimeError('3DEP did not return a TIFF: ' + r.text[:400])
    h = tifffile.imread(io.BytesIO(r.content)).astype(np.float64)
    if h.ndim == 3:
        h = h[..., 0]
    log('terrain: got', h.shape, 'range', np.nanmin(h), np.nanmax(h))
    if h.shape != (TH, TW):
        h = np.array(Image.fromarray(h.astype(np.float32)).resize((TW, TH), Image.BILINEAR), dtype=np.float64)
    h = np.nan_to_num(h, nan=0.0)
    h[h < -50] = 0  # nodata sentinels
    land = land_mask(TW, TH)
    h = np.where(land, np.maximum(h, 0.4), 0.0)
    enc = np.clip(np.round(h * 500), 0, 65535).astype(np.uint16)
    rgb = np.dstack([(enc >> 8).astype(np.uint8), (enc & 255).astype(np.uint8), (land * 255).astype(np.uint8)])
    Image.fromarray(rgb, 'RGB').save(os.path.join(DATA, 'height.png'), optimize=True)
    write_json(MANIFEST, {
        'source': 'USGS 3D Elevation Program (3DEP), bare-earth DEM via elevation.nationalmap.gov — public domain',
        'w': TW, 'h': TH, 'max_m': round(float(h.max()), 1), 'built': time.strftime('%Y-%m-%d'),
        'script': file_hash(__file__),
    })
    log(f'terrain: wrote height.png, land max {h.max():.1f} m, mean {h[land].mean():.1f} m')


if __name__ == '__main__':
    main()
