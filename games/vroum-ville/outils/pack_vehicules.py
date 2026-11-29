# Usage : blender -b --python outils/pack_vehicules.py -- <dossier des glb Sketchfab> games/vroum-ville/assets
# Prépare les véhicules Sketchfab pour Vroum Ville :
# longueur sur l'axe avant/arrière, avant vers -Y Blender (= +Z three.js), taille réelle, posé au sol,
# un seul objet par modèle, textures réduites à 512 px en WebP.
import bpy, sys, os, mathutils, math
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
os.makedirs(out, exist_ok=True)
# front : +1 si l'avant est vers +Y après alignement (vu sur les aperçus), longueur cible en m
CONF = {
    'pompier': (+1, 7.0), 'police': (-1, 5.1), 'poubelle': (-1, 6.6), 'tracteur': (+1, 3.9),
    'f1': (+1, 5.3), 'sportive': (-1, 4.55), 'supercar': (-1, 4.8), 'cross': (+1, 2.15),
    'moto': (+1, 2.05), 'camion': (+1, 6.2), 'train': (+1, 13.0), 'wagon': (+1, 14.0),
}
def bbox(objs):
    mn = mathutils.Vector((1e9,)*3); mx = mathutils.Vector((-1e9,)*3)
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    return mn, mx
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
    for img in bpy.data.images:
        if img.size[0] > 512 or img.size[1] > 512:
            k = 512 / max(img.size)
            img.scale(max(1, int(img.size[0] * k)), max(1, int(img.size[1] * k)))
    mn, mx = bbox([obj]); d = mx - mn
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + '.glb'), export_format='GLB', export_image_format='WEBP',
                              export_cameras=False, export_lights=False, export_animations=False, export_yup=True)
    print(f"### {name}: L={d.y:.2f} l={d.x:.2f} h={d.z:.2f} tris={tris} mats={len(obj.data.materials)}")
