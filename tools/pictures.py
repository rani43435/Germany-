"""Chapter pictures (pic/*.webp). Needs `pip install bpy` and Unbounded Bold as /tmp/unb.ttf.
Run: python3 tools/pictures.py 680 72 OUT [names], then save the PNGs as 600 px webp."""
import bpy,math,sys
from mathutils import Vector,Matrix
C=bpy.context;D=bpy.data
PAL=dict(ivory=(.93,.9,.97),violet=(.3,.125,1),lav=(.6,.46,1),deep=(.06,.026,.2),ink=(.008,.006,.018))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    M.clear()
M={}
def mat(k):
    if k in M:return M[k]
    m=D.materials.new(k);m.use_nodes=True;b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');s=b.inputs
    if k=='glow':
        s['Base Color'].default_value=(.55,.42,1,1);s['Emission Color'].default_value=(.62,.48,1,1);s['Emission Strength'].default_value=1.6
    else:
        s['Base Color'].default_value=(*PAL[k],1)
        s['Roughness'].default_value={'ink':.12}.get(k,.34)
        s['Coat Weight'].default_value=.35;s['Coat Roughness'].default_value=.12
        if k in('ivory','lav'):s['Subsurface Weight'].default_value=.12;s['Subsurface Radius'].default_value=(.3,.2,.5);s['Subsurface Scale'].default_value=.15
    M[k]=m;return m
def put(o,k,loc=(0,0,0),rot=(0,0,0)):
    if o.name not in C.scene.collection.objects:C.scene.collection.objects.link(o)
    o.data.materials.append(mat(k));o.location=loc;o.rotation_euler=[math.radians(a) for a in rot];return o
def rp(pts,n=10):
    out=[];N=len(pts)
    for i,(x,y,r) in enumerate(pts):
        p=Vector((x,y));a=Vector(pts[i-1][:2])-p;b=Vector(pts[(i+1)%N][:2])-p
        if r<=0:out.append(p);continue
        ang=a.angle(b);t=min(r/math.tan(ang/2),a.length*.499,b.length*.499);p0=p+a.normalized()*t;p1=p+b.normalized()*t
        for k in range(n+1):
            u=k/n;out.append((1-u)**2*p0+2*u*(1-u)*p+u*u*p1)
    return out
def ext(pts,depth,bev,k,loc=(0,0,0),rot=(90,0,0),closed=True):
    c=D.curves.new('e','CURVE');c.dimensions='2D';c.fill_mode='BOTH';s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for q,p in zip(s.points,pts):q.co=(p[0],p[1],0,1)
    s.use_cyclic_u=True;c.extrude=max(depth/2-bev,0);c.bevel_depth=bev;c.bevel_resolution=6;c.offset=-bev
    return put(D.objects.new('e',c),k,loc,rot)
def rect(w,h,r):return rp([(-w/2,-h/2,r),(w/2,-h/2,r),(w/2,h/2,r),(-w/2,h/2,r)])
def smooth(me):
    for p in me.polygons:p.use_smooth=True
def lathe(prof,k,loc=(0,0,0),rot=(0,0,0),n=128):
    v=[];f=[];m=len(prof)
    for i in range(n):
        a=2*math.pi*i/n
        for r,z in prof:v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(n):
        for j in range(m-1):f.append((i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+j+1,i*m+j+1))
    me=D.meshes.new('l');me.from_pydata(v,[],f);me.validate();me.update();smooth(me)
    o=D.objects.new('l',me);put(o,k,loc,rot);w=o.modifiers.new('w','WELD');w.merge_threshold=.0005;return o
def prof(pts):
    # open rounded profile from axis to axis
    q=[(pts[0][0],pts[0][1])]
    for i in range(1,len(pts)-1):
        x,y,r=pts[i];p=Vector((x,y));a=Vector(pts[i-1][:2])-p;b=Vector(pts[i+1][:2])-p
        t=min(r,a.length*.49,b.length*.49);p0=p+a.normalized()*t;p1=p+b.normalized()*t
        for k in range(11):
            u=k/10;e=(1-u)**2*p0+2*u*(1-u)*p+u*u*p1;q.append((e.x,e.y))
    q.append((pts[-1][0],pts[-1][1]));return q
