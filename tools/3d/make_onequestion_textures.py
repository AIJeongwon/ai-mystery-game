# 「부정행위」 다섯 공간에 붙는 글자 그림을 만든다 (Blender 밖에서, Pillow로). 결과는 tools/_raw/3d/tex/oq_*.png.
#   python tools/3d/make_onequestion_textures.py
# 글은 사건 데이터(public/js/data/sites/one-question.js)의 문장과 같아야 한다: 살펴보면 자막이 같은 내용을 읽어 준다.
# 사람, 학교, 업체, 매체의 이름은 모두 지어낸 것이다. 실제 문항이나 상표는 그리지 않는다.
import os, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "_raw", "3d", "tex")
os.makedirs(OUT, exist_ok=True)
FONT, BOLD = r"C:\Windows\Fonts\malgun.ttf", r"C:\Windows\Fonts\malgunbd.ttf"
SERIF = next((p for p in (r"C:\Windows\Fonts\batang.ttc", r"C:\Windows\Fonts\HBATANG.TTF", FONT) if os.path.exists(p)), FONT)
HAND = next((p for p in (r"C:\Windows\Fonts\HMKMAMI.TTF", r"C:\Windows\Fonts\H2PORM.TTF", r"C:\Windows\Fonts\gulim.ttc", FONT) if os.path.exists(p)), FONT)
f = lambda size, bold=False: ImageFont.truetype(BOLD if bold else FONT, size)
serif = lambda size: ImageFont.truetype(SERIF, size)
hand = lambda size: ImageFont.truetype(HAND, size)
rnd = random.Random(1204)
INK, GREY, RED, NAVY, PAPER = (26, 27, 32), (110, 112, 120), (190, 44, 34), (24, 44, 92), (246, 245, 240)


def new(w, h, color=PAPER, mode="RGB"):
    im = Image.new(mode, (w, h), color)
    return im, ImageDraw.Draw(im)


def save(im, name, soften=0.0):
    if soften:
        im = im.filter(ImageFilter.GaussianBlur(soften))
    im.save(os.path.join(OUT, "oq_%s.png" % name))
    return name


def lines(d, x0, x1, y0, n, gap, fill=(150, 152, 158), short=0.35, h=4):
    """읽을 수 없는 본문: 길이가 다른 회색 줄."""
    for i in range(n):
        w = (x1 - x0) * (1 - rnd.random() * short)
        d.rectangle((x0, y0 + i * gap, x0 + w, y0 + i * gap + h), fill=fill)


def wrap(d, xy, text, font, fill=INK, width=600, gap=8):
    x, y = xy
    line = ""
    for ch in text:
        if ch == "\n" or d.textlength(line + ch, font=font) > width:
            d.text((x, y), line, font=font, fill=fill)
            y += font.size + gap
            line = "" if ch == "\n" else ch
        else:
            line += ch
    if line:
        d.text((x, y), line, font=font, fill=fill)
        y += font.size + gap
    return y


# ── 편집국 ──
def laptop():
    """노트북 화면: 커뮤니티 「오름」의 자수 글."""
    im, d = new(960, 600, (244, 245, 247))
    d.rectangle((0, 0, 960, 52), fill=(42, 92, 74))
    d.text((22, 9), "오름", font=f(28, True), fill=(255, 255, 255))
    d.text((104, 17), "수능 › 자유", font=f(18), fill=(206, 226, 216))
    d.rectangle((60, 82, 900, 560), fill=(255, 255, 255), outline=(220, 222, 226))
    d.text((88, 104), "하나 빼고 다 받았습니다", font=f(34, True), fill=INK)
    d.text((88, 156), "하나틀림  ·  11월 15일 23:40  ·  조회 88,214", font=f(17), fill=GREY)
    d.line((88, 190, 872, 190), fill=(226, 228, 232), width=2)
    y = wrap(d, (88, 212), "수학 스무 문제의 답을 시험 중에 받았습니다. 그 가운데 하나가 틀린 답이었습니다.\n잡힌 일곱 명 가운데 한 명은 아무것도 하지 않았습니다.", f(22), INK, 780, 12)
    lines(d, 88, 872, y + 14, 5, 22, (190, 192, 198))
    d.rectangle((88, 470, 872, 472), fill=(226, 228, 232))
    d.text((88, 488), "댓글 1,204", font=f(18, True), fill=(42, 92, 74))
    lines(d, 220, 872, 496, 2, 20, (200, 202, 208))
    return save(im, "laptop")


