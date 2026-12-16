# Voyageurs : corps MPFB2 / MakeHuman (CC0) + vêtements d'hiver et sacs façonnés ici. Sort un .bin et un .json par personne.
#   blender -b --python gens.py -- <dossier des packs MakeHuman> <dossier de sortie> [numéros]
# Assemblage des atlas et du fichier final : outils/gens.mjs
import bpy, bmesh, sys, os, importlib, math, json, random
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

A = sys.argv[sys.argv.index('--') + 1:]
DATA, SORTIE = A[0], A[1]
CHOIX = [int(x) for x in A[2].split(',')] if len(A) > 2 and A[2] != 'tous' else None

M = 'bl_ext.user_default.mpfb'
if M not in sys.modules:
    import addon_utils
    addon_utils.enable(M, default_set=True)
HS = importlib.import_module(M + '.services.humanservice').HumanService
TS = importlib.import_module(M + '.services.targetservice').TargetService

# ---------- Les voyageurs ----------
# tenue : vêtement MakeHuman ; manteau : (genre, bas en fraction de la hauteur, épaisseur)
EU, AF, AS = (0, 1, 0), (0, 0, 1), (1, 0, 0)
GENS = [
    dict(nom='etudiant', g=1, age=.46, poids=.45, race=EU, peau='young_caucasian_male', cheveux='short02', tenue='male_casualsuit03', chaussures='shoes05', manteau=('doudoune', .49, .022), bonnet=1, sac='dos'),
    dict(nom='etudiante', g=0, taille=.6, age=.45, poids=.45, race=EU, peau='young_caucasian_female', cheveux='ponytail01', tenue='female_casualsuit01', chaussures='shoes06', manteau=('doudoune', .42, .018), echarpe=1),
    dict(nom='cadre', g=1, age=.62, poids=.55, race=EU, peau='middleage_caucasian_male', cheveux='short04', tenue='toigo_male_suit_3', chaussures='shoes04', manteau=('laine', .31, .013), echarpe=1),
    dict(nom='employee', g=0, age=.62, poids=.5, race=EU, peau='middleage_caucasian_female', cheveux='bob01', tenue='female_casualsuit01', chaussures='shoes03', manteau=('laine', .3, .012), sac='main', echarpe=1),
    dict(nom='retraite', g=1, age=.86, poids=.6, race=EU, peau='old_caucasian_male', cheveux='short04', tenue='male_casualsuit01', chaussures='shoes01', manteau=('veste', .44, .015), chapeau='jujube_newsboy_cap'),
    dict(nom='retraitee', g=0, age=.85, poids=.62, race=EU, peau='old_caucasian_female', cheveux='short03', tenue='toigo_female_double-breasted_suit', chaussures='shoes03', manteau=('laine', .34, .015), sac='main'),
    dict(nom='lyceen', g=1, taille=.68, age=.33, poids=.4, race=EU, peau='young_caucasian_male2', cheveux='short03', tenue='male_casualsuit02', chaussures='shoes06', manteau=('capuche', .46, .017), sac='dos'),
    dict(nom='lyceenne', g=0, taille=.64, age=.34, poids=.42, race=EU, peau='young_caucasian_female2', cheveux='long01', tenue='female_casualsuit01', chaussures='shoes05', manteau=('veste', .48, .012), sac='dos', bonnet=1),
    dict(nom='ouvrier', g=1, age=.6, poids=.68, muscle=.65, race=AF, peau='middleage_african_male', cheveux='short01', tenue='male_casualsuit05', chaussures='shoes02', sac='dos'),
    dict(nom='infirmiere', g=0, age=.55, poids=.6, race=AF, peau='young_african_female', cheveux='braid01', tenue='female_casualsuit01', chaussures='shoes05', manteau=('doudoune', .36, .02), sac='main'),
    dict(nom='ingenieur', g=1, taille=.62, age=.55, poids=.48, race=AS, peau='young_asian_male', cheveux='short03', tenue='male_elegantsuit01', chaussures='shoes04', manteau=('veste', .42, .019), valise=1),
    dict(nom='consultante', g=0, taille=.65, age=.56, poids=.45, race=AS, peau='young_asian_female', cheveux='long01', tenue='toigo_female_double-breasted_suit', chaussures='shoes03', manteau=('laine', .32, .01), valise=1),
    dict(nom='enfant', g=1, age=.21, poids=.5, race=EU, peau='young_caucasian_male', cheveux='short03', tenue='male_casualsuit02', chaussures='shoes06', manteau=('doudoune', .46, .018), bonnet=1, sac='dos'),
    dict(nom='papa', g=1, age=.57, poids=.72, race=EU, peau='young_caucasian_male', cheveux='short02', tenue='male_casualsuit03', chaussures='shoes01', manteau=('doudoune', .45, .02)),
    dict(nom='voisine', g=0, age=.68, poids=.75, race=EU, peau='middleage_caucasian_female', cheveux='ponytail01', tenue='female_casualsuit01', chaussures='shoes01', manteau=('doudoune', .38, .018), bonnet=1, sac='main'),
    dict(nom='voyageur', g=1, age=.66, poids=.6, race=EU, peau='middleage_caucasian_male', cheveux='short01', tenue='male_casualsuit05', chaussures='shoes01', chapeau='fedora01', valise=1, echarpe=1),
]

SOURCILS = lambda num, f: 'eyebrow%03d' % ((1, 12, 9) if f['g'] else (10, 6, 1))[num % 3]

# ---------- Squelette réduit ----------
OS = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']
for c in 'lr':
    OS += [f'{n}_{c}' for n in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'doigts1', 'doigts2', 'pouce', 'thigh', 'calf', 'foot', 'ball')]
OS += ['telephone', 'valise']
IO = {n: i for i, n in enumerate(OS)}
MAINS = [IO[x + c] for x in ('hand_', 'doigts1_', 'doigts2_', 'pouce_') for c in 'lr']


