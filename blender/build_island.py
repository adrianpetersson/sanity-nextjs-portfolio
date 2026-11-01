"""Builds the tropical island scene in Blender.

Run inside Blender (the MCP add-on, or the Scripting tab):
    exec(open("<repo>/blender/build_island.py").read())

Everything is authored in three.js coordinates (y up, the camera's beach
spot at the origin, the island to the north-east) and converted to Blender's z-up on the
way in, so positions here match the site's camera, water and sky code.
The island shape is a port of lib/island/terrain.ts; keep the two in sync.

Collections:
  Bake_Terrain  baked into a 4K texture
  Bake_Props    rocks: baked into one atlas
  Bake_Vertex   palms, crowns, bushes, ferns: lighting baked into vertex colours
"""

import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

# --------------------------------------------------------------------------
# Noise and island shape (port of lib/island/noise.ts + terrain.ts)


def _hash(x, y):
    s = math.sin(x * 127.1 + y * 311.7) * 43758.5453123
    return s - math.floor(s)


def _smooth(t):
    return t * t * (3 - 2 * t)


def noise2(x, y):
    ix, iy = math.floor(x), math.floor(y)
    fx, fy = _smooth(x - ix), _smooth(y - iy)
    a, b = _hash(ix, iy), _hash(ix + 1, iy)
    c, d = _hash(ix, iy + 1), _hash(ix + 1, iy + 1)
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy


def fbm(x, y, octaves=4):
    s, amp, freq = 0.0, 0.5, 1.0
    for _ in range(octaves):
        s += amp * noise2(x * freq, y * freq)
        freq *= 2.03
        amp *= 0.5
    return s


def smoothstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


CENTER = (30.0, 30.0)
TERRAIN_SIZE = 170.0


def _raw_radius(angle):
    return 46 + (fbm(math.cos(angle) * 1.4 + 3.1, math.sin(angle) * 1.4 + 7.3) - 0.5) * 16


RADIUS_OFFSET = 48.5 - _raw_radius(math.atan2(-CENTER[1], -CENTER[0]))


def inland(x, z):
    dx, dz = x - CENTER[0], z - CENTER[1]
    d = math.hypot(dx, dz)
    r = _raw_radius(math.atan2(dz, dx)) + RADIUS_OFFSET
    return r - d + (fbm(x * 0.07 + 11, z * 0.07 - 4) - 0.5) * 3


def hill_factor(x, z):
    return smoothstep(13, 38, inland(x, z))


def height(x, z):
    s = inland(x, z)
    if s < 0:
        return -9 * (1 - math.exp(s * 0.024))
    beach = s * 0.085 + (fbm(x * 0.25, z * 0.25) - 0.5) * 0.12 * smoothstep(0, 4, s)
    hill = hill_factor(x, z) * (5 + fbm(x * 0.035 + 2, z * 0.035 + 9, 5) * 18)
    return beach + hill


# --------------------------------------------------------------------------
# Helpers


def srgb(hex_str):
    h = hex_str.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def to_blender(p):
    x, y, z = p
    return Vector((x, -z, y))


def rot_y(angle):
    """Rotation about three.js' up axis, as a 3x3 matrix in three space."""
    c, s = math.cos(angle), math.sin(angle)
    return Matrix(((c, 0, s), (0, 1, 0), (-s, 0, c)))


def rot_x(angle):
    c, s = math.cos(angle), math.sin(angle)
    return Matrix(((1, 0, 0), (0, c, -s), (0, s, c)))


def rot_z(angle):
    c, s = math.cos(angle), math.sin(angle)
    return Matrix(((c, -s, 0), (s, c, 0), (0, 0, 1)))


