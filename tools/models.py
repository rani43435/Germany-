"""The ten chapter objects as one small GLB for the live scene (chapters.glb). No rendering.
Needs `pip install bpy` and Unbounded Bold as /tmp/unb.ttf.
Run: python3 tools/models.py OUT.glb
Then: npx gltfpack -i OUT.glb -o chapters.glb -cc -kn -km -vp 12 -vn 8 -vc 8
Shapes and sizes come from pictures.py. Every moving part is its own node "<object>.<part>" with its origin at the
point it turns around. Soft contact shadows are measured with rays and stored as vertex colours."""
import bpy,bmesh,math,os,sys,random
from mathutils import Vector,Matrix,Euler
from mathutils.bvhtree import BVHTree
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import pictures as P
from pictures import ext,rp,rect,lathe,prof,disc,ball,tube,box,text
C=bpy.context;D=bpy.data
N=52;_l=P.lathe
def lathe(prof,k,loc=(0,0,0),rot=(0,0,0),n=N):
    q=[prof[0]] # rings on the flat parts, for the soft shadow
    for a,b in zip(prof,prof[1:]):m=max(1,round(math.dist(a,b)/.16));q+=[(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m) for i in range(1,m+1)]
    return _l(q,k,loc,rot,min(n,N))
P.lathe=lathe
def prof(pts,_p=P.prof):
    q=_p(pts);out=[q[0]];i=1 # 11 points per corner are for close renders; 4 are enough here
    while i<len(q)-1:out+=[q[i],q[i+3],q[i+7],q[i+10]];i+=11
    return out+[q[-1]]
P.prof=prof
FINE=[0] # the snail is all curves: closer segments there
def ball(r,k,loc,sc=(1,1,1),m=10):
    if FINE[0]:m=20;r*=.985 if sc==(1,1,1) and r>.06 else 1
    o=_l([(r*math.sin(math.pi*i/m),-r*math.cos(math.pi*i/m)) for i in range(m+1)],k,loc,n=40 if FINE[0] else 18);o.scale=sc;return o
P.ball=ball
PARTS=[] # (name, objects, frame matrix, pivot, parent)
def rotm(loc=(0,0,0),rot=(0,0,0)):return Matrix.Translation(loc)@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
I=Matrix.Identity(4)
class part:
    """everything made inside the block becomes one node; frame places it, pivot is its origin inside the frame"""
    def __init__(s,name,pivot=(0,0,0),frame=I,parent=None):s.a=(name,Vector(pivot),frame,parent)
    def __enter__(s):s.n=len(C.scene.collection.objects)
    def __exit__(s,*e):PARTS.append((s.a[0],list(C.scene.collection.objects)[s.n:],s.a[2],s.a[1],s.a[3]))

def hello():
    with part('a',(-.35,.35,.55)):
        ext(rp([(-1.25,-.75,.5),(-.9,-.75,.12),(-1.0,-1.5,.24),(-.1,-.75,.2),(1.25,-.75,.5),(1.25,.75,.5),(-1.25,.75,.5)],6),.5,.07,'violet',(-.35,.35,.55));text('Hallo',.6,'ivory',(-.35,.08,.55))
    with part('b',(.85,-.55,-.75)):
        ext(rp([(-1,-.6,.42),(-.05,-.6,.2),(.78,-1.3,.24),(.72,-.6,.1),(1,-.6,.42),(1,.6,.42),(-1,.6,.42)],6),.46,.07,'ivory',(.85,-.55,-.75))
    for i in(-1,0,1):
        with part(f'd{i+1}',(.85+i*.42,-.8,-.75),parent='b'):ball(.13,'violet',(.85+i*.42,-.8,-.75),(1,.6,1),14)
def coffee():
    with part('cup'):
        lathe(prof([(0,-.72,0),(.62,-.72,.2),(1.08,.72,.06),(.98,.72,.05),(.6,-.52,.25),(0,-.52,0)]),'ivory')
        disc(.955,.05,.02,'deep',(0,0,.5));tube([(.93,0,.42),(1.42,0,.38),(1.4,0,-.18),(.8,0,-.28)],.105,'ivory',caps=False)
        lathe(prof([(0,-.86,0),(.8,-.86,.1),(1.62,-.64,.07),(1.58,-.56,.05),(.75,-.74,.1),(0,-.74,0)]),'violet')
    with part('heart',(0,0,.53)):ext(rp([(0,-.38,.05),(.42,.05,.22),(.3,.36,.2),(0,.2,.05),(-.3,.36,.2),(-.42,.05,.22)],6),.05,.02,'lav',(0,0,.53),(0,0,-25))
    # steam: a straight strand, one unit high; the page bends it and lets it rise
    for i,(x,y) in enumerate(((-.3,.1),(.05,-.05),(.36,.12))):
        with part(f'steam{i}',(x,y,.62)):_l([(.07,z/22) for z in range(23)],'steam',(x,y,.62),n=10)
