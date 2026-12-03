# 「부정행위」 다섯 공간의 사실화 — Blender에서 실행한다. 장소마다 Blender를 한 번씩 띄운다(조명을 구울 때 다른 장소가 섞이지 않게).
#   blender --background --factory-startup --python tools/3d/build_onequestion_real.py -- newsroom [quick | nobake]
#   차례: 파일을 비운다 → 블록아웃(충돌 면과 자리) → 사실화 → 조명 석 장(lamp / sky / sun) → oq_<site>.glb → tools/_raw/3d/blend/oq_<site>.blend
# 먼저: python tools/3d/make_onequestion_textures.py  (글자가 든 그림),  tools/3d/clean_tripo.py (Tripo 소품 다듬기)
# 방과 붙박이, 글자가 든 것, 단서가 되는 것은 여기서 손으로 짓는다. 가구와 기기는 다듬어 둔 Tripo 소품(tools/_raw/3d/clean)을 놓는다.
# 앉은 수험생과 서 있는 감독관은 인물 glb에 자세를 잡아 구운 것이다(pose_char.py).
# 해의 방향·색·세기와 range는 public/js/data/sites/one-question.js의 light, lightmap과 같아야 한다 (three.js의 (x, y, z) = Blender의 (x, z, -y)).
import bpy, sys, os, importlib, math
import numpy as np
from mathutils import Vector

HERE = r"D:\ai-mystery-game\tools\3d"
SITES_OUT = r"D:\ai-mystery-game\public\assets\3d\sites"
BLEND = r"D:\ai-mystery-game\tools\_raw\3d\blend"
if HERE not in sys.path:
    sys.path.insert(0, HERE)
P = {"__name__": "prologue_real"}                      # 프롤로그가 쓰는 조각(벽, 책, 화분, 책상, 먼 동네, 하늘)을 그대로 빌린다
exec(open(os.path.join(HERE, "build_prologue_real.py"), encoding="utf-8").read(), P)
import blockout_lib, onequestion_layout as L, real_lib, build_onequestion_blockout as BO, pose_char
for m in (L, BO, pose_char):
    importlib.reload(m)
from real_lib import Real, common_materials, PI

DOOR = 2.05
YAW = {"-y": 0.0, "+x": PI / 2, "+y": PI, "-x": -PI / 2}       # 소품의 앞(-Y)을 이쪽으로 돌린다
pic, shell, books, plant, blinds, shelf_unit, ceiling_lamps, clock = (P[k] for k in ("pic", "shell", "books", "plant", "blinds", "shelf_unit", "ceiling_lamps", "clock"))
far_town, far_materials, sky, interior_materials, office_desk = (P[k] for k in ("far_town", "far_materials", "sky", "interior_materials", "desk"))


def sun(g):
    """게임의 해 방향 (x, y, z) → Blender."""
    return (g[0], -g[2], g[1])


RANGE = {"lamp": 0.8, "sky": 0.8, "sun": 0.45}
BAKE = {
    "newsroom": dict(out="oq_newsroom", sun_dir=sun((0.35, 0.5, 0.78)), sun_color=(1.0, 0.90, 0.77), sun_strength=2.6, sky_color=(0.80, 0.85, 0.90), sky_strength=0.9, lamp=1.0, range=RANGE),
    "admin": dict(out="oq_admin", sun_dir=sun((-0.5, 0.5, -0.7)), sun_color=(1.0, 0.94, 0.85), sun_strength=2.4, sky_color=(0.82, 0.85, 0.88), sky_strength=0.9, lamp=1.0, range=RANGE),
    "floor3": dict(out="oq_floor3", sun_dir=sun((0.25, 0.5, 0.83)), sun_color=(1.0, 0.89, 0.74), sun_strength=3.0, sky_color=(0.80, 0.85, 0.90), sky_strength=0.9, lamp=1.0, range=RANGE),
    "taeyun": dict(out="oq_taeyun", sun_dir=sun((-0.3, 0.45, 0.84)), sun_color=(1.0, 0.88, 0.72), sun_strength=2.8, sky_color=(0.80, 0.85, 0.90), sky_strength=0.9, lamp=1.0, range=RANGE),
    "lab": dict(out="oq_lab", sun_dir=sun((-0.8, 0.45, 0.2)), sun_color=(1.0, 0.94, 0.86), sun_strength=2.2, sky_color=(0.82, 0.85, 0.88), sky_strength=0.9, lamp=1.0, range=RANGE),
}


# ═══════════ 함께 쓰는 조각 ═══════════
def begin(site, seed=7):
    P["reset"]()
    BO.BUILDERS[site]()                                  # 충돌 면과 자리
    for n in ("arch", "furniture"):                       # 회색 상자는 치운다 (블록아웃 glb는 따로 남아 있다)
        c = bpy.data.collections["%s_%s" % (site, n)]
        for o in list(c.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(c)
    R = Real(site, seed)
    R.px = "oq_%s_" % site
    common_materials(R)
    far_materials(R)
    interior_materials(R)
    R.pbr("lamp", (1, 1, 1), 0.4, emit=(1.0, 0.97, 0.92), emit_strength=9.0, bake_emit=9.0)
    R.pbr("dado_green", (0.60, 0.70, 0.64), 0.6)
    R.pbr("door_wood", R.tex_grain("doorwood", (0.66, 0.52, 0.36), strength=0.05), 0.5)
    R.pbr("cardboard", (0.56, 0.42, 0.27), 0.9)
    R.pbr("fabric_dark", (0.16, 0.17, 0.19), 0.95)
    R.pbr("screen_off", (0.015, 0.015, 0.02), 0.2)
    R.pbr("led_green", (0.1, 0.5, 0.15), 0.4, emit=(0.2, 1.0, 0.3), emit_strength=3.0, bake_emit=0.0)
    R.pbr("led_red", (0.5, 0.1, 0.1), 0.4, emit=(1.0, 0.15, 0.1), emit_strength=3.0, bake_emit=0.0)
    R.pbr("terrazzo", *R.tex_speckle("terrazzo", (0.66, 0.65, 0.61), 0.09, fine=1.4, coarse=4, stain=0.1, rough=(0.2, 0.5)))
    R._top = {}
    return R


def dims(me):
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    return co.min(0), co.max(0)


def top_z(R, me):
    """소품의 윗판 높이: 위를 보는 면이 가장 넓게 모인 높이 (책상, 실험대, 탁자)."""
    if me.name not in R._top:
        n = len(me.polygons)
        nz, ar, ce = np.empty(n * 3, np.float32), np.empty(n, np.float32), np.empty(n * 3, np.float32)
        me.polygons.foreach_get("normal", nz)
        me.polygons.foreach_get("area", ar)
        me.polygons.foreach_get("center", ce)
        nz, cz = nz.reshape(-1, 3)[:, 2], ce.reshape(-1, 3)[:, 2]
        H = float(cz.max())
        ok = (nz > 0.9) & (cz > 0.3 * H)
        hist, edges = np.histogram(cz[ok], bins=max(8, int(H / 0.012)), range=(0, H), weights=ar[ok])
        i = int(hist.argmax())
        R._top[me.name] = float((edges[i] + edges[i + 1]) / 2)
    return R._top[me.name]


def put(R, name, asset, x, y, face="-y", z=0.0, size=None, top=None, k=None, dec=1.0, c=None, turn=0.0, key=None):
    """다듬어 둔 Tripo 소품을 놓는다. face: 소품의 앞이 보는 쪽. size: 놓인 뒤의 (x, y, z) 크기 — None인 축은 나머지의 비율을 따른다.
    k: 한 가지 배율. top: 윗판이 이 높이에 오도록 높이를 맞춘다. turn: 조금 틀어 놓는다(rad)."""
    me = R.cleaned(asset, dec, key)
    lo, hi = dims(me)
    d = hi - lo
    s = [k or 1.0] * 3
    if size:
        want = [size[1], size[0], size[2]] if face[1] == "x" else list(size)
        given = [want[i] / d[i] for i in range(3) if want[i]]
        avg = sum(given) / len(given)
        s = [want[i] / d[i] if want[i] else avg for i in range(3)]
    if top:
        s[2] = top / top_z(R, me)
    return R.place(name, me, (x, y, z), YAW[face] + turn, c, scale=tuple(s))


def top_at(o, x, y, zmax=3.0):
    """놓인 물건의 (x, y) 자리 윗면의 높이 (그 위에 다른 것을 얹을 때)."""
    bpy.context.view_layer.update()
    inv = o.matrix_world.inverted()
    ok, loc, _n, _i = o.ray_cast(inv @ Vector((x, y, zmax)), (inv.to_3x3() @ Vector((0, 0, -1))).normalized())
    return (o.matrix_world @ loc).z if ok else None


def collider(R, name, lo, hi):
    """블록아웃에 없던 충돌 상자를 더한다 (새로 들인 가구)."""
    ctr = [(lo[i] + hi[i]) / 2 for i in range(3)]
    h = [(hi[i] - lo[i]) / 2 for i in range(3)]
    me = bpy.data.meshes.new("col_" + name)
    me.from_pydata([(sx * h[0], sy * h[1], sz * h[2]) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)], [], blockout_lib.FACES)
    o = bpy.data.objects.new("col_" + name, me)
    o.location = ctr
    o.display_type, o.hide_render = "WIRE", True
    bpy.data.collections[R.site + "_colliders"].objects.link(o)
    return o


