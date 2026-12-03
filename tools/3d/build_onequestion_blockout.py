# 「부정행위」 다섯 공간의 블록아웃 — Blender에서 실행한다.
#   blender --background --factory-startup --python tools/3d/build_onequestion_blockout.py -- export
#   (Blender 안에서는) exec(open(r"D:\ai-mystery-game\tools\3d\build_onequestion_blockout.py", encoding="utf-8").read()); build_all(); export_all()
# 장소마다 컬렉션 하나(newsroom / admin / floor3 / taeyun / lab). 모두 원점에 지으므로 화면에서는 겹쳐 보인다(show("lab")로 하나만 본다).
# 충돌 상자(col_*)와 자리(spot_*, spawn_*, npc_*, view_*, fx_*)는 사실화가 그대로 가져다 쓴다.
import bpy, sys, os, importlib

HERE = r"D:\ai-mystery-game\tools\3d"
OUT = r"D:\ai-mystery-game\public\assets\3d\sites"
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import blockout_lib, onequestion_layout as L
importlib.reload(blockout_lib)
importlib.reload(L)
from blockout_lib import Blockout

DOOR = 2.05


def figure(B, name, x, y, face=0.0, seated=False, mat="dark", c=None):
    """사람 대역: 서 있거나(1.7m) 앉아 있다. face: 보는 쪽 (0이면 -X, 칠판 쪽)."""
    if seated:
        B.box(name + "_torso", (x - 0.11, y - 0.2, 0.45), (x + 0.11, y + 0.2, 1.0), mat, c=c)
        B.box(name + "_head", (x - 0.14, y - 0.09, 1.04), (x + 0.04, y + 0.09, 1.27), "paper", c=c)
        B.box(name + "_lap", (x - 0.42, y - 0.18, 0.42), (x - 0.11, y + 0.18, 0.56), mat, c=c)
    else:
        B.box(name + "_body", (x - 0.13, y - 0.21, 0), (x + 0.13, y + 0.21, 1.45), mat, c=c)
        B.box(name + "_head", (x - 0.1, y - 0.09, 1.48), (x + 0.1, y + 0.09, 1.72), "paper", c=c)


def group(B, name):
    """사건 데이터가 이름으로 켜고 끄는 묶음: 빈 부모 하나와 그 아래의 상자들."""
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.2
    B.furn.objects.link(e)
    return e


def adopt(parent, objs):
    for o in objs:
        o.parent = parent


