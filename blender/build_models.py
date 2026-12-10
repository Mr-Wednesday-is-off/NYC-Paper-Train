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

    def bar(self, m, p0, p1, t):   # square-section member between two points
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
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_texcoords=False, export_normals=True,
                              export_materials='EXPORT', export_cameras=False, export_lights=False,
                              export_animations=False, export_extras=False, export_yup=True)
    print(f'{name:18s} {os.path.getsize(path) / 1024:7.1f} KB')


def model(name):
    def deco(fn):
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
        if nm == 'robe3':   # shoulders
            b.sphere('copper', (0, -2.4, 73.6), 1.6, 10, 8)
            b.sphere('copper', (0, 2.4, 73.4), 1.5, 10, 8)
        b.done()

    b = B('head')
    b.sphere('copper', (0.2, 0, 79.0), 2.4, 14, 10, 1.0, 0.95, 1.12)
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
print('done')
