# 뼈대가 든 인물 glb(public/assets/3d/chars)에 자세를 잡아 움직이지 않는 메시 하나로 굽는다 — Blender 안에서 쓴다.
#   import pose_char; me = pose_char.bake("taeyun", "sit", height=1.72, decimate=0.2)
# 재현 장면의 앉은 수험생과 서 있는 감독관처럼, 대화하지 않고 자리만 채우는 사람에 쓴다 (말을 거는 인물은 게임이 glb를 따로 불러 움직인다).
# 뼈대는 Mixamo 이름이고 인물은 -Y를 본다. 돌리는 축은 모두 뼈대 좌표(= 세계 좌표)로 준다: 뼈마다 다른 제 축을 몰라도 된다.
# 결과 메시: 앞이 -Y, 발바닥이 z = 0, 원점은 골반의 바로 아래. 실제 크기(m).
import bpy, math, os, io, contextlib, logging
from mathutils import Matrix, Vector

CHARS = r"D:\ai-mystery-game\public\assets\3d\chars"
B = "mixamorig:"
# (뼈, 축, 도) 차례대로. 부모부터 적는다. X축 +는 윗몸을 앞으로 숙이는 쪽, -는 다리와 팔을 앞으로 드는 쪽이다.
POSES = {
    "sit": [("Spine", "X", 9), ("Spine2", "X", 7), ("Neck", "X", 14), ("Head", "X", 16),
            ("LeftUpLeg", "X", -80), ("RightUpLeg", "X", -80), ("LeftLeg", "X", 82), ("RightLeg", "X", 82),
            ("LeftArm", "X", -38), ("RightArm", "X", -38), ("LeftArm", "Y", 14), ("RightArm", "Y", -14),
            ("LeftForeArm", "X", -62), ("RightForeArm", "X", -62), ("LeftForeArm", "Z", -34), ("RightForeArm", "Z", 34)],
    # 답을 적는 자세: 오른손이 종이 위에, 고개를 더 숙인다
    "write": [("Spine", "X", 12), ("Spine2", "X", 10), ("Neck", "X", 18), ("Head", "X", 20),
              ("LeftUpLeg", "X", -80), ("RightUpLeg", "X", -80), ("LeftLeg", "X", 82), ("RightLeg", "X", 82),
              ("LeftArm", "X", -34), ("RightArm", "X", -46), ("LeftArm", "Y", 14), ("RightArm", "Y", -10),
              ("LeftForeArm", "X", -64), ("RightForeArm", "X", -56), ("LeftForeArm", "Z", -42), ("RightForeArm", "Z", 22)],
    "stand": [],                                             # idle 동작의 첫 장면을 그대로 쓴다
}


def _import(char):
    before = set(bpy.data.objects)
    logging.disable(logging.CRITICAL)
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            bpy.ops.import_scene.gltf(filepath=os.path.join(CHARS, char + ".glb"))
    finally:
        logging.disable(logging.NOTSET)
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == "ARMATURE")
    body = max((o for o in new if o.type == "MESH"), key=lambda o: len(o.data.polygons))
    return new, arm, body


def _rest_height(body):
    zs = [(body.matrix_world @ v.co).z for v in body.data.vertices]
    return max(zs) - min(zs)


def bake(char, pose="sit", height=1.7, decimate=0.25, name=None):
    acts = set(bpy.data.actions)
    new, arm, body = _import(char)
    h0 = _rest_height(body)
    ad = arm.animation_data
    if pose == "stand":
        act = next((a for a in bpy.data.actions if a not in acts and a.name.startswith("idle")), None)
        if act and ad:
            ad.action = act
            try:
                ad.action_slot = act.slots[0]
            except Exception:
                pass
            bpy.context.scene.frame_set(int(act.frame_range[0]) + 1)
    else:
        if ad:
            ad.action = None
        for pb in arm.pose.bones:
            pb.matrix_basis = Matrix.Identity(4)
        bpy.context.view_layer.update()
        for bone, axis, deg in POSES[pose]:
            pb = arm.pose.bones[B + bone]
            head = pb.matrix.translation.copy()
            pb.matrix = Matrix.Translation(head) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-head) @ pb.matrix
            bpy.context.view_layer.update()
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    hip = (arm.matrix_world @ arm.pose.bones[B + "Hips"].matrix).translation.copy()
    me = bpy.data.meshes.new_from_object(body.evaluated_get(dg))
    me.transform(body.matrix_world)
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
    for a in [a for a in bpy.data.actions if a not in acts]:
        bpy.data.actions.remove(a)
    s = height / h0
    zmin = min(v.co.z for v in me.vertices)
    me.transform(Matrix.Diagonal((s, s, s, 1)) @ Matrix.Translation((-hip.x, -hip.y, -zmin)))
    key = name or "%s_%s" % (char, pose)
    if decimate < 1.0:
        tmp = bpy.data.objects.new("tmp_pose", me)
        bpy.context.scene.collection.objects.link(tmp)
        mod = tmp.modifiers.new("d", "DECIMATE")
        mod.ratio = decimate
        me2 = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(tmp, do_unlink=True)
        bpy.data.meshes.remove(me)
        me = me2
    for p in me.polygons:
        p.use_smooth = True
    me.name = "pose_" + key
    for m in me.materials:
        if m:
            m.name = "pose_" + key
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image:
                    n.image.name = "pose_%s_%s" % (key, n.image.name.rsplit("_", 1)[-1])
    return me
