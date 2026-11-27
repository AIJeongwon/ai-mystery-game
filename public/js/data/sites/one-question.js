// 「부정행위」 — 방법만 파헤치는 추리 어드벤처 (docs/intent/one-question-method-adventure.md, docs/roadmap/scenario-one-question.md)
// 큰 물음 둘: "자수 글은 사실인가", "일곱 겹을 뚫은 방법은 무엇인가". 퍼즐 다섯(A 한 문제, D 깜빡임 읽기, E 렌즈 너머, F 그 자리에 앉아 보기, G 가려진 한 줄).
// 다섯 공간(편집국, 태윤의 방, 새솔고 행정실, 3층 복도와 12시험실, 「루미온 랩」)이 한 사건의 상태를 함께 쓴다.
// 자리는 glb 안의 이름에서 읽는다(tools/3d/onequestion_layout.py). 여기에는 내용과 규칙만 적는다.
// 인물·학교·연구실·기관·언론사·누리집·시험 문항은 모두 허구다. 시각은 분 단위, 0 = 금요일 0시. 시험은 목요일, 게임은 그다음 월요일 아침에 시작한다.

const THU = -1440, SUN = 2880, MON = 4320;
const at = (day, h, m = 0) => day + h * 60 + m;

// ── 그날의 수학 (2교시 10:30~12:10, 선택형 20문항) ──
// n번의 답은 10시 36분에서 4분씩 n번 지난 시각에 깜빡였다: 1번 10:40 … 14번 11:32 … 20번 11:56.
export const MATH_KEY = { 1: 2, 2: 5, 3: 1, 4: 3, 5: 4, 6: 1, 7: 5, 8: 2, 9: 3, 10: 5, 11: 3, 12: 1, 13: 4, 14: 2, 15: 5, 16: 3, 17: 1, 18: 2, 19: 4, 20: 3 };
const SENT = { ...MATH_KEY, 14: 4 }; // 기계가 보낸 답: 14번만 다르다
const SIGNAL_START = at(THU, 10, 36), SIGNAL_EVERY = 4;
export const signalAt = (q) => SIGNAL_START + SIGNAL_EVERY * q;
const Q14 = [
  { id: "stem", text: "14. 다음 조건을 모두 만족시키는 실수 x의 값의 합은? [4점]" },
  { id: "ga", text: "(가) x는 방정식 x² − 6x + 8 = 0의 해이다." },
  { id: "na", text: "(나) x < 3" },
  { id: "da", text: "(다) x는 정수이다." },
  { id: "opts", text: "① 1    ② 2    ③ 4    ④ 6    ⑤ 8" },
];

// ── 노트북: 「오름」, 국가시험원, 내 기사, 「루미온 랩」 ──
const WEB = {
  home: "find",
  terms: ["하나틀림", "전원 적발"], termsFrom: "아침 회의에서 나온 말",
  sites: {
    find: { name: "모아찾기", skin: "find" },
    onsae: { name: "일간 온새", skin: "news" },
    nea: { name: "국가시험원", skin: "gov" },
    oreum: { name: "오름", skin: "forum" },
    lumion: { name: "루미온 랩", skin: "biz" },
  },
  pages: {
    oreum_confess: {
      site: "oreum", address: "오름 › 수능 › 자유", title: "하나 빼고 다 받았습니다", date: "11월 15일 23:40",
      keys: ["하나틀림", "자수", "하나 빼고", "오름", "받았습니다"], snippet: "수학 스무 문제의 답을 시험 중에 받았습니다. 그 가운데 하나는 틀린 답이었습니다.",
      miss: "이 글은 이미 증거판에 붙어 있다. 아래의 댓글과 쪽지 보내기를 본다.",
      blocks: [
        { id: "h", t: "h", text: "하나 빼고 다 받았습니다" },
        { id: "m", t: "meta", text: "하나틀림 · 11월 15일 23:40 · 조회 88,214 · 추천 2,031 · 신고 417" },
        { id: "p1", t: "p", text: "하나 빼고 다 받았습니다. 수학 스무 문제의 답을 시험 중에 받았습니다. 그 가운데 하나가 틀린 답이었고, 그래서 저는 수학에서 한 문제를 틀렸습니다. 14번입니다." },
        { id: "p2", t: "p", text: "잡힌 일곱 명 가운데 한 명은 아무것도 하지 않았습니다. 부정행위를 한 것은 접니다. 저 말고도 더 있습니다. 방법은 적지 않겠습니다. 적으면 내년에 누군가 또 써먹습니다." },
        { id: "p3", t: "p", text: "기사에는 전부 잡았다고 나왔습니다. 아닙니다." },
        { id: "c1", t: "comment", who: "재수는한번만", text: "주작. 올해 금속 탐지에 전파 감시에 CCTV까지 달았는데 뭘로 받음. 일곱 겹이라며.", miss: "비웃는 댓글이다. 증거판에 붙일 것은 같은 오답을 말하는 댓글이다." },
        { id: "c2", t: "comment", who: "노원고3", text: "…나 아는 애도 수학 14번 하나 틀렸는데 ④ 찍었다더라. 걔 9월 모의평가 때 3등급이었음.", clip: { card: "W1", part: true } },
        { id: "c3", t: "comment", who: "중계동주민", text: "은행사거리 쪽에 14번 하나만 ④로 틀린 애가 왜 이렇게 많냐. 우리 학원에만 둘.", clip: { card: "W1", part: true } },
        { id: "c4", t: "comment", who: "수학은암기", text: "14번 ④는 조건 한 줄 안 읽으면 나오는 답임. 전국에 널렸음. 그걸로 뭘 증명함?", miss: "맞는 말이다. ④는 흔한 오답이다. 그래서 숫자로 된 자료가 필요하다." },
        { id: "l1", t: "link", text: "하나틀림에게 쪽지 보내기", to: "oreum_dm" },
        { id: "l2", t: "link", text: "관련 기사: 일간 온새 「부정행위 7건, 사전에 전원 적발」", to: "onsae_article" },
      ],
    },
    oreum_dm: {
      site: "oreum", address: "오름 › 쪽지함", title: "쪽지함: 하나틀림", date: "11월 16일 08:12", unlisted: true,
      miss: "내가 보낸 쪽지다. 증거판에 붙일 것은 답장이다.",
      blocks: [
        { id: "h", t: "h", text: "쪽지함" },
        { id: "m", t: "meta", text: "보낸 쪽지 · 11월 16일 07:55 → 하나틀림" },
        { id: "p1", t: "p", text: "일간 온새 사회부 기자입니다. '전원 적발' 기사를 쓴 사람입니다. 글이 사실이라면 제 기사가 틀린 것입니다. 만나서 이야기를 듣고 싶습니다." },
        { id: "m2", t: "meta", text: "받은 쪽지 · 11월 16일 08:12 ← 하나틀림" },
        { id: "p2", t: "p", text: "기사 쓴 분이면 오세요. 중계동 한빛빌라 302호. 낮에는 집에 있습니다. 방법은 안 물으셨으면 좋겠습니다. 문태윤.", clip: { card: "W2", effect: { flags: ["know_taeyun"] } } },
      ],
    },
    onsae_article: {
      site: "onsae", address: "일간 온새 › 사회", title: "부정행위 7건, 사전에 전원 적발… '일곱 겹' 통했다", date: "11월 12일 19:10",
      keys: ["전원 적발", "일간 온새", "부정행위", "일곱 겹"], snippet: "국가시험원은 올해 처음 도입한 일곱 겹의 방지 대책으로 부정행위 시도 7건을 모두 적발했다고 밝혔다.",
      miss: "내가 쓴 기사다. 이미 증거판에 붙어 있다.",
      blocks: [
        { id: "h", t: "h", text: "부정행위 7건, 사전에 전원 적발… '일곱 겹' 통했다" },
        { id: "m", t: "meta", text: "사회부 · 입력 11월 12일 19:10" },
        { id: "p1", t: "p", text: "국가시험원은 12일 치른 대학수학능력시험에서 부정행위 시도 7건을 모두 적발했다고 밝혔다. 올해 처음 도입한 '일곱 겹의 방지 대책'이 통했다는 설명이다." },
        { id: "p2", t: "p", text: "금하윤 대변인은 \"전자기기를 지닌 수험생은 부정행위에 이르기 전에 전원 적발됐다\"고 말했다." },
        { id: "l", t: "link", text: "국가시험원 보도자료 원문", to: "nea_press" },
      ],
    },
    nea_press: {
      site: "nea", address: "국가시험원 › 알림 › 보도자료", title: "대학수학능력시험 시행 결과: 부정행위 7건 전원 적발", date: "11월 12일 18:00",
      keys: ["보도자료", "국가시험원", "일곱 겹", "방지 대책", "시행 결과"], snippet: "일곱 겹의 방지 대책으로 부정행위 시도 7건을 모두 적발하였습니다.",
      miss: "이미 증거판에 붙어 있는 보도자료다.",
      blocks: [
        { id: "h", t: "h", text: "대학수학능력시험 시행 결과: 부정행위 7건 전원 적발" },
        { id: "m", t: "meta", text: "보도자료 · 11월 12일 18:00 배포" },
        { id: "p1", t: "p", text: "① 시험 전후 시험실 전수 조사와 봉인 ② 입실 시 금속 탐지 ③ 시험 시간 중 전파 감시 ④ 안경·소지품 검사 ⑤ 지급 필기구와 문답지 수량 관리 ⑥ 시험실 CCTV 감시(서울 북부 지구 시범) ⑦ 출입 기록과 봉인 시각 관리." },
        { id: "p2", t: "p", text: "입실 검색에서 6명, 1교시 중 소지품 재확인에서 1명을 적발하였습니다. 시험 시간 중 전파 이상은 0건입니다." },
        { id: "l", t: "link", text: "자료실: 수학 영역 정답", to: "nea_key" },
        { id: "l2", t: "link", text: "알림: 커뮤니티 게시글에 대한 입장", to: "nea_deny" },
      ],
    },
    nea_deny: {
      site: "nea", address: "국가시험원 › 알림 › 해명", title: "커뮤니티 게시글에 대한 입장", date: "11월 16일 07:30",
      keys: ["해명", "허위", "수사 의뢰", "입장"], snippet: "근거 없는 글입니다. 수사 의뢰를 검토하고 있습니다.",
      miss: "시험원의 입장이다. 맞는지 틀린지는 내가 확인해야 한다.",
      blocks: [
        { id: "h", t: "h", text: "커뮤니티 게시글에 대한 입장" },
        { id: "m", t: "meta", text: "해명 · 11월 16일 07:30 · 대변인 금하윤" },
        { id: "p1", t: "p", text: "일부 커뮤니티에 올라온 '시험 중에 답을 받았다'는 글은 근거가 없습니다. 올해 시험실에는 수험생이 아무것도 들여올 수 없었고, 시험 전후 전수 조사에서도 숨겨 둔 장치는 나오지 않았습니다." },
        { id: "p2", t: "p", text: "허위 글로 수험생을 불안하게 하는 행위에 대해 수사 의뢰를 검토하고 있습니다." },
      ],
    },
    nea_key: {
      site: "nea", address: "국가시험원 › 자료실 › 정답", title: "수학 영역 정답", date: "11월 12일 20:00",
      keys: ["정답", "수학", "정답표", "14번"], snippet: "수학 영역 선택형 20문항의 정답을 공개합니다.",
      miss: "정답표다. 무엇과 맞춰 볼지는 아직 모른다.",
      blocks: [
        { id: "h", t: "h", text: "수학 영역 정답" },
        { id: "m", t: "meta", text: "자료실 · 11월 12일 20:00 · 2교시 10:30~12:10" },
        { id: "k", t: "keyrow", text: "선택형 1~20번", key: MATH_KEY, miss: "정답표다. 맞춰 볼 것이 생기면 그 화면에 함께 뜬다." },
      ],
    },
    lumion_home: {
      site: "lumion", address: "루미온 랩 › 연구", title: "루미온 랩: 보이지 않는 빛을 보는 렌즈", date: "9월 2일", hidden: true,
      keys: ["루미온", "LUMION", "NIR-07", "NIR07"], snippet: "근적외선을 눈에 보이는 빛으로 바꿔 주는 콘택트렌즈 시제품 NIR 시리즈.",
      miss: "연구실 소개다. 증거판에 붙일 것은 그 렌즈가 하는 일이다.",
      blocks: [
        { id: "h", t: "h", text: "보이지 않는 빛을 보는 렌즈" },
        { id: "m", t: "meta", text: "한울과학기술대 창업보육관 204호 · 대학 창업 연구실 「루미온 랩」" },
        { id: "p1", t: "p", text: "시제품 NIR 시리즈는 근적외선을 눈에 보이는 빛으로 바꿔 주는 입자를 콘택트렌즈에 입힌 것입니다. 이 렌즈를 끼면 리모컨이나 방범 카메라의 적외선 불빛이 붉은 점으로 보입니다.", clip: { card: "W3", effect: { flags: ["know_lab"] } } },
        { id: "p2", t: "p", text: "야간 작업과 시력 보조를 위한 연구이며, 시제품은 판매하지 않습니다. 견학은 평일 낮에 받습니다." },
        { id: "f", t: "foot", text: "연구책임자 하지온 · 서울 노원구 공릉동" },
      ],
    },
  },
  parts: { W1: 2 },
};

