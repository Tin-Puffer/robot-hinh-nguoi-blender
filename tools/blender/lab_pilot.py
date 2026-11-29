"""Blender (EEVEE) pilot of the "AI Dream Factory" lab — denoise + sculpt beats.

Run headless:
  Blender -b -P tools/blender/lab_pilot.py -- <out_dir> [first last]
Frames are local (1 = global frame 1141 of ai-tao-anh). Coordinates are written in
the Three.js convention (x, y-up, z) and converted with B().
"""
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Quaternion, Matrix, Euler

ROOT = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp/labpilot"
F0, F1 = (int(argv[1]), int(argv[2])) if len(argv) >= 3 else (1, 423)
G0 = 1141            # global frame of local frame 1
SEG5, SEG6 = 280, 143  # denoise, sculpt lengths (frames)
ACCENT = (0.957, 0.447, 0.714)
TEAL = (0.37, 0.92, 0.83)

def B(x, y, z):
    return Vector((x, -z, y))

def srgb(c):
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)

def hexc(h):
    h = h.lstrip("#")
    return srgb(tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))

# ------------------------------------------------------------------ scene ----
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.fps = 30
sc.frame_start, sc.frame_end = F0, F1
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        sc.render.engine = eng
        break
    except TypeError:
        pass
ee = sc.eevee
for k, v in dict(taa_render_samples=32, use_raytracing=True, use_shadows=True, use_volumetric_shadows=True,
                 volumetric_tile_size="4", volumetric_samples=64, use_gtao=True, fast_gi_distance=2.0,
                 shadow_ray_count=2, shadow_step_count=8).items():
    try:
        setattr(ee, k, v)
    except Exception as e:
        print("eevee skip", k, e)
try:
    ee.ray_tracing_options.resolution_scale = "1"
    ee.ray_tracing_method = "SCREEN"
except Exception as e:
    print("rt opts", e)
sc.render.use_motion_blur = True
try:
    sc.render.motion_blur_shutter = 0.4
except Exception:
    pass
sc.view_settings.view_transform = "AgX"
try:
    sc.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
sc.view_settings.exposure = 0.3
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"
sc.render.filepath = os.path.join(OUT, "f")

# world: near-black with a light volumetric haze → visible light beams
world = bpy.data.worlds.new("W")
sc.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wn["Background"].inputs["Color"].default_value = (*hexc("#05070d"), 1)
wn["Background"].inputs["Strength"].default_value = 1.0
vol = wn.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.018
vol.inputs["Anisotropy"].default_value = 0.35
world.node_tree.links.new(vol.outputs[0], wn["World Output"].inputs["Volume"])

