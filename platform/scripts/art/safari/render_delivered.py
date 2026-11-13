"""Re-import Meshopt-decoded deliveries for offline visual inspection.

Optional after --: --waterhole <milestone> (default waterhole-final), --pong <milestone>
(default pong-b-refined), --clips <names...> (default every clip in the Pong manifest).
"""
import bpy,importlib.util,json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2]/'art'
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def option(name,default):return argv[argv.index(name)+1] if name in argv else default
OUT=ROOT/option('--waterhole','waterhole-final');PONG=option('--pong','pong-b-refined')
CLIPS=json.loads((ROOT/PONG/'pong-manifest.json').read_text())['clips']
if '--clips' in argv:CLIPS=[c for c in argv[argv.index('--clips')+1:] if not c.startswith('--')]
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
for tier in ([] if '--motion-only' in sys.argv else ['','-low']):
    scene=bpy.data.scenes.new('Delivered Waterhole'+tier);bpy.context.window.scene=scene
    scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True
    world=bpy.data.worlds.new('Inspection neutral');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.39,.40,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5;scene.world=world
    bpy.ops.import_scene.gltf(filepath=str(OUT/('waterhole'+tier+'-inspect.glb')))
    a.setup_inspection(scene,(0,0,.5),15,12);a.inspection_angle(scene,305,38,(0,0,.5),15)
    scene.render.resolution_x=1000;scene.render.resolution_y=800
    scene.render.filepath=str(OUT/('delivered'+tier+'.png'));bpy.ops.render.render(write_still=True)
    for actor,folder,filename,socket in [('Nana','safari-first-look','nana-low-inspect.glb','actor-nana'),('Pong',PONG,'pong-low-inspect.glb','actor-pong')]:
        target=next(o for o in scene.objects if o.name.split('.')[0]==socket).matrix_world.translation.copy()
        before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/folder/filename))
        imported=set(scene.objects)-before
        for obj in imported:
            if obj.parent is None:obj.location+=target
    scene.render.filepath=str(OUT/('cast'+tier+'.png'));bpy.ops.render.render(write_still=True)
    if tier=='-low':bpy.data.libraries.write(str(OUT/'cast-inspection.blend'),{scene},fake_user=True,compress=True)

# Regularly sampled motion frames from the actual decoded Pong delivery.
if '--environment-only' in sys.argv:raise SystemExit(0)
scene=bpy.data.scenes.new('Pong delivered motion');(bpy.context.window or bpy.context.window_manager.windows[0]).scene=scene
scene.render.engine='CYCLES';scene.cycles.samples=4;scene.cycles.use_denoising=True
world=bpy.data.worlds.new('Pong motion neutral');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.25,.3,.32,1);scene.world=world
before=set(bpy.data.actions)
bpy.ops.import_scene.gltf(filepath=str(ROOT/PONG/'pong-low-inspect.glb'))
actions=list(set(bpy.data.actions)-before);rig=next(o for o in scene.objects if o.type=='ARMATURE')
for track in rig.animation_data.nla_tracks:track.mute=True
a.setup_inspection(scene,(0,0,.8),5,2.1);a.inspection_angle(scene,305,12,(0,0,.8),5)
scene.render.resolution_x=320;scene.render.resolution_y=400
scene.render.fps=24
folder=ROOT/PONG/'motion';folder.mkdir(exist_ok=True)
timing={}
for clip in CLIPS:
    action=next(act for act in actions if act.name.startswith(clip))
    rig.animation_data.action=action
    if len(action.slots):rig.animation_data.action_slot=action.slots[0]
    # glTF import uses Blender's 24fps. Sample at 12fps without changing duration;
    # the one-second hop and walk and the 1.5 s cheer keep every frame so the contact beats stay visible.
    end=int(action.frame_range[1]);step=1 if clip in ('hop','walk','cheer') else 2
    timing[clip]={'fps':24,'step':step,'frames':list(range(1,end+1,step))}
    for frame in range(1,end+1,step):
        output=folder/(f'{clip}-{frame:03}.png')
        if '--resume' in sys.argv and output.exists():continue
        scene.frame_set(frame);scene.render.filepath=str(output);bpy.ops.render.render(write_still=True)
(folder/'timing.json').write_text(json.dumps(timing,indent=2))
print('Delivery renders and motion frames ready')
