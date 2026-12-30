# Prépare les voitures de sport réalistes (modèles Sketchfab CC-BY, voir assets/CREDITS.txt).
# Usage : blender -b --python outils/pack_sport.py -- <dossier des glb d'origine> <dossier de sortie> [id...]
# puis   : node outils/pack_sport.mjs <dossier d'origine> <dossier de sortie> games/vroum-ville/assets
# Étape 1 (ici) : logos, textes et plaques enlevés, matières rangées en quelques familles, roues séparées et
# redressées, faces jamais visibles supprimées (moteur, dessous), ombres douces peintes dans les couleurs des sommets.
import bpy, sys, os, re, json, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pilote import pilote
a = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, IDS = a[0], a[1], a[2:]
os.makedirs(OUT, exist_ok=True)
X = None
# familles : laque (carrosserie), noir (brillant), mat, metal, verre, optique (verre clair des phares), rouge (verre rouge), feu (lumineux), tex:<matière> (textures gardées)
CONF = {
 'spider': dict(src='berlinette', L=4.53, flip=True, roues=r'^(wheel|tire|rim_|brake(\.|$)|nuts)', regles=[
   (r'^(blue|yellow_trim|centre|steering_centre)', '', X), ('', 'Leather_red', ('mat', '7a1c1c')), ('', 'Taillight_Glass', ('rouge', 'c00808')), ('', 'plastic_gray', ('mat', '1c1c1e')),
   (r'^brake', 'metal_gray', ('metal', '6a6c70')), (r'^(wheel|rim_)', 'metal_gray', ('metal', 'c4c7cb')), ('', 'metal_gray', ('metal', '8d9094')), ('', 'Projector_Glass', ('feu', 'fff4dc')), ('', 'Turn_Signal_LED', ('feu', 'ff8a1e')),
   ('', 'Leather', ('mat', '2a2426')), ('', 'Interior_dark', ('mat', '141416')), ('', 'Tires', ('mat', '101010')), ('', 'Glass_Gray', ('verre', 'ffffff')), ('', 'metal_chrome', ('metal', 'd8dade')),
   ('', 'Carpet', ('mat', '2b2b2e')), ('', 'Carbon', ('noir', '17181a')), ('', 'Interior_light', ('mat', '26262a')), ('', 'Body_Color', ('laque', 'ffffff'))]),
 'gt': dict(src='gt', L=4.75, flip=True, roues=r'(Left|Right) Wheel_', regles=[
   (r'^(Engine|5\.2L|Radiator|boot_ok_Leather)', '', X), ('', 'Badge|Letter|Stickers|Signature|Misc|Stitch|Speedo|Tire_Valve', X), ('(Left|Right) Wheel', 'Painted_Black', ('metal', '2a2b2e')), ('', 'Painted_Black|Splitter', ('noir', '08090a')),
   ('', 'Black_Metal|Dark_Metal', ('metal', '2e3033')), ('', '^Black|Headliner|Grille', ('mat', '0b0b0c')), ('', 'Aluminium|Rim_White|Gray|Engine_Bay', ('metal', 'b9bcbe')), ('', 'Chrome|Mirror', ('metal', 'e6e8ea')),
   ('', 'Rear_Lights_Hous', ('rouge', '7a0606')), ('', 'Lights_Glass', ('optique', 'ffffff')), ('', 'Low_Beams|High_Beams|Day_Lights|Reverse', ('feu', 'fff6e6')), ('', 'Taillights|Brake_Lights|Indicator', ('feu', 'e01010')),
   ('', 'Body_Color', ('laque', 'ffffff')), ('', 'Leather', ('mat', '6b2418')), ('', 'Tire', ('mat', '101010')), ('', 'Brake_Disc', ('metal', '77797c')), ('', 'Chassis', ('mat', 'a01212')), ('', 'License_Plate', ('mat', 'd9d9d2')),
   ('^(Front|Rear) Bumper', '^Glass', ('optique', 'ffffff')), ('', '^Glass', ('verre', 'ffffff')), ('', 'Carpet|Alcantara|Dashboard|Screen|Gauges', ('mat', '17171a')), ('', 'Interior_Trim', ('metal', '55585c')), ('', '^material', ('mat', 'c01010'))]),
 'legende': dict(src='legende', L=4.2, flip=True, roues=r'Object_(26|27|28|29|30)$', regles=[
   ('', 'CARO', ('laque', 'ffffff')), ('', 'GLASS', ('noir', '06080a')), ('', 'CHROME', ('mat', '17181a')), ('', 'Black', ('mat', '141416')), ('', r'\.001', ('mat', '3a0808')), ('', r'\.003', ('feu', 'ffd9a0')), ('', r'\.004', ('feu', 'e01010')), ('', r'\.005', ('feu', 'ff7a10')),
   ('', r'\.006', ('optique', 'ffffff')), ('', r'\.008|\.007', ('metal', 'd0d2d5')), ('', r'\.(009|010)', ('feu', 'fff6e6')), ('', r'\.011', ('metal', '85888c')), ('', r'\.012', ('metal', '9a9da1')), ('', r'\.013', ('metal', 'd9dcdf')), ('', r'\.014', ('metal', '55585c')),
   ('', r'\.016', ('mat', '101010')), ('', r'\.017', ('metal', '707276'))]),
 'retro': dict(src='retro', L=4.29, flip=False, roues='', roues_mat='930_(rim|tire)', regles=[
   (r'^Object_(49|61|63|76|122|32|140)$', '', X), ('', 'stickers|wunderbaum|coat|material_0', X), ('', 'plate', ('mat', 'd9d9d2')), ('', '930_rim', ('tex', '930_rim')), ('', '930_tire', ('mat', '121212')), ('', '930_lights_refr', ('optique', 'ffffff')), ('', '930_lights', ('tex', '930_lights')),
   ('', 'glass', ('verre', 'ffffff')), ('', '930_chromes', ('metal', 'b8bbbf')), ('', '930_plastics', ('tex', '930_plastics')), ('', 'paint', ('laque', 'ffffff')), ('', 'black', ('mat', '080808'))]),
 'suv': dict(src='suv', L=5.11, flip=True, roues='^wheel', regles=[
   ('^yellow', '', ('laque', 'ffffff')), ('^silver', '', ('metal', 'a9acb0')), ('^gloss', '', ('noir', '08090a')), ('^matt', '', ('mat', '121214')), ('^glass', '', ('verre', 'ffffff')), ('', 'wheellight', ('tex', 'wheellight'))]),
 'taureau': dict(src='taureau', L=4.35, flip=False, roues=r'^(tire_l|bolts|rim_l|brake_disk|axis|wheel_bull)', regles=[
   ('lambo_logo', '', X), ('', 'bull_logo', ('noir', '0a0a0b')), ('', 'dashbard', X), ('', 'paint_sec|headlight_plastic', ('noir', '0a0a0b')), ('', '^paint', ('laque', 'ffffff')), ('', 'mirror', ('metal', 'e6e8ea')), ('', 'plastic_black', ('mat', '121214')), ('', 'metal_black', ('metal', '222326')),
   ('', 'glass_red', ('rouge', 'c00808')), ('', 'glass_trans|glass_lens', ('optique', 'ffffff')), ('', 'glass_yellow', ('feu', 'ff9a20')), ('', '^glass', ('verre', 'ffffff')), ('', 'rubber|grid|exhaust_grid|^black|tire', ('mat', '0f0f10')),
   ('', 'Chrome_exhaust', ('metal', '3a3c40')), ('', 'chrome|Chrome', ('metal', 'd8dade')), ('', 'emission', ('feu', 'fff6e6')), ('', 'light_inner_back', ('metal', 'a8a0a0')), ('', 'light_glow', ('feu', 'e01010')), ('', 'engine', ('metal', '6f7276')),
   ('', 'interior', ('mat', '26262a')), ('', '^material', ('metal', '3b3d41')), ('', 'brake_disk', ('metal', '85888c')), ('', 'caliper', ('mat', 'c79a00'))]),
 'muscle': dict(src='muscle', L=4.75, flip=False, roues='', fermer=True, regles=[
   ('^(BodyGlass|Bodyglass|BackGlass)', '', ('verre', 'ffffff')), ('^Body12', '', ('laque', 'ffffff')), ('', '^Bake', ('tex', 'Bake')), ('', 'NotBake', ('tex', 'NotBake'))]),
 'turbo': dict(src='turbo', L=4.53, flip=False, roues='', roues_mat=r'\.0(25|31|32|34|35|36)$', regles=[
   ('Object_42$', '', X), ('', r'\.(008|013|034|053)$', X), ('', r'\.024$', ('laque', 'ffffff')), ('', r'\.(027|001|002|016|021)$', ('noir', '0a0a0b')), ('', r'\.(006|009|011|018|023|028|004|035)$', ('mat', '0e0e10')), ('', r'\.007$', ('rouge', 'c00808')),
   ('', r'\.012$', ('metal', '8d9094')), ('', r'^Material$', ('feu', 'e01010')), ('', r'\.(019|022)$', ('optique', 'ffffff')), ('', r'\.026$', ('verre', 'ffffff')), ('', r'\.029$', ('noir', '2a0606')), ('', r'\.(005)$', ('feu', 'fff6e6')), ('', r'\.025$', ('metal', 'b4b7bb')),
   ('', r'\.036$', ('mat', '101010')), ('', r'\.030$', ('mat', 'c79a00')), ('', '', ('metal', 'd0d3d6'))]),
 'berlinette': dict(src='berlinette2', L=4.38, flip=False, roues='', roues_mat='rims|tire', zones=[('verre', [-9, 9, -9, -1.35, -9, 9], ('optique', 'ffffff'))], regles=[
   ('', 'Logo', X), ('', 'Car_Paint', ('laque', 'ffffff')), ('', '^Glass', ('verre', 'ffffff')), ('', 'Taillights', ('rouge', 'c00808')), ('', '^black$', ('mat', '161618')), ('', 'black_Plastic', ('mat', '0c0c0d')), ('', 'chrome|mirror', ('metal', 'd8dade')), ('', 'grill', ('mat', '1b1c1e')),
   ('', 'headlight_B', ('metal', 'a9acb0')), ('', 'license', ('mat', 'd9d9d2')), ('', 'lights', ('optique', 'ffffff')), ('', 'rims', ('metal', 'c4c7cb')), ('', 'tire', ('mat', '101010'))]),
 'papaye': dict(src='papaye', L=4.74, flip=False, roues='', roues_mat='wire_162', pneu=0.76, jante='1d1e21', regles=[
   ('Object_(45|47|49)$', '', X), ('', 'Shining', X), ('', 'BodyPaint|OrangeBody', ('laque', 'ffffff')), ('', 'GreyBlack', ('noir', '0d0e10')), ('', 'BlackMetallic', ('noir', '0a0a0b')), ('', 'Crbon', ('noir', '17181a')), ('', 'Translucent', ('optique', 'ffffff')), ('', 'Glass|Windows', ('verre', 'ffffff')),
   ('', '^Grey|^material$', ('metal', '8d9094')), ('', 'Headlight|Material.001', ('feu', 'fff6e6')), ('', 'Baclight', ('feu', 'e01010')), ('', 'BackLighs|Metallic|Dashboard|screen', ('mat', '141416')), ('', 'Back_Plate', ('mat', 'd9d9d2')), ('', 'Red_Light', ('mat', '3a0a0a')), ('', 'Seat_lining', ('mat', 'c4560c')), ('', 'Seat|Interior|Material', ('mat', '26262a')),
   ('', 'wire_135', ('mat', 'c01010')), ('', 'wire_162', ('roue', ''))]),
 'hyper': dict(src='hyper', L=4.6, flip=False, roues='Object_(43|44|46|47|48|50|57|58|60|61|62|64|96|97|99|100|101|103)$', regles=[
   ('', 'Bugatti', X), ('Object_(18|19)$', '', X), ('', 'paint', ('laque', 'ffffff')), ('', 'plastic_black', ('noir', '101113')), ('', 'chrome', ('metal', 'd8dade')), ('', 'black_black', ('mat', '0a0a0b')), ('Object_(47|61|101)$', '', ('metal', 'a4a8ad')), ('', '^metal', ('metal', '6a6d72')), ('', 'black_gloss', ('noir', '08090a')), ('', 'emission_white', ('feu', 'fff6e6')),
   ('', 'glass', ('verre', 'ffffff')), ('', 'emission_red', ('feu', 'e01010')), ('', 'brake_disk', ('metal', '77797c')), ('', 'tyre', ('mat', '101010')), ('', 'leather', ('mat', 'b9ad9c')), ('', 'stich', ('mat', '2a50a0'))]),
 'moto': dict(src='moto', L=2.1, flip=False, roues='', auto='tire|brakes|paintRed', deux=True, pilote=((0, 0.2, 0.78), (0.35, -0.42, 0.965), (0.21, 0.29, 0.36), dict(un='e8e8e4', deux='a80c0c', gants='141416', bottes='1a1a1c', casque='b01010', deco='f0f0ec'), False), regles=[
   ('', 'decals', X), ('', 'glass_clear', ('verre', 'ffffff')), ('', 'glass_red', ('rouge', 'c00808')), ('', 'glass_orange', ('feu', 'ff7a10')), ('', 'carpaint', ('laque', 'ffffff')), ('', 'paintRed', ('noir', 'a80c0c')), ('', 'plasticRed', ('mat', 'a01010')), ('', 'plasticOrange', ('noir', 'd8a020')),
   ('', 'plasticBrown', ('mat', '3a2c1a')), ('', 'plastic_rough|leather', ('mat', '141416')), ('', 'tire', ('mat', '0f0f10')), ('', 'paintGold|goldChrome', ('metal', 'c79a3a')), ('', 'metal_blue', ('metal', '8f93c8')), ('', 'metal_black|metal_frey', ('metal', '3a3c40')), ('', 'metal_rough_plus', ('metal', '8d9094')),
   ('', 'brakes', ('metal', 'a9acb0')), ('', 'chrome|metal_rough', ('metal', 'd4d7db'))]),
 'cross': dict(src='cross', L=2.12, flip=False, quart=True, roues='', auto='2828838|15277357', deux=True, petits=(r'color_16448250', 0.13), pilote=((0, 0.2, 0.92), (0.32, -0.385, 1.085), (0.2, 0.06, 0.36), dict(un='1348a8', deux='f0f0ec', gants='141416', bottes='e8e8e4', casque='f2c200', deco='1348a8', pantalon='16181d'), True), regles=[
   ('', '16768282|14077624|24539|4565759|12434877|16711680', X), ('', '15277357', ('laque', 'ffffff')), ('', '16448250', ('noir', 'f0f0ee')), ('', r'color_0$', ('noir', '0c0c0e')), ('', '12561038', ('metal', 'c79a3a')), ('', '12568524|10988977', ('metal', 'b4b7bb')), ('', '2828838', ('mat', '121212')),
   ('', '2829873', ('mat', '161618')), ('', '6383466', ('metal', '55585c'))]),
 'police': dict(src='police', L=5.3, flip=False, roues='', auto='', regles=[('', '^glass', ('verre', 'ffffff')), ('', 'main_frame', ('tex', 'main_frame')), ('', 'wheels', ('tex', 'wheels_and_parts')), ('', 'plate', ('mat', 'd0d0ca')), ('', 'fs_vector', ('tex', 'fs_vector')), ('', 'interior2', ('tex', 'interior2')), ('', 'interior_b', ('tex', 'interior_bottom'))]),
 'tracteur': dict(src='tracteur', L=4.7, flip=False, roues='', auto='', alpha=True, regles=[('', '', ('tex', 'DefaultMaterial'))]),
}
# Voiture américaine : le modèle a le capot, le coffre et les portes ouverts. On les referme (coordonnées du modèle ramené à 4,60 m).
AXES = {'capot': ((0, -0.82, 0.97), 0, 46.5), 'coffre': ((0, 1.50, 1.00), 0, -72.0), 'porte': ((0.92, -0.70, 0), 2, 51.0)}
def tourner(p, n, quoi, cote=1):
    piv, ax, deg = AXES[quoi]; t = math.radians(deg * (cote if ax == 2 else 1)); c, s = math.cos(t), math.sin(t); piv = np.array([piv[0] * cote, piv[1], piv[2]])
    R = np.array([[1, 0, 0], [0, c, -s], [0, s, c]]) if ax == 0 else np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    return (p - piv) @ R.T + piv - np.array([0.035 * cote if ax == 2 else 0, 0, 0]), n @ R.T
