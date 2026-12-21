"""Build the editable stage and its first drop from the actual Three.js plot.
Run node art/plot.mjs and node art/led-atlas.mjs first. Does not modify web assets.
"""
from pathlib import Path
from math import pi, sin, cos, radians
import sys, json
import bpy
import numpy as np
from mathutils import Matrix, Vector, Quaternion

ROOT=Path(__file__).resolve().parents[1]
src=json.loads((ROOT/'.qa'/'plot.json').read_text(encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
scene=bpy.context.scene
scene.frame_start=1
scene.frame_end=src['count']
scene.render.fps=src['fps']
scene.unit_settings.system='METRIC'
scene['track']='Tide / 128 BPM'
scene['start_seconds']=src['start']
scene['source']='Three.js, src/stage. LED numbers start at 001. webID starts at 0.'
scene['scope']='Mechanical reference + packed screen rehearsal. Live TSL, audience and weather run on the web.'
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
Ci=C.inverted()
root=scene.collection
def new_collection(name,parent=root):
    collection=bpy.data.collections.new(name)
    parent.children.link(collection)
    return collection
def make(name,data,collection):
    obj=bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    return obj
def transform(row):
    return C@Matrix([row[i:i+4] for i in range(0,16,4)]).transposed()@Ci
def web_points(xyz):
    return np.array(xyz,dtype=np.float32).reshape((-1,3))@np.array(C.to_3x3()).T

with bpy.data.libraries.load(str(ROOT/'art'/'LUMEN.blend'),link=False) as (source,destination):
    destination.meshes=[name for name in source.meshes if name in
        {'Yoke','Optic','Array','Twin','RearTile','Jacket','Headphones','Stance','Hand','Sleeve','Forearm'}]
kit={mesh.name:mesh for mesh in destination.meshes}
assert len(kit)==11,list(kit)
def material(name,kind):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    bsdf=tree.nodes.get('Principled BSDF')
    bsdf.inputs['Metallic'].default_value=.48 if kind=='metal' else .24
    bsdf.inputs['Roughness'].default_value=.36
    if kind=='metal':
        source=tree.nodes.new('ShaderNodeVertexColor')
        source.layer_name='Albedo'
        tree.links.new(source.outputs['Color'],bsdf.inputs['Base Color'])
    else:
        source=tree.nodes.new('ShaderNodeObjectInfo')
        bsdf.inputs['Base Color'].default_value=(.009,.013,.018,1)
        bsdf.inputs['Emission Strength'].default_value=2.7 if kind=='screen' else 4.5
        tree.links.new(source.outputs['Color'],bsdf.inputs['Emission Color'])
    source.location=(-330,100)
    return m
body=material('Black aluminium / face tint','metal')
board=material('LED / Tide • 48 fps','screen')
border=material('Light tape / monitor','tape')
def geom(name,xyz,faces,collection,mat,colors=None,centre=True):
    data=bpy.data.meshes.new(name)
    origin=np.mean(xyz,axis=0) if centre else np.zeros(3)
    data.from_pydata((xyz-origin).tolist(),[],faces.tolist())
    data.update()
    if colors is not None:
        attr=data.color_attributes.new(name='Albedo',type='BYTE_COLOR',domain='POINT')
        values=np.ones((len(xyz),4),dtype=np.float32)
        values[:,:3]=colors
        attr.data.foreach_set('color',values.ravel())
        data.color_attributes.active_color_index=0
        data.color_attributes.render_color_index=0
    data.materials.append(mat)
    obj=make(name,data,collection)
    obj.location=origin
    return obj

# One animation action per part. Bulk construction avoids millions of UI updates.
def keys(item,channels):
    action=bpy.data.actions.new(item.name)
    slot=action.slots.new(id_type=item.id_type,name=item.name)
    layer=action.layers.new('Tide')
    strip=layer.strips.new(type='KEYFRAME')
    bag=strip.channelbags.new(slot)
    anim=item.animation_data_create()
    anim.action=action
    anim.action_slot=slot
    for path,frames,values,curve in channels:
        values=np.array(values,dtype=np.float32).reshape((len(frames),-1))
        for i,column in enumerate(values.T):
            line=bag.fcurves.new(data_path=path,index=i)
            line.keyframe_points.add(len(frames))
            pairs=np.column_stack((frames,column)).astype(np.float32)
            line.keyframe_points.foreach_set('co',pairs.ravel())
            for k in line.keyframe_points:k.interpolation=curve
            line.update()
times=np.arange(1,scene.frame_end+1)
positions=[p['time'] for p in src['poses']]
def animate_color(obj,rgb):
    # Elide exactly repeated values, retaining the first frame of each edge.
    values=np.array(rgb,dtype=np.float32)
    keep=np.r_[True,np.any(values[1:]!=values[:-1],axis=1)]
    keys(obj,[('color',times[keep],values[keep],'CONSTANT')])

def triangles(points):
    return np.arange(len(points),dtype=np.int32).reshape((-1,3))

def mount_film(mat):
    # Emission is rendered by the original Three shader at every score tick.
    # The film and timing live in this .blend. No video decoder, linked path,
    # scripted driver or Python playback handler is required.
    directory=ROOT/'.qa'/'led'
    a=json.loads((directory/'grid.json').read_text(encoding='utf-8'))
    tile_x,tile_y=a['width'],a['height']
    nx,ny,pad=a['cols'],a['rows'],a['pad']
    width,height=nx*tile_x,ny*tile_y
    assert len(times)==nx*ny and src['fps']==a['fps'] and src['start']==a['start']
    image=bpy.data.images.load(str(directory/'panel.jpg'))
    image.name='Tide • mapped LEDs'
    image.colorspace_settings.name='sRGB'
    assert tuple(image.size)==(width,height)
    image.pack()
    assert image.packed_file
    tree=mat.node_tree
    nodes=tree.nodes
    def node(kind,label,x,y):
        v=nodes.new('ShaderNode'+kind)
        v.name=label
        v.label=label
        v.location=(x,y)
        return v
    uv=node('UVMap','Panorama',-1350,340)
    uv.uv_map='Panorama'
    scale=node('VectorMath','Inset',-1140,340)
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=((tile_x-2*pad)/width,(tile_y-2*pad)/height,0)
    offset=node('VectorMath','Frame',-905,340)
    offset.operation='ADD'
    position=np.array([((i%nx*tile_x+pad)/width,((ny-1-i//nx)*tile_y+pad)/height,0) for i in range(len(times))])
    offset.inputs[1].default_value=position[0]
    keys(tree,[(offset.inputs[1].path_from_id('default_value'),times,position,'CONSTANT')])
    art=node('TexImage','Tide / 360 frames',-675,340)
    art.image=image
    art.interpolation='Linear'
    art.extension='CLIP'
    obj=nodes.get('Object Info')
    obj.location=(-650,-30)
    source=node('MixRGB','Bus • 0     Film • 1',-320,190)
    source.inputs[0].default_value=1
    coat=nodes.get('Principled BSDF')
    coat.inputs['Emission Strength'].default_value=a['gain']
    for tail,lead in [(uv.outputs[0],scale.inputs[0]),(scale.outputs[0],offset.inputs[0]),
        (offset.outputs[0],art.inputs[0]),(art.outputs[0],source.inputs[2]),(obj.outputs['Color'],source.inputs[1]),
        (source.outputs[0],coat.inputs['Emission Color'])]:
        tree.links.new(tail,lead)
    print('Packed screen film',image.packed_file.size,width,height,flush=True)
mount_film(board)

skeleton=new_collection('01   /   Superstructure')
video=new_collection('02   /   Video  •  166 circuits')
edge=new_collection('03   /   LED contour')
lights=new_collection('04   /   Pan + tilt')
pa=new_collection('05   /   Touring PA')
booth=new_collection('06   /   DJ')
utility=new_collection('07   /   Reference cameras and light')
tiles=new_collection('Rear tiles',skeleton)
beams=new_collection('Beam   •   048',lights)
spots=new_collection('Spot   •   096',lights)
strobes=new_collection('Blinders   •   040',lights)
wash=new_collection('Wash and laser origins',lights)
strips=new_collection('Work lights',skeleton)
unit=np.array([(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)],dtype=float)*.5
cube=np.array([[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
def boxes(name,group,part,ids,mat):
    matrices=np.array(part['pose']).reshape((-1,4,4)).transpose(0,2,1)[ids]
    points=np.matmul(unit,matrices[:,:3,:3].transpose(0,2,1))+matrices[:,None,:3,3]
    faces=(cube+8*np.arange(len(ids))[:,None,None]).reshape((-1,4))
    colors=None
    if mat==body:colors=np.repeat(np.array(part['color']).reshape((-1,3))[ids],8,axis=0)
    return geom(name,web_points(points),faces,group,mat,colors)
frame=src['frame']
xyz=np.array(frame['pose'])[:,12:15]
banks=np.where(xyz[:,0]<-16,'West',np.where(xyz[:,0]>16,'East','Centre'))
for area in ['West','Centre','East']:
    for z,mask in [('Deck',xyz[:,1]<6),('Rigging',xyz[:,1]>=6)]:
        ids=np.flatnonzero((banks==area)&mask)
        if len(ids):boxes(z+'   /   '+area,skeleton,frame,ids,body)
wall=src['backing']
pts=web_points(wall['position'])
tint=np.array(wall['mapping']).reshape((-1,3))[:,0:1]*np.array([[.07,.084,.105]])
geom('Folded fascia',pts,triangles(pts),skeleton,body,tint)
d=boxes('Utility indicators',strips,src['tiny'],np.arange(len(src['tiny']['pose'])),border)
d.color=(.12,.38,.56,1)
print('Frame',len(frame['pose']),flush=True)

panels=src['mapping']
xyz=np.array(panels['position']).reshape((-1,3))
addresses=np.array(panels['mapping']).reshape((-1,3))[:,2].astype(int)
uv=np.array(panels['panelUv']).reshape((-1,2))
feeds=np.array([f['led'] for f in src['animation']]).reshape((len(times),-1,3))
levels=np.array([f['levels'] for f in src['animation']])
segments=np.array(src['tape']['channel'])
groups={}
assert sorted(set(addresses))==list(range(166))
for p in src['panels']:
    n=p['id']
    name=('Left wing' if p['side']<0 else 'Right wing') if p['wing'] else (
        ('Front petals' if p['inner'] else 'Rear petals') if p['petal'] else ('Rim' if n>=24 else 'Oculus'))
    if name not in groups:groups[name]=new_collection(name,video)
    ids=np.flatnonzero(addresses==n)
    pos=xyz[ids]
    obj=geom('LED %03d   /   %s'%(n+1,name),web_points(pos),triangles(pos),groups[name],board)
    obj['webID']=n
    obj['slot']=p['slot']
    obj['lane']=p['lane']
    obj['row']=p['row']
    for key,coords in [('Local',uv[ids]),('Panorama',(pos[:,:2]+[60,0])/[120,44])]:
        layer=obj.data.uv_layers.new(name=key)
        layer.uv.foreach_set('vector',coords.astype(np.float32).ravel())
    obj.data.uv_layers['Panorama'].active_render=True
    animate_color(obj,feeds[:,n,:])
    ids=np.flatnonzero(segments==n)
    if len(ids):
        tape=boxes('Edge %03d'%(n+1),edge,src['tape'],ids,border)
        tape['webID']=n
        animate_color(tape,levels[:,n,None]*np.array([[.48,.79,1]]))
print('Animated LEDs',len(video.all_objects),flush=True)

for name,group in [('Array',pa),('RearTile',tiles),('Twin',strobes)]:
    for ix,v in enumerate(src['fixed'][name]['pose']):
        obj=make('%s %03d'%(name,ix+1),kit[name],group)
        obj.matrix_world=transform(v)
for key in ['wash','lasers']:
    for ix,p in enumerate(web_points(src['fixtures'][key])):
        empty=make('%s %03d'%(key,ix+1),None,wash)
        empty.location=p
        empty.empty_display_type='CIRCLE'
        empty.empty_display_size=.24
        empty.rotation_euler.x=pi*.5
# Relative Blender rotations are the glTF rotations conjugated by C.
def consistent(seq):
    for a,b in zip(seq,seq[1:]):
        if a.dot(b)<0:b.negate()
    return [tuple(q) for q in seq]
head_level=np.array([f['heads'] for f in src['animation']])
lens=bpy.data.meshes.new('Exit pupil')
lens.from_pydata([(.115*cos(i*pi/12),-.278,.115*sin(i*pi/12)) for i in range(24)],[],[list(range(24))])
lens.materials.append(border)
for name in ['Optic','Yoke']:
    orientations=np.array([p[name] for p in src['poses']]).reshape((-1,144,4))
    for ix,v in enumerate(src['fixed'][name]['pose']):
        group=beams if ix<48 else spots
        label=('Beam %03d'%(ix+1)) if ix<48 else ('Spot %03d'%(ix-47))
        obj=make(label+' / '+name,kit[name],group)
        obj['webID']=ix if ix<48 else ix-48
        obj.rotation_mode='QUATERNION'
        obj.matrix_world=transform(v)
        q=consistent([Quaternion((w,x,-z,y)) for x,y,z,w in orientations[:,ix]])
        keys(obj,[('rotation_quaternion',positions,q,'LINEAR')])
        if name=='Optic':
            bulb=make(label+' / Lens',lens,group)
            bulb.parent=obj
            animate_color(bulb,head_level[:,ix,None]*np.array([[.33,.72,1]]))
            source=bpy.data.lights.new(label,'SPOT')
            source.spot_size=radians(5.4 if ix<48 else 9.5)
            source.spot_blend=.52
            source.shadow_soft_size=.08
            source.color=(.48,.73,1)
            lamp=make(label+' / Light',source,group)
            lamp.parent=obj
            lamp.location=(0,-.29,0)
            lamp.rotation_euler.x=-pi*.5
            keys(source,[('energy',times,head_level[:,ix]*1250,'CONSTANT')])
print('Heads',len(beams.objects)+len(spots.objects),flush=True)
for i,(name,_) in enumerate(src['artist'][0]):
    obj=make('DJ / '+name,kit[name],booth)
    poses=[transform(row[i][1]).decompose() for row in src['artist']]
    obj.rotation_mode='QUATERNION'
    obj.scale=poses[0][2]
    keys(obj,[('location',positions,[tuple(p[0]) for p in poses],'LINEAR'),
              ('rotation_quaternion',positions,consistent([p[1] for p in poses]),'LINEAR')])
# The layered platters and pads follow their physical console positions.
for ix,a in enumerate(src['console']['pose']):
    m=transform(a)
    centre=m.translation
    x,y,z=m.to_scale()
    verts=[(centre.x+x*cos(i*pi/16),centre.y+y*sin(i*pi/16),centre.z+k*z) for k in [-.5,.5] for i in range(32)]
    polygons=[list(range(31,-1,-1)),list(range(32,64))]+[[i,(i+1)%32,32+(i+1)%32,32+i] for i in range(32)]
    disc=bpy.data.meshes.new('Jog wheel')
    disc.from_pydata(verts,[],polygons)
    disc.materials.append(body)
    attr=disc.color_attributes.new(name='Albedo',type='BYTE_COLOR',domain='POINT')
    for c in attr.data:c.color=tuple(src['console']['color'][ix*3:ix*3+3])+(1,)
    make('Jog wheel',disc,booth)

# The studio is intentionally outside the exported web plot.
def look_at(obj,where):
    obj.rotation_euler=(Vector(where)-obj.location).to_track_quat('-Z','Y').to_euler()
def camera(name,xyz,target,lens,ortho=0):
    data=bpy.data.cameras.new(name)
    obj=make(name,data,utility)
    data.lens=lens
    data.clip_end=900
    if ortho:data.type='ORTHO';data.ortho_scale=ortho
    obj.location=xyz
    look_at(obj,target)
    return obj
camera('Front elevation',(0,-162,19),(0,9,19),52,129)
camera('Back elevation',(0,132,20),(0,9,20),52,129)
camera('Fly tower',(0,-22,118),(0,7,5),54,136)
camera('Detail / DJ',(2.35,-2.15,5.85),(.4,1.74,4.33),50)
scene.camera=camera('Three quarter',(63,-153,51),(1,10,19),49)
def soft(name,xyz,tint,power,size):
    source=bpy.data.lights.new(name,type='AREA')
    source.energy=power
    source.shape='DISK'
    source.size=size
    source.color=tint
    o=make(name,source,utility)
    o.location=xyz
    look_at(o,(0,12,14))
soft('Top light',(-31,2,68),(.76,.88,1),70000,31)
soft('Fill',(52,-28,47),(.48,.67,1),115000,52)
soft('Bounce',(-50,-38,27),(1,.68,.42),86000,25)
soft('Separation',(-15,45,48),(.47,.84,1),125000,47)
scene.world=bpy.data.worlds.new('Night')
scene.world.color=(.025,.037,.063)
# A curved cyclorama gives the study a seamless, shadow-receiving studio.
rows=[(-180,-.06),(44,-.06)]
rows += [(44+28*sin(i*pi/40),27.94-28*cos(i*pi/40)) for i in range(1,21)]
rows.append((72,144))
surface=bpy.data.meshes.new('Studio sweep')
surface.from_pydata([(x,y,z) for y,z in rows for x in [-225,225]],[],
    [[2*i,2*i+1,2*i+3,2*i+2] for i in range(len(rows)-1)])
for polygon in surface.polygons:polygon.use_smooth=True
ground=make('Studio floor',surface,utility)
floor=bpy.data.materials.new('Anthracite')
floor.use_nodes=True
coat=floor.node_tree.nodes.get('Principled BSDF')
coat.inputs['Base Color'].default_value=(.013,.019,.03,1)
coat.inputs['Roughness'].default_value=.37
ground.data.materials.append(floor)
for obj in scene.objects:
    if obj.type=='MESH' and not obj.animation_data:
        obj.color=(.058,.082,.113,1) if obj!=ground else (.009,.013,.023,1)
sound=scene.sequence_editor_create().strips.new_sound('Tide / rehearsal',
    filepath=str(ROOT/'.qa'/'Tide-Rehearsal.wav'),channel=1,frame_start=1)
sound.sound.pack()
sound.volume=.62
assert sound.sound.packed_file and sound.frame_final_duration==scene.frame_end
scene.sync_mode='AUDIO_SYNC'
scene.render.use_sequencer=False
scene.render.engine='CYCLES'
scene.cycles.samples=18
scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.render.resolution_x=1600
scene.render.resolution_y=784
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=95
scene.render.filepath='//../docs/assembly.jpg'
for frame,label in [(1,'Build'),(91,'Roll'),(159,'Gather'),(177,'Iris'),(181,'Drop'),(186,'Glint'),(198,'Canvas'),(271,'Reply')]:
    scene.timeline_markers.new(label,frame=frame)
bpy.ops.object.select_all(action='DESELECT')
scene.frame_set(198)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        a=area.spaces.active
        a.shading.color_type='OBJECT'
        a.overlay.show_extras=False
        a.overlay.show_overlays=False
        a.region_3d.view_location=Vector((0,10,16))
        a.region_3d.view_distance=109
        a.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        a.clip_end=900
    if area.type=='PROPERTIES':
        area.spaces.active.context='OBJECT'
# Verify visibility through the actual Blender animation data before saving.
for n in [166,177,182,186,198]:
    scene.frame_set(n)
    assert all(sum(obj.color[:3])>.01 for obj in groups['Oculus'].objects)
    if n>=182:assert all(sum(obj.color[:3])>.01 for obj in video.all_objects)
scene.frame_set(198)
assert len(video.all_objects)==166
assert len([o for o in scene.objects if o.type=='LIGHT' and o.data.type=='SPOT'])==144
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/'LUMEN-Stage.blend'),compress=True)
print('Stage ready',len(scene.objects),'objects',len(bpy.data.actions),'actions',flush=True)
if '--plate' in sys.argv:
    bpy.ops.render.render(write_still=True)