def os_de(n):
    if n in IO:
        return IO[n]
    if n == 'Root':
        return 0
    for f in ('index', 'middle', 'ring', 'pinky'):
        if n.startswith(f + '_0'):
            return IO[('doigts1_' if n[len(f) + 2] == '1' else 'doigts2_') + n[-1]]
    if n.startswith('thumb_0'):
        return IO['pouce_' + n[-1]]
    return None


# ---------- Maillages simples (numpy) ----------
class Morceau:
    """part : 0 peau, 1 manteau, 2 pantalon, 3 chaussures, 4 cheveux, 5 bonnet/chapeau, 6 sac, 7 écharpe, 8 yeux, 9 téléphone"""
    def __init__(s, nom, obj, part, poids, diffuse=None, normale=None, ao=None, zone=(256, 256), tris=(800, 200, 50), alpha=False):
        s.__dict__.update(nom=nom, obj=obj, part=part, poids=poids, diffuse=diffuse, normale=normale, ao=ao, zone=zone, tris=tris, alpha=alpha)


def maille(nom, V, Fs):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([tuple(v) for v in V], [], Fs)
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def activer(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def modif(o, t, **k):
    activer(o)
    m = o.modifiers.new('m', t)
    for a, v in k.items():
        setattr(m, a, v)
    bpy.ops.object.modifier_apply(modifier=m.name)


def lire_co(c, attr, n, t=np.float32):
    a = np.empty(len(c) * n, t)
    c.foreach_get(attr, a)
    return a.reshape(-1, n) if n > 1 else a


def pts(o):
    return lire_co(o.data.vertices, 'co', 3)


def normales(o):
    return lire_co(o.data.vertex_normals, 'vector', 3)


def poser(o, P):
    o.data.vertices.foreach_set('co', P.astype(np.float32).ravel())
    o.data.update()


def boucher(o):
    b = bmesh.new(); b.from_mesh(o.data)
    reste = {e for e in b.edges if e.is_boundary}
    while reste:  # un bouchon en éventail par bord ouvert, même irrégulier
        pile = [reste.pop()]; bord = list(pile)
        while pile:
            for v in pile.pop().verts:
                for e in v.link_edges:
                    if e in reste:
                        reste.discard(e); pile.append(e); bord.append(e)
        S = {v for e in bord for v in e.verts}
        c = b.verts.new(sum((v.co for v in S), Vector()) / len(S))
        for e in bord:
            b.faces.new((e.verts[0], e.verts[1], c))
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(o.data); b.free()


def joindre(L):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L:
        o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1:
        bpy.ops.object.join()
    return L[0]


def lisse(o):
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))


def couleur(o, C):
    a = o.data.color_attributes.get('c') or o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).astype(np.float32).ravel())


def uni(o, v):
    couleur(o, np.full((len(o.data.vertices), 3), v))


def bruit(P, f, k=(1, 1, 1)):
    return np.array([noise.noise(Vector((p[0] * f * k[0], p[1] * f * k[1], p[2] * f * k[2]))) for p in P])


def fige_transfo():
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


# ---------- Cuisson : forme détaillée -> forme légère ----------
def matiere_cuisson(o, im=None):
    m = bpy.data.materials.new('cuisson'); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    if im is None:
        c = N.new('ShaderNodeVertexColor'); c.layer_name = 'c'
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .12; ao.samples = 8; ao.only_local = True
        p = N.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 1.3
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
        e = N.new('ShaderNodeEmission')
        L.new(ao.outputs['AO'], p.inputs[0]); L.new(c.outputs[0], x.inputs[6]); L.new(p.outputs[0], x.inputs[7])
        L.new(x.outputs[2], e.inputs[0]); L.new(e.outputs[0], out.inputs[0])
    else:
        t = N.new('ShaderNodeTexImage'); t.image = im; N.active = t
        e = N.new('ShaderNodeBsdfDiffuse'); L.new(e.outputs[0], out.inputs[0])
    o.data.materials.clear(); o.data.materials.append(m)


def cuire(nom, hi, tris, taille):
    """renvoie (objet léger avec UV, image couleur, image normale)"""
    lisse(hi); matiere_cuisson(hi)
    lo = hi.copy(); lo.data = hi.data.copy(); bpy.context.scene.collection.objects.link(lo)
    n = sum(len(p.vertices) - 2 for p in lo.data.polygons)
    if n > tris:
        modif(lo, 'DECIMATE', ratio=tris / n)
    lisse(lo); activer(lo)
    while lo.data.uv_layers:
        lo.data.uv_layers.remove(lo.data.uv_layers[0])
    lo.data.uv_layers.new(name='UVMap')
    P0 = pts(lo).copy()  # dépliage sur une version adoucie : moins de petits morceaux
    if len(P0) > 300:
        modif(lo, 'SMOOTH', factor=.5, iterations=25)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(74), island_margin=.004, correct_aspect=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    poser(lo, P0)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = 8; s.cycles.use_denoising = False
    s.render.threads_mode = 'FIXED'; s.render.threads = 2
    b = s.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .02; b.max_ray_distance = .05; b.margin = 6
    R = []
    for q, typ in (('couleur', 'EMIT'), ('normale', 'NORMAL')):
        im = bpy.data.images.new(f'{nom}-{q}', taille, taille); im.colorspace_settings.name = 'sRGB' if q == 'couleur' else 'Non-Color'
        matiere_cuisson(lo, im)
        bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
        bpy.ops.object.bake(type=typ, use_clear=True)
        f = f'{SORTIE}/{nom}-{q}.png'; im.filepath_raw = f; im.file_format = 'PNG'; im.save(); R.append(f)
    bpy.data.objects.remove(hi)
    return lo, R[0], R[1]


