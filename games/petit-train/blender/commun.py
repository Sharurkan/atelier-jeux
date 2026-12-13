# Outils communs : modèle détaillé -> modèle léger + textures cuites (couleur avec ombrage AO et saleté,
# relief, rugosité). Repère du jeu partout : x = droite, y = haut, z = vers l'arrière. Unités : mètres.
import bpy, math, os, random
from mathutils import Vector

ICI = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(ICI, '..', 'assets'))
R = random.Random(7)


def B(p):  # jeu -> Blender
    return Vector((p[0], -p[2], p[1]))


def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.render.threads_mode = 'FIXED'
    s.render.threads = 6
    s.cycles.use_denoising = False
    w = bpy.data.worlds.new('w')
    s.world = w


def lin(h):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


# ---------- Matières ----------
MATS = {}


class Mat:
    def __init__(s, nom, coul, rug=0.8, motif=None, coul2=None, joint=None, sale=0.25, ao=0.9, metal=0.0, dist=0.6, sol=0.0):
        s.__dict__.update(nom=nom, coul=coul, rug=rug, motif=motif, coul2=coul2 or coul, joint=joint or coul, sale=sale, ao=ao, metal=metal, dist=dist, sol=sol)
        s.b = None
        MATS[nom] = s

    def bl(s):
        if s.b:
            return s.b
        m = s.b = bpy.data.materials.new(s.nom)
        m.use_nodes = True
        nt = m.node_tree
        N, L = nt.nodes, nt.links
        N.clear()
        out = N.new('ShaderNodeOutputMaterial')
        uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'm'
        pos = N.new('ShaderNodeNewGeometry')
        bumpsrc = None

        def mix(a, b, f, mode='MIX'):
            n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
            for k, v in ((0, f), (6, a), (7, b)):
                if hasattr(v, 'is_output'):
                    L.new(v, n.inputs[k])
                else:
                    n.inputs[k].default_value = v
            return n.outputs[2]

        col = None
        # motif : (largeur, hauteur, joint)
        motifs = {'brique': (0.24, 0.085, 0.009), 'tuile': (0.26, 0.3, 0.014), 'ardoise': (0.3, 0.22, 0.012), 'pierre': (0.8, 0.38, 0.012), 'bardage': (0.2, 60, 0.02), 'lambris': (60, 0.18, 0.012)}
        if s.motif:
            w, h, j = motifs[s.motif]
            b = N.new('ShaderNodeTexBrick')
            b.inputs['Scale'].default_value = 1
            b.inputs['Brick Width'].default_value = w
            b.inputs['Row Height'].default_value = h
            b.inputs['Mortar Size'].default_value = j
            b.inputs['Mortar Smooth'].default_value = 0.3
            b.inputs['Color1'].default_value = lin(s.coul)
            b.inputs['Color2'].default_value = lin(s.coul2)
            b.inputs['Mortar'].default_value = lin(s.joint)
            if s.motif in ('bardage', 'lambris'):
                b.offset = 0
            L.new(uv.outputs[0], b.inputs['Vector'])
            col = b.outputs['Color']
            bumpsrc = b.outputs['Fac']
        else:
            rgb = N.new('ShaderNodeRGB'); rgb.outputs[0].default_value = lin(s.coul)
            col = rgb.outputs[0]
        # saleté : grandes taches + grain
        def noise(scale, detail):
            n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
            L.new(pos.outputs['Position'], n.inputs['Vector'])
            r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 0.35; r.inputs[2].default_value = 0.7
            L.new(n.outputs[0], r.inputs[0])
            return r.outputs[0]
        def mul(a, k):
            n = N.new('ShaderNodeMath'); n.operation = 'MULTIPLY'; L.new(a, n.inputs[0]); n.inputs[1].default_value = k
            return n.outputs[0]
        if s.sale:
            d = tuple(c * 0.45 for c in lin(s.coul)[:3]) + (1,)
            col = mix(col, d, mul(noise(0.5 / max(0.1, s.dist), 6), s.sale))
            col = mix(col, d, mul(noise(5 / max(0.1, s.dist), 3), s.sale * 0.5))
        if s.sol:  # projections de terre en bas des murs
            sx = N.new('ShaderNodeSeparateXYZ'); L.new(pos.outputs['Position'], sx.inputs[0])
            r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = s.sol; r.inputs[2].default_value = 0.2
            L.new(sx.outputs[2], r.inputs[0])
            col = mix(col, lin('#4a4234'), mul(r.outputs[0], 0.4))
        if s.ao:
            a = N.new('ShaderNodeAmbientOcclusion'); a.samples = 8; a.only_local = True
            a.inputs['Distance'].default_value = s.dist
            g = N.new('ShaderNodeMapRange'); g.inputs[1].default_value = 0.1; g.inputs[2].default_value = 0.95; g.inputs[3].default_value = 1 - 0.72 * s.ao
            L.new(a.outputs['AO'], g.inputs[0])
            c = N.new('ShaderNodeCombineColor')
            for i in range(3):
                L.new(g.outputs[0], c.inputs[i])
            col = mix(col, c.outputs[0], 1.0, 'MULTIPLY')
        em = N.new('ShaderNodeEmission'); L.new(col, em.inputs[0])
        rg = N.new('ShaderNodeEmission'); rg.inputs[0].default_value = (1, s.rug, s.metal, 1)
        pr = N.new('ShaderNodeBsdfPrincipled')
        nrm = None
        if s.dist <= 0.35:  # petits objets : arêtes adoucies dans le relief
            bv = N.new('ShaderNodeBevel'); bv.samples = 6; bv.inputs[0].default_value = 0.006; nrm = bv.outputs[0]
        if bumpsrc:
            bu = N.new('ShaderNodeBump'); bu.invert = True; bu.inputs['Strength'].default_value = 0.6; bu.inputs['Distance'].default_value = 0.02
            L.new(bumpsrc, bu.inputs['Height'])
            if nrm:
                L.new(nrm, bu.inputs['Normal'])
            nrm = bu.outputs[0]
        if nrm:
            L.new(nrm, pr.inputs['Normal'])
        s.modes = {'couleur': em, 'arm': rg, 'normale': pr}
        s.nt, s.out = nt, out
        return m

    def mode(s, q):
        s.bl()
        s.nt.links.new(s.modes[q].outputs[0], s.out.inputs[0])