def tv():
    """벽의 텔레비전: 뉴스 채널, 국가시험원 브리핑."""
    im, d = new(960, 540, (26, 34, 52))
    d.rectangle((0, 0, 960, 400), fill=(54, 66, 92))
    d.rectangle((300, 150, 660, 400), fill=(34, 44, 66))          # 연단
    d.ellipse((430, 70, 530, 170), fill=(196, 176, 160))           # 사람 (윤곽만)
    d.rectangle((400, 170, 560, 330), fill=(40, 44, 58))
    d.rectangle((330, 300, 630, 400), fill=(24, 30, 46))
    d.text((480, 350), "국가시험원", font=f(26, True), fill=(226, 230, 238), anchor="mm")
    d.rectangle((0, 400, 960, 478), fill=(176, 30, 30))
    d.text((24, 414), "속보", font=f(30, True), fill=(255, 236, 130))
    d.text((110, 414), "국가시험원 \"근거 없는 글… 수사 의뢰 검토\"", font=f(32, True), fill=(255, 255, 255))
    d.rectangle((0, 478, 960, 540), fill=(18, 22, 34))
    d.text((24, 492), "일간 온새 「부정행위 7건, 사전에 전원 적발… '일곱 겹' 통했다」", font=f(24), fill=(210, 214, 224))
    d.text((936, 22), "LIVE", font=f(22, True), fill=(255, 90, 80), anchor="ra")
    return save(im, "tv")


def plan():
    """지면 계획표 (화이트보드): 사회면 머리기사 자리가 비어 있다. 「14번?」"""
    im, d = new(1200, 600, (250, 250, 248))
    d.text((40, 24), "내일 자 지면 계획", font=f(40, True), fill=(30, 40, 90))
    d.text((1160, 34), "화요일 자", font=f(26), fill=GREY, anchor="ra")
    cols = [("1면", "예산안 처리 시한"), ("정치", "국회 상임위"), ("사회", ""), ("경제", "환율 1,400원대"), ("문화", "겨울 공연")]
    for i, (name, lead) in enumerate(cols):
        x = 40 + i * 226
        d.rectangle((x, 100, x + 206, 540), outline=(40, 44, 60), width=4)
        d.rectangle((x, 100, x + 206, 156), fill=(40, 44, 60))
        d.text((x + 103, 128), name, font=f(28, True), fill=(250, 250, 248), anchor="mm")
        if lead:
            d.text((x + 16, 176), "머리", font=f(18), fill=GREY)
            wrap(d, (x + 16, 204), lead, hand(30), (30, 40, 90), 180)
            lines(d, x + 16, x + 190, 330, 6, 30, (170, 174, 190), 0.5, 5)
        else:
            d.text((x + 16, 176), "머리", font=f(18), fill=GREY)
            d.rectangle((x + 16, 206, x + 190, 300), outline=RED, width=3)
            d.text((x + 103, 372), "14번?", font=hand(58), fill=RED, anchor="mm")
            d.line((x + 40, 410, x + 170, 404), fill=RED, width=4)
    return save(im, "plan")


def news():
    """금요일 치 일간 온새 사회면: 내 기사."""
    im, d = new(420, 600, (232, 228, 214))
    d.rectangle((24, 24, 396, 30), fill=INK)
    d.text((24, 38), "일간 온새", font=serif(30), fill=INK)
    d.text((396, 48), "사회", font=f(18), fill=GREY, anchor="ra")
    d.text((24, 92), "부정행위 7건,", font=f(36, True), fill=INK)
    d.text((24, 138), "사전에 전원 적발", font=f(36, True), fill=INK)
    d.text((24, 190), "'일곱 겹' 통했다", font=f(22), fill=(70, 72, 80))
    d.rectangle((24, 230, 200, 340), fill=(150, 150, 146))
    lines(d, 214, 396, 232, 10, 11)
    for c in range(2):
        lines(d, 24 + c * 190, 200 + c * 190, 360, 19, 11)
    return save(im, "news", 0.4)


