# SPDX-License-Identifier: GPL-3.0-or-later
# (Scripts that use Blender's Python API are GPL; the images they render are ours to use freely.)
#
# Builds the service van as a 3D model and renders it for the stage:
#   iso   transparent PNG at the stage's exact isometric angle (true isometric, orthographic), plus a
#         JSON sidecar with the pixel where the van's world origin lands and pixels per stage unit,
#         so Remotion can place it on the drawn town with screen(cam, x, y, 0)
#   hero  a 3/4 perspective close-up for inserts
#
# Run:  Blender -b -P video/blender/van.py -- --out DIR [--body 0.86,0.85,0.82] [--brand "NORTHSIDE PLUMBING"]
#        [--sub "HEATING | DRAINS | REPAIRS"] [--name ours] [--light day|night] [--views iso,hero] [--samples 96]
#
# Axes: Blender X = the stage's y, Blender Y = the stage's x (the stage projection is mirrored),
# 1 Blender unit = 10 stage units. The van spans stage x 0..72 (front at +x), y 0..30, like Van in assets.tsx.
import bpy, bmesh, json, math, os, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d):
    return argv[argv.index('--' + k) + 1] if '--' + k in argv else d
OUT = arg('out', '/tmp/van')
BODY = tuple(float(v) for v in arg('body', '0.86,0.85,0.82').split(','))
BRAND = arg('brand', 'NORTHSIDE PLUMBING')
SUB = arg('sub', 'HEATING | DRAINS | REPAIRS')
NAME = arg('name', 'ours')
LIGHT = arg('light', 'day')
VIEWS = arg('views', 'iso,hero').split(',')
SAMPLES = int(arg('samples', '96'))
HEADLIGHTS = float(arg('headlights', '1'))  # 0 for a parked van
PHONE = float(arg('phone', '0'))  # 0..1: a lit phone on the dashboard, seen through the windshield
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Base Contrast' if 'AgX - Base Contrast' in [l.name for l in []] else 'None'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = 'GPU'
except Exception as e:  # CPU is fine, just slower
    print('GPU not available:', e)

