"""
AR-15 Codex: procedural, visual-only AR-15 carbine model for an educational site.

External silhouette modelling only. Internal parts (bolt carrier, bolt, buffer,
action spring, gas tube, trigger group) are simplified representative shapes at
plausible size and position so the site can explode them out. Nothing here is a
manufacturing drawing: dimensions are approximate and rounded for appearance.

Blender coordinates: +X = muzzle, +Z = up, +Y = rifle's left side (right side = -Y).
glTF export with +Y up maps Blender Z -> glTF Y, Blender -Y -> glTF +Z, so the
right (ejection port) side faces a default three.js camera at +Z.

Run headless:
  blender --background --factory-startup --python build_ar15.py
Writes blender/done.txt (status + log) or blender/error.txt (traceback).
"""
import bpy, bmesh, math, os, sys, time, json, traceback
from mathutils import Vector, Matrix

ROOT = os.environ.get("AR15_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLD = os.path.join(ROOT, "blender")
GLB = os.path.join(ROOT, "public", "models", "ar15.glb")
RENDERS = os.path.join(ROOT, "public", "renders")
DONE = os.path.join(BLD, "done.txt")
ERR = os.path.join(BLD, "error.txt")

# Allow partial runs from the command line: -- --no-render
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DO_RENDER = "--no-render" not in ARGS

LOG = []


def log(*a):
    LOG.append(" ".join(str(x) for x in a))


BZ = 0.021          # bore axis height above the receiver parting line
TAU = math.tau
PART_NAMES = ["lower_receiver", "upper_receiver", "barrel", "gas_block", "gas_tube",
              "handguard", "muzzle_device", "bolt_carrier", "bolt", "charging_handle",
              "buffer_tube", "buffer", "action_spring", "stock", "pistol_grip",
              "trigger_group", "magazine", "rail_optic"]
MAT_NAMES = ["anodized", "parkerized", "polymer", "fde"]


# --------------------------------------------------------------------------- utils
def srgb_to_lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_lin(int(h[i:i + 2], 16)) for i in (0, 2, 4))


def scene():
    return bpy.context.scene


def link(ob):
    scene().collection.objects.link(ob)
    return ob


def obj_from_bm(name, bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return link(bpy.data.objects.new(name, me))


def _map(axis, a, u, v):
    """Map extrusion coordinate a and 2D profile (u, v) to 3D."""
    if axis == "Y":   # profile in XZ
        return (u, a, v)
    if axis == "X":   # profile in YZ
        return (a, u, v)
    return (u, v, a)  # 'Z': profile in XY


def prism(name, pts, a0, a1, axis="Y"):
    """Extrude a closed 2D polygon along an axis from a0 to a1."""
    bm = bmesh.new()
    n = len(pts)
    v0 = [bm.verts.new(_map(axis, a0, u, v)) for u, v in pts]
    v1 = [bm.verts.new(_map(axis, a1, u, v)) for u, v in pts]
    bm.faces.new(v0)
    bm.faces.new(v1[::-1])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((v0[i], v0[j], v1[j], v1[i]))
    return obj_from_bm(name, bm)


def box(name, x0, x1, y0, y1, z0, z1):
    return prism(name, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1, "Y")


def revolve(name, prof, seg=32, closed=False, cy=0.0, cz=BZ, phase=0.0, mat=None):
    """Lathe a (x, r) profile around an X-parallel axis through (cy, cz).
    closed=True: the profile is a closed loop (tube walls); r=0 points become poles."""
    bm = bmesh.new()
    rings = []
    for x, r in prof:
        if r < 1e-7:
            rings.append([bm.verts.new((x, 0.0, 0.0))])
        else:
            rings.append([bm.verts.new((x, r * math.cos(phase + TAU * i / seg),
                                        r * math.sin(phase + TAU * i / seg))) for i in range(seg)])
    n = len(rings)
    for k in range(n if closed else n - 1):
        a, b = rings[k], rings[(k + 1) % n]
        if len(a) == 1 and len(b) == 1:
            continue
        for i in range(seg):
            i2 = (i + 1) % seg
            if len(a) == 1:
                bm.faces.new((a[0], b[i2], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[i2], b[0]))
            else:
                bm.faces.new((a[i], a[i2], b[i2], b[i]))
    if not closed:
        if len(rings[0]) > 1:
            bm.faces.new(rings[0])
        if len(rings[-1]) > 1:
            bm.faces.new(rings[-1])
    m = Matrix.Translation((0.0, cy, cz))
    if mat is not None:
        m = mat
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts[:])
    return obj_from_bm(name, bm)


def loft(name, sections, cap=True):
    """Bridge a list of equal-length 3D loops."""
    bm = bmesh.new()
    rings = [[bm.verts.new(tuple(p)) for p in s] for s in sections]
    n = len(rings[0])
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1][::-1])
    return obj_from_bm(name, bm)


