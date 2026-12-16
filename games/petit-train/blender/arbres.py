# Arbres et buissons d'hiver du Hainaut, entièrement générés ici (aucun modèle externe), photographiés sous 8 angles.
# Sortie : outils/brut/arbres/<nom>_<vue>.png + mesures.json, rangés ensuite par outils/atlas-arbres.mjs.
import bpy, math, os, random, json, sys
from mathutils import Vector, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import vide, lin

SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'outils', 'brut', 'arbres')
os.makedirs(SORTIE, exist_ok=True)
SEULS = os.environ.get('ARBRES', '').split(',') if os.environ.get('ARBRES') else None
HAUT = Vector((0, 0, 1))


class Arbre:
    def __init__(s, graine):
        s.R = random.Random(graine)
        s.gros, s.fins, s.bouts, s.feuilles = [], [], [], []

    def perp(s, d):
        a = d.cross(HAUT)
        if a.length < 0.05:
            a = d.cross(Vector((1, 0, 0)))
        return a.normalized()

    # branche courbe puis ses rameaux ; N = réglages par niveau
    def pousse(s, N, k, p, d, L, r):
        R, n = s.R, N[k]
        m = n.get('seg', 5)
        pts, dirs, az = [(p.copy(), r)], [d.copy()], R.random() * 6.28
        q = p.copy()
        for i in range(m):
            t = (i + 1) / m
            d = (d + Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))) * n.get('tordu', 0.1) + HAUT * n.get('monte', 0.05) * (1 + t) / 1.5).normalized()
            q = q + d * (L / m)
            pts.append((q.copy(), r * (1 - t * n.get('fuite', 0.75))))
            dirs.append(d.copy())
        (s.gros if r > 0.035 else s.fins).append(pts)
        s.bouts.append((q.copy(), d.copy(), k))
        if k + 1 >= len(N):
            return
        c = N[k + 1]
        nb = max(1, int(c['nb'] * (0.75 + R.random() * 0.5) * (1 if k == 0 else min(1.5, max(0.45, L / n.get('type', L))))))
        for j in range(nb):
            t = c.get('de', 0.2) + (1 - c.get('de', 0.2)) * (j + R.random() * 0.8) / nb
            t = min(t, 0.99)
            i = min(m - 1, int(t * m)); f = t * m - i
            b = pts[i][0].lerp(pts[i + 1][0], f); rb = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f
            az += 2.4 + R.gauss(0, 0.35)
            D = dirs[i + 1]
            an = math.radians(c['angle'] + R.gauss(0, c.get('flou', 9)) + c.get('ouvre', 0) * (1 - t))
            e = Quaternion(D, az) @ (Quaternion(s.perp(D), an) @ D)
            forme = c['forme'](t) if 'forme' in c else 1 - 0.55 * t
            l2 = L * c['long'] * forme * (0.75 + R.random() * 0.5)
            s.pousse(N, k + 1, b, e, l2, min(rb * 0.8, max(0.006, r * c.get('gros', 0.45) * (0.6 + 0.5 * forme))))


def courbes(nom, listes, mat, res):
    if not listes:
        return None
    cu = bpy.data.curves.new(nom, 'CURVE')
    cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = res; cu.use_fill_caps = False
    for pts in listes:
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for i, (p, r) in enumerate(pts):
            sp.points[i].co = (p.x, p.y, p.z, 1); sp.points[i].radius = r
    o = bpy.data.objects.new(nom, cu)
    o.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(o)
    return o


