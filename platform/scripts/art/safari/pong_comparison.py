"""Render the three saved candidate scenes together without changing them."""
exec(compile(open(__file__.replace('pong_comparison.py','pong_options.py')).read().split("for args in [")[0], __file__, 'exec'))
scene=a.new_scene('Pong silhouette comparison')
for x,name,label in [(-1.1,'A-slim-sentry','A  SLIM SENTRY'),(0,'B-compact-scout','B  COMPACT SCOUT'),(1.1,'C-young-lookout','C  YOUNG LOOKOUT')]:
    with bpy.data.libraries.load(str(a.OUT/(name+'.blend')),link=False) as (src,dst):
        dst.scenes=src.scenes
    for obj in dst.scenes[0].objects:
        if obj.type!='MESH': continue
        copy=obj.copy();scene.collection.objects.link(copy);copy.location.x+=x
    curve=bpy.data.curves.new(label,'FONT');curve.body=label;curve.align_x='CENTER';curve.size=.085
    text=bpy.data.objects.new(label,curve);scene.collection.objects.link(text)
    text.location=(x,-.1,-.16);text.rotation_euler=(a.math.pi/2,0,0)
bpy.context.window.scene=scene
a.setup_inspection(scene,(0,0,.85),6,3.5)
a.inspection_angle(scene,270,8,(0,0,.85),6)
scene.render.resolution_x=1500;scene.render.resolution_y=1000
scene.cycles.samples=32;scene.cycles.use_denoising=True
scene.render.filepath=str(a.OUT/'Pong-three-options.png')
bpy.ops.render.render(write_still=True)