// ── 퍼즐 A: 한 문제 — 채점 부서 취재원이 보낸 오답 통계 ──
const row = (id, area, code, miss, pick) => ({ id, area, code, score: 96, miss: `${miss}번`, pick: "①②③④⑤"[pick - 1], right: "①②③④⑤"[MATH_KEY[miss] - 1] });
const STATS = {
  title: "수학 1문항 오답자 통계", source: "국가시험원 채점 부서 취재원이 보낸 출력본 · 전국 표본 · 한 문제만 틀린 수험생", skin: "paper",
  prompt: "전국으로 보면 흔한 오답이다. 같은 오답이 한 지구에만 몰려 있는 줄을 찾아 모두 짚는다.",
  columns: [
    { id: "area", label: "시험지구", type: "text", pick: true }, { id: "code", label: "수험번호", type: "text" }, { id: "score", label: "원점수", type: "num" },
    { id: "miss", label: "틀린 문항", type: "text", pick: true }, { id: "pick", label: "고른 답", type: "text", pick: true }, { id: "right", label: "정답", type: "text" },
  ],
  rows: [
    row("r01", "서울 남부", "…2204", 20, 2), row("r02", "경기 동부", "…5518", 14, 4), row("r03", "서울 북부", "…3117", 14, 4), row("r04", "부산", "…0842", 19, 1),
    row("r05", "대구", "…7730", 14, 4), row("r06", "서울 북부", "…3409", 20, 5), row("r07", "인천", "…1296", 17, 3), row("r08", "서울 북부", "…3355", 14, 4),
    row("r09", "광주", "…6021", 14, 4), row("r10", "경기 남부", "…4477", 20, 1), row("r11", "서울 서부", "…2983", 14, 1), row("r12", "대전", "…9102", 18, 4),
    row("r13", "서울 북부", "…3521", 14, 4), row("r14", "부산", "…0519", 14, 4), row("r15", "경기 북부", "…8340", 19, 2), row("r16", "서울 남부", "…2671", 14, 4),
    row("r17", "서울 북부", "…3698", 19, 3), row("r18", "강원", "…7005", 20, 4), row("r19", "서울 북부", "…3873", 14, 4), row("r20", "대전", "…9454", 14, 4),
    row("r21", "경기 동부", "…5120", 16, 1), row("r22", "인천", "…1643", 14, 4), row("r23", "제주", "…0077", 20, 2), row("r24", "서울 서부", "…2310", 13, 2),
    row("r25", "경기 남부", "…4902", 14, 3), row("r26", "울산", "…6688", 20, 5),
  ],
  find: {
    gives: "A1", need: ["r03", "r08", "r13", "r19"],
    near: Object.fromEntries([
      ...["r02", "r05", "r09", "r14", "r16", "r20", "r22"].map((id) => [id, "14번을 ④로 틀린 것은 맞다. 하지만 이 지구에서는 한 사람뿐이다. ④는 조건 한 줄을 놓치면 나오는 흔한 오답이다."]),
      ...["r06", "r17"].map((id) => [id, "같은 지구지만 틀린 문항이 다르다."]),
      ...["r11", "r25"].map((id) => [id, "14번을 틀렸지만 고른 답이 다르다."]),
    ]),
    partial: "아직 다 짚지 않았다. 같은 지구에서 같은 문항을 같은 답으로 틀린 줄이 더 있다.",
    miss: "이 줄은 한곳에 몰려 있지 않다. 틀린 문항과 고른 답으로 거른 다음, 시험지구로 줄을 세워 본다.",
  },
};

// ── 퍼즐 D: 깜빡임 읽기 — 복도의 낡은 방범 카메라 ──
const BLINK = {
  title: "3층 복도 방범 카메라", source: "새솔고 행정실 녹화기 · 옛 방범 장비 · 목요일 녹화는 11:12~11:48만 남아 있다", subject: "수학 (2교시 10:30~12:10)",
  prompt: "앞문 유리창이 몇 번 번쩍이는지 센다. 센 횟수를 띠에 찍고, 띠를 정답표에 대어 본다.",
  from: at(THU, 11, 12), to: at(THU, 11, 48), every: SIGNAL_EVERY,
  bursts: [10, 11, 12, 13, 14, 15, 16, 17].map((q) => ({ at: signalAt(q), n: SENT[q] })), // 10번부터 17번까지 여덟 번
  key: MATH_KEY, first: 10,
  find: { gives: "D1", odd: 4 }, // 다섯째 깜빡임(14번 자리)만 정답과 다르다
};

// ── 퍼즐 G: 가려진 한 줄 — 14번 시각의 정지 화면과 표나래의 문제지 ──
const STILL = {
  title: "12시험실 녹화 정지 화면", source: "새솔고 12시험실 돔 카메라 · 목요일 11:31:40 · 야간 모드(흑백)", at: at(THU, 11, 31),
  prompt: "카메라가 내려다본 9번 자리. 문제지 위에 놓인 것을 찾는다.",
  // 정지 화면 속의 것들 (0~1, 왼쪽 위가 원점). 문제지의 줄은 위에서부터 Q14의 순서와 같다.
  paper: { x: 0.3, y: 0.16, w: 0.34, h: 0.62, rot: -4 },
  zones: [
    { id: "pen", label: "컴퓨터용 사인펜", x: 0.33, y: 0.47, w: 0.3, h: 0.045, rot: -4, line: 2 },
    { id: "eraser", label: "지우개", x: 0.7, y: 0.3, w: 0.06, h: 0.045, rot: 12 },
    { id: "omr", label: "답안지", x: 0.68, y: 0.44, w: 0.2, h: 0.34, rot: 3 },
    { id: "hand", label: "손", x: 0.72, y: 0.62, w: 0.12, h: 0.14, rot: 0 },
    { id: "ticket", label: "수험표", x: 0.1, y: 0.2, w: 0.12, h: 0.08, rot: -8 },
  ],
  spot: {
    need: "pen",
    near: { eraser: "지우개다. 문제지 밖에 있다.", omr: "답안지다. 카메라가 읽은 것은 문제지 쪽이다.", hand: "답안지 위의 손이다. 흐려서 무엇을 칠하는지는 보이지 않는다.", ticket: "책상 모서리의 수험표다." },
    miss: "책상의 빈 곳이다. 문제지 위를 본다.",
  },
  sheet: { card: "P1", lines: Q14 },
  cover: {
    line: "na",
    near: { stem: "정지 화면의 펜은 문제 번호보다 아래에 있다.", ga: "한 줄 위에 놓았다. 정지 화면에서 펜 위쪽에 보이는 줄을 세어 본다.", da: "한 줄 아래에 놓았다. 정지 화면에서 펜 위쪽에 보이는 줄을 세어 본다.", opts: "정지 화면의 펜은 선택지보다 위에 있다." },
  },
  find: { gives: "G1" },
};

// ── 장소와 이동 ──
// 지도의 자리는 손으로 그린 서울 약도(900 x 620, site/travel.js의 "north") 위의 좌표다.
const PLACES = [
  { id: "newsroom", site: "oq_newsroom", name: "일간 온새 편집국", sub: "중구 · 5층 사회부", at: [196, 468] },
  { id: "taeyun", site: "oq_taeyun", name: "한빛빌라 302호", sub: "노원구 중계동 · 문태윤의 집", at: [640, 250], when: { flags: ["know_taeyun"] } },
  { id: "saesol", site: "oq_admin", name: "새솔고", sub: "노원구 중계동 · 수능 시험장", at: [706, 176], when: { flags: ["know_room"] },
    notes: [{ text: "3층 12시험실 · 17번 자리", when: { flags: ["know_room"] } }] },
  { id: "lab", site: "oq_lab", name: "루미온 랩", sub: "노원구 공릉동 · 창업보육관 204호", at: [596, 382], when: { flags: ["know_lab"] } },
];
const ROUTES = { "newsroom|taeyun": 45, "newsroom|saesol": 50, "newsroom|lab": 40, "taeyun|saesol": 10, "taeyun|lab": 20, "saesol|lab": 20 };