def build_newsroom():
    B = Blockout("newsroom")
    x0, y0, x1, y1 = L.NEWSROOM["room"]
    h = L.NEWSROOM["h"]
    d0, d1 = L.NEWSROOM["door"]
    B.room("room", x0, y0, x1, y1, h, gaps={"s": [(a, b, 0.9, 2.2) for a, b in L.NEWSROOM["windows"]], "n": [], "w": [], "e": [(d0, d1, 0, DOOR)]},
           lamps=[(-3.6, -1.6), (0.0, -1.6), (3.6, -1.6), (-3.6, 1.6), (0.0, 1.6), (3.6, 1.6)])
    B.collider("exit_stop", (x1 + 0.1, d0, 0), (x1 + 0.3, d1, 2.2))
    # 칸막이 책상 섬 둘
    for tag, (ix0, iy0, ix1, iy1) in (("a", L.ISLAND_A), ("b", L.ISLAND_B)):
        B.solid("island_%s" % tag, (ix0, iy0, 0), (ix1, iy1, 0.74))
        ym = (iy0 + iy1) / 2
        B.box("island_%s_partition" % tag, (ix0, ym - 0.03, 0.74), (ix1, ym + 0.03, 1.2), "blue")
        n = round((ix1 - ix0) / 1.5)
        for i in range(n):
            cx = ix0 + 0.75 + i * 1.5
            for s in (-1, 1):
                if tag == "a" and i == 0 and s == 1:
                    continue      # 내 자리: 모니터 대신 노트북
                B.box("island_%s_mon%d%s" % (tag, i, "n" if s > 0 else "s"), (cx - 0.28, ym + s * 0.1 - 0.02, 0.86), (cx + 0.28, ym + s * 0.1 + 0.02, 1.2), "dark")
                B.solid("island_%s_chair%d%s" % (tag, i, "n" if s > 0 else "s"), (cx - 0.25, ym + s * 1.05 - 0.25, 0), (cx + 0.25, ym + s * 1.05 + 0.25, 0.48), "dark", pad=0.0) if not (tag == "a" and i == 0 and s == 1) else None
    mx0, my0, mx1, my1 = L.MY_DESK
    B.box("my_laptop_base", (-3.63, -1.0, 0.74), (-3.27, -0.76, 0.76), "dark")
    B.box("my_laptop_screen", (-3.63, -1.03, 0.76), (-3.27, -1.01, 0.99), "key")
    B.box("my_phone", (-3.03, -0.8, 0.74), (-2.87, -0.64, 0.8), "dark")
    # 데스크
    yx0, yy0, yx1, yy1 = L.YEOM_DESK
    B.solid("yeom_desk", (yx0, yy0, 0), (yx1, yy1, 0.74))
    B.box("yeom_proofs", (yx0 + 0.3, yy0 + 0.2, 0.74), (yx0 + 0.9, yy0 + 0.6, 0.8), "paper")
    B.solid("yeom_chair", (3.5, -3.6, 0), (4.1, -3.05, 0.5), "dark", pad=0.0)
    # 벽의 것들
    B.box("wall_board", (x0 + 0.075, -0.6, 0.85), (x0 + 0.1, 1.8, 2.05), "accent")
    for i, (by, bz) in enumerate(((-0.2, 1.7), (0.4, 1.6), (1.0, 1.75), (0.1, 1.2), (0.9, 1.15))):
        B.box("board_card%d" % i, (x0 + 0.1, by - 0.12, bz - 0.09), (x0 + 0.11, by + 0.12, bz + 0.09), "paper")
    B.box("plan_board", (-3.0, y1 - 0.1, 0.9), (-0.6, y1 - 0.075, 2.1), "paper")
    B.box("tv", (x1 - 0.12, -2.4, 1.35), (x1 - 0.075, -0.8, 2.3), "dark")
    B.solid("copier", (-5.85, 2.85, 0), (-5.15, 3.75, 1.1), "metal")
    B.box("printout", (-5.5, 3.05, 1.1), (-5.2, 3.3, 1.12), "key")
    B.solid("shelf", (0.6, y1 - 0.5, 0), (2.6, y1 - 0.075, 1.9))
    B.solid("papers", (-5.75, -3.7, 0), (-4.9, -2.8, 0.62), "paper")
    B.solid("papers2", (-4.7, -3.75, 0), (-4.1, -3.2, 0.35), "paper")
    B.solid("water", (5.35, 3.3, 0), (5.75, 3.75, 1.2), "metal")
    B.solid("sofa", (4.9, -0.2, 0), (5.7, 1.4, 0.45), "blue")
    B.collider("plant", (5.3, -3.7, 0), (5.75, -3.25, 1.3))
    B.markers(L.NEWSROOM_MARKERS)
    return B.report()


