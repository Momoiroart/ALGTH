"""Original Lantern Isles prop family. Blender 4/5, no remote assets or textures.

blender -b -t 4 --factory-startup --python-exit-code 3 --python build_props.py --
  --out apps/web/src/features/auth/journey/assets/props-r3 --review REVIEW_DIR
Author in Z-up metres; glTF export converts to Y-up. Static geometry is merged
by material after the editable .blend milestone has been saved.
"""
import argparse, bpy, hashlib, json, math, random, sys
from pathlib import Path
from mathutils import Vector

ap=argparse.ArgumentParser();ap.add_argument('--out',required=True);ap.add_argument('--review',required=True)
ap.add_argument('--only',choices=['dock','meadow','garden','train','fog','beacon','station-library']);ap.add_argument('--render',action='store_true')
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(args.out);review=Path(args.review)
out.mkdir(parents=True,exist_ok=True);review.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
PALETTE={'ink':'344c57','stone':'8799a9','stone-light':'b9c7c2','grass':'8cba95','leaf':'4c8b77','leaf-light':'a5c87c',
 'wood':'c9905d','wood-light':'e6bb7e','bark':'795b51','gold':'dcac58','glow':'fff1b1','soil':'986f58',
 'furrow':'735448','teal':'548d91','teal-light':'7aadb0','cream':'f4e6c8','water':'7bafbf','foam':'d3e5d7',
 'coral':'dc8e79','flower':'e3afd0'}
M={}
for key,h in PALETTE.items():
 c=[int(h[i:i+2],16)/255 for i in (0,2,4)];c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
 m=bpy.data.materials.new(key);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.72
 if key=='gold':p.inputs['Metallic'].default_value=.18;p.inputs['Roughness'].default_value=.4
 if key=='glow':p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=.7
 M[key]=m

def finish(name,mat,scale=(1,1,1),bevel=0,smooth=False):
 o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(M[mat]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  mod=o.modifiers.new('rounded handmade edge','BEVEL');mod.width=bevel;mod.segments=1;bpy.ops.object.modifier_apply(modifier=mod.name)
 if smooth:
  for p in o.data.polygons:p.use_smooth=True
 return o

def box(name,p,s,mat='wood',bevel=.025):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);return finish(name,mat,s,min(bevel,min(s)*.3))
def sphere(name,p,s,mat='leaf',detail=2):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail,radius=1,location=p);return finish(name,mat,s,smooth=True)
def cyl(name,p,r,d,mat='wood',n=12,r2=None):
 bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=d,location=p)
 return finish(name,mat,smooth=True)
def rod(name,a,b,r,mat='bark',n=8):
 a,b=Vector(a),Vector(b);o=cyl(name,(a+b)/2,r,(b-a).length,mat,n);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def mesh(name,verts,faces,mat):
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.materials.append(M[mat]);data.update()
 o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);return o
def curve(name,points,r,mat='cream',cyclic=False):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=r;c.bevel_resolution=0
 s=c.splines.new('POLY');s.points.add(len(points)-1)
 for p,co in zip(s.points,points):p.co=(*co,1)
 s.use_cyclic_u=cyclic;o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);c.materials.append(M[mat])
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return bpy.context.object
def ring(name,p,r,t=.035,mat='gold',vertical=False,n=24):
 pts=[(p[0]+r*math.cos(i*math.tau/n),p[1]+(0 if vertical else r*math.sin(i*math.tau/n)),p[2]+(r*math.sin(i*math.tau/n) if vertical else 0)) for i in range(n)]
 return curve(name,pts,t,mat,True)
def leaf(name,p,s,angle=0,mat='leaf-light'):
 o=sphere(name,p,s,mat,1);o.rotation_euler=(0,.3,angle);return o
def flower(x,y,z,s=.12):
 for i in range(5):
  a=i*math.tau/5;sphere('flower-petal',(x+math.cos(a)*s*.7,y+math.sin(a)*s*.7,z),(s*.55,s*.55,s*.32),'flower',1)
 sphere('flower-heart',(x,y,z+.025),(s*.4,s*.4,s*.35),'gold',1)
