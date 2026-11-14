"""Explicit desert, oasis and trail geometry as plain vertex/face lists (no bpy).

Every shape below is authored by hand: named crest polylines, profiles and
placements. Nothing is scattered or noise-driven. Blender Z-up, metres; the map
is 9.6 x 7.2 m at z=0 centred on the origin (1 m = 50 Scratch units).
"""
import math

MAP_X, MAP_Y = 4.8, 3.6
# Non-palette swatches: the oasis target pennant and cap, and the actors' outline brown (cast3d.ts 0x3a2622).
EXTRA = {'signal': '#d65a3a', 'outline': '#3a2622'}

def hexlin(value):
    def lin(c):
        return c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
    return tuple(lin(int(value[i:i+2], 16)/255) for i in (1, 3, 5))

def mix(a, b, t):
    return tuple(x+(y-x)*t for x, y in zip(a, b))

def smooth(t):
    t = max(0., min(1., t)); return t*t*(3-2*t)

def ramp(stops, t):
    stops = [(p, hexlin(c)) for p, c in stops]
    if t <= stops[0][0]: return stops[0][1]
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        if t <= p1: return mix(c0, c1, smooth((t-p0)/(p1-p0)))
    return stops[-1][1]

class Part:
    """One authored piece. kind 'flat' = one swatch per face; 'grad' = baked corner colours.
    outline > 0 adds an inverted-hull shell that many metres thick (flat parts only)."""
    def __init__(self, name, node, kind='flat', outline=0.):
        self.name, self.node, self.kind, self.outline = name, node, kind, outline
        self.v, self.f, self.sw, self.cc = [], [], [], []
    def add(self, mesh, sw=None, cc=None):
        verts, faces = mesh; o = len(self.v); self.v += list(verts)
        for i, face in enumerate(faces):
            self.f.append(tuple(o+j for j in face))
            if self.kind == 'flat': self.sw.append(sw(i, face) if callable(sw) else sw)
            else: self.cc.append(cc([verts[j] for j in face], i))
        return self

# ---------- primitive builders ------------------------------------------------
def tube(rings, cap0=True, cap1=True, loop=False):
    n = len(rings[0]); verts = [p for r in rings for p in r]; faces = []
    count = len(rings) if loop else len(rings)-1
    for k in range(count):
        k2 = (k+1) % len(rings)
        faces += [(k*n+i, k*n+(i+1) % n, k2*n+(i+1) % n, k2*n+i) for i in range(n)]
    if cap0 and not loop: faces.append(tuple(reversed(range(n))))
    if cap1 and not loop: faces.append(tuple((len(rings)-1)*n+i for i in range(n)))
    return verts, faces

def _basis(axis):
    ax, ay, az = axis; l = math.sqrt(ax*ax+ay*ay+az*az); ax, ay, az = ax/l, ay/l, az/l
    hx, hy, hz = (1, 0, 0) if abs(az) > .9 else (0, 0, 1)
    ux, uy, uz = ay*hz-az*hy, az*hx-ax*hz, ax*hy-ay*hx; l = math.sqrt(ux*ux+uy*uy+uz*uz)
    ux, uy, uz = ux/l, uy/l, uz/l
    return (ux, uy, uz), (ay*uz-az*uy, az*ux-ax*uz, ax*uy-ay*ux)

def circle(c, axis, r, n, phase=0.):
    u, w = _basis(axis)
    return [tuple(c[k]+r*(math.cos(phase+i*math.tau/n)*u[k]+math.sin(phase+i*math.tau/n)*w[k]) for k in range(3)) for i in range(n)]

def rod(p0, p1, r, n):
    axis = tuple(b-a for a, b in zip(p0, p1))
    return tube([circle(p0, axis, r, n), circle(p1, axis, r, n)])

def prism(poly, offset):
    return tube([poly, [tuple(p[k]+offset[k] for k in range(3)) for p in poly]])

def lathe(profile, n, centre=(0, 0), loop=False):
    rings = [[(centre[0]+r*math.cos(i*math.tau/n), centre[1]+r*math.sin(i*math.tau/n), z) for i in range(n)] for r, z in profile]
    return tube(rings, loop=loop)

