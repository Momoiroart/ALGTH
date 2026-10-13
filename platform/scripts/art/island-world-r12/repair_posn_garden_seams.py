"""Close traced holes in two inherited trunk meshes; preserve accepted files."""
from pathlib import Path
import bpy,bmesh,json,re
from mathutils import Matrix
folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
source=bpy.context.scene
material=bpy.data.materials.new('Authored trunk seam bark');material.diffuse_color=(.24,.145,.085,1);material.use_nodes=True
shader=material.node_tree.nodes.get('Principled BSDF');shader.inputs['Base Color'].default_value=material.diffuse_color;shader.inputs['Roughness'].default_value=.9
patches=[];reports=[];deps=bpy.context.evaluated_depsgraph_get()
for name in [o.name for o in source.objects if o.type=='MESH' and o.name.endswith('authored-coastal-tree-branches')]:
    obj=source.objects[name]
    obj.data=obj.data.copy();obj.data.materials.clear();obj.data.materials.append(material)
    mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(deps),depsgraph=deps)
    bm=bmesh.new();bm.from_mesh(mesh);boundary=set(e for e in bm.edges if e.is_boundary);cycles=[]
    while boundary:
        edge=next(iter(boundary));v=edge.verts[0];path=[v];walk=[]
        while True:
            choices=[e for e in v.link_edges if e in boundary]
            if not choices:break
            edge=choices[0];boundary.remove(edge);walk.append(edge);v=edge.other_vert(v)
            if v in path:
                k=path.index(v);cycles.append(path[k:]);walk=walk[:k];path=path[:k+1]
            else:path.append(v)
            if not walk and not any(e in boundary for e in v.link_edges):break
    patch=bmesh.new();count=0
    for cycle in cycles:
        if len(cycle)<4:continue
        vertices=[patch.verts.new(obj.matrix_world@v.co) for v in cycle]
        face=patch.faces.new(vertices);face.smooth=True;count+=1
    bmesh.ops.triangulate(patch,faces=list(patch.faces));bmesh.ops.recalc_face_normals(patch,faces=list(patch.faces))
    pm=bpy.data.meshes.new(name+'-seam-polygons');patch.to_mesh(pm);patch.free();bm.free();bpy.data.meshes.remove(mesh)
    pm.materials.append(material);po=bpy.data.objects.new(name+'-seam-repair',pm);source.collection.objects.link(po);patches.append(po)
    rich=False; parent=obj.parent
    while parent:
        rich=rich or parent.name=='garden-rich';parent=parent.parent
    po['optional_rich']=rich
    reports.append({'object':name,'capPolygons':count,'triangles':len(pm.polygons)})
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'posn-garden-seams-authored.blend'),compress=True)
for obj in source.objects:
    if obj.name.startswith('garden-'):obj.name='source-'+obj.name
scene=bpy.data.scenes.new('POSN-Garden-Seams-Delivery');bpy.context.window.scene=scene
bpy.ops.import_scene.gltf(filepath=str(folder/'posn-garden-packed-inspect.glb'))
for obj in list(scene.objects):
    if obj.type=='MESH':
        obj.data=obj.data.copy();obj.data.transform(obj.matrix_world);obj.matrix_world=Matrix.Identity(4)
        for index,mat in enumerate(obj.data.materials):
            if re.sub(r'\.\d{3}$','',mat.name)=='Material_0':obj.data.materials[index]=material;continue
            if not mat.name.endswith('-delivery'):mat.name=re.sub(r'\.\d{3}$','',mat.name)+'-delivery'
for patch in patches:
    copy=patch.copy();copy.data=patch.data.copy();scene.collection.objects.link(copy)
    copy.parent=scene.objects['garden-rich' if patch.get('optional_rich') else 'garden-environment'];copy.matrix_world=Matrix.Identity(4)
    color=copy.data.color_attributes.new(name='ContactAO',type='BYTE_COLOR',domain='POINT')
    for item in color.data:item.color=(1,1,1,1)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'posn-garden-seams-delivery.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'posn-garden-seams-raw.glb'),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='NAME',export_vertex_color_name='ContactAO',export_all_vertex_colors=False)
(folder/'posn-garden-seams-repair.json').write_text(json.dumps({'method':'Add native cap polygons to traced boundary loops only; original accepted geometry, AO and texture paint preserved.','repairs':reports},indent=2)+'\n')
print(reports)