class MeshBuilder:
    """Collects verts (three space), faces, a per-vertex albedo and optional UVs."""

    def __init__(self):
        self.verts, self.faces, self.cols, self.smooth, self.uvs = [], [], [], [], []

    def add(self, verts, faces, cols, smooth=False, uvs=None):
        base = len(self.verts)
        self.verts += [Vector(v) for v in verts]
        self.cols += cols if isinstance(cols, list) else [cols] * len(verts)
        self.uvs += uvs if uvs else [None] * len(verts)
        for f in faces:
            self.faces.append(tuple(i + base for i in f))
            self.smooth.append(smooth)

    def add_box(self, center, size, col, rot=Matrix.Identity(3), segments=(1, 1, 1)):
        sx, sy, sz = (s / 2 for s in size)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        cuts = max(segments) - 1
        if cuts > 0:
            bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
        verts = [rot @ Vector((v.co.x * sx * 2, v.co.y * sy * 2, v.co.z * sz * 2)) + Vector(center) for v in bm.verts]
        faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        bm.free()
        self.add(verts, faces, col)

    def add_sphere(self, center, radius, col, scale=(1, 1, 1), subdiv=2, jitter=0.0, rng=None, rot=Matrix.Identity(3), smooth=True):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
        verts = []
        for v in bm.verts:
            co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
            if jitter and rng:
                co *= 1 + (rng.random() - 0.5) * jitter
            verts.append(rot @ co + Vector(center))
        faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        bm.free()
        self.add(verts, faces, col, smooth)

    def add_cylinder(self, a, b, r0, r1, col, sides=12, caps=True):
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        ref = Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 0, 1))
        n1 = axis.cross(ref).normalized()
        n2 = axis.cross(n1)
        verts = []
        for end, r in ((a, r0), (b, r1)):
            for s in range(sides):
                t = s / sides * math.tau
                verts.append(end + (n1 * math.cos(t) + n2 * math.sin(t)) * r)
        faces = [(s, (s + 1) % sides, sides + (s + 1) % sides, sides + s) for s in range(sides)]
        if caps:
            faces.append(tuple(reversed(range(sides))))
            faces.append(tuple(range(sides, 2 * sides)))
        self.add(verts, faces, col, smooth=True)

    def build(self, name, collection, material, origin=(0, 0, 0)):
        o = to_blender(origin)
        me = bpy.data.meshes.new(name)
        me.from_pydata([to_blender(v) - o for v in self.verts], [], self.faces)
        me.update()
        attr = me.color_attributes.new("albedo", "BYTE_COLOR", "CORNER")
        for loop in me.loops:
            c = self.cols[loop.vertex_index]
            attr.data[loop.index].color = (c[0], c[1], c[2], 1.0)
        me.polygons.foreach_set("use_smooth", self.smooth)
        if any(uv is not None for uv in self.uvs):
            layer = me.uv_layers.new(name="UVMap")
            for loop in me.loops:
                layer.data[loop.index].uv = self.uvs[loop.vertex_index] or (0, 0)
        me.materials.append(material)
        obj = bpy.data.objects.new(name, me)
        obj.location = o
        collection.objects.link(obj)
        return obj


def albedo_material(name, roughness=0.85):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    col = nt.nodes.new("ShaderNodeVertexColor")
    col.layer_name = "albedo"
    nt.links.new(col.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Specular IOR Level"].default_value = 0.25
    return mat


# --------------------------------------------------------------------------
# Scene reset

for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
for coll in list(bpy.data.collections):
    bpy.data.collections.remove(coll)
for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.lights, bpy.data.cameras):
    for item in list(block):
        block.remove(item)

scene = bpy.context.scene
COLL = {}
for name in ("Bake_Terrain", "Bake_Props", "Bake_Vertex"):
    COLL[name] = bpy.data.collections.new(name)
    scene.collection.children.link(COLL[name])

MAT_TERRAIN = albedo_material("Terrain", 0.95)
MAT_PROPS = albedo_material("Props", 0.7)
MAT_FOLIAGE = albedo_material("Foliage", 0.8)
rng = random.Random(42)

# --------------------------------------------------------------------------
# Terrain

