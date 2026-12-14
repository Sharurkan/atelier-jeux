# Calcule la lumière d'un décor et la range dans le .glb (emplacement « occlusion », 2e jeu d'UV).
# Lancé par scripts/lumiere.mjs. Lu dans les jeux par applyBaked() de @kit/three.js.
import bpy, json, math, os, sys, tempfile, time
import numpy as np

O = json.loads(sys.argv[sys.argv.index('--') + 1])
T0 = time.time()


def dire(t):
    print('>> ' + t, flush=True)


def lin(h):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return [f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]


# ---------- Décor ----------
if O['entree'].lower().endswith('.blend'):
    bpy.ops.wm.open_mainfile(filepath=O['entree'])
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=O['entree'])
S = bpy.context.scene
if bpy.context.object and bpy.context.object.mode != 'OBJECT':
    bpy.ops.object.mode_set(mode='OBJECT')

sauf = tuple(n.strip() for n in O['sauf'].split(',') if n.strip())
objets, mobiles = [], []
for o in list(S.objects):
    if o.type == 'MESH' and len(o.data.polygons) and not o.hide_render:
        (mobiles if sauf and o.name.startswith(sauf) else objets).append(o)
if not objets:
    raise SystemExit('aucun objet a eclairer')
for o in mobiles:
    o.hide_render = True
dire(f'{len(objets)} objets à éclairer, {len(mobiles)} laissés de côté')

# ---------- Lumières : celles du .blend, sinon un soleil et un ciel ----------
if not any(o.type == 'LIGHT' for o in S.objects):
    haut, cap, force = (float(v) for v in O['soleil'].split(','))
    l = bpy.data.lights.new('soleil', 'SUN')
    l.energy, l.angle, l.color = force, math.radians(3), lin('#fff1d8')
    s = bpy.data.objects.new('soleil', l)
    s.rotation_euler = (math.radians(90 - haut), 0, math.radians(cap))
    S.collection.objects.link(s)
    coul, f = (O['ciel'].split(',') + ['1'])[:2]
    w = S.world = bpy.data.worlds.new('ciel')
    w.use_nodes = True
    fond = w.node_tree.nodes.get('Background')
    fond.inputs[0].default_value = (*lin(coul), 1)
    fond.inputs[1].default_value = float(f)

# ---------- 2e jeu d'UV : tous les objets dans une seule image ----------
bpy.ops.object.select_all(action='DESELECT')
for o in objets:
    if o.data.users > 1:
        o.data = o.data.copy()  # deux objets identiques n'ont pas la même lumière
    while len(o.data.uv_layers) < 1:
        o.data.uv_layers.new(name='UVMap')
    anc = o.data.uv_layers.get('Lumiere')
    if anc:
        o.data.uv_layers.remove(anc)
    o['_rendu'] = next((i for i, u in enumerate(o.data.uv_layers) if u.active_render), 0)
    o.data.uv_layers.active = o.data.uv_layers.new(name='Lumiere')
    o.select_set(True)
bpy.context.view_layer.objects.active = objets[0]
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)  # même finesse partout
marge = 4 / O['taille']
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=marge)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(margin=marge)
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- Cible du calcul dans chaque matière ----------
img = bpy.data.images.new('lumiere', O['taille'], O['taille'], alpha=False, float_buffer=True)
img.colorspace_settings.name = 'Non-Color'
neutre = None
matieres = {}
for o in objets:
    if not o.data.materials or all(m is None for m in o.data.materials):
        neutre = neutre or bpy.data.materials.new('neutre')
        o.data.materials.clear()
        o.data.materials.append(neutre)
    for i, m in enumerate(o.data.materials):
        if m is None:
            neutre = neutre or bpy.data.materials.new('neutre')
            m = o.data.materials[i] = neutre
        if any(m.name in (x.name for x in q.data.materials if x) for q in mobiles):
            m = o.data.materials[i] = m.copy()  # matière aussi portée par un objet mobile : on la sépare
        matieres[m.name] = m