def disc(r, z0, z1, n, centre=(0, 0)):
    return lathe([(r, z0), (r, z1)], n, centre)

def sphere(c, r, seg, rings, squash=1.):
    verts = [(c[0], c[1], c[2]-r*squash)]
    for j in range(1, rings):
        a = math.pi*j/rings-math.pi/2
        verts += [(c[0]+r*math.cos(a)*math.cos(i*math.tau/seg), c[1]+r*math.cos(a)*math.sin(i*math.tau/seg), c[2]+r*squash*math.sin(a)) for i in range(seg)]
    verts.append((c[0], c[1], c[2]+r*squash)); top = len(verts)-1; faces = []
    faces += [(0, 1+(i+1) % seg, 1+i) for i in range(seg)]
    for j in range(rings-2):
        b = 1+j*seg
        faces += [(b+i, b+(i+1) % seg, b+seg+(i+1) % seg, b+seg+i) for i in range(seg)]
    b = 1+(rings-2)*seg
    faces += [(b+i, b+(i+1) % seg, top) for i in range(seg)]
    return verts, faces

def place(mesh, yaw=0., at=(0, 0, 0), scale=1.):
    verts, faces = mesh; c, s = math.cos(yaw), math.sin(yaw)
    return [(at[0]+scale*(x*c-y*s), at[1]+scale*(x*s+y*c), at[2]+scale*z) for x, y, z in verts], faces

# ---------- terrain -----------------------------------------------------------
MAP_SAND, APRON_SAND, FAR_SAND = '#efd6a4', '#e6c48c', '#e9c995'

def ground_colour(x, y):
    d = max(abs(x)-MAP_X, abs(y)-MAP_Y, 0.)
    col = mix(hexlin(MAP_SAND), hexlin(APRON_SAND), smooth(d/1.2))
    return mix(col, hexlin(FAR_SAND), smooth((d-6)/10))

def ground(rings, rx=25., ry=23.):
    """Flat 12 x 9 grid of 0.8 m cells exactly at z=0, then apron rings out to an ellipse."""
    xs = [-MAP_X+.8*i for i in range(13)]; ys = [-MAP_Y+.8*j for j in range(10)]
    verts = [(x, y, 0.) for y in ys for x in xs]; idx = lambda i, j: j*13+i
    faces = [(idx(i, j), idx(i+1, j), idx(i+1, j+1), idx(i, j+1)) for j in range(9) for i in range(12)]
    loop = [idx(i, 0) for i in range(12)]+[idx(12, j) for j in range(9)]+[idx(i, 9) for i in range(12, 0, -1)]+[idx(0, j) for j in range(9, 0, -1)]
    prev = loop; n = len(loop)
    for k, d in enumerate(list(rings)+[None]):
        ring = []
        for b in loop:
            bx, by, _ = verts[b]; t = math.atan2(by, bx); ex, ey = rx*math.cos(t), ry*math.sin(t)
            dx, dy = ex-bx, ey-by; l = math.hypot(dx, dy); s = l if d is None else min(d, l)
            ring.append(len(verts)); verts.append((bx+dx/l*s, by+dy/l*s, 0.))
        faces += [(prev[i], prev[(i+1) % n], ring[(i+1) % n], ring[i]) for i in range(n)]
        prev = ring
    return verts, faces

def _cr(p0, p1, p2, p3, t):
    return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)

def crest_samples(points, count, closed):
    n = len(points); segs = n if closed else n-1
    get = (lambda i: points[i % n]) if closed else (lambda i: points[max(0, min(n-1, i))])
    out = []
    for k in range(count if closed else count+1):
        u = k/count*segs; i = min(int(u), segs-1); t = u-i
        out.append(tuple(_cr(get(i-1)[c], get(i)[c], get(i+1)[c], get(i+2)[c], t) for c in range(3)))
    return out

NEAR_RAMP = [(0, '#e3bb7c'), (.7, '#ebc78d'), (.9, '#f4dcb0'), (1, '#f4dcb0')]
FAR_RAMP = [(0, '#e9c995'), (1, '#f6e2bd')]
LEE_SHADE = hexlin('#d4a165')
FOOT = .0015   # dune feet just above the ground plane: over the QA's 1 mm coplanar test, far under a pixel