def tree(x,y,s=1,fruit=False):
 rod('tree-root-trunk',(x,y,.2),(x+.08*s,y,1.62*s),.14*s)
 for a in (0,2.1,4.2):rod('visible-root',(x,y,.28),(x+math.cos(a)*.36*s,y+math.sin(a)*.36*s,.24),.08*s)
 for j,(dx,dy,z) in enumerate([(-.44,0,1.65),(.38,.13,1.86),(0,-.05,2.32)]):
  rod('branch',(x,y,.85*s),(x+dx*s,y+dy*s,z*s),.065*s)
  for k,(ox,oy,oz,sz) in enumerate([(0,0,0,.66),(-.32,.03,-.1,.44),(.23,-.18,.1,.48),(.05,.25,.24,.45)]):
   sphere('rounded-leaf-cluster',(x+(dx+ox)*s,y+(dy+oy)*s,(z+oz)*s),(sz*s,sz*.9*s,sz*.88*s),'leaf-light' if j==2 else 'leaf',2)
  if fruit and j<2:
   for k in range(3):sphere('hanging-longan',(x+(dx-.26+k*.18)*s,y+(dy-.42)*s,(z-.3)*s),(.10*s,.10*s,.11*s),'gold',2)
 for k in range(3):leaf('fallen-leaf',(x+.22+k*.12,y-.26,.26),(.12,.045,.02),k,'leaf-light')
def lantern(x,y,z,s=1):
 cyl('lantern-base',(x,y,z-.23*s),.21*s,.065*s,'gold',12)
 cyl('warm-lantern-core',(x,y,z),.145*s,.36*s,'glow',12)
 for i in range(4):
  a=math.pi/4+i*math.pi/2;rod('lantern-cage',(x+math.cos(a)*.19*s,y+math.sin(a)*.19*s,z-.21*s),(x+math.cos(a)*.19*s,y+math.sin(a)*.19*s,z+.22*s),.018*s,'ink',6)
 cyl('lantern-shoulder',(x,y,z+.23*s),.23*s,.1*s,'teal',12,r2=.12*s)
 sphere('lantern-finial',(x,y,z+.31*s),(.05*s,.05*s,.06*s),'gold',1)
 ring('lantern-handle',(x,y,z+.4*s),.1*s,.016*s,'ink',True,16)
def post(x,y,h=1.8):
 cyl('post-stone-socket',(x,y,.36),.18,.22,'stone',8)
 cyl('turned-lantern-post',(x,y,.35+h/2),.065,h,'bark',10,r2=.045)
 for z in [.5,h+.2]:cyl('post-collar',(x,y,z),.085,.07,'gold',10)
 curve('curled-hook',[(x,y,h+.3),(x+.13,y,h+.47),(x+.3,y,h+.46),(x+.4,y,h+.33),(x+.38,y,h+.2)],.035,'gold')
 lantern(x+.37,y,h-.09,.8)
def stone(x,y,z,s=.4):
 o=sphere('rounded-stepping-stone',(x,y,z),(s,s*.7,s*.3),'stone-light',2);o.rotation_euler.z=x+y
 sphere('moss-patch',(x+s*.15,y+s*.12,z+s*.25),(s*.65,s*.42,.025),'grass',1)
def shore(kind):
 n=64;shape=[1+.035*math.sin(i*.57)+.02*math.cos(i*1.13) for i in range(n)]
 for name,layers,mat in [('shelf',[(1.12,-.43),(1.07,-.16),(.985,.15)],'stone'),('sand',[(.99,.15),(.94,.22),(.86,.235)],'wood-light'),('grass',[(.87,.237),(0,.237)],'grass'),('foam',[(1.12,-.4),(1.15,-.4)],'foam')]:
  verts=[(math.cos(i*math.tau/n)*4.4*r*shape[i],math.sin(i*math.tau/n)*3.6*r*shape[i],z) for r,z in layers for i in range(n)]
  faces=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(layers)-1) for i in range(n)]
  mesh(kind+'-'+name,verts,faces,mat)
 rng=random.Random(24)
 for i in range(25):
  a=rng.random()*math.tau;r=rng.uniform(.79,.87);x=math.cos(a)*4.4*r;y=math.sin(a)*3.6*r
  if y<-1.5 and abs(x)<1.9:continue
  for j in range(3):
   h=rng.uniform(.12,.24);mesh('grass-blade',[(x+.06*j-.035,y,.24),(x+.06*j+.035,y,.24),(x+.06*j-.04,y+.025,.24+h)],[(0,1,2)],'leaf')
  if i%5==0:flower(x,y,.29,.09)
 for x,y in [(-3.65,-.5),(3.55,.4)]:
  stone(x,y,.12,.3)
  for i in range(3):rod('shore-reed',(x+i*.1,y,.08),(x+i*.12,y+.07,.5+i*.09),.016,'leaf',6)
def path(points):
 for i,(x,y) in enumerate(points):
  o=sphere('path-paver',(x,y,.27),(.37,.27,.065),'cream',2);o.rotation_euler.z=i*.6
