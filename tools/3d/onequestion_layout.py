# 「부정행위」 다섯 공간의 치수와 자리 — 블록아웃과 사실화 스크립트가 함께 읽는다.
# 장소는 여섯(편집국, 새솔고 행정실, 3층 복도, 12시험실, 태윤의 방, 루미온 랩)이고,
# 3층 복도와 12시험실은 문 하나로 이어지므로 한 공간(floor3)으로 짓는다.
# Blender 좌표: Z가 위, 1단위 = 1m. 게임(three.js)의 (x, y, z)는 Blender의 (x, z, -y).
# 게임은 glb 안의 이름(spot_*, spawn_*, npc_*, view_*, fx_*)에서 자리를 읽으므로,
# 여기 이름을 바꾸면 public/js/data/sites/one-question.js도 같이 바꾼다. (tests/one-question.test.mjs가 맞는지 본다)
# (이름, (x, y, z), 바라보는 방향 도 — Z축 회전, 0이면 +X)

# ── 편집국 「일간 온새」 사회부 ──
# 창은 남쪽(-Y), 승강기 홀로 나가는 문은 동쪽(+X) 벽. 염 부장의 자리는 북쪽 벽 앞.
NEWSROOM = dict(room=(-6.0, -4.0, 6.0, 4.0), h=2.7, windows=[(-4.8, -2.4), (-1.2, 1.2), (2.4, 4.8)], door=(1.8, 2.8))
ISLAND_A = (-4.2, -1.9, 1.8, -0.5)        # 칸막이 책상 섬: 가운데(y=-1.2)가 칸막이. 내 자리는 북쪽 줄의 서쪽 끝
MY_DESK = (-4.2, -1.2, -2.7, -0.5)
ISLAND_B = (-1.2, 0.9, 4.2, 2.1)          # 둘째 섬 (다른 기자들의 자리)
YEOM_DESK = (2.9, -2.9, 4.7, -2.1)        # 데스크: 섬 끝, 창을 등지고 편집국을 본다
NEWSROOM_MARKERS = [
    ("spawn_newsroom", (-3.45, 0.25, 0.0), -90),           # 내 자리 앞에 서서 책상을 본다
    ("spawn_newsroom_door", (5.1, 2.3, 0.0), 180),
    ("spot_laptop", (-3.45, -0.88, 0.80), 0),
    ("spot_phone", (-2.95, -0.72, 0.78), 0),
    ("spot_printout", (-5.35, 3.15, 1.05), 0),             # 복합기의 출력물 받침
    ("spot_board", (-5.92, 0.6, 1.45), 0),                 # 서쪽 벽의 증거판
    ("spot_plan", (-1.8, 3.92, 1.5), 0),                   # 북쪽 벽의 지면 계획 화이트보드
    ("spot_tv", (5.92, -1.6, 1.85), 0),                    # 동쪽 벽의 TV: 국가시험원 브리핑
    ("spot_papers", (-5.3, -3.2, 0.7), 0),                 # 신문 더미: 내가 쓴 기사
    ("spot_newsroom_exit", (5.9, 2.3, 1.2), 0),
    ("npc_yeom", (3.8, -1.55, 0.0), 135),                  # 자기 책상 앞에 서서 편집국 안쪽을 본다
]

# ── 새솔고 행정실 (1층) ──
# 복도로 나가는 문은 남쪽(-Y), 3층으로 가는 계단 문은 동쪽(+X), 창(운동장)은 북쪽.
ADMIN = dict(room=(-4.5, -3.0, 4.5, 3.0), h=2.7, door=(2.6, 3.5), stair_door=(0.5, 1.4), windows=[(-3.6, -1.2), (0.6, 3.0)])
PYEON_DESK = (-3.9, 0.55, -2.3, 1.35)     # 관제 모니터가 놓인 책상. 벽(서쪽)을 등지지 않고 북쪽을 본다
ADMIN_MARKERS = [
    ("spawn_admin", (3.05, -2.2, 0.0), 90),
    ("spawn_admin_stairs", (3.7, 0.95, 0.0), 180),
    ("spot_admin_exit", (3.05, -2.9, 1.2), 0),
    ("spot_stairs_up", (4.42, 0.95, 1.2), 0),
    ("spot_monitors", (-3.1, 1.12, 1.22), 0),
    ("spot_memo", (-2.42, 1.05, 1.02), 0),                 # 모니터 옆에 붙은 메모
    ("spot_nvr", (-4.2, 2.35, 0.8), 0),                    # 녹화기 랙
    ("spot_admin_notice", (-1.0, -2.92, 1.5), 0),          # 남쪽 벽의 시범 운영 안내문
    ("spot_keybox", (4.42, -0.6, 1.4), 0),                 # 열쇠 보관함
    ("npc_pyeon", (-1.75, 0.2, 0.0), -25),
]

