# Image de contrôle d'un atlas : variable d'environnement APERCU="maisons|écart|x,y,z caméra|x,y,z cible|focale"
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
nom, ecart, cam, vise, foc = os.environ['APERCU'].split('|')
vide()
s = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, nom + '.glb'))
m = bpy.data.materials.new('a'); m.use_nodes = True
nt = m.node_tree; p = nt.nodes['Principled BSDF']
def tex(q, srgb):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(ASSETS, f'{nom}-{q}.webp'))
    n.image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    return n.outputs[0]
nt.links.new(tex('couleur', 1), p.inputs['Base Color'])
sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex('arm', 0), sp.inputs[0]); nt.links.new(sp.outputs[1], p.inputs['Roughness'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('normale', 0), nm.inputs['Color']); nt.links.new(nm.outputs[0], p.inputs['Normal'])
x = 0
for o in sorted((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: o.name):
    o.data.materials.clear(); o.data.materials.append(m)
    o.location.x += x; x += float(ecart)
    print('objet', o.name, o.dimensions)
m.use_backface_culling = True
bg = s.world; bg.use_nodes = True
bg.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.7, 0.9, 1)
l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 3.5; l.rotation_euler = (0.8, 0.2, 0.6); s.collection.objects.link(l)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c
a, b = B([float(v) for v in cam.split(',')]), B([float(v) for v in vise.split(',')])
c.location = a; c.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = float(foc); c.data.clip_end = 3000
s.render.resolution_x, s.render.resolution_y = 1600, 800
s.cycles.samples = 24; s.cycles.use_denoising = True
s.view_settings.view_transform = 'Standard'
s.render.filepath = os.path.join(os.environ['TEMP'], f"apercu-{os.environ.get('SORTIE') or nom}.png")
bpy.ops.render.render(write_still=True)
print('ecrit apercu')
