"""Blender asset workbench. All dimensions use metres and local pivots."""
import json
from math import sin, cos, pi
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
BLEND = ROOT / "art/Coast.blend"
GLB = ROOT / "godot/assets/Coast.glb"
BL = bpy.context
OPS = bpy.ops
ACTION, *ARGS = sys.argv[sys.argv.index("--") + 1:]
BRASS, CREAM, PAINT, TEAL = 0xffb845, 0xffefcb, 0xdd3824, 0x157776
OAK, WOOD, INK = 0xc17a42, 0x885035, 0x172d3b


def rgb(c):
    return tuple(((c >> i & 255) / 255) ** 2.2 for i in (16, 8, 0))


def pigment():
    mat = bpy.data.materials.new("Painted timber")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    color.location = (-480, 275)
    mat.node_tree.links.new(color.outputs[0], nodes.get("Principled BSDF").inputs[0])
    return mat


class Model:
    def __init__(self):
        self.vertices, self.faces, self.colors = [], [], []

    def patch(self, vertices, faces, tint):
        start = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(start + i for i in face) for face in faces)
        self.colors.extend([rgb(tint)] * len(vertices))

    def loft(self, rings, tint, caps=False):
        n = len(rings[0])
        faces = [(a+i, a+(i+1)%n, a+(i+1)%n+n, a+i+n)
                 for a in range(0, n*(len(rings)-1), n) for i in range(n)]
        if caps:
            faces.extend([tuple(reversed(range(n))), tuple(range((len(rings)-1)*n, len(rings)*n))])
        self.patch([p for row in rings for p in row], faces, tint)

    def box(self, center, size, tint):
        x,y,z = center
        w,d,h = [v/2 for v in size]
        self.loft([[(x-w,y-d,a),(x+w,y-d,a),(x+w,y+d,a),(x-w,y+d,a)]
                   for a in (z-h,z+h)], tint, True)

    def spar(self, a, b, r, tint, n=8):
        a,b = Vector(a),Vector(b)
        rot = Vector((0,0,1)).rotation_difference((b-a).normalized())
        ring = [rot @ Vector((r*cos(i*2*pi/n),r*sin(i*2*pi/n),0)) for i in range(n)]
        self.loft([[p+offset for offset in ring] for p in (a,b)], tint, True)

    def finish(self, name, mat, collection):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
        for loop in mesh.loops:
            colors.data[loop.index].color = (*self.colors[loop.vertex_index],1)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.00001)
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(name,mesh)
        collection.objects.link(obj)
        return obj


def cutter():
    # V-shaped keel, flared strakes, recessed interior and pinstriped gunwale.
    boat = Model()
    def rail(scale, z):
        result=[]
        for i in range(16):
            a=i*pi/8
            u=cos(a)
            result.append((scale*1.14*u,scale*.49*sin(a)*(1-.39*u),z+.115*u*u))
        return result
    for low, high, paint in [
        ((.26,-.165),(.72,.03), INK), ((.72,.03),(.91,.213),TEAL),
        ((.91,.213),(.964,.259),CREAM), ((.964,.259),(1,.32),PAINT),
        ((1,.32),(.891,.32),BRASS), ((.891,.32),(.708,.08),WOOD)]:
        boat.loft([rail(*low),rail(*high)],paint)
    boat.patch(rail(.708,.08),[tuple(range(16))],OAK)
    for x, width in [(-.63,.75),(-.12,.86),(.42,.61)]:
        boat.box((x,0,.264),(.191,width,.055),OAK)
    boat.spar((.185,0,.105),(.185,0,1.4),.032,WOOD)
    boat.spar((.185,0,1.18),(.185,0,1.414),.039,BRASS)
    boat.spar((-.63,0,.526),(.227,0,.526),.035,OAK)
    for x in (-1.06,1.09):
        boat.spar((x,0,.376),(.185,0,1.21),.009,CREAM,5)
    # Stitched furl and a forked red wind vane.
    for i in range(5):
        x=-.59+i*.149
        boat.spar((x,0,.601),(x+.149,0,.601),.084,CREAM if i%2==0 else PAINT,7)
    boat.patch([(.18,0,1.375),(.65,.085,1.345),(.525,.07,1.268),(.65,.085,1.16),(.18,0,1.2)],
               [(0,1,2),(0,2,4),(4,2,3)], PAINT)
    for s in [-1,1]:
        boat.spar((-.715,s*.34,.356),(.58,s*.235,.356),.022,OAK)
        boat.box((-.667,s*.34,.351),(.3,.093,.032),CREAM)
    return boat


