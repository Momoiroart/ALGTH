"""Card 1 Lite A0: five expression stills per approved friend, rendered from the decoded runtime GLBs.
Same lighting and camera rules as scripts/art/characters-r2/stills.py; no redraw. Each state = one clip frame + face keys."""
import bpy, sys
from pathlib import Path
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
decoded, out = Path(args[0]), Path(args[1]); out.mkdir(parents=True, exist_ok=True)
only = args[2:] or ['wun', 'young', 'tumtum', 'tao', 'mok']
SIZE = 384
# state: (clips to try in order, frame rule, face keys)
# Plan A0: two body poses with the approved face; the five faces are 2D layers drawn over them (the face check found the
# masters' happy keys read sleepy or stern), and the moves are CSS.
STATES = {
    'standing': (['idle'], 'mid', {}),
    'action':   (['celebrate', 'hop'], 'top', {}),
}

def points(scene):
    deps = bpy.context.evaluated_depsgraph_get()
    return [p.matrix_world @ v.co for p in scene.objects if p.type == 'MESH' and p.visible_get() for v in p.evaluated_get(deps).data.vertices]

def pose(scene, rigs, clip, rule):
    """Solo one NLA track and pick its frame: the middle, the end, or the highest point (a hop's peak)."""
    track = None
    for rig in rigs:
        rig.animation_data.action = None
        for t in rig.animation_data.nla_tracks:
            t.mute = t.name != clip
            if t.name == clip: track = t
    if not track: return None
    start, end = (round(f) for f in track.strips[0].action.frame_range)
    if rule == 'mid': frame = (start + end) // 2
    elif rule == 'end': frame = end - 1
    else:
        frame = max(range(start, end + 1, 2), key=lambda f: (scene.frame_set(f), max(p.z for p in points(scene)))[1])
    scene.frame_set(frame)
    return frame

def setup(scene, center, size):
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 32; scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = SIZE; scene.render.resolution_percentage = 100
    scene.render.film_transparent = True; scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'
    world = bpy.data.worlds.new('Soft neutral studio'); scene.world = world; world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (.8, .85, .9, 1); world.node_tree.nodes['Background'].inputs['Strength'].default_value = .6
    for xyz, power in [((-3, -4, 6), 300), ((3, -4, 2), 130), ((0, 3, 5), 180)]:
        bpy.ops.object.light_add(type='AREA', location=center + Vector(xyz) * size); light = bpy.context.object
        light.data.energy = power * size * size; light.data.size = 4 * size; light.rotation_euler = (center - light.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.camera_add(); camera = bpy.context.object; scene.camera = camera; camera.data.type = 'ORTHO'
    camera.data.ortho_scale = size * 1.16
    camera.location = center + Vector((.15, -1, .12)).normalized() * size * 4; camera.rotation_euler = (center - camera.location).to_track_quat('-Z', 'Y').to_euler()
    return camera

for name in only:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(decoded / (name + '.glb')))
    scene = bpy.context.scene
    for o in scene.objects:
        if o.type == 'MESH' and o.name.startswith('Icosphere'): o.hide_render = True; o.hide_viewport = True
    # Clips live on the armature, or for Mok on its MokReaction empty.
    rigs = [o for o in scene.objects if o.animation_data and o.animation_data.nla_tracks]
    body = [o for o in scene.objects if o.type == 'MESH' and o.data.shape_keys]
    # One camera per friend for both poses, framed on the union of every state's pose, so the friend keeps one size.
    frames, union = {}, []
    for state, (clips, rule, _) in STATES.items():
        clip = next((c for c in clips if any(t.name == c for r in rigs for t in r.animation_data.nla_tracks)), None)
        frames[state] = (clip, pose(scene, rigs, clip, rule) if clip else None)
        union += points(scene)
    low = Vector([min(v[i] for v in union) for i in range(3)]); high = Vector([max(v[i] for v in union) for i in range(3)])
    center = (low + high) / 2; size = max(high - low)
    size *= 1.04
    camera = setup(scene, center, size)
    for state, (clips, rule, keys) in STATES.items():
        clip, frame = frames[state]
        if clip: pose(scene, rigs, clip, rule)
        for o in body:
            for k in o.data.shape_keys.key_blocks[1:]: k.value = keys.get(k.name, 0)
        bpy.context.view_layer.update()
        scene.render.filepath = str(out / f'{name}-{state}.png'); bpy.ops.render.render(write_still=True)
        print('A0_STATE', name, state, 'clip', clip, 'frame', frame, 'keys', {k: v for k, v in keys.items() if any(k in o.data.shape_keys.key_blocks for o in body)})