WET_SAND, DRY_SAND, SEABED = srgb("#d9ad6c"), srgb("#ffe4ab"), srgb("#ecd6a2")
GRASS, GRASS_DARK = srgb("#7cbc45"), srgb("#3d8a2e")
N = 220
tb = MeshBuilder()
x0, z0 = CENTER[0] - TERRAIN_SIZE / 2, CENTER[1] - TERRAIN_SIZE / 2
t_verts, t_cols, t_uvs = [], [], []
for j in range(N + 1):
    for i in range(N + 1):
        x = x0 + i / N * TERRAIN_SIZE
        z = z0 + j / N * TERRAIN_SIZE
        h = height(x, z)
        t_verts.append((x, h, z))
        if h < -0.35:
            c = SEABED
        else:
            c = mix(WET_SAND, DRY_SAND, smoothstep(-0.1, 0.45, h))
        c = mix(c, mix(c, srgb("#f5d496"), 1.0), (fbm(x * 0.6, z * 0.6) - 0.5) * 0.6)
        g = smoothstep(0.1, 0.45, hill_factor(x, z) + (fbm(x * 0.12, z * 0.12) - 0.5) * 0.5)
        if g > 0:
            c = mix(c, mix(GRASS, GRASS_DARK, fbm(x * 0.09 + 5, z * 0.09)), g)
        t_cols.append(c)
        t_uvs.append((i / N, 1 - j / N))
t_faces = []
for j in range(N):
    for i in range(N):
        a = j * (N + 1) + i
        # wound so the normals face up after the axis swap
        t_faces.append((a, a + N + 1, a + N + 2, a + 1))
tb.add(t_verts, t_faces, t_cols, smooth=True)
terrain = tb.build("Terrain", COLL["Bake_Terrain"], MAT_TERRAIN)
uv = terrain.data.uv_layers.new(name="UVMap")
for loop in terrain.data.loops:
    uv.data[loop.index].uv = t_uvs[loop.vertex_index]

# --------------------------------------------------------------------------
# Palms

LEAF_BASE, LEAF_TIP, LEAF_RIB = srgb("#2e7a28"), srgb("#a6d64a"), srgb("#c9c26a")
COCONUT = srgb("#5d3b1d")


def add_frond(mb, heading, pitch, length, droop, leaflets, leaf_len, rng):
    rot = rot_y(heading) @ rot_z(pitch)

    def rib(u):
        return Vector((u * length, math.sin(u * math.pi * 0.55) * length * 0.22 - u * u * droop, 0))

    # midrib strip
    steps = 10
    verts, faces = [], []
    for k in range(steps + 1):
        u = k / steps
        p = rib(u)
        w = 0.035 * (1 - u * 0.8)
        verts += [rot @ (p + Vector((0, 0, -w))), rot @ (p + Vector((0, 0, w)))]
        if k:
            faces.append((2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k))
    mb.add(verts, faces, LEAF_RIB, smooth=True)

    for i in range(leaflets):
        u0 = 0.06 + i / leaflets * 0.92
        u1 = u0 + 0.85 / leaflets
        p0, p1 = rib(u0), rib(u1)
        ll = leaf_len * math.sin(math.pi * (0.12 + u0 * 0.85)) * (1 - u0 * 0.25) * (0.9 + rng.random() * 0.2)
        for side in (-1, 1):
            d = Vector((0.3, -0.35 - u0 * 0.35, side)).normalized()
            fwd = (p1 - p0).normalized()
            m0 = p0 + d * ll * 0.5 + Vector((0, -0.04 * ll, 0))
            m1 = p1 + d * ll * 0.5 + Vector((0, -0.04 * ll, 0)) - fwd * 0.01
            tip = p0.lerp(p1, 0.5) + d * ll + Vector((0, -0.18 * ll, 0)) + fwd * 0.06
            tip_col = mix(LEAF_BASE, LEAF_TIP, 0.45 + u0 * 0.55)
            mid_col = mix(LEAF_BASE, tip_col, 0.5)
            vs = [rot @ v for v in (p0, p1, m1, m0, tip)]
            mb.add(vs, [(0, 1, 2, 3), (3, 2, 4)], [LEAF_BASE, LEAF_BASE, mid_col, mid_col, tip_col], smooth=True)