def disc(r,h,bev,k,loc=(0,0,0),rot=(0,0,0)):return lathe(prof([(0,-h/2,0),(r,-h/2,bev),(r,h/2,bev),(0,h/2,0)]),k,loc,rot)
def ball(r,k,loc,sc=(1,1,1)):
    o=lathe([(r*math.sin(math.pi*i/32),-r*math.cos(math.pi*i/32)) for i in range(33)],k,loc,n=64);o.scale=sc;return o
def tube(pts,r,k,loc=(0,0,0),rot=(0,0,0),radii=None,cyc=False,caps=True):
    c=D.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=10;c.resolution_u=24;c.use_fill_caps=True
    s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for i,(q,p) in enumerate(zip(s.bezier_points,pts)):
        q.co=p;q.handle_left_type=q.handle_right_type='AUTO';q.radius=radii[i] if radii else 1
    s.use_cyclic_u=cyc;o=put(D.objects.new('t',c),k,loc,rot)
    if caps and not cyc:
        R=Matrix.Rotation(math.radians(rot[2]),3,'Z')@Matrix.Rotation(math.radians(rot[1]),3,'Y')@Matrix.Rotation(math.radians(rot[0]),3,'X')
        for i in(0,-1):ball(r*(radii[i] if radii else 1)*.999,k,R@Vector(pts[i])+Vector(loc))
    return o