// ── 인물 ──
const YEOM = {
  id: "yeom", name: "염 부장", role: "일간 온새 사회부 데스크", node: "npc_yeom", trust: 50, height: 1.7, model: "/assets/3d/chars/yeom.glb",
  persona: "쉰둘. 낮고 짧은 반말. 군말이 없다. 기자를 몰아세우지만 틀린 기사를 그대로 두는 것은 더 싫어한다.",
  situation: "월요일 아침, 일간 온새 편집국. 주말 사이 커뮤니티에 '시험 중에 답을 받았다'는 자수 글이 올라왔다. '전원 적발' 기사를 쓴 기자가 앞에 서 있다.",
  again: ["뭐.", "말해."],
  opening: ["봤지, 그 글.", "네 기사다. 네가 확인해 와."],
  deflect: ["그건 네가 알아 와야지.", "나한테 묻지 말고 나가서 물어.", "확인된 것만 들고 와."],
  facts: [
    { id: "y1", text: "'전원 적발'은 네 기사다. 글이 사실인지 거짓인지 네가 확인해 와야 한다. 기사는 그다음이다.", say: "네 기사다. 글이 사실인지 아닌지, 네가 확인해 와. 기사는 그다음이야.", rule: [{ always: true }] },
    { id: "y2", text: "채점 부서 취재원이 새벽에 팩스를 보냈다. 수학을 한 문제만 틀린 수험생들의 오답 통계다. 복합기에 그대로 있다.", say: "채점 부서에서 새벽에 팩스가 왔다. 수학을 한 문제만 틀린 애들 통계라더라. 복합기에 그대로 있으니까 봐.", effect: { flags: ["know_printout"] }, rule: [{ always: true }] },
    { id: "y3", text: "글쓴이를 만나고 싶으면 「오름」에서 쪽지를 보내면 된다. 수학 문제는 입시면 자문위원인 탁서진 강사에게 전화로 물으면 된다.", say: "글쓴이한테는 「오름」에서 쪽지를 보내 봐. 수학은 우리 입시면 자문위원 탁서진 선생한테 전화해. 번호는 네 연락처에 있을 거다.", rule: [{ ask: [["글쓴이", "하나틀림", "만나", "수학", "문제", "강사", "누구", "어디"]] }, { trust: 58 }] },
    { id: "y4", text: "시험원은 수험생이 아무것도 들여오지 못했다고 한다. 그 말이 사실이라도, 원래 그 방에 있던 것까지 살폈다는 말은 아니다.", say: "시험원은 애들이 아무것도 못 들여왔다고 하지. 그 말이 사실이어도, 원래 그 방에 있던 것까지 살폈다는 얘기는 아니야.", rule: [{ ask: [["일곱", "방지", "들여", "보도자료", "기관", "어떻게"]] }, { shown: ["N2"] }], hint: "「보도자료: 일곱 겹의 방지 대책」을 내밀어 보지 않았다." },
  ],
  barks: {},
};
const TAEYUN = {
  id: "taeyun", name: "문태윤", role: "재수생 · 닉네임 '하나틀림'", node: "npc_taeyun", trust: 42, height: 1.74, model: "/assets/3d/chars/taeyun.glb",
  persona: "스무 살. 말수가 적고 문장이 짧다. 존댓말. 잘못한 것은 숨기지 않지만 방법만은 끝까지 말하지 않는다. 친구 소은결 이야기가 나오면 목소리가 낮아진다.",
  situation: "월요일 낮, 중계동 빌라의 작은 방. 자수 글을 올린 다음 날이다. '전원 적발' 기사를 쓴 기자가 찾아왔다.",
  again: ["네.", "더 물으실 게 있으세요?"],
  opening: ["…기사 쓰신 분이죠. 들어오세요.", "방법은 안 물으셨으면 좋겠어요."],
  deflect: ["그건 말 못 해요.", "모르겠어요.", "거기까지만요."],
  facts: [
    { id: "t1", text: "글은 내가 썼다. 수학 스무 문제의 답을 시험 중에 받았고, 14번은 틀린 답을 받았다.", say: "네, 제가 썼어요. 수학 스무 문제 답을 시험 중에 받았어요. 14번은 틀린 답이 왔고요.", gives: "T1", rule: [{ always: true }] },
    { id: "t2", text: "시험장은 새솔고 12시험실, 17번 자리였다.", say: "새솔고 12시험실이었어요. 17번 자리요.", effect: { flags: ["know_room"] }, rule: [{ always: true }] },
    { id: "t3", text: "방법은 말하지 않는다. 말하면 내년에 누군가 또 써먹는다.", say: "방법은 말 안 해요. 말하면 내년에 누가 또 써먹어요.", rule: [{ ask: [["방법", "어떻게", "수법", "뭘로", "무엇으로", "받았"]] }] },
    { id: "t4", text: "잡힌 일곱 가운데 소은결은 아무것도 하지 않았다. 꺼 둔 전자시계 하나 때문에 걸렸다. 부정행위를 한 것은 나다.", say: "잡힌 일곱 중에 은결이는 아무것도 안 했어요. 꺼 둔 전자시계 하나 때문에 걸렸어요. 한 건 저예요.", rule: [{ ask: [["왜", "자수", "은결", "친구", "까닭", "일곱"]] }, { trust: 55 }] },
    { id: "t5", text: "시험실에는 아무것도 들고 들어가지 않았다. 검사에서 걸릴 것이 없었다.", say: "시험실에는 아무것도 안 들고 들어갔어요. 검사에서 걸릴 게 없었어요.", rule: [{ ask: [["들고", "들여", "기기", "검사", "탐지", "숨겨"]] }, { shown: ["N2"] }] },
    { id: "t6", text: "(기자가 렌즈 너머로 본 불빛을 내밀자) 거기까지 보았다면 더 말할 것이 없다. 렌즈는 시험이 끝나고 화장실에 버렸다.", say: "…거기까지 보셨으면 제가 더 말할 게 없네요. 렌즈는 시험 끝나고 화장실에 버렸어요.", rule: [{ shown: ["E2"] }, { shown: ["E1"] }] },
  ],
  barks: {},
};
const PYEON = {
  id: "pyeon", name: "편도식", role: "새솔고 행정실 주무관", node: "npc_pyeon", trust: 38, height: 1.7, model: "/assets/3d/chars/pyeon.glb",
  persona: "마흔다섯. 조심스러운 공무원 말투의 존댓말. 책임질 일을 꺼린다. 숨긴 것을 들키면 오히려 순순해진다.",
  situation: "월요일 오후, 새솔고 1층 행정실. 지난 목요일 수능 날 시험실 CCTV 시범 관제를 맡았다. 기자가 찾아왔다.",
  again: ["네, 또 무슨 일이신지.", "말씀하세요."],
  opening: ["기자시라고요? 시험 관련 문의는 교육청으로…", "…모니터에 떠 있는 것까지 가리라는 말은 못 들었습니다만."],
  deflect: ["그건 제가 말씀드릴 수 있는 게 아닙니다.", "시험실 녹화는 수사 기관 요청이 있어야 합니다.", "저는 잘 모르는 일입니다."],
  facts: [
    { id: "p1", text: "시험실 녹화는 수사 기관의 요청 없이는 내줄 수 없다. 3층은 오늘 비어 있으니 올라가 보는 것은 막지 않는다. 감독관으로 왔던 모현주 교사가 12시험실에서 감독 보고서를 고치고 있다.", say: "시험실 녹화 영상은 수사 기관 요청 없이는 못 내 드립니다. 3층은 오늘 비어 있으니 올라가 보시는 건 괜찮습니다. 12시험실에는 그날 감독관이셨던 모현주 선생님이 보고서를 고치러 와 계십니다.", rule: [{ always: true }] },
    { id: "p2", text: "시험 날 1교시부터 몇몇 시험실 화면이 흑백으로 바뀐 것을 보았다. 녹화는 되고 있어 고장이겠거니 했고, 보고하지 않았다.", say: "…보긴 봤습니다. 1교시부터 몇 군데 화면이 흑백으로 나왔어요. 녹화는 되고 있어서 고장이겠거니 했고, 보고는 안 했습니다.", gives: "M3", effect: { flags: ["pyeon_helps"] }, rule: [{ shown: ["M2"] }], hint: "모니터 옆의 메모를 내밀어 보지 않았다.", hintWhen: { evidence: ["M2"] } },
    { id: "p3", text: "흑백은 야간 모드다. 어두우면 카메라가 보조등을 켜고 흑백으로 찍는다. 보조등은 적외선이라 사람 눈에는 보이지 않는다. 대낮의 시험실에서 켜질 까닭이 없다.", say: "흑백은 야간 모드예요. 어두우면 카메라가 보조등을 켜고 흑백으로 찍습니다. 보조등은 적외선이라 사람 눈엔 안 보여요. 대낮 교실에서 켜질 이유가 없는데요.", gives: "M4", rule: [{ flags: ["pyeon_helps"], ask: [["흑백", "야간", "왜", "보조등", "모드", "까닭"]] }, { flags: ["pyeon_helps"], shown: ["M1"] }], hint: "화면이 왜 흑백이었는지 묻지 않았다.", hintWhen: { flags: ["pyeon_helps"] } },
    { id: "p4", text: "설정 기록을 보니 시험 날 08시 38분에 12시험실 카메라가 '원격 변경'으로 야간 모드가 됐다. 내 계정이 아니라 계약이 끝난 유지보수 업체 계정이다.", say: "설정 기록을 보죠. …시험 날 08시 38분, 12시험실, '원격 변경'. 제 계정이 아닙니다. 계약이 끝난 유지보수 업체 계정이에요.", gives: "M5", rule: [{ flags: ["pyeon_helps"], ask: [["설정", "기록", "누가", "바꿨", "바꾼", "원격"]] }, { flags: ["pyeon_helps"], shown: ["M4"] }], hint: "누가 야간 모드로 바꿨는지 묻지 않았다.", hintWhen: { evidence: ["M4"] } },
    { id: "p5", text: "3층 복도에 시범 사업과 상관없는 옛 방범 카메라가 있다. 그 영상은 학교 것이라 틀어 줄 수 있다. 녹화기에서 보면 된다. 목요일 것은 11시 12분부터 48분까지만 남아 있다.", say: "3층 복도에 옛날 방범 카메라가 하나 있습니다. 시범 사업 장비와는 따로 돌아가는 학교 겁니다. 그 영상은 틀어 드릴 수 있어요. 저기 녹화기에서 보세요. 목요일 건 11시 12분부터 48분까지만 남았습니다.", effect: { flags: ["footage_ok"] }, rule: [{ flags: ["pyeon_helps"], ask: [["복도", "영상", "다른 카메라", "방범", "녹화", "볼 수"]] }, { flags: ["pyeon_helps"], shown: ["C1"] }], hint: "복도의 낡은 방범 카메라 영상을 볼 수 있는지 묻지 않았다.", hintWhen: { flags: ["pyeon_helps"], evidence: ["C1"] } },
    { id: "p6", text: "원칙대로라면 안 되지만, 14번 시각의 12시험실 화면을 한 장면만 멈춰 보여 주겠다. 모니터에 띄워 두었다.", say: "원칙대로라면 안 됩니다. …딱 한 장면만입니다. 11시 31분, 12시험실. 모니터에 띄워 놨어요.", effect: { flags: ["still_ok"] }, rule: [{ flags: ["pyeon_helps"], shown: ["D1"] }], hint: "「깜빡임은 정답과 같다」를 내밀어 보지 않았다.", hintWhen: { flags: ["pyeon_helps"], evidence: ["D1"] } },
    { id: "p7", text: "12시험실 카메라를 지금 야간 모드로 켜 두겠다. 올라가서 직접 보면 된다.", say: "지금요? …켜 드리죠. 12시험실 카메라, 야간 모드. 올라가서 보세요. 저는 맨눈으로는 아무것도 못 봤습니다만.", effect: { flags: ["night_on"] }, rule: [{ flags: ["pyeon_helps"], shown: ["E1"] }, { flags: ["pyeon_helps", "got_lens"], ask: [["야간", "켜", "보조등", "모드"]] }], hint: "렌즈를 들고 와서 야간 모드를 켜 달라고 하지 않았다.", hintWhen: { flags: ["pyeon_helps"], evidence: ["E1"] } },
  ],
  barks: {},
};
const MO = {
  id: "mo", name: "모현주", role: "12시험실 감독관 · 다른 학교 교사", node: "npc_mo", trust: 52, height: 1.62, model: "/assets/3d/chars/bae.glb",
  when: { notFlags: ["seated"] }, // 17번 자리에 앉아 감독관을 세워 보는 동안에는 비켜 있다 (세워 본 모습과 둘로 보이지 않게)
  persona: "마흔하나. 또박또박한 존댓말. 본 것과 짐작한 것을 가려 말한다. 자기가 감독한 시험실에서 일이 있었다는 말에 마음이 무겁다.",
  situation: "월요일 오후, 새솔고 3층 12시험실. 감독 보고서를 고치러 와서 교탁 옆에 서 있다. 기자가 들어왔다.",
  again: ["네, 말씀하세요.", "더 물으실 게 있으세요?"],
  opening: ["기자님이세요? …17번 학생 일이죠.", "본 것만 말씀드릴게요."],
  deflect: ["그건 제가 본 게 아니에요.", "짐작으로는 말씀드리기 어려워요.", "그건 모르겠어요."],
  facts: [
    { id: "m1", text: "17번 학생은 아무것도 들여오지 않았다. 내가 금속 탐지기를 직접 댔다. 안경도 쓰지 않았고 귀에도 아무것도 없었다.", say: "그 학생은 아무것도 안 들여왔어요. 제가 금속 탐지기를 직접 댔어요. 안경도 안 썼고, 귀에도 아무것도 없었어요.", gives: "S1", rule: [{ always: true }] },
    { id: "m2", text: "17번 학생은 시험 중에 천장 쪽과 손목시계를 자주 보았다. 막힐 때 그러는 학생이 있어 그러려니 했다.", say: "시험 중에 천장 쪽과 손목시계를 자주 봤어요. 막히면 그러는 애들이 있어서 그러려니 했죠.", gives: "S2", rule: [{ ask: [["행동", "태도", "이상", "시험 중", "어땠", "천장", "시계", "버릇"]] }, { trust: 60 }], hint: "시험 중에 그 학생이 어땠는지 묻지 않았다." },
    { id: "m3", text: "시험 내내 불빛 같은 것은 보지 못했다. 천장의 카메라는 그냥 검은 반구였다.", say: "불빛요? 아뇨, 시험 내내 그런 건 못 봤어요. 천장 카메라는 그냥 까만 반구였어요.", gives: "S3", rule: [{ ask: [["불빛", "빛", "깜빡", "반짝", "카메라", "천장"]] }, { shown: ["C2"] }, { shown: ["M4"] }], hint: "시험 중에 불빛을 보았는지 묻지 않았다.", hintWhen: { evidence: ["M4"] } },
    { id: "m4", text: "나는 주로 교탁 옆에 서 있었고, 가끔 뒷문 쪽에 갔다. 책상 사이 통로로는 교시마다 한두 번 돌았다.", say: "저는 주로 교탁 옆에 서 있었어요. 가끔 뒷문 쪽에 갔고요. 책상 사이 통로는 교시마다 한두 번 돌았어요.", rule: [{ ask: [["어디", "서 있", "동선", "자리", "돌았", "통로"]] }, { shown: ["F1"] }] },
    { id: "m5", text: "9번 자리는 고3 표나래 학생이었다. 감독 보고서에 연락처가 있다. 본인에게 먼저 물어보고 번호를 알려 주겠다. …괜찮다고 한다.", say: "9번 자리는 표나래 학생이에요. 보고서에 연락처가 있어요. 제가 먼저 물어볼게요. …괜찮대요. 번호 적어 드릴게요.", effect: { flags: ["narae_ok"] }, rule: [{ ask: [["9번", "표나래", "앞자리", "카메라 아래", "연락", "번호"]] }, { shown: ["C3"] }, { shown: ["I3"] }], hint: "좌석표를 내밀며 9번 자리 학생의 연락처를 묻지 않았다.", hintWhen: { evidence: ["C3"] } },
  ],
  barks: {},
};
const LABHEAD = {
  id: "labhead", name: "하지온", role: "「루미온 랩」 연구책임자", node: "npc_labhead", trust: 50, height: 1.66, model: "/assets/3d/chars/lab_head.glb",
  persona: "서른여섯. 빠르고 정확한 존댓말. 연구 이야기는 신나서 하지만, 없어진 시제품 이야기에는 말이 느려진다.",
  situation: "월요일 오후, 대학 창업보육관의 작은 광학 연구실. 기자가 견학을 왔다.",
  again: ["네, 뭐가 더 궁금하세요?", "말씀하세요."],
  opening: ["견학 오셨다고요. 기자님이 오실 줄은 몰랐네요.", "저희 렌즈에 무슨 일이 있나요?"],
  deflect: ["그건 저도 모르는 일이에요.", "그 얘기는 조심스럽네요.", "연구 밖의 일은 말씀드리기 어려워요."],
  facts: [
    { id: "l1", text: "NIR 시제품은 근적외선을 눈에 보이는 빛으로 바꾸는 입자를 콘택트렌즈에 입힌 것이다. 끼면 리모컨이나 방범 카메라의 적외선 불빛이 붉은 점으로 보인다. 금속도 전자 부품도 없다.", say: "근적외선을 눈에 보이는 빛으로 바꾸는 입자를 렌즈에 입힌 거예요. 끼면 리모컨이나 방범 카메라의 적외선이 붉은 점으로 보여요. 금속도 전자 부품도 없고요.", gives: "L1", rule: [{ always: true }] },
    { id: "l2", text: "여름에 시제품 NIR-07 한 벌이 없어졌다. 그 무렵 연구원 한 사람이 그만두었다. 분실 신고는 해 두었다.", say: "…여름에 NIR-07 한 벌이 없어졌어요. 그 무렵에 그만둔 연구원이 있었고요. 분실 신고는 해 뒀습니다.", gives: "L2", rule: [{ ask: [["없어", "분실", "사라", "잃어", "누가", "가져", "NIR", "07"]] }, { shown: ["T3"] }], hint: "태윤의 방에서 본 렌즈 통을 내밀어 보지 않았다.", hintWhen: { evidence: ["T3"] } },
    { id: "l3", text: "눈에 끼는 것은 내줄 수 없다. 유리판에 끼운 견본이 있으니 그것을 눈앞에 대고 보면 된다. 시험대에 리모컨을 고정해 두었다. 오늘 안에 돌려주면 된다.", say: "눈에 끼는 건 못 드려요. 유리판에 끼운 견본이 있어요. 눈앞에 대고 보시면 돼요. 저기 시험대에 리모컨을 고정해 놨으니 먼저 거기에 대 보세요. 오늘 안에만 돌려주시고요.", effect: { items: ["lens"], flags: ["got_lens"] }, rule: [{ ask: [["빌려", "써 봐", "써 볼", "볼 수", "대 볼", "직접", "견본", "보여"]] }, { trust: 60 }], hint: "렌즈를 직접 대 볼 수 있는지 묻지 않았다." },
  ],
  barks: {},
};
// 전화로만 만나는 사람들 (C: 연락처)
const TAK = {
  id: "tak", name: "탁서진", role: "수학 강사 · 일간 온새 입시면 자문위원", trust: 60, phone: true,
  persona: "서른아홉. 시원시원한 존댓말. 문제 이야기가 나오면 말이 빨라진다. 풀이는 숫자로 말한다.",
  situation: "월요일, 학원 강사실에서 전화를 받는다. 일간 온새 기자가 올해 수능 수학 14번을 묻는다. 누가 부정행위를 했는지는 모른다. 기자가 내민 화면 속 문제지의 주인이 ④를 썼다고 넘겨짚지 않는다.",
  again: ["네, 기자님.", "또 14번이에요?"],
  opening: ["네, 탁서진입니다.", "올해 수학이죠? 문제지 펴 놓고 있어요."],
  deflect: ["그건 문제만 봐서는 몰라요.", "수학 밖의 일은 제가 답하기 어렵네요.", "문제지를 보여 주시면 말씀드릴게요."],
  facts: [
    { id: "k1", text: "14번은 쉬어 가는 문제다. 조건 셋을 다 읽으면 ②가 나온다. 정답률이 91퍼센트다.", say: "14번은 쉬어 가는 문제예요. 조건 셋만 다 읽으면 ②. 정답률이 91퍼센트예요.", rule: [{ always: true }] },
    { id: "k2", text: "④는 조건 한 줄을 놓치면 나오는 답이다. 어느 줄을 놓쳤는지는 답만 봐서는 알 수 없다.", say: "④는 조건 한 줄을 놓치면 나와요. 전국적으로 흔한 오답이에요. 어느 줄인지는 답만 봐서는 몰라요.", rule: [{ ask: [["④", "4번", "오답", "왜", "틀", "흔"]] }, { shown: ["T2"] }, { shown: ["A1"] }] },
    { id: "k3", text: "(나) 줄을 빼면 x가 2와 4 둘 다 남아 합이 6, ④가 된다. (다)를 빼면 답이 그대로 ②이고, (가)를 빼면 풀 수 없다. ④는 문제지의 주인이 아니라, (나) 줄이 가려진 문제지를 읽고 푼 쪽의 답이다.", say: "(나)요? 그 줄을 빼면 x가 2와 4 둘 다 남아요. 합이 6, ④죠. (다)를 빼면 그대로 ②고, (가)를 빼면 못 풀어요. ④는 (나) 줄이 가려진 문제지를 읽고 푼 쪽의 답이에요. 문제지 주인은 다 보고 풀었을 테니까요.", gives: "G2", rule: [{ shown: ["G1"] }], hint: "「사인펜이 가린 줄」을 내밀어 보지 않았다.", hintWhen: { evidence: ["G1"] } },
  ],
  barks: {},
};
const NARAE = {
  id: "narae", name: "표나래", role: "고3 · 12시험실 9번 자리", trust: 48, phone: true, when: { flags: ["narae_ok"] },
  persona: "열아홉. 조심스럽고 예의 바른 존댓말. 자기 문제지가 남에게 읽혔다는 말에 놀라지만 차분히 답한다.",
  situation: "월요일 저녁, 집에서 전화를 받는다. 감독관이었던 선생님이 기자에게 번호를 알려 주어도 되느냐고 먼저 물어 왔다. 표나래 자신은 부정행위와 상관이 없다. 수학 14번은 조건 셋을 다 읽고 ②로 맞게 풀었다. 틀렸다고 말하지 않는다.",
  again: ["네, 기자님.", "더 필요한 게 있으세요?"],
  opening: ["여보세요. …모현주 선생님께 들었어요.", "제 자리가 왜요?"],
  deflect: ["그건 잘 모르겠어요.", "기억이 안 나요.", "저는 그냥 시험만 봤어요."],
  facts: [
    { id: "n1", text: "수학 문제지는 집에 있다. 14번이 있는 쪽을 찍어 보내 주겠다.", say: "수학 문제지요? 집에 있어요. 14번 있는 쪽을 찍어서 보내 드릴게요. …보냈어요.", gives: "P1", rule: [{ always: true }] },
    { id: "n2", text: "문제를 풀 때 컴퓨터용 사인펜을 문제지 위에 올려놓고 줄을 따라 내리며 읽는다. 14번은 금방 풀어서 펜을 올려 둔 채로 답안지에 옮겼다.", say: "저는 풀 때 컴퓨터용 사인펜을 문제지에 올려놓고 줄 따라 내리면서 읽어요. 14번은 금방 풀어서, 펜을 올려 둔 채로 답안지에 옮겼을 거예요.", gives: "P2", rule: [{ ask: [["펜", "사인펜", "버릇", "어떻게 풀", "올려", "가렸", "가려"]] }, { shown: ["G1"] }], hint: "문제를 풀 때 펜을 어디에 두는지 묻지 않았다." },
    { id: "n3", text: "내 자리 바로 위에 카메라가 있었다. 신경 쓰였지만 올해부터 다는 것이라고 들었다. 내 답은 ②였다.", say: "제 자리 바로 위에 카메라가 있었어요. 신경 쓰였는데 올해부터 다는 거라고 해서요. 14번요? 저는 ② 썼어요.", rule: [{ ask: [["카메라", "천장", "자리", "답", "14번", "위"]] }, { shown: ["C2"] }] },
  ],
  barks: {},
};
const CAST = [YEOM, TAEYUN, PYEON, MO, LABHEAD, TAK, NARAE];