def palm(index, x, z, h, lean_angle, lean, detail=1.0):
    base = Vector((x, height(x, z) - 0.15, z))
    direction = Vector((math.cos(lean_angle), 0, math.sin(lean_angle)))

    def curve(t):
        off = t ** 1.7 * lean * h
        return base + direction * off + Vector((0, t * h, 0))

    # Stacked ring segments: each flares out into a lip that overhangs the
    # next, so the bake draws a crisp shadow line under every ring. Albedo is
    # white: the bark colour comes from public/island/bark.jpg on the site,
    # mapped once per ring (v) and twice around the trunk (u).
    trunk = MeshBuilder()
    sides = 12 if detail >= 1 else 8
    profile = ((0.0, 0.95), (0.35, 0.99), (0.75, 1.03), (0.94, 1.07)) if detail >= 1 else ((0.0, 0.95), (0.6, 1.01), (0.94, 1.07))
    n_rings = max(10, round(h * 2.8))
    lip_f, lip_flare = profile[-1]
    # rows of (position along the trunk in rings, flare, v, u shift, joins the row before)
    rows = []
    for k in range(n_rings):
        shift = (k * 0.37) % 1
        if k:
            # the underside of the previous ring's lip starts a fresh strip, so
            # it gets this ring's crevice (v = 0) instead of a squeezed tile
            rows.append((k - 1 + lip_f, lip_flare, 0.0, shift, False))
        for i, (f, flare) in enumerate(profile):
            rows.append((k + f, flare, f / lip_f, shift, i > 0 or k > 0))
    row = sides + 1
    verts, uvs, faces = [], [], []
    for r_i, (pos, flare, v, shift, joins) in enumerate(rows):
        t = pos / n_rings
        c = curve(t)
        tangent = (curve(min(1, t + 0.01)) - curve(max(0, t - 0.01))).normalized()
        n1 = tangent.cross(Vector((1, 0, 0)) if abs(tangent.x) < 0.9 else Vector((0, 0, 1))).normalized()
        n2 = tangent.cross(n1)
        base_flare = 1 + 0.55 * max(0.0, 1 - t / 0.06) ** 2
        r = 0.25 * (1 - 0.42 * t) * flare * base_flare
        for s in range(sides + 1):
            a = s / sides * math.tau
            verts.append(c + (n1 * math.cos(a) + n2 * math.sin(a)) * r)
            uvs.append((s / sides * 2 + shift, v))
        if joins:
            for s in range(sides):
                a = (r_i - 1) * row + s
                faces.append((a, a + 1, a + 1 + row, a + row))
    trunk.add(verts, faces, (1.0, 1.0, 1.0), smooth=True, uvs=uvs)
    trunk.build(f"PalmTrunk_{index}", COLL["Bake_Vertex"], MAT_FOLIAGE)

    top = curve(1)
    crown = MeshBuilder()
    count = round((11 + rng.randint(0, 3)) * (0.7 + 0.3 * detail))
    for i in range(count):
        heading = i / count * math.tau + rng.random() * 0.4
        pitch = (0.32 if i % 2 == 0 else 0.02) + rng.random() * 0.25
        add_frond(crown, heading, pitch, 2.9 + rng.random() * 1.3, 1.0 + rng.random() * 0.9, round(24 * detail), 0.85, rng)
    for i in range(4):
        a = i / 4 * math.tau + rng.random()
        crown.add_sphere((math.cos(a) * 0.2, -0.22 - rng.random() * 0.12, math.sin(a) * 0.2), 0.14, COCONUT, scale=(1, 1, 1.15), subdiv=2)
    # crown verts are relative to the top of the trunk; the object origin sits there
    crown.verts = [v + top for v in crown.verts]
    crown.build(f"PalmCrown_{index}", COLL["Bake_Vertex"], MAT_FOLIAGE, origin=tuple(top))