def table():
    f=rotm(rot=(48,0,0))
    with part('plate',frame=f):lathe(prof([(0,-.08,0),(.8,-.08,.1),(1.5,.1,.06),(1.47,.17,.05),(.95,.04,.15),(0,.04,0)]),'ivory')
    with part('pretzel',(0,0,.2),f):
        p=[(.52,-.62,.17),(.1,-.2,.3),(-.42,.22,.17),(-.82,.1,.17),(-.72,-.42,.17),(0,-.68,.17),(.72,-.42,.17),(.82,.1,.17),(.42,.22,.17),(-.1,-.2,.17),(-.52,-.62,.3)]
        tube([(x*1.25,-y*1.25-.2,z+.05) for x,y,z in p],.17,'violet',radii=[.7,.85,1,1.1,1.2,1.25,1.2,1.1,1,.85,.7])
        for x,y in((-.72,.05),(-.35,.46),(.1,.51),(.5,.38),(.78,-.02)):ball(.045,'ivory',(x*1.25,y*1.25-.02,.405),(1.3,1,.7),6)
    with part('fork',(-1.9,-.2,0),f):
        for dx in(-.17,0,.17):tube([(-1.9+dx,.5,0),(-1.9+dx,1.05,0)],.06,'lav')
        tube([(-2.07,.5,0),(-2.03,.27,0),(-1.9,.2,0),(-1.77,.27,0),(-1.73,.5,0)],.062,'lav',caps=False);tube([(-1.9,.2,0),(-1.9,-1.05,0)],.09,'lav',radii=[.9,1.25])
    with part('knife',(1.9,-.2,0),f):
        ext(rp([(1.73,-.1,.05),(2.03,-.1,.05),(2.07,.75,.3),(1.75,1.12,.1)],6),.09,.04,'lav',(0,0,0),(0,0,0));tube([(1.88,-.08,0),(1.88,-1.05,0)],.09,'lav',radii=[.95,1.25])
def euro():
    def coin(r,k,loc,rot=(0,0,0)):lathe(prof([(0,-.1,0),(r*.84,-.1,.02),(r*.86,-.15,.03),(r,-.15,.05),(r,.15,.05),(r*.86,.15,.03),(r*.84,.1,.02),(0,.1,0)]),k,loc,rot)
    # the stack stands further back than in the picture: the big coin turns all the way round without touching it
    for i,(x,y,k) in enumerate(((.02,0,'lav'),(-.05,.03,'ivory'),(.05,-.02,'lav'),(0,.02,'ivory'))):
        with part(f'c{i}',(1.22+x,1.12+y,-1.15+i*.31)):coin(.78,k,(1.22+x,1.12+y,-1.15+i*.31))
    with part('coin',frame=rotm((-.55,-.35,-.05),(-8,0,-8))):
        coin(1.25,'violet',(0,0,0),(90,0,0));text('€',1.35,'ivory',(0,-.11,0));text('€',1.35,'ivory',(0,.11,0),(90,0,180))
def bag():
    with part('bag'):ext(rp([(-1.15,-1.2,.16),(1.15,-1.2,.16),(.95,.75,.1),(-.95,.75,.1)],6),1.0,.1,'violet')
    for i,y in enumerate((-.3,.3)):
        with part(f'h{i}',(0,y,.62)):tube([(-.42,y,.55),(-.42,y,1.05),(0,y,1.48),(.42,y,1.05),(.42,y,.55)],.075,'ivory')
    with part('card',frame=rotm((.35,-.82,-.5),(-6,-12,0))):
        ext(rect(1.5,.95,.14),.09,.035,'ivory');ext(rect(1.5,.2,.01),.02,.004,'ink',(0,-.046,.2));ext(rect(.28,.22,.05),.03,.01,'lav',(-.45,-.05,-.12))
        for i in range(3):ball(.035,'violet',(.3+i*.13,-.05,-.28),m=6)