def crate(x,y,z=.58,s=.7):
 box('crate-dark-inside',(x,y,z),(s*.9,s*.9,s*.88),'bark')
 for j in range(3):
  for sign in [-1,1]:
   box('crate-slat',(x,y+sign*s*.47,z+(j-1)*s*.29),(s,.055,s*.25),'wood-light')
   box('crate-end',(x+sign*s*.47,y,z+(j-1)*s*.29),(.055,s,s*.25),'wood')
 for dx in [-.4,.4]:
  for dy in [-.47,.47]:box('crate-corner',(x+dx*s,y+dy*s,z),(.08,.08,s),'bark')
def basket(x,y,z,s=.3,fruit=True):
 cyl('basket-shadow',(x,y,z+.10),s*.82,.22,'bark',16,r2=s)
 for j in range(3):ring('basket-woven-band',(x,y,z+.035+j*.08),s*(.84+j*.06),.027,'wood-light',n=16)
 for i in range(12):
  a=i*math.tau/12;rod('basket-upright',(x+math.cos(a)*s*.8,y+math.sin(a)*s*.8,z),(x+math.cos(a)*s,y+math.sin(a)*s,z+.24),.016,'wood',6)
 ring('basket-rim',(x,y,z+.25),s,.033,'wood-light',n=20)
 if fruit:
  for dx,dy,dz in [(-.12,0,0),(.11,-.04,0),(0,.12,0),(0,0,.15)]:
   sphere('longan',(x+dx,y+dy,z+.26+dz),(.11,.11,.115),'gold',2)
   leaf('longan-leaf',(x+dx+.07,y+dy,z+.36+dz),(.10,.036,.018),.4,'leaf')
def tiled_roof(x,y,z,w,d,h):
 # Rounded teal tiles sit above a continuous weatherproof slope. Adjacent
 # courses must not overlap on the same plane: the old +.06 length produced
 # coplanar faces and scratched/triangular seams in both renders and WebGL.
 length=math.hypot(w,h);rows=max(3,math.ceil(length/.7));count=max(4,round(d*2/.34))
 pitch=length/rows;tile_length=pitch-.024;tile_width=d*2/count-.018
 assert pitch-tile_length>=.023 and d*2/count-tile_width>=.017
 for sign in [-1,1]:
  slope=box('roof-slope',(x+sign*w/2,y,z+h/2),(math.sqrt(w*w+h*h),d*2,.10),'teal')
  slope.rotation_euler.y=sign*math.atan2(h,w)
  for row in range(rows):
   t=(row+.5)/rows;xx=x+sign*w*t;zz=z+h*(1-t)+.065
   for col in range(count):
    yy=y-d+(col+.5)*d*2/count
    o=box('separated-roof-tile',(xx,yy,zz),(tile_length,tile_width,.09),'teal-light' if (row+col)%4==0 else 'teal',.025)
    o.rotation_euler.y=sign*math.atan2(h,w)
  rod('eave-fascia',(x+sign*w,y-d-.06,z),(x+sign*w,y+d+.06,z),.07,'wood-light')
  for yy in [y-d,y+d]:rod('gable-trim',(x+sign*w,yy,z),(x,yy,z+h),.065,'cream')
 rod('rounded-ridge',(x,y-d-.08,z+h+.06),(x,y+d+.08,z+h+.06),.09,'gold')

def dock():
 shore('dock')
 for j in range(11):box('pier-board',(-1.32+j*.264,-3,.36),(.246,2.8,.17),'wood-light' if j%3==0 else 'wood')
 for yy in [-4,-2]:
  box('underdeck-crossbeam',(0,yy,.21),(3.2,.17,.2),'bark')
  for x in [-1.5,1.5]:
   cyl('pier-pile',(x,yy,.15),.14,1.3,'bark',12,r2=.12);cyl('pile-cap',(x,yy,.84),.18,.10,'wood-light',12)
   for i in range(3):ring('mooring-rope',(x,yy,.66+i*.035),.145,.02,'cream',n=16)
   for dx in [-.07,.07]:sphere('iron-bolt',(x+dx,yy-.125,.56),(.025,.015,.025),'ink',1)
 for x in [-1.5,1.5]:curve('sagging-safety-rope',[(x,-4+.2*i,.76-.23*math.sin(i*math.pi/10)) for i in range(11)],.025,'cream')
 for i in range(3):box('landing-step',(0,-1.65+i*.26,.32-i*.027),(2.6,.32,.12),'wood-light')
 for i in range(3):ring('coiled-rope',(.72,-3.55,.47+i*.017),.22-i*.043,.02,'cream',n=20)
 path([(0,-1),(-.15,-.4),(-.38,.2),(-.2,.8),(0,1.4)])
 tree(-2.65,1.35,1.04);tree(2.5,1.65,.86)
 crate(2.35,-.35);basket(2.25,-.35,.96,.25,False)
 post(-2,-1.35,1.75);post(2,-1.35,1.75)
 # A lifebuoy and tiny cleat make the pier read as a working landing.
 ring('life-ring',(-2.25,-.6,.76),.32,.085,'cream',True)
 box('life-ring-support',(-2.25,-.48,.69),(.10,.10,.88),'bark')
 rod('life-ring-hook',(-2.25,-.48,1.10),(-2.25,-.64,1.10),.025,'gold',6)
 for a in [0,math.pi]:sphere('life-ring-coral',(-2.25+.32*math.cos(a),-.6,.76+.32*math.sin(a)),(.105,.09,.14),'coral',1)
 rod('cleat',(.05,-3.7,.49),(.4,-3.7,.49),.045,'ink');rod('cleat-stem',(.225,-3.7,.4),(.225,-3.7,.5),.04,'ink')