PALMS = [
    (-1.6, -4.8, 8, math.atan2(-1, 0.15), 0.42),
    (2.6, 4.2, 9, math.atan2(-1, 0.25), 0.3),
    (7.5, 3.2, 10, math.atan2(-1, 0.1), 0.22),
    (-4, 5.5, 9.5, math.atan2(-0.6, -0.8), 0.25),
    (12.5, 6.0, 8.5, math.atan2(-1, -0.2), 0.3),
]
placed = 0
while placed < 22:
    x = 9 + rng.random() * 46
    z = -10 + rng.random() * 16
    if not 0.45 < height(x, z) < 3 or any(math.hypot(x - p[0], z - p[1]) < 3 for p in PALMS):
        continue
    PALMS.append((x, z, 7 + rng.random() * 4.5, math.atan2(-1, (rng.random() - 0.5) * 0.8), 0.12 + rng.random() * 0.28))
    placed += 1
HERO_PALMS = len(PALMS)
placed = 0
while placed < 60:
    x = CENTER[0] + (rng.random() - 0.5) * 110
    z = CENTER[1] + (rng.random() - 0.5) * 110
    h = height(x, z)
    if not 0.45 < h < 22 or math.hypot(x, z) < 6 or any(math.hypot(x - p[0], z - p[1]) < 3.5 for p in PALMS):
        continue
    out = math.atan2(z - CENTER[1], x - CENTER[0])
    PALMS.append((x, z, 7 + rng.random() * 5, out + (rng.random() - 0.5) * 1.2, 0.1 + rng.random() * 0.2))
    placed += 1
for i, p in enumerate(PALMS):
    # palms far from the beach spot are seen small: fewer fronds and leaflets
    palm(i, *p, detail=1.0 if i < HERO_PALMS or math.hypot(p[0], p[1]) < 25 else 0.55)

# --------------------------------------------------------------------------
# Undergrowth: bushes and ferns (one mesh each, vertex baked)

BUSH_COLS = [srgb("#3f8f33"), srgb("#4c9e38"), srgb("#357a2b")]
bushes, ferns = MeshBuilder(), MeshBuilder()
placed = 0
tries = 0
while placed < 420 and tries < 15000:
    tries += 1
    x = CENTER[0] + (rng.random() - 0.5) * 120
    z = CENTER[1] + (rng.random() - 0.5) * 120
    h = height(x, z)
    if h < 0.6 or math.hypot(x, z) < 5:
        continue
    if hill_factor(x, z) < 0.05 and rng.random() > 0.15:
        continue
    near = math.hypot(x, z) < 30
    if rng.random() < (0.45 if near else 0.75):
        s = 0.6 + rng.random() * 0.9
        for _ in range(5 + rng.randint(0, 4)):
            r = (0.3 + rng.random() * 0.35) * s
            bushes.add_sphere(
                (x + (rng.random() - 0.5) * s * 1.5, h + r * (0.4 + rng.random() * 0.9), z + (rng.random() - 0.5) * s * 1.5),
                r, rng.choice(BUSH_COLS), scale=(1, 0.8, 1), subdiv=2 if near else 1, jitter=0.3, rng=rng,
            )
    else:
        s = 0.8 + rng.random() * 0.9
        before = len(ferns.verts)
        count = 6 + rng.randint(0, 4)
        for i in range(count):
            add_frond(ferns, i / count * math.tau + rng.random() * 0.5, 0.6 + rng.random() * 0.4, 1.1 * s, 0.5 * s, 14, 0.42 * s, rng)
        ferns.verts[before:] = [v + Vector((x, h - 0.05, z)) for v in ferns.verts[before:]]
    placed += 1