def material(name, color, rough=0.5, metal=0.0, coat=0.0, emit=None, strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    p = m.node_tree.nodes.get('Principled BSDF')
    def put(key, v):
        if key in p.inputs:
            p.inputs[key].default_value = v
    put('Base Color', (*color, 1))
    put('Roughness', rough)
    put('Metallic', metal)
    put('Coat Weight', coat)
    put('Coat Roughness', 0.06)
    if emit:
        put('Emission Color', (*emit, 1))
        put('Emission Strength', strength)
    return m

paint = material('paint', BODY, rough=0.34, coat=0.7)
glass = material('glass', (0.015, 0.018, 0.022), rough=0.04, coat=1.0)
rubber = material('rubber', (0.018, 0.018, 0.02), rough=0.82)
metal = material('rim', (0.62, 0.63, 0.65), rough=0.28, metal=1.0)
trim = material('trim', (0.035, 0.037, 0.04), rough=0.55)
ink = material('ink', tuple(c * 0.18 for c in BODY) if sum(BODY) > 1.2 else (0.86, 0.86, 0.84), rough=0.5)
night = LIGHT == 'night'
head = material('headlight', (0.9, 0.9, 0.85), rough=0.1, emit=(1.0, 0.92, 0.75), strength=(12.0 if night else 0.6) * HEADLIGHTS)
tail = material('taillight', (0.5, 0.03, 0.02), rough=0.2, emit=(1.0, 0.08, 0.04), strength=4.0 if night else 0.3)

def link(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj

def box(name, x0, x1, y0, y1, z0, z1, mat, bevel=0.03, seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.object
    o.name = name
    o.scale = (x1 - x0, y1 - y0, z1 - z0)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = seg
    return link(o, mat)

def smooth(o):
    try:
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    except Exception:
        pass

# ---------------------------------------------------------------- body: one side profile, extruded across
W0, W1 = 0.1, 2.9
profile = [(0.0, 0.45), (7.08, 0.45), (7.2, 0.85), (7.17, 1.7), (6.62, 1.92), (5.45, 3.04), (5.05, 3.2), (0.12, 3.2), (0.0, 3.08)]
mesh = bpy.data.meshes.new('body')
verts = [(W0, y, z) for y, z in profile] + [(W1, y, z) for y, z in profile]
n = len(profile)
faces = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
mesh.from_pydata(verts, [], faces)
bm = bmesh.new(); bm.from_mesh(mesh); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(mesh); bm.free()
body = bpy.data.objects.new('body', mesh)
scene.collection.objects.link(body)
link(body, paint)
# wheel wells
WHEELS = [1.35, 5.85]
for i, wy in enumerate(WHEELS):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.7, depth=4, location=(1.5, wy, 0.55), rotation=(0, math.radians(90), 0), vertices=48)
    c = bpy.context.object; c.name = f'well{i}'; c.hide_render = True; c.hide_viewport = True
    bo = body.modifiers.new(f'well{i}', 'BOOLEAN'); bo.object = c; bo.operation = 'DIFFERENCE'; bo.solver = 'EXACT'
bv = body.modifiers.new('bevel', 'BEVEL'); bv.width = 0.13; bv.segments = 5; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(25)
smooth(body)

# ---------------------------------------------------------------- glass
def quad_x(name, x, pts, mat, flip=False):
    m = bpy.data.meshes.new(name)
    v = [(x, y, z) for y, z in pts]
    m.from_pydata(v, [], [list(range(len(v)))[::-1] if flip else list(range(len(v)))])
    o = bpy.data.objects.new(name, m); scene.collection.objects.link(o)
    return link(o, glass if mat is None else mat)

# windshield on the slope, inset from the sides
a, b = Vector((0, 6.5, 2.04)), Vector((0, 5.5, 3.0))
nrm = Vector((0, 0.96 - 0.0, 0)); off = Vector((0, 0.035, 0.035))
ws = bpy.data.meshes.new('windshield')
ws.from_pydata([(0.32, a.y + 0.03, a.z + 0.03), (2.68, a.y + 0.03, a.z + 0.03), (2.68, b.y + 0.03, b.z + 0.03), (0.32, b.y + 0.03, b.z + 0.03)], [], [[0, 1, 2, 3]])
wo = bpy.data.objects.new('windshield', ws); scene.collection.objects.link(wo); link(wo, glass)
if PHONE > 0:
    # the phone's screen glow, low on the glass on the near side (the windshield is the cab's surface)
    lit = material('phone', (0.6, 0.75, 1.0), rough=0.2, emit=(0.62, 0.78, 1.0), strength=6.0 * PHONE)
    def on(t, x): return (x, a.y + (b.y - a.y) * t + 0.05, a.z + (b.z - a.z) * t + 0.05)
    pm = bpy.data.meshes.new('phone'); pm.from_pydata([on(0.08, 1.95), on(0.08, 2.35), on(0.32, 2.35), on(0.32, 1.95)], [], [[0, 1, 2, 3]])
    po = bpy.data.objects.new('phone', pm); scene.collection.objects.link(po); link(po, lit)
# cab side windows, both sides
win = [(5.2, 2.12), (6.36, 2.12), (5.5, 2.95), (5.2, 2.95)]
quad_x('win_r', W1 + 0.012, win, None)
quad_x('win_l', W0 - 0.012, win, None, flip=True)

# ---------------------------------------------------------------- wheels
for wy in WHEELS:
    for x, s in ((W0 + 0.18, -1), (W1 - 0.18, 1)):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.55, depth=0.42, location=(x, wy, 0.55), rotation=(0, math.radians(90), 0), vertices=48)
        t = bpy.context.object; link(t, rubber)
        bv = t.modifiers.new('bevel', 'BEVEL'); bv.width = 0.08; bv.segments = 4; smooth(t)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.31, depth=0.06, location=(x + s * 0.2, wy, 0.55), rotation=(0, math.radians(90), 0), vertices=32)
        r = bpy.context.object; link(r, metal)
        bv = r.modifiers.new('bevel', 'BEVEL'); bv.width = 0.02; bv.segments = 2; smooth(r)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.09, depth=0.08, location=(x + s * 0.23, wy, 0.55), rotation=(0, math.radians(90), 0), vertices=16)
        link(bpy.context.object, trim)

# ---------------------------------------------------------------- trim: bumpers, grille, lights, mirrors, handles, seams, rack
box('bumper_f', 0.04, 2.96, 7.06, 7.34, 0.36, 0.86, trim, 0.07)
box('bumper_r', 0.04, 2.96, -0.16, 0.06, 0.36, 0.8, trim, 0.06)
box('grille', 0.85, 2.15, 7.12, 7.2, 1.0, 1.5, trim, 0.03)
for x0 in (0.22, 2.24):
    box('headlight', x0, x0 + 0.54, 7.12, 7.21, 1.12, 1.45, head, 0.04)
for x0 in (0.14, 2.68):
    box('taillight', x0, x0 + 0.18, -0.03, 0.02, 2.0, 2.85, tail, 0.02)
for x, s in ((W1, 1), (W0, -1)):
    box('mirror_arm', min(x, x + s * 0.24), max(x, x + s * 0.24), 6.28, 6.34, 2.1, 2.16, trim, 0.01)
    box('mirror', min(x + s * 0.16, x + s * 0.34), max(x + s * 0.16, x + s * 0.34), 6.22, 6.36, 2.02, 2.5, trim, 0.04)
seam = material('seam', tuple(c * 0.45 for c in BODY), rough=0.6)
for y in (2.35, 4.05, 5.12):
    box('seam', W1 - 0.01, W1 + 0.012, y - 0.012, y + 0.012, 0.6, 3.02, seam, 0)
box('cabseam', W1 - 0.01, W1 + 0.012, 6.38, 6.4, 0.6, 1.95, seam, 0)
for y in (3.85, 6.1):
    box('handle', W1, W1 + 0.05, y - 0.18, y, 1.62, 1.72, trim, 0.015)