# ---------- Une personne ----------
class Corps:
    def __init__(s, b, rig):
        s.b = b
        s.P = pts(b).copy()
        s.J = {}
        acc = {}
        for x in rig.data.bones:
            i = os_de(x.name)
            if i is None or x.name == 'Root':
                continue
            if '_0' in x.name and 'spine' not in x.name and 'neck' not in x.name and x.name[-4:-2] not in (('01',) if x.name.startswith('thumb') else ('01', '02')):
                continue
            acc.setdefault(OS[i], []).append(np.array(x.head_local))
        for k, v in acc.items():
            s.J[k] = np.mean(v, 0)
        s.bout = {c: np.array(rig.data.bones[f'middle_03_{c}'].tail_local) for c in 'lr'}
        s.J['telephone'] = s.J['hand_r'] * .35 + s.J['doigts1_r'] * .65
        s.groupes = {}
        for v in b.data.vertices:
            for e in v.groups:
                if e.weight > .5:
                    s.groupes.setdefault(e.group, []).append(v.index)
        s.H = float(s.P[s.indices('body'), 2].max())
        s.W, s.ok = poids_bruts(b)

    def indices(s, g):
        return np.array(s.groupes.get(s.b.vertex_groups[g].index, []))

    def extrait(s, nom, ids, garde=None):
        """copie des faces dont tous les sommets sont dans ids"""
        S = {int(i) for i in ids if garde is None or garde(s.P[int(i)])}
        T = sorted(S); m = {i: k for k, i in enumerate(T)}
        Fs = [[m[i] for i in p.vertices] for p in s.b.data.polygons if all(i in S for i in p.vertices)]
        o = maille(nom, [s.P[i] for i in T], Fs)
        b = bmesh.new(); b.from_mesh(o.data)
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        b.to_mesh(o.data); b.free()
        return o

    def bras(s, P):
        """abscisse le long du bras (m depuis l'épaule, < 0 dans le tronc), distance à l'axe, longueurs"""
        ab = np.full(len(P), -1.); di = np.full(len(P), 9.)
        for c in 'lr':
            a, e, h = s.J['upperarm_' + c], s.J['lowerarm_' + c], s.J['hand_' + c]
            L1, L2 = np.linalg.norm(e - a), np.linalg.norm(h - e)
            d1, d2 = (e - a) / L1, (h - e) / L2
            t1 = np.minimum((P - a) @ d1, L1); t2 = np.maximum((P - e) @ d2, 0)
            r1 = np.linalg.norm(P - a - np.outer(t1, d1), axis=1); r2 = np.linalg.norm(P - e - np.outer(t2, d2), axis=1)
            cote = (P[:, 0] > 0) == (c == 'l')
            ab = np.where(cote, np.where(r1 < r2, t1, L1 + t2), ab); di = np.where(cote, np.minimum(r1, r2), di)
        return ab, di, L1 + L2, L1


def poids_bruts(o):
    W = np.zeros((len(o.data.vertices), len(OS)), np.float32)
    g = {x.index: os_de(x.name) for x in o.vertex_groups}
    for v in o.data.vertices:
        for e in v.groups:
            i = g.get(e.group)
            if i is not None:
                W[v.index, i] += e.weight
    t = W.sum(1, keepdims=True)
    return W / np.maximum(t, 1e-6), t[:, 0] > .05


def manteau(C, genre, bas, ep):
    J, H = C.J, C.H
    zb = bas * H
    zc = J['neck_01'][2] + (.035 if genre != 'capuche' else .01) * H / 1.75
    ti = C.indices('helper-tights')
    ab, di, LB, L1 = C.bras(C.P[ti])
    entrejambe = J['thigh_l'][2] - .06 * H
    garde = [i for i, a, d in zip(ti, ab, di) if not (a > LB + .012 and d < .12)]
    haut = C.extrait('haut', garde, lambda p: max(zb, entrejambe) < p[2] < zc or (abs(p[0]) > J['upperarm_l'][0] + .02 and p[2] > J['hand_l'][2] - .12))
    boucher(haut)
    sk = C.extrait('jupe', C.indices('helper-skirt'), lambda p: p[2] > zb - .03)
    P = pts(sk).copy()
    zt = J['pelvis'][2]
    k = np.clip((zt - P[:, 2]) / zt, 0, 1)
    P[:, 0] *= 1 - .22 * k; P[:, 1] = P[:, 1] * (1 + .05 * k) + .012 * k
    P[:, 2] = np.maximum(P[:, 2], zb)
    poser(sk, P); boucher(sk)
    o = joindre([haut, sk]); o.name = 'manteau'
    modif(o, 'REMESH', mode='VOXEL', voxel_size=.013)
    modif(o, 'SMOOTH', factor=.5, iterations=8 if genre == 'doudoune' else 5)
    poser(o, pts(o) + normales(o) * (ep + .004))
    modif(o, 'REMESH', mode='VOXEL', voxel_size=.0075)
    modif(o, 'SMOOTH', factor=.5, iterations=4)
    P, N = pts(o).copy(), normales(o).copy()
    ab, di, LB, L1 = C.bras(P)
    manche = np.clip((ab - .03) / .06, 0, 1) * (di < .16)
    y = np.where(manche > .5, ab, P[:, 2])
    col = np.full((len(P), 3), .62)
    devant = (N[:, 1] < -.2) & (manche < .3)
    cx = np.abs(P[:, 0])
    plis = bruit(P, 7, (1, 1, .55)) * .0055 + bruit(P, 17, (1, 1, .5)) * .0022
    coude = np.exp(-((ab - L1) / .07) ** 2) * manche
    taille = np.exp(-((P[:, 2] - J['spine_01'][2]) / .09) ** 2) * (1 - manche)
    plis += np.sin(ab * 120 + bruit(P, 9) * 5) * .0035 * coude + np.sin(P[:, 2] * 85 + bruit(P, 6) * 6) * .002 * taille
    if genre == 'doudoune':
        q = np.abs(np.sin(np.pi * (y + bruit(P, 5) * .006) / .058))
        d = (q ** .45 - .75) * .019 + plis * .9 + bruit(P, 38, (1, 1, 2)) * .003
        col *= (.82 + .18 * np.clip(q * 2.2, 0, 1))[:, None]
    else:
        d = plis
        if genre == 'laine':
            col *= (1 + .05 * bruit(P, 160))[:, None]
    # ourlets
    ourlet = np.exp(-((P[:, 2] - zb - .012) / .01) ** 2) * (1 - manche) + np.exp(-((ab - LB + .03) / .01) ** 2) * manche
    d += ourlet * .004 * (genre != 'doudoune')
    if genre in ('veste', 'capuche'):  # bord-côte
        bc = np.clip((zb + .06 - P[:, 2]) / .01, 0, 1) * (1 - manche) + np.clip((ab - LB + .075) / .01, 0, 1) * manche
        a = np.where(manche > .5, np.arctan2(P[:, 1], P[:, 2]) * 60, np.arctan2(P[:, 1], P[:, 0]) * 70)
        d += bc * (np.sin(a) * .0016 - .004); col *= (1 - .12 * bc)[:, None]
    # fermeture
    if genre == 'laine':  # pan croisé
        x0 = .045
        d += devant * np.where(P[:, 0] < x0, .004, 0)
        f = devant * np.exp(-((P[:, 0] - x0) / .004) ** 2); col *= (1 - .55 * f)[:, None]
    elif genre != 'capuche':
        f = devant * (cx < .007); d -= f * .004; col[f > 0] = .07
    # poches
    for sx in (-1, 1):
        zp = J['pelvis'][2] + .045; xp = .115 * H / 1.75 * sx
        f = devant * np.exp(-(((P[:, 2] - zp) - (P[:, 0] - xp) * sx * -.9) / .0035) ** 2) * (np.abs(P[:, 0] - xp) < .045)
        d -= f * .003; col *= (1 - .6 * f)[:, None]
    P += N * d[:, None]
    poser(o, P); couleur(o, col)
    sup = []
    bv = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    if genre == 'laine':  # boutons
        z = J['spine_03'][2] + .1
        while z > max(zb + .12, J['pelvis'][2] - .08):
            for x in (.02, -.075):
                h = bv.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
                if h[0]:
                    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.0115, depth=.007, location=h[0], rotation=Vector(h[1]).to_track_quat('Z', 'Y').to_euler())
                    fige_transfo(); c = bpy.context.object; uni(c, .05); sup.append(c)
            z -= .105
    n = J['neck_01']
    if genre in ('capuche', 'doudoune'):  # capuche posée dans le dos
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1, location=(0, n[1] + .062, n[2] + .012))
        c = bpy.context.object; c.scale = (.115, .06, .085); c.rotation_euler = (-.5, 0, 0); fige_transfo()
        Q, NN = pts(c).copy(), normales(c).copy(); poser(c, Q + NN * (bruit(Q, 16) * .008)[:, None]); uni(c, .58); sup.append(c)
    # col montant
    bpy.ops.mesh.primitive_torus_add(major_segments=56, minor_segments=14, major_radius=.074 * H / 1.75 + ep * .4, minor_radius=.013 + ep * .25)
    c = bpy.context.object; Q = pts(c).copy()
    Q[:, 2] *= 2.1; Q[:, 2] += np.where(Q[:, 1] > 0, .018, -.02) * np.abs(Q[:, 1]) / .08
    couleur(c, np.where((np.hypot(Q[:, 0], Q[:, 1]) < .07)[:, None], .3, .6) * np.ones((1, 3)))
    poser(c, Q + np.array([0, n[1] - .004, n[2] + .022])); sup.append(c)
    return joindre([o] + sup)