def refermer(lots, k, c):
    for l in list(lots):
        p = (l[0] - c) * k; n = l[1]; lab = iles(p); roue = np.zeros(len(p), bool); garde = np.ones(len(p), bool); o = l[5]
        for i in np.unique(lab):
            m = lab == i; q = p[m].reshape(-1, 3); a, b = q.min(0), q.max(0); ce = (a + b) / 2; cote = 1 if ce[0] > 0 else -1; ax = abs(ce[0])
            if any(ax > 0.6 and max(abs(a[1] - y), abs(b[1] - y)) < 0.38 and b[2] < 0.73 for y in ROUES_MUSCLE): roue[m] = 'Brake' not in o or True; continue
            if o.startswith('Symmetrical6B') and b[2] > 1.4: garde[m] = False
            elif ce[1] < -0.95 and math.degrees(math.atan2(ce[2] - 0.97, -0.82 - ce[1])) > 24: p[m], n[m] = tourner(p[m], n[m], 'capot')
            elif a[1] > 1.42 and b[2] > 1.05: p[m], n[m] = tourner(p[m], n[m], 'coffre')
            elif ax > 1.06 or (min(abs(a[0]), abs(b[0])) > 0.7 and re.match('Doors', o)): p[m], n[m] = tourner(p[m], n[m], 'porte', cote)
        l[0] = p / k + c; r = roue & garde
        if r.any(): lots.append([l[0][r], n[r], l[2][r], l[3], True, o, l[6]])
        g = garde & ~roue; l[0], l[1], l[2] = l[0][g], n[g], l[2][g]