// ── 다섯 공간 ──
const SITES = [
  {
    id: "oq_newsroom", key: "newsroom", title: "일간 온새 편집국", place: "서울 중구 · 일간 온새 편집국", spawn: "spawn_newsroom", arrive: "spawn_newsroom_door",
    sketch: ["월요일 아침 여덟 시 반. 수능이 끝난 지 나흘.", "어젯밤 커뮤니티 「오름」에 글 하나가 올라왔다. 「하나 빼고 다 받았습니다」."],
    light: { sun: { dir: [0.35, 0.5, 0.78], color: 0xffe6c4, intensity: 2.6 }, sunset: 17.4, sky: 0xcfd9e6, ground: 0x6b6257, ambient: 0.55, exposure: 0.9, lamp: 1.3, skyBg: 0xbfd0e2 },
    map: { labels: [{ text: "내 자리", x: -3.45, z: 0.9 }, { text: "데스크", x: 3.8, z: 2.5 }, { text: "복합기", x: -5.5, z: -3.3 }, { text: "엘리베이터", x: 5.6, z: -2.3 }] },
    fx: { dust: { box: [-5.6, -3.6, 5.6, 3.6], top: 2.4, count: 160 } },
    spots: [
      { id: "nr_laptop", node: "spot_laptop", kind: "doc", label: "노트북", verb: "연다", minutes: 0, probe: "web", instant: true },
      { id: "nr_printout", node: "spot_printout", kind: "doc", label: "복합기의 출력물", verb: "집어 든다", minutes: 0, probe: "stats", instant: true },
      { id: "nr_board", node: "spot_board", kind: "object", label: "벽의 증거판", verb: "본다", minutes: 0, open: "board", instant: true },
      { id: "nr_phone", node: "spot_phone", kind: "object", label: "휴대폰", verb: "연락처를 연다", minutes: 0, contacts: true, instant: true },
      { id: "nr_plan", node: "spot_plan", kind: "doc", label: "지면 계획표", minutes: 1, view: { dist: 1.5 },
        text: ["내일 자 지면 계획표. 사회면 머리기사 자리가 비어 있다.", "빈칸 옆에 염 부장의 글씨. 「14번?」"], note: "내일 자 사회면 머리기사 자리가 비어 있다. 옆에 염 부장의 글씨로 「14번?」." },
      { id: "nr_tv", node: "spot_tv", kind: "object", label: "벽의 텔레비전", minutes: 1, far: true, radius: 5,
        text: ["뉴스 채널. 자막이 흐른다. 「국가시험원 \"근거 없는 글… 수사 의뢰 검토\"」.", "앵커 뒤로 내 기사의 제목이 자료 화면으로 지나간다."], note: "국가시험원은 자수 글을 '근거 없는 글'이라고 했다. 수사 의뢰를 검토한다." },
      { id: "nr_papers", node: "spot_papers", kind: "object", label: "신문 더미", minutes: 1,
        text: ["금요일 자 일간 온새. 사회면 머리기사.", "「부정행위 7건, 사전에 전원 적발」. 바이라인에 내 이름."], note: "금요일 자 사회면 머리기사는 내 기사다. 「부정행위 7건, 사전에 전원 적발」." },
      { id: "nr_exit", node: "spot_newsroom_exit", kind: "object", label: "엘리베이터", verb: "타고 나간다", minutes: 0, travel: true, instant: true },
    ],
    npcs: [YEOM],
  },
  {
    id: "oq_taeyun", key: "taeyun", title: "태윤의 방", place: "서울 노원구 중계동 · 한빛빌라 302호", spawn: "spawn_taeyun",
    sketch: ["책상 하나, 침대 하나. 창밖으로 학원가의 간판이 보인다.", "문태윤은 침대 끝에 걸터앉아 있다."],
    light: { sun: { dir: [-0.3, 0.45, 0.84], color: 0xffe0b8, intensity: 2.8 }, sunset: 17.4, sky: 0xcfd9e6, ground: 0x6b6257, ambient: 0.5, exposure: 0.9, lamp: 1.0, skyBg: 0xc4d2e2 },
    map: { labels: [{ text: "책상", x: -0.8, z: 1.3 }, { text: "침대", x: 1.2, z: 0.6 }, { text: "현관", x: 1.05, z: -1.5 }] },
    fx: { dust: { box: [-1.7, -1.5, 1.7, 1.5], top: 2.0, count: 90 } },
    spots: [
      { id: "ty_exit", node: "spot_taeyun_exit", kind: "object", label: "방문", verb: "나선다", minutes: 0, travel: true, instant: true },
      { id: "ty_sheet", node: "spot_score_sheet", kind: "doc", label: "가채점표", minutes: 3, view: { dist: 0.7 },
        text: ["수험표 뒷면에 옮겨 적은 수학 답. 스무 칸.", "정답표와 맞춰 보면 열아홉 칸이 같다. 14번만 ④. 정답은 ②다.", "옆에 놓인 문제지에는 풀이를 적은 흔적이 거의 없다."], gives: { evidence: ["T2"] } },
      { id: "ty_lens", node: "spot_lens_bottle", kind: "object", label: "렌즈 보존액과 렌즈 통", minutes: 2, view: { dist: 0.6 },
        text: ["렌즈 보존액 한 병과 빈 렌즈 통. 통은 바싹 말라 있다.", "뚜껑 안쪽에 작은 라벨. 「LUMION LAB · NIR-07 · 시제품」.", "안경원에서 파는 물건이 아니다."], gives: { evidence: ["T3"] } },
      { id: "ty_checkup", node: "spot_checkup", kind: "doc", label: "옷장 문의 종이", minutes: 2, view: { dist: 0.8 },
        text: ["옷장 문에 붙여 둔 병역 판정 검사 결과 통보서.", "시력 좌 1.5, 우 1.5. 교정 없음."], gives: { evidence: ["T4"] } },
      { id: "ty_watch", node: "spot_watch", kind: "object", label: "손목시계", minutes: 2, view: { dist: 0.6 },
        text: ["초침이 있는 아날로그 손목시계. 시험장에 차고 들어갈 수 있는 시계다.", "초침이 똑딱이며 돈다. 눈금판에는 누군가 연필로 점을 찍어 두었다. 분 눈금 네 칸마다 하나씩.", "태윤의 왼쪽 손목에는 시계 자국이 하얗게 남아 있다."], gives: { evidence: ["T5"] } },
      { id: "ty_books", node: "spot_books", kind: "object", label: "침대 옆의 책 더미", minutes: 1,
        text: ["수학 문제집 더미. 앞쪽 몇 장만 손때가 묻었다.", "맨 위에 「온결 입시컨설팅」 봉투. 안은 비어 있다."], note: "태윤의 문제집은 앞쪽 몇 장만 손때가 묻었다. 맨 위에 「온결 입시컨설팅」의 빈 봉투." },
    ],
    npcs: [TAEYUN],
  },
  {
    id: "oq_admin", key: "admin", title: "새솔고 행정실", place: "서울 노원구 중계동 · 새솔고 본관 1층 행정실", spawn: "spawn_admin",
    sketch: ["수능 시험장이었던 학교. 월요일의 행정실은 조용하다.", "창가 책상에 모니터 네 대가 켜져 있다."],
    light: { sun: { dir: [-0.5, 0.5, -0.7], color: 0xfff0d8, intensity: 2.4 }, sunset: 17.4, sky: 0xd5dbe0, ground: 0x6b6b66, ambient: 0.55, exposure: 0.9, lamp: 1.4, skyBg: 0xc9d0d6 },
    map: { labels: [{ text: "관제 책상", x: -3.1, z: -0.95 }, { text: "녹화기", x: -4.1, z: -2.35 }, { text: "계단", x: 4.4, z: -0.95 }, { text: "현관", x: 3.05, z: 3.0 }] },
    fx: { dust: { box: [-4.2, -2.8, 4.2, 2.8], top: 2.4, count: 140 } },
    spots: [
      { id: "ad_exit", node: "spot_admin_exit", kind: "object", label: "현관", verb: "나선다", minutes: 0, travel: true, instant: true },
      { id: "ad_monitors", node: "spot_monitors", kind: "doc", label: "관제 모니터", minutes: 3, view: { dist: 1.0 }, hideIf: { flags: ["still_ok"] },
        text: ["지난 목요일의 녹화 목록이 떠 있다. 시험실마다 작은 화면 하나.", "거의 다 컬러다. 세 곳만 흑백이다. 그 가운데 하나가 12시험실.", "흑백 화면도 녹화는 멀쩡하다. 얼핏 보면 이상할 것이 없다."], gives: { evidence: ["M1"] } },
      { id: "ad_still", node: "spot_monitors", kind: "doc", label: "멈춰 둔 화면", verb: "들여다본다", minutes: 0, probe: "still", instant: true, showIf: { flags: ["still_ok"] } },
      { id: "ad_memo", node: "spot_memo", kind: "trace", label: "모니터 옆의 메모", minutes: 1, view: { dist: 0.6 },
        text: ["모니터 옆에 붙은 노란 메모지.", "「시험실 화면 흑백 — 업체 문의?」", "물음표에서 볼펜이 멈췄다. 문의한 흔적은 없다."], gives: { evidence: ["M2"] } },
      { id: "ad_nvr", node: "spot_nvr", kind: "object", label: "녹화기", verb: "영상을 튼다", minutes: 0, probe: "blink", instant: true,
        lock: { flags: ["footage_ok"] }, lockText: "녹화기 화면에 잠금 표시가 떠 있다. 주무관이 틀어 주어야 볼 수 있다." },
      { id: "ad_notice", node: "spot_admin_notice", kind: "doc", label: "벽의 안내문", minutes: 2, view: { dist: 1.2 },
        text: ["「시험실 CCTV 감시 시범 운영 안내」. 국가시험원.", "「돔 카메라는 시험 전날 설치·점검을 마쳤으며, 시험 전후 전수 조사 대상에서 제외합니다(기설치 감시 장비).」", "감시하는 장비는 아무도 살피지 않았다."], gives: { evidence: ["M6"] } },
      { id: "ad_keybox", node: "spot_keybox", kind: "object", label: "열쇠 보관함", minutes: 1,
        text: ["시험실 열쇠가 번호대로 걸려 있다. 12번 고리는 비어 있다.", "아래에 적힌 메모. 「12 — 모현주 선생님 (감독 보고서 정정)」."], note: "12시험실 열쇠는 감독관이었던 모현주 교사가 갖고 올라갔다." },
      { id: "ad_stairs", node: "spot_stairs_up", kind: "object", label: "3층으로 가는 계단", verb: "올라간다", minutes: 0, instant: true,
        lock: { talked: "pyeon" }, lockText: "행정실에 말하지 않고 올라갈 수는 없다. 주무관에게 먼저 말을 건다.",
        goto: { site: "oq_floor3" } },
    ],
    npcs: [PYEON],
  },
  {
    id: "oq_floor3", key: "floor3", title: "새솔고 3층", place: "서울 노원구 중계동 · 새솔고 본관 3층 · 12시험실", spawn: "spawn_floor3", arrive: "spawn_floor3",
    sketch: ["3층 복도 끝, 12시험실. 책상 스물네 개가 시험 날 그대로 놓여 있다.", "천장 한가운데쯤에 검은 반구가 하나 달려 있다."],
    light: { sun: { dir: [0.25, 0.5, 0.83], color: 0xffe2bd, intensity: 3.0 }, sunset: 17.4, sky: 0xcfd9e6, ground: 0x6b6257, ambient: 0.52, exposure: 0.9, lamp: 1.4, skyBg: 0xc4d6e8 },
    map: { labels: [{ text: "12시험실", x: 0.4, z: 0 }, { text: "복도", x: 0, z: -5 }, { text: "계단", x: -7, z: -5 }, { text: "교탁", x: -3.6, z: 0 }] },
    fx: { dust: { box: [-4.3, -3.4, 4.3, 3.4], top: 2.4, count: 200 } },
    ir: { node: "fx_ir_ring", when: { flags: ["night_on"] }, size: 0.16, ring: true },
    nodes: { sup_front: false, sup_back: false, sup_aisle: false, col_sup_aisle: false, replay_people: false, replay_sheets: false, door_front_closed: false, door_front_open: true },
    spots: [
      { id: "f3_stairs", node: "spot_stairs_down", kind: "object", label: "1층으로 가는 계단", verb: "내려간다", minutes: 0, instant: true, goto: { site: "oq_admin", spawn: "spawn_admin_stairs" } },
      { id: "f3_oldcam", node: "spot_old_cam", kind: "object", label: "복도의 낡은 방범 카메라", minutes: 2, far: true, radius: 4.5,
        text: ["복도 천장 모서리의 낡은 방범 카메라. 시범 사업의 돔 카메라와는 생김새부터 다르다.", "렌즈가 12시험실 앞문 쪽을 비스듬히 향하고 있다. 앞문 위쪽은 유리다.", "유리 너머로 시험실 천장 한쪽이 들여다보인다."], gives: { evidence: ["C1"] } },
      { id: "f3_glass", node: "spot_door_glass", kind: "object", label: "앞문의 유리창", minutes: 1,
        text: ["앞문 위쪽에 낸 유리창. 복도에서 시험실 안이 들여다보인다.", "시험 중에는 닫혀 있었을 문이다. 유리에는 천장의 형광등이 비친다."], note: "12시험실 앞문 위쪽은 유리다. 복도에서 천장 한쪽이 들여다보인다." },
      { id: "f3_lockers", node: "spot_lockers", kind: "object", label: "복도의 사물함", minutes: 1,
        text: ["시험 날 수험생들이 가방을 넣어 둔 사물함. 지금은 다 비어 있다.", "문마다 「시험 중 개방 금지」 스티커가 남아 있다."], note: "수험생의 가방은 시험 내내 복도 사물함에 있었다." },
      { id: "f3_dome", node: "spot_dome", kind: "object", label: "천장의 돔 카메라", minutes: 2, far: true, radius: 5.5,
        text: ["천장에 달린 검은 반구. 올해 처음 단 시험실 CCTV다.", "반구 안쪽, 렌즈 둘레에 작은 등이 빙 둘러 박혀 있다. 지금은 꺼져 있다.", "바로 아래에 책상이 하나 있다. 9번."], gives: { evidence: ["C2"] } },
      { id: "f3_ring", node: "fx_ir_ring", kind: "scan", tool: "lens", label: "돔 카메라의 보조등", verb: "렌즈 너머로 본다", minutes: 2, far: true, radius: 7,
        showIf: { flags: ["night_on"] }, idle: ["맨눈으로는 검은 반구일 뿐이다. 견본 렌즈(F)를 눈앞에 댄다."],
        text: ["맨눈에는 검은 반구. 유리판을 눈앞에 대자, 렌즈 둘레가 붉은 고리로 빛난다.", "보조등은 켜져 있었다. 사람 눈에만 보이지 않았을 뿐이다.", "17번 자리에서는 고개만 들면 이 고리가 정면에 보인다."], gives: { evidence: ["E2"] } },
      { id: "f3_chart", node: "spot_seatchart", kind: "doc", label: "교탁 위의 좌석표", minutes: 2, view: { dist: 0.6 },
        text: ["교탁 유리 밑에 끼워 둔 좌석표. 스물네 자리.", "9번 표나래. 17번 문태윤.", "9번은 천장의 카메라 바로 아래다."], gives: { evidence: ["C3"] } },
      { id: "f3_narae", node: "spot_seat_narae", kind: "object", label: "9번 자리", minutes: 1,
        text: ["9번 책상. 고개를 들면 검은 반구가 머리 바로 위에 있다.", "카메라가 내려다본다면 가장 또렷이 보이는 것은 이 책상 위다."], note: "9번 자리는 돔 카메라 바로 아래다. 카메라에 가장 또렷이 잡히는 것은 이 책상 위다." },
      { id: "f3_seat", node: "spot_seat_taeyun", kind: "object", label: "17번 자리", verb: "앉아 본다", minutes: 1, instant: true, perch: { view: "view_seat_taeyun", flag: "seated", look: "spot_blackboard", label: "17번 자리", leave: { hide: ["sup_front", "sup_back", "sup_aisle", "col_sup_aisle"] } } },
      { id: "f3_up", node: "spot_dome", kind: "object", label: "천장", verb: "고개를 든다", minutes: 1, far: true, radius: 6, showIf: { flags: ["seated"] }, view: { stay: true },
        text: ["앉은 채로 고개를 든다. 형광등, 천장, 그리고 검은 반구.", "앞사람의 머리 위로, 가리는 것 없이 정면에 보인다.", "이 자리에서 올려다볼 만한 것은 저것뿐이다."], gives: { evidence: ["F1"] } },
      { id: "f3_sup", node: "spot_seatchart", kind: "object", label: "감독관", verb: "세워 본다", minutes: 1, far: true, radius: 9, showIf: { flags: ["seated"], evidence: ["F1"] }, hideIf: { evidence: ["F2"] }, view: { stay: true },
        pick: {
          prompt: "감독관을 어디에 세워 볼까", lookAt: "spot_dome",
          options: [
            { id: "front", label: "교탁 옆", sub: "주로 서 있던 자리", show: ["sup_front"], hide: ["sup_back", "sup_aisle"], text: ["감독관이 교탁 옆에 선다. 이쪽을 보고 있다.", "고개를 든다. 검은 반구는 그대로 보인다. 감독관의 눈에는 천장을 보는 수험생 하나가 보일 뿐이다."] },
            { id: "back", label: "뒷문 쪽", sub: "가끔 가 있던 자리", show: ["sup_back"], hide: ["sup_front", "sup_aisle"], text: ["감독관이 뒷문 쪽에 선다. 등 뒤다.", "고개를 든다. 검은 반구는 그대로 보인다."] },
            { id: "aisle", label: "책상 앞 통로", sub: "교시마다 한두 번 돌던 길", show: ["sup_aisle"], hide: ["sup_front", "sup_back"], text: ["감독관이 바로 앞 통로에 선다.", "고개를 든다. 감독관의 어깨가 검은 반구를 가린다.", "가려지는 자리는 이곳 하나뿐이다. 감독관이 지나가는 동안에는 답을 받을 수 없다."], gives: { evidence: ["F2"] } },
          ],
        } },
      { id: "f3_clock", node: "spot_clock", kind: "object", label: "칠판 위의 시계", minutes: 1, far: true, radius: 8,
        text: ["칠판 위의 벽시계. 시험 날 종이로 가려 두었던 테이프 자국이 남아 있다.", "시험 중에 시각을 알 수 있는 것은 자기 손목시계뿐이다."], note: "시험 날 교실의 벽시계는 종이로 가려져 있었다. 시각은 자기 손목시계로만 알 수 있었다." },
      { id: "f3_board", node: "spot_blackboard", kind: "doc", label: "칠판", minutes: 1, far: true, radius: 7,
        text: ["칠판에 시험 날의 판서가 덜 지워져 있다.", "「2교시 수학 10:30~12:10」."], note: "2교시 수학은 10시 30분부터 12시 10분까지였다." },
      { id: "f3_window", node: "spot_window", kind: "object", label: "창", minutes: 1,
        text: ["남쪽 창. 운동장이 내려다보인다.", "시험 날은 맑았다. 대낮의 교실이다. 카메라가 어둡다고 판단할 까닭이 없다."], note: "시험 날은 맑았다. 대낮의 교실에서 카메라가 야간 모드로 바뀔 까닭이 없다." },
      { id: "f3_replay", node: "spot_seatchart", kind: "object", label: "그날의 2교시", verb: "다시 본다", minutes: 0, instant: true, far: true, radius: 12, showIf: { flags: ["ded_method"] }, cine: "replay" },
    ],
    npcs: [MO],
  },
  {
    id: "oq_lab", key: "lab", title: "루미온 랩", place: "서울 노원구 공릉동 · 창업보육관 204호 「루미온 랩」", spawn: "spawn_lab",
    sketch: ["대학 창업보육관의 작은 광학 연구실.", "검은 광학 테이블 위에 거울과 렌즈가 줄지어 서 있다."],
    light: { sun: { dir: [-0.8, 0.45, 0.2], color: 0xfff0dc, intensity: 2.2 }, sunset: 17.4, sky: 0xd5dbe0, ground: 0x6b6b66, ambient: 0.5, exposure: 0.9, lamp: 1.5, skyBg: 0xc9d0d6 },
    map: { labels: [{ text: "광학 테이블", x: -1.8, z: 0.1 }, { text: "시험대", x: 2.0, z: -1.2 }, { text: "실험대", x: -1.5, z: -2.6 }, { text: "문", x: 2.85, z: 3.0 }] },
    fx: { dust: { box: [-3.8, -2.8, 3.8, 2.8], top: 2.5, count: 120 } },
    ir: { node: "fx_ir_remote", size: 0.07 },
    spots: [
      { id: "lb_exit", node: "spot_lab_exit", kind: "object", label: "문", verb: "나선다", minutes: 0, travel: true, instant: true },
      { id: "lb_optics", node: "spot_optics", kind: "object", label: "광학 테이블", minutes: 2,
        text: ["검은 광학 테이블. 작은 레이저와 거울, 렌즈 받침이 줄지어 있다.", "빛이 지나는 길에 종이를 대도 아무것도 보이지 않는다. 그런데 계측기의 바늘은 움직인다."], note: "루미온 랩의 광학 테이블에는 눈에 보이지 않는 빛이 지나간다. 계측기만 그 빛을 잡아낸다." },
      { id: "lb_tray", node: "spot_lens_tray", kind: "object", label: "시제품 보관함", minutes: 2, view: { dist: 0.7 },
        text: ["시제품 렌즈를 넣어 두는 보관함. 칸마다 라벨이 붙어 있다. NIR-05, NIR-06, NIR-08.", "NIR-07 칸은 비어 있다."], gives: { flags: ["saw_tray"] }, note: "루미온 랩의 시제품 보관함에서 NIR-07 칸만 비어 있다." },
      { id: "lb_report", node: "spot_loss_report", kind: "doc", label: "게시판의 접수증", minutes: 2, view: { dist: 0.7 },
        text: ["벽 게시판에 꽂아 둔 분실 신고 접수증.", "「분실물: 콘택트렌즈 시제품 NIR-07 1벌 · 분실 추정일 8월 21일」.", "여름이다. 수능 석 달 전."], gives: { evidence: ["L2"] } },
      { id: "lb_board", node: "spot_lab_board", kind: "doc", label: "화이트보드", minutes: 1, view: { dist: 1.4 },
        text: ["화이트보드의 그림. 눈, 렌즈, 그리고 물결선 두 줄.", "「보이지 않는 긴 물결 → 보이는 짧은 물결」. 옆에 작게. 「전원 없음. 금속 없음.」"], note: "루미온 랩의 렌즈에는 전원도 금속도 없다. 금속 탐지기에도 전파 감시에도 걸리지 않는다." },
      { id: "lb_remote", node: "fx_ir_remote", kind: "scan", tool: "lens", label: "시험대의 리모컨", verb: "렌즈 너머로 본다", minutes: 2, radius: 3.2,
        idle: ["시험대에 리모컨이 고정되어 있다. 버튼이 눌린 채다. 앞쪽 끝에는 아무것도 보이지 않는다.", "연구책임자에게 견본 렌즈를 빌려야 한다."],
        text: ["버튼이 눌린 리모컨. 맨눈에는 아무것도 보이지 않는다.", "유리판을 눈앞에 대자, 리모컨 앞쪽 끝에 붉은 점이 켜진다.", "빛은 처음부터 나오고 있었다."], gives: { evidence: ["E1"] } },
    ],
    npcs: [LABHEAD],
  },
];

