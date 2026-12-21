"""Rebuild with blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python art/build_stage.py"""
import sys
from pathlib import Path
import bpy
from mathutils import Vector
ART=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(ART))
from geometry import Part, blender
from hardware import moving, twin, array, led
from performer import artist

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'

def material(name,metallic,roughness):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Metallic'].default_value=metallic
    bsdf.inputs['Roughness'].default_value=roughness
    colors=nodes.new('ShaderNodeVertexColor')
    colors.layer_name='Albedo'
    colors.location=(-300,100)
    mat.node_tree.links.new(colors.outputs['Color'],bsdf.inputs['Base Color'])
    return mat

def collection(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

kit=collection('01   .   Tour hardware')
far=collection('02   .   Distance models')
studio=collection('Studio   /   not exported')
paint=material('Graphite   /   anodised metal',.37,.34)
objects=[]
def put(part,pos,group=kit,mat=paint):
    obj=part.make(group,mat,pos)
    objects.append(obj)
    return obj

for near in [True,False]:
    dest=kit if near else far
    z=0 if near else -3
    for item in moving(near):
        put(item,(-.16,.472,z+.61),dest)
    put(array(near),(-1.37,.388,z-.13),dest)
put(twin(),(-.96,.177,.807))
put(led(),(.689,.504,-.15)).rotation_euler.z=3.14159265
talent=collection('03   .   Headliner')
cloth=material('Stage black   /   cotton',.055,.61)
arms=[]
for item,(x,y,z) in artist():
    piece=put(item,(x+2.12,y,z),talent,cloth)
    if x:arms.append(piece)

# Export independent, reusable meshes. The display positions in the .blend are
# intentionally ignored by the website, which places thousands of instances.
for obj in objects:obj.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
scene['metres']=True
scene['forward']='+Z in the web app, -Y in Blender. Lens pivot at (0, 0, 0).'
bpy.ops.export_scene.gltf(filepath=str(ART.parent/'public'/'rig.glb'),export_format='GLB',
    export_materials='NONE',export_vertex_color='ACTIVE',
    export_active_vertex_color_when_no_material=True,export_yup=True,export_normals=True,
    export_texcoords=False,export_cameras=False,export_animations=False, use_selection=True)
bpy.ops.object.select_all(action='DESELECT')
for right in arms:
    left=right.copy()
    left.location.x=4.24-right.location.x
    left.scale.x=-1
    talent.objects.link(left)
far.hide_render=True
far.hide_viewport=True
talent.hide_render=True
floor=Part('Studio floor')
floor.box((0,-.074,0),(200,.13,200),0x272C36)
floor.make(studio,paint)

def aim(o,at):
    o.rotation_euler=(Vector(blender(at))-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,p,col,power,size):
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy=power
    lamp.color=col
    lamp.shape='DISK'
    lamp.size=size
    o=bpy.data.objects.new(name,lamp)
    studio.objects.link(o)
    o.location=blender(p)
    aim(o,(0,.5,0))

area('Key',(-1.8,4.9,1.5),(.84,.92,1),460,3)
area('Sky separation',(-.7,2.3,-2),(.34,.66,1),390,1.7)
area('Amber kicker',(2.6,1.6,.2),(1,.63,.38),215,1.1)
area('Softbox',(-1.1,1.48,3.5),(.56,.64,1),143,1.74)
scene.world=bpy.data.worlds.new('Charcoal')
scene.world.color=(.027,.033,.043)
camera=bpy.data.cameras.new('Product camera')
camera.lens=56
obj=bpy.data.objects.new('Gear plate',camera)
obj.location=blender((2.7,2.32,5.26))
studio.objects.link(obj)
aim(obj,(-.53,.42,.19))
scene.camera=obj
scene.view_settings.view_transform='AgX'
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.render.resolution_x=1440
scene.render.resolution_y=810
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=96
scene.render.filepath='//../docs/rig.jpg'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.overlay.show_extras=False
        area.spaces.active.region_3d.view_distance=4.5
        area.spaces.active.region_3d.view_location=Vector((0,0,.68))
bpy.ops.wm.save_as_mainfile(filepath=str(ART/'LUMEN.blend'),compress=True)
if '--plate' in sys.argv:
    bpy.ops.render.render(write_still=True)