def seven():
    """보도자료의 일곱 겹 (증거판에 꽂아 둔 쪽지)."""
    im, d = new(420, 560, (250, 248, 240))
    d.text((24, 20), "국가시험원 보도자료", font=f(20), fill=GREY)
    d.text((24, 52), "일곱 겹의 방지 대책", font=f(34, True), fill=INK)
    # 카드 N2(보도자료)와 같은 일곱 가지. 어느 줄에도 표시를 하지 않는다: 무엇이 실마리인지는 게임이 짚어 주지 않는다.
    for i, t in enumerate(("시험실 전수 조사와 봉인", "금속 탐지", "전파 감시", "안경·소지품 검사", "필기구·문답지 수량 관리", "시험실 CCTV 감시 (시범)", "출입 기록과 봉인 시각")):
        d.text((28, 116 + i * 58), "①②③④⑤⑥⑦"[i], font=f(34), fill=NAVY)
        d.text((80, 122 + i * 58), t, font=f(24), fill=INK)
    return save(im, "seven")


def calendar():
    """편집국 벽의 달력: 이 사건의 날짜와 요일 (12일 목요일 수능, 15일 일요일 자수 글, 16일 월요일 오늘)."""
    im, d = new(480, 420, (250, 249, 245))
    d.rectangle((0, 0, 480, 70), fill=(176, 40, 34))
    d.text((24, 12), "11", font=f(44, True), fill=(255, 255, 255))
    d.text((90, 30), "NOVEMBER", font=f(20), fill=(255, 230, 226))
    for i, w in enumerate("일월화수목금토"):
        d.text((40 + i * 66, 96), w, font=f(20, True), fill=RED if i == 0 else (NAVY if i == 6 else INK), anchor="mm")
    day, col, row = 1, 0, 0                              # 1일이 일요일
    while day <= 30:
        x, y = 40 + col * 66, 140 + row * 54
        d.text((x, y), str(day), font=f(22), fill=RED if col == 0 else INK, anchor="mm")
        if day == 12:
            d.text((x - 20, y + 16), "수능", font=hand(18), fill=GREY)
        day, col = day + 1, col + 1
        if col == 7:
            col, row = 0, row + 1
    return save(im, "calendar")


def printout():
    """복합기의 출력물: 오답 통계 (표의 모양만)."""
    im, d = new(420, 594, (252, 252, 250))
    d.text((24, 20), "수학 1문항 오답자 통계", font=f(20, True), fill=INK)
    d.text((24, 50), "전국 표본 · 한 문제만 틀린 수험생", font=f(14), fill=GREY)
    for r in range(26):
        y = 86 + r * 19
        if r % 2:
            d.rectangle((24, y, 396, y + 19), fill=(240, 240, 236))
        for c, x in enumerate((30, 110, 190, 250, 310, 360)):
            d.rectangle((x, y + 7, x + (56, 60, 40, 44, 34, 24)[c] * (0.6 + 0.4 * rnd.random()), y + 11), fill=(120, 122, 130))
    d.rectangle((24, 86, 396, 86 + 26 * 19), outline=(120, 122, 130))
    return save(im, "printout")


def plate(name, text, w, h, bg, fg, size, sub=None, border=None):
    im, d = new(w, h, bg)
    if border:
        d.rectangle((3, 3, w - 4, h - 4), outline=border, width=4)
    d.text((w / 2, h / 2 - (size * 0.3 if sub else 0)), text, font=f(size, True), fill=fg, anchor="mm")
    if sub:
        d.text((w / 2, h / 2 + size * 0.62), sub, font=f(int(size * 0.36)), fill=fg, anchor="mm")
    return save(im, name)


# ── 새솔고 ──
def cctv_tile(d, x, y, w, h, label, mono, hot=False):
    base = (92, 92, 92) if mono else (96, 104, 88)
    d.rectangle((x, y, x + w, y + h), fill=base)
    d.rectangle((x, y + h * 0.62, x + w, y + h), fill=(70, 70, 70) if mono else (112, 100, 78))      # 바닥
    for r in range(3):
        for c in range(4):
            cx, cy = x + w * (0.18 + c * 0.2), y + h * (0.5 + r * 0.14)
            d.rectangle((cx, cy, cx + w * 0.12, cy + h * 0.07), fill=(150, 150, 150) if mono else (176, 150, 110))
    d.rectangle((x, y, x + w, y + h), outline=(250, 210, 80) if hot else (20, 20, 22), width=3 if hot else 2)
    d.text((x + 6, y + 4), label, font=f(max(11, int(h * 0.12)), True), fill=(240, 240, 240))