def ecorce(nom, a, b, mousse=0.35, bouleau=False, echelle=6.0):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); bs.inputs['Roughness'].default_value = 0.95
    bs.inputs['Specular IOR Level'].default_value = 0.1
    co = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); L.new(co.outputs['Position'], mp.inputs['Vector'])
    mp.inputs['Scale'].default_value = (1, 1, 5.0 if bouleau else 0.25)
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = echelle; no.inputs['Detail'].default_value = 6; L.new(mp.outputs['Vector'], no.inputs['Vector'])
    ra = N.new('ShaderNodeValToRGB'); L.new(no.outputs['Fac'], ra.inputs['Fac'])
    ra.color_ramp.elements[0].position = 0.4 if not bouleau else 0.36; ra.color_ramp.elements[1].position = 0.62 if not bouleau else 0.44
    ra.color_ramp.elements[0].color = lin(a); ra.color_ramp.elements[1].color = lin(b)
    mi = N.new('ShaderNodeMix'); mi.data_type = 'RGBA'; L.new(ra.outputs['Color'], mi.inputs[6]); mi.inputs[7].default_value = lin('#5c6134')
    # mousse : côté nord-ouest et bas du tronc
    se = N.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Normal'], se.inputs['Vector'])
    mt = N.new('ShaderNodeMath'); mt.operation = 'MULTIPLY_ADD'; L.new(se.outputs['Y'], mt.inputs[0]); mt.inputs[1].default_value = 0.5 * mousse; mt.inputs[2].default_value = 0.35 * mousse
    mt.use_clamp = True
    L.new(mt.outputs[0], mi.inputs[0]); L.new(mi.outputs[2], bs.inputs['Base Color']); L.new(bs.outputs[0], out.inputs[0])
    return m


def uni(nom, cols):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); bs.inputs['Roughness'].default_value = 0.9; bs.inputs['Specular IOR Level'].default_value = 0.15
    gi = N.new('ShaderNodeNewGeometry'); ra = N.new('ShaderNodeValToRGB'); L.new(gi.outputs['Random Per Island'], ra.inputs['Fac'])
    while len(ra.color_ramp.elements) < len(cols):
        ra.color_ramp.elements.new(0.5)
    for i, c in enumerate(cols):
        ra.color_ramp.elements[i].position = i / max(1, len(cols) - 1); ra.color_ramp.elements[i].color = lin(c)
    L.new(ra.outputs['Color'], bs.inputs['Base Color']); L.new(bs.outputs[0], out.inputs[0])
    return m


def feuillage(nom, pos, taille, mat, R, long=1.6):
    V, F = [], []
    for p in pos:
        a = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()
        b = a.cross(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)))).normalized()
        t = taille * (0.6 + R.random() * 0.8)
        i = len(V)
        V += [p - a * t * long / 2, p + b * t / 2, p + a * t * long / 2, p - b * t / 2]
        F.append((i, i + 1, i + 2, i + 3))
    me = bpy.data.meshes.new(nom); me.from_pydata(V, [], F); me.materials.append(mat)
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o)
    return o


# ---------- Essences (hauteur d'environ 10 unités, remise à 1 ensuite) ----------
rond = lambda t: 0.45 + 0.75 * math.sin(math.pi * min(1, 0.15 + t * 0.85)) ** 0.8
cone = lambda t: max(0.12, 1.05 - t)
E = {}


def essence(f):
    E[f.__name__] = f
    return f


def chene_base(g, large=1.0):
    a = Arbre(g)
    N = [dict(seg=6, tordu=0.06, monte=0.1, fuite=0.5),
         dict(nb=13, de=0.42, angle=50, ouvre=26, flou=10, long=1.12 * large, forme=lambda t: 0.85 + 0.3 * t, gros=0.46, seg=8, tordu=0.17, monte=0.12, fuite=0.85),
         dict(nb=10, de=0.25, angle=50, long=0.46, gros=0.36, seg=6, tordu=0.2, monte=0.08),
         dict(nb=8, de=0.15, angle=46, long=0.46, gros=0.38, seg=4, tordu=0.2, monte=0.06),
         dict(nb=7, de=0.1, angle=42, long=0.5, gros=0.42, seg=3, tordu=0.18, monte=0.06),
         dict(nb=2, de=0.2, angle=38, long=0.6, gros=0.7, seg=2, tordu=0.15, monte=0.05)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 4.6, 0.3)
    return a


@essence
def chene():
    a = chene_base(3)
    return a, ('#4a4238', '#6f665a'), ('#5b5045',), None