def build_admin():
    B = Blockout("admin")
    x0, y0, x1, y1 = L.ADMIN["room"]
    h = L.ADMIN["h"]
    d0, d1 = L.ADMIN["door"]
    s0, s1 = L.ADMIN["stair_door"]
    B.room("room", x0, y0, x1, y1, h, gaps={"s": [(d0, d1, 0, DOOR)], "n": [(a, b, 0.9, 2.2) for a, b in L.ADMIN["windows"]], "w": [], "e": [(s0, s1, 0, DOOR)]},
           lamps=[(-2.2, -1.2), (2.2, -1.2), (-2.2, 1.4), (2.2, 1.4)])
    B.collider("exit_stop", (d0, y0 - 0.3, 0), (d1, y0 - 0.1, 2.2))
    B.collider("stair_stop", (x1 + 0.1, s0, 0), (x1 + 0.3, s1, 2.2))
    # 관제 책상: 모니터 넷, 그 옆의 메모, 녹화기 랙
    px0, py0, px1, py1 = L.PYEON_DESK
    B.solid("pyeon_desk", (px0, py0, 0), (px1, py1, 0.74))
    for i, (mx, mz) in enumerate(((-3.42, 0.9), (-2.86, 0.9), (-3.42, 1.25), (-2.86, 1.25))):
        B.box("monitor%d" % i, (mx - 0.26, py1 - 0.16, mz), (mx + 0.26, py1 - 0.13, mz + 0.32), "dark")
    B.box("memo", (-2.5, py1 - 0.17, 0.95), (-2.36, py1 - 0.165, 1.09), "yellow")
    B.solid("pyeon_chair", (-3.4, -0.25, 0), (-2.85, 0.3, 0.48), "dark", pad=0.0)
    B.solid("nvr_rack", (-4.4, 2.0, 0), (-3.85, 2.7, 1.3), "dark")
    # 다른 자리들, 캐비닛, 복합기, 열쇠 보관함
    B.solid("desk1", (0.4, 0.9, 0), (1.9, 1.6, 0.74))
    B.solid("desk2", (0.4, -0.4, 0), (1.9, 0.3, 0.74))
    B.solid("cabinet0", (-1.2, y1 - 0.6, 0), (-0.7, y1 - 0.075, 1.35), "metal")
    B.solid("cabinet1", (-0.65, y1 - 0.6, 0), (-0.15, y1 - 0.075, 1.35), "metal")
    B.solid("cabinet2", (-0.1, y1 - 0.6, 0), (0.4, y1 - 0.075, 1.35), "metal")
    B.solid("copier", (3.5, 2.05, 0), (4.2, 2.85, 1.1), "metal")
    B.box("keybox", (x1 - 0.12, -0.9, 1.15), (x1 - 0.075, -0.3, 1.65), "metal")
    B.box("notice", (-1.6, y0 + 0.075, 1.05), (-0.4, y0 + 0.1, 1.95), "paper")
    B.solid("counter", (-4.4, -1.65, 0), (-0.9, -1.25, 1.05))     # 동쪽 끝과 책상 사이가 직원 자리로 들어가는 길이다 (0.8m)
    B.collider("plant", (4.0, -2.7, 0), (4.4, -2.3, 1.2))
    B.markers(L.ADMIN_MARKERS)
    return B.report()


