# Pilotes de moto modélisés par le code (aucun modèle externe) : combinaison, gants, bottes, casque intégral.
# Appelé par pack_sport.py : pilote(selle, guidon, pied, couleurs, cross) -> lots [p, n, u, famille, nom]
# Repère Blender du jeu : avant = -y, haut = +z, mètres. guidon et pied : côté +x, l'autre côté est le miroir.
import bpy, math, numpy as np
from mathutils import Vector
def V(*a): return np.array(a, float)
def coude(a, b, l1, l2, vers):  # articulation entre a et b, pliée dans la direction « vers »
    d = b - a; L = min(np.linalg.norm(d), (l1 + l2) * 0.995); d = d / np.linalg.norm(d); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - x * x))
    v = vers - d * (vers @ d); return a + d * x + v / np.linalg.norm(v) * h
def forme(caps, pas, lisse):  # caps : (a, b, ra, rb) -> un seul maillage souple
    import bmesh
    bm = bmesh.new()
    for a, b, ra, rb in caps:
        a, b, ra, rb = (np.array(q, float) for q in (a, b, ra, rb)); n = max(2, int(np.linalg.norm(b - a) / 0.012))
        for t in np.linspace(0, 1, n):
            q = a + (b - a) * t; r = ra + (rb - ra) * t; s = np.ones(3) * r
            g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
            for v in g['verts']: v.co = Vector(np.array(v.co) * s + q)
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = pas; r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = 0.5; s.iterations = lisse
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); m.calc_loop_triangles()
    v = np.array([x.co[:] for x in m.vertices]); n = np.array([x.normal[:] for x in m.vertices]); t = np.array([x.vertices[:] for x in m.loop_triangles]); bpy.data.objects.remove(o)
    return v[t], n[t]
