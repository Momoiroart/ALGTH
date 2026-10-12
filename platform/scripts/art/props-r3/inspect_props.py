"""Inspect DECODED SHIPPED GLBs, with transparent multi-angle offline renders.

Decode with ../journey/unpack.mjs first. This is art QA, not an app review deck.
"""
import argparse,bpy,json,math,sys
from pathlib import Path
from mathutils import Vector
ap=argparse.ArgumentParser();ap.add_argument('--assets',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--only')
ap.add_argument('--resolution',type=int,default=1024);ap.add_argument('--samples',type=int,default=64)
ap.add_argument('--resume',action='store_true',help='Keep already completed views in this evidence folder')
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
for name in ([args.only] if args.only else ['dock','meadow','garden','train','fog','beacon','station-library']):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=str(args.assets/(name+'.glb')))
 bpy.context.view_layer.update();parts=[o for o in bpy.context.scene.objects if o.type=='MESH']
 points=[o.matrix_world@v.co for o in parts for v in o.data.vertices]
 lo=Vector([min(p[i] for p in points) for i in range(3)]);hi=Vector([max(p[i] for p in points) for i in range(3)])
 assert all(math.isfinite(n) for p in points for n in p)
 assert lo.z>=-.6 and hi.z<5.1,(name,list(lo),list(hi))
 target=Vector((0,0,1.1));scale=11.8
 if name=='station-library':
  # Library pieces overlap by design before runtime fits each named part.
  # Spread only in offline preview; never write these offsets back to GLB.
  for part,x,y in [('station-building',-2.4,1.1),('canopy',2.0,1.2),('detector',-1.7,-1.7),('plants',1.3,-1.7),('signal',3.1,-1.5)]:
   node=bpy.data.objects.get(part)
   if node:node.location.x+=x;node.location.y+=y
 dest=args.out/name;dest.mkdir(parents=True,exist_ok=True)
 report={'file':name+'.glb','boundsZup':[list(lo),list(hi)],'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in parts),'meshes':len(parts),'views':['reference','side','opposite','top','map'],'scope':'Offline actual shipped GLB, after meshopt decode; no app/browser/role evidence.'}
 (dest/'inspection.json').write_text(json.dumps(report,indent=2))
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=args.samples;scene.cycles.use_denoising=True
 scene.render.resolution_x=args.resolution;scene.render.resolution_y=args.resolution;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True
 scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.world.use_nodes=True
 scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.65,.76,.88,1)
 scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
 for p,power,size in [((-4,-6,9),400,7),((5,-2,5),180,6),((0,5,8),400,5)]:
  bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=scale
 for label,az,el in [('reference',-45,55),('side',0,12),('opposite',225,35),('top',-90,88),('map',-55,38)]:
  if args.resume and (dest/(label+'.png')).exists():continue
  size=args.resolution if label in ['reference','map'] else 768
  scene.render.resolution_x=size;scene.render.resolution_y=size
  scene.cycles.samples=args.samples if label=='reference' else 16
  a,e=math.radians(az),math.radians(el);cam.location=target+Vector((math.cos(e)*math.cos(a),math.cos(e)*math.sin(a),math.sin(e)))*20
  cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(dest/(label+'.png'));bpy.ops.render.render(write_still=True)
 print('INSPECTED',name,flush=True)
