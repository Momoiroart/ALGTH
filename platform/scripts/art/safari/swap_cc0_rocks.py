"""Swap the CC BY Sketchfab sandstone for CC0 Poly Haven boulders. Run inside Blender.

Reads the delivered Waterhole source and writes a new milestone, waterhole-cc0.
Each boulder takes the replaced rock's yaw, world bounds and grounding, is reduced
to a low-poly silhouette and painted with the project palette. Nothing else in
the scene changes. Usage (glTF downloads kept outside the repository):
  blender --background --python swap_cc0_rocks.py -- --download <folder>
where <folder>/<asset>/<asset>_1k.gltf comes from api.polyhaven.com/files/<asset>.
"""
import bpy, bmesh, hashlib, importlib.util, json, math, sys
from pathlib import Path
from mathutils import Matrix, Vector
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
download=Path(argv[argv.index('--download')+1])
ROOT=a.OUT.parent;SOURCE=ROOT/'waterhole-final'/'waterhole-authored.blend'
a.OUT=ROOT/'waterhole-cc0';a.OUT.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene=bpy.context.scene
# Desert Karoo boulders; the tall cliff rock and the shore rock take the larger two.
CHOICE={'Object_4':'namaqualand_boulder_04','Object_14':'namaqualand_boulder_03','Object_24':'namaqualand_boulder_05'}
palette=next(m for m in bpy.data.materials if m.name.startswith('Waterhole final Painted Palette'))
cell=[p[0] for p in a.PALETTE].index('rock')

def bounds(obj):
    world=[obj.matrix_world@v.co for v in obj.data.vertices]
    return Vector([min(v[i] for v in world) for i in range(3)]),Vector([max(v[i] for v in world) for i in range(3)])

def sha256(path):return hashlib.sha256(path.read_bytes()).hexdigest()

old=sorted([o for o in scene.objects if o.type=='MESH' and o.name.startswith('Licensed sandstone')],key=lambda o:o.name)
assert len(old)==6,[o.name for o in old]
rocks=[];sources={}
for index,rock in enumerate(old):
    low,high=bounds(rock);yaw=rock.rotation_euler.z;replaced=rock.name
    rock.data.calc_loop_triangles();before=len(rock.data.loop_triangles)
    asset=CHOICE[rock.name.split(' ')[-1].split('.')[0]]
    gltf=download/asset/(asset+'_1k.gltf');binary=download/asset/(asset+'.bin')
    sources[asset]={'gltf':gltf.name,'gltf_sha256':sha256(gltf),'bin':binary.name,'bin_sha256':sha256(binary)}
    bpy.data.objects.remove(rock,do_unlink=True)
    seen=set(bpy.data.objects);seen_materials=set(bpy.data.materials);seen_images=set(bpy.data.images)
    bpy.ops.import_scene.gltf(filepath=str(gltf))
    imported=[o for o in bpy.data.objects if o not in seen]
    obj=next(o for o in imported if o.type=='MESH')
    for extra in imported:
        if extra is not obj:bpy.data.objects.remove(extra,do_unlink=True)
    obj.parent=None
    for target in list(bpy.data.materials):
        if target not in seen_materials:bpy.data.materials.remove(target)
    for target in list(bpy.data.images):
        if target not in seen_images:bpy.data.images.remove(target)
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
    obj.rotation_euler.z+=yaw
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if obj.data.has_custom_normals:bpy.ops.mesh.customdata_custom_splitnormals_clear()
    # Weld the scan's UV-seam splits first, so decimation keeps one closed shell.
    a.clean_mesh(obj)
    obj.data.calc_loop_triangles();scanned=len(obj.data.loop_triangles)
    target=round(before*1.25)
    reduce=obj.modifiers.new('Low-poly boulder silhouette','DECIMATE');reduce.ratio=target/scanned
    reduce.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=reduce.name)
    a.clean_mesh(obj)
    # Decimation can leave wire edges and small shards; keep the largest face island only.
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.delete(bm,geom=[e for e in bm.edges if not e.link_faces],context='EDGES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    islands=[];left=set(bm.faces)
    while left:
        stack=[left.pop()];island={stack[0]}
        while stack:
            for edge in stack.pop().edges:
                for face in edge.link_faces:
                    if face in left:left.discard(face);island.add(face);stack.append(face)
        islands.append(island)
    keep=max(islands,key=len)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f not in keep],context='FACES')
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data);bm.free()
    # Fit the replaced rock's world bounds; sink 6% so the rounded base meets the slope.
    new_low,new_high=bounds(obj);size=high-low;fit=new_high-new_low
    scale=Matrix.Diagonal(Vector([size[i]/fit[i] for i in range(3)])).to_4x4()
    obj.data.transform(Matrix.Translation(-new_low));obj.data.transform(scale)
    obj.data.transform(Matrix.Translation(low-Vector((0,0,.06*size.z))))
    obj.matrix_world=Matrix.Identity(4)
    while len(obj.data.uv_layers)>1:obj.data.uv_layers.remove(obj.data.uv_layers[-1])
    uv=obj.data.uv_layers.active or obj.data.uv_layers.new(name='Palette');uv.name='Palette'
    for poly in obj.data.polygons:
        poly.use_smooth=False
        for j,loop in enumerate(poly.loop_indices):
            angle=j*math.tau/len(poly.loop_indices)
            uv.data[loop].uv=((cell%4+.5)/4+.025*math.cos(angle),(cell//4+.5)/4+.025*math.sin(angle))
    obj.data.materials.clear();obj.data.materials.append(palette)
    obj.name=f'CC0 boulder {asset} {index:02}'
    obj.data.calc_loop_triangles()
    rocks.append({'object':obj.name,'replaces':replaced,'asset':asset,
                  'yaw':round(yaw,3),'min':[round(c,3) for c in low-Vector((0,0,.06*size.z))],'size':[round(c,3) for c in size],
                  'scan_triangles':scanned,'replaced_triangles':before,'triangles':len(obj.data.loop_triangles)})
assert not [o for o in scene.objects if o.name.startswith('Licensed sandstone')]
assert not [m for o in scene.objects if o.type=='MESH' for m in o.data.materials if m and m.name[:2] in ('L_','M_','S_')]
bpy.data.libraries.write(str(a.OUT/'waterhole-authored.blend'),{scene},fake_user=True,compress=True)
report={'source':'waterhole-final/waterhole-authored.blend','replaced':'Sketchfab Low Poly Stylized Rocks (CC BY 4.0), 6 placed meshes',
        'rocks':rocks,'downloads':sources,'triangles_added':sum(r['triangles']-r['replaced_triangles'] for r in rocks)}
(a.OUT/'rock-swap.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
scene.render.resolution_x=1000;scene.render.resolution_y=800;scene.cycles.samples=16
if not scene.camera:a.setup_inspection(scene,(0,0,.5),15,12)
views=[('hero',305,38,(0,0,.5),15),('side',0,12,(0,0,.5),15),('opposite',225,35,(0,0,.5),15),('top',270,85,(0,0,.5),15),
       ('rocks-cliff',290,18,(.7,2.7,1.5),5),('rocks-shore',20,20,(3.85,-.9,.5),3.2)]
for label,az,el,target,distance in ([] if '--skip-renders' in argv else views):
    a.inspection_angle(scene,az,el,target,distance)
    scene.render.filepath=str(a.OUT/(label+'.png'));bpy.ops.render.render(write_still=True)
print('CC0 rock swap saved')
