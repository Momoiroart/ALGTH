"""Author Mok's facial keys and short reactions from the decoded approved sculpt.

Run in Blender with --source decoded/mok.glb --out <candidate directory>.
Writes candidates only; never overwrites the shipped model or its original paint.
"""
import argparse
import math
import sys
from pathlib import Path
import bpy
from mathutils import Matrix

p = argparse.ArgumentParser()
p.add_argument('--source', type=Path, required=True)
p.add_argument('--out', type=Path, required=True)
args = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
args.out.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes.new('Mok A1 expression authoring')
bpy.context.window.scene = scene
bpy.ops.import_scene.gltf(filepath=str(args.source))
mesh = next(o for o in scene.objects if o.type == 'MESH')
world = mesh.matrix_world.copy()
for vertex in mesh.data.vertices:
    vertex.co = world @ vertex.co
mesh.parent = None
mesh.matrix_world = Matrix.Identity(4)
mesh.name = 'Mok'
mesh.shape_key_clear()
for other in list(scene.objects):
    if other != mesh: bpy.data.objects.remove(other, do_unlink=True)

def ease(a, b, value):
    t = max(0, min(1, (value-a)/(b-a)))
    return t*t*(3-2*t)

# Keep the original sculpt as the exact basis. The mouth and brows move with
# their paint; happy adds a restrained eye squint. Basis and rear silhouette stay unchanged.
mesh.shape_key_add(name='Basis')
for name in ['calm', 'happy', 'look']:
    key = mesh.shape_key_add(name=name)
    for point in key.data:
        x, y, z = point.co
        u = abs(x-.045)
        front = ease(.28, .44, -y)
        mouth = (1-ease(.17,.30,u))*ease(.31,.43,z)*(1-ease(.62,.73,z))*front
        brow = (1-ease(.32,.46,u))*ease(.93,1.0,z)*(1-ease(1.14,1.25,z))*front
        if name == 'calm':
            point.co.z += (.015 - .11*(1-ease(.02,.16,u)))*mouth
            point.co.z += (-.035*(1-ease(.06,.27,u))+.01*ease(.18,.32,u))*brow
        elif name == 'happy':
            point.co.z += (.16*ease(.01,.19,u)-.06)*mouth
            point.co.z += .045*brow
            eye = ease(.08,.13,u)*(1-ease(.25,.32,u))*ease(.66,.73,z)*(1-ease(.89,.97,z))*front
            point.co.z += (.82-z)*.3*eye
        else:
            point.co.z += .035*(1-ease(.03,.30,u))*brow

# Embedded morph clips let the course's outcome director choose expressions.
# No clip reads the child's answer. Every short beat returns to the calm pose.
keys = mesh.data.shape_keys
scene.render.fps = 30
for name, expression, duration in [('idle','calm',2),('focus','calm',.6),
                                  ('hold','calm',.8),('look','look',.8),
                                  ('fits','happy',.8),('celebrate','happy',.9)]:
    keys.animation_data_create()
    keys.animation_data.action = None
    frames = [(0,0),(.18,1),(.68,1),(1,0)]
    for fraction, amount in frames:
        for key in list(keys.key_blocks)[1:]:
            key.value = 1 if name == 'idle' and key.name == 'calm' else (
                amount if key.name == expression else (1-amount if key.name == 'calm' else 0))
            key.keyframe_insert('value', frame=round(fraction*duration*30))
    action = keys.animation_data.action
    action.name = name
    track = keys.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, action)
    track.mute = True
    keys.animation_data.action = None
root = bpy.data.objects.new('MokReaction', None)
scene.collection.objects.link(root)
root.location = (0, 0, .85)
mesh.parent = root
mesh.matrix_parent_inverse = root.matrix_world.inverted()
bpy.context.view_layer.update()
# Keep the centre of the cloud fixed while it breathes, leans and celebrates.
mesh.location.z = -.85
beats = {
    'idle': (2, 0, .012, .012),
    'focus': (.6, -.065, .012, .015),
    'hold': (.8, .045, .008, .025),
    'look': (.8, .22, -.055, .08),
    'fits': (.8, -.10, .30, .12),
    'celebrate': (.9, -.16, .40, .15),
}
for name, (duration, tilt, lift, squash) in beats.items():
    root.animation_data_create()
    root.animation_data.action = None
    for fraction, amount in [(0,0),(.10,-.18),(.25,1),(.73,1),(1,0)]:
        root.location = (0,0,.85+lift*amount)
        root.rotation_euler = (0,tilt*amount,0)
        root.scale = (1-squash*amount*.5,1-squash*amount*.5,1+squash*amount)
        for prop in ['location','rotation_euler','scale']:
            root.keyframe_insert(prop, frame=round(fraction*duration*30))
    action = root.animation_data.action
    action.name = 'Mok-'+name
    track = root.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name,0,action)
    track.mute = True
    root.animation_data.action = None
for track in list(keys.animation_data.nla_tracks)+list(root.animation_data.nla_tracks):
    track.mute = False
for key in list(keys.key_blocks)[1:]:
    key.value = 1 if key.name == 'calm' else 0
scene.frame_set(0)
bpy.data.libraries.write(str(args.out/'mok-expressions.blend'), {scene}, fake_user=True, compress=True)
bpy.ops.export_scene.gltf(filepath=str(args.out/'mok-expressions.glb'),
    export_format='GLB', use_active_scene=True, export_yup=True, export_animations=True,
    export_animation_mode='NLA_TRACKS', export_force_sampling=True)
print('MOK_EXPRESSIONS_CANDIDATE', args.out)
