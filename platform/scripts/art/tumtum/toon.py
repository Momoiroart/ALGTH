"""P2 49: master's straw details and render-only dark toon lines.

Applied to the saved editable milestone, preserving the rig and all clip keys.
No generated geometry, image texture, paid service, or runtime decoder.
"""
import bpy, bmesh, math
from mathutils import Vector


def apply(body, rig, scene):
    # The original dome has coincident pole vertices. Weld that zero-area seam:
    # otherwise Freestyle can outline an invisible degenerate triangle at the top.
    bm = bmesh.new(); bm.from_mesh(body.data)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.000001)
    bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=.0000001)
    bm.to_mesh(body.data); bm.free(); body.data.update()
    if not body.get('master_hat_details'):
        # Recolour only the existing brim's outside wall, not the crown/green band.
        trim = body.data.materials.find('trim')
        hat = body.data.materials.find('hat')
        for face in body.data.polygons:
            points = [body.data.vertices[i].co for i in face.vertices]
            middle = sum(points, Vector()) / len(points)
            if face.material_index == hat and .785 < middle.z < .827 and (
                middle.x ** 2 + ((middle.y + .01) / .78) ** 2 > .405 ** 2
            ):
                face.material_index = trim
        # Three slim straw strokes follow the actual crown, like the SVG master.
        verts, faces = [], []
        for theta in [-math.pi / 2 - .7, -math.pi / 2, -math.pi / 2 + .7]:
            offset = len(verts)
            for step in range(9):
                phi = .33 + step / 8 * .76
                for edge in [-.014, .014]:
                    a = theta + edge
                    verts.append((.232 * math.cos(phi) * math.cos(a),
                                  -.01 + .192 * math.cos(phi) * math.sin(a),
                                  .807 + .247 * math.sin(phi)))
            for step in range(8):
                j = offset + step * 2
                faces.append((j, j + 1, j + 3, j + 2))
        mesh = bpy.data.meshes.new('Original straw crown strokes')
        mesh.from_pydata(verts, [], faces); mesh.update()
        strokes = bpy.data.objects.new('Original straw crown strokes', mesh)
        bpy.context.collection.objects.link(strokes)
        mat = bpy.data.materials.get('straw') or bpy.data.materials.new('straw')
        mat.use_nodes = True
        rgb = [int('c69e58'[i:i+2], 16) / 255 for i in (0, 2, 4)]
        linear = tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb)
        mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*linear, 1)
        mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .82
        mat.diffuse_color = (*linear, 1)
        strokes.data.materials.append(mat)
        group = strokes.vertex_groups.new(name='Head')
        group.add(list(range(len(mesh.vertices))), 1, 'REPLACE')
        bpy.ops.object.select_all(action='DESELECT')
        body.select_set(True); strokes.select_set(True)
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.join()
        body['master_hat_details'] = True
    # Freestyle outlines are baked only into sprites; GLB stays lean.
    scene.render.use_freestyle = True
    scene.render.line_thickness_mode = 'ABSOLUTE'
    settings = scene.view_layers[0].freestyle_settings
    line = settings.linesets[0] if settings.linesets else settings.linesets.new('Master outline')
    line.name = 'Master outline'
    line.select_silhouette = True
    line.select_border = True
    line.select_crease = False
    line.select_material_boundary = True
    # Freestyle uses scene-linear colour too; unconverted sRGB renders washed out.
    rgb = (113 / 255, 83 / 255, 72 / 255)
    line.linestyle.color = tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb)
    line.linestyle.thickness = 1.35
    line.linestyle.caps = 'ROUND'
    scene['sprite_style'] = 'Freestyle master #715348 outline; original crown strokes and dark brim'