def meadow():
 shore('meadow');tree(-2.8,1.4,1,True);tree(2.85,1.8,.82,True);tree(-3,-.95,.64,True)
 for x in [.4,2.45]:
  for y in [.45,1.8]:
   cyl('stall-foot',(x,y,.35),.12,.2,'stone',8);rod('stall-post',(x,y,.3),(x,y,2.1),.065)
 tiled_roof(1.42,1.18,2.02,1.22,.94,.57)
 for j in range(6):box('stall-front-board',(.55+j*.35,.47,.67),(.32,.10,.78),'wood-light' if j%2==0 else 'wood')
 box('stall-counter',(1.42,.46,1.06),(2.26,.76,.13),'wood-light')
 for z in [.4,.84]:box('back-shelf',(1.42,1.7,z),(2.15,.34,.09),'wood')
 basket(.84,.45,1.13,.27);basket(1.75,.46,1.13,.30)
 crate(2.56,.64,.57,.54);basket(2.6,.67,.87,.22)
 # Hanging scalloped valance, no texture text that blurs or needs translation.
 for j in range(9):
  sphere('awning-scallop',(.38+j*.26,.205,1.95),(.15,.065,.12),'cream' if j%2==0 else 'coral',1)
 box('fruit-sign',(1.42,.20,1.65),(.7,.08,.32),'teal')
 for x in [1.28,1.48]:sphere('sign-fruit',(x,.15,1.65),(.10,.025,.10),'gold',2)
 leaf('sign-leaf',(1.45,.135,1.77),(.09,.025,.04),.3)
 lantern(.43,.42,1.55,.68)
 path([(-.3,-2.6),(-.35,-2.05),(-.23,-1.5)])
 basket(-2.3,-.15,.25,.3);post(2.95,-1.2,1.6)

def garden():
 shore('garden')
 for i,row in enumerate([-.95,.25,1.45]):
  z=.3+i*.09;box('bed-soil',(0,row,z+.07),(3.94,.75,.15),'soil')
  for yy in [row-.44,row+.44]:
   box('bed-side-rail',(0,yy,z+.075),(4.14,.09,.25),'wood-light')
   for x in [-1.65,0,1.65]:sphere('bed-nail',(x,yy-.052,z+.10),(.018,.01,.018),'ink',1)
  for x in [-2.05,2.05]:
   box('bed-end-rail',(x,row,z+.075),(.11,.96,.25),'wood')
   for yy in [row-.43,row+.43]:box('bed-corner-cap',(x,yy,z+.23),(.18,.18,.085),'bark')
  # The middle remains open for runtime seedAt positions and planting feedback.
  for j in range(7):box('furrow',(j*.5-1.5,row,z+.16),(.035,.58,.018),'furrow',.005)
  for x in [-1.8,1.8]:
   for dy in [-.18,.18]:
    leaf('edge-crop-leaf',(x,row+dy,z+.29),(.17,.07,.11),-.6 if dy<0 else .6)
    leaf('edge-crop-leaf',(x-.05,row+dy,z+.28),(.07,.17,.10),.5,'leaf')
 tree(-2.9,1.85,.80);tree(2.82,1.85,.77)
 path([(0,-2.9),(.08,-2.38)])
 # Wheelbarrow and watering can at the perimeter, outside walk/seed path.
 box('potting-bench',(-2.8,.22,.8),(.7,1.1,.09),'wood-light')
 for yy in [-.2,.65]:
  for xx in [-3.05,-2.56]:rod('bench-leg',(xx,yy,.25),(xx,yy,.78),.045)
 for yy in [-.1,.32]:
  cyl('terracotta-pot',(-2.8,yy,.97),.16,.25,'coral',12,r2=.20);ring('pot-lip',(-2.8,yy,1.095),.2,.027,'wood-light',n=16)
  for k in range(3):leaf('potted-herb',(-2.8+math.cos(k*2)*.11,yy+math.sin(k*2)*.11,1.18),(.16,.06,.07),k*2)
 cyl('watering-can',(2.8,-.6,.53),.25,.48,'teal',16)
 cyl('watering-can-top',(2.8,-.6,.78),.24,.06,'teal-light',16,r2=.18)
 ring('can-handle',(3.05,-.6,.60),.26,.038,'gold',True,20)
 rod('can-spout',(2.62,-.6,.46),(2.29,-.6,.79),.06,'teal',10)
 o=cyl('sprinkler-head',(2.26,-.6,.81),.12,.06,'gold',12);o.rotation_euler.y=-.75
 rod('garden-fork-handle',(2.73,.4,.3),(2.65,.4,1.38),.035,'wood-light')
 box('fork-head',(2.73,.4,.38),(.3,.07,.09),'ink')
 for k in range(3):rod('fork-tine',(2.63+k*.10,.4,.38),(2.63+k*.10,.4,.22),.018,'ink',6)
 ring('fork-grip',(2.64,.4,1.48),.12,.026,'wood-light',True,16)
 post(-2.8,-1.9,1.3);post(2.8,-1.9,1.3)