ROUES_MUSCLE = (-1.60, 1.33)
def lin(h): c = np.array([int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def lire(o):
    me = o.data; me.calc_loop_triangles(); nT = len(me.loop_triangles); M = np.array(o.matrix_world); N = np.linalg.inv(M[:3, :3]).T
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    li = np.empty(nT * 3, int); me.loop_triangles.foreach_get('loops', li); vi = np.empty(nT * 3, int); me.loop_triangles.foreach_get('vertices', vi); mi = np.empty(nT, int); me.loop_triangles.foreach_get('material_index', mi)
    n = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', n); n = n.reshape(-1, 3)[li] @ N.T; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    u = np.zeros((nT * 3, 2))
    if me.uv_layers: w = np.empty(len(me.loops) * 2); me.uv_layers[0].uv.foreach_get('vector', w); u = w.reshape(-1, 2)[li]; u[:, 1] = 1 - u[:, 1]
    p = v[vi]
    if np.linalg.det(M[:3, :3]) < 0: p, n, u = [q.reshape(nT, 3, -1)[:, ::-1].reshape(nT * 3, -1) for q in (p, n, u)]
    return p.reshape(nT, 3, 3), n.reshape(nT, 3, 3), u.reshape(nT, 3, 2), mi
def iles(p):  # morceaux d'un seul tenant
    _, q = np.unique(np.round(p.reshape(-1, 3), 4), axis=0, return_inverse=True); t = q.reshape(-1, 3); lab = np.arange(q.max() + 1)
    while True:
        m = lab[t].min(axis=1); new = lab.copy()
        for k in range(3): np.minimum.at(new, t[:, k], m)
        new = new[new]
        if (new == lab).all(): return lab[t[:, 0]]
        lab = new
S = int(os.environ.get('RAYONS', 40)); g = np.arange(S) + 0.5; ph = np.arccos(1 - 2 * g / S); th = math.pi * (1 + 5 ** 0.5) * g
DIRS = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1); VD = [Vector(d) for d in DIRS]
def lumiere(bvh, P, N, sol):  # ombre douce, visibilité, et côté réellement vu (faces à l'envers) de chaque sommet
    key, inv = np.unique(np.round(np.concatenate([P, N * 0.4], 1), 3), axis=0, return_inverse=True); idx = np.zeros(len(key), int); idx[inv] = np.arange(len(P))
    ao = np.zeros(len(key)); vis = np.zeros(len(key), bool); env = np.zeros(len(key), bool)
    for k, i in enumerate(idx):
        for sens in (1, -1):
            n = N[i] * sens; d = DIRS @ n; libre = tot = 0.0; q = Vector(P[i] + n * 0.004)
            for j in np.nonzero(d > 0.08)[0]:
                w = d[j]; tot += w
                if bvh.ray_cast(q, VD[j], 2.5)[0] is None:
                    bas = sol and DIRS[j][2] < -0.12
                    libre += w * (0.35 if bas else 1)
                    if not bas: vis[k] = True
            if vis[k]: ao[k] = libre / max(tot, 1e-6); env[k] = sens < 0; break
    return ao[inv], vis[inv], env[inv]
for id in IDS or CONF:
    C = CONF[id]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, C['src'] + '.glb')); bpy.context.view_layer.update()
    lots = []; inconnus = set()
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        p, n, u, mi = lire(o)
        for k, m in enumerate(o.data.materials):
            s = mi == k; mn = m.name if m else ''
            if not s.any(): continue
            for ro, rm, cl in C['regles']:
                if re.search(ro, o.name) and re.search(rm, mn): break
            else: inconnus.add(o.name + '|' + mn); continue
            if cl is X: continue
            roue = bool(C['roues'] and re.search(C['roues'], o.name)) or bool(C.get('roues_mat') and re.search(C['roues_mat'], mn))
            lots.append([p[s], n[s], u[s], cl, roue, o.name, mn])
    if inconnus: print('!! matières sans règle', id, inconnus)
    if C.get('fermer'):
        A = np.concatenate([l[0].reshape(-1, 3) for l in lots]); lo, hi = A.min(0), A.max(0); refermer(lots, 4.6 / (hi[1] - lo[1]), np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]])); lots = [l for l in lots if len(l[0])]
    if C.get('alpha'):  # vitres et tôles dans une seule texture : séparées par sa transparence
        im = max((i for i in bpy.data.images if i.channels == 4 and i.size[0]), key=lambda i: (np.array(i.pixels[:])[3::4] < 0.9).mean()); W, H = im.size; al = np.array(im.pixels[:])[3::4].reshape(H, W)
        for l in list(lots):
            c = l[2].mean(1); t = al[((1 - c[:, 1]) % 1 * H).astype(int) % H, (c[:, 0] % 1 * W).astype(int) % W] < 0.9; lots.append([l[0][t], l[1][t], l[2][t], ('verre', 'ffffff'), l[4], l[5], l[6]]); l[0], l[1], l[2] = l[0][~t], l[1][~t], l[2][~t]
    if C.get('quart'):  # avant vers +x : un quart de tour
        for l in lots: l[0], l[1] = [np.stack([q[..., 1], -q[..., 0], q[..., 2]], -1) for q in l[:2]]
    if C['flip']:
        for l in lots: l[0] = l[0] * [-1, -1, 1]; l[1] = l[1] * [-1, -1, 1]
    A = np.concatenate([l[0].reshape(-1, 3) for l in lots]); lo, hi = A.min(0), A.max(0); k = C['L'] / (hi[1] - lo[1]); c = np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]])
    for l in lots: l[0] = (l[0] - c) * k
    if 'petits' in C:  # inscriptions en relief : petits morceaux d'une matière
        for l in lots:
            if l[6] and re.search(C['petits'][0], l[6]) and len(l[0]):
                lab = iles(l[0]); g = np.ones(len(lab), bool)
                for i in np.unique(lab): q = l[0][lab == i].reshape(-1, 3); g[lab == i] = (q.max(0) - q.min(0)).max() > C['petits'][1]
                l[0], l[1], l[2] = l[0][g], l[1][g], l[2][g]
    if 'auto' in C:  # roues trouvées toutes seules : les pneus touchent le sol, le reste tourne s'il tient dans le pneu et entoure l'axe
        Q = []
        for l in lots:
            if not len(l[0]): continue
            lab = iles(l[0]); u, inv = np.unique(lab, return_inverse=True); mn = np.full((len(u), 3), 9e9); mx = -mn; np.minimum.at(mn, inv, l[0].min(1)); np.maximum.at(mx, inv, l[0].max(1)); Q.append((l, inv, mn, mx))
        pneus = [(a, b) for _, _, mn, mx in Q for a, b in zip(mn, mx) if a[2] < 0.03 and 0.1 * C['L'] < b[2] - a[2] < 0.5 * C['L'] and abs((b - a)[1] / (b - a)[2] - 1) < 0.12]; print('pneus', id, [(np.round((a + b) / 2, 2).tolist(), round(float(b[2] - a[2]) / 2, 3)) for a, b in pneus])
        for l, inv, mn, mx in Q:
            ok = np.zeros(len(mn), bool)
            for a, b in pneus:
                c = (a + b) / 2; R = (b[2] - a[2]) / 2; w = (b[0] - a[0]) * 0.75; ce = (mn + mx) / 2; dedans = (np.maximum(np.abs(mn[:, 1:] - c[1:]), np.abs(mx[:, 1:] - c[1:])).max(1) < R * 1.02) & (np.abs(ce[:, 0] - c[0]) < w) & ((mx - mn)[:, 0] < w * 2)
                ok |= dedans & ((np.linalg.norm(ce[:, 1:] - c[1:], axis=1) < 0.15 * R) | bool(C['auto'] and re.search(C['auto'], l[6] or '')))
            z = ok[inv]
            if z.any(): lots.append([l[0][z], l[1][z], l[2][z], l[3], True, l[5], l[6]]); l[0], l[1], l[2] = l[0][~z], l[1][~z], l[2][~z]
        lots = [l for l in lots if len(l[0])]
    # morceaux à enlever (écussons, lettres en relief) : boîtes [xmin,xmax, ymin,ymax, zmin,zmax]
    boites = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack_sport_boites.json')))
    for l in lots:
        if l[4]: continue
        lab = iles(l[0]); keep = np.ones(len(lab), bool)
        ordre = np.argsort(lab, kind='stable'); bords = np.nonzero(np.diff(lab[ordre], prepend=-1))[0]
        q = l[0][ordre]; mn = np.minimum.reduceat(q.min(1), bords); mx = np.maximum.reduceat(q.max(1), bords); fin = np.append(bords[1:], len(lab))
        for a0, a1, m0, m1 in zip(bords, fin, mn, mx):
            for cible, b in boites.get(id, []):
                if re.search(cible, l[5]) and (m0 >= [b[0], b[2], b[4]]).all() and (m1 <= [b[1], b[3], b[5]]).all(): keep[ordre[a0:a1]] = False
            if os.environ.get('ILES') == '2' and (m1 - m0).max() < 0.25 or os.environ.get('ILES') and (m1 - m0).max() < 0.5 and abs((m0 + m1)[0] / 2) < 0.35 and (abs((m0 + m1)[1] / 2) > 0.38 * C['L']): print('ILE', id, l[5][:24], l[3][0], a1 - a0, ' '.join(f'{x:.3f}:{y:.3f}' for x, y in zip(m0, m1)))
        l[0], l[1], l[2] = l[0][keep], l[1][keep], l[2][keep]
    for fam, b, cl in C.get('zones', []):  # même matière, autre usage selon l'endroit (vitre / verre de phare)
        for l in list(lots):
            if l[3][0] != fam: continue
            m = l[0].mean(1); z = (m >= [b[0], b[2], b[4]]).all(1) & (m <= [b[1], b[3], b[5]]).all(1)
            if z.any(): lots.append([l[0][z], l[1][z], l[2][z], cl, l[4], l[5], l[6]]); l[0], l[1], l[2] = l[0][~z], l[1][~z], l[2][~z]
    corps = [l for l in lots if not l[4] and len(l[0])]; roues = [l for l in lots if l[4]]; sortie = []; bvhs = lambda P: BVHTree.FromPolygons([Vector(x) for x in P.reshape(-1, 3)], np.arange(len(P) * 3).reshape(-1, 3).tolist())
    bvh = bvhs(np.concatenate([l[0] for l in corps if l[3][0] not in ('verre', 'optique', 'rouge')])); av = ap = 0
    def ajoute(groupe, P, N, U, cl, b, sol, pivot=(0, 0, 0)):
        global av, ap
        fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); mal = (fn * N.sum(1)).sum(1) < 0  # sens des faces accordé aux normales
        P, N, U = P.copy(), N.copy(), U.copy()
        for Q in (P, N, U): Q[mal] = Q[mal][:, ::-1]
        ao, vis, env = lumiere(b, P.reshape(-1, 3), N.reshape(-1, 3), sol); env = env.reshape(-1, 3).all(1); vis = vis.reshape(-1, 3).any(1)
        ao = ao.reshape(-1, 3); ao[env] = ao[env][:, ::-1]; ao = ao.reshape(-1); N[env] *= -1
        for Q in (P, N, U): Q[env] = Q[env][:, ::-1]
        if cl[0] == 'verre': vis[:] = True  # les bords d'une vitre sont pris dans la tôle
        av += len(P); ap += vis.sum()
        if not vis.any(): return
        mini = 0.22 if groupe == 'corps' else 0.5
        ao = mini + (1 - mini) * np.minimum(1, ao * 1.15) ** 0.9 if cl[0] not in ('verre', 'optique', 'feu', 'rouge') else np.ones(len(ao))
        col = (lin('ffffff' if cl[0] == 'tex' else cl[1])[None] * ao[:, None]).reshape(-1, 3, 3)
        sortie.append((groupe, cl[0] if cl[0] != 'tex' else 'tex:' + cl[1], P[vis] - pivot, N[vis], U[vis], col[vis]))
    for l in corps: ajoute('corps', *l[:3], l[3], bvh, True)
    if 'pilote' in C:
        P = [l for l in pilote(*C['pilote']) if len(l[0])]; tout = bvhs(np.concatenate([l[0] for l in corps + P if l[3][0] not in ('verre', 'optique', 'rouge')]))
        for l in P: ajoute('pilote', *l[:3], l[3], tout, True)
    infos = {}
    for nom, sx, sy in (('wheel_FL', 1, -1), ('wheel_FR', -1, -1), ('wheel_RL', 1, 1), ('wheel_RR', -1, 1)) if not C.get('deux') else (('wheel_F', 0, -1), ('wheel_R', 0, 1)):
        q = []
        for l in roues:
            m = l[0].mean(1); s = ((m[:, 0] * sx > 0) | (sx == 0)) & (m[:, 1] * sy > 0)
            if s.any(): q.append([l[0][s], l[1][s], l[2][s], l[3]])
        if not q: print('!! roue vide', id, nom); continue
        P = np.concatenate([x[0].reshape(-1, 3) for x in q]); r = (P[:, 2].max() - P[:, 2].min()) / 2; piv = np.array([(P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 1].min() + P[:, 1].max()) / 2, P[:, 2].min() + r])
        def larg(d): t = math.radians(d); x = (P[:, 0] - piv[0]) * math.cos(t) - (P[:, 1] - piv[1]) * math.sin(t); return x.max() - x.min()
        ang = min(np.arange(-40, 40.5, 0.5), key=lambda d: larg(d) + abs(d) * 1e-5); t = math.radians(ang) if abs(ang) > 0.9 and not C.get('deux') and 'auto' not in C else 0; R = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
        for x in q: x[0] = (x[0] - piv) @ R.T; x[1] = x[1] @ R.T
        for x in [x for x in q if x[3][0] == 'roue']:  # pneu et jante dans une seule matière : séparés par la distance au moyeu
            z = np.linalg.norm(x[0].mean(1)[:, 1:], axis=1) > C['pneu'] * r; q.remove(x); q += [[x[0][z], x[1][z], x[2][z], ('mat', '101010')], [x[0][~z], x[1][~z], x[2][~z], ('metal', C['jante'])]]
        b = bvhs(np.concatenate([x[0] for x in q])); infos[nom] = dict(pivot=piv.tolist(), r=r, larg=larg(ang), braquage=float(ang))
        for x in q: ajoute(nom, x[0], x[1], x[2], x[3], b, False)
    J = dict(id=id, src=C['src'], roues=infos, lots=[]); off = 0
    with open(os.path.join(OUT, id + '.bin'), 'wb') as f:
        for gr, cl, P, N, U, col in sortie:
            Z = np.concatenate([P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), col.reshape(-1, 3)], 1).astype('<f4'); f.write(Z.tobytes()); J['lots'].append(dict(g=gr, c=cl, n=len(Z), o=off)); off += len(Z)
    json.dump(J, open(os.path.join(OUT, id + '.json'), 'w'))
    print('###', id, 'taille', [round(float(x), 2) for x in (hi - lo) * k], 'triangles', av, '->', int(ap), {n: (round(w['r'], 3), w['braquage']) for n, w in infos.items()})