box('step', W1 - 0.2, W1 + 0.08, 2.4, 4.0, 0.34, 0.42, trim, 0.02)
for x in (0.55, 2.45):
    box('rail', x - 0.04, x + 0.04, 0.4, 4.8, 3.24, 3.36, trim, 0.02)
for y in (0.8, 2.4, 4.0):
    box('bar', 0.5, 2.5, y - 0.04, y + 0.04, 3.36, 3.42, trim, 0.015)

# ---------------------------------------------------------------- lettering on the near side
def text(body_text, size, y, z, mat, bold=True):
    bpy.ops.object.text_add(location=(W1 + 0.015, y, z), rotation=(math.radians(90), 0, math.radians(90)))
    t = bpy.context.object
    t.data.body = body_text; t.data.size = size; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'
    t.data.extrude = 0.004
    if bold:
        t.data.offset = 0.004
    return link(t, mat)
# empty --brand/--sub render a blank side: the stage then letters it, so any business name works
if BRAND:
    text(BRAND, 0.36, 2.55, 2.35, ink)
if SUB:
    text(SUB, 0.17, 2.55, 1.85, ink, bold=False)
box('stripe', W1 - 0.005, W1 + 0.01, 0.15, 5.0, 1.45, 1.53, ink, 0)

# ---------------------------------------------------------------- ground (shadow only) and light
bpy.ops.mesh.primitive_plane_add(size=60, location=(1.5, 3.6, 0))
ground = bpy.context.object
ground.is_shadow_catcher = True

world = bpy.data.worlds.new('world'); scene.world = world
try:
    world.use_nodes = True
except Exception:
    pass
bg = world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value = (0.42, 0.45, 0.5, 1) if not night else (0.08, 0.1, 0.14, 1)
bg.inputs['Strength'].default_value = 0.35 if not night else 0.12

def area(name, loc, power, size, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size; d.color = color
    o = bpy.data.objects.new(name, d); scene.collection.objects.link(o); o.location = loc
    tgt = bpy.data.objects.new(name + '_t', None); scene.collection.objects.link(tgt); tgt.location = (1.5, 3.6, 1.4)
    c = o.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    return o
# key from above and the near (+X) side, matching the stage's light (top brightest, near side next)
if night:
    area('key', (5, 2, 12), 900, 6, (0.75, 0.82, 1.0))
    area('rim', (-6, -4, 7), 500, 4, (0.6, 0.7, 1.0))
    area('street', (-5, -3, 6), 350, 3, (1.0, 0.75, 0.45))
else:
    area('key', (7, 1, 11), 2200, 7)
    area('fill', (2, 12, 4), 450, 6, (0.9, 0.93, 1.0))
    area('rim', (-6, -5, 8), 900, 4)

# ---------------------------------------------------------------- cameras
center = Vector((1.5, 3.6, 1.6))
def render(cam_obj, w, h, path):
    scene.camera = cam_obj
    scene.render.resolution_x = w; scene.render.resolution_y = h
    scene.render.filepath = path
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    bpy.ops.render.render(write_still=True)

if 'iso' in VIEWS:
    cd = bpy.data.cameras.new('iso'); cd.type = 'ORTHO'; cd.ortho_scale = 10.0
    cam = bpy.data.objects.new('iso', cd); scene.collection.objects.link(cam)
    d = Vector((1, 1, 1)).normalized() * 40
    cam.location = center + d
    cam.rotation_euler = (center - cam.location).to_track_quat('-Z', 'Y').to_euler()
    W = H = 1600
    bpy.context.view_layer.update()
    u = world_to_camera_view(scene, cam, Vector((0, 0, 0)))
    scene.render.resolution_x = W; scene.render.resolution_y = H
    u = world_to_camera_view(scene, cam, Vector((0, 0, 0)))
    px_per_bu = W / cd.ortho_scale * math.sqrt(2 / 3)
    meta = {'width': W, 'height': H, 'anchor': [u.x * W, (1 - u.y) * H], 'pxPerUnit': px_per_bu / 10, 'light': LIGHT}
    render(cam, W, H, os.path.join(OUT, f'van-{NAME}-{LIGHT}-iso.png'))
    json.dump(meta, open(os.path.join(OUT, f'van-{NAME}-{LIGHT}-iso.json'), 'w'), indent=2)

if 'hero' in VIEWS:
    cd = bpy.data.cameras.new('hero'); cd.lens = 55
    cam = bpy.data.objects.new('hero', cd); scene.collection.objects.link(cam)
    cam.location = (11.5, 15.5, 4.2)
    look = Vector((1.5, 4.2, 1.45))
    cam.rotation_euler = (look - cam.location).to_track_quat('-Z', 'Y').to_euler()
    render(cam, 1080, 1080, os.path.join(OUT, f'van-{NAME}-{LIGHT}-hero.png'))
print('done', OUT)