def train():
    with part('car',(0,1.2,-1)):
        box(1.9,3.4,1.9,.42,'ivory',(0,1.2,.1),seg=6)
        ext(rect(1.5,.7,.2),.14,.05,'ink',(0,-.5,.26));ext(rect(1.0,.32,.1),.1,.03,'ink',(0,-.5,.9));text('+20',.25,'glow',(0,-.57,.9),depth=.02,bev=.002)
        ext(rect(1.62,.17,.05),.1,.03,'violet',(0,-.49,-.24))
        for i in range(3):
            for s in(-1,1):ext(rect(.72,.55,.13),.1,.04,'ink',(s*.94,.5+i*.82,.36),(90,0,90))
        for s in(-1,1):ext(rect(2.9,.16,.04),.08,.02,'violet',(s*.94,1.25,-.24),(90,0,90))
        box(1.55,2.9,.35,.1,'deep',(0,1.2,-.95),seg=3)
    with part('lamps',(0,-.5,-.48),parent='car'):
        for x in(-.56,.56):ball(.13,'lamp',(x,-.5,-.48),(1,.5,1),14)
    with part('rails'):
        for x in(-.55,.55):tube([(x,-1.15,-1.25),(x,3,-1.25)],.055,'lav')
    for i in range(6):
        with part(f's{i}',(0,-.85+i*.68,-1.35)):box(1.7,.2,.1,.04,'deep',(0,-.85+i*.68,-1.35),seg=2)
def lost():
    with part('post'):disc(.8,.2,.08,'deep',(0,0,-1.75));tube([(0,0,-1.7),(0,0,1.5)],.11,'ivory')
    for i,(t,k,tk,z,s,r) in enumerate((('links','violet','ivory',.98,-1,7),('rechts','ivory','violet',.15,1,-7),('hier?','lav','deep',-.68,-1,4))):
        with part(f's{i}',(0,0,0),rotm((0,-.05,z),(0,0,r))):
            p=rp([(-1.05,-.33,.1),(.8,-.33,.08),(1.3,0,.08),(.8,.33,.08),(-1.05,.33,.1)],6)
            if s<0:p=[(-q.x,q.y) for q in p][::-1]
            ext(p,.26,.07,k,(s*.22,-.12,0));text(t,.37,tk,(s*.22,-.27,0),depth=.04,bev=.002)
def snail():
    with part('foot',(0,0,-1.1)):tube([(-1.5,0,-.82),(-.9,0,-.95),(0,0,-.98),(.95,0,-.92),(1.3,0,-.55),(1.38,0,-.05)],.3,'ivory',radii=[.25,.75,1.1,1.1,.95,.95]);ball(.035,'ink',(1.66,-.15,-.0),(1,1,1),8)
    for i,y in enumerate((-.15,.15)):
        with part(f'e{i}',(1.42,y,.1),parent='foot'):tube([(1.42,y,.1),(1.5,y*1.5,.48),(1.66,y*1.9,.74)],.05,'ivory');ball(.1,'violet',(1.67,y*1.9,.79),m=12)
    with part('shell',(-.25,0,-.5)):
        n=40;pts=[];rad=[]
        for i in range(n):
            u=i/(n-1);a=-math.pi*.42-u*math.pi*4.6;R=.86*(1-u)**.95;pts.append((-.25+R*math.cos(a),0,.15+R*math.sin(a)));rad.append(.12+1*(1-u)**.8)
        tube(pts,.42,'violet',radii=rad)
def home():
    arch=lambda w,h,r:rp([(-w,-h,.03),(w,-h,.03),(w,h,r),(-w,h,r)],6)
    with part('house'):
        box(2.0,1.7,1.5,.12,'ivory',(0,0,-.55),seg=4)
        ext(rp([(-1.4,.1,.12),(0,1.25,.14),(1.4,.1,.12),(1.25,-.06,.06),(0,.95,.1),(-1.25,-.06,.06)],6),2.0,.06,'violet',(0,0,.2));ext(rp([(-1.0,-.02,.02),(1.0,-.02,.02),(0,.9,.02)],6),1.66,.02,'ivory',(0,0,.2))
        box(.32,.32,.8,.05,'lav',(.62,.35,1.15),seg=3);ext(rect(.56,.56,.1),.1,.03,'violet',(.45,-.86,-.5))
        box(.05,.06,.56,.01,'ivory',(.45,-.935,-.5),seg=2);box(.56,.06,.05,.01,'ivory',(.45,-.935,-.5),seg=2)
        disc(.19,.1,.03,'violet',(0,-.85,.5),(90,0,0));box(2.5,2.2,.14,.06,'deep',(0,-.05,-1.37),seg=3)
    with part('light'):ext(rect(.44,.44,.05),.02,.004,'glow',(.45,-.912,-.5));ext(arch(.23,.48,.23),.03,.004,'glow',(-.42,-.86,-.79))
    with part('door',(-.67,-.93,-.78)):ext(arch(.25,.5,.25),.1,.03,'violet',(-.42,-.935,-.78));ball(.04,'ivory',(-.26,-1.0,-.8),m=8)
    for i in range(3):
        with part(f'p{i}',(.62,.35,1.62)):ball(.17,'puff',(.62,.35,1.62),m=10)
