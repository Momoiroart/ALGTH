"""Reuse our saved closed guest gables in the matching original lesson building."""
from pathlib import Path
import bpy
from mathutils import Matrix, Vector
folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
source=bpy.data.scenes['POSN Train R12 Corrected Authoring'];bpy.context.window.scene=source
bpy.data.libraries.write(str(folder/'posn-train-before-gables.blend'),{source},fake_user=True,compress=True)
with bpy.data.libraries.load(str(folder/'guest-train-authored.blend'),link=False) as (library,loaded):
    loaded.scenes=['Guest Train R12 Authoring']
guest=loaded.scenes[0]
for side in ['front','rear']:
    name='lesson-house-'+side+'-gable'
    if name in source.objects:bpy.data.objects.remove(source.objects[name],do_unlink=True)
    original=next(o for o in guest.objects if o.name.startswith('guest-house-'+side+'-gable'))
    obj=original.copy();obj.data=original.data.copy();obj.name=name;obj.parent=None;obj.matrix_world=Matrix.Identity(4)
    # Guest architecture is original station scaled .78 and centered (-1.7,2,.31).
    # Return the same solid closed panels to lesson station center (2.9,3.7,0).
    for vertex in obj.data.vertices:
        p=original.matrix_world@vertex.co
        vertex.co=Vector(((p.x+1.7)/.78+2.9,(p.y-2)/.78+3.7,(p.z-.31)/.78))
    # Lesson roof has a wider shallow pitch than the guest's first triangular insert.
    # Follow the measured eave/ridge profile so light cannot pass around its shoulders.
    ys=[min(v.co.y for v in obj.data.vertices),max(v.co.y for v in obj.data.vertices)]
    profile=[(1.18,2.2),(.86,2.5),(2.9,3.33),(4.94,2.5),(4.62,2.2)]
    verts=[(x,y,z) for y in ys for x,z in profile]
    mesh=bpy.data.meshes.new(name+' fitted solid')
    mesh.from_pydata(verts,[],[(4,3,2,1,0),(5,6,7,8,9)]+[(j,(j+1)%5,(j+1)%5+5,j+5) for j in range(5)])
    mesh.materials.append(obj.data.materials[0]);obj.data=mesh
    source.collection.objects.link(obj)
bpy.context.window.scene=source
bpy.data.libraries.write(str(folder/'posn-train-final-authored.blend'),{source},fake_user=True,compress=True)
print('Saved two matching solid native lesson gables; roof/camera/actors unchanged')