def base2d(pts):
    """axes (t, v) de la face vue de l'extérieur : t vers la droite, v vers le haut"""
    a, b, c = Vector(pts[0]), Vector(pts[1]), Vector(pts[2])
    n = Vector((0, 0, 0))
    P = [Vector(p) for p in pts]
    for i in range(len(P)):  # Newell
        p, q = P[i], P[(i + 1) % len(P)]
        n += Vector(((p.y - q.y) * (p.z + q.z), (p.z - q.z) * (p.x + q.x), (p.x - q.x) * (p.y + q.y)))
    n.normalize()
    t = Vector((1, 0, 0)) if abs(n.y) > 0.99 else Vector((0, 1, 0)).cross(n).normalized()
    v = n.cross(t)
    return n, t, v


class Maille:
    def __init__(s):
        s.v, s.f, s.m, s.u = [], [], [], []

    def objet(s, nom, uvnom='m', matieres=True, dx=0.0):
        me = bpy.data.meshes.new(nom)
        me.from_pydata([B(p) + Vector((dx, 0, 0)) for p in s.v], [], s.f)
        uv = me.uv_layers.new(name=uvnom)
        k = 0
        for uvs in s.u:
            for c in uvs:
                uv.data[k].uv = c
                k += 1
        if matieres:
            noms = sorted(set(s.m))
            for n in noms:
                me.materials.append(MATS[n].bl())
            ix = {n: i for i, n in enumerate(noms)}
            for p, n in zip(me.polygons, s.m):
                p.material_index = ix[n]
        me.update()
        o = bpy.data.objects.new(nom, me)
        bpy.context.scene.collection.objects.link(o)
        return o


