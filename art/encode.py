"""Encode the exact Three.js frames and offline stereo master with Blender VSE."""
from pathlib import Path
import sys,json,bpy

ROOT=Path(__file__).resolve().parents[1]
short='--short' in sys.argv
base=ROOT/'.qa'/('reel-test' if short else 'ab' if '--compare' in sys.argv else 'reel')
doc=json.loads((base/'timeline.json').read_text(encoding='utf8'))
out=(base if short else ROOT/'docs')/(doc['name']+'.mp4')
count=doc['frames']
frames=[base/('%05d.jpg'%i) for i in range(1,count+1)]
assert all(p.is_file() and p.stat().st_size>10000 for p in frames)
if 'started' in doc:
    assert 'signature' in doc, 'Audio capture did not finish'
    assert all(p.stat().st_mtime_ns//1000000>=doc['started'] for p in frames), 'Stale frame from a previous capture'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
r=s.render
s.view_settings.view_transform='Standard'
r.resolution_x=doc['width']
r.resolution_y=doc['height']
r.resolution_percentage=100
r.fps=doc['fps']
r.fps_base=1
r.filepath=str(out)
r.use_sequencer=True
r.image_settings.media_type='VIDEO'
r.ffmpeg.format='MPEG4'
r.ffmpeg.codec='H264'
r.ffmpeg.constant_rate_factor='HIGH'
r.ffmpeg.ffmpeg_preset='GOOD'
r.ffmpeg.gopsize=doc['fps']
r.ffmpeg.audio_codec='AAC'
r.ffmpeg.audio_bitrate=224
r.ffmpeg.audio_mixrate=doc['rate']
s.frame_start=1
s.frame_end=count
st=s.sequence_editor_create().strips
images=st.new_image(name='WebGPU',filepath=str(frames[0]),channel=1,frame_start=1)
for p in frames[1:]:
    images.elements.append(p.name)
images.frame_final_duration=count
sound=st.new_sound(name='Tide',filepath=str(base/'mix.wav'),channel=2,frame_start=1)
assert abs(sound.frame_final_duration-count)<=1,(sound.frame_final_duration,count)
print('Timeline',images.frame_duration,images.frame_final_duration,sound.frame_final_duration,flush=True)
bpy.ops.render.render(animation=True)
print('Video',str(out),out.stat().st_size)