def cctv_grid():
    """관제 모니터: 지난 목요일의 녹화 목록. 세 곳만 흑백이고 그 가운데 하나가 12시험실."""
    im, d = new(1024, 576, (14, 16, 20))
    d.text((16, 8), "녹화 목록 · 목요일 · 시험실 01~16", font=f(20, True), fill=(210, 214, 222))
    for i in range(16):
        c, r = i % 4, i // 4
        cctv_tile(d, 16 + c * 250, 44 + r * 130, 242, 124, "%02d시험실" % (i + 1), mono=(i + 1) in (5, 12, 14))
    return save(im, "cctv_grid")


def cctv_room():
    """돔 카메라의 지금 화면 (빈 시험실)."""
    im, d = new(1024, 576, (40, 44, 40))
    cctv_tile(d, 0, 0, 1024, 576, "CAM 12 · 12시험실", mono=False)
    d.text((1004, 12), "● LIVE", font=f(24, True), fill=(255, 90, 80), anchor="ra")
    return save(im, "cctv_room", 1.2)


def cctv_list():
    im, d = new(1024, 576, (18, 22, 30))
    d.rectangle((0, 0, 1024, 40), fill=(30, 38, 54))
    d.text((16, 6), "장비 상태 · 시범 운영", font=f(22, True), fill=(210, 214, 222))
    for i in range(16):
        y = 52 + i * 32
        d.text((20, y), "CAM %02d" % (i + 1), font=f(20), fill=(200, 204, 214))
        d.text((150, y), "%02d시험실" % (i + 1), font=f(20), fill=(160, 166, 180))
        mono = (i + 1) in (5, 12, 14)
        d.text((330, y), "흑백" if mono else "컬러", font=f(20, True), fill=(250, 210, 80) if mono else (120, 200, 140))
        d.text((460, y), "녹화 정상", font=f(20), fill=(120, 200, 140))
        d.rectangle((640, y + 9, 640 + 300 * (0.5 + 0.5 * rnd.random()), y + 15), fill=(60, 70, 90))
    return save(im, "cctv_list")


def memo():
    im, d = new(300, 300, (248, 226, 110))
    d.text((24, 60), "시험실 화면 흑백", font=hand(34), fill=(30, 40, 110))
    d.text((24, 130), "— 업체 문의?", font=hand(34), fill=(30, 40, 110))
    d.line((30, 190, 220, 186), fill=(30, 40, 110), width=3)
    return save(im, "memo")


def notice():
    im, d = new(800, 1100)
    d.rectangle((0, 0, 800, 120), fill=NAVY)
    d.text((400, 60), "시험실 CCTV 감시 시범 운영 안내", font=f(42, True), fill=(255, 255, 255), anchor="mm")
    y = wrap(d, (56, 170), "올해 대학수학능력시험부터 서울 북부 시범 지구의 시험실에 돔 카메라를 달아 운영합니다.", f(30), INK, 690, 14)
    wrap(d, (56, y + 44), "돔 카메라는 시험 전날 설치·점검을 마쳤으며, 시험 전후 전수 조사 대상에서 제외합니다(기설치 감시 장비).", f(30), INK, 690, 14)
    lines(d, 56, 744, y + 350, 8, 40, (170, 172, 180), 0.3, 8)
    d.text((744, 1030), "국가시험원", font=f(36, True), fill=INK, anchor="ra")
    d.ellipse((560, 960, 680, 1080), outline=RED, width=5)
    return save(im, "notice")


def keynote():
    im, d = new(560, 150, (250, 248, 238))
    d.text((20, 20), "12 — 모현주 선생님", font=hand(40), fill=INK)
    d.text((20, 84), "(감독 보고서 정정)", font=hand(34), fill=GREY)
    return save(im, "keynote")


