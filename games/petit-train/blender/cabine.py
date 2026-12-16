# Cabine de conduite : pupitre, instruments en relief, parois, plafond, porte, siège, essuie-glace, manipulateur.
# Repère de cab.js : x = droite, y = haut (rail = 0), z = vers l'arrière ; œil du conducteur (-0.36, 2.72, 0.95).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
import bmesh
from mathutils import Matrix

vide()
K = dict(dist=0.3)
Mat('coque', '#b9bcb8', 0.7, sale=0.22, **K)
Mat('coque2', '#a3a8a8', 0.65, sale=0.2, **K)
Mat('garni', '#4a5057', 0.75, sale=0.15, **K)
Mat('pupitre', '#30353b', 0.6, sale=0.15, **K)
Mat('fond', '#23272c', 0.55, sale=0.1, **K)
Mat('mousse', '#1d1f22', 0.85, sale=0.15, **K)
Mat('caout', '#131416', 0.85, sale=0.1, **K)
Mat('metal', '#a5abb0', 0.3, sale=0.12, metal=0.85, **K)
Mat('sol', '#2b2c2e', 0.92, sale=0.5, **K)
Mat('tissu', '#2c3f5c', 0.95, sale=0.25, **K)
Mat('rouge', '#a3231d', 0.4, sale=0.12, **K)
Mat('vert', '#2c7a48', 0.45, sale=0.05, **K)
Mat('jaune', '#d9a520', 0.45, sale=0.05, **K)
Mat('blanc', '#d8dad8', 0.5, sale=0.1, **K)
Mat('noirb', '#0e1114', 0.1, sale=0, ao=0.5, **K)
Mat('store', '#39433c', 0.8, sale=0.2, **K)
OBJ = []


def pose(bm, nom, mat, bev, seg, poids, angle=35):
    me = bpy.data.meshes.new(nom)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev:
        ar = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.45]
        bmesh.ops.bevel(bm, geom=ar, offset=bev, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(me); bm.free()
    me.materials.append(MATS[mat].bl())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(angle))
    a = me.attributes.new('poids', 'FLOAT', 'FACE')
    a.data.foreach_set('value', [poids] * len(me.polygons))
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    OBJ.append(o)
    return o


ID = lambda p: p
CO, SI = math.cos(-0.95), math.sin(-0.95)
PN = lambda p: (p[0], 2.0 + p[1] * CO - p[2] * SI, -0.08 + p[1] * SI + p[2] * CO)  # plan des instruments


def boite(x0, x1, y0, y1, z0, z1, mat, bev=0.01, seg=2, poids=1, T=ID):
    bm = bmesh.new()
    v = [bm.verts.new(B(T((x, y, z)))) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([v[i] for i in f])
    return pose(bm, 'b', mat, bev, seg, poids)


def profil(pts, x0, x1, mat, bev=0.01, seg=2, poids=1):
    """profil (z, y) extrudé selon x"""
    bm = bmesh.new()
    a = [bm.verts.new(B((x0, y, z))) for z, y in pts]
    b = [bm.verts.new(B((x1, y, z))) for z, y in pts]
    n = len(pts)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n):
        bm.faces.new([a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]])
    return pose(bm, 'p', mat, bev, seg, poids)


def tube(pts, r, mat, n=8, ferme=False, poids=1, T=ID, r2=None):
    P = [B(T(p)) for p in pts]
    bm = bmesh.new()
    rings = []
    u = None
    for i, p in enumerate(P):
        d = (P[(i + 1) % len(P)] if ferme or i < len(P) - 1 else p) - (P[i - 1] if ferme or i else p)
        d.normalize()
        if u is None:
            u = d.orthogonal().normalized()
        u = (u - d * u.dot(d)).normalized()
        v = d.cross(u)
        rr = r if r2 is None else r + (r2 - r) * i / (len(P) - 1)
        rings.append([bm.verts.new(p + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * rr) for k in range(n)])
    m = len(rings)
    for i in range(m if ferme else m - 1):
        a, b = rings[i], rings[(i + 1) % m]
        for k in range(n):
            bm.faces.new([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]])
    if not ferme:
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return pose(bm, 't', mat, 0, 0, poids, 50)