def station():
 # Behind the moving train: GLB z=-1.45. Open front keeps Tao/vehicles visible.
 box('station-platform',(0,1.55,.4),(5.75,1.7,.34),'stone')
 for j in range(13):box('platform-paving',(-2.64+j*.44,1.55,.59),(.425,1.58,.06),'cream')
 box('platform-edge',(0,.70,.61),(5.85,.14,.12),'wood-light')
 for x in [-2.45,2.45]:
  for y in [.9,2.17]:
   cyl('column-socket',(x,y,.76),.16,.3,'stone-light',8);box('pavilion-post',(x,y,1.63),(.15,.15,1.72),'wood-light')
   box('capital',(x,y,2.43),(.3,.3,.15),'cream')
   for sign in [-1,1]:rod('curved-support',(x,y,2.12),(x+sign*.36,y,2.49),.055,'bark')
 tiled_roof(0,1.54,2.49,3.0,1.1,.67)
 # Double-sided central clock, open bench and luggage lockers.
 for y,sgn in [(.4,-1),(2.68,1)]:
  o=cyl('clock-housing',(0,y,2.50),.32,.11,'gold',24);o.rotation_euler.x=math.pi/2
  o=cyl('clock-enamel',(0,y+sgn*.066,2.50),.27,.02,'cream',24);o.rotation_euler.x=math.pi/2
  for k in range(12):
   a=k*math.tau/12;sphere('clock-hour-dot',(.22*math.sin(a),y+sgn*.083,2.5+.22*math.cos(a)),(.014,.008,.014),'ink',1)
  rod('clock-minute',(0,y+sgn*.09,2.5),(0,y+sgn*.09,2.68),.012,'ink',6)
  rod('clock-hour',(0,y+sgn*.092,2.5),(.13,y+sgn*.092,2.45),.018,'ink',6)
 for j in range(3):box('bench-seat-slat',(-.15,1.85+j*.13,.97),(1.5,.105,.08),'wood')
 for j in range(2):box('bench-back-slat',(-.15,2.17,1.14+j*.15),(1.5,.08,.105),'wood-light')
 for x in [-.72,.42]:
  rod('bench-leg',(x,1.9,.62),(x,1.9,1.01),.045,'ink');rod('bench-back-support',(x,2.2,.62),(x,2.2,1.4),.04,'ink')
 for x,y,z in [(-1.7,1.7,.86),(1.75,1.7,.84)]:
  box('rounded-travel-trunk',(x,y,z),(.66,.43,.45),'coral' if x<0 else 'teal',.06)
  for dx in [-.23,.23]:box('luggage-strap',(x+dx,y-.222,z),(.06,.018,.46),'wood-light')
  ring('luggage-handle',(x,y,z+.27),.10,.021,'bark',True,16)
 for x in [-2.43,2.43]:lantern(x,1.45,2.07,.72)

def train():
 shore('train');station()
 for j in range(20):box('track-sleeper',(-4.25+j*.45,-.45,.35),(.19,1.06,.13),'bark')
 for y in [-.81,-.09]:
  box('rail',(0,y,.465),(8.95,.075,.13),'ink')
  box('rail-polished-top',(0,y,.535),(8.95,.10,.025),'stone-light',.006)
  for j in range(10):box('rail-chair',(-4.05+j*.9,y,.39),(.16,.20,.035),'gold',.006)
 tree(-3.3,1.6,.68);tree(3.3,1.8,.72)
 path([(-1,-2.45),(-1.8,-1.98),(-2.4,-1.5)])
 post(3.15,-1.6,1.6)