# ------------------------------------------------------------- materials ----
def mat(name, color, metal=0.0, rough=0.4, emit=None, estr=0.0, bump=0.0, tiles=None, alpha=None, transmission=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    if emit is not None:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = estr
    if transmission:
        p.inputs["Transmission Weight"].default_value = transmission
        p.inputs["IOR"].default_value = 1.45
        try:
            m.surface_render_method = "DITHERED"
            m.use_raytrace_refraction = True
        except Exception:
            pass
    if bump or tiles:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        if tiles:
            br = nt.nodes.new("ShaderNodeTexBrick")
            br.inputs["Scale"].default_value = tiles
            br.inputs["Mortar Size"].default_value = 0.012
            br.inputs["Color1"].default_value = (*color, 1)
            br.inputs["Color2"].default_value = (*[c * 1.25 for c in color], 1)
            br.inputs["Mortar"].default_value = (0.005, 0.005, 0.006, 1)
            br.offset = 0.0
            br.squash = 1.0
            nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
            nt.links.new(br.outputs["Color"], p.inputs["Base Color"])
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 60
        nz.inputs["Detail"].default_value = 8
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        rr = nt.nodes.new("ShaderNodeMapRange")
        rr.inputs["To Min"].default_value = rough * 0.6
        rr.inputs["To Max"].default_value = min(1, rough * 1.5)
        nt.links.new(nz.outputs["Fac"], rr.inputs["Value"])
        nt.links.new(rr.outputs["Result"], p.inputs["Roughness"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump or 0.15
        bp.inputs["Distance"].default_value = 0.01
        if tiles:
            nt.links.new(br.outputs["Fac"], bp.inputs["Height"])
        else:
            nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], p.inputs["Normal"])
    if alpha is not None:
        p.inputs["Alpha"].default_value = alpha
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    return m

def emission(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m

M_DARK = mat("dark", hexc("#1a2030"), metal=0.85, rough=0.32, bump=0.25)
M_STEEL = mat("steel", hexc("#2b3447"), metal=0.9, rough=0.28, bump=0.2)
M_LIGHT = mat("lightsteel", hexc("#8b94a3"), metal=0.75, rough=0.38, bump=0.1)
M_CHROME = mat("chrome", hexc("#e5e7eb"), metal=1.0, rough=0.08)
M_COPPER = mat("copper", hexc("#b45309"), metal=1.0, rough=0.22)
M_RUBBER = mat("rubber", hexc("#111827"), rough=0.7)
M_RED = mat("redcable", hexc("#7f1d1d"), rough=0.6)
M_GLASS = mat("glass", hexc("#dbeafe"), rough=0.03, alpha=0.045)
E_ACC = emission("accent", ACCENT, 12)
E_TEAL = emission("teal", TEAL, 10)
E_WARM = emission("warm", hexc("#fff7ed"), 25)
E_WHITE = emission("white", (1, 1, 1), 40)

# --------------------------------------------------------------- helpers ----
def link(o):
    bpy.context.collection.objects.link(o)
    return o

def add(prim, loc, mat_=None, rot=(0, 0, 0), scale=(1, 1, 1), bevel=0.0, smooth=False, name=None, **kw):
    getattr(bpy.ops.mesh, f"primitive_{prim}_add")(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object
    o.scale = scale
    if name:
        o.name = name
    if mat_:
        o.data.materials.append(mat_)
    if bevel:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        md = o.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = 3
        md.limit_method = "ANGLE"
    if smooth:
        bpy.ops.object.shade_smooth()
    return o

def box(c3, s3, mat_, bevel=0.0, rotz=0.0):
    return add("cube", B(*c3), mat_, rot=(0, 0, rotz), scale=(s3[0] / 2, s3[2] / 2, s3[1] / 2), bevel=bevel)

def cyl(c3, r, h, mat_, verts=32, bevel=0.0, r2=None, rot=(0, 0, 0)):
    if r2 is not None:
        o = add("cone", B(*c3), mat_, rot=rot, vertices=verts, radius1=r2, radius2=r, depth=h)
    else:
        o = add("cylinder", B(*c3), mat_, rot=rot, vertices=verts, radius=r, depth=h)
    if bevel:
        md = o.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = 2
        md.limit_method = "ANGLE"
    return o

def torus(c3, R, r, mat_, rot=(0, 0, 0), maj=96, minr=12):
    return add("torus", B(*c3), mat_, rot=rot, major_radius=R, minor_radius=r, major_segments=maj, minor_segments=minr)

def tube(points3, r, mat_):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 4
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points3) - 1)
    for i, p in enumerate(points3):
        sp.points[i].co = (*B(*p), 1)
    sp.use_endpoint_u = True
    sp.order_u = 3
    o = link(bpy.data.objects.new("tube", cu))
    o.data.materials.append(mat_)
    return o

def cable(a, b, sag, r=0.04, n=3):
    for k in range(n):
        off = (k - (n - 1) / 2) * r * 2.3
        pts = [(a[0] + (b[0] - a[0]) * t + off, a[1] + (b[1] - a[1]) * t - math.sin(t * math.pi) * (sag + 0.05 * k), a[2] + (b[2] - a[2]) * t + off * 0.5) for t in np.linspace(0, 1, 10)]
        tube(pts, r, M_RED if k == 1 else M_RUBBER)

# ------------------------------------------------------------------ room -----
floor = add("circle", B(0, 0, 0), mat("floor", hexc("#0e131d"), metal=0.55, rough=0.28, tiles=0.7, bump=0.4), vertices=96, radius=17, fill_type="NGON")
wall = add("cylinder", B(0, 6, 0), None, vertices=96, radius=16, depth=12, end_fill_type="NOTHING")
mw = bpy.data.materials.new("wall")
mw.use_nodes = True
nt = mw.node_tree
p = nt.nodes["Principled BSDF"]
p.inputs["Base Color"].default_value = (*hexc("#0b0f19"), 1)
p.inputs["Roughness"].default_value = 0.6
p.inputs["Metallic"].default_value = 0.4
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(tc.outputs["UV"], sep.inputs[0])
mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 48
nt.links.new(sep.outputs["X"], mul.inputs[0])
fr = nt.nodes.new("ShaderNodeMath"); fr.operation = "FRACT"
nt.links.new(mul.outputs[0], fr.inputs[0])
gt = nt.nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.965
nt.links.new(fr.outputs[0], gt.inputs[0])
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position = 0.15; ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
e2 = ramp.color_ramp.elements.new(0.5); e2.color = (1, 1, 1, 1)
ramp.color_ramp.elements[1].position = 0.85; ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
nt.links.new(sep.outputs["Y"], ramp.inputs[0])
m2 = nt.nodes.new("ShaderNodeMath"); m2.operation = "MULTIPLY"
nt.links.new(gt.outputs[0], m2.inputs[0]); nt.links.new(ramp.outputs[0], m2.inputs[1])
m3 = nt.nodes.new("ShaderNodeMath"); m3.operation = "MULTIPLY"; m3.inputs[1].default_value = 8
nt.links.new(m2.outputs[0], m3.inputs[0])
p.inputs["Emission Color"].default_value = (*TEAL, 1)
nt.links.new(m3.outputs[0], p.inputs["Emission Strength"])
wall.data.materials.append(mw)

# pillars with service panels
for k in range(24):
    a = k / 24 * math.tau
    x, z = math.cos(a) * 15.5, math.sin(a) * 15.5
    o = box((x, 6, z), (0.7, 12, 0.6), M_DARK, bevel=0.03)
    o.rotation_euler[2] = -a + math.pi / 2
    for j in range(3):
        lx, lz = math.cos(a) * 15.15, math.sin(a) * 15.15
        e = box((lx, 1.5 + j * 0.15, lz), (0.12, 0.05, 0.02), E_ACC if (k + j) % 3 else E_TEAL)
        e.rotation_euler[2] = -a + math.pi / 2

# catwalk
torus((0, 4.55, 0), 12.5, 0.08, M_STEEL)
torus((0, 5.15, 0), 12.55, 0.03, M_CHROME, minr=8)
torus((0, 5.65, 0), 12.55, 0.03, M_CHROME, minr=8)
torus((0, 4.45, 0), 12.48, 0.02, E_ACC, minr=6)
cw = add("circle", B(0, 4.6, 0), mat("grate", hexc("#1b2130"), metal=0.7, rough=0.45, tiles=6, bump=0.6), vertices=96, radius=14.1, fill_type="NGON")
for k in range(48):
    a = k / 48 * math.tau
    cyl((math.cos(a) * 12.55, 5.13, math.sin(a) * 12.55), 0.025, 1.06, M_CHROME, verts=8)

# ceiling truss + lamps + spot beams
for h in (9.0, 8.4):
    for rr in (6.75, 7.25):
        torus((0, h, 0), rr, 0.05, M_STEEL, minr=8)
for k in range(36):
    a1, a2 = k / 36 * math.tau, (k + 0.5) / 36 * math.tau
    p1, p2 = B(math.cos(a1) * 7, 9, math.sin(a1) * 7), B(math.cos(a2) * 7, 8.4, math.sin(a2) * 7)
    d = p2 - p1
    o = add("cylinder", (p1 + p2) / 2, M_STEEL, vertices=6, radius=0.025, depth=d.length)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
for k in range(12):
    a = k / 12 * math.tau
    x, z = math.cos(a) * 7, math.sin(a) * 7
    cyl((x, 8.15, z), 0.14, 0.3, M_DARK, r2=0.22)
    add("circle", B(x, 7.99, z), E_WARM, vertices=24, radius=0.17, fill_type="NGON")
    if k % 2 == 0:
        bpy.ops.object.light_add(type="SPOT", location=B(x, 7.95, z))
        L = bpy.context.active_object
        L.data.energy = 900
        L.data.spot_size = math.radians(32)
        L.data.spot_blend = 0.6
        L.data.color = hexc("#ffe4c4")
        L.data.shadow_soft_size = 0.15
        # aim slightly toward the centre
        tgt = B(x * 0.55, 0, z * 0.55)
        L.rotation_mode = "QUATERNION"
        L.rotation_quaternion = Vector((0, 0, -1)).rotation_difference((tgt - L.location).normalized())

# floor light rings + hazard ring
torus((0, 0.01, 0), 2.6, 0.012, E_TEAL, minr=6)
torus((0, 0.01, 0), 3.2, 0.012, E_ACC, minr=6)
hz = bpy.data.materials.new("hazard")
hz.use_nodes = True
nt = hz.node_tree
p = nt.nodes["Principled BSDF"]
wv = nt.nodes.new("ShaderNodeTexWave")
wv.inputs["Scale"].default_value = 18
wv.wave_profile = "SAW"
wv.bands_direction = "DIAGONAL"
cr = nt.nodes.new("ShaderNodeValToRGB")
cr.color_ramp.interpolation = "CONSTANT"
cr.color_ramp.elements[0].color = (*hexc("#facc15"), 1)
cr.color_ramp.elements[1].position = 0.5
cr.color_ramp.elements[1].color = (*hexc("#111827"), 1)
nt.links.new(wv.outputs["Fac"], cr.inputs[0])
nt.links.new(cr.outputs[0], p.inputs["Base Color"])
p.inputs["Roughness"].default_value = 0.55
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=2.3, fill_type="NOTHING", location=B(0, 0.006, 0))
ring = bpy.context.active_object
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.extrude_region_shrink_fatten(TRANSFORM_OT_shrink_fatten={"value": 0.25})
bpy.ops.object.mode_set(mode="OBJECT")
ring.data.materials.append(hz)