def box(w,d,h,r,k,loc=(0,0,0),rot=(0,0,0),seg=10):
    x,y,z=w/2,d/2,h/2
    me=D.meshes.new('b');me.from_pydata([(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)],[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);smooth(me)
    o=put(D.objects.new('b',me),k,loc,rot);m=o.modifiers.new('b','BEVEL');m.width=r;m.segments=seg;m.limit_method='NONE';return o
def text(t,size,k,loc,rot=(90,0,0),depth=.05,bev=.012):
    c=D.curves.new('x','FONT');c.body=t;c.font=D.fonts.load('/tmp/unb.ttf',check_existing=True);c.size=size;c.space_character=1.05;c.align_x='CENTER';c.align_y='CENTER';c.extrude=depth/2;c.bevel_depth=bev;c.bevel_resolution=4
    return put(D.objects.new('x',c),k,loc,rot)
def group(objs,loc=(0,0,0),rot=(0,0,0)):
    T=Matrix.Translation(loc)@(Matrix.Rotation(math.radians(rot[2]),4,'Z')@Matrix.Rotation(math.radians(rot[1]),4,'Y')@Matrix.Rotation(math.radians(rot[0]),4,'X'))
    C.view_layer.update()
    for o in objs:o.matrix_world=T@o.matrix_basis
def since(n):return list(C.scene.collection.objects)[n:]
def cnt():return len(C.scene.collection.objects)

def hello():
    a=rp([(-1.25,-.75,.5),(-.9,-.75,.12),(-1.0,-1.5,.24),(-.1,-.75,.2),(1.25,-.75,.5),(1.25,.75,.5),(-1.25,.75,.5)])
    ext(a,.5,.07,'violet',(-.35,.35,.55));text('Hallo',.6,'ivory',(-.35,.08,.55))
    b=rp([(-1,-.6,.42),(-.05,-.6,.2),(.78,-1.3,.24),(.72,-.6,.1),(1,-.6,.42),(1,.6,.42),(-1,.6,.42)])
    ext(b,.46,.07,'ivory',(.85,-.55,-.75))
    for i in(-1,0,1):ball(.13,'violet',(.85+i*.42,-.8,-.75),(1,.6,1))
def coffee():
    lathe(prof([(0,-.72,0),(.62,-.72,.2),(1.08,.72,.06),(.98,.72,.05),(.6,-.52,.25),(0,-.52,0)]),'ivory')
    disc(.955,.05,.02,'deep',(0,0,.5))
    h=rp([(0,-.38,.05),(.42,.05,.22),(.3,.36,.2),(0,.2,.05),(-.3,.36,.2),(-.42,.05,.22)]);ext(h,.05,.02,'lav',(0,0,.53),(0,0,-25))
    tube([(.93,0,.42),(1.42,0,.38),(1.4,0,-.18),(.8,0,-.28)],.105,'ivory',caps=False)
    lathe(prof([(0,-.86,0),(.8,-.86,.1),(1.62,-.64,.07),(1.58,-.56,.05),(.75,-.74,.1),(0,-.74,0)]),'violet')
    for x,y,s in((-.25,.05,1),(.28,.05,.82)):
        tube([(x,y,.95),(x+.16*s,y,1.2),(x-.14*s,y,1.2+.34*s),(x+.06*s,y,1.2+.66*s)],.075,'lav',radii=[1,1,.9,.45])
def table():
    n=cnt()
    lathe(prof([(0,-.08,0),(.8,-.08,.1),(1.5,.1,.06),(1.47,.17,.05),(.95,.04,.15),(0,.04,0)]),'ivory')
    p=[(.52,-.62,.17),(.1,-.2,.3),(-.42,.22,.17),(-.82,.1,.17),(-.72,-.42,.17),(0,-.68,.17),(.72,-.42,.17),(.82,.1,.17),(.42,.22,.17),(-.1,-.2,.17),(-.52,-.62,.3)]
    tube([(x*1.25,-y*1.25-.2,z+.05) for x,y,z in p],.17,'violet',radii=[.7,.85,1,1.1,1.2,1.25,1.2,1.1,1,.85,.7])
    for x,y in((-.72,.05),(-.35,.46),(.1,.51),(.5,.38),(.78,-.02)):ball(.045,'ivory',(x*1.25,y*1.25-.02,.405),(1.3,1,.7))
    for dx in(-.17,0,.17):tube([(-1.9+dx,.5,0),(-1.9+dx,1.05,0)],.06,'lav')
    tube([(-2.07,.5,0),(-2.03,.27,0),(-1.9,.2,0),(-1.77,.27,0),(-1.73,.5,0)],.062,'lav',caps=False);tube([(-1.9,.2,0),(-1.9,-1.05,0)],.09,'lav',radii=[.9,1.25])
    ext(rp([(1.73,-.1,.05),(2.03,-.1,.05),(2.07,.75,.3),(1.75,1.12,.1)]),.09,.04,'lav',(0,0,0),(0,0,0));tube([(1.88,-.08,0),(1.88,-1.05,0)],.09,'lav',radii=[.95,1.25])
    group(since(n),rot=(48,0,0))
def euro():
    def coin(r,k,loc,rot=(0,0,0)):
        lathe(prof([(0,-.1,0),(r*.84,-.1,.02),(r*.86,-.15,.03),(r,-.15,.05),(r,.15,.05),(r*.86,.15,.03),(r*.84,.1,.02),(0,.1,0)]),k,loc,rot)
    for i,(x,y,k) in enumerate(((.02,0,'lav'),(-.05,.03,'ivory'),(.05,-.02,'lav'),(0,.02,'ivory'))):coin(.78,k,(1.0+x,.35+y,-1.15+i*.31))
    n=cnt();coin(1.25,'violet',(0,0,0),(90,0,0));text('€',1.35,'ivory',(0,-.16,0));group(since(n),(-.55,-.35,-.05),(-8,0,-8))
def bag():
    a=rp([(-1.15,-1.2,.16),(1.15,-1.2,.16),(.95,.75,.1),(-.95,.75,.1)]);ext(a,1.0,.1,'violet')
    for y in(-.42,.42):tube([(-.42,y,.55),(-.42,y,1.05),(0,y,1.48),(.42,y,1.05),(.42,y,.55)],.075,'ivory')
    n=cnt();ext(rect(1.5,.95,.14),.09,.035,'ivory');ext(rect(1.5,.2,.01),.02,.004,'ink',(0,-.046,.2));ext(rect(.28,.22,.05),.03,.01,'lav',(-.45,-.05,-.12));
    for i in range(3):ball(.035,'violet',(.3+i*.13,-.05,-.28))
    group(since(n),(.35,-.72,-.5),(-6,-12,0))
def train():
    n=cnt()
    box(1.9,3.4,1.9,.42,'ivory',(0,1.2,.1),seg=14)
    ext(rect(1.5,.7,.2),.14,.05,'ink',(0,-.5,.26));ext(rect(1.0,.32,.1),.1,.03,'ink',(0,-.5,.9));text('+20',.25,'glow',(0,-.57,.9),depth=.02,bev=.002)
    ext(rect(1.62,.17,.05),.1,.03,'violet',(0,-.49,-.24))
    for x in(-.56,.56):ball(.13,'violet',(x,-.5,-.48),(1,.5,1))
    for i in range(3):
        for s in(-1,1):ext(rect(.72,.55,.13),.1,.04,'ink',(s*.94,.55+i*.92,.36),(90,0,90))
    for s in(-1,1):ext(rect(2.9,.16,.04),.08,.02,'violet',(s*.94,1.25,-.24),(90,0,90))
    box(1.55,2.9,.35,.1,'deep',(0,1.2,-.95))
    for x in(-.55,.55):tube([(x,-1.15,-1.25),(x,3,-1.25)],.055,'lav')
    for i in range(6):box(1.7,.2,.1,.04,'deep',(0,-.85+i*.68,-1.35))
def lost():
    disc(.8,.2,.08,'deep',(0,0,-1.75));tube([(0,0,-1.7),(0,0,1.5)],.11,'ivory')
    def sign(t,k,tk,z,s,r):
        n=cnt();p=rp([(-1.05,-.33,.1),(.8,-.33,.08),(1.3,0,.08),(.8,.33,.08),(-1.05,.33,.1)])
        if s<0:p=[(-q.x,q.y) for q in p][::-1]
        ext(p,.26,.07,k,(0,-.12,0));text(t,.37,tk,(0,-.27,0),depth=.04,bev=.002);group(since(n),(s*.22,-.05,z),(0,0,r))
    sign('links','violet','ivory',.98,-1,7);sign('rechts','ivory','violet',.15,1,-7);sign('hier?','lav','deep',-.68,-1,4)
def snail():
    tube([(-1.5,0,-.82),(-.9,0,-.95),(0,0,-.98),(.95,0,-.92),(1.3,0,-.55),(1.38,0,-.05)],.3,'ivory',radii=[.25,.75,1.1,1.1,.95,.95])
    for y in(-.15,.15):
        tube([(1.42,y,.1),(1.5,y*1.5,.48),(1.66,y*1.9,.74)],.05,'ivory');ball(.1,'violet',(1.67,y*1.9,.79))
    N=40;pts=[];rad=[]
    for i in range(N):
        u=i/(N-1);a=-math.pi*.42-u*math.pi*4.6;R=.86*(1-u)**.95;pts.append((-.25+R*math.cos(a),0,.15+R*math.sin(a)));rad.append(.12+1*(1-u)**.8)
    tube(pts,.42,'violet',radii=rad)
    N=40;L=[]
    ball(.035,'ink',(1.66,-.15,-.0),(1,1,1));
def home():
    box(2.0,1.7,1.5,.12,'ivory',(0,0,-.55))
    n=cnt();ext(rp([(-1.4,.1,.12),(0,1.25,.14),(1.4,.1,.12),(1.25,-.06,.06),(0,.95,.1),(-1.25,-.06,.06)]),2.0,.06,'violet',(0,0,.2));
    ext(rp([(-1.0,-.02,.02),(1.0,-.02,.02),(0,.9,.02)]),1.66,.02,'ivory',(0,0,.2))
    box(.32,.32,.8,.05,'lav',(.62,.35,1.15))
    ext(rp([(-.25,-.5,.03),(.25,-.5,.03),(.25,.5,.25),(-.25,.5,.25)]),.12,.03,'violet',(-.42,-.86,-.78));ball(.04,'ivory',(-.26,-.94,-.8))
    ext(rect(.56,.56,.1),.1,.03,'violet',(.45,-.86,-.5));box(.05,.06,.56,.01,'ivory',(.45,-.92,-.5),seg=3);box(.56,.06,.05,.01,'ivory',(.45,-.92,-.5),seg=3)
    disc(.19,.1,.03,'violet',(0,-.85,.5),(90,0,0));box(2.5,2.2,.14,.06,'deep',(0,-.05,-1.37))
def uni():
    box(2.3,1.6,.42,.08,'lav',(0,0,-1.15),(0,0,6));box(2.14,1.5,.28,.03,'ivory',(.12,-.06,-1.15),(0,0,6))
    box(2.0,1.45,.42,.08,'violet',(-.05,0,-.72),(0,0,-9));box(1.86,1.35,.28,.03,'ivory',(.06,-.08,-.72),(0,0,-9))
    n=cnt();lathe(prof([(0,-.5,0),(.74,-.5,.08),(.7,.1,.05),(0,.1,0)]),'deep',(0,0,0));ext(rect(2.3,2.3,.1),.14,.05,'deep',(0,0,.14),(0,0,45));disc(.11,.1,.04,'lav',(0,0,.24))
    tube([(0,0,.25),(-.45,-.45,.26),(-.95,-.98,.2),(-1.02,-1.05,-.15),(-1.02,-1.05,-.4)],.035,'lav');ball(.1,'lav',(-1.02,-1.05,-.42));lathe(prof([(0,-.45,0),(.16,-.45,.03),(.08,0,.03),(0,0,0)]),'lav',(-1.02,-1.05,-.45))
    group(since(n),(0,0,.3),(-8,5,-14))
S=dict(hello=hello,coffee=coffee,table=table,euro=euro,bag=bag,train=train,lost=lost,snail=snail,home=home,uni=uni)
VIEW=dict(table=(-.12,-1,.35),train=(-.62,-1,.34),lost=(-.25,-1,.18),hello=(-.38,-1,.2),euro=(-.25,-1,.38),coffee=(-.3,-1,.62),uni=(-.45,-1,.62),home=(-.55,-1,.4),snail=(.3,-1,.28),bag=(-.42,-1,.35))
def light(name,loc,size,e,col):
    l=D.lights.new(name,'AREA');l.size=size;l.energy=e;l.color=col;o=D.objects.new(name,l);C.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def go(name,px,samples,out):
    reset();S[name]();C.view_layer.update();sc=C.scene
    dg=C.evaluated_depsgraph_get();P=[]
    for o in list(sc.collection.objects):
        e=o.evaluated_get(dg);me=e.to_mesh()
        P+=[o.matrix_world@v.co for v in me.vertices][::3];e.to_mesh_clear()
    d=Vector(VIEW[name]).normalized();cam=D.objects.new('c',D.cameras.new('c'));sc.collection.objects.link(cam);q=(-d).to_track_quat('-Z','Y');R=q.to_matrix()
    u,v=R.col[0],R.col[1];us=[p.dot(u) for p in P];vs=[p.dot(v) for p in P];cu,cv=(max(us)+min(us))/2,(max(vs)+min(vs))/2;span=max(max(us)-min(us),max(vs)-min(vs))
    cam.rotation_euler=q.to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=span*1.06;cam.location=u*cu+v*cv+d*20;sc.camera=cam
    light('key',(-4,-5,6),4,620,(1,.97,1));light('fill',(3,-7,2),6,330,(.82,.68,1));light('rim',(4.5,4,3.5),2.5,900,(.68,.36,1));light('rim2',(-5,4,1),2.5,420,(.72,.45,1));light('low',(0,-4,-5),4,90,(.45,.25,1))
    w=D.worlds.new('w');sc.world=w;w.use_nodes=True;bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(.27,.17,.42,1);bg.inputs[1].default_value=.55
    sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.cycles.device='CPU';sc.render.film_transparent=True;sc.view_settings.view_transform='Khronos PBR Neutral';sc.view_settings.exposure=-.2
    sc.render.resolution_x=sc.render.resolution_y=px;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.filepath=f'{out}/{name}.png';bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    px,sm,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
    for n in(sys.argv[4:] or S):go(n,px,sm,out);print('OK',n,flush=True)