def seatchart():
    """교탁 위의 자리표: 스물네 자리. 9번 표나래, 17번 문태윤."""
    names = ["강서윤", "남도현", "류지안", "마은호", "박새론", "변하율", "서다온", "안지후", "표나래", "엄시우", "오채린", "원준서",
             "유하람", "임소율", "장이든", "전가온", "문태윤", "조예린", "차민건", "채윤슬", "최라온", "탁서우", "한결", "홍아진"]
    im, d = new(900, 640, (252, 252, 248))
    d.text((450, 34), "12시험실 좌석표", font=f(34, True), fill=INK, anchor="mm")
    d.text((450, 76), "칠  판", font=f(22), fill=GREY, anchor="mm")
    d.line((250, 92, 650, 92), fill=GREY, width=3)
    d.text((40, 76), "복도 →", font=f(18), fill=GREY)
    d.text((860, 76), "← 창", font=f(18), fill=GREY, anchor="ra")
    for n in range(1, 25):
        col, row = (n - 1) // 6, (n - 1) % 6
        x, y = 40 + col * 210, 110 + row * 86
        d.rectangle((x, y, x + 190, y + 72), outline=(60, 64, 76), width=2)   # 어느 자리에도 표시를 하지 않는다
        d.text((x + 12, y + 8), str(n), font=f(22, True), fill=NAVY)
        d.text((x + 104, y + 40), names[n - 1], font=f(26), fill=INK, anchor="mm")
    return save(im, "seatchart")


def blackboard():
    """칠판: 시험 날의 판서가 덜 지워져 있다. 「2교시 수학 10:30~12:10」"""
    im, d = new(2048, 560, (28, 66, 50))
    sm = Image.new("L", (2048, 560), 0)
    sd = ImageDraw.Draw(sm)
    for _ in range(60):
        x, y = rnd.randint(0, 2048), rnd.randint(0, 560)
        sd.ellipse((x - 260, y - 60, x + 260, y + 60), fill=rnd.randint(8, 26))
    im.paste(Image.new("RGB", im.size, (120, 150, 136)), mask=sm.filter(ImageFilter.GaussianBlur(40)))
    d = ImageDraw.Draw(im)
    chalk = (232, 236, 228)
    d.text((120, 60), "2교시  수학", font=hand(110), fill=chalk)
    d.text((120, 210), "10:30 ~ 12:10", font=hand(120), fill=chalk)
    d.text((1180, 80), "결시자   없음", font=hand(70), fill=(196, 204, 192))
    d.text((1180, 190), "감독  모현주", font=hand(70), fill=(196, 204, 192))
    d.text((1180, 330), "휴대전화·전자기기 제출", font=hand(60), fill=(170, 182, 170))
    return save(im, "blackboard", 0.8)


def sheet():
    """수학 문제지의 한 면: 14번 (재현 장면의 책상 위)."""
    im, d = new(600, 840, (250, 250, 246))
    d.text((300, 30), "수학 영역", font=f(26, True), fill=INK, anchor="mm")
    d.line((30, 56, 570, 56), fill=INK, width=3)
    d.line((300, 70, 300, 810), fill=(150, 150, 150), width=2)
    d.text((40, 84), "13.", font=f(20, True), fill=INK)
    lines(d, 80, 280, 90, 9, 24, (150, 152, 158), 0.4, 5)
    d.text((320, 84), "14.", font=f(20, True), fill=INK)
    d.text((360, 86), "다음 조건을 모두 만족시키는", font=f(15), fill=INK)
    d.text((360, 110), "실수 x의 값의 합은?", font=f(15), fill=INK)
    d.rectangle((330, 146, 566, 266), outline=INK, width=2)
    d.text((342, 158), "(가) x² − 6x + 8 = 0의 해이다.", font=f(14), fill=INK)
    d.text((342, 194), "(나) x < 3", font=f(14), fill=INK)
    d.text((342, 230), "(다) x는 정수이다.", font=f(14), fill=INK)
    d.text((336, 290), "① 1   ② 2   ③ 4   ④ 6   ⑤ 8", font=f(15), fill=INK)
    d.text((320, 420), "15.", font=f(20, True), fill=INK)
    lines(d, 360, 560, 426, 8, 24, (150, 152, 158), 0.4, 5)
    lines(d, 80, 280, 420, 8, 24, (150, 152, 158), 0.4, 5)
    return save(im, "sheet")