# foreground ferns near the camera
for x, z, s in ((4.5, 3.8, 1.3), (-5.5, 6.5, 1.5), (1.5, 5.5, 1.1), (-3.2, 3.0, 1.0)):
    before = len(ferns.verts)
    for i in range(8):
        add_frond(ferns, i / 8 * math.tau + rng.random() * 0.5, 0.65 + rng.random() * 0.3, 1.1 * s, 0.5 * s, 14, 0.42 * s, rng)
    ferns.verts[before:] = [v + Vector((x, height(x, z) - 0.05, z)) for v in ferns.verts[before:]]
bushes.build("Bushes", COLL["Bake_Vertex"], MAT_FOLIAGE)
ferns.build("Ferns", COLL["Bake_Vertex"], MAT_FOLIAGE)

# --------------------------------------------------------------------------
# Rocks (baked into one texture atlas)

props = MeshBuilder()

# rocks along the waterline, plus a cluster in the foreground
ROCK = [srgb("#8f8a82"), srgb("#a39d93"), srgb("#7b766f")]
rocks = [(-3.5, -3.0, 0.7), (-4.4, -2.4, 0.45), (5.5, -3.8, 0.9)]
tries = 0
while len(rocks) < 26 and tries < 5000:
    tries += 1
    x = CENTER[0] + (rng.random() - 0.5) * 140
    z = CENTER[1] + (rng.random() - 0.5) * 140
    if -0.7 < height(x, z) < 0.3 and math.hypot(x, z) > 4:
        rocks.append((x, z, 0.4 + rng.random() * 1.1))
for x, z, r in rocks:
    rot = rot_y(rng.random() * 6) @ rot_x(rng.random() * 0.6)
    props.add_sphere((x, height(x, z) + r * 0.2, z), r, rng.choice(ROCK), scale=(1, 0.62, 0.9), subdiv=1, jitter=0.35, rng=rng, rot=rot, smooth=False)

props.build("Rocks", COLL["Bake_Props"], MAT_PROPS)

# --------------------------------------------------------------------------
# Light: warm late-afternoon sun plus a soft blue sky fill.
# The site's visible sun sits a little left of this (SUN_AZIMUTH in lib/island/scene.ts).

SUN_AZ, SUN_EL = math.radians(-40), math.radians(30)
to_sun = Vector((math.cos(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL), math.sin(SUN_AZ) * math.cos(SUN_EL)))
sun_data = bpy.data.lights.new("Sun", "SUN")
sun_data.energy = 4.2
sun_data.angle = math.radians(3)
sun_data.color = (1.0, 0.9, 0.76)
sun = bpy.data.objects.new("Sun", sun_data)
sun.rotation_mode = "QUATERNION"
sun.rotation_quaternion = (-to_blender(to_sun)).to_track_quat("-Z", "Y")
scene.collection.objects.link(sun)

world = scene.world or bpy.data.worlds.new("World")
scene.world = world
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (*srgb("#8fc6f5"), 1)
bg.inputs["Strength"].default_value = 0.42

# Preview-only sea (the real water is a shader on the site); never baked or exported.
preview = bpy.data.collections.new("Preview")
scene.collection.children.link(preview)
water_mat = bpy.data.materials.new("PreviewWater")
water_mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*srgb("#1a8fb5"), 1)
water_mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.15
bpy.ops.mesh.primitive_plane_add(size=1600, location=(0, 0, 0))
water = bpy.context.active_object
water.name = "PreviewWater"
water.data.materials.append(water_mat)
for c in water.users_collection:
    c.objects.unlink(water)
preview.objects.link(water)

cam_data = bpy.data.cameras.new("Camera")
cam_data.lens_unit = "FOV"
cam_data.angle_y = math.radians(50)
cam_data.sensor_fit = "VERTICAL"
cam = bpy.data.objects.new("Camera", cam_data)
cam.location = to_blender((-5, 1.6, 1.4))
cam.rotation_mode = "QUATERNION"
cam.rotation_quaternion = (to_blender((2, 1.5, -0.6)) - cam.location).to_track_quat("-Z", "Y")
scene.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.render.resolution_x, scene.render.resolution_y = 1440, 900