// ── 사건 전체가 함께 쓰는 것 ──
const CASE = {
  save: "onequestion", caseTitle: "「부정행위」", ground: "north",
  start: { minute: at(MON, 8, 30), items: [], evidence: ["N1", "N2", "N3"] },
  places: PLACES, routes: ROUTES,
  probes: [
    { id: "web", kind: "web", label: "노트북", minutes: 0, carry: true },
    { id: "stats", kind: "ledger", ref: "stats", label: "오답 통계", minutes: 2 },
    { id: "blink", kind: "blink", ref: "corridor", label: "복도 방범 카메라 영상", minutes: 3, when: { flags: ["footage_ok"] }, lockText: "주무관이 틀어 주어야 볼 수 있다." },
    { id: "still", kind: "still", ref: "q14", label: "14번 시각의 정지 화면", minutes: 2, when: { flags: ["still_ok"] }, lockText: "주무관이 보여 주어야 볼 수 있다." },
  ],
  records: { web: WEB, ledgers: { stats: STATS }, blinks: { corridor: BLINK }, stills: { q14: STILL } },
  contacts: [{ npc: "tak" }, { npc: "narae", when: { flags: ["narae_ok"] } }],
  deadlines: [],
  nodes: {},
  wording: { now: "지금 할 일", tab: "할 일", past: "끝낸 일" }, // 화면에서 '물음' 대신 쓰는 이름 (hud, 수첩, 증거판)

  questions: [
    { id: "q_true", text: "자수 글 확인하기", sub: "노트북의 「오름」 · 복합기에 온 오답 통계", cards: ["W1", "A1", "W2"], when: null,
      hints: ["염 부장에게 말을 걸면 복합기에 무엇이 와 있는지 들을 수 있다.", "오답 통계는 틀린 문항과 고른 답으로 거른 다음, 시험지구로 줄을 세워 본다.", "자수 글 아래에 글쓴이에게 쪽지를 보내는 링크가 있다. 답장을 오려 둔다."] },
    { id: "q_meet", text: "글쓴이 만나기", sub: "중계동 한빛빌라 · 엘리베이터를 타면 약도가 펼쳐진다", cards: ["T1", "T2", "T3", "T4", "T5"], when: { flags: ["know_taeyun"] },
      hints: ["방법은 말해 주지 않는다. 방 안의 물건이 대신 말한다.", "책상 위의 세 가지(가채점표, 렌즈 통, 손목시계)와 옷장 문의 종이를 본다."] },
    { id: "q_word", text: "‘하나 빼고’ 문장 완성하기", sub: "증거판(B)의 원고지 ①에 카드를 끼운다", board: true, cards: [], when: { evidence: ["T2", "A1"] }, until: { flags: ["ded_true"] },
      hints: ["첫 칸에는 태윤 자신의 답이, 둘째 칸에는 태윤 혼자가 아니라는 것을 보여 주는 숫자가 들어간다."] },
    { id: "q_school", text: "새솔고 조사하기", sub: "새솔고 · 1층 행정실과 3층 12시험실", cards: ["M1", "M2", "M3", "M4", "M5", "C1", "C2", "C3", "S1", "S2", "S3"], when: { flags: ["know_room"] },
      hints: ["행정실 모니터 옆의 메모를 주무관에게 내민다.", "주무관이 입을 열면 화면이 왜 흑백이었는지를, 그다음에는 누가 바꿨는지를 묻는다.", "3층에서는 감독관에게 시험 중의 일을 묻고, 교탁의 좌석표와 천장을 본다."] },
    { id: "q_seat", text: "17번 자리에 앉아 보기", sub: "12시험실 17번 자리", cards: ["F1", "F2"], when: { evidence: ["C3"] }, until: { evidence: ["F2"] },
      hints: ["17번 자리에 앉아 고개를 든다.", "감독관을 세 자리에 차례로 세워 본다. 가려지는 자리는 하나다."] },
    { id: "q_blink", text: "복도 카메라 영상 확인하기", sub: "행정실의 녹화기", cards: ["D1"], when: { flags: ["footage_ok"] }, until: { evidence: ["D1"] },
      hints: ["유리창이 번쩍일 때마다 몇 번인지 세어 띠에 찍는다.", "띠를 정답표 위에서 한 칸씩 밀어 본다. 거의 다 맞는 자리가 한 곳 있다.", "그 자리에서도 한 칸은 어긋난다. 그 칸을 짚는다."] },
    { id: "q_line", text: "14번 오답의 원인 찾기", sub: "주무관에게 깜빡임을 내민다 · 9번 자리의 수험생 · 탁서진 강사(C: 연락처)", cards: ["P1", "G1", "G2"], when: { evidence: ["D1"] }, until: { evidence: ["G2"] },
      hints: ["주무관에게 「깜빡임은 정답과 같다」를 내밀면 그 시각의 화면을 멈춰 준다.", "감독관에게 좌석표를 내밀면 9번 자리 수험생의 연락처를 얻는다. 문제지를 받는다.", "정지 화면에서 펜을 찾고, 문제지의 같은 줄에 펜을 놓는다. 그 줄을 탁서진에게 내민다."] },
    { id: "q_lens", text: "렌즈의 정체 확인하기", sub: "렌즈 통의 라벨 · 노트북(N)", cards: ["W3", "L1", "E1", "E2"], when: { evidence: ["M4"] }, until: { evidence: ["E2"] },
      hints: ["태윤의 방에서 본 렌즈 통의 라벨에 적힌 이름을 노트북에서 찾는다.", "연구실에서 견본을 빌려 시험대의 리모컨에 대 본다(F).", "주무관에게 「렌즈 너머의 리모컨」을 내밀어 야간 모드를 켜 달라고 한다. 12시험실에서 천장을 렌즈 너머로 본다."] },
    { id: "q_chain", text: "방법의 사슬 완성하기", sub: "증거판(B)의 원고지 ②에 카드 여섯 장을 끼운다", board: true, cards: ["I3", "I4"], when: { evidence: ["D1", "E2", "G2"] }, until: { flags: ["ded_method"] },
      hints: ["돔 카메라와 좌석표를 '같다'로 잇는다. 카메라 아래에 누가 앉았는가.", "깜빡임의 간격과 태윤의 시계를 '같다'로 잇는다.", "사슬의 순서: 누가 바꿨나 → 무엇을 읽었나 → 무엇으로 알렸나 → 누가 보았나 → 어느 문제인지 어떻게 알았나 → 왜 하나가 틀렸나."] },
    { id: "q_replay", text: "그날의 2교시 다시 보기", sub: "새솔고 3층 12시험실", cards: [], when: { flags: ["ded_method"] }, until: { flags: ["replay_done"] } },
    { id: "q_end", text: "취재 완료", sub: "감시 카메라가 빛으로 답을 알렸고, 그 빛은 사람 눈에만 보이지 않았다", cards: [], when: { flags: ["replay_done"] } },
  ],

  evidence: {
    N1: { title: "내 기사: 「부정행위 7건, 사전에 전원 적발」", kind: "글", noPhoto: true, at: at(THU, 19, 10), source: "일간 온새 · 목요일 19:10", text: "국가시험원의 보도자료를 받아 쓴 내 기사. 일곱 겹의 방지 대책이 통해 부정행위 시도 7건을 모두 잡았다고 썼다." },
    N2: { title: "보도자료: 일곱 겹의 방지 대책", kind: "글", noPhoto: true, at: at(THU, 18), source: "국가시험원 · 목요일 18:00", text: "① 시험실 전수 조사와 봉인 ② 금속 탐지 ③ 전파 감시 ④ 안경·소지품 검사 ⑤ 필기구·문답지 수량 관리 ⑥ 시험실 CCTV 감시(서울 북부 시범) ⑦ 출입 기록과 봉인 시각." },
    N3: { title: "자수 글: 「하나 빼고 다 받았습니다」", kind: "글", noPhoto: true, at: at(SUN, 23, 40), source: "커뮤니티 「오름」 · 닉네임 하나틀림 · 일요일 23:40", terms: ["하나틀림"], text: "수학 스무 문제의 답을 시험 중에 받았고, 받은 답 가운데 14번 하나가 틀렸다고 한다. 방법은 적지 않았다." },
    W1: { title: "같은 오답을 말하는 댓글들", kind: "글", noPhoto: true, source: "커뮤니티 「오름」의 댓글", text: "\"아는 애도 14번 하나만 ④로 틀렸다.\" \"은행사거리 쪽에 14번 하나만 ④로 틀린 애가 왜 이렇게 많냐.\" 떠도는 말일 뿐, 숫자가 아니다." },
    W2: { title: "하나틀림의 답장", kind: "글", noPhoto: true, at: at(MON, 8, 12), source: "「오름」 쪽지 · 월요일 08:12", text: "\"기사 쓴 분이면 오세요. 중계동 한빛빌라 302호. 방법은 안 물으셨으면 좋겠습니다. 문태윤.\"" },
    W3: { title: "「루미온 랩」의 렌즈 시제품", kind: "글", noPhoto: true, source: "루미온 랩 홈페이지", text: "근적외선을 눈에 보이는 빛으로 바꿔 주는 콘택트렌즈 시제품 NIR 시리즈. 끼면 방범 카메라의 적외선 불빛이 붉은 점으로 보인다." },
    A1: { title: "시범 지구의 네 사람", kind: "문서", noPhoto: true, source: "국가시험원 채점 부서 취재원의 오답 통계", text: "수학에서 14번 하나만, 그것도 ④로 틀린 수험생이 서울 북부 지구에만 넷 몰려 있다. 다른 지구에는 한 사람씩뿐이다. 서울 북부는 시험실 CCTV를 시범 운영한 유일한 지구다." },
    T1: { title: "문태윤의 인정", kind: "진술", who: "문태윤", text: "\"네, 제가 썼어요. 수학 스무 문제 답을 시험 중에 받았어요. 14번은 틀린 답이 왔고요.\"" },
    T2: { title: "태윤의 가채점표", kind: "문서", text: "수험표 뒷면에 옮겨 적은 수학 답 스무 칸. 열아홉 칸이 정답이고 14번만 ④다(정답 ②). 옆에 있던 문제지에는 풀이를 적은 흔적이 거의 없다." },
    T3: { title: "빈 렌즈 통", kind: "물건", terms: ["루미온"], text: "태윤의 책상 위. 렌즈 보존액과 바싹 마른 빈 렌즈 통. 뚜껑 안쪽의 라벨에 「LUMION LAB · NIR-07 · 시제품」." },
    T4: { title: "시력 1.5", kind: "문서", text: "태윤의 병역 판정 검사 결과 통보서. 시력 좌 1.5, 우 1.5. 교정 없음." },
    T5: { title: "초침 시계와 연필 점", kind: "물건", text: "태윤의 아날로그 손목시계. 초침이 있고, 눈금판에는 분 눈금 네 칸마다 연필 점이 찍혀 있다. 태윤의 왼쪽 손목에는 시계 자국이 남아 있다." },
    M1: { title: "흑백 녹화", kind: "기록", at: at(THU, 8, 40), text: "새솔고 시험실 녹화 목록. 세 시험실만 흑백이고 그 가운데 하나가 12시험실이다. 녹화 자체는 멀쩡하다." },
    M2: { title: "모니터 옆의 메모", kind: "물건", text: "행정실 관제 모니터 옆의 노란 메모지. 「시험실 화면 흑백 — 업체 문의?」 문의한 흔적은 없다." },
    M3: { title: "편도식의 진술: 보고하지 않았다", kind: "진술", who: "편도식", text: "\"보긴 봤습니다. 1교시부터 몇 군데 화면이 흑백으로 나왔어요. 고장이겠거니 했고, 보고는 안 했습니다.\"" },
    M4: { title: "편도식의 진술: 야간 모드와 보조등", kind: "진술", who: "편도식", terms: ["적외선"], text: "\"흑백은 야간 모드예요. 카메라가 보조등을 켜고 흑백으로 찍습니다. 보조등은 적외선이라 사람 눈엔 안 보여요.\"" },
    M5: { title: "설정 기록: 원격 변경", kind: "기록", at: at(THU, 8, 38), text: "시험 날 08시 38분, 12시험실 카메라가 '원격 변경'으로 야간 모드가 됐다. 주무관의 계정이 아니라 계약이 끝난 유지보수 업체 계정이다." },
    M6: { title: "조사에서 빠진 장비", kind: "문서", text: "국가시험원의 시범 운영 안내문. 돔 카메라는 '기설치 감시 장비'라는 이유로 시험 전후 전수 조사 대상에서 빠졌다." },
    C1: { title: "복도의 낡은 방범 카메라", kind: "물건", text: "3층 복도 천장의 옛 방범 카메라. 시범 사업과 상관없는 학교 장비다. 12시험실 앞문의 유리창을 비스듬히 찍고 있다." },
    C2: { title: "12시험실의 돔 카메라", kind: "물건", text: "천장의 검은 반구. 렌즈 둘레에 작은 보조등이 빙 둘러 박혀 있다. 9번 자리 바로 위에 달려 있다." },
    C3: { title: "12시험실 좌석표", kind: "문서", text: "교탁의 좌석표. 9번 표나래, 17번 문태윤." },
    S1: { title: "모현주의 진술: 아무것도 들여오지 않았다", kind: "진술", who: "모현주", text: "\"그 학생은 아무것도 안 들여왔어요. 제가 금속 탐지기를 직접 댔어요. 안경도 안 썼고, 귀에도 아무것도 없었어요.\"" },
    S2: { title: "모현주의 진술: 천장과 시계", kind: "진술", who: "모현주", text: "\"시험 중에 천장 쪽과 손목시계를 자주 봤어요. 막히면 그러는 애들이 있어서 그러려니 했죠.\"" },
    S3: { title: "모현주의 진술: 불빛은 없었다", kind: "진술", who: "모현주", text: "\"불빛요? 아뇨, 시험 내내 그런 건 못 봤어요. 천장 카메라는 그냥 까만 반구였어요.\"" },
    F1: { title: "17번 자리에서 본 천장", kind: "물건", text: "태윤의 자리에 앉아 고개를 들면, 앞사람의 머리 위로 돔 카메라가 가리는 것 없이 정면에 보인다." },
    F2: { title: "가려지는 자리", kind: "물건", text: "감독관이 17번 책상 앞 통로에 서면 어깨가 돔 카메라를 가린다. 교탁 옆이나 뒷문 쪽에서는 가리지 않는다." },
    D1: { title: "깜빡임은 정답과 같다", kind: "기록", at: signalAt(10), text: "복도 카메라에 찍힌 앞문 유리창의 번쩍임. 4분마다 한 차례씩 번쩍였고, 그 횟수가 수학 10~17번의 정답 번호와 같다. 14번 자리만 네 번이다(정답 ②)." },
    P1: { title: "표나래의 문제지", kind: "문서", noPhoto: true, text: "표나래가 찍어 보낸 수학 문제지의 14번. 조건이 세 줄이다: (가), (나), (다)." },
    P2: { title: "표나래의 진술: 사인펜", kind: "진술", who: "표나래", text: "\"저는 풀 때 컴퓨터용 사인펜을 문제지에 올려놓고 줄 따라 내리면서 읽어요. 14번은 금방 풀어서, 펜을 올려 둔 채로 답안지에 옮겼을 거예요.\"" },
    G1: { title: "사인펜이 가린 줄", kind: "기록", at: at(THU, 11, 31), noPhoto: true, text: "11시 31분의 12시험실 정지 화면. 9번 책상의 문제지 위에 사인펜이 놓여 14번의 (나) 줄을 덮고 있다." },
    G2: { title: "탁서진의 풀이", kind: "진술", who: "탁서진", text: "\"(나)를 빼면 x가 2와 4 둘 다 남아요. 합이 6, ④죠. ④는 (나) 줄이 가려진 문제지를 읽고 푼 쪽의 답이에요.\"" },
    L1: { title: "하지온의 설명", kind: "진술", who: "하지온", text: "\"근적외선을 눈에 보이는 빛으로 바꾸는 입자를 렌즈에 입힌 거예요. 금속도 전자 부품도 없고요.\"" },
    L2: { title: "사라진 시제품", kind: "문서", text: "루미온 랩의 분실 신고 접수증. 콘택트렌즈 시제품 NIR-07 한 벌, 분실 추정일 8월 21일." },
    E1: { title: "렌즈 너머의 리모컨", kind: "물건", text: "버튼이 눌린 리모컨. 맨눈에는 아무것도 보이지 않고, 견본 렌즈 너머로는 앞쪽 끝에 붉은 점이 켜진다." },
    E2: { title: "렌즈 너머의 카메라", kind: "물건", text: "야간 모드의 돔 카메라. 맨눈에는 검은 반구이고, 견본 렌즈 너머로는 렌즈 둘레의 보조등이 붉은 고리로 빛난다." },
    I1: { title: "눈이 좋은데 렌즈를 꼈다", kind: "추론", text: "태윤의 시력은 1.5다. 그런데 책상에는 렌즈 통이 있다. 잘 보려고 낀 렌즈가 아니다. 다른 것을 보려고 낀 렌즈다." },
    I2: { title: "보이지 않은 빛", kind: "추론", text: "보조등의 빛은 사람 눈에 보이지 않고, 감독관은 시험 내내 불빛을 보지 못했다. 빛이 없었다는 말이 아니다. 보이지 않았다는 말이다." },
    I3: { title: "카메라 아래의 문제지", kind: "추론", text: "돔 카메라는 9번 자리 바로 위에 있고, 9번은 표나래다. 카메라가 가장 또렷이 내려다본 것은 표나래의 문제지다." },
    I4: { title: "시계로 문제 번호를 알았다", kind: "추론", text: "깜빡임은 4분마다 왔고, 태윤의 시계에는 네 칸마다 점이 찍혀 있다. 몇 번째 4분인지를 알면 몇 번 문제인지도 안다." },
    I5: { title: "감시 장비는 아무도 살피지 않았다", kind: "추론", text: "일곱 겹은 수험생이 들여오는 것과 누군가 몰래 달아 둔 것을 막는다. 여섯째 겹인 카메라는 원래 있어야 하는 것이라 조사에서 빠졌다." },
  },
  links: {
    I1: { from: ["T3", "T4"], rel: "contra" },
    I2: { from: ["M4", "S3"], rel: "same", alt: [{ from: ["M4", "S1"], rel: "same" }] },
    I3: { from: ["C2", "C3"], rel: "same" },
    I4: { from: ["D1", "T5"], rel: "same", alt: [{ from: ["D1", "S2"], rel: "same" }] },
    I5: { from: ["N2", "M6"], rel: "contra" },
  },
  misses: [
    { pair: ["N1", "N3"], text: "기사와 자수 글은 어긋난다. 그것이 이 취재의 출발점이다. 어느 쪽이 맞는지는 다른 카드가 말해 준다." },
    { pair: ["N1", "N2"], text: "기사는 보도자료를 받아 쓴 것이다. 그 사이에는 틈이 없다. 그것이 문제였다." },
    { pair: ["W1", "A1"], text: "댓글과 통계는 같은 쪽을 가리킨다. 하지만 둘을 이어서 새로 알게 되는 것은 없다. 통계 하나로 충분하다." },
    { pair: ["T2", "A1"], text: "가채점표와 통계. 둘을 한 문장으로 묶는 곳은 원고지 ①이다." },
    { pair: ["S1", "T1"], text: "감독관은 아무것도 들여오지 않았다고 하고, 태윤은 답을 받았다고 한다. 둘 다 맞는 말일 수 있다. 그 방에 원래 있던 것을 살펴본다." },
    { pair: ["S2", "T5"], text: "시계를 자주 봤다는 말과 그 시계. 무엇을 재려고 봤는지는 깜빡임의 간격이 말해 준다." },
    { pair: ["E1", "E2"], text: "리모컨과 카메라. 같은 빛이다. 이미 눈으로 확인했다." },
    { pair: ["G1", "P2"], text: "정지 화면과 나래의 말은 같은 것을 말한다. 그 줄이 답을 어떻게 바꾸는지는 수학 강사가 말해 준다." },
    { pair: ["C1", "C2"], text: "두 카메라는 서로 다른 장비다. 낡은 쪽이 새것을 찍었다. 무엇이 찍혔는지는 녹화기에서 본다." },
  ],
  deductions: [
    {
      id: "true", no: "①", title: "하나 빼고", when: { evidence: ["T2"] }, wrongMinutes: 20,
      parts: ["‘하나 빼고 다 받았다’는 말은 사실이다. ", { slot: "own" }, "에는 14번 하나만 ④로 틀려 있고, ", { slot: "group" }, "."],
      slots: {
        own: { label: "누구의 답", accept: { T2: "태윤의 가채점표" }, near: { T1: "인정한 것은 말일 뿐이다. 말보다 먼저 적어 둔 것을 넣는다.", N3: "글은 주장이다. 그 주장을 뒷받침하는 것을 넣는다.", W1: "댓글은 남의 이야기다. 태윤 자신의 답을 넣는다." }, miss: "여기에는 태윤이 실제로 적어 낸 답이 들어간다." },
        group: { label: "혼자가 아니다", accept: { A1: "같은 문제를 같은 답으로 틀린 수험생이 시범 지구에만 넷 몰려 있다" }, near: { W1: "댓글은 떠도는 말이다. 숫자로 된 자료를 넣는다. 복합기의 오답 통계에서 한곳에 몰린 줄을 찾는다.", T1: "태윤의 말은 태윤 한 사람의 이야기다.", N2: "보도자료는 반대쪽 주장이다." }, miss: "여기에는 같은 오답이 한곳에 몰려 있다는 숫자가 들어간다." },
      },
      effect: { flags: ["ded_true"] },
    },
    {
      id: "method", no: "②", title: "방법의 사슬", when: { evidence: ["M4"] }, wrongMinutes: 20,
      parts: ["누군가 ", { slot: "hack" }, " 12시험실의 카메라를 야간 모드로 바꿨다. 카메라는 ", { slot: "read" }, "를 읽었고, 바깥에서 푼 답은 ", { slot: "blink" }, " 시험실에 전해졌다. 그 빛은 ", { slot: "lens" }, " 눈에만 보였다. 어느 문제의 답인지는 ", { slot: "clock" }, ". 14번 하나가 틀린 것은 ", { slot: "line" }, " 때문이다."],
      slots: {
        hack: { label: "누가 바꿨나", accept: { M5: "계약이 끝난 유지보수 업체 계정으로 들어와 원격으로" }, near: { M1: "이 카드는 화면이 흑백이었다는 것까지만 말해 준다. 누가 그렇게 바꿨는지를 넣는다.", M3: "주무관은 보고도 알리지 않았을 뿐이다. 바꾼 사람은 따로 있다.", M4: "이 카드는 야간 모드가 무엇인지까지만 말해 준다. 누가 바꿨는지를 넣는다.", M6: "조사에서 빠졌다는 것은 틈이다. 그 틈으로 누가 들어왔는지를 넣는다." }, miss: "여기에는 카메라의 설정을 누가 어떻게 바꿨는지가 들어간다." },
        read: { label: "무엇을 읽었나", accept: { I3: "바로 아래 9번 자리, 표나래의 문제지" }, near: { C2: "이 카드는 카메라가 어디에 달렸는지까지만 말해 준다. 그 아래에 누가 앉았는지와 이어야 한다. 좌석표와 '같다'로 잇는다.", C3: "좌석표만으로는 모자라다. 카메라가 달린 자리와 이어야 한다.", P1: "문제지는 읽힌 것이다. 왜 하필 그 문제지였는지를 말해 주는 추론 쪽지를 넣는다.", T2: "태윤의 답은 받은 것이다. 카메라가 읽은 것은 남의 문제지다." }, miss: "여기에는 카메라가 누구의 문제지를 읽었는지 밝힌 추론 쪽지가 들어간다." },
        blink: { label: "무엇으로 알렸나", accept: { D1: "보조등이 답 번호만큼 깜빡이는 것으로" }, near: { M4: "이 카드는 보조등이 무엇인지까지만 말해 준다. 그 보조등이 답을 알렸다는 기록을 넣는다.", C1: "낡은 카메라는 찍은 쪽이다. 거기에 찍힌 것을 넣는다.", E2: "이 카드는 '누가 보았나' 칸에 들어간다." }, miss: "여기에는 답이 어떻게 시험실 안으로 들어왔는지 보여 주는 기록이 들어간다." },
        lens: { label: "누가 보았나", accept: { E2: "적외선을 보는 렌즈를 낀", E1: "적외선을 보는 렌즈를 낀" }, near: { I1: "이 쪽지는 렌즈를 꼈다는 것까지만 말해 준다. 그 렌즈로 무엇이 보이는지 직접 확인한 것을 넣는다.", T3: "빈 렌즈 통일 뿐이다. 그 렌즈 너머로 직접 본 것을 넣는다.", L1: "설명은 말일 뿐이다. 눈으로 확인한 것을 넣는다.", I2: "이 쪽지는 빛이 보이지 않았다는 것까지만 말해 준다. 누구에게는 보였는지를 넣는다.", S3: "감독관은 보지 못한 쪽이다." }, miss: "여기에는 그 빛이 누구의 눈에 보였는지 확인한 것이 들어간다." },
        clock: { label: "어느 문제인지", accept: { I4: "손목시계의 시각으로 알았다" }, near: { T5: "시계만으로는 모자라다. 깜빡임의 간격과 이어야 한다. 「깜빡임은 정답과 같다」와 '같다'로 잇는다.", S2: "감독관이 본 버릇일 뿐이다. 깜빡임의 간격과 이어야 한다.", D1: "이 카드는 '무엇으로 알렸나' 칸에 들어간다." }, miss: "여기에는 깜빡임이 몇 번 문제의 답인지 어떻게 알았는지 밝힌 추론 쪽지가 들어간다." },
        line: { label: "왜 하나가 틀렸나", accept: { G2: "사인펜에 가려진 (나) 줄을 빼고 풀었기" }, near: { G1: "이 카드는 어느 줄이 가려졌는지까지만 말해 준다. 그 줄을 빼면 답이 어떻게 되는지를 넣는다. 탁서진에게 내민다.", P2: "이 카드는 펜을 올려 두는 버릇까지만 말해 준다. 그 줄을 빼면 답이 어떻게 되는지를 넣는다.", T2: "틀린 답 그 자체다. 틀린 까닭을 넣는다." }, miss: "여기에는 14번의 답이 왜 ④가 됐는지 밝힌 것이 들어간다." },
      },
      effect: { flags: ["ded_method"] },
    },
  ],
  timeline: {
    from: at(THU, 8), to: at(THU, 12, 30),
    blocks: [{ from: at(THU, 8, 40), to: at(THU, 10), label: "1교시 국어" }, { from: at(THU, 10, 30), to: at(THU, 12, 10), label: "2교시 수학" }],
    bands: [], marks: [{ at: at(THU, 8, 10), label: "입실 검색" }, { at: signalAt(14), label: "14번의 시각", when: { evidence: ["D1"] } }],
  },

  people: [
    { id: "yeom", npc: "yeom", where: "일간 온새 편집국 데스크.", when: null, lines: ["\"네 기사다. 네가 확인해 와.\""] },
    { id: "taeyun", npc: "taeyun", where: "중계동 한빛빌라 302호.", when: { any: [{ flags: ["know_taeyun"] }, { talked: "taeyun" }] },
      lines: ["닉네임 '하나틀림'. 자수 글을 쓴 재수생.",
        { text: "시험장은 새솔고 12시험실, 17번 자리.", when: { flags: ["know_room"] } },
        { text: "시력이 1.5인데 책상에 렌즈 통이 있다.", when: { evidence: ["I1"] } },
        { text: "방법은 끝까지 말하지 않는다. \"말하면 내년에 누가 또 써먹어요.\"", when: { talked: "taeyun" } }] },
    { id: "pyeon", npc: "pyeon", where: "새솔고 1층 행정실.", when: { any: [{ talked: "pyeon" }, { evidence: ["M2"] }] },
      lines: ["시험 날 시험실 CCTV 시범 관제를 맡았다.", { text: "흑백 화면을 보고도 윗선에 알리지 않았다. 그 점을 짚자 협조하기 시작했다.", when: { flags: ["pyeon_helps"] } }] },
    { id: "mo", npc: "mo", where: "새솔고 3층 12시험실.", when: { any: [{ talked: "mo" }, { talked: "pyeon" }] }, lines: ["12시험실의 감독관. 다른 학교 교사.", { text: "주로 교탁 옆에 서 있었고, 통로는 교시마다 한두 번 돌았다.", when: { evidence: ["F2"] } }] },
    { id: "narae", npc: "narae", where: "전화로 연락한다 (C: 연락처).", when: { any: [{ evidence: ["C3"] }, { flags: ["narae_ok"] }] },
      lines: ["고3. 12시험실 9번 자리. 돔 카메라 바로 아래.", { text: "아무것도 모른 채 문제지를 읽혔다. 자기 답은 ②였다.", when: { evidence: ["I3"] } }] },
    { id: "tak", npc: "tak", where: "전화로 연락한다 (C: 연락처).", when: null, lines: ["수학 강사. 일간 온새 입시면 자문위원."] },
    { id: "labhead", npc: "labhead", where: "공릉동 창업보육관 204호 「루미온 랩」.", when: { any: [{ flags: ["know_lab"] }, { talked: "labhead" }] }, lines: ["보이지 않는 빛을 보는 렌즈를 만든다.", { text: "여름에 시제품 NIR-07 한 벌을 잃어버렸다.", when: { evidence: ["L2"] } }] },
    { id: "eungyeol", name: "소은결", role: "재수생 · 태윤의 친구", where: "만나지 않았다.", when: { talked: "taeyun" }, lines: ["적발된 일곱 명 가운데 한 사람. 꺼 둔 전자시계 하나 때문에 시험이 무효 처리됐다. 태윤은 그가 아무것도 하지 않았다고 한다."] },
  ],
  laws: { note: "받아 쓴 것은 확인한 것이 아니다", known: [] },
  items: {
    lens: { title: "견본 렌즈", tool: "lens", key: "F", hint: "유리판에 끼운 NIR 시제품. 눈앞에 대고 본다" },
  },
  inspects: {},
  triggers: [
    { id: "printout", when: { flags: ["know_printout"] }, caption: ["복합기 받침에 팩스 몇 장이 그대로 있다.", "노트북에는 어젯밤의 그 글이 떠 있다."], effect: {} },
    { id: "invited", when: { flags: ["know_taeyun"] }, caption: ["답장이 왔다. 중계동 한빛빌라 302호.", "엘리베이터를 타면 약도가 펼쳐진다."], effect: {} },
    { id: "true", when: { flags: ["ded_true"] }, caption: ["글은 사실이다. 그렇다면 내 기사가 틀렸다.", "남은 물음은 하나다. 일곱 겹을 어떻게 뚫었나."], effect: {} },
    { id: "pyeon", when: { flags: ["pyeon_helps"] }, caption: ["편도식이 메모지를 떼어 서랍에 넣는다.", "\"…물어보세요. 아는 건 말씀드리겠습니다.\""], effect: {} },
    { id: "night", when: { flags: ["night_on"] }, caption: ["편도식이 관제 화면에서 12시험실을 고른다. 화면이 흑백으로 바뀐다.", "\"켰습니다. 3층입니다.\""], effect: {} },
    { id: "lab", when: { flags: ["know_lab"] }, caption: ["공릉동, 대학 창업보육관. 견학은 평일 낮에 받는다.", "약도에 한 곳이 더 생겼다."], effect: {} },
    { id: "lens", when: { flags: ["got_lens"] }, caption: ["손바닥만 한 유리판. 가운데에 렌즈 한 알이 끼워져 있다.", "F를 누르면 눈앞에 댄다. 시험대의 리모컨부터 본다."], effect: {} },
    { id: "method", when: { flags: ["ded_method"] }, caption: ["여섯 칸이 다 찼다. 사슬이 이어졌다.", "그날의 2교시를 처음부터 다시 본다. 12시험실로 간다."], effect: {}, goto: { site: "oq_floor3", unless: "oq_floor3", card: ["「부정행위」", "목요일 2교시 · 새솔고 12시험실"] } },
    { id: "replay", site: "oq_floor3", when: { flags: ["ded_method"], notFlags: ["replay_done"] }, cine: "replay" },
  ],
  // 재현 장면: 12시험실의 그날 2교시. 엔진이 차례로 보여 준다 (site/engine.js의 playCine).
  cines: {
    replay: {
      show: ["replay_people", "replay_sheets", "door_front_closed"], hide: ["door_front_open", "sup_front", "sup_back", "sup_aisle"], hideNpcs: true,
      steps: [
        { fade: "in", at: "view_wide", look: "spot_seatchart", clock: "목요일 오전 11시 31분 · 2교시 수학", caption: ["지난 목요일, 2교시 수학. 12시험실의 스물네 명.", "수험생은 아무것도 들여오지 않았다. 일곱 겹은 모두 제 역할을 했다."] },
        { at: "view_front", look: "spot_dome", caption: ["그런데 아침 8시 38분, 누군가 바깥에서 이 카메라의 설정을 바꿨다.", "감시하는 장비는 아무도 살피지 않았다."] },
        { at: "view_seat_dome", look: "spot_seat_narae", filter: "cctv", clock: "CAM 12 · 11:31:40 · NIGHT", caption: ["카메라는 바로 아래 9번 자리, 표나래의 문제지를 읽는다. 14번.", "사인펜이 (나) 줄 위에 놓여 있다. 카메라에는 그 줄이 보이지 않는다."] },
        { at: "view_seat_dome", look: "spot_seat_narae", filter: "cctv", clock: "CAM 12 · 11:31:52 · NIGHT", caption: ["바깥의 기계가 푼다. (가)와 (다)만으로. x는 2와 4. 합은 6.", "기계가 낸 답은 ④. 정답은 ②였다."] },
        { at: "view_seat_taeyun", look: "spot_dome", filter: "lens", clock: "목요일 오전 11시 32분", blink: 4, caption: ["11시 32분. 열네 번째 4분.", "보조등이 네 번 깜빡인다. 렌즈를 낀 눈에만 보인다."] },
        { at: "view_front", look: "spot_seat_taeyun", caption: ["감독관의 눈에는 아무 일도 없다. 천장을 한 번 올려다본 수험생이 있을 뿐이다.", "태윤은 손목시계를 보고, 14번에 ④를 칠한다."] },
        { at: "view_old_cam", look: "spot_door_glass", filter: "cctv", clock: "복도 1 · 11:32:04", blink: 4, glint: "spot_door_glass", glintSize: 0.5, caption: ["복도의 낡은 방범 카메라만이, 앞문 유리창에 비친 그 깜빡임을 찍고 있었다.", "같은 답이 그날 시범 지구의 네 사람에게 갔다. 네 사람 모두 14번을 ④로 틀렸다."] },
        { fade: "out", card: ["감시 카메라가 빛으로 답을 알렸고,", "그 빛은 사람 눈에만 보이지 않았다.", "「부정행위」 끝"] },
      ],
      effect: { flags: ["replay_done", "onequestion_done"] }, // onequestion_done: 본 게임의 지도가 "취재를 마쳤다"로 읽는다 (ui/fieldwork.js)
    },
  },
  keysNote: "살펴보고, 대화하고, 장소를 옮기는 데에는 게임 속 시간이 든다. 이 사건에는 제한 시간이 없다. N: 노트북 · C: 연락처 · F: 견본 렌즈.",
};