# ---------------------------------------------------------------- chamber ----
cyl((0, 0.12, 0), 1.85, 0.24, M_DARK, verts=8, r2=2.0, bevel=0.02)
cyl((0, 0.3, 0), 1.6, 0.14, M_STEEL, verts=8, r2=1.72, bevel=0.015)
torus((0, 0.375, 0), 1.62, 0.018, E_ACC, rot=(0, 0, math.pi / 8), maj=8, minr=6)
for k in range(8):
    a = k / 8 * math.tau + math.pi / 8
    fx, fz = math.sin(a), math.cos(a)
    for v in range(3):
        o = box((fx * 1.84, 0.07 + v * 0.05, fz * 1.84), (0.55, 0.018, 0.03), M_RUBBER)
        o.rotation_euler[2] = -a
    o = box((fx * 1.95, 0.2, fz * 1.95), (0.12, 0.03, 0.012), E_ACC)
    o.rotation_euler[2] = -a
    for s in (-0.5, 0.5):
        cyl((fx * 1.42 + fz * s, 0.385, fz * 1.42 - fx * s), 0.03, 0.03, M_CHROME, verts=6)
for sx in (-1, 1):
    for sz in (-1, 1):
        box((sx * 1.18, 1.9, sz * 0.32), (0.1, 3.0, 0.1), M_STEEL, bevel=0.02)