@essence
def chene_feuilles():  # le chêne garde une partie de ses feuilles mortes
    a = chene_base(8, 0.92)
    P = [p + Vector((a.R.gauss(0, .12), a.R.gauss(0, .12), a.R.gauss(0, .12))) for p, d, k in a.bouts if k >= 3 and a.R.random() < 0.5 - 0.045 * p.z for _ in range(3)]
    return a, ('#4a4238', '#6f665a'), ('#5b5045',), (P, 0.13, ['#5f4a35', '#7a6145', '#6b523a', '#8a7253'])


@essence
def frene():
    a = Arbre(21)
    N = [dict(seg=8, tordu=0.05, monte=0.12, fuite=0.7),
         dict(nb=21, de=0.28, angle=44, flou=8, long=0.52, forme=rond, gros=0.42, seg=7, tordu=0.1, monte=0.16, fuite=0.8),
         dict(nb=11, de=0.2, angle=42, long=0.45, gros=0.4, seg=5, tordu=0.12, monte=0.14),
         dict(nb=8, de=0.15, angle=42, long=0.48, gros=0.42, seg=4, tordu=0.12, monte=0.14),
         dict(nb=5, de=0.2, angle=38, long=0.5, gros=0.6, seg=3, tordu=0.1, monte=0.16)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 9, 0.24)
    return a, ('#6a675c', '#8f8b7e'), ('#7d7869',), None


@essence
def lierre():  # frêne couvert de lierre, très courant au bord des voies
    a, e, f, _ = frene()
    P = []
    for pts in a.gros:
        for (p, r), (q, r2) in zip(pts, pts[1:]):
            if p.z > 7.2 or r < 0.05:
                continue
            for _ in range(int(220 * (q - p).length * (0.35 + r * 3))):
                c = p.lerp(q, a.R.random())
                P.append(c + Vector((a.R.gauss(0, 1), a.R.gauss(0, 1), a.R.gauss(0, 0.6))) * (r + 0.16))
    return a, e, f, (P, 0.11, ['#26351a', '#34471f', '#2c3d1d', '#475a2a'])


@essence
def peuplier():  # peuplier du Canada, en rideaux le long du canal, avec ses boules de gui
    a = Arbre(33)
    N = [dict(seg=10, tordu=0.025, monte=0.1, fuite=0.85),
         dict(nb=46, de=0.22, angle=44, ouvre=14, flou=7, long=0.34, forme=lambda t: 1.1 - 0.75 * t, gros=0.28, seg=7, tordu=0.07, monte=0.17, fuite=0.85),
         dict(nb=9, de=0.2, angle=38, long=0.42, gros=0.38, seg=5, tordu=0.1, monte=0.16),
         dict(nb=7, de=0.2, angle=36, long=0.45, gros=0.45, seg=3, tordu=0.1, monte=0.14),
         dict(nb=3, de=0.2, angle=34, long=0.55, gros=0.6, seg=2, tordu=0.1, monte=0.12)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 10, 0.2)
    P = []
    for p, d, k in a.R.sample([b for b in a.bouts if b[2] == 2 and 3.5 < b[0].z < 8.8], 9):
        g = 0.15 + a.R.random() * 0.14
        for _ in range(420):
            v = Vector((a.R.gauss(0, 1), a.R.gauss(0, 1), a.R.gauss(0, 1))).normalized() * g * a.R.random() ** 0.45
            P.append(p + v)
    return a, ('#69675d', '#8d8a7c'), ('#80796a',), (P, 0.035, ['#6f7a3a', '#8a9148', '#5d6a30'])


@essence
def peuplier_italie():
    a = Arbre(41)
    N = [dict(seg=10, tordu=0.02, monte=0.1, fuite=0.85),
         dict(nb=44, de=0.1, angle=24, flou=5, long=0.3, forme=lambda t: 1.05 - 0.7 * t, gros=0.3, seg=6, tordu=0.05, monte=0.3, fuite=0.8),
         dict(nb=8, de=0.15, angle=24, long=0.45, gros=0.45, seg=4, tordu=0.06, monte=0.3),
         dict(nb=5, de=0.2, angle=24, long=0.5, gros=0.5, seg=3, tordu=0.06, monte=0.3)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 10, 0.17)
    return a, ('#5c574c', '#7b7567'), ('#77705f',), None