def echarpe(C, surf):
    n = C.J['neck_01']; k = C.H / 1.75
    bv = BVHTree.FromObject(surf, bpy.context.evaluated_depsgraph_get())
    L = []
    for r, z, y in ((.087, .032, .0), (.094, .005, -.006)):
        bpy.ops.mesh.primitive_torus_add(major_segments=90, minor_segments=18, major_radius=r * k, minor_radius=.023 * k, location=(0, n[1] + y, n[2] + z * k), rotation=(.22, 0, 0))
        L.append(bpy.context.object); fige_transfo()
    Q = []
    for t in np.linspace(0, 1, 14):  # pan qui retombe, posé sur le manteau
        x, z = (.03 + .012 * t) * k, n[2] - (.005 + .29 * t) * k
        h = bv.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
        Q.append((Vector((x, min(h[0].y if h[0] else 0, n[1] - .085 * k * (1 - t)) - .002, z)), Vector((0, -1, .1)).normalized()))
    L.append(sangle(Q, .1 * k, .024, .6))
    o = joindre(L); modif(o, 'REMESH', mode='VOXEL', voxel_size=.005); modif(o, 'SMOOTH', factor=.5, iterations=3)
    P, N = pts(o).copy(), normales(o).copy()
    a = np.arctan2(P[:, 1] - n[1], P[:, 0])
    maillage = np.sin(P[:, 2] * 260 + a * 7)
    poser(o, P + N * (maillage * .0012 + bruit(P, 13) * .006 + .002)[:, None]); couleur(o, np.full((len(P), 3), .62) * (1 + .1 * maillage)[:, None])
    return o


def bonnet(C):
    hd = C.J['head']; top = C.H; k = (top - hd[2]) / .2
    zf = hd[2] + (top - hd[2]) * .56
    bas = lambda y: zf - np.clip((y - hd[1] + .03) / .12, -.4, 1) * .055 * k
    o = C.extrait('bonnet', C.indices('body'), lambda p: abs(p[0]) < .12 * k and p[2] > bas(p[1]))
    boucher(o)
    modif(o, 'REMESH', mode='VOXEL', voxel_size=.008); modif(o, 'SMOOTH', factor=.5, iterations=14)
    poser(o, pts(o) + normales(o) * .017)
    modif(o, 'REMESH', mode='VOXEL', voxel_size=.004); modif(o, 'SMOOTH', factor=.5, iterations=6)
    P, N = pts(o).copy(), normales(o).copy()
    rev = np.clip((bas(P[:, 1]) + .045 * k - P[:, 2]) / .004, 0, 1)
    cotes = np.sin(np.arctan2(P[:, 1] - hd[1], P[:, 0]) * 46)
    P[:, 2] += np.clip((P[:, 2] - top + .03) / .05, 0, 1) * .018
    poser(o, P + N * (rev * .006 + cotes * .0018)[:, None]); couleur(o, np.full((len(P), 3), .6) * (.9 + .1 * cotes)[:, None])
    return o