def build_floor3():
    B = Blockout("floor3")
    HX, HY, HZ, T = L.HX, L.HY, L.ROOM_Z, L.WALL_T
    cx0, cy0, cx1, cy1 = L.CORRIDOR
    # ── 12시험실 ──
    B.box("room_floor", (-HX, -HY, -0.08), (HX, HY, 0), "floor", arch=True)
    B.box("room_ceiling", (-HX, -HY, HZ), (HX, HY, HZ + 0.06), "ceil", arch=True)
    B.wall("room_ww", (-HX - T / 2, -HY), (-HX - T / 2, HY), HZ, T)                       # 칠판 벽
    B.wall("room_we", (HX + T / 2, -HY), (HX + T / 2, HY), HZ, T)
    B.wall("room_ws", (-HX, -HY - T / 2), (HX, -HY - T / 2), HZ, T, gaps=[(wx - 1.2, wx + 1.2, 0.9, 2.3) for wx in L.WINDOWS_X])
    B.wall("room_wn", (cx0, HY + T / 2), (cx1, HY + T / 2), HZ, T, gaps=[(dx - 0.45, dx + 0.45, 0, 2.1) for dx in L.DOORS_X])
    for i, lx in enumerate((-2.6, 0.2, 3.0)):
        for j, ly in enumerate((-1.8, 1.8)):
            B.box("lamp_room%d%d" % (i, j), (lx - 0.6, ly - 0.14, HZ - 0.04), (lx + 0.6, ly + 0.14, HZ - 0.005), "glass", arch=True)
    B.box("blackboard", (-HX + 0.0, -2.2, 0.85), (-HX + 0.03, 2.2, 2.05), "accent")
    B.box("clock", (-HX + 0.0, -0.16, 2.22), (-HX + 0.04, 0.16, 2.54), "paper")
    B.solid("podium", (-3.85, -0.3, 0), (-3.35, 0.5, 1.0))
    B.box("seatchart", (-3.7, 0.1, 1.0), (-3.42, 0.4, 1.012), "key")
    dx_, dy_, dz_ = L.DESK
    for n, x, y in L.seats():
        mine = n in (L.NARAE_SEAT, L.TAEYUN_SEAT)
        B.box("desk%02d" % n, (x - dx_ / 2, y - dy_ / 2, dz_ - 0.03), (x + dx_ / 2, y + dy_ / 2, dz_), "key" if mine else "furn")
        B.box("desk%02d_legs" % n, (x - dx_ / 2 + 0.03, y - dy_ / 2 + 0.03, 0), (x + dx_ / 2 - 0.03, y + dy_ / 2 - 0.03, dz_ - 0.03), "metal")
        B.box("chair%02d" % n, (x + L.CHAIR_DX - 0.2, y - 0.2, 0), (x + L.CHAIR_DX + 0.2, y + 0.2, 0.44), "dark")
        B.collider("desk%02d" % n, (x - dx_ / 2, y - dy_ / 2, 0), (x + L.CHAIR_DX + 0.2, y + dy_ / 2, 0.76))
    # 돔 카메라와 그 아래의 자리
    B.box("dome_camera", (L.DOME[0] - 0.09, L.DOME[1] - 0.09, L.DOME[2] - 0.06), (L.DOME[0] + 0.09, L.DOME[1] + 0.09, HZ), "dark", arch=True)
    # 앞문: 조사할 때는 열려 있고, 재현 장면에서는 닫혀 있다 (위쪽이 유리)
    fx = L.DOORS_X[0]
    op = group(B, "door_front_open")
    adopt(op, [B.box("door_front_open_leaf", (fx - 0.45, HY + T, 0), (fx - 0.41, HY + T + 0.86, 2.08), "furn"),
               B.box("door_front_open_glass", (fx - 0.452, HY + T + 0.2, 1.15), (fx - 0.408, HY + T + 0.66, 1.85), "glass")])
    cl = group(B, "door_front_closed")
    adopt(cl, [B.box("door_front_closed_leaf", (fx - 0.45, HY + T / 2 - 0.02, 0), (fx + 0.45, HY + T / 2 + 0.02, 1.15), "furn"),
               B.box("door_front_closed_top", (fx - 0.45, HY + T / 2 - 0.02, 1.85), (fx + 0.45, HY + T / 2 + 0.02, 2.08), "furn"),
               B.box("door_front_closed_glass", (fx - 0.3, HY + T / 2 - 0.008, 1.15), (fx + 0.3, HY + T / 2 + 0.008, 1.85), "glass"),
               B.box("door_front_closed_l", (fx - 0.45, HY + T / 2 - 0.02, 1.15), (fx - 0.3, HY + T / 2 + 0.02, 1.85), "furn"),
               B.box("door_front_closed_r", (fx + 0.3, HY + T / 2 - 0.02, 1.15), (fx + 0.45, HY + T / 2 + 0.02, 1.85), "furn")])
    B.box("door_back_leaf", (L.DOORS_X[1] - 0.45, HY + T, 0), (L.DOORS_X[1] - 0.41, HY + T + 0.86, 2.08), "furn")
    # 감독관을 세워 보는 자리 셋
    for key, (sx, sy) in (("front", L.SUP_FRONT), ("back", L.SUP_BACK), ("aisle", L.SUP_AISLE)):
        g = group(B, "sup_" + key)
        before = set(B.furn.objects)
        figure(B, "sup_%s_fig" % key, sx, sy, mat="blue")
        adopt(g, [o for o in B.furn.objects if o not in before])
    B.collider("sup_aisle", (L.SUP_AISLE[0] - 0.14, L.SUP_AISLE[1] - 0.2, 0), (L.SUP_AISLE[0] + 0.14, L.SUP_AISLE[1] + 0.2, 1.7))
    # 재현 장면의 사람들과 시험지
    ppl = group(B, "replay_people")
    before = set(B.furn.objects)
    for n, x, y in L.seats():
        figure(B, "replay_s%02d" % n, x + L.CHAIR_DX - 0.02, y, seated=True, mat="key" if n == L.TAEYUN_SEAT else "accent" if n == L.NARAE_SEAT else "dark")
    figure(B, "replay_supervisor", L.SUP_FRONT[0], L.SUP_FRONT[1], mat="blue")
    adopt(ppl, [o for o in B.furn.objects if o not in before])
    sh = group(B, "replay_sheets")
    before = set(B.furn.objects)
    for n, x, y in L.seats():
        B.box("replay_sheet%02d" % n, (x - 0.15, y - 0.2, dz_), (x + 0.15, y + 0.02, dz_ + 0.004), "paper")
        B.box("replay_omr%02d" % n, (x - 0.12, y + 0.06, dz_), (x + 0.1, y + 0.26, dz_ + 0.004), "yellow")
    B.box("replay_pen", (L.NX - 0.02, L.NY - 0.17, dz_ + 0.004), (L.NX + 0.0, L.NY - 0.03, dz_ + 0.016), "dark")
    adopt(sh, [o for o in B.furn.objects if o not in before])
    # ── 복도 ──
    B.box("corr_floor", (cx0, cy0, -0.08), (cx1, cy1, 0), "floor", arch=True)
    B.box("corr_ceiling", (cx0, cy0, HZ), (cx1, cy1, HZ + 0.06), "ceil", arch=True)
    B.wall("corr_wn", (cx0, cy1 + T / 2), (cx1, cy1 + T / 2), HZ, T, gaps=[(-6.4, -4.0, 1.0, 2.2), (-2.9, -1.6, 1.0, 2.2), (4.3, 6.7, 1.0, 2.2)])
    B.wall("corr_ww", (cx0 - T / 2, cy0 - T), (cx0 - T / 2, cy1 + T), HZ, T)
    B.wall("corr_we", (cx1 + T / 2, cy0 - T), (cx1 + T / 2, cy1 + T), HZ, T)
    B.wall("corr_ws_w", (cx0, HY + T / 2), (-HX - T, HY + T / 2), HZ, T)          # 시험실 옆, 복도 남쪽의 남은 벽
    B.wall("corr_ws_e", (HX + T, HY + T / 2), (cx1, HY + T / 2), HZ, T)
    for i, lx in enumerate((-5.0, 0.0, 5.0)):
        B.box("lamp_corr%d" % i, (lx - 0.6, (cy0 + cy1) / 2 - 0.14, HZ - 0.04), (lx + 0.6, (cy0 + cy1) / 2 + 0.14, HZ - 0.005), "glass", arch=True)
    B.solid("lockers", (0.6, cy1 - 0.5, 0), (3.6, cy1, 1.8), "metal")
    B.box("old_cam", (L.OLD_CAM[0] - 0.06, L.OLD_CAM[1] - 0.22, L.OLD_CAM[2] - 0.06), (L.OLD_CAM[0] + 0.06, L.OLD_CAM[1] + 0.1, L.OLD_CAM[2] + 0.06), "key", arch=True)
    B.box("stair_door", (cx0 + 0.0, cy0 + 0.7, 0), (cx0 + 0.04, cy0 + 1.7, DOOR), "dark")
    B.box("room_sign", (L.DOORS_X[0] - 0.2, HY + T + 0.0, 2.2), (L.DOORS_X[0] + 0.2, HY + T + 0.25, 2.34), "paper")
    B.markers(L.FLOOR3_MARKERS)
    return B.report()