def rrect(w, h, r, seg=4):
    """Rounded rectangle centred at 0, returns list of (u, v)."""
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5)
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
               (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cy, a0 in corners:
        for s in range(seg + 1):
            a = math.radians(a0 + 90 * s / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def bevel(ob, width, segs=2, angle=40, clamp=True):
    m = ob.modifiers.new("bevel", "BEVEL")
    m.width = width
    m.segments = segs
    m.limit_method = "ANGLE"
    m.angle_limit = math.radians(angle)
    m.use_clamp_overlap = clamp
    try:
        m.miter_outer = "MITER_ARC"
    except Exception:
        pass
    return ob


CUTTERS = []


def cutter(ob):
    ob.hide_render = True
    ob.display_type = "WIRE"
    CUTTERS.append(ob)
    return ob


def boolean(ob, cut, op="DIFFERENCE", solver="EXACT"):
    m = ob.modifiers.new("bool", "BOOLEAN")
    m.operation = op
    m.object = cut
    try:
        m.solver = solver
    except Exception:
        pass
    return ob


def join_cutters(name, obs):
    """Merge several temp mesh objects into one cutter object."""
    bm = bmesh.new()
    for o in obs:
        me = o.data.copy()
        me.transform(o.matrix_world)
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return cutter(link(bpy.data.objects.new(name, me)))


def rot_about_x(ob, ang, cy=0.0, cz=BZ):
    m = Matrix.Translation((0, cy, cz)) @ Matrix.Rotation(ang, 4, "X") @ Matrix.Translation((0, -cy, -cz))
    ob.data.transform(m)
    return ob


# --------------------------------------------------------------------------- parts registry
PIECES = {n: [] for n in PART_NAMES}


def add(part, ob, mat):
    PIECES[part].append((ob, mat))
    return ob


def picatinny(name, x0, x1, zb, slots_from, slots_to):
    """Picatinny-style rail: dovetail cross-section extruded along X, cross slots on top."""
    top = 0.048
    sec = [(-0.0085, zb), (0.0085, zb), (0.0085, 0.0412), (0.0106, 0.0432), (0.0106, 0.0452),
           (0.0094, top), (-0.0094, top), (-0.0106, 0.0452), (-0.0106, 0.0432), (-0.0085, 0.0412)]
    rail = prism(name, sec, x0, x1, axis="X")
    cuts = []
    x = slots_from
    i = 0
    while x + 0.0053 <= slots_to:
        cuts.append(box(f"{name}_slot{i}", x, x + 0.0053, -0.02, 0.02, 0.0434, 0.06))
        x += 0.01
        i += 1
    if cuts:
        boolean(rail, join_cutters(f"{name}_slots", cuts))
    bevel(rail, 0.0005, 1, 30)
    return rail


# --------------------------------------------------------------------------- model
def build_upper():
    prof = [(-0.098, 0.0), (0.066, 0.0), (0.0725, 0.0055), (0.0725, 0.040), (-0.125, 0.040),
            (-0.125, 0.0368), (-0.098, 0.0368)]
    up = prism("upper_body", prof, -0.0115, 0.0115)
    # interior: bolt carrier bore, charging-handle / gas-key channel, ejection port
    bore = cutter(revolve("up_bore", [(-0.14, 0.0108), (0.09, 0.0108)], seg=40))
    chan = cutter(box("up_chan", -0.14, 0.03, -0.0046, 0.0046, 0.029, 0.0386))
    port = cutter(prism("up_port", rrect(0.058, 0.019, 0.0025), -0.03, -0.005, axis="Y"))
    port.data.transform(Matrix.Translation((0.005, 0, 0.021)))
    # side profile: subtle relief on the lower half of the receiver flank (reads like real forgings)
    bevel(up, 0.0016, 2, 35)
    boolean(up, bore)
    boolean(up, chan)
    boolean(up, port)
    add("upper_receiver", up, "anodized")

    # front threaded ring (visible in the gap to the handguard)
    ring = revolve("up_ring", [(0.0725, 0.0109), (0.0725, 0.0150), (0.0790, 0.0150), (0.0790, 0.0109)],
                   seg=40, closed=True)
    add("upper_receiver", ring, "anodized")

    # forward assist: canted housing on the right rear with a plunger knob
    fa_prof = [(-0.118, 0.0), (-0.118, 0.0070), (-0.1165, 0.0084), (-0.1035, 0.0084), (-0.1020, 0.0068),
               (-0.0990, 0.0068), (-0.0985, 0.0074), (-0.0600, 0.0068), (-0.0520, 0.0035), (-0.0510, 0.0)]
    m = (Matrix.Translation((-0.060, -0.0118, 0.0290)) @ Matrix.Rotation(math.radians(6), 4, "Z")
         @ Matrix.Translation((0.060, 0.0, 0.0)))
    fa = revolve("fa", fa_prof, seg=28, mat=m)
    bevel(fa, 0.0006, 1, 50)
    add("upper_receiver", fa, "anodized")
    fair = prism("fa_fair", [(-0.098, 0.020), (-0.062, 0.022), (-0.056, 0.030), (-0.060, 0.036),
                              (-0.098, 0.037)], -0.0150, -0.008)
    bevel(fair, 0.002, 2, 30)
    add("upper_receiver", fair, "anodized")
    # knob grip grooves
    knob_cuts = []
    for i in range(10):
        a = TAU * i / 10
        c = box(f"fa_g{i}", -0.1165, -0.1035, -0.0007, 0.0007, 0.0078, 0.0100)
        c.data.transform(m @ Matrix.Rotation(a, 4, "X"))
        knob_cuts.append(c)
    boolean(fa, join_cutters("fa_grooves", knob_cuts))

    # brass deflector wedge behind the ejection port
    defl = prism("deflector", [(-0.040, 0.022), (-0.0255, 0.022), (-0.0255, 0.0395), (-0.034, 0.0395)],
                 -0.0172, -0.009)
    bevel(defl, 0.0018, 2, 30)
    add("upper_receiver", defl, "anodized")

    # dust cover: hinged open, hanging below the port, plus hinge rod
    dc = prism("dust_cover", [(-0.0235, -0.009), (0.0335, -0.009), (0.0335, 0.010), (-0.0235, 0.010)],
               -0.0131, -0.0119)
    rot_about_x(dc, math.radians(-6), cy=-0.0122, cz=0.010)
    bevel(dc, 0.0005, 1, 30)
    add("upper_receiver", dc, "parkerized")
    rod = revolve("dc_rod", [(-0.030, 0.0), (-0.030, 0.0014), (0.040, 0.0014), (0.040, 0.0)],
                  seg=12, cy=-0.0124, cz=0.0105)
    add("upper_receiver", rod, "parkerized")
    # dust cover hinge lugs on the receiver
    for x0, x1 in ((-0.031, -0.026), (0.036, 0.041)):
        lug = box("dc_lug", x0, x1, -0.0135, -0.0105, 0.007, 0.0135)
        bevel(lug, 0.0008, 1, 30)
        add("upper_receiver", lug, "anodized")
    # pivot / takedown lugs (under side, visible at parting line)
    for x0, x1 in ((0.054, 0.068), (-0.104, -0.092)):
        tl = box("up_lug", x0, x1, -0.004, 0.004, -0.005, 0.001)
        bevel(tl, 0.001, 1, 30)
        add("upper_receiver", tl, "anodized")


def build_rail():
    rail = picatinny("rail_up", -0.125, 0.0725, 0.0395, -0.121, 0.071)
    add("rail_optic", rail, "anodized")


def build_lower():
    prof = [
        (0.064, 0.000), (0.0705, -0.003), (0.0705, -0.012), (0.0625, -0.019), (0.0480, -0.0225),
        (0.0445, -0.0270), (0.0440, -0.0620), (0.0432, -0.0640), (-0.0335, -0.0640), (-0.0345, -0.030),
        (-0.112, -0.030), (-0.118, -0.024), (-0.1245, -0.010), (-0.1255, 0.008),
        (-0.1255, 0.0285), (-0.1215, 0.0360), (-0.1000, 0.0360), (-0.098, 0.031), (-0.098, 0.0),
    ]
    low = prism("lower_body", prof, -0.0122, 0.0122)
    bevel(low, 0.0016, 2, 35)
    well = cutter(box("magwell_cav", -0.0300, 0.0405, -0.01085, 0.01085, -0.09, -0.003))
    trig_slot = cutter(box("trig_slot", -0.0665, -0.0505, -0.0032, 0.0032, -0.045, -0.010))
    fcg_pocket = cutter(box("fcg_pocket", -0.095, -0.040, -0.0085, 0.0085, -0.026, 0.002))
    boolean(low, well)
    boolean(low, trig_slot)
    boolean(low, fcg_pocket)
    add("lower_receiver", low, "anodized")

    # side relief panels on the magwell (shallow recessed flats like a forged lower)
    for side in (-1, 1):
        y_out = side * 0.0122
        pan = cutter(prism("mw_panel", rrect(0.056, 0.026, 0.004), y_out - side * 0.0008,
                           y_out + side * 0.01, axis="Y"))
        pan.data.transform(Matrix.Translation((0.0055, 0, -0.0445)))
        boolean(low, pan)

    # magwell flare (flared lip at the bottom of the well)
    def ring_at(z, x0, x1, hw):
        return [(x1, -hw, z), (x1, hw, z), (x0, hw, z), (x0, -hw, z)]
    fl = loft("flare", [ring_at(-0.0570, -0.0333, 0.0438, 0.0121),
                        ring_at(-0.0655, -0.0362, 0.0468, 0.0138),
                        ring_at(-0.0675, -0.0362, 0.0468, 0.0138)])
    bevel(fl, 0.0010, 2, 25)
    boolean(fl, well)
    add("lower_receiver", fl, "anodized")

    # buffer tower ring around the receiver extension
    tower = revolve("tower", [(-0.1265, 0.0128), (-0.1265, 0.0163), (-0.0995, 0.0163), (-0.0995, 0.0128)],
                    seg=40, closed=True)
    bevel(tower, 0.0012, 2, 40)
    add("lower_receiver", tower, "anodized")

    # trigger guard
    outer = [(-0.0335, -0.0285), (-0.0335, -0.0440), (-0.0415, -0.0520), (-0.0850, -0.0520),
             (-0.0905, -0.0460), (-0.0905, -0.0285)]
    inner = [(-0.0398, -0.0275), (-0.0398, -0.0420), (-0.0445, -0.0475), (-0.0822, -0.0475),
             (-0.0858, -0.0438), (-0.0858, -0.0275)]
    tg = prism("tguard", outer, -0.0058, 0.0058)
    tg_in = cutter(prism("tguard_in", inner, -0.02, 0.02))
    boolean(tg, tg_in)
    bevel(tg, 0.0016, 2, 30)
    add("lower_receiver", tg, "anodized")

    # mag release button and fence (right side)
    btn = revolve("mag_btn", [(0, 0), (0, 0.0045), (0.0035, 0.0045), (0.0042, 0.0037), (0.0042, 0)], seg=24,
                  mat=Matrix.Translation((-0.031, -0.0120, -0.021)) @ Matrix.Rotation(math.radians(-90), 4, "Z"))
    add("lower_receiver", btn, "anodized")
    for z0, z1 in ((-0.0295, -0.0270), (-0.0150, -0.0125)):
        fence = box("fence", -0.039, -0.023, -0.0141, -0.0115, z0, z1)
        bevel(fence, 0.0009, 1, 30)
        add("lower_receiver", fence, "anodized")

    # bolt catch paddle (left side)
    bc = prism("bolt_catch", [(-0.041, -0.016), (-0.034, -0.016), (-0.032, -0.002), (-0.040, -0.002)],
               0.0115, 0.0148)
    bevel(bc, 0.0008, 1, 30)
    add("lower_receiver", bc, "anodized")
    bc_roll = revolve("bc_boss", [(0, 0), (0, 0.0042), (0.004, 0.0042), (0.004, 0)], seg=20,
                      mat=Matrix.Translation((-0.037, 0.0118, -0.0105)) @ Matrix.Rotation(math.radians(90), 4, "Z"))
    add("lower_receiver", bc_roll, "anodized")

    # safety selector (left side), lever pointing forward = SAFE
    sel = revolve("sel_hub", [(0, 0), (0, 0.0048), (0.0022, 0.0048), (0.0026, 0.0040), (0.0026, 0)], seg=24,
                  mat=Matrix.Translation((-0.0745, 0.0118, -0.0105)) @ Matrix.Rotation(math.radians(90), 4, "Z"))
    add("lower_receiver", sel, "parkerized")
    lever = prism("sel_lever", [(-0.0745, -0.0125), (-0.0575, -0.0118), (-0.0560, -0.0103),
                                (-0.0575, -0.0088), (-0.0745, -0.0085)], 0.0128, 0.0146)
    bevel(lever, 0.0006, 1, 30)
    add("lower_receiver", lever, "parkerized")
    sel_r = revolve("sel_r", [(0, 0), (0, 0.0030), (0.0012, 0.0030), (0.0012, 0)], seg=20,
                    mat=Matrix.Translation((-0.0745, -0.0118, -0.0105)) @ Matrix.Rotation(math.radians(-90), 4, "Z"))
    add("lower_receiver", sel_r, "parkerized")

    # takedown / pivot pin heads (both sides)
    for x, z in ((0.0635, -0.0075), (-0.1075, -0.0055)):
        for side in (-1, 1):
            pin = revolve("pin", [(0, 0), (0, 0.0030), (0.0011, 0.0030), (0.0011, 0)], seg=20,
                          mat=Matrix.Translation((x, side * 0.0119, z)) @
                          Matrix.Rotation(math.radians(90 * side), 4, "Z"))
            add("lower_receiver", pin, "parkerized")

    # rear sling / grip mount boss under the tower
    boss = prism("grip_boss", [(-0.112, -0.030), (-0.088, -0.030), (-0.088, -0.024), (-0.112, -0.024)],
                 -0.0105, 0.0105)
    add("lower_receiver", boss, "anodized")


def build_trigger_group():
    # representative semi-auto trigger + hammer block (simplified, not functional geometry)
    blade = [(-0.0525, -0.0215), (-0.0535, -0.0300), (-0.0565, -0.0375), (-0.0610, -0.0430),
             (-0.0640, -0.0437), (-0.0628, -0.0400), (-0.0600, -0.0330), (-0.0590, -0.0260),
             (-0.0590, -0.0205)]
    tb = prism("trig_blade", blade, -0.0019, 0.0019)
    bevel(tb, 0.0007, 2, 30)
    add("trigger_group", tb, "parkerized")
    body = box("trig_body", -0.0760, -0.0500, -0.0035, 0.0035, -0.0230, -0.0120)
    bevel(body, 0.0010, 1, 30)
    add("trigger_group", body, "parkerized")
    ham = prism("hammer", [(-0.0905, -0.0200), (-0.0745, -0.0200), (-0.0745, -0.0060), (-0.0790, 0.0060),
                           (-0.0860, 0.0075), (-0.0905, 0.0010)], -0.0036, 0.0036)
    bevel(ham, 0.0012, 2, 30)
    add("trigger_group", ham, "parkerized")
    for x, z in ((-0.0605, -0.0160), (-0.0825, -0.0120)):
        pin = revolve("fcg_pin", [(-0.0125, 0.0), (-0.0125, 0.0016), (0.0125, 0.0016), (0.0125, 0.0)], seg=16,
                      mat=Matrix.Translation((x, 0, z)) @ Matrix.Rotation(math.radians(90), 4, "Z"))
        add("trigger_group", pin, "parkerized")


def build_barrel():
    prof = [  # closed loop: outer contour forward, bore back
        (0.0125, 0.0028), (0.0125, 0.0103), (0.0725, 0.0103), (0.0725, 0.0124), (0.0800, 0.0124),
        (0.0815, 0.0100), (0.1600, 0.0096), (0.2700, 0.0094), (0.2985, 0.0094), (0.3005, 0.0086),
        (0.4320, 0.0083), (0.4335, 0.0072), (0.4455, 0.0072), (0.4460, 0.0028),
    ]
    b = revolve("barrel", prof, seg=40, closed=True)
    add("barrel", b, "parkerized")


def build_gas():
    gb = revolve("gas_block", [(0.2735, 0.0094), (0.2735, 0.0128), (0.2965, 0.0128), (0.2965, 0.0094)],
                 seg=36, closed=True)
    bevel(gb, 0.0009, 2, 40)
    add("gas_block", gb, "parkerized")
    top = box("gb_top", 0.2735, 0.2965, -0.0072, 0.0072, BZ + 0.004, BZ + 0.0168)
    bevel(top, 0.0012, 2, 30)
    add("gas_block", top, "parkerized")
    for x in (0.2790, 0.2910):
        s = revolve("gb_screw", [(0, 0), (0, 0.0021), (0.0012, 0.0021), (0.0012, 0)], seg=12,
                    mat=Matrix.Translation((x, 0, BZ - 0.0126)) @ Matrix.Rotation(math.radians(90), 4, "Y"))
        add("gas_block", s, "parkerized")

    gt = revolve("gas_tube", [(0.0080, 0.0), (0.0080, 0.0021), (0.0090, 0.0024), (0.2920, 0.0024),
                              (0.2930, 0.0)], seg=16, cz=BZ + 0.0125)
    add("gas_tube", gt, "parkerized")
    # roll-pin collar where the tube enters the block
    col = revolve("gt_col", [(0.2650, 0.0024), (0.2650, 0.0032), (0.2735, 0.0032), (0.2735, 0.0024)],
                  seg=16, closed=True, cz=BZ + 0.0125)
    add("gas_tube", col, "parkerized")


def build_handguard():
    x0, x1 = 0.0790, 0.3860
    ap_out, ap_in = 0.0205, 0.0172
    c8 = math.cos(math.radians(22.5))
    hg = revolve("hg_tube", [(x0, ap_in / c8), (x0, ap_out / c8), (x1 - 0.002, ap_out / c8),
                             (x1, ap_out / c8 - 0.0015), (x1, ap_in / c8)],
                 seg=8, closed=True, phase=math.radians(22.5))
    # M-LOK style slots on sides, lower diagonals and bottom
    cuts = []
    slot = rrect(0.032, 0.0072, 0.0034, 4)
    k = 0
    for ang_deg in (90, 135, 180, 225, 270):
        ang = math.radians(ang_deg)
        xs = [0.106, 0.146, 0.186, 0.226, 0.266, 0.306, 0.346]
        if ang_deg in (90, 270):
            xs = [0.106, 0.146, 0.186, 0.226, 0.306, 0.346]
        for xc in xs:
            # slot prism along local radial axis; profile (x, tangential)
            c = prism(f"ml{k}", [(xc + u, v) for u, v in slot], 0.010, 0.032, axis="Z")
            # profile is in XY (x, y) extruded along Z (radial up); rotate so radial points at angle
            c.data.transform(Matrix.Translation((0, 0, BZ)) @ Matrix.Rotation(ang, 4, "X"))
            cuts.append(c)
            k += 1
    boolean(hg, join_cutters("mlok_cuts", cuts))
    bevel(hg, 0.0016, 2, 30)
    add("handguard", hg, "anodized")
    rail = picatinny("hg_rail", x0 + 0.004, x1 - 0.004, 0.0370, x0 + 0.010, x1 - 0.008)
    add("handguard", rail, "anodized")
    # barrel nut (visible through the slots / open rear)
    nut = revolve("bnut", [(0.0725, 0.0126), (0.0725, 0.0163), (0.1000, 0.0163), (0.1000, 0.0126)],
                  seg=36, closed=True)
    add("handguard", nut, "anodized")
    # rear clamp ears (two bolts on the bottom-left like many free-float rails)
    clamp = box("hg_clamp", 0.084, 0.104, -0.0060, 0.0060, BZ - 0.0245, BZ - 0.0180)
    bevel(clamp, 0.0014, 2, 30)
    add("handguard", clamp, "anodized")
    for x in (0.0885, 0.0995):
        s = revolve("hg_screw", [(0, 0), (0, 0.0022), (0.0016, 0.0022), (0.0016, 0)], seg=12,
                    mat=Matrix.Translation((x, -0.0060, BZ - 0.0212)) @ Matrix.Rotation(math.radians(-90), 4, "Z"))
        add("handguard", s, "parkerized")


def build_muzzle():
    prof = [
        (0.4335, 0.0072), (0.4335, 0.0098), (0.4370, 0.0104),               # crush washer
        (0.4372, 0.0103), (0.4372, 0.0108), (0.4460, 0.0110), (0.4520, 0.0110),
        (0.4520, 0.0104), (0.4545, 0.0104), (0.4545, 0.0110), (0.4890, 0.0110),
        (0.4935, 0.0094), (0.4935, 0.0064),                                  # front face / bore
        (0.4560, 0.0064), (0.4540, 0.0034), (0.4462, 0.0034), (0.4462, 0.0072),
    ]
    md = revolve("muzzle", prof, seg=40, closed=True)
    cuts = []
    angs = [90, 36, 144, -18, 198]   # wider spread with the closed bottom ~ 72 deg
    for i, a in enumerate(angs):
        c = prism(f"a2s{i}", [(0.4605, -0.0014), (0.4865, -0.0014), (0.4865, 0.0014), (0.4605, 0.0014)],
                  0.002, 0.016, axis="Z")
        c.data.transform(Matrix.Translation((0, 0, BZ)) @ Matrix.Rotation(math.radians(a - 90), 4, "X"))
        cuts.append(c)
    boolean(md, join_cutters("a2_slots", cuts))
    bevel(md, 0.0005, 1, 40)
    add("muzzle_device", md, "parkerized")


def build_bcg():
    prof = [(-0.118, 0.0025), (-0.118, 0.0090), (-0.1165, 0.0098), (0.0205, 0.0098), (0.0220, 0.0090),
            (0.0220, 0.0070), (-0.033, 0.0070), (-0.033, 0.0025)]
    bc = revolve("carrier", prof, seg=40, closed=True)
    # right-side ejection relief flat and forward-assist serrations
    flat = cutter(box("bc_flat", -0.036, 0.030, -0.03, -0.0086, BZ - 0.006, BZ + 0.007))
    boolean(bc, flat)
    ser = []
    for i in range(12):
        x = -0.074 + i * 0.0026
        ser.append(box(f"ser{i}", x, x + 0.0012, -0.03, -0.0090, BZ - 0.004, BZ + 0.004))
    boolean(bc, join_cutters("bc_ser", ser))
    # cam pin slot window on top
    camwin = cutter(box("camwin", 0.0090, 0.0205, -0.0030, 0.0030, BZ + 0.004, BZ + 0.02))
    boolean(bc, camwin)
    bevel(bc, 0.0005, 1, 40)
    add("bolt_carrier", bc, "parkerized")
    key = prism("gas_key", [(-0.034, BZ + 0.0060), (0.0060, BZ + 0.0060), (0.0090, BZ + 0.0105),
                            (0.0090, BZ + 0.0150), (0.0040, BZ + 0.0158), (-0.034, BZ + 0.0158)],
                -0.0034, 0.0034)
    bevel(key, 0.0008, 2, 30)
    add("bolt_carrier", key, "parkerized")
    for x in (-0.0255, -0.0105):
        s = revolve("key_screw", [(0, 0), (0, 0.0019), (0.0016, 0.0019), (0.0016, 0)], seg=12,
                    mat=Matrix.Translation((x, 0, BZ + 0.0158)) @ Matrix.Rotation(math.radians(-90), 4, "Y"))
        add("bolt_carrier", s, "parkerized")
    cam = revolve("cam_pin", [(0, 0), (0, 0.0033), (0.0040, 0.0033), (0.0045, 0.0025), (0.0045, 0)], seg=16,
                  mat=Matrix.Translation((0.0150, 0, BZ + 0.0070)) @ Matrix.Rotation(math.radians(-90), 4, "Y"))
    add("bolt_carrier", cam, "parkerized")

    # bolt
    bprof = [(-0.0300, 0.0), (-0.0300, 0.0030), (-0.0285, 0.0040), (-0.0240, 0.0040), (-0.0235, 0.0066),
             (-0.0210, 0.0066), (-0.0207, 0.0060), (-0.0200, 0.0060), (-0.0197, 0.0066),
             (-0.0187, 0.0066), (-0.0184, 0.0060), (-0.0177, 0.0060), (-0.0174, 0.0066),
             (0.0210, 0.0066), (0.0222, 0.0088), (0.0330, 0.0088), (0.0340, 0.0072), (0.0350, 0.0068),
             (0.0350, 0.0)]
    bo = revolve("bolt", bprof, seg=40)
    lugcuts = []
    for i in range(1, 8):
        a = TAU * i / 8 + TAU / 16
        c = box(f"lug{i}", 0.0218, 0.0345, -0.0014, 0.0014, 0.0068, 0.012)
        c.data.transform(Matrix.Translation((0, 0, BZ)) @ Matrix.Rotation(a, 4, "X"))
        lugcuts.append(c)
    face = cutter(revolve("boltface", [(0.0335, 0.0), (0.0335, 0.0048), (0.040, 0.0048), (0.040, 0.0)], seg=24))
    campin_hole = cutter(revolve("bolt_camhole", [(0, 0), (0, 0.0030), (0.03, 0.0030), (0.03, 0)], seg=16,
                                 mat=Matrix.Translation((0.0150, 0, BZ - 0.015)) @
                                 Matrix.Rotation(math.radians(-90), 4, "Y")))
    boolean(bo, join_cutters("bolt_lugs", lugcuts))
    boolean(bo, face)
    boolean(bo, campin_hole)
    add("bolt", bo, "parkerized")
    ext = prism("extractor", [(0.0040, BZ + 0.0060), (0.0335, BZ + 0.0060), (0.0345, BZ + 0.0080),
                              (0.0345, BZ + 0.0092), (0.0040, BZ + 0.0080)], -0.0022, 0.0022)
    ext.data.transform(Matrix.Translation((0, 0, BZ)) @ Matrix.Rotation(math.radians(-22.5 + 0), 4, "X")
                       @ Matrix.Translation((0, 0, -BZ)))
    bevel(ext, 0.0004, 1, 30)
    add("bolt", ext, "parkerized")


def build_charging_handle():
    shaft = box("ch_shaft", -0.126, 0.012, -0.0040, 0.0040, 0.0372, 0.0388)
    add("charging_handle", shaft, "anodized")
    t = prism("ch_t", [(-0.1445, -0.0185), (-0.1385, -0.0215), (-0.1295, -0.0215), (-0.1265, -0.0120),
                       (-0.1265, 0.0120), (-0.1295, 0.0215), (-0.1385, 0.0215), (-0.1445, 0.0185)],
              0.0362, 0.0446, axis="Z")
    bevel(t, 0.0018, 2, 30)
    add("charging_handle", t, "anodized")
    latch = prism("ch_latch", [(-0.1420, 0.0215), (-0.1310, 0.0215), (-0.1300, 0.0275), (-0.1410, 0.0280)],
                  0.0368, 0.0440, axis="Z")
    bevel(latch, 0.0012, 2, 30)
    add("charging_handle", latch, "anodized")


def build_buffer_system():
    prof = [(-0.1120, 0.0127), (-0.1120, 0.0145), (-0.2960, 0.0145), (-0.3000, 0.0138), (-0.3000, 0.0),
            (-0.2975, 0.0), (-0.2975, 0.0127)]
    tube = revolve("buffer_tube", prof, seg=40, closed=True)
    add("buffer_tube", tube, "anodized")
    rib = box("bt_rib", -0.2950, -0.1420, -0.0042, 0.0042, BZ - 0.0172, BZ - 0.0120)
    holes = []
    for i in range(6):
        x = -0.2830 + i * 0.0190
        holes.append(revolve(f"bt_h{i}", [(0, 0), (0, 0.0020), (0.02, 0.0020), (0.02, 0)], seg=12,
                             mat=Matrix.Translation((x, 0, BZ - 0.025)) @ Matrix.Rotation(math.radians(-90), 4, "Y")))
    boolean(rib, join_cutters("bt_holes", holes))
    bevel(rib, 0.0008, 1, 30)
    add("buffer_tube", rib, "anodized")
    # castle nut + end plate
    nut = revolve("castle", [(-0.1395, 0.0146), (-0.1395, 0.0172), (-0.1305, 0.0176), (-0.1305, 0.0146)],
                  seg=40, closed=True)
    notches = []
    for i in range(3):
        a = TAU * i / 3 + math.radians(30)
        c = box(f"cn{i}", -0.1400, -0.1360, -0.0022, 0.0022, 0.0150, 0.0200)
        c.data.transform(Matrix.Translation((0, 0, BZ)) @ Matrix.Rotation(a, 4, "X"))
        notches.append(c)
    boolean(nut, join_cutters("cn_cuts", notches))
    bevel(nut, 0.0006, 1, 40)
    add("buffer_tube", nut, "parkerized")
    plate = prism("endplate", [(0.0, 0.0182), (0.0, -0.0090), (-0.0040, -0.0255), (-0.0040, 0.0182)],
                  -0.0150, 0.0150, axis="Y")
    plate.data.transform(Matrix.Translation((-0.1265, 0, BZ)))
    bevel(plate, 0.0010, 1, 40)
    add("buffer_tube", plate, "parkerized")

    # buffer (body + polymer bumper)
    bprof = [(-0.1215, 0.0), (-0.1215, 0.0108), (-0.1245, 0.0122), (-0.1890, 0.0122), (-0.1905, 0.0104),
             (-0.2040, 0.0104), (-0.2055, 0.0090), (-0.2055, 0.0)]
    bu = revolve("buffer", bprof, seg=36)
    bevel(bu, 0.0006, 1, 40)
    add("buffer", bu, "anodized")
    bump = revolve("bumper", [(-0.1190, 0.0), (-0.1190, 0.0072), (-0.1205, 0.0086), (-0.1220, 0.0086),
                              (-0.1220, 0.0)], seg=28)
    add("buffer", bump, "polymer")

    # action spring: helix from the buffer's rear shoulder to the end of the tube
    xa, xb = -0.1905, -0.2970
    coils = 34
    rc = 0.0108
    wire = 0.00105
    cu = bpy.data.curves.new("action_spring", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = wire
    cu.bevel_resolution = 2
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    per = 16
    npts = coils * per + 1
    sp.points.add(npts - 1)
    for i in range(npts):
        t = i / (npts - 1)
        a = TAU * coils * t
        x = xa + (xb - xa) * t
        sp.points[i].co = (x, rc * math.cos(a), BZ + rc * math.sin(a), 1.0)
    spr = link(bpy.data.objects.new("spring_curve", cu))
    add("action_spring", spr, "parkerized")


def build_stock():
    # 6-position style stock: tube housing + diagonal strut + butt section (window forms between them)
    housing = prism("stock_housing", [(-0.2030, 0.0110), (-0.2010, 0.0330), (-0.2060, 0.0392), (-0.3300, 0.0410),
                                      (-0.3780, 0.0450), (-0.3880, 0.0455), (-0.3925, 0.0420),
                                      (-0.3930, -0.0060), (-0.2350, -0.0025), (-0.2120, 0.0025)],
                    -0.0175, 0.0175)
    chan = cutter(revolve("stock_chan", [(-0.3120, 0.0150), (-0.1900, 0.0150)], seg=40))
    boolean(housing, chan)
    bevel(housing, 0.0045, 4, 30)
    add("stock", housing, "fde")
    butt = prism("stock_butt", [(-0.3925, 0.0420), (-0.3940, -0.0700), (-0.3910, -0.0815),
                                (-0.3790, -0.0830), (-0.3660, -0.0745), (-0.3700, 0.0440)],
                 -0.0190, 0.0190)
    bevel(butt, 0.0045, 4, 30)
    add("stock", butt, "fde")
    strut = prism("stock_strut", [(-0.3740, -0.0800), (-0.3300, -0.0520), (-0.2700, -0.0140),
                                  (-0.2450, -0.0030), (-0.2950, -0.0030), (-0.3700, -0.0560)],
                  -0.0115, 0.0115)
    bevel(strut, 0.0040, 4, 30)
    add("stock", strut, "fde")
    # side cheek recess (shallow) for a less blocky read
    pad = prism("buttpad", [(-0.4030, -0.0835), (-0.3925, -0.0830), (-0.3905, 0.0455), (-0.4005, 0.0460)],
                -0.0195, 0.0195)
    bevel(pad, 0.0035, 3, 30)
    add("stock", pad, "polymer")
    lev = prism("stock_lever", [(-0.2420, -0.0045), (-0.2130, -0.0010), (-0.2120, 0.0030),
                                (-0.2420, 0.0030)], -0.0062, 0.0062)
    bevel(lev, 0.0015, 2, 30)
    add("stock", lev, "polymer")
    # sling slot loop at the toe
    loop = prism("sling", [(-0.3880, -0.0830), (-0.3600, -0.0650), (-0.3560, -0.0700), (-0.3830, -0.0880)],
                 -0.0080, 0.0080)
    loopcut = cutter(prism("sling_cut", [(-0.3820, -0.0820), (-0.3640, -0.0700), (-0.3620, -0.0725),
                                         (-0.3800, -0.0850)], -0.05, 0.05))
    boolean(loop, loopcut)
    bevel(loop, 0.0012, 2, 30)
    add("stock", loop, "fde")


def build_grip():
    # A2-style grip: lofted rounded sections (horizontal), front strap with one finger swell
    def interp(pts, z):
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            if z1 <= z <= z0:
                t = (z - z0) / (z1 - z0) if z1 != z0 else 0.0
                return x0 + (x1 - x0) * t
        return pts[-1][0] if z < pts[-1][1] else pts[0][0]
    front = [(-0.0880, -0.0300), (-0.0905, -0.0420), (-0.0950, -0.0580), (-0.0965, -0.0680),
             (-0.0950, -0.0760), (-0.0985, -0.0860), (-0.1050, -0.1000), (-0.1105, -0.1160),
             (-0.1130, -0.1240)]
    back = [(-0.1235, -0.0300), (-0.1262, -0.0345), (-0.1250, -0.0420), (-0.1300, -0.0650),
            (-0.1360, -0.0900), (-0.1400, -0.1100), (-0.1415, -0.1240)]
    zs = [-0.0300, -0.0330, -0.0380, -0.0450, -0.0520, -0.0590, -0.0640, -0.0680, -0.0720,
          -0.0760, -0.0810, -0.0870, -0.0940, -0.1010, -0.1080, -0.1140, -0.1190, -0.1222,
          -0.1242, -0.1255]
    sections = []
    for z in zs:
        zc = max(z, -0.1190)
        xf = interp(front, zc)
        xb = interp(back, zc)
        hw = 0.0124 + 0.0016 * math.sin(math.pi * min(1.0, (-0.030 - zc) / 0.075))
        shrink = 0.0
        if z < -0.1190:
            shrink = {-0.1222: 0.0018, -0.1242: 0.0048, -0.1255: 0.0085}[round(z, 4)]
        d = (xf - xb) - 2 * shrink
        w = 2 * (hw - shrink)
        cx = (xf + xb) / 2
        r = min(0.0085, w / 2 - 0.0005, d / 2 - 0.0005)
        sections.append([(cx + u, v, z) for u, v in rrect(d, w, r, 5)])
    pg = loft("grip", sections)
    add("pistol_grip", pg, "fde")


def build_magazine():
    R = 0.190
    straight = 0.066
    L = 0.178
    top = Vector((0.0040, -0.0020))

    def frame(s):
        if s <= straight:
            p = top + Vector((0.0, -s))
            phi = 0.0
        else:
            phi = (s - straight) / R
            c = top + Vector((R, -straight))   # centre of curvature (to the front)
            p = c + Vector((-R * math.cos(phi), -R * math.sin(phi)))
        t = Vector((math.sin(phi), -math.cos(phi)))
        n = Vector((math.cos(phi), math.sin(phi)))
        return p, t, n

    stations = [0.0, 0.003, 0.006, 0.012]
    s = 0.02
    while s < 0.120:
        stations.append(round(s, 4))
        s += 0.010
    # ribbed grip band
    rib_s = [0.124, 0.1275, 0.131, 0.1345, 0.138, 0.1415, 0.145, 0.1485, 0.152]
    stations += rib_s + [0.158, 0.164, 0.168, 0.1715, 0.1745, 0.1765, 0.178]
    sections = []
    for i, s in enumerate(stations):
        p, t, n = frame(s)
        depth = 0.0605 + 0.0055 * min(1.0, s / 0.13)
        hw = 0.0106
        if s < 0.004:                 # feed lips: narrower top
            depth -= 0.010
            hw -= 0.0026
        elif s < 0.007:
            depth -= 0.004
            hw -= 0.001
        if s in rib_s:
            k = rib_s.index(s)
            if k % 2 == 1:
                hw += 0.0007
                depth += 0.0010
        if s >= 0.168:                # floor plate
            depth += 0.0060
            hw += 0.0018
            if s >= 0.1765:
                depth -= 0.0020
                hw -= 0.0006
        # front/back offset: back edge stays nearly straight, curvature is in the front
        off = 0.0
        loop = []
        for u, v in rrect(depth, 2 * hw, 0.0032, 3):
            q = p + n * (u + off)
            loop.append((q.x, v, q.y))
        sections.append(loop)
    mg = loft("magazine", sections)
    add("magazine", mg, "fde")


# --------------------------------------------------------------------------- materials
MATS = {}


def make_materials():
    spec = {
        "anodized": dict(color=(0.026, 0.027, 0.029), metallic=0.45, rough=0.40),
        "parkerized": dict(color=(0.040, 0.041, 0.040), metallic=0.80, rough=0.60),
        "polymer": dict(color=(0.018, 0.018, 0.019), metallic=0.0, rough=0.62),
        "fde": dict(color=hex_lin("#b89a6a"), metallic=0.0, rough=0.70),
    }
    for name, s in spec.items():
        m = bpy.data.materials.new(name)
        try:
            m.use_nodes = True
        except Exception:
            pass
        bsdf = None
        for nd in m.node_tree.nodes:
            if nd.type == "BSDF_PRINCIPLED":
                bsdf = nd
        bsdf.inputs["Base Color"].default_value = (*s["color"], 1.0)
        bsdf.inputs["Metallic"].default_value = s["metallic"]
        bsdf.inputs["Roughness"].default_value = s["rough"]
        m.diffuse_color = (*s["color"], 1.0)
        m.metallic = s["metallic"]
        m.roughness = s["rough"]
        MATS[name] = m


# --------------------------------------------------------------------------- assembly
def bake_mesh(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=False, depsgraph=dg)
    me.transform(ob.matrix_world)
    return me


def mesh_bad(me, lim=2.0):
    import array
    n = len(me.vertices)
    if n == 0:
        return True
    co = array.array("f", [0.0]) * (n * 3)
    me.vertices.foreach_get("co", co)
    return any((c != c) or abs(c) > lim for c in co)


def assemble(name, items, sharp_deg=38.0):
    used = []
    for _, mname in items:
        if mname not in used:
            used.append(mname)
    bm = bmesh.new()
    for ob, mname in items:
        me = bake_mesh(ob)
        for kind in ("BEVEL", "BOOLEAN"):
            if not mesh_bad(me):
                break
            log("WARN degenerate geometry in", name, ob.name, "-> dropping", kind, "modifiers")
            bpy.data.meshes.remove(me)
            for md in list(ob.modifiers):
                if md.type == kind:
                    ob.modifiers.remove(md)
            me = bake_mesh(ob)
        idx = used.index(mname)
        for p in me.polygons:
            p.material_index = idx
        for attr in list(me.attributes):
            pass
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-7)
    for f in bm.faces:
        f.smooth = True
    lim = math.radians(sharp_deg)
    for e in bm.edges:
        if len(e.link_faces) != 2:
            e.smooth = False
            continue
        try:
            ang = e.calc_face_angle()
        except ValueError:
            ang = math.pi
        if ang > lim:
            e.smooth = False
        else:
            e.smooth = True
    # centre geometry on its bounding-box centre so the node translation = part centre
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    c = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2))
    bmesh.ops.translate(bm, vec=-c, verts=bm.verts[:])
    me = bpy.data.meshes.new("__final_" + name)
    bm.to_mesh(me)
    bm.free()
    for mname in used:
        me.materials.append(MATS[mname])
    ob = link(bpy.data.objects.new("__final_" + name, me))
    ob.location = c
    return ob