def uni():
    with part('books'):
        box(2.3,1.6,.42,.08,'lav',(0,0,-1.15),(0,0,6),seg=3);box(2.14,1.5,.28,.03,'ivory',(.12,-.06,-1.15),(0,0,6),seg=2)
        box(2.0,1.45,.42,.08,'violet',(-.05,0,-.72),(0,0,-9),seg=3);box(1.86,1.35,.28,.03,'ivory',(.06,-.08,-.72),(0,0,-9),seg=2)
    f=rotm((0,0,.3),(-8,5,-14))
    with part('cap',(0,0,0),f):
        lathe(prof([(0,-.5,0),(.74,-.5,.08),(.7,.1,.05),(0,.1,0)]),'deep',(0,0,0));ext(rect(2.3,2.3,.1),.14,.05,'deep',(0,0,.14),(0,0,45));disc(.11,.1,.04,'lav',(0,0,.24))
        tube([(0,0,.25),(-.45,-.45,.25),(-1.0,-1.03,.24)],.035,'lav')
    with part('tassel',(-1.02,-1.05,.24),f,'cap'):
        tube([(-1.0,-1.03,.24),(-1.02,-1.05,0),(-1.02,-1.05,-.4)],.035,'lav');ball(.1,'lav',(-1.02,-1.05,-.42),m=12);lathe(prof([(0,-.45,0),(.16,-.45,.03),(.08,0,.03),(0,0,0)]),'lav',(-1.02,-1.05,-.45),n=24)
S=dict(hello=hello,coffee=coffee,table=table,euro=euro,bag=bag,train=train,lost=lost,snail=snail,home=home,uni=uni)
SOFT={'steam','puff','glow','lamp'}

def material(k):
    m=D.materials.get('m_'+k)
    if not m:m=D.materials.new('m_'+k);m.use_nodes=True;n=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');a=m.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name='ao';m.node_tree.links.new(a.outputs[0],n.inputs['Base Color'])
    return m
def grid(me,axes):
    """cut flat parts on an even grid, so the soft shadow on them is smooth"""
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004)
    for a in range(axes):
        lo=min(v.co[a] for v in bm.verts);hi=max(v.co[a] for v in bm.verts);n=min(16,int((hi-lo)/.15));no=Vector([int(i==a) for i in range(3)])
        for i in range(1,n if hi-lo>.5 else 0):bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=.0005,plane_co=no*(lo+(hi-lo)*i/n),plane_no=no)
    bm.to_mesh(me);bm.free()
def bake_mesh(objs,mat):
    """modifiers and curves to one mesh in scene space, flat faces cut finely enough to carry a soft shadow"""
    for o in objs:
        c=o.data
        if o.type=='FONT':c.resolution_u=3;c.bevel_resolution=1
        elif o.type=='CURVE':
            c.bevel_resolution=3 if c.dimensions=='2D' else 10 if FINE[0] else 7 if o.name.startswith('t') and len(c.splines[0].bezier_points)==11 else 4;c.resolution_u=max(2,round((120 if FINE[0] else 72)/max(1,len(c.splines[0].bezier_points))))
    C.view_layer.update();dg=C.evaluated_depsgraph_get();bm=bmesh.new();names=[]
    for o in objs:
        e=o.evaluated_get(dg);me=e.to_mesh();k=o.data.materials[0].name
        if k not in names:names.append(k)
        t=me.copy();e.to_mesh_clear()
        if k not in SOFT and(o.type=='CURVE' and o.data.dimensions=='2D' or o.modifiers and o.modifiers[0].type=='BEVEL'):grid(t,2 if o.type=='CURVE' else 3)
        t.transform(mat@o.matrix_world);n=len(bm.faces);bm.from_mesh(t);bm.faces.ensure_lookup_table()
        for f in bm.faces[n:]:f.material_index=names.index(k)
        D.meshes.remove(t)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004)
    bmesh.ops.triangulate(bm,faces=bm.faces)
    me=D.meshes.new('x');bm.to_mesh(me);bm.free();me.shade_smooth();me.set_sharp_from_angle(angle=math.radians(48))
    for k in names:me.materials.append(material(k))
    return me,names
