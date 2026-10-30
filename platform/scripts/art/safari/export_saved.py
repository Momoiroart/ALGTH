"""Export final editable sources, never regenerate the accepted art to deliver it.

Blender --background --python export_saved.py -- nana|pong|waterhole
"""
import bpy, sys, types
from pathlib import Path

HERE=Path(__file__).resolve().parent
ns={'__file__':str(HERE/'author_first_look.py')}
exec(compile((HERE/'author_first_look.py').read_text(),str(HERE/'author_first_look.py'),'exec'),ns)
name=sys.argv[sys.argv.index('--')+1]
assert name in ('nana','pong','waterhole')
bpy.ops.wm.open_mainfile(filepath=str(ns['OUT']/(name+'-authored.blend')))
scene=next(s for s in bpy.data.scenes if s.name==name.title()+' Authoring')
bpy.context.window.scene=scene
model=types.SimpleNamespace(name=name.title(),scene=scene,
    parts=[o for o in scene.objects if o.type=='MESH'])
rig=next((o for o in scene.objects if o.type=='ARMATURE'),None)
if rig:model.rig=rig
ns['export_model'](model)
if rig:ns['export_model'](model,low=True)