box((0, 3.42, 0), (3.2, 0.32, 0.86), M_DARK, bevel=0.04)
box((0, 0.5, 0), (3.1, 0.14, 0.8), M_DARK, bevel=0.03)
for k in range(10):
    cyl((-1.5 + (k % 5) * 0.06 + (0 if k < 5 else 2.76), 3.42 + (0.07 if k % 2 else -0.07), 0.435), 0.018, 0.02, M_CHROME, verts=6, rot=(math.pi / 2, 0, 0))
cyl((0, 3.9, 0), 0.18, 0.7, M_STEEL, r2=0.24)
torus((0, 3.75, 0), 0.26, 0.03, E_ACC, minr=8)
box((0, 1.95, -0.12), (2.16, 2.16, 0.04), M_RUBBER)
# side service modules with pipes
for sx in (-1, 1):
    box((sx * 1.42, 1.95, 0), (0.32, 2.2, 0.62), M_DARK, bevel=0.02)
    box((sx * 1.585, 2.4, 0), (0.01, 0.3, 0.46), E_TEAL if sx > 0 else E_ACC)
    for k in range(5):
        box((sx * 1.585, 1.85 - k * 0.1, 0.12), (0.01, 0.035, 0.16), E_TEAL if k % 2 else M_RUBBER)
    for z, m_ in ((-0.2, M_CHROME), (0.2, M_COPPER)):
        cyl((sx * 1.62, 1.95, z), 0.045, 2.6, m_, verts=16)
    for y in (1.05, 1.95, 2.85):
        box((sx * 1.62, y, 0), (0.1, 0.06, 0.52), M_STEEL)
cable((-0.15, 4.2, 0), (-4.8, 8.4, -5.0), 1.0)
cable((0.15, 4.2, 0), (5.2, 8.4, -4.6), 1.2)
# glass panes
for z in (0.36, -0.36):
    o = add("plane", B(0, 1.95, z), M_GLASS, rot=(math.pi / 2, 0, 0), scale=(1.13, 1.45, 1))
# header text + step counter
FONT = None
for fp in ("/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf"):
    if os.path.exists(fp):
        FONT = bpy.data.fonts.load(fp)
        break
def text(body, loc3, size, mat_):
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body = body
    if FONT:
        cu.font = FONT
    cu.size = size
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = 0.004
    o = link(bpy.data.objects.new("txt", cu))
    o.location = B(*loc3)
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.data.materials.append(mat_)
    return o
box((0, 3.42, 0.432), (1.6, 0.22, 0.01), mat("screen", (0.005, 0.007, 0.015), rough=0.2))
counter = text("BƯỚC 00 / 30", (0.1, 3.42, 0.44), 0.13, E_TEAL)
text("DIFFUSION", (-1.15, 3.42, 0.44), 0.07, mat("label", hexc("#cbd5e1"), rough=0.4))
bpy.ops.object.light_add(type="POINT", location=B(0, 1.9, 1.3))
chamber_light = bpy.context.active_object
chamber_light.data.color = hexc("#ffd9b0")
chamber_light.data.shadow_soft_size = 0.4
try:
    chamber_light.data.volume_factor = 0.15
except Exception:
    pass

# ------------------------------------------------------------ voxel canvas ----
GRID = 56
TARGET = np.load(os.path.join(ROOT, "target56.npy"))  # (GRID, GRID, 3) linear, row 0 = top
SIZE = 2.0
S = SIZE / GRID
N = GRID * GRID
corner = np.array([[x, y, z] for x in (-0.5, 0.5) for y in (-0.5, 0.5) for z in (-0.5, 0.5)], dtype=np.float32)
faces_local = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
me = bpy.data.meshes.new("voxels")
verts = np.zeros((N * 8, 3), dtype=np.float32)
faces = [tuple(i * 8 + v for v in f) for i in range(N) for f in faces_local]
me.from_pydata(verts.tolist(), [], faces)
col = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
vox = link(bpy.data.objects.new("voxels", me))
vm = bpy.data.materials.new("vox")
vm.use_nodes = True
nt = vm.node_tree
p = nt.nodes["Principled BSDF"]
at = nt.nodes.new("ShaderNodeAttribute")
at.attribute_name = "Col"
nt.links.new(at.outputs["Color"], p.inputs["Base Color"])
nt.links.new(at.outputs["Color"], p.inputs["Emission Color"])
p.inputs["Emission Strength"].default_value = 0.35
p.inputs["Roughness"].default_value = 0.35
p.inputs["Coat Weight"].default_value = 0.4
vox.data.materials.append(vm)
bv = vox.modifiers.new("bev", "BEVEL")
bv.width = S * 0.12
bv.segments = 2
bv.limit_method = "ANGLE"