@essence
def saule_tetard():
    a = Arbre(52)
    a.gros.append([(Vector((0.05 * math.sin(i), 0.04 * math.cos(i * 2), i * 0.55)), 0.5 + (0.16 if i == 0 else 0) + 0.03 * (i % 2) + (0.1 if i == 5 else 0.06 if i == 6 else 0)) for i in range(7)] + [(Vector((0, 0, 3.6)), 0.3)])
    N = [dict(seg=7, tordu=0.05, monte=0.12, fuite=0.8), dict(nb=10, de=0.25, angle=24, long=0.32, gros=0.36, seg=4, tordu=0.06, monte=0.12), dict(nb=5, de=0.3, angle=24, long=0.45, gros=0.6, seg=3, tordu=0.06, monte=0.1)]
    for i in range(85):
        az, inc = a.R.random() * 6.28, min(1.0, abs(a.R.gauss(0, 0.45)))
        d = Vector((math.sin(inc) * math.cos(az), math.sin(inc) * math.sin(az), math.cos(inc)))
        a.pousse(N, 0, Vector((d.x * 0.5, d.y * 0.5, 3.2 + a.R.random() * 0.5)), d, 3.6 + a.R.random() * 1.3, 0.05 + a.R.random() * 0.03)
    return a, ('#4b4438', '#77705f'), ('#8a6f3c', '#7a6a42', '#96783f'), None


@essence
def bouleau():
    a = Arbre(61)
    N = [dict(seg=9, tordu=0.045, monte=0.1, fuite=0.88),
         dict(nb=36, de=0.2, angle=42, flou=8, long=0.36, forme=lambda t: 1.1 - 0.8 * t, gros=0.3, seg=6, tordu=0.08, monte=0.06, fuite=0.85),
         dict(nb=12, de=0.15, angle=42, long=0.45, gros=0.35, seg=5, tordu=0.1, monte=-0.12),
         dict(nb=10, de=0.1, angle=36, long=0.55, gros=0.5, seg=4, tordu=0.08, monte=-0.22)]
    a.pousse(N, 0, Vector((0, 0, 0)), (HAUT + Vector((0.06, 0.02, 0))).normalized(), 9.6, 0.15)
    return a, ('#2f2b28', '#d8d4ca'), ('#5c4238', '#6b4c40'), None


@essence
def platane():  # arbre de rue taillé court
    a = Arbre(71)
    N = [dict(seg=6, tordu=0.03, monte=0.1, fuite=0.35),
         dict(nb=7, de=0.8, angle=52, flou=6, long=0.5, forme=lambda t: 1, gros=0.5, seg=6, tordu=0.12, monte=0.16, fuite=0.35),
         dict(nb=4, de=0.35, angle=42, long=0.6, gros=0.7, seg=5, tordu=0.12, monte=0.2, fuite=0.2),
         dict(nb=24, de=0.7, angle=36, long=0.8, gros=0.26, seg=4, tordu=0.07, monte=0.2),
         dict(nb=5, de=0.2, angle=28, long=0.42, gros=0.7, seg=3, tordu=0.05, monte=0.2)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 5.2, 0.26)
    return a, ('#77705f', '#b0aa95'), ('#6f6350',), None


@essence
def tilleul():  # arbre de jardin et de place, petit houppier serré
    a = Arbre(77)
    N = [dict(seg=7, tordu=0.04, monte=0.1, fuite=0.7),
         dict(nb=28, de=0.22, angle=50, flou=8, long=0.46, forme=rond, gros=0.36, seg=6, tordu=0.12, monte=0.12, fuite=0.8),
         dict(nb=11, de=0.15, angle=44, long=0.45, gros=0.4, seg=4, tordu=0.14, monte=0.1),
         dict(nb=9, de=0.1, angle=42, long=0.5, gros=0.42, seg=3, tordu=0.14, monte=0.08),
         dict(nb=5, de=0.1, angle=40, long=0.5, gros=0.6, seg=2, tordu=0.12, monte=0.06)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 8.6, 0.2)
    return a, ('#4c473f', '#6b655a'), ('#66503f', '#59483a'), None


