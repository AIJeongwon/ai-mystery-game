# Tripo에서 받은 glb를 하나씩 불러 치수·면 수·재질·뼈대를 적고, 앞(−Y)과 비스듬한 쪽에서 한 장씩 찍는다.
# 다듬기 전에 "앞이 어디인가, 받침이나 떠 있는 조각이 있는가, 얼마나 무거운가"를 보려는 것이다.
#   blender --background --python tools/3d/inspect_tripo.py -- <glb 폴더> <결과 폴더> [이름 ...]
# 결과: <결과 폴더>/<이름>_front.png, <이름>_side.png, report.json
import bpy, sys, os, json, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
SRC, OUT = argv[0], argv[1]
ONLY = set(argv[2:])
os.makedirs(OUT, exist_ok=True)


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures, bpy.data.actions):
        for b in list(block):
            if b.users == 0:
                block.remove(b)


def islands(me):
    """이어진 조각의 수와, 가장 큰 조각이 차지하는 면의 비율."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    seen, sizes = set(), []
    for v0 in bm.verts:
        if v0 in seen:
            continue
        stack, n = [v0], 0
        seen.add(v0)
        while stack:
            v = stack.pop()
            n += 1
            for e in v.link_edges:
                w = e.other_vert(v)
                if w not in seen:
                    seen.add(w)
                    stack.append(w)
        sizes.append(n)
    total = len(bm.verts) or 1
    bm.free()
    sizes.sort(reverse=True)
    return len(sizes), round(sizes[0] / total, 3) if sizes else 0, sizes[:6]


sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"
sc.display.shading.color_type = "TEXTURE"
sc.display.shading.show_cavity = True
sc.render.resolution_x = sc.render.resolution_y = 384
sc.render.film_transparent = False
sc.world = sc.world or bpy.data.worlds.new("w")

report = {}
for f in sorted(os.listdir(SRC)):
    if not f.endswith(".glb"):
        continue
    key = f[:-4]
    if ONLY and key not in ONLY:
        continue
    reset()
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, f))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    bpy.context.view_layer.update()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    tris = 0
    for o in meshes:
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
    size = hi - lo
    ctr = (lo + hi) / 2
    n_isl, big, top = islands(meshes[0].data) if meshes else (0, 0, [])
    report[key] = dict(
        size=[round(v, 3) for v in size], lo=[round(v, 3) for v in lo], tris=tris, meshes=len(meshes), islands=n_isl, biggest=big, top_islands=top,
        materials=sorted({m.name for o in meshes for m in o.data.materials if m}),
        images=sorted({"%s %dx%d" % (i.name, *i.size) for i in bpy.data.images if i.size[0]}),
        bones=len(arms[0].data.bones) if arms else 0, actions=sorted(a.name for a in bpy.data.actions),
    )
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))      # reset()이 물체를 모두 지우므로 매번 새로 둔다
    cam.data.type = "ORTHO"
    sc.collection.objects.link(cam)
    sc.camera = cam
    r = max(size) * 0.62
    cam.data.ortho_scale = r * 2
    for tag, d in (("front", Vector((0, -1, 0.18))), ("side", Vector((0.8, -0.6, 0.45)))):
        d = d.normalized()
        cam.location = ctr + d * 6
        cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(OUT, "%s_%s.png" % (key, tag))
        bpy.ops.render.render(write_still=True)
    print("INSPECTED", key, report[key]["size"], tris)

json.dump(report, open(os.path.join(OUT, "report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("DONE", len(report))