def omr():
    im, d = new(440, 400, (252, 246, 228))
    d.rectangle((0, 0, 440, 44), fill=(214, 120, 96))
    d.text((220, 22), "수학 영역 답안지", font=f(22, True), fill=(255, 255, 255), anchor="mm")
    for r in range(20):
        col, row = r // 10, r % 10
        x, y = 30 + col * 200, 62 + row * 32
        d.text((x, y), "%2d" % (r + 1), font=f(16), fill=(160, 80, 60))
        for k in range(5):
            d.ellipse((x + 40 + k * 28, y + 2, x + 60 + k * 28, y + 20), outline=(214, 120, 96), width=2)
    return save(im, "omr")


# ── 태윤의 방 ──
def score():
    """수험표 뒷면에 옮겨 적은 가채점. 14번만 ④."""
    key = [2, 5, 1, 3, 4, 1, 5, 2, 3, 5, 3, 1, 4, 2, 5, 3, 1, 2, 4, 3]
    mine = list(key)
    mine[13] = 4
    im, d = new(600, 420, (250, 249, 244))
    d.text((24, 16), "수학 가채점", font=hand(32), fill=INK)
    for i in range(20):
        col, row = i // 10, i % 10
        x, y = 40 + col * 280, 74 + row * 33
        d.text((x, y), "%2d" % (i + 1), font=f(22), fill=GREY)
        d.text((x + 60, y - 4), "①②③④⑤"[mine[i] - 1], font=f(28), fill=INK)
        if i == 13:
            d.ellipse((x + 50, y - 10, x + 104, y + 34), outline=RED, width=4)
            d.text((x + 120, y - 2), "② ?", font=hand(26), fill=RED)
        else:
            d.text((x + 120, y), "○", font=f(22), fill=(70, 120, 90))
    return save(im, "score")


def checkup():
    im, d = new(600, 800)
    d.text((300, 56), "병역판정검사 결과 통보서", font=f(34, True), fill=INK, anchor="mm")
    d.line((40, 96, 560, 96), fill=INK, width=4)
    rows = (("성명", "문태윤"), ("신장 / 체중", "174 cm / 66 kg"), ("시력", "좌 1.5   우 1.5"), ("교정", "없음"), ("청력", "정상"))
    for i, (k, v) in enumerate(rows):
        y = 130 + i * 78
        d.rectangle((40, y, 560, y + 66), outline=(140, 142, 150), width=2)   # 어느 칸에도 표시를 하지 않는다
        d.text((60, y + 16), k, font=f(26), fill=GREY)
        d.text((260, y + 12), v, font=f(30, True), fill=INK)
    lines(d, 40, 560, 560, 5, 30, (170, 172, 180), 0.3, 7)
    d.ellipse((430, 660, 550, 780), outline=RED, width=5)
    return save(im, "checkup")


def lenslabel():
    im, d = new(256, 256, (252, 252, 250))
    d.ellipse((6, 6, 250, 250), outline=(60, 90, 150), width=6)
    d.text((128, 84), "LUMION LAB", font=f(28, True), fill=(40, 70, 130), anchor="mm")
    d.text((128, 132), "NIR-07", font=f(40, True), fill=INK, anchor="mm")
    d.text((128, 180), "시제품", font=f(26), fill=GREY, anchor="mm")
    return save(im, "lenslabel")


def envelope():
    im, d = new(600, 300, (232, 222, 200))
    d.text((40, 40), "온결 입시컨설팅", font=f(44, True), fill=(80, 60, 40))
    d.line((40, 104, 420, 104), fill=(80, 60, 40), width=3)
    d.text((40, 124), "은행사거리", font=f(24), fill=(120, 100, 80))
    return save(im, "envelope")