def cepee(g, tiges, incline, N, L, r):
    a = Arbre(g)
    for i in range(tiges):
        az, inc = i * 2.4 + a.R.random(), incline * math.sqrt((i + 0.5) / tiges)
        d = Vector((math.sin(inc) * math.cos(az), math.sin(inc) * math.sin(az), math.cos(inc)))
        a.pousse(N, 0, Vector((d.x * 0.8, d.y * 0.8, -0.1)), d, L * (0.7 + a.R.random() * 0.45), r)
    return a


@essence
def aubepine():  # buisson épineux serré, avec ses baies
    N = [dict(seg=6, tordu=0.16, monte=0.06, fuite=0.75), dict(nb=9, de=0.12, angle=52, long=0.5, gros=0.45, seg=4, tordu=0.2, monte=0.06), dict(nb=7, de=0.1, angle=50, long=0.5, gros=0.5, seg=3, tordu=0.2, monte=0.04), dict(nb=4, de=0.1, angle=55, long=0.5, gros=0.6, seg=2, tordu=0.2)]
    a = cepee(81, 17, 0.95, N, 8, 0.12)
    P = [p for p, d, k in a.bouts if k >= 2 and a.R.random() < 0.07]
    return a, ('#4d473e', '#6c6558'), ('#5f5345', '#6d5d4d'), (P, 0.1, ['#6e1f18', '#8a2a1e', '#5c2a1c'])


@essence
def noisetier():  # cépée : tiges souples depuis le sol
    N = [dict(seg=7, tordu=0.07, monte=0.1, fuite=0.8), dict(nb=8, de=0.25, angle=34, long=0.4, gros=0.4, seg=4, tordu=0.1, monte=0.08), dict(nb=6, de=0.2, angle=36, long=0.45, gros=0.5, seg=3, tordu=0.1, monte=0.05)]
    a = cepee(91, 26, 0.7, N, 9.5, 0.09)
    return a, ('#5c5043', '#7a6c5a'), ('#7b6650', '#6d5a46'), None


@essence
def ronce():  # roncier : arceaux et feuilles qui restent en hiver
    a = Arbre(95)
    P = []
    for i in range(170):
        az, R0 = a.R.random() * 6.28, 4.5 * math.sqrt(a.R.random())
        p = Vector((math.cos(az) * R0, math.sin(az) * R0, 0)); b = a.R.random() * 6.28
        h, l = (5.5 - R0 * 0.75) * (0.6 + a.R.random() * 0.7), 2.5 + a.R.random() * 3
        pts = [(p + Vector((math.cos(b) * l * t, math.sin(b) * l * t, h * 4 * t * (1.15 - t) * 0.9)), 0.045 * (1.2 - t)) for t in [j / 8 for j in range(9)]]
        a.fins.append(pts)
        P += [q + Vector((a.R.gauss(0, .3), a.R.gauss(0, .3), a.R.gauss(0, .3))) for q, _ in pts for _ in range(14)]
    return a, ('#5a3f35', '#6d4c3e'), ('#6a3f38', '#7a5547'), (P, 0.34, ['#3c4522', '#4c5229', '#5b4a28', '#343d1e', '#6a4a30'])


@essence
def laurier():  # haie persistante de jardin
    N = [dict(seg=6, tordu=0.08, monte=0.08, fuite=0.8), dict(nb=8, de=0.15, angle=42, long=0.45, gros=0.4, seg=4, tordu=0.12, monte=0.08), dict(nb=5, de=0.1, angle=42, long=0.5, gros=0.5, seg=3, tordu=0.1)]
    a = cepee(97, 22, 0.75, N, 8, 0.1)
    P = [p + Vector((a.R.gauss(0, .22), a.R.gauss(0, .22), a.R.gauss(0, .22))) for p, d, k in a.bouts if k >= 1 for _ in range(16)]
    return a, ('#43403a', '#5a554c'), ('#4b5232',), (P, 0.27, ['#2c3d1c', '#3a4e24', '#33461f', '#4a5f2e'])