# ── 새솔고 3층: 복도와 12시험실 ──
# 시험실은 옛 12시험실과 같은 크기다. 칠판은 -X 벽, 창은 -Y 벽, 복도는 +Y 쪽.
ROOM_X, ROOM_Y, ROOM_Z, WALL_T = 9.0, 7.2, 2.7, 0.2
HX, HY = ROOM_X / 2, ROOM_Y / 2
ROW_X = [-2.4, -1.3, -0.2, 0.9, 2.0, 3.1]      # 여섯 줄 (앞 → 뒤)
COL_Y = [2.25, 0.75, -0.75, -2.25]             # 네 열 (복도 → 창)
DESK = (0.45, 0.65, 0.72)                      # 깊이(X), 너비(Y), 높이
CHAIR_DX = 0.48
WINDOWS_X = [-3.0, 0.0, 3.0]                   # 창 세 칸의 중심, 너비 2.4, 턱 0.9 ~ 2.3
DOORS_X = [-3.6, 3.6]                          # 복도 쪽 앞문·뒷문의 중심, 너비 0.9, 높이 2.1
CORRIDOR = (-7.5, HY + WALL_T, 7.5, HY + WALL_T + 2.4)   # 복도: 시험실 벽 바깥으로 폭 2.4m
CY0, CY1 = CORRIDOR[1], CORRIDOR[3]