def slab(R, name, center, w, h, normal, t0, t1, mat, c=None):
    """벽면에서 t0~t1만큼 나온 판. center는 벽면 위의 점, normal은 판이 보는 쪽."""
    ax, s = (0 if normal[1] == "x" else 1), (1 if normal[0] == "+" else -1)
    lo, hi = [0, 0, center[2] - h / 2], [0, 0, center[2] + h / 2]
    lo[ax], hi[ax] = center[ax] + s * t0, center[ax] + s * t1
    lo[1 - ax], hi[1 - ax] = center[1 - ax] - w / 2, center[1 - ax] + w / 2
    return R.box(name, lo, hi, mat, c)


def off(center, normal, d, du=0.0, dz=0.0):
    """벽면의 점을 벽에서 d만큼 띄우고, 벽을 따라 du, 위로 dz 옮긴다. du는 그 벽을 마주 보고 선 사람의 오른쪽이 +."""
    ax, s = (0 if normal[1] == "x" else 1), (1 if normal[0] == "+" else -1)
    p = list(center)
    p[ax] += s * d
    right = {"+x": 1, "-x": -1, "+y": -1, "-y": 1}[normal]
    p[1 - ax] += right * du
    p[2] += dz
    return tuple(p)


def board(R, name, center, w, h, normal, mat="cork", frame="alu"):
    """벽에 건 판(게시판, 화이트보드). 그림을 붙일 깊이를 돌려준다."""
    slab(R, name + "_frame", center, w + 0.06, h + 0.06, normal, 0, 0.016, frame)
    slab(R, name, center, w, h, normal, 0.016, 0.022, mat)
    return 0.0235


def paper(R, name, file, center, w, h, normal="+z", rot=0.0, c=None, rough=0.8):
    """그림 한 장. 재질은 파일마다 하나."""
    key = "pic_" + file.split(".")[0]
    if key not in R.M:
        R.pbr(key, R.picture(file), rough)
    return R.quad(name, center, w, h, key, c, rot=rot, normal=normal)


def screen(R, name, file, center, w, h, normal, strength=1.0):
    """켜져 있는 화면: 그림이 스스로 빛난다 (조명에는 굽지 않는다)."""
    key = "scr_" + file.split(".")[0]
    if key not in R.M:
        R.pbr(key, (0.02, 0.02, 0.02), 0.25, emit=R.picture(file), emit_strength=strength, bake_emit=0.0)
    return R.quad(name, center, w, h, key, R.DECAL, normal=normal)


def group(R, name, hidden=False):
    """사건 데이터가 이름으로 켜고 끄는 묶음. hidden이면 처음에는 꺼져 있다: 조명을 구울 때 가린다."""
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.2
    R.FURN.objects.link(e)
    e["bake_hide"] = bool(hidden)
    return e


def adopt(parent, objs):
    for o in objs:
        if o is None:
            continue
        o.parent = parent
        o["bake_hide"] = bool(parent.get("bake_hide"))


def door_leaf(R, name, lo, hi, mat="door_wood", c=None, knob=None):
    """문짝 한 장. knob: 손잡이 상자의 (lo, hi)."""
    out = [R.box(name, lo, hi, mat, c, uv=1.0)]
    if knob:
        out.append(R.box(name + "_knob", knob[0], knob[1], "alu", c))
    return out


def stub(R, name, lo, hi, h, open_side, floor="terrazzo", wall="wall_grey", lamp=False):
    """문밖으로 조금 보이는 복도 한 토막. open_side: 방과 맞닿아 열린 쪽 (-x, +x, -y, +y)."""
    (x0, y0), (x1, y1) = lo, hi
    R.box(name + "_floor", (x0, y0, -0.08), (x1, y1, 0), floor, uv=1.2)
    R.box(name + "_ceiling", (x0, y0, h), (x1, y1, h + 0.06), "ceil_tile", uv=1.2)
    t = 0.08
    sides = {"-x": (x0 - t, y0, x0, y1), "+x": (x1, y0, x1 + t, y1), "-y": (x0 - t, y0 - t, x1 + t, y0), "+y": (x0 - t, y1, x1 + t, y1 + t)}
    for k, (a, b, c_, d) in sides.items():
        if k != open_side:
            R.box("%s_w%s" % (name, k[0] + k[1]), (a, b, 0), (c_, d, h), wall, uv=1.5)
    if lamp:
        R.lamp("lamp_" + name, (x0 + x1) / 2, (y0 + y1) / 2, h, 0.6, 0.3)


def outside(R, center, ground_z, own, near=14, far=58, n=90, tall=0.25, hmin=6, hmax=16, top=(0.42, 0.56, 0.80), horizon=(0.86, 0.88, 0.90), haze=(0.78, 0.80, 0.82)):
    far_town(R, center, near, far, ground_z, n=n, tall=tall, hmin=hmin, hmax=hmax, own=own)
    sky(R, top, horizon, haze, strength=1.0)


def room_cull(x0, y0, x1, y1, h, more=None, pad=0.06):
    """방을 둘러싼 벽의 바깥 면과 천장 위는 보이지 않는다."""
    def cull(c, n):
        if c.z > h + 0.05 and n.z > 0.5:
            return True
        if more and more(c, n):
            return False
        return (c.x < x0 - pad and n.x < -0.5) or (c.x > x1 + pad and n.x > 0.5) or (c.y < y0 - pad and n.y < -0.5) or (c.y > y1 + pad and n.y > 0.5)
    return cull


def stack(R, name, x, y, z, n=4, w=0.21, d=0.29, c=None, rot=0.0):
    """책이나 문제집을 눕혀 쌓은 더미. 맨 윗면의 높이를 돌려준다."""
    for i in range(n):
        t = R.rng.uniform(0.014, 0.028)
        R.box("%s_%d" % (name, i), (x - w / 2, y - d / 2, z), (x + w / 2, y + d / 2, z + t), R.rng.choice(("book_red", "book_blue", "book_green", "book_yellow", "book_grey", "paper")), c,
              rot=rot + R.rng.uniform(-0.12, 0.12))
        z += t
    return z


# ═══════════ 편집국 「일간 온새」 사회부 ═══════════
def island(R, tag, rect, mine=None):
    """칸막이 책상 여덟 자리: 가운데 칸막이를 등지고 마주 앉는다."""
    ix0, iy0, ix1, iy1 = rect
    ym, n = (iy0 + iy1) / 2, 4
    w = (ix1 - ix0) / n
    for i in range(n):
        cx = ix0 + w * (i + 0.5)
        for s, row in ((1, "n"), (-1, "s")):
            nm = "%s%d%s" % (tag, i, row)
            co = bpy.data.objects.get("col_island_%s_chair%d%s" % (tag, i, row))
            if co:
                co.location.x = cx
            if mine == (i, row):
                continue
            put(R, "desk_" + nm, "desk_partition", cx, ym + s * 0.352, "+y" if s > 0 else "-y", size=(w - 0.02, 0.69, None), top=0.74, dec=0.35)
            put(R, "chair_" + nm, "office_chair", cx + R.rng.uniform(-0.08, 0.08), ym + s * (1.0 + R.rng.uniform(0, 0.1)), "-y" if s > 0 else "+y", dec=0.4, turn=R.rng.uniform(-0.5, 0.5))
    return w