# ── 루미온 랩 ──
def labboard():
    """화이트보드: 눈, 렌즈, 물결 두 가닥."""
    im, d = new(1200, 800, (250, 250, 248))
    blue, red = (30, 60, 150), (200, 50, 40)
    d.text((40, 30), "근적외선 → 보이는 빛", font=hand(54), fill=blue)
    # 긴 물결 (보이지 않는다)
    pts = [(80 + i * 4, 300 + math.sin(i / 16) * 46) for i in range(100)]
    d.line(pts, fill=red, width=6)
    d.text((80, 380), "보이지 않는 긴 파장", font=hand(40), fill=red)
    # 렌즈
    d.arc((500, 180, 640, 440), 300, 60, fill=INK, width=8)
    d.arc((440, 180, 580, 440), 120, 240, fill=INK, width=8)
    d.text((540, 460), "렌즈", font=hand(40), fill=INK, anchor="mm")
    # 짧은 물결 (보인다)
    pts = [(640 + i * 3, 300 + math.sin(i / 5) * 30) for i in range(100)]
    d.line(pts, fill=blue, width=6)
    d.text((660, 380), "보이는 짧은 파장", font=hand(40), fill=blue)
    # 눈
    d.ellipse((980, 230, 1140, 370), outline=INK, width=8)
    d.ellipse((1030, 270, 1090, 330), fill=INK)
    d.text((80, 560), "전원 없음.  금속 없음.", font=hand(50), fill=INK)
    d.line((80, 630, 620, 624), fill=red, width=5)
    return save(im, "labboard")


def schedule():
    """새솔고 게시판의 시설 점검 일정. 사건과 상관없는 벽의 종이다(표시도, 실마리가 되는 줄도 없다)."""
    im, d = new(600, 800)
    d.rectangle((0, 0, 600, 90), fill=(52, 56, 62))
    d.text((300, 46), "시설 점검 일정 (용역)", font=f(36, True), fill=(255, 255, 255), anchor="mm")
    d.text((36, 108), "새솔고등학교 행정실  ·  11월 둘째 주", font=f(18), fill=GREY)
    rows = [("월", "10:00", "급수 설비 점검", "지하"), ("화", "14:00", "소방 펌프 점검", "지하"), ("수", "13:00", "시험장 책상 배치", "본관"),
            ("목", "—", "대학수학능력시험 (점검 없음)", ""), ("금", "16:00", "방송 설비 회수", "전 층"), ("토", "10:00", "엘리베이터 정기 점검", "본관")]
    d.line((30, 150, 570, 150), fill=INK, width=3)
    for i, (day, t, what, where) in enumerate(rows):
        y = 164 + i * 84
        d.text((44, y), day, font=f(32, True), fill=INK)
        d.text((100, y + 2), t, font=f(30, True), fill=INK)
        d.text((220, y + 4), what, font=f(26), fill=INK)
        d.text((500, y + 4), where, font=f(26, True), fill=GREY)
        d.line((30, y + 66, 570, y + 66), fill=(190, 190, 186), width=1)
    d.text((36, 690), "※ 점검 인원은 용역 업체가 정합니다.", font=f(20), fill=GREY)
    d.text((36, 722), "※ 열쇠는 점검 뒤 행정실에 반납합니다.", font=f(20), fill=GREY)
    d.ellipse((440, 690, 540, 790), outline=(196, 60, 50), width=5)
    d.text((490, 740), "행정실", font=f(22, True), fill=(196, 60, 50), anchor="mm")
    return save(im, "schedule")


def labnote():
    """루미온 랩 코르크판의 장비 예약표. 사건과 상관없는 벽의 종이다."""
    im, d = new(600, 800)
    d.rectangle((0, 0, 600, 90), fill=(22, 30, 52))
    d.text((300, 46), "장비 사용 예약", font=f(36, True), fill=(255, 255, 255), anchor="mm")
    d.text((36, 108), "루미온 랩  ·  11월 셋째 주", font=f(18), fill=GREY)
    rows = [("월", "오전", "광학 테이블", "하지온"), ("화", "종일", "분광기", "공용"), ("수", "오후", "광학 테이블", "하지온"),
            ("목", "오전", "코팅 장비 점검", "업체"), ("금", "오후", "분광기", "공용")]
    d.line((30, 150, 570, 150), fill=INK, width=3)
    for i, (day, t, what, who) in enumerate(rows):
        y = 164 + i * 84
        d.text((44, y), day, font=f(32, True), fill=INK)
        d.text((100, y + 2), t, font=f(30, True), fill=INK)
        d.text((220, y + 4), what, font=f(26), fill=INK)
        d.text((460, y + 4), who, font=f(26, True), fill=GREY)
        d.line((30, y + 66, 570, y + 66), fill=(190, 190, 186), width=1)
    d.text((36, 620), "※ 쓰고 난 장비는 덮개를 씌워 둡니다.", font=f(20), fill=GREY)
    d.text((36, 652), "※ 시제품은 보관함에 넣고 대장에 적습니다.", font=f(20), fill=GREY)
    return save(im, "labnote")


