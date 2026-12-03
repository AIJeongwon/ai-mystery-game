# Tripo에서 받은 소품을 게임에 놓을 수 있게 다듬는다.
#   blender --background --factory-startup --python tools/3d/clean_tripo.py -- [이름 ...]
# 받은 그대로의 glb는 크기가 1로 맞춰져 있고(가장 긴 변 = 1), 여러 물건이 한 덩어리로 붙어 있기도 하며,
# 텍스처는 모두 2048이다. 여기서 하는 일:
#   1. 겹친 꼭짓점을 붙인다 (glTF는 UV 솔기마다 꼭짓점이 갈라져 있다)
#   2. 앞이 −Y를 보게 돌린다. 기울어 나온 것(돔 카메라)은 넓은 평면을 찾아 바로 세운다
#   3. 한 파일에 든 여러 물건을 떼어 낸다 (렌즈 통과 약병, 책상과 의자)
#   4. 실제 치수(m)로 맞춘다. 원점은 바닥 가운데. 바닥에 닿는 꼭짓점은 z=0에 붙인다
#   5. 텍스처를 줄인다 (가구 1024, 가까이 보는 것 2048)
#   6. 재질과 그림의 이름을 tripo_<이름>으로 고친다
# 결과: tools/_raw/3d/clean/<이름>.glb 와 report.json. 장소 빌드는 real_lib.Real.cleaned("<이름>")으로 부른다.
# 확인: blender --background --factory-startup --python tools/3d/inspect_tripo.py -- tools/_raw/3d/clean tools/_raw/3d/clean/_look
import bpy, bmesh, sys, os, json, math, logging, io, contextlib
from mathutils import Vector, Matrix

RAW = r"D:\ai-mystery-game\tools\_raw\3d\tripo"
OUT = r"D:\ai-mystery-game\tools\_raw\3d\clean"
PI = math.pi

# 이름: src(받은 파일), 맞춤 fit=(축, m) 또는 size=(x, y, z), rot(도. 돌린 뒤 앞이 −Y), tex(텍스처 한 변),
#       parts=[(이름, 맞춤)] (키가 큰 조각부터), flat=True(넓은 평면이 위를 보게 세운다), note
OQ = "one_question/"
SPEC = {
    # ── 편집국 ──
    "desk_partition": dict(src=OQ + "desk_partition.glb", fit=("x", 1.5), note="칸막이 책상. 앉는 쪽이 −Y"),
    "copier": dict(src=OQ + "copier.glb", fit=("z", 1.15)),
    "file_cabinet": dict(src=OQ + "file_cabinet.glb", fit=("z", 1.32)),
    "newspaper_stack": dict(src=OQ + "newspaper_stack.glb", fit=("x", 0.42)),
    "whiteboard": dict(src=OQ + "whiteboard.glb", fit=("z", 1.8)),
    "press_chairs": dict(src=OQ + "press_chairs.glb", fit=("x", 1.65)),
    "tv_camera": dict(src=OQ + "tv_camera.glb", fit=("z", 1.5)),
    "planter": dict(src=OQ + "planter.glb", fit=("x", 1.2)),
    # ── 새솔고 ──
    "cctv_monitors": dict(src=OQ + "cctv_monitors.glb", fit=("x", 1.12), note="모니터 넷과 자판, 마우스. 책상 위에 통째로 놓는다"),
    "reception_desk": dict(src=OQ + "reception_desk.glb", fit=("x", 2.2)),
    "consult_table": dict(src=OQ + "consult_table.glb", fit=("x", 1.8)),
    "dome_camera": dict(src=OQ + "dome_camera.glb", flat=True, fit=("x", 0.14), tex=2048, note="천장에 붙는다: 윗면이 평평하고 렌즈가 −Y 아래쪽을 본다"),
    "bullet_camera": dict(src=OQ + "bullet_camera.glb", rot=-90, fit=("y", 0.34), note="벽에 붙는다: 받침이 +Y, 렌즈가 −Y"),
    "lectern": dict(src=OQ + "lectern.glb", fit=("z", 1.12)),
    # ── 태윤의 방 ──
    "study_desk": dict(src=OQ + "study_desk.glb", parts=[("study_desk", ("x", 1.4)), ("study_chair", ("z", 0.95))], note="책장 달린 책상과 의자를 뗀다"),
    "wardrobe": dict(src=OQ + "wardrobe.glb", fit=("z", 1.95)),
    "lens_case": dict(src=OQ + "lens_case.glb", tex=2048, parts=[("lens_bottle", ("z", 0.085)), ("lens_case", ("x", 0.068))], note="약병과 렌즈 통을 뗀다"),
    "wristwatch": dict(src=OQ + "wristwatch.glb", fit=("z", 0.08), tex=2048, note="줄을 고리로 세워 둔 시계. 판이 −Y"),
    # ── 루미온 랩 ──
    "lab_bench": dict(src=OQ + "lab_bench.glb", fit=("x", 2.4)),
    "optical_table": dict(src=OQ + "optical_table.glb", fit=("x", 1.8)),
    "microscope": dict(src=OQ + "microscope.glb", fit=("z", 0.42)),
    "ir_remote": dict(src=OQ + "ir_remote.glb", fit=("y", 0.17), tex=2048, note="눕혀 둔 리모컨. 빛이 나오는 앞 끝이 −Y"),
    "parts_boxes": dict(src=OQ + "parts_boxes.glb", fit=("x", 1.1)),
    "workbench": dict(src=OQ + "workbench.glb", fit=("x", 1.4)),
    # ── 바깥 (이번 범위의 장소에는 놓지 않지만 함께 다듬어 둔다) ──
    "bollard": dict(src=OQ + "bollard.glb", fit=("z", 0.9)),
    "bus_stop": dict(src=OQ + "bus_stop.glb", fit=("x", 3.4)),
    "delivery_scooter": dict(src=OQ + "delivery_scooter.glb", fit=("x", 1.85)),
    "street_lamp": dict(src=OQ + "street_lamp.glb", fit=("z", 6.5)),
    "utility_pole": dict(src=OQ + "utility_pole.glb", fit=("z", 9.0)),
    "vending_machine": dict(src=OQ + "vending_machine.glb", fit=("z", 1.83)),
    # ── 앞서 받아 둔 것 (교실과 방의 가구) ──
    "school_desk": dict(src="school_desk.glb", size=(0.65, 0.45, 0.72)),
    "school_chair": dict(src="school_chair.glb", size=(0.40, 0.43, 0.76)),
    "teacher_podium": dict(src="teacher_podium.glb", fit=("z", 1.05)),
    "locker_cabinet": dict(src="locker_cabinet.glb", size=(0.95, 0.5, 1.9)),
    "office_desk": dict(src="office_desk.glb", fit=("z", 0.74)),
    "office_chair": dict(src="office_chair.glb", size=(0.6, 0.6, 0.95)),
    "bookshelf": dict(src="bookshelf.glb", fit=("z", 1.15)),
    "single_bed": dict(src="single_bed.glb", fit=("y", 2.0)),
    "sofa": dict(src="sofa.glb", fit=("x", 2.0)),
    "water_dispenser": dict(src="water_dispenser.glb", fit=("z", 1.25)),
    "recycle_bin": dict(src="recycle_bin.glb", fit=("z", 0.95)),
}


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures, bpy.data.actions, bpy.data.collections):
        for b in list(block):
            if b.users == 0:
                block.remove(b)