def build_newsroom():
    R = begin("newsroom", 11)
    F = R.FURN
    x0, y0, x1, y1 = L.NEWSROOM["room"]
    h = L.NEWSROOM["h"]
    d0, d1 = L.NEWSROOM["door"]
    ct = R.tex_tiles("carpettile", 2, 2, (0.30, 0.33, 0.37), (0.24, 0.26, 0.29), S=512, gap=1, jitter=0.07)
    R.pbr("carpet_tile", ct, 0.97)
    R.pbr("elev", R.picture("pl_elevator.png"), 0.35, 0.6)
    WK = dict(base="base", frame="sash", glass="glass", sill="sill", door="wood_dark", uv=1.5)
    shell(R, "room", x0, y0, x1, y1, h, "carpet_tile", floor_uv=1.0)
    R.wall("room_ws", (x0, y0), (x1, y0), h, gaps=[(a, b, 0.9, 2.2) for a, b in L.NEWSROOM["windows"]], mat="wall_white", inside=+1, **WK)
    R.wall("room_wn", (x0, y1), (x1, y1), h, mat="wall_white", inside=-1, **WK)
    R.wall("room_ww", (x0, y0), (x0, y1), h, mat="wall_white", inside=+1, **WK)
    R.wall("room_we", (x1, y0), (x1, y1), h, gaps=[(d0, d1, 0, DOOR)], mat="wall_white", inside=-1, **WK)
    ceiling_lamps(R, "room", [(-3.6, -1.6), (0.0, -1.6), (3.6, -1.6), (-3.6, 1.6), (0.0, 1.6), (3.6, 1.6)], h)
    for i, (a, b) in enumerate(L.NEWSROOM["windows"]):
        blinds(R, "blind%d" % i, a + 0.05, b - 0.05, 1.62, 2.18, y0 + 0.11, 0)
    # 승강기 홀: 문밖으로 한 걸음
    stub(R, "hall", (x1 + 0.075, d0 - 0.6), (x1 + 1.7, d1 + 0.6), h, "-x", floor="floor_tile", lamp=True)
    R.quad("elevator_door", (x1 + 1.695, (d0 + d1) / 2, 1.1), 1.4, 2.2, "elev", R.STATIC, normal="-x")
    # 책상 섬 둘. 내 자리는 첫 섬 북쪽 줄의 서쪽 끝: 모니터 대신 노트북
    w = island(R, "a", L.ISLAND_A, mine=(0, "n"))
    island(R, "b", L.ISLAND_B)
    ix0, iy0, ix1, iy1 = L.ISLAND_A
    ym = (iy0 + iy1) / 2
    office_desk(R, "my_desk", (ix0 + 0.01, ym + 0.02, 0), (ix0 + w - 0.01, iy1, 0.74), front="+y", screen=False, clutter=False)
    R.box("my_laptop_base", (-3.63, -1.0, 0.74), (-3.27, -0.76, 0.756), "steel", F)
    R.box("my_laptop_keys", (-3.60, -0.985, 0.756), (-3.30, -0.86, 0.758), "black", F)
    R.box("my_laptop_lid", (-3.63, -1.03, 0.756), (-3.27, -1.016, 0.99), "steel", F)
    screen(R, "my_laptop_screen", "oq_laptop.png", (-3.45, -1.0145, 0.874), 0.335, 0.21, "+y", 0.9)
    R.box("my_phone", (-3.03, -0.8, 0.74), (-2.955, -0.65, 0.749), "black", F, rot=0.25)
    R.box("my_notebook", (-4.05, -0.86, 0.74), (-3.84, -0.58, 0.752), "book_grey", F, rot=-0.1)
    R.box("my_pen", (-3.80, -0.8, 0.74), (-3.79, -0.66, 0.749), "navy", F, rot=0.5)
    R.cyl("my_mug", (-2.86, -0.98, 0.74), 0.04, 0.09, "white", F, seg=12)
    stack(R, "my_files", -3.95, -1.05, 0.74, n=5, w=0.24, d=0.31, c=F)
    # 데스크: 창을 등지고 편집국을 본다
    yx0, yy0, yx1, yy1 = L.YEOM_DESK
    office_desk(R, "yeom_desk", (yx0, yy0, 0), (yx1, yy1, 0.74), front="-y", screen=True)
    stack(R, "yeom_proofs", yx0 + 0.4, yy0 + 0.42, 0.74, n=6, w=0.3, d=0.42, c=F)
    put(R, "yeom_chair", "office_chair", 3.8, -3.32, "+y", dec=0.4, turn=0.3)
    # 서쪽 벽의 취재판
    wc = (x0 + 0.075, 0.6, 1.45)
    dp = board(R, "wall_board", wc, 2.4, 1.2, "+x", "cork")
    R.text("board_title", "수능 부정행위 · 취재판", 0.07, off(wc, "+x", dp, 0, 0.5), "navy", normal="+x")
    paper(R, "board_news", "oq_news.png", off(wc, "+x", dp, -0.75, -0.02), 0.34, 0.486, "+x")
    paper(R, "board_seven", "oq_seven.png", off(wc, "+x", dp, -0.2, -0.05), 0.36, 0.48, "+x")
    for i, (du, dz, pw, ph) in enumerate(((0.35, 0.12, 0.24, 0.17), (0.72, 0.1, 0.22, 0.3), (0.42, -0.25, 0.3, 0.2), (0.86, -0.3, 0.2, 0.14))):
        slab(R, "board_card%d" % i, off(wc, "+x", 0, du, dz), pw, ph, "+x", dp - 0.0015, dp + 0.001, "paper", R.DECAL)
    for i, (du, dz) in enumerate(((-0.75, 0.2), (-0.2, 0.17), (0.35, 0.19), (0.72, 0.23), (0.42, -0.17), (0.86, -0.25))):
        slab(R, "board_pin%d" % i, off(wc, "+x", 0, du, dz), 0.016, 0.016, "+x", dp, dp + 0.012, "red", R.DECAL)
    # 북쪽 벽의 지면 계획표
    pc = (-1.8, y1 - 0.075, 1.5)
    dp = board(R, "plan_board", pc, 2.4, 1.2, "-y", "white")
    paper(R, "plan_sheet", "oq_plan.png", off(pc, "-y", dp), 2.36, 1.18, "-y", rough=0.35)
    slab(R, "plan_tray", off(pc, "-y", 0, 0, -0.64), 1.2, 0.02, "-y", 0, 0.07, "alu")
    paper(R, "calendar", "oq_calendar.png", (-4.5, y1 - 0.0795, 1.6), 0.56, 0.49, "-y")
    paper(R, "onsae_sign", "oq_onsae.png", (4.25, y1 - 0.0795, 2.05), 1.5, 0.433, "-y")
    # 동쪽 벽의 텔레비전
    tc = (x1 - 0.075, -1.6, 1.82)
    slab(R, "tv", tc, 1.66, 0.96, "-x", 0, 0.045, "black")
    screen(R, "tv_screen", "oq_tv.png", off(tc, "-x", 0.0465), 1.6, 0.9, "-x", 1.0)
    clock(R, "wall_clock", x1 - 0.075, 0.6, 2.25, "-x")
    # 복합기와 출력물
    cp = put(R, "copier", "copier", -5.5, 3.3, "+x", dec=0.5)
    tz = top_at(cp, -5.35, 3.15) or 1.15
    paper(R, "printout", "oq_printout.png", (-5.35, 3.15, tz + 0.004), 0.21, 0.297, "+z", rot=-PI / 2 + 0.1, c=F)
    # 서류함 셋, 신문 더미, 정수기, 소파, 화분
    for i in range(3):
        cab = put(R, "cabinet%d" % i, "file_cabinet", 0.94 + i * 0.66, y1 - 0.34, "-y", size=(0.64, 0.5, None), dec=0.5)
    put(R, "cabinet_papers", "newspaper_stack", 1.0, y1 - 0.36, "-y", z=top_at(cab, 2.26, y1 - 0.34) or 1.32, k=0.9, dec=0.3, turn=0.2)
    books(R, "cabinet_books", 1.4, 2.5, y1 - 0.5, y1 - 0.3, (top_at(cab, 2.26, y1 - 0.34) or 1.32), hmin=0.22, hmax=0.3)
    for i, (px, py, pz, tr) in enumerate(((-5.52, -3.47, 0, 0.1), (-5.1, -3.45, 0, -0.15), (-5.5, -3.05, 0, 0.05), (-5.1, -3.03, 0, 0.3), (-5.3, -3.22, 0.34, 0.12), (-4.4, -3.47, 0, -0.2))):
        put(R, "papers%d" % i, "newspaper_stack", px, py, "-y", z=pz, dec=0.3, turn=tr)
    paper(R, "my_article", "oq_news.png", (-5.3, -3.2, 0.697), 0.3, 0.43, "+z", rot=PI / 2 + 0.3, c=F)
    put(R, "water", "water_dispenser", 5.55, 3.52, "-y", dec=0.6)
    put(R, "sofa", "sofa", 5.3, 0.6, "-x", size=(0.78, 1.6, None), dec=0.6)
    plant(R, "plant", 5.52, -3.47, 1.3)
    outside(R, (0, -2), -24.0, (x0 - 0.3, y0 - 0.3, x1 + 2.0, y1 + 0.3, -0.2), near=26, far=60, tall=0.4, hmin=9, hmax=26)
    return R.finish(cull=room_cull(x0, y0, x1 + 1.72, y1, h))