class Repere:
    """plan de façade : point(s, y, e) = origine + t*s + haut*y + n*e (e = vers l'extérieur)"""
    def __init__(s, o, t):
        s.o, s.t = Vector(o), Vector(t).normalized()
        s.n = s.t.cross(Vector((0, 1, 0)))

    def p(s, a, y, e=0.0):
        return tuple(s.o + s.t * a + Vector((0, y, 0)) + s.n * e)


class Modele:
    def __init__(s, nom, ech=1.0):
        s.nom, s.hi, s.lo, s.ech = nom, Maille(), [], ech  # ech : finesse de texture relative

    # face détaillée seule
    def h(s, pts, mat):
        n, t, v = base2d(pts)
        i = len(s.hi.v)
        s.hi.v += [tuple(p) for p in pts]
        s.hi.f.append(list(range(i, i + len(pts))))
        s.hi.m.append(mat)
        s.hi.u.append([(t.dot(Vector(p)), v.dot(Vector(p))) for p in pts])

    # face du modèle léger (et, sauf hi=False, la même en détail). cle : partage la même zone de texture
    def f(s, pts, mat, cle=None, hi=True, ech=1.0):
        if hi:
            s.h(pts, mat)
        n, t, v = base2d(pts)
        q = [(t.dot(Vector(p)), v.dot(Vector(p))) for p in pts]
        u0, v0 = min(a for a, _ in q), min(b for _, b in q)
        ech *= s.ech
        s.lo.append(([tuple(p) for p in pts], [((a - u0) * ech, (b - v0) * ech) for a, b in q], cle or f'#{len(s.lo)}'))

    # face unie du modèle léger : toutes pointent vers une petite pastille de la matière
    def uni(s, pts, mat):
        s.lo.append(([tuple(p) for p in pts], None, 'uni:' + mat))

    def _boite(s, x0, x1, y0, y1, z0, z1):
        return {
            'droite': [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)],
            'gauche': [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)],
            'avant': [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)],
            'arriere': [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
            'haut': [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)],
            'bas': [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)],
        }

    def boite(s, x0, x1, y0, y1, z0, z1, mat, cle=None, sans=('bas',), haut=None, ech=1.0):
        """boîte légère + détaillée ; côtés opposés = même texture"""
        c = cle or f'b{len(s.lo)}'
        for k, pts in s._boite(x0, x1, y0, y1, z0, z1).items():
            if k in sans:
                continue
            g = {'droite': 'L', 'gauche': 'L', 'avant': 'C', 'arriere': 'C', 'haut': 'H', 'bas': 'U'}[k]
            s.f(pts, haut if k == 'haut' and haut else mat, f'{c}{g}', ech=ech)

    def hboite(s, x0, x1, y0, y1, z0, z1, mat):
        for pts in s._boite(x0, x1, y0, y1, z0, z1).values():
            s.h(pts, mat)

    def uboite(s, x0, x1, y0, y1, z0, z1, mat):
        for pts in s._boite(x0, x1, y0, y1, z0, z1).values():
            s.uni(pts, mat)

    # barre unie entre deux points (charpentes)
    def barre(s, a, b, w, mat, w2=None):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        r = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.95 else Vector((1, 0, 0))).normalized()
        q = r.cross(d)
        w2 = w2 or w
        k = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        A = [tuple(a + r * i * w / 2 + q * j * w / 2) for i, j in k]
        C = [tuple(b + r * i * w2 / 2 + q * j * w2 / 2) for i, j in k]
        for i in range(4):
            j = (i + 1) % 4
            s.uni([A[j], A[i], C[i], C[j]], mat)

    # boîte de détail posée sur un plan de façade
    def d(s, F, a0, a1, y0, y1, e0, e1, mat):
        P = F.p
        s.h([P(a0, y0, e1), P(a1, y0, e1), P(a1, y1, e1), P(a0, y1, e1)], mat)
        s.h([P(a0, y1, e1), P(a1, y1, e1), P(a1, y1, e0), P(a0, y1, e0)], mat)
        s.h([P(a0, y0, e0), P(a1, y0, e0), P(a1, y0, e1), P(a0, y0, e1)], mat)
        s.h([P(a0, y0, e0), P(a0, y0, e1), P(a0, y1, e1), P(a0, y1, e0)], mat)
        s.h([P(a1, y0, e1), P(a1, y0, e0), P(a1, y1, e0), P(a1, y1, e1)], mat)

    # panneau à sommet en arc (n segments) : r0 = intérieur plein ; avec bord = anneau
    def arc(s, F, a, y0, w, hd, e, mat, bord=0.0, mbord=None, brise=False, n=8):
        def ligne(w, plus):
            r = w / 2
            pts = [(a + r, y0 - 0), (a + r, y0 + hd)]
            for i in range(1, n):
                t = math.pi * i / n
                if brise:
                    # arc brisé : deux arcs de rayon w centrés sur les naissances
                    if t < math.pi / 2:
                        q = t / (math.pi / 2) * math.pi / 3
                        pts.append((a - r + 2 * r * math.cos(q), y0 + hd + 2 * r * math.sin(q)))
                    else:
                        q = (math.pi - t) / (math.pi / 2) * math.pi / 3
                        pts.append((a + r - 2 * r * math.cos(q), y0 + hd + 2 * r * math.sin(q)))
                else:
                    pts.append((a + r * math.cos(t), y0 + hd + r * math.sin(t)))
            pts += [(a - r, y0 + hd), (a - r, y0)]
            return pts
        q = ligne(w, 0)
        s.h([F.p(x, y, e) for x, y in q], mat)
        if bord:
            o = ligne(w + 2 * bord, 1)
            for i in range(len(q) - 1):
                s.h([F.p(*q[i], e + bord * 0.7), F.p(*o[i], e + bord * 0.7), F.p(*o[i + 1], e + bord * 0.7), F.p(*q[i + 1], e + bord * 0.7)], mbord or mat)
                s.h([F.p(*q[i], e), F.p(*q[i], e + bord * 0.7), F.p(*q[i + 1], e + bord * 0.7), F.p(*q[i + 1], e)], mbord or mat)
                s.h([F.p(*o[i], e + bord * 0.7), F.p(*o[i], 0), F.p(*o[i + 1], 0), F.p(*o[i + 1], e + bord * 0.7)], mbord or mat)

    # toit à deux pans, faîte selon z (axe='z') ou x ; deb = débord
    def toit(s, x0, x1, z0, z1, y, h, mat, pignon=None, axe='z', deb=0.3, cle=None, avant=False):
        c = cle or f't{len(s.lo)}'
        if axe == 'x':
            T = lambda x, y, z: (z, y, -x)
            x0, x1, z0, z1 = -z1, -z0, x0, x1
        else:
            T = lambda x, y, z: (x, y, z)
        xm = (x0 + x1) / 2
        p = h / (x1 - xm)
        a, b = x0 - deb, x1 + deb
        ya = y - deb * p
        za, zb = z0 - deb * 0.6, z1 + deb * 0.6
        s.f([T(b, ya, zb), T(b, ya, za), T(xm, y + h, za), T(xm, y + h, zb)], mat, c + 'P')
        s.f([T(a, ya, za), T(a, ya, zb), T(xm, y + h, zb), T(xm, y + h, za)], mat, c + 'P')
        if pignon:
            G = [[T(x0, y, z1), T(x1, y, z1), T(xm, y + h, z1)], [T(x1, y, z0), T(x0, y, z0), T(xm, y + h, z0)]]
            for q in (G[::-1] if avant else G):  # la première face est celle qui est cuite
                s.f(q, pignon, c + 'G')

    # pyramide / flèche à n côtés ; prisme si r1 donné
    def tour(s, cx, cz, r0, y0, y1, mat, r1=None, n=8, cle=None, rot=0.5, arcdeb=0, arcfin=None, detail=None, coif=None):
        r1 = r0 if r1 is None else r1
        c = cle or f'r{len(s.lo)}'
        P = lambda r, i, y: (cx + r * math.cos((i + rot) * 2 * math.pi / n), y, cz - r * math.sin((i + rot) * 2 * math.pi / n))
        for i in range(arcdeb, arcfin if arcfin is not None else n):
            if r1 < 0.01:
                s.f([P(r0, i, y0), P(r0, i + 1, y0), (cx, y1, cz)], mat, c)
            else:
                s.f([P(r0, i, y0), P(r0, i + 1, y0), P(r1, i + 1, y1), P(r1, i, y1)], mat, c)
            if detail:
                a, b = Vector(P(r0, i, y0)), Vector(P(r0, i + 1, y0))
                detail(Repere(a, b - a), (b - a).length)
        if coif and r1 >= 0.01:
            s.f([P(r1, i, y1) for i in range(n)], coif, c + 'h')


