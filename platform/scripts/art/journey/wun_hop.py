"""Correct Wun's saved hop without rebuilding the approved model or other clips."""
import math


def pose(t):
    # Rest, ground compression, flight, landing compression, rest (0.8 seconds).
    keys=[(0,0,1),(.125,0,.88),(.25,.115,1.10),(.5,.23,1.04),
          (.75,.115,1.10),(.875,0,.88),(1,0,1)]
    for a,b in zip(keys,keys[1:]):
        if t<=b[0]:
            u=max(0,(t-a[0])/(b[0]-a[0]));u=u*u*(3-2*u)
            z=a[1]+(b[1]-a[1])*u;stretch=a[2]+(b[2]-a[2])*u
            width=1/math.sqrt(stretch)  # Preserve the jelly's volume.
            return z,(width,width,stretch)
    return 0,(1,1,1)


if __name__=='__main__':
    import argparse, bpy, sys
    from pathlib import Path
    ap=argparse.ArgumentParser();ap.add_argument('--native',required=True);ap.add_argument('--out',required=True)
    opt=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(opt.out);out.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(Path(opt.native).resolve()))
    bpy.context.preferences.filepaths.save_version=0
    rig=bpy.data.objects['wun-rig'];body=rig.pose.bones['body']
    action=next(s.action for t in rig.animation_data.nla_tracks for s in t.strips if s.action.name=='hop')
    for track in rig.animation_data.nla_tracks:track.mute=True
    rig.animation_data.action=action
    if action.slots:rig.animation_data.action_slot=action.slots[0]
    for frame in range(25):
        z,scale=pose(frame/24);body.location=(0,0,z);body.scale=scale
        for prop in ['location','scale']:body.keyframe_insert(data_path=prop,frame=frame,group=body.name)
    rig.animation_data.action=None;body.location=(0,0,0);body.scale=(1,1,1)
    bpy.context.scene.frame_set(0)
    bpy.ops.object.select_all(action='SELECT')
    for track in rig.animation_data.nla_tracks:track.mute=False
    bpy.ops.export_scene.gltf(filepath=str(out/'wun.glb'),export_format='GLB',use_selection=True,
        export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_frame_range=False,
        export_force_sampling=True,export_image_format='JPEG',export_jpeg_quality=88,
        export_cameras=False,export_lights=False)
    for track in rig.animation_data.nla_tracks:track.mute=True
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'wun.blend'),compress=True)
    print('WUN_HOP_CORRECTED',out)