# ═══════════ 새솔고 행정실 ═══════════
def build_admin():
    R = begin("admin", 13)
    F = R.FURN
    x0, y0, x1, y1 = L.ADMIN["room"]
    h = L.ADMIN["h"]
    d0, d1 = L.ADMIN["door"]
    s0, s1 = L.ADMIN["stair_door"]
    R.pbr("yard", R.tex_speckle("yard", (0.62, 0.52, 0.38), 0.08, S=256, stain=0.2), 0.95)
    WK = dict(base="base", frame="sash", glass="glass", sill="sill", door="wood_dark", uv=1.5, dado=(1.0, "dado_green"))
    shell(R, "room", x0, y0, x1, y1, h, "floor_tile")
    R.wall("room_ws", (x0, y0), (x1, y0), h, gaps=[(d0, d1, 0, DOOR)], mat="wall_white", inside=+1, **WK)
    R.wall("room_wn", (x0, y1), (x1, y1), h, gaps=[(a, b, 0.9, 2.2) for a, b in L.ADMIN["windows"]], mat="wall_white", inside=-1, **WK)
    R.wall("room_ww", (x0, y0), (x0, y1), h, mat="wall_white", inside=+1, **WK)
    R.wall("room_we", (x1, y0), (x1, y1), h, gaps=[(s0, s1, 0, DOOR)], mat="wall_white", inside=-1, **WK)
    ceiling_lamps(R, "room", [(-2.2, -1.2), (2.2, -1.2), (-2.2, 1.4), (2.2, 1.4)], h)
    for i, (a, b) in enumerate(L.ADMIN["windows"]):
        blinds(R, "blind%d" % i, a + 0.05, b - 0.05, 1.7, 2.18, y1 - 0.11, 0)
    stub(R, "corr", (d0 - 0.8, y0 - 1.7), (d1 + 0.8, y0 - 0.075), h, "+y", lamp=True)             # 1층 복도
    stub(R, "stair", (x1 + 0.075, s0 - 0.5), (x1 + 2.0, s1 + 0.5), h + 1.2, "-x", wall="wall_white")   # 계단실
    for i in range(6):
        R.box("step%d" % i, (x1 + 0.5 + i * 0.25, s0 - 0.5, 0), (x1 + 2.0, s1 + 0.5, 0.17 * (i + 1)), "terrazzo", uv=2.0)
    paper(R, "stair_sign", "oq_door_stairs.png", (x1 - 0.0795, (s0 + s1) / 2, 2.24), 0.5, 0.175, "-x")
    # 관제 책상: 모니터 넷과 메모
    px0, py0, px1, py1 = L.PYEON_DESK
    office_desk(R, "pyeon_desk", (px0, py0, 0), (px1, py1, 0.74), front="-y", screen=False, clutter=False)
    mon = put(R, "cctv_monitors", "cctv_monitors", -3.14, py1 - 0.33, "-y", z=0.74, dec=0.8)
    me = mon.data
    n = len(me.polygons)
    nr, ar, ce = np.empty(n * 3, np.float32), np.empty(n, np.float32), np.empty(n * 3, np.float32)
    me.polygons.foreach_get("normal", nr)
    me.polygons.foreach_get("area", ar)
    me.polygons.foreach_get("center", ce)
    nr, ce = nr.reshape(-1, 3), ce.reshape(-1, 3)
    ok = (nr[:, 1] < -0.9) & (ce[:, 2] > 0.25)
    hist, edges = np.histogram(ce[ok, 1], bins=60, weights=ar[ok])
    sy = mon.location.y + float(edges[int(hist.argmax())]) - 0.006          # 화면 유리의 자리
    for i, (lx, lz, file) in enumerate(((-0.285, 0.745, "oq_cctv_grid.png"), (0.285, 0.745, "oq_cctv_room.png"), (-0.285, 0.392, "oq_cctv_list.png"), (0.285, 0.392, "oq_cctv_grid.png"))):
        screen(R, "monitor_screen%d" % i, file, (-3.14 + lx, sy, 0.74 + lz), 0.5, 0.282, "-y", 0.9)
    R.box("memo_panel", (-2.54, py1 - 0.17, 0.74), (-2.32, py1 - 0.15, 1.2), "fabric_dark")
    paper(R, "memo", "oq_memo.png", (-2.43, py1 - 0.1715, 1.02), 0.14, 0.14, "-y", rot=0.06)
    put(R, "pyeon_chair", "office_chair", -3.12, 0.02, "+y", dec=0.4, turn=-0.4)
    # 녹화기 랙 (서쪽 벽, 앞이 동쪽)
    R.box("nvr_rack", (-4.4, 2.0, 0), (-3.87, 2.7, 1.3), "black")
    for i in range(5):
        z = 0.12 + i * 0.23
        R.box("nvr_unit%d" % i, (-3.87, 2.04, z), (-3.855, 2.66, z + 0.19), "sash_dark")
        R.box("nvr_face%d" % i, (-3.855, 2.06, z + 0.02), (-3.85, 2.4, z + 0.17), "steel")
        for k in range(4):
            R.box("nvr_led%d_%d" % (i, k), (-3.855, 2.46 + k * 0.045, z + 0.08), (-3.848, 2.475 + k * 0.045, z + 0.095), "led_red" if (i == 2 and k == 3) else "led_green", R.DECAL)
    R.box("nvr_cable", (-4.3, 2.3, 1.3), (-4.26, 2.34, h), "black")
    # 다른 자리 둘, 서류함, 복합기
    office_desk(R, "desk1", (0.4, 0.9, 0), (1.9, 1.6, 0.74), front="+y", screen=True)
    office_desk(R, "desk2", (0.4, -0.4, 0), (1.9, 0.3, 0.74), front="-y", screen=True)
    put(R, "desk1_chair", "office_chair", 1.15, 2.05, "-y", dec=0.4, turn=0.3)
    put(R, "desk2_chair", "office_chair", 1.15, -0.82, "+y", dec=0.4, turn=-0.2)
    collider(R, "desk1_chair", (0.88, 1.8, 0), (1.42, 2.32, 0.5))
    collider(R, "desk2_chair", (0.88, -1.08, 0), (1.42, -0.56, 0.5))
    for i in range(3):
        cab = put(R, "cabinet%d" % i, "file_cabinet", -0.93 + i * 0.533, y1 - 0.34, "-y", size=(0.52, 0.5, 1.35), dec=0.5)
    books(R, "cabinet_files", -1.15, -0.2, y1 - 0.5, y1 - 0.28, 1.352, hmin=0.24, hmax=0.31)
    put(R, "copier", "copier", 3.85, 2.45, "-x", dec=0.5)
    # 열쇠 보관함 (동쪽 벽)
    kc = (x1 - 0.075, -0.6, 1.4)
    slab(R, "keybox", kc, 0.6, 0.5, "-x", 0, 0.05, "steel")
    slab(R, "keybox_door", off(kc, "-x", 0, 0, 0), 0.56, 0.46, "-x", 0.05, 0.056, "laminate_grey")
    slab(R, "keybox_lock", off(kc, "-x", 0, 0.24, 0), 0.03, 0.05, "-x", 0.056, 0.068, "alu", R.DECAL)
    paper(R, "keybox_note", "oq_keynote.png", off(kc, "-x", 0.0575, -0.02, 0.02), 0.34, 0.091, "-x", rot=-0.04)
    # 남쪽 벽의 게시판과 안내문
    nc = (-1.0, y0 + 0.075, 1.5)
    dp = board(R, "notice_board", nc, 1.5, 1.0, "+y", "board_green")
    paper(R, "notice", "oq_notice.png", off(nc, "+y", dp, 0.0, 0.0), 0.62, 0.853, "+y")
    paper(R, "notice2", "pl_school_notice.png", off(nc, "+y", dp, -0.52, 0.05), 0.33, 0.44, "+y")
    paper(R, "notice3", "oq_schedule.png", off(nc, "+y", dp, 0.52, -0.03), 0.33, 0.44, "+y")
    # 민원대
    R.box("counter_body", (-4.4, -1.65, 0), (-0.9, -1.27, 1.0), "laminate_white", uv=1.0)
    R.box("counter_top", (-4.42, -1.72, 1.0), (-0.87, -1.22, 1.045), "wood", uv=1.0)
    R.box("counter_band", (-4.4, -1.656, 0.1), (-0.9, -1.65, 0.34), "navy")
    R.cyl("counter_bell", (-1.15, -1.5, 1.045), 0.04, 0.035, "gold", seg=12, r2=0.01)
    stack(R, "counter_forms", -1.6, -1.46, 1.045, n=3, w=0.21, d=0.29, c=F)
    R.box("counter_monitor", (-3.3, -1.4, 1.14), (-2.8, -1.38, 1.44), "black", F)
    R.box("counter_monitor_foot", (-3.12, -1.44, 1.045), (-2.98, -1.32, 1.14), "black", F)
    put(R, "bench", "press_chairs", -3.3, -2.58, "+y", dec=0.4)
    collider(R, "bench", (-4.15, -2.92, 0), (-2.45, -2.25, 0.9))
    plant(R, "plant", 4.2, -2.5, 1.2)
    clock(R, "wall_clock", x0 + 0.075, -0.4, 2.25, "+x")
    R.box("yard", (-40, y1 + 0.3, -0.12), (40, y1 + 46, -0.04), "yard", R.DYN, uv=3)
    outside(R, (0, 24), -0.05, (x0 - 3, y0 - 3, x1 + 3, y1 + 46, -0.04), near=26, far=60, tall=0.2, hmin=6, hmax=14, n=70)

    def keep(c, n):       # 복도와 계단실의 벽 안쪽 면은 남긴다
        return (c.y < y0 - 0.08 and d0 - 0.9 < c.x < d1 + 0.9 and c.y > y0 - 1.72) or (c.x > x1 + 0.08 and c.x < x1 + 2.02 and s0 - 0.6 < c.y < s1 + 0.6)
    return R.finish(cull=room_cull(x0, y0, x1, y1, h, more=keep))


