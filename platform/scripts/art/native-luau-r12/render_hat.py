"""Render exact packed sampled character/hat positions, not a recreated model."""
import bpy,json,sys,argparse
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(parents=True,exist_ok=True)
platform=Path(__file__).resolve().parents[3]
poses=json.loads((platform/'art/native-luau-r12/hat-poses.json').read_text())
scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.render.resolution_x=scene.render.resolution_y=512;scene.render.resolution_percentage=100
scene.world.color=(.3,.3,.3);scene.view_settings.view_transform='AgX'
for loc,power,size in [((3,-4,6),600,5),((-4,-2,4),400,4)]:
    data=bpy.data.lights.new('Review light','AREA');data.energy=power;data.shape='DISK';data.size=size;o=bpy.data.objects.new('Review light',data);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.5))-o.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Review camera');camera=bpy.data.objects.new('Review camera',data);scene.collection.objects.link(camera);scene.camera=camera;data.type='ORTHO';data.ortho_scale=4.0
materials={}
for name,color in [('explorer',(.35,.55,.6,1)),('hat',(.9,.58,.14,1))]:
    m=bpy.data.materials.new(name);m.diffuse_color=color;materials[name]=m
for pose in poses:
    created=[]
    for kind in ['explorer','hat']:
        for part in pose[kind]:
            mesh=bpy.data.meshes.new(kind);vertices=[(x,-z,y) for x,y,z in part['vertices']];indices=part['indices'];mesh.from_pydata(vertices,[],[indices[i:i+3] for i in range(0,len(indices),3)]);mesh.update()
            obj=bpy.data.objects.new(kind,mesh);scene.collection.objects.link(obj);obj.data.materials.append(materials[kind]);created.append(obj)
            for f in mesh.polygons:f.use_smooth=True
    camera.location=(4,-7,3.8);camera.rotation_euler=(Vector((0,0,1.7))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(a.out/(pose['name']+'.png'));bpy.ops.render.render(write_still=True)
    for obj in created:bpy.data.objects.remove(obj,do_unlink=True)