def boite(dim, pos, biseau, col, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    c = bpy.context.object; c.scale = dim; fige_transfo()
    modif(c, 'BEVEL', width=biseau, segments=4); uni(c, col)
    return c


def sangle(points, l, e, col):
    """bande qui suit des points (position, normale)"""
    V, Fs = [], []
    n = len(points)
    for i, (p, nn) in enumerate(points):
        t = (points[min(n - 1, i + 1)][0] - points[max(0, i - 1)][0]).normalized()
        x = t.cross(nn).normalized() * l / 2
        V += [p - x, p + x, p + x + nn * e, p - x + nn * e]
        if i:
            a = (i - 1) * 4; b = i * 4
            Fs += [[a + j, a + (j + 1) % 4, b + (j + 1) % 4, b + j] for j in range(4)]
    Fs += [[3, 2, 1, 0], [len(V) - 4, len(V) - 3, len(V) - 2, len(V) - 1]]
    o = maille('sangle', V, Fs); uni(o, col)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free()
    return o


def sac_dos(C, surf):
    k = min(1, C.H / 1.72); z = C.J['spine_03'][2]
    bv = BVHTree.FromObject(surf, bpy.context.evaluated_depsgraph_get())
    h = bv.ray_cast(Vector((0, 1, z + .04)), Vector((0, -1, 0)))
    y = (h[0].y if h[0] else .12) - .012
    L = [boite((.3 * k, .15 * k, .42 * k), (0, y + .075 * k, z), .055 * k, .6), boite((.24 * k, .07 * k, .2 * k), (0, y + .165 * k, z - .07 * k), .03 * k, .52), boite((.19 * k, .012, .012), (0, y + .2 * k, z + .02 * k), .004, .1)]
    ze = C.J['upperarm_l'][2] + .0
    for sx in (-1, 1):  # bretelle : sur l'épaule, le long du buste, puis sous le bras
        rayons = []
        for t in np.linspace(0, 1, 9):
            a = -1.15 + 2.3 * t
            rayons.append((Vector((sx * .092 * k, 0, ze - .07 * k)), Vector((0, -math.sin(a), math.cos(a)))))
        for t in np.linspace(.15, 1, 6):
            rayons.append((Vector((sx * (.092 + .03 * t) * k, -.02, ze - (.05 + .19 * t) * k)), Vector((0, -1, 0))))
        for t in np.linspace(.15, 1, 8):
            a = 2.5 * t
            rayons.append((Vector((sx * (.12 - .06 * t) * k, 0, ze - (.25 + .05 * t) * k)), Vector((sx * math.sin(a), -math.cos(a), 0))))
        Q = []
        for o, d in rayons:
            q = bv.ray_cast(o + d * .3, -d)
            if q[0] and (not Q or (q[0] - Q[-1][0]).length < .12):
                Q.append((q[0] + Vector(q[1]) * .003, Vector(q[1])))
        if len(Q) > 4:
            L.append(sangle(Q, .05 * k, .012, .3))
    return joindre(L)


def sac_main(C, surf):
    """porté à l'épaule gauche, plaqué contre la hanche"""
    k = C.H / 1.7; z = C.J['pelvis'][2] + .06
    bv = BVHTree.FromObject(surf, bpy.context.evaluated_depsgraph_get())
    h = bv.ray_cast(Vector((.35, .03, z)), Vector((-1, 0, 0)))
    x = (h[0].x if h[0] else .2) + .05
    L = [boite((.085, .31 * k, .23 * k), (x, .035, z), .025, .6), boite((.02, .27 * k, .012), (x + .035, .035, z + .05 * k), .005, .12)]
    ep = C.J['upperarm_l']
    P = []
    for t in np.linspace(0, 1, 20):
        s = max(0., math.sin(math.pi * t))
        zz = z + .1 * k + s ** .6 * (ep[2] + .075 - z - .1 * k)
        P.append((Vector((x + (ep[0] - .035 - x) * s ** 1.2, .03 + math.cos(math.pi * t) * .12 * (1 - .45 * s), zz)), Vector((1, 0, .15 + s)).normalized()))
    L.append(sangle(P, .02, .006, .35))
    return joindre(L)


def valise(C):
    """posée au sol derrière la main droite ; os « valise » au niveau de la poignée"""
    x, y = -.27, .33
    L = [boite((.36, .23, .5), (x, y, .31), .035, .6)]
    for i in range(5):
        L.append(boite((.018, .236, .46), (x - .13 + i * .065, y, .31), .006, .5))
    for sx in (-.14, .14):
        for sy in (-.08, .08):
            L.append(boite((.025, .05, .05), (x + sx, y + sy, .03), .012, .05))
    for sx in (-.09, .09):
        L.append(boite((.014, .014, .42), (x + sx, y - .07, .76), .004, .25))
    L.append(boite((.2, .024, .024), (x, y - .07, .97), .008, .05))
    C.J['valise'] = np.array([x, y - .07, .97])
    return joindre(L)


def telephone():
    o = boite((.072, .009, .15), (0, 0, 0), .003, .03)
    P = pts(o)
    couleur(o, np.where(((P[:, 1] > .0035) & (np.abs(P[:, 0]) < .033) & (np.abs(P[:, 2]) < .07))[:, None], np.array([[.55, .7, .85]]), .03))
    return o


# ---------- Poids ----------
def poids_os(o, nom):
    W = np.zeros((len(o.data.vertices), len(OS)), np.float32); W[:, IO[nom]] = 1
    return W


def voisins(o, W):
    E = lire_co(o.data.edges, 'vertices', 2, np.int32)
    S = W.copy(); n = np.ones(len(W))
    np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(n, E[:, 0], 1); np.add.at(n, E[:, 1], 1)
    return S / n[:, None]


def poids_proches(C, o):
    P = pts(o)
    ids = np.concatenate([C.indices('helper-tights'), C.indices('body')])
    ids = ids[C.ok[ids] & (C.W[ids][:, MAINS].sum(1) < .5)]  # un manteau ne suit pas les doigts
    kd = KDTree(len(ids))
    for k, i in enumerate(ids):
        kd.insert(Vector(C.P[i]), k)
    kd.balance()
    W = np.zeros((len(P), len(OS)), np.float32)
    for v, p in enumerate(P):
        for _, k, d in kd.find_n(Vector(p), 6):
            W[v] += C.W[ids[k]] / (d + .006)
    for c in 'lr':  # les pans suivent la cuisse, jamais le mollet
        for n in ('calf_', 'foot_', 'ball_'):
            W[:, IO['thigh_' + c]] += W[:, IO[n + c]]; W[:, IO[n + c]] = 0
    W /= W.sum(1, keepdims=True)
    tl, tr = IO['thigh_l'], IO['thigh_r']  # fondu gauche / droite au milieu
    ici = (P[:, 2] < C.J['thigh_l'][2]) & (np.abs(P[:, 0]) < .3)
    t = W[:, tl] + W[:, tr]; s = .5 + .5 * np.tanh(P[:, 0] / .05)
    W[:, tl] = np.where(ici, t * s, W[:, tl]); W[:, tr] = np.where(ici, t * (1 - s), W[:, tr])
    for _ in range(2):
        W = voisins(o, W)
    return W


def graver(o, W):
    """poids dans les groupes : découpes et simplifications les conservent"""
    o.vertex_groups.clear()
    for i, n in enumerate(OS):
        g = o.vertex_groups.new(name=n)
        for v in np.nonzero(W[:, i] > .004)[0]:
            g.add([int(v)], float(W[v, i]), 'REPLACE')


def lire(o):
    W, ok = poids_bruts(o)
    W[~ok] = 0
    W[~ok, IO['head'] if len(W) and pts(o)[:, 2].mean() > 1 else 0] = 1
    return W


def images(sorte, nom):
    """textures citées par la fiche matière du vêtement"""
    d = f'{DATA}/{sorte}/{nom}'; r = dict(diffuse=None, normale=None, ao=None)
    fiche = [e for e in sorted(os.listdir(d)) if e.endswith('.mhmat')][0]
    for l in open(f'{d}/{fiche}', encoding='utf8', errors='replace'):
        c, _, v = l.strip().partition(' ')
        k = {'diffuseTexture': 'diffuse', 'normalmapTexture': 'normale', 'aomapTexture': 'ao'}.get(c)
        if k and os.path.exists(f'{d}/{v.strip()}'):
            r[k] = f'{d}/{v.strip()}'
    return r


def retirer(o, dedans):
    b = bmesh.new(); b.from_mesh(o.data)
    bmesh.ops.delete(b, geom=[f for f in b.faces if all(dedans[v.index] for v in f.verts)], context='FACES')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    b.to_mesh(o.data); b.free()


def cacher(o, bvh, marge=.004):
    """enlève les faces entièrement sous une autre couche"""
    P = pts(o); dedans = np.zeros(len(P), bool)
    for i, p in enumerate(P):
        loc, n, _, d = bvh.find_nearest(Vector(p), .14)
        dedans[i] = loc is not None and (Vector(p) - loc).dot(n) < -marge
    retirer(o, dedans)


def ilots(o):
    """numéro d'îlot de texture de chaque face"""
    uv = np.round(lire_co(o.data.uv_layers[0].data, 'uv', 2) * 8192).astype(int)
    pere = {}

    def racine(a):
        while pere.setdefault(a, a) != a:
            pere[a] = pere[pere[a]]; a = pere[a]
        return a
    for p in o.data.polygons:
        c = [tuple(uv[i]) for i in p.loop_indices]
        for x in c[1:]:
            pere[racine(x)] = racine(c[0])
    return [racine(tuple(uv[p.loop_start])) for p in o.data.polygons]


def separer(o, mini=.02):
    """un objet par îlot assez grand (les intérieurs de bouche et d'orbites disparaissent)"""
    I = ilots(o); aire = {}
    for p, i in zip(o.data.polygons, I):
        aire[i] = aire.get(i, 0) + p.area
    L = []
    for k in sorted(aire, key=lambda k: -aire[k]):
        if aire[k] < mini * max(aire.values()):
            continue
        c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c)
        b = bmesh.new(); b.from_mesh(c.data); b.faces.ensure_lookup_table()
        bmesh.ops.delete(b, geom=[b.faces[n] for n, i in enumerate(I) if i != k], context='FACES')
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        b.to_mesh(c.data); b.free(); L.append(c)
    return L


