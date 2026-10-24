"""Offline derivatives of private Meshy masters; never modify the raw input.

Run in Blender. Center at the feet, Y glTF up; preserve the original heading.
The station's English sign receives a clean flush plaque. Rejected Mok
experiments remain archived; sculpt_mok.py builds its original volume separately.
"""
import argparse, bpy, json, math, subprocess, sys
from pathlib import Path
from mathutils import Vector

ap=argparse.ArgumentParser();ap.add_argument('--input',required=True);ap.add_argument('--out',required=True)
ap.add_argument('--name',required=True);ap.add_argument('--width',type=float,required=True)
ap.add_argument('--wordless-board',action='store_true');o=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(o.out);out.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=o.input)
parts=[p for p in bpy.context.scene.objects if p.type=='MESH']
for p in parts:
 bpy.context.view_layer.objects.active=p;p.select_set(True)
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 p.select_set(False)
limit={'station-building':12000,'canopy':8000,'engine':8000,'cart':6000,'detector':6000,'plants':8000,'signal':6000,'player':8000}.get(o.name,8000)
triangles=sum(len(f.vertices)-2 for p in parts for f in p.data.polygons)
if triangles>limit:
 for p in parts:
  bpy.context.view_layer.objects.active=p
  dec=p.modifiers.new('enforce web triangle budget','DECIMATE');dec.ratio=limit*.975/triangles
  bpy.ops.object.modifier_apply(modifier=dec.name)
points=[v.co.copy() for p in parts for v in p.data.vertices]
lo=Vector(tuple(min(v[i] for v in points) for i in range(3)));hi=Vector(tuple(max(v[i] for v in points) for i in range(3)))
center=(lo+hi)/2;scale=o.width/(hi.x-lo.x)
if o.wordless_board:
 # This bound belongs to the pinned station master, not an arbitrary model.
 # Clear the English-only lettering in UV space; the localized DOM heading
 # remains the readable station name in both languages.
 painted=0
 for p in list(parts):
  uv=p.data.uv_layers.active.data
  for mat in p.data.materials:
   for node in mat.node_tree.nodes:
    if node.type!='TEX_IMAGE' or not node.image:continue
    im=node.image;polygons=[]
    for face in p.data.polygons:
     c=face.center
     if abs(c.x)<.34 and -.065<c.z<.085 and c.y<-.4:
      polygons.append([(uv[i].uv.x,1-uv[i].uv.y) for i in face.loop_indices]);painted+=1
    original=out/'station-original-atlas.png';original.write_bytes(im.packed_file.data)
    mask=out/'station-board-mask.json';mask.write_text(json.dumps(polygons))
    dest=out/'station-wordless-atlas.png'
    subprocess.run(['C:/Python314/python.exe',str(Path(__file__).with_name('paint_board.py')),str(original),str(mask),str(dest)],check=True)
    node.image=bpy.data.images.load(str(dest),check_existing=False);node.image.pack()
    # The master also embossed its English letters. A clean flush plaque
    # occludes that geometry; repainting alone leaves letter-shaped highlights.
    tile=polygons[0];u=sum(t[0] for t in tile)/len(tile);v=1-sum(t[1] for t in tile)/len(tile)
    mesh=bpy.data.meshes.new('wordless-plaque')
    mesh.from_pydata([(-.315,-.581,-.047),(.315,-.581,-.047),(.315,-.581,.067),(-.315,-.581,.067)],[],[(0,1,2,3)])
    mesh.materials.append(mat);layer=mesh.uv_layers.new(name='UVMap')
    for loop in layer.data:loop.uv=(u,v)
    plaque=bpy.data.objects.new('wordless-plaque',mesh);bpy.context.collection.objects.link(plaque)
    parts.append(plaque)
 if painted<5:raise ValueError(('station sign bound no longer matches master',painted))
 print('WORDLESS_BOARD_FACES',painted)
for p in parts:
 p.name=o.name
 for v in p.data.vertices:
  v.co=(v.co-Vector((center.x,center.y,lo.z)))*scale
 for f in p.data.polygons:f.use_smooth=True
 p.data.update()
 for mat in p.data.materials:
  if mat and mat.use_nodes:
   bsdf=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
   if bsdf:
    bsdf.inputs['Metallic'].default_value=0
    bsdf.inputs['Roughness'].default_value=.86
    bsdf.inputs['Specular IOR Level'].default_value=.2
bpy.ops.wm.save_as_mainfile(filepath=str(out/(o.name+'.blend')))
bpy.ops.export_scene.gltf(filepath=str(out/(o.name+'-normalized.glb')),export_format='GLB',export_yup=True,export_animations=False)
points=[p.matrix_world@v.co for p in parts for v in p.data.vertices]
low=[min(v[i] for v in points) for i in range(3)];high=[max(v[i] for v in points) for i in range(3)]
(out/(o.name+'-derivation.json')).write_text(json.dumps({'source':o.input,'width':o.width,'blenderBounds':[low,high],'front':'glTF -X' if o.name=='engine' else 'glTF +/-X couplers' if o.name=='cart' else 'glTF +Z','origin':'bottom center','triangles':sum(len(p.vertices)-2 for m in parts for p in m.data.polygons)},indent=2)+'\n')
print('DERIVATIVE_READY',o.name)