def disque(c, r, h, mat, axe=(0, 0, 1), n=20, bev=0.003, poids=1, T=ID):
    """cylindre de rayon r, de c à c + axe*h"""
    c = Vector(c); a = Vector(axe).normalized()
    u = a.orthogonal().normalized(); v = a.cross(u)
    bm = bmesh.new()
    R_ = [[bm.verts.new(B(T(tuple(c + a * e + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r)))) for k in range(n)] for e in (0, h)]
    bm.faces.new(R_[0][::-1]); bm.faces.new(R_[1])
    for k in range(n):
        bm.faces.new([R_[0][k], R_[0][(k + 1) % n], R_[1][(k + 1) % n], R_[1][k]])
    return pose(bm, 'd', mat, bev, 2 if bev else 0, poids)


def anneau(c, R_, r, mat, T=ID, n=32, poids=1):
    return tube([(c[0] + R_ * math.cos(2 * math.pi * i / n), c[1] + R_ * math.sin(2 * math.pi * i / n), c[2]) for i in range(n)], r, mat, 6, True, poids, T)


# ---------- Pupitre ----------
DP = 2.2  # finesse de texture du pupitre
cote = [(0.22, 1.33), (0.33, 1.70), (0.368, 1.755), (0.362, 1.805), (0.315, 1.828), (0.25, 1.812),
        (0.206, 1.781), (-0.380, 2.1995), (-0.362, 2.236), (-0.392, 2.256), (-0.47, 2.205), (-0.60, 2.118), (-0.62, 2.06), (-0.62, 1.33)]
profil(cote, -1.39, 1.39, 'pupitre', 0.008, 2, DP)
profil([(0.335, 1.765), (0.372, 1.752), (0.385, 1.79), (0.365, 1.826), (0.32, 1.845), (0.272, 1.832), (0.28, 1.812)], -1.02, 1.02, 'mousse', 0.008, 3, DP)  # bord rembourré
# bouches d'air du dégivrage, contre la vitre
for x0 in (-1.1, -0.3, 0.5):
    for k in range(3):
        boite(x0, x0 + 0.6, 2.155 - k * 0.018, 2.172 - k * 0.018, -0.515 - k * 0.028, -0.505 - k * 0.028, 'caout', 0, 0, 1)
# cadre du tableau d'instruments + séparations de modules
for x in (-1.345, -1.06, -0.765, 0.085, 0.565, 1.345):
    boite(x - 0.006, x + 0.006, -0.35, 0.35, -0.01, 0.012, 'garni', 0.003, 2, DP, PN)
for y in (-0.352, 0.345):
    boite(-1.35, 1.35, y - 0.008, y + 0.008, -0.01, 0.014, 'garni', 0.004, 2, DP, PN)
# visière au-dessus des cadrans
bm_ = [(-0.80, 0.30), (-0.78, 0.335), (-0.70, 0.35), (0.02, 0.35), (0.06, 0.335), (0.075, 0.30)]
tube([(x, y - 0.005, 0.035) for x, y in bm_], 0.016, 'mousse', 8, False, DP, PN)
boite(-0.79, 0.065, 0.318, 0.35, 0.0, 0.085, 'mousse', 0.01, 3, DP, PN)
# cadrans : lunettes en relief et vis
for x, y, r in ((-0.36, 0.0, 0.16), (-0.66, 0.1, 0.075), (-0.66, -0.12, 0.075), (-0.06, 0.08, 0.075)):
    anneau((x, y, 0.006), r * 1.075, 0.011 if r > 0.1 else 0.008, 'caout', PN, 40, DP)
    anneau((x, y, 0.012), r * 1.02, 0.004, 'metal', PN, 40, DP)