def dist(p, a, b): d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1), t
def pilote(selle, guidon, pied, C, cross):
    selle, guidon, pied = V(*selle), V(*guidon), V(*pied); lots = []
    hanche = selle + V(0, 0.03, 0.12); buste = math.radians(28 if cross else 52)  # penché en avant
    dirb = V(0, -math.sin(buste), math.cos(buste)); epaule = hanche + dirb * 0.47; cou = epaule + dirb * 0.06; av = V(0, -dirb[2], dirb[1])
    tete = cou + V(0, -0.05, 0.17) if cross else cou + V(0, -0.1, 0.13)
    caps = [(hanche, hanche + dirb * 0.2, [0.165, 0.125, 0.12], [0.15, 0.115, 0.11]), (hanche + dirb * 0.2, epaule - dirb * 0.05, [0.15, 0.115, 0.11], [0.19, 0.125, 0.125]), (epaule - dirb * 0.03, cou + dirb * 0.03, [0.16, 0.09, 0.09], 0.065)]
    if not cross: caps.append((epaule - av * 0.07 - dirb * 0.05, cou - av * 0.07 + dirb * 0.02, [0.07, 0.05, 0.05], [0.05, 0.04, 0.04]))  # bosse dans le dos
    os_ = {}
    for s in (1, -1):
        m = V(s, 1, 1); ep = epaule + V(0.185 * s, 0, 0); mainp = guidon * m; el = coude(ep, mainp + V(0, 0.05, 0.02), 0.29, 0.27, V(0.9 * s, 0.25, -0.25 if not cross else 0.5)); po = mainp + V(0, 0.055, 0.02)
        ha = hanche + V(0.095 * s, 0, -0.02); ch = pied * m + V(0, 0.07, 0.1); ge = coude(ha, ch, 0.43, 0.43, V(0.28 * s, -1, 0.35)); bout = pied * m + V(0.005 * s, -0.13, 0.035)
        caps += [(epaule + V(0.12 * s, 0, 0), ep, 0.085, 0.078), (ep, el, 0.072, 0.052), (el, po, 0.054, 0.036), (ha, ge, [0.1, 0.1, 0.1], 0.066), (ge, ch, 0.066, 0.048), (ge - V(0, 0.02, -0.01), ge - V(0, 0.03, -0.0), 0.06, 0.058)]
        os_[s] = (ep, el, po, mainp, ha, ge, ch, bout, pied * m)
    p, n = forme(caps, 0.013, 6); c = p.mean(1); fam = np.full(len(c), 0)  # 0 couleur principale, 1 seconde couleur, 2 noir
    rel = c - hanche; along = rel @ dirb; dos = -(rel @ av)
    fam[(np.abs(c[:, 0]) > 0.115) & (along > 0.05) & (along < 0.42)] = 1; fam[(np.abs(along - 0.02) < 0.022) & (np.abs(c[:, 0]) < 0.2)] = 2
    if cross: fam[(along > 0.24) & (along < 0.32) & (np.abs(c[:, 0]) < 0.2)] = 1; fam[(along < 0.0)] = 3
    else: fam[(np.abs(c[:, 0]) < 0.045) & (along > 0.1)] = 1
    for s in (1, -1):
        ep, el, po, mainp, ha, ge, ch, bout, pd = os_[s]; cote = c[:, 0] * s > 0
        for a, b, r, f in ((ep, el, 0.1, lambda t: np.where(t < 0.3, 1, 0)), (el, po, 0.08, lambda t: np.where(t < 0.12, 2, np.where(t > 0.35, 1, 0))), (ha, ge, 0.13, lambda t: np.where(t > 0.86, 2, np.where((t > 0.4) & (t < 0.52), 1, 3 if cross else 0))), (ge, ch, 0.1, lambda t: np.where(t < 0.12, 2, 3 if cross else 0))):
            d, t = dist(c, a, b); z = cote & (d < r) & (t > 0.02) & ((along < 0.03) if a is ha or a is ge else (along > 0.12) | (d < r * 0.9)); z &= np.abs(c[:, 0] - (a + (b - a) * t[:, None])[:, 0]) < r
            if a is ep: z &= t > 0.05
            fam[z] = f(t[z])
    for k, h in enumerate((C['un'], C['deux'], '141416', C.get('pantalon', C['un']))): lots += [[p[fam == k], n[fam == k], np.zeros((int((fam == k).sum()), 3, 2)), ('mat', h), 'combinaison']]
    for s in (1, -1):
        ep, el, po, mainp, ha, ge, ch, bout, pd = os_[s]; talon = pd + V(0, 0.09, 0.03)
        g = [(po + (el - po) * 0.22, po, 0.047, 0.043), (po, mainp + V(0, 0.02, 0.02), [0.05, 0.04, 0.032], [0.052, 0.034, 0.03])] + [(mainp + V(x * s, 0.0, 0.022), mainp + V(x * s, -0.028, -0.004), 0.015, 0.014) for x in (-0.036, -0.012, 0.012, 0.036)] + [(mainp + V(x * s, -0.028, -0.004), mainp + V(x * s, 0.0, -0.024), 0.014, 0.012) for x in (-0.036, -0.012, 0.012, 0.036)]
        q, m = forme(g, 0.007, 3); lots.append([q, m, np.zeros((len(q), 3, 2)), ('mat', C['gants']), 'gant'])
        h = 0.62 if cross else 0.45; g = [(ch, ch + (ge - ch) * h, 0.056, 0.07), (ch, talon, 0.055, 0.048), (talon, bout, [0.045, 0.045, 0.045], [0.046, 0.05, 0.034])]
        q, m = forme(g, 0.011, 4); z = q.mean(1); sem = z[:, 2] < pd[2] + 0.012
        for t, co in ((~sem, C['bottes']), (sem, '0c0c0d')): lots.append([q[t], m[t], np.zeros((int(t.sum()), 3, 2)), ('noir' if co != '0c0c0d' else 'mat', co), 'botte'])
        if cross:
            q, m = forme([(ge + V(0, -0.045, 0.0), ge + (ch - ge) * 0.3 + V(0, -0.045, 0), [0.05, 0.03, 0.05], [0.036, 0.022, 0.04])], 0.01, 3); lots.append([q, m, np.zeros((len(q), 3, 2)), ('noir', C['deux']), 'genou'])
    lots += casque(tete, math.radians(8 if cross else 14), C, cross); return lots
