"""Build one self-contained HTML file of the whole app that opens straight from disk, offline.

    python tools/build_single_html.py            # full: survey maps (half resolution) and buildings
    python tools/build_single_html.py --lite     # no survey maps or buildings: a much smaller file

Needs Node for esbuild (npx esbuild). Everything the app would fetch from data/ is packed into the
page and served to it by a small fetch / image shim, so the code itself runs unchanged.
Fonts still come from Google Fonts when online; offline the page falls back to system fonts.
"""
import base64, gzip, json, os, re, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SITE = os.path.join(ROOT, 'site')
LITE = '--lite' in sys.argv
OUT = os.path.join(ROOT, 'dist', 'NYC-Paper-Train-lite.html' if LITE else 'NYC-Paper-Train.html')
ESBUILD = os.environ.get('ESBUILD', 'npx --yes esbuild@0.24.2')
MIME = {'.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.gz': 'application/gzip', '.txt': 'text/plain'}


def bundle():
    """app.js and everything it imports (three.js, loaders, life.js) as one ES module."""
    out = os.path.join(tempfile.mkdtemp(), 'bundle.js')
    src = open(os.path.join(SITE, 'app.js')).read().replace("'three/addons/controls/OrbitControls.js'", "'./vendor/OrbitControls.js'")
    entry = os.path.join(SITE, '__entry_single.js')
    open(entry, 'w').write(src)
    try:
        cmd = f"{ESBUILD} {entry} --bundle --format=esm --minify --alias:three=./vendor/three.module.min.js --outfile={out} --log-level=warning"
        subprocess.run(cmd, shell=True, check=True, cwd=SITE)
    finally:
        os.remove(entry)
    return open(out).read()


def assets():
    files = ['data/lines.json', 'data/world.json', 'data/height.png', 'data/terrain.json', 'data/highways.json', 'data/boats.json', 'data/boroughs.json']
    files += ['data/models/' + f for f in sorted(os.listdir(os.path.join(SITE, 'data/models'))) if f.endswith('.glb')]
    vfs = {}
    if LITE:   # tell the app these were never downloaded, instead of letting it try the disk
        vfs['data/maps/manifest.json'] = vfs['data/bldg/manifest.json'] = ['application/json', 'x', '']
    else:
        m = json.load(open(os.path.join(SITE, 'data/maps/manifest.json')))
        for e in m['eras']:
            f = e.get('files')
            if not f:
                continue
            f['full'], f['det'] = f['half'], f['det_half']   # half-resolution sheets keep the file manageable
            files += ['data/maps/' + f['half'], 'data/maps/' + f['det_half']]
        m.pop('grid', None)
        vfs['data/maps/manifest.json'] = ['application/json', 't', json.dumps(m, separators=(',', ':'))]
        bm = os.path.join(SITE, 'data/bldg')
        files += ['data/bldg/manifest.json'] + ['data/bldg/' + f for f in sorted(os.listdir(bm)) if f.endswith('.bin.gz')]
    for rel in files:
        p = os.path.join(SITE, rel)
        if not os.path.exists(p):
            continue
        raw = open(p, 'rb').read(); ext = os.path.splitext(rel)[1]
        if ext == '.json' and len(raw) > 60000:   # big JSON travels gzipped; the shim unzips it
            vfs[rel] = [MIME[ext], 'g', base64.b64encode(gzip.compress(raw, 9)).decode()]
        elif ext == '.json':
            vfs[rel] = [MIME[ext], 't', raw.decode('utf-8')]
        else:
            vfs[rel] = [MIME.get(ext, 'application/octet-stream'), 'b', base64.b64encode(raw).decode()]
    return vfs


SHIM = r"""
(function () {
  const V = window.__VFS, cache = new Map(), blobs = new Map();
  const base = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  function key(u) {
    u = String(u);
    if (u.startsWith(base)) u = u.slice(base.length);
    u = u.replace(/^\.\//, '').split('?')[0].split('#')[0];
    return Object.prototype.hasOwnProperty.call(V, u) ? u : null;
  }
  function bytes(k) {
    if (!cache.has(k)) { const s = atob(V[k][2]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); cache.set(k, b); }
    return cache.get(k);
  }
  async function body(k) {
    const [mime, enc, data] = V[k];
    if (enc === 't') return new Blob([data], { type: mime });
    if (enc === 'g') return new Response(new Blob([bytes(k)]).stream().pipeThrough(new DecompressionStream('gzip'))).blob();
    return new Blob([bytes(k)], { type: mime });
  }
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const k = key(typeof input === 'string' ? input : input.url);
    if (!k) return realFetch(input, init);
    if (V[k][1] === 'x') return new Response(null, { status: 404 });
    return new Response(await body(k), { status: 200, headers: { 'Content-Type': V[k][0] } });
  };
  function blobURL(k) { if (!blobs.has(k)) blobs.set(k, URL.createObjectURL(new Blob([bytes(k)], { type: V[k][0] }))); return blobs.get(k); }
  for (const [proto, prop] of [[HTMLImageElement.prototype, 'src'], [HTMLAnchorElement.prototype, 'href']]) {
    const d = Object.getOwnPropertyDescriptor(proto, prop);
    Object.defineProperty(proto, prop, { configurable: true, enumerable: d.enumerable, get() { return d.get.call(this); },
      set(v) { const k = key(v); d.set.call(this, k && V[k][1] === 'b' ? blobURL(k) : v); } });
  }
})();
"""


def main():
    html = open(os.path.join(SITE, 'index.html')).read()
    js = bundle()
    vfs = assets()
    classic = ''.join(f'<script>\n{open(os.path.join(SITE, f)).read()}\n</script>\n' for f in ['content.js', 'facts.js', 'landmarks.js', 'stories.js', 'transit.js', 'boroughs.js', 'neighborhoods.js', 'why.js', 'battles.js', 'chapters.js', 'lucky.js'])
    icon = base64.b64encode(open(os.path.join(SITE, 'icons/favicon-32.png'), 'rb').read()).decode()
    html = re.sub(r'<link rel="manifest"[^>]*>\n?', '', html)
    html = re.sub(r'<link rel="apple-touch-icon"[^>]*>\n?', '', html)
    html = html.replace('href="icons/favicon-32.png"', f'href="data:image/png;base64,{icon}"')
    start = html.index('<script src="content.js"></script>'); end = html.index('</body>')
    vjson = json.dumps(vfs, separators=(',', ':')).replace('</', '<\\/')
    payload = (f'<script>window.__VFS={vjson};</script>\n<script>{SHIM}</script>\n{classic}'
               f'<script type="module">\n{js.replace("</script", "<\\/script")}\n</script>\n')
    html = html[:start] + payload + html[end:]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w').write(html)
    print(f'{OUT}: {os.path.getsize(OUT) / 1e6:.1f} MB, {len(vfs)} packed files')


if __name__ == '__main__':
    main()
