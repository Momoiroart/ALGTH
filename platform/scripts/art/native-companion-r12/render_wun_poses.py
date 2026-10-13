"""Actual packed/rebound animated geometry, front and rear clearance proof."""
import bpy,json,sys,argparse
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(parents=True,exist_ok=True)
platform=Path(__file__).resolve().parents[3]
poses=json.loads((platform/'art/native-companion-r12/wun/poses.json').read_text())
s=bpy.data.scenes.new('Wun actual packed poses');bpy.context.window.scene=s
s.render.engine='CYCLES';s.cycles.samples=8;s.cycles.use_denoising=True
s.render.resolution_x=s.render.resolution_y=320;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Pose world');s.world.color=(.3,.3,.3);s.view_settings.view_transform='AgX'
for loc,power in [((2,-3,4),250),((-3,2,3),200)]:
    d=bpy.data.lights.new('Softbox','AREA');d.energy=power;d.size=4;o=bpy.data.objects.new('Softbox',d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.8))-o.location).to_track_quat('-Z','Y').to_euler()
d=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',d);s.collection.objects.link(cam);s.camera=cam;d.type='ORTHO';d.ortho_scale=2.35
materials=[]
for color in [(.35,.58,.5,1),(.8,.6,.2,1)]:
    m=bpy.data.materials.new('Pose clay');m.diffuse_color=color;m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=color;materials.append(m)
for pose in poses:
    created=[]
    for i,part in enumerate(pose['surfaces']):
        m=bpy.data.meshes.new('Exact packed pose');ix=part['indices'];m.from_pydata([(x,-z,y) for x,y,z in part['vertices']],[],[ix[j:j+3] for j in range(0,len(ix),3)]);m.update()
        o=bpy.data.objects.new('Exact packed pose',m);s.collection.objects.link(o);m.materials.append(materials[min(i,1)]);created.append(o)
        for f in m.polygons:f.use_smooth=True
    for view,eye in [('front',(2,-5,2)),('back',(-2,5,2))]:
        cam.location=eye;cam.rotation_euler=(Vector((0,0,.95))-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=str(a.out/(pose['name']+'-'+view+'.png'));bpy.ops.render.render(write_still=True)
    for o in created:bpy.data.objects.remove(o,do_unlink=True)