gx, gy = np.meshgrid(np.arange(GRID), np.arange(GRID))
gx, gy = gx.ravel(), gy.ravel()
rng0 = np.random.default_rng(7)
THR = rng0.random(N) * 0.35
NS = rng0.random(N)
TGT = TARGET.reshape(N, 3)

def hsl2rgb(h, s, l):
    c = (1 - np.abs(2 * l - 1)) * s
    hp = h * 6
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(h)
    idx = hp.astype(int) % 6
    r = np.choose(idx, [c, x, z, z, x, c]); g = np.choose(idx, [x, c, c, x, z, z]); b = np.choose(idx, [z, z, x, c, c, x])
    m = l - c / 2
    rgb = np.stack([r + m, g + m, b + m], 1)
    return np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)

CANVAS_C = B(0, 1.95, 0)

def canvas_t(f):
    """f = local frame index (0-based)."""
    if f < SEG5:
        u = min(1, f / SEG5 * 1.1)
        e = 2 * u * u if u < 0.5 else 1 - (-2 * u + 2) ** 2 / 2
        return 0.62 * e
    u = min(1, (f - SEG5) / SEG6 * 1.1)
    e = 2 * u * u if u < 0.5 else 1 - (-2 * u + 2) ** 2 / 2
    return 0.62 + 0.38 * e

def update_voxels(f):
    t = canvas_t(f)
    gf = G0 + f
    fk = gf // 3
    r = np.random.default_rng(fk)
    hue, lig, rz, rx, ry = r.random(N), r.random(N), r.random(N), r.random(N), r.random(N)
    local = np.clip((t - THR) / 0.65, 0, 1)
    e = local * local * (3 - 2 * local)
    noise = hsl2rgb(hue, np.full(N, 0.75), 0.25 + lig * 0.55)
    c = TGT * e[:, None] + noise * (1 - e[:, None])
    ie = 1 - e
    sc_ = S * (0.9 - ie * 0.15 * NS)
    sz = S * (0.6 + ie * 1.2)
    ax, ay = ie * (rx - 0.5) * 0.8, ie * (ry - 0.5) * 0.8
    pos = np.stack([(gx - GRID / 2 + 0.5) * S, ie * (rz - 0.3) * 0.45, (GRID / 2 - gy - 0.5) * S], 1)  # blender local: x, y(depth, -z3), z up
    pos[:, 1] *= -1
    # rotate each voxel's corners (Rx then Ry in three space ≈ tilt in blender x/z)
    cx_, sx_ = np.cos(ax), np.sin(ax)
    cy_, sy_ = np.cos(ay), np.sin(ay)
    loc = corner[None, :, :] * np.stack([sc_, sz, sc_], 1)[:, None, :]  # x width, y depth, z height
    x, y, z = loc[..., 0], loc[..., 1], loc[..., 2]
    y2, z2 = y * cx_[:, None] - z * sx_[:, None], y * sx_[:, None] + z * cx_[:, None]
    x3, y3 = x * cy_[:, None] + y2 * sy_[:, None], -x * sy_[:, None] + y2 * cy_[:, None]
    v = np.stack([x3, y3, z2], -1) + pos[:, None, :] + np.array(CANVAS_C, dtype=np.float32)
    me.vertices.foreach_set("co", v.reshape(-1).astype(np.float32))
    cc = np.concatenate([c, np.ones((N, 1))], 1)
    col.data.foreach_set("color", np.repeat(cc, 8, 0).reshape(-1).astype(np.float32))
    me.update()
    step = round(t * 30)
    counter.data.body = f"BƯỚC {step:02d} / 30"
    chamber_light.data.energy = 120 + 280 * t

# scan line
scan = box((0, 1.95, 0.2), (2.1, 0.012, 0.01), E_WHITE)

# -------------------------------------------------------------- robot arms ----
H0, L1, L2, TOOL = 0.95, 1.4, 1.05, 0.32