def loss():
    im, d = new(600, 600)
    d.text((300, 50), "분실 신고 접수증", font=f(40, True), fill=INK, anchor="mm")
    d.line((40, 92, 560, 92), fill=INK, width=4)
    rows = (("접수처", "창업보육관 관리실"), ("신고인", "루미온 랩"), ("분실물", "콘택트렌즈 시제품\nNIR-07 1벌"), ("분실 추정일", "8월 21일"))
    y = 120
    for k, v in rows:
        hh = 110 if "\n" in v else 74
        d.rectangle((40, y, 560, y + hh), outline=(140, 142, 150), width=2)
        d.text((56, y + 20), k, font=f(22), fill=GREY)
        wrap(d, (220, y + 16), v, f(28, True), INK, 330, 6)
        y += hh + 10
    d.ellipse((440, 470, 550, 580), outline=RED, width=5)
    return save(im, "loss")


def tray():
    """시제품 보관함: 칸마다 딱지. NIR-07 칸은 비어 있다."""
    im, d = new(800, 440, (226, 230, 234))
    for i, lab in enumerate(("NIR-05", "NIR-06", "NIR-07", "NIR-08")):
        x = 20 + i * 195
        d.rectangle((x, 20, x + 175, 420), fill=(244, 246, 248), outline=(120, 126, 136), width=4)
        d.rectangle((x + 20, 330, x + 155, 400), fill=(255, 255, 255), outline=(60, 90, 150), width=3)
        d.text((x + 87, 365), lab, font=f(30, True), fill=INK, anchor="mm")
        if lab != "NIR-07":
            for cx in (x + 55, x + 120):
                d.ellipse((cx - 34, 130, cx + 34, 198), fill=(214, 232, 240), outline=(120, 150, 170), width=4)
        else:
            for cx in (x + 55, x + 120):
                d.ellipse((cx - 34, 130, cx + 34, 198), outline=(170, 176, 186), width=3)
    return save(im, "tray")


def lumion():
    im, d = new(900, 260, (22, 30, 52))
    d.ellipse((40, 60, 180, 200), outline=(230, 80, 60), width=10)
    d.ellipse((84, 104, 136, 156), fill=(230, 80, 60))
    d.text((220, 62), "LUMION LAB", font=f(84, True), fill=(240, 242, 248))
    d.text((224, 170), "보이지 않는 빛을 보는 렌즈", font=f(32), fill=(170, 180, 204))
    return save(im, "lumion")


def onsae():
    im, d = new(900, 260, (248, 246, 240))
    d.text((450, 100), "일간 온새", font=serif(120), fill=INK, anchor="mm")
    d.line((120, 186, 780, 186), fill=RED, width=6)
    d.text((450, 218), "사  회  부", font=f(30), fill=GREY, anchor="mm")
    return save(im, "onsae")


if __name__ == "__main__":
    made = [laptop(), tv(), plan(), news(), seven(), calendar(), printout(), cctv_grid(), cctv_room(), cctv_list(), memo(), notice(), keynote(), seatchart(), blackboard(), sheet(), omr(),
            score(), checkup(), lenslabel(), envelope(), labboard(), schedule(), labnote(), loss(), tray(), lumion(), onsae(),
            plate("sign12", "12시험실", 600, 210, (250, 250, 246), INK, 96, border=NAVY),
            plate("examsign", "시험 중", 600, 300, (252, 252, 250), RED, 130, sub="관계자 외 출입 금지"),
            plate("lockertag", "시험 중 개방 금지", 400, 110, (248, 226, 110), INK, 38),
            plate("door_admin", "행정실", 600, 210, (30, 48, 86), (250, 250, 246), 100),
            plate("door_stairs", "계단 ↑ 3층", 600, 210, (250, 250, 246), NAVY, 84),
            plate("door_lab", "204  루미온 랩", 700, 210, (250, 250, 246), INK, 80)]
    print("TEX", len(made), made)