# ═══════════ 새솔고 3층: 복도와 12시험실 ═══════════
def recloth(me, key, top, hair=None):
    """같은 몸에 윗옷 빛깔만 바꾼 한 벌. 바탕색 그림에서 윗옷(어두운 남색)인 점만 골라 새 빛깔로 칠한다. 주름의 밝기는 남긴다.
    색을 곱하는 것(R.tint)으로는 어두운 옷이 바뀌지 않아 스물네 명이 모두 같은 옷으로 보였다. hair를 주면 머리(검정)도 그 빛깔로 바꾼다."""
    import numpy as np
    me2 = me.copy()
    me2.name = "tripo_" + key
    m = me2.materials[0].copy()
    m.name = "tripo_" + key
    tex = next(n for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image and n.image.name.endswith("basecolor"))
    src = tex.image
    w, h = src.size
    px = np.empty(w * h * 4, dtype=np.float32)
    src.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    r, g, b = px[:, 0], px[:, 1], px[:, 2]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    cloth = (lum > 0.085) & (lum < 0.36) & (b > r * 1.12)
    if cloth.any():
        k = (lum[cloth] / max(1e-4, float(lum[cloth].mean())))[:, None]
        px[cloth, :3] = np.clip(np.array(top, dtype=np.float32)[None, :] * (0.55 + 0.45 * k), 0, 1)
    if hair is not None:
        dark = (lum <= 0.085) & (np.abs(r - b) < 0.03)
        px[dark, :3] = np.clip(np.array(hair, dtype=np.float32)[None, :] * (0.6 + lum[dark][:, None] * 5), 0, 1)
    img = bpy.data.images.new("pose_%s_basecolor" % key, w, h, alpha=False)
    img.pixels.foreach_set(px.ravel())
    img.pack()
    tex.image = img
    me2.materials[0] = m
    return me2


def people(R):
    """재현 장면의 사람들: 앉은 수험생(태윤의 몸에 자세를 잡은 것, 윗옷 빛깔을 다르게)과 서 있는 감독관."""
    sit = pose_char.bake("taeyun", "sit", 1.72, 0.14)
    write = pose_char.bake("taeyun", "write", 1.64, 0.14)
    stand = pose_char.bake("bae", "stand", 1.62, 0.22)
    tops = (((0.50, 0.51, 0.54), None), ((0.44, 0.17, 0.20), (0.20, 0.13, 0.09)), ((0.40, 0.43, 0.29), None), ((0.37, 0.50, 0.66), (0.17, 0.12, 0.09)), ((0.80, 0.76, 0.66), None))
    tints = [sit] + [recloth(sit, "student%d" % i, top, hair) for i, (top, hair) in enumerate(tops)]
    return dict(sit=tints, write=recloth(write, "student_narae", (0.84, 0.66, 0.68), (0.19, 0.12, 0.09)), stand=stand)