def build_arm(sx):
    root = link(bpy.data.objects.new(f"arm{sx}", None))
    root.location = B(sx * 2.25, 0, 1.45)
    parts = {}
    def part(obj, parent):
        obj.parent = parent
        return obj
    # static base
    for o in (cyl((sx * 2.25, 0.08, 1.45), 0.42, 0.16, M_DARK, r2=0.48, bevel=0.01),):
        pass
    torus((sx * 2.25, 0.17, 1.45), 0.3, 0.012, E_ACC, maj=48, minr=6)
    yaw = link(bpy.data.objects.new("yaw", None)); yaw.parent = root
    def child_mesh(prim, parent, loc, mat_, rot=(0, 0, 0), scale=(1, 1, 1), bevel=0.0, **kw):
        o = add(prim, (0, 0, 0), mat_, rot=rot, scale=scale, bevel=bevel, **kw)
        o.parent = parent
        o.location = loc
        return o
    child_mesh("cylinder", yaw, (0, 0, 0.45), M_LIGHT, vertices=24, radius=0.27, depth=0.55)
    child_mesh("cube", yaw, (0, -0.27, 0.45), M_RUBBER, scale=(0.09, 0.03, 0.15))
    sh = link(bpy.data.objects.new("shoulder", None)); sh.parent = yaw; sh.location = (0, 0, H0)
    child_mesh("cylinder", sh, (0, 0, 0), M_STEEL, rot=(0, math.pi / 2, 0), vertices=24, radius=0.2, depth=0.46)
    for s in (-1, 1):
        child_mesh("cylinder", sh, (s * 0.235, 0, 0), E_ACC, rot=(0, math.pi / 2, 0), vertices=24, radius=0.13, depth=0.02)
    child_mesh("cube", sh, (0, 0, L1 / 2), M_LIGHT, scale=(0.12, 0.11, L1 / 2), bevel=0.06)
    child_mesh("cube", sh, (0.125, 0, L1 / 2), E_ACC, scale=(0.006, 0.04, L1 * 0.35))
    el = link(bpy.data.objects.new("elbow", None)); el.parent = sh; el.location = (0, 0, L1)
    child_mesh("cylinder", el, (0, 0, 0), M_STEEL, rot=(0, math.pi / 2, 0), vertices=24, radius=0.16, depth=0.36)
    child_mesh("cube", el, (0, 0, L2 / 2), M_LIGHT, scale=(0.09, 0.085, L2 / 2), bevel=0.05)
    child_mesh("cube", el, (0.095, 0, L2 / 2), E_ACC, scale=(0.005, 0.03, L2 * 0.3))
    child_mesh("cylinder", el, (0, 0, L2), M_STEEL, vertices=20, radius=0.12, depth=0.12)
    child_mesh("cone", el, (0, 0, L2 + 0.15), M_CHROME, vertices=20, radius1=0.1, radius2=0.07, depth=0.2)
    tipm = emission(f"tip{sx}", ACCENT, 30)
    child_mesh("uv_sphere", el, (0, 0, L2 + 0.27), tipm, segments=16, ring_count=8, radius=0.05)
    laser = add("cylinder", (0, 0, 0), emission(f"laser{sx}", (1, 0.85, 0.95), 60), vertices=8, radius=0.013, depth=1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for v_ in laser.data.vertices:
        v_.co.z += 0.5
    halo = add("cylinder", (0, 0, 0), emission(f"halo{sx}", ACCENT, 6), vertices=12, radius=0.045, depth=1)
    for v_ in halo.data.vertices:
        v_.co.z += 0.5
    halo.parent = laser
    spark = add("uv_sphere", (0, 0, 0), emission(f"spark{sx}", (1, 0.9, 0.8), 80), segments=12, ring_count=6, radius=0.03)
    bpy.ops.object.light_add(type="POINT", location=(0, 0, 0))
    sl = bpy.context.active_object
    sl.data.color = ACCENT
    sl.data.shadow_soft_size = 0.05
    return dict(root=root, yaw=yaw, sh=sh, el=el, laser=laser, spark=spark, sl=sl, sx=sx)

ARMS = [build_arm(-1), build_arm(1)]

def arm_pose(arm, f):
    sx = arm["sx"]
    gf = G0 + f
    w = gf * 0.035 + (1.7 if sx > 0 else 0)
    tgt = (sx * (0.35 + 0.3 * math.sin(w)), 1.95 + 0.65 * math.sin(w * 1.3 + sx), 0.75)
    aim = (tgt[0] * 0.8, tgt[1] - 0.1, 0.12)
    base = (sx * 2.25, 0, 1.45)
    dx, dz = tgt[0] - base[0], tgt[2] - base[2]
    r = max(0.2, math.hypot(dx, dz) - TOOL * 0.2)
    z = tgt[1] - base[1] - H0
    D = min(L1 + L2 - 0.01, math.hypot(r, z))
    a2 = math.acos(max(-1, min(1, (D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2))))
    a1 = math.atan2(r, z) - math.atan2(L2 * math.sin(a2), L1 + L2 * math.cos(a2))
    # three: yaw atan2(dx,dz) about y; blender: direction (dx, -dz) → yaw about z so local +Y points there
    bdx, bdy = dx, -dz
    arm["yaw"].rotation_euler = (0, 0, math.atan2(-bdx, bdy))
    arm["sh"].rotation_euler = (-a1, 0, 0)
    arm["el"].rotation_euler = (-a2, 0, 0)
    tipR = L1 * math.sin(a1) + (L2 + TOOL) * math.sin(a1 + a2)
    tipY = H0 + L1 * math.cos(a1) + (L2 + TOOL) * math.cos(a1 + a2)
    yaw3 = math.atan2(dx, dz)
    tip = B(base[0] + math.sin(yaw3) * tipR, tipY, base[2] + math.cos(yaw3) * tipR)
    hit = B(*aim)
    d = hit - tip
    las = arm["laser"]
    las.location = tip
    las.rotation_mode = "QUATERNION"
    las.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    flick = 0.8 + 0.2 * math.sin(gf * 0.6)
    las.scale = (flick, flick, d.length)
    arm["spark"].location = hit
    arm["spark"].scale = (1 + 0.4 * math.sin(gf * 0.9),) * 3
    arm["sl"].location = hit + Vector((0, -0.15, 0))
    arm["sl"].data.energy = 25 * flick

# ------------------------------------------------- background zones (depth) ----
def rack(c3, rot):
    grp = link(bpy.data.objects.new("rack", None))
    grp.location = B(*c3)
    grp.rotation_euler = (0, 0, rot)
    rng = np.random.default_rng(int(abs(c3[0] * 10)))
    def ch(o):
        o.parent = grp
        return o
    o = add("cube", (0, 0.12, 2.2), M_DARK, scale=(0.6, 0.04, 2.2)); ch(o)
    for sx in (-0.62, 0.62):
        ch(add("cube", (sx, 0, 2.2), M_STEEL, scale=(0.035, 0.17, 2.25)))
    for row in range(7):
        ch(add("cube", (0, 0, 0.31 + row * 0.6), M_STEEL, scale=(0.59, 0.15, 0.015)))
        ch(add("cube", (0, -0.17, 0.33 + row * 0.6), E_ACC, scale=(0.59, 0.005, 0.006)))
        for k in range(5):
            m_ = bpy.data.materials.get(f"photo{(row * 5 + k) % 8}")
            if m_ is None:
                hue = ((row * 5 + k) % 8) / 8
                m_ = emission(f"photo{(row * 5 + k) % 8}", tuple(hsl2rgb(np.array([hue]), np.array([0.6]), np.array([0.55]))[0]), 2.5)
            ch(add("plane", (-0.44 + k * 0.22, -0.04, 0.55 + row * 0.6), m_, rot=(math.pi / 2 - 0.08, 0, 0), scale=(0.095, 0.115, 1)))
    ch(add("cube", (0, -0.05, 4.5), M_DARK, scale=(0.68, 0.22, 0.07)))
    ch(add("cube", (0, -0.2, 4.42), E_WARM, scale=(0.55, 0.03, 0.015)))
for x in (-1.4, 0, 1.4):
    rack((-5.2 + x, 0, -3.6 - 0.4 - abs(x) * 0.25), -x * 0.25)
# console silhouette
cons = link(bpy.data.objects.new("console", None))
cons.location = B(5.0, 0, -3.0)
cons.rotation_euler = (0, 0, 0.55)
for o in (add("cube", (0, 0, 0.82), M_STEEL, scale=(1.1, 0.47, 0.04), bevel=0.02),
          add("cube", (0, 0.15, 0.42), M_DARK, scale=(1.0, 0.25, 0.39)),
          add("cube", (0, 0.25, 1.55), M_RUBBER, rot=(0.18, 0, 0), scale=(0.97, 0.03, 0.59)),
          add("plane", (0, 0.215, 1.55), emission("cscreen", hexc("#1e3a8a"), 3), rot=(math.pi / 2 + 0.18, 0, 0), scale=(0.92, 0.54, 1))):
    o.parent = cons

# dust motes
rngd = np.random.default_rng(3)
E_DUST = emission("dust", hexc("#fde7c7"), 6)
DUST = []
for i in range(140):
    a, rr = rngd.random() * math.tau, (1.6 + rngd.random() * 2.2) if i % 2 else (9.5 + rngd.random() * 4)
    o = add("ico_sphere", B(math.cos(a) * rr, 0.3 + rngd.random() * 7, math.sin(a) * rr), E_DUST, subdivisions=1, radius=0.012 + rngd.random() * 0.012)
    DUST.append((o, o.location.copy(), rngd.random() * 7))

# ---------------------------------------------------------------- lights ----
def area(loc3, energy, color, size, aim3=(0, 1.9, 0)):
    bpy.ops.object.light_add(type="AREA", location=B(*loc3))
    L = bpy.context.active_object
    L.data.energy = energy
    L.data.color = color
    L.data.size = size
    L.rotation_mode = "QUATERNION"
    L.rotation_quaternion = Vector((0, 0, -1)).rotation_difference((B(*aim3) - L.location).normalized())
    return L
area((-5, 9, 6), 1800, hexc("#ffe2c4"), 4)     # key
area((3, 5, -9), 1400, TEAL, 5)                  # rim
area((6, 1.5, 4), 350, ACCENT, 3)                # fill

# ---------------------------------------------------------------- camera ----
cam_data = bpy.data.cameras.new("cam")
cam_data.sensor_fit = "VERTICAL"
cam_data.angle_y = math.radians(40)
cam_data.clip_start = 0.05
cam_data.clip_end = 200
cam = link(bpy.data.objects.new("cam", cam_data))
sc.camera = cam
look = link(bpy.data.objects.new("look", None))
tr = cam.constraints.new("TRACK_TO")
tr.target = look
tr.track_axis = "TRACK_NEGATIVE_Z"
tr.up_axis = "UP_Y"
cam_data.dof.use_dof = True
cam_data.dof.focus_object = look
cam_data.dof.aperture_fstop = 2.4
cam_data.dof.aperture_blades = 7

def orbit(r, ang, h, lk=(0, 1.95, 0)):
    return (math.sin(ang) * r, h, math.cos(ang) * r), lk

def ease_cubic(t):
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2

def cam_at(f):
    def lerp(a, b, t):
        return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
    if f < SEG5:
        u = f / SEG5
        (pa, la), (pb, lb) = orbit(7.6, -0.6, 2.9), orbit(6.8, 0.4, 2.5)
        pos, lk = lerp(pa, pb, u), lerp(la, lb, u)
    else:
        lf = f - SEG5
        u = lf / SEG6
        (pa, la), (pb, lb) = orbit(5.4, 0.75, 0.9, (0, 2.6, 0)), orbit(4.8, -0.45, 1.2, (0, 2.6, 0))
        pos, lk = lerp(pa, pb, u), lerp(la, lb, u)
        prevp, prevl = orbit(6.8, 0.4, 2.5)
        k = ease_cubic(min(1, lf / 32))
        arc = math.sin(k * math.pi) * 0.6
        pos = tuple(prevp[i] + (pos[i] - prevp[i]) * k + (arc if i == 1 else 0) for i in range(3))
        lk = tuple(prevl[i] + (lk[i] - prevl[i]) * k + (arc if i == 1 else 0) for i in range(3))
    gf = G0 + f
    pos = (pos[0] + math.sin(gf * 0.013) * 0.06, pos[1] + math.cos(gf * 0.011) * 0.04, pos[2])
    return pos, lk

# bake camera, arms, scan line, dust as keyframes (so motion blur sees the motion)
for fr in range(F0, F1 + 1):
    f = fr - 1
    p3, l3 = cam_at(f)
    cam.location = B(*p3); cam.keyframe_insert("location", frame=fr)
    look.location = B(*l3); look.keyframe_insert("location", frame=fr)
    for arm in ARMS:
        arm_pose(arm, f)
        for key in ("yaw", "sh", "el"):
            arm[key].keyframe_insert("rotation_euler", frame=fr)
        arm["laser"].keyframe_insert("location", frame=fr)
        arm["laser"].keyframe_insert("rotation_quaternion", frame=fr)
        arm["laser"].keyframe_insert("scale", frame=fr)
        arm["spark"].keyframe_insert("location", frame=fr)
        arm["spark"].keyframe_insert("scale", frame=fr)
        arm["sl"].keyframe_insert("location", frame=fr)
        arm["sl"].data.keyframe_insert("energy", frame=fr)
    gf = G0 + f
    scan.location = B(0, 1.95 + 1 - ((gf * 0.025) % 1) * 2, 0.2)
    scan.keyframe_insert("location", frame=fr)
    if fr % 10 == 1 or fr == F1:
        for o, base, ph in DUST:
            o.location = base + Vector((0, 0, ((gf * 0.004 + ph) % 7) - (base.z - 0.3) % 7 * 0))
            o.keyframe_insert("location", frame=fr)

def on_frame(scene, depsgraph=None):
    update_voxels(scene.frame_current - 1)

# (mesh edits made inside frame handlers are not seen by the animation render,
#  so frames are rendered one by one below with an explicit update)

# ------------------------------------------------------------- compositor ----
try:
    try:
        tree = bpy.data.node_groups.new("Comp", "CompositorNodeTree")
        sc.compositing_node_group = tree
        rl = tree.nodes.new("CompositorNodeRLayers")
        out = tree.nodes.new("NodeGroupOutput")
        tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    except Exception:
        sc.use_nodes = True
        tree = sc.node_tree
        rl = tree.nodes["Render Layers"]
        out = tree.nodes["Composite"]
    gl = tree.nodes.new("CompositorNodeGlare")
    for k, v in (("glare_type", "BLOOM"), ("quality", "HIGH"), ("threshold", 1.2), ("size", 7), ("mix", -0.6)):
        try:
            setattr(gl, k, v)
        except Exception:
            pass
    for name, v in (("Type", "Bloom"), ("Threshold", 1.2), ("Strength", 0.6), ("Size", 0.6), ("Quality", "High")):
        if name in gl.inputs:
            try:
                gl.inputs[name].default_value = v
            except Exception as e:
                print("glare in", name, e)
    tree.links.new(rl.outputs["Image"], gl.inputs["Image"])
    tree.links.new(gl.outputs["Image"], out.inputs[0])
    print("compositor ok")
except Exception as e:
    print("compositor skipped:", e)

os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "lab_pilot.blend"))
if os.environ.get("DRY"):
    sc.frame_set(200); update_voxels(199)
    import numpy as _np
    co = _np.zeros(len(me.vertices) * 3, dtype=_np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    print("VOX bounds", co.min(0), co.max(0), "handlers", bpy.app.handlers.frame_change_pre)
else:
    import time
    for fr in range(F0, F1 + 1):
        t0 = time.time()
        sc.frame_set(fr)
        update_voxels(fr - 1)
        sc.render.filepath = os.path.join(OUT, f"f{fr:04d}.png")
        bpy.ops.render.render(write_still=True)
        print(f"FRAME {fr} {time.time() - t0:.1f}s", flush=True)