def fog():
 shore('fog');tree(-2.85,1.45,1);tree(2.8,1.9,.85)
 pts=[(-.2,-3),(-.4,-2),(.2,-1),(.1,0),(-.3,1),(.1,2),(.4,3)]
 verts=[]
 for x,y in pts:verts.extend([(x-.64,y,.245),(x+.64,y,.245)])
 mesh('quiet-stream',verts,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(len(pts)-1)],'water')
 for i in range(8):stone(.25*math.sin(i*1.5),-2.65+i*.73,.33,.38)
 for x,y,z,s in [(-2.2,.9,.51,.8),(2.1,1.2,.66,.9),(-2.7,-.1,.42,.55)]:
  rock=sphere('weathered-boulder',(x,y,z),(s,s*.7,z),'stone',2)
  verts=[(x+v.co.x*1.018,y+v.co.y*1.018,z+v.co.z*1.018) for v in rock.data.vertices]
  faces=[list(p.vertices) for p in rock.data.polygons if sum(rock.data.vertices[i].co.z for i in p.vertices)/len(p.vertices)>z*.38]
  moss=mesh('surface-following-moss',verts,faces,'leaf')
  for p in moss.data.polygons:p.use_smooth=True
  for k in range(2):
   xx=x+s*.6+k*.13;yy=y-s*.55;rod('mushroom-stem',(xx,yy,.25),(xx,yy,.5+k*.07),.03,'cream')
   sphere('mushroom-cap',(xx,yy,.5+k*.07),(.15,.13,.075),'coral',2)
 for x,y in [(-1.9,-1.5),(1.75,.4)]:
  cyl('wayfinder-stone',(x,y,.57),.3,.66,'stone',8,r2=.23);lantern(x,y,1.16,.9)
  ring('stone-collar',(x,y,.8),.26,.035,'gold',n=16)
 # Edge fern fans stay away from the Mok face and central hold feedback.
 for x,y in [(-2.9,-1.2),(2.8,-.5)]:
  for i in range(5):
   a=i*.5;leaf('fern-frond',(x+math.cos(a)*.12,y+math.sin(a)*.15,.48),(.08,.34,.08),a,'leaf-light')

def beacon():
 shore('beacon');x,y=.65,1
 cyl('lighthouse-foot',(x,y,.43),.91,.38,'stone',20)
 for j in range(5):
  z=.83+j*.47;r=.64-j*.035;cyl('tapered-tower',(x,y,z),r,.47,'cream' if j%2==0 else 'teal',20,r2=r-.035)
  ring('tower-seam',(x,y,z+.22),r-.026,.025,'wood-light',n=24)
 for z in [1.14,2.03]:
  box('window-frame',(x,y-.60+(z-1)*.07,z),(.34,.07,.43),'gold',.07)
  box('blue-window',(x,y-.643+(z-1)*.07,z),(.24,.035,.31),'ink',.05)
  box('window-mullion',(x,y-.668+(z-1)*.07,z),(.028,.025,.3),'cream',.005)
 cyl('balcony-deck',(x,y,3.02),.91,.12,'gold',24)
 cyl('beacon-glass-core',(x,y,3.43),.39,.69,'glow',16)
 for i in range(8):
  a=i*math.tau/8;xx=x+math.cos(a)*.64;yy=y+math.sin(a)*.64
  rod('beacon-window-post',(xx,yy,3.1),(xx,yy,3.79),.035,'ink')
  rod('balcony-baluster',(x+math.cos(a)*.84,y+math.sin(a)*.84,3.08),(x+math.cos(a)*.84,y+math.sin(a)*.84,3.39),.021,'gold',6)
 ring('balcony-railing',(x,y,3.4),.84,.035,'gold',n=32)
 cyl('beacon-cornice',(x,y,3.81),.77,.10,'cream',24)
 cyl('conical-copper-roof',(x,y,4.11),.91,.55,'teal',24,r2=.08)
 for i in range(12):
  a=i*math.tau/12;rod('roof-standing-seam',(x+math.cos(a)*.86,y+math.sin(a)*.86,3.87),(x+math.cos(a)*.09,y+math.sin(a)*.09,4.39),.014,'teal-light',6)
 sphere('roof-finial',(x,y,4.44),(.095,.095,.12),'gold',2)
 rod('weather-vane-mast',(x,y,4.45),(x,y,4.85),.025,'gold');rod('weather-vane-arrow',(x-.25,y,4.74),(x+.28,y,4.74),.024,'gold')
 mesh('vane-tail',[(x-.25,y,4.62),(x-.25,y,4.84),(x-.03,y,4.74)],[(0,1,2)],'coral')
 box('keeper-cottage',(-1.65,1.15,.87),(1.65,1.42,1.25),'cream',.08)
 for z in [.4,.66,.92,1.18]:box('cottage-clapboard',(-1.65,.421,z),(1.65,.035,.045),'wood-light',.009)
 tiled_roof(-1.65,1.15,1.48,1.0,.91,.52)
 box('door-frame',(-1.65,.395,.79),(.58,.08,1.03),'wood-light',.07)
 box('cottage-door',(-1.65,.344,.76),(.44,.035,.90),'teal',.055)
 sphere('door-knob',(-1.50,.31,.75),(.033,.025,.033),'gold',2)
 for xx in [-2.18,-1.11]:
  box('cottage-window',(xx,.378,1.04),(.28,.06,.34),'teal-light',.035)
  box('window-cross',(xx,.34,1.04),(.028,.018,.32),'cream',.005)
 box('doorstep',(-1.65,.08,.30),(.83,.52,.12),'stone-light')
 for i in range(4):stone(.65-i*.19,-.17-i*.33,.30,.3)
 path([(-.2,-2.6),(-.35,-2),(-.4,-1.4)])
 tree(-2.9,-.65,.63);tree(2.8,1.7,.72);post(2.65,-1.1,1.45)