def build_floor3():
    R = begin("floor3", 17)
    F = R.FURN
    HX, HY, HZ, T = L.HX, L.HY, L.ROOM_Z, L.WALL_T
    cx0, cy0, cx1, cy1 = L.CORRIDOR
    R.pbr("curtain", (0.80, 0.74, 0.60), 0.9)
    WK = dict(base="base", frame="sash", glass="glass", sill="sill", door="wood_dark", uv=1.5, dado=(1.0, "dado_green"))
    # ── 12시험실 ──
    R.box("room_floor", (-HX, -HY, -0.08), (HX, HY, 0), "wood_floor", uv=1.6)
    R.box("room_ceiling", (-HX, -HY, HZ), (HX, HY, HZ + 0.06), "ceil_tile", uv=1.2)
    R.wall("room_ww", (-HX - T / 2, -HY - T), (-HX - T / 2, HY), HZ, T, mat="wall_white", inside=+1, **WK)                     # 칠판 벽. 복도 쪽 끝은 복도 벽의 안쪽 면에서 멈춘다 (끝면이 복도 벽면과 겹치면 깜빡인다)
    R.wall("room_we", (HX + T / 2, -HY - T), (HX + T / 2, HY), HZ, T, mat="wall_white", inside=-1, **WK)
    R.wall("room_ws", (-HX, -HY - T / 2), (HX, -HY - T / 2), HZ, T, gaps=[(wx - 1.2, wx + 1.2, 0.9, 2.3) for wx in L.WINDOWS_X], mat="wall_white", inside=+1, **WK)
    R.wall("room_wn", (cx0, HY + T / 2), (cx1, HY + T / 2), HZ, T, gaps=[(dx - 0.45, dx + 0.45, 0, 2.1) for dx in L.DOORS_X], mat="wall_white", inside=-1, **WK)
    for dx in L.DOORS_X:
        R.box("threshold%d" % (dx > 0), (dx - 0.45, HY, -0.08), (dx + 0.45, HY + T, 0), "terrazzo", uv=1.2)
    for i, lx in enumerate((-2.6, 0.2, 3.0)):
        for j, ly in enumerate((-1.8, 1.8)):
            R.lamp("lamp_room%d%d" % (i, j), lx, ly, HZ, 1.2, 0.28)
    for i, wx in enumerate(L.WINDOWS_X):          # 걷어 묶은 커튼
        for s in (-1, 1):
            R.box("curtain%d%s" % (i, "lr"[s > 0]), (wx + s * 1.22 - 0.13, -HY + 0.03, 0.8), (wx + s * 1.22 + 0.13, -HY + 0.1, 2.42), "curtain")
        R.box("curtain_rail%d" % i, (wx - 1.4, -HY + 0.05, 2.42), (wx + 1.4, -HY + 0.08, 2.45), "alu")
    # 칠판, 시계, 교탁과 자리표
    bc = (-HX, 0.0, 1.45)
    slab(R, "blackboard_frame", bc, 4.5, 1.3, "+x", 0, 0.02, "alu")
    R.pbr("blackboard", R.picture("oq_blackboard.png"), 0.92)
    R.quad("blackboard", off(bc, "+x", 0.0215), 4.4, 1.2, "blackboard", R.STATIC, normal="+x")
    slab(R, "chalk_tray", off(bc, "+x", 0, 0, -0.67), 4.4, 0.025, "+x", 0, 0.08, "alu")
    for i, cy in enumerate((-1.2, -1.12, 0.6)):
        R.box("chalk%d" % i, (-HX + 0.03, cy, 0.793), (-HX + 0.04, cy + 0.07, 0.803), "white", F)
    R.box("eraser", (-HX + 0.02, 1.4, 0.793), (-HX + 0.07, 1.52, 0.823), "navy", F)
    clock(R, "room_clock", -HX, 0.0, 2.38, "+x")
    R.box("speaker", (-HX, 2.6, 2.2), (-HX + 0.14, 2.9, 2.45), "laminate_grey")
    pod = put(R, "podium", "teacher_podium", -3.6, 0.1, "+x", size=(0.5, 0.8, 1.0), dec=0.5)
    paper(R, "seatchart", "oq_seatchart.png", (-3.56, 0.25, (top_at(pod, -3.56, 0.25) or 1.0) + 0.004), 0.30, 0.213, "+z", rot=-PI / 2, c=F)
    # 책걸상 스물네 벌
    for n, x, y in L.seats():
        put(R, "desk%02d" % n, "school_desk", x, y, "+x", dec=0.3)
        put(R, "chair%02d" % n, "school_chair", x + L.CHAIR_DX, y + R.rng.uniform(-0.02, 0.02), "-x", dec=0.3, turn=R.rng.uniform(-0.06, 0.06))
        R.box("desk%02d_tag" % n, (x - 0.2, y + 0.2, L.DESK[2] + 0.001), (x - 0.15, y + 0.3, L.DESK[2] + 0.002), "paper", R.DECAL)
    # 뒷벽의 게시판과 청소함
    kc = (HX, -0.6, 1.5)
    dp = board(R, "back_board", kc, 3.6, 1.1, "-x", "board_green")
    paper(R, "back_notice0", "oq_schedule.png", off(kc, "-x", dp, -1.2, 0), 0.5, 0.667, "-x")
    paper(R, "back_notice1", "pl_school_notice.png", off(kc, "-x", dp, -0.5, 0.02), 0.5, 0.667, "-x")
    put(R, "room_cabinet", "locker_cabinet", HX - 0.26, 2.9, "-x", size=(0.5, 0.9, 1.8), dec=0.6, key="locker")
    collider(R, "room_cabinet", (HX - 0.54, 2.42, 0), (HX, 3.38, 1.8))
    # 천장의 돔 카메라 (표나래의 책상 위)
    put(R, "dome_camera", "dome_camera", L.DOME[0], L.DOME[1], "+x", z=HZ - 0.104 * 1.2, k=1.2, dec=0.6)
    # 앞문: 조사할 때는 열려 있고(복도 쪽으로 젖혀 둔다), 재현 장면에서는 닫혀 있다. 위쪽이 유리
    fx = L.DOORS_X[0]
    op = group(R, "door_front_open")
    adopt(op, [R.box("door_front_open_leaf_lo", (fx - 0.45, HY + T, 0.01), (fx - 0.41, HY + T + 0.86, 1.15), "door_wood", F),
               R.box("door_front_open_leaf_hi", (fx - 0.45, HY + T, 1.85), (fx - 0.41, HY + T + 0.86, 2.08), "door_wood", F),
               R.box("door_front_open_leaf_a", (fx - 0.45, HY + T, 1.15), (fx - 0.41, HY + T + 0.2, 1.85), "door_wood", F),
               R.box("door_front_open_leaf_b", (fx - 0.45, HY + T + 0.66, 1.15), (fx - 0.41, HY + T + 0.86, 1.85), "door_wood", F),
               R.box("door_front_open_glass", (fx - 0.436, HY + T + 0.2, 1.15), (fx - 0.424, HY + T + 0.66, 1.85), "glass", F),
               R.box("door_front_open_knob", (fx - 0.48, HY + T + 0.74, 1.0), (fx - 0.38, HY + T + 0.78, 1.04), "alu", F)])
    cl = group(R, "door_front_closed", hidden=True)
    yd = HY + T / 2
    adopt(cl, [R.box("door_front_closed_leaf", (fx - 0.45, yd - 0.02, 0.01), (fx + 0.45, yd + 0.02, 1.15), "door_wood", F),
               R.box("door_front_closed_top", (fx - 0.45, yd - 0.02, 1.85), (fx + 0.45, yd + 0.02, 2.08), "door_wood", F),
               R.box("door_front_closed_l", (fx - 0.45, yd - 0.02, 1.15), (fx - 0.3, yd + 0.02, 1.85), "door_wood", F),
               R.box("door_front_closed_r", (fx + 0.3, yd - 0.02, 1.15), (fx + 0.45, yd + 0.02, 1.85), "door_wood", F),
               R.box("door_front_closed_glass", (fx - 0.3, yd - 0.006, 1.15), (fx + 0.3, yd + 0.006, 1.85), "glass", F),
               R.box("door_front_closed_knob", (fx + 0.33, yd - 0.06, 1.0), (fx + 0.37, yd + 0.06, 1.04), "alu", F),
               paper(R, "door_front_closed_sign", "oq_examsign.png", (fx, yd + 0.0215, 0.82), 0.4, 0.2, "+y", c=F)])
    bx = L.DOORS_X[1]
    R.box("door_back_leaf", (bx - 0.45, HY + T, 0.01), (bx - 0.41, HY + T + 0.86, 2.08), "door_wood")
    R.box("door_back_knob", (bx - 0.48, HY + T + 0.74, 1.0), (bx - 0.38, HY + T + 0.78, 1.04), "alu")
    # 감독관을 세워 보는 자리 셋, 재현 장면의 사람들과 시험지
    PPL = people(R)
    for key, (sx, sy), yaw in (("front", L.SUP_FRONT, PI / 2), ("back", L.SUP_BACK, -PI / 2), ("aisle", L.SUP_AISLE, -PI / 2)):
        g = group(R, "sup_" + key, hidden=True)
        adopt(g, [R.place("sup_%s_fig" % key, PPL["stand"], (sx, sy, 0), yaw)])
    ppl = group(R, "replay_people", hidden=True)
    figs = []
    for n, x, y in L.seats():
        me = PPL["write"] if n == L.NARAE_SEAT else PPL["sit"][0] if n == L.TAEYUN_SEAT else PPL["sit"][1 + (n * 7) % 5]
        k = 1.0 if n in (L.NARAE_SEAT, L.TAEYUN_SEAT) else R.rng.uniform(0.94, 1.03)
        figs.append(R.place("replay_s%02d" % n, me, (x + L.CHAIR_DX + 0.03, y + R.rng.uniform(-0.02, 0.02), 0), -PI / 2 + R.rng.uniform(-0.07, 0.07), scale=k))
    figs.append(R.place("replay_supervisor", PPL["stand"], (L.SUP_FRONT[0], L.SUP_FRONT[1], 0), PI / 2))
    adopt(ppl, figs)
    dz = L.DESK[2]
    sheets = []
    for n, x, y in L.seats():
        sheets.append(paper(R, "replay_sheet%02d" % n, "oq_sheet.png", (x + 0.0, y - 0.09, dz + 0.003), 0.214, 0.30, "+z", rot=PI / 2 + R.rng.uniform(-0.06, 0.06), c=F))
        sheets.append(paper(R, "replay_omr%02d" % n, "oq_omr.png", (x - 0.01, y + 0.17, dz + 0.003), 0.2, 0.182, "+z", rot=PI / 2 + R.rng.uniform(-0.05, 0.05), c=F))
    sheets.append(R.box("replay_pen", (L.NX - 0.02, L.NY - 0.17, dz + 0.004), (L.NX - 0.008, L.NY - 0.03, dz + 0.016), "black", F))
    sh = R.join(sheets, "replay_sheets")
    sh["bake_hide"] = True
    # ── 복도 ──
    R.box("corr_floor", (cx0, cy0, -0.08), (cx1, cy1, 0), "terrazzo", uv=1.4)
    R.box("corr_ceiling", (cx0, cy0, HZ), (cx1, cy1, HZ + 0.06), "ceil_tile", uv=1.2)
    R.wall("corr_wn", (cx0, cy1 + T / 2), (cx1, cy1 + T / 2), HZ, T, gaps=[(-6.4, -4.0, 1.0, 2.2), (-2.9, -1.6, 1.0, 2.2), (4.3, 6.7, 1.0, 2.2)], mat="wall_white", inside=-1, **WK)
    R.wall("corr_ww", (cx0 - T / 2, cy0 - T), (cx0 - T / 2, cy1 + T), HZ, T, mat="wall_white", inside=+1, **WK)
    R.wall("corr_we", (cx1 + T / 2, cy0 - T), (cx1 + T / 2, cy1 + T), HZ, T, mat="wall_white", inside=-1, **WK)
    for i, lx in enumerate((-5.0, 0.0, 5.0)):
        R.lamp("lamp_corr%d" % i, lx, (cy0 + cy1) / 2, HZ, 1.2, 0.28)
    for i in range(3):
        put(R, "locker%d" % i, "locker_cabinet", 1.1 + i * 1.0, cy1 - 0.25, "-y", size=(1.0, 0.5, 1.8), dec=0.6, key="locker")
    R.box("locker_tape", (0.6, cy1 - 0.512, 1.26), (3.6, cy1 - 0.508, 1.31), "book_yellow", R.DECAL)
    paper(R, "locker_tag", "oq_lockertag.png", (2.1, cy1 - 0.514, 1.45), 0.42, 0.1155, "-y")
    # 낡은 방범 카메라: 북쪽 벽 높이에서 앞문 유리창을 비스듬히 본다
    R.box("old_cam_plate", (L.OLD_CAM[0] - 0.02, cy1 - 0.015, L.OLD_CAM[2] - 0.1), (L.OLD_CAM[0] + 0.16, cy1, L.OLD_CAM[2] + 0.1), "laminate_grey")
    put(R, "old_cam", "bullet_camera", L.OLD_CAM[0], cy1 - 0.165, "-y", z=L.OLD_CAM[2] - 0.135, dec=0.6, turn=-0.5)
    R.box("old_cam_cable", (L.OLD_CAM[0] + 0.1, cy1 - 0.02, L.OLD_CAM[2] + 0.1), (L.OLD_CAM[0] + 0.115, cy1, HZ), "black")
    # 계단 문, 팻말, 게시판, 소화기
    slab(R, "stair_door", (cx0, cy0 + 1.2, 1.03), 1.0, 2.04, "+x", 0, 0.045, "sash_dark")
    slab(R, "stair_door_bar", (cx0, cy0 + 1.2, 1.0), 0.7, 0.05, "+x", 0.045, 0.085, "alu")
    slab(R, "stair_plate", (cx0, cy0 + 1.2, 2.26), 0.5, 0.18, "+x", 0, 0.012, "navy")
    R.text("stair_text", "계단", 0.1, (cx0 + 0.0135, cy0 + 1.2, 2.26), "white", normal="+x")
    slab(R, "room_sign_plate", (fx, HY + T, 2.28), 0.46, 0.18, "+y", 0, 0.012, "alu")
    paper(R, "room_sign", "oq_sign12.png", (fx, HY + T + 0.0135, 2.28), 0.42, 0.147, "+y")
    nb = (0.0, HY + T, 1.5)
    dp = board(R, "corr_board", nb, 2.4, 1.0, "+y", "board_green")
    paper(R, "corr_notice", "oq_notice.png", off(nb, "+y", dp, -0.7, 0), 0.6, 0.825, "+y")
    paper(R, "corr_notice2", "oq_schedule.png", off(nb, "+y", dp, 0.0, 0.02), 0.5, 0.667, "+y")
    paper(R, "corr_notice3", "pl_school_notice.png", off(nb, "+y", dp, 0.7, -0.02), 0.5, 0.667, "+y")
    R.cyl("extinguisher", (-6.9, cy1 - 0.14, 0.02), 0.07, 0.42, "red", seg=12)
    R.cyl("extinguisher_neck", (-6.9, cy1 - 0.14, 0.44), 0.025, 0.08, "black", seg=8)
    outside(R, (0, 0), -7.4, (cx0 - 0.5, -HY - 0.5, cx1 + 0.5, cy1 + 0.5, -0.2), near=24, far=60, tall=0.2, hmin=6, hmax=14)

    def cull(c, n):
        if c.z > HZ + 0.05 and n.z > 0.5:
            return True
        return ((c.y < -HY - T + 0.02 and n.y < -0.5) or (c.y > cy1 + T - 0.02 and n.y > 0.5) or (c.x < cx0 - T + 0.02 and n.x < -0.5) or (c.x > cx1 + T - 0.02 and n.x > 0.5)
                or (c.y < HY - 0.02 and c.x < -HX - T + 0.02 and n.x < -0.5) or (c.y < HY - 0.02 and c.x > HX + T - 0.02 and n.x > 0.5)
                or (abs(c.x) > HX + T + 0.02 and abs(c.y - HY) < 0.02 and n.y < -0.5))
    return R.finish(cull=cull)