for x in (-0.62, -0.5, -0.38, -0.26, -0.14):  # voyants
    anneau((x, 0.27, 0.005), 0.021, 0.0045, 'metal', PN, 16, DP)
# écran
for a, b, c, d in ((0.08, 0.56, 0.175, 0.2), (0.08, 0.56, -0.12, -0.095), (0.08, 0.105, -0.12, 0.2), (0.535, 0.56, -0.12, 0.2)):
    boite(a + 0.012, b + 0.0, c, d, -0.005, 0.026, 'caout', 0.006, 2, DP, PN)
for i in range(6):
    boite(0.135 + i * 0.066, 0.18 + i * 0.066, -0.17, -0.14, 0, 0.012, 'garni', 0.004, 2, DP, PN)
# manipulateur : couloir
for s in (-1, 1):
    boite(-0.9 + s * 0.034 - 0.009, -0.9 + s * 0.034 + 0.009, -0.29, 0.29, -0.005, 0.018, 'metal', 0.004, 2, DP, PN)
# rangées de boutons à droite
coul = ['blanc', 'garni', 'vert', 'garni', 'jaune', 'garni', 'blanc', 'garni', 'garni', 'rouge', 'garni', 'blanc']
for i in range(12):
    x, y = 0.655 + (i % 6) * 0.115, 0.26 - (i // 6) * 0.115
    boite(x - 0.034, x + 0.034, y - 0.034, y + 0.034, -0.004, 0.01, 'caout', 0.004, 2, DP, PN)
    boite(x - 0.026, x + 0.026, y - 0.026, y + 0.026, 0, 0.018, coul[i], 0.005, 2, DP, PN)
for i in range(3):  # interrupteurs à levier
    x = 0.655 + i * 0.07
    disque((x, 0.0, 0), 0.016, 0.01, 'metal', (0, 0, 1), 12, 0.002, DP, PN); tube([(x, 0, 0.01), (x, 0.012, 0.05)], 0.004, 'metal', 8, False, DP, PN, 0.007)
for x in (0.82, 1.05):
    anneau((x, -0.18, 0.004), 0.038, 0.006, 'metal', PN, 24, DP)
# arrêt d'urgence
disque((1.24, -0.12, 0), 0.05, 0.012, 'jaune', (0, 0, 1), 28, 0.004, DP, PN); disque((1.24, -0.12, 0.012), 0.018, 0.02, 'metal', (0, 0, 1), 16, 0, DP, PN)
disque((1.24, -0.12, 0.03), 0.036, 0.024, 'rouge', (0, 0, 1), 28, 0.009, DP, PN)
# radio : combiné et cordon
boite(-1.28, -1.12, -0.2, 0.2, -0.005, 0.02, 'garni', 0.008, 3, DP, PN)
boite(-1.225, -1.175, -0.11, 0.11, 0.035, 0.07, 'caout', 0.014, 3, DP, PN)
for y in (-0.12, 0.12):
    boite(-1.235, -1.165, y - 0.035, y + 0.035, 0.015, 0.072, 'caout', 0.014, 3, DP, PN)
hel = []
for i in range(120):
    t = i / 119
    a = i * 0.9
    hel.append((-1.2 + 0.11 * math.sin(t * math.pi) * 0.5 + 0.012 * math.cos(a), -0.15 - 0.10 * math.sin(t * math.pi) + 0.05 * t, 0.03 + 0.012 * math.sin(a) + 0.01))
tube(hel, 0.0035, 'caout', 5, False, DP * 0.6, PN)
# caissons sous le pupitre, repose-pied
boite(-1.38, -0.72, 1.33, 1.75, -0.55, 0.2, 'fond', 0.01, 2, 0.5); boite(0.3, 1.38, 1.33, 1.75, -0.55, 0.2, 'fond', 0.01, 2, 0.5)
boite(-0.6, -0.1, 1.33, 1.43, -0.05, 0.25, 'metal', 0.01, 2, 0.5)

# ---------- Consoles latérales ----------
for s in (-1, 1):
    a, b = sorted((1.42 * s, 1.08 * s))
    boite(a, b, 1.33, 1.80, 0.22, 1.4, 'pupitre', 0.02, 3, 1.4)
    a, b = sorted((1.36 * s, 1.14 * s))
    boite(a, b, 1.79, 1.85, 0.62, 1.3, 'mousse', 0.025, 4, 1.4)  # accoudoir
    for i in range(4):
        x = (1.2 + (i % 2) * 0.1) * s
        z = 0.38 + (i // 2) * 0.09
        boite(x - 0.026, x + 0.026, 1.79, 1.812, z - 0.026, z + 0.026, ('garni', 'blanc', 'garni', 'vert')[i], 0.005, 2, 1.8)

# ---------- Parois latérales avec fenêtre à coins ronds ----------
ZL = lambda y: -0.60 + 0.52 * min(1, max(0, (y - 2.12) / 1.08))  # ligne du pare-brise
ZP = lambda s, y: ZL(y) + s * (1.86 - ZL(y))
N = 64
S0, S1, Y0, Y1 = 0.10, 0.62, 2.2, 3.04
for sx in (-1, 1):
    bm = bmesh.new()
    cs, cy, hs, hy = (S0 + S1) / 2, (Y0 + Y1) / 2, (S1 - S0) / 2 * 2.3, (Y1 - Y0) / 2
    inn, out, joint = [], [], []
    for i in range(N):
        a = 2 * math.pi * (i + 0.5) / N
        ca, sa = math.cos(a), math.sin(a)
        e = 2 / 7
        u, v = math.copysign(abs(ca) ** e, ca) * hs, math.copysign(abs(sa) ** e, sa) * hy
        inn.append((cs + u / 2.3, cy + v))
        k = min((((1.0 if ca > 0 else 0.0) - cs) / (ca or 1e-9)) if abs(ca) > 1e-6 else 1e9, (((3.4 if sa > 0 else 1.3) - cy) / (sa or 1e-9)) if abs(sa) > 1e-6 else 1e9)
        out.append((cs + ca * k, cy + sa * k))
    for crn in ((0.0, 1.3), (1.0, 1.3), (1.0, 3.4), (0.0, 3.4)):  # coins exacts
        j = min(range(N), key=lambda i: (out[i][0] - crn[0]) ** 2 + ((out[i][1] - crn[1]) / 2) ** 2)
        out[j] = crn
    X = 1.43 * sx
    X2 = 1.50 * sx
    vi = [bm.verts.new(B((X, y, ZP(s, y)))) for s, y in inn]
    vo = [bm.verts.new(B((X, y, ZP(s, y)))) for s, y in out]
    ve = [bm.verts.new(B((X2, y, ZP(s, y)))) for s, y in inn]
    vf = [bm.verts.new(B((X2, y, ZP(s, y)))) for s, y in out]
    for i in range(N):
        j = (i + 1) % N
        bm.faces.new([vi[i], vi[j], vo[j], vo[i]]); bm.faces.new([vi[j], vi[i], ve[i], ve[j]]); bm.faces.new([ve[j], ve[i], vf[i], vf[j]]); bm.faces.new([vo[i], vo[j], vf[j], vf[i]])
    pose(bm, 'paroi', 'coque', 0, 0, 1)
    tube([(X - 0.004 * sx, y, ZP(s, y)) for s, y in inn], 0.017, 'caout', 8, True, 1.2)
    # montant de la vitre coulissante, poignée
    zm = ZP(0.42, 2.6)
    boite(min(X, X2), max(X, X2), Y0, Y1, zm - 0.012, zm + 0.012, 'caout', 0.003, 2)
    tube([(X - 0.015 * sx, 2.55, zm + 0.02), (X - 0.05 * sx, 2.57, zm + 0.02), (X - 0.05 * sx, 2.67, zm + 0.02), (X - 0.015 * sx, 2.69, zm + 0.02)], 0.007, 'metal', 8)
    # panneau bas rapporté, plinthe, main montante
    a, b = sorted((X, X - 0.018 * sx))
    boite(a, b, 1.84, 2.12, 0.0, 1.0, 'coque2', 0.008, 2); boite(a, b, 1.40, 2.12, 1.06, 1.8, 'coque2', 0.008, 2); boite(a, b, 2.2, 3.1, 1.06, 1.8, 'coque2', 0.008, 2)
    tube([(X - 0.01 * sx, 2.2, 1.0), (X - 0.06 * sx, 2.22, 1.0), (X - 0.06 * sx, 2.98, 1.0), (X - 0.01 * sx, 3.0, 1.0)], 0.013, 'metal', 10)
    for y, z in ((1.88, 0.04), (2.08, 0.04), (1.88, 0.96), (2.08, 0.96), (2.24, 1.1), (3.06, 1.1), (2.24, 1.76), (3.06, 1.76)):
        disque((X - 0.018 * sx, y, z), 0.008, 0.003, 'metal', (-sx, 0, 0), 8, 0)


# ---------- Montants, traverse, stores ----------
def poutre(p, q, w, d, mat, bev=0.035):
    a, b = Vector(p), Vector(q)
    t = (b - a).normalized()
    X_ = Vector((1, 0, 0)); X_ = (X_ - t * X_.dot(t)).normalized() if abs(t.x) < 0.9 else Vector((0, 1, 0))
    Y_ = t.cross(X_)
    L = (b - a).length
    return boite(-w / 2, w / 2, 0, L, -d / 2, d / 2, mat, bev, 4, 1.2, lambda s: tuple(a + X_ * s[0] + t * s[1] + Y_ * s[2]))


for s in (-1, 1):
    poutre((1.40 * s, 2.02, -0.655), (1.25 * s, 3.32, -0.03), 0.2, 0.15, 'garni')
    tube([(1.27 * s, 2.42, -0.40), (1.215 * s, 2.45, -0.34), (1.17 * s, 2.86, -0.14), (1.2 * s, 2.92, -0.16)], 0.012, 'metal', 10)
boite(-1.3, 1.3, 3.2, 3.36, -0.16, 0.02, 'garni', 0.03, 4)
boite(-1.36, 1.36, 2.085, 2.125, -0.665, -0.605, 'caout', 0.01, 2)
for a, b, h in ((-1.12, -0.03, 0.13), (0.03, 1.12, 0.06)):  # stores à rouleau
    tube([(a, 3.205, 0.045), (b, 3.205, 0.045)], 0.03, 'garni', 14)
    for x in (a, b):
        boite(x - 0.012, x + 0.012, 3.16, 3.27, 0.0, 0.085, 'metal', 0.006, 2)
    boite(a + 0.03, b - 0.03, 3.19 - h, 3.2, 0.012, 0.016, 'store', 0, 0); tube([(a + 0.03, 3.19 - h, 0.014), (b - 0.03, 3.19 - h, 0.014)], 0.008, 'metal', 8)

# ---------- Plafond ----------
boite(-1.5, 1.5, 3.37, 3.42, -0.1, 1.9, 'coque', 0, 0, 0.7)
for s in (-1, 1):  # gorges d'angle
    a, b = sorted((1.43 * s, 1.2 * s))
    boite(a, b, 3.28, 3.40, 0.0, 1.85, 'coque', 0.05, 5, 0.8)
boite(-0.62, 0.62, 3.325, 3.38, 0.65, 1.35, 'coque2', 0.015, 3, 0.9)
for k in range(8):
    boite(-0.95, -0.70, 3.345, 3.375, 0.7 + k * 0.045, 0.725 + k * 0.045, 'garni', 0.003, 1, 0.8)
disque((0.9, 3.372, 0.9), 0.11, -0.012, 'garni', (0, 1, 0), 28, 0.004)
for i in range(37):  # haut-parleur
    r, n_ = ((0, 1), (0.03, 6), (0.06, 12), (0.088, 18))[0 if i == 0 else 1 if i < 7 else 2 if i < 19 else 3]
    a = 2 * math.pi * i / n_
    disque((0.9 + r * math.cos(a), 3.3602, 0.9 + r * math.sin(a)), 0.007, -0.001, 'caout', (0, 1, 0), 6, 0)

# ---------- Cloison arrière ----------
boite(-1.5, 1.5, 1.3, 3.4, 1.82, 1.88, 'coque', 0, 0, 0.7)
boite(0.2, 1.0, 1.33, 3.24, 1.79, 1.83, 'garni', 0.01, 2, 0.8); boite(0.245, 0.955, 1.36, 3.2, 1.775, 1.82, 'coque2', 0.012, 3, 0.8)
boite(0.36, 0.84, 2.45, 3.02, 1.768, 1.79, 'caout', 0.03, 3, 0.8); boite(0.385, 0.815, 2.475, 2.995, 1.764, 1.78, 'noirb', 0, 0, 0.8)
tube([(0.33, 2.22, 1.775), (0.33, 2.22, 1.73), (0.45, 2.22, 1.73)], 0.011, 'metal', 10)
boite(0.28, 0.92, 1.38, 1.6, 1.768, 1.78, 'metal', 0.004, 2, 0.6)
boite(-1.2, -0.5, 2.15, 3.1, 1.74, 1.83, 'coque2', 0.015, 3, 0.9)  # armoire électrique
for r in range(2):
    boite(-1.14, -0.56, 2.72 - r * 0.22, 2.86 - r * 0.22, 1.735, 1.745, 'fond', 0.003, 1)
    for i in range(11):
        boite(-1.12 + i * 0.05, -1.085 + i * 0.05, 2.75 - r * 0.22, 2.83 - r * 0.22, 1.722, 1.74, 'caout', 0.004, 1)
        boite(-1.115 + i * 0.05, -1.09 + i * 0.05, 2.79 - r * 0.22, 2.81 - r * 0.22, 1.71, 1.73, 'blanc' if (i * 7 + r) % 9 else 'rouge', 0.002, 1)
boite(-0.95, -0.75, 2.95, 3.05, 1.732, 1.742, 'jaune', 0.002, 1)
disque((-0.2, 1.6, 1.72), 0.075, 0.42, 'rouge', (0, 1, 0), 24, 0.025); disque((-0.2, 2.02, 1.72), 0.025, 0.06, 'caout', (0, 1, 0), 12, 0.004)  # extincteur
tube([(-0.2, 2.06, 1.72), (-0.12, 2.06, 1.70), (-0.1, 1.95, 1.69), (-0.11, 1.72, 1.68)], 0.01, 'caout', 8); boite(-0.275, -0.125, 1.78, 1.9, 1.64, 1.646, 'blanc', 0, 0)
for x in (-0.02, 0.1):
    tube([(x, 2.9, 1.82), (x, 2.88, 1.77), (x, 2.92, 1.75)], 0.008, 'metal', 8)
boite(-0.35, 0.1, 2.35, 2.7, 1.812, 1.822, 'metal', 0.003, 1); boite(-0.335, 0.085, 2.365, 2.685, 1.808, 1.82, 'blanc', 0, 0)

# ---------- Sol et siège de l'accompagnateur ----------
boite(-1.5, 1.5, 1.26, 1.33, -0.65, 1.88, 'sol', 0, 0, 0.5)
boite(0.62, 1.04, 1.74, 1.83, 0.92, 1.36, 'tissu', 0.035, 4); boite(0.62, 1.04, 1.86, 2.5, 1.33, 1.43, 'tissu', 0.035, 4)
boite(0.70, 0.96, 2.53, 2.7, 1.36, 1.42, 'tissu', 0.025, 4); tube([(0.78, 2.45, 1.39), (0.78, 2.58, 1.39)], 0.01, 'metal'); tube([(0.88, 2.45, 1.39), (0.88, 2.58, 1.39)], 0.01, 'metal')
disque((0.83, 1.33, 1.14), 0.05, 0.42, 'metal', (0, 1, 0), 16, 0); disque((0.83, 1.33, 1.14), 0.17, 0.025, 'garni', (0, 1, 0), 24, 0.006)

# ---------- Pièces mobiles (cuites à l'écart, ramenées à l'origine à l'export) ----------
DM, DE = 20, 30
M_ = lambda p: (p[0] + DM, p[1], p[2])
disque((0, 0, -0.02), 0.028, 0.035, 'caout', (0, 0, 1), 20, 0.008, 3, M_); tube([(0, 0, 0), (0, 0, 0.15)], 0.011, 'metal', 12, False, 3, M_)
disque((-0.085, 0, 0.17), 0.027, 0.17, 'mousse', (1, 0, 0), 20, 0.01, 3, M_)
for x in (-0.088, 0.072):
    disque((x, 0, 0.17), 0.029, 0.016, 'metal', (1, 0, 0), 20, 0.004, 3, M_)
disque((0.09, 0, 0.17), 0.016, 0.008, 'rouge', (1, 0, 0), 14, 0.003, 3, M_)
E_ = lambda p: (p[0] + DE, p[1], p[2])
disque((0, 0, -0.02), 0.032, 0.045, 'caout', (0, 0, 1), 18, 0.008, 2, E_)
boite(-0.018, 0.018, 0.0, 0.3, -0.004, 0.016, 'caout', 0.005, 2, 2, E_); boite(-0.009, 0.009, 0.28, 0.6, 0.0, 0.012, 'caout', 0.003, 2, 2, E_)
tube([(0, 0.05, 0.02), (0, 0.27, 0.018)], 0.006, 'metal', 8, False, 2, E_)
boite(-0.007, 0.007, 0.16, 0.88, -0.026, -0.008, 'caout', 0.002, 1, 2, E_)
boite(-0.011, 0.011, 0.34, 0.74, -0.012, 0.002, 'garni', 0.003, 1, 2, E_)
for y in (0.2, 0.36, 0.5, 0.68, 0.84):
    boite(-0.013, 0.013, y - 0.012, y + 0.012, -0.02, 0.004, 'garni', 0.003, 1, 2, E_)

# ---------- Dépliage, cuisson, export ----------
bpy.ops.object.select_all(action='DESELECT')
for o in OBJ:
    o.select_set(True)
bpy.context.view_layer.objects.active = OBJ[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.name = 'cabine'
me = o.data
me.uv_layers.new(name='UVMap')
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
uv, pd = me.uv_layers['UVMap'].data, me.attributes['poids'].data
for p in me.polygons:
    k = pd[p.index].value
    for l in p.loop_indices:
        uv[l].uv = uv[l].uv * k
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.0012)
bpy.ops.object.mode_set(mode='OBJECT')
me.calc_loop_triangles()
print('  cabine', len(me.loop_triangles), 'triangles')
bpy.context.scene.cycles.samples = 8
cuire_tout('cabine', o, [], 2048, 0, 0, 12)
me.attributes.remove(me.attributes['poids'])
sorties = []
for nom, a, b, d in (('cabine', -5, 5, 0), ('manipulateur', DM - 2, DM + 2, DM), ('essuie', DE - 2, DE + 2, DE)):
    c = o.copy(); c.data = me.copy(); c.name = nom + '_'
    bpy.context.scene.collection.objects.link(c)
    bm = bmesh.new(); bm.from_mesh(c.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not a < v.co.x < b], context='VERTS')
    bmesh.ops.translate(bm, verts=bm.verts, vec=(-d, 0, 0))
    bm.to_mesh(c.data); bm.free()
    sorties.append(c)
o.name = 'source'
for c in sorties:
    c.name = c.name.rstrip('_')
exporter(os.path.join(ASSETS, 'cabine.glb'), sorties)