result = {
    "palms": len(PALMS),
    "objects": len(bpy.data.objects),
    "verts": sum(len(o.data.vertices) for o in bpy.data.objects if o.type == "MESH"),
}

# --------------------------------------------------------------------------
# Bark texture for the trunks (public/island/bark.jpg). Tiles in u around the
# trunk; one tile per ring in v: crevice under the lip at v = 0, worn lip
# edge at v = 1. Pixel values are written as sRGB.

import os

import numpy as np


def periodic_noise(gen, width, height, cells_u, cells_v):
    """Smooth value noise that wraps in both directions."""
    grid = gen.random((cells_v, cells_u))
    u = np.arange(width) / width * cells_u
    v = np.arange(height) / height * cells_v
    u0, v0 = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = u - u0, v - v0
    fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
    u1, v1 = (u0 + 1) % cells_u, (v0 + 1) % cells_v
    a = grid[np.ix_(v0, u0)]
    b = grid[np.ix_(v0, u1)]
    c = grid[np.ix_(v1, u0)]
    d = grid[np.ix_(v1, u1)]
    top = a + (b - a) * fu[None, :]
    bottom = c + (d - c) * fu[None, :]
    return top + (bottom - top) * fv[:, None]


def make_bark_texture(path, size=512):
    gen = np.random.default_rng(3)
    u = np.arange(size)[None, :] / size
    v = np.arange(size)[:, None] / size  # row 0 is the bottom of the image, as in Blender
    fibers = (
        0.5 * periodic_noise(gen, size, size, 48, 4)
        + 0.3 * periodic_noise(gen, size, size, 96, 8)
        + 0.2 * periodic_noise(gen, size, size, 192, 16)
    )
    blotch = periodic_noise(gen, size, size, 6, 2)

    # thin dark fissures running up the trunk, broken up along their length
    fissure = np.clip((periodic_noise(gen, size, size, 40, 3) - 0.68) / 0.1, 0, 1)
    fissure *= np.clip((periodic_noise(gen, size, size, 12, 5) - 0.3) / 0.3, 0, 1)

    # ring profile: dark crevice tucked under the lip, brightening up the ring
    crevice = 0.3 + 0.7 * np.clip(v / 0.2, 0, 1) ** 0.6
    edge = np.clip((v - 0.84) / 0.12, 0, 1)

    value = crevice * (0.6 + 0.55 * (fibers - 0.5) * 1.6) + 0.08 * edge - 0.35 * fissure
    value = np.clip(value + (blotch - 0.5) * 0.15, 0, 1)

    dark = np.array((0x2e, 0x1b, 0x0f)) / 255
    mid = np.array((0x6b, 0x41, 0x22)) / 255
    light = np.array((0x9c, 0x6b, 0x3e)) / 255
    weathered = np.array((0x86, 0x74, 0x5e)) / 255
    lo = np.clip(value * 2, 0, 1)[..., None]
    hi = np.clip(value * 2 - 1, 0, 1)[..., None]
    rgb = dark + (mid - dark) * lo + (light - mid) * hi
    rgb = rgb + (weathered - rgb) * (np.clip(blotch - 0.5, 0, 1) * 0.6)[..., None]

    img = bpy.data.images.get("Bark") or bpy.data.images.new("Bark", size, size, alpha=False)
    img.scale(size, size)
    px = np.concatenate([rgb, np.ones((size, size, 1))], axis=2).astype(np.float32)
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = path
    img.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    img.save()
    return path


BARK_PATH = make_bark_texture(
    os.path.join(os.path.dirname(bpy.data.filepath) if bpy.data.filepath else "/Users/Home/code-01/sanity-nextjs-portfolio/blender", "..", "public", "island", "bark.jpg")
)
result["bark"] = BARK_PATH