def build_taeyun():
    B = Blockout("taeyun")
    x0, y0, x1, y1 = L.TAEYUN["room"]
    h = L.TAEYUN["h"]
    d0, d1 = L.TAEYUN["door"]
    w0, w1 = L.TAEYUN["window"]
    B.room("room", x0, y0, x1, y1, h, gaps={"s": [(w0, w1, 1.0, 1.95)], "n": [(d0, d1, 0, DOOR)], "w": [], "e": []}, lamps=[(0.0, 0.0)], t=0.12)
    B.collider("exit_stop", (d0, y1 + 0.1, 0), (d1, y1 + 0.3, 2.2))
    tx0, ty0, tx1, ty1 = L.T_DESK
    B.solid("desk", (tx0, ty0, 0), (tx1, ty1, 0.74))
    B.box("desk_hutch", (tx0, ty0, 0.74), (tx1, ty0 + 0.22, 1.5), "furn")
    B.box("lens_bottle", (-1.3, -1.32, 0.74), (-1.24, -1.26, 0.86), "key")
    B.box("lens_case", (-1.2, -1.3, 0.74), (-1.12, -1.24, 0.76), "key")
    B.box("score_sheet", (-0.9, -1.35, 0.74), (-0.6, -1.05, 0.745), "paper")
    B.box("watch", (-0.4, -1.3, 0.74), (-0.3, -1.2, 0.76), "key")
    B.solid("chair", (-1.1, -0.9, 0), (-0.65, -0.45, 0.48), "dark", pad=0.0)
    bx0, by0, bx1, by1 = L.T_BED
    B.solid("bed", (bx0, by0, 0), (bx1, by1, 0.45), "blue")
    B.box("pillow", (bx0 + 0.15, by0 + 0.08, 0.45), (bx1 - 0.15, by0 + 0.5, 0.56), "paper")
    B.box("books", (1.1, -1.5, 0.45), (1.4, -1.2, 0.72), "accent")
    wx0, wy0, wx1, wy1 = L.T_WARDROBE
    B.solid("wardrobe", (wx0, wy0, 0), (wx1, wy1, 2.0), "furn")
    B.box("checkup", (wx1, 0.88, 1.3), (wx1 + 0.01, 1.12, 1.6), "paper")
    B.box("door_leaf", (d0 - 0.86, y1 - 0.12, 0), (d0 - 0.02, y1 - 0.08, DOOR), "furn")   # 벽에 붙게 활짝 열린 문짝: 직각으로 열면 침대와의 사이가 막힌다
    B.markers(L.TAEYUN_MARKERS)
    return B.report()