def rays(n=56):
    g=(1+5**.5)/2;out=[]
    for i in range(n):z=1-(i+.5)/n;r=math.sqrt(1-z*z);a=2*math.pi*i/g;out.append(Vector((r*math.cos(a),r*math.sin(a),z)))
    return out
RAYS=rays()
def shade(me,tree,names):
    at=me.color_attributes.new('ao','BYTE_COLOR','CORNER');cn=me.corner_normals;cache={}
    soft={i for i,n in enumerate(names) if n in SOFT}
    for p in me.polygons:
        for li in p.loop_indices:
            v=me.loops[li].vertex_index;n=cn[li].vector;key=(v,round(n.x,2),round(n.y,2),round(n.z,2))
            if p.material_index in soft:a=1
            elif key in cache:a=cache[key]
            else:
                q=n.to_track_quat('Z','Y');o=me.vertices[v].co+n*.012;s=w=0
                for r in RAYS:
                    h=tree.ray_cast(o,q@r,.8);w+=r.z
                    if h[0] is not None and(h[3]>.09 or not FINE[0]):s+=r.z*(1-h[3]/.8)**.8
                a=cache[key]=max(.34,1-s/w*1.15)
            at.data[li].color=(a,a,a,1)
def main(out):
    todo=[]
    for name,f in S.items():
        for o in list(C.scene.collection.objects):
            if not o.name.startswith('out|'):D.objects.remove(o)
        PARTS.clear();P.M.clear();FINE[0]=name =='snail';f();C.view_layer.update();meshes=[]
        for pn,objs,frame,pivot,parent in PARTS:meshes.append((pn,frame,pivot,parent,*bake_mesh(objs,frame)))
        V=[];F=[] # steam and smoke throw no shadow
        for pn,frame,pivot,parent,me,names in meshes:
            if names[0] in('steam','puff'):continue
            b=len(V);V+=[v.co.copy() for v in me.vertices];F+=[[b+i for i in p.vertices] for p in me.polygons]
        tree=BVHTree.FromPolygons(V,F)
        d=Vector(P.VIEW[name]).normalized();R=(-d).to_track_quat('-Z','Y').to_matrix();u,v=R.col[0],R.col[1]
        us=[p.dot(u) for p in V];vs=[p.dot(v) for p in V];zs=[p.dot(d) for p in V]
        cen=u*(max(us)+min(us))/2+v*(max(vs)+min(vs))/2+d*(max(zs)+min(zs))/2;span=max(max(us)-min(us),max(vs)-min(vs))
        root=D.objects.new('out|'+name,None);C.scene.collection.objects.link(root);root.matrix_world=Matrix.Scale(1/span,4)@R.transposed().to_4x4()
        mid=D.objects.new(f'out|{name}.mid',None);C.scene.collection.objects.link(mid);mid.parent=root;mid.location=-cen;made={}
        for pn,frame,pivot,parent,me,names in meshes:
            shade(me,tree,names);W=frame@Matrix.Translation(pivot);me.transform(W.inverted())
            o=D.objects.new(f'out|{name}.{pn}',me);C.scene.collection.objects.link(o);made[pn]=(o,W)
            if parent:o.parent=made[parent][0];o.matrix_basis=made[parent][1].inverted()@W
            else:o.parent=mid;o.matrix_basis=W
        print(name,sum(len(m[4].polygons) for m in meshes),'triangles',flush=True)
    for o in list(C.scene.collection.objects):
        if not o.name.startswith('out|'):D.objects.remove(o)
        else:o.name=o.name[4:]
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=False,export_animations=False,export_vertex_color='MATERIAL',export_texcoords=False,export_materials='EXPORT',export_apply=False)
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    P.PAL.update(steam=(1,1,1),puff=(1,1,1),lamp=(1,1,1));main(sys.argv[1])