# ═══════════ 태윤의 방 ═══════════
def build_taeyun():
    R = begin("taeyun", 19)
    F = R.FURN
    x0, y0, x1, y1 = L.TAEYUN["room"]
    h = L.TAEYUN["h"]
    d0, d1 = L.TAEYUN["door"]
    w0, w1 = L.TAEYUN["window"]
    t = 0.12
    R.pbr("wallpaper", R.tex_speckle("wallpaper", (0.86, 0.84, 0.78), 0.02, S=256, fine=0.8, stain=0.06), 0.92)
    R.pbr("rug", R.tex_speckle("rug", (0.36, 0.40, 0.46), 0.12, S=256, fine=0.7, coarse=5), 0.98)
    R.pbr("curtain", (0.36, 0.42, 0.52), 0.9)
    R.pbr("bag", (0.10, 0.13, 0.20), 0.85)
    WK = dict(base="base", frame="sash", glass="glass", sill="sill", door="door_wood", uv=1.5)
    shell(R, "room", x0, y0, x1, y1, h, "wood_floor", ceil="white", floor_uv=1.4)
    R.wall("room_ws", (x0, y0), (x1, y0), h, t, gaps=[(w0, w1, 1.0, 1.95)], mat="wallpaper", inside=+1, **WK)
    R.wall("room_wn", (x0, y1), (x1, y1), h, t, gaps=[(d0, d1, 0, DOOR)], mat="wallpaper", inside=-1, **WK)
    R.wall("room_ww", (x0, y0), (x0, y1), h, t, mat="wallpaper", inside=+1, **WK)
    R.wall("room_we", (x1, y0), (x1, y1), h, t, mat="wallpaper", inside=-1, **WK)
    R.lamp("lamp_room", 0.0, 0.0, h, 0.5, 0.5)
    stub(R, "hall", (d0 - 0.6, y1 + 0.06), (d1 + 0.3, y1 + 1.2), h, "-y", floor="wood_floor", wall="wallpaper")
    door_leaf(R, "door_leaf", (d0 - 0.86, y1 - 0.12, 0.01), (d0 - 0.02, y1 - 0.08, DOOR - 0.02), knob=((d0 - 0.82, y1 - 0.17, 0.98), (d0 - 0.78, y1 - 0.03, 1.02)))   # 벽에 붙게 활짝 열려 있다
    R.box("curtain", (w1 + 0.02, y0 + 0.07, 0.9), (w1 + 0.3, y0 + 0.14, 2.05), "curtain")
    R.box("curtain_rail", (w0 - 0.1, y0 + 0.09, 2.05), (w1 + 0.35, y0 + 0.12, 2.08), "alu")
    R.box("rug", (-0.7, -0.6, 0), (0.6, 0.5, 0.012), "rug", uv=0.6)
    # 책상: 창 아래. 렌즈 보존액과 렌즈 통, 가채점표, 벗어 둔 시계
    tx0, ty0, tx1, ty1 = L.T_DESK
    put(R, "desk", "study_desk", (tx0 + tx1) / 2, (ty0 + ty1) / 2, "+y", size=(tx1 - tx0, ty1 - ty0, None), top=0.74, dec=0.7)
    put(R, "lens_bottle", "lens_bottle", -1.27, -1.29, "+y", z=0.742, k=1.35)
    put(R, "lens_case", "lens_case", -1.16, -1.25, "+y", z=0.742, k=1.3)
    paper(R, "lens_label", "oq_lenslabel.png", (-1.16, -1.25, 0.742 + 0.02 * 1.3 + 0.0012), 0.05, 0.05, "+z", rot=PI, c=F)
    paper(R, "score_sheet", "oq_score.png", (-0.75, -1.18, 0.7445), 0.30, 0.21, "+z", rot=PI + 0.08, c=F)
    R.box("score_pen", (-0.56, -1.2, 0.742), (-0.55, -1.06, 0.751), "red", F, rot=0.4)
    put(R, "watch", "wristwatch", -0.35, -1.25, "+y", z=0.742, turn=0.3)
    put(R, "chair", "study_chair", -0.875, -0.66, "-y", k=0.74, turn=0.35)
    R.box("bag", (-0.14, -0.93, 0), (0.16, -0.77, 0.42), "bag", F, rot=0.1)             # 책상 옆에 세워 둔 가방
    R.box("bag_pocket", (-0.1, -0.775, 0.06), (0.12, -0.74, 0.26), "bag", F, rot=0.1)
    # 침대와 머리맡의 문제집
    bx0, by0, bx1, by1 = L.T_BED
    bed = put(R, "bed", "single_bed", (bx0 + bx1) / 2, (by0 + by1) / 2, "+y", size=(bx1 - bx0, by1 - by0, None), dec=0.7)
    bz = top_at(bed, 1.25, -1.2) or 0.5
    tz = stack(R, "workbooks", 1.25, -1.22, bz - 0.01, n=5, w=0.21, d=0.29, c=F, rot=0.2)
    paper(R, "envelope", "oq_envelope.png", (1.25, -1.22, tz + 0.002), 0.22, 0.11, "+z", rot=PI / 2 + 0.3, c=F)
    # 옷장과 문에 붙은 신체검사 결과
    wx0, wy0, wx1, wy1 = L.T_WARDROBE
    put(R, "wardrobe", "wardrobe", (wx0 + wx1) / 2, (wy0 + wy1) / 2, "+x", size=(wx1 - wx0, wy1 - wy0, 2.0), dec=0.6)
    paper(R, "checkup", "oq_checkup.png", (wx1 + 0.012, 1.0, 1.45), 0.24, 0.32, "+x", c=F)
    for i, dz in enumerate((0.14, -0.14)):
        R.box("checkup_tape%d" % i, (wx1 + 0.0125, 0.97, 1.45 + dz), (wx1 + 0.0135, 1.03, 1.45 + dz + 0.02 * (1 if dz > 0 else -1)), "book_yellow", R.DECAL)
    paper(R, "calendar", "pl_calendar.png", (x1 - 0.0645, -0.3, 1.55), 0.46, 0.4, "-x")
    outside(R, (0, -4), -6.5, (x0 - 4, y0 - 0.3, x1 + 4, y1 + 6, -0.2), near=9, far=50, tall=0.1, hmin=7, hmax=13, n=80)

    def keep(c, n):
        return c.y > y1 + 0.07 and d0 - 0.7 < c.x < d1 + 0.4 and c.y < y1 + 1.22
    return R.finish(cull=room_cull(x0, y0, x1, y1, h, more=keep), lm_thin=0.035)


