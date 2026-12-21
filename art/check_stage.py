"""Run via blender --background --disable-autoexec art/LUMEN-Stage.blend --python-exit-code 1 --python art/check_stage.py"""
from pathlib import Path
from math import isfinite
import bpy,json

scene=bpy.context.scene
led=sorted((o for o in scene.objects if o.name.startswith('LED ') and 'webID' in o),key=lambda o:o['webID'])
lamps=[o for o in scene.objects if o.type=='LIGHT' and o.data.type=='SPOT']
assert sorted(o['webID'] for o in led)==list(range(166))
assert len(lamps)==144
assert all(o.data.uv_layers.get('Local') and o.data.uv_layers.get('Panorama') for o in led)
assert all(o.data.animation_data.action and o.parent.animation_data.action for o in lamps)
assert not any(o.library for o in bpy.data.objects)
assert not any(m.library for m in bpy.data.meshes)
assert scene.render.fps==48 and scene.frame_end==360
sound=next(s for s in scene.sequence_editor.strips if s.type=='SOUND')
assert sound.sound.packed_file.size==1440044 and sound.frame_start==1
tree=led[0].active_material.node_tree
assert all(o.active_material.node_tree==tree for o in led)
atlas=tree.nodes['Tide / 360 frames'].image
assert atlas.packed_file and tuple(atlas.size)==(8160,4848)
assert atlas.colorspace_settings.name=='sRGB' and tree.animation_data.action
offset=tree.nodes['Frame'].inputs[1]
assert tree.nodes['Principled BSDF'].inputs['Emission Color'].is_linked
readings=[]
for n in [1,113,158,166,180,182,186,198,203,216,271,336,360]:
    scene.frame_set(n)
    # Image origin is bottom left and the packed file is ordered from the top.
    x,y=offset.default_value[:2]
    assert abs(x*8160-((n-1)%15*544+2))<.01
    assert abs(y*4848-((23-(n-1)//15)*202+2))<.01
    levels=[max(o.color[:3]) for o in led]
    powers=[o.data.energy for o in lamps]
    assert all(isfinite(v) and v>=0 for v in levels+powers)
    readings.append({'frame':n,'led':sum(v>.01 for v in levels),'heads':sum(v>12.5 for v in powers),
                     'iris':round(sum(levels[:24])/24,3)})
at={v['frame']:v for v in readings}
assert all(v['iris']>.01 for v in readings)
assert 0<at[180]['led']<at[166]['led']<166 and at[180]['heads']==0
assert at[182]['led']==at[186]['led']==at[198]['led']==166
assert at[182]['iris']>2*at[186]['iris'] and at[186]['heads']>0
assert max(r['heads'] for r in readings)<144
result={'fps':scene.render.fps,'frames':scene.frame_end,'audioBytes':sound.sound.packed_file.size,
        'atlasBytes':atlas.packed_file.size,'atlasSize':list(atlas.size),
        'objects':len(scene.objects),'actions':len(bpy.data.actions),'channels':len(led),
        'lights':len(lamps),'readings':readings}
print('Stage verified',result)
(Path(__file__).resolve().parent.parent/'docs'/'stage-check.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