def build_all():
    build_upper()
    build_rail()
    build_lower()
    build_trigger_group()
    build_barrel()
    build_gas()
    build_handguard()
    build_muzzle()
    build_bcg()
    build_charging_handle()
    build_buffer_system()
    build_stock()
    build_grip()
    build_magazine()
    bpy.context.view_layer.update()
    finals = {}
    for name in PART_NAMES:
        items = PIECES[name]
        if not items:
            raise RuntimeError("no geometry for " + name)
        finals[name] = assemble(name, items, sharp_deg=50.0 if name == "action_spring" else 38.0)
    # delete construction objects
    for name in PART_NAMES:
        for ob, _ in PIECES[name]:
            data = ob.data
            bpy.data.objects.remove(ob)
            if isinstance(data, bpy.types.Mesh) and data.users == 0:
                bpy.data.meshes.remove(data)
            elif isinstance(data, bpy.types.Curve) and data.users == 0:
                bpy.data.curves.remove(data)
    for c in CUTTERS:
        try:
            data = c.data
            bpy.data.objects.remove(c)
            if data.users == 0:
                bpy.data.meshes.remove(data)
        except ReferenceError:
            pass
    # anything else left (stray helpers)
    keep = set(id(o) for o in finals.values())
    for ob in list(bpy.data.objects):
        if ob.name not in [o.name for o in finals.values()]:
            bpy.data.objects.remove(ob)
    for name, ob in finals.items():
        ob.name = name
        ob.data.name = name
        if ob.name != name:
            raise RuntimeError("could not claim object name " + name + " got " + ob.name)
    return finals