def figer(o):
    """copie sans armature ni parent, en coordonnées du monde, poids sur le squelette réduit"""
    W = lire(o)
    c = o.copy(); c.data = o.data.copy(); c.modifiers.clear()
    bpy.context.scene.collection.objects.link(c)
    mw = o.matrix_world.copy(); c.parent = None; c.matrix_world = mw
    activer(c); fige_transfo(); graver(c, W)
    return c


def faire(num, f):
    random.seed(num); np.random.seed(num); noise.seed_set(num + 1)
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    mac = dict(gender=float(f['g']), age=f['age'], muscle=f.get('muscle', .5), weight=f['poids'], proportions=.55, height=f.get('taille', .5), cupsize=.45, firmness=.5, race=dict(asian=float(f['race'][0]), caucasian=float(f['race'][1]), african=float(f['race'][2])))
    b = HS.create_human(macro_detail_dict=mac)
    TS.bake_targets(b)
    rig = HS.add_builtin_rig(b, 'game_engine')
    asset = lambda c, n, t: HS.add_mhclo_asset(f'{DATA}/{c}/{n}/{n}.mhclo', b, asset_type=t, subdiv_levels=0)
    tenue = asset('clothes', f['tenue'], 'Clothes'); chauss = asset('clothes', f['chaussures'], 'Clothes')
    chev = asset('hair', f['cheveux'], 'Hair'); yeux = asset('eyes', 'low-poly', 'Eyes')
    sourc = asset('eyebrows', SOURCILS(num, f), 'Eyebrows')
    chap = asset('clothes', f['chapeau'], 'Clothes') if f.get('chapeau') else None
    C = Corps(b, rig)
    arbre = lambda o: BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    Mx = []
    ajoute = lambda nom, r, part, W, **k: Mx.append(Morceau(nom, r[0], part, W, r[1], r[2], **k))
    couche = None
    if f.get('manteau'):
        r = cuire(f'p{num:02d}-manteau', manteau(C, *f['manteau']), 3200, 1024); couche = r[0]
        ajoute('manteau', r, 1, poids_proches(C, couche), zone=(560, 560), tris=(3200, 760, 150))
    t_fige = figer(tenue)
    dessus = couche or t_fige
    if f.get('echarpe'):
        r = cuire(f'p{num:02d}-echarpe', echarpe(C, dessus), 700, 512)
        ajoute('echarpe', r, 7, poids_proches(C, r[0]), zone=(200, 200), tris=(700, 160, 30))
    if f.get('sac') == 'dos':
        r = cuire(f'p{num:02d}-sac', sac_dos(C, dessus), 900, 512)
        ajoute('sac', r, 6, poids_os(r[0], 'spine_03'), zone=(230, 230), tris=(900, 240, 60))
    if f.get('sac') == 'main':
        r = cuire(f'p{num:02d}-sac', sac_main(C, dessus), 420, 512)
        t = np.clip((pts(r[0])[:, 2] - C.J['spine_01'][2]) / (C.J['spine_03'][2] - C.J['spine_01'][2]), 0, 1)[:, None]
        ajoute('sac', r, 6, poids_os(r[0], 'pelvis') * (1 - t) + poids_os(r[0], 'spine_03') * t, zone=(200, 200), tris=(420, 130, 40))
    C.J['valise'] = C.J['hand_r'].copy()
    if f.get('valise'):
        r = cuire(f'p{num:02d}-valise', valise(C), 420, 512)
        ajoute('valise', r, 6, poids_os(r[0], 'valise'), zone=(220, 220), tris=(420, 150, 50))
    bonv = None
    if f.get('bonnet'):
        r = cuire(f'p{num:02d}-bonnet', bonnet(C), 420, 512); bonv = arbre(r[0])
        ajoute('bonnet', r, 5, poids_os(r[0], 'head'), zone=(200, 200), tris=(420, 120, 36))
    if chap:
        c = figer(chap); bonv = arbre(c); im = images('clothes', f['chapeau'])
        Mx.append(Morceau('chapeau', c, 5, None, im['diffuse'], im['normale'], zone=(200, 200), tris=(500, 140, 40)))
    r = cuire(f'p{num:02d}-telephone', telephone(), 200, 64)
    poser(r[0], pts(r[0]) + C.J['telephone'])
    ajoute('telephone', r, 9, poids_os(r[0], 'telephone'), zone=(24, 24), tris=(60, 12, 0))
    # prêt-à-porter MakeHuman
    im = images('clothes', f['tenue'])
    if couche:
        cacher(t_fige, arbre(couche), 0)
        P = pts(t_fige); ab, di, LB, _ = C.bras(P)
        retirer(t_fige, (P[:, 2] > f['manteau'][1] * C.H + .04) | ((ab > .1) & (di < .12)))  # ce qui dépasserait du col ou des manches
    Mx.append(Morceau('tenue', t_fige, 2 if couche else 1, None, im['diffuse'], im['normale'], im['ao'], zone=(400, 400) if couche else (600, 600), tris=(1300, 360, 90) if couche else (2600, 700, 160)))
    c = figer(chauss); im = images('clothes', f['chaussures']); cacher(c, arbre(t_fige), .002); retirer(c, pts(c)[:, 2] > C.J['foot_l'][2] + .035)  # chaussettes sous le pantalon
    Mx.append(Morceau('chaussures', c, 3, None, im['diffuse'], im['normale'], zone=(220, 160), tris=(700, 180, 44)))
    c = figer(chev); im = images('hair', f['cheveux'])
    if bonv:
        cacher(c, bonv, -.022 if chap else -.004)
    Mx.append(Morceau('cheveux', c, 4, None, im['diffuse'], None, zone=(300, 300), tris=(1500, 460, 110), alpha=True))
    im = dict(diffuse=f'{DATA}/eyes/materials/{["blue", "brown", "grey", "green", "brownlight", "lightblue"][num % 6] if f["race"] == EU else "brown"}_eye.png')
    Mx.append(Morceau('yeux', figer(yeux), 8, None, im['diffuse'], None, zone=(64, 64), tris=(160, 40, 0)))
    im = images('eyebrows', SOURCILS(num, f))
    Mx.append(Morceau('sourcils', figer(sourc), 4, None, im['diffuse'], None, zone=(150, 60), tris=(120, 40, 0), alpha=True))
    # peau visible : tête, cou et mains seulement
    peau = [f'{DATA}/skins/{f["peau"]}/{e}' for e in sorted(os.listdir(f'{DATA}/skins/{f["peau"]}')) if e.endswith('.png')][0]
    corps = np.zeros(len(C.P), bool); corps[C.indices('body')] = True
    tete = C.W[:, [IO['head'], IO['neck_01']]].sum(1) > .12; ab, di, LB, _ = C.bras(C.P); mains = (C.W[:, MAINS].sum(1) > .3) | ((ab > LB - .055) & (di < .1))
    for nom, sel, zone, tris in (('tete', tete, (430, 430), (2600, 640, 110)), ('mains', mains, (130, 130), (900, 190, 30))):
        c = figer(b); retirer(c, ~(corps & sel))
        bm = bmesh.new(); bm.from_mesh(c.data)
        bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not any(len(e.link_faces) for e in v.link_edges)], context='VERTS')
        bm.to_mesh(c.data); bm.free()
        if bonv and nom == 'tete':
            cacher(c, bonv, .003)
        tot = sum(p.area for p in c.data.polygons)
        for k, q in enumerate(separer(c)):
            Q = pts(q); U = lire_co(q.data.uv_layers[0].data, 'uv', 2); r = sum(p.area for p in q.data.polygons) / tot
            print('ILOT', num, nom, k, round(r, 3), 'uv', U.min(0).round(3), U.max(0).round(3), 'z', Q[:, 2].min().round(3), Q[:, 2].max().round(3), 'y', Q[:, 1].min().round(3), Q[:, 1].max().round(3), 'x', Q[:, 0].min().round(3), Q[:, 0].max().round(3))
            if r < .02 or (nom == 'tete' and U.max(0)[1] < .2):  # miettes, intérieur de la bouche
                continue
            visage = nom == 'tete' and U.max(0)[0] > .95
            t = (500, 500) if visage else (110, 110) if nom == 'tete' else (zone[0] * r ** .5, zone[1] * r ** .5)
            Mx.append(Morceau(nom, q, 0, None, peau, None, zone=t, tris=(2200, 560, 90) if visage else (160, 50, 16) if nom == 'tete' else [int(x * r) for x in tris]))
    sortir(num, f, C, Mx)