def dune(crest, count, nw, nl, closed=False, centre=(0, 0), wind=(1.8, .25), lee=(1., .15),
         stops=NEAR_RAMP, keep_out=None, shade=.38):
    """Sweep an asymmetric dune along a Catmull-Rom crest of (x, y, height) points.

    The gentle windward side (cosine profile) faces `centre`; the steep slip face
    ((1-t)^2) faces away and is painted a shade darker so the form reads from the top
    camera. The feet and the tapered open ends rest FOOT above the ground: nothing goes
    below z=0, and the nearly flat tips never share the ground's plane (no z-fighting).
    Returns (verts, faces, corner_colour_fn).
    """
    samples = crest_samples(crest, count, closed); m = len(samples); H = max(p[2] for p in crest)
    verts, side = [], []
    for k, (x, y, h) in enumerate(samples):
        a = samples[(k-1) % m] if closed else samples[max(k-1, 0)]
        b = samples[(k+1) % m] if closed else samples[min(k+1, m-1)]
        tx, ty = b[0]-a[0], b[1]-a[1]; l = math.hypot(tx, ty); nx, ny = -ty/l, tx/l
        if nx*(centre[0]-x)+ny*(centre[1]-y) < 0: nx, ny = -nx, -ny
        e = 1. if closed else math.sin(math.pi*k/(m-1))**.6
        hh = h*e; taper = .45+.55*e
        ww = (wind[0]*h+wind[1])*taper; wl = (lee[0]*h+lee[1])*taper
        if keep_out:
            while abs(x+nx*ww) < keep_out[0] and abs(y+ny*ww) < keep_out[1] and ww > .1: ww *= .9
        for j in range(nw):
            t = j/nw; f = (1-math.cos(math.pi*t))/2
            verts.append((x+nx*ww*(1-t), y+ny*ww*(1-t), FOOT+hh*f))
        verts.append((x, y, FOOT+hh))
        for j in range(1, nl+1):
            t = j/nl; f = (1-t)**2
            verts.append((x-nx*wl*t, y-ny*wl*t, FOOT+hh*f))
    n = nw+1+nl; faces, lee_face = [], []
    for k in range(m if closed else m-1):
        k2 = (k+1) % m
        for j in range(n-1):
            faces.append((k*n+j, k*n+j+1, k2*n+j+1, k2*n+j)); lee_face.append(j >= nw)
    def colour(corners, i):
        out = []
        for _, _, z in corners:
            c = ramp(stops, max(z, 0)/H)
            out.append(mix(c, LEE_SHADE, shade) if lee_face[i] else c)
        return out
    return verts, faces, colour

# Near dunes, crest (x, y, height). Windward faces the map; none enters map + 0.4 m.
NEAR_DUNES = {
    'B1': [(-8.5, 6.3, .7), (-5.5, 5.9, 1.0), (-2.4, 6.4, .8)],
    'B2': [(-1.5, 6.8, .9), (1.6, 6.3, 1.1), (4.6, 6.5, .8)],
    'B3': [(4.2, 5.9, .6), (6.8, 5.4, .9), (9.6, 6.0, .7)],
    'B4': [(-12, 9.8, 1.2), (-7, 8.8, 2.2), (-2, 10.2, 1.8)],
    'B5': [(-1, 9.6, 1.6), (4, 8.9, 2.4), (9, 10.4, 1.9), (13, 9.2, 1.2)],
    'L1': [(-9.6, -4.8, .6), (-10.2, -1.5, 1.3), (-10.0, 1.8, 1.1), (-10.8, 4.8, .8)],
    'L2': [(-8.4, -3.5, .35), (-7.5, -3.35, .5), (-6.6, -3.6, .35)],   # gentle bend: the slip face never folds over itself
    'R1': [(6.3, -3.4, .4), (6.7, -1.0, .6), (6.4, 1.6, .45)],
    'R2': [(9.0, -4.8, .8), (9.8, -1.2, 1.6), (9.3, 2.4, 1.4), (10.4, 5.2, 1.0)],
    'F1': [(-6.5, -5.6, .3), (-3.4, -5.3, .45), (-0.6, -5.8, .3)],
    'F2': [(1.4, -5.9, .3), (4.2, -5.4, .5), (7.2, -6.0, .35)],
    'F3': [(-9, -8.5, .6), (-4, -8.0, .9), (1, -8.6, .7)],
    'F4': [(2, -8.2, .7), (7, -7.9, 1.0), (11, -8.6, .6)],
}
RING_CENTRE = (0., 2.)
RING_RADIUS = [1.0, 1.04, .97, 1.02, 1.0, .96, 1.03, .98, 1.0, 1.05, .97, 1.0, 1.02, .96, 1.04, .99]
RING_HEIGHT = [2.4, 2.8, 3.3, 3.6, 3.8, 3.5, 3.0, 2.6, 2.2, 1.9, 1.6, 1.4, 1.4, 1.5, 1.8, 2.1]

