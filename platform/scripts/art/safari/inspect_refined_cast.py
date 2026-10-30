"""Inspect saved refinement with delivered actors; preserve authored sources."""
import bpy, importlib.util, json
from pathlib import Path
HERE=Path(__file__).resolve().parent
ART=HERE.parents[2]/'art'
OUT=ART/'waterhole-review-refinement'
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
bpy.ops.wm.open_mainfile(filepath=str(OUT/'waterhole-authored.blend'))
scene=bpy.context.scene
placements={}
for name,folder,socket in [('nana','safari-first-look','actor-nana'),('pong','pong-b-refined','actor-pong')]:
    target=next(o for o in scene.objects if o.name==socket).matrix_world.translation.copy()
    before=set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(ART/folder/(name+'-low-inspect.glb')))
    imported=set(scene.objects)-before
    for obj in imported:
        if obj.parent is None:obj.location+=target
    placements[name]=list(target)
scene.render.resolution_x=800;scene.render.resolution_y=640
scene.cycles.samples=8;scene.cycles.use_denoising=True
for label,az,el in [('hero',305,38),('side',0,12),('opposite',225,35),('top',270,85)]:
    a.inspection_angle(scene,az,el,(0,0,.6),15)
    scene.render.filepath=str(OUT/('cast-'+label+'.png'))
    bpy.ops.render.render(write_still=True)
(OUT/'cast-placements.json').write_text(json.dumps(placements,indent=2))
print('Cast inspection complete',placements)
