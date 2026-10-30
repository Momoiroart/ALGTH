"""Blender offline art inspection; never an application acceptance deck.

Run after unpack.mjs. Uses the locally installed new blender-asset-qa skill.
Blender --background --python inspect_saved.py -- nana|pong|waterhole
"""
import bpy,sys,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
ns={'__file__':str(HERE/'author_first_look.py')}
exec(compile((HERE/'author_first_look.py').read_text(),str(HERE/'author_first_look.py'),'exec'),ns)
name=sys.argv[sys.argv.index('--')+1]
assert name in ('nana','pong','waterhole')
folder=ns['OUT']/'inspection';folder.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(ns['OUT']/(name+'-authored.blend')))
scene=bpy.data.scenes[name.title()+' Authoring'];bpy.context.window.scene=scene
meshes=[o for o in scene.objects if o.type=='MESH']
sys.path.insert(0,str(Path.home()/'.claude/skills/blender-asset-qa/scripts'))
import qa_check,review_shots
qa=qa_check.run(objects=[o.name for o in meshes],profile='game')
(ns['OUT']/(name+'-qa.json')).write_text(json.dumps(qa,indent=2))
assert qa['pass'],qa['errors']
for mode in ['random','wire','solid']:
    review_shots.run(objects=[o.name for o in meshes],out=str(folder/(name+'-'+mode+'.png')),
                     views=['front','right','back','top'],mode=mode,res=384)
target,distance,scale={'nana':((0,0,1.45),6,3.5),'pong':((0,0,.83),4,2.1),'waterhole':((0,0,.8),14,13)}[name]
packed=ns['new_scene'](name+' Packed Inspection');packed.render.engine='BLENDER_EEVEE'
bpy.ops.import_scene.gltf(filepath=str(ns['OUT']/(name+'-inspect.glb')))
ns['setup_inspection'](packed,target,distance,scale)
ns['inspection_angle'](packed,285,42 if name=='waterhole' else 22,target,distance)
packed.render.filepath=str(folder/(name+'-packed.png'));bpy.ops.render.render(write_still=True)
print(name,'QA and packed render saved')