def far_ring_crest():
    return [(RING_CENTRE[0]+17*s*math.cos(i*math.tau/16), RING_CENTRE[1]+14*s*math.sin(i*math.tau/16), h)
            for i, (s, h) in enumerate(zip(RING_RADIUS, RING_HEIGHT))]

# ---------- camp: ranger tent (local door faces -Y) -----------------------------
TENT_AT, TENT_YAW = (-6.35, .75), math.radians(64)

def tent(n):
    """Returns [(mesh, swatch or fn)] in local space; caller places with TENT_YAW/TENT_AT."""
    w, d, h = 1.05, 1.25, .9; secs = 5; L, C, R = [], [], []
    for k in range(secs):
        y = -d/2+d*k/(secs-1); rz = h-.05*math.sin(math.pi*k/(secs-1))
        L.append((-w/2, y, -.01)); C.append((0, y, rz)); R.append((w/2, y, -.01))
    verts = L+C+R; li, ci, ri = 0, secs, 2*secs
    faces = []
    for k in range(secs-1):
        faces.append((li+k, li+k+1, ci+k+1, ci+k)); faces.append((ci+k, ci+k+1, ri+k+1, ri+k))
    faces.append((li, ci, ri)); faces.append((ri+secs-1, ci+secs-1, li+secs-1))
    y0 = -d/2; out = [((verts, faces), 'leaf')]
    out.append((prism([(-.25, y0-.004, -.01), (.25, y0-.004, -.01), (0, y0-.004, .6)], (0, .0065, 0)), 'deep'))
    for s in (-1, 1):
        # Flaps lap over the door's edges (not flush along them) and reach 3 mm into the canvas: no contact faces.
        flap = [(s*.235, y0-.009, -.01), (s*.012, y0-.009, .55), (s*.32, y0-.009, .28)]
        out.append((prism(flap, (0, .012, 0)), 'cream'))
        out.append((rod((s*.5145, -d/2-.015, .012), (s*.5145, d/2+.015, .012), .013, n), 'amber'))
    for s in (-1, 1):
        py = s*(d/2+.01)
        out.append((rod((0, py, -.02), (0, py, h+.08), .014, n), 'umber'))
        peg = s*(d/2+.5)
        out.append((rod((0, py, h+.05), (0, peg, .02), .006, n), 'cream'))
        out.append((rod((0, peg, -.03), (0, peg, .06), .011, n), 'umber'))
    nx, nz = -.86/1.0076, .525/1.0076; mx, mz = -.2625, .42
    ring = circle((mx-nx*.007, 0, mz-nz*.007), (nx, 0, nz), .1, 2*n)
    out.append((prism(ring, (nx*.014, 0, nz*.014)), 'gold'))
    return out

# Camp props (from waterhole-cc0): (group, centre xy, yaw degrees, scale). Placed in Blender.
PROPS = [('crate-a', (-5.55, -.75), 12, .55), ('crate-b', (-5.85, -1.08), -20, .55)]
# CC0 boulders: (asset, xy, target height m, yaw degrees); all outside the map.
BOULDERS = [('namaqualand_boulder_04', (-5.5, 1.9), .55, 20), ('namaqualand_boulder_05', (-5.2, -2.4), .3, 75),
            ('namaqualand_boulder_03', (-7.6, 1.2), .7, 140), ('namaqualand_boulder_03', (5.6, 3.9), .6, 35),
            ('namaqualand_boulder_05', (6.3, 3.2), .32, 200), ('namaqualand_boulder_05', (5.4, -4.0), .28, 110),
            ('namaqualand_boulder_04', (-3.2, 4.4), .45, 300), ('namaqualand_boulder_05', (2.8, 4.5), .35, 160),
            ('namaqualand_boulder_04', (7.6, -1.6), .8, 250), ('namaqualand_boulder_03', (-5.6, -4.3), .35, 15)]
