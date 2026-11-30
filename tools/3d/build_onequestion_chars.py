# 「부정행위」의 인물: Tripo에서 리깅과 동작(idle, agree)까지 끝낸 glb를 메시와 뼈대만 남겨 다시 싼다.
# 동작 이름이 겹치지 않게 한 사람에 Blender 한 번씩 돌린다:
#   for n in yeom pyeon taeyun lab_head; do blender --background --factory-startup --python tools/3d/build_onequestion_chars.py -- $n; done
# 결과: public/assets/3d/chars/<이름>.glb (Draco, WebP). 모현주는 이미 있는 bae.glb를 쓴다.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "build_props.py"), encoding="utf-8").read()
exec(compile(src, "build_props.py", "exec"), globals())

names = sys.argv[sys.argv.index("--") + 1:]
for n in names:
    c, clips = build_char(os.path.join("one_question", n + ".glb"), n)
    # 텍스처를 1024로 줄인다 (서 있는 인물은 가까이 가도 화면의 절반을 넘지 않는다)
    for o in c.all_objects:
        if o.type != "MESH":
            continue
        for m in o.data.materials:
            m.name = "char_" + n
            for node in m.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image and max(node.image.size) > 1024:
                    node.image.scale(1024, 1024)
                    node.image.pack()
    size = export_char(n)
    print("CHAR", n, clips, size // 1024, "KB")
