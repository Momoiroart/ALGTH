"""Three authored meerkat silhouettes. Design candidates, not runtime assets.

Run with Blender --background --python this_file. Nana is never opened/written.
"""
import importlib.util
from pathlib import Path
import bpy

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('first_look', HERE / 'author_first_look.py')
a = importlib.util.module_from_spec(spec)
spec.loader.exec_module(a)
a.OUT = HERE.parents[2] / 'art' / 'safari-pong-options'
a.OUT.mkdir(parents=True, exist_ok=True)


def candidate(name, height, width, head_size, scarf):
    m = a.Model(name)
    h, w, s = height, width, head_size
    m.profile('Long upright sentry torso', [
        (.10,.10,.09,0,0),(.22,w*.85,.14,0,.02),
        (.48,w,.16,0,.02),(h*.63,w*.82,.125,0,0),
        (h*.80,w*.56,.10,0,-.005),(h*.87,w*.52,.10,0,0)], 'sand')
    m.profile('Pale narrow breast', [
        (.32,w*.42,.025,0,-.139),(.53,w*.61,.035,0,-.145),
        (h*.68,w*.46,.027,0,-.121),(h*.82,w*.23,.018,0,-.105)],'cream')
    z = h*.94
    m.profile('Small tapered meerkat skull', [
        (z-s*.78,s*.33,s*.40,0,-.02),
        (z-s*.38,s*.82,s*.66,0,-.015),
        (z+s*.15,s,s*.72,0,0),
        (z+s*.60,s*.76,s*.60,0,.015),
        (z+s*.78,s*.25,s*.29,0,.02)],'sand','head')
    m.oval('Single pointed muzzle',(0,-s*.71,z-s*.31),(s*.48,s*.53,s*.28),'cream','head')
    m.oval('Dark small nose',(0,-s*1.19,z-s*.25),(s*.19,s*.10,s*.12),'ink','head')
    for side in (-1,1):
        x=side*s*.48
        m.oval('Small dark eye patch', (x,-s*.64,z+s*.06),(s*.24,s*.07,s*.25),'umber','head')
        m.oval('Alert eye',(x,-s*.705,z+s*.07),(s*.13,s*.045,s*.17),'ink','head')
        m.oval('Eye glint',(x-s*.035,-s*.746,z+s*.13),(s*.045,s*.018,s*.055),'white','head',segments=8,rings=6)
        m.oval('Round low ear',(side*s*.91,.01,z+s*.22),(s*.22,s*.13,s*.24),'sand','head')
        m.oval('Ear inner',(side*s*.95,-s*.105,z+s*.23),(s*.11,s*.025,s*.14),'umber','head')
        m.oval('Long grounded hind foot',(side*w*.64,-.09,.09),(.07,.15,.075),'sand')
        m.oval('Connected haunch',(side*w*.58,.0,.20),(.085,.09,.15),'sand')
        m.oval('Rounded shoulder',(side*w*.8,0,h*.69),(.058,.057,.075),'sand')
        m.tube('Bent little scout arm',[(side*w*.8,0,h*.69),(side*w*1.03,-.06,h*.52),(side*w*.63,-.18,h*.55)],.045,'sand')
        m.oval('Little dark fingertips',(side*w*.63,-.185,h*.55),(.04,.045,.035),'umber')
    # Explicit taper: no thick ringed raccoon tail.
    m.profile('Thin supporting tail',[(.04,.012,.018,0,.70),(.065,.024,.06,0,.61),(.10,.035,.11,0,.48),(.17,.045,.10,0,.33),(.28,.065,.10,0,.17),(.36,.065,.09,0,.10)],'sand',segments=12)
    # Back markings belong in the final painted atlas, not raised tubes.
    m.tube('Scout neckerchief',[(-w*.54,-.01,h*.79),(0,-.12,h*.77),(w*.54,-.01,h*.79)],.035,scarf)
    m.profile('Neckerchief folded point',[(h*.65,.009,.012,.025,-.145),(h*.73,.055,.02,0,-.14),(h*.78,.035,.02,0,-.13)],scarf)
    a.setup_inspection(m.scene,(0,0,h*.55),5,h+1)
    m.scene.render.engine='CYCLES'
    m.scene.cycles.samples=24
    m.scene.cycles.use_denoising=True
    m.scene.render.resolution_x=720
    m.scene.render.resolution_y=900
    bpy.data.libraries.write(str(a.OUT/(name+'.blend')),{m.scene},fake_user=True,compress=True)
    for label, az in [('front',270),('side',0),('back',90),('three-quarter',305)]:
        a.inspection_angle(m.scene,az,8,(0,0,h*.55),5)
        m.scene.render.filepath=str(a.OUT/(name+'-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
    return m


for args in [('A-slim-sentry',1.7,.19,.205,'teal'),
             ('B-compact-scout',1.40,.215,.215,'leaf'),
             ('C-young-lookout',1.24,.185,.225,'amber')]:
    candidate(*args)