SOCKETS = {'map-origin': ((0, 0, 0), 0), 'camp': ((-4.0, 0, 0), 90), 'actor-nana': ((-5.9, -1.5, 0), 70)}

# ---------- oasis (origin = goal point; far side = +Y; Pong arrives from -X) -----
# Relief's mock (desert3d.html) and the 30 Oct Owner rule: a stop 20 Scratch units off stands on dry
# sand, so everything on the ground stays within 9 units (0.18 m) of the goal.
ENVELOPE = {'water': .11, 'grass': .172, 'trunk_base': .18}
# (node, trunk base xy, height, lean xy). Bases 0.137 m out on the far side, away from Pong (+X, +Y),
# leaning out and back so the crowns clear the pond from the top camera.
# (name, trunk base, height, crown offset from the base, frond fan (centre deg, half-angle deg)). Bases on the far side
# (+Y Blender = -Z glTF) inside 0.18 m; the canopies lean back, |x| <= 0.2 m, and clear Pong's wrong stops at x = +/-0.40 m.
PALMS = [('palm-1', (.045, .125), .80, (-.045, .29), (90., 42.)), ('palm-2', (-.062, .118), .64, (.04, .2), (80., 40.)),
         ('palm-3', (.112, .078), .50, (-.07, .15), (102., 40.))]
WRONG_STOPS = [(.40, 0.), (-.40, 0.)]   # Scratch goal +/- 20 units on Pong's line (Blender x)
CLEAR = {'above_z': .04, 'min_distance': .25, 'max_abs_x': .20}
TUFTS = [(.128, 32), (.126, 66), (.13, 104), (.127, 138), (.129, 168), (.126, -12), (.128, 205)]
TRUNK_R = .028

def pond(n):
    """Water r 0.098 inside a teal lip to 0.110, then the grass ring out to 0.172; all under 1.4 cm."""
    return [(disc(.098, .001, .010, n), 'water'),
            (lathe([(.095, .003), (.095, .012), (.103, .0135), (.110, .011), (.110, .002)], n, loop=True), 'teal'),
            (lathe([(.106, -.003), (.106, .005), (.150, .006), (.172, .001), (.172, -.003)], n, loop=True), 'grass'),
            (lathe([(.009, .0095), (.009, .0115), (.012, .0115), (.012, .0095)], 10, centre=(-.071, -.037), loop=True), 'white')]

def stake(n):
    """Thin ink stake on the origin. Top-down read: a white-ringed ink base on the water and a signal cap;
    from the stage camera: the white band and a larger signal pennant along +X."""
    H = .40
    return [(rod((0, 0, -.005), (0, 0, H), .009, n), 'ink'),
            (disc(.029, .0094, .0128, 2*n), 'ink'),
            (lathe([(.031, .0092), (.031, .0122), (.043, .0122), (.043, .0092)], 2*n, loop=True), 'white'),
            (rod((0, 0, .245), (0, 0, .272), .0105, n), 'white'),
            (prism([(0, -.003, H-.012), (0, -.003, H-.125), (.165, -.003, H-.07)], (0, .006, 0)), 'signal'),
            (sphere((0, 0, H), .03, n, 4, squash=.65), 'signal')]

def stake_target(n):
    """Signal ring on the water round the stake (r .046-.066, 1.6 mm high): what the top camera reads as the goal.
    Its own part (no outline shell); on the oasis-stake joint, so it hides with the stake."""
    return [(lathe([(.046, .0102), (.046, .0118), (.066, .0118), (.066, .0102)], 2*n, loop=True), 'signal')]

