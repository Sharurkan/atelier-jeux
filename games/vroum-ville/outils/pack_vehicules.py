# Usage : blender -b --python outils/pack_vehicules.py -- <dossier des glb Sketchfab> games/vroum-ville/assets
# Prépare les véhicules Sketchfab pour Vroum Ville :
# longueur sur l'axe avant/arrière, avant vers -Y Blender (= +Z three.js), taille réelle, posé au sol,
# un objet pour la carrosserie + un objet par roue (wheel_F*/wheel_R*, origine sur l'axe),
# textures réduites à 512 px en WebP.
import bpy, sys, os, mathutils, math
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
os.makedirs(out, exist_ok=True)
# front : +1 si l'avant est vers +Y après alignement (vu sur les aperçus), longueur cible en m
CONF = {
    'pompier': (+1, 7.0), 'police': (-1, 5.1), 'poubelle': (-1, 6.6), 'tracteur': (+1, 3.9),
    'f1': (-1, 5.3), 'sportive': (-1, 4.55), 'supercar': (-1, 4.8), 'cross': (+1, 2.15),
    'moto': (+1, 2.05), 'camion': (+1, 6.2), 'train': (+1, 13.0), 'wagon': (+1, 14.0),
}
WHEELS = {'cross': [(-0.72, 0.375, 0.35), (0.64, 0.34, 0.32)], 'moto': [(-0.725, 0.30, 0.27), (0.70, 0.29, 0.31)]}
def bbox(objs):
    mn = mathutils.Vector((1e9,)*3); mx = mathutils.Vector((-1e9,)*3)
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    return mn, mx
def split_wheels(obj, name):
    """Sépare les roues : pièces rondes posées au sol (pneus) + ce qui tient dans leur boîte (jantes)."""
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    parts = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    mn, mx = bbox(parts); H = (mx - mn).z
    info = []
    for o in parts:
        a, b = bbox([o]); info.append((o, a, b, b - a, (a + b) / 2))
    seeds = []
    for o, a, b, d, c in info:
        if a.z - mn.z < 0.04 * H + 0.02 and 0.12 * H < d.z < 0.85 * H and abs(d.y - d.z) < 0.15 * max(d.y, d.z) and d.x < 0.75 * d.z:
            seeds.append([c.x, c.y, c.z, d.z / 2, a.x, b.x])
    if name in WHEELS:  # motos en mille morceaux : roues mesurées à la main (y avant < 0, z, rayon)
        seeds = [[0, y, z, r, -0.2, 0.2] for y, z, r in WHEELS[name]]
    wheels = []  # [cx, cy, cz, r, xmin, xmax] ; les plus grandes d'abord, les morceaux de la même roue fusionnent
    for sd in sorted(seeds, key=lambda w: -w[3]):
        for w in wheels:
            r = w[3] * 1.06
            if abs(sd[1] - w[1]) + sd[3] <= r and abs(sd[2] - w[2]) + sd[3] <= r + 0.02 and sd[4] < w[5] + 1.5 * w[3] and sd[5] > w[4] - 1.5 * w[3]:
                if sd[3] > 0.8 * w[3]: w[4] = min(w[4], sd[4]); w[5] = max(w[5], sd[5])
                break
        else:
            wheels.append(list(sd))
    groups = [[] for _ in wheels]; body = []
    for o, a, b, d, c in info:
        for i, w in enumerate(wheels):
            r = w[3]; e = 0.06 * r
            if a.y > w[1] - r - e and b.y < w[1] + r + e and a.z > w[2] - r - e and b.z < w[2] + r + e and a.x > w[4] - 0.15 * r and b.x < w[5] + 0.15 * r:
                # centrée sur l'axe, ou tout entière dans le cercle (pas un garde-boue au-dessus du pneu)
                far = max(math.hypot(y - w[1], z - w[2]) for y in (a.y, b.y) for z in (a.z, b.z))
                if name in WHEELS or math.hypot(c.y - w[1], c.z - w[2]) < 0.25 * r or far < 1.06 * r:
                    groups[i].append(o); break
        else:
            body.append(o)
    out = []
    def join(objs, nm):
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active; j.name = nm; return j
    # roues qui ne braquent pas (arrière, train) : gauche + droite du même essieu = un seul objet (moins de draw calls)
    pairs = []
    for w, g in zip(wheels, groups):
        if not g: continue
        if w[1] > 0 or name == 'train':
            for p in pairs:
                q = p[0]
                if abs(q[1] - w[1]) < 0.05 * w[3] and abs(q[2] - w[2]) < 0.05 * w[3] and abs(q[3] - w[3]) < 0.05 * w[3] and p[1] is not g:
                    q[4] = min(q[4], w[4]); q[5] = max(q[5], w[5]); p[1] = p[1] + g; break
            else:
                pairs.append([list(w), g])
        else:
            pairs.append([list(w), g])
    nf = nr = 0
    for w, g in pairs:
        if not g: continue
        if w[1] < 0: nm = f'wheel_F{nf}'; nf += 1
        else: nm = f'wheel_R{nr}'; nr += 1
        j = join(g, nm)
        cx, cz = (w[4] + w[5]) / 2, w[2]
        j.data.transform(mathutils.Matrix.Translation((-cx, -w[1], -cz))); j.location = (cx, w[1], cz)
        out.append(j)
    b = join(body, 'body')
    return b, out

for name, (front, length) in CONF.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src, name + '.glb'))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    mn, mx = bbox(meshes); d = mx - mn
    rz = (math.pi / 2 if d.x > d.y else 0) + (math.pi if front > 0 else 0)
    # applique toutes les transformations dans les maillages, puis fusionne
    for o in bpy.context.scene.objects: o.select_set(o.type == 'MESH')
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    for o in list(bpy.context.scene.objects):
        if o is not obj: bpy.data.objects.remove(o, do_unlink=True)
    obj.rotation_mode = "XYZ"
    obj.rotation_euler = (0, 0, rz)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    mn, mx = bbox([obj]); d = mx - mn
    s = length / d.y
    obj.scale = (s, s, s)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if name == 'wagon':  # wagon de monorail trop étroit : on l'élargit comme la locomotive
        mn, mx = bbox([obj]); obj.scale = (2.45 / (mx - mn).x, 1, 1)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mn, mx = bbox([obj]); c = (mn + mx) / 2
    obj.location = (-c.x, -c.y, -mn.z)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    obj.name = name
    # les wagons gardent leurs petites roues fixes : 16 objets de plus pour presque rien à l'écran
    obj, wheels = split_wheels(obj, name) if name != 'wagon' else (obj, [])
    obj.name = name
    for img in bpy.data.images:
        if img.size[0] > 512 or img.size[1] > 512:
            k = 512 / max(img.size)
            img.scale(max(1, int(img.size[0] * k)), max(1, int(img.size[1] * k)))
    mn, mx = bbox([obj] + wheels); d = mx - mn
    tris = sum(len(p.vertices) - 2 for o in [obj] + wheels for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + '.glb'), export_format='GLB', export_image_format='WEBP',
                              export_cameras=False, export_lights=False, export_animations=False, export_yup=True)
    print(f"### {name}: L={d.y:.2f} l={d.x:.2f} h={d.z:.2f} tris={tris} mats={len(obj.data.materials)} roues={[(w.name, round(w.dimensions.z / 2, 2)) for w in wheels]}")
