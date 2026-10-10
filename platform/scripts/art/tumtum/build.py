"""Tumtum G1: original local model, hand rig, clips and matched renders.

Blender --background --factory-startup --python build.py -- --out ASSET_DIR --frames TMP
Repeat exports/renders from the committed editable source with --reuse ASSET_DIR/tumtum.blend.
Meshy starter was rejected and is preserved locally, not used in final geometry.
No API, credentials or paid calls in this script.
"""
import argparse, bpy, bmesh, json, math, sys
from pathlib import Path
from mathutils import Vector
sys.dont_write_bytecode=True

args=argparse.ArgumentParser()
args.add_argument('--reuse');args.add_argument('--out',required=True)
args.add_argument('--frames',required=True);args.add_argument('--stills-only',action='store_true')
opt=args.parse_args(sys.argv[sys.argv.index('--')+1:])
bpy.context.preferences.filepaths.file_preview_type='NONE'
out=Path(opt.out);frames=Path(opt.frames);out.mkdir(parents=True,exist_ok=True);frames.mkdir(parents=True,exist_ok=True)
CLIPS={'idle':(4000,24),'dig':(260,8),'plant':(220,7),'drip':(360,10),'fits':(240,8),'look':(240,8)}

def orient(cam,az,el,center=Vector((0,0,0.5))):
    a=math.radians(az);e=math.radians(el)
    cam.location=center+Vector((math.cos(e)*math.cos(a),math.cos(e)*math.sin(a),math.sin(e)))*4
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()

def make_scene():
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=True
    s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Standard';s.view_settings.look='None'
    w=s.world or bpy.data.worlds.new('Warm studio');s.world=w;w.use_nodes=True
    w.node_tree.nodes['Background'].inputs['Color'].default_value=(0.8,0.84,0.9,1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value=0.7
    for name,pos,power,size in [('Key',(-3,-4,6),230,4),('Fill',(1,-4,2),130,4),('Rim',(0,3,5),140,3)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size
        o.rotation_euler=(Vector((0,0,.5))-o.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add();cam=bpy.context.object;cam.name='SpriteCamera';cam.data.type='ORTHO';cam.data.ortho_scale=1.32;s.camera=cam
    orient(cam,-80,10);return s,cam

if opt.reuse:
    bpy.ops.wm.open_mainfile(filepath=opt.reuse)
    rig=bpy.data.objects['TumtumRig'];body=bpy.data.objects['Tumtum'];scene=bpy.context.scene;cam=scene.camera
else:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    sys.path.insert(0,str(Path(__file__).parent))
    from model import create
    create()
    parts=[o for o in bpy.context.scene.objects if o.type=='MESH']
    for part in parts:
        group=part.vertex_groups.new(name=part['bone']);group.add(list(range(len(part.data.vertices))),1,'REPLACE')
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:part.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();body=bpy.context.object;body.name='Tumtum'
    arm=bpy.data.armatures.new('TumtumSkeleton');rig=bpy.data.objects.new('TumtumRig',arm);bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT')
    specs={'Root':((0,0,0),(0,0,.12),None),'Body':((0,.015,.14),(0,.015,.5),'Root'),
           'Head':((0,-.015,.53),(0,-.015,.78),'Body'),'Tool':((.255,-.24,.265),(.255,-.24,.46),'Body'),
           'EyeL':((-.101,-.218,.655),(-.101,-.218,.685),'Head'),'EyeR':((.101,-.218,.655),(.101,-.218,.685),'Head')}
    for name,(head,tail,parent) in specs.items():
        bone=arm.edit_bones.new(name);bone.head=head;bone.tail=tail
        if parent:bone.parent=arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    mod=body.modifiers.new('Hand authored chunky rig','ARMATURE');mod.object=rig;body.parent=rig
    attachment=bpy.data.objects.new('ToolAttachment',None);bpy.context.collection.objects.link(attachment)
    attachment.parent=rig;attachment.parent_type='BONE';attachment.parent_bone='Tool';attachment.location=(0,.04,0)
    rig.animation_data_create()
    def reset_pose():
        for p in rig.pose.bones: p.rotation_mode='XYZ';p.location=(0,0,0);p.rotation_euler=(0,0,0);p.scale=(1,1,1)
    def pose(kind,t):
        reset_pose();b=rig.pose.bones['Body'];h=rig.pose.bones['Head'];tool=rig.pose.bones['Tool']
        wave=math.sin(math.pi*t)
        if kind=='idle':
            breath=(1-math.cos(t*2*math.pi))/2
            b.scale=(1+breath*.008,1+breath*.012,1+breath*.008)
            h.rotation_euler.z=math.sin(t*2*math.pi)*.014
            blink=max(0,1-abs(t-.625)/.045)
            for eye in ['EyeL','EyeR']:rig.pose.bones[eye].scale.y=1-.93*blink
        elif kind=='dig':
            # Anticipation then a scoop; end matches plant's first pose exactly.
            b.rotation_euler.z=-.035*wave;h.rotation_euler.x=.025*wave
            tool.rotation_euler.x=1.85*(t*t*(3-2*t))-.16*math.sin(math.pi*t*2)
            tool.rotation_euler.z=-.10*wave
        elif kind=='plant':
            tool.rotation_euler.x=1.85*(1-t)*(1-t);h.rotation_euler.x=.045*wave
        elif kind=='drip':
            tool.rotation_euler.z=.22*wave;tool.rotation_euler.x=.12*wave;h.rotation_euler.x=.035*wave
        elif kind=='fits':
            h.rotation_euler.x=-.09*wave;b.scale=(1+.012*wave,1+.025*wave,1+.012*wave)
        elif kind=='look':h.rotation_euler.z=.105*wave
    scene,cam=make_scene();scene.render.fps=100;scene.render.fps_base=1
    for kind,(ms,count) in CLIPS.items():
        action=bpy.data.actions.new(kind);rig.animation_data.action=action
        # Fractional frames retain the exact 260/220/360/240ms contract at export.
        times=[i/12 for i in range(13)] if kind!='idle' else sorted(set([i/24 for i in range(25)]+[.58,.60,.625,.65,.67]))
        for t in times:
            pose(kind,t);f=ms/10*t
            for p in rig.pose.bones:
                p.keyframe_insert(data_path='rotation_euler',frame=f,group=p.name)
                p.keyframe_insert(data_path='scale',frame=f,group=p.name)
        action.use_frame_range=True;action.frame_start=0;action.frame_end=ms/10
        track=rig.animation_data.nla_tracks.new();track.name=kind
        strip=track.strips.new(kind,0,action);strip.action_frame_start=0;strip.action_frame_end=ms/10
        track.mute=True
    rig.animation_data.action=None;reset_pose();scene.frame_set(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'tumtum.blend'),compress=True)

sys.path.insert(0,str(Path(__file__).parent))
from toon import apply as apply_toon
apply_toon(body,rig,scene)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'tumtum.blend'),compress=True)