def load(path):
    """glb의 메시를 모두 합쳐 bmesh 하나로. 재질 목록도 함께 돌려준다."""
    logging.disable(logging.CRITICAL)
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            bpy.ops.import_scene.gltf(filepath=path)
    finally:
        logging.disable(logging.NOTSET)
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.context.view_layer.update()
    base = objs[0]
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=base, selected_objects=objs, selected_editable_objects=objs):
            bpy.ops.object.join()
    me = base.data
    me.transform(base.matrix_world)
    base.matrix_world = Matrix.Identity(4)
    return base, me


def island_ids(bm):
    """면마다 이어진 조각의 번호를 붙인다. [(면 목록)] 을 돌려준다."""
    seen, out = set(), []
    for f0 in bm.faces:
        if f0.index in seen:
            continue
        seen.add(f0.index)
        stack, isl = [f0], []
        while stack:
            f = stack.pop()
            isl.append(f)
            for v in f.verts:
                for g in v.link_faces:
                    if g.index not in seen:
                        seen.add(g.index)
                        stack.append(g)
        out.append(isl)
    return out


def bounds(verts):
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for v in verts:
        lo = Vector(map(min, lo, v.co))
        hi = Vector(map(max, hi, v.co))
    return lo, hi


def flat_up(bm):
    """가장 넓은 평면(붙이는 면)이 +Z를 보게 세우고, 아래로 처진 쪽(렌즈)이 −Y를 보게 돌린다."""
    acc = {}
    for f in bm.faces:
        n = f.normal
        key = (round(n.x * 12), round(n.y * 12), round(n.z * 12))
        e = acc.setdefault(key, [0.0, Vector()])
        a = f.calc_area()
        e[0] += a
        e[1] += n * a
    n = max(acc.values(), key=lambda e: e[0])[1].normalized()
    bmesh.ops.transform(bm, matrix=n.rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4(), verts=bm.verts)
    lo, hi = bounds(bm.verts)
    mid = (lo + hi) / 2
    low = [v.co for v in bm.verts if v.co.z < lo.z + (hi.z - lo.z) * 0.3]
    c = sum(low, Vector()) / max(1, len(low)) - mid
    if c.xy.length > 1e-4:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(-PI / 2 - math.atan2(c.y, c.x), 4, "Z"), verts=bm.verts)
    return n


