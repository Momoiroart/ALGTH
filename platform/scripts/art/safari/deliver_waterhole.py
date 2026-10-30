"""Bake the saved Waterhole colour treatment and export a single-material GLB.

Optional: -- --folder <milestone> (default waterhole-final) under platform/art.
"""
import bpy, bmesh, json, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=HERE.parents[2]/'art'/(argv[argv.index('--folder')+1] if '--folder' in argv else 'waterhole-final')
bpy.ops.wm.open_mainfile(filepath=str(OUT/'waterhole-authored.blend'))
source=bpy.context.scene
scene=bpy.data.scenes.new('Waterhole web delivery');bpy.context.window.scene=scene
scene.render.engine='CYCLES';scene.cycles.samples=1
deps=bpy.context.evaluated_depsgraph_get()
# Evaluate in the source scene, preserving its visible authored meshes only.
bpy.context.window.scene=source;deps=bpy.context.evaluated_depsgraph_get()
copies=[]
for original in source.objects:
    if original.type=='MESH' and not original.hide_render:
        mesh=bpy.data.meshes.new_from_object(original.evaluated_get(deps),depsgraph=deps)
        mesh.transform(original.matrix_world)
        obj=bpy.data.objects.new(original.name+'_delivery',mesh);scene.collection.objects.link(obj)
        # Keep each source material's UV sampling independent of the new atlas UV.
        if mesh.uv_layers.active:mesh.uv_layers.active.name='SourceUV'
        else:mesh.uv_layers.new(name='SourceUV')
        copies.append(obj)
    elif original.type=='EMPTY':
        obj=original.copy();scene.collection.objects.link(obj)
bpy.context.window.scene=scene
for obj in copies:
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:continue
        nodes=mat.node_tree.nodes;links=mat.node_tree.links
        uv=nodes.get('Delivery source UV') or nodes.new('ShaderNodeUVMap');uv.name='Delivery source UV';uv.uv_map='SourceUV'
        for node in list(nodes):
            if node.type=='TEX_IMAGE' and not node.inputs['Vector'].is_linked:links.new(uv.outputs[0],node.inputs['Vector'])
            elif node.type=='TEX_COORD':
                for link in list(node.outputs['UV'].links):links.new(uv.outputs[0],link.to_socket)
bpy.ops.object.select_all(action='DESELECT')
for obj in copies:obj.select_set(True)
bpy.context.view_layer.objects.active=copies[0];bpy.ops.object.join();obj=bpy.context.object;obj.name='Waterhole'
bm=bmesh.new();bm.from_mesh(obj.data)
bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=.00001)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()
obj.data.uv_layers.new(name='AtlasUV');obj.data.uv_layers.active_index=1
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.006)
bpy.ops.object.mode_set(mode='OBJECT')
image=bpy.data.images.new('Waterhole_basecolor',width=2048,height=2048,alpha=False)
for mat in obj.data.materials:
    node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;mat.node_tree.nodes.active=node
scene.render.bake.use_pass_direct=False;scene.render.bake.use_pass_indirect=False;scene.render.bake.use_pass_color=True
scene.render.bake.margin=8
bpy.ops.object.bake(type='DIFFUSE')
image.filepath_raw=str(OUT/'waterhole-basecolor.png');image.file_format='PNG';image.save();image.pack()
mat=bpy.data.materials.new('M_Waterhole');mat.use_nodes=True
bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.85
tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image;mat.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
obj.data.materials.clear();obj.data.materials.append(mat)
for poly in obj.data.polygons:poly.material_index=0
obj.data.uv_layers.remove(obj.data.uv_layers['SourceUV']);obj.data.uv_layers.active.name='UVMap'
for group in list(obj.vertex_groups):obj.vertex_groups.remove(group)
sys.path.insert(0,str(Path.home()/'.claude/skills/blender-asset-qa/scripts'))
import qa_check
qa=qa_check.run(objects=[obj.name],profile='game')
(OUT/'waterhole-qa.json').write_text(json.dumps(qa,indent=2))
bpy.data.libraries.write(str(OUT/'waterhole-delivery.blend'),{scene},fake_user=True,compress=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(OUT/'waterhole.glb'),export_format='GLB',use_selection=True,use_active_scene=True,export_animations=False,export_extras=True)
print(json.dumps({'triangles':len(obj.data.polygons),'qa_errors':qa['errors'],'qa_warnings':qa['warnings']}))