# Export only the same character and rig used for sprite renders (no lights/camera).
bpy.ops.object.select_all(action='DESELECT')
for o in [body,rig,bpy.data.objects['ToolAttachment']]:o.select_set(True)
rig.animation_data.action=None
for t in rig.animation_data.nla_tracks:t.mute=False
bpy.ops.export_scene.gltf(filepath=str(out/'tumtum.glb'),export_format='GLB',use_selection=True,
    export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_frame_range=False,
    export_force_sampling=False,export_image_format='JPEG',export_jpeg_quality=85,export_cameras=False,export_lights=False)
sys.path.insert(0,str(Path(__file__).parent))
from compact_glb import compact
print('COMPACT_GLB',compact(out/'tumtum.glb'))
for t in rig.animation_data.nla_tracks:t.mute=True
scene.render.resolution_percentage=100
scene.render.resolution_x=512;scene.render.resolution_y=512
scene.render.line_thickness=512/192
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(0)
for name,az,el in [('front',-90,8),('side',0,12),('back',90,8),('three-quarter',-70,12),('reference-high',-45,55),('front-left',225,35),('top',-90,88)]:
    orient(cam,az,el);scene.render.filepath=str(frames/(name+'.png'));bpy.ops.render.render(write_still=True)
orient(cam,-80,10)
if not opt.stills_only:
    scene.render.resolution_x=192;scene.render.resolution_y=192;scene.cycles.samples=12
    scene.render.line_thickness=1
    for kind,(ms,count) in CLIPS.items():
        rig.animation_data.action=bpy.data.actions[kind]
        for i in range(count):
            # Idle samples the cyclic interval; finite clips include the settled last pose.
            t=i/count if kind=='idle' else i/(count-1)
            f=ms/10*t;scene.frame_set(math.floor(f),subframe=f%1)
            scene.render.filepath=str(frames/(kind+'-'+str(i).zfill(2)+'.png'));bpy.ops.render.render(write_still=True)
rig.animation_data.action=None;scene.frame_set(0)
info={'blender':bpy.app.version_string,'triangles':sum(len(p.vertices)-2 for p in body.data.polygons),
    'vertices':len(body.data.vertices),'materials':len(body.data.materials),'textures':0,
    'textureSize':None,'armatures':1,'attachment':'ToolAttachment','units':'metres','up':'Y','forward':'+Z',
    'feetOrigin':[0,0,0],'spriteStyle':'Freestyle #715348 outline; straw crown strokes; darker brim edge',
    'camera':{'azimuth':-80,'elevation':10,'orthographicScale':1.32},
    'clips':{name:{'durationMs':ms,'frameCount':n,'loop':name=='idle'} for name,(ms,n) in CLIPS.items()}}
(out/'geometry.json').write_text(json.dumps(info,indent=2)+'\n')
print('TUMTUM_BUILD',json.dumps(info))