# ---------- Niveaux de détail, rangement des textures, écriture ----------
def ranger(zones, taille):
    """étagères ; zones : [(w, h)] ; renvoie les positions ou None"""
    ordre = sorted(range(len(zones)), key=lambda i: -zones[i][1]); pos = [None] * len(zones)
    x = y = h = 0
    for i in ordre:
        w, hh = zones[i]
        if x + w > taille:
            x = 0; y += h; h = 0
        if y + hh > taille or w > taille:
            return None
        pos[i] = (x, y); x += w; h = max(h, hh)
    return pos


def sortir(num, f, C, Mx):
    Mx = [m for m in Mx if len(m.obj.data.polygons)]
    for m in Mx:  # zone utile de chaque texture
        if m.poids is not None:
            graver(m.obj, m.poids)
        L = m.obj.data.uv_layers[0].data
        uv = lire_co(L, 'uv', 2)
        uv = uv - np.floor(uv.min(0) + 1e-4)
        L.foreach_set('uv', uv.ravel())
        a, z = np.clip(uv.min(0) - .004, 0, 1), np.clip(uv.max(0) + .004, 0, 1)
        m.cadre = (float(a[0]), float(a[1]), float(z[0]), float(z[1]))
        m.contours = [[round(float(x), 5) for i in p.loop_indices for x in uv[i]] for p in m.obj.data.polygons]
        r = (z[0] - a[0]) / max(1e-4, z[1] - a[1]); s = m.zone[0] * m.zone[1]
        m.taille = (math.sqrt(s * r), math.sqrt(s / r))
    T = 1024; e = 1.6; pos = None
    while pos is None:
        e *= .97
        D = [(int(m.taille[0] * e) + 8, int(m.taille[1] * e) + 8) for m in Mx]
        pos = ranger(D, T)
    out = {}
    for niv in range(3):
        acc = {k: [] for k in ('pos', 'nor', 'uv', 'jo', 'po', 'part')}; I = []; base = 0
        for m, (w, h), (px, py) in zip(Mx, D, pos):
            if not m.tris[niv]:
                continue
            o = m.obj.copy(); o.data = m.obj.data.copy(); bpy.context.scene.collection.objects.link(o)
            modif(o, 'TRIANGULATE')
            n = len(o.data.polygons)
            if n > m.tris[niv] * 1.05:
                modif(o, 'DECIMATE', ratio=m.tris[niv] / n)
            W = lire(o); P = pts(o); lisse(o); N = normales(o)
            vi = lire_co(o.data.loops, 'vertex_index', 1, np.int32)
            uv = lire_co(o.data.uv_layers[0].data, 'uv', 2)
            q = np.column_stack([vi, np.round(uv * 4096).astype(np.int32)])
            _, pr, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
            inv = np.asarray(inv).reshape(-1); v = vi[pr]; uu = uv[pr]; c = m.cadre
            X = px + 4 + (uu[:, 0] - c[0]) / (c[2] - c[0]) * (w - 8)
            Y = py + 4 + (c[3] - uu[:, 1]) / (c[3] - c[1]) * (h - 8)  # origine en haut
            J4 = np.argsort(-W[v], axis=1)[:, :4]; W4 = np.take_along_axis(W[v], J4, 1); W4 = W4 / np.maximum(W4.sum(1, keepdims=True), 1e-6)
            for k, x in (('pos', P[v]), ('nor', N[v]), ('uv', np.column_stack([X / T, Y / T])), ('jo', J4), ('po', W4), ('part', np.full(len(v), m.part))):
                acc[k].append(x)
            I.append(inv + base); base += len(v)
            bpy.data.objects.remove(o)
        for k, v in acc.items():
            out[f'{k}{niv}'] = np.concatenate(v)
        out[f'idx{niv}'] = np.concatenate(I)
        print('NIVEAU', num, f['nom'], niv, 'sommets', base, 'triangles', len(out[f'idx{niv}']) // 3)
    info = dict(nom=f['nom'], gris=f['age'] > .8, g=f['g'], age=f['age'], hauteur=C.H, os=OS, joints=[[float(x) for x in C.J[n]] for n in OS], bout={k: [float(x) for x in v] for k, v in C.bout.items()},
                valise=bool(f.get('valise')), sac=f.get('sac'), manteau=(f.get('manteau') or [None])[0],
                textures=[dict(nom=m.nom, part=m.part, diffuse=m.diffuse, normale=m.normale, ao=m.ao, alpha=m.alpha, cadre=m.cadre, contours=m.contours, x=p[0], y=p[1], w=d[0], h=d[1]) for m, d, p in zip(Mx, D, pos)], tableaux={})
    with open(f'{SORTIE}/p{num:02d}.bin', 'wb') as h:
        for k, v in out.items():
            t = 'f4' if v.dtype.kind == 'f' else 'i4'
            info['tableaux'][k] = [h.tell(), list(v.shape), t]
            h.write(np.ascontiguousarray(v, t).tobytes())
    with open(f'{SORTIE}/p{num:02d}.json', 'w') as h:
        json.dump(info, h)
    print('ECRIT', num, f['nom'], 'hauteur', round(C.H, 3), 'echelle textures', round(e, 2))


for i, f in enumerate(GENS):
    if CHOIX is None or i in CHOIX:
        faire(i, f)
