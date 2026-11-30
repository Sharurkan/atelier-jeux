# Usage : blender -b --python bebes.py -- <dossier Blends> <sortie.glb> <dossier rendus>
import bpy, bmesh, sys, math, os
from mathutils import Vector, Matrix, Euler
argv = sys.argv[sys.argv.index('--') + 1:]
src, out, rdir = argv
SPECIES = {
  # nom : (fichier, action, frame, échelle tête, tangage corps °, tangage tête °, échelle queue)
  'trex': ('Trex', 'TRex_Idle', 10, 2.2, 40, -60, 0.12),
  'raptor': ('Velociraptor', 'Velociraptor_Idle', 10, 2.2, 40, -60, 0.12),
  'trice': ('Triceratops', 'Triceratops_Idle', 10, 1.9, 50, -45, 0.12),
}
# yeux : (position le long de l'os de la tête, centile du haut de la tête, hauteur 0..1 sur la tête, écart sur les côtés, taille)
EYES = {'trex': (0.3, 1.0, 0.62, 0.82, 0.13), 'raptor': (0.3, 1.0, 0.72, 0.82, 0.13), 'trice': (0.65, 0.9, 0.62, 0.95, 0.26)}
made = []
for key, (fname, act, frame, hs, bodyP, headP, ts) in SPECIES.items():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(src, fname + '.blend'))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
    arm.animation_data_create()
    arm.animation_data.action = bpy.data.actions[act]
    if hasattr(arm.animation_data, 'action_slot') and bpy.data.actions[act].slots:
        arm.animation_data.action_slot = bpy.data.actions[act].slots[0]
    bpy.context.scene.frame_set(frame)
    pb = arm.pose.bones
    # bébé : grosse tête, queue courte
    pb['Head'].scale = (hs, hs, hs)
    pb['Tail1'].scale = (ts, ts, ts)
    # pattes courtes (les bras du T-rex et du raptor gardent leur taille)
    for side in ('L', 'R'):
        pb['BackUpLeg.' + side].scale = (0.65, 0.65, 0.65)
        if key == 'trice': pb['FrontUpLeg.' + side].scale = (0.65, 0.65, 0.65)
    # tête : penchée vers l'avant (le corps est redressé de bodyP)
    pb['Head'].rotation_mode = 'XYZ'
    pb['Head'].rotation_euler.x += math.radians(headP)
    # forcer les poses (les courbes d'animation écraseraient sinon)
    arm.animation_data.action = None
    bpy.context.view_layer.update()
    # sens du corps : de la queue vers la tête (monde)
    head = arm.matrix_world @ pb['Head'].head
    tail = arm.matrix_world @ pb['Tail1'].head
    fwd = (head - tail); fwd.z = 0; fwd.normalize()
    # mesh évalué (pose appliquée) en coordonnées monde
    dg = bpy.context.evaluated_depsgraph_get()
    ev = mesh.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
    me.transform(mesh.matrix_world)
    # gros yeux de dessin animé : placés sur la tête au repos (côtés, à eyeAt de la longueur de l'os), puis
    # déplacés avec la tête posée (grossie). Les modèles d'origine n'ont pas d'yeux dessinés.
    bone = arm.data.bones['Head']
    hb = arm.matrix_world @ bone.head_local
    hl = (arm.matrix_world @ bone.tail_local - hb).length
    fwdv = (arm.matrix_world @ bone.tail_local - hb).normalized()
    ec = hb + fwdv * hl * EYES[key][0]
    rest = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
    slab = [v for v in rest if abs((v - ec).dot(fwdv)) < hl * 0.12]
    zs = sorted(v.z for v in slab)
    _, ePct, eH, eX, eS = EYES[key]
    zt, zb = zs[min(len(zs) - 1, int(len(zs) * ePct))], zs[0]  # (ePct < 1 : sans le haut des cornes)
    ez = zb + eH * (zt - zb)
    xw = max([abs(v.x) for v in slab if abs(v.z - ez) < hl * 0.3] or [abs(v.x) * 0.8 for v in slab])
    D = arm.matrix_world @ pb['Head'].matrix @ bone.matrix_local.inverted() @ arm.matrix_world.inverted()
    me.materials.append(bpy.data.materials.new('EyeWhite'))
    me.materials.append(bpy.data.materials.new('Pupil'))
    iw, ip = len(me.materials) - 2, len(me.materials) - 1
    bm = bmesh.new(); bm.from_mesh(me)
    er = hl * eS
    for sx in (-1, 1):
        cw = Vector((sx * xw * eX, ec.y, ez))
        cp = cw + Vector((sx * er * 0.55, 0, 0)) + fwdv * er * 0.35
        for c, rad, mi in ((cw, er, iw), (cp, er * 0.6, ip), (cp + Vector((sx * er * 0.35, 0, er * 0.3)) + fwdv * er * 0.2, er * 0.2, iw)):
            res = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=rad, matrix=D @ Matrix.Translation(c))
            for f in {f for v in res['verts'] for f in v.link_faces}: f.material_index = mi
    bm.to_mesh(me); bm.free()
    # tourner pour que la tête regarde -Y (devient +Z en glTF)
    ang = math.atan2(fwd.x, -fwd.y)
    me.transform(Matrix.Rotation(ang, 4, 'Z'))
    # redresser : nez vers le haut (rotation autour de X, pivot au bassin)
    hips = Matrix.Rotation(ang, 4, 'Z') @ (arm.matrix_world @ pb['Hips'].head)
    me.transform(Matrix.Translation(hips) @ Matrix.Rotation(math.radians(-bodyP), 4, 'X') @ Matrix.Translation(-hips))
    obj = bpy.data.objects.new('bebe-' + key, me)
    made.append((key, obj, me))
    # garder ce mesh dans un fichier temporaire
    bpy.data.libraries.write(os.path.join(rdir, key + '.blend'), {me, obj}, fake_user=True)

# assemblage dans une scène vide
bpy.ops.wm.read_factory_settings(use_empty=True)
for key, _, _ in made:
    with bpy.data.libraries.load(os.path.join(rdir, key + '.blend')) as (df, dt):
        dt.objects = ['bebe-' + key]
    for o in dt.objects:
        bpy.context.scene.collection.objects.link(o)
x = 0
for o in bpy.context.scene.objects:
    o.location.x = 0
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_skins=False, export_materials='EXPORT', export_normals=False, export_texcoords=False, export_yup=True)
# rendus de contrôle (vue de face 3/4)
scn = bpy.context.scene
scn.render.engine = 'BLENDER_WORKBENCH'
scn.display.shading.color_type = 'MATERIAL'
scn.render.resolution_x, scn.render.resolution_y = 500, 500
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scn.collection.objects.link(cam); scn.camera = cam
objs = list(scn.objects)
for o in objs:
    if o.type != 'MESH': continue
    for p in objs:
        if p.type == 'MESH': p.hide_render = p is not o
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    c = sum(bb, Vector()) / 8; size = max((max(v[i] for v in bb) - min(v[i] for v in bb)) for i in range(3))
    for nm, d in (('face', Vector((0.35, -1, 0.3))), ('cote', Vector((1, 0, 0.1)))):
        cam.location = c + d.normalized() * size * 2.2
        cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scn.render.filepath = os.path.join(rdir, f'{o.name}-{nm}.png')
        bpy.ops.render.render(write_still=True)
print('FINI', [ (o.name, tuple(round(d,2) for d in o.dimensions)) for o in objs if o.type=='MESH'])