noeuds = {}
for m in matieres.values():
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    uv = N.new('ShaderNodeUVMap')
    uv.uv_map = 'Lumiere'
    t = N.new('ShaderNodeTexImage')
    t.image = img
    L.new(uv.outputs[0], t.inputs[0])
    for n in N:
        n.select = False
    t.select = True
    N.active = t
    noeuds[m.name] = t

# ---------- Calcul ----------
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = int(O['qualite'])
S.cycles.use_denoising = False
S.cycles.max_bounces = 6
S.render.bake.margin = 6
S.render.bake.use_clear = True
dire(f"calcul {'des ombres de contact' if O['ao'] else 'de la lumière'}, {O['taille']} px, {O['qualite']} rayons…")
if O['ao']:
    bpy.ops.object.bake(type='AO')
else:
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})

A = np.empty(O['taille'] ** 2 * 4, dtype=np.float32)
img.pixels.foreach_get(A)
A = A.reshape(O['taille'], O['taille'], 4)[:, :, :3]


def adoucir(a):  # enlève le grain sans baver d'une pièce à l'autre : moyenne des voisins de valeur proche
    som, poids = a.copy(), np.ones(a.shape[:2], dtype=np.float32)
    lum = a.mean(axis=2)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if dx == 0 and dy == 0:
                continue
            b = np.roll(a, (dy, dx), axis=(0, 1))
            ecart = np.abs(b.mean(axis=2) - lum) / (lum + 0.02)
            p = np.exp(-(ecart / 0.18) ** 2 - (dx * dx + dy * dy) / 5.0) * (b.sum(axis=2) > 0)
            som += b * p[:, :, None]
            poids += p
    return som / poids[:, :, None]


A = adoucir(A)
utile = A.max(axis=2)
utile = utile[utile > 0]
echelle = 1.0 if O['ao'] else float(max(0.05, np.percentile(utile, 99.7)))
V = np.clip(A / echelle, 0, 1)
if not O['ao']:  # rangée en sRGB : plus de précision dans les ombres
    V = np.where(V <= 0.0031308, V * 12.92, 1.055 * np.power(np.maximum(V, 1e-6), 1 / 2.4) - 0.055)
B = np.ones((O['taille'], O['taille'], 4), dtype=np.float32)
B[:, :, :3] = V
png = bpy.data.images.new('lumiere-8', O['taille'], O['taille'], alpha=False)
png.colorspace_settings.name = 'Non-Color'
png.pixels.foreach_set(B.ravel())
chemin = os.path.join(tempfile.mkdtemp(), 'lumiere.png')
png.filepath_raw, png.file_format = chemin, 'PNG'
png.save()
final = bpy.data.images.load(chemin)
final.name = 'lumiere'
final.colorspace_settings.name = 'Non-Color'

# ---------- Rangement : sortie « occlusion » du format glTF ----------
G = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
if not any(getattr(i, 'name', '') == 'Occlusion' for i in G.interface.items_tree):
    G.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
for nom, m in matieres.items():
    N, L = m.node_tree.nodes, m.node_tree.links
    noeuds[nom].image = final
    for n in [n for n in N if n.type == 'GROUP' and n.node_tree == G]:
        N.remove(n)
    g = N.new('ShaderNodeGroup')
    g.node_tree = G
    L.new(noeuds[nom].outputs['Color'], g.inputs['Occlusion'])
    if not O['ao']:
        m['lumiere'] = round(echelle, 5)
for o in objets:
    o.data.uv_layers.active_index = o['_rendu']
    o.data.uv_layers[o['_rendu']].active_render = True
    del o['_rendu']
for o in mobiles:
    o.hide_render = False
os.makedirs(os.path.dirname(O['sortie']), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=O['sortie'], export_format='GLB', export_extras=True, export_lights=False, export_cameras=False, export_apply=True)
dire(f'lumière calculée en {time.time() - T0:.0f} s')
