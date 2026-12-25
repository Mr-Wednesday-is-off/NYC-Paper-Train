"""Builds the app's 3D models in Blender (headless) and exports them as GLB files.

    pip install bpy            # Blender as a Python module (5.x)
    python blender/build_models.py blender/raw     # raw GLBs
    sh blender/pack.sh                             # compress into site/data/models (gltfpack)

Everything is in metres. Blender X runs along the model (a train's length, a bridge's span),
Y across it and Z up; the glTF exporter turns that into three.js x / -z / y, the same frame the
landmark models use. Material names matter: the app re-colours by name, and parts whose
material starts with "tint" take the colour of the line, era or season.

Bridges are simplified, but built to their published main span, side spans, tower height and
deck clearance.
"""
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else 'blender/raw'
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))   # e.g. ONLY=dio_coney,trolley builds just those
os.makedirs(OUT, exist_ok=True)
FT = 0.3048

PALETTE = {   # display colours (the app overrides most of these by name)
    'tint': (1, 1, 1), 'tint2': (1, 1, 1), 'roof': (.78, .76, .72), 'win': (.13, .14, .16), 'under': (.12, .12, .12),
    'steel': (.78, .8, .82), 'iron': (.16, .16, .16), 'brass': (.75, .6, .3), 'door': (.2, .21, .23),
    'horse': (.42, .27, .16), 'mane': (.15, .1, .07), 'skin': (.85, .68, .55), 'hat': (.12, .11, .1), 'legs': (.2, .2, .22),
    'flag': (.8, .1, .08), 'pole': (.45, .35, .25), 'roofd': (.32, .28, .26), 'wall': (.93, .9, .84), 'trunk': (.36, .25, .16),
    'leaf': (1, 1, 1), 'cabin': (.95, .93, .86), 'stack': (.15, .15, .15), 'sail': (.96, .94, .88), 'hull': (.3, .22, .15),
    'stone': (.9, .87, .8), 'granite': (.89, .85, .77), 'copper': (.5, .75, .66), 'flame': (.95, .78, .3),
    'cable': (.28, .28, .27), 'deck': (.55, .53, .5), 'struct': (.8, .82, .84), 'glass': (.2, .25, .3),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    rgb = PALETTE.get(name, (.8, .8, .8))
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf is None:
        bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
        out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None) or nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(bsdf.outputs[0], out.inputs[0])
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = 0.85
    return m


class B:
    """One mesh object being built: parts are added with a material name each."""

    def __init__(self, name):
        self.name, self.bm, self.mats = name, bmesh.new(), []

    def _mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _tag(self, verts, m):
        i = self._mi(m)
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = i

    def box(self, m, cx, cy, cz, sx, sy, sz, rz=0.0, ry=0.0):
        M = Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Diagonal((sx, sy, sz, 1))
        self._tag(bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)['verts'], m)

    def boxz(self, m, x0, x1, y0, y1, z0, z1):
        self.box(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))

    def cyl(self, m, p0, p1, r0, r1=None, seg=8):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        L = d.length
        if L < 1e-6:
            return
        R = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        M = Matrix.Translation((p0 + p1) / 2) @ R
        v = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r0, radius2=r0 if r1 is None else r1, depth=L, matrix=M)['verts']
        self._tag(v, m)

    open_bars = False   # big trusses set this: their members lose the end caps nobody sees

    def bar(self, m, p0, p1, t):   # square-section member between two points
        if self.open_bars:
            p0, p1 = Vector(p0), Vector(p1)
            d = p1 - p0
            if d.length < 1e-6:
                return
            R = Vector((0, 0, 1)).rotation_difference(d.normalized())
            c = [R @ Vector((x * t / 2, y * t / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            A, C = [self.bm.verts.new(p0 + q) for q in c], [self.bm.verts.new(p1 + q) for q in c]
            i = self._mi(m)
            for k in range(4):
                self.bm.faces.new([A[k], A[(k + 1) % 4], C[(k + 1) % 4], C[k]]).material_index = i
            return
        self.cyl(m, p0, p1, t * 0.7071, None, 4)

    def ico(self, m, c, r, sub=1, sx=1, sy=1, sz=1):
        M = Matrix.Translation(c) @ Matrix.Diagonal((sx, sy, sz, 1))
        self._tag(bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=r, matrix=M)['verts'], m)

    def sphere(self, m, c, r, u=12, v=8, sx=1, sy=1, sz=1):
        M = Matrix.Translation(c) @ Matrix.Diagonal((sx, sy, sz, 1))
        self._tag(bmesh.ops.create_uvsphere(self.bm, u_segments=u, v_segments=v, radius=r, matrix=M)['verts'], m)

    def prism(self, m, poly, a0, a1, axes='xyz'):
        """Extrude a 2-D polygon: poly coords (u, v) go to axes[0], axes[1]; it spans a0..a1 on axes[2]."""
        ix = {'x': 0, 'y': 1, 'z': 2}
        iu, iv, iw = (ix[c] for c in axes)

        def P(u, v, w):
            p = [0.0, 0.0, 0.0]
            p[iu], p[iv], p[iw] = u, v, w
            return p
        bot = [self.bm.verts.new(P(u, v, a0)) for u, v in poly]
        top = [self.bm.verts.new(P(u, v, a1)) for u, v in poly]
        faces = [self.bm.faces.new(bot[::-1]), self.bm.faces.new(top)]
        n = len(poly)
        for i in range(n):
            j = (i + 1) % n
            faces.append(self.bm.faces.new([bot[i], bot[j], top[j], top[i]]))
        i = self._mi(m)
        for f in faces:
            f.material_index = i

    def lathe(self, m, prof, seg=16, cx=0.0, cy=0.0, sx=1.0, sy=1.0, phase=0.0):
        rings = []
        for r, z in prof:
            rings.append([self.bm.verts.new((cx + r * sx * math.cos(2 * math.pi * k / seg + phase), cy + r * sy * math.sin(2 * math.pi * k / seg + phase), z)) for k in range(seg)])
        faces = []
        for a, b in zip(rings, rings[1:]):
            for k in range(seg):
                q = (k + 1) % seg
                faces.append(self.bm.faces.new([a[k], a[q], b[q], b[k]]))
        faces.append(self.bm.faces.new(rings[0][::-1]))
        faces.append(self.bm.faces.new(rings[-1]))
        i = self._mi(m)
        for f in faces:
            f.material_index = i

    def tube(self, m, pts, r, seg=5):
        for a, b in zip(pts, pts[1:]):
            self.cyl(m, a, b, r, None, seg)

    def done(self, smooth=False):
        bm = self.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        for m in self.mats:
            me.materials.append(material(m))
        if smooth:
            for p in me.polygons:
                p.use_smooth = True
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def export(name):
    if ONLY and name not in ONLY:
        return
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_texcoords=False, export_normals=True,
                              export_materials='EXPORT', export_cameras=False, export_lights=False,
                              export_animations=False, export_extras=False, export_yup=True)
    print(f'{name:18s} {os.path.getsize(path) / 1024:7.1f} KB')


def model(name):
    def deco(fn):
        if ONLY and name not in ONLY:
            return fn
        reset()
        fn()
        export(name)
        return fn
    return deco


# ------------------------------------------------------------------ rolling stock
def trucks(b, L, z=0.2, h=0.5, w=1.7):
    for s in (-1, 1):
        b.boxz('under', s * (L / 2 - 2.6), s * (L / 2 - 0.9), -w / 2, w / 2, z, z + h)


def window_row(b, x0, x1, z0, z1, side_y, n, m='win', gap=0.35):
    step = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * step + gap / 2
        for s in (-1, 1):
            b.boxz(m, a, a + step - gap, s * side_y - 0.03, s * side_y + 0.03, z0, z1)


@model('car_el')
def car_el():   # wooden elevated coach with open end platforms and a clerestory roof (c. 1880–1950)
    b, L, W = B('car'), 13.5, 2.6
    body = L - 1.8
    b.boxz('tint', -body / 2, body / 2, -W / 2, W / 2, 0.9, 3.25)
    b.boxz('roof', -L / 2 + 0.2, L / 2 - 0.2, -W / 2 - 0.08, W / 2 + 0.08, 3.25, 3.42)
    b.boxz('roof', -body / 2 + 0.4, body / 2 - 0.4, -0.68, 0.68, 3.42, 3.8)
    window_row(b, -body / 2 + 0.5, body / 2 - 0.5, 1.95, 2.7, W / 2, 9)
    for s in (-1, 1):   # end platforms with railings
        x = s * (body / 2 + 0.45)
        b.boxz('under', x - 0.45, x + 0.45, -W / 2, W / 2, 0.75, 0.9)
        b.boxz('iron', x + s * 0.4 - 0.03, x + s * 0.4 + 0.03, -W / 2, W / 2, 0.9, 1.9)
    b.boxz('under', -body / 2, body / 2, -W / 2 + 0.2, W / 2 - 0.2, 0.6, 0.9)
    trucks(b, L)
    b.done()


@model('car_sub')
def car_sub():   # steel subway car, 1904–1960s style
    b, L = B('car'), 15.5
    prof = [(-1.35, 0.65), (1.35, 0.65), (1.35, 3.0), (1.05, 3.42), (0.55, 3.6), (-0.55, 3.6), (-1.05, 3.42), (-1.35, 3.0)]
    b.prism('tint', prof, -L / 2, L / 2, axes='yzx')
    b.boxz('roof', -L / 2 + 0.6, L / 2 - 0.6, -0.9, 0.9, 3.55, 3.68)
    window_row(b, -L / 2 + 0.6, L / 2 - 0.6, 1.9, 2.65, 1.35, 10)
    for x in (-L / 3, 0, L / 3):
        for s in (-1, 1):
            b.boxz('door', x - 0.65, x + 0.65, s * 1.35 - 0.035, s * 1.35 + 0.035, 0.85, 2.85)
    for s in (-1, 1):
        b.boxz('win', s * L / 2 - 0.04, s * L / 2 + 0.04, -0.9, 0.9, 1.9, 2.7)
    b.boxz('under', -L / 2 + 1, L / 2 - 1, -1.2, 1.2, 0.45, 0.65)
    trucks(b, L)
    b.done()


@model('car_modern')
def car_modern():   # stainless-steel car with a coloured stripe (1960s–today)
    b, L = B('car'), 15.5
    prof = [(-1.4, 0.65), (1.4, 0.65), (1.42, 3.1), (1.2, 3.5), (-1.2, 3.5), (-1.42, 3.1)]
    b.prism('steel', prof, -L / 2, L / 2, axes='yzx')
    b.boxz('roof', -L / 2 + 0.5, L / 2 - 0.5, -1.0, 1.0, 3.5, 3.62)
    for s in (-1, 1):
        b.boxz('win', -L / 2 + 0.4, L / 2 - 0.4, s * 1.42 - 0.03, s * 1.42 + 0.03, 1.85, 2.7)
        b.boxz('tint', -L / 2 + 0.1, L / 2 - 0.1, s * 1.43 - 0.03, s * 1.43 + 0.03, 1.55, 1.78)
        b.boxz('win', s * L / 2 - 0.05, s * L / 2 + 0.05, -1.0, 1.0, 1.7, 2.9)
        b.boxz('tint', s * L / 2 - 0.06, s * L / 2 + 0.06, -0.5, 0.5, 2.95, 3.3)
    for x in (-L * 0.375, -L * 0.125, L * 0.125, L * 0.375):
        for s in (-1, 1):
            b.boxz('door', x - 0.65, x + 0.65, s * 1.43 - 0.04, s * 1.43 + 0.04, 0.8, 2.9)
    trucks(b, L)
    b.done()


@model('loco_dummy')
def loco_dummy():   # small Forney steam engine of the early els (1870s–1903)
    b = B('loco')
    b.boxz('under', -3.4, 3.4, -1.0, 1.0, 0.55, 0.95)
    b.cyl('iron', (-0.6, 0, 2.05), (3.0, 0, 2.05), 0.72, None, 14)
    b.cyl('iron', (2.9, 0, 2.05), (3.4, 0, 2.05), 0.8, None, 14)
    b.cyl('iron', (2.9, 0, 2.6), (2.9, 0, 3.4), 0.2, 0.22, 10)
    b.cyl('iron', (2.9, 0, 3.4), (2.9, 0, 3.75), 0.22, 0.42, 10)
    b.cyl('brass', (1.3, 0, 2.7), (1.3, 0, 3.15), 0.26, 0.2, 10)
    b.boxz('tint', -3.4, -0.6, -1.25, 1.25, 0.95, 3.35)
    b.boxz('roof', -3.6, -0.4, -1.4, 1.4, 3.35, 3.5)
    window_row(b, -3.2, -0.8, 2.2, 2.9, 1.25, 2)
    for x in (0.6, 2.2):
        for s in (-1, 1):
            b.cyl('iron', (x, s * 0.95, 0.6), (x, s * 1.12, 0.6), 0.6, None, 14)
    b.box('iron', 3.75, 0, 0.6, 0.6, 1.9, 0.5, 0, 0.5)
    b.done()


@model('loco_freight')
def loco_freight():   # 4-6-0 steam freight engine with tender (Death Avenue)
    b = B('loco')
    b.boxz('under', -4.5, 5.2, -1.1, 1.1, 0.6, 1.0)
    b.cyl('iron', (-1.0, 0, 2.3), (4.6, 0, 2.3), 0.9, None, 16)
    b.cyl('iron', (4.5, 0, 2.3), (5.2, 0, 2.3), 0.98, None, 16)
    b.cyl('iron', (4.6, 0, 3.0), (4.6, 0, 4.0), 0.26, 0.3, 10)
    b.cyl('iron', (2.0, 0, 3.0), (2.0, 0, 3.6), 0.4, 0.35, 10)
    b.cyl('brass', (0.6, 0, 3.0), (0.6, 0, 3.55), 0.3, 0.22, 10)
    b.boxz('iron', -3.9, -1.0, -1.35, 1.35, 1.0, 3.9)
    b.boxz('roof', -4.1, -0.8, -1.5, 1.5, 3.9, 4.05)
    window_row(b, -3.6, -1.3, 2.6, 3.3, 1.35, 1)
    for x in (0.0, 1.5, 3.0):
        for s in (-1, 1):
            b.cyl('iron', (x, s * 0.95, 0.75), (x, s * 1.12, 0.75), 0.75, None, 14)
    b.prism('iron', [(5.2, -1.2), (6.0, 0), (5.2, 1.2)], 0.15, 0.9, axes='xyz')
    b.boxz('tint', -10.6, -4.6, -1.4, 1.4, 0.9, 3.0)   # tender
    b.boxz('iron', -10.3, -6.0, -1.1, 1.1, 3.0, 3.35)
    for s in (-1, 1):
        b.boxz('under', -10.2 if s < 0 else -6.6, -8.6 if s < 0 else -5.0, -0.85, 0.85, 0.2, 0.7)
    b.done()


@model('boxcar')
def boxcar():
    b, L = B('car'), 11.0
    b.boxz('tint', -L / 2, L / 2, -1.45, 1.45, 1.0, 4.0)
    b.boxz('roof', -L / 2 - 0.1, L / 2 + 0.1, -1.55, 1.55, 4.0, 4.12)
    b.boxz('roof', -L / 2 + 0.3, L / 2 - 0.3, -0.25, 0.25, 4.12, 4.22)
    for s in (-1, 1):
        b.boxz('door', -0.9, 0.9, s * 1.45 - 0.04, s * 1.45 + 0.04, 1.1, 3.6)
    b.boxz('under', -L / 2, L / 2, -1.3, 1.3, 0.7, 1.0)
    trucks(b, L)
    b.done()


def horse(b, x=0.0, y=0.0, z=0.0, s=1.0):
    b.sphere('horse', (x, y, z + 1.32 * s), 1.0 * s, 12, 8, 1.05, 0.38, 0.42)
    for dx in (-0.7, 0.7):
        for dy in (-0.2, 0.2):
            b.boxz('horse', x + (dx - 0.08) * s, x + (dx + 0.08) * s, y + (dy - 0.07) * s, y + (dy + 0.07) * s, z, z + 1.2 * s)
    b.box('horse', x + 1.05 * s, y, z + 1.75 * s, 0.75 * s, 0.26 * s, 0.32 * s, 0, -0.9)
    b.box('horse', x + 1.4 * s, y, z + 2.05 * s, 0.55 * s, 0.22 * s, 0.24 * s, 0, 0.45)
    b.box('mane', x + 0.95 * s, y, z + 1.95 * s, 0.6 * s, 0.08 * s, 0.12 * s, 0, -0.9)
    b.box('mane', x - 1.08 * s, y, z + 1.15 * s, 0.12 * s, 0.1 * s, 0.7 * s, 0, 0.35)


def person(b, x=0.0, y=0.0, z=0.0, s=1.0, seated=False, hat=True):
    if not seated:
        b.boxz('legs', x - 0.12 * s, x + 0.12 * s, y - 0.17 * s, y + 0.17 * s, z, z + 0.86 * s)
    b.cyl('tint', (x, y, z + 0.82 * s), (x, y, z + 1.45 * s), 0.27 * s, 0.18 * s, 8)
    b.sphere('skin', (x, y, z + 1.58 * s), 0.13 * s, 8, 6)
    if hat:
        b.cyl('hat', (x, y, z + 1.66 * s), (x, y, z + 1.69 * s), 0.21 * s, None, 10)
        b.cyl('hat', (x, y, z + 1.68 * s), (x, y, z + 1.84 * s), 0.13 * s, 0.12 * s, 10)


@model('person')
def m_person():
    b = B('person')
    person(b)
    b.done()


@model('rider')
def m_rider():   # a "West Side cowboy" waving his red flag
    b = B('rider')
    horse(b)
    person(b, -0.05, 0, 1.25, 1.0, seated=True)
    for s in (-1, 1):
        b.box('legs', 0.05, s * 0.36, 1.25, 0.18, 0.12, 0.7)
    b.cyl('pole', (0.25, -0.35, 1.9), (0.55, -0.55, 3.4), 0.025, None, 5)
    b.prism('flag', [(0.55, 3.4), (1.45, 3.48), (1.35, 2.92), (0.5, 2.86)], -0.565, -0.535, axes='xzy')
    b.done()


@model('flag')
def m_flag():
    b = B('flag')
    b.prism('flag', [(0, 0), (0.85, 0.1), (0.75, 0.62), (0, 0.55)], -0.015, 0.015, axes='xzy')
    b.done()


@model('horsecar')
def m_horsecar():   # one-horse street railway car (1830s–1890s)
    b, L, W = B('car'), 4.8, 2.1
    b.boxz('tint', -L / 2 + 0.6, L / 2 - 0.6, -W / 2, W / 2, 0.75, 2.6)
    b.boxz('roof', -L / 2, L / 2, -W / 2 - 0.1, W / 2 + 0.1, 2.6, 2.72)
    b.boxz('roof', -L / 2 + 0.8, L / 2 - 0.8, -0.5, 0.5, 2.72, 2.95)
    window_row(b, -L / 2 + 0.8, L / 2 - 0.8, 1.55, 2.25, W / 2, 4, gap=0.18)
    for s in (-1, 1):
        b.boxz('under', s * (L / 2 - 0.3) - 0.3, s * (L / 2 - 0.3) + 0.3, -W / 2, W / 2, 0.6, 0.75)
    for x in (-1.0, 1.0):
        for s in (-1, 1):
            b.cyl('iron', (x, s * 0.75, 0.38), (x, s * 0.85, 0.38), 0.38, None, 12)
    horse(b, L / 2 + 2.4, 0, 0, 0.95)
    b.bar('pole', (L / 2, 0, 0.9), (L / 2 + 1.6, 0, 1.2), 0.08)
    person(b, L / 2 - 0.3, 0, 0.75, 1.0)
    b.done()


@model('auto')
def m_auto():   # 1950s car
    b = B('auto')
    b.boxz('tint', -2.5, 2.5, -0.95, 0.95, 0.35, 1.05)
    b.prism('tint', [(-1.5, 1.05), (1.0, 1.05), (0.55, 1.55), (-1.2, 1.55)], -0.85, 0.85, axes='xzy')
    b.prism('win', [(-1.45, 1.1), (0.95, 1.1), (0.52, 1.5), (-1.17, 1.5)], -0.87, 0.87, axes='xzy')
    for x in (-1.6, 1.6):
        for s in (-1, 1):
            b.cyl('iron', (x, s * 0.8, 0.35), (x, s * 0.98, 0.35), 0.35, None, 10)
    b.done()


@model('house')
def m_house():   # two-storey frame house (Seneca Village)
    b = B('house')
    b.boxz('tint', -3.5, 3.5, -3, 3, 0, 5.4)
    b.prism('roofd', [(-3.4, 5.4), (3.4, 5.4), (0, 7.8)], -3.8, 3.8, axes='yzx')
    b.boxz('roofd', 1.5, 2.3, -1.8, -1.0, 6.0, 8.4)
    b.boxz('door', -0.5, 0.5, -3.04, -2.98, 0, 2.1)
    for x in (-2.2, 2.2):
        for z in (1.0, 3.3):
            b.boxz('win', x - 0.45, x + 0.45, -3.04, -2.98, z, z + 1.2)
            b.boxz('win', x - 0.45, x + 0.45, 2.98, 3.04, z, z + 1.2)
    b.done()


@model('church')
def m_church():
    b = B('church')
    b.boxz('tint', -7, 7, -4, 4, 0, 7)
    b.prism('roofd', [(-4.3, 7), (4.3, 7), (0, 11)], -7.3, 7.3, axes='yzx')
    b.boxz('tint', 7, 10.5, -1.75, 1.75, 0, 13)
    b.cyl('roofd', (8.75, 0, 13), (8.75, 0, 22), 2.4, 0.05, 4)
    for x in (-4.5, -1.5, 1.5, 4.5):
        for s in (-1, 1):
            b.boxz('win', x - 0.5, x + 0.5, s * 4 - 0.04, s * 4 + 0.04, 2.5, 5.5)
    b.boxz('door', 10.48, 10.54, -0.7, 0.7, 0, 2.6)
    b.done()


@model('tree')
def m_tree():   # broadleaf tree, about 11 m
    b = B('tree')
    b.cyl('trunk', (0, 0, 0), (0, 0, 4.5), 0.42, 0.3, 6)
    b.ico('leaf', (0, 0, 6.8), 3.4, 1)
    b.ico('leaf', (1.4, 0.6, 8.0), 2.5, 1)
    b.ico('leaf', (-1.2, -0.9, 7.6), 2.3, 1)
    b.ico('leaf', (-0.3, 1.2, 9.0), 2.0, 1)
    b.done()


@model('pine')
def m_pine():   # conifer, about 13 m
    b = B('tree')
    b.cyl('trunk', (0, 0, 0), (0, 0, 2.5), 0.35, 0.3, 6)
    b.cyl('leaf', (0, 0, 2.0), (0, 0, 7.0), 3.0, 1.2, 7)
    b.cyl('leaf', (0, 0, 5.5), (0, 0, 10.0), 2.3, 0.7, 7)
    b.cyl('leaf', (0, 0, 8.5), (0, 0, 13.0), 1.6, 0.05, 7)
    b.done()


@model('ferry')
def m_ferry():   # double-ended harbour ferry, about 64 m
    b = B('ferry')
    hull = [(32 * math.cos(t) ** 1, 7.5 * math.sin(t)) for t in [i / 24 * 2 * math.pi for i in range(24)]]
    hull = [(x if abs(x) < 26 else math.copysign(26 + (abs(x) - 26) * 1.0, x), y) for x, y in hull]
    b.prism('tint', hull, 0.0, 3.4, axes='xyz')
    b.prism('cabin', [(x * 0.84, y * 0.86) for x, y in hull], 3.4, 6.6, axes='xyz')
    b.prism('roof', [(x * 0.86, y * 0.9) for x, y in hull], 6.6, 6.85, axes='xyz')
    b.prism('cabin', [(x * 0.62, y * 0.72) for x, y in hull], 6.85, 9.4, axes='xyz')
    b.prism('roof', [(x * 0.64, y * 0.76) for x, y in hull], 9.4, 9.6, axes='xyz')
    for s in (-1, 1):
        b.boxz('cabin', s * 17 - 2.2, s * 17 + 2.2, -2.6, 2.6, 9.6, 11.8)
        b.boxz('win', s * 17 - 2.25, s * 17 + 2.25, -2.65, 2.65, 10.6, 11.4)
        b.cyl('stack', (s * 4.0, 0, 9.6), (s * 4.0, 0, 15.5), 1.25, 1.1, 10)
        b.cyl('tint', (s * 4.0, 0, 14.0), (s * 4.0, 0, 15.0), 1.14, 1.12, 10)
    for z0 in (4.4, 7.6):
        for s in (-1, 1):
            b.boxz('win', -20 if z0 < 6 else -15, 20 if z0 < 6 else 15, s * (6.45 if z0 < 6 else 5.4) - 0.05, s * (6.45 if z0 < 6 else 5.4) + 0.05, z0, z0 + 1.1)
    b.done()


@model('sloop')
def m_sloop():   # small sailing boat (harbour traffic before steam)
    b = B('sloop')
    hull = [(-6, 0), (-5.6, -1.9), (-2, -2.4), (3, -2.1), (6.5, 0), (3, 2.1), (-2, 2.4), (-5.6, 1.9)]
    b.prism('hull', hull, 0, 1.6, axes='xyz')
    b.cyl('pole', (0.6, 0, 1.6), (0.6, 0, 14.5), 0.16, 0.1, 6)
    b.prism('sail', [(0.75, 2.3), (0.75, 14.0), (-5.2, 2.4)], -0.04, 0.04, axes='xzy')
    b.prism('sail', [(0.45, 2.6), (0.45, 13.0), (6.0, 1.9)], -0.04, 0.04, axes='xzy')
    b.done()


# ------------------------------------------------------------------ Statue of Liberty, in construction stages
@model('liberty')
def m_liberty():
    """Fort Wood's 11-point star, Hunt's pedestal, Eiffel's iron pylon and Bartholdi's copper statue.
    Heights: pedestal top 47 m, top of head about 81 m, torch tip 93 m (305 ft). Faces +X."""
    pts = []
    for i in range(22):
        a = math.pi * 2 * i / 22 + math.pi / 2
        r = 82 if i % 2 == 0 else 57
        pts.append((r * math.cos(a), r * math.sin(a)))
    b = B('fort'); b.prism('stone', pts, 0, 8, axes='xyz'); b.done()

    b = B('pedestal')
    b.prism('stone', [(-15, -15), (15, -15), (15, 15), (-15, 15)], 8, 11, axes='xyz')
    b.lathe('stone', [(20.5, 11), (17.0, 20), (14.6, 20)], 4, phase=math.pi / 4)   # tapered foundation
    b.boxz('granite', -9.9, 9.9, -9.9, 9.9, 20, 35)
    b.boxz('granite', -9.3, 9.3, -9.3, 9.3, 35, 42)
    for s in (-1, 1):   # loggias
        b.boxz('win', s * 9.32 - 0.05, s * 9.32 + 0.05, -4.5, 4.5, 36, 40.5)
        b.boxz('win', -4.5, 4.5, s * 9.32 - 0.05, s * 9.32 + 0.05, 36, 40.5)
    b.boxz('granite', -10.2, 10.2, -10.2, 10.2, 42, 43.5)
    b.boxz('granite', -8.6, 8.6, -8.6, 8.6, 43.5, 47)
    for s in (-1, 1):   # pilasters and the balcony rail
        for u in (-7.6, -5.0, 5.0, 7.6):
            b.boxz('granite', s * 9.9 - 0.3, s * 9.9 + 0.3, u - 0.5, u + 0.5, 21, 35)
            b.boxz('granite', u - 0.5, u + 0.5, s * 9.9 - 0.3, s * 9.9 + 0.3, 21, 35)
        for u in range(-8, 9, 2):
            b.boxz('granite', s * 8.5 - 0.12, s * 8.5 + 0.12, u - 0.12, u + 0.12, 47, 48.1)
            b.boxz('granite', u - 0.12, u + 0.12, s * 8.5 - 0.12, s * 8.5 + 0.12, 47, 48.1)
        b.boxz('granite', s * 8.5 - 0.15, s * 8.5 + 0.15, -8.6, 8.6, 48.1, 48.35)
        b.boxz('granite', -8.6, 8.6, s * 8.5 - 0.15, s * 8.5 + 0.15, 48.1, 48.35)
    b.done()

    b = B('pylon')   # Eiffel's iron framework inside the copper skin
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.bar('iron', (sx * 3.2, sy * 3.2, 47), (sx * 1.0, sy * 1.0, 79), 0.35)
    for z in range(49, 79, 4):
        k = (z - 47) / 32
        h = 3.2 - 2.2 * k
        for (ax, ay, bx2, by2) in ((-h, -h, h, -h), (h, -h, h, h), (h, h, -h, h), (-h, h, -h, -h)):
            b.bar('iron', (ax, ay, z), (bx2, by2, z), 0.2)
    b.bar('iron', (0.5, -1.2, 72), (1.2, -3.2, 86), 0.3)
    b.done()

    robe = [(5.6, 47.0), (5.5, 50), (5.0, 54), (4.6, 58), (4.3, 62), (4.2, 66), (4.3, 69), (4.2, 72), (3.6, 74.5), (1.6, 76.0), (1.3, 77.0)]
    cuts = [(47.0, 58.0, 'robe1'), (58.0, 69.0, 'robe2'), (69.0, 77.0, 'robe3')]
    for z0, z1, nm in cuts:
        b = B(nm)
        prof = [(r, z) for r, z in robe if z0 <= z <= z1]
        if prof[0][1] > z0:
            prof.insert(0, (next(r for r, z in robe if z >= z0), z0))
        b.lathe('copper', prof, 18, sx=1.0, sy=0.92)
        if nm == 'robe1':   # folds of the robe and her feet
            for k in range(10):
                a = 2 * math.pi * k / 10
                b.cyl('copper', (5.4 * math.cos(a), 5.0 * math.sin(a), 47), (4.3 * math.cos(a), 3.9 * math.sin(a), 58), 0.5, 0.35, 5)
        if nm == 'robe2':   # the toga's diagonal drape
            for k in range(8):
                a = -0.9 + k * 0.32
                b.cyl('copper', (4.4 * math.cos(a), 4.0 * math.sin(a) - 0.6, 58.5), (4.1 * math.cos(a + 0.5), 3.8 * math.sin(a + 0.5) + 0.4, 68.5), 0.42, 0.3, 5)
            for k in range(6):
                a = math.pi * 0.7 + k * 0.28
                b.cyl('copper', (4.4 * math.cos(a), 4.0 * math.sin(a), 58.5), (4.3 * math.cos(a), 3.9 * math.sin(a), 68.5), 0.4, 0.32, 5)
        if nm == 'robe3':   # shoulders, the cloak over the left shoulder, the left arm holding the tablet
            b.sphere('copper', (0, -2.4, 73.6), 1.6, 10, 8)
            b.sphere('copper', (0, 2.4, 73.4), 1.5, 10, 8)
            b.cyl('copper', (-0.6, 2.6, 74.2), (-1.4, 3.6, 66.0), 1.0, 0.7, 8)
            b.cyl('copper', (0.2, 3.0, 72.8), (0.9, 3.5, 69.0), 0.85, 0.7, 8)
            b.cyl('copper', (0.9, 3.5, 69.0), (1.7, 3.2, 70.6), 0.7, 0.55, 8)
        b.done()

    b = B('head')
    b.sphere('copper', (0.2, 0, 79.0), 2.4, 14, 10, 1.0, 0.95, 1.12)
    b.cyl('copper', (0.0, 0, 76.0), (0.1, 0, 77.6), 1.2, 1.1, 10)             # neck
    b.box('copper', 2.5, 0, 78.9, 0.6, 0.45, 0.9, 0, -0.3)                      # nose
    b.sphere('copper', (-1.6, 0, 79.4), 1.3, 10, 8, 1, 1.1, 0.9)               # hair gathered at the back
    b.done()
    b = B('crown')
    b.cyl('copper', (0.1, 0, 80.2), (0.1, 0, 81.2), 2.55, 2.45, 16)
    for k in range(7):
        a = math.radians(-70 + k * 140 / 6)
        d = Vector((math.cos(a) * 0.9, math.sin(a) * 0.9, 0.55)).normalized()
        base = Vector((0.1 + 2.3 * math.cos(a), 2.3 * math.sin(a), 81.0))
        b.cyl('copper', base, base + d * 3.0, 0.42, 0.04, 5)
    b.done()
    b = B('arm')
    b.cyl('copper', (0.0, -2.9, 73.5), (0.6, -3.4, 86.2), 1.25, 0.85, 10)
    b.done()
    b = B('torch')
    b.cyl('copper', (0.6, -3.4, 85.8), (0.65, -3.45, 88.6), 0.7, 0.6, 10)
    b.cyl('copper', (0.65, -3.45, 88.6), (0.65, -3.45, 90.3), 0.75, 1.9, 12)
    b.cyl('copper', (0.65, -3.45, 89.9), (0.65, -3.45, 90.2), 2.4, 2.4, 14)   # the balcony round the flame
    for k in range(14):
        a = k * math.pi / 7
        b.cyl('copper', (0.65 + 2.3 * math.cos(a), -3.45 + 2.3 * math.sin(a), 90.2), (0.65 + 2.3 * math.cos(a), -3.45 + 2.3 * math.sin(a), 90.9), 0.06, None, 4)
    b.cyl('flame', (0.65, -3.45, 90.3), (0.65, -3.45, 93.0), 1.2, 0.05, 10)
    b.done()
    b = B('tablet')
    b.box('copper', 1.6, 3.6, 72.0, 0.7, 4.1, 7.2, 0.25, -0.28)
    b.done()


# ------------------------------------------------------------------ skyscrapers (close-up versions of landmark massings)
def facade_windows(b, poly, z0, z1, floor_h, bay, m='glass', depth=0.06, wfrac=0.5, hfrac=0.55, skip_short=6.0):
    """Dark window panes on every edge of a closed footprint polygon (counter-clockwise)."""
    n = len(poly)
    for i in range(n):
        (ax, ay), (bx, by) = poly[i], poly[(i + 1) % n]
        L = math.hypot(bx - ax, by - ay)
        if L < skip_short:
            continue
        ux, uy = (bx - ax) / L, (by - ay) / L
        nx, ny = uy, -ux   # outward for a counter-clockwise polygon
        cols = max(1, int(L / bay))
        rows = int((z1 - z0) / floor_h)
        ang = math.atan2(uy, ux)
        for c in range(cols):
            t = (c + 0.5) / cols * L
            cx, cy = ax + ux * t + nx * depth / 2, ay + uy * t + ny * depth / 2
            for r in range(rows):
                z = z0 + (r + 0.5) * floor_h
                b.box(m, cx, cy, z, L / cols * wfrac, depth, floor_h * hfrac, ang)


def offset_poly(poly, d):
    """Move each edge of a counter-clockwise polygon outward by d (for cornices and bands)."""
    n = len(poly); out = []
    for i in range(n):
        p0, p1, p2 = Vector((*poly[i - 1], 0)), Vector((*poly[i], 0)), Vector((*poly[(i + 1) % n], 0))
        e1 = (p1 - p0).normalized(); e2 = (p2 - p1).normalized()
        n1 = Vector((e1.y, -e1.x, 0)); n2 = Vector((e2.y, -e2.x, 0))
        bis = (n1 + n2).normalized()
        k = d / max(0.2, bis.dot(n1))
        out.append((p1.x + bis.x * k, p1.y + bis.y * k))
    return out


@model('lm_flatiron')
def m_flatiron():   # Burnham's Fuller Building, 1902: a 22-storey triangle with a rounded prow, 87 m
    tip = [(31 + 1.0 * math.cos(a), 1.0 * math.sin(a)) for a in [math.radians(d) for d in range(-80, 81, 20)]]
    poly = [(-30, -14)] + tip + [(-30, 14)]
    poly = poly[::-1] if sum((poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1]) for i in range(len(poly))) < 0 else poly
    b = B('building')
    b.prism('stone', offset_poly(poly, 0.35), 0, 13.5, axes='xyz')          # rusticated base
    b.prism('stone', poly, 13.5, 83.5, axes='xyz')
    b.prism('stone', offset_poly(poly, 0.6), 69.5, 71.0, axes='xyz')        # belt course
    b.prism('stone', offset_poly(poly, 1.3), 83.5, 85.6, axes='xyz')        # the heavy cornice
    b.prism('stone', offset_poly(poly, -0.4), 85.6, 87.0, axes='xyz')
    facade_windows(b, poly, 14.5, 83.0, 3.75, 2.9)
    facade_windows(b, offset_poly(poly, 0.35), 3.0, 13.0, 3.4, 4.2, wfrac=0.6, hfrac=0.65)
    b.done()


@model('lm_esb')
def m_esb():   # Empire State Building, 1931: limestone with steel mullions, setbacks, mooring mast
    b = B('building')
    def sq(w, d): return [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]
    b.prism('stone', sq(130, 57), 0, 25, axes='xyz')
    b.prism('stone', sq(82, 46), 25, 80, axes='xyz')
    b.prism('stone', sq(70, 44), 80, 110, axes='xyz')
    b.prism('stone', sq(60, 40), 110, 320, axes='xyz')
    b.prism('stone', sq(46, 30), 320, 350, axes='xyz')
    b.prism('stone', sq(28, 22), 350, 373, axes='xyz')
    # the signature vertical stripes: dark window columns between pale piers
    for (w, d, z0, z1) in ((60, 40, 112, 318), (70, 44, 82, 108), (82, 46, 27, 78), (46, 30, 322, 348)):
        for sgn in (-1, 1):
            for i in range(int(w / 3.1)):
                x = -w / 2 + (i + 0.5) * w / int(w / 3.1)
                b.boxz('glass', x - 0.55, x + 0.55, sgn * d / 2 - 0.05, sgn * d / 2 + 0.05, z0, z1)
            for i in range(int(d / 3.1)):
                y = -d / 2 + (i + 0.5) * d / int(d / 3.1)
                b.boxz('glass', sgn * w / 2 - 0.05, sgn * w / 2 + 0.05, y - 0.55, y + 0.55, z0, z1)
    facade_windows(b, sq(130, 57), 3, 24, 3.7, 4.5)
    b.lathe('steel', [(7.2, 373), (6.4, 374), (6.4, 378), (5.0, 379.5), (4.2, 381), (3.2, 383.5), (1.6, 386), (1.0, 388)], 16)
    b.cyl('steel', (0, 0, 388), (0, 0, 443), 0.9, 0.25, 8)
    b.done()


@model('lm_chrysler')
def m_chrysler():   # Chrysler Building, 1930: terraced stainless-steel crown and the secret spire
    def sq(w): return [(-w / 2, -w / 2), (w / 2, -w / 2), (w / 2, w / 2), (-w / 2, w / 2)]
    b = B('building')
    b.prism('stone', sq(60), 0, 60, axes='xyz')
    b.prism('stone', sq(42), 60, 200, axes='xyz')
    b.prism('stone', sq(30), 200, 245, axes='xyz')
    facade_windows(b, sq(42), 62, 198, 7.2, 3.4, hfrac=0.72)
    facade_windows(b, sq(30), 202, 243, 7.2, 3.4, hfrac=0.72)
    facade_windows(b, sq(60), 4, 58, 7.2, 3.6, hfrac=0.72)
    for sx in (-1, 1):   # the steel eagles at the 61st-floor corners
        for sy in (-1, 1):
            b.cyl('steel', (sx * 21, sy * 21, 200), (sx * 25.5, sy * 25.5, 199), 0.9, 0.3, 6)
            b.cyl('steel', (sx * 21, sy * 21, 61), (sx * 24.5, sy * 24.5, 60.5), 0.9, 0.3, 6)
    # seven terraces of sunburst arches, each a little smaller and higher
    for k in range(7):
        w = 30 - k * 3.7; z = 245 + k * 7.2; r = w / 2
        b.prism('steel', sq(w), z, z + 4.0, axes='xyz')
        for face in range(4):
            ang = face * math.pi / 2
            ca, sa = math.cos(ang), math.sin(ang)
            pts = []
            for j in range(13):
                t = math.pi * j / 12
                u = -r * 0.92 * math.cos(t); v = z + 4.0 + r * 0.55 * math.sin(t)
                pts.append((ca * u - sa * (r + 0.1), sa * u + ca * (r + 0.1), v))
            b.tube('steel', pts, 0.35, 4)
            for j in range(1, 12, 2):   # triangular windows under each arch
                t = math.pi * j / 12
                u = -r * 0.6 * math.cos(t)
                b.box('win', ca * u - sa * (r + 0.15), sa * u + ca * (r + 0.15), z + 4.0 + r * 0.25 * math.sin(t), 0.9, 0.12, 1.6, ang)
    b.done()
    s = B('spire')
    s.cyl('steel', (0, 0, 295.4), (0, 0, 319), 1.6, 0.05, 8)
    s.done()


# ------------------------------------------------------------------ dioramas: miniature street scenes on a plinth
def _lin(h):   # sRGB hex to linear, so colours survive the trip into three.js unchanged
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


DIO = {   # these keep their own colour in the app (they are not re-coloured by name)
    'd_brick1': '#9c4a36', 'd_brick2': '#b0663f', 'd_brick3': '#7d4232', 'd_brick4': '#b98a62', 'd_brick5': '#8f5e4a', 'd_brick6': '#a65a44',
    'd_trim': '#e8dfcf', 'd_win': '#2b2e33', 'd_shop': '#3c4a55', 'd_iron': '#232323', 'd_roof': '#55504a', 'd_chim': '#6e3a2c',
    'd_aw1': '#b23a2a', 'd_aw2': '#3f6e4a', 'd_aw3': '#d9a441', 'd_aw4': '#3b5b8a', 'd_aw5': '#e7e1d2', 'd_sign1': '#1f2a36', 'd_sign2': '#6b1f1f', 'd_sign3': '#d8c9a3',
    'd_cobble': '#6f685e', 'd_walk': '#c4bbab', 'd_curb': '#9d9486', 'd_yard': '#8d8270', 'd_fence': '#6a5440', 'd_shed': '#7d6a52',
    'd_cloth1': '#f4f1ea', 'd_cloth2': '#c0392b', 'd_cloth3': '#3a6ea5', 'd_cloth4': '#e1b84a', 'd_cloth5': '#7a8f5a',
    'd_wood': '#7a5a3a', 'd_good1': '#5e8f3a', 'd_good2': '#e08a2c', 'd_good3': '#b8322a', 'd_good4': '#d9cfa0', 'd_umb': '#e9e2d0',
    'd_el': '#3a3d40', 'd_lamp': '#f2e6b8', 'd_horse': '#6b4428', 'd_wagon': '#5a4632', 'd_base': '#efe9dd',
}
for k, v in DIO.items():
    PALETTE[k] = _lin(v)


def tenement(b, x0, x1, yf, sgn, depth, floors, brick, r, front=True, shop=True, escape=True):
    """A New York tenement. Its front is the plane y = yf; the building runs away from the street in direction sgn.
    out = -sgn points from the facade toward the street."""
    out = -sgn
    y0, y1 = sorted((yf, yf + sgn * depth))
    gf, fh = 4.2, 3.2
    H = gf + (floors - 1) * fh
    w = x1 - x0
    b.boxz(brick, x0 + 0.02, x1 - 0.02, y0, y1, 0, H)
    b.boxz('d_roof', x0 + 0.25, x1 - 0.25, y0 + 0.25, y1 - 0.25, H, H + 0.12)
    for side in (x0 + 0.05, x1 - 0.35):   # party-wall parapets
        b.boxz(brick, side, side + 0.3, y0, y1, H, H + 0.7)
    for _ in range(r.choice((1, 2, 2, 3))):
        cx = r.uniform(x0 + 0.6, x1 - 1.2); cy = r.uniform(y0 + 1.5, y1 - 2.5)
        b.boxz('d_chim', cx, cx + 0.75, cy, cy + 0.75, H, H + 1.8)
    if floors >= 6 and r.random() < 0.35:   # a rooftop water tank
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + sgn * 3
        for dx in (-0.9, 0.9):
            for dy in (-0.9, 0.9):
                b.boxz('d_wood', cx + dx - 0.08, cx + dx + 0.08, cy + dy - 0.08, cy + dy + 0.08, H, H + 2.2)
        b.cyl('d_wood', (cx, cy, H + 2.2), (cx, cy, H + 5.0), 1.5, 1.4, 10)
        b.cyl('d_roof', (cx, cy, H + 5.0), (cx, cy, H + 5.9), 1.5, 0.15, 10)
    # the backs: plainer windows, and fire escapes on some
    yr = yf + sgn * depth
    rb = max(2, round(w / 2.4))
    for fl in range(1, floors):
        z = gf + (fl - 1) * fh
        for i in range(rb):
            cx = x0 + (i + 0.5) * w / rb
            ya, yb2 = sorted((yr, yr + sgn * 0.04))
            b.boxz('d_win', cx - 0.4, cx + 0.4, ya, yb2, z + 0.85, z + 2.25)
    if r.random() < 0.45:
        for fl in range(1, floors):
            z = gf + (fl - 1) * fh
            ya, yb2 = sorted((yr, yr + sgn * 0.95))
            b.boxz('d_iron', x0 + 0.8, x1 - 0.8, ya, yb2, z - 0.05, z + 0.03)
            ye = yr + sgn * 0.93
            b.boxz('d_iron', x0 + 0.8, x1 - 0.8, ye - 0.025, ye + 0.025, z + 0.95, z + 1.0)
    if not front:
        return H
    f = yf + out * 0.02   # just proud of the brick
    def fb(m, xa, xb, za, zb, proud):
        ya, yb = sorted((yf, yf + out * proud))
        b.boxz(m, xa, xb, ya, yb, za, zb)
    bays = max(3, round(w / 1.9))
    for fl in range(1, floors):
        z = gf + (fl - 1) * fh
        for i in range(bays):
            cx = x0 + (i + 0.5) * w / bays
            fb('d_win', cx - 0.42, cx + 0.42, z + 0.85, z + 2.35, 0.04)
            fb('d_trim', cx - 0.55, cx + 0.55, z + 2.38, z + 2.62, 0.1)
            fb('d_trim', cx - 0.5, cx + 0.5, z + 0.74, z + 0.85, 0.08)
    # cornice with brackets
    fb('d_trim' if r.random() < 0.55 else 'd_iron', x0, x1, H - 0.35, H + 0.35, 0.75)
    for i in range(int(w / 1.2) + 1):
        cx = x0 + 0.3 + i * (w - 0.6) / max(1, int(w / 1.2))
        fb('d_trim', cx - 0.09, cx + 0.09, H - 0.9, H - 0.35, 0.5)
    if shop:
        fb('d_shop', x0 + 0.35, x1 - 0.35, 0.5, 3.3, 0.06)
        fb('d_win', x0 + w * 0.42, x0 + w * 0.58, 0.0, 2.7, 0.08)
        fb(r.choice(('d_sign1', 'd_sign2', 'd_sign3')), x0 + 0.3, x1 - 0.3, 3.4, 4.0, 0.14)
        if r.random() < 0.6:   # a canvas awning
            aw = r.choice(('d_aw1', 'd_aw2', 'd_aw3', 'd_aw4', 'd_aw5'))
            ya, yb = yf + out * 0.15, yf + out * 1.5
            b.prism(aw, [(ya, 3.35), (yb, 2.75), (yb, 2.6), (ya, 3.2)], x0 + 0.3, x1 - 0.3, axes='yzx')
    else:
        fb('d_trim', x0, x1, 0, 0.9, 0.05)
        fb('d_win', x0 + w * 0.4, x0 + w * 0.6, 0.9, 3.1, 0.06)
    if escape:   # the iron fire escapes that cover the fronts
        ex0, ex1 = x0 + 0.5, x1 - 0.5
        for fl in range(1, floors):
            z = gf + (fl - 1) * fh
            ya, yb = sorted((f, f + out * 1.05))
            b.boxz('d_iron', ex0, ex1, ya, yb, z - 0.05, z + 0.03)
            ye = f + out * 1.02
            b.boxz('d_iron', ex0, ex1, ye - 0.025, ye + 0.025, z + 0.95, z + 1.0)
            for xx in (ex0, ex1):
                b.boxz('d_iron', xx - 0.025, xx + 0.025, ya, yb, z + 0.95, z + 1.0)
            for k in range(4):
                xx = ex0 + k * (ex1 - ex0) / 3
                b.boxz('d_iron', xx - 0.015, xx + 0.015, ye - 0.015, ye + 0.015, z, z + 1.0)
            if fl < floors - 1:   # the ladder up to the next balcony
                la, lb = (ex0 + 0.4, ex0 + 1.6) if fl % 2 else (ex1 - 0.4, ex1 - 1.6)
                ym = f + out * 0.55
                b.bar('d_iron', (la, ym, z + 0.05), (lb, ym, z + fh), 0.06)
        ym = f + out * 0.55
        b.bar('d_iron', (ex0 + 0.6, ym, 0.8), (ex0 + 0.6, ym, gf - 0.05), 0.05)
    return H


@model('dio_les')
def m_dio_les():
    """Orchard and Allen Streets on the Lower East Side, around 1900, at true size (metres).
    X runs north along the streets; +Y is west. From west to east: houses on Allen Street's west side,
    Allen Street under the Second Avenue El, the block between Allen and Orchard (tenements back to back
    around their yards), Orchard Street's pushcart market, houses on Orchard's east side."""
    import random
    r = random.Random(1900)
    L = 52.0
    bricks = ['d_brick1', 'd_brick2', 'd_brick3', 'd_brick4', 'd_brick5', 'd_brick6']
    base = B('base')
    base.boxz('d_base', -L, L, -62, 62, -1.2, 0)
    # streets: Allen (Y 33..48) and Orchard (Y -48..-33)
    for (ya, yb) in ((33, 48), (-48, -33)):
        base.boxz('d_walk', -L, L, ya, ya + 3.4, 0, 0.16); base.boxz('d_walk', -L, L, yb - 3.4, yb, 0, 0.16)
        base.boxz('d_curb', -L, L, ya + 3.4, ya + 3.6, 0, 0.18); base.boxz('d_curb', -L, L, yb - 3.6, yb - 3.4, 0, 0.18)
        base.boxz('d_cobble', -L, L, ya + 3.6, yb - 3.6, 0, 0.06)
    base.boxz('d_yard', -L, L, -8, 8, 0, 0.1)
    base.done()

    bld = B('buildings')
    def row(yf, sgn, depth, front_shop=True, floors=(5, 6)):
        x = -L
        while x < L - 1:
            w = min(L - x, r.choice((7.0, 7.6, 7.6, 7.6, 8.2)))
            tenement(bld, x, x + w, yf, sgn, depth, r.choice(floors) if isinstance(floors, tuple) else floors, r.choice(bricks), r,
                     shop=front_shop and r.random() < 0.85, escape=r.random() < 0.75)
            x += w
    row(48, +1, 13)        # west side of Allen Street, facing east
    row(33, -1, 25)        # block between: facing Allen
    row(-33, +1, 25)       # block between: facing Orchard (97 Orchard Street stood in this row)
    row(-48, -1, 13)       # east side of Orchard Street, facing west
    # rear yards: fences, sheds and laundry strung between the backs of the two rows
    for x in range(-52, 53, 8):
        bld.boxz('d_fence', x - 0.05, x + 0.05, -8, 8, 0, 1.8)
    for x in range(-48, 49, 8):
        if r.random() < 0.6:
            bld.boxz('d_shed', x - 1.2, x + 1.2, -7.5 if r.random() < .5 else 5.5, -5.5 if r.random() < .5 else 7.5, 0, 2.2)
    bld.done()

    lau = B('laundry')
    cloths = ['d_cloth1', 'd_cloth1', 'd_cloth2', 'd_cloth3', 'd_cloth4', 'd_cloth5']
    for x in range(-48, 49, 6):
        for z in (7.5, 10.7, 13.9):
            if r.random() < 0.55:
                continue
            xa = x + r.uniform(-1.5, 1.5)
            lau.cyl('d_iron', (xa, 8, z), (xa + r.uniform(-1, 1), -8, z), 0.02, None, 4)
            for k in range(r.randint(3, 7)):
                t = r.uniform(0.1, 0.9); yy = 8 - 16 * t; xx = xa + (t - 0.5) * 0.3
                lau.box(r.choice(cloths), xx, yy, z - 0.45, 0.04, r.uniform(0.5, 0.9), r.uniform(0.5, 0.9))
    lau.done()

    el = B('el')   # the Second Avenue El over Allen Street
    for x in range(-48, 49, 12):
        for y in (36.6, 44.4):
            el.boxz('d_el', x - 0.22, x + 0.22, y - 0.22, y + 0.22, 0, 9.3)
        el.boxz('d_el', x - 0.3, x + 0.3, 35.6, 45.4, 9.3, 9.9)
        el.bar('d_el', (x, 36.6, 6.0), (x, 39.0, 9.3), 0.12); el.bar('d_el', (x, 44.4, 6.0), (x, 42.0, 9.3), 0.12)
    for y in (37.2, 39.6, 41.4, 43.8):
        el.boxz('d_el', -L, L, y - 0.18, y + 0.18, 9.9, 11.0)
        for x in range(-52, 52, 3):
            el.bar('d_el', (x, y, 9.95), (x + 3, y, 10.95), 0.05)
    el.boxz('d_wood', -L, L, 36.4, 44.6, 11.0, 11.14)
    for y in (38.5 - 0.72, 38.5 + 0.72, 42.5 - 0.72, 42.5 + 0.72):
        el.boxz('d_iron', -L, L, y - 0.04, y + 0.04, 11.14, 11.3)
    el.done()

    st = B('street')   # Orchard Street's pushcart market, gas lamps, a wagon
    for side, yc in ((1, -37.4), (-1, -43.6)):
        x = -49.0
        while x < 49:
            x += r.uniform(2.6, 4.2)
            if r.random() < 0.15:
                continue
            st.boxz('d_wood', x - 0.95, x + 0.95, yc - 0.45, yc + 0.45, 0.62, 0.86)
            for ww in (-0.45, 0.45):
                st.cyl('d_iron', (x, yc + ww - 0.04, 0.42), (x, yc + ww + 0.04, 0.42), 0.42, None, 10)
            st.bar('d_wood', (x - 0.95, yc, 0.8), (x - 1.8, yc, 0.95), 0.06)
            for k in range(r.randint(3, 6)):
                gx = x + r.uniform(-0.75, 0.75); gy = yc + r.uniform(-0.3, 0.3)
                st.boxz(r.choice(('d_good1', 'd_good2', 'd_good3', 'd_good4')), gx - 0.18, gx + 0.18, gy - 0.16, gy + 0.16, 0.86, 0.86 + r.uniform(0.15, 0.35))
            if r.random() < 0.3:
                st.cyl('d_wood', (x, yc, 0.86), (x, yc, 2.4), 0.03, None, 4)
                st.cyl('d_umb', (x, yc, 2.1), (x, yc, 2.55), 1.0, 0.05, 8)
    for (ya, yb) in ((33, 48), (-48, -33)):
        for x in range(-44, 45, 22):
            for y in (ya + 3.0, yb - 3.0):
                st.cyl('d_iron', (x, y, 0.16), (x, y, 3.6), 0.06, 0.05, 6)
                st.boxz('d_lamp', x - 0.22, x + 0.22, y - 0.22, y + 0.22, 3.6, 4.1)
                st.cyl('d_iron', (x, y, 4.1), (x, y, 4.35), 0.3, 0.02, 6)
    horse(st, 14.0, -40.5, 0.06, 1.0)
    for i in range(2):
        st.boxz('d_wagon', 9.0, 12.6, -41.4, -39.6, 0.9, 1.5)
    for xx in (9.6, 12.0):
        for yy in (-41.5, -39.5):
            st.cyl('d_iron', (xx, yy - 0.05, 0.55), (xx, yy + 0.05, 0.55), 0.55, None, 10)
    st.done()


# ------------------------------------------------------------------ bridges
def cable_pts(x0, z0, x1, z1, sag, n=24):
    """A parabolic cable from (x0, z0) to (x1, z1) whose lowest point dips `sag` below the chord."""
    out = []
    for i in range(n + 1):
        t = i / n
        out.append((x0 + (x1 - x0) * t, z0 + (z1 - z0) * t - 4 * sag * t * (1 - t)))
    return out


def deck(b, x0, x1, z, width, depth, m='deck', truss=False, crown=0.0):
    n = max(2, int(abs(x1 - x0) / 40))
    for i in range(n):
        a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        mid = (a + c) / 2
        k = 1 - (2 * (mid - (x0 + x1) / 2) / (x1 - x0)) ** 2
        zz = z + crown * k
        b.boxz(m, a, c, -width / 2, width / 2, zz - depth, zz)
    if truss:   # stiffening truss along both edges
        for s in (-1, 1):
            b.boxz('struct', x0, x1, s * width / 2 - 0.4, s * width / 2 + 0.4, z - depth - 0.2, z + 0.2)


def suspension(name, main, side_l, side_r, tower_h, deck_h, width, style='portal', struts=3, leg=8.0, tower_m='struct', cable_r=0.55, anchor=(40, 30, 0), approach=0, side_susp=True):
    half = main / 2
    tx = (-half, half)
    cy = width / 2 + 0.8
    sag_main = tower_h - deck_h - 4
    tw = B('towers')
    for x in tx:
        if style == 'gothic':   # Brooklyn: granite, two pointed arches
            T = 16.0; w = 43.0 / 2
            tw.boxz('granite', x - T / 2 - 1.5, x + T / 2 + 1.5, -w - 1.5, w + 1.5, 0, deck_h - 6)
            tw.boxz('granite', x - T / 2, x + T / 2, -w, w, deck_h - 6, deck_h)
            piers = [(-w, -13.8), (-3.3, 3.3), (13.8, w)]
            apex = tower_h - 12
            for y0, y1 in piers:
                pass
            for o0, o1 in ((-13.8, -3.3), (3.3, 13.8)):
                c, hw = (o0 + o1) / 2, (o1 - o0) / 2
                spring = apex - math.sqrt(3) * hw
                arch = []
                for k in range(9):   # left arc: centre at the right springing
                    th = math.pi - (2 * math.pi / 3) * k / 8
                    arch.append((c + hw + 2 * hw * math.cos(th), spring + 2 * hw * math.sin(th)))
                for k in range(1, 9):   # right arc: centre at the left springing
                    th = math.pi / 3 - (math.pi / 3) * k / 8
                    arch.append((c - hw + 2 * hw * math.cos(th), spring + 2 * hw * math.sin(th)))
                full = arch + [(o1, tower_h - 6), (o0, tower_h - 6)]
                tw.prism('granite', full, x - T / 2, x + T / 2, axes='yzx')
            spring = apex - math.sqrt(3) * 5.25
            for y0, y1 in piers:
                tw.boxz('granite', x - T / 2, x + T / 2, y0, y1, deck_h, spring)
            for y0, y1 in ((-w, -13.8), (13.8, w), (-3.3, 3.3)):
                tw.boxz('granite', x - T / 2, x + T / 2, y0, y1, spring, tower_h - 6)
            tw.boxz('granite', x - T / 2, x + T / 2, -w, w, tower_h - 6, tower_h - 2)
            tw.boxz('granite', x - T / 2 - 0.8, x + T / 2 + 0.8, -w - 0.8, w + 0.8, tower_h - 2, tower_h)
        else:
            base_w = leg * 1.25
            for s in (-1, 1):
                y = s * cy
                tw.cyl(tower_m, (x, y, 0), (x, y * 0.97, tower_h), base_w * 0.62, leg * 0.5, 4)
                if style == 'lattice':
                    for k in range(8):
                        z0, z1 = tower_h * k / 8, tower_h * (k + 1) / 8
                        tw.bar(tower_m, (x - leg / 2, y, z0), (x + leg / 2, y, z1), 0.6)
                        tw.bar(tower_m, (x + leg / 2, y, z0), (x - leg / 2, y, z1), 0.6)
            hs = [deck_h - 2] + [deck_h + (tower_h - deck_h) * (k + 1) / struts for k in range(struts)]
            for i, z in enumerate(hs):
                th = 5.0 if i == 0 else 4.0
                tw.boxz(tower_m, x - leg * 0.35, x + leg * 0.35, -cy, cy, z - th, min(z, tower_h))
            if style == 'lattice':   # big X-bracing between the legs
                for k in range(len(hs) - 1):
                    z0, z1 = hs[k], hs[k + 1] - 4
                    tw.bar(tower_m, (x, -cy, z0), (x, cy, z1), 1.0)
                    tw.bar(tower_m, (x, cy, z0), (x, -cy, z1), 1.0)
            if style == 'arched':   # Manhattan Bridge: an arched crown between the legs
                for k in range(9):
                    a0, a1 = math.pi * k / 9, math.pi * (k + 1) / 9
                    tw.bar(tower_m, (x, -cy * math.cos(a0), tower_h - 18 + 10 * math.sin(a0)), (x, -cy * math.cos(a1), tower_h - 18 + 10 * math.sin(a1)), 1.6)
    tw.done()

    an = B('anchorages')
    ax_l, ax_r = -half - side_l, half + side_r
    aw, al, ah = anchor[0], anchor[1], anchor[2] or deck_h * 0.75
    for ax, s in ((ax_l, -1), (ax_r, 1)):
        an.boxz('granite' if style == 'gothic' else 'stone', ax + s * 0 - al / 2, ax + al / 2, -aw / 2, aw / 2, 0, ah)
    an.done()

    cb = B('cables')
    ys = (-cy, cy) if style != 'gothic' else (-12.5, -4.0, 4.0, 12.5)
    top = tower_h - (3 if style != 'gothic' else 4)
    spans = [(-half, half, sag_main), (ax_l, -half, None), (half, ax_r, None)]
    for y in ys:
        for x0, x1, sag in spans:
            if sag is None:
                z0, z1 = (deck_h + 2, top) if x0 == ax_l else (top, deck_h + 2)
                pts = cable_pts(x0, z0, x1, z1, (x1 - x0) * 0.04, 10)
            else:
                pts = cable_pts(x0, top, x1, top, sag - 1.0, 28)
            cb.tube('cable', [(x, y, z) for x, z in pts], cable_r, 5)
    cb.done()

    su = B('suspenders')
    step = 12.0 if main < 700 else 18.0
    for y in ys:
        for x0, x1, sag in spans:
            if sag is None and not side_susp:
                continue
            n = int(abs(x1 - x0) / step)
            for i in range(1, n):
                x = x0 + (x1 - x0) * i / n
                t = i / n
                if sag is None:
                    z0, z1 = (deck_h + 2, top) if x0 == ax_l else (top, deck_h + 2)
                    zc = z0 + (z1 - z0) * t - 4 * (x1 - x0) * 0.04 * t * (1 - t)
                else:
                    zc = top - 4 * (sag - 1.0) * t * (1 - t)
                if zc - deck_h > 1.0:
                    su.bar('cable', (x, y, deck_h), (x, y, zc), 0.18)
    su.done()

    if style == 'gothic':   # Roebling's diagonal stays fan out from the tower tops
        st = B('stays')
        for x in tx:
            for d in (-1, 1):
                for y in ys:
                    for k in range(1, 9):
                        xd = x + d * k * 17
                        if (d < 0 and x < 0 and xd < ax_l) or (d > 0 and x > 0 and xd > ax_r):
                            continue
                        st.bar('cable', (x + d * 6, y, tower_h - 10), (xd, y, deck_h + 0.5), 0.14)
        st.done()

    dk = B('deck')
    deck(dk, ax_l - approach, ax_r + approach, deck_h, width, 5.5 if style != 'gothic' else 3.0, truss=style != 'gothic', crown=3.0 if main > 400 else 1.5)
    dk.done()
    export(name)


def cantilever(name, spans, deck_h, width, pier_h, mid_h, pinnacle=True):
    """Spans left to right (anchor arm, channel, island, channel, anchor arm). Piers sit between spans."""
    reset()
    total = sum(spans)
    xs = [-total / 2]
    for s in spans:
        xs.append(xs[-1] + s)
    piers = xs[1:-1]
    t = B('truss')
    for p in piers:
        t.boxz('stone', p - 9, p + 9, -width / 2 - 3, width / 2 + 3, 0, deck_h - 3)
    for s in (-1, 1):
        y = s * width / 2
        # top chord height: tall over piers, low mid-span and at the ends
        def top(x):
            d = min(abs(x - p) for p in piers)
            return deck_h + mid_h + (pier_h - mid_h) * max(0.0, 1 - d / 130.0) ** 1.6
        n = int(total / 10)
        prev = None
        for i in range(n + 1):
            x = xs[0] + total * i / n
            z = top(x)
            if prev:
                t.bar('struct', (prev[0], y, prev[1]), (x, y, z), 1.3)
                t.bar('struct', (prev[0], y, deck_h), (x, y, deck_h), 1.3)
                if i % 2:
                    t.bar('struct', (prev[0], y, deck_h), (x, y, z), 0.7)
                else:
                    t.bar('struct', (prev[0], y, prev[1]), (x, y, deck_h), 0.7)
            t.bar('struct', (x, y, deck_h), (x, y, z), 0.6)
            prev = (x, z)
        for p in piers:
            if pinnacle:
                t.cyl('struct', (p, y, top(p)), (p, y, top(p) + 14), 1.8, 0.2, 4)
    for p in piers:
        t.boxz('struct', p - 2, p + 2, -width / 2, width / 2, deck_h + pier_h - 3, deck_h + pier_h)
    t.done()
    dk = B('deck')
    deck(dk, xs[0], xs[-1], deck_h, width, 4.0)
    dk.done()
    export(name)


def arch_bridge(name, span, deck_h, crown, width, through=True, towers=0.0, spring=None, approach=0.0, ribs=2):
    """A steel arch. Through arch: the deck hangs inside the arch. Deck arch: the deck rides on top."""
    reset()
    a = B('arch')
    half = span / 2
    z_spring = spring if spring is not None else (deck_h - 25 if through else 6.0)
    for s in ((-1, 1) if ribs == 2 else (0,)):
        y = s * (width / 2 + 0.5)
        n = 26
        ctop = crown - 18 if through else crown - 1.5
        low = [(-half + span * i / n, z_spring + (ctop - z_spring) * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)]
        if through:
            up = [(x, max(deck_h + 12, crown - (crown - deck_h - 12) * (2 * x / span) ** 2)) for x, _ in low]
        else:
            up = [(x, deck_h - 1) for x, _ in low]
        a.tube('struct', [(x, y, z) for x, z in low], 1.4, 5)
        a.tube('struct', [(x, y, z) for x, z in up], 1.0 if through else 0.8, 5)
        for i, ((x, z0), (_, z1)) in enumerate(zip(low, up)):
            if abs(z1 - z0) > 1:
                a.bar('struct', (x, y, z0), (x, y, z1), 0.6)
            if i:
                a.bar('struct', (low[i - 1][0], y, low[i - 1][1]), (x, y, z1), 0.4)
    if through:   # top lateral bracing between the two ribs
        for i in range(4, 23, 3):
            x = -half + span * i / 26
            z = max(deck_h + 12, crown - (crown - deck_h - 12) * (2 * x / span) ** 2)
            a.bar('struct', (x, -width / 2 - 0.5, z), (x, width / 2 + 0.5, z), 0.5)
    if towers:
        for s in (-1, 1):
            a.boxz('stone', s * half - 14, s * half + 14, -width / 2 - 6, width / 2 + 6, 0, towers)
            a.boxz('stone', s * half - 15, s * half + 15, -width / 2 - 7, width / 2 + 7, towers - 3, towers)
    else:
        for s in (-1, 1):
            a.boxz('stone', s * half - 8, s * half + 8, -width / 2 - 3, width / 2 + 3, 0, z_spring + 2)
    a.done()
    dk = B('deck')
    deck(dk, -half - approach, half + approach, deck_h, width, 3.5)
    for x in range(int(-half - approach), int(half + approach) + 1, 60):   # approach piers
        if abs(x) > half + 10:
            dk.boxz('stone', x - 2.5, x + 2.5, -width / 2 + 1, width / 2 - 1, 0, deck_h - 3.5)
    dk.done()
    export(name)


def stone_arches(name, length, height, n, width, steel_mid=0.0):
    reset()
    a = B('arches')
    pier = length / n * 0.22
    bay = length / n
    for i in range(n + 1):
        x = -length / 2 + i * bay
        if steel_mid and abs(x) < steel_mid / 2 - 1:
            continue
        a.boxz('stone', x - pier / 2, x + pier / 2, -width / 2, width / 2, 0, height - bay * 0.45)
    for i in range(n):
        x0 = -length / 2 + i * bay
        xm = x0 + bay / 2
        if steel_mid and abs(xm) < steel_mid / 2:
            continue
        r = (bay - pier) / 2
        poly = [(x0 + pier / 2, height - bay * 0.45)]
        for k in range(1, 12):
            ang = math.pi - math.pi * k / 12
            poly.append((xm + r * math.cos(ang), height - bay * 0.45 + r * math.sin(ang) * 0.9))
        poly += [(x0 + bay - pier / 2, height - bay * 0.45), (x0 + bay, height - bay * 0.45), (x0 + bay, height), (x0, height), (x0, height - bay * 0.45)]
        a.prism('stone', poly, -width / 2, width / 2, axes='xzy')
    if steel_mid:
        h = steel_mid / 2
        pts = [(-h + steel_mid * i / 20, 8 + (height - 12) * (1 - (i / 10 - 1) ** 2)) for i in range(21)]
        for s in (-1, 1):
            a.tube('struct', [(x, s * width / 2.4, z) for x, z in pts], 1.1, 5)
            for x, z in pts[1:-1]:
                a.bar('struct', (x, s * width / 2.4, z), (x, s * width / 2.4, height - 1), 0.4)
        a.boxz('deck', -h, h, -width / 2, width / 2, height - 2, height)
    a.done()
    export(name)


# Brooklyn Bridge (1883): main span 1,595.5 ft, side spans 930 ft, towers 276.5 ft, roadway about 127 ft over the river.
reset()
suspension('br_brooklyn', 486.3, 283.5, 283.5, 84.3, 38.7, 26.0, style='gothic', cable_r=0.7, anchor=(39, 36, 27))
# Manhattan Bridge (1909): main 1,470 ft, sides 725 ft, towers 336 ft, clearance 135 ft.
reset()
suspension('br_manhattan', 448, 221, 221, 102.4, 41.1, 37.0, style='arched', struts=2, leg=7.0, cable_r=0.9, anchor=(60, 50, 32))
# Williamsburg Bridge (1903): main 1,600 ft, towers 335 ft, clearance 135 ft; side spans on trusses.
reset()
suspension('br_williamsburg', 488, 181, 181, 102, 41.1, 36.0, style='lattice', struts=2, leg=9.0, cable_r=0.9, anchor=(55, 40, 30), side_susp=False)
# George Washington Bridge (1931): main 3,500 ft, sides 610 / 650 ft, towers 604 ft, clearance 213 ft.
reset()
suspension('br_gwb', 1067, 186, 198, 184, 64.9, 36.0, style='lattice', struts=3, leg=14.0, cable_r=1.6, anchor=(70, 60, 45))
# Verrazzano-Narrows (1964): main 4,260 ft, sides 1,215 ft, towers 693 ft, clearance 228 ft.
reset()
suspension('br_verrazzano', 1298, 370, 370, 211, 69.5, 31.0, style='portal', struts=3, leg=8.0, cable_r=1.6, anchor=(60, 70, 45))
# Bronx–Whitestone (1939): main 2,300 ft, sides 735 ft, towers 377 ft, clearance 135 ft.
reset()
suspension('br_whitestone', 701, 224, 224, 115, 41.1, 23.0, style='portal', struts=2, leg=6.0, cable_r=0.9, anchor=(45, 40, 30))
# Throgs Neck (1961): main 1,800 ft, sides 555 ft, towers 360 ft, clearance 142 ft.
reset()
suspension('br_throgs', 549, 169, 169, 110, 43.3, 31.0, style='portal', struts=2, leg=6.0, cable_r=0.9, anchor=(45, 40, 30))
# Triborough (1936), the suspension span over Hell Gate: main 1,380 ft, sides 705 ft, towers 315 ft, clearance 143 ft.
reset()
suspension('br_triborough', 421, 215, 215, 96, 43.6, 30.0, style='portal', struts=2, leg=6.0, cable_r=0.8, anchor=(45, 40, 30))
# Queensboro (1909) cantilever: spans 469, 1,182, 630, 984 and 459 ft; clearance 135 ft.
cantilever('br_queensboro', [143, 360, 192, 300, 140], 41.1, 27.0, 56.0, 12.0)
# Goethals (1928, main span 672 ft) and Outerbridge Crossing (1928, 750 ft) cantilevers, clearance 135–143 ft.
cantilever('br_goethals', [110, 205, 110], 41.1, 19.0, 40.0, 10.0, pinnacle=False)
cantilever('br_outerbridge', [115, 229, 115], 43.6, 19.0, 42.0, 10.0, pinnacle=False)
# Hell Gate (1917): steel arch of 977.5 ft, crown about 305 ft over the water, masonry towers about 250 ft.
arch_bridge('br_hellgate', 298, 41.0, 93.0, 28.0, through=True, towers=76.0, spring=20.0, approach=40)
# Bayonne (1931): steel arch of 1,652 ft, crown about 325 ft, original clearance 151 ft.
arch_bridge('br_bayonne', 504, 46.0, 99.0, 26.0, through=True, spring=10.0, approach=140)
# Henry Hudson (1936): deck arch of 840 ft, clearance about 142 ft.
arch_bridge('br_henryhudson', 256, 43.4, 41.0, 24.0, through=False, approach=40)
# Washington Bridge (1888): two steel arches of 508 ft; the river arch is modelled, deck about 151 ft up.
arch_bridge('br_washington', 155, 46.0, 44.0, 24.0, through=False, approach=110)
# Alexander Hamilton (1963): deck arch of 505 ft.
arch_bridge('br_hamilton', 154, 31.0, 29.0, 34.0, through=False, approach=60)
# High Bridge (1848): stone-arch aqueduct about 140 ft over the Harlem River; the middle arches became one steel arch (450 ft) in 1928.
stone_arches('br_highbridge', 440, 42.0, 15, 9.0)
stone_arches('br_highbridge1928', 440, 42.0, 15, 9.0, steel_mid=137.0)


# ------------------------------------------------------------------ more dioramas: the Brooklyn Bridge (1883) and Coney Island (c. 1910)
DIO2 = {
    'd_water': '#86aabb', 'd_water2': '#9cbccb', 'd_foam': '#f1f4f2', 'd_granite': '#ddd3c1', 'd_granite2': '#c6bba7',
    'd_cable': '#3e3f40', 'd_truss': '#5f5c56', 'd_plank': '#bba27c', 'd_road': '#8a8174', 'd_rail': '#3a3734',
    'd_hullb': '#2c2a28', 'd_sail': '#f3efe3', 'd_pile': '#5d4b39', 'd_wharf': '#937b5d',
    'd_red': '#b5302a', 'd_white': '#f4f1ea', 'd_blue': '#2f4a7a', 'd_stone': '#bcb19f', 'd_slate': '#545a5e',
    'd_sand': '#e9d8ae', 'd_wetsand': '#cdb98e', 'd_sea': '#6fa2b6', 'd_asph': '#9c9285', 'd_plaza': '#ddd3c0',
    'd_luna1': '#f6eedb', 'd_luna2': '#d4573b', 'd_luna3': '#e7b24c', 'd_luna4': '#4f8a8b',
    'd_dream1': '#fbfaf5', 'd_dream2': '#7aa36a', 'd_dream3': '#e6c35a', 'd_bulb': '#fff3c6',
    'd_frame1': '#cdb894', 'd_frame2': '#a7bba9', 'd_frame3': '#ddd0b5', 'd_frame4': '#c99e86', 'd_shingle': '#76665a',
    'd_roofl': '#d6cdbb', 'd_umb1': '#d24b3c', 'd_umb2': '#f1e9d6', 'd_umb3': '#3f6aa0', 'd_umb4': '#e3b448', 'd_char': '#2e2a27', 'd_ash': '#85807a', 'd_track': '#6e4b32', 'd_cyred': '#c23b2e',
}
for k, v in DIO2.items():
    PALETTE[k] = _lin(v)
CLOTHS = ('d_cloth1', 'd_cloth2', 'd_cloth3', 'd_cloth4', 'd_cloth5', 'd_sign1', 'd_aw4')


def figure(b, x, y, z, m, s=1.0, seated=True):   # a person whose clothes keep their own colour (for riders in moving models)
    if not seated:
        b.boxz('legs', x - 0.12 * s, x + 0.12 * s, y - 0.17 * s, y + 0.17 * s, z, z + 0.86 * s)
        z += 0.82 * s
    else:
        z += 0.3 * s
    b.cyl(m, (x, y, z), (x, y, z + 0.6 * s), 0.25 * s, 0.17 * s, 6)
    b.sphere('skin', (x, y, z + 0.74 * s), 0.13 * s, 6, 4)
    b.cyl('hat', (x, y, z + 0.84 * s), (x, y, z + 0.97 * s), 0.13 * s, 0.12 * s, 6)


@model('carriage')
def m_carriage():   # a horse and a four-wheeled carriage with its driver (about 6.5 m)
    b = B('carriage')
    horse(b, 1.9, 0, 0, 1.0)
    b.boxz('tint', -2.7, 0.0, -0.75, 0.75, 0.8, 1.5)
    b.boxz('tint', -2.7, -1.9, -0.75, 0.75, 1.5, 1.85)
    b.prism('iron', [(-2.75, 1.85), (-2.75, 2.5), (-1.6, 2.55), (-1.1, 2.0)], -0.8, 0.8, axes='xzy')   # folding hood
    for x, rr in ((-2.2, 0.62), (-0.35, 0.45)):
        for y in (-0.84, 0.84):
            b.cyl('iron', (x, y - 0.04, rr), (x, y + 0.04, rr), rr, None, 10)
    figure(b, -0.3, 0, 1.15, 'd_sign1')
    figure(b, -2.2, 0.3, 0.9, 'd_cloth2')
    for y in (-0.35, 0.35):
        b.bar('pole', (0.0, y, 1.05), (1.6, y, 1.2), 0.06)
    b.done()


@model('trolley')
def m_trolley():   # an open-bench summer trolley car (about 11 m), the kind that carried crowds to the beach
    b, L, W = B('trolley'), 11.0, 2.5
    b.boxz('under', -L / 2 + 0.5, L / 2 - 0.5, -W / 2 + 0.25, W / 2 - 0.25, 0.55, 0.95)
    b.boxz('tint', -L / 2 + 0.3, L / 2 - 0.3, -W / 2, W / 2, 0.95, 1.25)
    for s in (-1, 1):
        b.boxz('tint', -L / 2 + 0.3, L / 2 - 0.3, s * (W / 2 + 0.2) - 0.06, s * (W / 2 + 0.2) + 0.06, 0.7, 0.85)   # running boards
    n = 9
    for i in range(n):
        x = -L / 2 + 1.0 + i * (L - 2.0) / (n - 1)
        b.boxz('wall', x - 0.25, x + 0.25, -W / 2 + 0.12, W / 2 - 0.12, 1.25, 1.7)
        b.boxz('wall', x + 0.2, x + 0.3, -W / 2 + 0.12, W / 2 - 0.12, 1.7, 2.25)
        for k, y in enumerate((-0.7, 0.0, 0.7)):
            if (i * 3 + k) % 4 != 1:
                figure(b, x - 0.05, y, 1.25, CLOTHS[(i * 3 + k) % len(CLOTHS)], 0.95)
    for i in range(n + 1):
        x = -L / 2 + 0.55 + i * (L - 1.1) / n
        for s in (-1, 1):
            b.boxz('iron', x - 0.05, x + 0.05, s * W / 2 - 0.05, s * W / 2 + 0.05, 1.25, 3.3)
    b.boxz('roof', -L / 2, L / 2, -W / 2 - 0.15, W / 2 + 0.15, 3.3, 3.45)
    b.boxz('roof', -L / 2 + 0.9, L / 2 - 0.9, -0.6, 0.6, 3.45, 3.7)
    for s in (-1, 1):
        b.boxz('under', s * (L / 2 - 2.6) - 0.9, s * (L / 2 - 2.6) + 0.9, -0.9, 0.9, 0.3, 0.6)
        for xx in (s * (L / 2 - 2.6) - 0.6, s * (L / 2 - 2.6) + 0.6):
            for y in (-0.75, 0.75):
                b.cyl('iron', (xx, y - 0.04, 0.42), (xx, y + 0.04, 0.42), 0.42, None, 8)
    b.bar('iron', (-1.0, 0, 3.7), (-5.6, 0, 6.0), 0.07)   # the trolley pole
    b.done()


@model('chuteboat')
def m_chuteboat():   # a flat-bottomed Shoot-the-Chutes boat with its riders (about 5.5 m)
    b = B('chuteboat')
    b.prism('tint', [(-2.7, -1.0), (2.0, -1.0), (2.9, 0.0), (2.0, 1.0), (-2.7, 1.0)], 0.0, 0.65, axes='xyz')
    for i, x in enumerate((-1.9, -1.0, -0.1, 0.8)):
        for j, y in enumerate((-0.45, 0.45)):
            figure(b, x, y, 0.25, CLOTHS[(i * 2 + j) % len(CLOTHS)], 0.95)
    b.done()


def bulbs(b, p0, p1, n, s=0.3):   # a string of electric light bulbs
    for i in range(n + 1):
        t = i / max(1, n)
        b.box('d_bulb', p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t, s, s, s)


def minaret(b, x, y, z0, h, r, body, cap, ball='d_luna3', ring=True, lights=True):
    b.cyl(body, (x, y, z0), (x, y, z0 + h * 0.74), r, r * 0.85, 8)
    if ring:
        b.cyl(cap, (x, y, z0 + h * 0.56), (x, y, z0 + h * 0.56 + 0.3), r * 1.55, r * 1.55, 8)
    b.cyl(body, (x, y, z0 + h * 0.74), (x, y, z0 + h * 0.8), r * 1.05, r * 1.05, 8)
    b.sphere(cap, (x, y, z0 + h * 0.84), r * 1.2, 8, 6, 1, 1, 1.3)
    b.cyl(cap, (x, y, z0 + h * 0.88), (x, y, z0 + h), r * 0.45, 0.03, 6)
    b.sphere(ball, (x, y, z0 + h + 0.15), max(0.15, r * 0.22), 6, 4)
    if lights:
        n = max(3, int(h * 0.7 / 1.3))
        for a in (0.4, 0.4 + math.pi):
            ca, sa = math.cos(a), math.sin(a)
            bulbs(b, (x + r * 1.03 * ca, y + r * 1.03 * sa, z0 + 0.6), (x + r * 0.9 * ca, y + r * 0.9 * sa, z0 + h * 0.72), n, 0.22)


def arch_wall(b, m, x0, x1, y, z0, z1, n, aw, ah, depth=0.12, side=1):
    """A row of n arched openings drawn as dark recesses on a wall face at y (side = which way the face looks)."""
    step = (x1 - x0) / n
    ya, yb = sorted((y, y + side * depth))
    for i in range(n):
        c = x0 + (i + 0.5) * step
        b.boxz(m, c - aw / 2, c + aw / 2, ya, yb, z0, z0 + ah - aw / 2)
        b.cyl(m, (c, ya, z0 + ah - aw / 2), (c, yb, z0 + ah - aw / 2), aw / 2, None, 8)


def arch_wall_x(b, m, y0, y1, x, z0, n, aw, ah, depth=0.12, side=1):
    """arch_wall for a wall face at x running along Y."""
    step = (y1 - y0) / n
    xa, xb = sorted((x, x + side * depth))
    for i in range(n):
        c = y0 + (i + 0.5) * step
        b.boxz(m, xa, xb, c - aw / 2, c + aw / 2, z0, z0 + ah - aw / 2)
        b.cyl(m, (xa, c, z0 + ah - aw / 2), (xb, c, z0 + ah - aw / 2), aw / 2, None, 8)


def hall(b, x0, x1, y0, y1, h, wall, roof, kind='gable', trim=None, face=None, lights=True):
    """A pleasure-ground hall: walls, an arcade of dark arches on the face toward `face` ('y0','y1','x0','x1'), and a roof."""
    trim = trim or wall
    b.boxz(wall, x0, x1, y0, y1, 0, h)
    b.boxz(trim, x0 - 0.3, x1 + 0.3, y0 - 0.3, y1 + 0.3, h - 0.6, h)
    if face in ('y0', 'y1'):
        y = y0 if face == 'y0' else y1
        sd = -1 if face == 'y0' else 1
        arch_wall(b, 'd_win', x0 + 1, x1 - 1, y, 0.0, 0, max(2, int((x1 - x0) / 3.2)), 1.7, min(4.2, h * 0.5), 0.1, sd)
        arch_wall(b, 'd_win', x0 + 1, x1 - 1, y, h * 0.55, 0, max(2, int((x1 - x0) / 2.4)), 0.9, min(2.2, h * 0.3), 0.1, sd)
        if lights:
            bulbs(b, (x0, y + sd * 0.35, h + 0.1), (x1, y + sd * 0.35, h + 0.1), int((x1 - x0) / 1.4), 0.24)
    if face in ('x0', 'x1'):
        x = x0 if face == 'x0' else x1
        sd = -1 if face == 'x0' else 1
        arch_wall_x(b, 'd_win', y0 + 1, y1 - 1, x, 0.0, max(2, int((y1 - y0) / 3.2)), 1.7, min(4.2, h * 0.5), 0.1, sd)
        arch_wall_x(b, 'd_win', y0 + 1, y1 - 1, x, h * 0.55, max(2, int((y1 - y0) / 2.4)), 0.9, min(2.2, h * 0.3), 0.1, sd)
        if lights:
            bulbs(b, (x + sd * 0.35, y0, h + 0.1), (x + sd * 0.35, y1, h + 0.1), int((y1 - y0) / 1.4), 0.24)
    if kind == 'gable':
        if (x1 - x0) >= (y1 - y0):
            b.prism(roof, [(y0 - 0.4, h), (y1 + 0.4, h), ((y0 + y1) / 2, h + (y1 - y0) * 0.32)], x0 - 0.4, x1 + 0.4, axes='yzx')
        else:
            b.prism(roof, [(x0 - 0.4, h), (x1 + 0.4, h), ((x0 + x1) / 2, h + (x1 - x0) * 0.32)], y0 - 0.4, y1 + 0.4, axes='xzy')
    elif kind == 'dome':
        cx, cy, rr = (x0 + x1) / 2, (y0 + y1) / 2, min(x1 - x0, y1 - y0) * 0.36
        b.cyl(wall, (cx, cy, h), (cx, cy, h + rr * 0.5), rr * 1.02, rr * 1.02, 12)
        b.sphere(roof, (cx, cy, h + rr * 0.5), rr, 14, 8, 1, 1, 1.15)
        b.cyl(roof, (cx, cy, h + rr * 1.55), (cx, cy, h + rr * 2.0), rr * 0.12, 0.03, 6)
        for sx in (x0 + 1.2, x1 - 1.2):
            for sy in (y0 + 1.2, y1 - 1.2):
                minaret(b, sx, sy, h, 6.0, 0.7, wall, roof, lights=lights)


def frame_bldg(b, x0, x1, yf, sgn, depth, floors, wall, roof, r, porch=False, sign=True):
    """A wooden resort building facing the street at y = yf, running away from it in direction sgn."""
    y0, y1 = sorted((yf, yf + sgn * depth))
    out = -sgn
    H = 3.6 * floors
    b.boxz(wall, x0 + 0.1, x1 - 0.1, y0, y1, 0, H)
    b.prism(roof, [(y0 - 0.3, H), (y1 + 0.3, H), ((y0 + y1) / 2, H + depth * 0.28)], x0, x1, axes='yzx')
    for fl in range(floors):
        z = 0.9 + fl * 3.6
        nb = max(2, int((x1 - x0) / 2.2))
        for i in range(nb):
            c = x0 + (i + 0.5) * (x1 - x0) / nb
            ya, yb = sorted((yf, yf + out * 0.05))
            b.boxz('d_win', c - 0.4, c + 0.4, ya, yb, z + (0.3 if fl else 0.0), z + 2.0)
    if sign:
        ya, yb = sorted((yf + out * 0.05, yf + out * 0.25))
        b.boxz(r.choice(('d_sign1', 'd_sign2', 'd_luna2', 'd_aw4', 'd_dream2')), x0 + 0.5, x1 - 0.5, ya, yb, H - 1.6, H + 0.9)
        bulbs(b, (x0 + 0.5, yf + out * 0.3, H + 1.0), (x1 - 0.5, yf + out * 0.3, H + 1.0), int((x1 - x0) / 1.2), 0.2)
    if porch:   # a veranda along the front
        pa, pb = sorted((yf, yf + out * 2.6))
        b.boxz('d_wood', x0, x1, pa, pb, 0, 0.45)
        b.boxz(roof, x0 - 0.2, x1 + 0.2, pa - 0.1, pb + 0.1, 3.1, 3.3)
        if floors > 1:
            b.boxz('d_wood', x0, x1, pa, pb, 3.3, 3.45)
            b.boxz('d_trim', x0, x1, yf + out * 2.55 - 0.04, yf + out * 2.55 + 0.04, 4.2, 4.3)
        for i in range(int((x1 - x0) / 2.5) + 1):
            xx = x0 + 0.2 + i * (x1 - x0 - 0.4) / max(1, int((x1 - x0) / 2.5))
            b.boxz('d_trim', xx - 0.08, xx + 0.08, yf + out * 2.5 - 0.08, yf + out * 2.5 + 0.08, 0.45, 3.1)
    else:
        aw = r.choice(('d_aw1', 'd_aw2', 'd_aw3', 'd_aw4', 'd_aw5'))
        ya, yb = yf + out * 0.1, yf + out * 1.8
        b.prism(aw, [(ya, 3.2), (yb, 2.6), (yb, 2.45), (ya, 3.05)], x0 + 0.3, x1 - 0.3, axes='yzx')
    return H


def ship(b, x0, x1, y, masts=3):   # a three-masted sailing ship at her moorings, sails furled
    L = x1 - x0
    hull = [(x0, y - 2.6), (x0 + L * 0.15, y - 4.2), (x1 - L * 0.2, y - 4.2), (x1, y), (x1 - L * 0.2, y + 4.2), (x0 + L * 0.15, y + 4.2), (x0, y + 2.6)]
    b.prism('d_hullb', hull, -0.5, 3.4, axes='xyz')
    b.prism('d_trim', [(px, (py - y) * 0.98 + y) for px, py in hull], 3.4, 3.6, axes='xyz')
    b.prism('d_wood', [(px, (py - y) * 0.92 + y) for px, py in hull], 3.6, 3.75, axes='xyz')
    b.bar('d_wood', (x1, y, 3.4), (x1 + L * 0.2, y, 6.5), 0.35)   # bowsprit
    for k in range(masts):
        mx = x0 + L * (0.25 + 0.25 * k)
        mh = 28 if k == 1 else 25
        b.cyl('d_wood', (mx, y, 3.6), (mx, y, mh), 0.38, 0.18, 6)
        for j, zz in enumerate((mh * 0.42, mh * 0.62, mh * 0.8, mh * 0.94)):
            w = 8.5 - j * 1.7
            b.bar('d_wood', (mx, y - w, zz), (mx, y + w, zz), 0.22)
            b.box('d_sail', mx + 0.25, y, zz - 0.25, 0.45, w * 1.9, 0.55)
        b.bar('d_cable', (mx, y, mh * 0.95), (x1 + L * 0.18 if k == masts - 1 else mx + L * 0.25, y, 6.2 if k == masts - 1 else mh * 0.6), 0.06)
        for s in (-1, 1):
            b.bar('d_cable', (mx, y, mh * 0.85), (mx - 1.5, y + s * 4.2, 3.6), 0.05)
    b.boxz('d_wood', x0 + L * 0.05, x0 + L * 0.16, y - 2.2, y + 2.2, 3.75, 5.6)   # deckhouse aft


def warehouse(b, x0, x1, y0, y1, floors, brick, face_x=None, r=None):   # a brick waterfront store with arched windows
    H = 3.6 * floors + 0.8
    b.boxz(brick, x0, x1, y0, y1, 0, H)
    b.boxz('d_roof', x0 + 0.2, x1 - 0.2, y0 + 0.2, y1 - 0.2, H, H + 0.1)
    b.boxz(brick, x0 - 0.15, x1 + 0.15, y0 - 0.15, y1 + 0.15, H - 0.5, H)
    for fl in range(floors):
        z = 0.8 + fl * 3.6
        n = max(2, int((y1 - y0) / 2.6))
        for i in range(n):
            c = y0 + (i + 0.5) * (y1 - y0) / n
            for xf, sd in ((x0, -1), (x1, 1)):
                xa, xb = sorted((xf, xf + sd * 0.06))
                b.boxz('d_win' if (fl + i) % 3 else 'd_iron', xa, xb, c - 0.5, c + 0.5, z + 0.6, z + 2.3)
        n = max(2, int((x1 - x0) / 2.6))
        for i in range(n):
            c = x0 + (i + 0.5) * (x1 - x0) / n
            for yf, sd in ((y0, -1), (y1, 1)):
                ya, yb = sorted((yf, yf + sd * 0.06))
                b.boxz('d_win', c - 0.5, c + 0.5, ya, yb, z + 0.6, z + 2.3)
    return H


@model('dio_bridge')
def m_dio_bridge():
    """The Brooklyn Bridge at its Brooklyn tower in 1883, at true size (metres). X runs along the bridge toward
    Brooklyn (the tower stands at X = 0); +Y is upstream (north-east). The Fulton Ferry is downstream, at -Y.
    The roadway passes the tower about 36.5 m above high water; the tower stands 84.3 m (276.5 ft)."""
    import random
    r = random.Random(1883)
    X0, X1, Y0, Y1 = -92.0, 70.0, -68.0, 62.0
    SH = 30.0                   # the Brooklyn bulkhead line
    DH, TH = 36.5, 84.3
    T, W = 16.0, 21.5           # tower thickness along the bridge, half-width across it
    HW = 12.95                  # half the deck's width (85 ft)
    PH = DH + 3.7               # the raised promenade

    base = B('base')
    base.boxz('d_water', X0, SH, Y0, Y1, -1.0, 0.0)
    for i in range(46):
        x = r.uniform(X0 + 2, SH - 8); y = r.uniform(Y0 + 1, Y1 - 1); L = r.uniform(3, 10)
        if abs(x) < 14 and abs(y) < 26:
            continue
        base.boxz('d_water2', x, x + L, y, y + 0.3, 0.0, 0.025)
    base.boxz('d_stone', SH - 1.2, SH, Y0, Y1, -1.0, 1.35)
    base.boxz('d_cobble', SH, X1, Y0, Y1, -1.0, 1.2)
    base.boxz('d_walk', 37, X1, -19.5, -17.5, 1.2, 1.36); base.boxz('d_walk', 37, X1, -30.5, -28.5, 1.2, 1.36)   # Fulton Street's sidewalks
    base.boxz('d_walk', 37, 39, Y0, Y1, 1.2, 1.36)
    base.done()

    tw = B('tower')
    x = 0.0
    tw.boxz('d_granite2', -T / 2 - 2.4, T / 2 + 2.4, -W - 2.4, W + 2.4, -1.0, 2.2)    # footing at the waterline
    tw.boxz('d_granite', -T / 2 - 1.2, T / 2 + 1.2, -W - 1.2, W + 1.2, 2.2, DH - 7)
    tw.boxz('d_granite', -T / 2, T / 2, -W, W, DH - 7, DH)
    tw.boxz('d_granite2', -T / 2 - 0.5, T / 2 + 0.5, -W - 0.5, W + 0.5, DH - 7.6, DH - 6.6)
    apex = TH - 12
    hw = 5.25
    spring = apex - math.sqrt(3) * hw
    for o0, o1 in ((-13.8, -3.3), (3.3, 13.8)):
        c = (o0 + o1) / 2
        arch = []
        for k in range(9):
            th = math.pi - (2 * math.pi / 3) * k / 8
            arch.append((c + hw + 2 * hw * math.cos(th), spring + 2 * hw * math.sin(th)))
        for k in range(1, 9):
            th = math.pi / 3 - (math.pi / 3) * k / 8
            arch.append((c - hw + 2 * hw * math.cos(th), spring + 2 * hw * math.sin(th)))
        tw.prism('d_granite', arch + [(o1, TH - 6), (o0, TH - 6)], -T / 2, T / 2, axes='yzx')
        # a moulded surround around each pointed arch, on both faces
        for sx in (-1, 1):
            xa, xb = sorted((sx * T / 2, sx * (T / 2 + 0.35)))
            for (ya, za), (yb, zb) in zip(arch, arch[1:]):
                tw.bar('d_granite2', (xa + (xb - xa) / 2, ya, za), (xa + (xb - xa) / 2, yb, zb), 0.55)
    piers = [(-W, -13.8), (-3.3, 3.3), (13.8, W)]
    for y0, y1 in piers:
        tw.boxz('d_granite', -T / 2, T / 2, y0, y1, DH, TH - 6)
        for sx in (-1, 1):   # recessed panels on the pier faces
            xa, xb = sorted((sx * T / 2, sx * (T / 2 + 0.18)))
            tw.boxz('d_granite2', xa, xb, y0 + 0.9, y1 - 0.9, DH + 2, spring - 2)
    tw.boxz('d_granite2', -T / 2 - 0.4, T / 2 + 0.4, -W - 0.4, W + 0.4, spring - 0.6, spring)   # string course
    tw.boxz('d_granite', -T / 2, T / 2, -W, W, TH - 6, TH - 2)
    tw.boxz('d_granite2', -T / 2 - 0.9, T / 2 + 0.9, -W - 0.9, W + 0.9, TH - 2, TH)
    for y in (-12.5, -4.0, 4.0, 12.5):   # cable saddles
        tw.boxz('d_granite2', -3.5, 3.5, y - 1.3, y + 1.3, TH, TH + 2.2)
    for y in (-8.2, 8.2):   # flags on the tower
        tw.cyl('pole', (0, y, TH), (0, y, TH + 9), 0.15, 0.1, 6)
        tw.boxz('d_red', -0.06, 0.06, y, y + 5.2, TH + 5.6, TH + 8.6)
        for k in range(3):
            tw.boxz('d_white', -0.07, 0.07, y, y + 5.2, TH + 6.0 + k * 0.9, TH + 6.4 + k * 0.9)
        tw.boxz('d_blue', -0.08, 0.08, y, y + 2.2, TH + 7.1, TH + 8.6)
    tw.done()

    dk = B('deck')
    def segs():   # the deck's X ranges either side of the tower
        return ((X0, -T / 2), (T / 2, X1))
    for a, c in segs():
        dk.boxz('d_truss', a, c, -HW, HW, DH - 0.6, DH)
        for s in (-1, 1):
            dk.boxz('d_road', a, c, s * 8.7, s * 12.6, DH, DH + 0.08)
            dk.boxz('d_plank', a, c, s * 3.6, s * 8.4, DH, DH + 0.1)
            for yy in (s * 6 - 0.72, s * 6 + 0.72):
                dk.boxz('d_rail', a, c, yy - 0.05, yy + 0.05, DH + 0.1, DH + 0.24)
    for s in (-1, 1):   # through the arches
        dk.boxz('d_truss', -T / 2, T / 2, s * 3.3, s * HW, DH - 0.6, DH)
        dk.boxz('d_road', -T / 2, T / 2, s * 8.7, s * 12.6, DH, DH + 0.08)
        dk.boxz('d_plank', -T / 2, T / 2, s * 3.6, s * 8.4, DH, DH + 0.1)
        for yy in (s * 6 - 0.72, s * 6 + 0.72):
            dk.boxz('d_rail', -T / 2, T / 2, yy - 0.05, yy + 0.05, DH + 0.1, DH + 0.24)
    # stiffening trusses, floor beams
    xs = [X0 + 4 * i for i in range(int((X1 - X0) / 4) + 1)]
    for y in (-12.8, -8.5, -2.9, 2.9, 8.5, 12.8):
        for a, c in segs():
            dk.boxz('d_truss', a, c, y - 0.12, y + 0.12, DH - 3.4, DH - 3.0)
            dk.boxz('d_truss', a, c, y - 0.12, y + 0.12, DH + 1.8, DH + 2.1)
        for xa, xb in zip(xs, xs[1:]):
            if abs(xa) < T / 2 + 0.5 or abs(xb) < T / 2 + 0.5:
                continue
            dk.bar('d_truss', (xa, y, DH - 3.0), (xa, y, DH + 1.8), 0.16)
            dk.bar('d_truss', (xa, y, DH - 3.0), (xb, y, DH + 1.8), 0.12)
    for xa in xs:
        if abs(xa) > T / 2 + 0.5:
            dk.boxz('d_truss', xa - 0.15, xa + 0.15, -HW, HW, DH - 3.4, DH - 2.9)
    # the raised promenade in the middle, splitting to pass through the arches either side of the tower's middle pier
    for a, c in segs():
        dk.boxz('d_plank', a, c, -2.4, 2.4, PH - 0.15, PH)
        for s in (-1, 1):
            dk.boxz('d_iron', a, c, s * 2.35 - 0.04, s * 2.35 + 0.04, PH + 1.0, PH + 1.08)
        for xx in range(int(a) + 1, int(c), 4):
            for s in (-1, 1):
                dk.boxz('d_iron', xx - 0.1, xx + 0.1, s * 2.1 - 0.1, s * 2.1 + 0.1, DH + 0.1, PH)
                dk.boxz('d_iron', xx - 0.03, xx + 0.03, s * 2.35 - 0.03, s * 2.35 + 0.03, PH, PH + 1.0)
        for xx in range(int(a) + 8, int(c), 24):
            dk.cyl('d_iron', (xx, 0, PH), (xx, 0, PH + 4.0), 0.08, 0.06, 6)
            dk.boxz('d_lamp', xx - 0.25, xx + 0.25, -0.25, 0.25, PH + 4.0, PH + 4.6)
    for sx in (-1, 1):   # landings at the tower faces and the two walks through the arches
        xa, xb = sorted((sx * T / 2, sx * (T / 2 + 7)))
        dk.boxz('d_plank', xa, xb, -5.8, 5.8, PH - 0.15, PH)
        for xx in (xa + 0.5, xb - 0.5):
            for yy in (-5.4, 5.4):
                dk.boxz('d_iron', xx - 0.12, xx + 0.12, yy - 0.12, yy + 0.12, DH + 0.1, PH)
    for s in (-1, 1):
        dk.boxz('d_plank', -T / 2, T / 2, s * 3.4, s * 5.8, PH - 0.15, PH)
        dk.boxz('d_iron', -T / 2, T / 2, s * 5.75 - 0.04, s * 5.75 + 0.04, PH + 1.0, PH + 1.08)
    dk.done()

    cb = B('cables')
    top = TH + 1.6
    sag = top - (DH + 2.4)
    def zmain(xx):
        t = -xx / 486.3
        return top - 4 * sag * t * (1 - t)
    def zside(xx):
        t = xx / 283.5
        return top + (DH + 2 - top) * t - 4 * 11.3 * t * (1 - t)
    for y in (-12.5, -4.0, 4.0, 12.5):
        pts = [(-i * 3.0, y, zmain(-i * 3.0)) for i in range(int(-X0 / 3) + 1)]
        cb.tube('d_cable', pts, 0.34, 6)
        pts = [(i * 3.0, y, zside(i * 3.0)) for i in range(int(X1 / 3) + 1)]
        cb.tube('d_cable', pts, 0.34, 6)
    cb.done()
    su = B('suspenders')
    for y in (-12.5, -4.0, 4.0, 12.5):
        xx = -T / 2 - 2.0
        while xx > X0:
            z = zmain(xx)
            if z - DH > 1.4:
                su.bar('d_cable', (xx, y, DH + 0.1), (xx, y, z), 0.07)
            xx -= 4.6
        xx = T / 2 + 2.0
        while xx < X1:
            su.bar('d_cable', (xx, y, DH + 0.1), (xx, y, zside(xx)), 0.07)
            xx += 4.6
        for d in (-1, 1):   # Roebling's diagonal stays, fanning out from the tower top
            for k in range(1, 10):
                xd = d * (T / 2 + k * 9.6)
                if X0 < xd < X1:
                    su.bar('d_cable', (d * (T / 2 + 0.6), y, TH - 7), (xd, y, DH + 0.3), 0.09)
    su.done()

    od = B('od_bunting')   # opening day, May 24, 1883: bunting along the bridge
    for a, c in segs():
        xx = a + 0.8
        k = 0
        while xx < c - 0.8:
            for y in (-HW - 0.1, HW + 0.1):
                od.prism(('d_red', 'd_white', 'd_blue')[k % 3], [(xx - 0.55, DH + 2.1), (xx + 0.55, DH + 2.1), (xx, DH + 1.0)], y - 0.03, y + 0.03, axes='xzy')
            xx += 1.6; k += 1
    od.done()

    sh = B('shore')
    # Fulton Ferry: the ferry house at the foot of Fulton Street and its slips
    sh.boxz('d_frame3', 32, 47, -63, -32, 1.2, 9.5)
    sh.prism('d_slate', [(32, 9.5), (47, 9.5), (45.5, 12.3), (33.5, 12.3)], -63, -32, axes='xzy')
    for i in range(10):
        c = -61 + i * 3.1
        sh.boxz('d_win', 31.92, 32.0, c - 0.6, c + 0.6, 2.2, 4.6)
        sh.boxz('d_win', 31.92, 32.0, c - 0.5, c + 0.5, 6.0, 8.2)
    for y in (-56.0, -39.0):
        sh.boxz('d_win', 31.9, 32.0, y - 3.2, y + 3.2, 1.2, 6.2)
    sh.boxz('d_frame3', 42, 46, -49.5, -45.5, 12.3, 19.5)    # the clock tower
    for xx, yy, nx, ny in ((41.95, -47.5, 1, 0), (46.05, -47.5, 1, 0), (44, -49.55, 0, 1), (44, -45.45, 0, 1)):
        sh.cyl('d_white', (xx - nx * 0.04, yy - ny * 0.04, 17.3), (xx + nx * 0.04, yy + ny * 0.04, 17.3), 1.2, None, 12)
    sh.prism('d_slate', [(41.6, 19.5), (46.4, 19.5), (44, 23.5)], -49.9, -45.1, axes='xzy')
    sh.cyl('pole', (44, -47.5, 23.5), (44, -47.5, 27.5), 0.1, 0.07, 6)
    sh.boxz('d_red', 43.94, 44.06, -47.5, -45.1, 25.8, 27.3)
    for yr in (-30.5, -47.5, -64.5):   # the slips: rows of piles with a timber wale
        xx = 29.0
        while xx > -38:
            sh.cyl('d_pile', (xx, yr, -0.5), (xx, yr, 2.6), 0.32, 0.3, 6)
            xx -= 2.6
        sh.boxz('d_wharf', -38, 29.5, yr - 0.3, yr + 0.3, 1.6, 2.3)
    for y in (-39.0, -56.0):   # the hinged bridge the boats tie up to
        sh.boxz('d_wharf', 24, 30, y - 6, y + 6, 1.0, 1.5)
    # Fulton Street's buildings, south of the street
    bricks = ['d_brick1', 'd_brick2', 'd_brick3', 'd_brick4', 'd_brick5']
    xx = 49.0
    while xx < X1 - 1:
        w = min(X1 - xx, r.choice((6.5, 7.2, 7.8)))
        tenement(sh, xx, xx + w, -30.5, -1, 13, r.choice((3, 4, 4)), r.choice(bricks), r, shop=True, escape=False)
        xx += w
    # a little row between Fulton Street and the bridge
    xx = 40.0
    while xx < X1 - 1:
        w = min(X1 - xx, r.choice((6.0, 7.0)))
        tenement(sh, xx, xx + w, -17.5, 1, 4.4, r.choice((2, 3)), r.choice(bricks), r, shop=True, escape=False)
        xx += w
    # upstream: brick stores along the water
    warehouse(sh, 40, 60, 16, 33, 4, 'd_brick3')
    warehouse(sh, 40, 68, 38, 60, 5, 'd_brick1')
    # a wharf and a ship at her moorings
    sh.boxz('d_wharf', -14, 30, 20, 30, 1.6, 2.1)
    xx = 29
    while xx > -14:
        for yy in (20.4, 25, 29.6):
            sh.cyl('d_pile', (xx, yy, -0.5), (xx, yy, 1.6), 0.28, None, 6)
        xx -= 3.5
    ship(sh, -22, 22, 37.5)
    for k in range(5):   # barrels and crates on the wharf
        bx = r.uniform(-10, 26)
        sh.cyl('d_wood', (bx, 23 + r.uniform(0, 4), 2.1), (bx, 23 + r.uniform(0, 4), 3.0), 0.4, None, 8)
    for x in range(42, int(X1), 14):   # gas lamps
        for y in (-18.2, -29.8):
            sh.cyl('d_iron', (x, y, 1.36), (x, y, 4.6), 0.06, 0.05, 6)
            sh.boxz('d_lamp', x - 0.22, x + 0.22, y - 0.22, y + 0.22, 4.6, 5.1)
    horse(sh, 52, -24, 1.2, 1.0)
    sh.boxz('d_wagon', 47.5, 51.2, -24.9, -23.1, 2.1, 2.7)
    for xw in (48.1, 50.6):
        for yw in (-25.0, -23.0):
            sh.cyl('d_iron', (xw, yw - 0.05, 1.75), (xw, yw + 0.05, 1.75), 0.55, None, 10)
    sh.done()


WW_POS = (-66.0, -40.0, 24.0)       # the Wonder Wheel's hub in the Coney Island miniature (X, Y, Z)
CY_TRACK = (-18.0, 14.0, -35.0, 12.0)  # the Cyclone: straights from X = xa to xb at Y = yc +- R, round ends of radius R
# the Cyclone's height along its circuit: (metres travelled from the station, height); the app uses the same table
CY_PROFILE = [(0, 2.2), (8, 2.2), (30, 24.0), (44, 2.0), (60, 15.0), (69.7, 6.0), (78, 14.0), (88, 4.0), (95, 10.0),
              (101.7, 3.5), (112, 9.0), (125, 3.0), (139.4, 2.2)]


def cyclone_track(step=1.4):
    """Points around the Cyclone's circuit: (x, y, z, heading x, heading y). It starts at the station on the north
    straight heading east, climbs the lift, drops into the east turn, runs the hills of the south straight and comes
    round the west turn. Heights come from CY_PROFILE, eased between the listed points."""
    xa, xb, yc, R = CY_TRACK
    Ls, La = xb - xa, math.pi * R
    P = 2 * Ls + 2 * La
    out = []
    n = int(P / step)
    for i in range(n):
        d = P * i / n
        if d < Ls:
            x, y, hx, hy = xa + d, yc + R, 1, 0
        elif d < Ls + La:
            a = (d - Ls) / R
            x, y, hx, hy = xb + R * math.sin(a), yc + R * math.cos(a), math.cos(a), -math.sin(a)
        elif d < 2 * Ls + La:
            x, y, hx, hy = xb - (d - Ls - La), yc - R, -1, 0
        else:
            a = (d - 2 * Ls - La) / R
            x, y, hx, hy = xa - R * math.sin(a), yc - R * math.cos(a), -math.cos(a), math.sin(a)
        for (d0, z0), (d1, z1) in zip(CY_PROFILE, CY_PROFILE[1:]):
            if d0 <= d <= d1:
                f = (d - d0) / (d1 - d0)
                z = z0 + (z1 - z0) * (1 - math.cos(math.pi * f)) / 2
                break
        out.append((x, y, z, hx, hy))
    return out


@model('wwrim')
def m_wwrim():   # the Wonder Wheel's wheel, 150 ft to the top: centred on its hub, turning about Y
    b = B('wwrim')
    R, Ri, Y = 19.5, 7.0, 1.5
    for y in (-Y, Y):
        pts = [(R * math.cos(2 * math.pi * k / 48), y, R * math.sin(2 * math.pi * k / 48)) for k in range(49)]
        b.tube('d_white', pts, 0.28, 5)
        pts = [(Ri * math.cos(2 * math.pi * k / 24), y, Ri * math.sin(2 * math.pi * k / 24)) for k in range(25)]
        b.tube('d_white', pts, 0.2, 5)
        for k in range(16):
            a = 2 * math.pi * k / 16
            b.bar('d_white', (1.0 * math.cos(a), y * 0.6, 1.0 * math.sin(a)), (R * math.cos(a), y, R * math.sin(a)), 0.2)
            a2 = a + math.pi / 16
            b.bar('d_white', (Ri * math.cos(a), y, Ri * math.sin(a)), (R * math.cos(a2), y, R * math.sin(a2)), 0.12)
        for k in range(48):   # the lights round the rim
            a = 2 * math.pi * (k + 0.5) / 48
            b.box('d_bulb', (R + 0.35) * math.cos(a), y, (R + 0.35) * math.sin(a), 0.35, 0.35, 0.35)
    for k in range(16):   # the curving rails the swinging cars slide along
        a0 = 2 * math.pi * (k + 0.5) / 16
        pts = []
        for j in range(7):
            t = j / 6
            rr = 10 + 9 * t
            a = a0 + 0.35 * math.sin(math.pi * t)
            pts.append((rr * math.cos(a), 0, rr * math.sin(a)))
        b.tube('d_red', pts, 0.12, 4)
    for k in range(8):
        a = 2 * math.pi * k / 8
        b.bar('d_white', (R * math.cos(a), -Y, R * math.sin(a)), (R * math.cos(a), Y, R * math.sin(a)), 0.25)
    b.cyl('d_iron', (0, -2.2, 0), (0, 2.2, 0), 1.3, None, 12)
    b.done()


@model('wwcar')
def m_wwcar():   # a Wonder Wheel gondola, hanging from its pivot (the origin)
    b = B('wwcar')
    b.bar('d_iron', (0, -1.2, 0), (0, 1.2, 0), 0.18)
    for sy in (-0.9, 0.9):
        b.bar('d_iron', (0, sy, 0), (0, sy, -0.7), 0.1)
    b.boxz('d_bulb', -1.1, 1.1, -1.05, 1.05, -0.95, -0.7)
    b.boxz('tint', -1.0, 1.0, -0.95, 0.95, -2.8, -0.95)
    b.boxz('d_win', -1.02, 1.02, -0.97, 0.97, -1.9, -1.15)
    b.boxz('d_bulb', -1.05, 1.05, -1.0, 1.0, -2.95, -2.8)
    b.done()


@model('cycar')
def m_cycar():   # a Cyclone car (about 3.4 m) with its riders, arms up
    b = B('cycar')
    b.boxz('tint', -1.7, 1.7, -0.8, 0.8, 0.25, 0.85)
    b.boxz('d_iron', -1.5, 1.5, -0.7, 0.7, 0.0, 0.25)
    b.prism('tint', [(1.7, 0.25), (2.0, 0.55), (1.7, 1.0)], -0.8, 0.8, axes='xzy')
    for i, x in enumerate((-0.8, 0.6)):
        for j, y in enumerate((-0.38, 0.38)):
            figure(b, x, y, 0.45, CLOTHS[(i * 2 + j + 1) % len(CLOTHS)], 0.9)
    b.done()


@model('dio_coney')
def m_dio_coney():
    """Coney Island around 1910, at true size but compressed: the stretch from about West 12th to West 5th Street.
    X runs east along Surf Avenue (its centre line is Y = 0); +Y is north. North of the avenue: Luna Park (1903)
    and the Culver Depot (1875). South: amusements, Dreamland (1904–1911, objects named dl_), the beach, the ocean.
    After Dreamland burned on May 27, 1911, the app shows the ruin_ objects instead."""
    import random
    r = random.Random(1910)
    X0, X1, Y0, Y1 = -86.0, 86.0, -94.0, 60.0
    base = B('base')
    base.boxz('d_plaza', X0, X1, -58, Y1, -1.0, 0.0)
    base.boxz('d_sand', X0, X1, -72, -58, -1.0, -0.02)
    base.boxz('d_wetsand', X0, X1, -76, -72, -1.0, -0.06)
    base.boxz('d_sea', X0, X1, Y0, -76, -1.0, -0.12)
    for row, (y, amp) in enumerate(((-77.0, 0.8), (-80.5, 1.2), (-85.0, 1.4))):
        x = X0
        while x < X1 - 2:
            L = r.uniform(4, 11)
            yy = y + r.uniform(-amp, amp)
            base.boxz('d_foam', x, min(X1, x + L), yy, yy + (0.7 if row == 0 else 0.45), -0.12, -0.08)
            x += L + r.uniform(1, 5)
    base.boxz('d_asph', X0, X1, -7, 7, 0.0, 0.05)                      # Surf Avenue
    for s in (-1, 1):
        base.boxz('d_walk', X0, X1, s * 7, s * 10, 0.0, 0.16)
        base.boxz('d_curb', X0, X1, s * 7 - 0.1, s * 7 + 0.1, 0.0, 0.18)
        for yy in (s * 2.5 - 0.72, s * 2.5 + 0.72):
            base.boxz('d_rail', X0, X1, yy - 0.05, yy + 0.05, 0.05, 0.12)
    base.done()

    st = B('street')
    for x in range(int(X0) + 6, int(X1), 14):   # trolley poles and wires
        for s in (-1, 1):
            st.cyl('d_iron', (x, s * 8.3, 0.16), (x, s * 8.3, 7.2), 0.11, 0.08, 6)
        st.bar('d_iron', (x, -8.3, 6.7), (x, 8.3, 6.7), 0.03)
    for s in (-1, 1):
        st.boxz('d_iron', X0, X1, s * 2.5 - 0.03, s * 2.5 + 0.03, 6.0, 6.06)
    st.done()

    lu = B('luna')
    # the gate on Surf Avenue
    for xa in (-46.0, -26.0):
        lu.boxz('d_luna1', xa, xa + 4.5, 10.5, 17, 0, 19)
        lu.boxz('d_luna2', xa - 0.4, xa + 4.9, 10.1, 17.4, 19, 20)
        minaret(lu, xa + 2.25, 13.75, 20, 13, 1.1, 'd_luna1', 'd_luna3')
        bulbs(lu, (xa, 10.3, 1), (xa, 10.3, 19), 14, 0.26); bulbs(lu, (xa + 4.5, 10.3, 1), (xa + 4.5, 10.3, 19), 14, 0.26)
    gate = [(-41.5, 0), (-41.5, 17.5), (-26, 17.5), (-26, 0), (-28.5, 0), (-28.5, 9)]
    for k in range(1, 12):
        a = math.pi * k / 12
        gate.append((-34.75 + 6.25 * math.cos(a), 9 + 6.25 * math.sin(a)))
    gate += [(-41.0, 9), (-41.0, 0)]
    lu.prism('d_luna1', gate, 11, 16.5, axes='xzy')
    lu.boxz('d_luna2', -41, -28.5, 10.6, 11, 17.5, 22.5)       # the big sign board
    bulbs(lu, (-41, 10.5, 22.6), (-28.5, 10.5, 22.6), 12, 0.3); bulbs(lu, (-41, 10.5, 17.4), (-28.5, 10.5, 17.4), 12, 0.3)
    for k in range(13):
        a = math.pi * k / 12
        lu.box('d_bulb', -34.75 + 6.6 * math.cos(a), 10.8, 9 + 6.6 * math.sin(a), 0.32, 0.32, 0.32)
    # facades along the avenue either side of the gate
    for xa, xb in ((-86, -47), (-21, 13)):
        lu.boxz('d_luna1', xa, xb, 11, 22, 0, 9.5)
        lu.boxz('d_roofl', xa, xb, 11, 22, 9.5, 9.7)
        lu.boxz('d_luna4', xa - 0.2, xb + 0.2, 10.8, 11.8, 9.5, 10.3)
        arch_wall(lu, 'd_win', xa + 1, xb - 1, 11, 0.6, 0, int((xb - xa) / 3.4), 1.8, 4.6, 0.1, -1)
        bulbs(lu, (xa, 10.7, 10.4), (xb, 10.7, 10.4), int((xb - xa) / 1.3), 0.24)
        n = int((xb - xa) / 8)
        for i in range(n + 1):
            minaret(lu, xa + 1.5 + i * (xb - xa - 3) / n, 12.5, 10.3, 7.0 + (3.0 if i % 2 else 0), 0.75, 'd_luna1', 'd_luna2' if i % 2 else 'd_luna3')
    # the lagoon and the Electric Tower at its centre
    lu.boxz('d_water', -67, -5, 29, 51, -0.6, 0.03)
    for (xa, xb, ya, yb) in ((-67.6, -4.4, 28.4, 29), (-67.6, -4.4, 51, 51.6), (-67.6, -67, 29, 51), (-5, -4.4, 29, 51)):
        lu.boxz('d_luna1', xa, xb, ya, yb, 0, 0.6)
    for x in range(-66, -4, 6):
        for y in (28.7, 51.3):
            lu.cyl('d_iron', (x, y, 0.6), (x, y, 4.2), 0.06, 0.05, 6)
            lu.box('d_bulb', x, y, 4.35, 0.42, 0.42, 0.42)
    ex, ey = -34.0, 40.0
    lu.boxz('d_luna1', ex - 6.5, ex + 6.5, ey - 6.5, ey + 6.5, 0, 1.0)
    lu.boxz('d_luna1', ex - 4.6, ex + 4.6, ey - 4.6, ey + 4.6, 1.0, 18)
    for sx in (-1, 1):
        for sy in (-1, 1):
            minaret(lu, ex + sx * 4.6, ey + sy * 4.6, 18, 9, 0.75, 'd_luna1', 'd_luna3')
            bulbs(lu, (ex + sx * 4.75, ey + sy * 4.75, 1.4), (ex + sx * 4.75, ey + sy * 4.75, 17.6), 13, 0.28)
    for sd in (-1, 1):
        arch_wall(lu, 'd_luna4', ex - 4, ex + 4, ey + sd * 4.6, 2.5, 0, 3, 1.6, 6, 0.1, sd)
    lu.boxz('d_luna2', ex - 5.2, ex + 5.2, ey - 5.2, ey + 5.2, 18, 18.8)
    lu.boxz('d_luna1', ex - 3.2, ex + 3.2, ey - 3.2, ey + 3.2, 18.8, 34)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bulbs(lu, (ex + sx * 3.3, ey + sy * 3.3, 19.2), (ex + sx * 3.3, ey + sy * 3.3, 33.6), 11, 0.26)
            lu.cyl('d_luna3', (ex + sx * 3.2, ey + sy * 3.2, 34), (ex + sx * 3.2, ey + sy * 3.2, 37.5), 0.5, 0.05, 6)
    for sd in (-1, 1):
        arch_wall(lu, 'd_luna4', ex - 2.6, ex + 2.6, ey + sd * 3.2, 21, 0, 2, 1.3, 8, 0.1, sd)
    lu.cyl('d_luna1', (ex, ey, 34), (ex, ey, 46), 2.7, 2.4, 8)
    lu.cyl('d_luna2', (ex, ey, 40), (ex, ey, 40.5), 3.6, 3.6, 8)
    lu.cyl('d_luna1', (ex, ey, 46), (ex, ey, 53), 1.9, 1.8, 8)
    lu.sphere('d_luna3', (ex, ey, 54.5), 2.3, 12, 8, 1, 1, 1.25)
    lu.cyl('d_luna3', (ex, ey, 56.5), (ex, ey, 61), 0.4, 0.02, 6)
    for k in range(8):
        a = k * math.pi / 4
        bulbs(lu, (ex + 2.75 * math.cos(a), ey + 2.75 * math.sin(a), 34.4), (ex + 1.9 * math.cos(a), ey + 1.9 * math.sin(a), 52.6), 12, 0.24)
    for zz, rr in ((18.9, 5.3), (34.1, 3.4), (40.6, 3.7), (46.1, 2.5), (53.1, 2.0)):
        for k in range(16):
            a = k * math.pi / 8
            lu.box('d_bulb', ex + rr * math.cos(a), ey + rr * math.sin(a), zz, 0.26, 0.26, 0.26)
    # Shoot-the-Chutes: a tower at the north end and an incline into the lagoon
    cx = -56.0
    for sx in (-1, 1):
        for sy in (56, 60):
            lu.boxz('d_wood', cx + sx * 2.2 - 0.2, cx + sx * 2.2 + 0.2, sy - 0.2, sy + 0.2, 0, 17)
    for zz in (5, 10, 15):
        lu.boxz('d_wood', cx - 2.4, cx + 2.4, 55.8, 60.2, zz, zz + 0.3)
    lu.boxz('d_luna1', cx - 2.8, cx + 2.8, 55.4, 60.6, 16.4, 17)
    lu.prism('d_luna2', [(cx - 3.2, 19), (cx + 3.2, 19), (cx, 21.5)], 55.0, 61.0, axes='xzy')
    for sx in (-1, 1):
        for sy in (55.4, 60.6):
            lu.boxz('d_wood', cx + sx * 2.7 - 0.1, cx + sx * 2.7 + 0.1, sy - 0.1, sy + 0.1, 17, 19)
    for s in (-1, 1):
        lu.bar('d_wood', (cx + s * 1.2, 56, 16.4), (cx + s * 1.2, 36, 0.35), 0.4)
    lu.bar('d_wood', (cx, 56, 16.1), (cx, 36, 0.1), 0.25)
    for k in range(1, 7):
        t = k / 7
        yy, zz = 56 - 20 * t, 16.4 - 16 * t
        for s in (-1, 1):
            lu.boxz('d_wood', cx + s * 1.2 - 0.12, cx + s * 1.2 + 0.12, yy - 0.12, yy + 0.12, -0.4, zz)
    # halls around the court
    hall(lu, -86, -70, 25, 58, 12, 'd_luna1', 'd_luna3', 'dome', 'd_luna4', face='x1')
    hall(lu, -2, 13, 25, 58, 11, 'd_luna1', 'd_luna2', 'gable', 'd_luna4')
    for y in range(28, 58, 6):
        minaret(lu, -2.6, y, 11, 7.5, 0.7, 'd_luna1', 'd_luna3')
    for xa, xb in ((-48, -36), (-30, -18)):   # colonnades along the north side
        lu.boxz('d_luna1', xa, xb, 54.5, 60, 0, 6.5)
        arch_wall(lu, 'd_luna4', xa + 0.5, xb - 0.5, 54.5, 0.0, 0, 4, 1.8, 4.6, 0.1, -1)
        lu.boxz('d_luna2', xa - 0.3, xb + 0.3, 54.2, 60.3, 6.5, 7.2)
        minaret(lu, (xa + xb) / 2, 57.2, 7.2, 8.5, 0.9, 'd_luna1', 'd_luna3')
    for (kx, ky) in ((-64, 25), (-8, 25), (-64, 54), (-10, 55)):   # small domed kiosks at the corners of the court
        lu.cyl('d_luna1', (kx, ky, 0), (kx, ky, 3.6), 1.6, 1.6, 8)
        lu.sphere('d_luna2', (kx, ky, 3.6), 1.8, 8, 6, 1, 1, 1.2)
        lu.cyl('d_luna3', (kx, ky, 5.4), (kx, ky, 7.2), 0.25, 0.02, 6)
    lu.done()

    no = B('north_east')   # between Luna Park and the depot: hotels and restaurants
    x = 15.0
    for w, fl, porch in ((10.0, 3, True), (8.0, 2, False), (11.0, 3, True)):
        frame_bldg(no, x, x + w, 10.2, 1, 14, fl, r.choice(('d_frame1', 'd_frame2', 'd_frame3', 'd_frame4')), 'd_shingle', r, porch=porch)
        x += w + 0.4
    # the Culver Depot: a head house on Surf Avenue and a train shed over four tracks
    no.boxz('d_frame4', 47, 85, 10.4, 18.5, 0, 8.0)
    no.prism('d_slate', [(10.1, 8.0), (18.8, 8.0), (14.45, 11.2)], 47, 85, axes='yzx')
    no.boxz('d_frame4', 62, 70, 9.9, 13.5, 8.0, 12.5)
    no.prism('d_slate', [(61.6, 12.5), (70.4, 12.5), (66, 15.5)], 9.6, 13.8, axes='xzy')
    no.cyl('d_white', (66, 9.85, 10.9), (66, 9.95, 10.9), 1.1, None, 12)
    arch_wall(no, 'd_win', 48, 84, 10.4, 0.4, 0, 9, 2.0, 4.8, 0.1, -1)
    no.boxz('d_sign2', 50, 60, 10.0, 10.3, 5.6, 7.2); no.boxz('d_sign2', 72, 82, 10.0, 10.3, 5.6, 7.2)
    for xp in (49, 56, 63, 70, 77):
        no.boxz('d_stone', xp, xp + 3, 18.5, Y1, 0, 1.0)
    for xt in (54, 61, 68, 75):
        no.boxz('d_ash', xt - 2, xt + 2, 18.5, Y1, 0, 0.08)
        for yy in (xt - 0.72, xt + 0.72):
            no.boxz('d_rail', yy - 0.05, yy + 0.05, 18.5, Y1, 0.08, 0.22)
    for yy in range(20, 58, 6):
        for xc in (48.4, 66.0, 83.6):
            no.boxz('d_iron', xc - 0.18, xc + 0.18, yy - 0.18, yy + 0.18, 0, 6.6 if xc != 66.0 else 10.8)
    no.prism('d_slate', [(47.8, 6.4), (66, 10.8), (84.2, 6.4), (84.2, 6.0), (66, 10.4), (47.8, 6.0)], 18.5, 57.5, axes='xzy')
    no.boxz('d_frame4', 64.5, 67.5, 18.5, 57.5, 10.6, 11.6)
    no.done()

    so = B('south_west')   # west of Dreamland: amusements, a carousel, a hotel, bathhouses
    x = -86.0
    for w, fl in ((9, 2), (7, 2), (10, 3), (8, 2), (9, 2), (12, 3)):
        frame_bldg(so, x, x + w, -10.2, -1, 12, fl, r.choice(('d_frame1', 'd_frame2', 'd_frame3', 'd_frame4')), 'd_shingle', r, porch=fl == 3)
        x += w + 0.5
    so.done()
    so = B('pc_southwest')   # the carousel and the hotel: cleared in 1919 for the Wonder Wheel
    cxr, cyr = -58.0, -33.0   # the carousel pavilion
    so.cyl('d_frame3', (cxr, cyr, 0), (cxr, cyr, 4.6), 8.0, 8.0, 16)
    for k in range(16):
        a = k * math.pi / 8
        if k % 2 == 0:
            so.box('d_win', cxr + 8.05 * math.cos(a), cyr + 8.05 * math.sin(a), 1.7, 0.3, 2.4, 3.4, a)
    so.cyl('d_luna2', (cxr, cyr, 4.6), (cxr, cyr, 9.4), 9.0, 0.6, 16)
    so.cyl('d_luna1', (cxr, cyr, 9.4), (cxr, cyr, 11.0), 1.0, 1.0, 8)
    so.cyl('d_luna3', (cxr, cyr, 11.0), (cxr, cyr, 12.5), 1.2, 0.05, 8)
    for k in range(24):
        a = k * math.pi / 12
        so.box('d_bulb', cxr + 9.0 * math.cos(a), cyr + 9.0 * math.sin(a), 4.6, 0.3, 0.3, 0.3)
    so.cyl('pole', (cxr, cyr, 12.5), (cxr, cyr, 15.5), 0.08, 0.06, 6)
    so.boxz('d_red', cxr - 0.04, cxr + 0.04, cyr, cyr + 2.2, 14.2, 15.4)
    frame_bldg(so, -45, -28, -26, -1, 16, 3, 'd_frame3', 'd_shingle', r, porch=True, sign=False)   # a hotel with verandas
    so.done()
    so = B('south_west2')
    for y0 in (-50.0, -55.0):   # bathhouses: rows of little changing rooms
        for k in range(16):
            bx = -84 + k * 3.4
            so.boxz('d_frame3' if k % 2 else 'd_frame2', bx, bx + 3.1, y0, y0 + 3.0, 0, 2.6)
            so.prism('d_shingle', [(y0 - 0.2, 2.6), (y0 + 3.2, 2.6), (y0 + 1.5, 3.4)], bx, bx + 3.1, axes='yzx')
    so.done()

    dl = B('dl_dreamland')   # Dreamland, 1904–1911: white, with touches of green and yellow
    D1, D2, D3 = 'd_dream1', 'd_dream2', 'd_dream3'
    # the entrance on Surf Avenue
    for xa in (10.0, 32.0):
        dl.boxz(D1, xa, xa + 5, -17, -10.5, 0, 17)
        dl.boxz(D2, xa - 0.4, xa + 5.4, -17.4, -10.1, 17, 18)
        minaret(dl, xa + 2.5, -13.75, 18, 11, 1.1, D1, D2, D3)
        bulbs(dl, (xa, -10.3, 1), (xa, -10.3, 17), 13, 0.26); bulbs(dl, (xa + 5, -10.3, 1), (xa + 5, -10.3, 17), 13, 0.26)
    gate = [(15, 0), (15, 14), (32, 14), (32, 0), (29.5, 0), (29.5, 6)]
    for k in range(1, 12):
        a = math.pi * k / 12
        gate.append((23.5 + 6 * math.cos(a), 6 + 6 * math.sin(a)))
    gate += [(17.5, 6), (17.5, 0)]
    dl.prism(D1, gate, -16, -11, axes='xzy')
    dl.boxz(D3, 15, 32, -11.2, -10.8, 14, 16.5)
    bulbs(dl, (15, -10.6, 16.6), (32, -10.6, 16.6), 16, 0.3)
    for xa, xb in ((-26, 8), (39, 86)):   # facades on the avenue
        dl.boxz(D1, xa, xb, -22, -10.5, 0, 8.5)
        dl.boxz('d_roofl', xa, xb, -22, -10.5, 8.5, 8.7)
        dl.boxz(D2, xa - 0.2, xb + 0.2, -11.5, -10.3, 8.5, 9.2)
        arch_wall(dl, 'd_win', xa + 1, xb - 1, -10.5, 0.5, 0, int((xb - xa) / 3.6), 1.8, 4.4, 0.1, 1)
        bulbs(dl, (xa, -10.2, 9.3), (xb, -10.2, 9.3), int((xb - xa) / 1.3), 0.24)
        n = int((xb - xa) / 10)
        for i in range(n + 1):
            minaret(dl, xa + 1.5 + i * (xb - xa - 3) / n, -12, 9.2, 6.5 + (2.5 if i % 2 else 0), 0.7, D1, D2 if i % 2 else D3, D3)
    # the lagoon, and the Beacon Tower at its northern end (about 375 ft)
    dl.boxz('d_water', 0, 50, -50, -28, -0.6, 0.03)
    for (xa, xb, ya, yb) in ((-0.6, 50.6, -50.6, -50), (-0.6, 50.6, -28, -27.4), (-0.6, 0, -50, -28), (50, 50.6, -50, -28)):
        dl.boxz(D1, xa, xb, ya, yb, 0, 0.6)
    bx, by = 25.0, -24.0
    dl.boxz(D1, bx - 7.6, bx + 7.6, by - 4.0, by + 4.0, 0, 14)
    dl.boxz(D1, bx - 4.0, bx + 4.0, by - 7.6, by + 4.0, 0, 14)
    arch_wall(dl, 'd_win', bx - 7, bx + 7, by - 4.0, 1, 0, 3, 2.4, 8, 0.1, -1)
    dl.boxz(D2, bx - 8.2, bx + 8.2, by - 8.2, by + 4.6, 14, 15)
    dl.boxz(D1, bx - 5.2, bx + 5.2, by - 5.2, by + 3.0, 15, 52)
    for sx in (-1, 1):
        for sy in (by - 5.2, by + 3.0):
            bulbs(dl, (bx + sx * 5.35, sy + (0.15 if sy > by else -0.15), 15.5), (bx + sx * 5.35, sy + (0.15 if sy > by else -0.15), 51.5), 28, 0.28)
    for sd, yy in ((-1, by - 5.2), (1, by + 3.0)):
        for zz in range(18, 50, 5):
            arch_wall(dl, 'd_win', bx - 4, bx + 4, yy, zz, 0, 3, 0.9, 3.0, 0.1, sd)
    dl.boxz(D2, bx - 6.0, bx + 6.0, by - 6.0, by + 3.8, 52, 53.2)
    dl.boxz(D1, bx - 3.9, bx + 3.9, by - 5.0, by + 2.0, 53.2, 70)
    for sx in (-1, 1):
        for sy in (by - 5.0, by + 2.0):
            dl.cyl(D3, (bx + sx * 3.9, sy, 70), (bx + sx * 3.9, sy, 74), 0.55, 0.05, 6)
            bulbs(dl, (bx + sx * 4.0, sy, 53.6), (bx + sx * 4.0, sy, 69.6), 12, 0.26)
    oc = by - 1.5
    dl.cyl(D2, (bx, oc, 70), (bx, oc, 70.6), 4.6, 4.6, 8)
    dl.cyl(D1, (bx, oc, 70.6), (bx, oc, 86), 3.4, 3.0, 8)
    for k in range(8):
        a = k * math.pi / 4
        bulbs(dl, (bx + 3.45 * math.cos(a), oc + 3.45 * math.sin(a), 71), (bx + 3.05 * math.cos(a), oc + 3.05 * math.sin(a), 85.6), 10, 0.24)
    dl.cyl(D2, (bx, oc, 86), (bx, oc, 86.6), 4.0, 4.0, 8)
    dl.sphere(D1, (bx, oc, 89), 2.8, 12, 8, 1, 1, 1.3)
    dl.cyl(D1, (bx, oc, 91.5), (bx, oc, 96), 1.0, 0.8, 8)
    dl.cyl(D3, (bx, oc, 96), (bx, oc, 114), 0.7, 0.03, 8)
    for zz, rr in ((14.9, 8.3), (53.1, 6.1), (70.5, 4.7), (86.5, 4.1)):
        for k in range(20):
            a = k * math.pi / 10
            dl.box('d_bulb', bx + rr * math.cos(a), oc + rr * math.sin(a), zz, 0.26, 0.26, 0.26)
    # a second Shoot-the-Chutes at the south end of the lagoon
    cx = 25.0
    for sx in (-1, 1):
        for sy in (-56, -60):
            dl.boxz('d_wood', cx + sx * 2.2 - 0.2, cx + sx * 2.2 + 0.2, sy - 0.2, sy + 0.2, 0, 16)
    for zz in (5, 10):
        dl.boxz('d_wood', cx - 2.4, cx + 2.4, -60.2, -55.8, zz, zz + 0.3)
    dl.boxz(D1, cx - 2.8, cx + 2.8, -60.6, -55.4, 15.4, 16)
    dl.prism(D2, [(cx - 3.2, 18), (cx + 3.2, 18), (cx, 20.5)], -61, -55, axes='xzy')
    for sx in (-1, 1):
        for sy in (-55.4, -60.6):
            dl.boxz('d_wood', cx + sx * 2.7 - 0.1, cx + sx * 2.7 + 0.1, sy - 0.1, sy + 0.1, 16, 18)
    for s in (-1, 1):
        dl.bar('d_wood', (cx + s * 1.2, -56, 15.4), (cx + s * 1.2, -38, 0.35), 0.4)
    dl.bar('d_wood', (cx, -56, 15.1), (cx, -38, 0.1), 0.25)
    for k in range(1, 6):
        t = k / 6
        yy, zz = -56 + 18 * t, 15.4 - 15 * t
        for s in (-1, 1):
            dl.boxz('d_wood', cx + s * 1.2 - 0.12, cx + s * 1.2 + 0.12, yy - 0.12, yy + 0.12, -0.4, zz)
    # halls: a Venetian palace on the west, domed halls on the east, colonnades around the lagoon
    dl.boxz(D1, -26, -3, -50, -26, 0, 5.5)
    arch_wall(dl, 'd_win', -25, -4, -26, 0.3, 0, 7, 1.9, 4.6, 0.1, 1)
    arch_wall(dl, 'd_win', -25, -4, -50, 0.3, 0, 7, 1.9, 4.6, 0.1, -1)
    arch_wall_x(dl, 'd_win', -49, -27, -3, 0.3, 7, 1.9, 4.6, 0.1, 1)
    arch_wall_x(dl, 'd_win', -49, -27, -26, 0.3, 7, 1.9, 4.6, 0.1, -1)
    for i in range(7):
        dl.boxz('d_win', -3.0, -2.94, -48.5 + i * 3.1, -47.6 + i * 3.1, 7.0, 9.6)
    dl.boxz(D3, -26, -3, -50, -26, 5.5, 11.5)
    for i in range(10):
        dl.boxz('d_win', -24.5 + i * 2.2, -23.6 + i * 2.2, -25.95, -25.9, 7.0, 9.6)
    dl.boxz(D1, -26.4, -2.6, -50.4, -25.6, 11.5, 12.3)
    for i in range(12):
        dl.cyl(D1, (-25.5 + i * 2.0, -26, 12.3), (-25.5 + i * 2.0, -26, 13.4), 0.35, 0.05, 4)
        dl.cyl(D1, (-25.5 + i * 2.0, -50, 12.3), (-25.5 + i * 2.0, -50, 13.4), 0.35, 0.05, 4)
    for i in range(12):
        dl.cyl(D1, (-3, -49.5 + i * 2.0, 12.3), (-3, -49.5 + i * 2.0, 13.4), 0.35, 0.05, 4)
    bulbs(dl, (-26, -25.6, 12.4), (-3, -25.6, 12.4), 18, 0.24)
    hall(dl, 54, 86, -40, -24, 10, D1, D2, 'dome', D3, face='x0')
    hall(dl, 54, 86, -56, -43, 8, D1, D2, 'gable', D3)
    for xa, xb, ya, yb in ((2, 22, -55, -51.5), (30, 50, -55, -51.5)):
        dl.boxz(D1, xa, xb, ya, yb, 0, 5)
        arch_wall(dl, 'd_win', xa + 0.5, xb - 0.5, yb, 0.0, 0, 5, 1.6, 3.8, 0.1, 1)
        dl.boxz(D2, xa - 0.2, xb + 0.2, ya - 0.2, yb + 0.2, 5, 5.6)
        minaret(dl, xa + 1, (ya + yb) / 2, 5.6, 7, 0.7, D1, D2, D3); minaret(dl, xb - 1, (ya + yb) / 2, 5.6, 7, 0.7, D1, D2, D3)
    for x in range(2, 50, 6):
        for y in (-27.7, -50.3):
            dl.cyl('d_iron', (x, y, 0.6), (x, y, 4.0), 0.06, 0.05, 6)
            dl.box('d_bulb', x, y, 4.15, 0.4, 0.4, 0.4)
    # the pier, with its ballroom out over the water
    dl.boxz('d_plank', 58, 68, -82, -58, 2.0, 2.4)
    for yy in range(-80, -57, 4):
        for xx in (58.5, 63, 67.5):
            dl.cyl('d_pile', (xx, yy, -0.8), (xx, yy, 2.0), 0.3, None, 6)
    dl.boxz('d_plank', 52, 74, -93, -82, 2.0, 2.4)
    for yy in (-92.5, -87.5, -82.5):
        for xx in (52.5, 58, 63, 68, 73.5):
            dl.cyl('d_pile', (xx, yy, -0.8), (xx, yy, 2.0), 0.3, None, 6)
    dl.boxz(D1, 53, 73, -92, -83, 2.4, 8.5)
    arch_wall(dl, 'd_win', 53.5, 72.5, -83, 3.0, 0, 6, 1.8, 3.8, 0.1, 1)
    dl.prism(D2, [(52.6, 8.5), (73.4, 8.5), (69, 11.0), (57, 11.0)], -92.4, -82.6, axes='xzy')
    bulbs(dl, (53, -82.7, 8.7), (73, -82.7, 8.7), 16, 0.26)
    dl.done()

    # ---- the 1920s: the Wonder Wheel (1920) and the Cyclone (1927) ----
    ww = B('ww_frame')   # the Wonder Wheel's towers and boarding platform; the wheel itself (wwrim) turns in the app
    WX, WY, HZ = WW_POS
    ww.boxz('d_plank', WX - 8, WX + 8, WY - 7, WY + 7, 0, 0.9)
    ww.boxz('d_frame3', WX + 5, WX + 8, WY - 7, WY - 4, 0.9, 3.4)
    ww.prism('d_red', [(WY - 7.3, 3.4), (WY - 3.7, 3.4), (WY - 5.5, 4.6)], WX + 4.7, WX + 8.3, axes='yzx')
    for sy in (-3.3, 3.3):
        for sx in (-1, 1):
            ww.bar('d_white', (WX + sx * 10.5, WY + sy, 0.9), (WX, WY + sy * 0.85, HZ), 0.55)
            for k in range(1, 5):
                t0 = k / 5.0
                ww.bar('d_white', (WX + sx * 10.5 * (1 - t0), WY + sy * (1 - 0.15 * t0), 0.9 + (HZ - 0.9) * t0), (WX - sx * 10.5 * (1 - t0) * 0.0, WY + sy * (1 - 0.15 * t0), 0.9 + (HZ - 0.9) * t0 * 0.6), 0.16)
        ww.bar('d_white', (WX - 10.5, WY + sy, 0.9), (WX + 10.5, WY + sy, 0.9), 0.35)
        ww.bar('d_white', (WX - 6.3, WY + sy * 0.94, 0.9 + (HZ - 0.9) * 0.4), (WX + 6.3, WY + sy * 0.94, 0.9 + (HZ - 0.9) * 0.4), 0.25)
    ww.cyl('d_iron', (WX, WY - 3.5, HZ), (WX, WY + 3.5, HZ), 0.55, None, 10)
    ww.done()

    cy = B('cy_cyclone')   # the Cyclone, 1927: a wooden track on a white steel frame
    track = cyclone_track()
    n = len(track)
    for i in range(n):
        x, y, z, hx, hy = track[i]
        x2, y2, z2, _, _ = track[(i + 1) % n]
        px, py = -hy * 0.8, hx * 0.8   # half the track's width, sideways
        for s2 in (-1, 1):
            cy.bar('d_track', (x + s2 * px, y + s2 * py, z), (x2 + s2 * px, y2 + s2 * py, z2), 0.32)
        cy.bar('d_track', (x, y, z - 0.12), (x2, y2, z2 - 0.12), 0.9)
        if i % 2 == 0:   # a bent: two posts, a cap and a cross-brace
            for s2 in (-1, 1):
                cy.bar('d_white', (x + s2 * px * 1.25, y + s2 * py * 1.25, 0), (x + s2 * px * 1.25, y + s2 * py * 1.25, z - 0.25), 0.22)
            cy.bar('d_white', (x - px * 1.3, y - py * 1.3, z - 0.3), (x + px * 1.3, y + py * 1.3, z - 0.3), 0.2)
            if z > 4:
                cy.bar('d_white', (x - px * 1.25, y - py * 1.25, 0.3), (x + px * 1.25, y + py * 1.25, z - 0.5), 0.12)
            if i % 6 == 0 and z > 7:
                for zz in range(3, int(z) - 1, 4):
                    cy.bar('d_white', (x - px * 1.25, y - py * 1.25, zz), (x + px * 1.25, y + py * 1.25, zz), 0.12)
    # the station and its sign on Surf Avenue side
    xa, xb, yc, R = CY_TRACK
    cy.boxz('d_frame4', xa - 1, xa + 10, yc + R - 3.4, yc + R + 3.4, 0, 1.6)
    cy.boxz('d_white', xa - 1.2, xa + 10.2, yc + R - 3.6, yc + R + 3.6, 5.6, 6.0)
    for xx in (xa - 1, xa + 4.5, xa + 10):
        for yy in (yc + R - 3.4, yc + R + 3.4):
            cy.cyl('d_white', (xx, yy, 1.6), (xx, yy, 5.6), 0.15, None, 6)
    cy.boxz('d_cyred', xa + 0.5, xa + 8.5, yc + R + 3.5, yc + R + 3.8, 6.0, 8.2)
    cy.boxz('d_white', xa + 1.0, xa + 8.0, yc + R + 3.82, yc + R + 3.86, 6.5, 7.7)
    cy.done()

    ru = B('ruin_dreamland')   # after the fire of May 27, 1911
    for k in range(70):
        x = r.uniform(-25, 85); y = r.uniform(-56, -11)
        h = r.uniform(0.8, 5.5)
        ru.box('d_char', x, y, h / 2, 0.35, 0.35, h, r.uniform(0, 3), r.uniform(-0.25, 0.25))
    for k in range(26):
        x = r.uniform(-24, 84); y = r.uniform(-55, -12)
        ru.box('d_ash', x, y, 0.25, r.uniform(2, 6), r.uniform(2, 5), 0.5, r.uniform(0, 3))
    ru.boxz('d_char', bx - 7.6, bx + 7.6, by - 4, by + 4, 0, 3.2)
    ru.boxz('d_char', bx - 4, bx + 4, by - 7.6, by + 4, 0, 4.5)
    for yy in range(-80, -57, 4):
        for xx in (58.5, 63, 67.5):
            ru.cyl('d_char', (xx, yy, -0.8), (xx, yy, r.uniform(0.6, 1.8)), 0.3, None, 6)
    for x in range(-26, 86, 3):   # a board fence along Surf Avenue
        ru.boxz('d_wood', x, x + 2.8, -10.8, -10.6, 0, 2.2)
    ru.done()

    be = B('beach')
    umb = ('d_umb1', 'd_umb2', 'd_umb3', 'd_umb4')
    for k in range(34):
        x = r.uniform(X0 + 2, X1 - 2); y = r.uniform(-70, -60)
        if 55 < x < 71:
            continue
        be.cyl('d_wood', (x, y, 0), (x, y, 2.4), 0.04, None, 4)
        be.cyl(umb[k % 4], (x, y, 2.0), (x, y, 2.6), 1.3, 0.05, 8)
    for x in (-60.0, -10.0, 40.0):   # lifeguard chairs
        for s in (-1, 1):
            be.bar('d_wood', (x + s * 0.6, -63, 0), (x + s * 0.4, -63.4, 2.6), 0.1)
        be.boxz('d_white', x - 0.6, x + 0.6, -63.9, -63.1, 2.6, 2.8)
    be.boxz('d_plank', X0, X1, -58.6, -56.6, 0, 0.35)   # a plank walk along the top of the beach
    be.done()


# ------------------------------------------------------------------ harbour vessels: cargo steamers, tugs, car floats, container ships
DIO3 = {'d_wool': '#e9e0cb', 'd_wool2': '#d9cdb2', 'd_singer': '#a65640', 'd_marble': '#f2efe7', 'd_alu': '#cdd1d5', 'd_alu2': '#9da3a9',
        'd_owtc': '#a7bccb', 'd_owtc2': '#d9e2e8', 'd_gold': '#d4a84a', 'd_ctr1': '#b8432f', 'd_ctr2': '#2f5f8f', 'd_ctr3': '#d9a441', 'd_ctr4': '#3f7a4f',
        'd_ctr5': '#8a8f94', 'd_ctr6': '#e9e5dc', 'd_redb': '#8f2f24'}
for k, v in DIO3.items():
    PALETTE[k] = _lin(v)


def ship_hull(b, L, W, z0, z1, m, bow=0.16, stern=0.06):
    hw = W / 2
    poly = [(-L / 2, -hw * 0.75), (-L / 2 + L * stern, -hw), (L / 2 - L * bow, -hw), (L / 2 - L * bow * 0.35, -hw * 0.55), (L / 2, 0),
            (L / 2 - L * bow * 0.35, hw * 0.55), (L / 2 - L * bow, hw), (-L / 2 + L * stern, hw), (-L / 2, hw * 0.75)]
    b.prism(m, poly, z0, z1, axes='xyz')
    return poly


@model('freighter')
def m_freighter():   # a cargo steamer, about 125 m: black hull, white house amidships, one funnel, masts and derricks
    b, L, W = B('freighter'), 125.0, 17.0
    poly = ship_hull(b, L, W, -1.0, 1.0, 'd_redb')
    b.prism('d_hullb', poly, 1.0, 9.0, axes='xyz')
    b.prism('d_wharf', [(x * 0.97, y * 0.92) for x, y in poly], 9.0, 9.15, axes='xyz')
    b.boxz('d_hullb', 44, 62.5, -5.5, 5.5, 9.0, 11.8)        # forecastle
    b.boxz('d_hullb', -62.5, -50, -7.5, 7.5, 9.0, 11.8)      # poop
    b.boxz('cabin', -60, -52, -5, 5, 11.8, 14.2)
    b.boxz('cabin', -9, 13, -6.8, 6.8, 9.0, 13.2)            # the house amidships
    b.boxz('cabin', -6, 10, -5.5, 5.5, 13.2, 16.4)
    b.boxz('cabin', 5, 9.5, -7.6, 7.6, 16.4, 18.6)           # the bridge
    for s in (-1, 1):
        b.boxz('win', 5.2, 9.3, s * 7.62 - 0.05, s * 7.62 + 0.05, 17.3, 18.2)
        for i in range(6):
            b.boxz('win', -7 + i * 3.4, -6.2 + i * 3.4, s * 6.82 - 0.05, s * 6.82 + 0.05, 10.8, 11.8)
    b.boxz('win', 9.45, 9.55, -7.0, 7.0, 17.3, 18.2)
    b.cyl('stack', (-1.5, 0, 16.4), (-2.2, 0, 25.5), 1.9, 1.75, 12)
    b.cyl('tint', (-2.0, 0, 22.6), (-2.1, 0, 24.2), 1.82, 1.8, 12)
    for x in (-40, -27, 24, 35):   # hatches
        b.boxz('roofd', x - 4, x + 4, -4.6, 4.6, 9.0, 10.3)
    for x in (-33.5, 29.5):        # masts with derrick booms
        b.cyl('pole', (x, 0, 9.0), (x, 0, 31), 0.45, 0.25, 6)
        b.boxz('pole', x - 0.8, x + 0.8, -3.4, 3.4, 18, 18.6)
        for s in (-1, 1):
            b.bar('pole', (x, s * 1.5, 10), (x + (6 if x > 0 else -6), s * 2.0, 17), 0.35)
        b.bar('cable', (x, 0, 30), (62 if x > 0 else -2, 0, 12 if x > 0 else 25), 0.08)
    b.done()


@model('tug')
def m_tug():   # a harbour tug, about 28 m
    b, L, W = B('tug'), 28.0, 8.0
    poly = ship_hull(b, L, W, -0.6, 0.6, 'd_redb', bow=0.3, stern=0.2)
    b.prism('d_hullb', poly, 0.6, 3.2, axes='xyz')
    b.prism('trunk', [(x * 1.03, y * 1.08) for x, y in poly], 2.6, 3.0, axes='xyz')   # the rope fender all round
    b.boxz('cabin', -6, 5, -2.6, 2.6, 3.2, 6.0)
    b.boxz('cabin', 1, 5, -2.2, 2.2, 6.0, 8.0)
    for s in (-1, 1):
        b.boxz('win', 1.2, 4.8, s * 2.22 - 0.04, s * 2.22 + 0.04, 6.8, 7.6)
    b.boxz('win', 4.95, 5.05, -2.0, 2.0, 6.8, 7.6)
    b.cyl('stack', (-2.5, 0, 6.0), (-2.9, 0, 10.5), 0.95, 0.9, 10)
    b.cyl('tint', (-2.8, 0, 9.0), (-2.85, 0, 9.9), 0.93, 0.92, 10)
    b.done()


@model('carfloat')
def m_carfloat():   # a railroad car float: a barge with three tracks of freight cars, about 95 m
    b, L, W = B('carfloat'), 95.0, 14.0
    b.boxz('roofd', -L / 2, L / 2, -W / 2, W / 2, -0.8, 1.6)
    b.boxz('d_wharf', -L / 2 + 0.5, L / 2 - 0.5, -W / 2 + 0.3, W / 2 - 0.3, 1.6, 1.75)
    cols = ('d_redb', 'd_wagon', 'd_brick3', 'd_shed', 'd_ctr5', 'd_wood')
    k = 0
    for y in (-4.4, 0.0, 4.4):
        x = -L / 2 + 3
        while x < L / 2 - 14:
            b.boxz(cols[k % len(cols)], x, x + 12.4, y - 1.45, y + 1.45, 2.4, 6.2)
            b.boxz('roofd', x, x + 12.4, y - 1.5, y + 1.5, 6.2, 6.45)
            x += 13.2; k += 1
    b.done()


@model('boxship')
def m_boxship():   # a container ship, about 210 m, deckhouse aft and boxes stacked forward
    b, L, W = B('boxship'), 210.0, 30.0
    poly = ship_hull(b, L, W, -1.0, 1.5, 'd_redb', bow=0.14, stern=0.04)
    b.prism('d_hullb', poly, 1.5, 14.0, axes='xyz')
    b.boxz('cabin', -96, -80, -13, 13, 14.0, 34.0)
    b.boxz('cabin', -94, -84, -15.5, 15.5, 30.5, 33.5)
    for s in (-1, 1):
        b.boxz('win', -94, -84, s * 15.52 - 0.05, s * 15.52 + 0.05, 31.4, 32.8)
        for z in (18, 22, 26):
            b.boxz('win', -95, -81, s * 13.02 - 0.05, s * 13.02 + 0.05, z, z + 1.2)
    b.boxz('win', -79.95, -79.85, -12, 12, 31.4, 32.8)
    b.boxz('stack', -99, -95, -3, 3, 26, 38)
    b.boxz('tint', -99.1, -94.9, -3.1, 3.1, 34, 36)
    cols = ('d_ctr1', 'd_ctr2', 'd_ctr3', 'd_ctr4', 'd_ctr5', 'd_ctr6', 'd_ctr1', 'd_ctr2')
    import random
    r = random.Random(1956)
    x = -76.0
    while x < 78:
        hh = r.choice((3, 4, 4, 5))
        for row in range(10):
            y = -12.6 + row * 2.8
            for lev in range(hh - (1 if abs(y) > 11 else 0)):
                b.boxz(r.choice(cols), x, x + 12.0, y - 1.25, y + 1.25, 14.0 + lev * 2.6, 14.0 + lev * 2.6 + 2.45)
        x += 12.6
    b.done()


# ------------------------------------------------------------------ more record-holding skyscrapers, as close-up landmark models
def piers(b, w, d, z0, z1, m, step=2.4, t=0.45, proud=0.35, dark='win', gap=0.9):
    """Vertical piers standing proud of each face, with dark window strips between: the Gothic and Beaux-Arts look."""
    for sgn in (-1, 1):
        n = max(2, int(w / step))
        for i in range(n + 1):
            x = -w / 2 + i * w / n
            b.boxz(m, x - t / 2, x + t / 2, sgn * d / 2 - (proud if sgn < 0 else 0), sgn * d / 2 + (proud if sgn > 0 else 0), z0, z1)
            if i < n:
                xc = x + w / n / 2
                b.boxz(dark, xc - (w / n - t) * gap / 2, xc + (w / n - t) * gap / 2, sgn * d / 2 - 0.04, sgn * d / 2 + 0.04, z0 + 0.5, z1 - 0.5)
        n = max(2, int(d / step))
        for i in range(n + 1):
            y = -d / 2 + i * d / n
            b.boxz(m, sgn * w / 2 - (proud if sgn < 0 else 0), sgn * w / 2 + (proud if sgn > 0 else 0), y - t / 2, y + t / 2, z0, z1)
            if i < n:
                yc = y + d / n / 2
                b.boxz(dark, sgn * w / 2 - 0.04, sgn * w / 2 + 0.04, yc - (d / n - t) * gap / 2, yc + (d / n - t) * gap / 2, z0 + 0.5, z1 - 0.5)


def floor_bands(b, w, d, zs, m, proud=0.25, h=0.5):
    for z in zs:
        b.boxz(m, -w / 2 - proud, w / 2 + proud, -d / 2 - proud, d / 2 + proud, z, z + h)


def pinnacle(b, x, y, z0, h, r, m, cap=None):
    b.boxz(m, x - r, x + r, y - r, y + r, z0, z0 + h * 0.55)
    b.cyl(cap or m, (x, y, z0 + h * 0.55), (x, y, z0 + h), r * 1.1, 0.03, 4, )


@model('lm_woolworth')
def m_woolworth():   # Cass Gilbert's "Cathedral of Commerce", 1913: cream terracotta, Gothic piers, copper crown, 241 m
    b = B('building')
    W, D, HB = 58.0, 52.0, 108.0
    b.boxz('d_wool', -W / 2, W / 2, -D / 2, D / 2, 0, HB)
    piers(b, W, D, 6, HB - 2, 'd_wool', step=2.9, t=0.9, proud=0.4, gap=0.5)
    b.boxz('d_wool2', -W / 2 - 0.6, W / 2 + 0.6, -D / 2 - 0.6, D / 2 + 0.6, 0, 6)        # the arcaded base
    floor_bands(b, W, D, (HB - 2,), 'd_wool2', 0.7, 2.0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            pinnacle(b, sx * (W / 2 - 1.2), sy * (D / 2 - 1.2), HB, 9, 1.0, 'd_wool', 'copper')
    for sx in (-1, 1):   # small hip roofs on the base's wings
        b.prism('copper', [(-D / 2, HB), (D / 2, HB), (D / 2 - 6, HB + 5), (-D / 2 + 6, HB + 5)], sx * W / 2 - (12 if sx > 0 else 0), sx * W / 2 + (12 if sx < 0 else 0), axes='yzx')
    T = 27.0
    b.boxz('d_wool', -T / 2, T / 2, -T / 2, T / 2, HB, 175)
    piers(b, T, T, HB, 173, 'd_wool', step=2.7, t=0.9, proud=0.45, gap=0.5)
    floor_bands(b, T, T, (140.0, 172.0), 'd_wool2', 0.5, 1.2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            pinnacle(b, sx * (T / 2 - 0.9), sy * (T / 2 - 0.9), 175, 12, 1.1, 'd_wool', 'copper')
    T2 = 22.0
    b.boxz('d_wool', -T2 / 2, T2 / 2, -T2 / 2, T2 / 2, 175, 200)
    piers(b, T2, T2, 175, 199, 'd_wool', step=2.2, t=0.8, proud=0.4, gap=0.5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            pinnacle(b, sx * (T2 / 2 - 0.8), sy * (T2 / 2 - 0.8), 200, 14, 1.0, 'd_wool', 'copper')
    # the steep copper pyramid with its dormers, lantern and spire
    b.lathe('copper', [(T2 / 2 * 1.414, 200), (7.0 * 1.414, 220), (3.2 * 1.414, 228)], 4, phase=math.pi / 4)
    for k in range(4):
        a = k * math.pi / 2
        for zz, rr in ((204, 9.6), (212, 7.6), (219, 5.6)):
            cx, cy = math.cos(a) * rr, math.sin(a) * rr
            b.box('d_wool', cx, cy, zz + 1.2, 1.4 if k % 2 == 0 else 2.4, 2.4 if k % 2 == 0 else 1.4, 2.6)
            b.box('d_gold', cx * 1.06, cy * 1.06, zz + 1.6, 0.25 if k % 2 == 0 else 1.2, 1.2 if k % 2 == 0 else 0.25, 1.2)
    b.boxz('d_wool', -3.2, 3.2, -3.2, 3.2, 228, 233)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.cyl('d_gold', (sx * 3.2, sy * 3.2, 233), (sx * 3.2, sy * 3.2, 236), 0.4, 0.02, 4)
    b.cyl('d_gold', (0, 0, 233), (0, 0, 241), 1.6, 0.05, 8)
    b.done()


@model('lm_singer')
def m_singer():   # Ernest Flagg's Singer Building, 1908: brick and limestone tower with a bulbous mansard dome, 187 m
    b = B('building')
    b.boxz('stone', -30, 30, -20, 20, 0, 9)
    b.boxz('d_singer', -30, 30, -20, 20, 9, 40)
    floor_bands(b, 60, 40, (9.0, 25.0), 'stone', 0.3, 0.8)
    b.prism('d_slate', [(-20.5, 40), (20.5, 40), (17, 45), (-17, 45)], -30.5, 30.5, axes='yzx')
    facade_windows(b, [(-30, -20), (30, -20), (30, 20), (-30, 20)], 10, 39, 3.6, 3.4, m='win', wfrac=0.55, hfrac=0.6)
    T = 20.0
    b.boxz('d_singer', -T / 2 + 8, T / 2 + 8, -T / 2, T / 2, 45, 165)
    for sx in (-1, 1):   # limestone quoins up the corners
        for sy in (-1, 1):
            b.boxz('stone', 8 + sx * (T / 2 - 0.7) - 0.85, 8 + sx * (T / 2 - 0.7) + 0.85, sy * (T / 2 - 0.7) - 0.85, sy * (T / 2 - 0.7) + 0.85, 45, 165)
    for face in range(4):   # the tall recessed window bays, with big arched lights at the top
        a = face * math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        for j in (-1, 0, 1):
            u = j * 4.6
            cx, cy = 8 + ca * (T / 2 + 0.03) - sa * u, ca * u + sa * (T / 2 + 0.03)
            b.box('win', cx, cy, 104, 0.12 if ca else 2.4, 2.4 if ca else 0.12, 108)
            b.box('win', cx, cy, 158.5, 0.14 if ca else 3.2, 3.2 if ca else 0.14, 9)
    b.boxz('stone', 8 - T / 2 - 0.6, 8 + T / 2 + 0.6, -T / 2 - 0.6, T / 2 + 0.6, 164, 165.5)
    # the dome: four curved mansard faces, round windows, a lantern and a flagpole
    b.lathe('d_slate', [(T / 2 * 1.414, 165.5), (T / 2 * 1.3 * 1.414 / 1.2, 170), (T / 2 * 1.05 * 1.414 / 1.2, 175), (4.2 * 1.414, 179), (2.8 * 1.414, 180.5)], 4, cx=8, phase=math.pi / 4)
    for face in range(4):
        a = face * math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        for zz, rr in ((169.5, 11.0), (175.5, 8.4)):
            b.cyl('stone', (8 + ca * (rr - 0.3), sa * (rr - 0.3), zz), (8 + ca * (rr + 0.25), sa * (rr + 0.25), zz), 1.1, None, 10)
            b.cyl('win', (8 + ca * (rr + 0.2), sa * (rr + 0.2), zz), (8 + ca * (rr + 0.3), sa * (rr + 0.3), zz), 0.7, None, 10)
    b.boxz('stone', 8 - 2.6, 8 + 2.6, -2.6, 2.6, 180.5, 184.5)
    b.lathe('copper', [(2.9 * 1.414, 184.5), (0.5, 187)], 4, cx=8, phase=math.pi / 4)
    b.cyl('pole', (8, 0, 187), (8, 0, 197), 0.2, 0.1, 6)
    b.done()


@model('lm_metlife')
def m_metlife():   # the Metropolitan Life Tower, 1909: a marble campanile after St Mark's, with four giant clocks, 213 m
    b = B('building')
    W, D = 25.0, 23.0
    b.boxz('d_marble', -W / 2, W / 2, -D / 2, D / 2, 0, 168)
    piers(b, W, D, 4, 150, 'd_marble', step=3.1, t=0.9, proud=0.35, gap=0.55)
    floor_bands(b, W, D, (4.0, 62.0, 98.0, 114.0, 148.0, 166.0), 'd_marble', 0.45, 1.0)
    for face in range(4):   # the clock faces, 26.5 ft across
        a = face * math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        px, py = ca * ((W / 2) if abs(ca) > 0.5 else 0), sa * ((D / 2) if abs(sa) > 0.5 else 0)
        b.cyl('d_white', (px - ca * 0.1, py - sa * 0.1, 106), (px + ca * 0.3, py + sa * 0.3, 106), 4.1, None, 20)
        b.bar('d_iron', (px + ca * 0.35, py + sa * 0.35, 106), (px + ca * 0.35, py + sa * 0.35, 109.2), 0.35)
        b.bar('d_iron', (px + ca * 0.35, py + sa * 0.35, 106), (px + ca * 0.35 - sa * 2.2, py + sa * 0.35 + ca * 2.2, 106), 0.35)
        for k in range(12):
            t = k * math.pi / 6
            ox, oz = math.cos(t) * 3.6, math.sin(t) * 3.6
            b.box('d_iron', px + ca * 0.32 - sa * ox, py + sa * 0.32 + ca * ox, 106 + oz, 0.3, 0.3, 0.3)
    # the loggia below the cornice
    for face in range(4):
        a = face * math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        L2 = (D if abs(ca) > 0.5 else W)
        for j in range(5):
            u = -L2 / 2 + (j + 0.5) * L2 / 5
            if abs(ca) > 0.5:
                px, py = ca * (W / 2 + 0.05), u
            else:
                px, py = u, sa * (D / 2 + 0.05)
            b.box('win', px, py, 157, 0.15 if abs(ca) > 0.5 else 2.6, 2.6 if abs(ca) > 0.5 else 0.15, 8)
    b.boxz('d_marble', -W / 2 - 1.0, W / 2 + 1.0, -D / 2 - 1.0, D / 2 + 1.0, 166, 168.5)
    b.prism('d_slate', [(-W / 2, -D / 2), (W / 2, -D / 2), (W / 2, D / 2), (-W / 2, D / 2)], 168.5, 170, axes='xyz')
    b.lathe('d_slate', [((W / 2) * 1.414, 170), (4.0 * 1.414, 195)], 4, phase=math.pi / 4, sx=1.0, sy=D / W)
    b.boxz('d_gold', -3.5, 3.5, -3.5, 3.5, 195, 202)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.cyl('d_gold', (sx * 3.5, sy * 3.5, 195), (sx * 3.5, sy * 3.5, 202), 0.45, 0.45, 6)
    b.sphere('d_gold', (0, 0, 204), 3.0, 12, 8, 1, 1, 0.9)
    b.cyl('d_gold', (0, 0, 206), (0, 0, 213), 0.5, 0.05, 6)
    b.done()


@model('lm_wtc')
def m_wtc():   # the Twin Towers, 1970–1973: 110 floors each, narrow aluminium-clad columns; the North Tower's antenna from 1978
    b = B('building')
    S = 63.4
    for (cx, cy, H) in ((-44.0, 63.0, 417.0), (44.0, -63.0, 415.0)):   # North Tower (with the antenna) and South Tower
        b.boxz('d_alu2', cx - S / 2, cx + S / 2, cy - S / 2, cy + S / 2, 0, H)
        n = 59
        for sgn in (-1, 1):
            for i in range(n):
                t = -S / 2 + (i + 0.5) * S / n
                b.boxz('d_alu', cx + t - 0.28, cx + t + 0.28, cy + sgn * S / 2 - 0.25, cy + sgn * S / 2 + 0.25, 18, H)
                b.boxz('d_alu', cx + sgn * S / 2 - 0.25, cx + sgn * S / 2 + 0.25, cy + t - 0.28, cy + t + 0.28, 18, H)
        for i in range(19):   # the "trident" columns at the base merge three into one
            t = -S / 2 + (i + 0.5) * S / 19
            for sgn in (-1, 1):
                b.boxz('d_alu', cx + t - 0.9, cx + t + 0.9, cy + sgn * S / 2 - 0.3, cy + sgn * S / 2 + 0.3, 0, 18)
                b.boxz('d_alu', cx + sgn * S / 2 - 0.3, cx + sgn * S / 2 + 0.3, cy + t - 0.9, cy + t + 0.9, 0, 18)
        for z in (27.0, 155.0, 283.0, 404.0):   # mechanical floors: bands of louvres
            b.boxz('d_alu2', cx - S / 2 - 0.3, cx + S / 2 + 0.3, cy - S / 2 - 0.3, cy + S / 2 + 0.3, z, z + 6.5)
        b.boxz('d_alu', cx - S / 2, cx + S / 2, cy - S / 2, cy + S / 2, H, H + 0.6)
    b.done()
    a = B('antenna')
    a.boxz('d_alu2', -44 - 7, -44 + 7, 63 - 7, 63 + 7, 417.6, 421)
    a.cyl('d_alu', (-44, 63, 421), (-44, 63, 470), 2.4, 1.6, 8)
    a.cyl('d_alu', (-44, 63, 470), (-44, 63, 527), 1.2, 0.3, 8)
    for z in (440, 470, 500):
        a.cyl('d_alu2', (-44, 63, z), (-44, 63, z + 1.5), 3.2, 3.2, 8)
    a.done()


@model('lm_owtc')
def m_owtc():   # One World Trade Center, 2014: a square that twists into eight tall triangles; 1,776 ft with the spire
    b = B('building')
    S, z0, H = 61.0, 56.0, 417.0
    b.boxz('d_owtc2', -S / 2, S / 2, -S / 2, S / 2, 0, z0)     # the base, clad in glass fins
    for i in range(30):
        t = -S / 2 + (i + 0.5) * S / 30
        for sgn in (-1, 1):
            b.boxz('d_owtc', t - 0.3, t + 0.3, sgn * S / 2 - 0.2, sgn * S / 2 + 0.2, 2, z0)
            b.boxz('d_owtc', sgn * S / 2 - 0.2, sgn * S / 2 + 0.2, t - 0.3, t + 0.3, 2, z0)
    bm = b.bm
    R0 = S / 2
    bot = [bm.verts.new((R0 * sx, R0 * sy, z0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    rt = S * 0.5 / math.sqrt(2) * 1.1
    top = [bm.verts.new((rt * math.cos(a), rt * math.sin(a), H)) for a in (-math.pi / 2, 0, math.pi / 2, math.pi)]
    faces = []
    for i in range(4):
        j = (i + 1) % 4
        faces.append(bm.faces.new([bot[i], bot[j], top[j]]))           # the tall triangles
        faces.append(bm.faces.new([bot[i], top[j], top[i]]))
    faces.append(bm.faces.new(top))
    mi = b._mi('d_owtc')
    for f in faces:
        f.material_index = mi
    # the edges where the triangles meet catch the light
    for i in range(4):
        j = (i + 1) % 4
        b.bar('d_owtc2', bot[i].co[:], top[j].co[:], 0.6)
        b.bar('d_owtc2', bot[j].co[:], top[j].co[:], 0.6)
    b.boxz('d_owtc2', -rt * 0.72, rt * 0.72, -rt * 0.72, rt * 0.72, H, H + 3)
    b.cyl('d_alu', (0, 0, H + 3), (0, 0, H + 20), 3.2, 3.2, 12)
    b.cyl('d_alu', (0, 0, H + 20), (0, 0, 541.3), 1.5, 0.25, 8)
    for z in (H + 30, H + 60, H + 90):
        b.cyl('d_alu2', (0, 0, z), (0, 0, z + 1.2), 2.6, 2.6, 8)
    b.done()


# ------------------------------------------------------------------ City Hall station, 1904: a cut-away miniature
DIO4 = {'d_gtile': '#f3eee2', 'd_gtile2': '#6f9a7a', 'd_gtile3': '#8a5a3a', 'd_soil': '#8b6b4b', 'd_soil2': '#76583c', 'd_amethyst': '#a691c4',
        'd_amethyst2': '#cdbfe0', 'd_lawn': '#9db978', 'd_leaf': '#6f9152'}
for k, v in DIO4.items():
    PALETTE[k] = _lin(v)


def sweep(b, m, C, profile, phi0, phi1, n=None):
    """Sweep a closed (r, z) cross-section round the point C, from angle phi0 to phi1 (degrees, 0 = toward -Y):
    a solid curved like the City Hall loop. Points sit at C + r * (sin(phi), -cos(phi))."""
    bm = b.bm
    if n is None:
        n = max(1, int(abs(phi1 - phi0) / 2.5))
    rings = []
    for i in range(n + 1):
        a = math.radians(phi0 + (phi1 - phi0) * i / n)
        sa, ca = math.sin(a), math.cos(a)
        rings.append([bm.verts.new((C[0] + r * sa, C[1] - r * ca, z)) for r, z in profile])
    faces = []
    P = len(profile)
    for i in range(n):
        A, Bv = rings[i], rings[i + 1]
        for k in range(P):
            faces.append(bm.faces.new([A[k], A[(k + 1) % P], Bv[(k + 1) % P], Bv[k]]))
    faces.append(bm.faces.new(rings[0]))
    faces.append(bm.faces.new(list(reversed(rings[-1]))))
    mi = b._mi(m)
    for f in faces:
        f.material_index = mi


def rect(r0, r1, z0, z1):
    return [(r0, z0), (r1, z0), (r1, z1), (r0, z1)]


@model('dio_cityhall')
def m_dio_cityhall():
    """City Hall station, the showpiece of the first subway (opened October 27, 1904), as a cut-away under City Hall
    Park. The single track and the platform curve round the point C; the platform is on the outside of the curve,
    nearest the viewer, under the inner half of Rafael Guastavino's tiled vaults (the outer half is cut away).
    Street level is Z = 0; the model's bottom is Z = -13.4. +Y is toward City Hall (north)."""
    import random
    r = random.Random(1904)
    C = (0.0, 55.0)
    X0, X1, Y0, Y1 = -68.0, 68.0, -15.0, 40.0
    RW, RT, RP0, RP1, RO = 52.0, 55.0, 57.2, 62.2, 62.8   # inner wall, track, platform edge and back, outer wall
    ZF, ZR, ZP = -11.3, -11.0, -9.9                        # tunnel floor, rail top, platform top
    PH0, PH1 = -35.4, 35.4                                  # the station's 240 ft
    base = B('base')
    base.boxz('d_soil2', X0, X1, Y0, Y1, -13.4, -13.0)
    # the ground behind the curve, cut along the station's inner wall
    RE = RW - 0.45
    poly = [(RE * math.sin(math.radians(a)), C[1] - RE * math.cos(math.radians(a))) for a in [x * 0.5 for x in range(-146, 147, 4)]]
    poly = [(x, min(y, Y1)) for x, y in poly] + [(49.8, Y1), (-49.8, Y1)]
    base.prism('d_soil', poly, -13.0, -0.25, axes='xyz')
    for z in (-10.5, -7.2, -4.0):   # strata on the cut face, where the tunnel runs on past the station
        for a0, a1 in ((-73, PH0), (PH1, 73)):
            sweep(base, 'd_soil2', C, rect(RE - 0.06, RE + 0.02, z, z + 0.35), a0, a1)
    base.prism('d_lawn', poly, -0.25, 0.02, axes='xyz')
    # ground in the front corners, with the stairway cut into the right-hand one
    for a0, a1 in ((-52, -36), (36, 40.2), (43.8, 52)):
        sweep(base, 'd_soil', C, rect(RO, 84 if a0 > 0 else 78, -13.0, -0.25), a0, a1)
        sweep(base, 'd_lawn', C, rect(RO, 84 if a0 > 0 else 78, -0.25, 0.02), a0, a1)
    sweep(base, 'd_soil', C, rect(76.5, 84, -13.0, -0.25), 40.2, 43.8)
    sweep(base, 'd_lawn', C, rect(76.5, 84, -0.25, 0.02), 40.2, 43.8)
    # the tunnel floor round the whole loop, and the track
    sweep(base, 'd_ash', C, rect(RW - 0.4, RO + 0.4, -13.0, ZF), -72, 72)
    for rr in (RT - 0.72, RT + 0.72):
        sweep(base, 'd_rail', C, rect(rr - 0.05, rr + 0.05, ZF, ZR), -72, 72, 120)
    for a in range(-71, 72, 2):   # ties
        sweep(base, 'd_wood', C, rect(RT - 1.3, RT + 1.3, ZF - 0.05, ZF + 0.12), a - 0.2, a + 0.2, 1)
    base.done()

    st = B('station')
    # the platform (with a landing at the right-hand end, where the stairs go up)
    sweep(st, 'd_plaza', C, rect(RP0, RP1, ZF, ZP), PH0, 45)
    sweep(st, 'd_white', C, rect(RP0 - 0.02, RP0 + 0.35, ZP, ZP + 0.02), PH0, 45)
    # the inner wall: white tile, a brown band and a green one, marble below
    sweep(st, 'd_gtile', C, rect(RW - 0.4, RW, ZF, -6.0), PH0, PH1)
    sweep(st, 'd_marble', C, rect(RW - 0.02, RW + 0.06, ZF, -10.4), PH0, PH1)
    sweep(st, 'd_gtile3', C, rect(RW - 0.02, RW + 0.05, -8.4, -8.1), PH0, PH1)
    sweep(st, 'd_gtile2', C, rect(RW - 0.02, RW + 0.05, -6.5, -6.15), PH0, PH1)
    # the outer wall, cut down to a low parapet so you can see in
    sweep(st, 'd_gtile', C, rect(RP1, RO, ZP, -9.35), PH0, 45)
    sweep(st, 'd_marble', C, rect(RP1 - 0.08, RO + 0.08, -9.35, -9.2), PH0, 45)
    # three blue-on-white CITY HALL plaques (shown here on the wall across the track, where you can see them)
    for a in (-22, 0, 22):
        sweep(st, 'd_white', C, rect(RW, RW + 0.07, -9.0, -8.5), a - 1.6, a + 1.6, 2)
        sweep(st, 'd_blue', C, rect(RW + 0.05, RW + 0.09, -8.85, -8.65), a - 1.2, a + 1.2, 2)
    # Guastavino's vaults: the inner half of each, white tile with green ribs and brown borders
    def vault_prof(off=0.0, th=0.35, t0=0.0, t1=1.0, n=8):
        under, over = [], []
        for i in range(n + 1):
            t = t0 + (t1 - t0) * i / n
            rr = RW + 5.6 * (1 - math.cos(t * math.pi / 2))
            zz = -6.0 + 3.2 * math.sin(t * math.pi / 2)
            under.append((rr, zz - off))
            over.append((rr, zz - off + th))
        return under + list(reversed(over))
    sweep(st, 'd_gtile', C, vault_prof(), PH0, PH1, 60)
    bay = (PH1 - PH0) / 12
    for i in range(13):
        a = PH0 + i * bay
        sweep(st, 'd_gtile2', C, vault_prof(0.12, 0.2), a - 0.35, a + 0.35, 1)
    sweep(st, 'd_gtile3', C, rect(RW + 0.02, RW + 0.22, -6.15, -5.95), PH0, PH1, 40)
    for i in (2, 5, 8):   # three bays with leaded-glass skylights
        a = PH0 + (i + 0.5) * bay
        sweep(st, 'd_amethyst', C, vault_prof(0.04, 0.05, 0.62, 1.0, 4), a - bay * 0.32, a + bay * 0.32, 3)
    for i in range(12):   # nickel chandeliers in the centre of every vault
        a = math.radians(PH0 + (i + 0.5) * bay)
        cx, cy = C[0] + 56.3 * math.sin(a), C[1] - 56.3 * math.cos(a)
        st.cyl('d_alu', (cx, cy, -3.3), (cx, cy, -4.6), 0.05, None, 4)
        st.cyl('d_alu', (cx, cy, -4.6), (cx, cy, -4.75), 0.55, 0.55, 10)
        for k in range(6):
            b2 = k * math.pi / 3
            st.box('d_bulb', cx + 0.55 * math.cos(b2), cy + 0.55 * math.sin(b2), -4.5, 0.2, 0.2, 0.2)
    # the earth over the vaults, cut along their crown
    fill = [(RW - 0.4, -0.25), (57.6, -0.25), (57.6, -2.45)]
    for i in range(8, -1, -1):
        t = i / 8
        fill.append((RW + 5.6 * (1 - math.cos(t * math.pi / 2)), -6.0 + 3.2 * math.sin(t * math.pi / 2) + 0.35))
    fill.append((RW - 0.4, -5.65))
    sweep(st, 'd_soil', C, fill, PH0, PH1, 60)
    sweep(st, 'd_lawn', C, rect(RW - 0.4, 57.6, -0.25, 0.02), PH0, PH1, 30)
    for i in (2, 5, 8):   # the skylights' glass at street level
        a = PH0 + (i + 0.5) * bay
        sweep(st, 'd_amethyst2', C, rect(55.6, 57.5, 0.0, 0.35), a - bay * 0.3, a + bay * 0.3, 2)
    # beyond the platform the loop runs on in plain tunnel: brick arches
    arch = []
    for k in range(9):
        t = k / 8
        arch.append((RW + (RO - RW) * (0.5 - 0.5 * math.cos(t * math.pi)), -7.0 + 3.4 * math.sin(t * math.pi)))
    arch_prof = arch + [(x, z + 0.45) for x, z in reversed(arch)]
    for a in list(range(-70, -36, 5)) + list(range(38, 71, 5)):
        sweep(st, 'd_brick2', C, arch_prof, a - 0.6, a + 0.6, 1)
        for rr in (RW - 0.1, RO):
            sweep(st, 'd_brick2', C, rect(rr, rr + 0.5, ZF, -7.0), a - 0.6, a + 0.6, 1)
    # the stairway up to the street, tiled yellow, green and blue
    nst = 24
    for i in range(nst):
        r0 = RO + i * (76.5 - RO) / nst
        sweep(st, 'd_plaza', C, rect(r0, r0 + (76.5 - RO) / nst + 0.05, -13.0, ZP + (0.0 - ZP) * (i + 1) / nst), 40.3, 43.7, 1)
    for a, sd in ((40.2, 1), (43.8, -1)):
        sweep(st, 'd_sign2', C, rect(RO, 76.5, -9.6, -1.0), a - 0.12, a + 0.12, 1)
        sweep(st, 'd_gtile2', C, rect(RO, 76.5, -3.0, -2.6), a - 0.14, a + 0.14, 1)
        sweep(st, 'd_blue', C, rect(RO, 76.5, -1.6, -1.2), a - 0.14, a + 0.14, 1)
    st.done()

    k = B('kiosk')   # the cast-iron and glass entrance kiosk over the stairs
    a = math.radians(42)
    kx, ky = C[0] + 79.0 * math.sin(a), C[1] - 79.0 * math.cos(a)
    k.box('d_iron', kx, ky, 0.15, 4.4, 4.4, 0.3, a)
    for sx in (-1, 1):
        for sy in (-1, 1):
            ox, oy = sx * 1.9, sy * 1.9
            k.cyl('d_iron', (kx + ox * math.cos(a) - oy * math.sin(a), ky + ox * math.sin(a) + oy * math.cos(a), 0.3), (kx + ox * math.cos(a) - oy * math.sin(a), ky + ox * math.sin(a) + oy * math.cos(a), 3.2), 0.12, None, 6)
    k.box('win', kx, ky, 1.9, 3.8, 3.8, 2.4, a)
    k.lathe('d_iron', [(2.9, 3.2), (2.7, 3.6), (1.8, 4.6), (0.6, 5.3), (0.15, 6.2)], 4, cx=kx, cy=ky, phase=a + math.pi / 4)
    k.sphere('d_gold', (kx, ky, 6.3), 0.25, 6, 4)
    k.done()

    ch = B('city_hall')   # New York City Hall (1812), behind: a marble centre with a cupola and two wings
    ch.boxz('d_marble', -9, 9, 25, 37, 0, 15)
    ch.boxz('d_marble', -9.5, 9.5, 24.6, 37.4, 14.4, 15.2)
    for i in range(6):   # the portico
        x = -6.25 + i * 2.5
        ch.cyl('d_marble', (x, 24.2, 0.6), (x, 24.2, 7.4), 0.42, 0.38, 10)
    ch.boxz('d_marble', -7.5, 7.5, 23.4, 25.0, 7.4, 8.4)
    ch.boxz('d_marble', -7.5, 7.5, 23.4, 25.0, 0, 0.6)
    for xa, xb in ((-31, -9), (9, 31)):
        ch.boxz('d_marble', xa, xb, 26, 36, 0, 13)
        ch.boxz('d_marble', xa - 0.4, xb + 0.4, 25.6, 36.4, 12.6, 13.3)
        for row in (1.2, 5.6, 9.6):
            for i in range(6):
                x = xa + 1.8 + i * (xb - xa - 3.6) / 5
                ch.boxz('win', x - 0.6, x + 0.6, 25.95, 26.0, row, row + 2.4)
        for i in range(int((xb - xa) / 1.1)):   # balustrade
            x = xa + 0.5 + i * 1.1
            ch.boxz('d_marble', x - 0.15, x + 0.15, 25.7, 25.95, 13.3, 14.2)
    for row in (1.2, 5.6, 9.6):
        for x in (-7.5, 7.5):
            ch.boxz('win', x - 0.6, x + 0.6, 24.95, 25.0, row, row + 2.4)
    ch.boxz('d_marble', -3.2, 3.2, 27.8, 34.2, 15.2, 19.0)   # the cupola, with a clock
    ch.cyl('d_white', (0, 27.75, 17.2), (0, 27.7, 17.2), 1.2, None, 14)
    ch.cyl('d_marble', (0, 31, 19), (0, 31, 23.5), 2.6, 2.4, 8)
    for kk in range(8):
        aa = kk * math.pi / 4
        ch.cyl('d_marble', (2.65 * math.cos(aa), 31 + 2.65 * math.sin(aa), 19), (2.55 * math.cos(aa), 31 + 2.55 * math.sin(aa), 23.5), 0.22, 0.2, 6)
    ch.sphere('copper', (0, 31, 23.5), 2.5, 12, 6, 1, 1, 0.8)
    ch.cyl('d_marble', (0, 31, 25.4), (0, 31, 26.6), 0.6, 0.5, 8)
    ch.cyl('d_gold', (0, 31, 26.6), (0, 31, 28.4), 0.3, 0.2, 6)     # Justice on top
    ch.sphere('d_gold', (0, 31, 28.7), 0.3, 6, 4)
    ch.done()

    pk = B('park')
    for x0, x1, yy in ((-30, 30, 19.0),):
        pk.boxz('d_plaza', x0, x1, yy - 1.6, yy + 1.6, 0.0, 0.06)
    pk.boxz('d_plaza', -2, 2, 19, 24, 0.0, 0.06)
    spots = [(-24, 10), (-14, 13), (14, 12), (25, 9), (-36, 18), (36, 17), (-6, 9), (6, 8.5), (-40, 30), (40, 30)]
    for (x, y) in spots:
        if math.hypot(x - C[0], y - C[1]) > RW - 3:
            continue
        h = r.uniform(7, 10)
        pk.cyl('trunk', (x, y, 0), (x, y, h * 0.55), 0.3, 0.22, 6)
        pk.sphere('d_leaf', (x, y, h * 0.72), r.uniform(2.6, 3.4), 8, 6, 1, 1, 0.85)
    for x in range(-28, 29, 8):   # gas lamps along the path
        pk.cyl('d_iron', (x, 17.2, 0), (x, 17.2, 3.6), 0.06, 0.05, 6)
        pk.boxz('d_lamp', x - 0.2, x + 0.2, 17.0, 17.4, 3.6, 4.1)
    pk.done()

    od = B('od_opening')   # October 27, 1904: bunting on City Hall and flags by the kiosk
    for i in range(30):
        x = -30 + i * 2.0
        od.prism(('d_red', 'd_white', 'd_blue')[i % 3], [(x - 0.8, 13.3), (x + 0.8, 13.3), (x, 12.2)], 25.4, 25.5, axes='xzy')
    for dx in (-3.2, 3.2):
        fx, fy = kx + dx, ky - 3.5
        od.cyl('pole', (fx, fy, 0), (fx, fy, 7.5), 0.08, 0.06, 6)
        od.boxz('d_red', fx, fx + 2.6, fy - 0.03, fy + 0.03, 5.8, 7.4)
        od.boxz('d_blue', fx, fx + 1.1, fy - 0.04, fy + 0.04, 6.6, 7.4)
    od.done()


# ------------------------------------------------------------------ Times Square (1904–1963) with the subway underneath
DIO5 = {'d_lime': '#e9dfca', 'd_terra': '#f0e6d2', 'd_terra2': '#d9cbb0', 'd_mans': '#5f8674', 'd_astor': '#a9573f', 'd_rock': '#7d766c', 'd_rock2': '#6b655d',
        'd_bulba': '#fff0bf', 'd_bulbb': '#ffe6a6', 'd_panel1': '#7a2b2a', 'd_panel2': '#23405f', 'd_panel3': '#2f4d3c', 'd_panel4': '#3a3134', 'd_panel5': '#8a5a22', 'd_press': '#4a5058', 'd_paper': '#f2ecdd',
        'd_cream1': '#dccbaa', 'd_cream2': '#cbb894', 'd_brown1': '#9a6b50', 'd_brown2': '#b78768', 'd_neonr': '#ff6a5a', 'd_neonb': '#7fc4ff'}
for k, v in DIO5.items():
    PALETTE[k] = _lin(v)


def letters(b, m, text, x, y, z, size, turn=0.0, depth=0.25):
    """Raised lettering: stands upright at (x, y), its feet at height z, facing south (-Y); turn (degrees) spins it about Z."""
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body, cu.size, cu.extrude, cu.align_x, cu.resolution_u = text, size, depth / 2, 'CENTER', 2
    ob = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    n0 = len(b.bm.faces)
    b.bm.from_mesh(me)
    b.bm.faces.ensure_lookup_table()
    mi = b._mi(m)
    for f in b.bm.faces[n0:]:
        f.material_index = mi
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    bpy.data.meshes.remove(me)


def esign(b, text, x, y, z, w, h, panel, turn=0.0, size=None, lit='d_bulb'):
    """An electric sign: a coloured board, a border of chasing bulbs and glowing letters. (x, y) is its middle, z its foot."""
    a = math.radians(turn)
    ux, uy = math.cos(a), math.sin(a)          # along the sign
    fx, fy = math.sin(a), -math.cos(a)         # the way it faces
    b.box(panel, x, y, z + h / 2, w, 0.4, h, a)
    n = max(4, int(w / 1.0))
    for i in range(n + 1):
        t = -w / 2 + w * i / n
        for zz in (z + 0.15, z + h - 0.15):
            b.box(('d_bulba', 'd_bulbb')[i % 2], x + ux * t + fx * 0.3, y + uy * t + fy * 0.3, zz, 0.3, 0.3, 0.3)
    m = max(2, int(h / 1.0))
    for j in range(1, m):
        for t in (-w / 2 + 0.15, w / 2 - 0.15):
            b.box(('d_bulba', 'd_bulbb')[j % 2], x + ux * t + fx * 0.3, y + uy * t + fy * 0.3, z + h * j / m, 0.3, 0.3, 0.3)
    size = size or min(h * 0.86, w / max(1, len(text)) * 1.32)
    letters(b, lit, text, x + fx * 0.32, y + fy * 0.32, z + h / 2 - size * 0.35, size, turn, 0.2)


def city_block(b, poly, h, wall, floor_h=3.9, bay=2.9, cornice='d_terra2', shop=True):
    b.prism(wall, poly, 0.16, h)
    b.prism(cornice, offset_poly(poly, 0.45), h - 0.9, h)
    b.prism('d_roofl', offset_poly(poly, -0.4), h, h + 0.12)
    facade_windows(b, poly, 5.0 if shop else 1.0, h - 1.2, floor_h, bay, 'd_win', 0.1, 0.46, 0.56, 4.0)
    if shop:
        facade_windows(b, poly, 0.5, 4.6, 4.1, 4.2, 'd_shop', 0.12, 0.78, 0.7, 4.0)


@model('nyball')
def m_nyball():   # the first New Year's ball, 1907: iron and wood, a hundred light bulbs; radius 1 here, sized in the app
    b = B('nyball')
    b.ico('d_iron', (0, 0, 0), 0.9, 2)
    n = 100
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        a = i * 2.399963
        rr = math.sqrt(1 - z * z)
        b.box('d_bulb', rr * math.cos(a), rr * math.sin(a), z, 0.17, 0.17, 0.17)
    b.done()


@model('streetcar')
def m_streetcar():   # a closed electric streetcar, about 11 m
    b = B('streetcar')
    b.boxz('under', -4.2, 4.2, -0.9, 0.9, 0.25, 0.7)
    b.boxz('tint', -5.2, 5.2, -1.2, 1.2, 0.7, 1.75)
    b.boxz('win', -5.0, 5.0, -1.16, 1.16, 1.75, 2.6)
    for i in range(9):
        x = -5.05 + i * 10.1 / 8
        b.boxz('tint', x - 0.12, x + 0.12, -1.2, 1.2, 1.75, 2.6)
    b.boxz('roofd', -5.4, 5.4, -1.25, 1.25, 2.6, 2.85)
    b.boxz('roofd', -4.2, 4.2, -0.6, 0.6, 2.85, 3.2)
    for s in (-1, 1):
        b.boxz('d_bulb', s * 5.2 - 0.08, s * 5.2 + 0.08, -0.18, 0.18, 1.2, 1.5)
    b.done()


@model('flivver')
def m_flivver():   # a tall boxy taxi of the 1910s–30s, about 3.8 m
    b = B('flivver')
    for x in (-1.2, 1.2):
        for y in (-0.72, 0.72):
            b.cyl('iron', (x, y - 0.07, 0.38), (x, y + 0.07, 0.38), 0.38, None, 10)
    b.boxz('iron', -1.75, 1.75, -0.72, 0.72, 0.42, 0.58)
    b.boxz('tint', -1.55, 0.55, -0.7, 0.7, 0.58, 1.15)
    b.boxz('win', -1.45, 0.45, -0.66, 0.66, 1.15, 1.75)
    for x in (-1.5, -0.5, 0.5):
        b.boxz('tint', x - 0.06, x + 0.06, -0.7, 0.7, 1.15, 1.75)
    b.boxz('iron', -1.62, 0.66, -0.74, 0.74, 1.75, 1.85)
    b.boxz('tint', 0.55, 1.6, -0.5, 0.5, 0.58, 1.05)
    for y in (-0.42, 0.42):
        b.cyl('d_bulb', (1.6, y, 0.85), (1.72, y, 0.85), 0.14, None, 8)
    b.done()


@model('dio_tsquare')
def m_dio_tsquare():
    """Times Square, 1904 to 1963: the Times Tower between Seventh Avenue (straight, on the west) and Broadway (slanting),
    looking north from 42nd Street. The front is cut away along 42nd Street to show the subway station and, below it,
    the newspaper's pressroom. Street level is Z = 0, the model's bottom Z = -19. X runs east along 42nd Street, Y north."""
    import random
    r = random.Random(42)
    X0, X1, Y0, Y1, BOT = -62.0, 62.0, -2.0, 112.0, -19.0
    base = B('base')
    base.boxz('d_rock2', X0, X1, Y0, Y1, BOT, BOT + 0.6)
    for xa, xb in ((X0, -22.0), (22.0, X1)):              # rock either side of the pressroom
        base.boxz('d_rock', xa, xb, Y0, 13.0, BOT + 0.6, -8.8)
    base.boxz('d_rock', X0, X1, 13.0, Y1, BOT + 0.6, -8.8)
    for k in range(26):                                    # seams in the bedrock
        x = r.uniform(X0 + 2, X1 - 8)
        if -26 < x < 20:
            continue
        z = r.uniform(BOT + 1.5, -10.0)
        base.box('d_rock2', x + 3, Y0 - 0.02, z, r.uniform(3, 7), 0.1, 0.22, 0, r.uniform(-0.25, 0.25))
    base.boxz('d_ash', X0, X1, Y0, 13.0, -8.8, -8.4)       # tunnel floor
    base.boxz('d_ash', -22.6, 22.6, Y0, 13.0, -9.8, -8.8)  # floor beams over the pressroom
    base.boxz('d_soil', X0, X1, 12.9, Y1, -8.8, -0.3)
    base.boxz('d_ash', X0, X1, Y0, 12.9, -3.2, -2.5)       # the subway roof: concrete arches on steel
    base.boxz('d_soil', X0, X1, Y0, 12.9, -2.5, -0.3)
    for i in range(41):
        x = X0 + 1 + i * 3.05
        base.boxz('d_iron', x - 0.12, x + 0.12, Y0 - 0.04, 12.9, -3.5, -2.45)
    for x, rad in ((-50, 0.5), (-41, 0.32), (-30, 0.42), (31, 0.5), (39, 0.3), (52, 0.42)):   # pipes and mains under the street
        base.cyl('d_iron', (x, Y0 - 0.12, -1.4), (x, Y0 + 0.4, -1.4), rad, None, 12)
        base.cyl('d_soil2', (x, Y0 - 0.16, -1.4), (x, Y0 + 0.4, -1.4), rad * 0.65, None, 12)
    base.boxz('d_asph', X0, X1, Y0, Y1, -0.3, 0.02)
    base.done()

    # sidewalks and blocks. Broadway's east building line slants: x = 37 at 42nd Street, shifting west as it goes north
    E = lambda y: 37.0 - 0.264 * (y - 15.0)
    W = lambda y: 8.7 - 0.264 * (y - 15.0)                 # the tower's Broadway face
    tower = [(-9.0, 15.0), (8.7, 15.0), (W(59), 59.0), (-9.0, 59.0)]
    walk = B('walks')
    for poly in ([(-38, 11), (-62, 11), (-62, 62), (-33, 62), (-33, 11)], [(-62, 66), (-33, 66), (-33, 112), (-62, 112)],
                 [(E(11) - 5, 11), (62, 11), (62, 62), (E(62) - 5, 62)], [(E(66) - 5, 66), (62, 66), (62, 112), (E(112) - 5, 112)],
                 [(-12, 11.5), (12.4, 11.5), (W(62) + 2.6, 62), (-12, 62)]):
        walk.prism('d_walk', poly if poly[0][0] < poly[1][0] else list(reversed(poly)), 0.0, 0.16)
        walk.prism('d_curb', offset_poly(poly if poly[0][0] < poly[1][0] else list(reversed(poly)), 0.22), 0.0, 0.13)
    for y in (4.2, 8.0):                                   # streetcar tracks on 42nd Street, and on Seventh Avenue
        for d in (-0.72, 0, 0.72):
            walk.boxz('d_rail', X0, X1, y + d - 0.06, y + d + 0.06, 0.02, 0.05)
    for x in (-24.6, -20.4):
        for d in (-0.72, 0, 0.72):
            walk.boxz('d_rail', x + d - 0.06, x + d + 0.06, 11, Y1, 0.02, 0.05)
    lamps = [(-33.8, y) for y in range(16, 112, 12)] + [(E(y) - 4.2, y) for y in range(16, 112, 12)] + [(x, 11.7) for x in (-56, -46, 42, 52)] + [(-11.2, y) for y in range(16, 62, 11)] + [(W(y) + 2.0, y) for y in range(20, 62, 11)]
    for x, y in lamps:
        walk.cyl('d_iron', (x, y, 0.16), (x, y, 4.6), 0.1, 0.07, 6)
        walk.sphere('d_lamp', (x, y, 5.0), 0.42, 8, 6)
    walk.done()

    # ---- the station: two tracks along 42nd Street and a tiled platform behind them
    st = B('station')
    for yy in (2.4, 6.0):
        for d in (-0.72, 0.72):
            st.boxz('d_rail', X0, X1, yy + d - 0.06, yy + d + 0.06, -8.4, -8.14)
        for i in range(62):
            st.boxz('d_wood', X0 + 0.6 + i * 2.0, X0 + 1.0 + i * 2.0, yy - 1.25, yy + 1.25, -8.42, -8.27)
    st.boxz('d_plaza', X0, X1, 7.9, 12.9, -8.4, -7.05)
    st.boxz('d_white', X0, X1, 7.88, 8.25, -7.05, -7.02)
    st.boxz('d_gtile', X0, X1, 12.6, 12.9, -7.05, -3.2)
    st.boxz('d_gtile3', X0, X1, 12.54, 12.62, -7.05, -6.35)
    st.boxz('d_blue', X0, X1, 12.54, 12.62, -4.1, -3.75)
    for x in range(-55, 60, 11):
        st.boxz('d_gtile2', x - 3.0, x + 3.0, 12.5, 12.62, -5.75, -4.55)
        letters(st, 'd_white', 'TIMES SQUARE', x, 12.48, -5.4, 0.72, 0, 0.06)
    for i in range(26):                                    # steel columns between the tracks and along the platform
        x = X0 + 1.5 + i * 4.75
        st.boxz('d_iron', x - 0.14, x + 0.14, 4.06, 4.34, -8.4, -3.2)
        st.boxz('d_gtile', x - 0.2, x + 0.2, 9.0, 9.4, -7.05, -3.2)
    for i in range(40):                                    # bulbs along the ceiling
        st.box('d_bulb', X0 + 1.5 + i * 3.05, 10.4, -3.45, 0.3, 0.3, 0.3)
    # the pressroom, three floors down
    st.boxz('d_gtile', -22, 22, 12.6, 13.0, -18.4, -9.8)
    st.boxz('d_plank', -22, 22, Y0, 13.0, -18.6, -18.2)
    for sx in (-22, 22):
        st.boxz('d_gtile', sx - 0.3, sx + 0.3, Y0, 13.0, -18.4, -9.8)
    for i in range(4):
        x = -16.2 + i * 10.8
        st.boxz('d_press', x - 3.6, x + 3.6, 3.0, 8.2, -18.2, -17.2)
        for sx in (-3.3, 3.3):
            st.boxz('d_press', x + sx - 0.3, x + sx + 0.3, 2.8, 8.4, -17.2, -13.2)
        for k, (dx, dz) in enumerate(((-2.0, -16.3), (0.0, -16.3), (2.0, -16.3), (-1.0, -14.6), (1.0, -14.6))):
            st.cyl('d_paper' if k in (0, 3) else 'd_alu', (x + dx, 3.2, dz), (x + dx, 8.0, dz), 0.82, None, 14)
        st.boxz('d_paper', x - 3.0, x + 3.0, 3.6, 7.6, -13.7, -13.62)
        st.cyl('d_paper', (x - 1.2, 0.6, -17.55), (x + 1.2, 0.6, -17.55), 0.62, None, 12)
        st.cyl('d_iron', (x, 5.6, -9.8), (x, 5.6, -11.2), 0.05, None, 4)
        st.sphere('d_bulb', (x, 5.6, -11.5), 0.4, 8, 6)
        for px in (-4.4, 4.6):
            figure(st, x + px, 1.6, -18.2, CLOTHS[(i * 2 + (px > 0)) % len(CLOTHS)], 1.0, False)
    st.done()

    # ---- the Times Tower, 1904: 363 ft to the roof
    tw = B('times_tower')
    tw.prism('d_lime', offset_poly(tower, 0.35), 0.16, 13.6)
    tw.prism('d_terra2', offset_poly(tower, 0.75), 13.2, 14.0)
    tw.prism('d_terra', tower, 14.0, 70.0)
    facade_windows(tw, offset_poly(tower, 0.35), 5.4, 13.0, 3.8, 2.4, 'd_win', 0.1, 0.5, 0.6, 3.0)
    facade_windows(tw, tower, 15.0, 63.5, 3.72, 2.2, 'd_win', 0.1, 0.5, 0.62, 3.0)
    arch_wall(tw, 'd_shop', -7.8, 7.6, 14.65, 0.3, 0.2, 3, 3.6, 4.9, 0.14, -1)
    tw.prism('d_terra2', offset_poly(tower, 0.4), 63.6, 64.2)
    tw.prism('d_terra', offset_poly(tower, 0.9), 68.2, 70.6)
    tw.prism('d_terra2', offset_poly(tower, 1.3), 70.0, 70.7)
    for (xa, ya), (xb, yb) in zip(tower, tower[1:] + tower[:1]):   # piers running up the walls, and brackets under the cornice
        L = math.hypot(xb - xa, yb - ya)
        n = max(1, int(round(L / 4.4)))
        for i in range(n + 1):
            x, y = xa + (xb - xa) * i / n, ya + (yb - ya) * i / n
            tw.boxz('d_terra', x - 0.42, x + 0.42, y - 0.42, y + 0.42, 13.8, 68.4)
    camp = [(-9.0, 15.0), (8.7, 15.0), (W(34), 34.0), (-9.0, 34.0)]   # the campanile at the 42nd Street end
    tw.prism('d_terra', camp, 70.0, 100.0)
    facade_windows(tw, camp, 72.0, 92.0, 4.0, 2.2, 'd_win', 0.1, 0.5, 0.66, 3.0)
    arch_wall(tw, 'd_win', -8.0, 7.7, 15.0, 92.6, 92.6, 5, 1.9, 5.6, 0.14, -1)
    arch_wall_x(tw, 'd_win', 16.0, 33.0, -9.0, 92.6, 6, 1.9, 5.6, 0.14, -1)
    for (xa, ya), (xb, yb) in zip(camp, camp[1:] + camp[:1]):
        L = math.hypot(xb - xa, yb - ya)
        n = max(1, int(round(L / 4.4)))
        for i in range(n + 1):
            x, y = xa + (xb - xa) * i / n, ya + (yb - ya) * i / n
            tw.boxz('d_terra', x - 0.45, x + 0.45, y - 0.45, y + 0.45, 70.0, 100.0)
        n = int(L / 1.25)                                  # Giotto's machicolated cornice
        nx, ny = (yb - ya) / L, -(xb - xa) / L
        for i in range(n + 1):
            x, y = xa + (xb - xa) * i / n, ya + (yb - ya) * i / n
            tw.bar('d_terra2', (x, y, 97.6), (x + nx * 1.15, y + ny * 1.15, 100.4), 0.4)
    tw.prism('d_terra', offset_poly(camp, 1.35), 100.2, 102.0)
    par = offset_poly(camp, 1.25)
    for (xa, ya), (xb, yb) in zip(par, par[1:] + par[:1]):   # the pierced parapet
        L = math.hypot(xb - xa, yb - ya)
        n = int(L / 0.9)
        for i in range(n + 1):
            tw.boxz('d_terra2', xa + (xb - xa) * i / n - 0.14, xa + (xb - xa) * i / n + 0.14, ya + (yb - ya) * i / n - 0.14, ya + (yb - ya) * i / n + 0.14, 102.0, 103.6)
        tw.bar('d_terra', (xa, ya, 103.7), (xb, yb, 103.7), 0.45)
    top = offset_poly(camp, -2.6)
    tw.prism('d_terra', top, 102.0, 109.6)
    facade_windows(tw, top, 103.6, 109.0, 5.0, 2.0, 'd_win', 0.1, 0.5, 0.6, 3.0)
    tw.prism('d_terra2', offset_poly(top, 0.5), 109.4, 110.4)
    for i in range(26):                                    # lamps that floodlight the crown
        t = i / 26 * 4
        k = int(t)
        (xa, ya), (xb, yb) = par[k], par[(k + 1) % 4]
        tw.box('d_bulb', xa + (xb - xa) * (t - k), ya + (yb - ya) * (t - k), 104.15, 0.3, 0.3, 0.3)
    tw.done()
    fp = B('flagpole')
    fp.cyl('d_white', (-1.4, 24.0, 110.4), (-1.4, 24.0, 131.0), 0.28, 0.16, 8)
    fp.sphere('d_gold', (-1.4, 24.0, 131.2), 0.4, 8, 6)
    fp.done()

    # ---- the buildings round the square
    bl = B('blocks')
    city_block(bl, [(-62, 16), (-51, 16), (-51, 36), (-62, 36)], 21, 'd_brown1')
    city_block(bl, [(-51, 16), (-38, 16), (-38, 34), (-51, 34)], 16.5, 'd_cream1')
    city_block(bl, [(-62, 36), (-38.0, 36), (-38, 58), (-62, 58)], 24.5, 'd_brick2')
    city_block(bl, [(E(16), 16), (49, 16), (49, 34), (E(34), 34)], 19.5, 'd_cream2')
    city_block(bl, [(49, 16), (62, 16), (62, 36), (49, 36)], 25.0, 'd_brown2')
    city_block(bl, [(E(36), 36), (62, 36), (62, 58), (E(58), 58)], 17.0, 'd_brick5')
    city_block(bl, [(E(70), 70), (62, 70), (62, 92), (E(92), 92)], 22.0, 'd_cream1')
    city_block(bl, [(E(94), 94), (62, 94), (62, 112), (E(112), 112)], 27.0, 'd_brown1')
    for x, y, h in ((-56.5, 27, 21), (-45, 47, 24.5), (55, 27, 25), (45, 47, 17), (45, 82, 22), (40, 104, 27), (-55, 50, 24.5)):   # roof tanks
        for a in (-1, 1):
            for c in (-1, 1):
                bl.bar('d_iron', (x + a * 1.1, y + c * 1.1, h), (x + a * 1.1, y + c * 1.1, h + 3), 0.2)
        bl.cyl('d_wood', (x, y, h + 3), (x, y, h + 6.6), 1.9, 1.75, 10)
        bl.cyl('d_shingle', (x, y, h + 6.6), (x, y, h + 8.0), 2.05, 0.1, 10)
    bl.done()

    ha = B('hotel_astor')   # the Hotel Astor, 1904: eleven storeys with a green mansard and a roof garden
    A = [(-62, 70), (-38, 70), (-38, 112), (-62, 112)]
    ha.prism('d_lime', A, 0.16, 9.0)
    ha.prism('d_astor', A, 9.0, 31.0)
    facade_windows(ha, A, 0.8, 8.6, 7.6, 4.6, 'd_shop', 0.12, 0.6, 0.72, 4.0)
    facade_windows(ha, A, 9.8, 30.2, 3.45, 3.0, 'd_win', 0.12, 0.42, 0.6, 4.0)
    for zz in (9.0, 23.0, 31.0):
        ha.prism('d_lime', offset_poly(A, 0.5), zz - 0.3, zz + 0.5)
    for (xa, ya), (xb, yb) in ((A[0], A[1]), (A[1], A[2])):   # stone quoins and bays
        n = 6
        for i in range(n + 1):
            x, y = xa + (xb - xa) * i / n, ya + (yb - ya) * i / n
            ha.boxz('d_lime', x - 0.5, x + 0.5, y - 0.3, y + 0.3, 9, 31)
    lo, hi = offset_poly(A, 0.1), offset_poly(A, -3.4)
    vs = [[ha.bm.verts.new((x, y, 31.5)) for x, y in lo], [ha.bm.verts.new((x, y, 40.5)) for x, y in hi]]
    fs = [ha.bm.faces.new([vs[0][k], vs[0][(k + 1) % 4], vs[1][(k + 1) % 4], vs[1][k]]) for k in range(4)] + [ha.bm.faces.new(vs[1])]
    for f in fs:
        f.material_index = ha._mi('d_mans')
    for i in range(5):                                     # dormers in the mansard
        y = 74.5 + i * 8.2
        ha.boxz('d_lime', -40.2, -38.3, y - 1.1, y + 1.1, 32.4, 36.4)
        ha.boxz('d_win', -38.3, -38.2, y - 0.6, y + 0.6, 33.0, 35.6)
    for i in range(3):
        x = -58 + i * 8.0
        ha.boxz('d_lime', x - 1.1, x + 1.1, 70.3, 72.2, 32.4, 36.4)
        ha.boxz('d_win', x - 0.6, x + 0.6, 70.2, 70.3, 33.0, 35.6)
    for i in range(12):                                    # the roof garden, strung with lights
        bulbs(ha, (-57 + i * 1.6, 75, 42.6), (-57 + i * 1.6, 107, 42.6), 9, 0.26) if i % 3 == 0 else None
        ha.sphere('d_leaf', (-57 + i * 1.6, 74.6 + (i % 2) * 32.5, 41.3), 0.9, 6, 5)
    letters(ha, 'd_bulb', 'HOTEL ASTOR', -50.0, 72.6, 41.0, 3.9, 0, 0.4)
    ha.done()

    # ---- electric signs: the Great White Way, then the bigger spectaculars of the 1920s and after
    e1 = B('e1_signs')
    esign(e1, 'THEATRE', -44.5, 15.2, 17.4, 12, 4.0, 'd_panel1')
    esign(e1, 'OYSTERS', -56.5, 15.2, 6.0, 9, 2.6, 'd_panel3')
    esign(e1, 'VAUDEVILLE', E(25) - 1.0, 25, 20.4, 17, 4.6, 'd_panel2', -75.2)
    esign(e1, 'RESTAURANT', 55.5, 15.2, 25.8, 12, 3.4, 'd_panel5')
    esign(e1, 'BILLIARDS', 43.5, 15.2, 6.2, 10, 2.6, 'd_panel4')
    esign(e1, 'MUSIC HALL', E(47) - 1.0, 47, 17.8, 19, 5.0, 'd_panel1', -75.2)
    esign(e1, 'HATS', E(81) - 1.0, 81, 22.8, 16, 5.4, 'd_panel3', -75.2)
    esign(e1, 'CIGARS', -37.2, 47, 25.2, 17, 4.2, 'd_panel4', 90)
    e1.done()
    e2 = B('e2_signs')
    esign(e2, 'MOVIES', E(25) - 1.0, 25, 20.4, 18, 10.0, 'd_panel1', -75.2)
    esign(e2, 'DANCE', E(47) - 1.0, 47, 17.8, 20, 12.5, 'd_panel2', -75.2, None, 'd_neonr')
    esign(e2, 'COFFEE', E(81) - 1.0, 81, 22.8, 20, 13.0, 'd_panel5', -75.2)
    esign(e2, 'SODA', E(103) - 1.0, 103, 27.8, 15, 10.0, 'd_panel3', -75.2, None, 'd_neonb')
    esign(e2, 'AUTOMAT', -44.5, 15.2, 17.4, 13, 5.4, 'd_panel2', 0, None, 'd_neonb')
    esign(e2, 'LOANS', -56.5, 15.2, 6.0, 9, 2.8, 'd_panel4', 0, None, 'd_neonr')
    esign(e2, 'NEWSREELS', 55.5, 15.2, 25.8, 13, 6.0, 'd_panel4')
    esign(e2, 'JAZZ', -37.2, 47, 25.2, 19, 11.0, 'd_panel1', 90, None, 'd_neonb')
    e2.done()
    zp = B('zip_band')   # the board that carries the "zipper", the moving electric headlines of November 1928
    zp.prism('d_panel4', offset_poly(tower, 0.85), 14.4, 17.6)
    zp.done()

    ks = B('kiosks')     # the subway's cast-iron and glass entrance kiosks
    for kx, ky in ((-35.4, 20.0), (E(20) - 2.6, 20.0), (-35.4, 74.0)):
        ks.boxz('d_iron', kx - 1.5, kx + 1.5, ky - 2.6, ky + 2.6, 0.16, 0.45)
        ks.boxz('win', kx - 1.3, kx + 1.3, ky - 2.4, ky + 2.4, 0.45, 3.0)
        for sx in (-1.35, 1.35):
            for sy in (-2.45, 0, 2.45):
                ks.cyl('d_iron', (kx + sx, ky + sy, 0.3), (kx + sx, ky + sy, 3.1), 0.12, None, 6)
        ks.boxz('d_iron', kx - 1.65, kx + 1.65, ky - 2.75, ky + 2.75, 3.0, 3.25)
        ks.sphere('d_iron', (kx, ky, 3.2), 1.0, 10, 6, 1.55, 2.6, 0.95)
    ks.done()


# ------------------------------------------------------------------ Pennsylvania Station (1910–1966), cut along its spine
DIO6 = {'d_eagle': '#f4e8da', 'd_pink': '#dcc2b1', 'd_pink2': '#c8a996', 'd_cut': '#b06650', 'd_steelk': '#3f464b', 'd_steelk2': '#59626a', 'd_sky': '#cfe6ea', 'd_monel': '#a3a79c', 'd_monel2': '#8f958b',
        'di_trav': '#ecdcb9', 'di_trav2': '#dcc79c', 'di_coff': '#c6ae80', 'di_floor': '#d8cdb8', 'di_floor2': '#bfb6a6', 'di_wall': '#e6dac2', 'di_map': '#8fb0b8', 'di_map2': '#c9b57e', 'di_lens': '#b9c4c2',
        'd_tusc': '#6d2a26', 'd_gold2': '#d9b24a', 'd_brun': '#1f2f2a', 'd_board': '#c9b48a'}
for k, v in DIO6.items():
    PALETTE[k] = _lin(v)


def arc(cx, z0, r, h, n=16, a0=0.0, a1=math.pi):
    """Points of a half-ellipse, left to right when a0 = pi: (cx + r cos a, z0 + h sin a)."""
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), z0 + h * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def quad(b, m, pts):
    f = b.bm.faces.new([b.bm.verts.new(p) for p in pts])
    f.material_index = b._mi(m)


def column(b, m, x, y, z0, z1, r, seg=12, cap=True, base=True):   # a plain Doric (or, with a bigger cap, Corinthian) column
    if base:
        b.boxz(m, x - r * 1.3, x + r * 1.3, y - r * 1.3, y + r * 1.3, z0, z0 + r * 0.45)
    b.cyl(m, (x, y, z0 + (r * 0.45 if base else 0)), (x, y, z1 - r * 0.9), r, r * 0.84, seg)
    if cap:
        b.cyl(m, (x, y, z1 - r * 0.95), (x, y, z1 - r * 0.45), r * 0.86, r * 1.25, seg)
        b.boxz(m, x - r * 1.35, x + r * 1.35, y - r * 1.35, y + r * 1.35, z1 - r * 0.45, z1)


def eagle(b, m, x, y, z, s, face=1):   # a stone eagle with half-folded wings, facing +X (face = 1)
    f = face
    b.box(m, x, y, z + 0.18 * s, 1.0 * s, 1.0 * s, 0.36 * s)
    b.ico(m, (x, y, z + 1.0 * s), 0.52 * s, 1, 0.8, 0.8, 1.35)
    b.ico(m, (x + 0.24 * s * f, y, z + 1.72 * s), 0.25 * s, 1)
    b.cyl(m, (x + 0.38 * s * f, y, z + 1.72 * s), (x + 0.66 * s * f, y, z + 1.62 * s), 0.11 * s, 0.01, 5)
    for w in (-1, 1):
        pts = [(0.0, 1.55), (0.55, 1.75), (1.05, 1.35), (1.0, 0.75), (0.7, 0.3), (0.3, 0.35)]
        poly = [(y + w * u * s, z + v * s) for u, v in pts]
        b.prism(m, poly if w > 0 else poly[::-1], x - 0.18 * s, x + 0.12 * s, axes='yzx')


@model('penn_eagle')
def m_penn_eagle():   # one of the station's big granite eagles, about 2 m, slung for the crane
    b = B('eagle')
    eagle(b, 'd_eagle', 0, 0, 0, 1.25)
    for a in (-1, 1):
        for c in (-1, 1):
            b.bar('d_steelk', (a * 0.6, c * 0.6, 0.0), (0, 0, 4.2), 0.07)
    b.done()


@model('dd1')
def m_dd1():   # the Pennsylvania's DD1 of 1910: two boxy electric halves, side rods and spoked drivers (about 20 m)
    b = B('loco')
    for s in (-1, 1):
        xa, xb = sorted((s * 0.25, s * 9.6))
        b.prism('tint', [(-1.45, 1.35), (1.45, 1.35), (1.45, 3.5), (1.0, 3.95), (-1.0, 3.95), (-1.45, 3.5)], xa, xb, axes='yzx')
        b.boxz('roofd', xa + 0.3, xb - 0.3, -0.95, 0.95, 3.93, 4.05)
        b.boxz('under', xa + 0.1, xb - 0.1, -1.3, 1.3, 0.75, 1.36)
        window_row(b, xa + 1.0, xb - 1.0, 2.35, 3.2, 1.45, 4, 'win', 0.9)
        for x in (2.6, 5.0):
            for y in (-1.02, 1.02):
                b.cyl('iron', (s * x, y - 0.08, 0.92), (s * x, y + 0.08, 0.92), 0.9, None, 14)
                b.cyl('steel', (s * x, y - 0.12, 0.92), (s * x, y + 0.12, 0.92), 0.22, None, 8)
        for x in (7.2, 8.7):
            for y in (-1.0, 1.0):
                b.cyl('iron', (s * x, y - 0.07, 0.46), (s * x, y + 0.07, 0.46), 0.45, None, 10)
        for y in (-1.24, 1.24):
            b.boxz('steel', *sorted((s * 1.2, s * 5.6)), y - 0.05, y + 0.05, 0.84, 1.0)
        b.boxz('d_win', s * 9.6 - 0.04, s * 9.6 + 0.04, -1.1, -0.35, 2.5, 3.25)
        b.boxz('d_win', s * 9.6 - 0.04, s * 9.6 + 0.04, 0.35, 1.1, 2.5, 3.25)
        b.cyl('d_bulb', (s * 9.6, 0, 3.6), (s * 9.85, 0, 3.6), 0.2, None, 8)
    b.boxz('under', -0.3, 0.3, -1.1, 1.1, 0.8, 3.4)
    b.done()


@model('gg1')
def m_gg1():   # the GG1 of 1935: a streamlined double-ender in Brunswick green with five gold stripes (about 24 m)
    b = B('loco')
    L = 12.1
    # cross-sections from the middle out to a nose: (x, half width at the sill, half width at the top, sill z, top z)
    S = [(0.0, 1.55, 1.3, 1.0, 4.45), (2.3, 1.55, 1.3, 1.0, 4.45), (2.75, 1.52, 1.0, 1.0, 3.5), (8.2, 1.42, 0.85, 1.0, 3.2), (11.0, 1.2, 0.62, 1.0, 2.85), (L, 0.72, 0.35, 1.05, 2.3)]
    for s in (-1, 1):
        rings = []
        for x, w0, w1, z0, z1 in S:
            ring = [(-w0, z0), (-w0, z0 + (z1 - z0) * 0.55), (-w1, z1 - 0.12), (-w1 * 0.55, z1), (w1 * 0.55, z1), (w1, z1 - 0.12), (w0, z0 + (z1 - z0) * 0.55), (w0, z0)]
            rings.append([b.bm.verts.new((s * x, y, z)) for y, z in ring])
        mi = b._mi('tint')
        for A, C2 in zip(rings, rings[1:]):
            for k in range(8):
                f = b.bm.faces.new([A[k], A[(k + 1) % 8], C2[(k + 1) % 8], C2[k]])
                f.material_index = mi
        f = b.bm.faces.new(rings[-1])
        f.material_index = mi
        for y in (-1, 1):   # five gold stripes sweeping along the side to the nose
            for j in range(5):
                z = 1.72 + j * 0.13
                for (xa, wa), (xb, wb) in zip([(0, 1.56), (2.6, 1.55), (8.2, 1.44), (10.6, 1.27)], [(2.6, 1.55), (8.2, 1.44), (10.6, 1.27), (11.7, 0.95)]):
                    b.bar('d_gold2', (s * xa, y * wa, z), (s * xb, y * wb, z), 0.055)
        for x in (0.75, 1.75):
            for y in (-1, 1):
                b.boxz('win', s * x - 0.36, s * x + 0.36, *sorted((y * 1.38, y * 1.6)), 3.0, 3.75)
        for y in (-0.55, 0.55):
            b.boxz('d_win', s * 2.42 - 0.12, s * 2.42 + 0.12, y - 0.36, y + 0.36, 3.65, 4.2)
        b.cyl('d_bulb', (s * (L - 0.35), 0, 2.3), (s * (L + 0.06), 0, 2.3), 0.2, None, 8)
        for x in (1.6, 3.8, 6.0):
            for y in (-1.02, 1.02):
                b.cyl('iron', (s * x, y - 0.08, 0.74), (s * x, y + 0.08, 0.74), 0.72, None, 12)
        for x in (8.4, 10.2):
            for y in (-1.0, 1.0):
                b.cyl('iron', (s * x, y - 0.07, 0.46), (s * x, y + 0.07, 0.46), 0.45, None, 10)
        b.boxz('under', *sorted((s * 0.2, s * 11.2)), -1.0, 1.0, 0.55, 1.02)
        b.bar('steel', (s * 5.4, -0.6, 3.35), (s * 7.6, 0, 3.75), 0.07)   # pantograph, folded
        b.bar('steel', (s * 5.4, 0.6, 3.35), (s * 7.6, 0, 3.75), 0.07)
    b.done()


@model('coach')
def m_coach():   # an all-steel passenger coach with a clerestory roof (the P70 of 1907 on), about 24 m
    b, L, W = B('car'), 23.6, 2.95
    b.boxz('tint', -L / 2, L / 2, -W / 2, W / 2, 1.05, 3.45)
    b.prism('roofd', [(-1.55, 3.45), (1.55, 3.45), (1.15, 3.75), (0.8, 3.82), (0.8, 4.2), (-0.8, 4.2), (-0.8, 3.82), (-1.15, 3.75)], -L / 2 - 0.1, L / 2 + 0.1, axes='yzx')
    window_row(b, -L / 2 + 1.9, L / 2 - 1.9, 2.15, 2.95, W / 2, 18, 'win', 0.42)
    b.boxz('under', -L / 2 + 0.2, L / 2 - 0.2, -W / 2 + 0.25, W / 2 - 0.25, 0.7, 1.05)
    for s in (-1, 1):
        b.boxz('under', s * (L / 2 - 3.9), s * (L / 2 - 1.1), -1.0, 1.0, 0.25, 0.75)
        for x in (1.6, 3.4):
            for y in (-1.02, 1.02):
                b.cyl('iron', (s * (L / 2 - x), y - 0.06, 0.45), (s * (L / 2 - x), y + 0.06, 0.45), 0.44, None, 9)
        b.boxz('door', s * L / 2 - 0.04, s * L / 2 + 0.04, -0.45, 0.45, 1.05, 3.1)
    b.done()


@model('mp54')
def m_mp54():   # the Long Island Rail Road's steel electric car with round "owl eye" end windows, about 19.6 m
    b, L, W = B('car'), 19.2, 2.95
    b.boxz('tint', -L / 2, L / 2, -W / 2, W / 2, 1.05, 3.4)
    b.prism('roofd', [(-1.52, 3.4), (1.52, 3.4), (1.2, 3.72), (0.6, 3.9), (-0.6, 3.9), (-1.2, 3.72)], -L / 2 - 0.05, L / 2 + 0.05, axes='yzx')
    window_row(b, -L / 2 + 1.7, L / 2 - 1.7, 2.1, 2.95, W / 2, 14, 'win', 0.42)
    b.boxz('under', -L / 2 + 0.2, L / 2 - 0.2, -W / 2 + 0.25, W / 2 - 0.25, 0.7, 1.05)
    for s in (-1, 1):
        for y in (-0.95, 0.95):
            b.cyl('d_win', (s * L / 2 - 0.05, y, 2.65), (s * L / 2 + 0.05, y, 2.65), 0.33, None, 12)
        b.boxz('door', s * L / 2 - 0.04, s * L / 2 + 0.04, -0.42, 0.42, 1.05, 3.05)
        b.cyl('d_bulb', (s * L / 2 - 0.05, 0, 3.55), (s * L / 2 + 0.16, 0, 3.55), 0.17, None, 8)
        for x in (1.7, 3.5):
            for y in (-1.02, 1.02):
                b.cyl('iron', (s * (L / 2 - x), y - 0.06, 0.45), (s * (L / 2 - x), y + 0.06, 0.45), 0.44, None, 9)
    b.done()


@model('crane')
def m_crane():   # a crawler crane with a lattice boom reaching along +X; the hook hangs at x = 21
    b = B('crane')
    for y in (-1.9, 1.9):
        b.boxz('iron', -2.8, 2.8, y - 0.45, y + 0.45, 0, 1.1)
    b.boxz('under', -2.2, 2.2, -1.5, 1.5, 0.9, 1.5)
    b.boxz('tint', -3.6, 2.2, -1.7, 1.7, 1.5, 4.0)
    b.boxz('win', 0.9, 2.26, -1.76, -0.3, 2.5, 3.7)
    b.boxz('roofd', -3.7, 2.3, -1.8, 1.8, 4.0, 4.25)
    p0, p1 = Vector((2.0, 0, 2.2)), Vector((21.0, 0, 34.0))
    n = 11
    for y, z in ((-0.7, 0), (0.7, 0), (-0.7, 1.3), (0.7, 1.3)):
        b.bar('tint', p0 + Vector((-z * 0.8, y, z * 0.5)), p1 + Vector((-z * 0.25, y * 0.4, z * 0.15)), 0.24)
    for i in range(n):
        a, c = p0.lerp(p1, i / n), p0.lerp(p1, (i + 1) / n)
        k0, k1 = 1 - 0.6 * i / n, 1 - 0.6 * (i + 1) / n
        for y in (-1, 1):
            b.bar('tint', a + Vector((0, 0.7 * y * k0, 0)), c + Vector((-1.04 * k1, 0.7 * y * k1, 0.65 * k1)), 0.13)
        b.bar('tint', a + Vector((0, -0.7 * k0, 0)), c + Vector((0, 0.7 * k1, 0)), 0.12)
    b.bar('d_steelk', (-3.0, 0, 4.2), p1, 0.1)
    b.done()


@model('dio_penn')
def m_dio_penn():
    """Pennsylvania Station as it stood from 1910 to 1963, sliced open just south of its centre line and seen from 31st Street.
    Street level is Z = 0. X runs east (32nd Street's line): Eighth Avenue at the left end, Seventh Avenue at the right.
    Parts named a1_ … a8_ come up in 1908–1910 and come down again in 1963–1966; the app lowers a ragged cutting height over each."""
    import random
    r = random.Random(1910)
    X0, X1, Y0, Y1, BOT = -142.0, 142.0, -17.0, 70.0, -18.0
    RAIL, PLAT, FLR, CEIL = -13.7, -12.5, -5.5, -6.3
    W0, W1 = -120.0, 120.0
    cloth = lambda i: CLOTHS[i % len(CLOTHS)]

    base = B('base')
    base.boxz('d_rock2', X0, X1, Y0, Y1, BOT, BOT + 0.6)
    base.boxz('d_rock', X0, X1, Y0, Y1, BOT + 0.6, RAIL - 0.3)
    for k in range(40):
        base.box('d_rock2', r.uniform(X0 + 6, X1 - 6), Y0 - 0.02, r.uniform(BOT + 1.2, RAIL - 0.9), r.uniform(4, 9), 0.1, 0.2, 0, r.uniform(-0.2, 0.2))
    base.boxz('d_ash', X0, X1, Y0, 24.0, RAIL - 0.3, RAIL - 0.12)          # ballast
    base.boxz('d_rock2', X0, X1, 24.0, Y1, RAIL - 0.3, CEIL)               # the far tracks are left in the dark
    for sx, x_in in ((-1, W0), (1, W1)):                                    # earth under the avenues, with the tunnels' mouths below
        xa, xb = sorted((sx * 142.0, x_in - sx * 1.2))
        base.boxz('d_rock', xa, xb, Y0, 24.0, CEIL - 1.2, -9.4 + 1.0)
        base.boxz('d_soil', xa, xb, Y0, Y1, CEIL - 0.1, -0.3)
        base.boxz('d_ash', xa, xb, Y0 - 0.05, 24.0, CEIL - 1.9, CEIL - 1.1)
    base.boxz('d_cut', W0, W1, Y0, Y1, CEIL, FLR - 0.02)                   # the floor everything stands on
    base.boxz('d_steelk', W0, W1, Y0 - 0.03, Y0 + 0.4, CEIL - 0.55, CEIL)
    base.boxz('d_asph', X0, W0 - 3.6, Y0, Y1, -0.3, 0.02)
    base.boxz('d_asph', W1 + 7.6, X1, Y0, Y1, -0.3, 0.02)
    base.boxz('d_walk', W0 - 6.2, W0, Y0, Y1, -0.3, 0.17)
    base.boxz('d_walk', W1, W1 + 8.4, Y0, Y1, -0.3, 0.17)
    for x, rad in ((-133, 0.5), (-126.5, 0.34), (126, 0.45), (131, 0.3)):
        base.cyl('d_iron', (x, Y0 - 0.12, -1.3), (x, Y0 + 0.4, -1.3), rad, None, 12)
        base.cyl('d_soil2', (x, Y0 - 0.16, -1.3), (x, Y0 + 0.4, -1.3), rad * 0.62, None, 12)
    for x in (133.2, 137.4, -133.6, -137.8):                                # streetcar tracks on the avenues
        for d in (-0.72, 0, 0.72):
            base.boxz('d_rail', x + d - 0.06, x + d + 0.06, Y0, Y1, 0.02, 0.05)
    for y in range(-12, 70, 13):
        for x in (W1 + 7.6, W0 - 5.4):
            base.cyl('d_iron', (x, y, 0.16), (x, y, 5.4), 0.13, 0.08, 6)
            for dy in (-0.75, 0.75):
                base.bar('d_iron', (x, y, 4.9), (x, y + dy, 5.2), 0.09)
                base.sphere('d_lamp', (x, y + dy, 5.55), 0.42, 8, 6)
    base.done()

    # ---- tracks and platforms, 45 feet down
    tr = B('tracks')
    P = [(Y0, -11.7), (-2.9, 3.1), (11.9, 17.9)]
    for y0, y1 in P:
        tr.boxz('di_floor2', W0 + 4, W1 - 4, y0, y1, RAIL - 0.1, PLAT)
        tr.boxz('d_white', W0 + 4, W1 - 4, y1 - 0.4, y1, PLAT, PLAT + 0.03)
        for i in range(24):
            x = W0 + 8 + i * 9.74
            yc = (y0 + y1) / 2 if y0 > Y0 else y0 + 0.5
            tr.boxz('d_steelk', x - 0.18, x + 0.18, yc - 0.18, yc + 0.18, PLAT, CEIL)
            tr.boxz('d_steelk', x - 0.5, x + 0.5, yc - 0.3, yc + 0.3, CEIL - 0.5, CEIL)
            if i % 2 == 0:
                tr.sphere('d_lamp', (x + 4.8, yc, CEIL - 0.7), 0.3, 8, 5)
    TR = (-9.4, -5.2, 5.4, 9.6)
    for y in TR:
        for d in (-0.72, 0.72):
            tr.boxz('d_rail', X0, X1, y + d - 0.07, y + d + 0.07, RAIL - 0.12, RAIL)
        for i in range(142):
            tr.boxz('d_wood', X0 + 0.5 + i * 2.0, X0 + 0.95 + i * 2.0, y - 1.3, y + 1.3, RAIL - 0.16, RAIL - 0.08)
    for x in range(-114, 118, 12):                                          # rows of columns between the tracks
        tr.boxz('d_steelk', x - 0.2, x + 0.2, -7.5, -7.1, RAIL, CEIL)
        tr.boxz('d_steelk', x - 0.2, x + 0.2, 7.3, 7.7, RAIL, CEIL)
    def flight(b, m, x0, z0, x1, z1, y0, y1, rail=True):                     # a flight of steps
        n = max(4, int(abs(z0 - z1) / 0.36))
        for i in range(n):
            xa, xb = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            zt = z0 + (z1 - z0) * (i + (1 if z1 < z0 else 0)) / n
            b.boxz(m, min(xa, xb), max(xa, xb), y0, y1, min(z0, z1) - 0.0 if m.startswith('di_') else zt - 0.5, zt)
        if rail:
            for y in (y0, y1):
                b.bar('d_steelk', (x0, y, z0 + 0.95), (x1, y, z1 + 0.95), 0.1)
                b.bar('d_steelk', (x0, y, z0 - 0.35), (x1, y, z1 - 0.35), 0.3)
    STAIRS = [(-68, -54), (-42, -28), (-40, -54)]                           # concourse stairs down to the front platform
    flight(tr, 'd_steelk2', -66, FLR, -54, PLAT, -16.2, -13.4)
    flight(tr, 'd_steelk2', -28, FLR, -40, PLAT, -16.2, -13.4)
    flight(tr, 'd_steelk2', -60, FLR, -48, PLAT, -1.6, 1.8)
    tr.done()
    fl = B('floor')                                                         # the waiting-room and concourse floor
    fl.boxz('di_floor', -18, 120, Y0 + 0.02, 66, FLR - 0.02, FLR)
    for i in range(6):
        for j in range(12):
            if (i + j) % 2 == 0:
                fl.boxz('di_floor2', -16 + i * 5.4, -16 + (i + 1) * 5.4, -16 + j * 5.33, -16 + (j + 1) * 5.33, FLR, FLR + 0.02)
    fl.boxz('di_lens', -76, -18, Y0 + 0.02, 48, FLR - 0.02, FLR)            # glass-block lights in the concourse floor
    for i in range(15):
        fl.boxz('d_steelk2', -76 + i * 4.14 - 0.09, -76 + i * 4.14 + 0.09, Y0, 48, FLR, FLR + 0.03)
    for j in range(17):
        fl.boxz('d_steelk2', -76, -18, -16 + j * 4 - 0.09, -16 + j * 4 + 0.09, FLR, FLR + 0.03)
    fl.boxz('di_floor', -120, -76, Y0 + 0.02, 66, FLR - 0.02, FLR)
    for xa, xb, ya, yb in ((-66.5, -54.5, -16.4, -13.2), (-40, -28, -16.4, -13.2), (-60.5, -49, -1.8, 2.0)):   # stairwells, with railings
        fl.boxz('under', xa, xb, ya, yb, FLR, FLR + 0.05)
        for y in (ya, yb):
            fl.bar('d_steelk', (xa, y, FLR + 1.0), (xb, y, FLR + 1.0), 0.1)
            for i in range(5):
                x = xa + (xb - xa) * i / 4
                fl.bar('d_steelk', (x, y, FLR), (x, y, FLR + 1.0), 0.08)
        fl.boxz('d_steelk', xa + 1, xa + 1.2, (ya + yb) / 2 - 1.3, (ya + yb) / 2 + 1.3, FLR + 2.2, FLR + 3.2)   # the gate's train board
        fl.boxz('d_white', xa + 0.95, xa + 1.0, (ya + yb) / 2 - 1.1, (ya + yb) / 2 + 1.1, FLR + 2.35, FLR + 3.05)
        for s in (-1.3, 1.3):
            fl.bar('d_steelk', (xa + 1.1, (ya + yb) / 2 + s, FLR), (xa + 1.1, (ya + yb) / 2 + s, FLR + 3.2), 0.12)
    fl.done()

    # ---- the main waiting room: three groin-vaulted bays, 150 ft high, after the Baths of Caracalla (two bays are shown)
    RX, ZS, H = 16.4, 21.4, 16.8
    BAYS = [(-16.0, 16.0), (16.0, 48.0)]
    OUT = 17.8
    vt = B('a3_vault')
    n = 26
    for ya, yb in BAYS:
        ym, ry = (ya + yb) / 2, (yb - ya) / 2
        def z(u, v):
            return ZS + H * max(math.sqrt(max(0, 1 - u * u)), math.sqrt(max(0, 1 - v * v)))
        G = [[vt.bm.verts.new((RX * math.sin(math.pi / 2 * (2 * i / n - 1)), ym + ry * math.sin(math.pi / 2 * (2 * j / n - 1)), z(math.sin(math.pi / 2 * (2 * i / n - 1)), math.sin(math.pi / 2 * (2 * j / n - 1))))) for j in range(n + 1)] for i in range(n + 1)]
        mr, mc = vt._mi('di_trav'), vt._mi('di_coff')
        for i in range(n):
            for j in range(n):
                f = vt.bm.faces.new([G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]])
                edge = abs(i - j) <= 0 or abs(i + j - n + 1) <= 0
                f.material_index = mr if edge or i % 2 == 0 or j % 2 == 0 or i in (0, n - 1) or j in (0, n - 1) else mc
    main = [(-OUT - 0.7, 39.7), (0, 46.6), (OUT + 0.7, 39.7), (OUT + 0.7, 39.0), (0, 45.8), (-OUT - 0.7, 39.0)]
    vt.prism('d_monel', main, Y0, 49.4, axes='xzy')
    for ya, yb in BAYS:
        ym = (ya + yb) / 2
        vt.prism('d_monel', [(ym - 16, 39.2), (ym, 45.7), (ym + 16, 39.2), (ym + 16, 38.7), (ym, 45.0), (ym - 16, 38.7)], -OUT - 0.7, OUT + 0.7, axes='yzx')
    for i in range(33):                                                      # standing seams on the roof
        y = Y0 + 1 + i * 2.0
        for s in (-1, 1):
            vt.bar('d_monel2', (0, y, 46.66), (s * (OUT + 0.6), y, 39.76), 0.12)
    ring = [(-OUT, 21.0), (-OUT, 39.4), (0, 46.0), (OUT, 39.4), (OUT, 21.0), (RX, 21.0)] + arc(0, ZS, RX, H, 24)[0:] + [(-RX, 21.0)]
    vt.prism('d_cut', ring, Y0 - 0.02, Y0 + 0.7, axes='xzy')
    vt.done()

    wl = B('a4_hall')
    for s in (-1, 1):                                                        # side walls: big arched openings below, thermal windows above
        xa, xb = sorted((s * RX, s * OUT))
        for k, (ya, yb) in enumerate(BAYS):
            ym = (ya + yb) / 2
            aw, ah = (6.4, 12.4) if (s < 0 or k == 0) else (0, 0)
            low = [(ya, FLR), (ya, ZS), (yb, ZS), (yb, FLR)]
            if aw:
                low += [(ym + aw, FLR), (ym + aw, FLR + ah - aw)] + arc(ym, FLR + ah - aw, aw, aw, 10)[1:-1] + [(ym - aw, FLR + ah - aw), (ym - aw, FLR)]
            wl.prism('di_wall', low[::-1], xa, xb, axes='yzx')
            up = [(ya, ZS), (ya, 39.2), (ym, 44.9), (yb, 39.2), (yb, ZS)] + arc(ym, ZS, 14.4, 15.0, 18)
            wl.prism('d_pink', up[::-1], *( (xa + 0.35, xb) if s > 0 else (xa, xb - 0.35)), axes='yzx')
            inn = [(ya, ZS), (ya, ZS + 17.4), (yb, ZS + 17.4), (yb, ZS)] + arc(ym, ZS, 14.4, 15.0, 18)
            wl.prism('di_trav2', inn[::-1], *((xa, xa + 0.35) if s > 0 else (xb - 0.35, xb)), axes='yzx')
            for dy in (-4.9, 4.9):                                           # the two stone mullions of each thermal window
                wl.boxz('di_trav', xa + 0.2, xb - 0.2, ym + dy - 0.55, ym + dy + 0.55, ZS, ZS + 13.8)
            wl.boxz('di_trav', xa + 0.2, xb - 0.2, ym - 14, ym + 14, ZS - 0.2, ZS + 0.5)
            fx = s * (RX - 0.12)                                              # the wall panels: great maps painted by Jules Guerin
            for dy, wd in ((-11.4, 3.2), (11.4, 3.2)):
                wl.boxz('di_map', *sorted((fx, s * RX)), ym + dy - wd, ym + dy + wd, 9.8, 17.6)
                for q in range(5):
                    wl.box('di_map2', fx - s * 0.02, ym + dy + r.uniform(-2, 2), r.uniform(11, 16.6), 0.1, r.uniform(1.2, 3.0), r.uniform(0.8, 2.0))
            wl.boxz('di_trav2', *sorted((s * (RX - 0.7), s * RX)), ya, yb, 18.6, 19.6)
            wl.boxz('di_trav2', *sorted((s * (RX - 0.5), s * RX)), ya, yb, 7.6, 8.3)
        for y in (-16.0, 16.0, 48.0):                                        # the great Corinthian columns and their blocks of entablature
            if y > -16:
                yy = y - (1.8 if y > 40 else 0)
                x = s * (RX - 1.9)
                wl.boxz('di_trav2', x - 1.7, x + 1.7, yy - 1.7, yy + 1.7, FLR, FLR + 2.6)
                wl.cyl('di_trav', (x, yy, FLR + 2.6), (x, yy, 14.4), 1.22, 1.05, 14)
                wl.cyl('di_trav2', (x, yy, 14.4), (x, yy, 16.8), 1.05, 1.6, 10)
                wl.boxz('di_trav2', x - 1.75, x + 1.75, yy - 1.75, yy + 1.75, 16.8, 17.3)
                wl.boxz('di_trav', *sorted((s * RX, x - s * 1.8)), yy - 1.8, yy + 1.8, 17.3, ZS)
            if y > -16:
                wl.boxz('d_pink', *sorted((s * OUT, s * (OUT + 1.3))), y - 1.7, y + 1.7, 20.8, 38.4)   # buttresses outside
    north = [(-OUT, FLR), (-OUT, 39.4), (0, 46.0), (OUT, 39.4), (OUT, FLR), (RX, FLR), (RX, ZS)] + arc(0, ZS, RX * 0.88, H * 0.88, 18) + [(-RX, ZS), (-RX, FLR)]
    wl.prism('d_pink', north, 48.4, 49.2, axes='xzy')
    wl.boxz('di_wall', -RX, RX, 48.0, 49.0, FLR, ZS)
    wl.prism('di_trav2', [(-RX, ZS), (-RX, ZS + 17)] + [(RX, ZS + 17), (RX, ZS)] + arc(0, ZS, RX * 0.88, H * 0.88, 18), 48.0, 48.4, axes='xzy')
    for dx in (-4.9, 4.9):
        wl.boxz('di_trav', dx - 0.55, dx + 0.55, 48.0, 49.1, ZS, ZS + 13.6)
    wl.boxz('di_map', -5.6, 5.6, 47.86, 48.0, 9.4, 17.8)
    for q in range(9):
        wl.box('di_map2', r.uniform(-4, 4), 47.84, r.uniform(10.6, 16.8), r.uniform(1.2, 3.4), 0.1, r.uniform(0.8, 2.2))
    wl.boxz('di_trav2', -RX, RX, 47.3, 48.0, 18.6, 19.6)
    wl.boxz('di_trav2', -RX, RX, 47.5, 48.0, 7.6, 8.3)
    arch_wall(wl, 'under', -14, 14, 47.99, FLR, FLR, 5, 3.6, 8.0, 0.1, -1)
    for s in (-1, 1):                                                        # the cut faces of the walls
        wl.boxz('d_cut', *sorted((s * RX, s * OUT)), Y0 - 0.02, Y0 + 1.0, FLR, 21.0)
    for y in (-9, 9, 25, 40):                                                # bronze lamp standards
        for x in (-8.5, 8.5):
            wl.cyl('d_iron', (x, y, FLR), (x, y, FLR + 6.4), 0.2, 0.12, 8)
            wl.cyl('d_iron', (x, y, FLR), (x, y, FLR + 0.7), 0.7, 0.4, 8)
            for a in range(5):
                aa = a * math.pi * 2 / 5
                wl.sphere('d_lamp', (x + 0.85 * math.cos(aa), y + 0.85 * math.sin(aa), FLR + 6.6), 0.33, 7, 5)
            wl.sphere('d_lamp', (x, y, FLR + 7.4), 0.42, 8, 6)
    for x in (-10.5, 10.5):                                                  # ticket offices along the sides
        wl.boxz('d_wood', x - 1.6, x + 1.6, 20, 44, FLR, FLR + 3.4)
        for j in range(8):
            wl.boxz('d_shop', *sorted((x - math.copysign(1.62, x), x - math.copysign(1.7, x))), 21 + j * 2.9, 22.7 + j * 2.9, FLR + 1.2, FLR + 2.7)
    wl.boxz('d_wood', -2.2, 2.2, 1.0, 5.4, FLR, FLR + 1.3)                   # the information desk
    wl.boxz('d_white', -1.6, 1.6, 1.6, 4.8, FLR + 2.6, FLR + 3.3)
    for a in (-1.5, 1.5):
        for c in (1.7, 4.7):
            wl.bar('d_iron', (a, c, FLR + 1.3), (a, c, FLR + 2.6), 0.12)
    wl.done()

    # ---- the concourse: glass vaults on bare steel
    CX = [-76.0, -60.0, -34.0, -18.0]
    ZC = [(6.0, 8.2), (6.0, 14.2), (6.0, 8.2)]
    st = B('a5_steel')
    gl = B('a2_glass')
    ROWS = [-16.2, 0.0, 16.0, 32.0, 47.6]
    for yi, y in enumerate(ROWS):
        for x in CX:                                                         # lattice columns
            hw = 0.55
            for dx in (-hw, hw):
                for dy in (-hw, hw):
                    st.bar('d_steelk', (x + dx, y + dy, FLR), (x + dx, y + dy, 6.6), 0.16)
            m = 6
            for i in range(m):
                za, zb = FLR + 12.1 * i / m, FLR + 12.1 * (i + 1) / m
                st.bar('d_steelk2', (x - hw, y - hw, za), (x + hw, y - hw, zb), 0.09)
                st.bar('d_steelk2', (x + hw, y - hw, za), (x - hw, y - hw, zb), 0.09)
                st.bar('d_steelk2', (x + hw, y - hw, za), (x + hw, y + hw, zb), 0.09)
            st.boxz('d_steelk', x - 0.8, x + 0.8, y - 0.8, y + 0.8, FLR, FLR + 0.7)
        for (xa, xb), (z0, hh) in zip(zip(CX, CX[1:]), ZC):                   # the big latticed arches
            cx, rr = (xa + xb) / 2, (xb - xa) / 2
            nn = 18 if hh > 10 else 12
            A1, A2 = arc(cx, z0, rr, hh, nn), arc(cx, z0, rr - 1.15, hh - 1.15, nn)
            for i in range(nn):
                st.bar('d_steelk', (A1[i][0], y, A1[i][1]), (A1[i + 1][0], y, A1[i + 1][1]), 0.26)
                st.bar('d_steelk', (A2[i][0], y, A2[i][1]), (A2[i + 1][0], y, A2[i + 1][1]), 0.2)
                a, c = (A1[i], A2[i + 1]) if i % 2 else (A2[i], A1[i + 1])
                st.bar('d_steelk2', (a[0], y, a[1]), (c[0], y, c[1]), 0.12)
    for (xa, xb), (z0, hh) in zip(zip(CX, CX[1:]), ZC):
        cx, rr = (xa + xb) / 2, (xb - xa) / 2
        nn = 14 if hh > 10 else 10
        A = arc(cx, z0, rr, hh, nn)
        for k in range(16):                                                  # light ribs between them
            y = -16.2 + k * 4.0 + 2.0
            for i in range(nn):
                st.bar('d_steelk2', (A[i][0], y, A[i][1]), (A[i + 1][0], y, A[i + 1][1]), 0.12)
        for i in range(1, nn):
            st.bar('d_steelk2', (A[i][0], Y0 + 0.4, A[i][1]), (A[i][0], 47.6, A[i][1]), 0.12)
        for i in range(nn):
            quad(gl, 'd_sky', [(A[i][0], Y0 + 0.1, A[i][1] + 0.12), (A[i + 1][0], Y0 + 0.1, A[i + 1][1] + 0.12), (A[i + 1][0], 47.9, A[i + 1][1] + 0.12), (A[i][0], 47.9, A[i][1] + 0.12)])
        quad(gl, 'd_sky', [(x, 47.9, zz) for x, zz in arc(cx, z0, rr, hh, nn)])
    for x in CX:
        st.boxz('d_steelk', x - 0.35, x + 0.35, Y0 + 0.2, 48, 5.6, 6.5)
    for x in (-72, -50, -44, -22):                                           # clocks and hanging lamps
        st.bar('d_steelk', (x, 8, 5.5), (x, 8, 1.6), 0.08)
        st.sphere('d_lamp', (x, 8, 1.3), 0.5, 8, 6)
        st.bar('d_steelk', (x, 24, 5.5), (x, 24, 1.6), 0.08)
        st.sphere('d_lamp', (x, 24, 1.3), 0.5, 8, 6)
    for x in (-47.0,):
        st.cyl('d_white', (x, -0.5, 3.4), (x, -0.95, 3.4), 1.5, None, 18)
        st.cyl('d_steelk', (x, -0.4, 3.4), (x, -0.55, 3.4), 1.75, None, 18)
        st.boxz('d_steelk', x - 0.06, x + 0.06, -1.0, -0.95, 3.4, 4.5)
        st.boxz('d_steelk', x, x + 0.8, -1.0, -0.95, 3.34, 3.46)
        st.bar('d_steelk', (x, -0.5, 5.0), (x, -0.5, 19.0), 0.1)
    st.done()
    for s in (-1, 1):                                                        # glass in the waiting room's thermal windows
        for ya, yb in BAYS:
            ym = (ya + yb) / 2
            quad(gl, 'd_sky', [(s * (RX + 0.7), y, zz) for y, zz in arc(ym, ZS, 14.4, 15.0, 18)])
    quad(gl, 'd_sky', [(x, 48.7, zz) for x, zz in arc(0, ZS, RX * 0.88, H * 0.88, 18)])
    for s in (-1, 1):
        for ya, yb in BAYS:
            ym = (ya + yb) / 2
            for zz in (ZS + 4, ZS + 8, ZS + 12):
                hw = 14.4 * math.sqrt(max(0, 1 - ((zz - ZS) / 15.0) ** 2))
                gl.boxz('d_steelk2', s * (RX + 0.7) - 0.07, s * (RX + 0.7) + 0.07, ym - hw, ym + hw, zz - 0.09, zz + 0.09)
            for q in range(-8, 9):
                y = q * 1.63
                zt = 15.0 * math.sqrt(max(0, 1 - (y / 14.4) ** 2))
                if zt > 1:
                    gl.boxz('d_steelk2', s * (RX + 0.7) - 0.06, s * (RX + 0.7) + 0.06, ym + y - 0.07, ym + y + 0.07, ZS, ZS + zt)
    for x0, x1 in ((40.0, 112.0),):                                          # the skylight over the shopping arcade
        gl.prism('d_sky', [(-5.0, 21.2), (5.0, 21.2), (0, 24.4)], x0, x1, axes='yzx')
        for i in range(25):
            x = x0 + 72 * i / 24
            for s in (-1, 1):
                gl.bar('d_steelk2', (x, s * 5.05, 21.25), (x, 0, 24.5), 0.12)
    gl.done()

    # ---- the wings: offices, shops and waiting rooms on several floors, open at the cut
    def wing(b, xa, xb, levels, back, seed, shops):
        rr = random.Random(seed)
        b.boxz('di_wall', xa, xb, back, back + 0.5, FLR, 20.4)
        for z0, z1 in levels:
            b.boxz('d_cut', xa, xb, Y0 - 0.02, back, z1, z1 + 0.55)
            b.boxz('di_floor', xa + 0.3, xb - 0.3, Y0, back, z0, z0 + 0.06)
            k = max(2, int(round((xb - xa) / rr.choice((8.0, 9.5, 11.0)))))
            for i in range(k + 1):
                x = xa + (xb - xa) * i / k
                b.boxz('d_cut', x - 0.28, x + 0.28, Y0 - 0.02, back, z0, z1)
            for i in range(k):
                xl, xr = xa + (xb - xa) * i / k + 0.5, xa + (xb - xa) * (i + 1) / k - 0.5
                xm = (xl + xr) / 2
                b.sphere('d_lamp', (xm, (Y0 + back) / 2, z1 - 0.7), 0.36, 8, 5)
                b.bar('d_iron', (xm, (Y0 + back) / 2, z1 - 0.5), (xm, (Y0 + back) / 2, z1), 0.06)
                kind = rr.choice('abcd')
                b.boxz(rr.choice(('di_wall', 'd_aw2', 'di_trav2', 'd_gtile2')), xl, xr, back - 0.12, back - 0.02, z0 + 0.1, z0 + (z1 - z0) * 0.45)
                if z0 == 0.0 and shops:
                    b.boxz('d_shop', xl + 0.4, xr - 0.4, back - 0.2, back - 0.1, 0.7, 4.0)
                    b.boxz('d_wood', xl + 0.6, xr - 0.6, Y0 + 3.0, Y0 + 3.9, 0.06, 1.1)
                    for q in range(6):
                        b.boxz(cloth(q + i), xl + 0.8 + q * 1.05, xl + 1.4 + q * 1.05, Y0 + 3.1, Y0 + 3.7, 1.1, 1.35 + 0.2 * (q % 3))
                    figure(b, xm, Y0 + 5.0, 0.06, cloth(i), 1.0, False)
                elif z0 < -1:
                    for q in range(5):
                        b.box(('d_wood', 'd_brown1', 'd_aw4', 'd_plank')[q % 4], xl + 1 + q * 1.5, Y0 + 2 + rr.uniform(0, 4), z0 + 0.5, 1.1, 0.8, 1.0)
                else:
                    for q in range(2 if kind != 'd' else 3):
                        x = xl + 1.4 + q * 2.8
                        if x < xr - 1:
                            b.boxz('d_wood', x - 0.8, x + 0.8, Y0 + 2.6, Y0 + 3.5, z0 + 0.72, z0 + 0.82)
                            b.boxz('d_wood', x - 0.7, x + 0.7, Y0 + 2.7, Y0 + 3.4, z0 + 0.06, z0 + 0.72)
                            figure(b, x, Y0 + 4.2, z0 + 0.06, cloth(i + q * 3 + int(z0)), 1.0, True)
                    for q in range(3):
                        b.boxz('d_win', xl + 0.8 + q * 2.6, xl + 2.2 + q * 2.6, back - 0.18, back - 0.1, z0 + 1.6, z1 - 1.0) if xl + 2.2 + q * 2.6 < xr else None
        b.boxz('d_cut', xa, xb, Y0 - 0.02, back, 20.4, 21.0)

    LV = [(FLR, -0.55), (0.0, 6.4), (6.95, 13.2), (13.75, 20.4)]
    we = B('a6_west')
    wing(we, -119.4, -76.6, LV, -7.4, 8, False)
    we.boxz('d_cut', W0, -119.4, Y0 - 0.02, Y0 + 1, FLR, 21.0)
    we.boxz('d_cut', -76.6, -75.8, Y0 - 0.02, Y0 + 1, FLR, 21.0)
    we.boxz('d_pink', W0, -75.8, -7.0, 66, FLR, 20.6)                        # solid behind
    we.boxz('d_pink', W0, W0 + 0.8, Y0 + 0.9, -7, FLR, 20.6)
    we.boxz('d_pink', -76.6, -75.8, Y0 + 0.9, -7, FLR, 20.6)
    we.boxz('d_pink', -76, -17.8, 48.4, 66, FLR, 20.6)                       # the 33rd Street side
    ea = B('a7_east')
    wing(ea, 35.0, 114.6, LV, -7.4, 5, True)
    ea.boxz('d_pink', 34.4, 116.4, -7.0, 66, FLR, 20.6)
    ea.boxz('d_pink', -17.8, 34.4, 49.2, 66, FLR, 20.6)
    ea.boxz('d_cut', 34.4, 35.2, Y0 - 0.02, 7.6, FLR, 21.0)
    # the hall at the end of the arcade, with the grand stairway down to the waiting room
    ea.boxz('di_wall', 17.8, 34.4, 7.6, 49.4, FLR, 20.6)
    ea.boxz('d_cut', 17.8, 34.4, Y0 - 0.02, 7.6, 16.4, 17.2)
    ea.boxz('d_roofl', 17.8, 34.4, Y0, 7.6, 17.2, 17.3)
    ea.boxz('di_trav2', 17.8, 34.4, 7.2, 7.7, 13.6, 14.6)
    for i in range(16):
        ea.boxz('di_trav', 19.0 + i * 0.72, 34.4, -5.4, 5.8, FLR, FLR + 5.5 * (i + 1) / 16)
    for y0, y1 in ((-6.6, -5.4), (5.8, 7.0)):
        ea.prism('di_trav2', [(18.6, FLR), (30.6, FLR), (34.4, FLR), (34.4, 1.2), (30.6, 1.2), (18.6, FLR + 1.2)], y0, y1, axes='xzy')
    ea.boxz('di_floor', 30.6, 34.4, Y0 + 0.5, 7.6, -0.4, 0.02)
    for x in (19.6, 32.8):
        column(ea, 'di_trav', x, 6.3 if x < 30 else 6.6, 1.2 if x > 30 else FLR + 1.2, 13.6, 0.62, 10)
    ea.boxz('di_trav2', 26.2, 27.8, 6.6, 7.6, 2.4, 3.6)                       # Alexander Cassatt's statue in its niche
    figure(ea, 27.0, 6.9, 3.6, 'd_iron', 1.5, False)
    ea.boxz('d_roofl', 34.4, 116.4, Y0 + 0.3, 66, 21.0, 21.15)
    ea.boxz('d_pink2', 34.4, 116.4, 65.6, 66.6, 20.2, 21.9)
    ea.boxz('d_roofl', -17.8, 34.4, 49.3, 66, 20.6, 20.8)
    we.boxz('d_roofl', W0, -75.8, Y0 + 0.3, 66, 21.0, 21.15)
    we.boxz('d_roofl', -76, -17.8, 48.4, 66, 20.6, 20.8)
    we.boxz('d_pink2', W0 - 0.6, -17.8, 65.6, 66.6, 20.2, 21.9)
    we.boxz('d_pink2', W0 - 0.7, W0 + 0.5, Y0, 66, 20.0, 21.9)
    we.boxz('d_pink2', W0 - 0.35, W0, Y0, 66, 11.9, 13.1)
    for i in range(17):                                                       # Eighth Avenue: pilasters and windows
        y = -14.6 + i * 4.9
        we.boxz('d_pink', W0 - 0.4, W0, y - 0.7, y + 0.7, 0.4, 12.0)
        we.boxz('d_win', W0 - 0.12, W0, y + 1.5, y + 3.4, 1.4, 5.0)
        we.boxz('d_win', W0 - 0.12, W0, y + 1.5, y + 3.4, 6.4, 10.4)
        we.boxz('d_win', W0 - 0.12, W0, y + 1.6, y + 3.3, 14.2, 18.4)
    rs = random.Random(3)
    for b2, xs, ys in ((ea, (46, 60, 74, 88, 102), (16, 34, 52)), (we, (-108, -92), (6, 26, 46))):   # roof: light courts, skylights, vents
        for x in xs:
            for y in ys:
                b2.boxz('d_pink2', x - 5, x + 5, y - 5.6, y + 5.6, 21.1, 21.9)
                b2.boxz('under', x - 4.4, x + 4.4, y - 5.0, y + 5.0, 21.9, 21.95)
                b2.boxz('d_win', x - 3.4, x + 3.4, y - 4, y + 4, 21.95, 22.0)
            b2.boxz('d_steelk2', x + 5.8, x + 7.4, ys[0] + 6.4, ys[0] + 8, 21.1, 22.9)
    we.done()
    ea.done()

    # ---- Seventh Avenue: the granite colonnade, 35-foot Doric columns, with the clock over the middle door
    fr = B('a8_front')
    FX = 116.4
    fr.boxz('d_pink', FX, FX + 1.6, Y0 + 0.9, 50.0, 0, 15.2)
    fr.boxz('d_pink', FX, FX + 1.6, 63.0, 66, 0, 15.2)
    fr.boxz('d_pink', FX, FX + 1.6, 50.0, 63.0, 10.6, 15.2)
    fr.boxz('d_cut', FX, FX + 1.6, Y0 - 0.02, Y0 + 1.0, FLR, 21.0)
    fr.boxz('d_cut', FX, W1, Y0 - 0.02, Y0 + 1.0, FLR, 0.8)
    fr.boxz('under', FX - 0.5, FX + 0.1, 50.0, 63.0, 0.2, 10.6)               # the carriage drive at the 33rd Street corner
    fr.boxz('d_pink2', FX, W1 + 3.2, Y0, 50, 0, 0.8)                          # steps and platform
    fr.boxz('d_pink2', W1 + 3.2, W1 + 3.9, Y0, 50, 0, 0.45)
    fr.boxz('d_pink2', FX, W1 + 3.2, 63, 66.4, 0, 0.8)
    ys = [-14.2, -8.6, -3.4, 3.4, 8.6, 14.2] + [18.9 + i * 4.55 for i in range(7)] + [49.4, 53.2, 59.8, 63.6]
    for y in ys:
        column(fr, 'd_pink', W1 + 1.6, y, 0.8, 11.5, 0.74, 14)
    for y in (-14.2, -8.6, 8.6, 14.2, 49.4, 63.6):                            # a second row deepens the pavilions
        column(fr, 'd_pink', W1 - 1.2, y, 0.8, 11.5, 0.7, 10)
    fr.boxz('d_pink', FX + 1.6, W1 + 2.7, Y0, 66.2, 11.5, 13.6)
    for i in range(32):                                                       # triglyphs
        fr.boxz('d_pink2', W1 + 2.7, W1 + 2.82, -16.2 + i * 2.6 - 0.45, -16.2 + i * 2.6 + 0.45, 12.4, 13.5)
    fr.boxz('d_pink2', FX, W1 + 3.5, Y0, 66.8, 13.6, 14.7)
    fr.boxz('d_pink', FX, W1 + 0.6, Y0, 66.2, 14.7, 20.0)                      # the attic storey
    fr.boxz('d_pink2', FX, W1 + 1.2, Y0, 66.6, 20.0, 21.2)
    for y in [y for y in ys if not -4 < y < 4]:
        fr.boxz('d_win', W1 + 0.6, W1 + 0.72, y - 0.9 + 2.2, y + 0.9 + 2.2, 15.9, 18.8)
    fr.boxz('d_pink', FX + 0.8, W1 + 2.0, -10.4, 10.4, 14.7, 22.6)              # the central block, a little taller
    fr.boxz('d_pink2', FX + 0.4, W1 + 2.6, -10.9, 10.9, 22.6, 23.8)
    fr.boxz('d_pink', FX + 0.8, W1 + 2.0, 47.4, 66.2, 14.7, 21.8)
    fr.boxz('d_pink2', FX + 0.4, W1 + 2.5, 47.0, 66.7, 21.8, 22.9)
    for y in ys[1:-4]:
        fr.boxz('d_shop', FX + 1.6, FX + 1.72, y + 0.9, y + 3.6, 1.0, 5.6) if y > 4 or y < -4 else None
        fr.boxz('d_win', FX + 1.6, FX + 1.72, y + 1.1, y + 3.4, 7.0, 10.2)
    arch_wall_x(fr, 'd_shop', -5.4, 5.4, FX + 1.6, 0.9, 3, 2.7, 7.6, 0.14, 1)    # the three doors to the arcade
    letters(fr, 'd_pink2', 'PENNSYLVANIA  STATION', 0, 0, 0, 1.0) if False else None
    fr.done()

    cl = B('a1_eagles')                                                        # clock, Day and Night, and the granite eagles
    cx = W1 + 2.0
    cl.cyl('d_pink2', (cx, 0, 18.6), (cx + 0.5, 0, 18.6), 2.0, None, 22)
    cl.cyl('d_lamp', (cx + 0.5, 0, 18.6), (cx + 0.62, 0, 18.6), 1.5, None, 22)
    cl.bar('d_iron', (cx + 0.7, 0, 18.6), (cx + 0.7, 0, 19.75), 0.14)
    cl.bar('d_iron', (cx + 0.7, 0, 18.6), (cx + 0.7, 0.8, 18.6), 0.16)
    for s in (-1, 1):                                                          # Day looks out; Night's head is bowed under her cloak
        cl.lathe('d_pink2', [(0.85, 15.2), (0.75, 17.0), (0.48, 18.6), (0.6, 19.6), (0.25, 20.3)], 9, cx + 0.7, s * 3.0)
        cl.ico('d_pink2', (cx + 0.75 + (0.18 if s < 0 else 0), s * 3.0, 20.55 - (0.15 if s < 0 else 0)), 0.36, 1)
        cl.bar('d_pink2', (cx + 0.7, s * 2.6, 19.5), (cx + 0.7, s * 1.7, 18.2), 0.3)
        eagle(cl, 'd_pink2', cx + 0.5, s * 4.7, 15.0, 0.95)
        for y in (6.6, 9.4):
            eagle(cl, 'd_pink2', W1 + 1.0, s * y, 23.8, 1.35)
    for y in (49.4, 63.6, 56.5):
        eagle(cl, 'd_pink2', W1 + 1.0, y, 22.9, 1.3)
    cl.done()

    # ---- the subways that came later: the IRT under Seventh Avenue (1917), the IND under Eighth (1932)
    for nm, x0, x1, tile in (('s1_irt', 127.0, 140.5, 'd_blue'), ('s2_ind', -140.5, -127.0, 'd_red')):
        s = B(nm)
        s.boxz('di_wall', x0, x1, Y0 - 0.06, Y0 + 12, -5.6, -5.1)
        s.boxz('d_ash', x0 - 0.5, x1 + 0.5, Y0 - 0.08, Y0 + 12, -2.3, -1.7)
        s.boxz('d_ash', x0 - 0.5, x1 + 0.5, Y0 - 0.08, Y0 + 12, -6.2, -5.6)
        for x in (x0 - 0.5, x1):
            s.boxz('d_ash', x, x + 0.5, Y0 - 0.08, Y0 + 12, -5.6, -2.3)
        s.boxz('under', x0, x1, Y0 - 0.02, Y0 + 11.8, -5.1, -2.3)
        for x in (x0, x1 - 0.1):
            s.boxz('d_gtile', x, x + 0.12, Y0 - 0.07, Y0 + 12, -5.1, -2.3)
            s.boxz(tile, x - 0.02, x + 0.16, Y0 - 0.09, Y0 + 12, -3.1, -2.8)
        for k in (0.27, 0.73):                                                 # a train's front in each tunnel
            xm = x0 + (x1 - x0) * k
            s.boxz('d_brick2' if nm == 's1_irt' else 'd_steelk2', xm - 1.35, xm + 1.35, Y0 - 0.3, Y0 + 8, -5.0, -2.6)
            for dx in (-0.8, 0.8):
                s.boxz('d_win', xm + dx - 0.35, xm + dx + 0.35, Y0 - 0.36, Y0 - 0.3, -3.8, -3.1)
            s.boxz('d_win', xm - 0.3, xm + 0.3, Y0 - 0.36, Y0 - 0.3, -3.8, -3.1)
            for dx in (-0.9, 0.9):
                s.sphere('d_bulb', (xm + dx, Y0 - 0.36, -4.4), 0.16, 6, 4)
        s.done()

    # ---- 1963–1966: a steel deck over the tracks, site fences and rubble
    dk = B('c1_deck')
    dk.boxz('d_steelk2', -118, 114, Y0 + 0.4, 64, FLR + 0.02, FLR + 0.7)
    for i in range(30):
        dk.boxz('d_steelk', -118 + i * 8, -117.6 + i * 8, Y0 + 0.3, 64, FLR + 0.7, FLR + 0.95)
    for k in range(120):
        x, y = r.uniform(-112, 108), r.uniform(-14, 60)
        q = r.uniform(0.5, 1.9)
        dk.box(('d_pink', 'd_pink2', 'd_cut', 'di_trav', 'd_pink')[k % 5], x, y, FLR + 0.9 + q * 0.3, q * r.uniform(1, 2.2), q, q * 0.8, r.uniform(0, 3), r.uniform(-0.4, 0.4))
    for k in range(16):                                                        # column drums, laid out like fallen trees
        x, y = r.uniform(-60, 100), r.uniform(-12, 40)
        a = r.uniform(0, 3.14)
        dk.cyl('d_pink', (x - 3 * math.cos(a), y - 3 * math.sin(a), FLR + 1.6), (x + 3 * math.cos(a), y + 3 * math.sin(a), FLR + 1.6), 0.74, 0.7, 12)
    dk.done()
    fc = B('c2_fence')
    for x in (W1 + 5.6,):
        fc.boxz('d_board', x - 0.08, x + 0.08, Y0 + 0.2, 66, 0.17, 2.6)
        for i in range(34):
            fc.boxz('d_wood', x - 0.14, x + 0.14, Y0 + 0.4 + i * 2.45, Y0 + 0.6 + i * 2.45, 0.17, 2.7)
    fc.done()


# ------------------------------------------------------------------ the elevated curve at 110th Street (1879–1940)
DIO7 = {'d_lot': '#cdb88e', 'd_lot2': '#bfa87c', 'd_dirt': '#b39d7c', 'd_grass': '#a9b87c', 'd_grass2': '#93a86c', 'd_el': '#5c6a5f', 'd_el2': '#6f7d70', 'd_tie': '#7a5e44', 'd_schist': '#8b857c', 'd_schist2': '#79746c',
        'd_shack': '#a08a6a', 'd_shack2': '#8c7a63', 'd_tar': '#5a5450', 'd_red2': '#a8463a', 'd_tile2': '#9c5140', 'd_leaf2': '#87a35d', 'd_leaf3': '#5f8450', 'd_cath': '#d9d0bd', 'd_dome': '#b98a6a', 'd_tower': '#8a4b3a'}
for k, v in DIO7.items():
    PALETTE[k] = _lin(v)
EL_R, EL_X, EL_Z = 34.0, 122.0, 19.2   # the curve's radius, half the distance between the avenues, and the height of the rails: 63 feet


def el_path(step=1.0, y0=-62.0, y1=92.0):
    """The S the tracks make: up Columbus Avenue, east along 110th Street, north up Eighth Avenue. Yields (x, y, heading)."""
    R, X = EL_R, EL_X
    L1, La, L2, L3 = -R - y0, math.pi / 2 * R, 2 * (X - R), y1 - R
    total = L1 + La + L2 + La + L3

    def at(s):
        if s < L1:
            return (-X, y0 + s, math.pi / 2)
        s -= L1
        if s < La:
            a = s / R
            return (-X + R - R * math.cos(a), -R + R * math.sin(a), math.pi / 2 - a)
        s -= La
        if s < L2:
            return (-X + R + s, 0.0, 0.0)
        s -= L2
        if s < La:
            a = s / R
            return (X - R + R * math.sin(a), R - R * math.cos(a), a)
        s -= La
        return (X, R + s, math.pi / 2)
    n = int(round(total / step))
    return [at(total * i / n) for i in range(n + 1)], total


def tree(b, x, y, z, h, leaf='d_leaf', r=2.6):
    b.cyl('trunk', (x, y, z), (x, y, z + h * 0.5), 0.26, 0.18, 5)
    b.ico(leaf, (x, y, z + h * 0.68), r, 1, 1, 1, 0.92)


@model('dio_curve')
def m_dio_curve():
    """The Ninth Avenue El's S-curve, 63 feet above 110th Street, seen from Central Park's corner. X runs east along 110th Street,
    Y north; Columbus Avenue at x = -122, Eighth Avenue at x = +122. The ground falls away into the valley, the tracks do not."""
    import random
    r = random.Random(110)
    X0, X1, Y0, Y1, BOT = -158.0, 172.0, -62.0, 92.0, -15.0
    sm = lambda a, b, t: (lambda q: q * q * (3 - 2 * q))(max(0.0, min(1.0, (t - a) / (b - a))))
    AX, C, S8 = EL_X, -EL_X, 13.0

    def ground(x, y):
        hill = 9.0 * sm(-4, -70, y) * sm(-20, -120, x) if y < -4 else 0.0
        cliff = 0.0
        if y > 15 and x < -46:                              # Morningside Park: a wall of schist climbing to the heights
            q = sm(-52, -146, x)
            cliff = 21.0 * (q * 0.45 + 0.55 * sm(-92 - 8 * math.sin(y * 0.09), -112 - 8 * math.sin(y * 0.09), x)) * sm(15, 30, y)
        west = 7.0 * sm(-134, -158, x) * (1 if y <= 15 else 0)
        return hill + max(cliff, west if y > -15 else 0)

    def mat(x, y):
        if abs(x - AX) < 17:
            return 'd_asph' if abs(x - AX) < 12.5 else 'd_walk'
        if abs(x - C) < 15 and y < 13:
            return 'd_asph' if abs(x - C) < 11 else 'd_walk'
        if abs(y) < 14:
            return 'd_asph' if abs(y) < 10 else 'd_walk'
        if abs(x) < 10:
            return 'd_asph' if abs(x) < 6 else 'd_walk'
        if x > AX + 17 and y < -14:
            return 'd_lawn' if (int(x * 0.3) + int(y * 0.3)) % 3 else 'd_grass2'
        if y > 14 and x < -46:
            g = (ground(x + 1.5, y) - ground(x - 1.5, y)) / 3
            return ('d_schist' if int(x + y) % 2 else 'd_schist2') if abs(g) > 0.42 else 'd_grass2' if (int(x / 9) + int(y / 11)) % 2 else 'd_lawn'
        return 'd_lot' if (int(x / 7) + int(y / 9)) % 3 else 'd_lot2'

    base = B('base')
    step = 3.0
    nx, ny = int(round((X1 - X0) / step)), int(round((Y1 - Y0) / step))
    G = [[base.bm.verts.new((X0 + (X1 - X0) * i / nx, Y0 + (Y1 - Y0) * j / ny, ground(X0 + (X1 - X0) * i / nx, Y0 + (Y1 - Y0) * j / ny))) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            x, y = X0 + (X1 - X0) * (i + 0.5) / nx, Y0 + (Y1 - Y0) * (j + 0.5) / ny
            f = base.bm.faces.new([G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]])
            f.material_index = base._mi(mat(x, y))
    rock = lambda x: -5.5 + 2.0 * math.sin(x * 0.035) + 1.3 * math.sin(x * 0.11 + 1)   # the top of the bedrock
    for y, sgn in ((Y0, -1), (Y1, 1)):
        for i in range(nx):
            xa, xb = X0 + (X1 - X0) * i / nx, X0 + (X1 - X0) * (i + 1) / nx
            quad(base, 'd_soil', [(xa, y, rock(xa)), (xb, y, rock(xb)), (xb, y, ground(xb, y)), (xa, y, ground(xa, y))])
            quad(base, 'd_schist2' if (i // 3) % 2 else 'd_schist', [(xa, y, BOT), (xb, y, BOT), (xb, y, rock(xb)), (xa, y, rock(xa))])
    for x in (X0, X1):
        for j in range(ny):
            ya, yb = Y0 + (Y1 - Y0) * j / ny, Y0 + (Y1 - Y0) * (j + 1) / ny
            quad(base, 'd_soil', [(x, ya, rock(x)), (x, yb, rock(x)), (x, yb, ground(x, yb)), (x, ya, ground(x, ya))])
            quad(base, 'd_schist', [(x, ya, BOT), (x, yb, BOT), (x, yb, rock(x)), (x, ya, rock(x))])
    quad(base, 'd_schist2', [(X0, Y0, BOT), (X1, Y0, BOT), (X1, Y1, BOT), (X0, Y1, BOT)])
    for k in range(34):
        x = r.uniform(X0 + 6, X1 - 6)
        base.box('d_rock2', x, Y0 - 0.03, r.uniform(BOT + 1.2, rock(x) - 1.0), r.uniform(4, 10), 0.1, 0.22, 0, r.uniform(-0.25, 0.25))
    for x in (-138.5, -114, -96, 20, 63, 150):
        base.cyl('d_iron', (x, Y0 - 0.12, ground(x, Y0) - 1.7), (x, Y0 + 0.3, ground(x, Y0) - 1.7), 0.42, None, 10)
    # horsecar and, later, streetcar rails on 110th Street and Eighth Avenue
    for y in (-3.2, 3.2):
        for d in (-0.72, 0.72):
            base.boxz('d_rail', C + 12, X1, y + d - 0.07, y + d + 0.07, 0.0, 0.07)
    for i in range(12):                                     # the park wall of Central Park, and its trees
        x = AX + 18.5 + i * 2.7
        base.boxz('d_schist', x, x + 2.8, -15.4, -14.4, 0, 1.3)
    base.boxz('d_schist', AX + 17.8, AX + 18.8, Y0, -14.4, 0, 1.3)
    for k in range(46):
        x, y = r.uniform(AX + 21, X1 - 3), r.uniform(Y0 + 3, -19)
        tree(base, x, y, 0, r.uniform(7, 11), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(2.2, 3.4))
    for k in range(92):                                     # Morningside Park
        x, y = r.uniform(X0 + 4, -50), r.uniform(20, Y1 - 3)
        g = abs(ground(x + 1.5, y) - ground(x - 1.5, y)) / 3
        if g < 0.5 and abs(x - C) > 0:
            tree(base, x, y, ground(x, y) - 0.2, r.uniform(6, 10), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(1.9, 3.1))
    for k in range(60):                                     # boulders in the cliff
        x, y = r.uniform(-140, -86), r.uniform(22, Y1 - 2)
        base.ico(r.choice(('d_schist', 'd_schist2')), (x, y, ground(x, y) - 0.4), r.uniform(1.0, 2.8), 1, 1.3, 1, 0.8)
    for i in range(30):                                     # the stairs that climb the cliff at 112th Street
        x = -84 - i * 1.6
        base.boxz('d_walk', x - 1.7, x, 57, 61, ground(x, 59) - 1.6, ground(x, 59) + 0.35)
    base.boxz('d_schist', -47.0, -46.0, 16, Y1, 0, 1.6)
    for x in range(-100, 170, 22):                          # gas lamps
        for y in (-11.4, 11.4):
            if abs(x) > 12 and abs(x - AX) > 16:
                base.cyl('d_iron', (x, y, 0), (x, y, 3.8), 0.09, 0.06, 5)
                base.box('d_lamp', x, y, 4.15, 0.55, 0.55, 0.7)
    base.done()

    # ---- the elevated structure
    pts, total = el_path(1.0)
    HW = 4.5
    el = B('el_iron')
    el.open_bars = True
    off = lambda p, o, z: (p[0] - math.sin(p[2]) * o, p[1] + math.cos(p[2]) * o, z)
    span = 13
    bents = list(range(4, len(pts), span))
    for q, i in enumerate(bents):
        p = pts[i]
        for s in (-1, 1):                                   # latticed columns, flaring a little toward the ground, on brick piers
            tx, ty, _ = off(p, s * HW, 0)
            bx, by, _ = off(p, s * (HW + 1.5), 0)
            zg = ground(bx, by)
            el.box('d_brick1', bx, by, zg + 0.35, 2.3, 2.3, 1.1, p[2])
            t = 0.52
            for a in (-t, t):
                for c in (-t, t):
                    el.bar('d_el', (bx + a, by + c, zg + 0.8), (tx + a * 0.8, ty + c * 0.8, EL_Z - 2.6), 0.2)
            m = max(3, int((EL_Z - 3 - zg) / 2.2))
            for k in range(m):
                u0, u1 = k / m, (k + 1) / m
                L = lambda u, a, c: (bx + (tx - bx) * u + a * (1 - 0.2 * u), by + (ty - by) * u + c * (1 - 0.2 * u), zg + 0.8 + (EL_Z - 3.4 - zg) * u)
                sg = 1 if k % 2 else -1
                el.bar('d_el2', L(u0, -t * sg, -t), L(u1, t * sg, -t), 0.1)
                el.bar('d_el2', L(u0, -t, t * sg), L(u1, -t, -t * sg), 0.1)
        a, c = off(p, -HW - 0.7, 0), off(p, HW + 0.7, 0)     # the cross girder, with knee braces
        el.bar('d_el', (a[0], a[1], EL_Z - 1.2), (c[0], c[1], EL_Z - 1.2), 0.42)
        el.bar('d_el', (a[0], a[1], EL_Z - 2.7), (c[0], c[1], EL_Z - 2.7), 0.34)
        for k in range(5):
            u0, u1 = -HW + k * HW * 0.4, -HW + (k + 1) * HW * 0.4
            A, D = off(p, u0, 0), off(p, u1, 0)
            z0, z1 = (EL_Z - 2.7, EL_Z - 1.2) if k % 2 else (EL_Z - 1.2, EL_Z - 2.7)
            el.bar('d_el2', (A[0], A[1], z0), (D[0], D[1], z1), 0.15)
        for s in (-1, 1):
            A, D = off(p, s * (HW + 0.6), 0), off(p, s * (HW - 2.4), 0)
            el.bar('d_el', (A[0], A[1], EL_Z - 6.4), (D[0], D[1], EL_Z - 2.7), 0.22)
    for q in range(-1, len(bents)):                          # lengthwise trusses under each side
        i0 = 0 if q < 0 else bents[q]
        i1 = bents[q + 1] if q + 1 < len(bents) else len(pts) - 1
        n = max(2, int(round((i1 - i0) / 2.2)))
        idx = [int(round(i0 + (i1 - i0) * k / n)) for k in range(n + 1)]
        for s in (-1, 1):
            for k in range(n):
                P, Q = pts[idx[k]], pts[idx[k + 1]]
                A0, A1 = off(P, s * HW, EL_Z - 0.75), off(Q, s * HW, EL_Z - 0.75)
                B0, B1 = off(P, s * HW, EL_Z - 2.55), off(Q, s * HW, EL_Z - 2.55)
                el.bar('d_el', A0, A1, 0.32)
                el.bar('d_el', B0, B1, 0.28)
                el.bar('d_el2', *((A0, B1) if k % 2 else (B0, A1)), 0.16)
    el.done()
    tr = B('el_track')
    tr.open_bars = True
    for i in range(0, len(pts)):
        p = pts[i]
        for o in (-2.15, 2.15):
            c = off(p, o, EL_Z - 0.42)
            tr.box('d_tie', c[0], c[1], c[2], 0.34, 2.7, 0.22, p[2])
        if i % 2 == 0:
            for o in (-HW - 0.35, HW + 0.35):               # walkway planks and railing posts
                c = off(p, o, EL_Z - 0.42)
                tr.box('d_plank', c[0], c[1], c[2], 2.05, 0.9, 0.12, p[2])
            for o in (-HW - 0.75, HW + 0.75):
                A = off(p, o, EL_Z - 0.4)
                tr.bar('d_el2', A, (A[0], A[1], EL_Z + 0.75), 0.1)
    for i in range(0, len(pts) - 2, 2):
        P, Q = pts[i], pts[i + 2]
        for o in (-2.87, -1.43, 1.43, 2.87):
            tr.bar('d_rail', off(P, o, EL_Z - 0.2), off(Q, o, EL_Z - 0.2), 0.16)
        for o in (-HW - 0.75, HW + 0.75):
            tr.bar('d_el2', off(P, o, EL_Z + 0.75), off(Q, o, EL_Z + 0.75), 0.1)
    tr.done()

    x3 = B('x3_express')
    x3.open_bars = True                                     # the third track, for expresses, carried over the other two (1917)
    ZX = EL_Z + 6.2
    for i in bents:
        p = pts[i]
        for s in (-1, 1):
            A, D = off(p, s * (HW + 0.2), EL_Z - 0.6), off(p, s * 2.3, ZX - 0.9)
            x3.bar('d_el', A, (A[0], A[1], ZX - 2.6), 0.34)
            x3.bar('d_el', (A[0], A[1], ZX - 2.6), D, 0.3)
        A, D = off(p, -HW - 0.2, ZX - 1.0), off(p, HW + 0.2, ZX - 1.0)
        x3.bar('d_el', off(p, -HW - 0.2, ZX - 2.6), A, 0.3)
        x3.bar('d_el', off(p, HW + 0.2, ZX - 2.6), D, 0.3)
        x3.bar('d_el', A, D, 0.44)
    for i in range(0, len(pts) - 2, 2):
        P, Q = pts[i], pts[i + 2]
        for o in (-1.5, 1.5):
            x3.bar('d_el', off(P, o, ZX - 0.75), off(Q, o, ZX - 0.75), 0.42)
        for o in (-0.72, 0.72):
            x3.bar('d_rail', off(P, o, ZX - 0.2), off(Q, o, ZX - 0.2), 0.16)
    for p in pts:
        c = off(p, 0, ZX - 0.42)
        x3.box('d_tie', c[0], c[1], c[2], 0.32, 3.4, 0.2, p[2])
    x3.done()

    # ---- the station of 1903 at Manhattan Avenue, so high that it was given elevators
    st = B('s_station')
    XA, XB = -46.0, 46.0
    for s in (-1, 1):
        y0, y1 = sorted((s * 4.0, s * 8.4))
        st.boxz('d_plank', XA, XB, y0, y1, EL_Z + 0.75, EL_Z + 1.0)
        st.boxz('d_el', XA, XB, y0 + 0.2, y1 - 0.2, EL_Z + 0.35, EL_Z + 0.75)
        for i in range(12):
            x = XA + 2 + i * 8
            yy = s * 7.6
            st.bar('d_el', (x, s * 5.6, EL_Z - 2.2), (x, yy, EL_Z + 0.4), 0.26)
            if abs(x) < 36:
                st.bar('d_el2', (x, yy, EL_Z + 1.0), (x, yy, EL_Z + 4.5), 0.2)
                st.bar('d_el2', (x, yy, EL_Z + 3.6), (x, s * 5.4, EL_Z + 4.6), 0.14)
        st.prism('d_tile2', [(s * 3.9, EL_Z + 4.6), (s * 6.2, EL_Z + 5.6), (s * 8.7, EL_Z + 4.6), (s * 8.7, EL_Z + 4.4), (s * 3.9, EL_Z + 4.4)][:: (1 if s > 0 else -1)], -37, 37, axes='yzx')
        st.boxz('d_red2', -13, 13, *sorted((s * 8.4, s * 8.7)), EL_Z + 1.0, EL_Z + 4.4)     # a windowed wall behind the platform
        for i in range(8):
            st.boxz('d_shop', -11.8 + i * 3.1, -9.7 + i * 3.1, *sorted((s * 8.34, s * 8.76)), EL_Z + 2.0, EL_Z + 3.8)
        for i in range(24):
            x = XA + i * 4
            if abs(x) > 13.5:
                st.bar('d_el2', (x, s * 8.3, EL_Z + 1.0), (x, s * 8.3, EL_Z + 2.0), 0.1)
        for xa, xb in ((XA, -13), (13, XB)):
            st.bar('d_el2', (xa, s * 8.3, EL_Z + 2.0), (xb, s * 8.3, EL_Z + 2.0), 0.12)
        st.boxz('d_red2', -15, 9, *sorted((s * 5.4, s * 11.6)), EL_Z - 5.6, EL_Z - 2.9)       # the ticket house hangs below
        st.boxz('d_tile2', -15.6, 9.6, *sorted((s * 5.0, s * 12.2)), EL_Z - 2.9, EL_Z - 2.6)
        for i in range(7):
            st.boxz('d_shop', -13.4 + i * 3.2, -11.6 + i * 3.2, *sorted((s * 11.6, s * 11.72)), EL_Z - 4.9, EL_Z - 3.4)
        # the elevator tower: brick below, a glazed head and a peaked roof
        tx, ty = 14.0, s * 12.6
        st.boxz('d_tower', tx - 3.6, tx + 3.6, ty - 2.6, ty + 2.6, 0, EL_Z + 5.4)
        for z in (3.0, 7.5, 12.0, 16.5):
            for dx in (-1.6, 1.6):
                st.boxz('d_win', tx + dx - 0.6, tx + dx + 0.6, *sorted((ty + s * 2.6, ty + s * 2.72)), z, z + 2.2)
                st.boxz('d_win', *((tx + 3.6, tx + 3.72) if dx > 0 else (tx - 3.72, tx - 3.6)), ty - 0.7, ty + 0.7, z, z + 2.2)
        st.boxz('d_terra2', tx - 3.9, tx + 3.9, ty - 2.9, ty + 2.9, EL_Z + 1.0, EL_Z + 1.5)
        for dx in (-2.4, 0, 2.4):
            st.boxz('d_shop', tx + dx - 0.9, tx + dx + 0.9, *sorted((ty + s * 2.6, ty + s * 2.74)), EL_Z + 2.0, EL_Z + 4.6)
        st.lathe('d_tile2', [(5.9, EL_Z + 5.4), (5.7, EL_Z + 5.8), (0.3, EL_Z + 11.0)], 4, tx, ty, 1.0, 0.8, math.pi / 4)
        st.cyl('d_iron', (tx, ty, EL_Z + 10.8), (tx, ty, EL_Z + 13), 0.1, 0.05, 5)
        # zigzag stairs down to the pavement
        zz, xs, d = EL_Z - 5.6, -15.0, -1
        for f in range(4):
            z1 = zz - (EL_Z - 5.6) / 4
            for k in range(9):
                xa = xs + d * 9 * k / 9
                st.boxz('d_el2', min(xa, xa + d), max(xa, xa + d), *sorted((s * (9.0 + (f % 2) * 1.5), s * (10.4 + (f % 2) * 1.5))), zz + (z1 - zz) * (k + 1) / 9 - 0.12, zz + (z1 - zz) * (k + 1) / 9)
            for yy in (s * (9.0 + (f % 2) * 1.5), s * (10.4 + (f % 2) * 1.5)):
                st.bar('d_el', (xs, yy, zz - 0.2), (xs + d * 9, yy, z1 - 0.2), 0.24)
                st.bar('d_el2', (xs, yy, zz + 0.9), (xs + d * 9, yy, z1 + 0.9), 0.1)
            xs += d * 9
            st.boxz('d_el2', xs - 1.0, xs + 1.0, *sorted((s * 8.9, s * 12.0)), z1 - 0.2, z1)
            for a in (-0.8, 0.8):
                st.bar('d_el', (xs + a, s * 12.0, 0), (xs + a, s * 12.0, z1), 0.18)
            d, zz = -d, z1
        for i in range(10):
            st.sphere('d_lamp', (-36 + i * 8, s * 6.2, EL_Z + 4.1), 0.26, 6, 5)
    st.done()

    # ---- before the builders came: squatters' shacks, gardens and rocks (1879 to the mid-1890s)
    e1 = B('e1_lots')
    for k in range(26):
        x = r.choice((r.uniform(-104, -14), r.uniform(14, 100), r.uniform(20, 100)))
        y = r.choice((r.uniform(-58, -18), r.uniform(20, 86))) if x > -44 else r.uniform(-58, -18)
        z = ground(x, y)
        e1.ico(r.choice(('d_schist', 'd_schist2')), (x, y, z), r.uniform(1.2, 4.0), 1, 1.4, 1, 0.6)
    for k in range(15):
        x = r.choice((r.uniform(-100, -16), r.uniform(16, 98)))
        y = r.uniform(-54, -22) if (k % 2 or x < -44) else r.uniform(24, 80)
        z = ground(x, y) - 0.3
        w, d, h = r.uniform(4, 6.5), r.uniform(3.6, 5), r.uniform(2.2, 2.9)
        a = r.uniform(-0.5, 0.5)
        m1 = r.choice(('d_shack', 'd_shack2', 'd_frame2'))
        e1.box(m1, x, y, z + h / 2, w, d, h, a)
        e1.box('d_tar', x, y, z + h + 0.25, w + 0.7, d + 0.7, 0.22, a, r.uniform(-0.14, 0.14))
        e1.box('d_win', x + math.sin(a) * d * 0.51, y - math.cos(a) * d * 0.51, z + h * 0.55, 0.9, 0.1, 0.9, a)
        e1.cyl('d_iron', (x + 1, y, z + h), (x + 1, y, z + h + 1.6), 0.13, None, 5)
        for q in range(4):                                   # a cabbage patch and a fence
            for c in range(5):
                e1.ico('d_leaf2', (x + 4.4 + c * 1.1, y - 2 + q * 1.2, ground(x + 4.4 + c * 1.1, y) + 0.12), 0.34, 1)
        for q in range(8):
            e1.box('d_wood', x + 3.4 + q * 0.95, y - 3.4, ground(x + 4, y) + 0.5, 0.6, 0.1, 1.1)
    for k in range(20):
        x = r.choice((r.uniform(-100, -14), r.uniform(14, 100)))
        y = r.uniform(-58, -18) if (k % 2 or x < -44) else r.uniform(22, 86)
        tree(e1, x, y, ground(x, y) - 0.1, r.uniform(5, 8), r.choice(('d_leaf', 'd_leaf2')), r.uniform(1.7, 2.6))
    for x, y in ((-60, -30), (-57, -28), (40, -36), (43, -33), (46, -38), (60, 40)):   # goats
        z = ground(x, y)
        e1.box('d_white', x, y, z + 0.75, 1.1, 0.42, 0.5, 0.4)
        e1.box('d_white', x + 0.62, y + 0.26, z + 1.1, 0.4, 0.26, 0.36, 0.4)
        for a in (-0.35, 0.35):
            e1.box('d_white', x + a, y + a * 0.4, z + 0.28, 0.12, 0.3, 0.56, 0.4)
    e1.done()

    # ---- after: apartment houses fill the blocks
    e2 = B('e2_blocks')
    bricks = ('d_brown1', 'd_cream1', 'd_brick2', 'd_brown2', 'd_cream2', 'd_brick5', 'd_brick1')

    def block(xa, xb, ya, yb, lo, hi, seed):
        rr = random.Random(seed)
        x = xa
        while x < xb - 6:
            w = min(rr.choice((14.0, 17.0, 20.0)), xb - x)
            if xb - x - w < 8:
                w = xb - x
            h = rr.choice(range(lo, hi + 1)) * 3.5 + 1.0
            zg = min(ground(x, ya), ground(x + w, ya), ground(x, yb), ground(x + w, yb))
            poly = [(x + 0.1, ya), (x + w - 0.1, ya), (x + w - 0.1, yb), (x + 0.1, yb)]
            wall = rr.choice(bricks)
            e2.prism(wall, poly, zg - 0.5, zg + h)
            e2.prism('d_terra2', offset_poly(poly, 0.4), zg + h - 0.9, zg + h)
            e2.prism('d_roofl', offset_poly(poly, -0.5), zg + h, zg + h + 0.12)
            facade_windows(e2, poly, zg + 4.6, zg + h - 1.2, 3.5, 2.9, 'd_win', 0.1, 0.42, 0.56, 4.0)
            facade_windows(e2, poly, zg + 0.6, zg + 4.2, 3.6, 4.4, 'd_shop', 0.12, 0.72, 0.7, 4.0)
            if h > 17 and rr.random() < 0.75:
                tx, ty = x + w * 0.5, (ya + yb) / 2
                for a in (-1, 1):
                    for c in (-1, 1):
                        e2.bar('d_iron', (tx + a, ty + c, zg + h), (tx + a, ty + c, zg + h + 2.4), 0.18)
                e2.cyl('d_wood', (tx, ty, zg + h + 2.4), (tx, ty, zg + h + 5.4), 1.6, 1.5, 9)
                e2.cyl('d_shingle', (tx, ty, zg + h + 5.4), (tx, ty, zg + h + 6.6), 1.75, 0.1, 9)
            x += w
    block(-42, -11, 17, 40, 5, 6, 3)
    block(11, 104, 17, 40, 5, 7, 4)
    block(-42, -11, 58, 84, 4, 5, 5)
    block(11, 104, 58, 84, 5, 6, 6)
    block(141, 170, 17, 42, 5, 6, 7)
    block(141, 170, 56, 86, 4, 5, 8)
    block(-104, -58, -44, -17, 3, 3, 9)
    block(62, 104, -44, -17, 3, 3, 10)
    e2.boxz('d_board', 16, 58, -17.3, -17.1, 0, 2.6)          # a vacant lot behind a board fence: a ball field
    e2.boxz('d_board', -52, -14, -17.3, -17.1, 0, 2.6)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        e2.box('d_white', 37 + 9 * math.cos(a), -40 + 9 * math.sin(a), 0.1, 0.8, 0.8, 0.12, a)
    for k in range(9):
        a = k * 0.7
        figure(e2, 37 + r.uniform(5, 15) * math.cos(a), -40 + r.uniform(5, 13) * math.sin(a), 0, CLOTHS[k % len(CLOTHS)], 1.0, False)
    for q in range(5):                                         # washing on the line
        e2.bar('d_iron', (-46, -30 - q * 5, 0), (-46, -30 - q * 5, 3.6), 0.12)
        e2.bar('d_iron', (-20, -30 - q * 5, 0), (-20, -30 - q * 5, 3.6), 0.12)
        e2.bar('d_white', (-46, -30 - q * 5, 3.5), (-20, -30 - q * 5, 3.5), 0.05)
        for c in range(9):
            e2.box(('d_white', 'd_blue', 'd_white', 'd_red', 'd_umb2')[(c + q) % 5], -43.5 + c * 2.6, -30 - q * 5, 2.7, 1.3, 0.06, 1.4)
    e2.done()

    # ---- up on the heights: the cathedral of St. John the Divine, its choir and dome (opened April 1911)
    ch = B('ca_cathedral')
    cx, cy, cz = -148.0, 74.0, 20.5
    ch.boxz('d_cath', X0 + 0.4, cx, cy - 9, cy + 9, cz - 6, cz + 17)
    ch.prism('d_slate', [(cy - 9.6, cz + 17), (cy, cz + 23), (cy + 9.6, cz + 17)], X0 + 0.4, cx, axes='yzx')
    ch.cyl('d_cath', (cx, cy, cz - 6), (cx, cy, cz + 17), 9.0, None, 14)
    ch.lathe('d_slate', [(9.4, cz + 17), (5, cz + 21), (0.3, cz + 23.4)], 14, cx, cy)
    for i in range(7):                                         # the seven chapels round the apse
        a = -math.pi / 2 + math.pi * i / 6
        x, y = cx + 10.8 * math.cos(a), cy + 10.8 * math.sin(a)
        ch.cyl('d_cath', (x, y, cz - 8), (x, y, cz + 6.5), 2.7, None, 8)
        ch.lathe('d_slate', [(3.0, cz + 6.5), (0.2, cz + 9.6)], 8, x, y)
    for i in range(6):
        a = -math.pi / 2 + math.pi * (i + 0.5) / 6
        x, y = cx + 9.1 * math.cos(a), cy + 9.1 * math.sin(a)
        ch.box('d_shop', x, y, cz + 12, 0.3, 1.5, 6.4, a)
    ch.done()


# ------------------------------------------------------------------ New Amsterdam, about 1660
from contextlib import contextmanager
DIO8 = {'d_rooft': '#b8593d', 'd_rooft2': '#a24b38', 'd_thatch': '#a48c5c', 'd_rslate': '#66696c', 'd_ybrick': '#d9b77a', 'd_rbrick': '#a9573f', 'd_wht': '#efe7d6', 'd_timb': '#94714d', 'd_fieldst': '#a79c8b', 'd_fieldst2': '#938877',
        'd_ramp': '#8ea367', 'd_ramp2': '#b59a6c', 'd_path': '#d3bd93', 'd_gard': '#7f9a55', 'd_gard2': '#96ab62', 'd_gsoil': '#a48860', 'd_past': '#b3bf84', 'd_past2': '#a6b478', 'd_pal': '#8c7354', 'd_pal2': '#7c654a',
        'd_bay': '#6d9fb4', 'd_bay2': '#7fafc1', 'd_shore': '#dcc79c', 'd_oak': '#6b4a30', 'd_ochre': '#c79a45', 'd_orange': '#d9782f', 'd_grn': '#4d6b4a', 'd_cow': '#8a5a3c', 'd_bark': '#b08a58'}
for k, v in DIO8.items():
    PALETTE[k] = _lin(v)


@contextmanager
def placed(b, x, y, z=0.0, turn=0.0):
    """Whatever is added inside is built round the origin (front toward -Y), then turned (degrees) and moved into place."""
    old = set(b.bm.verts)
    yield b
    bmesh.ops.transform(b.bm, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z'), verts=[v for v in b.bm.verts if v not in old])


def gable(w, h, hr, steps, over=0.35):   # outline (x, z) of a stepped gable
    pts = [(-w / 2 - over, 0), (-w / 2 - over, h)]
    dz, dx = (hr - h + 0.9) / steps, (w / 2 + over) / (steps + 0.35)
    x, z = -w / 2 - over, h
    for i in range(steps):
        z += dz
        pts.append((x, z))
        x += dx
        pts.append((x, z))
    pts = pts[:-1] + [(x, z), (x, z + 0.55)]
    return pts + [(-px, pz) for px, pz in reversed(pts)]


def dutch_house(b, r, w, d, h, wall, roof, front, steps=4, floors=1):
    hr = h + w * 0.72
    b.boxz(wall, -w / 2, w / 2, 0.25, d, 0, h)
    b.prism(wall, [(-w / 2, h), (0, hr), (w / 2, h)], 0.3, d, axes='xzy')
    for s in (-1, 1):   # the two slopes of the roof, a little proud of the walls
        b.prism(roof, [(s * (w / 2 + 0.35), h - 0.25), (0, hr + 0.18), (0, hr - 0.1), (s * (w / 2 + 0.35), h - 0.55)][:: s], 0.3, d + 0.3, axes='xzy')
    if steps:
        b.prism(front, gable(w, h, hr, steps), 0.0, 0.42, axes='xzy')
    else:
        b.prism(front, [(-w / 2, 0), (-w / 2, h), (0, hr - 0.1), (w / 2, h), (w / 2, 0)], 0.05, 0.3, axes='xzy')
    b.boxz('d_oak', -w * 0.3 - 0.5, -w * 0.3 + 0.5, -0.06, 0.02, 0, 2.1)   # door, windows with shutters
    n = 1 if w < 5.6 else 2
    for f in range(floors):
        z = 0.9 + f * 2.7
        for i in range(n):
            x = w * (0.06 + 0.27 * i)
            b.boxz('d_win', x - 0.45, x + 0.45, -0.07, 0.02, z, z + 1.25)
            b.boxz('d_grn' if wall != 'd_wht' else 'd_red2', x + 0.48, x + 0.86, -0.09, 0.02, z, z + 1.25)
    b.boxz('d_win', -0.4, 0.4, -0.07, 0.02, h + 0.5, h + 1.5)
    b.boxz('d_rbrick', -0.45, 0.45, d - 1.6, d - 0.8, hr - 0.6, hr + 1.3)
    b.boxz('d_fieldst2', -1.0, 1.0, -0.9, 0.0, 0, 0.28)                    # the stoop


@model('galleon')
def m_galleon():   # a 17th-century ship under short sail, about 34 m on deck; its flag takes a colour of its own
    b = B('ship')
    S = [(-16, 2.6, 6.8), (-13, 3.7, 6.0), (-7, 4.3, 4.3), (2, 4.4, 3.5), (9, 3.9, 3.9), (13.5, 2.4, 4.6), (16.5, 0.25, 5.3)]   # x, half width, rail height
    rings = []
    for x, w, z in S:
        kx = 1 if x < 12 else 0.55
        rings.append([b.bm.verts.new((x, y * w, zz)) for y, zz in ((-0.72 * kx, -1.2), (-1.0, 1.1), (-0.86, z), (0.86, z), (1.0, 1.1), (0.72 * kx, -1.2))])
    for A, C in zip(rings, rings[1:]):
        for k, m in ((0, 'd_oak'), (1, 'd_ochre'), (2, 'd_plank'), (3, 'd_ochre'), (4, 'd_oak')):
            b.bm.faces.new([A[k], A[k + 1], C[k + 1], C[k]]).material_index = b._mi(m)
    b.bm.faces.new(rings[0]).material_index = b._mi('d_oak')
    for s in (-1, 1):   # wales and gunports
        for (x0, w0, z0), (x1, w1, z1) in zip(S, S[1:]):
            b.bar('d_oak', (x0, s * w0 * 1.0, 1.5), (x1, s * w1 * 1.0, 1.5), 0.3)
            b.bar('d_oak', (x0, s * w0 * 0.88, z0), (x1, s * w1 * 0.88, z1), 0.3)
        for i in range(7):
            x = -10 + i * 3.1
            w = 4.25 if x < 4 else 3.9
            b.boxz('under', x - 0.4, x + 0.4, *sorted((s * (w - 0.3), s * (w + 0.12))), 1.9, 2.7)
            b.bar('d_iron', (x, s * w, 2.2), (x, s * (w + 0.9), 2.2), 0.24)
    b.boxz('d_ochre', -16.2, -15.9, -2.1, 2.1, 3.2, 7.4)                    # the painted stern
    for y in (-1.3, 0, 1.3):
        b.boxz('d_win', -16.3, -16.15, y - 0.45, y + 0.45, 4.2, 5.4)
    b.boxz('d_plank', -15.6, -9.5, -2.8, 2.8, 5.6, 6.9)
    b.bar('d_oak', (15, 0, 4.8), (23, 0, 8.2), 0.4)

    def sail(x, z0, z1, w, belly):
        n = 5
        F = [(x + 0.35 + belly * math.sin(math.pi * (0.15 + 0.75 * i / n)), z0 + (z1 - z0) * i / n) for i in range(n + 1)]
        b.prism('d_sail', F + [(px - 0.14, pz) for px, pz in reversed(F)], -w, w, axes='xzy')
        b.bar('d_oak', (x + 0.3, -w - 0.5, z1), (x + 0.3, w + 0.5, z1), 0.22)
    for x, mh, rows in ((-10.5, 19, ((9.5, 13.2, 3.4),)), (0, 28, ((8.2, 15.6, 6.2), (16.2, 22.4, 4.6))), (9.5, 24, ((8.0, 14.0, 5.4), (14.6, 19.8, 3.9)))):
        b.cyl('d_oak', (x, 0, 3), (x, 0, mh), 0.34, 0.16, 6)
        for z0, z1, w in rows:
            sail(x, z0, z1, w, 1.5)
        b.cyl('d_oak', (x, 0, rows[-1][1] + 0.6), (x, 0, rows[-1][1] + 1.3), 0.9, 0.8, 8)
        for s in (-1, 1):
            for dx in (-1.6, 0, 1.6):
                b.bar('d_cable', (x, 0, mh * 0.72), (x + dx - 0.6, s * 3.8, 4.0), 0.06)
        b.boxz('tint', x - 2.6, x, -0.05, 0.05, mh - 1.5, mh)               # pennants
    b.bar('d_cable', (9.5, 0, 22), (22.5, 0, 8.1), 0.06)
    b.bar('d_cable', (0, 0, 26), (9.5, 0, 12), 0.06)
    b.cyl('d_oak', (-16, 0, 7), (-17.4, 0, 12.5), 0.14, 0.1, 5)
    b.boxz('tint', -21.6, -17.2, -0.06, 0.06, 9.6, 12.4)                    # the ensign at the stern
    b.done()


@model('millsail')
def m_millsail():   # a windmill's four sails, turning about the X axis at the origin; 9 m arms
    b = B('sails')
    b.cyl('d_oak', (-0.6, 0, 0), (0.6, 0, 0), 0.45, 0.35, 8)
    for k in range(4):
        a = k * math.pi / 2 + 0.3
        u = Vector((0, math.cos(a), math.sin(a)))
        v = Vector((0, -math.sin(a), math.cos(a)))
        o = Vector((0.4, 0, 0))
        b.bar('d_oak', o, o + u * 9.4, 0.3)
        for j in range(9):
            p = o + u * (1.8 + j * 0.92)
            b.bar('d_timb', p, p + v * 1.9, 0.12)
        b.bar('d_timb', o + u * 1.8 + v * 1.9, o + u * 9.2 + v * 1.9, 0.12)
        c = o + u * 5.5 + v * 0.95 + Vector((0.08, 0, 0))
        M = Matrix.Translation(c) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Diagonal((0.05, 7.4, 1.75, 1))
        b._tag(bmesh.ops.create_cube(b.bm, size=1.0, matrix=M)['verts'], 'd_sail')
    b.done()


@model('canoe')
def m_canoe():   # a Lenape dugout canoe with two paddlers, about 8 m
    b = B('canoe')
    b.prism('d_bark', [(-4, 0.55), (-3.2, 0.05), (3.2, 0.05), (4, 0.55), (3.3, 0.6), (-3.3, 0.6)], -0.42, 0.42, axes='xzy')
    b.boxz('under', -3.1, 3.1, -0.3, 0.3, 0.55, 0.62)
    for x, c in ((-1.8, 'd_bark'), (1.6, 'd_cow')):
        b.cyl(c, (x, 0, 0.6), (x, 0, 1.25), 0.27, 0.2, 6)
        b.sphere('d_cow', (x, 0, 1.45), 0.15, 6, 4)
        b.bar('d_oak', (x + 0.5, 0.75, 0.2), (x + 0.2, -0.1, 1.5), 0.07)
    b.done()


@model('cow')
def m_cow():
    b = B('cow')
    b.boxz('tint', -0.95, 0.7, -0.35, 0.35, 0.75, 1.4)
    b.boxz('tint', 0.6, 1.25, -0.18, 0.18, 1.1, 1.62)
    for x in (-0.75, 0.5):
        for y in (-0.24, 0.24):
            b.boxz('legs', x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0, 0.8)
    b.bar('d_wht', (0.95, -0.3, 1.75), (0.95, 0.3, 1.75), 0.07)
    b.done()


@model('dio_dutch')
def m_dio_dutch():
    """New Amsterdam as it looked about 1660, squeezed onto one stand and seen from the East River. X runs along the waterfront
    (Pearl Street) from the harbour, at the left, to the wall at the right; Y runs inland to the Hudson. Ground is Z = 0."""
    import random
    r = random.Random(1660)
    X0, X1, Y0, Y1, BOT, SEA = -140.0, 168.0, -62.0, 118.0, -8.0, -2.0
    sm = lambda a, b, t: (lambda q: q * q * (3 - 2 * q))(max(0.0, min(1.0, (t - a) / (b - a))))
    CAN = (36.0, 44.0, 84.0)                                                # the canal: x from, x to, its inland end
    FX, FY = -76.0, 50.0                                                    # the fort's centre
    WALL = 140.0

    def ground(x, y):
        front = y - (-9.0 + 2.2 * math.sin(x * 0.07)) if x < -16 else (y + 7.0) * 2.4
        left = x - (-125.0 + 5 * math.sin(y * 0.06))
        back = (106.0 + 4 * math.sin(x * 0.05) - y)
        d = min(front, left, back)
        z = -3.4 * (1 - sm(-7, 9, d))
        if CAN[0] < x < CAN[1] and y < CAN[2]:
            z = min(z, -3.2)
        return z

    def mat(x, y):
        z = ground(x, y)
        if z < -0.7:
            return 'd_shore'
        if CAN[0] - 7 < x < CAN[1] + 7 and y < CAN[2] + 6:
            return 'd_path'
        if x > WALL + 2:
            return 'd_past' if (int(x / 12) + int(y / 15)) % 2 else 'd_past2'
        if -44 < x and (-5 < y < 4 or 31 < y < 38 and x > -30 or 60 < y < 66 and x > -30 or 85 < y < 94) or WALL - 9 < x <= WALL + 2:
            return 'd_path'
        if -46 < x < -26 and 4 <= y < 92:
            return 'd_path'
        if x < -40:
            return 'd_past' if (int(x / 9) + int(y / 11)) % 2 else 'd_past2'
        return 'd_gsoil' if (int(x / 8) + int(y / 8)) % 4 == 0 else 'd_past'

    base = B('base')
    st = 4.0
    nx, ny = int(round((X1 - X0) / st)), int(round((Y1 - Y0) / st))
    G = [[base.bm.verts.new((X0 + i * st, Y0 + j * st, ground(X0 + i * st, Y0 + j * st))) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            x, y = X0 + (i + 0.5) * st, Y0 + (j + 0.5) * st
            base.bm.faces.new([G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]).material_index = base._mi(mat(x, y))
    for (xa, ya, xb, yb, n) in ((X0, Y0, X1, Y0, nx), (X1, Y0, X1, Y1, ny), (X1, Y1, X0, Y1, nx), (X0, Y1, X0, Y0, ny)):
        for k in range(n):
            p, q = (xa + (xb - xa) * k / n, ya + (yb - ya) * k / n), (xa + (xb - xa) * (k + 1) / n, ya + (yb - ya) * (k + 1) / n)
            quad(base, 'd_soil', [(p[0], p[1], BOT + 2.4), (q[0], q[1], BOT + 2.4), (q[0], q[1], ground(*q)), (p[0], p[1], ground(*p))])
            quad(base, 'd_schist', [(p[0], p[1], BOT), (q[0], q[1], BOT), (q[0], q[1], BOT + 2.4), (p[0], p[1], BOT + 2.4)])
    quad(base, 'd_schist2', [(X0, Y0, BOT), (X1, Y0, BOT), (X1, Y1, BOT), (X0, Y1, BOT)])
    base.done()
    wa = B('water')
    wa.boxz('d_bay', X0 + 0.05, X1 - 0.05, Y0 + 0.05, -3.0, SEA - 1.2, SEA)
    wa.boxz('d_bay', X0 + 0.05, -112, -3.0, Y1 - 0.05, SEA - 1.2, SEA)
    wa.boxz('d_bay', -112, X1 - 0.05, 98, Y1 - 0.05, SEA - 1.2, SEA)
    for k in range(120):
        x, y = r.uniform(X0 + 4, X1 - 16), r.uniform(Y0 + 2, -14)
        L = r.uniform(4, 13)
        wa.boxz('d_bay2', x, x + L, y, y + 0.35, SEA, SEA + 0.03)
    for k in range(26):
        y = r.uniform(-8, Y1 - 4)
        x = r.uniform(X0 + 2, -129)
        wa.boxz('d_bay2', x, x + r.uniform(3, 7), y, y + 0.35, SEA, SEA + 0.03)
    wa.done()

    # ---- the canal down the middle of town (now Broad Street), with its plank sides and bridges; filled in 1676
    cn = B('cn_canal')
    cn.boxz('d_bay', CAN[0], CAN[1], -8, CAN[2] - 1, SEA - 0.8, SEA)
    for x in (CAN[0] + 0.2, CAN[1] - 0.2):
        cn.boxz('d_pal2', x - 0.2, x + 0.2, -7, CAN[2], -3.2, 0.25)
        for i in range(22):
            cn.boxz('d_pal', x - 0.32, x + 0.32, -6 + i * 4.1, -5.55 + i * 4.1, -3.2, 0.7)
    cn.boxz('d_pal2', CAN[0], CAN[1], CAN[2] - 1.2, CAN[2] - 0.8, -3.2, 0.3)
    for y, w in ((0.0, 3.4), (34.5, 2.6), (63.0, 2.6)):                     # three bridges, humped so boats can pass
        n = 10
        for i in range(n):
            xa, xb = CAN[0] - 2 + 12 * i / n, CAN[0] - 2 + 12 * (i + 1) / n
            z = 1.7 * math.sin(math.pi * (i + 0.5) / n) + 0.12
            cn.boxz('d_plank', xa, xb + 0.05, y - w / 2, y + w / 2, z - 0.22, z)
        for s in (-1, 1):
            for i in range(6):
                x = CAN[0] - 1.4 + 10.8 * i / 5
                z = 1.7 * math.sin(math.pi * (i + 0.12) / 5.24)
                cn.bar('d_wht', (x, y + s * w / 2, z), (x, y + s * w / 2, z + 1.0), 0.14)
            P = [(CAN[0] - 1.4 + 10.8 * i / 10, y + s * w / 2, 1.7 * math.sin(math.pi * (i + 0.24) / 10.48) + 1.0) for i in range(11)]
            for p, q in zip(P, P[1:]):
                cn.bar('d_wht', p, q, 0.14)
    for x, y, a in ((40.3, 14, 88), (39.4, 48, 92), (41.0, 74, 86), (38.6, 24, 90)):   # rowing boats
        with placed(cn, x, y, SEA, a):
            cn.prism('d_oak', [(-2.4, 0), (-2.0, -0.8), (1.4, -0.8), (2.6, 0), (1.4, 0.8), (-2.0, 0.8)], -0.1, 0.55, axes='xyz')
            cn.boxz('d_plank', -1.8, 1.5, -0.55, 0.55, 0.5, 0.57)
    cn.done()
    cf = B('cf_street')
    cf.boxz('d_path', CAN[0], CAN[1], -7.5, CAN[2], -0.6, 0.03)
    cf.boxz('d_fieldst', CAN[0] + 2.2, CAN[1] - 2.2, -7.5, CAN[2], 0.02, 0.07)
    cf.boxz('d_pal2', CAN[0] - 0.2, CAN[1] + 0.2, -7.9, -7.4, -3.2, 0.3)
    cf.done()

    # ---- Fort Amsterdam: earth walls with a bastion at each corner
    ft = B('fort')
    a, f, t = 29.0, 11.0, 15.0
    tr = []
    for sx, sy in ((1, -1), (1, 1), (-1, 1), (-1, -1)):
        q = [(a - f, -a), (a - f + 2.0, -a - 7.5), (a + t, -a - t), (a + 7.5, -a + f - 2.0), (a, -a + f)]
        k = [(1, -1), (1, 1), (-1, 1), (-1, -1)].index((sx, sy))
        for x, y in q:
            for _ in range(k):
                x, y = -y, x
            tr.append((x, y))
    lo, hi = offset_poly(tr, 1.9), tr
    inn = [(-a + 6, -a + 6), (a - 6, -a + 6), (a - 6, a - 6), (-a + 6, a - 6)]
    H = 5.6
    with placed(ft, FX, FY, 0, 0):
        V0 = [ft.bm.verts.new((x, y, -0.4)) for x, y in lo]
        V1 = [ft.bm.verts.new((x, y, H)) for x, y in hi]
        I1 = [ft.bm.verts.new((x, y, H)) for x, y in inn]
        I0 = [ft.bm.verts.new((x * 0.94, y * 0.94, 0.1)) for x, y in inn]
        n = len(tr)
        for i in range(n):
            ft.bm.faces.new([V0[i], V0[(i + 1) % n], V1[(i + 1) % n], V1[i]]).material_index = ft._mi('d_ramp2' if i % 2 else 'd_ramp')
        for i in range(4):
            ft.bm.faces.new([I1[i], I1[(i + 1) % 4], I0[(i + 1) % 4], I0[i]]).material_index = ft._mi('d_ramp2')
        ft.bm.faces.new(I0).material_index = ft._mi('d_path')
        ed = [ft.bm.edges.get((V1[i], V1[(i + 1) % n])) for i in range(n)] + [ft.bm.edges.get((I1[i], I1[(i + 1) % 4])) for i in range(4)]
        g = bmesh.ops.triangle_fill(ft.bm, use_beauty=True, edges=ed)
        for fc in g['geom']:
            if isinstance(fc, bmesh.types.BMFace):
                fc.material_index = ft._mi('d_ramp')
        for (xa, ya), (xb, yb) in zip(tr, tr[1:] + tr[:1]):                  # a timber breastwork along the top
            L = math.hypot(xb - xa, yb - ya)
            m = max(1, int(L / 1.1))
            for i in range(m):
                x, y = xa + (xb - xa) * (i + 0.5) / m, ya + (yb - ya) * (i + 0.5) / m
                ft.box('d_pal', x * 0.985, y * 0.985, H + 0.45, L / m * 0.86, 0.22, 0.95, math.atan2(yb - ya, xb - xa))
        for sx in (-1, 1):                                                   # guns on the bastions
            for sy in (-1, 1):
                for k in range(3):
                    x, y = sx * (a + 6.5 - k * 3.4), sy * (a + 1.5 + k * 2.4)
                    ang = math.atan2(sy * 1.0, sx * (1.0 - 0.8 * k))
                    ft.box('d_oak', x, y, H + 0.45, 1.8, 0.8, 0.5, ang)
                    c, s = math.cos(ang), math.sin(ang)
                    ft.cyl('d_iron', (x - c * 1.0, y - s * 1.0, H + 0.95), (x + c * 1.7, y + s * 1.7, H + 1.05), 0.26, 0.19, 8)
        ft.boxz('d_timb', a - 7, a + 0.6, -3.2, 3.2, 0, H + 1.4)             # the gate toward Broadway
        ft.boxz('under', a + 0.5, a + 2.1, -1.8, 1.8, 0, 3.8)
        ft.boxz('d_rooft2', a - 7.4, a + 1.0, -3.6, 3.6, H + 1.4, H + 1.8)
        with placed(ft, 9.0, -9.5, 0.1, 0):                                  # the stone church of 1642 with its double roof
            ft.boxz('d_fieldst', -11, 11, -8.2, 8.2, 0, 5.6)
            for yy in (-4.1, 4.1):
                ft.prism('d_fieldst2', [(yy - 4.1, 5.6), (yy, 12.2), (yy + 4.1, 5.6)], -11, 11, axes='yzx')
                for s in (-1, 1):
                    ft.prism('d_rslate', [(yy + s * 4.4, 5.3), (yy, 12.5), (yy, 12.1), (yy + s * 4.4, 4.9)][:: -s], -11.3, 11.3, axes='yzx')
            for i in range(4):
                for s in (-1, 1):
                    ft.boxz('d_win', -8.6 + i * 5.2, -6.9 + i * 5.2, *sorted((s * 8.2, s * 8.32)), 1.4, 4.6)
            for yy in (-4.1, 4.1):
                ft.boxz('d_win', 11.0, 11.12, yy - 1.1, yy + 1.1, 1.8, 5.4)
            ft.boxz('d_wht', -10.4, -7.0, -1.7, 1.7, 9.0, 14.0)
            ft.lathe('d_rslate', [(2.7, 14.0), (0.2, 20.5)], 4, -8.7, 0, 1, 1, math.pi / 4)
            ft.sphere('d_gold', (-8.7, 0, 20.9), 0.35, 6, 4)
            ft.boxz('d_gold', -9.5, -7.9, -0.06, 0.06, 21.2, 21.8)
        with placed(ft, -13.5, 6.0, 0.1, 90):                                # the director's house
            ft.boxz('d_rbrick', -12, 12, -4, 4, 0, 6.6)
            for s in (-1, 1):
                ft.prism('d_rooft', [(s * 4.4, 6.3), (0, 11.6), (0, 11.2), (s * 4.4, 5.9)][:: -s], -12, 12, axes='yzx')
            for x0, x1 in ((-12.5, -12.0), (12.0, 12.5)):
                ft.prism('d_ybrick', gable(8.0, 6.6, 11.4, 4), x0, x1, axes='yzx')
            for i in range(6):
                for z in (1.0, 4.0):
                    for s in (-1, 1):
                        ft.boxz('d_win', -10.4 + i * 3.8, -9.2 + i * 3.8, *sorted((s * 4.0, s * 4.1)), z, z + 1.7)
            for x in (-7, 7):
                ft.boxz('d_rbrick', x - 0.6, x + 0.6, -0.5, 0.5, 10.8, 13.0)
        with placed(ft, 6.0, 15.5, 0.1, 0):                                  # barracks
            ft.boxz('d_timb', -13, 13, -3, 3, 0, 3.4)
            for s in (-1, 1):
                ft.prism('d_thatch', [(s * 3.5, 3.1), (0, 7.0), (0, 6.6), (s * 3.5, 2.7)][:: -s], -13.3, 13.3, axes='yzx')
            for i in range(7):
                ft.boxz('d_win', -11.5 + i * 3.8, -10.5 + i * 3.8, -3.08, -3.0, 1.2, 2.3)
    ft.cyl('d_wht', (FX - 31, FY - 31, H), (FX - 31, FY - 31, H + 21), 0.26, 0.16, 8)   # the great flagstaff on the corner bastion
    ft.sphere('d_gold', (FX - 31, FY - 31, H + 21.3), 0.4, 6, 4)
    ft.done()

    def flag(name, stripes):
        b = B(name)
        x0, y0, z0 = FX - 31, FY - 31, H + 14.4
        n = 8
        for i in range(n):
            xa, xb = x0 - 0.2 - 10.0 * i / n, x0 - 0.2 - 10.0 * (i + 1) / n
            wy = lambda q: 0.7 * math.sin(q * 0.75)
            for m, u0, u1 in stripes:
                za, zb = z0 + 6.4 * u0, z0 + 6.4 * u1
                quad(b, m, [(xa, y0 + wy(i), za), (xb, y0 + wy(i + 1), za), (xb, y0 + wy(i + 1), zb), (xa, y0 + wy(i), zb)])
        b.done()
    flag('f1_dutch', [('d_blue', 0, 1 / 3), ('d_white', 1 / 3, 2 / 3), ('d_orange', 2 / 3, 1)])
    flag('f2_english', [('d_white', 0, 0.38), ('d_red', 0.38, 0.62), ('d_white', 0.62, 1)])

    # ---- the windmill by the fort
    wm = B('windmill')
    mx, my = -106.0, 92.0
    for a1 in range(4):
        c, s = math.cos(a1 * math.pi / 2), math.sin(a1 * math.pi / 2)
        wm.bar('d_oak', (mx + c * 3.6, my + s * 3.6, 0), (mx, my, 5.2), 0.5)
    wm.cyl('d_oak', (mx, my, 0), (mx, my, 6), 0.55, 0.5, 8)
    with placed(wm, mx, my, 5.0, -52):
        wm.boxz('d_timb', -3.2, 3.2, -2.5, 2.5, 0, 7.4)
        wm.prism('d_thatch', [(-2.9, 7.2), (-2.3, 9.2), (0, 10.6), (2.3, 9.2), (2.9, 7.2)], -3.5, 3.5, axes='yzx')
        for z in (1.6, 4.4):
            wm.boxz('d_win', 0.6, 1.5, -2.58, -2.5, z, z + 1.2)
        wm.bar('d_oak', (-3, 0, 0.6), (-9.5, 0, -4.6), 0.34)                 # the tail pole that turns it to the wind
        for i in range(10):
            wm.boxz('d_timb', -3.6 - i * 0.55, -3.1 - i * 0.55, -0.9, 0.9, -0.4 - i * 0.46, -0.25 - i * 0.46)
        wm.bar('d_oak', (2.8, 0, 7.6), (4.4, 0, 7.9), 0.5)
    wm.done()

    # ---- houses with stepped gables along the streets
    hs = B('houses')
    hb = B('houses2')
    WALLS = [('d_ybrick', 'd_ybrick'), ('d_rbrick', 'd_ybrick'), ('d_timb', 'd_rbrick'), ('d_wht', 'd_wht'), ('d_timb', 'd_timb'), ('d_rbrick', 'd_rbrick'), ('d_ybrick', 'd_rbrick')]
    ROOFS = ['d_rooft', 'd_rooft', 'd_rooft2', 'd_rooft2', 'd_thatch', 'd_rslate']
    count = 0

    def row(b, x, y, dx, dy, length, turn, gap=(0.6, 2.6), big=0.3):
        nonlocal count
        s = 0.0
        while s < length - 4.4:
            w = r.uniform(4.8, 6.6) if r.random() > big else r.uniform(6.6, 7.8)
            if s + w > length:
                break
            two = r.random() < big + 0.15
            wall, front = r.choice(WALLS)
            roof = r.choice(ROOFS)
            with placed(b, x + dx * (s + w / 2), y + dy * (s + w / 2), 0, turn):
                dutch_house(b, r, w, r.uniform(7.5, 10.5), 5.4 if two else 3.0, wall, roof, front, 0 if wall == 'd_timb' and front == 'd_timb' else r.choice((4, 4, 5)), 2 if two else 1)
            count += 1
            s += w + r.uniform(*gap)
    row(hs, -20, 5, 1, 0, 48, 0, big=0.45)                                   # Pearl Street, facing the river
    row(hs, 52, 5, 1, 0, 36, 0, big=0.5)
    row(hs, 113, 5, 1, 0, 18, 0)
    row(hs, 28, 18, 0, 1, 12, 90)                                            # along the canal
    row(hs, 28, 41, 0, 1, 18, 90, big=0.5)
    row(hs, 28, 69, 0, 1, 14, 90)
    row(hs, 52, 30, 0, -1, 12, -90)
    row(hs, 52, 59, 0, -1, 18, -90, big=0.5)
    row(hs, 52, 83, 0, -1, 14, -90)
    row(hb, -18, 39, 1, 0, 34, 0)                                            # Stone Street and the streets behind
    row(hb, 64, 39, 1, 0, 62, 0)
    row(hb, 16, 30, -1, 0, 34, 180, (1.0, 5.0))
    row(hb, 126, 30, -1, 0, 60, 180, (1.0, 6.0))
    row(hb, -18, 67, 1, 0, 34, 0, (1.5, 8.0))
    row(hb, 64, 67, 1, 0, 62, 0, (1.5, 9.0))
    row(hb, 16, 59, -1, 0, 32, 180, (3.0, 9.0))
    row(hb, 126, 59, -1, 0, 60, 180, (3.0, 11.0))
    row(hb, -14, 95, 1, 0, 140, 0, (4.0, 16.0))                              # Broadway
    row(hb, 126, 84, -1, 0, 70, 180, (5.0, 14.0))
    row(hb, 20, 84, -1, 0, 34, 180, (3.0, 9.0))
    print('houses', count)
    with placed(hs, 100, 6, 0, 0):                                           # the Stadt Huys: City Hall, once the City Tavern
        hs.boxz('d_fieldst', -8.6, 8.6, 0, 11, 0, 9.6)
        for s in (-1, 1):
            hs.prism('d_rooft', [(5.5 + s * 6.0, 9.2), (5.5, 18.0), (5.5, 17.5), (5.5 + s * 6.0, 8.7)][:: -s], -8.4, 8.4, axes='yzx')
        for x0, x1 in ((-9.1, -8.5), (8.5, 9.1)):
            hs.prism('d_ybrick', [(y + 5.5, z) for y, z in gable(11.0, 9.6, 17.6, 6)], x0, x1, axes='yzx')
            for zz, yy in ((1.4, 2.2), (1.4, 8.0), (4.4, 2.2), (4.4, 8.0), (7.2, 2.2), (7.2, 8.0), (10.6, 4.2), (10.6, 6.8), (13.4, 5.5)):
                hs.boxz('d_win', *((x0 - 0.08, x0) if x0 < 0 else (x1, x1 + 0.08)), yy - 0.5, yy + 0.5, zz, zz + 1.4)
        for f in range(3):
            for i in range(6):
                if not (f == 0 and i in (2, 3)):
                    hs.boxz('d_win', -7.4 + i * 2.7, -6.3 + i * 2.7, -0.1, 0.0, 1.3 + f * 2.9, 3.0 + f * 2.9)
                    hs.boxz('d_red2', -6.25 + i * 2.7, -5.85 + i * 2.7, -0.12, 0.0, 1.3 + f * 2.9, 3.0 + f * 2.9)
        hs.boxz('d_oak', -1.2, 1.2, -0.12, 0.0, 0.5, 3.2)
        for k in range(4):
            hs.boxz('d_fieldst2', -2.6 + k * 0.3, 2.6 - k * 0.3, -2.4 + k * 0.6, 0, 0.0, 0.14 * (k + 1))
        for x in (-4.6, 4.6):                                                # dormers
            hs.boxz('d_ybrick', x - 1.1, x + 1.1, 0.4, 3.6, 9.6, 12.4)
            hs.prism('d_rooft2', [(x - 1.4, 12.3), (x, 13.8), (x + 1.4, 12.3)], 0.2, 4.6, axes='xzy')
            hs.boxz('d_win', x - 0.5, x + 0.5, 0.3, 0.4, 10.3, 11.9)
        hs.boxz('d_wht', -1.3, 1.3, 4.2, 6.8, 17.2, 19.6)                    # the bell cupola
        for a1 in (-1.1, 1.1):
            for c1 in (4.4, 6.6):
                hs.bar('d_wht', (a1, c1, 19.6), (a1, c1, 21.6), 0.24)
        hs.lathe('d_rslate', [(2.2, 21.6), (1.4, 22.6), (0.15, 24.8)], 8, 0, 5.5)
        hs.sphere('d_gold', (0, 5.5, 20.7), 0.6, 8, 6)
        for x in (-7.6, 7.6):
            hs.boxz('d_rbrick', x - 0.7, x + 0.7, 5.0, 6.2, 17.4, 20.0)
    hs.done()
    hb.done()

    # ---- the waterfront: plank bulkhead, half-moon battery, pier, crane
    wf = B('waterfront')
    for i in range(int((132 + 16) / 1.0)):
        x = -16 + i
        if CAN[0] < x < CAN[1]:
            continue
        wf.boxz('d_pal' if i % 3 else 'd_pal2', x, x + 0.94, -7.6, -7.25, -3.4, 0.3 + 0.12 * (i % 2))
        if i % 5 == 0:
            wf.boxz('d_pal2', x, x + 0.4, -8.0, -7.6, -3.4, 0.7)
    for k in range(15):                                                      # a little gun platform in front of City Hall
        a1 = math.pi + math.pi * k / 14
        wf.box('d_pal', 100 + 11 * math.cos(a1), -7.4 + 8.0 * math.sin(a1), -1.2, 2.0, 0.4, 3.6, a1 + math.pi / 2)
    wf.prism('d_path', [(100 + 10.7 * math.cos(math.pi + math.pi * k / 14), -7.4 + 7.7 * math.sin(math.pi + math.pi * k / 14)) for k in range(15)], -2.4, 0.05, axes='xyz')
    for a1 in (-2.2, -math.pi / 2, -0.95):
        x, y = 100 + 6.6 * math.cos(a1), -7.4 + 5.0 * math.sin(a1)
        wf.box('d_oak', x, y, 0.45, 1.8, 0.8, 0.5, a1)
        wf.cyl('d_iron', (x - math.cos(a1), y - math.sin(a1), 0.95), (x + 1.7 * math.cos(a1), y + 1.7 * math.sin(a1), 1.05), 0.26, 0.19, 8)
    wf.boxz('d_plank', 2, 8, -34, -7, -0.35, -0.05)                           # the pier
    for i in range(7):
        for x in (2.4, 7.6):
            wf.cyl('d_pal2', (x, -33.4 + i * 4.3, -3.6), (x, -33.4 + i * 4.3, 0.5), 0.3, None, 6)
    wf.cyl('d_oak', (5, -30, 0), (5, -30, 6.2), 0.36, 0.26, 6)                 # a crane, barrels and bales
    wf.bar('d_oak', (5, -30, 5.8), (10.4, -30, 8.4), 0.34)
    wf.bar('d_cable', (10.3, -30, 8.3), (10.3, -30, 3.0), 0.09)
    wf.boxz('d_wood', 9.6, 11.0, -30.7, -29.3, 1.8, 3.0)
    for k in range(22):
        x, y = r.uniform(2.8, 7.2), r.uniform(-28, -9)
        wf.cyl('d_wood', (x, y, -0.05), (x, y, 0.95), 0.38, 0.34, 8) if k % 3 else wf.box('d_aw4', x, y, 0.35, 1.1, 0.8, 0.8, r.uniform(0, 3))
    for k in range(26):
        x, y = r.choice((r.uniform(-14, 34), r.uniform(46, 86))), r.uniform(-6.6, -4.6)
        wf.cyl('d_wood', (x, y, 0), (x, y, 1.0), 0.38, 0.34, 8)
    for x, y, a1 in ((-6, -13, 12), (18, -12, -8), (58, -14, 20), (76, -12, 4), (-60, -14, 30), (118, -13, -12)):   # boats pulled up or tied alongside
        with placed(wf, x, y, SEA, a1):
            wf.prism('d_oak', [(-2.8, 0), (-2.3, -0.95), (1.6, -0.95), (3.0, 0), (1.6, 0.95), (-2.3, 0.95)], -0.1, 0.6, axes='xyz')
            wf.boxz('d_plank', -2.0, 1.7, -0.6, 0.6, 0.55, 0.62)
    wf.done()

    # ---- the wall (Wall Street), with its two gates and five bastions
    wl = B('wall')
    y0, y1 = -6.0, 104.0
    n = int((y1 - y0) / 0.62)
    for i in range(n):
        y = y0 + (i + 0.5) * (y1 - y0) / n
        if 0.0 < y < 4.6 or 86 < y < 92:
            continue
        wl.boxz('d_pal' if i % 4 else 'd_pal2', WALL - 0.16, WALL + 0.16, y - 0.29, y + 0.29, -0.4, 2.75 + 0.1 * (i % 2))
    for ya, yb in ((y0, -0.2), (4.8, 85.8), (92.2, y1)):
        wl.prism('d_ramp', [(WALL - 4.2, -0.1), (WALL - 1.6, 1.5), (WALL - 0.2, 1.5), (WALL - 0.2, -0.1)], ya, yb, axes='xzy')
        wl.boxz('d_pal2', WALL + 0.16, WALL + 0.32, ya, yb, 1.9, 2.15)
    wl.prism('d_gsoil', [(WALL + 1.6, 0.02), (WALL + 3.0, -0.6), (WALL + 5.0, -0.6), (WALL + 6.4, 0.02), (WALL + 6.4, 0.12), (WALL + 1.6, 0.12)], 6, 85, axes='xzy')
    for y in (14, 32, 50, 68, 98):
        wl.prism('d_ramp', [(WALL - 0.5, y - 4.4), (WALL + 7.5, y - 4.4), (WALL + 9.6, y), (WALL + 7.5, y + 4.4), (WALL - 0.5, y + 4.4)], -0.2, 1.9, axes='xyz')
        for (xa, ya), (xb, yb) in zip([(0, -4.6), (7.7, -4.6), (9.9, 0), (7.7, 4.6)], [(7.7, -4.6), (9.9, 0), (7.7, 4.6), (0, 4.6)]):
            L = math.hypot(xb - xa, yb - ya)
            m = int(L / 0.62)
            for i in range(m):
                q = (i + 0.5) / m
                wl.box('d_pal', WALL + xa + (xb - xa) * q, y + ya + (yb - ya) * q, 1.5, 0.56, 0.24, 3.4, math.atan2(yb - ya, xb - xa))
        wl.box('d_oak', WALL + 5.6, y, 2.3, 1.8, 0.8, 0.5)
        wl.cyl('d_iron', (WALL + 4.6, y, 2.8), (WALL + 8.4, y, 2.95), 0.26, 0.19, 8)
    for y, big in ((2.3, True), (89.0, False)):                                # Water Gate and Land Gate
        for d in (-2.7, 2.7):
            wl.boxz('d_oak', WALL - 0.5, WALL + 0.5, y + d - 0.4, y + d + 0.4, 0, 5.2 if big else 4.4)
        wl.boxz('d_oak', WALL - 0.6, WALL + 0.6, y - 3.4, y + 3.4, 4.5 if big else 3.8, 5.2 if big else 4.4)
        if big:
            wl.prism('d_rooft2', [(y - 3.8, 5.2), (y, 7.6), (y + 3.8, 5.2)], WALL - 1.6, WALL + 1.6, axes='yzx')
        for d in (-1, 1):
            wl.box('d_pal2', WALL + 1.2, y + d * 2.3, 1.9, 2.3, 0.2, 3.6, d * 0.9)
    wl.done()

    # ---- gardens, orchards, fences, and the farmland beyond the wall
    gd = B('gardens')

    def garden(x0, x1, y0, y1):
        gd.boxz('d_gsoil', x0, x1, y0, y1, 0.0, 0.05)
        kind = r.random()
        if kind < 0.45:                                                       # rows of cabbages
            nx1, ny1 = int((x1 - x0) / 1.7), int((y1 - y0) / 1.6)
            for i in range(nx1):
                for j in range(ny1):
                    gd.ico('d_gard' if (i + j) % 2 else 'd_gard2', (x0 + 0.9 + i * 1.7, y0 + 0.8 + j * 1.6, 0.2), 0.45, 1, 1, 1, 0.7)
        elif kind < 0.75:                                                     # a formal Dutch garden: four beds round a path
            mx1, my1 = (x0 + x1) / 2, (y0 + y1) / 2
            for sx in (-1, 1):
                for sy in (-1, 1):
                    xa, xb = sorted((mx1 + sx * 0.8, mx1 + sx * ((x1 - x0) / 2 - 0.7)))
                    ya, yb = sorted((my1 + sy * 0.8, my1 + sy * ((y1 - y0) / 2 - 0.7)))
                    gd.boxz('d_gard', xa, xb, ya, yb, 0, 0.55)
                    gd.boxz(r.choice(('d_ochre', 'd_red2', 'd_gard2', 'd_wht')), xa + 0.5, xb - 0.5, ya + 0.5, yb - 0.5, 0.4, 0.68)
            gd.ico('d_leaf3', (mx1, my1, 1.2), 1.0, 1)
        else:                                                                 # fruit trees
            for i in range(int((x1 - x0) / 4.6)):
                for j in range(int((y1 - y0) / 4.6)):
                    tree(gd, x0 + 2.4 + i * 4.6, y0 + 2.4 + j * 4.6, 0, r.uniform(3.6, 4.6), 'd_leaf2', 1.5)
        for xa, ya, xb, yb in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)):
            L = math.hypot(xb - xa, yb - ya)
            m = max(2, int(L / 2.2))
            for i in range(m):
                gd.boxz('d_pal', xa + (xb - xa) * i / m - 0.08, xa + (xb - xa) * i / m + 0.08, ya + (yb - ya) * i / m - 0.08, ya + (yb - ya) * i / m + 0.08, 0, 1.0)
            gd.bar('d_pal', (xa, ya, 0.8), (xb, yb, 0.8), 0.1)
    for x0, x1, y0, y1 in ((-18, -6, 17, 20.5), (-4, 8, 17, 20.5), (66, 78, 17, 20), (80, 90, 17, 20), (112, 124, 16, 20), (-17, -5, 50.5, 56), (-3, 10, 50.5, 55), (68, 82, 50.5, 57), (86, 100, 50.5, 57), (104, 120, 50.5, 57),
                           (-16, -4, 78, 83), (62, 74, 78, 83), (92, 106, 78, 82), (110, 124, 78, 83), (-32, -20, 97, 104), (6, 18, 105.5, 105.6)):
        if y1 - y0 > 2:
            garden(x0, x1, y0, y1)
    for x0, x1, y0, y1 in ((146.5, 158, 8, 28), (150, 166, 34, 52), (149, 165, 58, 80)):
        garden(x0 + 5, min(x1 + 2, 166.5), y0, y1)
    for k in range(40):
        x, y = r.choice(((r.uniform(151, 166), r.uniform(-4, 102)), (r.uniform(-122, -112), r.uniform(6, 80)), (r.uniform(-60, -20), r.uniform(94, 103)), (r.uniform(-124, -50), r.uniform(-3, 4))))
        if ground(x, y) > -0.3:
            tree(gd, x, y, 0, r.uniform(6, 10), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(1.9, 3.0))
    for x, y in ((-36, 26), (-32, 22), (-38, 62), (-28, 70), (-34, 78)):       # market stalls outside the fort gate
        gd.boxz('d_wood', x - 1.6, x + 1.6, y - 0.8, y + 0.8, 0.8, 0.95)
        for a1 in (-1.5, 1.5):
            for c1 in (-0.75, 0.75):
                gd.bar('d_pal', (x + a1, y + c1, 0), (x + a1, y + c1, 2.4), 0.12)
        gd.prism(r.choice(('d_wht', 'd_red2', 'd_ochre')), [(x - 1.9, 2.3), (x, 3.0), (x + 1.9, 2.3), (x + 1.9, 2.2), (x - 1.9, 2.2)], y - 1.0, y + 1.0, axes='xzy')
        for q in range(5):
            gd.ico(('d_gard2', 'd_orange', 'd_red2')[q % 3], (x - 1.2 + q * 0.6, y, 1.1), 0.24, 1)
    gd.done()


# ------------------------------------------------------------------ Ellis Island
DIO9 = {'d_ebrick': '#a8553f', 'd_ebrick2': '#96503e', 'd_elime': '#ece2cd', 'd_ecop': '#6fa391', 'd_ecop2': '#5b8a7a', 'd_eslate': '#6a6f70', 'd_eslate2': '#7b5146', 'd_sea1': '#6394ab', 'd_sea2': '#78a7ba',
        'd_quay': '#b9ad98', 'd_quay2': '#a3967f', 'd_gravel': '#d8c9a9', 'd_grn2': '#a3b87c', 'd_grn3': '#94ab6e', 'd_flagr': '#b5302a', 'd_flagb': '#2f4a7a', 'd_flagw': '#f4f1ea', 'd_ivy': '#5f7d46', 'd_ivy2': '#74904f',
        'd_trunk1': '#6b4a30', 'd_trunk2': '#8c6a44', 'd_trunk3': '#4f5b4a', 'd_trunk4': '#7a3b30', 'd_wick': '#c7a56a', 'd_sheet': '#d9cfba', 'd_lead': '#8b9294', 'd_mod': '#d9c7a6',
        'di_ehall': '#efe5d0', 'di_eceil': '#e9dfca', 'di_etile': '#cfae7c', 'di_etile2': '#b98f60', 'di_efloor': '#d9c7a8', 'di_eslab': '#c9b48f', 'di_ebag': '#cbbd9f', 'di_erail': '#f3eddf', 'di_edesk': '#8a5f3a', 'di_ebench': '#9c7142', 'di_epipe': '#4b5052', 'di_estair': '#bca27a'}
for k, v in DIO9.items():
    PALETTE[k] = _lin(v)


def arched_wall(b, m, xa, xb, ya, yb, z0, z1, holes, axes='xzy', glass='d_sky', bar='d_elime', trim='d_elime', inner=None, face=-1):
    """A wall in the X–Z plane between ya and yb with arched (or flat) openings that go right through it.
    holes: [centre, half width, sill, spring, rise]; rise 0 makes a flat head. A hole may run past the wall's end: it is cut there."""
    def P(poly, a, c, mm):
        b.prism(mm, poly, a, c, axes=axes)
    x = xa
    for cx, hw, sill, zs, rise in sorted(holes):
        l, r = max(xa, cx - hw), min(xb, cx + hw)
        if l > x + 1e-4:
            P([(x, z0), (l, z0), (l, z1), (x, z1)], ya, yb, m)
        if sill > z0 + 1e-3:
            P([(l, z0), (r, z0), (r, sill), (l, sill)], ya, yb, m)
        n = 14
        top = [(cx - hw * math.cos(math.pi * i / n), zs + rise * math.sin(math.pi * i / n)) for i in range(n + 1)] if rise else [(cx - hw, zs), (cx + hw, zs)]
        cut = [p for p in top if l - 1e-6 <= p[0] <= r + 1e-6]
        if not rise:
            cut = [(l, zs), (r, zs)]
        if cut[0][0] > l + 1e-3:
            cut = [(l, zs + (rise * math.sqrt(max(0, 1 - ((l - cx) / hw) ** 2)) if rise else 0))] + cut
        if cut[-1][0] < r - 1e-3:
            cut = cut + [(r, zs + (rise * math.sqrt(max(0, 1 - ((r - cx) / hw) ** 2)) if rise else 0))]
        for p, q in zip(cut, cut[1:]):
            P([p, q, (q[0], z1), (p[0], z1)], ya, yb, m)
        mid = (ya + yb) / 2
        if glass:
            P([(l, sill), (r, sill)] + [q for q in reversed(cut) if q[1] > sill + 0.01], mid - 0.04, mid + 0.04, glass)
        if bar and hw > 1.6:
            k = max(2, int(2 * hw / 2.2))
            for i in range(1, k):
                xx = cx - hw + 2 * hw * i / k
                if l + 0.1 < xx < r - 0.1:
                    zt = zs + (rise * math.sqrt(max(0, 1 - ((xx - cx) / hw) ** 2)) if rise else 0)
                    P([(xx - 0.12, sill), (xx + 0.12, sill), (xx + 0.12, zt), (xx - 0.12, zt)], mid - 0.12, mid + 0.12, bar)
            for zz in (sill + (zs - sill) * 0.5, zs):
                if zz > sill + 0.4:
                    P([(l, zz - 0.12), (r, zz - 0.12), (r, zz + 0.12), (l, zz + 0.12)], mid - 0.12, mid + 0.12, bar)
        if trim and rise:                                                    # a stone band round the arch, on the outer face
            yo = ya if face < 0 else yb
            for p, q in zip(cut, cut[1:]):
                def out(s, t):
                    dx, dz = (s[0] - cx) / hw, (s[1] - zs) / max(rise, 1e-3)
                    d = math.hypot(dx, dz) or 1
                    return (min(max(s[0] + dx / d * t, xa), xb), s[1] + dz / d * t)
                P([p, q, out(q, 0.75), out(p, 0.75)], yo + face * 0.16, yo, trim)
        x = r
    if x < xb - 1e-4:
        P([(x, z0), (xb, z0), (xb, z1), (x, z1)], ya, yb, m)


def hip_roof(b, m, x0, x1, y0, y1, z, h, over=0.6, inset=None, ends=None):
    x0, x1, y0, y1 = x0 - over, x1 + over, y0 - over, y1 + over
    d = inset if inset is not None else (y1 - y0) / 2
    d = min(d, (x1 - x0) / 2 - 0.1)
    ym = (y0 + y1) / 2
    b.boxz(m, x0, x1, y0, y1, z - 0.35, z)
    if (y1 - y0) / 2 > d + 0.5:                                              # a flat top; ends: how steeply the two short sides rise
        e = d if ends is None else ends
        a, c = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(x0 + e, y0 + d, z + h), (x1 - e, y0 + d, z + h), (x1 - e, y1 - d, z + h), (x0 + e, y1 - d, z + h)]
        for i in range(4):
            quad(b, m, [a[i], a[(i + 1) % 4], c[(i + 1) % 4], c[i]])
        quad(b, m, c)
        return
    p, q = (x0 + d, ym, z + h), (x1 - d, ym, z + h)
    quad(b, m, [(x0, y0, z), (x1, y0, z), q, p])
    quad(b, m, [(x1, y1, z), (x0, y1, z), p, q])
    for tri in ([(x1, y0, z), (x1, y1, z), q], [(x0, y1, z), (x0, y0, z), p]):
        quad(b, m, tri)


def brick_block(b, x0, x1, y0, y1, h, floors, roof=3.2, m='d_ebrick', rm='d_eslate', base=1.0, bay=3.2, quoins=True, chim=2, inset=None):
    """A plain brick institutional building with stone trim, sash windows and a hipped roof."""
    b.boxz(m, x0, x1, y0, y1, 0, h)
    b.boxz('d_elime', x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, 0, base)
    fh = (h - base - 0.6) / floors
    for f in range(1, floors):
        b.boxz('d_elime', x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, base + f * fh - 0.14, base + f * fh + 0.14)
    b.boxz('d_elime', x0 - 0.45, x1 + 0.45, y0 - 0.45, y1 + 0.45, h - 0.6, h)
    P = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    facade_windows(b, P, base, h - 0.6, fh, bay, 'd_win', 0.1, 0.42, 0.56, 3.0)
    if quoins:
        for x in (x0, x1):
            for y in (y0, y1):
                b.boxz('d_elime', x - 0.45 if x == x0 else x - 0.55, x + 0.55 if x == x0 else x + 0.45, y - 0.45 if y == y0 else y - 0.55, y + 0.55 if y == y0 else y + 0.45, 0, h - 0.6)
    if roof:
        hip_roof(b, rm, x0, x1, y0, y1, h + 0.3, roof, 0.5, inset)
        for i in range(chim):
            xx = x0 + (x1 - x0) * (i + 0.8) / (chim + 0.6)
            b.boxz('d_ebrick2', xx - 0.6, xx + 0.6, (y0 + y1) / 2 - 0.5, (y0 + y1) / 2 + 0.5, h, h + roof + 1.6)
    else:
        b.boxz('d_roofl', x0 + 0.5, x1 - 0.5, y0 + 0.5, y1 - 0.5, h, h + 0.12)


@model('eiferry')
def m_eiferry():   # the ferryboat Ellis Island of 1904: 160 feet long, double-ended, one tall funnel (its colour is the tint)
    b = B('eiferry')
    L, W = 48.8, 13.0
    hull = [(-L / 2, 0), (-L / 2 + 5, -W / 2 + 2.6), (-L / 2 + 13, -W / 2), (L / 2 - 13, -W / 2), (L / 2 - 5, -W / 2 + 2.6), (L / 2, 0), (L / 2 - 5, W / 2 - 2.6), (L / 2 - 13, W / 2), (-L / 2 + 13, W / 2), (-L / 2 + 5, W / 2 - 2.6)]
    b.prism('d_hullb', [(x * 0.95, y * 0.86) for x, y in hull], -0.6, 0.9)
    b.prism('d_hullb', hull, 0.9, 1.9)
    b.prism('d_flagw', offset_poly(hull, 0.15), 1.9, 2.15)
    b.boxz('d_white', -19, 19, -W / 2 + 0.5, W / 2 - 0.5, 2.1, 5.4)
    for i in range(16):
        x = -17.8 + i * 2.37
        for s in (-1, 1):
            b.boxz('d_win', x - 0.62, x + 0.62, s * (W / 2 - 0.46) - 0.06, s * (W / 2 - 0.46) + 0.06, 3.4, 4.7)
    for s in (-1, 1):
        b.boxz('d_win', s * 19.0 - 0.06, s * 19.0 + 0.06, -4.2, 4.2, 2.3, 4.9)
    b.boxz('d_plank', -21.5, 21.5, -W / 2 + 0.2, W / 2 - 0.2, 5.4, 5.65)
    b.boxz('d_white', -13.5, 13.5, -W / 2 + 2.2, W / 2 - 2.2, 5.65, 8.3)
    for i in range(11):
        x = -12.3 + i * 2.46
        for s in (-1, 1):
            b.boxz('d_win', x - 0.62, x + 0.62, s * (W / 2 - 2.16) - 0.06, s * (W / 2 - 2.16) + 0.06, 6.5, 7.7)
    b.boxz('d_plank', -15.5, 15.5, -W / 2 + 1.7, W / 2 - 1.7, 8.3, 8.5)
    for s in (-1, 1):                                                        # pilot houses at both ends
        b.lathe('d_white', [(1.75, 8.5), (1.75, 11.2)], 8, s * 12.6, 0)
        b.lathe('d_win', [(1.8, 9.7), (1.8, 10.7)], 8, s * 12.6, 0)
        b.lathe('d_flagr', [(2.1, 11.2), (0.4, 11.9)], 8, s * 12.6, 0)
        b.cyl('d_wood', (s * 16, 0, 8.4), (s * 16, 0, 14.5), 0.12, 0.08, 5)
        for q in (-1, 1):
            b.bar('d_flagw', (s * 21, q * (W / 2 - 0.4), 6.6), (s * 13.5, q * (W / 2 - 0.4), 6.6), 0.1)
            for i in range(5):
                x = s * (13.8 + i * 1.8)
                b.bar('d_flagw', (x, q * (W / 2 - 0.4), 5.6), (x, q * (W / 2 - 0.4), 6.6), 0.09)
    b.cyl('tint', (0, 0, 8.4), (0, 0, 17.5), 1.15, 1.05, 12)
    b.cyl('d_hullb', (0, 0, 17.5), (0, 0, 19.2), 1.1, 1.12, 12)
    for x in (-6, 6):
        for q in (-1, 1):
            b.boxz('d_white', x - 1.9, x + 1.9, q * 3.6 - 0.6, q * 3.6 + 0.6, 8.6, 9.5)
    for i in range(16):
        figure(b, -20 + (i * 7.3) % 8 + (30 if i % 2 else 0), -3.5 + (i * 2.9) % 7, 2.1, ('d_blue', 'd_brick4', 'd_good4', 'd_good1')[i % 4], 1.05, False)
    b.done()


@model('eibarge')
def m_eibarge():   # one of the steamship lines' two-deck barges that carried steerage passengers from the piers, about 34 m
    b = B('eibarge')
    L, W = 34.0, 9.4
    b.prism('d_hullb', [(-L / 2, -W / 2 + 0.8), (-L / 2 + 1.5, -W / 2), (L / 2 - 1.5, -W / 2), (L / 2, -W / 2 + 0.8), (L / 2, W / 2 - 0.8), (L / 2 - 1.5, W / 2), (-L / 2 + 1.5, W / 2), (-L / 2, W / 2 - 0.8)], -0.6, 1.5)
    b.boxz('d_plank', -L / 2 + 0.6, L / 2 - 0.6, -W / 2 + 0.3, W / 2 - 0.3, 1.5, 1.65)
    b.boxz('d_cream1', -L / 2 + 3, L / 2 - 3, -W / 2 + 2.0, W / 2 - 2.0, 1.6, 4.4)
    b.boxz('d_plank', -L / 2 + 1, L / 2 - 1, -W / 2 + 0.3, W / 2 - 0.3, 4.4, 4.6)
    b.boxz('tint', -L / 2 + 1, L / 2 - 1, -W / 2 + 0.2, W / 2 - 0.2, 7.5, 7.8)
    for i in range(9):
        x = -L / 2 + 1.6 + i * (L - 3.2) / 8
        for s in (-1, 1):
            b.bar('d_flagw', (x, s * (W / 2 - 0.45), 1.6), (x, s * (W / 2 - 0.45), 7.6), 0.18)
    for s in (-1, 1):
        for z in (2.6, 5.6):
            b.bar('d_flagw', (-L / 2 + 1.6, s * (W / 2 - 0.45), z), (L / 2 - 1.6, s * (W / 2 - 0.45), z), 0.12)
    for i in range(40):
        s = 1 if i % 2 else -1
        figure(b, -L / 2 + 2.4 + (i * 0.76), s * (W / 2 - 1.1 - (i % 3) * 0.3), 1.65 if i % 4 < 2 else 4.6, ('d_trunk1', 'd_blue', 'd_brick4', 'd_good4', 'd_grn', 'd_trunk4', 'd_wick')[i % 7], 1.05, False)
    b.done()


@model('family')
def m_family():   # three newcomers with their bundles: a mother in a headscarf, a father with a trunk on his shoulder, a child
    b = B('family')
    b.cyl('tint', (0, -0.45, 0), (0, -0.45, 1.15), 0.42, 0.2, 7)              # mother: long skirt
    b.cyl('tint', (0, -0.45, 1.0), (0, -0.45, 1.42), 0.22, 0.17, 6)
    b.sphere('skin', (0.04, -0.45, 1.56), 0.13, 6, 4)
    b.sphere('d_flagw', (-0.03, -0.45, 1.6), 0.165, 6, 4)
    b.ico('d_wick', (0.32, -0.72, 0.95), 0.3, 1)
    figure(b, 0.1, 0.45, 0, 'd_trunk1', 1.12, False)                           # father
    b.box('d_trunk2', 0.1, 0.78, 1.72, 0.9, 0.45, 0.42)
    figure(b, 0.75, 0.0, 0, 'd_blue', 0.68, False)                             # child
    b.box('d_trunk4', -0.55, 0.45, 0.3, 0.42, 0.7, 0.45)
    b.done()


@model('dio_ellis')
def m_dio_ellis():
    """Ellis Island, looking north-east across the ferry slip at the main building. X runs along its front (south-east is +X), Y inland;
    the ground is Z = 0 and the front of the main building is Y = 0. Its front wall is two leaves that swing open like a doll's house."""
    import random
    r = random.Random(1907)
    X0, X1, Y0, Y1, BOT, SEA = -150.0, 142.0, -140.0, 76.0, -9.0, -2.4
    SLIP = (-110.0, -86.0, -37.0)                                             # its inner end, south and north sides
    NE, SE = 98.0, 76.0                                                       # where the two arms of the island end

    wa = B('water')
    wa.boxz('d_sea1', X0, X1, Y0, Y1, SEA - 1.0, SEA)
    wa.boxz('d_soil', X0, X1, Y0, Y1, BOT + 2.4, SEA - 1.0)
    wa.boxz('d_schist', X0, X1, Y0, Y1, BOT, BOT + 2.4)
    for k in range(190):
        x, y = r.uniform(X0 + 2, X1 - 12), r.uniform(Y0 + 1, Y1 - 1)
        L = r.uniform(3, 10)
        land = (x + L > X0 and x < NE and y > SLIP[2] - 1 and y < 65) or (x < SE and SLIP[1] + 1 > y > -130) or x < SLIP[0]
        if not land:
            wa.boxz('d_sea2', x, x + L, y, y + 0.3, SEA, SEA + 0.03)
    wa.done()

    isl = B('island')

    def land(poly):
        isl.prism('d_quay', poly, SEA - 1.2, -0.05)
        isl.prism('d_quay2', offset_poly(poly, 0.35), -0.75, -0.02)
        isl.prism('d_gravel', offset_poly(poly, -0.8), -0.1, 0.0)
    land([(X0 + 0.3, SLIP[2]), (NE - 7, SLIP[2]), (NE, SLIP[2] + 7), (NE, 56), (NE - 8, 64), (X0 + 0.3, 64)])
    land([(X0 + 0.3, -129), (SE - 6, -129), (SE, -123), (SE, SLIP[1] - 5), (SE - 5, SLIP[1]), (X0 + 0.3, SLIP[1])])
    land([(X0 + 0.35, SLIP[1] - 3), (SLIP[0], SLIP[1] - 3), (SLIP[0], SLIP[2] + 3), (X0 + 0.35, SLIP[2] + 3)])

    def lawn(x0, x1, y0, y1, m='d_grn2'):
        isl.boxz(m, x0, x1, y0, y1, -0.02, 0.06)
        isl.boxz('d_elime', x0 - 0.2, x1 + 0.2, y0 - 0.2, y1 + 0.2, -0.03, 0.035)
    for x0, x1, y0, y1 in ((-60, -34, -30, -6), (-31, -8, -30, -6), (8, 31, -30, -6), (34, 60, -30, -6), (66, 94, -30, 14), (66, 94, 18, 58), (-104, -66, -30, 8), (-146, -116, -24, 24), (-146, -116, 28, 60)):
        lawn(x0, x1, y0, y1, 'd_grn2' if (x0 // 7) % 2 else 'd_grn3')
    for x0, x1, y0, y1 in ((-146, -98, -101, -89), (-94, -54, -101, -89), (-50, -8, -101, -89), (-4, 34, -101, -89), (38, 72, -125, -90), (-146, -98, -126, -104), (-10, 34, -126, -122)):
        lawn(x0, x1, y0, y1, 'd_grn3' if (x0 // 7) % 2 else 'd_grn2')
    # quayside: fender piles, bollards, dolphins at the mouth of the slip
    for x in range(int(SLIP[0]) + 4, int(NE) - 8, 5):
        isl.cyl('d_pile', (x, SLIP[2] - 0.6, SEA - 1), (x, SLIP[2] - 0.6, 0.55), 0.36, 0.33, 6)
    for x in range(int(SLIP[0]) + 4, int(SE) - 6, 5):
        isl.cyl('d_pile', (x, SLIP[1] + 0.6, SEA - 1), (x, SLIP[1] + 0.6, 0.55), 0.36, 0.33, 6)
    for x, y in ((NE + 7, SLIP[2] - 3), (SE + 7, SLIP[1] + 3), (NE + 13, SLIP[2] - 2), (SE + 13, SLIP[1] + 2)):
        for k in range(5):
            a = k * 1.257
            isl.cyl('d_pile', (x + 1.1 * math.cos(a), y + 1.1 * math.sin(a), SEA - 1), (x + 0.45 * math.cos(a), y + 0.45 * math.sin(a), 2.6), 0.34, 0.3, 6)
        isl.cyl('d_iron', (x, y, 1.7), (x, y, 2.1), 0.95, None, 8)
    for x in range(-100, 92, 16):
        isl.cyl('d_iron', (x, SLIP[2] + 1.6, 0), (x, SLIP[2] + 1.6, 0.8), 0.3, 0.38, 6)
    # paving in front of the entrance, lamp posts, the flagpole
    isl.boxz('d_walk', -7, 7, -36, 0, -0.02, 0.05)
    isl.boxz('d_walk', -104, 92, -36, -31, -0.02, 0.05)
    for x in list(range(-96, 92, 21)):
        for y in (-33.6,):
            isl.cyl('d_iron', (x, y, 0), (x, y, 4.2), 0.1, 0.08, 5)
            isl.sphere('d_lamp', (x, y, 4.5), 0.42, 8, 6)
    for x in range(-90, 70, 26):
        isl.cyl('d_iron', (x, -88, 0), (x, -88, 4.0), 0.1, 0.08, 5)
        isl.sphere('d_lamp', (x, -88, 4.3), 0.42, 8, 6)
    isl.cyl('d_flagw', (46, -18, 0), (46, -18, 25), 0.26, 0.14, 7)
    isl.sphere('d_gold2', (46, -18, 25.2), 0.4, 8, 6)
    for i in range(13):
        z = 24.4 - i * 0.44
        for k in range(8):
            xa, xb = 46.2 + k * 1.25, 46.2 + (k + 1) * 1.25
            if i < 7 and k < 3:
                m = 'd_flagb'
            else:
                m = 'd_flagr' if i % 2 == 0 else 'd_flagw'
            quad(isl, m, [(xa, -18 + 0.35 * math.sin(k * 0.9), z), (xb, -18 + 0.35 * math.sin((k + 1) * 0.9), z), (xb, -18 + 0.35 * math.sin((k + 1) * 0.9), z - 0.44), (xa, -18 + 0.35 * math.sin(k * 0.9), z - 0.44)])
    isl.done()
    tr = B('trees')
    for x, y in ((-56, -26), (-46, -10), (-38, -26), (-20, -27), (-11, -27), (11, -27), (20, -27), (39, -26), (56, -10), (57, -26), (72, -24), (82, -24), (92, -24), (72, -8), (92, -8), (90, 26), (90, 40), (90, 54), (72, 54), (-100, -26), (-86, -26), (-72, -26), (-100, 2), (-72, 2),
                 (-142, -18), (-130, -18), (-120, -18), (-142, 0), (-142, 18), (-122, 18), (-142, 34), (-142, 54), (-122, 54), (-140, -96), (-128, -92), (-114, -96), (-102, -92), (-88, -96), (-74, -92), (-60, -96), (-44, -92), (-30, -96), (-14, -92), (2, -96), (16, -92), (30, -96),
                 (44, -94), (56, -98), (68, -94), (44, -110), (58, -114), (69, -108), (44, -122), (56, -123), (68, -121), (-140, -110), (-126, -116), (-112, -108), (-104, -118), (-140, -122)):
        tree(tr, x, y, 0, r.uniform(5.5, 8.5), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(1.8, 2.7))
    tr.done()

    # ---- the main building
    HX, HD, F2, EAVE = 31.0, 37.0, 6.3, 19.6                                  # half its length, its depth, the upper floor, the eaves
    mb = B('main')
    BIG = [(-18.0, 6.6, F2 + 1.2, 11.6, 6.0), (0.0, 6.6, F2 + 1.2, 11.6, 6.0), (18.0, 6.6, F2 + 1.2, 11.6, 6.0)]
    LOW = [(-22.6, 1.5, 1.2, 4.2, 0.0), (-18, 1.5, 1.2, 4.2, 0.0), (-13.4, 1.5, 1.2, 4.2, 0.0), (-5.6, 1.7, 0.05, 3.2, 1.6), (0, 1.9, 0.05, 3.2, 1.8), (5.6, 1.7, 0.05, 3.2, 1.6), (13.4, 1.5, 1.2, 4.2, 0.0), (18, 1.5, 1.2, 4.2, 0.0), (22.6, 1.5, 1.2, 4.2, 0.0)]

    def leaf(b, xa, xb, y0, y1, face):                                        # the wall between two towers, below and above the band
        arched_wall(b, 'd_ebrick', xa, xb, y0, y1, 1.0, F2 - 0.5, [(c, h, max(s, 1.0), z, q) for c, h, s, z, q in LOW if c + h > xa and c - h < xb], glass='d_sky', face=face)
        for c, h, s, z, q in LOW:                                             # the stone base, open at the doors
            pass
        segs = sorted([(max(xa, c - h), min(xb, c + h)) for c, h, s, z, q in LOW if q and c + h > xa and c - h < xb])
        x = xa
        for l, q in segs + [(xb, xb)]:
            if l > x + 0.01:
                b.boxz('d_elime', x, l, y0 - 0.1, y1 + 0.1, 0, 1.0)
            x = max(x, q)
        b.boxz('d_elime', xa, xb, y0 - 0.25, y1 + 0.05, F2 - 0.5, F2 + 0.2)
        arched_wall(b, 'd_ebrick', xa, xb, y0, y1, F2 + 0.2, EAVE - 1.2, [q for q in BIG if q[0] + q[1] > xa and q[0] - q[1] < xb], glass='d_sky', face=face)
        yo = y0 if face < 0 else y1
        for c in (-27 + 0.7, -9, 9, 27 - 0.7):                                # stone piers between the great arches, with a carved eagle above
            if xa - 0.01 <= c <= xb + 0.01:
                b.boxz('d_elime', c - 0.75, c + 0.75, min(yo, yo + face * 0.35), max(yo, yo + face * 0.35), F2 + 0.2, EAVE - 1.2)
                b.ico('d_elime', (c, yo + face * 0.6, 16.6), 0.9, 1, 1.3, 0.6, 1)
        b.boxz('d_elime', xa, xb, min(yo, yo + face * 0.6), max(yo, yo + face * 0.6), EAVE - 1.2, EAVE - 0.55)
        b.boxz('d_ecop2', xa, xb, min(yo, yo + face * 0.85), max(yo, yo + face * 0.85), EAVE - 0.55, EAVE - 0.3)
    leaf(mb, -27, 27, HD - 0.7, HD, 1)
    for s in (-1, 1):                                                         # end walls of the hall
        arched_wall(mb, 'd_ebrick', 4, HD - 4, s * HX - 0.35, s * HX + 0.35, 0, EAVE - 0.4, [(18.5, 6.4, F2 + 6.4, 11.8, 5.4)] if True else [], axes='yzx', glass='d_sky', trim=None)
    # the four towers: brick below, an open belfry, a copper dome and a needle
    for sx in (-1, 1):
        for y in (0.8, HD - 0.8):
            x = sx * (HX - 0.2)
            t = 3.9
            mb.boxz('d_ebrick', x - t, x + t, y - t, y + t, 1.0, 24.4)
            mb.boxz('d_elime', x - t - 0.12, x + t + 0.12, y - t - 0.12, y + t + 0.12, 0, 1.0)
            for z in (F2 - 0.5, 13.4, EAVE - 1.2, 24.0):
                mb.boxz('d_elime', x - t - 0.3, x + t + 0.3, y - t - 0.3, y + t + 0.3, z, z + 0.6)
            for qx in (-1, 1):
                for qy in (-1, 1):
                    for i in range(15):                                       # quoins, long and short
                        w = 1.5 if i % 2 else 0.95
                        mb.boxz('d_elime', x + qx * (t + 0.07) - (w if qx > 0 else 0), x + qx * (t + 0.07) + (0 if qx > 0 else w), y + qy * (t + 0.07) - (w if qy > 0 else 0), y + qy * (t + 0.07) + (0 if qy > 0 else w), 1.1 + i * 1.52, 1.1 + i * 1.52 + 0.8)
            facade_windows(mb, [(x - t, y - t), (x + t, y - t), (x + t, y + t), (x - t, y + t)], 7.4, 23, 5.2, 4.2, 'd_win', 0.12, 0.42, 0.55, 3.0)
            z0 = 24.6                                                         # the belfry
            for a in range(8):
                an = math.radians(22.5 + a * 45)
                mb.cyl('d_elime', (x + 3.1 * math.cos(an), y + 3.1 * math.sin(an), z0), (x + 3.1 * math.cos(an), y + 3.1 * math.sin(an), z0 + 4.4), 0.62, 0.55, 6)
            mb.lathe('d_elime', [(4.1, z0 - 0.1), (4.1, z0 + 0.7)], 8, x, y, phase=math.pi / 8)
            mb.lathe('d_elime', [(3.9, z0 + 4.2), (4.3, z0 + 5.0)], 8, x, y, phase=math.pi / 8)
            mb.lathe('d_win', [(2.2, z0 + 0.7), (2.2, z0 + 4.2)], 8, x, y)
            mb.lathe('d_ecop', [(4.35, z0 + 5.0), (3.95, z0 + 6.2), (3.0, z0 + 7.7), (1.6, z0 + 8.8), (0.7, z0 + 9.3)], 12, x, y)
            mb.lathe('d_ecop2', [(0.75, z0 + 9.2), (0.75, z0 + 10.4), (0.3, z0 + 10.8)], 8, x, y)
            mb.cyl('d_ecop2', (x, y, z0 + 10.6), (x, y, z0 + 14.2), 0.17, 0.05, 5)
            mb.sphere('d_gold2', (x, y, z0 + 11.4), 0.42, 8, 6)
            for a in range(4):
                an = math.radians(45 + a * 90)
                mb.cyl('d_elime', (x + 4.9 * math.cos(an), y + 4.9 * math.sin(an), 24.6), (x + 4.9 * math.cos(an), y + 4.9 * math.sin(an), 27.0), 0.45, 0.12, 6)
    # the roof over the hall
    hip_roof(mb, 'd_eslate2', -30.6, 30.6, 0.4, HD - 0.4, EAVE, 7.2, 0.5, 14.0, 5.6)
    mb.boxz('d_ecop2', -25.6, 25.6, HD / 2 - 0.35 - 4, HD / 2 + 0.35 + 4, EAVE + 7.1, EAVE + 7.5)
    for x in (-16, -5.5, 5.5, 16):                                            # copper-topped dormers
        for s in (-1, 1):
            y = HD / 2 + s * 13.6
            mb.boxz('d_ecop', x - 1.5, x + 1.5, y - 1.8, y + 1.8, EAVE + 1.2, EAVE + 4.0)
            mb.boxz('d_win', x - 1.0, x + 1.0, y + s * 1.8 - 0.06, y + s * 1.8 + 0.06, EAVE + 1.7, EAVE + 3.4)
            mb.prism('d_ecop2', [(x - 1.9, EAVE + 3.9), (x, EAVE + 5.2), (x + 1.9, EAVE + 3.9)], y - 2.0, y + 2.0, axes='xzy')
    mb.done()
    for nm, xa, xb in (('fl_leaf', -27.0, -0.02), ('fr_leaf', 0.02, 27.0)):    # the two leaves that open
        b = B(nm)
        leaf(b, xa, xb, 0.0, 0.7, -1)
        arched_wall(b, 'di_ehall', xa, xb, 0.70, 0.79, F2 + 0.2, EAVE - 1.2, [q for q in BIG if q[0] + q[1] > xa and q[0] - q[1] < xb], glass=None, bar=None, trim=None)
        b.done()

    # ---- inside: the baggage room below, the great hall above
    ins = B('inside')
    ins.boxz('di_ebag', -27, 27, 0.8, HD - 0.8, -0.02, 0.06)
    SX, SY0, SY1 = 3.4, 5.0, 19.5                                             # the stairwell
    for x0, x1, y0, y1 in ((-27, -SX, 0.8, HD - 0.8), (SX, 27, 0.8, HD - 0.8), (-SX, SX, SY1, HD - 0.8), (-SX, SX, 0.8, SY0 - 1.2)):
        ins.boxz('di_efloor', x0, x1, y0, y1, F2 - 0.08, F2)
        ins.boxz('di_eslab', x0, x1, y0, y1, F2 - 0.6, F2 - 0.08)
    ins.boxz('d_cut', -27, 27, 0.72, 0.8, F2 - 0.62, F2 + 0.01)
    for x in (-21, -13, -6, 6, 13, 21):
        for y in (4.5, 13, 22, 31):
            ins.cyl('di_ehall', (x, y, 0), (x, y, F2 - 0.6), 0.34, 0.3, 8)
            ins.boxz('di_ehall', x - 0.6, x + 0.6, y - 0.6, y + 0.6, F2 - 1.0, F2 - 0.6)
    N = 18
    for i in range(N):                                                        # the stairs up to the doctors
        y = SY0 + (SY1 - SY0) * i / N
        ins.boxz('di_estair', -SX + 0.4, SX - 0.4, y, SY1, F2 * i / N, F2 * (i + 1) / N) if i == 0 else ins.boxz('di_estair', -SX + 0.4, SX - 0.4, y, y + (SY1 - SY0) / N + 0.05, F2 * i / N - 0.3, F2 * (i + 1) / N)
    for x in (-SX + 0.3, 0, SX - 0.3):
        ins.bar('di_epipe', (x, SY0, 1.05), (x, SY1, F2 + 1.05), 0.12)
        for i in range(0, N + 1, 3):
            y = SY0 + (SY1 - SY0) * i / N
            ins.bar('di_epipe', (x, y, F2 * i / N), (x, y, F2 * i / N + 1.05), 0.1)
    for x0, y0, x1, y1 in ((-SX, SY0 - 1, -SX, SY1), (SX, SY0 - 1, SX, SY1), (-SX, SY0 - 1.1, SX, SY0 - 1.1)):   # a rail round the stairwell
        ins.bar('di_erail', (x0, y0, F2 + 1.05), (x1, y1, F2 + 1.05), 0.14)
        n = int(max(abs(x1 - x0), abs(y1 - y0)) / 1.1)
        for i in range(n + 1):
            ins.bar('di_erail', (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, F2), (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, F2 + 1.05), 0.09)
    for k in range(240):                                                      # trunks, baskets and bundles
        x = r.choice((-1, 1)) * r.uniform(5.5, 25.5)
        y = r.choice((r.uniform(1.6, 9), r.uniform(9, 33)))
        if abs(((abs(x) - 5.6) % 5.0) - 4.6) < 0.5:
            continue
        a, h = r.uniform(-0.3, 0.3), r.uniform(0.45, 0.8)
        m = r.choice(('d_trunk1', 'd_trunk2', 'd_trunk3', 'd_trunk4', 'd_wick', 'd_sheet'))
        lv = r.choice((0, 0, 0, 1))
        if m in ('d_sheet', 'd_wick') and r.random() < 0.6:
            ins.ico(m, (x, y, 0.45 + lv * 0.7), 0.5, 1, 1.1, 1, 0.85)
        else:
            ins.box(m, x, y, h / 2 + 0.05 + lv * 0.75, r.uniform(0.8, 1.3), r.uniform(0.5, 0.8), h, a)
            ins.box('d_iron', x, y, h / 2 + 0.05 + lv * 0.75, 0.12, 0.83, h + 0.03, a)
    # the hall: end and back walls lined, the balcony, desks, lamps, the flag
    arched_wall(ins, 'di_ehall', -27, 27, HD - 0.84, HD - 0.74, F2, EAVE + 0.4, BIG, glass=None, bar=None, trim=None)
    for s in (-1, 1):
        arched_wall(ins, 'di_ehall', 4.6, HD - 4.6, s * (HX - 0.45) - 0.05, s * (HX - 0.45) + 0.05, F2 + 6.3, EAVE - 0.6, [(18.5, 6.4, F2 + 6.4, 11.8, 5.4)], axes='yzx', glass=None, bar=None, trim=None)
        for y0, y1 in ((0.8, 5.0), (HD - 5.0, HD - 0.8)):                    # the towers' corners, plastered over
            ins.boxz('di_ehall', min(s * 26.6, s * 26.95), max(s * 26.6, s * 26.95), y0, y1, F2, EAVE)
            ins.boxz('di_ehall', min(s * 26.6, s * 30.6), max(s * 26.6, s * 30.6), (4.7 if y0 < 5 else HD - 5.0), (5.0 if y0 < 5 else HD - 4.7), F2, EAVE)
        ins.boxz('di_ehall', s * (HX - 0.45) - 0.08, s * (HX - 0.45) + 0.08, 4, HD - 4, F2, F2 + 6.4)
        for k in range(4):                                                    # doors to the hearing rooms
            y = 8 + k * 7
            ins.boxz('di_edesk', s * (HX - 0.6) - 0.08, s * (HX - 0.6) + 0.08, y - 0.8, y + 0.8, F2, F2 + 2.5)
    BZ, BW = F2 + 5.6, 2.7
    for x0, x1, y0, y1 in ((-HX + 0.5, HX - 0.5, HD - 0.8 - BW, HD - 0.8), (-HX + 0.5, -HX + 0.5 + BW + 3.5, 5, HD - 0.8), (HX - 0.5 - BW - 3.5, HX - 0.5, 5, HD - 0.8)):
        ins.boxz('di_erail', x0, x1, y0, y1, BZ - 0.35, BZ)
    xi, yi = HX - 0.5 - BW - 3.5, HD - 0.8 - BW
    for (xa, ya), (xb, yb) in (((-xi, 5), (-xi, yi)), ((-xi, yi), (xi, yi)), ((xi, yi), (xi, 5))):
        for z in (BZ + 0.15, BZ + 1.05):
            ins.bar('di_erail', (xa, ya, z), (xb, yb, z), 0.15)
        n = int(math.hypot(xb - xa, yb - ya) / 0.75)
        for i in range(n + 1):
            ins.bar('di_erail', (xa + (xb - xa) * i / n, ya + (yb - ya) * i / n, BZ), (xa + (xb - xa) * i / n, ya + (yb - ya) * i / n, BZ + 1.05), 0.09)
        for i in range(0, n + 1, 7):
            ins.cyl('di_ehall', (xa + (xb - xa) * i / n, ya + (yb - ya) * i / n, F2), (xa + (xb - xa) * i / n, ya + (yb - ya) * i / n, BZ), 0.3, 0.26, 8)
    for s in (-1, 1):                                                         # the inspectors' tall desks at both ends
        for k in range(8):
            y = 5.2 + k * 3.35
            ins.boxz('di_edesk', s * 21.6 - 0.45, s * 21.6 + 0.45, y - 0.8, y + 0.8, F2, F2 + 1.25)
            ins.boxz('d_paper', s * 21.6 - 0.3, s * 21.6 + 0.3, y - 0.55, y + 0.55, F2 + 1.25, F2 + 1.32)
            ins.boxz('di_edesk', s * 22.6 - 0.25, s * 22.6 + 0.25, y - 0.3, y + 0.3, F2, F2 + 0.7)
    for x in (-13.5, 0, 13.5):                                                # three great lamps
        ins.cyl('d_brass2' if False else 'd_gold2', (x, 18.5, 17.4), (x, 18.5, 22.8), 0.07, 0.07, 5)
        ins.lathe('d_gold2', [(1.7, 17.2), (1.85, 17.4), (1.7, 17.6)], 14, x, 18.5)
        for a in range(10):
            an = a * math.pi / 5
            ins.sphere('d_lamp', (x + 1.8 * math.cos(an), 18.5 + 1.8 * math.sin(an), 17.0), 0.34, 7, 5)
    for i in range(13):                                                       # the flag, hung over the balcony rail at the back
        x0, x1 = -4.0 + i * 0.615, -4.0 + (i + 1) * 0.615
        ins.boxz('d_flagr' if i % 2 == 0 else 'd_flagw', x0, x1, yi - 0.22, yi - 0.14, BZ - 4.0, BZ + 1.0)
    ins.boxz('d_flagb', -4.0, -0.4, yi - 0.26, yi - 0.14, BZ - 1.4, BZ + 1.0)
    for j in range(6):                                                        # forty-five stars, as it had from 1896 to 1908
        for i in range(8 - j % 2):
            ins.box('d_flagw', -3.78 + (j % 2) * 0.22 + i * 0.44, yi - 0.28, BZ + 0.8 - j * 0.4, 0.17, 0.05, 0.17)
    ins.done()

    # the ceiling: plaster until an explosion across the harbour brought it down in 1916, Guastavino's tile since 1918
    def vault(name, tile):
        b = B(name)
        n, y0, a, z0, c = 20, HD / 2, HD / 2 - 0.85, 14.0, 9.2
        P = [(y0 - a * math.cos(math.pi * i / n), z0 + c * math.sin(math.pi * i / n) ** 0.92) for i in range(n + 1)]
        for i in range(n):
            p, q = P[i], P[i + 1]
            if p[1] < 17.9 and i < n / 2 or q[1] < 17.9 and i >= n / 2:
                continue                                                      # below here it is all arched windows
            if tile:
                m = 24
                for k in range(m):
                    xa, xb = -25.2 + 50.4 * k / m, -25.2 + 50.4 * (k + 1) / m
                    quad(b, 'di_etile' if (i + k) % 2 else 'di_etile2', [(xa, *p), (xb, *p), (xb, *q), (xa, *q)])
            else:
                b.prism('di_eceil', [p, q, (q[0], q[1] + 0.2), (p[0], p[1] + 0.2)], -25.2, 25.2, axes='yzx')
        top = [q for q in P if q[1] >= 18.9]
        for sx in (-1, 1):                                                    # the ends of the vault, and a flat strip beyond them
            b.prism('di_ehall', [(top[0][0], 18.9)] + top + [(top[-1][0], 18.9)], sx * 25.2 - 0.12, sx * 25.2 + 0.12, axes='yzx')
            b.boxz('di_ehall', min(sx * 25.1, sx * 30.6), max(sx * 25.1, sx * 30.6), 0.9, HD - 0.9, 18.8, 19.0)
        for x in (-24.6, -9, 9, 24.6):                                        # ribs
            for p, q in zip(P, P[1:]):
                b.prism('di_etile2' if tile else 'di_ehall', [p, q, (q[0], q[1] - 0.45), (p[0], p[1] - 0.45)], x - 0.6, x + 0.6, axes='yzx')
        b.done()
    vault('vp_plaster', False)
    vault('vt_tile', True)

    ra = B('ra_rails')                                                        # iron rails that kept the lines apart, until about 1912
    for s in (-1, 1):
        for k in range(9):
            y = 3.6 + k * 3.35
            for z in (0.55, 1.05):
                ra.bar('di_epipe', (s * 5.4, y, F2 + z), (s * 20.2, y, F2 + z), 0.1)
            for i in range(8):
                ra.bar('di_epipe', (s * (5.4 + i * 2.114), y, F2), (s * (5.4 + i * 2.114), y, F2 + 1.05), 0.1)
    ra.done()
    be = B('be_benches')
    for s in (-1, 1):
        for k in range(8):
            y = 5.0 + k * 3.35
            for x in (8.6, 15.8):
                be.boxz('di_ebench', s * x - 2.9, s * x + 2.9, y - 0.5, y + 0.5, F2 + 0.42, F2 + 0.5)
                be.boxz('di_ebench', s * x - 2.9, s * x + 2.9, y - 0.05, y + 0.05, F2 + 0.42, F2 + 1.15)
                for e in (-2.8, 0, 2.8):
                    be.boxz('di_edesk', s * x + e - 0.08, s * x + e + 0.08, y - 0.5, y + 0.5, F2, F2 + 0.95)
    be.done()

    # ---- the wings: two storeys at first, a third added about 1911–1914
    wg = B('wings')
    w2 = B('w2_roofs')
    w3 = B('w3_floor')
    for s in (-1, 1):
        x0, x1 = sorted((s * (HX + 2.6), s * 62.0))
        y0, y1 = 4.5, HD - 4.5
        wg.boxz('d_ebrick', x0, x1, y0, y1, 1.0, 12.2)
        wg.boxz('d_elime', x0 - 0.15, x1 + 0.15, y0 - 0.15, y1 + 0.15, 0, 1.0)
        wg.boxz('d_elime', x0 - 0.2, x1 + 0.2, y0 - 0.2, y1 + 0.2, F2 - 0.4, F2 + 0.2)
        wg.boxz('d_elime', x0 - 0.4, x1 + 0.4, y0 - 0.4, y1 + 0.4, 11.6, 12.3)
        n = 7
        arch_wall(wg, 'd_win', x0 + 0.8, x1 - 0.8, y0, 7.3, 11.5, n, 2.3, 3.9, 0.1, -1)
        arch_wall(wg, 'd_win', x0 + 0.8, x1 - 0.8, y1, 7.3, 11.5, n, 2.3, 3.9, 0.1, 1)
        arch_wall(wg, 'd_win', x0 + 0.8, x1 - 0.8, y0, 1.5, 5.6, n, 1.9, 3.7, 0.1, -1)
        arch_wall(wg, 'd_win', x0 + 0.8, x1 - 0.8, y1, 1.5, 5.6, n, 1.9, 3.7, 0.1, 1)
        for zz, hh in ((7.3, 3.9), (1.5, 3.7)):
            arch_wall_x(wg, 'd_win', y0 + 1, y1 - 1, s * 62.0, zz, 6, 2.0, hh, 0.1, s)
        for i in range(n + 1):
            x = x0 + 0.8 + (x1 - x0 - 1.6) * i / n
            for y, f in ((y0, -1), (y1, 1)):
                wg.boxz('d_elime', x - 0.32, x + 0.32, y + min(0, f * 0.22), y + max(0, f * 0.22), F2 + 0.2, 11.6)
        hip_roof(w2, 'd_eslate2', x0, x1, y0, y1, 12.7, 3.6, 0.4, 7.0)
        w3.boxz('d_ebrick', x0, x1, y0, y1, 12.3, 16.6)
        w3.boxz('d_elime', x0 - 0.4, x1 + 0.4, y0 - 0.4, y1 + 0.4, 16.1, 16.7)
        facade_windows(w3, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 12.5, 16.0, 3.5, 3.1, 'd_win', 0.1, 0.46, 0.6, 3.0)
        hip_roof(w3, 'd_eslate2', x0, x1, y0, y1, 17.1, 3.2, 0.4, 6.0)
    wg.done()
    w2.done()
    w3.done()

    cp = B('cp_canopy')                                                       # the iron and glass canopy down to the quay
    for y in range(-26, 0, 5):
        for x in (-3.4, 3.4):
            cp.cyl('d_iron', (x, y, 0), (x, y, 3.8), 0.13, 0.1, 5)
        cp.bar('d_iron', (-3.6, y, 3.8), (0, y, 5.0), 0.14)
        cp.bar('d_iron', (3.6, y, 3.8), (0, y, 5.0), 0.14)
    for s in (-1, 1):
        quad(cp, 'd_sky', [(s * 3.9, -27, 3.75), (s * 3.9, -0.6, 3.75), (0, -0.6, 5.1), (0, -27, 5.1)])
        cp.bar('d_iron', (s * 3.9, -27, 3.75), (s * 3.9, -0.6, 3.75), 0.16)
    cp.bar('d_iron', (0, -27, 5.1), (0, -0.6, 5.1), 0.18)
    cp.done()

    # ---- behind it: kitchen and laundry, powerhouse with its tall chimney, bakery, baggage and dormitory building
    ot = B('others')
    brick_block(ot, -62, -34, 45, 59, 10.8, 3, 3.0, chim=3)
    ot.boxz('d_ebrick2', -50, -44, 33, 45, 0, 7.0)
    ot.boxz('d_roofl', -50.3, -43.7, 33, 45, 7.0, 7.2)
    brick_block(ot, -106, -84, 32, 50, 9.0, 2, 3.4, rm='d_eslate', chim=0)
    arch_wall(ot, 'd_win', -104, -86, 32, 1.5, 8, 5, 2.4, 6.2, 0.14, -1)
    ot.cyl('d_ebrick2', (-80, 42, 0), (-80, 42, 32.4), 2.0, 1.35, 12)
    ot.lathe('d_elime', [(2.6, 0), (2.6, 2.2), (2.1, 2.6)], 12, -80, 42)
    ot.lathe('d_elime', [(1.45, 31.6), (1.75, 32.4), (1.75, 33.6), (1.4, 34)], 12, -80, 42)
    ot.boxz('d_coal' if False else 'd_iron', -104, -90, 53, 60, 0, 1.4)
    for i in range(24):
        ot.ico('d_iron', (r.uniform(-103, -91), r.uniform(54, 59), 1.5), r.uniform(0.8, 1.7), 1, 1, 1, 0.6)
    for x in range(-112, -84, 5):                                             # the coal trestle
        ot.bar('d_pile', (x, 61, 0), (x, 61, 5.2), 0.4)
        ot.bar('d_pile', (x, 63, 0), (x, 63, 5.2), 0.4)
    ot.boxz('d_wharf', -114, -84, 60.4, 63.6, 5.2, 5.6)
    ot.boxz('d_redb', -100, -95, 60.9, 63.1, 5.9, 7.7)
    # covered walk from the ferry house, round the head of the slip
    for x0, x1, y0, y1 in ((-116, -112, -100, -38), (-116, -64, -5, -1.4), (-116, -112, -38, -5)):
        ot.boxz('d_ebrick', x0 + 0.4, x1 - 0.4, y0 + 0.4, y1 - 0.4, 0, 1.0)
        ot.boxz('d_win', x0 + 0.55, x1 - 0.55, y0 + 0.55, y1 - 0.55, 1.0, 2.9)
        L = max(x1 - x0, y1 - y0)
        for i in range(int(L / 2.6) + 1):
            t = i * 2.6
            for s in (0, 1):
                if x1 - x0 > y1 - y0:
                    ot.boxz('d_elime', x0 + t - 0.16, x0 + t + 0.16, (y0 + 0.36 if s else y1 - 0.68), (y0 + 0.68 if s else y1 - 0.36), 0, 3.0)
                else:
                    ot.boxz('d_elime', (x0 + 0.36 if s else x1 - 0.68), (x0 + 0.68 if s else x1 - 0.36), y0 + t - 0.16, y0 + t + 0.16, 0, 3.0)
        ot.boxz('d_ecop2', x0, x1, y0, y1, 2.95, 3.25)
    ot.done()
    bk = B('bk_bakery')
    brick_block(bk, -30, -18, 45, 58, 8.6, 2, 2.6, chim=1)
    bk.done()
    bd = B('bd_dormitory')
    brick_block(bd, -12, 42, 44, 59, 9.4, 2, 0, chim=0)
    bd.done()
    b3 = B('b3_dormitory')
    b3.boxz('d_ebrick', -12, 42, 44, 59, 9.4, 13.6)
    b3.boxz('d_elime', -12.4, 42.4, 43.6, 59.4, 13.0, 13.7)
    facade_windows(b3, [(-12, 44), (42, 44), (42, 59), (-12, 59)], 9.6, 13.0, 3.4, 3.2, 'd_win', 0.1, 0.42, 0.56, 3.0)
    b3.boxz('d_roofl', -11.5, 41.5, 44.5, 58.5, 13.6, 13.75)
    for i in range(10):                                                       # screened rooftop garden
        b3.bar('d_iron', (-10 + i * 5.6, 45, 13.7), (-10 + i * 5.6, 45, 16), 0.14)
    b3.bar('d_iron', (-10, 45, 16), (40.4, 45, 16), 0.14)
    b3.done()

    # ---- the ferry house at the head of the slip: a wooden one, then the smart new building of 1936
    fo = B('fo_ferryhouse')
    fo.boxz('d_frame3', -124, -108.5, -76, -46, 0, 5.0)
    for i in range(7):
        fo.boxz('d_win', -108.5, -108.38, -73 + i * 4.2, -70.6 + i * 4.2, 1.2, 3.8)
    hip_roof(fo, 'd_eslate2', -124, -108.5, -76, -46, 5.2, 3.0, 1.2, 5.0)
    fo.boxz('d_frame3', -118.4, -114.2, -63.1, -58.9, 7.0, 11.0)
    fo.cyl('d_flagw', (-114.25, -61, 9.6), (-114.05, -61, 9.6), 1.2, None, 14)
    fo.lathe('d_ecop2', [(3.2, 11.0), (0.3, 14.0)], 4, -116.3, -61, phase=math.pi / 4)
    fo.done()
    fn = B('fn_ferryhouse')
    fn.boxz('d_mod', -126, -108.5, -72, -50, 0, 6.4)
    fn.boxz('d_mod', -124, -109.5, -84, -72, 0, 4.6)
    fn.boxz('d_mod', -124, -109.5, -50, -38, 0, 4.6)
    fn.boxz('d_elime', -126.3, -108.2, -72.3, -49.7, 5.9, 6.7)
    for i in range(5):
        fn.boxz('d_win', -108.5, -108.36, -70 + i * 4, -67.4 + i * 4, 0.6, 5.2)
    for y0 in (-83, -49):
        for i in range(3):
            fn.boxz('d_win', -109.5, -109.36, y0 + i * 3.6, y0 + 2.4 + i * 3.6, 1.2, 3.8)
    fn.boxz('d_mod', -121, -113, -65, -57, 6.4, 9.6)
    fn.lathe('d_lead', [(3.6, 9.6), (3.6, 12.6), (2.6, 13.6), (2.6, 16.2)], 8, -117, -61, phase=math.pi / 8)
    fn.lathe('d_lamp', [(2.2, 16.2), (2.2, 17.8)], 8, -117, -61, phase=math.pi / 8)
    fn.lathe('d_lead', [(2.7, 17.8), (0.3, 19.6)], 8, -117, -61, phase=math.pi / 8)
    fn.cyl('d_lead', (-117, -61, 19.5), (-117, -61, 23.5), 0.14, 0.05, 5)
    fn.done()

    # ---- the hospital across the slip
    h1 = B('hospital')
    brick_block(h1, -92, -54, -120, -106, 11.2, 3, 3.8, chim=3)
    h1.boxz('d_ebrick', -79, -67, -106.5, -102.5, 0, 11.2)
    h1.boxz('d_elime', -79.4, -66.6, -106.5, -102.1, 10.6, 11.4)
    h1.prism('d_eslate', [(-79.4, 11.3), (-73, 14.4), (-66.6, 11.3)], -113, -102.0, axes='xzy')
    facade_windows(h1, [(-67, -102.5), (-79, -102.5)], 1, 10.5, 3.2, 3.4, 'd_win', 0.1, 0.42, 0.56, 3.0)
    facade_windows(h1, [(-92, -120), (-54, -120)], 1, 10.6, 3.2, 3.2, 'd_win', 0.16, 0.42, 0.56, 3.0)
    h1.done()
    h2 = B('h2_hospital')
    brick_block(h2, -48, -26, -121, -105, 12.0, 3, 4.2, chim=2)
    for i in range(3):
        h2.cyl('d_elime', (-41 + i * 4, -122.4, 0), (-41 + i * 4, -122.4, 5.2), 0.4, 0.34, 8)
    h2.boxz('d_elime', -42.4, -31.6, -123, -121, 5.2, 5.9)
    h2.done()
    h3 = B('h3_hospital')
    brick_block(h3, -20, 26, -120, -107, 9.2, 2, 3.2, chim=3)
    for i in range(9):                                                        # sun porches
        h3.cyl('d_elime', (4 + i * 2.6, -121.6, 0), (4 + i * 2.6, -121.6, 7.6), 0.2, None, 6)
    for z in (4.2, 7.6):
        h3.boxz('d_elime', 3.4, 25.4, -122, -120, z, z + 0.25)
    h3.done()

    # ---- left empty from 1954: weeds, ivy and vines; then a museum
    ov = B('ov_overgrown')
    for k in range(210):
        x, y = r.choice(((r.uniform(-60, 60), r.uniform(-33, -3)), (r.uniform(-104, -64), r.uniform(-32, 8)), (r.uniform(64, 95), r.uniform(-30, 58)), (r.uniform(-100, 34), r.uniform(-103, -89)), (r.uniform(-62, 60), r.uniform(36.5, 43)), (r.uniform(-146, -116), r.uniform(-34, 60)), (r.uniform(-140, 70), r.uniform(-127, -121.5))))
        if abs(x) < 3 and y > -30 and y < 0:
            continue
        ov.ico(r.choice(('d_ivy', 'd_ivy2', 'd_leaf3')), (x, y, 0.4), r.uniform(0.8, 2.3), 1, 1, 1, 0.8)
    for k in range(120):
        x = r.choice((-1, 1)) * r.uniform(34, 61.5)
        z = r.uniform(0.3, 9) * r.random()
        ov.ico(r.choice(('d_ivy', 'd_ivy2')), (x, 4.2, z), r.uniform(0.7, 1.6), 1, 1, 0.35, 1.1)
    for k in range(60):
        x, z = r.uniform(-91, 25), r.uniform(0.2, 8) * r.random()
        ov.ico(r.choice(('d_ivy', 'd_ivy2')), (x, -105.4 if x < -26 else -106.6, z), r.uniform(0.7, 1.5), 1, 1, 0.35, 1.1)
    for x, y, h in ((-20, -14, 9), (24, -12, 10), (50, -14, 8), (-52, -16, 9), (72, 22, 10), (80, 34, 9), (-88, -8, 10), (-92, -14, 8), (-60, -98, 9), (10, -92, 9)):
        tree(ov, x, y, 0, h, 'd_ivy2', 3.2)
    ov.done()
    mu = B('mu_museum')
    for x in (-3.2, 3.2):                                                     # today's glass canopy, and the Wall of Honor behind
        for y in range(-22, 0, 5):
            mu.cyl('d_monel', (x, y, 0), (x, y, 4.0), 0.12, None, 6)
    mu.boxz('d_sky', -4.4, 4.4, -24, -0.6, 4.0, 4.2)
    for i in range(30):
        a = math.radians(i * 11)
        mu.box('d_monel2', 80 + 11 * math.cos(a), 38 + 11 * math.sin(a), 0.7, 2.2, 0.5, 1.3, a + math.pi / 2)
    mu.done()


# ------------------------------------------------------------------ the 1939 World's Fair
DIO10 = {'d_fw': '#f8f5ec', 'd_fw2': '#e9e4d8', 'd_fcream': '#f1e2c0', 'd_fcream2': '#e6d2a4', 'd_frose': '#dd9f8a', 'd_frose2': '#c97662', 'd_fred': '#ad4335', 'd_fgold': '#dcab45', 'd_fyel': '#ecd083', 'd_fblue': '#8db3cd', 'd_fblue2': '#4d7ba6', 'd_fblue3': '#2f5682',
         'd_forange': '#df7f38', 'd_fgreen': '#7fae8e', 'd_gm': '#cfcdc7', 'd_gm2': '#b3b4b2', 'd_fpave': '#e0d2b4', 'd_fpave2': '#d2c19e', 'd_flawn': '#9fbd78', 'd_flawn2': '#8fb06c', 'd_fwater': '#6fa9bf', 'd_fmarsh': '#a3aa78', 'd_fash': '#8f8a80',
         'd_s1': '#44574f', 'd_s1b': '#d7b45a', 'd_steel2': '#c3c8cb', 'd_roadf': '#a59b8c', 'd_mirror': '#b9cdd6',
         'di_dome': '#3c5f86', 'di_dome2': '#4f77a0', 'di_dcity': '#f3eee0', 'di_dcity2': '#e6d9bd', 'di_dgreen': '#8fb274', 'di_dgreen2': '#7aa062', 'di_dwater': '#7ab4cc', 'di_droad': '#d9cfb8', 'di_dorange': '#e09a54', 'di_dblue': '#7fa9c9', 'di_rail2': '#f4f1e8',
         'di_fut1': '#a9bd7a', 'di_fut2': '#c7bd7c', 'di_fut3': '#8ea968', 'di_futroad': '#c9c6be', 'di_futmt': '#8d9478', 'di_futmt2': '#e9eae4', 'di_futc': '#efeade', 'di_futc2': '#cfd9df', 'di_futwall': '#53687f', 'di_futbelt': '#6d7378'}
for k, v in DIO10.items():
    PALETTE[k] = _lin(v)
PERI = (0.0, 0.0, 31.6, 27.5)                                                 # the Perisphere: centre and radius (180 feet across)


def shell(b, mo, mi, mc, c, r, t, p0, p1, nu, nv, v0=-90.0, v1=90.0):
    """Part of a hollow ball between two meridians (degrees), with an outside, an inside and cut edges."""
    cx, cy, cz = c

    def P(rad, u, v):
        return (cx + rad * math.cos(v) * math.cos(u), cy + rad * math.cos(v) * math.sin(u), cz + rad * math.sin(v))
    U = [math.radians(p0 + (p1 - p0) * i / nu) for i in range(nu + 1)]
    V = [math.radians(v0 + (v1 - v0) * j / nv) for j in range(nv + 1)]
    for i in range(nu):
        for j in range(nv):
            for rad, m in ((r, mo), (r - t, mi)):
                q = [P(rad, U[i], V[j]), P(rad, U[i + 1], V[j]), P(rad, U[i + 1], V[j + 1]), P(rad, U[i], V[j + 1])]
                if j == 0 and v0 <= -89.9:
                    q = [q[0], q[2], q[3]]
                elif j == nv - 1 and v1 >= 89.9:
                    q = q[:3]
                quad(b, m, q)
    for u in (U[0], U[-1]):
        for j in range(nv):
            q = [P(r, u, V[j]), P(r, u, V[j + 1]), P(r - t, u, V[j + 1]), P(r - t, u, V[j])]
            quad(b, mc, q)


@model('s1wheel')
def m_s1wheel():   # a driving wheel, 7 feet across, turning about the Y axis at the origin
    b = B('s1wheel')
    n = 20
    for k in range(n):
        a, c = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        for y0, y1, r0, r1, m in ((-0.09, 0.09, 0.93, 1.07, 'd_steel2'),):
            b.prism(m, [(r0 * math.cos(a), r0 * math.sin(a)), (r1 * math.cos(a), r1 * math.sin(a)), (r1 * math.cos(c), r1 * math.sin(c)), (r0 * math.cos(c), r0 * math.sin(c))], y0, y1, axes='xzy')
    for k in range(6):
        a = math.pi * k / 6
        b.box('d_s1', 0, 0, 0, 1.9, 0.1, 0.13, 0, a)
    b.cyl('d_s1', (0, -0.14, 0), (0, 0.14, 0), 0.24, None, 10)
    b.cyl('d_s1b', (0.42, -0.24, 0), (0.42, 0.05, 0), 0.12, None, 8)
    b.done()


@model('fairtram')
def m_fairtram():   # the fair's little tractor train: a tractor and three open cars in orange and blue, about 13 m
    b = B('fairtram')
    b.boxz('d_forange', 4.6, 6.6, -0.75, 0.75, 0.45, 1.25)
    b.boxz('d_fblue2', 4.6, 5.3, -0.75, 0.75, 1.25, 1.7)
    figure(b, 5.2, 0, 0.9, 'd_white', 1.0)
    for x in (4.9, 6.2):
        for s in (-1, 1):
            b.cyl('under', (x, s * 0.72, 0.4), (x, s * 0.88, 0.4), 0.4, None, 9)
    for c in (2.0, -1.6, -5.2):
        b.boxz('d_fblue2', c - 1.5, c + 1.5, -0.85, 0.85, 0.4, 0.8)
        b.boxz('d_forange', c - 1.55, c + 1.55, -0.95, 0.95, 2.35, 2.5)
        for x in (c - 1.4, c + 1.4):
            for s in (-1, 1):
                b.bar('d_white', (x, s * 0.8, 0.8), (x, s * 0.8, 2.4), 0.09)
        for q in (-0.9, 0.1, 1.0):
            b.boxz('d_wood', c + q - 0.12, c + q + 0.12, -0.8, 0.8, 0.8, 1.45)
            for s in (-0.42, 0.42):
                figure(b, c + q + 0.3, s, 0.72, ('d_white', 'd_fblue', 'd_fred', 'd_fyel', 'd_blue')[int((c + q * 3 + s * 2) * 7) % 5], 1.0)
        for x in (c - 1.0, c + 1.0):
            for s in (-1, 1):
                b.cyl('under', (x, s * 0.75, 0.28), (x, s * 0.88, 0.28), 0.28, None, 8)
        b.bar('d_iron', (c + 1.5, 0, 0.5), (c + 2.2, 0, 0.5), 0.1)
    b.done()


@model('fchair')
def m_fchair():   # a pair of Futurama's high-backed chairs with two riders, moving along +X and looking toward +Y
    b = B('fchair')
    b.boxz('tint', -0.95, 0.95, -0.1, 0.75, 0.0, 0.55)
    b.boxz('tint', -0.95, 0.95, -0.35, -0.1, 0.0, 2.0)
    for x in (-1.0, 0.0, 1.0):
        b.boxz('tint', x - 0.07, x + 0.07, -0.35, 0.55, 0.0, 1.75)
    for x, m in ((-0.5, 'd_fcream2'), (0.5, 'd_fblue3')):
        figure(b, x, 0.15, 0.25, m, 1.05)
    b.done()


@model('chute')
def m_chute():   # one of the parachutes, with its two-seat bench; the origin is at the seat
    b = B('chute')
    n = 12
    for k in range(n):
        a, c = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        for (r0, z0), (r1, z1) in (((4.9, 7.2), (4.2, 9.2)), ((4.2, 9.2), (2.5, 10.6)), ((2.5, 10.6), (0.3, 11.1))):
            quad(b, 'tint' if k % 2 else 'd_white', [(r0 * math.cos(a), r0 * math.sin(a), z0), (r0 * math.cos(c), r0 * math.sin(c), z0), (r1 * math.cos(c), r1 * math.sin(c), z1), (r1 * math.cos(a), r1 * math.sin(a), z1)])
        if k % 2:
            b.bar('d_iron', (4.9 * math.cos(a), 4.9 * math.sin(a), 7.2), (0, 0, 1.6), 0.05)
    b.boxz('d_wood', -0.9, 0.9, -0.3, 0.3, 0, 0.14)
    for x in (-0.42, 0.42):
        figure(b, x, 0, -0.12, 'd_fblue2' if x < 0 else 'd_fred', 1.0)
    b.done()


@model('dio_fair')
def m_dio_fair():
    """The 1939 New York World's Fair, squeezed onto one stand. X runs east-north-east down Constitution Mall from the Perisphere (the
    origin); +Y is north-north-west. Seen from the south, with the World's Fair subway line along the front. Ground is Z = 0."""
    import random
    r = random.Random(1939)
    X0, X1, Y0, Y1, BOT = -206.0, 236.0, -96.0, 108.0, -8.0
    g = B('ground')
    g.boxz('d_flawn', X0, X1, Y0, Y1, -1.2, 0.0)
    g.boxz('d_fash', X0, X1, Y0, Y1, -5.2, -1.2)                              # ash from the old dump
    g.boxz('d_soil', X0, X1, Y0, Y1, BOT, -5.2)
    for k in range(90):                                                       # cinders and old tins in the cut face
        x = r.uniform(X0 + 2, X1 - 2)
        g.box(r.choice(('d_iron', 'd_steel2', 'd_fash', 'd_redb')), x, Y0 - 0.02, r.uniform(-4.9, -1.6), r.uniform(0.5, 1.6), 0.2, r.uniform(0.3, 0.9), 0, r.uniform(-0.5, 0.5))

    def pave(x0, x1, y0, y1, m='d_fpave', z=0.05):
        g.boxz(m, x0, x1, y0, y1, -0.05, z)
    pave(-98, 214, -20, 20)
    pave(-98, 214, -56, -46)
    pave(-98, 206, 62, 72)
    pave(-98, -88, -72, 100)
    for x in (56, 92, 128, 146):
        pave(x, x + 7, -56, 72)
    pave(206, 214, -56, 72)
    g.lathe('d_fpave', [(66, -0.05), (66, 0.06)], 48, 0, 0)
    g.lathe('d_fpave2', [(52, -0.05), (52, 0.09)], 48, 0, 0)
    # the round pool under the Perisphere
    g.lathe('d_fw', [(36.5, 0), (36.5, 0.9), (35.5, 0.9), (35.5, 0.35)], 48, 0, 0)
    g.lathe('d_fwater', [(35.6, 0.2), (35.6, 0.5)], 48, 0, 0)
    # the long basin down the mall, stepping down toward the lagoon
    for x0, x1, z in ((76, 90, 0.95), (100, 112, 0.8), (114, 127, 0.65)):
        g.boxz('d_fw', x0 - 0.8, x1 + 0.8, -6.3, 6.3, 0, z)
        g.boxz('d_fwater', x0, x1, -5.5, 5.5, z - 0.3, z - 0.12)
        g.boxz('d_fw', x0, x1, -5.6, -5.5, z - 0.3, z)
    # the Lagoon of Nations
    LX, LY, LA, LB = 180.0, 0.0, 27.0, 38.0
    g.lathe('d_fw', [(1.06, 0), (1.06, 0.8), (1.0, 0.8), (1.0, 0.2)], 48, LX, LY, LA, LB)
    g.lathe('d_fwater', [(1.0, 0.1), (1.0, 0.45)], 48, LX, LY, LA, LB)
    for k in range(60):
        a, q = r.uniform(0, 6.283), r.uniform(0.1, 0.85)
        x, y = LX + LA * q * math.cos(a), LY + LB * q * math.sin(a)
        g.boxz('d_water2', x - 2, x + 2, y, y + 0.3, 0.45, 0.48)
    # Grand Central Parkway in its cutting
    g.boxz('d_roadf', -122, -100, Y0 + 14, Y1, -0.05, 0.07)
    g.boxz('d_flawn2', -112, -110, Y0 + 14, Y1, 0.0, 0.3)
    for y in range(int(Y0) + 16, int(Y1) - 4, 9):
        for x in (-117.5, -105.5):
            g.boxz('d_white', x - 0.12, x + 0.12, y, y + 3.5, 0.07, 0.09)
    g.done()

    # ---- the Theme Center: the Trylon, the Perisphere and the long ramp round them
    PX, PY, PZ, PR = PERI
    t = B('trylon')
    TX, TY, TH = -52.0, 24.0, 186.0
    n = 26
    base = [(TX + 11.2 * math.cos(math.radians(a)), TY + 11.2 * math.sin(math.radians(a))) for a in (-90, 30, 150)]
    for i in range(n):
        z0, z1 = TH * i / n, TH * (i + 1) / n
        k0, k1 = 1 - i / n, max(0.012, 1 - (i + 1) / n)
        P0 = [(TX + (x - TX) * k0, TY + (y - TY) * k0, z0) for x, y in base]
        P1 = [(TX + (x - TX) * k1, TY + (y - TY) * k1, z1 - (0.18 if i < n - 1 else 0)) for x, y in base]
        for j in range(3):
            q = (j + 1) % 3
            quad(t, 'd_fw', [P0[j], P0[q], P1[q], P1[j]])
            k2 = k1 * 0.975
            P2 = [(TX + (x - TX) * k2, TY + (y - TY) * k2, z1 - 0.18) for x, y in base]
            P3 = [(TX + (x - TX) * k2, TY + (y - TY) * k2, z1) for x, y in base]
            if i < n - 1:
                quad(t, 'd_fw2', [P2[j], P2[q], P3[q], P3[j]])
    t.lathe('d_fw', [(17.5, 0), (17.5, 7.0), (16.9, 7.4)], 40, TX, TY)        # the entrance hall round its foot
    for k in range(20):
        a = 2 * math.pi * k / 20
        t.box('d_shop', TX + 17.5 * math.cos(a), TY + 17.5 * math.sin(a), 3.2, 0.3, 2.6, 5.0, a)
    t.cyl('d_fw', (TX + 9, TY - 4, 7), (TX + 9, TY - 4, 17.4), 5.2, None, 20)
    # the bridge, 50 feet up, from the Trylon to the ball
    bx0, by0, bx1, by1 = TX + 9, TY - 4, PX - 24.5, PY + 11.5
    L = math.hypot(bx1 - bx0, by1 - by0)
    an = math.atan2(by1 - by0, bx1 - bx0)
    t.box('d_fw', (bx0 + bx1) / 2, (by0 + by1) / 2, 15.6, L, 6.4, 0.9, an)
    for s in (-1, 1):
        t.box('d_fw', (bx0 + bx1) / 2 - math.sin(an) * s * 3.1, (by0 + by1) / 2 + math.cos(an) * s * 3.1, 16.6, L, 0.3, 1.3, an)
    t.done()
    h = B('helicline')                                                        # 950 feet of ramp, winding down round the ball
    N, A0, A1 = 84, 152.0, 440.0
    path = []
    for i in range(N + 1):
        q = i / N
        a = math.radians(A0 + (A1 - A0) * q)
        rr = 36.5 + 15.5 * (q ** 0.8)
        path.append((PX + rr * math.cos(a), PY + rr * math.sin(a), 16.05 * (1 - q) ** 1.05 + 0.1, a))
    W = 2.8
    for (xa, ya, za, aa), (xb, yb, zb, ab) in zip(path, path[1:]):
        for r0, r1, zz, m in ((-W, W, 0.0, 'd_fpave'), (-W, W, -0.75, 'd_mirror')):
            quad(h, m, [(xa + r0 * math.cos(aa), ya + r0 * math.sin(aa), za + zz), (xb + r0 * math.cos(ab), yb + r0 * math.sin(ab), zb + zz), (xb + r1 * math.cos(ab), yb + r1 * math.sin(ab), zb + zz), (xa + r1 * math.cos(aa), ya + r1 * math.sin(aa), za + zz)])
        for s in (-W, W):
            for w0, w1 in ((-0.12, 0.12),):
                p = [(xa + (s + w) * math.cos(aa), ya + (s + w) * math.sin(aa)) for w in (w0, w1)] + [(xb + (s + w) * math.cos(ab), yb + (s + w) * math.sin(ab)) for w in (w1, w0)]
                z = (za, za, zb, zb)
                lo, hi = [(*p[i], z[i] - 0.8) for i in range(4)], [(*p[i], z[i] + 1.15) for i in range(4)]
                quad(h, 'd_fw', [lo[0], lo[3], hi[3], hi[0]])
                quad(h, 'd_fw', [lo[1], lo[2], hi[2], hi[1]])
                quad(h, 'd_fw', [hi[0], hi[1], hi[2], hi[3]])
    for i in range(4, N - 14, 7):
        x, y, z, a = path[i]
        for s in (-1.7, 1.7):
            h.cyl('d_fw', (x + s * math.cos(a), y + s * math.sin(a), 0), (x + s * math.cos(a), y + s * math.sin(a), z - 0.7), 0.42, 0.34, 8)
    h.done()
    pc = B('columns')                                                         # eight columns hold the ball up, faced with mirrors and hidden by fountains
    for k in range(8):
        a = math.radians(22.5 + k * 45)
        x, y = 12.5 * math.cos(a), 12.5 * math.sin(a)
        zt = PZ - math.sqrt(PR ** 2 - 12.5 ** 2) + 0.4
        pc.cyl('d_mirror', (x, y, 0.3), (x, y, zt), 1.15, None, 12)
    pc.done()
    O0, O1 = 214.0, 326.0                                                     # the slice of the ball that slides open: it faces south
    ps = B('ps_shell')
    shell(ps, 'd_fw', 'di_dome', 'd_fw2', (PX, PY, PZ), PR, 0.8, O1, O0 + 360, 40, 30)
    shell(ps, 'd_fw', 'di_dome', 'd_fw2', (PX, PY, PZ), PR, 0.8, O0, O1, 18, 9, -90.0, -27.0)
    ps.done(True)
    pd = B('pd_door')
    shell(pd, 'd_fw', 'di_dome', 'd_fw2', (PX, PY, PZ), PR + 0.25, 0.7, O0 - 0.4, O1 + 0.4, 18, 20, -27.6, 90.0)
    pd.done(True)
    # inside: Democracity, a model of a town of the future, seen from two rings of slowly turning balcony
    dc = B('democracity')
    FZ = PZ - 11.6
    R0 = math.sqrt((PR - 0.8) ** 2 - 11.6 ** 2) - 0.1
    dc.lathe('di_dgreen', [(R0, FZ - 0.6), (R0, FZ)], 48, PX, PY)
    for q0, q1, m in ((20.6, 22.2, 'di_dgreen2'), (15.2, 16.0, 'di_droad'), (9.6, 10.4, 'di_droad'), (4.9, 5.6, 'di_droad')):
        nn = 48
        for k in range(nn):
            a, c = 2 * math.pi * k / nn, 2 * math.pi * (k + 1) / nn
            quad(dc, m, [(q0 * math.cos(a), q0 * math.sin(a), FZ + 0.05), (q1 * math.cos(a), q1 * math.sin(a), FZ + 0.05), (q1 * math.cos(c), q1 * math.sin(c), FZ + 0.05), (q0 * math.cos(c), q0 * math.sin(c), FZ + 0.05)])
    for k in range(12):
        dc.box('di_droad', 13.2 * math.cos(k * math.pi / 6), 13.2 * math.sin(k * math.pi / 6), FZ + 0.04, 17.5, 0.55, 0.06, k * math.pi / 6)
    P = [(-23.0 + i * 2.3, -7.5 + 3.4 * math.sin(i * 0.42)) for i in range(21)]                                                                     # a river
    for (xa, ya), (xb, yb) in zip(P, P[1:]):
        if math.hypot(xa, ya) < R0 - 1.2 and math.hypot(xb, yb) < R0 - 1.2:
            quad(dc, 'di_dwater', [(xa, ya - 1.1, FZ + 0.09), (xb, yb - 1.1, FZ + 0.09), (xb, yb + 1.1, FZ + 0.09), (xa, ya + 1.1, FZ + 0.09)])
    dc.lathe('di_dcity', [(1.5, FZ), (1.5, FZ + 3.4), (1.05, FZ + 3.4), (1.05, FZ + 6.2), (0.65, FZ + 6.2), (0.65, FZ + 8.4), (0.1, FZ + 9.6)], 12, 0, 0)   # one great tower in the middle
    for ring, nn, hh, w in ((3.6, 9, 2.4, 1.1), (7.4, 18, 1.5, 1.25), (12.6, 26, 0.95, 1.2), (18.2, 30, 0.6, 0.95)):
        for k in range(nn):
            a = 2 * math.pi * (k + 0.5) / nn + ring
            x, y = ring * math.cos(a), ring * math.sin(a)
            if abs(y - (-7.5 + 3.4 * math.sin((x + 23) / 2.3 * 0.42))) < 1.8 or r.random() < 0.1:
                continue
            hq = hh * r.uniform(0.6, 1.35)
            dc.box(r.choice(('di_dcity', 'di_dcity', 'di_dcity2', 'di_dorange', 'di_dblue')), x, y, FZ + hq / 2, w, w * r.uniform(0.7, 1.4), hq, a)
            if ring < 8:
                dc.box('di_dcity', x, y, FZ + hq * 1.2, w * 0.55, w * 0.55, hq * 0.5, a)
    for k in range(150):
        a, q = r.uniform(0, 6.283), r.uniform(5.8, R0 - 0.8)
        dc.ico(r.choice(('di_dgreen2', 'di_dgreen2', 'di_dgreen')), (q * math.cos(a), q * math.sin(a), FZ + 0.22), r.uniform(0.22, 0.42), 1)
    for k in range(70):
        a, q = r.uniform(0, 6.283), r.uniform(2, 20)
        dc.box('d_lamp', q * math.cos(a), q * math.sin(a), FZ + 0.5, 0.16, 0.16, 0.16)
    for k in range(110):                                                      # stars on the inside of the ball
        a, v = r.uniform(0, 6.283), math.radians(r.uniform(18, 86))
        q = PR - 1.0
        if O0 < math.degrees(a) % 360 < O1:
            continue
        dc.box('d_lamp', q * math.cos(v) * math.cos(a), q * math.cos(v) * math.sin(a), PZ + q * math.sin(v), 0.26, 0.26, 0.26)
    dc.done()
    for nm, z, q0, q1 in (('br1_ring', PZ + 0.4, 21.6, 25.6), ('br2_ring', PZ + 6.0, 19.6, 24.0)):
        rb = B(nm)
        nn = 60
        for k in range(nn):
            a, c = 2 * math.pi * k / nn, 2 * math.pi * (k + 1) / nn
            for zz, m in ((0, 'di_droad'), (-0.5, 'di_rail2')):
                quad(rb, m, [(q0 * math.cos(a), q0 * math.sin(a), z + zz), (q1 * math.cos(a), q1 * math.sin(a), z + zz), (q1 * math.cos(c), q1 * math.sin(c), z + zz), (q0 * math.cos(c), q0 * math.sin(c), z + zz)])
            quad(rb, 'di_rail2', [(q0 * math.cos(a), q0 * math.sin(a), z - 0.5), (q0 * math.cos(c), q0 * math.sin(c), z - 0.5), (q0 * math.cos(c), q0 * math.sin(c), z + 0.35), (q0 * math.cos(a), q0 * math.sin(a), z + 0.35)])
            rb.bar('di_rail2', (q0 * math.cos(a), q0 * math.sin(a), z + 1.05), (q0 * math.cos(c), q0 * math.sin(c), z + 1.05), 0.14)
            if k % 2 == 0:
                rb.bar('di_rail2', (q0 * math.cos(a), q0 * math.sin(a), z), (q0 * math.cos(a), q0 * math.sin(a), z + 1.05), 0.1)
        rb.done()

    # ---- Constitution Mall: George Washington, 65 feet tall, faces the Trylon; pavilions shade from cream to deep red as they get further away
    m = B('mall')
    m.boxz('d_fw', 63.5, 71.5, -4, 4, 0, 5.0)
    m.lathe('d_fw', [(3.0, 5.0), (2.5, 9.5), (2.6, 13.5), (3.0, 16.2), (1.5, 18.4)], 10, 67.5, 0, 0.8, 1.05)     # a cloaked figure
    m.sphere('d_fw', (67.2, 0, 19.7), 1.35, 10, 8)
    m.box('d_fw', 65.0, -2.4, 13.4, 1.0, 1.0, 6.2, 0, 0.35)
    m.cyl('d_fw', (64.6, 2.5, 5), (65.0, 2.4, 13.0), 0.28, None, 6)
    for x, s in ((95, -1), (95, 1), (131, -1), (131, 1)):                     # smaller plaster groups
        m.boxz('d_fw', x - 1.2, x + 1.2, s * 9 - 1.2, s * 9 + 1.2, 0, 1.6)
        m.lathe('d_fw', [(0.9, 1.6), (0.6, 3.2), (0.8, 4.4), (0.3, 5.4)], 8, x, s * 9)
        m.sphere('d_fw', (x, s * 9, 5.8), 0.5, 8, 6)
        m.cyl('d_fw', (x, s * 9, 4.4), (x + 1.6, s * 9 + 0.6, 6.4), 0.22, 0.14, 6)
    for x in range(74, 146, 6):
        for s in (-1, 1):
            tree(m, x, s * 14.6, 0, r.uniform(5.2, 6.6), r.choice(('d_leaf', 'd_leaf2')), 1.9)
    for x in range(-84, 210, 15):
        for y in (-50.8, 67.2):
            m.cyl('d_white', (x, y, 0), (x, y, 7.0), 0.13, 0.1, 5)
            m.boxz('d_lamp', x - 0.35, x + 0.35, y - 0.35, y + 0.35, 5.2, 7.2)
    for k in range(20):                                                       # flags round the lagoon
        a = math.radians(9 + k * 18)
        x, y = LX + 31 * math.cos(a), LY + 42.5 * math.sin(a)
        m.cyl('d_white', (x, y, 0), (x, y, 11), 0.12, 0.08, 5)
        c1, c2 = r.choice((('d_flagr', 'd_flagw'), ('d_fblue2', 'd_fgold'), ('d_fgreen', 'd_flagw'), ('d_fgold', 'd_flagr'), ('d_flagb', 'd_flagw')))
        m.boxz(c1, x + 0.1, x + 3.4, y - 0.05, y + 0.05, 9.7, 10.8)
        m.boxz(c2, x + 0.1, x + 3.4, y - 0.05, y + 0.05, 8.6, 9.7)
    m.done()

    pv = B('pavilions')

    def flat(x0, x1, y0, y1, hh, col, trim='d_fw', rr=0.0):                   # a windowless exhibition hall with a rounded end or two
        if rr:
            pts = [(x0 + rr - rr * math.cos(a), y0 + rr - rr * math.sin(a)) for a in [i * math.pi / 12 for i in range(7)]] + [(x1 - rr + rr * math.sin(a), y0 + rr - rr * math.cos(a)) for a in [i * math.pi / 12 for i in range(7)]] + [(x1, y1), (x0, y1)]
        else:
            pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        pv.prism(col, pts, 0, hh)
        pv.prism(trim, offset_poly(pts, 0.35), hh - 0.7, hh + 0.2)
        pv.prism(trim, offset_poly(pts, 0.25), 0, 0.7)

    def doors(x, y, w, hh, f=-1):
        pv.boxz('d_shop', x - w / 2, x + w / 2, min(y, y + f * 0.12), max(y, y + f * 0.12), 0.1, hh)
        pv.boxz('d_fw', x - w / 2 - 1, x + w / 2 + 1, min(y, y + f * 3), max(y, y + f * 3), hh, hh + 0.5)
    # south side of the mall
    flat(63, 90, -45, -23, 9.5, 'd_fcream', rr=8)
    doors(76, -45, 12, 4.2)
    for i in range(7):
        pv.boxz('d_fw', 68 + i * 2.6, 68.8 + i * 2.6, -46.0, -45.0, 0, 13.5)
    flat(101, 126, -45, -23, 11, 'd_frose')
    pv.cyl('d_frose', (113.5, -34, 11), (113.5, -34, 17), 8.5, None, 28)
    pv.cyl('d_fw', (113.5, -34, 16.4), (113.5, -34, 17.3), 8.9, None, 28)
    doors(113.5, -45, 14, 5)
    pv.boxz('d_fred', 101.5, 105, -45.8, -45, 5, 10)
    # north side
    flat(63, 90, 23, 58, 10.5, 'd_fcream2', rr=6)
    doors(76.5, 23, 12, 4.6)
    for s in (-1, 1):                                                         # the Communications Building's two 160-foot pylons
        pv.boxz('d_fw', 76.5 + s * 11 - 1.3, 76.5 + s * 11 + 1.3, 24, 32, 0, 42)
        for i in range(6):
            pv.boxz('d_fcream', 76.5 + s * 11 - 1.36, 76.5 + s * 11 + 1.36, 23.9, 32.1, 12 + i * 5, 12.6 + i * 5)
    flat(101, 126, 23, 58, 12.5, 'd_frose2')
    doors(113.5, 23, 13, 5)
    for i in range(5):
        pv.prism('d_frose', [(103 + i * 4.4, 12.5), (105.2 + i * 4.4, 16.5), (107.4 + i * 4.4, 12.5)], 26, 56, axes='xzy')
    flat(136.5, 145, 23, 58, 9, 'd_fred')
    flat(136.5, 145, -45, -23, 9, 'd_fred')
    # a pavilion shaped like a giant cash register, ringing up the day's visitors
    flat(24, 48, 77, 98, 6.5, 'd_fblue', rr=7)
    pv.boxz('d_fgold', 27.5, 44.5, 81, 94, 6.5, 12.2)
    pv.prism('d_fgold', [(81, 12.2), (94, 12.2), (94, 17.5), (89, 17.5)], 27.5, 44.5, axes='yzx')
    pv.boxz('d_fw', 28.5, 43.5, 88.6, 94, 17.4, 22.6)
    pv.boxz('d_iron', 29.2, 42.8, 88.4, 88.7, 18.0, 22.0)
    letters(pv, 'd_bulb', '198,791', 36, 88.35, 18.7, 3.3)
    for i in range(6):
        for j in range(4):
            pv.box(('d_fw', 'd_fw', 'd_fred')[(i + j) % 3], 30.2 + i * 2.35, 82.2 + j * 1.9, 13.4 + j * 1.24, 1.3, 1.1, 0.9)
    pv.boxz('d_wood', 28.5, 43.5, 80.6, 81.1, 7.4, 9.6)
    pv.cyl('d_fw', (36, 80.2, 8.5), (36, 80.7, 8.5), 0.6, None, 10)
    # a blue zone behind the ball, and a tall plume of light
    flat(-18, 16, 77, 98, 10, 'd_fblue2', rr=8)
    pv.boxz('d_fw', -4, -1, 74.6, 77.2, 0, 24)
    for i in range(9):
        pv.cyl('d_fw', (-1 + 0.0, 74.4, 4 + i * 2.2), (-1, 74.4, 4.7 + i * 2.2), 2.2 - i * 0.1, None, 16)
    flat(-50, -26, 77, 98, 8, 'd_fblue', rr=6)
    pv.sphere('d_fw', (-38, 87.5, 11), 6, 16, 10)
    flat(-84, -58, 77, 98, 11, 'd_fblue3')
    doors(-71, 77, 12, 5)
    flat(64, 126, 77, 98, 9, 'd_fyel', rr=8)
    for i in range(6):
        pv.cyl('d_fgold', (70 + i * 10, 76.3, 0), (70 + i * 10, 76.3, 14), 0.9, 0.9, 12)
    pv.done()

    # ---- the Court of Peace: the United States building and pavilions from other countries
    fo = B('nations')

    def fflat(x0, x1, y0, y1, hh, col, trim='d_fw'):
        fo.boxz(col, x0, x1, y0, y1, 0, hh)
        fo.boxz(trim, x0 - 0.3, x1 + 0.3, y0 - 0.3, y1 + 0.3, hh - 0.6, hh + 0.2)
    fflat(219, 232, -30, 30, 16, 'd_fw2')
    for s in (-1, 1):
        fflat(217, 230, s * 24 - 5, s * 24 + 5, 34, 'd_fw')
        fo.boxz('d_fw2', 216.8, 217, s * 24 - 3, s * 24 + 3, 6, 30)
    for i in range(8):
        fo.boxz('d_fw', 217.2, 219.2, -14.5 + i * 4.1 - 0.8, -14.5 + i * 4.1 + 0.8, 0, 17.5)
    fo.boxz('d_win', 219 - 0.1, 219, -15, 15, 1, 15)
    fflat(150, 176, 48, 61, 12, 'd_fcream')                                   # a hall with a stepped waterfall, topped by a seated goddess
    fo.boxz('d_fcream', 159, 167, 49, 59, 12, 36)
    for i in range(12):
        fo.boxz('d_fwater' if i % 2 else 'd_water2', 160.5, 165.5, 48.4 - i * 0.35, 49.2, 34 - i * 2.9, 36.2 - i * 2.9)
    fo.lathe('d_fw', [(2.6, 36), (2.2, 38.4), (1.1, 41.4)], 8, 163, 54)
    fo.sphere('d_fw', (163, 54, 42.4), 1.0, 8, 6)
    fflat(184, 206, 48, 61, 10, 'd_fw2')
    for i in range(6):
        fo.cyl('d_fgold', (186 + i * 3.6, 47.6, 0), (186 + i * 3.6, 47.6, 10), 0.5, None, 8)
    fflat(150, 172, -58, -45, 11, 'd_fgreen')
    fo.prism('d_fw', [(150, 11), (161, 16.5), (172, 11)], -58, -45, axes='xzy')
    fflat(180, 206, -58, -45, 13, 'd_fcream2')
    fo.cyl('d_fw', (193, -51.5, 13), (193, -51.5, 22), 3.6, 3.6, 20)
    fo.done()
    su = B('su_soviet')                                                       # the Soviet pavilion's marble pylon stood for 1939 only
    su.boxz('d_frose', 153, 203, 77, 98, 0, 15)
    su.boxz('d_fred', 152.6, 203.4, 76.6, 98.4, 14.2, 15.4)
    su.prism('d_fred', [(174, 80), (182, 80), (180.8, 88), (175.2, 88)], 0, 57)
    su.lathe('d_steel2', [(1.5, 57), (1.0, 61), (1.4, 64), (0.7, 66)], 8, 178, 84)
    su.sphere('d_steel2', (178, 84, 67), 1.0, 8, 6)
    su.cyl('d_steel2', (178.6, 84, 64), (180.6, 83.4, 70), 0.45, 0.35, 6)
    for k in range(5):
        a = math.pi / 2 + k * 2 * math.pi / 5
        su.prism('d_flagr', [(180.6, 71.3), (180.6 + 1.9 * math.cos(a), 71.3 + 1.9 * math.sin(a)), (180.6 + 0.8 * math.cos(a + math.pi / 5), 71.3 + 0.8 * math.sin(a + math.pi / 5))], 83.2, 83.6, axes='xzy')
        su.prism('d_flagr', [(180.6, 71.3), (180.6 + 0.8 * math.cos(a + math.pi / 5), 71.3 + 0.8 * math.sin(a + math.pi / 5)), (180.6 + 1.9 * math.cos(a + 2 * math.pi / 5), 71.3 + 1.9 * math.sin(a + 2 * math.pi / 5))], 83.2, 83.6, axes='xzy')
    su.done()
    ac = B('ac_common')                                                       # in 1940 a stage and lawn, the American Common, took its place
    ac.boxz('d_flawn2', 153, 203, 77, 98, 0, 0.1)
    ac.boxz('d_wood', 168, 188, 88, 97, 0, 1.4)
    ac.prism('d_fw', [(166, 1.4), (178, 11), (190, 1.4), (187, 1.4), (178, 9), (169, 1.4)], 88, 97, axes='xzy')
    for i in range(7):
        ac.boxz('d_wood', 162, 194, 78 + i * 1.3, 78.5 + i * 1.3, 0.3, 0.55)
    ac.done()

    # ---- the parachute jump: 250 feet of steel. Its new home, from 1941, is Coney Island
    pj = B('parachute')
    JX, JY = 104.0, -66.0
    pj.lathe('d_fpave2', [(15, 0), (15, 0.5)], 24, JX, JY)
    for k in range(6):
        a, c = k * math.pi / 3, (k + 1) * math.pi / 3
        for i in range(11):
            z0, z1 = i * 6.7, (i + 1) * 6.7
            q0, q1 = 6.2 - 3.4 * min(1, z0 / 40), 6.2 - 3.4 * min(1, z1 / 40)
            p = lambda q, an, z: (JX + q * math.cos(an), JY + q * math.sin(an), z)
            pj.bar('d_fred', p(q0, a, z0), p(q1, a, z1), 0.42)
            pj.bar('d_fred', p(q1, a, z1), p(q1, c, z1), 0.26)
            pj.bar('d_fred', p(q0, a, z0), p(q1, c, z1), 0.2)
    for k in range(12):
        a, c = k * math.pi / 6, (k + 1) * math.pi / 6
        pj.bar('d_fw', (JX, JY, 73.7), (JX + 13 * math.cos(a), JY + 13 * math.sin(a), 75.4), 0.36)
        pj.bar('d_fw', (JX + 13 * math.cos(a), JY + 13 * math.sin(a), 75.4), (JX + 13 * math.cos(c), JY + 13 * math.sin(c), 75.4), 0.36)
        pj.bar('d_fw', (JX, JY, 79), (JX + 13 * math.cos(a), JY + 13 * math.sin(a), 75.4), 0.22)
        pj.box('d_bulb', JX + 13 * math.cos(a), JY + 13 * math.sin(a), 76, 0.5, 0.5, 0.5)
    pj.done()

    # ---- "Highways and Horizons": huge plain curving walls, and a roof that lifts off to show Futurama
    GX0, GX1, GY0, GY1, GH = -202.0, -128.0, -38.0, 58.0, 14.0
    gm = B('gm')
    R = 22.0
    out = [(GX0, GY1), (GX0, GY0 + 10)] + [(GX0 + 10 - 10 * math.cos(a), GY0 + 10 - 10 * math.sin(a)) for a in [i * math.pi / 12 for i in range(1, 7)]]
    out += [(GX1 - R + R * math.sin(a), GY0 + R - R * math.cos(a)) for a in [i * math.pi / 20 for i in range(11)]] + [(GX1, GY1)]
    inn = [(x, y) for x, y in offset_poly(out[::-1][::-1], -1.6)]
    for i in range(len(out)):
        j = (i + 1) % len(out)
        gm.prism('d_gm', [out[i], out[j], inn[j], inn[i]], 0, GH)
        gm.prism('d_gm2', [offset_poly(out, 0.3)[i], offset_poly(out, 0.3)[j], inn[j], inn[i]], GH - 0.8, GH + 0.05)
    # the ramps that wound up to the slit of a door, and the title
    for i in range(24):
        q = i / 23
        a = math.radians(-60 + 118 * q)
        x, y = GX1 - 14 + 24 * math.cos(a) * 0.95, -14 + 40 * q
        gm.box('d_gm2', x, y, 0.2 + 5.6 * q, 5.2, 2.4, 0.5, a * 0.2)
        gm.box('d_fw', x + 2.6, y, 1.0 + 5.6 * q, 0.25, 2.5, 1.3, 0)
        if i % 5 == 0:
            gm.cyl('d_gm2', (x, y, 0), (x, y, 5.6 * q), 0.5, None, 8)
    gm.boxz('d_fred', GX1 - 0.4, GX1 + 0.35, 25.2, 29.4, 5.4, GH + 7)
    gm.boxz('d_iron', GX1 + 0.3, GX1 + 0.5, 26.2, 28.4, 6.2, 11.8)
    letters(gm, 'd_fw2', 'HIGHWAYS', -166, GY0 - 0.2, 7.6, 4.0)
    letters(gm, 'd_fw2', 'AND HORIZONS', -166, GY0 - 0.2, 3.0, 3.2)
    gm.done()
    gl = B('gl_lid')
    gl.prism('d_gm', offset_poly(out, -0.2), GH, GH + 0.9)
    gl.prism('d_gm2', offset_poly(out, -9), GH + 0.9, GH + 2.4)
    gl.done()
    fu = B('futurama')
    FX0, FX1, FY0, FY1 = -198.0, -132.0, -25.0, 54.0
    st = 3.0
    import math as _m

    def fz(x, y):
        u, v = (x - FX0) / (FX1 - FX0), (y - FY0) / (FY1 - FY0)
        mt = 5.4 * _m.exp(-(((u - 0.16) / 0.16) ** 2 + ((v - 0.84) / 0.17) ** 2)) + 3.6 * _m.exp(-(((u - 0.4) / 0.12) ** 2 + ((v - 0.94) / 0.12) ** 2))
        return 1.0 + mt + 0.35 * _m.sin(x * 0.31) * _m.sin(y * 0.27)
    nx, ny = int((FX1 - FX0) / st), int((FY1 - FY0) / st)
    GG = [[fu.bm.verts.new((FX0 + i * st, FY0 + j * st, fz(FX0 + i * st, FY0 + j * st))) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            x, y = FX0 + (i + 0.5) * st, FY0 + (j + 0.5) * st
            z = fz(x, y)
            mm = 'di_futmt2' if z > 5.2 else 'di_futmt' if z > 2.3 else ('di_fut1', 'di_fut2', 'di_fut3', 'di_fut1')[(int(x / 7) * 3 + int(y / 6) * 5) % 4]
            fu.bm.faces.new([GG[i][j], GG[i + 1][j], GG[i + 1][j + 1], GG[i][j + 1]]).material_index = fu._mi(mm)
    fu.boxz('di_futwall', FX0 - 1, FX1 + 0.4, FY0 - 1, FY1 + 1, 0, 0.6)
    fu.boxz('di_futwall', FX0 - 1, -140, FY0 - 8, FY0 - 1, 0, 0.6)
    for k in range(16):                                                       # flower beds in front, inside the wall
        fu.boxz(('di_dgreen2', 'di_dorange', 'di_dblue')[k % 3], FX0 + 1 + k * 3.5, FX0 + 3.8 + k * 3.5, FY0 - 6, FY0 - 3, 0.6, 1.0)
    for y, w in ((4.0, 3.4), (8.2, 3.4)):                                     # fourteen lanes, seven each way
        fu.boxz('di_futroad', FX0, FX1, y - w / 2, y + w / 2, 1.0, 1.75)
        for i in range(1, 4):
            fu.boxz('di_futc', FX0, FX1, y - w / 2 + i * w / 4 - 0.05, y - w / 2 + i * w / 4 + 0.05, 1.75, 1.8)
    fu.boxz('di_futroad', -167, -163.6, FY0, FY1 - 8, 1.0, 2.9)               # a crossing highway on a viaduct
    fu.boxz('di_dwater', FX0 + 1, -172, -19, -9, 1.0, 1.52)
    for i in range(9):                                                        # the city of 1960: towers a quarter-mile high, far apart
        for j in range(5):
            x, y = -158.5 + i * 3.1, 14 + j * 4.6
            if (i * 7 + j * 3) % 4 == 0:
                hh = r.uniform(6.5, 9.8)
                fu.lathe('di_futc', [(1.1, 1), (1.1, hh * 0.72), (0.85, hh * 0.72), (0.85, hh), (0.2, hh + 0.5)], 10, x, y)
            else:
                hh = r.uniform(1.6, 4.2)
                fu.box(r.choice(('di_futc', 'di_futc2', 'di_dcity2')), x, y, 1 + hh / 2, r.uniform(1.4, 2.3), r.uniform(1.6, 3.2), hh)
    for k in range(260):
        x, y = r.uniform(FX0 + 1, FX1 - 1), r.uniform(FY0 + 1, FY1 - 1)
        if 1 < y < 11 or -168.5 < x < -162 or (x > -160.5 and 11 < y < 35) or (x < -171 and -20 < y < -8) or fz(x, y) > 4.4:
            continue
        fu.ico(r.choice(('di_dgreen2', 'di_fut3', 'di_dgreen')), (x, y, fz(x, y) + 0.3), r.uniform(0.35, 0.65), 1)
    for k in range(26):
        x, y = r.uniform(FX0 + 3, -170), r.uniform(13, 34)
        fu.box('di_dcity', x, y, fz(x, y) + 0.45, 1.0, 1.4, 0.9)
        fu.prism('di_dorange', [(x - 0.65, fz(x, y) + 0.9), (x, fz(x, y) + 1.5), (x + 0.65, fz(x, y) + 0.9)], y - 0.8, y + 0.8, axes='xzy')
    fu.boxz('di_futbelt', FX0 - 1, FX1 + 0.4, 52.4, 56.3, 0.6, 7.4)           # the moving belt of chairs along the back, looking down on it all
    fu.boxz('di_futc', FX0 - 1, FX1 + 0.4, 52.2, 52.5, 6.9, 7.8)
    fu.done()

    # ---- the biggest engine at the fair: the S1, running at a mile a minute on rollers and going nowhere
    s1 = B('s1')
    EX, EY = -66.0, -66.0
    s1.boxz('d_fpave2', EX - 25, EX + 25, EY - 6, EY + 6, 0, 0.7)
    s1.boxz('d_iron', EX - 23, EX + 23, EY - 1.5, EY + 1.5, 0.7, 0.95)
    for s in (-1, 1):
        s1.boxz('d_steel2', EX - 23.5, EX + 23.5, EY + s * 0.76 - 0.07, EY + s * 0.76 + 0.07, 0.95, 1.1)
    Z = 1.1

    def body(x0, x1, w, zt, m='d_s1', n=10):
        pts = [(-w, Z + 0.9)] + [(-w * math.cos(math.pi * i / n), Z + zt - w * 0.9 + w * 0.9 * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(w, Z + 0.9)]
        s1.prism(m, [(EY + y, z) for y, z in pts], EX + x0, EX + x1, axes='yzx')
    body(0.4, 18.6, 1.55, 4.75)
    for i in range(6):                                                        # the bullet nose
        q0, q1 = i / 6, (i + 1) / 6
        w0, w1 = 1.55 * math.sqrt(1 - q0 ** 2), max(0.05, 1.55 * math.sqrt(1 - q1 ** 2))
        body(18.6 + 3.2 * q0, 18.6 + 3.2 * q1, (w0 + w1) / 2, 4.75 - 1.7 * q0 ** 2)
    s1.sphere('d_lamp', (EX + 21.7, EY, Z + 2.9), 0.42, 10, 8)
    body(-3.6, 0.4, 1.6, 4.9)                                                 # the cab
    for s in (-1, 1):
        s1.boxz('d_win', EX - 2.6, EX - 0.4, EY + s * 1.6 - 0.06, EY + s * 1.6 + 0.06, Z + 2.9, Z + 3.9)
    body(-21.4, -4.2, 1.6, 4.6)                                               # the tender
    for s in (-1, 1):
        for z in (1.7, 1.95):
            s1.boxz('d_s1b', EX - 21.4, EX + 18.8, EY + s * 1.6 - 0.04, EY + s * 1.6 + 0.04, Z + z, Z + z + 0.09)
        for x in list(range(-20, -4, 2)):
            s1.cyl('d_steel2', (EX + x + 0.4, EY + s * 0.7, Z + 0.48), (EX + x + 0.4, EY + s * 0.9, Z + 0.48), 0.48, None, 12)
        for x in (16.8, 14.9, 13.0, 1.4, 3.1, -1.0):
            s1.cyl('d_steel2', (EX + x, EY + s * 0.7, Z + 0.48), (EX + x, EY + s * 0.9, Z + 0.48), 0.48, None, 12)
    letters(s1, 'd_s1b', 'AMERICAN RAILROADS', EX - 12.8, EY - 1.62, Z + 2.5, 1.25, 0, 0.06)
    for i in range(12):                                                       # railings, and a sign over the top
        for s in (-1, 1):
            s1.bar('d_white', (EX - 24 + i * 4.36, EY + s * 5.6, 0.7), (EX - 24 + i * 4.36, EY + s * 5.6, 1.7), 0.1)
    for s in (-1, 1):
        s1.bar('d_white', (EX - 24, EY + s * 5.6, 1.7), (EX + 24, EY + s * 5.6, 1.7), 0.1)
    s1.done()
    rr = B('railroads')                                                       # the railroads' own great hall behind it
    rr.boxz('d_fcream', -92, -36 - 14, -45, -25, 0, 8)
    rr.boxz('d_fw', -92.4, -49.6, -45.4, -24.6, 7.4, 8.4)
    rr.cyl('d_fcream', (-71, -35, 8), (-71, -35, 13), 11, None, 32)
    rr.lathe('d_fblue', [(11.4, 13), (9.5, 16), (5.5, 18.2), (0.4, 19)], 32, -71, -35)
    for i in range(9):
        rr.boxz('d_shop', -89.5 + i * 4.4, -87 + i * 4.4, -45.5, -45.35, 0.6, 5.6)
    letters(rr, 'd_fred', 'RAILROADS', -71, -46.6, 8.5, 3.0)
    rr.done()

    # ---- the World's Fair Railroad: a branch of the IND on a timber trestle, and its station with three long ramps
    ind = B('ind_trestle')
    TYC, TZ = -88.0, 6.0
    for x in range(int(X0) + 2, int(X1) - 1, 6):
        for y in (TYC - 5.0, TYC - 1.8, TYC + 1.8, TYC + 5.0):
            ind.cyl('d_pile', (x, y * 1.0 + (0.6 if y > TYC else -0.6), 0), (x, y, TZ - 0.9), 0.3, 0.26, 6)
        ind.boxz('d_tie', x - 0.35, x + 0.35, TYC - 5.8, TYC + 5.8, TZ - 0.95, TZ - 0.4)
        ind.bar('d_pile', (x, TYC - 5.4, 0.6), (x, TYC + 5.2, TZ - 1), 0.24)
    ind.boxz('d_schist2', X0, X1, TYC - 5.4, TYC + 5.4, TZ - 0.4, TZ - 0.05)
    for x in range(int(X0) + 1, int(X1), 2):
        for y in (TYC - 2.6, TYC + 2.6):
            ind.boxz('d_tie', x - 0.16, x + 0.16, y - 1.35, y + 1.35, TZ - 0.06, TZ + 0.06)
    for y in (TYC - 2.6, TYC + 2.6):
        for s in (-0.75, 0.75):
            ind.boxz('d_steel2', X0, X1, y + s - 0.06, y + s + 0.06, TZ + 0.06, TZ + 0.2)
        ind.boxz('d_redb', X0, X1, y + 1.28, y + 1.4, TZ + 0.1, TZ + 0.3)
    for s in (-1, 1):
        ind.bar('d_white', (X0, TYC + s * 5.4, TZ + 1.1), (122, TYC + s * 5.4, TZ + 1.1), 0.12)
        for x in range(int(X0), 122, 4):
            ind.bar('d_white', (x, TYC + s * 5.4, TZ - 0.4), (x, TYC + s * 5.4, TZ + 1.1), 0.1)
    S0, S1 = 124.0, 232.0
    for y0, y1 in ((TYC + 4.3, TYC + 9.6), (TYC - 7.6, TYC - 4.3)):           # platforms on both sides
        ind.boxz('d_wharf', S0, S1, y0, y1, TZ - 0.4, TZ + 1.05)
        ind.boxz('d_fyel', S0, S1, (y0 if y0 > TYC else y1 - 0.3), (y0 + 0.3 if y0 > TYC else y1), TZ + 1.05, TZ + 1.09)
    for x in range(int(S0) + 4, int(S1), 9):
        ind.boxz('d_white', x - 0.2, x + 0.2, TYC + 7.6, TYC + 8.0, TZ + 1, TZ + 4.6)
        for y in (TYC + 6.5, TYC + 9.4):
            ind.cyl('d_pile', (x, y, 0), (x, y, TZ - 0.4), 0.3, 0.26, 6)
    ind.boxz('d_fblue2', S0, S1, TYC + 4.9, TYC + 10.4, TZ + 4.6, TZ + 4.9)
    ind.boxz('d_forange', S0, S1, TYC + 4.8, TYC + 4.95, TZ + 4.3, TZ + 5.0)
    ind.boxz('d_fw', 160, 198, TYC + 9.6, TYC + 19, 0, TZ + 7.4)              # the station house
    ind.boxz('d_fblue2', 159.6, 198.4, TYC + 9.2, TYC + 19.4, TZ + 6.6, TZ + 7.6)
    ind.boxz('d_forange', 159.7, 198.3, TYC + 9.4, TYC + 19.2, 4.6, 5.2)
    for i in range(8):
        ind.boxz('d_shop', 162.4 + i * 4.4, 165.4 + i * 4.4, TYC + 19, TYC + 19.14, 0.5, 4.2)
        ind.boxz('d_win', 162.4 + i * 4.4, 165.4 + i * 4.4, TYC + 9.45, TYC + 9.6, TZ + 5.1, TZ + 6.4)
    letters(ind, 'd_bulb', "WORLD'S FAIR STATION", 179, TYC + 9.1, TZ + 7.8, 2.6)
    for k in range(3):                                                        # three ramps down to the fair, each about 130 feet long
        x = 142 - k * 6.2
        for i in range(14):
            q = i / 13
            ind.box('d_wharf', x, TYC + 10 + 23 * q, (TZ + 0.9) * (1 - q) + 0.05, 5.0, 1.95, 0.3)
            for s in (-2.4, 2.4):
                ind.box('d_white', x + s, TYC + 10 + 23 * q, (TZ + 0.9) * (1 - q) + 0.7, 0.14, 1.95, 0.9)
    ind.done()

    gr = B('greens')
    for k in range(330):
        x, y = r.uniform(X0 + 3, X1 - 3), r.uniform(Y0 + 18, Y1 - 3)
        bad = (math.hypot(x, y) < 68 or -20 < y < 20 and x > -100 or -57.5 < y < -44 or 60 < y < 73.5 or -125 < x < -86 or (GX0 - 2 < x < GX1 + 16 and GY0 - 4 < y < GY1 + 3) or (x > 60 and x < 147 and 20 < y < 60) or (60 < x < 147 and -47 < y < -20) or
               (x > 145 and -62 < y < 63) or (150 < x < 206 and y > 74) or (62 < x < 129 and y > 73) or (-86 < x < 50 and y > 74) or (EX - 30 < x < EX + 30 and y < EY + 9) or (-94 < x < -47 and -47 < y < -23) or math.hypot(x - JX, y - JY) < 16 or (120 < x < 200 and y < -52) or any(xx - 1 < x < xx + 8 for xx in (56, 92, 128, 146)))
        if bad:
            continue
        tree(gr, x, y, 0, r.uniform(4.5, 7.5), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(1.6, 2.5))
    for a in range(0, 360, 8):                                                # a hedge and flower beds round the Theme Center
        an = math.radians(a)
        if 40 < a < 84 or 150 < a < 175 or a > 352 or a < 8:
            continue
        gr.box('d_leaf3', 61 * math.cos(an), 61 * math.sin(an), 0.5, 1.4, 6.6, 1.0, an)
        gr.box(('d_forange', 'd_fyel', 'd_fblue2')[(a // 8) % 3], 58.6 * math.cos(an), 58.6 * math.sin(an), 0.25, 1.6, 5.6, 0.5, an)
    br = [(-126, 0), (-98, 0)]                                                # the pedestrian bridge over the parkway
    gr.boxz('d_fw', -128, -94, -5.5, 5.5, 5.3, 6.0)
    for s in (-1, 1):
        gr.boxz('d_fblue2', -128, -94, s * 5.4 - 0.15, s * 5.4 + 0.15, 6.0, 7.2)
    for x in (-124.5, -111, -98):
        gr.boxz('d_fw2', x - 0.6, x + 0.6, -5, 5, 0, 5.3)
    for i in range(12):
        gr.boxz('d_fpave', -94 + i * 1.5, -92.4 + i * 1.5, -5.5, 5.5, 0, 6.0 - i * 0.5)
    gr.done()


# ---------------- the Bronx ----------------
DIO11 = {'d_bcream': '#e7dbc2', 'd_bcream2': '#d8c9aa', 'd_bterra': '#d9b98c', 'd_bterra2': '#c39a68', 'd_bbrick': '#a9563c', 'd_bbrick2': '#b97050', 'd_bdark': '#4a423b', 'd_bred': '#a8322a', 'd_btile': '#ece5d3', 'd_btileb': '#8d2f2a',
         'd_bconc': '#bdb5a6', 'd_bconc2': '#a59d8f', 'd_bgrn': '#6f9a55', 'd_binf': '#c79a62', 'd_bcop': '#86ab98', 'd_bseat': '#7d8f86', 'd_bseat2': '#93a49a', 'd_bwhite': '#f6f2e6', 'd_bgold': '#d9b04a', 'd_bblue': '#5f8fb0',
         'd_bclap': '#efe9da', 'd_bclap2': '#cfdcdc', 'd_bclap3': '#e3cf9f', 'd_bclap4': '#c9b7a5', 'd_bshing': '#6b625a', 'd_bship': '#fbf8ef', 'd_bwood': '#b88b5a', 'd_bwood2': '#8e6a45', 'd_bmarsh': '#a8a968', 'd_bshell': '#ddd3bd',
         'd_beleph': '#8f8c88', 'd_bbison': '#5d4030', 'd_bbison2': '#3f2c22', 'd_bgiraf': '#d9a55a', 'd_bgiraf2': '#9a6434', 'd_blion': '#d2a566', 'd_blion2': '#8f5f2e', 'd_bseal': '#4a4642', 'd_bpenc': '#2e3136', 'd_bpath': '#ddd0b4', 'd_bpool': '#79b3bd', 'd_brockw': '#b3a793',
         'd_bfrost': '#dfeef0', 'd_bpalm': '#4f8a4a', 'd_bpalm2': '#6aa35a', 'd_bflow1': '#d7506a', 'd_bflow2': '#e9b93e', 'd_bflow3': '#8a5fb0', 'd_bflow4': '#e8803a', 'd_bfall': '#eef5f5', 'd_bbark': '#7a5a3e',
         'd_bmud': '#8a765a', 'd_bditch': '#7f9a8c', 'd_bsewer': '#9b6248', 'd_bfill': '#b59a72', 'd_btan': '#8a6a48', 'd_bhide': '#c08a58', 'd_bsmokb': '#a65a40'}
PALETTE.update({k: _lin(v) for k, v in DIO11.items()})


def lit_sign(b, text, x, y, z, size, w, h, face='d_sign2', ink='d_bulb', turn=0.0):   # a board with raised letters that light up at night, facing -Y
    with placed(b, x, y, 0, turn):
        b.boxz(face, -w / 2, w / 2, -0.25, 0.25, z, z + h)
        letters(b, ink, text, 0, -0.34, z + (h - size * 0.72) / 2, size)


def shopfronts(b, x0, x1, y, z, h, n, r, aws=('d_aw1', 'd_aw2', 'd_aw3', 'd_aw4', 'd_aw5')):   # a row of shop windows and awnings along a front that faces -Y
    w = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * w
        b.boxz('d_shop', a + 0.5, a + w - 0.5, y - 0.12, y + 0.05, z + 0.5, z + h - 1.0)
        b.boxz('d_bdark', a + w * 0.44, a + w * 0.56, y - 0.18, y, z, z + h - 1.0)
        m = r.choice(aws)
        quad(b, m, [(a + 0.4, y - 0.1, z + h - 0.7), (a + w - 0.4, y - 0.1, z + h - 0.7), (a + w - 0.4, y - 2.0, z + h - 1.7), (a + 0.4, y - 2.0, z + h - 1.7)])
        quad(b, m, [(a + 0.4, y - 2.0, z + h - 1.7), (a + w - 0.4, y - 2.0, z + h - 1.7), (a + w - 0.4, y - 0.1, z + h - 0.7), (a + 0.4, y - 0.1, z + h - 0.7)])


@model('dio_fordham')
def m_dio_fordham():
    """Fordham Road and the Grand Concourse, cut open along the middle of the Concourse to show the D train station.
    X runs north up the Concourse, +Y west. Fordham Road crosses at x = -14. Loew's Paradise has been moved closer to fit."""
    import random
    r = random.Random(1933)
    X0, X1, Y0, Y1, BOT = -128.0, 124.0, -15.0, 66.0, -19.0
    FA, FB = -26.0, -2.0                                    # Fordham Road
    base = B('base')
    dip = lambda x: -5.2 * max(0.0, min(1.0, (62 - abs(x + 14)) / 40)) if abs(x + 14) < 62 else 0.0
    n = 84
    for i in range(n):                                      # the main roadway, which dives under Fordham Road
        a, c = X0 + (X1 - X0) * i / n, X0 + (X1 - X0) * (i + 1) / n
        za, zc = dip(a), dip(c)
        quad(base, 'd_asph', [(a, Y0, za), (c, Y0, zc), (c, -4.2, zc), (a, -4.2, za)])
        if zc < 0 or za < 0:
            quad(base, 'd_bconc', [(a, -4.2, za), (c, -4.2, zc), (c, -4.2, 0.0), (a, -4.2, 0.0)])
        quad(base, 'd_soil', [(a, Y0, -6.4), (c, Y0, -6.4), (c, Y0, zc), (a, Y0, za)])
    base.boxz('d_bconc', FA - 1, FB + 1, Y0, -4.2, -0.9, 0.0)
    base.boxz('d_bconc2', FA - 1.2, FA - 0.4, Y0, -4.2, 0, 1.0)
    base.boxz('d_bconc2', FB + 0.4, FB + 1.2, Y0, -4.2, 0, 1.0)
    for a, c in ((X0, FA - 1), (FB + 1, X1)):               # planted malls, the side road, the wide pavement
        base.boxz('d_curb', a, c, -4.2, 0.0, -0.3, 0.16)
        base.boxz('d_lawn', a + 0.5, c - 0.5, -3.8, -0.4, 0.16, 0.24)
        base.boxz('d_walk', a, c, 9.0, 14.0, -0.3, 0.16)
        base.boxz('d_yard', a, c, 14.0, Y1, -0.3, 0.1)
    base.boxz('d_asph', X0, X1, 0.0, 9.0, -0.3, 0.02)
    base.boxz('d_asph', FA + 3.5, FB - 3.5, -4.2, Y1, -0.3, 0.03)
    for a, c in ((FA, FA + 3.5), (FB - 3.5, FB)):
        base.boxz('d_walk', a, c, 9.0, Y1, -0.3, 0.16)
    base.boxz('d_asph', FA - 1, FB + 1, Y0, 9.0, -0.02, 0.03)
    for s in (-3.2, 3.2):
        for d in (-0.72, 0.72):
            base.boxz('d_rail', -14 + s + d - 0.07, -14 + s + d + 0.07, Y0, Y1, 0.03, 0.09)
    # the station: a long hall under the Concourse, its near wall taken away
    base.boxz('d_bconc2', X0, X1, Y0, 13.0, -7.0, -6.4)
    base.boxz('d_bconc2', X0, X1, Y0, 13.0, -16.6, -15.8)
    base.boxz('d_btile', X0, X1, 12.4, 13.0, -15.8, -7.0)
    base.boxz('d_btileb', X0, X1, 12.25, 12.45, -10.2, -9.4)
    base.boxz('d_ballast' if 'd_ballast' in PALETTE else 'd_bdark', X0, X1, Y0, 12.4, -15.8, -15.45)
    for y in (-11.2, 1.0, 11.0) if False else (-11.2, 1.2):
        for d in (-0.72, 0.72):
            base.boxz('d_rail', X0, X1, y + d - 0.07, y + d + 0.07, -15.45, -15.2)
    for a, c in ((-96, 96),):
        base.boxz('d_bconc', a, c, -8.6, -1.6, -15.45, -14.25)
        base.boxz('d_bgold', a, c, -8.62, -8.2, -14.25, -14.18)
        base.boxz('d_bconc', a, c, 4.2, 12.4, -15.45, -14.25)
    for i in range(33):
        x = -96 + i * 6
        base.boxz('d_btileb' if i % 1 == 0 else 'd_btile', x - 0.28, x + 0.28, -5.4, -4.8, -14.25, -7.0)
        if i % 4 == 2:
            base.boxz('d_bdark', x - 1.6, x + 1.6, 12.1, 12.3, -12.4, -11.6)
            letters(base, 'd_bwhite', 'FORDHAM RD', x, 12.05, -12.2, 0.55, 0, 0.1)
    for i in range(20):
        base.boxz('d_bulb', -92 + i * 9.6, -90.6 + i * 9.6, -5.6, -4.6, -7.35, -7.1)
    for x, s in ((-44, 1), (16, -1), (70, -1)):             # stairs up to the street
        for i in range(14):
            base.boxz('d_bconc', x + s * i * 0.55 - 0.3, x + s * i * 0.55 + 0.3, -4.4, -2.2, -14.25 + i * 0.52, -13.7 + i * 0.52)
    for y0, y1, z0, z1, m in ((Y0, Y0 + 0.02, BOT, -16.6, 'd_schist'),):
        base.boxz(m, X0, X1, y0, Y1, z0, z1)
    base.boxz('d_soil', X0, X1, 13.0, Y1, -16.6, -0.3)
    for x in (X0, X1):
        pass
    for k in range(26):
        x = r.uniform(X0 + 6, X1 - 6)
        base.box('d_schist2', x, Y0 - 0.04, r.uniform(BOT + 0.4, -17.2), r.uniform(4, 10), 0.1, 0.2)
    base.done()

    st = B('street')
    for i in range(27):                                     # plane trees on the malls and lamp posts
        x = X0 + 6 + i * 9.4
        if FA - 6 < x < FB + 6 or x > X1 - 3:
            continue
        tree(st, x, -2.1, 0.2, 7.5, ('d_leaf', 'd_leaf2', 'd_leaf3')[i % 3], 2.5)
        if i % 2 == 0:
            st.cyl('d_iron', (x + 4.6, 9.8, 0), (x + 4.6, 9.8, 6.2), 0.12, 0.08, 6)
            st.sphere('d_lamp', (x + 4.6, 9.8, 6.5), 0.42, 8, 6)
    for x in (-46, 14, 72):                                 # subway stairs with green railings
        st.boxz('d_bdark', x - 3.4, x + 3.4, 10.4, 12.2, 0.16, 0.2)
        for y in (10.3, 12.3):
            st.boxz('d_bgrn', x - 3.4, x + 3.4, y - 0.08, y + 0.08, 0.16, 1.3)
        for y in (10.3, 12.3):
            st.cyl('d_bgrn', (x + 3.4, y, 0), (x + 3.4, y, 2.7), 0.1, None, 6)
            st.sphere('d_lamp', (x + 3.4, y, 2.95), 0.32, 8, 6)
    for x in (FA - 1.2, FB + 1.2):                          # railings of the bridge over the underpass
        for k in range(8):
            st.boxz('d_iron', x - 0.06, x + 0.06, Y0 + 0.4 + k * 1.4, Y0 + 0.52 + k * 1.4, 1.0, 2.0)
        st.boxz('d_iron', x - 0.08, x + 0.08, Y0, -4.2, 1.95, 2.1)
    st.done()

    al = B('alexanders')                                    # Alexander's, 1933: a long cream building with bands of windows
    ax0, ax1, ay0, ay1, H = 2.0, 118.0, 14.0, 63.0, 23.0
    al.boxz('d_bcream', ax0, ax1, ay0, ay1, 0, H)
    al.boxz('d_bcream2', ax0 - 0.3, ax1 + 0.3, ay0 - 0.3, ay1, H - 1.6, H - 0.9)
    al.boxz('d_bcream2', ax0 - 0.3, ax1 + 0.3, ay0 - 0.4, ay1, 5.6, 6.6)
    al.boxz('d_roof', ax0 + 1, ax1 - 1, ay0 + 1, ay1 - 1, H - 0.05, H + 0.05)
    for i in range(30):
        x = ax0 + 1.0 + i * (ax1 - ax0 - 2) / 29
        al.boxz('d_bcream2', x - 0.45, x + 0.45, ay0 - 0.35, ay0, 6.6, H - 1.6)
    for f in range(3):
        for i in range(29):
            a = ax0 + 1.9 + i * (ax1 - ax0 - 2) / 29
            al.boxz('d_win', a, a + 2.5, ay0 - 0.1, ay0 + 0.05, 7.8 + f * 4.6, 10.7 + f * 4.6)
    for i in range(12):
        y = ay0 + 3 + i * 4.0
        al.boxz('d_bcream2', ax0 - 0.35, ax0, y - 0.4, y + 0.4, 6.6, H - 1.6)
        for f in range(3):
            al.boxz('d_win', ax0 - 0.1, ax0 + 0.05, y + 0.8, y + 3.2, 7.8 + f * 4.6, 10.7 + f * 4.6)
        al.boxz('d_shop', ax0 - 0.12, ax0 + 0.05, y - 0.2, y + 3.4, 0.6, 4.4)
    shopfronts(al, ax0 + 1, ax1 - 1, ay0, 0.16, 5.4, 15, r, ('d_bred', 'd_bred', 'd_aw2'))
    al.boxz('d_bcream2', 66, 88, 30, 48, H, H + 5)
    for x in (30, 48, 100):
        al.cyl('d_wood', (x, 40, H + 3), (x, 40, H + 8), 2.6, 2.6, 12)
        al.cyl('d_roofl', (x, 40, H + 8), (x, 40, H + 9.6), 2.9, 0.2, 12)
        for sx in (-1.5, 1.5):
            for sy in (-1.5, 1.5):
                al.cyl('d_iron', (x + sx, 40 + sy, H), (x + sx, 40 + sy, H + 3), 0.16, None, 5)
    al.done()
    for nm, big, small, face in (('a1_sign', "ALEXANDER'S", None, 'd_bred'), ('a2_sign', 'CALDOR', None, 'd_bblue'), ('a3_sign', 'P.C. RICHARD', 'MARSHALLS', 'd_bdark')):
        sg = B(nm)
        if nm == 'a1_sign':
            lit_sign(sg, big, 60, ay0 - 0.6, 15.6, 6.4, 62, 6.4, 'd_bcream', 'd_bred')
            with placed(sg, ax0 - 0.2, ay0 - 1.2, 0, -45):   # the corner sign that everyone met under
                sg.boxz(face, -1.6, 1.6, -0.35, 0.35, 6.4, 24.5)
                for i, ch in enumerate("ALEXANDER'S"):
                    letters(sg, 'd_bulb', ch, 0, -0.45, 22.6 - i * 1.58, 1.9, 0, 0.2)
        elif nm == 'a2_sign':
            lit_sign(sg, big, 60, ay0 - 0.6, 15.6, 6.0, 40, 6.2, 'd_bwhite', 'd_bblue')
        else:
            lit_sign(sg, big, 34, ay0 - 0.7, 6.8, 3.2, 34, 3.6, face, 'd_bwhite')
            lit_sign(sg, small, 90, ay0 - 0.7, 6.8, 3.2, 30, 3.6, 'd_bblue', 'd_bwhite')
        sg.done()

    sh = B('shops')                                         # a row of small shops between Fordham Road and the theater
    for i, (a, c, h, m, t) in enumerate(((-40, -27, 13, 'd_bbrick', 'SHOES'), (-53, -40, 10, 'd_bterra', 'ICE CREAM'), (-66, -53, 14, 'd_bbrick2', 'HATS'))):
        sh.boxz(m, a, c, 14, 44, 0, h)
        sh.boxz('d_trim', a - 0.1, c + 0.1, 13.6, 44, h - 0.9, h)
        shopfronts(sh, a + 0.5, c - 0.5, 14, 0.16, 4.4, 2, r)
        lit_sign(sh, t, (a + c) / 2, 13.5, 4.7, 1.5, 11, 1.9, ('d_sign1', 'd_sign2', 'd_sign3')[i])
        for f in range(int((h - 6) // 3.4)):
            for k in range(4):
                sh.boxz('d_win', a + 1.4 + k * 3.0, a + 2.9 + k * 3.0, 13.88, 14.05, 7.6 + f * 3.4, 9.6 + f * 3.4)
    sh.boxz('d_bbrick', -66, -27, 44, 63, 0, 17)
    facade_windows(sh, [(-66, 44), (-27, 44), (-27, 63), (-66, 63)], 0.5, 16.5, 3.3, 3.0, 'd_win', 0.08, 0.42, 0.52)
    sh.done()

    pa = B('paradise')                                      # Loew's Paradise, 1929: a terracotta front with a clock, a marquee, and the big hall behind
    px0, px1 = -122.0, -68.0
    pa.boxz('d_bterra', px0, px1, 14, 30, 0, 13)
    pa.boxz('d_bcream2', px0 - 0.3, px1 + 0.3, 13.6, 30, 12.2, 13.4)
    pa.boxz('d_bbrick2', px0 + 1, px1 - 1, 30, 64, 0, 27)
    pa.boxz('d_bdark', px0 + 2, px1 - 2, 31, 63, 27, 27.4)
    for i in range(13):
        pa.boxz('d_bcream2', px0 + 3 + i * 4, px0 + 3.7 + i * 4, 29.8, 30.1, 14, 26)
    cx = -95.0
    pa.boxz('d_bterra', cx - 12, cx + 12, 12.6, 20, 0, 18)
    pa.prism('d_bterra', [(cx - 12, 18), (cx - 9, 21), (cx - 5, 21.6), (cx, 25), (cx + 5, 21.6), (cx + 9, 21), (cx + 12, 18)], 12.6, 19, axes='xzy')
    for s in (-1, 1):
        column(pa, 'd_bcream', cx + s * 9.5, 12.2, 5.4, 17.4, 0.7, 10)
        column(pa, 'd_bcream', cx + s * 5.4, 12.2, 5.4, 17.4, 0.7, 10)
        pa.cyl('d_bcream', (cx + s * 11, 14, 18), (cx + s * 11, 14, 20.6), 0.7, 0.2, 8)
    pa.prism('d_bdark', [(cx + 2.6 * math.cos(q * math.pi / 8), 17.2 + 2.6 * math.sin(q * math.pi / 8)) for q in range(16)], 12.3, 12.7, axes='xzy')   # the clock in its niche, and St. George's horse above it
    pa.prism('d_lamp', [(cx + 1.7 * math.cos(q * math.pi / 8), 17.2 + 1.7 * math.sin(q * math.pi / 8)) for q in range(16)], 12.1, 12.4, axes='xzy')
    pa.bar('d_bdark', (cx, 12.05, 17.2), (cx, 12.05, 18.5), 0.16)
    pa.bar('d_bdark', (cx, 12.05, 17.2), (cx + 0.9, 12.05, 16.8), 0.16)
    pa.box('d_bcop', cx, 12.4, 20.9, 1.9, 0.6, 0.9)
    pa.box('d_bcop', cx + 1.1, 12.4, 21.7, 0.5, 0.5, 1.1)
    pa.boxz('d_bgold', cx - 13, cx + 13, 8.4, 13.4, 4.6, 6.4)                # the marquee
    pa.boxz('d_bwhite', cx - 12.6, cx + 12.6, 8.2, 13.4, 4.9, 6.1)
    letters(pa, 'd_bdark', "LOEW'S PARADISE", cx, 8.1, 5.0, 1.45, 0, 0.12)
    for i in range(27):
        pa.box('d_bulb', cx - 13 + i, 8.3, 6.55, 0.28, 0.28, 0.28)
        pa.box('d_bulb', cx - 13 + i, 8.3, 4.5, 0.28, 0.28, 0.28)
    pa.boxz('d_bred', cx - 8, cx + 8, 12.4, 12.7, 0.16, 4.0)
    for i in range(6):
        pa.boxz('d_shop', cx - 7.4 + i * 2.5, cx - 5.5 + i * 2.5, 12.25, 12.45, 0.4, 3.6)
    shopfronts(pa, px0 + 1, cx - 13, 14, 0.16, 4.6, 3, r)
    shopfronts(pa, cx + 13, px1 - 1, 14, 0.16, 4.6, 3, r)
    for i in range(4):
        for s0 in (px0 + 1.5, cx + 13.5):
            pa.boxz('d_win', s0 + i * 3.2, s0 + 1.7 + i * 3.2, 13.85, 14.05, 7.2, 10.6)
    pa.done()


@model('lm_yankee')
def m_lm_yankee():
    """Yankee Stadium as it opened in 1923: three decks round home plate with the copper frieze, open bleachers in the outfield.
    Home plate at (-66, -66); the foul lines run along +X and +Y."""
    H = -66.0
    f = B('field')
    n = 40
    fence = lambda q: 88 + 61 * math.sin(2 * q) ** 1.15 if 0 < q < math.pi / 2 else 88.0
    pts = [(H + fence(math.pi / 2 * i / n) * math.cos(math.pi / 2 * i / n), H + fence(math.pi / 2 * i / n) * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
    out = [(H - 14, H - 14), (H + 90, H - 14)] + pts + [(H - 14, H + 90)]
    for i in range(n):                                       # the grass, in wedges from home plate out to the fence
        f.prism('d_bgrn', [(H, H), pts[i], pts[i + 1]], 0.0, 0.6)
    f.boxz('d_bgrn', H - 14, H + 90, H - 14, H, 0.0, 0.6)
    f.boxz('d_bgrn', H - 14, H, H, H + 90, 0.0, 0.6)
    rim = [(H + (fence(math.pi / 2 * i / n) + 27) * math.cos(math.pi / 2 * i / n), H + (fence(math.pi / 2 * i / n) + 27) * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
    for i in range(n):
        f.prism('d_bconc2', [(H, H), rim[i], rim[i + 1]], -9.0, 0.3)
    f.boxz('d_bconc2', H - 54, H + 112, H - 54, H, -9.0, 0.3)
    f.boxz('d_bconc2', H - 54, H, H, H + 112, -9.0, 0.3)
    R = 27.4 * 1.15
    dia = [(H + 29 * math.cos(q * math.pi / 24) * 1.02, H + 29 * math.sin(q * math.pi / 24) * 1.02) for q in range(13)]
    f.prism('d_binf', [(H - 2, H - 2)] + [(H + 41 * math.cos(q * math.pi / 24), H + 41 * math.sin(q * math.pi / 24)) for q in range(13)], 0.6, 0.68)
    f.box('d_bgrn', H + 14.5, H + 14.5, 0.7, 24, 24, 0.1)
    f.cyl('d_binf', (H + 13, H + 13, 0.72), (H + 13, H + 13, 1.0), 2.8, 2.4, 14)
    f.cyl('d_binf', (H, H, 0.6), (H, H, 0.74), 4.2, None, 16)
    for x, y in ((0, 0), (27.4, 0), (27.4, 27.4), (0, 27.4)):
        f.box('d_bwhite', H + x, H + y, 0.82, 1.1, 1.1, 0.2)
    f.boxz('d_bwhite', H, H + 88, H - 0.12, H + 0.12, 0.68, 0.76)
    f.boxz('d_bwhite', H - 0.12, H + 0.12, H, H + 88, 0.68, 0.76)
    f.done()

    # the grandstand follows a rounded L round home plate: s runs along it, t outward from the field
    LEG, CR = 96.0, 20.0
    def at(s, t):
        a, r0 = LEG, CR
        arc = math.pi / 2 * r0
        cx = H + 6
        if s < a:                                            # along the right-field line, from the far end in
            return (cx + (a - s), H - 14 - t)
        if s < a + arc:
            q = (s - a) / r0
            return (cx - (r0 * 0 + t + 0.0) * math.sin(q) - 20 * math.sin(q), H + 6 - (20 + t) * math.cos(q))
        return (H - 14 - t, H + 6 + (s - a - arc))
    ARC = math.pi / 2 * CR
    LT = 2 * LEG + ARC
    g = B('stand')
    def strip(m, s0, s1, prof, n, cap=True):                 # sweep an outline (t, z) along the stand
        V = []
        for i in range(n + 1):
            s = s0 + (s1 - s0) * i / n
            V.append([(*at(s, t), z) for t, z in prof])
        k = len(prof)
        for i in range(n):
            for j in range(k):
                quad(g, m, [V[i][j], V[i][(j + 1) % k], V[i + 1][(j + 1) % k], V[i + 1][j]])
        if cap:
            for e, rev in ((V[0], False), (V[-1], True)):
                vs = [g.bm.verts.new(p) for p in (e if not rev else e[::-1])]
                g.bm.faces.new(vs).material_index = g._mi(m)
    N = 54
    strip('d_bconc', 0, LT, [(0, 0.6), (24, 9.6), (24, 8.6), (3, 0.6)], N)                    # lower deck
    strip('d_bseat', 0.4, LT - 0.4, [(0.6, 1.1), (23.4, 9.9), (23.4, 9.7), (0.6, 0.8)], N)
    a, c = 4.0, LT - 4.0
    strip('d_bconc', a, c, [(15, 12.4), (31, 17.4), (31, 16.2), (15, 11.4)], N)               # mezzanine
    strip('d_bseat2', a + 0.3, c - 0.3, [(15.4, 12.9), (30.6, 17.7), (30.6, 17.5), (15.4, 12.6)], N)
    a, c = 22.0, LT - 22.0
    strip('d_bconc', a, c, [(17, 20.4), (37, 30.4), (37, 29.2), (17, 19.4)], N)               # upper deck
    strip('d_bseat', a + 0.3, c - 0.3, [(17.4, 20.9), (36.6, 30.7), (36.6, 30.5), (17.4, 20.6)], N)
    strip('d_bconc2', a, c, [(18, 35.0), (39.4, 37.0), (39.4, 36.3), (18, 34.4)], N)          # the roof
    strip('d_bcream', 0, LT, [(38.2, 0), (39.4, 0), (39.4, 17.4), (38.2, 17.4)], N)           # the outer wall
    strip('d_bcream', a, c, [(38.2, 17.4), (39.4, 17.4), (39.4, 36.3), (38.2, 36.3)], N)
    strip('d_bcop', a, c, [(17.6, 35.0), (18.1, 35.0), (18.1, 33.2), (17.6, 33.2)], N)        # the copper frieze
    k = 86
    for i in range(k):
        s = a + (c - a) * (i + 0.5) / k
        x, y = at(s, 17.8)
        x2, y2 = at(s, 18.4)
        ang = math.atan2(y2 - y, x2 - x) + math.pi / 2
        g.box('d_bcop', x, y, 32.4, 1.7, 0.45, 1.7, ang)
        g.box('d_bcop', x, y, 31.2, 0.9, 0.4, 1.0, ang)
        g.box('d_bcop', x, y, 35.9, 0.35, 0.35, 2.0, ang)
    for i in range(44):                                      # columns, and tall arched windows in the outer wall
        s = 3 + (LT - 6) * i / 43
        x, y = at(s, 16)
        g.cyl('d_iron', (x, y, 5), (x, y, 34.4 if a < s < c else 12.4), 0.35, None, 5)
        x, y = at(s, 39.5)
        x2, y2 = at(s, 41)
        ang = math.atan2(y2 - y, x2 - x) + math.pi / 2
        g.box('d_win', x, y, 8.8, 3.0, 0.3, 12.0, ang)
        if a < s < c:
            g.box('d_win', x, y, 25, 3.0, 0.3, 9.0, ang)
    g.done()
    bl = B('bleachers')
    n = 30
    for j in range(9):                                       # open wooden bleachers in the outfield
        for i in range(n):
            q0, q1 = 0.10 + 1.37 * i / n, 0.10 + 1.37 * (i + 1) / n
            r0, r1 = fence(q0) + 3 + j * 2.4, fence(q1) + 3 + j * 2.4
            P = lambda q, rr: (H + rr * math.cos(q), H + rr * math.sin(q))
            z = 2.2 + j * 0.95
            a0, a1, b1, b0 = P(q0, r0), P(q1, r1), P(q1, r1 + 2.4), P(q0, r0 + 2.4)
            quad(bl, 'd_bwood' if j % 2 else 'd_bterra', [(*a0, z), (*b0, z), (*b1, z), (*a1, z)][::-1])
            quad(bl, 'd_bwood2', [(*a0, z - 0.95 if j else 0.6), (*a1, z - 0.95 if j else 0.6), (*a1, z), (*a0, z)][::-1])
            if j == 8:
                quad(bl, 'd_bcream2', [(*b0, 0), (*b1, 0), (*b1, z + 1.0), (*b0, z + 1.0)])
                quad(bl, 'd_bcream2', [(*b0, z + 1.0), (*b1, z + 1.0), (*b1, 0), (*b0, 0)])
    q = 0.80
    cxs, cys = H + 181 * math.cos(q), H + 181 * math.sin(q)
    bl.box('d_bdark', cxs, cys, 13, 24, 1.4, 12, q + math.pi / 2)
    for i in range(3):
        bl.box('d_bwhite', cxs - 0.9 * math.cos(q), cys - 0.9 * math.sin(q), 10 + i * 3.0, 21, 0.3, 0.8, q + math.pi / 2)
    for i in range(16):
        th = 0.12 + 1.33 * i / 15
        rr = fence(th) + 26
        x, y = H + rr * math.cos(th), H + rr * math.sin(th)
        bl.cyl('d_iron', (x, y, 10), (x, y, 17), 0.14, None, 5)
        bl.box('d_bred' if i % 2 else 'd_bblue', x + 1.1, y, 16.2, 2.0, 0.1, 1.2)
    bl.done()


def clap_house(b, x0, x1, yf, depth, floors, wall, roof, r, porch=True, sgn=1):   # a clapboard house with a porch; its front at y = yf faces -Y when sgn = 1
    y0, y1 = (yf, yf + depth) if sgn > 0 else (yf - depth, yf)
    h = 3.0 * floors + 0.6
    b.boxz(wall, x0, x1, y0, y1, 0, h)
    b.boxz('d_bconc2', x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, 0, 0.5)
    m = (x0 + x1) / 2
    b.prism(wall, [(x0, h), (m, h + (x1 - x0) * 0.42), (x1, h)], y0, y1, axes='xzy')
    for s in (-1, 1):
        e = m + s * ((x1 - x0) / 2 + 0.5)
        b.prism(roof, [(e, h - 0.3), (m, h + (x1 - x0) * 0.42 + 0.35), (m, h + (x1 - x0) * 0.42), (e, h - 0.6)][::s], y0 - 0.5, y1 + 0.5, axes='xzy')
    f = y0 - 0.06 if sgn > 0 else y1 + 0.06
    for fl in range(floors):
        for k in range(2 if x1 - x0 < 8 else 3):
            w = (x1 - x0) / (2 if x1 - x0 < 8 else 3)
            cx = x0 + (k + 0.5) * w
            b.boxz('d_win', cx - 0.5, cx + 0.5, min(f, f + 0.1 * sgn), max(f, f + 0.1 * sgn), 1.3 + fl * 3.0, 2.9 + fl * 3.0)
            b.boxz('d_bwhite', cx - 0.7, cx + 0.7, min(f, f + 0.05 * sgn), max(f, f + 0.05 * sgn), 2.9 + fl * 3.0, 3.1 + fl * 3.0)
    b.boxz('d_win', m - 0.4, m + 0.4, min(f, f + 0.1), max(f, f + 0.1), h + 0.7, h + 1.8)
    if porch:
        p0, p1 = (y0 - 2.2, y0) if sgn > 0 else (y1, y1 + 2.2)
        b.boxz('d_bwood2', x0, x1, p0, p1, 0.3, 0.6)
        b.boxz(roof, x0 - 0.2, x1 + 0.2, p0 - 0.2, p1 + 0.2, 3.0, 3.25)
        for k in range(4):
            x = x0 + 0.3 + k * (x1 - x0 - 0.6) / 3
            b.boxz('d_bwhite', x - 0.1, x + 0.1, p0 if sgn > 0 else p1 - 0.2, p0 + 0.2 if sgn > 0 else p1, 0.6, 3.0)
    b.boxz('d_chim', x1 - 1.6, x1 - 0.8, y0 + depth * 0.5, y0 + depth * 0.5 + 0.8, h, h + (x1 - x0) * 0.42 + 1.4)


@model('flyinglady')
def m_flyinglady():   # City Island's monorail car of 1910: a long pointed cabin that balances on one rail and is steadied from above
    b = B('car')
    L = 13.5
    prof = [(-L / 2, 0.05), (-L / 2 + 1.2, 0.8), (-L / 2 + 2.6, 1.25), (L / 2 - 2.6, 1.25), (L / 2 - 1.2, 0.8), (L / 2, 0.05)]
    for i in range(len(prof) - 1):
        (a, w0), (c, w1) = prof[i], prof[i + 1]
        z0, z1 = 0.75, 3.35
        for s in (-1, 1):
            q = [(a, s * w0, z0), (c, s * w1, z0), (c, s * w1, z1), (a, s * w0, z1)]
            quad(b, 'tint', q if s < 0 else q[::-1])
        quad(b, 'd_bcream', [(a, -w0, z1), (c, -w1, z1), (c, w1, z1), (a, w0, z1)])
        quad(b, 'd_bdark', [(a, w0, z0), (c, w1, z0), (c, -w1, z0), (a, -w0, z0)])
    b.prism('d_bcream', [(-L / 2 + 2.4, 3.35), (-L / 2 + 3.4, 3.9), (L / 2 - 3.4, 3.9), (L / 2 - 2.4, 3.35)], -0.75, 0.75, axes='xzy')
    for i in range(8):
        x = -L / 2 + 3.0 + i * 1.08
        for s in (-1, 1):
            b.boxz('d_win', x, x + 0.8, min(s * 1.24, s * 1.31), max(s * 1.24, s * 1.31), 1.95, 2.95)
    for s in (-1, 1):
        b.boxz('d_bgold', -L / 2 + 2.6, L / 2 - 2.6, min(s * 1.25, s * 1.3), max(s * 1.25, s * 1.3), 1.5, 1.68)
    for x in (-4.2, -2.6, 2.6, 4.2):
        b.cyl('d_iron', (x, -0.14, 0.5), (x, 0.14, 0.5), 0.5, None, 12)
    for x in (-4.0, 4.0):
        b.boxz('d_iron', x - 0.12, x + 0.12, -0.5, 0.5, 3.9, 4.9)
        for s in (-1, 1):
            b.cyl('d_iron', (x, s * 0.5, 4.8), (x, s * 0.5, 5.1), 0.24, None, 8)
    b.box('d_lamp', L / 2 - 0.4, 0, 2.1, 0.3, 0.3, 0.3)
    b.done()


ISL_Y = 9.0


@model('dio_cityisland')
def m_dio_cityisland():
    """City Island about 1910: the mainland and its monorail on the left, the steel bridge of 1901, and the island with its boatyard. X runs toward the island."""
    import random
    r = random.Random(1910)
    X0, X1, Y0, Y1, WL, BOT = -136.0, 132.0, -48.0, 58.0, -2.4, -9.5
    base = B('base')
    base.boxz('d_bmud', X0, X1, Y0, Y1, BOT, -7.6)
    base.boxz('d_water2', X0, X1, Y0, Y1, -7.6, WL - 0.25)
    base.boxz('d_water', X0, X1, Y0, Y1, WL - 0.25, WL)
    ml = [(X0, Y0), (-92, Y0), (-86, -36), (-74, -22), (-66, -6), (-60, 4), (-60, 15), (-68, 28), (-72, 44), (-70, Y1), (X0, Y1)]
    isl = [(20, 3), (24, -4), (29, -9), (31, -30), (86, -30), (90, -27), (120, -26), (X1, -22), (X1, Y1), (34, Y1), (28, 46), (30, 34), (22, 24), (20, 15)]
    for poly, m in ((ml, 'd_bmarsh'), (isl, 'd_lot2')):
        base.prism(m, poly, -7.7, 0.0)
        big = [(x + (1.8 if x > -50 and x < 40 else 0) * (-1 if x > 0 else 1), y) for x, y in poly]
    base.prism('d_sand', [(-96, Y0), (-90, Y0), (-84, -36), (-72, -22), (-64, -6), (-58, 4), (-58, 15), (-66, 28), (-70, 44), (-68, Y1), (-74, Y1), (-76, 44), (-72, 28), (-64, 15), (-64, 4), (-70, -6), (-78, -20), (-90, -34)], -3.2, 0.06)
    base.prism('d_grass2' if 'd_grass2' in PALETTE else 'd_lawn', [(X0, 18), (-74, 18), (-78, 44), (-76, Y1), (X0, Y1)], 0.0, 0.1)
    base.boxz('d_pile', 30.6, 86.4, -30.5, -29.9, -7, 0.35)
    for i in range(24):
        base.cyl('d_pile', (31 + i * 2.4, -30.6, -7), (31 + i * 2.4, -30.6, 1.0), 0.26, None, 6)
    for a, c in ((X0, -58), (20, X1)):                       # the road, and on the island the horsecar rails
        base.boxz('d_dirt' if a < 0 else 'd_cobble', a, c, ISL_Y - 5, ISL_Y + 5, 0, 0.1)
    base.boxz('d_walk', 22, X1, ISL_Y - 7, ISL_Y - 5, 0, 0.18)
    base.boxz('d_walk', 22, X1, ISL_Y + 5, ISL_Y + 7, 0, 0.18)
    for d in (-0.72, 0.72):
        base.boxz('d_rail', -60, X1, ISL_Y + d - 0.07, ISL_Y + d + 0.07, 0.1, 0.17)
    base.done()

    br = B('bridge')                                        # the steel bridge of 1901, with a span in the middle that turned to let ships through
    Z = 0.0
    br.boxz('d_deck' if 'd_deck' in PALETTE else 'd_plank', -61, 22, ISL_Y - 5.5, ISL_Y + 5.5, -0.9, 0.06)
    for d in (-0.72, 0.72):
        br.boxz('d_rail', -61, 22, ISL_Y + d - 0.07, ISL_Y + d + 0.07, 0.06, 0.15)
    for x in (-46, -33, -6, 7):
        br.boxz('d_granite', x - 1.6, x + 1.6, ISL_Y - 6.4, ISL_Y + 6.4, -8, -0.9)
    br.cyl('d_granite', (-19.5, ISL_Y, -8), (-19.5, ISL_Y, -0.9), 6.6, None, 20)
    for s in (-5.3, 5.3):
        y = ISL_Y + s
        for a, c in ((-60, -46), (-46, -33), (-6, 7), (7, 21)):
            nn = 3
            br.bar('d_truss', (a + 1.5, y, 2.6), (c - 1.5, y, 2.6), 0.32)
            br.bar('d_truss', (a, y, 0.1), (a + 1.5, y, 2.6), 0.3)
            br.bar('d_truss', (c, y, 0.1), (c - 1.5, y, 2.6), 0.3)
            for i in range(1, nn + 1):
                x = a + (c - a) * i / (nn + 1)
                br.bar('d_truss', (x, y, 0), (x, y, 2.6), 0.2)
                br.bar('d_truss', (x, y, 2.6), (x + (c - a) / (nn + 1), y, 0.1), 0.14)
        mid = -19.5
        for q in (-1, 1):
            br.bar('d_truss', (mid + q * 13.5, y, 0.1), (mid + q * 10.5, y, 3.4), 0.36)
            br.bar('d_truss', (mid + q * 10.5, y, 3.4), (mid, y, 7.4), 0.36)
            for i in range(1, 4):
                x = mid + q * i * 3.4
                zt = 7.4 - i * 1.33
                br.bar('d_truss', (x, y, 0), (x, y, zt), 0.2)
                br.bar('d_truss', (x, y, 0.1), (mid + q * (i - 1) * 3.4, y, zt + 1.3), 0.15)
        br.bar('d_truss', (mid, y, 0), (mid, y, 7.4), 0.34)
    br.bar('d_truss', (-19.5, ISL_Y - 5.3, 7.3), (-19.5, ISL_Y + 5.3, 7.3), 0.3)
    br.boxz('d_bcream', -22, -19.5, ISL_Y - 9.4, ISL_Y - 6.6, -0.9, 2.2)
    hip_roof(br, 'd_bshing', -22, -19.5, ISL_Y - 9.4, ISL_Y - 6.6, 2.3, 1.2, 0.3)
    br.done()

    mo = B('m1_monorail')                                   # one rail on the ground, two above to steady the car
    for i in range(-1, 24):
        x = -134 + i * 3.1
        if x < X0 or x > -66:
            continue
        for s in (-1, 1):
            mo.bar('d_bwood', (x, 22 + s * 2.5, 0), (x, 22 + s * 1.3, 5.6), 0.24)
        mo.bar('d_bwood', (x, 20.4, 5.6), (x, 23.6, 5.6), 0.24)
        mo.boxz('d_bwood2', x - 0.3, x + 0.3, 21.0, 23.0, 0, 0.16)
    mo.boxz('d_rail', X0, -66, 21.9, 22.1, 0.16, 0.36)
    for s in (-0.75, 0.75):
        mo.boxz('d_iron', X0, -66, 22 + s - 0.08, 22 + s + 0.08, 5.0, 5.3)
    mo.boxz('d_bwood', -84, -68, 24.6, 27.6, 0, 0.9)          # the platform at Marshall's Corner
    for x in (-83, -76, -69):
        mo.boxz('d_bwood2', x - 0.12, x + 0.12, 27.0, 27.3, 0.9, 3.9)
        mo.boxz('d_bwood2', x - 0.12, x + 0.12, 25.0, 25.3, 0.9, 3.6)
    quad(mo, 'd_bshing', [(-85, 24.0, 3.5), (-67, 24.0, 3.5), (-67, 28.4, 4.3), (-85, 28.4, 4.3)])
    quad(mo, 'd_bshing', [(-85, 28.4, 4.2), (-67, 28.4, 4.2), (-67, 24.0, 3.4), (-85, 24.0, 3.4)])
    lit_sign(mo, 'CITY ISLAND', -76, 24.1, 2.55, 0.8, 7.4, 1.0, 'd_bcream', 'd_bdark')
    mo.done()

    is_ = B('island')
    walls = ('d_bclap', 'd_bclap2', 'd_bclap3', 'd_bclap4')
    x = 28.0
    k = 0
    while x < X1 - 12:                                       # houses and shops along City Island Avenue
        w = r.uniform(7.5, 10.5)
        if 62 < x < 76:
            is_.boxz('d_bwhite', 64, 74, 24, 46, 0, 8)         # the church
            is_.prism('d_bwhite', [(64, 8), (69, 13), (74, 8)], 24, 46, axes='xzy')
            for s in (-1, 1):
                is_.prism('d_bshing', [(69 + s * 5.6, 7.6), (69, 13.4), (69, 13.0), (69 + s * 5.6, 7.2)][::s], 23.6, 46.4, axes='xzy')
            is_.boxz('d_bwhite', 67, 71, 21, 25, 0, 14)
            is_.cyl('d_bshing', (69, 23, 14), (69, 23, 23), 2.7, 0.05, 4)
            is_.prism('d_win', [(68.3, 6), (68.3, 9), (69, 10), (69.7, 9), (69.7, 6)], 20.9, 21.1, axes='xzy')
            is_.boxz('d_oak' if 'd_oak' in PALETTE else 'd_bwood2', 68.2, 69.8, 20.9, 21.1, 0, 3)
            x = 77.5
            continue
        clap_house(is_, x, x + w, ISL_Y + 11.5, r.uniform(9, 12), 2, walls[k % 4], 'd_bshing', r)
        if k % 2:
            clap_house(is_, x + 1, x + w, ISL_Y + 32, 9, 2, walls[(k + 1) % 4], 'd_bshing', r, False)
        x += w + r.uniform(2.6, 4.2)
        k += 1
    for i in range(26):
        tx, ty = r.uniform(30, X1 - 4), r.uniform(33, Y1 - 3)
        if 60 < tx < 78 and ty < 50:
            continue
        tree(is_, tx, ty, 0, r.uniform(6, 9), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(2, 3))
    for i in range(34):
        tx, ty = r.uniform(X0 + 4, -80), r.uniform(-44, Y1 - 3)
        if ISL_Y - 8 < ty < 31 or ty < -14 and tx > -98:
            continue
        tree(is_, tx, ty, 0, r.uniform(6, 10), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(2.2, 3.4))
    for i in range(60):                                      # salt marsh grass
        tx = r.uniform(X0 + 2, -92)
        ty = r.uniform(Y0 + 1, -16)
        is_.cyl('d_bmarsh', (tx, ty, 0), (tx, ty, 1.3), 0.7, 0.05, 5)
    # the boatyard: a big shed, a yacht being planked on the slip, timber, and a pier
    is_.boxz('d_bclap4', 33, 57, -12, 1, 0, 9)
    is_.prism('d_bclap4', [(33, 9), (45, 15), (57, 9)], -12, 1, axes='xzy')
    for s in (-1, 1):
        is_.prism('d_bshing', [(45 + s * 12.8, 8.6), (45, 15.5), (45, 15.1), (45 + s * 12.8, 8.2)][::s], -12.6, 1.6, axes='xzy')
    is_.boxz('d_bdark', 37, 53, -12.15, -11.9, 0, 8.2)
    lit_sign(is_, 'YACHTS', 45, -12.4, 9.2, 2.6, 13, 2.9, 'd_bwhite', 'd_bblue')
    for i in range(5):
        is_.boxz('d_bwood', 78, 85, -20 + i * 1.7, -18.7 + i * 1.7, 0, 1.4 - (i % 2) * 0.4)
    is_.done()
    ya = B('yacht')
    with placed(ya, 45, -20.5, 0.9, 90):
        L, W, D = 25.0, 5.2, 3.6
        n = 16
        S = []
        for i in range(n + 1):
            u = -1 + 2 * i / n
            w = W / 2 * max(0.02, (1 - abs(u) ** 2.4))
            S.append([(u * L / 2, -w, D), (u * L / 2 * 0.86, -w * 0.72, D * 0.55), (u * L / 2 * 0.6, 0, 0.35), (u * L / 2 * 0.86, w * 0.72, D * 0.55), (u * L / 2, w, D)])
        for i in range(n):
            for j in range(4):
                m = 'd_bship' if (i < 11 or j in (0, 3)) else 'd_bwood'
                quad(ya, m, [S[i][j], S[i + 1][j], S[i + 1][j + 1], S[i][j + 1]])
                quad(ya, m, [S[i][j + 1], S[i + 1][j + 1], S[i + 1][j], S[i][j]])
            quad(ya, 'd_bwood', [S[i][0], S[i][4], S[i + 1][4], S[i + 1][0]][::-1])
        ya.prism('d_bdark', [(-4, 0.5), (4.5, 0.5), (3.2, -1.2), (-2.6, -1.2)], -0.25, 0.25, axes='xzy')
        for q in (-7, -3, 1, 5, 8):
            for s in (-1, 1):
                ya.bar('d_bwood2', (q, s * 3.6, -0.9), (q, s * 1.6, 2.2), 0.25)
        ya.boxz('d_bwood2', -13, 13, -1.4, 1.4, -1.6, -1.2)
    for yy in (-31, -34, -37, -40):
        ya.boxz('d_bwood2', 42.6, 47.4, yy - 0.3, yy + 0.3, -2.6, -1.6)
    for s in (-1.6, 1.6):
        quad(ya, 'd_bwood2', [(45 + s - 0.3, -42, -3.4), (45 + s + 0.3, -42, -3.4), (45 + s + 0.3, -29, 0.2), (45 + s - 0.3, -29, 0.2)])
    ya.done()
    do = B('dock')
    do.boxz('d_plank', 66, 69, -45, -29.8, -0.3, 0.05)
    for i in range(6):
        for s in (66.2, 68.8):
            do.cyl('d_pile', (s, -44 + i * 2.8, -7), (s, -44 + i * 2.8, 0.9), 0.24, None, 6)
    def moored(cx, cy, L, mast, sail, hull):                # a boat lying at the pier, bow toward the open water
        n = 10
        S = []
        for i in range(n + 1):
            u = -1 + 2 * i / n
            w = L * 0.13 * max(0.03, 1 - abs(u) ** 2.2)
            S.append([(cx - w, cy + u * L / 2, WL + 1.3), (cx - w * 0.5, cy + u * L / 2 * 0.86, WL - 0.1), (cx + w * 0.5, cy + u * L / 2 * 0.86, WL - 0.1), (cx + w, cy + u * L / 2, WL + 1.3)])
        for i in range(n):
            for j in range(3):
                quad(do, hull, [S[i][j], S[i + 1][j], S[i + 1][j + 1], S[i][j + 1]])
                quad(do, hull, [S[i][j + 1], S[i + 1][j + 1], S[i + 1][j], S[i][j]])
            quad(do, 'd_bwood', [S[i][0], S[i][3], S[i + 1][3], S[i + 1][0]])
        do.cyl('d_bwood', (cx, cy - L * 0.08, WL + 1), (cx, cy - L * 0.08, WL + mast), 0.18, 0.08, 6)
        if sail:
            my = cy - L * 0.08
            for a, c, t in (((my + 0.2, WL + 2.4), (my + L * 0.52, WL + 2.8), (my + 0.2, WL + mast - 1)), ((my - 0.3, WL + mast - 3), (my - 0.3, WL + 2.6), (my - L * 0.40, WL + 1.8))):
                q = [(cx + 0.05, a[0], a[1]), (cx + 0.6, c[0], c[1]), (cx + 0.05, t[0], t[1])]
                quad(do, 'd_sail', q); quad(do, 'd_sail', q[::-1])
    moored(74.5, -37, 17, 25, True, 'd_bship')
    moored(61, -38.5, 10, 11, False, 'd_bgrn')
    moored(82, -38, 11, 13, True, 'd_bblue')
    do.done()
    lo = B('c2_lobster')                                     # the seafood places that line the shore from the 1930s on
    lo.boxz('d_bclap', 94, 122, -24, -10, 0, 5)
    hip_roof(lo, 'd_bred', 94, 122, -24, -10, 5.1, 3.2, 0.8)
    lo.boxz('d_shop', 95, 121, -24.15, -23.95, 1.2, 3.9)
    for i in range(10):
        lo.boxz('d_bwhite', 95 + i * 2.8, 95.25 + i * 2.8, -24.25, -24, 0.6, 4.4)
    lit_sign(lo, 'LOBSTERS', 108, -24.6, 7.4, 2.6, 18, 3.0, 'd_bblue', 'd_bulb')
    lo.boxz('d_plank', 90, 128, -34, -26, -0.3, 0.05)
    for i in range(12):
        lo.cyl('d_pile', (91 + i * 3.3, -33.6, -7), (91 + i * 3.3, -33.6, 0.9), 0.24, None, 6)
    for i in range(6):
        tx = 94 + i * 6
        lo.cyl('d_bwood', (tx, -30, 0), (tx, -30, 0.9), 0.8, None, 8)
        lo.cyl('d_iron', (tx, -30, 0.9), (tx, -30, 3), 0.06, None, 4)
        lo.cyl(('d_bred', 'd_bwhite', 'd_bblue')[i % 3], (tx, -30, 2.7), (tx, -30, 3.5), 1.7, 0.05, 8)
    lo.done()
    e1 = B('c1_oyster')                                      # before that: an oyster shack and its heap of shells
    e1.boxz('d_bwood2', 98, 108, -22, -14, 0, 3.4)
    e1.prism('d_bshing', [(97.4, 3.2), (103, 6), (108.6, 3.2)], -22.4, -13.6, axes='xzy')
    e1.cyl('d_bshell', (115, -18, 0), (115, -18, 3.4), 5.4, 0.4, 10)
    lit_sign(e1, 'OYSTERS', 103, -22.6, 2.3, 1.0, 7, 1.2, 'd_bwhite', 'd_bdark')
    e1.done()


# ---- animals, each standing at the origin, facing +X ----
def legs(b, m, xs, ys, h, t):
    for x in xs:
        for y in ys:
            b.boxz(m, x - t / 2, x + t / 2, y - t / 2, y + t / 2, 0, h)


@model('elephant')
def m_elephant():
    b = B('elephant'); m = 'd_beleph'
    legs(b, m, (-1.25, 1.15), (-0.62, 0.62), 1.95, 0.62)
    b.ico(m, (0, 0, 2.15), 1.35, 2, 1.45, 0.88, 0.95)
    b.ico(m, (2.05, 0, 2.6), 0.86, 1, 1, 0.9, 1.05)
    for s in (-1, 1):
        b.box(m, 1.75, s * 0.95, 2.55, 0.22, 0.85, 1.35, s * 0.5)
        b.cyl('d_bwhite', (2.6, s * 0.34, 2.05), (3.3, s * 0.4, 1.75), 0.1, 0.02, 5)
        b.box('d_bdark', 2.72, s * 0.5, 2.85, 0.1, 0.12, 0.12)
    p = [(2.75, 0, 2.35), (3.15, 0, 1.75), (3.2, 0, 1.0), (3.4, 0, 0.4), (3.75, 0, 0.32)]
    for i in range(4):
        b.cyl(m, p[i], p[i + 1], 0.3 - i * 0.05, 0.25 - i * 0.05, 7)
    b.cyl(m, (-1.9, 0, 2.3), (-2.2, 0, 1.1), 0.09, 0.05, 5)
    b.done()


@model('giraffe')
def m_giraffe():
    b = B('giraffe'); m = 'd_bgiraf'
    legs(b, m, (-0.85, 0.75), (-0.3, 0.3), 2.6, 0.22)
    b.ico(m, (0, 0, 2.55), 0.78, 1, 1.5, 0.72, 0.85)
    b.cyl(m, (0.8, 0, 2.8), (1.75, 0, 5.0), 0.36, 0.2, 7)
    b.box(m, 2.05, 0, 5.05, 0.85, 0.34, 0.36, 0, 0.25)
    for s in (-1, 1):
        b.cyl('d_bgiraf2', (1.8, s * 0.1, 5.2), (1.75, s * 0.12, 5.5), 0.05, 0.06, 5)
    import random
    r = random.Random(5)
    for i in range(16):
        x = r.uniform(-0.95, 0.95)
        for s in (-1, 1):
            b.box('d_bgiraf2', x, s * 0.53 * math.sqrt(max(0.1, 1 - (x / 1.25) ** 2)), 2.55 + r.uniform(-0.35, 0.35), 0.28, 0.06, 0.26)
    for i in range(6):
        q = 0.12 + i * 0.15
        for s in (-1, 1):
            b.box('d_bgiraf2', 0.8 + q * 0.95, s * (0.34 - q * 0.16), 2.8 + q * 2.2, 0.2, 0.05, 0.24)
    b.done()


@model('bison')
def m_bison():
    b = B('bison'); m = 'd_bbison'
    legs(b, 'd_bbison2', (-1.0, 0.8), (-0.35, 0.35), 1.2, 0.24)
    b.ico(m, (-0.4, 0, 1.25), 0.72, 1, 1.45, 0.75, 0.85)
    b.ico('d_bbison2', (0.65, 0, 1.55), 0.85, 1, 0.95, 0.8, 1.0)
    b.ico('d_bbison2', (1.55, 0, 1.0), 0.45, 1, 1, 0.8, 1.05)
    for s in (-1, 1):
        b.cyl('d_bwhite', (1.45, s * 0.34, 1.3), (1.5, s * 0.55, 1.6), 0.07, 0.01, 5)
    b.cyl(m, (-1.4, 0, 1.5), (-1.6, 0, 0.7), 0.05, 0.05, 4)
    b.done()


@model('zebra')
def m_zebra():
    b = B('zebra')
    legs(b, 'd_bwhite', (-0.7, 0.65), (-0.24, 0.24), 1.2, 0.17)
    b.ico('d_bwhite', (0, 0, 1.28), 0.5, 1, 1.75, 0.72, 0.8)
    b.cyl('d_bwhite', (0.65, 0, 1.4), (1.2, 0, 2.1), 0.26, 0.18, 6)
    b.box('d_bwhite', 1.42, 0, 2.05, 0.6, 0.26, 0.28, 0, 0.35)
    b.box('d_bdark', 1.7, 0, 1.94, 0.16, 0.22, 0.2)
    for i in range(7):
        x = -0.75 + i * 0.24
        for s in (-1, 1):
            b.box('d_bdark', x, s * 0.36 * math.sqrt(max(0.15, 1 - (x / 0.95) ** 2)), 1.28, 0.09, 0.04, 0.62)
    b.box('d_bdark', 0.86, 0, 1.9, 0.6, 0.07, 0.2, 0, -0.9)
    b.done()


@model('sealion')
def m_sealion():
    b = B('sealion'); m = 'd_bseal'
    b.cyl(m, (-1.0, 0, 0.12), (0.2, 0, 0.3), 0.1, 0.36, 8)
    b.cyl(m, (0.2, 0, 0.3), (0.75, 0, 0.7), 0.36, 0.22, 8)
    b.sphere(m, (0.85, 0, 0.85), 0.2, 8, 6)
    b.box(m, 1.05, 0, 0.84, 0.2, 0.14, 0.12)
    for s in (-1, 1):
        b.box(m, 0.25, s * 0.45, 0.1, 0.3, 0.55, 0.06, s * 0.5)
    b.box(m, -1.1, 0, 0.12, 0.3, 0.5, 0.05)
    b.done()


@model('dio_zoo')
def m_dio_zoo():
    """The Bronx Zoo round Astor Court. X runs east, +Y north. The buildings have been moved a little closer together."""
    import random
    r = random.Random(1899)
    X0, X1, Y0, Y1, BOT = -112.0, 112.0, -60.0, 76.0, -7.0
    b = B('base')
    b.boxz('d_schist', X0, X1, Y0, Y1, BOT, -2.4)
    b.boxz('d_soil', X0, X1, Y0, Y1, -2.4, -0.2)
    b.boxz('d_lawn', X0, X1, Y0, Y1, -0.2, 0.0)
    b.boxz('d_bpath', -40, 40, -18, 32, 0, 0.1)                # the court and its paths
    b.boxz('d_bpath', -100, 100, -20, -14, 0, 0.08)
    b.boxz('d_bpath', -6, 6, Y0, -18, 0, 0.09)
    b.boxz('d_bpath', -96, -40, 4, 10, 0, 0.08)
    b.boxz('d_bpath', 40, 96, 4, 10, 0, 0.08)
    for s in (-1, 1):                                         # lawns and flower beds in the court
        b.boxz('d_grass2' if 'd_grass2' in PALETTE else 'd_lawn', s * 22 - 7, s * 22 + 7, -10, 24, 0.1, 0.2)
        for k in range(5):
            b.box(('d_bflow1', 'd_bflow2')[k % 2], s * 22, -6 + k * 6.5, 0.4, 9, 2.0, 0.5)
    b.lathe('d_blime2' if 'd_blime2' in PALETTE else 'd_bcream2', [(18.6, 0), (18.6, 0.9), (17.6, 0.9), (17.6, 0.2)], 40, 0, 5, 1.0, 0.62)   # the sea lion pool
    b.lathe('d_bpool', [(17.6, 0.45), (0.01, 0.45)], 40, 0, 5, 1.0, 0.62)
    for i in range(10):
        b.ico('d_brockw', (r.uniform(-4, 4), 5 + r.uniform(-2, 2), 0.6 + r.uniform(0, 0.8)), r.uniform(1.0, 1.9), 1, 1, 1, 0.8)
    for i in range(44):
        a = i / 44 * 6.2832
        b.cyl('d_iron', (19.4 * math.cos(a), 5 + 12.2 * math.sin(a), 0), (19.4 * math.cos(a), 5 + 12.2 * math.sin(a), 1.2), 0.06, None, 4)
    b.done()

    def pavil(b, w, d, h, wall='d_bcream', roof='d_bcop'):   # a Beaux-Arts animal house, front toward -Y
        b.boxz('d_granite', -w / 2 - 0.4, w / 2 + 0.4, -0.4, d + 0.4, 0, 1.0)
        b.boxz(wall, -w / 2, w / 2, 0, d, 0, h)
        b.boxz('d_bcream2', -w / 2 - 0.5, w / 2 + 0.5, -0.5, d + 0.5, h - 1.0, h)
        hip_roof(b, roof, -w / 2, w / 2, 0, d, h + 0.3, 3.0, 0.4)
        n = int((w - 12) / 2 / 3.4)
        for s in (-1, 1):
            for i in range(n):
                x = s * (7.6 + i * 3.4)
                b.prism('d_win', [(x - 1, 2), (x - 1, 5), (x - 0.6, 5.9), (x, 6.2), (x + 0.6, 5.9), (x + 1, 5), (x + 1, 2)], -0.12, 0.1, axes='xzy')
        for x in (-4.8, -2.6, 2.6, 4.8):                       # a porch with four columns and a pediment full of animals
            column(b, 'd_bcream', x, -2.6, 0.6, h - 1.0, 0.5, 10)
        b.boxz('d_bcream', -6, 6, -3.4, 0, h - 1.0, h + 0.2)
        b.prism('d_bcream', [(-6.4, h + 0.2), (0, h + 3.0), (6.4, h + 0.2)], -3.4, 0, axes='xzy')
        for i in range(5):
            b.ico('d_bterra', (-3 + i * 1.5, -3.5, h + 0.7 + (1 - abs(i - 2) / 2) * 0.9), 0.42, 1)
        b.boxz('d_bdark', -1.5, 1.5, -0.1, 0.1, 0, 4.2)

    h = B('e1_elephants')                                    # each house rises in its own year: see phases in site/boroughs.js
    with placed(h, 0, 40, 0, 0):                              # 1908: the Elephant House and its tiled dome
        pavil(h, 44, 20, 9.4)
        h.boxz('d_bcream', -8.5, 8.5, 3, 18, 9, 13)
        h.lathe('d_bcream2', [(7.6, 13), (7.6, 15), (7.0, 15.4)], 24, 0, 10.5)
        h.lathe('d_bcop', [(7.4 * math.cos(q / 8 * math.pi / 2), 15.3 + 6.6 * math.sin(q / 8 * math.pi / 2)) for q in range(9)], 24, 0, 10.5)
        h.cyl('d_bcream', (0, 10.5, 21.6), (0, 10.5, 24), 0.9, 0.7, 10)
        h.cyl('d_bcop', (0, 10.5, 24), (0, 10.5, 25.6), 1.0, 0.05, 10)
    h.done()
    for nm, x, y, w, d, hh in (('l1_lions', -64, 40, 40, 14, 7.4), ('b1_birds', 64, 40, 34, 14, 7.4), ('p1_primates', -52, 13, 18, 9, 6.0), ('o1_office', 52, 13, 18, 9, 6.0)):
        h = B(nm)
        with placed(h, x, y, 0, 0):
            pavil(h, w, d, hh)
        h.done()

    f = B('fences')
    def pen(x0, x1, y0, y1, step=2.2, hh=1.7, m='d_bpenc'):
        for a, c, fx in ((x0, x1, True), (y0, y1, False)):
            n = int((c - a) / step)
            for i in range(n + 1):
                p = a + (c - a) * i / n
                for e in ((y0, y1) if fx else (x0, x1)):
                    q = (p, e) if fx else (e, p)
                    f.boxz(m, q[0] - 0.06, q[0] + 0.06, q[1] - 0.06, q[1] + 0.06, 0, hh)
        for z in (hh * 0.55, hh):
            for y in (y0, y1):
                f.boxz(m, x0, x1, y - 0.04, y + 0.04, z - 0.05, z + 0.05)
            for x in (x0, x1):
                f.boxz(m, x - 0.04, x + 0.04, y0, y1, z - 0.05, z + 0.05)
    pen(-108, -12, -57, -23)
    pen(12, 108, -57, -23)
    f.done()
    f = B('y1_yard')
    pen(26, 44, 18, 36, 1.4, 2.4)                            # the elephants' yard
    f.boxz('d_dirt', 26, 44, 18, 36, 0.02, 0.12)
    f.boxz('d_bpool', 38, 43, 30, 35, 0.1, 0.22)
    f.done()
    f = B('l1_cages')
    pen(-82, -46, 30, 38, 1.1, 3.0)                          # outdoor cages at the Lion House
    f.boxz('d_bpath', -82, -46, 30, 38, 0.02, 0.12)
    for x, y, a in ((-74, 34, 0.5), (-60, 33, -0.7), (-52, 35, 2.4)):
        with placed(f, x, y, 0.1, math.degrees(a)):
            legs(f, 'd_blion', (-0.7, 0.6), (-0.22, 0.22), 0.75, 0.2)
            f.ico('d_blion', (0, 0, 1.0), 0.42, 1, 1.9, 0.75, 0.8)
            f.ico('d_blion2', (0.95, 0, 1.3), 0.5, 1)
            f.ico('d_blion', (1.2, 0, 1.3), 0.27, 1)
    f.done()
    a2 = B('z2_plains')                                      # from 1941: the African Plains, with a moat where the bars used to be
    a2.boxz('d_lot2', 14, 106, -56, -25, 0.01, 0.08)
    a2.boxz('d_bpool', 14, 106, -27, -24.4, 0.05, 0.14)
    for x, y in ((30, -46), (74, -50), (97, -38)):
        a2.cyl('trunk', (x, y, 0), (x + 0.4, y, 4.2), 0.3, 0.2, 5)
        a2.ico('d_leaf2', (x + 0.4, y, 5.0), 3.2, 1, 1.15, 1, 0.3)
    for i in range(7):
        a2.ico('d_brockw', (60 + r.uniform(-4, 4), -34 + r.uniform(-2, 2), 0.5), r.uniform(0.9, 1.8), 1, 1, 1, 0.8)
    a2.done()
    mo = B('z3_monorail')                                    # from 1977: the Wild Asia Monorail
    for i in range(20):
        x = X0 + 4 + i * 11.4
        mo.boxz('d_bconc', x - 0.4, x + 0.4, 69.6, 70.4, 0, 8.6)
        mo.boxz('d_bconc', x - 0.5, x + 0.5, 67.6, 70.4, 8.6, 9.2)
    mo.boxz('d_iron', X0, X1, 68.0, 68.6, 9.2, 9.9)
    mo.done()
    g = B('greens')
    for i in range(170):
        x, y = r.uniform(X0 + 2, X1 - 2), r.uniform(-20, Y1 - 2)
        if abs(x) < 45 and -20 < y < 35 or 36 < y < 63 and (abs(x) < 27 or 42 < abs(x) < 88) or -22 < y < -12 or 2 < y < 12 or 38 < abs(x) < 64 and 8 < y < 25 or 24 < x < 46 and 16 < y < 38 or -84 < x < -44 and 28 < y < 40 or 66 < y < 72:
            continue
        tree(g, x, y, 0, r.uniform(6, 10), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(2.2, 3.4))
    for i in range(26):
        x = r.choice((-1, 1)) * r.uniform(14, 106)
        tree(g, x, r.uniform(-57, -26), 0, r.uniform(5, 8), 'd_leaf2', 2.4) if i % 3 == 0 and x < 0 else None
    g.done()


def glass_range(b, x0, x1, y0, y1, h, rise, along='x', step=2.6):
    """A run of greenhouse: white ribs, clear panes, a curved roof. It runs along X (or Y)."""
    if along == 'y':
        L0, L1, W0, W1 = y0, y1, x0, x1
        P = lambda l, w, z: (w, l, z)
    else:
        L0, L1, W0, W1 = x0, x1, y0, y1
        P = lambda l, w, z: (l, w, z)
    W, mid = (W1 - W0) / 2, (W0 + W1) / 2
    n = 8
    prof = [(mid - W, 0), (mid - W, h)] + [(mid + W * math.cos(math.pi * (1 - i / n)), h + rise * math.sin(math.pi * i / n)) for i in range(1, n)] + [(mid + W, h), (mid + W, 0)]
    k = max(2, int((L1 - L0) / step))
    for i in range(len(prof) - 1):
        (w0, z0), (w1, z1) = prof[i], prof[i + 1]
        q = [P(L0, w0, z0), P(L1, w0, z0), P(L1, w1, z1), P(L0, w1, z1)]
        quad(b, 'd_sky', q)
    for j in range(k + 1):
        l = L0 + (L1 - L0) * j / k
        for i in range(len(prof) - 1):
            b.bar('d_bwhite', P(l, *prof[i]), P(l, *prof[i + 1]), 0.17)
    for i in (1, 3, 5, 7, len(prof) - 2):
        b.bar('d_bwhite', P(L0, *prof[i]), P(L1, *prof[i]), 0.2)
    for w in (W0, W1):
        a, c = P(L0, w - 0.2, 0), P(L1, w + 0.2, 1.0)
        b.boxz('d_bcream2', min(a[0], c[0]), max(a[0], c[0]), min(a[1], c[1]), max(a[1], c[1]), 0, 1.0)


def palm(b, x, y, z, h, s=1.0):
    b.cyl('d_bbark', (x, y, z), (x + 0.4 * s, y, z + h), 0.32 * s, 0.2 * s, 6)
    for i in range(9):
        a = i / 9 * 6.2832
        p = [(x + 0.4 * s, y, z + h), (x + 0.4 * s + 1.9 * s * math.cos(a), y + 1.9 * s * math.sin(a), z + h + 0.9 * s), (x + 0.4 * s + 3.6 * s * math.cos(a), y + 3.6 * s * math.sin(a), z + h - 0.5 * s)]
        nx, ny = -math.sin(a) * 0.42 * s, math.cos(a) * 0.42 * s
        m = 'd_bpalm' if i % 2 else 'd_bpalm2'
        for q0, q1, w0, w1 in ((p[0], p[1], 0.3, 1), (p[1], p[2], 1, 0.1)):
            v = [(q0[0] - nx * w0, q0[1] - ny * w0, q0[2]), (q1[0] - nx * w1, q1[1] - ny * w1, q1[2]), (q1[0] + nx * w1, q1[1] + ny * w1, q1[2]), (q0[0] + nx * w0, q0[1] + ny * w0, q0[2])]
            quad(b, m, v); quad(b, m, v[::-1])


@model('dio_nybg')
def m_dio_nybg():
    """The New York Botanical Garden: the great glasshouse of 1902, the old forest, and the stone mill on the Bronx River (moved closer). X along the glasshouse, front toward -Y."""
    import random
    r = random.Random(1902)
    X0, X1, Y0, Y1, BOT = -112.0, 118.0, -56.0, 60.0, -9.0
    RV = lambda y: 90 + 5 * math.sin(y * 0.06)               # the river's middle line
    b = B('base')
    b.boxz('d_schist', X0, 80, Y0, Y1, BOT, -2.6)
    b.boxz('d_soil', X0, 80, Y0, Y1, -2.6, -0.2)
    b.boxz('d_lawn', X0, 80, Y0, Y1, -0.2, 0.0)
    n = 40
    drop = lambda y: -2.2 if y > 6 else -5.6                 # above and below the waterfall
    for i in range(n):
        y0, y1 = Y0 + (Y1 - Y0) * i / n, Y0 + (Y1 - Y0) * (i + 1) / n
        for a0, a1, z0, z1, m in ((80, None, 0, 'w', 'd_brockw'), ('l', 'r', 'w', 'w', 'd_bpool'), ('r', 118, 'w', 0.4, 'd_brockw')):
            def X(k, y): return RV(y) - 6 if k in ('l', None) else RV(y) + 6 if k == 'r' else k
            def Z(k, y): return drop((y0 + y1) / 2) if k == 'w' else k
            quad(b, m, [(X(a0, y0), y0, Z(z0, y0)), (X(a1, y0), y0, Z(z1, y0)), (X(a1, y1), y1, Z(z1, y1)), (X(a0, y1), y1, Z(z0, y1))])
    b.boxz('d_schist2', 80, 118, Y0, Y1, BOT, -6.2)
    quad(b, 'd_schist', [(80, Y0, -6.2), (118, Y0, -6.2), (118, Y0, 0.4), (RV(Y0) + 6, Y0, -5.6)])
    quad(b, 'd_schist', [(80, Y0, -6.2), (RV(Y0) + 6, Y0, -5.6), (RV(Y0) - 6, Y0, -5.6), (80, Y0, 0)])
    quad(b, 'd_schist', [(118, Y0, -6.2), (118, Y1, -6.2), (118, Y1, 0.4), (118, Y0, 0.4)])
    fy = 6.2
    quad(b, 'd_bfall', [(RV(fy) - 6, fy - 0.9, -5.5), (RV(fy) + 6, fy - 0.9, -5.5), (RV(fy) + 6, fy + 0.4, -2.15), (RV(fy) - 6, fy + 0.4, -2.15)])
    for i in range(16):
        b.ico('d_brockw', (RV(fy) + r.uniform(-7, 7), fy + r.uniform(-3.5, 1.2), r.uniform(-5.6, -2.6)), r.uniform(0.6, 1.4), 1)
    b.boxz('d_bpath', -100, 72, -14, -9.5, 0, 0.09)           # paths and flower beds
    b.boxz('d_bpath', -14, -6, Y0, 14, 0, 0.1)
    b.boxz('d_bpath', -52, 32, -30, -26.5, 0, 0.08)
    fl = B('fl_beds')                                         # flowers and lily pads: they hide when it snows
    for s in (-1, 1):
        cx = -10 + s * 21
        b.boxz('d_bcream2', cx - 11, cx + 11, -6, 6, 0, 0.6)   # the two lily pools between the wings
        b.boxz('d_bpool', cx - 10.4, cx + 10.4, -5.4, 5.4, 0.6, 0.64)
        for k in range(16):
            b.cyl('d_bpalm', (cx + r.uniform(-9, 9), r.uniform(-4.4, 4.4), 0.64), (cx + 0, 0, 0.7) if False else (0, 0, 0), 0.01, 0.01, 3) if False else None
        for k in range(18):
            px, py = cx + r.uniform(-9, 9), r.uniform(-4.4, 4.4)
            fl.cyl('d_bpalm2', (px, py, 0.64), (px, py, 0.72), 0.75, None, 8)
            if k % 3 == 0:
                fl.ico('d_bflow1', (px, py, 0.95), 0.34, 1)
        for k in range(5):
            m = ('d_bflow1', 'd_bflow2', 'd_bflow3', 'd_bflow4', 'd_bwhite')[k]
            for j in range(9):
                fl.ico(m, (cx - 9 + j * 2.3 + (k % 2) * 1.1, -17.2 - k * 1.6, 0.35), 0.72, 1, 1, 1, 0.75)
    b.done()
    fl.done()

    g = B('glass')
    CY, CX = 22.0, -10.0
    for s in (-1, 1):                                         # long galleries, corner houses, and wings that come forward
        x0, x1 = sorted((CX + s * 13.5, CX + s * 46))
        glass_range(g, x0, x1, CY - 5, CY + 5, 4.2, 4.0)
        x0, x1 = sorted((CX + s * 48, CX + s * 57))
        glass_range(g, x0, x1, -10, CY - 7, 4.0, 3.6, 'y')
        for yy, rr in ((CY, 7.6), (-14, 7.0)):
            cx = CX + s * 52.5
            m = 8
            for i in range(m):
                a0, a1 = (i + 0.5) / m * 6.2832, (i + 1.5) / m * 6.2832
                p, q = (cx + rr * math.cos(a0), yy + rr * math.sin(a0)), (cx + rr * math.cos(a1), yy + rr * math.sin(a1))
                quad(g, 'd_sky', [(*p, 0), (*q, 0), (*q, 7), (*p, 7)])
                for (r0, z0), (r1, z1) in (((1.0, 7.0), (0.72, 10.0)), ((0.72, 10.0), (0.25, 11.8))):
                    A = [(cx + (p[0] - cx) * r0, yy + (p[1] - yy) * r0, z0), (cx + (q[0] - cx) * r0, yy + (q[1] - yy) * r0, z0), (cx + (q[0] - cx) * r1, yy + (q[1] - yy) * r1, z1), (cx + (p[0] - cx) * r1, yy + (p[1] - yy) * r1, z1)]
                    quad(g, 'd_sky', A)
                    g.bar('d_bwhite', A[0], A[3], 0.22); g.bar('d_bwhite', A[0], A[1], 0.22)
                g.bar('d_bwhite', (*p, 0), (*p, 7), 0.3)
                g.bar('d_bwhite', ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0), ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 7), 0.16)
            g.cyl('d_bwhite', (cx, yy, 11.8), (cx, yy, 13.6), 1.7, 1.4, 8)
            g.cyl('d_bwhite', (cx, yy, 13.6), (cx, yy, 15), 1.5, 0.05, 8)
    R = 15.0                                                  # the Palm Dome
    m = 20
    lv = [(1.0, 0), (1.0, 10.5)] + [(math.cos(q / 7 * 1.32), 10.5 + 14.0 * math.sin(q / 7 * 1.32) / math.sin(1.32)) for q in range(1, 8)]
    for i in range(m):
        a0, a1 = i / m * 6.2832, (i + 1) / m * 6.2832
        for (r0, z0), (r1, z1) in zip(lv, lv[1:]):
            A = [(CX + R * r0 * math.cos(a0), CY + R * r0 * math.sin(a0), z0), (CX + R * r0 * math.cos(a1), CY + R * r0 * math.sin(a1), z0), (CX + R * r1 * math.cos(a1), CY + R * r1 * math.sin(a1), z1), (CX + R * r1 * math.cos(a0), CY + R * r1 * math.sin(a0), z1)]
            quad(g, 'd_sky', A)
            g.bar('d_bwhite', A[0], A[3], 0.26)
            g.bar('d_bwhite', A[0], A[1], 0.2)
        g.box('d_bcream2', CX + R * math.cos((a0 + a1) / 2), CY + R * math.sin((a0 + a1) / 2), 0.6, 0.5, 4.8, 1.2, (a0 + a1) / 2)
    rt = R * lv[-1][0]
    g.lathe('d_bwhite', [(rt, 24.5), (rt, 27.4), (rt + 0.4, 27.6), (rt * 0.6, 28.8), (0.15, 29.6), (0.1, 31.4)], 16, CX, CY)
    g.boxz('d_bcream', CX - 4, CX + 4, CY - R - 3.4, CY - R + 1, 0, 5.6)
    g.prism('d_bcream', [(CX - 4.4, 5.6), (CX, 8.0), (CX + 4.4, 5.6)], CY - R - 3.6, CY - R + 1, axes='xzy')
    g.boxz('d_bdark', CX - 1.4, CX + 1.4, CY - R - 3.5, CY - R - 3.3, 0, 3.8)
    g.done()

    p = B('plants')                                           # what grows inside
    for i in range(10):
        a, d = r.uniform(0, 6.28), r.uniform(0, 10)
        palm(p, CX + d * math.cos(a), CY + d * math.sin(a), 0.2, r.uniform(7, 14), 1.0)
    for i in range(30):
        a, d = r.uniform(0, 6.28), r.uniform(2, 13)
        p.ico(r.choice(('d_bpalm', 'd_bpalm2', 'd_leaf3')), (CX + d * math.cos(a), CY + d * math.sin(a), 1.2), r.uniform(0.9, 1.9), 1)
    for s in (-1, 1):
        for i in range(26):
            x = CX + s * r.uniform(15, 45)
            p.ico(r.choice(('d_bpalm', 'd_bpalm2', 'd_bflow4', 'd_bflow1', 'd_leaf')), (x, CY + r.uniform(-3.6, 3.6), r.uniform(0.8, 2.4)), r.uniform(0.6, 1.4), 1)
        for i in range(12):                                   # a desert house with cactus
            x, y = CX + s * 52.5 + r.uniform(-3, 3), r.uniform(-8, 13)
            if s > 0:
                p.cyl('d_bpalm', (x, y, 0.2), (x, y, r.uniform(1.6, 4)), 0.32, 0.26, 7)
            else:
                p.ico(r.choice(('d_bflow3', 'd_bflow1', 'd_bpalm2')), (x, y, 1.2), r.uniform(0.6, 1.2), 1)
        palm(p, CX + s * 52.5, CY, 0.2, 5.5, 0.8)
    p.done()

    w = B('woods')                                            # the forest that was never cut down
    for i in range(210):
        x, y = r.uniform(X0 + 2, X1 - 2), r.uniform(Y0 + 2, Y1 - 2)
        riv = abs(x - RV(y)) < 8.5
        if riv or (-72 < x < 53 and y < 34 and y > -34) or -16 < x < -4 or (68 < x < 84 and -16 < y < 12) or y < -33 and x < 60:
            continue
        z = 0.0 if x < 80 else 0.2
        tree(w, x, y, z, r.uniform(8, 14) if x > 52 or y > 34 else r.uniform(5, 8), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), r.uniform(2.4, 4.0))
    w.done()
    ml = B('mill')                                            # the snuff mill of 1840
    with placed(ml, 74, -3, 0, 0):
        ml.boxz('d_brockw', -7, 7, -9, 9, -5.4, 8.6)
        ml.prism('d_brockw', [(-7, 8.6), (0, 13.4), (7, 8.6)], -9, 9, axes='xzy')
        for s in (-1, 1):
            ml.prism('d_bshing', [(s * 7.8, 8.0), (0, 13.9), (0, 13.4), (s * 7.8, 7.5)][::s], -9.6, 9.6, axes='xzy')
        facade_windows(ml, [(-7, -9), (7, -9), (7, 9), (-7, 9)], 0.4, 8.0, 3.4, 3.2, 'd_win', 0.1, 0.34, 0.5)
        ml.boxz('d_bdark', -1.1, 1.1, -9.1, -8.9, 0, 2.6)
    ml.done()

    t = B('t2_show')                                          # the Holiday Train Show: small New York buildings made of bark, leaves and seeds
    t.boxz('d_bbark', -78, 56, -48, -36, 0, 0.5)
    t.boxz('d_lawn', -77.4, 55.4, -47.4, -36.6, 0.5, 0.56)
    def arch(x, y, rr, h):
        for s in (-1, 1):
            t.boxz('d_bbark', x + s * rr - 0.5, x + s * rr + 0.5, y - 0.8, y + 0.8, 0.5, h)
        t.boxz('d_bbark', x - rr - 0.5, x + rr + 0.5, y - 0.8, y + 0.8, h, h + 0.5)
    for (x, y, hh) in ((-60, -42, 9), ):                      # the Empire State Building
        t.boxz('d_bbark', x - 2.4, x + 2.4, y - 2, y + 2, 0.5, 3.2); t.boxz('d_bbark', x - 1.6, x + 1.6, y - 1.3, y + 1.3, 3.2, 8.6); t.boxz('d_bbark', x - 0.9, x + 0.9, y - 0.8, y + 0.8, 8.6, 10); t.cyl('d_bgold', (x, y, 10), (x, y, 12), 0.25, 0.05, 6)
        for i in range(5):
            t.boxz('d_lamp', x - 1.2, x + 1.2, y - 1.36, y - 1.28, 3.8 + i * 1.0, 4.2 + i * 1.0)
    for x in (-34, -18):                                      # the Brooklyn Bridge
        t.boxz('d_bbark', x - 0.8, x + 0.8, -44, -40, 0.5, 6.4)
        for y in (-43, -41):
            t.boxz('d_lamp', x - 0.86, x + 0.86, y - 0.35, y + 0.35, 3.2, 5.2)
    t.boxz('d_bwood', -46, -6, -43.2, -40.8, 2.6, 2.9)
    for y in (-43.2, -40.8):
        for (xa, za), (xb, zb) in (((-46, 2.8), (-34, 6.4)), ((-34, 6.4), (-26, 3.3)), ((-26, 3.3), (-18, 6.4)), ((-18, 6.4), (-6, 2.8))):
            t.bar('d_bgold', (xa, y, za), (xb, y, zb), 0.12)
    t.boxz('d_bbark', 12, 24, -44, -39, 0.5, 4.2)               # the old Penn Station, with acorn-cap columns
    for i in range(8):
        t.cyl('d_bwood', (12.8 + i * 1.5, -44.5, 0.5), (12.8 + i * 1.5, -44.5, 3.6), 0.24, None, 6)
    t.prism('d_bgold', [(14, 4.2), (18, 6.0), (22, 4.2)], -44, -39, axes='xzy')
    t.boxz('d_bbark', 40, 44, -44, -40, 0.5, 2.6); t.boxz('d_bbark', 41, 43, -43, -41, 2.6, 4.4)   # the Statue of Liberty
    t.cyl('d_bcop', (42, -42, 4.4), (42, -42, 8), 0.7, 0.4, 8); t.sphere('d_bcop', (42, -42, 8.4), 0.45, 8, 6); t.bar('d_bcop', (42.3, -42, 7.6), (42.9, -42, 9.6), 0.24); t.sphere('d_lamp', (42.95, -42, 9.9), 0.32, 8, 6)
    for i in range(7):
        t.cyl('d_leaf3', (-72 + i * 20.3, -38.4, 0.5), (-72 + i * 20.3, -38.4, 4.6), 1.5, 0.05, 7)
        t.sphere('d_bulb', (-72 + i * 20.3, -38.4, 4.8), 0.25, 6, 5)
    N = 72                                                    # the track: a long loop on a little trestle
    def loop(q):
        L, W = 62.0, 5.0
        s = q % 1.0 * (4 * L + 2 * math.pi * W)
        if s < 2 * L: return (-11 - L + s, -42 - W)
        s -= 2 * L
        if s < math.pi * W: return (-11 + L + W * math.sin(s / W), -42 - W * math.cos(s / W))
        s -= math.pi * W
        if s < 2 * L: return (-11 + L - s, -42 + W)
        s -= 2 * L
        return (-11 - L - W * math.sin(s / W), -42 + W * math.cos(s / W))
    for i in range(N * 2):
        p0, p1 = loop(i / N / 2), loop((i + 1) / N / 2)
        t.bar('d_iron', (*p0, 1.25), (*p1, 1.25), 0.22)
        if i % 2 == 0:
            t.boxz('d_bwood2', p0[0] - 0.14, p0[0] + 0.14, p0[1] - 0.4, p0[1] + 0.4, 0.5, 1.2)
    t.done()


@model('dio_canal')
def m_dio_canal():
    """Canal Street, cut open down its middle: first Collect Pond, then an open canal, then a street with the canal still running underneath.
    X runs from the Hudson (west) to the pond (east). Distances are shortened; depths are not."""
    import random
    r = random.Random(1805)
    X0, X1, Y0, Y1, BOT = -132.0, 128.0, -8.0, 62.0, -25.0
    PX, PA, PB = 66.0, 50.0, 36.0                             # the pond: middle, half length, half width
    bowl = lambda x: -3.2 - 16.6 * max(0.0, 1 - ((x - PX) / PA) ** 2) ** 0.6 if abs(x - PX) < PA else -3.2
    SH = -112.0                                               # the shore of the Hudson
    # the ground everywhere but pond, canal and river: the cut face shows soil over sand over clay
    b = B('base')
    def face(m, xa, xb, za, zb, y=Y0):
        quad(b, m, [(xa, y, za), (xb, y, za), (xb, y, zb), (xa, y, zb)])
    b.boxz('d_schist2', X0, X1, Y0 + 0.02, Y1, BOT, -21.5)
    n = 65
    for i in range(n):
        a, c = X0 + (X1 - X0) * i / n, X0 + (X1 - X0) * (i + 1) / n
        quad(b, 'd_schist2', [(a, Y0, BOT), (c, Y0, BOT), (c, Y0, -21.5), (a, Y0, -21.5)])
        za, zc = bowl(a), bowl(c)
        quad(b, 'd_soil', [(a, Y0, -21.5), (c, Y0, -21.5), (c, Y0, min(zc, -3.2)), (a, Y0, min(za, -3.2))])
    b.boxz('d_soil', X0, X1, Y1 - 0.2, Y1, -21.5, -3.2)
    b.boxz('d_soil', X0, X0 + 0.1, Y0, Y1, -21.5, -3.2)
    b.boxz('d_soil', X1 - 0.1, X1, Y0, Y1, -21.5, -3.2)
    b.boxz('d_water', X0, SH, Y0, Y1, -3.4, -3.0)             # the Hudson
    b.boxz('d_water2', X0, SH, Y0, Y1, -9, -3.4)
    b.done()

    def land(name, m, zfun=None, hole=True, pond=True, strip=True):   # the surface: a grid with holes for the pond and the canal strip
        g = B(name)
        nx, ny = 86, 28
        zf = zfun or (lambda x, y: 0.0)
        for i in range(nx):
            for j in range(ny):
                xa, xb = SH + (X1 - SH) * i / nx, SH + (X1 - SH) * (i + 1) / nx
                ya, yb = Y0 + (Y1 - Y0) * j / ny, Y0 + (Y1 - Y0) * (j + 1) / ny
                xm, ym = (xa + xb) / 2, (ya + yb) / 2
                if pond and ((xm - PX) / PA) ** 2 + ((ym - Y0) / PB) ** 2 < 1:
                    continue
                if strip and ym < -2.0 and (xm < PX - PA or not pond):
                    continue
                mm = m(xm, ym) if callable(m) else m
                quad(g, mm, [(xa, ya, zf(xa, ya)), (xb, ya, zf(xb, ya)), (xb, yb, zf(xb, yb)), (xa, yb, zf(xa, yb))])
        return g
    hill = lambda x, y, k=1.0: 27.0 * k * max(0.0, 1 - ((x - 70) / 56) ** 2 - ((y - 58) / 25) ** 2) ** 0.8 if ((x - 70) / 56) ** 2 + ((y - 58) / 25) ** 2 < 1 else 0.0
    grass = lambda x, y: ('d_bmarsh' if x < 8 and y < 40 else 'd_grass2' if (int(x / 9) + int(y / 11)) % 2 else 'd_lawn')
    raw = lambda x, y: ('d_bfill' if hill(x, y) > 0.5 else 'd_dirt' if y < 8 else 'd_lot' if (int(x / 8) + int(y / 9)) % 2 else 'd_lot2')

    p1 = land('p1_land', grass, lambda x, y: -0.6 + hill(x, y), strip=False)                      # 1: the pond, sixty feet deep
    def sheet(g, m, z, wall=None):
        N = 48
        pts = [(PX + PA * math.cos(math.pi * i / N), Y0 + PB * math.sin(math.pi * i / N)) for i in range(N + 1)]
        g.prism(m, pts, z - 0.05, z)
        for i in range(N):
            q = [(*pts[i], z - 1.0), (*pts[i + 1], z - 1.0), (*pts[i + 1], 0.0), (*pts[i], 0.0)]
            quad(g, wall or 'd_soil', q); quad(g, wall or 'd_soil', q[::-1])
    def pondface(g, m, z0fun, z1fun, y=Y0 - 0.02):
        for i in range(50):
            a, c = PX - PA + 2 * PA * i / 50, PX - PA + 2 * PA * (i + 1) / 50
            if z1fun(a) - z0fun(a) < 0.02 and z1fun(c) - z0fun(c) < 0.02:
                continue
            quad(g, m, [(a, y, z0fun(a)), (c, y, z0fun(c)), (c, y, max(z0fun(c), z1fun(c))), (a, y, max(z0fun(a), z1fun(a)))])
    sheet(p1, 'd_water', -1.6)
    pondface(p1, 'd_water2', bowl, lambda x: -1.6)
    for i in range(9):                                        # springs bubbling up from the bottom
        x = PX + (-28, -12, 8, 26)[i % 4] + r.uniform(-2, 2)
        for k in range(5):
            p1.sphere('d_foam', (x + r.uniform(-0.8, 0.8), Y0 - 0.1, bowl(x) + 0.8 + k * r.uniform(1.2, 2.2)), r.uniform(0.18, 0.4), 6, 4)
    for x, y in ((104, 16), (114, 4), (112, 28)):             # tanneries on the bank, their hides hung up to dry
        p1.boxz('d_bwood2', x - 6, x + 6, y, y + 7, -0.6, 3.6)
        p1.prism('d_bshing', [(x - 6.6, 3.4), (x, 7), (x + 6.6, 3.4)], y - 0.5, y + 7.5, axes='xzy')
        for k in range(4):
            p1.boxz('d_bhide', x - 5 + k * 2.8, x - 3.2 + k * 2.8, y - 2.0, y - 1.9, 0.2, 2.2)
        p1.bar('d_bwood2', (x - 6, y - 1.95, 2.3), (x + 6, y - 1.95, 2.3), 0.14)
        p1.cyl('d_btan', (x + 7.4, y - 1, -0.6), (x + 7.4, y - 1, 0.8), 1.3, None, 10)
    p1.boxz('d_bsmokb', 98, 106, 33, 43, -0.6, 8); p1.cyl('d_chim', (105, 38, 8), (105, 38, 14), 0.9, 0.7, 8)   # a brewery
    for i in range(46):
        x, y = r.uniform(-100, 24), r.uniform(-4, 60)
        if y < 34 and r.random() < 0.72:
            p1.cyl('d_bmarsh', (x, y, -0.6), (x, y, 1.0), 0.7, 0.05, 5)
        else:
            tree(p1, x, y, -0.6, r.uniform(5, 8), r.choice(('d_leaf', 'd_leaf2', 'd_leaf3')), 2.6)
    for i in range(18):
        a, d = r.uniform(0, 6.28), r.uniform(0.1, 0.85)
        x, y = 70 + 50 * d * math.cos(a), 58 - abs(20 * d * math.sin(a))
        tree(p1, x, y, hill(x, y) - 0.8, r.uniform(5, 8), 'd_leaf3', 2.4)
    p1.boxz('d_bpool', SH, PX - PA, 4, 6.4, -0.62, -0.52)      # a stream through Lispenard's Meadow to the Hudson
    p1.done()

    def canal(g, x1, planks=True):                            # an open ditch, forty feet wide and eight deep
        g.boxz('d_bditch', SH, x1, Y0, -2.4, -3.1, -1.9)
        g.boxz('d_bwood2', SH, x1, -2.4, -2.0, -3.2, 0.35)
        k = int((x1 - SH) / 3.4)
        for i in range(k + 1):
            g.cyl('d_pile', (SH + i * 3.4, -2.5, -3.2), (SH + i * 3.4, -2.5, 0.7), 0.24, None, 6)
        face2 = [(SH, Y0 - 0.02, -3.2), (x1, Y0 - 0.02, -3.2), (x1, Y0 - 0.02, -1.9), (SH, Y0 - 0.02, -1.9)]
        quad(g, 'd_bditch', face2)

    p2 = land('p2_land', raw, lambda x, y: hill(x, y, 0.5) * (1 if (x * 7 + y * 3) % 5 > 1 else 0.86), strip=True)   # 2: the hill is carted into the pond, and the canal is dug
    half = lambda x: min(-1.6, -1.2 - 0.62 * max(0.0, (78 - x))) if x > 40 else bowl(x)
    sheet(p2, 'd_bditch', -2.2, 'd_bfill')
    pondface(p2, 'd_bditch', bowl, lambda x: -2.2)
    pondface(p2, 'd_bfill', bowl, lambda x: max(bowl(x), min(0.0, -0.4 - 0.55 * max(0.0, 84 - x))), Y0 - 0.06)
    N = 24
    p2.prism('d_bfill', [(84, Y0)] + [(PX + PA * math.cos(math.pi * i / N), Y0 + PB * math.sin(math.pi * i / N)) for i in range(0, 9)] + [(80, 22), (84, 6)], -2.4, 0.0)
    canal(p2, PX - PA)
    for i in range(7):
        x = 56 + i * 5
        p2.cyl('d_bfill', (x + 26, 6 + (i % 3) * 5, 0), (x + 26, 6 + (i % 3) * 5, 1.8), 2.6, 0.3, 8)
    p2.done()

    p3 = land('p3_land', raw, None, pond=False)               # 3: the pond is gone; the open canal carries its springs to the river
    pondface(p3, 'd_bmuck' if 'd_bmuck' in PALETTE else 'd_bmud', bowl, lambda x: max(bowl(x), bowl(x) * 0.55 - 1.2))
    pondface(p3, 'd_bfill', lambda x: max(bowl(x), bowl(x) * 0.55 - 1.2), lambda x: -3.0, Y0 - 0.04)
    canal(p3, X1)
    p3.done()

    row = ('d_bbrick', 'd_bbrick2', 'd_bclap', 'd_bclap3', 'd_bclap4')
    hs = B('p5_houses')                                       # houses along the north side, from about 1812
    x = -104.0
    k = 0
    while x < X1 - 10:
        w = r.uniform(7.0, 9.4)
        if k % 7 == 5:
            x += 8
        lean = 0.0 if x < 22 else r.uniform(2.0, 4.2) * (1 if k % 2 else -1)   # on the filled pond the ground sinks and houses tilt
        with placed(hs, x + w / 2, 14, 0 if x < 22 else -r.uniform(0.3, 1.0), 0):
            fl = 2 + (k % 3 == 0)
            m = row[k % 5]
            H = fl * 3.2 + 0.8
            P = [(-w / 2, 0), (w / 2, 0), (w / 2, 11), (-w / 2, 11)]
            sk = math.tan(math.radians(lean)) * H
            V = [hs.bm.verts.new((px, py, 0)) for px, py in P] + [hs.bm.verts.new((px + sk, py, H)) for px, py in P]
            for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)):
                hs.bm.faces.new([V[t] for t in q]).material_index = hs._mi(m)
            hs.prism('d_roof', [(-w / 2 - 0.3 + sk, H), (sk, H + 2.6), (w / 2 + 0.3 + sk, H)], -0.3, 11.3, axes='xzy') if k % 2 else hs.boxz('d_trim', -w / 2 - 0.2 + sk, w / 2 + 0.2 + sk, -0.4, 11.2, H - 0.3, H + 0.3)
            for f in range(fl):
                for c in range(3):
                    cx = -w / 2 + (c + 0.5) * w / 3 + sk * (f * 3.2 + 1.8) / H
                    hs.boxz('d_shop' if f == 0 and k % 3 == 0 else 'd_win', cx - 0.55, cx + 0.55, -0.1, 0.05, 1.0 + f * 3.2, 2.7 + f * 3.2)
            hs.boxz('d_chim', w / 2 - 1.6 + sk, w / 2 - 0.8 + sk, 5, 6, H, H + 3.4)
        x += w + 0.25
        k += 1
    for i in range(18):
        hs.boxz('d_yard', 0, 0.01, 0, 0.01, 0, 0.01)
    hs.done()
    bw = B('p6_back')
    for i in range(20):
        a = -100 + i * 11.4
        w, d, h = r.uniform(7, 10), r.uniform(8, 11), r.uniform(6, 10)
        bw.boxz(row[(i * 3) % 5], a, a + w, 38, 38 + d, 0, h)
        bw.boxz('d_roof', a - 0.2, a + w + 0.2, 37.8, 38.2 + d, h, h + 0.4)
        facade_windows(bw, [(a, 38), (a + w, 38), (a + w, 38 + d), (a, 38 + d)], 0.4, h, 3.2, 2.6, 'd_win', 0.08, 0.36, 0.5)
    bw.done()
    p4 = land('p4_land', lambda x, y: 'd_cobble' if y < 9 else 'd_walk' if y < 12.5 else 'd_yard', None, pond=False, strip=False)   # 4: the canal is covered with a brick arch, and the street goes on top
    pondface(p4, 'd_bmud', bowl, lambda x: max(bowl(x), bowl(x) * 0.55 - 1.2))
    pondface(p4, 'd_bfill', lambda x: max(bowl(x), bowl(x) * 0.55 - 1.2), lambda x: -4.2, Y0 - 0.04)
    n = 10
    arc = [(Y0 + 5.6 * math.sin(math.pi / 2 * i / n), -3.0 + 2.2 * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)] + [(Y0 + 5.6, -4.0)]
    for i in range(len(arc) - 1):                             # half of the sewer, seen from the middle
        (ya, za), (yb, zb) = arc[i], arc[i + 1]
        quad(p4, 'd_bsewer', [(SH, ya, za), (X1, ya, za), (X1, yb, zb), (SH, yb, zb)])
        quad(p4, 'd_bsewer', [(SH, yb, zb), (X1, yb, zb), (X1, ya, za), (SH, ya, za)])
    for i in range(48):
        x = SH + 2.5 + i * 5
        for k in range(n):
            p4.bar('d_bsmokb', (x, arc[k][0] - 0.05, arc[k][1] - 0.05), (x, arc[k + 1][0] - 0.05, arc[k + 1][1] - 0.05), 0.24)
    p4.boxz('d_bditch', SH, X1, Y0, Y0 + 5.6, -4.1, -3.7)
    p4.boxz('d_bsewer', SH, X1, Y0 - 0.05, Y0 + 5.8, -4.5, -4.1)
    p4.boxz('d_bfill', SH, X1, Y0 - 0.03, Y0 + 0.2, -0.75, -0.1)
    p4.boxz('d_curb', SH, X1, 9.0, 9.3, 0, 0.16)
    p4.done()


exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'neighborhoods.py')).read(), 'neighborhoods.py', 'exec'))   # the armory, Poe Cottage, Jerome Avenue, Arthur Avenue and more
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'neighborhoods2.py')).read(), 'neighborhoods2.py', 'exec'))   # Chinatown, Little Italy, Hell's Kitchen, Times Square and more
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sea_and_sky.py')).read(), 'sea_and_sky.py', 'exec'))   # the World Trade Center, South Ferry, whales and the subway-car reef
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grand_central.py')).read(), 'grand_central.py', 'exec'))   # Grand Central, 1871 to today
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seneca.py')).read(), 'seneca.py', 'exec'))   # Seneca Village
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'battles.py')).read(), 'battles.py', 'exec'))   # four battles of 1776

exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chapters.py')).read(), 'chapters.py', 'exec'))   # Wall Street 1711, Maiden Lane 1712, Zenger 1735, the African Burial Ground
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chapters2.py')).read(), 'chapters2.py', 'exec'))   # St. George, Sandy Ground, Flushing, the flying boats, Louis Armstrong's block

print('done')