# ═══════════ 「루미온 랩」 ═══════════
def build_lab():
    R = begin("lab", 23)
    F = R.FURN
    x0, y0, x1, y1 = L.LAB["room"]
    h = L.LAB["h"]
    d0, d1 = L.LAB["door"]
    R.pbr("lens_blue", (0.45, 0.62, 0.80), 0.1, blend=True, alpha=0.7)
    WK = dict(base="base", frame="sash", glass="glass", sill="sill", door="wood_dark", uv=1.5)
    shell(R, "room", x0, y0, x1, y1, h, "lino")
    R.wall("room_ws", (x0, y0), (x1, y0), h, gaps=[(d0, d1, 0, DOOR)], mat="wall_white", inside=+1, **WK)
    R.wall("room_wn", (x0, y1), (x1, y1), h, mat="wall_white", inside=-1, **WK)
    R.wall("room_ww", (x0, y0), (x0, y1), h, gaps=[(-2.0, 0.2, 0.9, 2.2)], mat="wall_white", inside=+1, **WK)
    R.wall("room_we", (x1, y0), (x1, y1), h, mat="wall_white", inside=-1, **WK)
    ceiling_lamps(R, "room", [(-2.0, -1.2), (2.0, -1.2), (-2.0, 1.4), (2.0, 1.4)], h)
    blinds(R, "blind", -1.95, 0.15, 1.7, 2.18, x0 + 0.11, 1)
    stub(R, "corr", (d0 - 0.8, y0 - 1.7), (d1 + 0.8, y0 - 0.075), h, "+y", lamp=True)
    # 광학 테이블
    ox0, oy0, ox1, oy1 = L.OPTICAL
    put(R, "optical_table", "optical_table", (ox0 + ox1) / 2, (oy0 + oy1) / 2, "-y", size=(ox1 - ox0, 1.05, None), top=0.9, dec=0.7)
    R.cyl("stool_seat", (-1.7, -1.2, 0.56), 0.17, 0.045, "black", seg=16)
    R.cyl("stool_leg", (-1.7, -1.2, 0.0), 0.025, 0.56, "alu", seg=8)
    R.cyl("stool_foot", (-1.7, -1.2, 0.0), 0.2, 0.02, "alu", seg=16)
    # 실험대 둘 (북쪽 벽), 현미경, 시제품 보관함
    lx0, ly0, lx1, ly1 = L.LAB_BENCH
    wb = (lx1 - lx0) / 2
    for i in range(2):
        put(R, "lab_bench%d" % i, "lab_bench", lx0 + wb * (i + 0.5), ly1 - 0.36, "-y", size=(wb - 0.02, 0.72, None), top=0.9, dec=0.6)
    put(R, "microscope", "microscope", -3.15, 2.5, "-y", z=0.9, dec=0.5, turn=0.3)
    R.box("lens_tray", (-1.6, 2.39, 0.9), (-1.2, 2.61, 0.925), "white", F)
    paper(R, "lens_tray_top", "oq_tray.png", (-1.4, 2.5, 0.9262), 0.4, 0.22, "+z", c=F)
    # 시험대: 물려 둔 리모컨과 유리판에 끼운 시제품
    dx0, dy0, dx1, dy1 = L.TEST_DESK
    office_desk(R, "test_desk", (dx0, dy0, 0), (dx1, dy1, 0.74), front="-y", screen=False, clutter=False)
    R.box("remote_stand", (1.855, 1.15, 0.74), (1.925, 1.25, 0.752), "black", F)
    put(R, "ir_remote", "ir_remote", 1.89, 1.215, "+y", z=0.752)
    R.box("lens_holder_base", (2.05, 1.14, 0.74), (2.17, 1.26, 0.752), "black", F)
    for i, hx in enumerate((2.065, 2.155)):
        R.box("lens_holder_post%d" % i, (hx - 0.004, 1.196, 0.752), (hx + 0.004, 1.204, 0.84), "alu", F)
    R.box("lens_slide_glass", (2.069, 1.198, 0.765), (2.151, 1.202, 0.835), "glass", R.DYN)
    R.cyl("lens_proto", (2.11, 1.1975, 0.80), 0.008, 0.005, "lens_blue", F, seg=12, axis="y")
    R.box("test_note", (2.4, 1.05, 0.74), (2.61, 1.34, 0.744), "paper", F, rot=0.15)
    put(R, "test_chair", "office_chair", 2.0, 0.45, "+y", dec=0.4, turn=0.3)
    # 화이트보드 (동쪽 벽), 게시판과 분실 신고 접수증 (북쪽 벽), 간판
    wc = (x1 - 0.075, -0.6, 1.5)
    dp = board(R, "lab_board", wc, 1.8, 1.2, "-x", "white")
    paper(R, "lab_board_sheet", "oq_labboard.png", off(wc, "-x", dp), 1.77, 1.18, "-x", rough=0.35)
    slab(R, "lab_board_tray", off(wc, "-x", 0, 0, -0.64), 1.0, 0.02, "-x", 0, 0.07, "alu")
    nc = (0.9, y1 - 0.075, 1.45)
    dp = board(R, "lab_cork", nc, 1.1, 0.8, "-y", "cork")
    paper(R, "loss_report", "oq_loss.png", off(nc, "-y", dp, -0.2, 0), 0.32, 0.32, "-y")
    paper(R, "lab_cork_note", "oq_labnote.png", off(nc, "-y", dp, 0.28, 0.02), 0.3, 0.4, "-y")
    paper(R, "lumion_sign", "oq_lumion.png", (2.35, y1 - 0.0795, 2.1), 1.5, 0.433, "-y", rough=0.5)
    clock(R, "wall_clock", x1 - 0.075, 1.6, 2.3, "-x")
    # 선반 둘, 작업대, 부품 상자
    for k, z in enumerate(shelf_unit(R, "shelf", (x0 + 0.075, -2.8, 0), (x0 + 0.5, -1.2, 1.9), "+x", 4, "steel")):
        for j in range(3):
            if R.rng.random() < 0.8:
                yb = -2.7 + j * 0.5 + R.rng.uniform(0, 0.06)
                R.box("shelf_box%d%d" % (k, j), (x0 + 0.12, yb, z), (x0 + 0.45, yb + R.rng.uniform(0.3, 0.42), z + R.rng.uniform(0.18, 0.3)), R.rng.choice(("cardboard", "cardboard", "laminate_grey", "navy")))
    for k, z in enumerate(shelf_unit(R, "shelf2", (3.45, 2.0, 0), (3.92, 2.9, 1.9), "-x", 4, "steel")):
        books(R, "shelf2_row%d" % k, 3.52, 3.86, 2.05, 2.85, z, axis=1, hmin=0.22, hmax=0.3)
    put(R, "workbench", "workbench", -2.6, -2.42, "+y", size=(1.4, 0.95, None), dec=0.5)
    collider(R, "workbench", (-3.32, -2.92, 0), (-1.88, -1.93, 1.0))
    put(R, "parts_boxes", "parts_boxes", 0.2, -2.48, "+y", k=0.85, dec=0.5)
    collider(R, "parts_boxes", (-0.3, -2.92, 0), (0.7, -2.1, 0.95))
    outside(R, (-8, 0), -4.0, (x0 - 0.3, y0 - 3, x1 + 3, y1 + 3, -0.2), near=20, far=58, tall=0.25, hmin=6, hmax=16)

    def keep(c, n):
        return c.y < y0 - 0.08 and d0 - 0.9 < c.x < d1 + 0.9 and c.y > y0 - 1.72
    return R.finish(cull=room_cull(x0, y0, x1, y1, h, more=keep))


BUILDERS = {"newsroom": build_newsroom, "admin": build_admin, "floor3": build_floor3, "taeyun": build_taeyun, "lab": build_lab}


def _bake_tools():
    exec(open(os.path.join(HERE, "bake_site.py"), encoding="utf-8").read(), globals())


def build(site):
    out = BUILDERS[site]()
    _bake_tools()
    light(BAKE[site], show=True)
    return out


def bake_one(site, kind, size=2048, spp=256):
    """조명 한 장. 처음에는 꺼져 있는 것(재현 장면의 사람들, 닫힌 문)은 가리고 굽는다."""
    _bake_tools()
    hide = [o.name for o in bpy.data.objects if o.get("bake_hide")]
    return bake(dict(BAKE[site], hide=hide), kind, size, spp)


def export(site):
    exec(open(os.path.join(HERE, "export_glb.py"), encoding="utf-8").read(), globals())
    return export_collection(site + "_real", os.path.join(SITES_OUT, "oq_%s.glb" % site), draco=True, apply=False, webp=82)


def save(site):
    os.makedirs(BLEND, exist_ok=True)
    path = os.path.join(BLEND, "oq_%s.blend" % site)
    bpy.ops.wm.save_as_mainfile(filepath=path)
    return path


def shot(path, cam_loc, target, lens=18, res=(1280, 720), spp=48):
    """확인용으로 한 장 찍는다 (게임의 빛과는 다르다: 등과 해를 모두 켠 Cycles)."""
    sc = bpy.context.scene
    cam = bpy.data.objects.get("oq_cam")
    if cam is None:
        cam = bpy.data.objects.new("oq_cam", bpy.data.cameras.new("oq_cam"))
        sc.collection.objects.link(cam)
    cam.data.lens, cam.data.clip_start = lens, 0.02
    cam.location = cam_loc
    cam.rotation_euler = (Vector(target) - Vector(cam_loc)).to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    cycles(spp)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.image_settings.file_format = "JPEG"
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__" and "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1:]
    quick = "quick" in args
    for site in [a for a in args if a in BUILDERS]:
        print("BUILD", site, build(site))
        for a in args:                                   # shot=<파일>:<x,y,z>:<x,y,z>  확인용 사진
            if a.startswith("shot="):
                f, c, t = a[5:].split(";")
                shot(f, tuple(map(float, c.split(","))), tuple(map(float, t.split(","))))
        if "nobake" not in args:
            for kind in ("lamp", "sky", "sun"):
                print("BAKE", site, bake_one(site, kind, 1024 if quick else 2048, 48 if quick else 256))
            print("EXPORT", site, export(site))
            if not quick:
                print("SAVE", save(site))