@essence
def pin():  # pin sylvestre
    a = Arbre(99)
    N = [dict(seg=9, tordu=0.05, monte=0.1, fuite=0.75),
         dict(nb=20, de=0.46, angle=72, flou=12, long=0.3, forme=lambda t: 1.15 - 0.6 * t, gros=0.34, seg=6, tordu=0.15, monte=0.1),
         dict(nb=8, de=0.35, angle=46, long=0.42, gros=0.45, seg=4, tordu=0.15, monte=0.12),
         dict(nb=4, de=0.3, angle=40, long=0.5, gros=0.5, seg=3, tordu=0.12, monte=0.12)]
    a.pousse(N, 0, Vector((0, 0, 0)), (HAUT + Vector((0.05, 0, 0))).normalized(), 9.5, 0.19)
    P = [p + Vector((a.R.gauss(0, .17), a.R.gauss(0, .17), a.R.gauss(0.06, .13))) for p, d, k in a.bouts if k >= 2 for _ in range(26)]
    return a, ('#7a4a2e', '#a0694a'), ('#6b5540',), (P, 0.07, ['#2c3d28', '#3a4c30', '#34482e', '#475a3a'], 4.5)


# ---------- Prise de vue ----------
VUES, PX = 8, 620
mes_f = os.path.join(SORTIE, 'mesures.json')
mesures = json.load(open(mes_f)) if os.path.exists(mes_f) else {}
for nom, f in E.items():
    if SEULS and nom not in SEULS:
        continue
    vide()
    sc = bpy.context.scene
    sc.render.threads = 2
    sc.cycles.samples = 40
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = sc.world; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
    # ciel blanc, plus sombre vers le sol : ombrage doux, le soleil est ajouté par le jeu
    tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange')
    nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs['Z'], mr.inputs[0])
    mr.inputs[1].default_value = -0.5; mr.inputs[2].default_value = 0.8; mr.inputs[3].default_value = 0.35; mr.inputs[4].default_value = 1.25
    nt.links.new(mr.outputs[0], bg.inputs['Strength']); bg.inputs['Color'].default_value = (1, 1, 1, 1)
    a, ec, fin, feu = f()
    courbes('gros', a.gros, ecorce('ecorce', *ec, bouleau=nom == 'bouleau', mousse=0.12 if nom in ('bouleau', 'pin', 'platane') else 0.5, echelle=1.6 if nom == 'bouleau' else 5), 2)
    courbes('fins', a.fins, uni('fins', list(fin) if len(fin) > 1 else [fin[0], fin[0]]), 0)
    if feu:
        feuillage('feuilles', feu[0], feu[1], uni('feuilles', feu[2]), a.R, *(feu[3:4]))
    pts = [p for l in a.gros + a.fins for p, r in l] + (feu[0] if feu else [])
    H = max(p.z for p in pts)
    ray = sorted(math.hypot(p.x, p.y) for p in pts)[int(len(pts) * 0.9985)]
    H = sorted(p.z for p in pts)[int(len(pts) * 0.9995)]
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'
    lh, lw = H * 1.02, ray * 2.04
    buisson = nom in ('aubepine', 'noisetier', 'ronce', 'laurier')
    ph = PX if not buisson else 380
    pw = max(8, round(ph * lw / lh))
    if pw > 700:
        ph = round(ph * 700 / pw); pw = 700
    sc.render.resolution_x, sc.render.resolution_y = pw, ph
    cam.data.ortho_scale = max(lw, lh); cam.data.clip_end = 200
    for v in range(VUES):
        an = v * 2 * math.pi / VUES
        d = Vector((math.sin(an), -math.cos(an), 0))
        cam.location = d * 60 + Vector((0, 0, H * 0.5))
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(SORTIE, f'{nom}_{v}.png')
        bpy.ops.render.render(write_still=True)
    mesures[nom] = dict(largeur=lw / H, hauteur=lh / H, bas=-0.01, rayon=ray / H)
    json.dump(mesures, open(mes_f, 'w'), indent=1)
    print('ecrit', nom, pw, ph, 'rameaux', len(a.fins), 'branches', len(a.gros), 'feuilles', len(feu[0]) if feu else 0, 'H', round(H, 2), flush=True)
