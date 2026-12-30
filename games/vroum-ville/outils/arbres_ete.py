# Arbres d'été de Vroum Ville, générés ici (aucun modèle externe), photographiés sous 8 angles avec Blender.
# Même méthode que games/petit-train/blender/arbres.py (arbres d'hiver). Sortie : .snaps/arbres-brut/<nom>_<vue>.png + mesures.json,
# rangés ensuite par outils/atlas-arbres.mjs.
#   blender --background --threads 2 --python games/vroum-ville/outils/arbres_ete.py
import bpy, math, os, random, json, sys
from mathutils import Vector, Quaternion

SORTIE = os.path.join(os.getcwd(), '.snaps', 'arbres-brut')
os.makedirs(SORTIE, exist_ok=True)
SEULS = os.environ.get('ARBRES', '').split(',') if os.environ.get('ARBRES') else None
HAUT = Vector((0, 0, 1))


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)


def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.world = bpy.data.worlds.new('w')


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
    L.new(ra.outputs['Color'], bs.inputs['Base Color'])
    if nom == 'feuilles':  # lumière qui traverse la feuille
        tl = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.4
        L.new(ra.outputs['Color'], tl.inputs['Color']); L.new(bs.outputs[0], mx.inputs[1]); L.new(tl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
    else:
        L.new(bs.outputs[0], out.inputs[0])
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


# ---------- Essences d'été ----------
rond = lambda t: 0.45 + 0.75 * math.sin(math.pi * min(1, 0.15 + t * 0.85)) ** 0.8
E = {}


def essence(f):
    E[f.__name__] = f
    return f


def feuilles(a, niv, n, flou):  # n feuilles autour de chaque bout de rameau
    return [p + Vector((a.R.gauss(0, flou), a.R.gauss(0, flou), a.R.gauss(0, flou * 0.8))) for p, d, k in a.bouts if k >= niv for _ in range(n)]


@essence
def tilleul():  # arbre de rue, houppier rond et serré
    a = Arbre(77)
    N = [dict(seg=7, tordu=0.04, monte=0.1, fuite=0.7),
         dict(nb=28, de=0.27, angle=52, flou=8, long=0.47, forme=rond, gros=0.36, seg=6, tordu=0.12, monte=0.12, fuite=0.8),
         dict(nb=11, de=0.15, angle=44, long=0.45, gros=0.4, seg=4, tordu=0.14, monte=0.1),
         dict(nb=9, de=0.1, angle=42, long=0.5, gros=0.42, seg=3, tordu=0.14, monte=0.08)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 8.6, 0.2)
    return a, ('#4c473f', '#7a7266'), ('#66503f',), (feuilles(a, 2, 11, 0.17), 0.17, ['#4d7a2a', '#5f8f34', '#6fa03c', '#3f6a24'], 1.2)


@essence
def chene():  # grand arbre large de campagne
    a = Arbre(3)
    N = [dict(seg=6, tordu=0.06, monte=0.1, fuite=0.5),
         dict(nb=14, de=0.4, angle=52, ouvre=26, flou=10, long=1.05, forme=lambda t: 0.85 + 0.3 * t, gros=0.46, seg=8, tordu=0.17, monte=0.12, fuite=0.85),
         dict(nb=11, de=0.22, angle=50, long=0.46, gros=0.36, seg=6, tordu=0.2, monte=0.08),
         dict(nb=9, de=0.15, angle=46, long=0.48, gros=0.38, seg=4, tordu=0.2, monte=0.06)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 4.6, 0.32)
    return a, ('#4a4238', '#77705f'), ('#5b5045',), (feuilles(a, 2, 13, 0.19), 0.19, ['#3f6526', '#4f7a2e', '#5d8a35', '#35581f'], 1.3)


@essence
def bouleau():  # tronc blanc, feuillage léger
    a = Arbre(61)
    N = [dict(seg=9, tordu=0.045, monte=0.1, fuite=0.88),
         dict(nb=36, de=0.2, angle=42, flou=8, long=0.36, forme=lambda t: 1.1 - 0.8 * t, gros=0.3, seg=6, tordu=0.08, monte=0.06, fuite=0.85),
         dict(nb=12, de=0.15, angle=42, long=0.45, gros=0.35, seg=5, tordu=0.1, monte=-0.12),
         dict(nb=7, de=0.1, angle=36, long=0.55, gros=0.5, seg=4, tordu=0.08, monte=-0.22)]
    a.pousse(N, 0, Vector((0, 0, 0)), (HAUT + Vector((0.06, 0.02, 0))).normalized(), 9.6, 0.15)
    return a, ('#2f2b28', '#e6e2d8'), ('#5c4238',), (feuilles(a, 2, 7, 0.16), 0.13, ['#7da53e', '#8fb84a', '#6b9236', '#9cc257'], 1.3)


@essence
def erable():  # houppier ovale, vert plus sombre
    a = Arbre(21)
    N = [dict(seg=8, tordu=0.05, monte=0.12, fuite=0.7),
         dict(nb=24, de=0.24, angle=42, flou=8, long=0.46, forme=rond, gros=0.42, seg=7, tordu=0.1, monte=0.18, fuite=0.8),
         dict(nb=11, de=0.2, angle=42, long=0.45, gros=0.4, seg=5, tordu=0.12, monte=0.14),
         dict(nb=8, de=0.15, angle=42, long=0.48, gros=0.42, seg=4, tordu=0.12, monte=0.14)]
    a.pousse(N, 0, Vector((0, 0, 0)), HAUT.copy(), 9, 0.22)
    return a, ('#6a675c', '#8f8b7e'), ('#7d7869',), (feuilles(a, 2, 12, 0.18), 0.2, ['#3a6a2a', '#47792f', '#568a38', '#2f5a24'], 1.1)


# ---------- Prise de vue ----------
VUES, PX = 8, 560
mes_f = os.path.join(SORTIE, 'mesures.json')
mesures = json.load(open(mes_f)) if os.path.exists(mes_f) else {}
for nom, f in E.items():
    if SEULS and nom not in SEULS:
        continue
    vide()
    sc = bpy.context.scene
    sc.render.threads_mode = 'FIXED'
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
    buisson = False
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