def settle(bm, fit=None, size=None):
    """바닥 가운데를 원점으로, 치수를 맞추고, 바닥에 닿는 꼭짓점을 z=0에 붙인다. 실제 크기를 돌려준다."""
    lo, hi = bounds(bm.verts)
    bmesh.ops.translate(bm, vec=Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)), verts=bm.verts)
    d = hi - lo
    if size:
        k = Vector((size[0] / d.x, size[1] / d.y, size[2] / d.z))
    else:
        s = fit[1] / d["xyz".index(fit[0])]
        k = Vector((s, s, s))
    bmesh.ops.scale(bm, vec=k, verts=bm.verts)
    lo, hi = bounds(bm.verts)
    snap = min(0.003, (hi.z - lo.z) * 0.004)
    n = 0
    for v in bm.verts:
        if v.co.z < snap:
            v.co.z = 0.0
            n += 1
    return hi - lo, n


def volume_sign(bm):
    return sum(f.calc_center_median().dot(f.normal) * f.calc_area() for f in bm.faces)


def shrink_images(me, key, tex):
    out = []
    for m in me.materials:
        if not m:
            continue
        m.name = "tripo_" + key
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image:
                im = n.image
                if max(im.size) > tex:
                    im.scale(tex, tex)
                    im.pack()
                im.name = "tripo_%s_%s" % (key, im.name.rsplit("_", 1)[-1].split(".")[0])
                out.append("%s %dx%d" % (im.name, *im.size))
    return sorted(set(out))


def export(obj, path):
    for o in bpy.data.objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    logging.disable(logging.CRITICAL)
    try:
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_cameras=False, export_lights=False, export_animations=False)
    finally:
        logging.disable(logging.NOTSET)
    return os.path.getsize(path)


def clean(name, spec):
    reset()
    path = os.path.join(RAW, spec["src"])
    if not os.path.exists(path):
        return {"missing": spec["src"]}
    obj, me = load(path)
    raw_verts = len(me.vertices)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if spec.get("rot"):
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.radians(spec["rot"]), 4, "Z"), verts=bm.verts)
    bm.normal_update()
    if spec.get("flat"):
        flat_up(bm)
        bm.normal_update()
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    isl = island_ids(bm)
    parts = spec.get("parts") or [(name, None)]
    report = {}
    if len(parts) > 1:
        # 키가 큰 조각부터 하나씩 주인이 된다. 남은 작은 조각은 가까운 주인에게 붙는다
        def info(faces):
            lo, hi = bounds({v for f in faces for v in f.verts})
            return (hi.z - lo.z), (lo + hi) / 2
        ranked = sorted(isl, key=lambda fs: (-len(fs)))[:len(parts)]
        ranked.sort(key=lambda fs: -info(fs)[0])
        owner = {}
        for i, fs in enumerate(ranked):
            for f in fs:
                owner[f.index] = i
        centers = [info(fs)[1] for fs in ranked]
        for fs in isl:
            if fs[0].index in owner:
                continue
            c = info(fs)[1]
            k = min(range(len(ranked)), key=lambda i: (centers[i] - c).length)
            for f in fs:
                owner[f.index] = k
    else:
        owner = {f.index: 0 for f in bm.faces}
    tex = spec.get("tex", 1024)
    images = None
    for i, (pname, pfit) in enumerate(parts):
        b2 = bm.copy()
        b2.faces.ensure_lookup_table()
        gone = [f for f in b2.faces if owner[f.index] != i]
        if gone:
            bmesh.ops.delete(b2, geom=gone, context="FACES")
            loose = [v for v in b2.verts if not v.link_faces]
            if loose:
                bmesh.ops.delete(b2, geom=loose, context="VERTS")
        b2.normal_update()
        if volume_sign(b2) < 0:
            bmesh.ops.reverse_faces(b2, faces=b2.faces)
        dims, snapped = settle(b2, fit=pfit or spec.get("fit"), size=None if pfit else spec.get("size"))
        m2 = me.copy()
        b2.to_mesh(m2)
        b2.free()
        m2.name = "tripo_" + pname
        o2 = bpy.data.objects.new(pname, m2)
        bpy.context.scene.collection.objects.link(o2)
        if images is None:
            images = shrink_images(m2, name, tex)
        m2.calc_loop_triangles()
        size = export(o2, os.path.join(OUT, pname + ".glb"))
        report[pname] = dict(src=spec["src"], size=[round(v, 3) for v in dims], tris=len(m2.loop_triangles), verts=len(m2.vertices), raw_verts=raw_verts,
                             islands=len(isl), floor_verts=snapped, images=images, bytes=size, note=spec.get("note", ""))
        bpy.data.objects.remove(o2, do_unlink=True)
    bm.free()
    return report


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    os.makedirs(OUT, exist_ok=True)
    rp = os.path.join(OUT, "report.json")
    report = json.load(open(rp, encoding="utf-8")) if os.path.exists(rp) else {}
    for name, spec in SPEC.items():
        if argv and name not in argv:
            continue
        r = clean(name, spec)
        if "missing" in r:
            print("MISSING", name, r["missing"])
            continue
        report.update(r)
        for k, v in r.items():
            print("CLEAN %-16s %s tris=%d verts=%d(%d) %s %dKB" % (k, v["size"], v["tris"], v["verts"], v["raw_verts"], v["images"][0].split(" ")[-1] if v["images"] else "-", v["bytes"] // 1024))
    json.dump(report, open(rp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("DONE", len(report))
