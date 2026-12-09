"""Shared constants and helpers for the data pipeline.

The map uses a simple local projection: x and y in kilometres, linear in
longitude and latitude around the centre of the bounding box. Any image
exported in EPSG:4326 over BBOX therefore lines up with the model exactly.
"""
import base64, hashlib, io, json, math, os, sys, time

import numpy as np
import requests
from PIL import Image, ImageDraw

BBOX = (-74.27, 40.49, -73.69, 40.92)  # lonMin, latMin, lonMax, latMax
LAT0 = (BBOX[1] + BBOX[3]) / 2
LON0 = (BBOX[0] + BBOX[2]) / 2
KX = 111.32 * math.cos(math.radians(LAT0))
KY = 110.99
W_KM = (BBOX[2] - BBOX[0]) * KX
H_KM = (BBOX[3] - BBOX[1]) * KY

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SITE = os.path.join(ROOT, 'site')
DATA = os.path.join(SITE, 'data')
UA = {'User-Agent': 'NYC-Paper-Train data pipeline (github.com/Mr-Wednesday-is-off/NYC-Paper-Train)'}


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


def to_xy(lon, lat):
    return (np.asarray(lon) - LON0) * KX, (np.asarray(lat) - LAT0) * KY


def get(url, params=None, tries=5, timeout=180, stream=False, method='GET'):
    """HTTP with retries and backoff (USGS and Socrata both hiccup)."""
    last = None
    for k in range(tries):
        try:
            if method == 'POST':
                r = requests.post(url, data=params, headers=UA, timeout=timeout)
            else:
                r = requests.get(url, params=params, headers=UA, timeout=timeout, stream=stream)
            if r.status_code == 200:
                return r
            last = f'HTTP {r.status_code}: {r.text[:300]}'
        except Exception as e:  # noqa: BLE001
            last = repr(e)
        wait = 5 * (2 ** k)
        log(f'  retry {k + 1}/{tries} in {wait}s ({last})')
        time.sleep(wait)
    raise RuntimeError(f'{url} failed: {last}')


def file_hash(*paths):
    h = hashlib.sha1()
    for p in paths:
        with open(p, 'rb') as f:
            h.update(f.read())
    return h.hexdigest()[:12]


def land_mask(w, h):
    """Rasterise today's land (five boroughs + New Jersey/Westchester/Nassau context)
    from world.json at w x h, matching the image grid of a BBOX export."""
    wd = json.load(open(os.path.join(DATA, 'world.json')))
    im = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(im)

    def px(pt):
        return ((pt[0] + W_KM / 2) / W_KM * w, (H_KM / 2 - pt[1]) / H_KM * h)

    polys = list(wd['land'].values()) + list(wd['ctx'].values())
    for mp in polys:
        for poly in mp:
            for i, ring in enumerate(poly):
                d.polygon([px(p) for p in ring], fill=255 if i == 0 else 0)
    return np.array(im) > 127


def borough_mask(w, h):
    wd = json.load(open(os.path.join(DATA, 'world.json')))
    im = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(im)

    def px(pt):
        return ((pt[0] + W_KM / 2) / W_KM * w, (H_KM / 2 - pt[1]) / H_KM * h)

    for mp in wd['land'].values():
        for poly in mp:
            for i, ring in enumerate(poly):
                d.polygon([px(p) for p in ring], fill=255 if i == 0 else 0)
    return np.array(im) > 127


def built_raster():
    """The built-up model from world.json: value v -> area urbanised around 1600 + 2v (255 = never)."""
    wd = json.load(open(os.path.join(DATA, 'world.json')))
    b = wd['built']
    im = Image.open(io.BytesIO(base64.b64decode(b['png']))).convert('L')
    return np.array(im), b['w'], b['h']


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        json.dump(obj, f, separators=(',', ':'))


def read_json(path, default=None):
    try:
        return json.load(open(path))
    except Exception:  # noqa: BLE001
        return default


def should_skip(manifest_path, script_path):
    """Skip a step when its output exists and was produced by the same script version,
    unless FORCE=1 or the step is named in FORCE (e.g. FORCE=maps,buildings)."""
    force = os.environ.get('FORCE', '')
    name = os.path.splitext(os.path.basename(script_path))[0].replace('fetch_', '')
    if force in ('1', 'all') or name in force.split(','):
        return False
    m = read_json(manifest_path)
    return bool(m) and m.get('script') == file_hash(script_path)