def palm(base, height, lean, segs, sides, fronds, frond_segs, fan=(90., 48.)):
    """Trunk from base, curving back to the crown at base+lean (m). The crown is a fan of fronds-1 fronds aimed at
    fan[0] (deg, 90 = +Y, the far side) +/- fan[1], plus one short frond back toward the pond: nothing reaches out
    along X, where Pong walks and stops."""
    rings = []
    for i in range(segs+1):
        t = i/segs; off = t**1.6; r = TRUNK_R*(1-.35*t)*(1.1 if i % 2 else 1.)
        rings.append(circle((base[0]+lean[0]*off, base[1]+lean[1]*off, -.01+height*t), (0, 0, 1), r, sides))
    out = [(tube(rings), 'umber')]
    top = (base[0]+lean[0], base[1]+lean[1], height-.02)
    length = .17+.12*height; centre, half = math.radians(fan[0]), math.radians(fan[1])
    fronds_at = [(centre+half*(2*f/(fronds-2)-1), 1-.22*abs(2*f/(fronds-2)-1)) for f in range(fronds-1)]+[(centre+math.pi, .45)]
    for a, scale in fronds_at:
        dx, dy = math.cos(a), math.sin(a); sx, sy = -dy, dx; ring_list = []; reach = length*scale
        for k in range(frond_segs+1):
            t = k/frond_segs; px, py = top[0]+dx*(.012+reach*t), top[1]+dy*(.012+reach*t)
            pz = top[2]+reach*(.22*t-.6*t*t); w = (.011+.05*math.sin(math.pi*min(t, .97)**.8))*(.6+.4*scale)
            th = .011 if 0 < k < frond_segs else .004
            if k == frond_segs: w = .006
            ring_list.append([(px-sx*w, py-sy*w, pz), (px, py, pz+th), (px+sx*w, py+sy*w, pz), (px, py, pz-th*.6)])
        out.append((tube(ring_list), lambda i, face: 'grass' if i < 4*frond_segs and i % 4 in (0, 1) else 'leaf'))
    for c in range(3):
        a = centre+c*math.tau/3
        out.append((sphere((top[0]+.024*math.cos(a), top[1]+.024*math.sin(a), top[2]-.022), .02, 6, 4), 'umber'))
    return out

def tuft(r, theta_deg, heights=(1, .8, .95, .7, .85)):
    t = math.radians(theta_deg); cx, cy = r*math.cos(t), r*math.sin(t); out = []
    for b, hb in enumerate(heights):
        a = t+math.radians(-50+27*b); dx, dy = math.cos(a), math.sin(a); px, py = -dy, dx
        ox, oy = cx+dx*.008, cy+dy*.008; bz = -.004-.0025*b  # stepped bases: no coplanar overlap
        verts = [(ox+px*.009, oy+py*.009, bz), (ox-px*.009, oy-py*.009, bz), (ox-dx*.006, oy-dy*.006, bz),
                 (cx+dx*.026, cy+dy*.026, .075*hb)]
        out.append(((verts, [(0, 2, 1), (0, 1, 3), (1, 2, 3), (2, 0, 3)]), lambda i, face: 'leaf' if i == 0 else 'grass'))
    return out

# ---------- trail ---------------------------------------------------------------
def footprints():
    out = []
    for ox, oy in ((-.045, -.03), (.045, .03)):
        ring0 = [(ox+.026*math.cos(i*math.tau/6), oy+.036*math.sin(i*math.tau/6), -.002) for i in range(6)]
        ring1 = [(x, y, .003) for x, y, _ in ring0]
        verts, faces = tube([ring0, ring1], cap0=False)
        out.append(((verts, faces), 'earth'))
    return out

def dust():
    p, q = 1., (1+5**.5)/2
    verts = [(-p, q, 0), (p, q, 0), (-p, -q, 0), (p, -q, 0), (0, -p, q), (0, p, q), (0, -p, -q), (0, p, -q),
             (q, 0, -p), (q, 0, p), (-q, 0, -p), (-q, 0, p)]
    s = .06/math.sqrt(p*p+q*q); verts = [(x*s, y*s, z*s*.62+.06*.62-.005) for x, y, z in verts]
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
             (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    return [((verts, faces), 'cream')]