def painted_material():
 painted=bpy.data.materials.get('painted-props') or bpy.data.materials.new('painted-props');painted.use_nodes=True
 shader=painted.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.75
 if not painted.node_tree.nodes.get('Vertex Color'):
  attr=painted.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Color';painted.node_tree.links.new(attr.outputs['Color'],shader.inputs['Base Color'])
 return painted

def vertex_paint(o,painted):
 col=o.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER');rgba=o.data.materials[0].diffuse_color
 for loop in col.data:loop.color=rgba
 o.data.materials.clear();o.data.materials.append(painted)

def station_library():
 # One mesh per public library part, shared white vertex-colour material.
 painted=painted_material()
 def part(name,make):
  old=set(bpy.context.scene.objects);make();objects=[o for o in bpy.context.scene.objects if o not in old and o.type=='MESH']
  for o in objects:vertex_paint(o,painted)
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();bpy.context.object.name=name
  bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 def building():
  box('station-walls',(0,0,1.10),(2.9,1.65,2),'cream',.09)
  for z in [.3,.58,.86,1.14,1.42,1.70]:box('siding',(0,-.84,z),(2.9,.04,.045),'wood-light',.01)
  tiled_roof(0,0,2.14,1.72,1.04,.65)
  box('entry-frame',(0,-.87,.96),(.72,.10,1.56),'wood-light',.09)
  box('entry-door',(0,-.935,.93),(.55,.035,1.43),'teal',.07)
  sphere('door-knob',(.17,-.967,.92),(.033,.025,.033),'gold',2)
  for x in [-.95,.95]:
   box('window-trim',(x,-.89,1.35),(.69,.13,.78),'wood-light',.07)
   box('window',(x,-.967,1.35),(.55,.035,.64),'teal-light',.05)
   for dx in [-.14,.14]:box('window-upright',(x+dx,-.995,1.35),(.035,.025,.63),'cream',.008)
   box('window-crossbar',(x,-.995,1.35),(.55,.025,.035),'cream',.008)
   box('flower-box',(x,-1.03,.9),(.73,.3,.24),'wood')
   for j in range(3):leaf('planter-leaf',(x-.22+j*.22,-1.05,1.10),(.16,.10,.10),j,'leaf')
   flower(x,-1.1,1.18,.08)
  box('doorstep',(0,-1.12,.17),(1.1,.6,.17),'stone-light')
  lantern(1.15,-.92,1.91,.65)
 def canopy():
  tiled_roof(0,0,1.95,1.6,.87,.48)
  for x in [-1.29,1.29]:
   for y in [-.6,.6]:
    box('canopy-post',(x,y,1.04),(.12,.12,1.93),'wood-light');box('post-foot',(x,y,.15),(.24,.24,.24),'stone-light')
    for s in [-1,1]:rod('canopy-brace',(x,y,1.6),(x+s*.3,y,1.94),.04,'bark')
  for x in [-1.28,1.28]:lantern(x,0,1.62,.65)
 def detector():
  for x in [-.88,.88]:
   box('gate-foot',(x,0,.12),(.3,.45,.24),'stone')
   box('gate-upright',(x,0,1.1),(.18,.22,2.03),'teal',.07)
   for z in [.45,1.55]:box('gate-collar',(x,0,z),(.23,.27,.10),'gold')
  box('gate-crossbar',(0,0,2.07),(1.95,.30,.30),'teal',.10)
  box('inspection-medallion',(0,-.18,2.07),(.6,.05,.21),'cream',.055)
  for x in [-.13,.13]:sphere('inspection-lamp',(x,-.224,2.07),(.06,.03,.06),'gold',2)
 def plants():
  tree(0,0,.65,True)
  for x,y in [(-.58,-.15),(.43,-.3)]:
   sphere('shrub',(x,y,.28),(.38,.29,.24),'leaf-light',2);flower(x,y,.45,.09)
 def signal():
  cyl('signal-foot',(0,0,.10),.22,.2,'stone',12);cyl('signal-post',(0,0,.93),.055,1.8,'ink',10)
  box('signal-housing',(0,0,1.55),(.39,.25,.82),'teal',.09)
  for z,mat in [(1.31,'coral'),(1.56,'gold'),(1.8,'leaf-light')]:
   o=cyl('signal-bezel',(0,-.16,z),.13,.08,'ink',16);o.rotation_euler.x=math.pi/2
   o=cyl('signal-lens',(0,-.21,z),.095,.025,mat,16);o.rotation_euler.x=math.pi/2
   box('signal-visor',(0,-.20,z+.125),(.3,.24,.045),'gold')
 for name,make in [('station-building',building),('canopy',canopy),('detector',detector),('plants',plants),('signal',signal)]:part(name,make)