def casque(tete, ang, C, cross):  # coque paramétrée : écran découpé, mentonnière, visière de cross
    nu, nv = 72, 48; u = np.linspace(0, 2 * math.pi, nu + 1); v = np.linspace(0.0, math.pi * 0.86, nv + 1); U, W = np.meshgrid(u, v); av = np.cos(U)  # 1 = devant
    def surf(k=1.0):
        x = np.sin(U) * np.sin(W) * 0.128; y = -av * np.sin(W) * 0.155; z = np.cos(W) * 0.15; menton = np.clip(av, 0, 1) ** 2 * np.clip((W - 1.75) / 0.7, 0, 1); y = y - menton * (0.075 if cross else 0.035); z = z - menton * 0.0
        arr = np.clip(-av, 0, 1) ** 3 * np.exp(-((W - 1.1) / 0.35) ** 2); y = y + arr * (0.0 if cross else 0.018); return np.stack([x, y, z], -1) * k
    S = surf(); du = np.gradient(S, axis=1); du[:, 0] = du[:, -1] = (S[:, 1] - S[:, -2]) / 2; dv = np.gradient(S, axis=0); N = np.cross(dv, du); N[0] = [0, 0, 1]; N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9)
    if (N * S).sum() < 0: N = -N
    R = np.array([[1, 0, 0], [0, math.cos(ang), -math.sin(ang)], [0, math.sin(ang), math.cos(ang)]]); a = np.abs((U + math.pi) % (2 * math.pi) - math.pi)
    haut, bas = 1.12, 1.78; dedans = (a < 1.25) & (W > haut) & (W < bas - 0.1 * (a / 1.25) ** 2); bord = (a < 1.36) & (W > haut - 0.07) & (W < bas + 0.07) & ~dedans
    S2 = S + N * np.where(dedans, 0.004 if not cross else -0.014, np.where(bord, 0.003, 0))[..., None]
    lots = []; T = {}
    for i in range(nv):
        for j in range(nu):
            m = (slice(i, i + 2), slice(j, j + 2)); f = 'verre' if dedans[m].all() else 'bord' if (dedans | bord)[m].all() else 'deco' if (0.42 < U[i, j] % math.pi < 0.62 + 0.35 * (W[i, j] / 2) and W[i, j] < 1.0) or (a[i, j] > 1.7 and 1.45 < W[i, j] < 1.75) else 'menton' if W[i, j] > 2.25 else 'coque'
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; T.setdefault(f, []).extend([[q[0], q[1], q[2]], [q[0], q[2], q[3]]])
    for f, t in T.items():
        t = np.array(t); p = S2[t[..., 0], t[..., 1]] @ R.T + tete; n = N[t[..., 0], t[..., 1]] @ R.T; lots.append([p, n, np.zeros((len(p), 3, 2)), {'coque': ('noir', C['casque']), 'deco': ('noir', C['deco']), 'bord': ('mat', '0c0c0d'), 'menton': ('mat', '141416'), 'verre': ('noir', '05070a')}[f], 'casque'])
    if cross:  # visière au-dessus des yeux
        x = np.linspace(-1, 1, 13); L = []
        for ep in (0.0, 0.007):
            L.append([[V(0.1 * t * (1 - 0.15 * k), -0.055 - 0.165 * k - 0.02 * (1 - t * t), 0.106 + 0.034 * (1 - t * t) + 0.022 * k + ep) for t in x] for k in (0, 0.33, 0.66, 1)])
        P = []
        for w, g in enumerate(L):
            for i in range(3):
                for j in range(12): q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]]; P += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] if w else [[q[2], q[1], q[0]], [q[3], q[2], q[0]]]
        P = np.array(P) ; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True); lots.append([P @ R.T + tete, np.repeat(n[:, None], 3, 1) @ R.T, np.zeros((len(P), 3, 2)), ('noir', C['casque']), 'visiere'])
    return lots