def build_lab():
    B = Blockout("lab")
    x0, y0, x1, y1 = L.LAB["room"]
    h = L.LAB["h"]
    d0, d1 = L.LAB["door"]
    B.room("room", x0, y0, x1, y1, h, gaps={"s": [(d0, d1, 0, DOOR)], "n": [], "w": [(a, b, 0.9, 2.2) for a, b in ((-2.0, 0.2),)], "e": []},
           lamps=[(-2.0, -1.2), (2.0, -1.2), (-2.0, 1.4), (2.0, 1.4)])
    B.collider("exit_stop", (d0, y0 - 0.3, 0), (d1, y0 - 0.1, 2.2))
    ox0, oy0, ox1, oy1 = L.OPTICAL
    B.solid("optical_table", (ox0, oy0, 0), (ox1, oy1, 0.9), "dark")
    for i in range(4):
        B.box("optic%d" % i, (ox0 + 0.3 + i * 0.4, -0.15, 0.9), (ox0 + 0.36 + i * 0.4, -0.05, 1.08), "metal")
    lx0, ly0, lx1, ly1 = L.LAB_BENCH
    B.solid("lab_bench", (lx0, ly0, 0), (lx1, ly1, 0.9))
    B.box("bench_shelf", (lx0, ly1 - 0.25, 1.3), (lx1, ly1, 1.33), "furn")
    B.box("microscope", (-3.3, 2.4, 0.9), (-3.0, 2.7, 1.3), "paper")
    B.box("lens_tray", (-1.6, 2.4, 0.9), (-1.2, 2.62, 0.93), "key")
    dx0, dy0, dx1, dy1 = L.TEST_DESK
    B.solid("test_desk", (dx0, dy0, 0), (dx1, dy1, 0.74))
    B.box("remote", (1.86, 1.12, 0.74), (1.92, 1.3, 0.76), "key")
    B.box("lens_holder", (2.05, 1.14, 0.74), (2.17, 1.26, 0.77), "key")
    B.solid("test_chair", (1.75, 0.2, 0), (2.25, 0.7, 0.48), "dark", pad=0.0)
    B.box("lab_board", (x1 - 0.1, -1.5, 0.9), (x1 - 0.075, 0.3, 2.1), "paper")
    B.box("loss_report", (0.55, y1 - 0.085, 1.3), (0.85, y1 - 0.075, 1.6), "paper")
    B.solid("shelf", (x0 + 0.075, -2.8, 0), (x0 + 0.5, -1.2, 1.9), "metal")
    B.solid("shelf2", (3.45, 2.0, 0), (3.92, 2.9, 1.9), "metal")
    B.solid("stool", (-1.9, -1.4, 0), (-1.5, -1.0, 0.6), "dark", pad=0.0)
    B.markers(L.LAB_MARKERS)
    return B.report()


BUILDERS = {"newsroom": build_newsroom, "admin": build_admin, "floor3": build_floor3, "taeyun": build_taeyun, "lab": build_lab}


def build_all():
    return [fn() for fn in BUILDERS.values()]


def show(name=None):
    top = bpy.context.view_layer.layer_collection.children
    for k in BUILDERS:
        if k in top:
            top[k].exclude = bool(name) and k != name


def export_all(only=None):
    exec(open(os.path.join(HERE, "export_glb.py"), encoding="utf-8").read(), globals())
    show()
    out = {}
    for k in BUILDERS:
        if only and k != only:
            continue
        out[k] = export_collection(k, os.path.join(OUT, "oq_%s_blockout.glb" % k))
    return out


if __name__ == "__main__" and "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1:]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    print("BUILD", build_all())
    if "export" in args:
        print("EXPORT", export_all())