def render(name):
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True
 scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True
 scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.world.use_nodes=True
 scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.65,.76,.88,1)
 scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
 target=Vector((0,0,1.1))
 for p,power,size in [((-4,-6,9),400,7),((5,-2,5),180,6),((0,5,8),400,5)]:
  bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=11.8
 for label,az,el in [('reference',-45,55),('side',0,12),('opposite',225,35),('top',-90,88),('map',-55,38)]:
  if label=='map':scene.render.resolution_x=1024;scene.render.resolution_y=1024
  a,e=math.radians(az),math.radians(el);cam.location=target+Vector((math.cos(e)*math.cos(a),math.cos(e)*math.sin(a),math.sin(e)))*20
  cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(review/name/(label+'.png'));bpy.ops.render.render(write_still=True)

reports=json.loads((out/'manifest.json').read_text())['assets'] if args.only and (out/'manifest.json').exists() else {}
for name in ([args.only] if args.only else ['dock','meadow','garden','train','fog','beacon','station-library']):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 globals()[name.replace('-','_')]();(review/name).mkdir(exist_ok=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(review/name/(name+'-authored.blend')),compress=True)
 # Editable object names live in .blend. Two runtime draws retain the whole
 # palette and glowing lanterns without one draw per paint colour.
 if name!='station-library':
  painted=painted_material()
  for o in list(bpy.context.scene.objects):
   if o.type=='MESH' and o.data.materials[0]!=M['glow']:vertex_paint(o,painted)
 for key,mat in ([] if name=='station-library' else [('painted',painted),('glow',M['glow'])]):
  objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mat]
  if not objects:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0]
  if len(objects)>1:bpy.ops.object.join()
  bpy.context.object.name=name+'-'+key
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.context.view_layer.update()
 parts=[o for o in bpy.context.scene.objects if o.type=='MESH'];triangles=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in parts)
 assert triangles<26000,(name,triangles)
 points=[o.matrix_world@Vector(c) for o in parts for c in o.bound_box]
 bounds=[[round((min if side==0 else max)(p[i] for p in points),4) for i in range(3)] for side in range(2)]
 bpy.ops.object.select_all(action='SELECT');file=out/(name+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_texcoords=False)
 assert file.stat().st_size<3_500_000,(name,file.stat().st_size)
 reports[name]={'file':file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'bytes':file.stat().st_size,'triangles':triangles,'blender_bounds':bounds,'materials':[o.data.materials[0].name for o in parts],'textures':0}
 (review/name/'inspection.json').write_text(json.dumps(reports[name],indent=2))
 (out/'manifest.json').write_text(json.dumps({'author':'Original local Blender authored Lantern Isles prop rework','source':'platform/scripts/art/props-r3/build_props.py','axes':'Y-up GLB, metres; Blender bounds reported Z-up','license':'Project-original, no external assets','assets':reports},indent=2))
 print('PROP_COMPLETE',json.dumps(reports[name]),flush=True)
 if args.render:render(name)
print('PROPS_R3_COMPLETE',flush=True)
