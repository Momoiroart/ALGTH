"""Fixed drawn contours for the Waterhole landform, not a noise landscape."""
import bpy,math

def replace_land(scene,m):
    old=next(o for o in scene.objects if o.name.startswith('Terrain slopes into basin'))
    soil=old.data.materials[0]
    for obj in list(scene.objects):
        if obj.name.startswith(('Terrain slopes into basin','Eroded lower limestone','Ochre irregular rim','Muddy sloped shoreline','Still turquoise water')):
            scene.collection.objects.unlink(obj)
    # Counter-clockwise from the west shoulder. Unequal bays and protrusions.
    outer=[(-4.75,-.8,.42),(-4.55,-1.65,.34),(-4.0,-2.1,.31),(-3.8,-2.8,.27),
      (-2.8,-3.2,.24),(-1.8,-3.6,.23),(-.8,-3.45,.25),(.1,-3.6,.29),
      (1.05,-3.25,.32),(1.9,-3.45,.29),(2.8,-3.05,.30),(3.65,-2.55,.33),
      (4.35,-1.65,.39),(4.62,-.7,.43),(4.30,.05,.52),(4.55,.85,.65),
      (4.1,1.6,.74),(3.35,2.0,.86),(2.8,2.85,1.05),(1.75,3.15,1.30),
      (.8,3.5,1.45),(-.3,3.25,1.25),(-1.1,3.5,1.20),(-2.0,3.1,1.12),
      (-3.0,3.25,1.0),(-3.75,2.6,.91),(-4.2,1.7,.75),(-4.6,.9,.56)]
    # A narrow western drinking inlet and two unequal eastern coves.
    bank=[(1.02,-.65,.34),(1.13,-1.05,.33),(1.35,-1.32,.32),(1.52,-1.63,.31),
      (1.95,-1.74,.32),(2.25,-1.61,.33),(2.65,-1.8,.32),(3.05,-1.7,.33),
      (3.32,-1.44,.34),(3.65,-1.32,.35),(3.88,-.96,.34),(3.75,-.62,.33),
      (3.9,-.26,.34),(3.67,.02,.35),(3.63,.38,.36),(3.28,.58,.35),
      (2.94,.49,.34),(2.68,.76,.35),(2.3,.64,.34),(1.98,.7,.35),
      (1.7,.46,.34),(1.42,.52,.35),(1.21,.26,.34),(1.32,.04,.33),
      (1.10,-.12,.32),(.92,-.25,.33),(.90,-.40,.34),(.96,-.53,.34)]
    def soften(points):
        result=[];n=len(points)
        for i in range(n):
            p0,p1,p2,p3=[points[j%n] for j in [i-1,i,i+1,i+2]]
            for t in [0,.25,.5,.75]:
                result.append(tuple(.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t*t*t) for k in range(3)))
        return result
    outer,bank=soften(outer),soften(bank);n=len(outer)
    def mesh(name,verts,faces,color,smooth=True):
        data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
        ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob)
        bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
        return m.finish(ob,name,color,smooth=smooth)
    def strips(rings):
        return [(r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i) for r in range(rings-1) for i in range(n)]
    # The variable-width shelves taper below the grassy soil, so there is no
    # vertical extruded plate. Their folds follow the manually drawn perimeter.
    verts=[]
    for scale,depth in [(1,0),(1.012,.15),(.98,.42),(.90,.72),(.82,.95)]:
        verts.extend((x*scale,y*scale,z-depth) for x,y,z in outer)
    cliff=mesh('Sculpted sloping sandstone',verts,strips(5)+[tuple(reversed(range(4*n,5*n)))],'rock')
    # Mud-facing terrain follows a handful of sculpted contour rows.
    verts=[]
    for t in [0,.22,.52,.78,1]:
        for out,inside in zip(outer,bank):
            verts.append(tuple((1-t)*out[k]+t*inside[k] for k in range(3)))
    terrain=mesh('Terrain slopes into basin',verts,strips(5),'sand')
    terrain.data.materials.clear();terrain.data.materials.append(soil)
    for loop in terrain.data.loops:
        co=terrain.data.vertices[loop.vertex_index].co;terrain.data.uv_layers.active.data[loop.index].uv=(co.x/3,co.y/3)
    wet=[(2.4+(x-2.4)*.88,-.55+(y+.55)*.87,.25) for x,y,z in bank]
    mid=[((x+wx)*.5,(y+wy)*.5,.275) for (x,y,z),(wx,wy,wz) in zip(bank,wet)]
    mesh('Organic wet clay bank',bank+mid+wet,strips(3),'earth')
    mesh('Waterhole inset water',wet,[tuple(range(n))],'water',False)
    return terrain