def pier():
    m=Model()
    for i in range(10):
        m.box((0,-.26*i,0),(1.29+.04*sin(i),.245,.125),OAK if i%3 else WOOD)
    for i in range(10):
        h=1.017-max(0,i-5)*.205
        m.box((0,1.314-i*.165,h-.123),(1.1,.16,.246),WOOD if i%2 else OAK)
    for x in (-.523,.523):
        for y in (-.07,-1.27,-2.31):
            m.spar((x,y,-2.1),(x,y,.48),.092,WOOD)
            m.spar((x,y,.365),(x,y,.438),.1,CREAM)
        for a,b in [(-.07,-1.27),(-1.27,-2.31)]:
            mid=(x,(a+b)*.5,.206)
            m.spar((x,a,.39),mid,.021,CREAM)
            m.spar(mid,(x,b,.39),.021,CREAM)
    for a in range(16):
        def pos(i):
            return (-.50+.204*sin(i*pi/8),-2.425,.308+.204*cos(i*pi/8))
        m.spar(pos(a),pos(a+1),.063,CREAM if a%4==0 else PAINT)
    m.box((-.203,-.577,.268),(.394,.427,.41),WOOD)
    for x in [-.34,-.07]:
        m.box((x,-.577,.268),(.051,.435,.418),BRASS)
    return m


def build():
    OPS.wm.read_factory_settings(use_empty=True)
    mat = pigment()
    parts = json.loads(Path(ARGS[0]).read_text())
    models = {"Cutter": cutter(), "Jetty": pier()}
    for name, data in parts.items():
        m = models[name] = Model()
        xyz, rgb_data = data["xyz"], data["rgb"]
        m.vertices = [(x,-z,y) for x,y,z in zip(*[iter(xyz)]*3)]
        m.faces = list(zip(*[iter(range(len(m.vertices)))]*3))
        m.colors = list(zip(*[iter(rgb_data)]*3))
    for i,(name,m) in enumerate(models.items()):
        category=next((prefix for prefix in ("Foe","Boot","Fir","Gun","Base","Gull")
                       if name.startswith(prefix)), "Harbour")
        coll=bpy.data.collections.get(category)
        if not coll:
            coll=bpy.data.collections.new(category)
            BL.scene.collection.children.link(coll)
        obj=m.finish(name,mat,coll)
        obj.location=((i%8-3.5)*4.6, (2.5-i//8)*4.6, 0)
    for area in BL.screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.shading.color_type='VERTEX'
            area.spaces.active.region_3d.view_distance=35
    BL.preferences.filepaths.save_version=0
    OPS.wm.save_as_mainfile(filepath=str(BLEND),compress=True)


def render():
    # Product shot in an unsaved copy of the workshop.
    for obj in BL.scene.objects:
        obj.hide_render = obj.name not in ("Beacon","Cutter","Jetty")
    for key, p in [("Beacon",(.29,.49,.38)),("Cutter",(2.12,-2.18,0)),("Jetty",(-.021,-.72,.28))]:
        bpy.data.objects[key].location=p
    bpy.data.objects["Cutter"].rotation_euler.z=.21
    OPS.mesh.primitive_plane_add(size=200)
    sea=bpy.data.materials.new("Lagoon")
    sea.diffuse_color=(.028,.234,.325,1)
    BL.object.data.materials.append(sea)
    OPS.mesh.primitive_cylinder_add(vertices=16,radius=2.5,depth=.4,location=(-.42,.981,.18))
    sand=bpy.data.materials.new("Sand")
    sand.diffuse_color=(.9,.61,.29,1)
    BL.object.data.materials.append(sand)
    OPS.object.camera_add(location=(6.7,-15,10))
    camera=BL.object
    camera.rotation_euler=(Vector((.02,-.32,2.38))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type="ORTHO"
    camera.data.ortho_scale=12.25
    s=BL.scene
    s.camera=camera
    s.world=bpy.data.worlds.new("Sea air")
    s.world.color=(.62,.76,1)
    OPS.object.light_add(type="SUN")
    BL.object.rotation_euler=(.5,-.54,-.32)
    BL.object.data.energy=3
    BL.object.data.angle=.135
    s.render.engine="CYCLES"
    s.cycles.samples=5
    s.cycles.use_denoising=False
    s.render.resolution_x=1280
    s.render.resolution_y=820
    s.render.resolution_percentage=100
    s.view_settings.view_transform='Standard'
    (ROOT/".tools").mkdir(exist_ok=True)
    s.render.filepath=str(ROOT/".tools/workshop.png")
    OPS.render.render(write_still=True)


if ACTION=="build":
    build()
else:
    OPS.wm.open_mainfile(filepath=str(BLEND),load_ui=False)
if ACTION in ("export","build"):
    OPS.export_scene.gltf(filepath=str(GLB),export_format="GLB",export_animations=False,
                          export_yup=True,export_cameras=False,export_lights=False)
if ACTION=="render":
    render()
print("RESULT "+json.dumps({obj.name:sum(len(p.vertices)-2 for p in obj.data.polygons)
                            for obj in BL.scene.objects if obj.type=='MESH'}))