# --------------------------------------------------------------------------- export
def export_glb(finals):
    os.makedirs(os.path.dirname(GLB), exist_ok=True)
    for ob in bpy.data.objects:
        ob.select_set(ob.name in finals)
    kw = dict(filepath=GLB, export_format="GLB", export_yup=True, export_apply=True,
              use_selection=True, export_draco_mesh_compression_enable=False,
              export_materials="EXPORT", export_cameras=False, export_lights=False,
              export_extras=False, export_animations=False, export_texcoords=False,
              export_normals=True, export_tangents=False)
    try:
        bpy.ops.export_scene.gltf(**kw)
    except TypeError as e:
        log("gltf kw fallback:", e)
        for k in ("export_texcoords", "export_extras", "export_animations", "export_tangents"):
            kw.pop(k, None)
        bpy.ops.export_scene.gltf(**kw)
    size = os.path.getsize(GLB)
    log("GLB bytes", size)
    return size


def part_report(finals):
    rep = {}
    for n, ob in finals.items():
        bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
        mn = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
        mx = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
        c = (mn + mx) / 2
        # report in glTF (Y-up) coordinates: (x, z, -y)
        rep[n] = dict(center_gltf=[round(c.x, 4), round(c.z, 4), round(-c.y, 4)],
                      size_gltf=[round(mx.x - mn.x, 4), round(mx.z - mn.z, 4), round(mx.y - mn.y, 4)],
                      tris=sum(len(p.vertices) - 2 for p in ob.data.polygons))
    return rep