def seat_xy(n):
    """수험번호 → 책상의 (x, y). 복도 쪽 앞자리가 1번, 창 쪽 맨 뒤가 24번."""
    return ROW_X[(n - 1) % 6], COL_Y[(n - 1) // 6]


def seats():
    return [(n, *seat_xy(n)) for n in range(1, 25)]


NARAE_SEAT, TAEYUN_SEAT = 9, 17                 # 표나래: 카메라 바로 아래. 문태윤: 그 뒤 대각선
NX, NY = seat_xy(NARAE_SEAT)
TX, TY = seat_xy(TAEYUN_SEAT)
DOME = (NX + 0.02, NY, ROOM_Z - 0.06)           # 돔 카메라의 아랫면. 표나래의 책상 위
EYE_SEATED = 1.18
# 태윤의 눈에서 돔 카메라로 긋는 선 위, 책상 앞 통로에 감독관이 서면 가려진다 (눈에서 0.3 되는 자리, 그 높이 1.6m)
SEAT_EYE = (TX + 0.32, TY, EYE_SEATED)
SUP_AISLE = (SEAT_EYE[0] + (DOME[0] - SEAT_EYE[0]) * 0.3, SEAT_EYE[1] + (DOME[1] - SEAT_EYE[1]) * 0.3)
SUP_FRONT = (-3.25, 1.35)                       # 교탁 옆
SUP_BACK = (3.95, 2.3)                          # 뒷문 쪽
OLD_CAM = (-0.6, CY1 - 0.1, 2.42)               # 복도의 낡은 방범 카메라: 앞문 유리창을 비스듬히 본다
FLOOR3_MARKERS = [
    ("spawn_floor3", (-6.5, CY0 + 1.2, 0.0), 0),            # 계단에서 올라와 복도를 본다
    ("spot_stairs_down", (-7.42, CY0 + 1.2, 1.2), 0),
    ("spot_old_cam", OLD_CAM, 0),
    ("spot_door_glass", (DOORS_X[0], HY + WALL_T / 2, 1.5), 0),   # 앞문의 유리창
    ("spot_lockers", (2.0, CY1 - 0.3, 1.2), 0),
    ("spot_dome", (DOME[0], DOME[1], DOME[2] - 0.04), 0),
    ("spot_seatchart", (-3.55, 0.25, 1.04), 0),             # 교탁 위의 자리표
    ("spot_seat_taeyun", (TX, TY, 0.74), 0),
    ("spot_seat_narae", (NX, NY, 0.74), 0),
    ("spot_clock", (-HX + 0.08, 0.0, 2.38), 0),             # 칠판 위의 시계
    ("spot_blackboard", (-HX + 0.08, -1.4, 1.5), 0),
    ("spot_window", (0.0, -HY + 0.1, 1.5), 0),
    ("view_seat_taeyun", SEAT_EYE, 180),                    # 태윤의 자리에 앉은 눈높이. 칠판 쪽을 본다
    ("view_seat_dome", (DOME[0], DOME[1], DOME[2] - 0.12), 0),   # 돔 카메라의 눈. 바로 아래를 내려다본다
    ("view_old_cam", (OLD_CAM[0] - 0.36, OLD_CAM[1] - 0.30, OLD_CAM[2] - 0.16), 0),   # 카메라 몸통에 가리지 않게 렌즈 앞으로 조금 나온 자리
    ("view_wide", (4.05, -3.1, 2.25), 150),                 # 뒤쪽 창가 구석에서 본 시험실 전체
    ("view_front", (-3.9, 2.9, 1.7), -35),                  # 앞문 안쪽에서 본 시험실
    ("fx_ir_ring", (DOME[0], DOME[1], DOME[2] - 0.05), 0),  # 보조등(IR LED) 고리의 중심
    ("npc_mo", (-3.9, -1.2, 0.0), 15),                      # 감독관 모현주: 교탁의 창 쪽
]

# ── 태윤의 방 ──
# 문은 북쪽(+Y), 창은 남쪽 책상 위. 침대는 동쪽 벽, 옷장은 서쪽 벽.
TAEYUN = dict(room=(-1.8, -1.6, 1.8, 1.6), h=2.3, door=(0.6, 1.5), window=(-1.5, -0.2))
T_DESK = (-1.65, -1.55, -0.15, -0.95)
T_BED = (0.72, -1.55, 1.75, 0.5)
T_WARDROBE = (-1.75, 0.55, -1.15, 1.55)
TAEYUN_MARKERS = [
    ("spawn_taeyun", (1.05, 1.0, 0.0), -115),
    ("spot_taeyun_exit", (1.05, 1.52, 1.1), 0),
    ("spot_lens_bottle", (-1.25, -1.28, 0.84), 0),          # 렌즈 보존액과 렌즈 통
    ("spot_score_sheet", (-0.75, -1.2, 0.77), 0),           # 가채점표
    ("spot_watch", (-0.35, -1.25, 0.78), 0),                # 벗어 둔 손목시계
    ("spot_checkup", (-1.13, 1.0, 1.45), 0),                # 옷장 문에 붙은 신체검사 결과
    ("spot_books", (1.25, -1.35, 0.6), 0),                  # 침대 머리맡의 문제집 더미
    ("npc_taeyun", (-0.55, 0.15, 0.0), 35),
]

# ── 「루미온 랩」 ──
# 대학 창업 연구실. 문은 남쪽, 실험대는 북쪽 벽, 광학 테이블은 가운데 서쪽.
LAB = dict(room=(-4.0, -3.0, 4.0, 3.0), h=2.8, door=(2.4, 3.3), windows=[(-3.2, -1.0)])
OPTICAL = (-2.7, -0.7, -0.9, 0.5)
LAB_BENCH = (-3.85, 2.25, 0.3, 2.9)
TEST_DESK = (1.2, 0.9, 2.8, 1.6)
LAB_MARKERS = [
    ("spawn_lab", (2.85, -2.2, 0.0), 110),
    ("spot_lab_exit", (2.85, -2.9, 1.2), 0),
    ("spot_optics", (-1.8, -0.1, 0.98), 0),                 # 광학 테이블
    ("spot_lens_tray", (-1.4, 2.5, 0.98), 0),               # 시제품 렌즈 보관 트레이 (한 칸이 비었다)
    ("spot_lens_test", (2.0, 1.2, 0.8), 0),                 # 시험대: 리모컨과 시제품 렌즈
    ("spot_lab_board", (3.92, -0.6, 1.5), 0),               # 화이트보드
    ("spot_loss_report", (0.7, 2.86, 1.45), 0),             # 벽 게시판의 분실 신고 접수증
    ("fx_ir_remote", (1.89, 1.3, 0.76), 0),                 # 시험대에 물려 둔 리모컨의 앞 끝 (적외선이 나오는 곳)
    ("npc_labhead", (0.4, -0.4, 0.0), -55),
]

MARKERS = {"newsroom": NEWSROOM_MARKERS, "admin": ADMIN_MARKERS, "floor3": FLOOR3_MARKERS, "taeyun": TAEYUN_MARKERS, "lab": LAB_MARKERS}
# 사건 데이터가 이름으로 켜고 끄는 것 (floor3): 감독관을 세워 보는 자리 셋, 재현 장면의 사람들과 시험지, 앞문의 열린 문짝과 닫힌 문짝
NODES = {"floor3": ["sup_front", "sup_back", "sup_aisle", "replay_people", "replay_sheets", "door_front_open", "door_front_closed", "col_sup_aisle"]}