CASE.cast = CAST;
CASE.allSpots = SITES.flatMap((s) => s.spots);

// 장소 하나의 정의 = 사건이 함께 쓰는 것 + 그 장소의 것
const blockoutOf = (key) => `/assets/3d/sites/oq_${key}_blockout.glb`;
// 사실화한 공간과 구운 조명. range는 tools/3d/build_onequestion_real.py의 BAKE와 같아야 한다.
const lightmapOf = (key, more = {}) => ({
  meshes: ["static"], exposure: 1.0, nightGain: 0.35, ...more,
  maps: Object.fromEntries(["lamp", "sky", "sun"].map((k) => [k, { url: `/assets/3d/sites/oq_${key}_lm_${k}.jpg`, range: k === "sun" ? 0.45 : 0.8, ...(more.gain?.[k] ? { gain: more.gain[k] } : {}) }])),
});
// 다섯 공간 모두 사실화했다. probes: 가구와 인물이 받을 빛을 찍는 자리(3층은 시험실과 복도가 따로다).
const REAL = {
  newsroom: lightmapOf("newsroom", { exposure: 1.0, gain: { lamp: 2.1, sky: 1.3 } }),
  taeyun: lightmapOf("taeyun", { exposure: 1.0, gain: { lamp: 1.6, sky: 1.6 } }),
  admin: lightmapOf("admin", { exposure: 1.0, gain: { lamp: 1.6 } }),
  floor3: lightmapOf("floor3", { exposure: 1.0, gain: { lamp: 1.6 }, probes: [{ at: [0, 1.4, 0] }, { at: [0, 1.4, -5.0], box: [-7.7, -6.4, 7.7, -3.72] }] }),
  lab: lightmapOf("lab", { exposure: 1.0, gain: { lamp: 1.6 } }),
};
export const ONEQ_SITES = Object.fromEntries(SITES.map((s) => [s.id, {
  ...CASE, ...s,
  nodes: { ...CASE.nodes, ...(s.nodes || {}) },
  model: REAL[s.key] ? `/assets/3d/sites/oq_${s.key}.glb` : null, blockout: blockoutOf(s.key),
  ...(REAL[s.key] ? { lightmap: REAL[s.key] } : {}),
  start: { ...CASE.start, spawn: s.spawn },
}]));
export const ONEQ = { id: "onequestion", title: CASE.caseTitle, first: "oq_newsroom", sites: SITES.map((s) => s.id), def: CASE };