# ---------- Atlas : placement, cuisson, export ----------
def ranger(iles, taille, marge):
    """iles : {cle: (w, h) en m}. Renvoie (px par m, {cle: (x, y)}) par étagères."""
    def essai(ppm):
        pos, x, y, hl = {}, marge, marge, 0
        for k, (w, h) in sorted(iles.items(), key=lambda a: -a[1][1]):
            pw, ph = w * ppm + marge, h * ppm + marge
            if pw > taille - marge:
                return None
            if x + pw > taille:
                x, y, hl = marge, y + hl, 0
            if y + ph > taille:
                return None
            pos[k] = (x, y)
            x += pw
            hl = max(hl, ph)
        return pos
    a, b = 0.1, 4000.0
    for _ in range(40):
        m = (a + b) / 2
        if essai(m):
            a = m
        else:
            b = m
    return a, essai(a)


def image(nom, taille, srgb):
    im = bpy.data.images.new(nom, taille, taille, alpha=False)
    im.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    return im


def sauver(im, chemin, taille=None, q=86):
    if taille and taille != im.size[0]:
        im.scale(taille, taille)
    im.filepath_raw = chemin
    im.file_format = 'WEBP'
    im.save(quality=q)
    print('ecrit', os.path.basename(chemin), os.path.getsize(chemin) // 1024, 'Ko')


def cible(objet, im):
    """tous les matériaux de l'objet écrivent dans l'image"""
    for m in objet.data.materials:
        n = m.node_tree.nodes.get('cible') or m.node_tree.nodes.new('ShaderNodeTexImage')
        n.name = 'cible'
        n.image = im
        m.node_tree.nodes.active = n


def cuire_tout(nom, objet, sources, taille, dist, ext, samples=6):
    s = bpy.context.scene
    bk = s.render.bake
    bk.margin = 8
    bk.margin_type = 'EXTEND'
    bk.use_selected_to_active = bool(sources)
    bk.cage_extrusion = ext
    bk.max_ray_distance = dist
    s.cycles.samples = samples
    bpy.ops.object.select_all(action='DESELECT')
    for o in sources:
        o.select_set(True)
    objet.select_set(True)
    bpy.context.view_layer.objects.active = objet
    for q, typ, srgb, t in (('couleur', 'EMIT', True, None), ('normale', 'NORMAL', False, None), ('arm', 'EMIT', False, taille // 2)):
        im = image(nom + '-' + q, taille, srgb)
        for m in MATS.values():
            if m.b:
                m.mode(q)
        cible(objet, im)
        bpy.ops.object.bake(type=typ, use_clear=True)
        sauver(im, os.path.join(ASSETS, f'{nom}-{q}.webp'), t)


def lisser(o, angle):
    """soude les sommets et adoucit les normales, sauf aux arêtes vives"""
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.0005)
    b.to_mesh(o.data); b.free()
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    o.data.set_sharp_from_angle(angle=math.radians(angle))


def exporter(chemin, objets):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objets:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=chemin, export_format='GLB', use_selection=True, export_yup=True, export_materials='NONE', export_animations=False, export_apply=True)
    print('ecrit', os.path.basename(chemin), os.path.getsize(chemin) // 1024, 'Ko')


def atlas(nom, modeles, taille=2048, marge=10, dist=1.0, ext=0.4):
    iles, unis = {}, set()
    for m in modeles:
        for pts, uv, cle in m.lo:
            if uv is None:
                unis.add(cle)
                continue
            k = m.nom + '/' + cle
            w, h = max(a for a, _ in uv), max(b for _, b in uv)
            o = iles.get(k, (0, 0))
            iles[k] = (max(o[0], w), max(o[1], h))
    aire = sum(w * h for w, h in iles.values())
    cote = max(0.02, math.sqrt(aire) / 150)
    for c in unis:
        iles[c] = (cote, cote)
    ppm, pos = ranger(iles, taille, marge)
    print(nom, 'atlas', round(ppm, 1), 'px/m', len(iles), 'zones')
    tout, sources, sorties = Maille(), [], []
    dx, vus = 0.0, set()
    uvf = lambda k, a, b: ((pos[k][0] + a * ppm) / taille, (pos[k][1] + b * ppm) / taille)
    for m in modeles:
        lo = Maille()
        for pts, uv, cle in m.lo:
            i = len(lo.v)
            lo.v += pts
            lo.f.append(list(range(i, i + len(pts))))
            lo.m.append('x')
            if uv is None:
                k = cle
                lo.u.append([uvf(k, cote / 2, cote / 2)] * len(pts))
                continue
            k = m.nom + '/' + cle
            U = [uvf(k, a, b) for a, b in uv]
            lo.u.append(U)
            if k not in vus:  # une seule face cuite par zone
                vus.add(k)
                j = len(tout.v)
                tout.v += [(p[0] + dx, p[1], p[2]) for p in pts]
                tout.f.append(list(range(j, j + len(pts))))
                tout.m.append('x')
                tout.u.append(U)
        if m.hi.v:
            sources.append(m.hi.objet(m.nom + '_hi', dx=dx))
        o = lo.objet(m.nom, uvnom='UVMap', matieres=False)
        lisser(o, 32)
        sorties.append(o)
        print('  ', m.nom, sum(len(f) - 2 for f in lo.f), 'triangles (détail', sum(len(f) - 2 for f in m.hi.f), ')')
        dx += 400
    # pastilles unies
    pas = Maille()
    for i, c in enumerate(sorted(unis)):
        x, y, z = -50 - i * 5, 500, 0
        q = [(x, y, z), (x + cote, y, z), (x + cote, y + cote, z), (x, y + cote, z)]
        for M_, mat in ((pas, c[4:]), (tout, 'x')):
            j = len(M_.v)
            M_.v += q
            M_.f.append([j, j + 1, j + 2, j + 3])
            M_.m.append(mat)
            M_.u.append([uvf(c, a, b) for a, b in ((0, 0), (cote, 0), (cote, cote), (0, cote))])
    if pas.v:
        sources.append(pas.objet('pastilles'))
    if 'x' not in MATS:
        Mat('x', '#808080', ao=0, sale=0)
    low = tout.objet('cuisson', uvnom='UVMap')
    cuire_tout(nom, low, sources, taille, dist, ext)
    exporter(os.path.join(ASSETS, nom + '.glb'), sorties)
