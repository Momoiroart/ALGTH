"""Authored Waterhole terrain study. Fixed contours, no scatter or landscape noise."""
import bpy, importlib.util
from pathlib import Path
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari_shapes',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
a.OUT=HERE.parents[2]/'art'/'waterhole-revision';a.OUT.mkdir(parents=True,exist_ok=True)

def build():
    m=a.Model('Waterhole R2 terrain study')
    def mesh(name,verts,faces,color):
        data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
        obj=bpy.data.objects.new(name,data);m.scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
        return m.finish(obj,name,color,smooth=False)
    def shelf(name,outline,depth,color,top=True):
        n=len(outline);vs=outline+[(x*.96,y*.96,z-depth) for x,y,z in outline]
        faces=([tuple(range(n))] if top else [])+[tuple(reversed(range(n,2*n)))]
        faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        return mesh(name,vs,faces,color)
    # Uneven silhouette, two shelves and an inset basin; the central crossing stays clear.
    outline=[(-4.8,-2,.26),(-3.8,-3.3,.24),(-1.4,-3.7,.22),(1.4,-3.5,.23),(3.8,-2.7,.25),(4.8,-.8,.33),(4.5,1.5,.6),(2.9,3.1,.75),(.5,3.7,.9),(-2.1,3.4,1.05),(-4.1,2.1,.85),(-4.9,.1,.45)]
    shelf('Eroded lower limestone strata',[(x*1.015,y*1.015,z-.22) for x,y,z in outline],.9,'rock',False)
    shelf('Ochre irregular rim',outline,.8,'earth',False)
    bank=[(1.1,-.9,.34),(1.3,-1.5,.34),(1.9,-1.85,.34),(2.7,-1.9,.34),(3.7,-1.5,.34),(4,-.7,.34),(3.8,.25,.34),(3.3,.65,.34),(2.5,.8,.34),(1.8,.6,.34),(1.2,.2,.34),(1,-.3,.34)]
    mesh('Terrain slopes into basin',outline+bank,[(i,(i+1)%12,(i+1)%12+12,i+12) for i in range(12)],'sand')
    shelf('Raised ranger ledge',[(-4,1,.66),(-2.7,.65,.65),(-1.2,1.5,.78),(-1.1,2.8,1.08),(-2.7,3.1,1.08),(-4,2,.85)],.28,'earth')
    wet=[(2.5+(x-2.5)*.78,-.6+(y+.6)*.77,.25) for x,y,z in bank]
    mesh('Muddy sloped shoreline',bank+wet,[(i,(i+1)%12,(i+1)%12+12,i+12) for i in range(12)],'umber')
    shelf('Still turquoise water',wet,.035,'water')
    # Layered outcrop: individually drawn silhouettes, rather than spherical boulders.
    for name,poly,z in [
      ('Lion foot',[(-.4,2.2),(1.2,2.15),(1.65,2.7),(1.1,3.3),(-.55,3.2),(-.9,2.7)],1.0),
      ('Lion middle',[(-.35,2.35),(.9,2.3),(1.4,2.8),(.9,3.2),(-.45,3.1),(-.65,2.7)],1.42),
      ('Lion lookout',[(-.6,2.4),(1.4,2.35),(1.65,2.7),(.85,3),(-.65,2.95),(-.85,2.7)],1.8)]:
        shelf(name,[(x,y,z) for x,y in poly],.36,'rock')
    # Broad walking stones create an intentional foreground-to-ranger route.
    for x,y,z,ang in [(-.9,-2.8,.31,0),(-1.15,-2.2,.34,.12),(-1.3,-1.55,.37,-.1),(-1.45,-.85,.44,.1),(-1.7,-.12,.51,0),(-2,.55,.64,.15)]:
        m.box('Worn crossing stone',(x,y,z),(.65,.40,.12),'rock',bevel=.09,rotation=(0,0,ang))
    # Ranger shelter, individual planks and rafters, with an open sightline to the basin.
    for x in [-3.6,-2.3]:
        for y in [1.35,2.6]:
            m.box('Shelter timber post',(x,y,1.55),(.11,.11,1.55),'umber',bevel=.025)
            for zz in [1.2,2.12]:
                m.tube('Post rope binding',[(x-.065,y-.065,zz),(x+.065,y-.065,zz),(x+.065,y+.065,zz),(x-.065,y+.065,zz),(x-.065,y-.065,zz)],.013,'cream')
    for i in range(9):
        m.box('Roof overlapping timber',(-3.65+i*.18,1.98,2.36),(.20,1.68,.075),'leaf',bevel=.025,rotation=(.10,0,0))
    for x in [-3.55,-2.9,-2.35]:
        m.box('Roof visible cross beam',(x,1.98,2.25),(.09,1.65,.10),'umber',bevel=.018)
    for i in range(6):
        m.box('Ranger desk plank',(-2.95,1.7+i*.10,1.35),(1.03,.095,.06),'earth',bevel=.015)
    for x in [-3.36,-2.55]:
        m.box('Desk leg',(x,1.95,1.11),(.09,.43,.48),'umber',bevel=.02)
    m.box('Field radio',(-3.2,2,1.50),(.25,.17,.23),'deep',bevel=.035)
    m.tube('Radio aerial',[(-3.3,2,1.6),(-3.33,2,1.97)],.012,'ink')
    m.box('Field notebook',(-2.8,1.9,1.40),(.30,.25,.025),'page',bevel=.01)
    # Deliberately positioned twisting acacias; broad canopy silhouettes.
    for x,y,z,size in [(-4,.2,.61,1),(3.6,1.65,.7,.8)]:
        m.tube('Acacia twisting trunk',[(x,y,z),(x+.12,y,z+.5*size),(x-.12,y+.08,z+1.05*size),(x+.18,y,z+1.55*size)],.095*size,'umber')
        for dx,dy,dz in [(-.55,-.15,1.65),(.55,.05,1.8),(.05,.4,1.92)]:
            m.tube('Acacia fork',[(x-.12,y+.08,z+size),(x+dx*.6,y+dy*.6,z+1.4*size),(x+dx,y+dy,z+dz*size)],.045*size,'umber')
            m.profile('Flat crown silhouette',[(z+(dz-.12)*size,.15,.14,x+dx,y+dy),(z+dz*size,.60*size,.42*size,x+dx,y+dy),(z+(dz+.15)*size,.44*size,.32*size,x+dx+.05,y+dy),(z+(dz+.20)*size,.12,.10,x+dx+.07,y+dy)],'leaf',segments=12)
    # Reed clusters mark the far shore without blocking the teaching stage.
    for x,y in [(3.5,.25),(3.7,-.1),(1.4,-.3)]:
        for dx,dy,h in [(-.08,0,.36),(.02,.05,.48),(.10,-.03,.3)]:
            m.tube('Shore reed',[(x+dx,y+dy,.34),(x+dx+.03,y+dy,.34+h)],.012,'grass')
            m.oval('Reed seed head',(x+dx+.03,y+dy,.34+h),(.025,.025,.075),'umber',segments=8,rings=5)
    a.setup_inspection(m.scene,(0,0,.4),15,12)
    a.inspection_angle(m.scene,305,38,(0,0,.4),15)
    m.scene.cycles.samples=24;m.scene.cycles.use_denoising=True
    bpy.data.libraries.write(str(a.OUT/'waterhole-terrain-study.blend'),{m.scene},fake_user=True,compress=True)
    bpy.app.driver_namespace['waterhole_r2']=m
    return m

if __name__=='__main__':
    m=build()