# --------------------------------------------------------------------------- staging / render
def world_bounds(obs):
    pts = []
    for ob in obs:
        for c in ob.bound_box:
            pts.append(ob.matrix_world @ Vector(c))
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def sample_points(obs, step=7):
    pts = []
    for ob in obs:
        mw = ob.matrix_world
        vs = ob.data.vertices
        for i in range(0, len(vs), step):
            pts.append(mw @ vs[i].co)
    return pts


BG_EMIT = (0.0040, 0.0047, 0.0052)


def setup_stage():
    sc = scene()
    eng_ok = False
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            sc.render.engine = eng
            eng_ok = True
            break
        except TypeError:
            continue
    log("engine", sc.render.engine)
    ee = sc.eevee
    for k, v in (("taa_render_samples", 96), ("use_shadows", True), ("use_raytracing", True),
                 ("shadow_ray_count", 3), ("shadow_step_count", 8), ("use_fast_gi", True),
                 ("shadow_resolution_scale", 1.0)):
        try:
            setattr(ee, k, v)
        except Exception as e:
            log("eevee setting skipped", k, e)
    try:
        sc.view_settings.view_transform = "Standard"
        sc.view_settings.look = "None"
    except Exception as e:
        log("view transform", e)
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"

    w = bpy.data.worlds.new("world")
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (*hex_lin("#0d0f10"), 1.0)
    bg.inputs["Strength"].default_value = 1.0

    # backdrop: floor + soft cyclorama curve
    Rc = 1.2
    cyc_pts = []
    # side profile in YZ: floor from y=-4 to y=+1.0, curve up radius Rc, wall to z=3
    Rc = 1.5
    ys = [(-5.0, 0.0), (2.2, 0.0)]
    for i in range(1, 13):
        a = math.radians(90 * i / 12)
        ys.append((2.2 + Rc * math.sin(a), Rc * (1 - math.cos(a))))
    ys.append((2.2 + Rc, 5.0))
    bm = bmesh.new()
    rows = []
    for x in (-6.0, 6.0):
        rows.append([bm.verts.new((x, y, z)) for y, z in ys])
    for i in range(len(ys) - 1):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    me = bpy.data.meshes.new("backdrop")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    bd = link(bpy.data.objects.new("backdrop", me))
    bmat = bpy.data.materials.new("backdrop_mat")
    try:
        bmat.use_nodes = True
    except Exception:
        pass
    b = [n for n in bmat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"][0]
    b.inputs["Base Color"].default_value = (0.0017, 0.0019, 0.0021, 1.0)
    for nm, val in (("Specular IOR Level", 0.0), ("Specular", 0.0), ("IOR", 1.0)):
        if nm in b.inputs:
            b.inputs[nm].default_value = val
    # faint self-illumination so unlit backdrop areas settle near #0d0f10 instead of crushing to black
    for nm in ("Emission Color", "Emission"):
        if nm in b.inputs:
            b.inputs[nm].default_value = (*BG_EMIT, 1.0)
    if "Emission Strength" in b.inputs:
        b.inputs["Emission Strength"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Metallic"].default_value = 0.0
    me.materials.append(bmat)
    log("backdrop mat", [m.name for m in bd.data.materials], tuple(b.inputs["Base Color"].default_value))

    cam_data = bpy.data.cameras.new("cam")
    cam = link(bpy.data.objects.new("cam", cam_data))
    sc.camera = cam

    def area(name, energy, size, color=(1, 1, 1), spread=180):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        try:
            ld.spread = math.radians(spread)
        except Exception:
            pass
        try:
            ld.shape = "DISK"
        except Exception:
            pass
        return link(bpy.data.objects.new(name, ld))

    key = area("key", 46.0, 0.9, (1.0, 0.985, 0.96), 60)
    fill = area("fill", 6.0, 1.6, (0.88, 0.92, 1.0), 70)
    rim = area("rim", 80.0, 0.6, (0.92, 0.96, 1.0), 40)
    return dict(backdrop=bd, cam=cam, key=key, fill=fill, rim=rim)


def aim(ob, target):
    d = (target - ob.location)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def fit_camera(cam, target, direction, pts, lens=70.0, margin=0.08, res=(2400, 1350)):
    sc = scene()
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    cam.data.lens = lens
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.sensor_width = 36.0
    cam.data.shift_x = cam.data.shift_y = 0.0
    direction = direction.normalized()
    aspect = res[0] / res[1]
    fx = lens / 36.0                 # half-width tan = 0.5/fx
    tan_hx = 0.5 / fx
    tan_hy = tan_hx / aspect

    def extents(dist):
        cam.location = target + direction * dist
        aim(cam, target)
        inv = cam.matrix_world.inverted()
        bpy.context.view_layer.update()
        inv = cam.matrix_world.inverted()
        xs, ys = [], []
        for p in pts:
            q = inv @ p
            z = -q.z
            xs.append(q.x / z / tan_hx)
            ys.append(q.y / z / tan_hy)
        return min(xs), max(xs), min(ys), max(ys)

    lo, hi = 0.2, 20.0
    for _ in range(40):
        mid = (lo + hi) / 2
        x0, x1, y0, y1 = extents(mid)
        # allow for re-centring with shift: fit spans
        if (x1 - x0) / 2 <= 1 - margin and (y1 - y0) / 2 <= 1 - margin * aspect:
            hi = mid
        else:
            lo = mid
    x0, x1, y0, y1 = extents(hi)
    # shift is in units of the larger sensor dimension (width): ndc half-width = 0.5
    cam.data.shift_x = (x0 + x1) / 2 * 0.5
    cam.data.shift_y = (y0 + y1) / 2 * 0.5 / aspect
    return hi


def place_lights(st, target, scale=1.0):
    # key: upper-left of frame (camera looks toward +Y from -Y; image left = -X)
    st["key"].location = target + Vector((-0.75, -0.75, 1.05)) * scale
    aim(st["key"], target)
    st["fill"].location = target + Vector((0.9, -1.4, 0.15)) * scale
    aim(st["fill"], target)
    st["rim"].location = target + Vector((0.35, 1.1, 0.75)) * scale
    aim(st["rim"], target)


def render_to(path):
    scene().render.filepath = path
    try:
        bpy.ops.render.render(write_still=True)
    except Exception as e:
        log("eevee render failed, falling back to cycles:", e)
        sc = scene()
        sc.render.engine = "CYCLES"
        sc.cycles.samples = 64
        sc.cycles.use_denoising = True
        bpy.ops.render.render(write_still=True)
    log("rendered", path, os.path.exists(path))


def bg_probe(path):
    try:
        img = bpy.data.images.load(path)
        w, h = img.size
        px = img.pixels[:]
        def at(x, y):
            i = (y * w + x) * 4
            return tuple(round(px[i + k] * 255) for k in range(3))
        log("bg pixels", os.path.basename(path), "top-left", at(5, h - 5), "top-right", at(w - 5, h - 5),
            "bottom-left", at(5, 5), "bottom-right", at(w - 5, 5))
        bpy.data.images.remove(img)
    except Exception as e:
        log("bg probe failed", e)


def render_all(finals):
    os.makedirs(RENDERS, exist_ok=True)
    st = setup_stage()
    obs = list(finals.values())
    orig = {n: ob.location.copy() for n, ob in finals.items()}

    def floor_to(obs_):
        mn, mx = world_bounds(obs_)
        st["backdrop"].location.z = mn.z
        return mn, mx

    # ---------------- hero (assembled, 3/4 view)
    mn, mx = floor_to(obs)
    target = (mn + mx) / 2
    d = Vector((0.42, -1.0, 0.30))
    fit_camera(st["cam"], target, d, sample_points(obs), lens=60.0, margin=0.07)
    place_lights(st, target)
    render_to(os.path.join(RENDERS, "hero.png"))
    bg_probe(os.path.join(RENDERS, "hero.png"))

    # ---------------- exploded
    off = {
        "upper_receiver": (0.00, 0, 0.085),
        "rail_optic": (0.00, 0, 0.150),
        "charging_handle": (-0.075, 0, 0.190),
        "bolt_carrier": (-0.040, 0, 0.255),
        "bolt": (0.045, 0, 0.255),
        "handguard": (0.105, 0, 0.150),
        "gas_tube": (0.125, 0, 0.090),
        "gas_block": (0.125, 0, 0.045),
        "barrel": (0.125, 0, 0.000),
        "muzzle_device": (0.180, 0, 0.000),
        "lower_receiver": (0.00, 0, 0.000),
        "trigger_group": (-0.010, 0, -0.085),
        "magazine": (0.040, 0, -0.080),
        "pistol_grip": (-0.060, 0, -0.075),
        "buffer_tube": (-0.070, 0, 0.000),
        "buffer": (-0.060, 0, -0.070),
        "action_spring": (-0.130, 0, -0.110),
        "stock": (-0.180, 0, 0.000),
    }
    for n, ob in finals.items():
        ob.location = orig[n] + Vector(off.get(n, (0, 0, 0)))
    bpy.context.view_layer.update()
    mn, mx = floor_to(obs)
    target = (mn + mx) / 2
    d = Vector((0.18, -1.0, 0.22))
    fit_camera(st["cam"], target, d, sample_points(obs), lens=60.0, margin=0.05)
    place_lights(st, target, 1.3)
    render_to(os.path.join(RENDERS, "exploded.png"))
    for n, ob in finals.items():
        ob.location = orig[n]

    # ---------------- BCG close-up
    hide = [ob for n, ob in finals.items() if n not in ("bolt_carrier", "bolt")]
    for ob in hide:
        ob.hide_render = True
    finals["bolt"].location = orig["bolt"] + Vector((0.010, 0, 0))
    bpy.context.view_layer.update()
    sel = [finals["bolt_carrier"], finals["bolt"]]
    mn, mx = floor_to(sel)
    target = (mn + mx) / 2
    d = Vector((0.55, -1.0, 0.55))
    fit_camera(st["cam"], target, d, sample_points(sel, 3), lens=85.0, margin=0.10, res=(2000, 1250))
    place_lights(st, target, 0.45)
    st["key"].data.energy = 14.0
    st["rim"].data.energy = 16.0
    st["fill"].data.energy = 2.0
    render_to(os.path.join(RENDERS, "bcg.png"))
    finals["bolt"].location = orig["bolt"]
    for ob in hide:
        ob.hide_render = False


# --------------------------------------------------------------------------- main
def main():
    t0 = time.time()
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    make_materials()
    finals = build_all()
    size = export_glb(finals)
    rep = part_report(finals)
    with open(os.path.join(BLD, "parts.json"), "w") as f:
        json.dump(rep, f, indent=1)
    mn, mx = world_bounds(list(finals.values()))
    log("overall bounds blender", tuple(round(v, 4) for v in mn), tuple(round(v, 4) for v in mx))
    log("length x", round(mx.x - mn.x, 4))
    if DO_RENDER:
        render_all(finals)
    log("seconds", round(time.time() - t0, 1))


if __name__ == "__main__":
    for p in (DONE, ERR):
        if os.path.exists(p):
            os.remove(p)
    try:
        main()
        with open(DONE, "w") as f:
            f.write("OK " + time.strftime("%Y-%m-%d %H:%M:%S") + "\n" + "\n".join(LOG) + "\n")
    except Exception:
        tb = traceback.format_exc()
        with open(ERR, "w") as f:
            f.write(tb + "\n--- log ---\n" + "\n".join(LOG))
        with open(DONE, "w") as f:
            f.write("ERROR " + time.strftime("%Y-%m-%d %H:%M:%S") + "\n" + tb + "\n" + "\n".join(LOG) + "\n")
