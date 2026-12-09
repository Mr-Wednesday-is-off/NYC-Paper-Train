"""Today's expressways and parkways, for the Robert Moses story.

Source: OpenStreetMap (ways tagged highway=motorway or trunk inside the map's bounding box),
fetched through the Overpass API. © OpenStreetMap contributors, ODbL.

Ways are grouped by name, simplified to about 8 m and written to site/data/highways.json in
the model's kilometre grid. Opening years are not in OpenStreetMap; the app keeps a short,
curated table of them (in stories.js) and only draws the roads it has a year for.
"""
import json, os, sys

import numpy as np
from shapely.geometry import LineString

sys.path.insert(0, os.path.dirname(__file__))
from common import BBOX, DATA, file_hash, get, log, should_skip, to_xy, write_json  # noqa: E402

OUT = os.path.join(DATA, 'highways.json')
ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter',
             'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
Q = f"""[out:json][timeout:240];
way["highway"~"^(motorway|trunk)$"]({BBOX[1]},{BBOX[0]},{BBOX[3]},{BBOX[2]});
out tags geom;"""


def main():
    if should_skip(OUT, __file__):
        log('highways: up to date'); return
    data = None
    for url in ENDPOINTS:
        try:
            log('highways: querying', url)
            data = get(url, params={'data': Q}, method='POST', tries=3, timeout=300).json(); break
        except Exception as e:  # noqa: BLE001
            log('  failed:', e)
    if not data:
        raise SystemExit('highways: every Overpass endpoint failed')
    groups = {}
    for el in data.get('elements', []):
        if el.get('type') != 'way' or 'geometry' not in el:
            continue
        t = el.get('tags', {})
        name = t.get('name') or t.get('official_name') or t.get('ref')
        if not name:
            continue
        lon = np.array([g['lon'] for g in el['geometry']]); lat = np.array([g['lat'] for g in el['geometry']])
        x, y = to_xy(lon, lat)
        line = LineString(np.c_[x, y]).simplify(0.008)
        pts = [[round(a, 3), round(b, 3)] for a, b in line.coords]
        if len(pts) < 2:
            continue
        g = groups.setdefault(name, {'name': name, 'ref': t.get('ref', ''), 'kind': t.get('highway'), 'lines': []})
        g['lines'].append(pts)
    roads = sorted(groups.values(), key=lambda g: -sum(len(l) for l in g['lines']))
    n = sum(len(g['lines']) for g in roads)
    write_json(OUT, {'source': 'OpenStreetMap contributors (ODbL), via Overpass', 'built': __import__('time').strftime('%Y-%m-%d'),
                     'script': file_hash(__file__), 'roads': roads})
    log(f'highways: {len(roads)} named roads, {n} ways, {os.path.getsize(OUT) / 1024:.0f} KB')


if __name__ == '__main__':
    main()
