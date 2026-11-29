// 「부정행위」 — 게임이 정답을 알려 주지 않는 추리 어드벤처 (docs/intent/one-question-no-answer-deduction.md, docs/roadmap/scenario-one-question.md)
// 알아낼 것은 여섯 가지 의문으로 처음부터 준다. 방법은 주지 않는다: 무엇을 해 보라는 말이 화면 어디에도 없다.
// 카드와 조사점의 글은 본 것만 적는다(결론은 적지 않는다). 연결을 채점하지 않고, 추리 쪽지가 저절로 생기지도 않는다.
// 기록(통계, 영상, 정지 화면)에서 플레이어가 짚고 센 것은 맞든 틀리든 '내 메모'로만 카드에 남는다.
// 숨은 반응: 조건(도구, 시각, 불, 앉은 자리, 가진 카드)이 맞아야 드러나는 것들. 표시도 안내도 없다.
// 끝: 추리 노트에 자기 말로 한 번 써서 낸다(report). LLM이 숨은 진상(report.truth)과 견주어 평가하고, 결말이 갈린 뒤 진상을 보여 준다.
// 다섯 공간(편집국, 태윤의 방, 새솔고 행정실, 3층 복도와 12시험실, 「루미온 랩」)이 한 사건의 상태를 함께 쓴다.
// 자리는 glb 안의 이름에서 읽는다(tools/3d/onequestion_layout.py). 여기에는 내용과 규칙만 적는다.
// 인물·학교·연구실·기관·언론사·누리집·시험 문항은 모두 허구다. 시각은 분 단위, 0 = 금요일 0시. 시험은 목요일, 게임은 그다음 월요일 아침에 시작한다.

const THU = -1440, SUN = 2880, MON = 4320;
const at = (day, h, m = 0) => day + h * 60 + m;
const CIRCLED = "①②③④⑤";

// ── 그날의 수학 (2교시 10:30~12:10, 선택형 20문항) ──
// n번의 답은 10시 36분에서 4분씩 n번 지난 시각에 깜빡였다: 1번 10:40 … 14번 11:32 … 20번 11:56.
export const MATH_KEY = { 1: 2, 2: 5, 3: 1, 4: 3, 5: 4, 6: 1, 7: 5, 8: 2, 9: 3, 10: 5, 11: 3, 12: 1, 13: 4, 14: 2, 15: 5, 16: 3, 17: 1, 18: 2, 19: 4, 20: 3 };
const SENT = { ...MATH_KEY, 14: 4 }; // 기계가 보낸 답: 14번만 다르다
const SIGNAL_START = at(THU, 10, 36), SIGNAL_EVERY = 4;
export const signalAt = (q) => SIGNAL_START + SIGNAL_EVERY * q;
const answerLine = (key) => Object.keys(key).map((q) => `${q}${CIRCLED[key[q] - 1]}`).join(" ");
const Q14 = [
  { id: "stem", text: "14. 다음 조건을 모두 만족시키는 실수 x의 값의 합은? [4점]" },
  { id: "ga", text: "(가) x는 방정식 x² − 6x + 8 = 0의 해이다." },
  { id: "na", text: "(나) x < 3" },
  { id: "da", text: "(다) x는 정수이다." },
  { id: "opts", text: "① 1    ② 2    ③ 4    ④ 6    ⑤ 8" },
];

// ── 노트북: 「오름」, 국가시험원, 내 기사, 「루미온 랩」 ──
// 글과 댓글은 어느 것이든 오려 둘 수 있다(clip). 무엇이 쓸모 있는지는 게임이 말하지 않는다.
// effect: 그 쪽을 처음 읽었을 때 일어나는 일(약도에 장소가 생긴다).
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
      blocks: [
        { id: "h", t: "h", text: "하나 빼고 다 받았습니다" },
        { id: "m", t: "meta", text: "하나틀림 · 11월 15일 23:40 · 조회 88,214 · 추천 2,031 · 신고 417" },
        { id: "p1", t: "p", text: "하나 빼고 다 받았습니다. 수학 스무 문제의 답을 시험 중에 받았습니다. 그 가운데 하나가 틀린 답이었고, 그래서 저는 수학에서 한 문제를 틀렸습니다. 14번입니다.", clip: { card: "N3" } },
        { id: "p2", t: "p", text: "잡힌 일곱 명 가운데 한 명은 아무것도 하지 않았습니다. 부정행위를 한 것은 접니다. 저 말고도 더 있습니다. 방법은 적지 않겠습니다. 적으면 내년에 누군가 또 써먹습니다.", clip: { card: "N3" } },
        { id: "p3", t: "p", text: "기사에는 전부 잡았다고 나왔습니다. 아닙니다.", clip: { card: "N3" } },
        { id: "c1", t: "comment", who: "재수는한번만", text: "주작. 올해 금속 탐지에 전파 감시에 CCTV까지 달았는데 뭘로 받음. 일곱 겹이라며.", clip: { card: "WC1" } },
        { id: "c2", t: "comment", who: "노원고3", text: "…나 아는 애도 수학 14번 하나 틀렸는데 ④ 찍었다더라. 걔 9월 모의평가 때 3등급이었음.", clip: { card: "WC2" } },
        { id: "c3", t: "comment", who: "중계동주민", text: "은행사거리 쪽에 14번 하나만 ④로 틀린 애가 왜 이렇게 많냐. 우리 학원에만 둘.", clip: { card: "WC3" } },
        { id: "c4", t: "comment", who: "수학은암기", text: "14번 ④는 조건 한 줄 안 읽으면 나오는 답임. 전국에 널렸음. 그걸로 뭘 증명함?", clip: { card: "WC4" } },
        { id: "l1", t: "link", text: "하나틀림에게 쪽지 보내기", to: "oreum_dm" },
        { id: "l2", t: "link", text: "관련 기사: 일간 온새 「부정행위 7건, 사전에 전원 적발」", to: "onsae_article" },
      ],
    },
    oreum_dm: {
      site: "oreum", address: "오름 › 쪽지함", title: "쪽지함: 하나틀림", date: "11월 16일 08:12", unlisted: true,
      effect: { flags: ["know_taeyun"] },
      blocks: [
        { id: "h", t: "h", text: "쪽지함" },
        { id: "m", t: "meta", text: "보낸 쪽지 · 11월 16일 07:55 → 하나틀림" },
        { id: "p1", t: "p", text: "일간 온새 사회부 기자입니다. '전원 적발' 기사를 쓴 사람입니다. 글이 사실이라면 제 기사가 틀린 것입니다. 만나서 이야기를 듣고 싶습니다.", clip: { card: "W2" } },
        { id: "m2", t: "meta", text: "받은 쪽지 · 11월 16일 08:12 ← 하나틀림" },
        { id: "p2", t: "p", text: "기사 쓴 분이면 오세요. 중계동 한빛빌라 302호. 낮에는 집에 있습니다. 방법은 안 물으셨으면 좋겠습니다. 문태윤.", clip: { card: "W2" } },
      ],
    },
    onsae_article: {
      site: "onsae", address: "일간 온새 › 사회", title: "부정행위 7건, 사전에 전원 적발… '일곱 겹' 통했다", date: "11월 12일 19:10",
      keys: ["전원 적발", "일간 온새", "부정행위", "일곱 겹"], snippet: "국가시험원은 올해 처음 도입한 일곱 겹의 방지 대책으로 부정행위 시도 7건을 모두 적발했다고 밝혔다.",
      blocks: [
        { id: "h", t: "h", text: "부정행위 7건, 사전에 전원 적발… '일곱 겹' 통했다" },
        { id: "m", t: "meta", text: "사회부 · 입력 11월 12일 19:10" },
        { id: "p1", t: "p", text: "국가시험원은 12일 치른 대학수학능력시험에서 부정행위 시도 7건을 모두 적발했다고 밝혔다. 올해 처음 도입한 '일곱 겹의 방지 대책'이 통했다는 설명이다.", clip: { card: "N1" } },
        { id: "p2", t: "p", text: "금하윤 대변인은 \"전자기기를 지닌 수험생은 부정행위에 이르기 전에 전원 적발됐다\"고 말했다.", clip: { card: "N1" } },
        { id: "l", t: "link", text: "국가시험원 보도자료 원문", to: "nea_press" },
      ],
    },
    nea_press: {
      site: "nea", address: "국가시험원 › 알림 › 보도자료", title: "대학수학능력시험 시행 결과: 부정행위 7건 전원 적발", date: "11월 12일 18:00",
      keys: ["보도자료", "국가시험원", "일곱 겹", "방지 대책", "시행 결과"], snippet: "일곱 겹의 방지 대책으로 부정행위 시도 7건을 모두 적발하였습니다.",
      blocks: [
        { id: "h", t: "h", text: "대학수학능력시험 시행 결과: 부정행위 7건 전원 적발" },
        { id: "m", t: "meta", text: "보도자료 · 11월 12일 18:00 배포" },
        { id: "p1", t: "p", text: "① 시험 전후 시험실 전수 조사와 봉인 ② 입실 시 금속 탐지 ③ 시험 시간 중 전파 감시 ④ 안경·소지품 검사 ⑤ 지급 필기구와 문답지 수량 관리 ⑥ 시험실 CCTV 감시(서울 북부 지구 시범) ⑦ 출입 기록과 봉인 시각 관리.", clip: { card: "N2" } },
        { id: "p2", t: "p", text: "입실 검색에서 6명, 1교시 중 소지품 재확인에서 1명을 적발하였습니다. 시험 시간 중 전파 이상은 0건입니다.", clip: { card: "W7" } },
        { id: "l", t: "link", text: "자료실: 수학 영역 정답", to: "nea_key" },
        { id: "l2", t: "link", text: "알림: 커뮤니티 게시글에 대한 입장", to: "nea_deny" },
      ],
    },
    nea_deny: {
      site: "nea", address: "국가시험원 › 알림 › 해명", title: "커뮤니티 게시글에 대한 입장", date: "11월 16일 07:30",
      keys: ["해명", "허위", "수사 의뢰", "입장"], snippet: "근거 없는 글입니다. 수사 의뢰를 검토하고 있습니다.",
      blocks: [
        { id: "h", t: "h", text: "커뮤니티 게시글에 대한 입장" },
        { id: "m", t: "meta", text: "해명 · 11월 16일 07:30 · 대변인 금하윤" },
        { id: "p1", t: "p", text: "일부 커뮤니티에 올라온 '시험 중에 답을 받았다'는 글은 근거가 없습니다. 올해 시험실에는 수험생이 아무것도 들여올 수 없었고, 시험 전후 전수 조사에서도 숨겨 둔 장치는 나오지 않았습니다.", clip: { card: "W8" } },
        { id: "p2", t: "p", text: "허위 글로 수험생을 불안하게 하는 행위에 대해 수사 의뢰를 검토하고 있습니다.", clip: { card: "W8" } },
      ],
    },
    nea_key: {
      site: "nea", address: "국가시험원 › 자료실 › 정답", title: "수학 영역 정답", date: "11월 12일 20:00",
      keys: ["정답", "수학", "정답표", "14번"], snippet: "수학 영역 선택형 20문항의 정답을 공개합니다.",
      blocks: [
        { id: "h", t: "h", text: "수학 영역 정답" },
        { id: "m", t: "meta", text: "자료실 · 11월 12일 20:00 · 2교시 10:30~12:10" },
        { id: "k", t: "keyrow", text: "선택형 1~20번", key: MATH_KEY, clip: { card: "K1" } },
      ],
    },
    lumion_home: {
      site: "lumion", address: "루미온 랩 › 연구", title: "루미온 랩: 보이지 않는 빛을 보는 렌즈", date: "9월 2일", hidden: true,
      keys: ["루미온", "LUMION", "NIR-07", "NIR07"], snippet: "근적외선을 눈에 보이는 빛으로 바꿔 주는 콘택트렌즈 시제품 NIR 시리즈.",
      effect: { flags: ["know_lab"] },
      blocks: [
        { id: "h", t: "h", text: "보이지 않는 빛을 보는 렌즈" },
        { id: "m", t: "meta", text: "한울과학기술대 창업보육관 204호 · 대학 창업 연구실 「루미온 랩」" },
        { id: "p1", t: "p", text: "시제품 NIR 시리즈는 근적외선을 눈에 보이는 빛으로 바꿔 주는 입자를 콘택트렌즈에 입힌 것입니다. 이 렌즈를 끼면 리모컨이나 방범 카메라의 적외선 불빛이 붉은 점으로 보입니다.", clip: { card: "W3" } },
        { id: "p2", t: "p", text: "야간 작업과 시력 보조를 위한 연구이며, 시제품은 판매하지 않습니다. 견학은 평일 낮에 받습니다.", clip: { card: "W3" } },
        { id: "f", t: "foot", text: "연구책임자 하지온 · 서울 노원구 공릉동" },
      ],
    },
  },
};

// ── 채점 부서 취재원이 보낸 오답 통계 ──
// 짚은 줄은 채점하지 않는다. "적어 둔다"를 누르면 짚은 줄이 A1 카드의 내 메모가 된다 (memo).
const row = (id, area, code, miss, pick) => ({ id, area, code, score: 96, miss: `${miss}번`, pick: CIRCLED[pick - 1], right: CIRCLED[MATH_KEY[miss] - 1] });
const STATS = {
  title: "수학 1문항 오답자 통계", source: "국가시험원 채점 부서 취재원이 보낸 출력본 · 전국 표본 · 한 문제만 틀린 수험생", skin: "paper",
  prompt: "수학을 한 문제만 틀린 수험생 스물여섯 명. 줄을 짚어 두고 수첩에 옮겨 적을 수 있다.",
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
  memo: { card: "A1", cols: ["area", "miss", "pick"] },
};

// ── 복도의 낡은 방범 카메라 영상 ──
// 번쩍임을 세어 띠에 찍는 것은 플레이어다. 띠는 채점하지 않는다. 정답표(K1)를 오려 두었으면 띠를 그 옆에 대어 볼 수 있다.
const BLINK = {
  title: "3층 복도 방범 카메라", source: "새솔고 행정실 녹화기 · 옛 방범 장비 · 목요일 녹화는 11:12~11:48만 남아 있다", subject: "수학 (2교시 10:30~12:10)",
  prompt: "12시험실 앞문이 찍힌 영상. 본 것은 아래 띠에 적어 둘 수 있다.",
  from: at(THU, 11, 12), to: at(THU, 11, 48), every: SIGNAL_EVERY,
  bursts: [10, 11, 12, 13, 14, 15, 16, 17].map((q) => ({ at: signalAt(q), n: SENT[q] })), // 10번부터 17번까지 여덟 번
  key: MATH_KEY, keyCard: "K1",
  memo: { card: "D1" },
};

// ── 14번 시각의 정지 화면과 표나래의 문제지 ──
// 화면 속의 것을 짚으면 무엇인지만 말해 준다. 문제지(P1)를 받았으면 펜을 문제지의 어느 줄에든 놓아 볼 수 있고, 놓은 줄은 내 메모로 남는다.
const STILL = {
  title: "12시험실 녹화 정지 화면", source: "새솔고 12시험실 돔 카메라 · 목요일 11:31:40 · 야간 모드(흑백)", at: at(THU, 11, 31),
  prompt: "카메라가 내려다본 9번 자리.",
  // 정지 화면 속의 것들 (0~1, 왼쪽 위가 원점). 문제지의 줄은 위에서부터 Q14의 순서와 같다.
  paper: { x: 0.3, y: 0.16, w: 0.34, h: 0.62, rot: -4 },
  zones: [
    { id: "pen", label: "컴퓨터용 사인펜", x: 0.33, y: 0.47, w: 0.3, h: 0.045, rot: -4, line: 2, note: "컴퓨터용 사인펜. 문제지 위에 가로로 놓여 있다.", movable: true },
    { id: "eraser", label: "지우개", x: 0.7, y: 0.3, w: 0.06, h: 0.045, rot: 12, note: "지우개. 문제지 밖에 있다." },
    { id: "omr", label: "답안지", x: 0.68, y: 0.44, w: 0.2, h: 0.34, rot: 3, note: "답안지. 칠한 칸은 흐려서 읽히지 않는다." },
    { id: "hand", label: "손", x: 0.72, y: 0.62, w: 0.12, h: 0.14, rot: 0, note: "답안지 위의 손. 무엇을 칠하는지는 보이지 않는다." },
    { id: "ticket", label: "수험표", x: 0.1, y: 0.2, w: 0.12, h: 0.08, rot: -8, note: "책상 모서리의 수험표." },
  ],
  blank: "책상의 빈 곳이다.",
  sheet: { card: "P1", lines: Q14 },
  memo: { card: "G1", flag: "cover_" }, // 펜을 놓은 줄 → 깃발 cover_<줄> (탁서진에게 그 줄을 물을 수 있게 된다)
};

// 12시험실의 좌석표 (tools/3d/make_onequestion_textures.py의 자리표와 같다)
const SEATS = ["강서윤", "남도현", "류지안", "마은호", "박새론", "변하율", "서다온", "안지후", "표나래", "엄시우", "오채린", "원준서",
  "유하람", "임소율", "장이든", "전가온", "문태윤", "조예린", "차민건", "채윤슬", "최라온", "탁서우", "한결", "홍아진"];

// ── 장소와 이동 ──
// 지도의 자리는 손으로 그린 서울 약도(900 x 620, site/travel.js의 "north") 위의 좌표다.
const PLACES = [
  { id: "newsroom", site: "oq_newsroom", name: "일간 온새 편집국", sub: "중구 · 5층 사회부", at: [196, 468] },
  // 네 곳 모두 처음부터 약도에 있다. 어디부터 갈지는 플레이어가 고른다. 무엇을 하는 곳인지는 적지 않는다.
  { id: "taeyun", site: "oq_taeyun", name: "한빛빌라 302호", sub: "노원구 중계동 · 글쓴이 '하나틀림'의 집", at: [640, 250] },
  { id: "saesol", site: "oq_admin", name: "새솔고", sub: "노원구 중계동 · 수능 시험장", at: [706, 176],
    notes: [{ text: "3층 12시험실 · 17번 자리", when: { flags: ["know_room"] } }] },
  { id: "lab", site: "oq_lab", name: "루미온 랩", sub: "노원구 공릉동 · 창업보육관 204호", at: [596, 382] },
];
const ROUTES = { "newsroom|taeyun": 45, "newsroom|saesol": 50, "newsroom|lab": 40, "taeyun|saesol": 10, "taeyun|lab": 20, "saesol|lab": 20 };

// ── 인물 ──
// 말은 본 것과 아는 것만 한다. 무엇을 해 보라고 시키지 않는다. 내민 카드에 따라 새 말이 열리는 것은 그대로다(안내는 없다).
const YEOM = {
  id: "yeom", name: "염 부장", role: "일간 온새 사회부 데스크", node: "npc_yeom", trust: 50, height: 1.7, model: "/assets/3d/chars/yeom.glb",
  persona: "쉰둘. 낮고 짧은 반말. 군말이 없다. 기자를 몰아세우지만 틀린 기사를 그대로 두는 것은 더 싫어한다. 사건의 답은 모른다. 짐작도 말하지 않는다.",
  situation: "월요일 아침, 일간 온새 편집국. 주말 사이 커뮤니티에 '시험 중에 답을 받았다'는 자수 글이 올라왔다. '전원 적발' 기사를 쓴 기자가 앞에 서 있다.",
  again: ["뭐.", "말해."],
  opening: ["봤지, 그 글.", "네 기사다. 어떻게 된 건지 네가 알아 와."],
  deflect: ["그건 네가 알아 와야지.", "나한테 묻지 말고 나가서 물어.", "확인된 것만 들고 와."],
  facts: [
    { id: "y1", text: "'전원 적발'은 네 기사다. 그 글대로라면 일곱 겹이 뚫린 것이다. 어떻게 뚫렸는지 네가 알아 와야 한다. 기사는 그다음이다.", say: "네 기사다. 그 글대로면 일곱 겹이 뚫린 거야. 어떻게 뚫렸는지, 네가 알아 와. 기사는 그다음이야.", rule: [{ always: true }] },
    { id: "y4", text: "갈 만한 곳은 약도에 적어 두었다. 글쓴이 쪽에서 온 주소, 시험장이었던 학교, 그리고 새벽 제보 전화에 나온 이름 하나다. 어디부터 갈지는 알아서 해라.", say: "갈 만한 데는 약도에 적어 놨다. 글쓴이 쪽에서 온 주소, 시험장이었던 학교, 새벽 제보 전화에 나온 이름 하나. 어디부터 갈지는 네가 정해.", rule: [{ always: true }] },
    { id: "y5", text: "다 됐다 싶으면 추리 노트에 네 말로 써서 내라. 근거를 붙여라. 한 번만 받는다. 근거 없는 주장은 지면에 싣지 못한다.", say: "다 됐다 싶으면 네 말로 써서 내. 근거 붙여서. 한 번만 받는다. 근거 없는 건 지면에 못 실어.", rule: [{ always: true }] },
    { id: "y2", text: "채점 부서 취재원이 새벽에 팩스를 보냈다. 수학을 한 문제만 틀린 수험생들의 오답 통계다. 복합기에 그대로 있다.", say: "채점 부서에서 새벽에 팩스가 왔다. 수학을 한 문제만 틀린 애들 통계라더라. 복합기에 그대로 있다.", effect: { flags: ["know_printout"] }, rule: [{ always: true }] },
    { id: "y3", text: "수학 문제는 입시면 자문위원인 탁서진 강사에게 전화로 물으면 된다. 번호는 연락처에 있다.", say: "수학은 우리 입시면 자문위원 탁서진 선생한테 전화해. 번호는 네 연락처에 있을 거다.", rule: [{ ask: [["수학", "문제", "강사", "탁서진", "누구한테", "물어볼"]] }, { trust: 58 }] },
  ],
  barks: {},
};
const TAEYUN = {
  id: "taeyun", name: "문태윤", role: "재수생 · 닉네임 '하나틀림'", node: "npc_taeyun", trust: 42, height: 1.74, model: "/assets/3d/chars/taeyun.glb",
  persona: "스무 살. 말수가 적고 문장이 짧다. 존댓말. 잘못한 것은 숨기지 않지만 방법만은 끝까지 말하지 않는다. 답이 어떻게 왔는지, 시험실 안의 물건이나 장치, 몸이나 눈에 지닌 것, 방에 있는 물건이 무엇에 쓰였는지를 묻는 것은 모두 방법을 묻는 것이다. 그런 물음에는 맞다, 아니다, 모른다 가운데 어느 것도 말하지 않고 말하지 않겠다고만 한다. 거절하는 말은 짧게, 그때그때 다르게 한다(\"그건 말 안 해요.\" \"말하면 내년에 누가 또 써요.\" \"그건 제가 끝까지 안고 갈 거예요.\" \"…거기는 대답 안 할게요.\"). 같은 말로 두 번 잇달아 거절하지 않고, 무엇을 숨기는지 풀어서 설명하지도 않는다. 방법이 아닌 것은 숨기지 않는다: 글을 쓴 까닭, 은결의 일, 컨설팅에 등록한 일, 시험 날의 마음, 지금의 처지는 묻는 대로 말한다(지금 말할 수 있는 것에 적힌 내용은 그대로 말한다). 거짓말은 하지 않는다: 아는 것을 모른다고 하지 않고, 다른 까닭을 지어내지도 않는다. 소은결은 같은 재수 학원에 다닌 친구다. 은결 이야기가 나오면 목소리가 낮아진다.",
  situation: "월요일 낮, 중계동 빌라의 작은 방. 자수 글을 올린 다음 날이다. '전원 적발' 기사를 쓴 기자가 찾아왔다.",
  again: ["네.", "더 물으실 게 있으세요?"],
  opening: ["…기사 쓰신 분이죠. 들어오세요.", "방법은 안 물으셨으면 좋겠어요."],
  deflect: ["그건 말 못 해요.", "그건 말 안 할게요.", "거기까지만요."],
  facts: [
    { id: "t1", text: "글은 내가 썼다. 수학 스무 문제의 답을 시험 중에 받았고, 14번은 틀린 답을 받았다.", say: "네, 제가 썼어요. 수학 스무 문제 답을 시험 중에 받았어요. 14번은 틀린 답이 왔고요.", gives: "T1", rule: [{ always: true }] },
    { id: "t2", text: "시험장은 새솔고 12시험실, 17번 자리였다.", say: "새솔고 12시험실이었어요. 17번 자리요.", effect: { flags: ["know_room"] }, rule: [{ always: true }] },
    { id: "t3", text: "방법은 말하지 않는다. 말하면 내년에 누군가 또 써먹는다.", say: "방법은 말 안 해요. 말하면 내년에 누가 또 써먹어요.", rule: [{ ask: [["방법", "어떻게", "수법", "뭘로", "무엇으로", "받았"]] }] },
    { id: "t4", text: "잡힌 일곱 가운데 소은결은 아무것도 하지 않았다. 꺼 둔 전자시계 하나 때문에 걸렸다. 부정행위를 한 것은 나다.", say: "잡힌 일곱 중에 은결이는 아무것도 안 했어요. 꺼 둔 전자시계 하나 때문에 걸렸어요. 한 건 저예요.", gives: "T9", mark: [["은결"], ["아무것도", "안 했", "하지 않"]], rule: [{ ask: [["자수", "은결", "친구", "일곱", "왜 썼", "왜 올", "글을 왜", "왜 그런 글", "왜 그 글", "털어놓"]], must: true }, { trust: 55 }, { shown: ["N1"] }, { shown: ["N3"] }] },
    { id: "t5", text: "시험실에는 아무것도 들고 들어가지 않았다. 검사에서 걸릴 것이 없었다.", say: "시험실에는 아무것도 안 들고 들어갔어요. 검사에서 걸릴 게 없었어요.", rule: [{ ask: [["들고", "들여", "기기", "검사", "탐지", "숨겨"]] }, { shown: ["N2"] }] },
    { id: "t7", text: "「온결 입시컨설팅」은 여름에 부모님이 등록한 곳이다. 거기서 무엇을 받았는지는 말하지 않는다.", say: "…여름에 부모님이 등록하신 데예요. 거기서 뭘 받았는지는 말 안 할게요.", gives: "T7", mark: [["부모님"], ["등록"]], rule: [{ ask: [["온결", "컨설팅", "봉투", "학원", "돈", "샀", "누구한테", "누가 준", "누가 보"]] }, { shown: ["T6"] }] },
    { id: "t6", text: "(기자가 렌즈나 휴대폰 화면 너머로 본 불빛을 내밀자) 거기까지 보았다면 더 말할 것이 없다. 렌즈는 시험이 끝나고 화장실에 버렸다.", say: "…거기까지 보셨으면 제가 더 말할 게 없네요. 렌즈는 시험 끝나고 화장실에 버렸어요.", gives: "T8", rule: [{ shown: ["E2"] }, { shown: ["F3"] }, { shown: ["X2"] }, { shown: ["E1"] }] },
  ],
  barks: {},
};
const PYEON = {
  id: "pyeon", name: "편도식", role: "새솔고 행정실 주무관", node: "npc_pyeon", trust: 38, height: 1.7, model: "/assets/3d/chars/pyeon.glb",
  persona: "마흔다섯. 조심스러운 공무원 말투의 존댓말. 책임질 일을 꺼린다. 숨긴 것을 들키면 오히려 순순해진다. 시험 날 무슨 일이 있었는지는 모른다.",
  situation: "월요일 오후, 새솔고 1층 행정실. 지난 목요일 수능 날 시험실 CCTV 시범 관제를 맡았다. 기자가 찾아왔다.",
  again: ["네, 또 무슨 일이신지.", "말씀하세요."],
  opening: ["기자시라고요? 시험 관련 문의는 교육청으로…", "…모니터에 떠 있는 것까지 가리라는 말은 못 들었습니다만."],
  deflect: ["그건 제가 말씀드릴 수 있는 게 아닙니다.", "시험실 녹화는 수사 기관 요청이 있어야 합니다.", "저는 잘 모르는 일입니다."],
  facts: [
    { id: "p1", text: "시험실 녹화는 수사 기관의 요청 없이는 내줄 수 없다. 3층은 오늘 비어 있으니 올라가 보는 것은 막지 않는다. 감독관으로 왔던 모현주 교사가 12시험실에서 감독 보고서를 고치고 있다.", say: "시험실 녹화 영상은 수사 기관 요청 없이는 못 내 드립니다. 3층은 오늘 비어 있으니 올라가 보시는 건 괜찮습니다. 12시험실에는 그날 감독관이셨던 모현주 선생님이 보고서를 고치러 와 계십니다.", rule: [{ always: true }] },
    { id: "p2", text: "시험 날 1교시부터 몇몇 시험실 화면이 흑백으로 바뀐 것을 보았다. 녹화는 되고 있어 고장이겠거니 했고, 보고하지 않았다.", say: "…보긴 봤습니다. 1교시부터 몇 군데 화면이 흑백으로 나왔어요. 녹화는 되고 있어서 고장이겠거니 했고, 보고는 안 했습니다.", gives: "M3", effect: { flags: ["pyeon_helps"] }, mark: [["흑백"], ["보고", "알리지", "고장"]], rule: [{ shown: ["M2"] }, { shown: ["M1"], ask: [["흑백", "왜", "보고", "알았", "봤"]] }, { evidence: ["M1"], ask: [["흑백"]], must: true }, { evidence: ["M2"], ask: [["메모", "흑백", "보고"]], must: true }] },
    { id: "p3", text: "흑백은 야간 모드다. 어두우면 카메라가 보조등을 켜고 흑백으로 찍는다. 보조등은 적외선이라 사람 눈에는 보이지 않는다.", say: "흑백은 야간 모드예요. 어두우면 카메라가 알아서 보조등을 켜고 흑백으로 찍습니다. 보조등은 적외선이라 사람 눈엔 안 보여요.", gives: "M4", rule: [{ flags: ["pyeon_helps"], ask: [["흑백", "야간", "왜", "보조등", "모드", "까닭"]] }, { flags: ["pyeon_helps"], shown: ["M1"] }] },
    { id: "p4", text: "설정 기록을 보니 시험 날 08시 38분에 12시험실 카메라가 '원격 변경'으로 야간 모드가 됐다. 내 계정이 아니라 계약이 끝난 유지보수 업체 계정이다.", say: "설정 기록을 보죠. …시험 날 08시 38분, 12시험실, '원격 변경'. 제 계정이 아닙니다. 계약이 끝난 유지보수 업체 계정이에요.", gives: "M5", rule: [{ flags: ["pyeon_helps"], ask: [["설정", "기록", "누가", "바꿨", "바꾼", "원격", "언제"]] }, { flags: ["pyeon_helps"], shown: ["M4"] }] },
    { id: "p5", text: "3층 복도에 시범 사업과 상관없는 옛 방범 카메라가 있다. 그 영상은 학교 것이라 틀어 줄 수 있다. 녹화기에서 보면 된다. 목요일 것은 11시 12분부터 48분까지만 남아 있다.", say: "3층 복도에 옛날 방범 카메라가 하나 있습니다. 시범 사업 장비와는 따로 돌아가는 학교 겁니다. 그 영상은 틀어 드릴 수 있어요. 녹화기에 있습니다. 목요일 건 11시 12분부터 48분까지만 남았습니다.", effect: { flags: ["footage_ok"] }, rule: [{ flags: ["pyeon_helps"], ask: [["복도", "다른 카메라", "방범", "낡은", "옛"]] }, { flags: ["pyeon_helps"], shown: ["C1"] }] },
    { id: "p6", text: "원칙대로라면 안 되지만, 복도 영상에 찍힌 시각 가운데 하나인 11시 31분 40초의 12시험실 화면을 한 장면만 멈춰 보여 주겠다. 모니터에 띄워 두었다.", say: "원칙대로라면 안 됩니다. …딱 한 장면만입니다. 그 복도 영상에 찍힌 시각 가운데 하나, 11시 31분 40초. 12시험실입니다. 모니터에 띄워 놨어요.", effect: { flags: ["still_ok"] }, rule: [{ flags: ["pyeon_helps"], shown: ["D1"] }, { flags: ["pyeon_helps", "footage_ok"], ask: [["12시험실", "시험실"], ["한 장면", "한 번만", "잠깐", "멈춰", "정지", "그 시각", "그 시간", "화면"]] }] },
    { id: "p7", text: "12시험실 카메라를 지금 야간 모드로 켜 두겠다.", say: "지금요? …켜 드리죠. 12시험실 카메라, 야간 모드. 저는 맨눈으로는 아무것도 못 봤습니다만.", effect: { flags: ["night_on"] }, rule: [{ flags: ["pyeon_helps"], ask: [["야간", "보조등"], ["켜 주", "켜 줄", "켜주", "켜 볼", "켜 봐", "켜 보", "켤 수", "바꿔 주", "바꿔 줄", "돌려 주", "돌려 줄"]] }, { flags: ["pyeon_helps"], shown: ["E1"] }, { flags: ["pyeon_helps"], shown: ["X1"] }] },
  ],
  barks: {},
};
const MO = {
  id: "mo", name: "모현주", role: "12시험실 감독관 · 다른 학교 교사", node: "npc_mo", trust: 52, height: 1.62, model: "/assets/3d/chars/bae.glb",
  when: { notFlags: ["seated"] }, // 17번 자리에 앉아 감독관을 세워 보는 동안에는 비켜 있다 (세워 본 모습과 둘로 보이지 않게)
  persona: "마흔하나. 또박또박한 존댓말. 본 것과 짐작한 것을 가려 말한다. 자기가 감독한 시험실에서 일이 있었다는 말에 마음이 무겁다. 무슨 일이 있었는지는 모른다.",
  situation: "월요일, 새솔고 3층 12시험실. 감독 보고서를 고치러 와서 교탁 옆에 서 있다. 기자가 들어왔다. 자수 글을 쓴 수험생이 누구인지, 어느 자리였는지는 기자가 말해 주기 전에는 모른다.",
  again: ["네, 말씀하세요.", "더 물으실 게 있으세요?"],
  opening: ["기자님이세요? …그 글 때문에 오셨죠.", "본 것만 말씀드릴게요."],
  deflect: ["그건 제가 본 게 아니에요.", "짐작으로는 말씀드리기 어려워요.", "그건 모르겠어요."],
  facts: [
    { id: "m0", text: "그 글을 쓴 수험생이 이 시험실이었는지, 어느 자리였는지는 나는 모른다. 자리를 알면 그 자리 학생에 대해 본 것은 말할 수 있다.", say: "그 글 쓴 학생이 이 시험실이었는지는 저도 몰라요. 몇 번 자리였는지 아시면, 그 자리 학생에 대해 본 것은 말씀드릴 수 있어요.", rule: [{ notFlags: ["know_room"], always: true }] },
    { id: "m1", text: "17번 학생은 아무것도 들여오지 않았다. 내가 금속 탐지기를 직접 댔다. 안경도 쓰지 않았고 귀에도 아무것도 없었다.", say: "17번요. …그 학생은 아무것도 안 들여왔어요. 제가 금속 탐지기를 직접 댔어요. 안경도 안 썼고, 귀에도 아무것도 없었어요.", gives: "S1", rule: [{ flags: ["know_room"] }] },
    { id: "m2", text: "17번 학생은 시험 중에 천장 쪽과 손목시계를 자주 보았다. 막힐 때 그러는 학생이 있어 그러려니 했다.", say: "시험 중에 천장 쪽과 손목시계를 자주 봤어요. 막히면 그러는 애들이 있어서 그러려니 했죠.", gives: "S2", rule: [{ flags: ["know_room"], ask: [["행동", "태도", "이상", "시험 중", "어땠", "천장", "시계", "버릇"]] }, { flags: ["know_room"], trust: 60 }] },
    { id: "m3", text: "시험 내내 불빛 같은 것은 보지 못했다. 천장의 카메라는 그냥 검은 반구였다.", say: "불빛요? 아뇨, 시험 내내 그런 건 못 봤어요. 천장 카메라는 그냥 까만 반구였어요.", gives: "S3", rule: [{ ask: [["불빛", "빛", "깜빡", "반짝", "카메라", "천장"]] }, { shown: ["C2"] }, { shown: ["M4"] }] },
    { id: "m4", text: "나는 주로 교탁 옆에 서 있었고, 가끔 뒷문 쪽에 갔다. 책상 사이 통로로는 교시마다 한두 번 돌았다.", say: "저는 주로 교탁 옆에 서 있었어요. 가끔 뒷문 쪽에 갔고요. 책상 사이 통로는 교시마다 한두 번 돌았어요.", gives: "S4", rule: [{ ask: [["서 있", "서 계", "어디에 계", "어디 계", "동선", "돌았", "도셨", "통로", "자리를 지"]] }, { shown: ["F1"] }, { shown: ["F2"] }] },
    { id: "m5", text: "9번 자리는 고3 표나래 학생이었다. 감독 보고서에 연락처가 있다. 본인에게 먼저 물어보고 번호를 알려 주겠다. …괜찮다고 한다.", say: "9번 자리는 표나래 학생이에요. 보고서에 연락처가 있어요. 제가 먼저 물어볼게요. …괜찮대요. 번호 적어 드릴게요.", effect: { flags: ["narae_ok"] }, rule: [{ ask: [["9번", "표나래", "앞자리", "카메라 아래", "연락", "번호"]] }, { shown: ["C3"] }, { shown: ["C6"] }, { shown: ["G1"] }] },
    { id: "m6", text: "칠판 위의 벽시계는 시험 날 종이로 가려 두었다. 수험생은 자기 손목시계로만 시각을 볼 수 있었다.", say: "벽시계요? 시험 날에는 종이로 가려 둬요. 시각은 각자 손목시계로만 봐요.", rule: [{ ask: [["벽시계", "시계", "테이프", "가려"]] }, { shown: ["C7"] }] },
  ],
  barks: {},
};
const LABHEAD = {
  id: "labhead", name: "하지온", role: "「루미온 랩」 연구책임자", node: "npc_labhead", trust: 50, height: 1.66, model: "/assets/3d/chars/lab_head.glb",
  persona: "서른여섯. 빠르고 정확한 존댓말. 연구 이야기는 신나서 하지만, 없어진 시제품 이야기에는 말이 느려진다. 시험에서 무슨 일이 있었는지는 모른다.",
  situation: "월요일, 대학 창업보육관의 작은 광학 연구실. 기자가 견학을 왔다.",
  again: ["네, 뭐가 더 궁금하세요?", "말씀하세요."],
  opening: ["견학 오셨다고요. 기자님이 오실 줄은 몰랐네요.", "저희 렌즈에 무슨 일이 있나요?"],
  deflect: ["그건 저도 모르는 일이에요.", "그 얘기는 조심스럽네요.", "연구 밖의 일은 말씀드리기 어려워요."],
  facts: [
    { id: "l1", text: "NIR 시제품은 근적외선을 눈에 보이는 빛으로 바꾸는 입자를 콘택트렌즈에 입힌 것이다. 끼면 리모컨이나 방범 카메라의 적외선 불빛이 붉은 점으로 보인다. 금속도 전자 부품도 없다.", say: "근적외선을 눈에 보이는 빛으로 바꾸는 입자를 렌즈에 입힌 거예요. 끼면 리모컨이나 방범 카메라의 적외선이 붉은 점으로 보여요. 금속도 전자 부품도 없고요.", gives: "L1", rule: [{ always: true }] },
    { id: "l2", text: "여름에 시제품 NIR-07 한 벌이 없어졌다. 그 무렵 연구원 한 사람이 그만두었다. 분실 신고는 해 두었다.", say: "…여름에 NIR-07 한 벌이 없어졌어요. 그 무렵에 그만둔 연구원이 있었고요. 분실 신고는 해 뒀습니다.", gives: "L6", effect: { flags: ["know_loss"] }, mark: [["07"], ["없어", "분실", "사라"]], rule: [{ ask: [["없어졌", "없어진", "분실", "사라졌", "사라진", "잃어버", "도난", "훔쳐", "NIR", "07", "빈 칸", "빈칸"]] }, { shown: ["T3"] }, { shown: ["L4"] }, { shown: ["L2"] }] },
    { id: "l4", text: "그만둔 연구원은 봉우람이다. 어디로 갔는지는 모른다. 입시 쪽 회사에서 연락이 왔다는 말을 들은 적은 있다.", say: "봉우람 씨요. 어디로 갔는지는 저도 몰라요. …입시 쪽 회사에서 연락이 왔다는 말은 들은 적 있어요. 들은 말이에요.", gives: "L8", rule: [{ flags: ["know_loss"], ask: [["연구원", "그만둔", "누구", "이름", "어디로", "봉우람"]] }, { flags: ["know_loss"], shown: ["T6"] }] },
    { id: "l3", text: "눈에 끼는 것은 내줄 수 없다. 유리판에 끼운 견본이 있으니 그것을 눈앞에 대고 보면 된다. 오늘 안에 돌려주면 된다.", say: "눈에 끼는 건 못 드려요. 유리판에 끼운 견본이 있어요. 눈앞에 대고 보시면 돼요. 오늘 안에만 돌려주시고요.", effect: { items: ["lens"], flags: ["got_lens"] }, rule: [{ ask: [["빌려", "써 봐", "써 볼", "볼 수", "대 볼", "직접", "견본", "보여", "껴 볼", "껴 봐"]] }, { trust: 60 }] },
    { id: "l5", text: "렌즈가 없을 때는 휴대폰 카메라로 확인한다. 카메라의 센서는 근적외선을 조금 받는다.", say: "렌즈 없이요? 저희는 급하면 휴대폰 카메라로 봐요. 카메라 센서가 근적외선을 조금 받거든요.", rule: [{ ask: [["렌즈 없이", "맨눈", "다른 방법", "확인", "휴대폰", "폰", "카메라로"]] }] },
  ],
  barks: {},
};
// 전화로만 만나는 사람들 (C: 연락처)
const TAK = {
  id: "tak", name: "탁서진", role: "수학 강사 · 일간 온새 입시면 자문위원", trust: 60, phone: true,
  persona: "서른아홉. 시원시원한 존댓말. 문제 이야기가 나오면 말이 빨라진다. 풀이는 숫자로 말한다. 14번의 조건은 문제지에 적힌 대로 (가), (나), (다)라고 부른다. 수학 밖의 일은 짐작하지 않는다.",
  situation: "월요일, 학원 강사실에서 전화를 받는다. 일간 온새 기자가 올해 수능 수학 14번을 묻는다. 누가 부정행위를 했는지, 누구의 문제지인지는 모른다. 묻는 줄에 대해서만 숫자로 답한다.",
  again: ["네, 기자님.", "또 14번이에요?"],
  opening: ["네, 탁서진입니다.", "올해 수학이죠? 문제지 펴 놓고 있어요."],
  deflect: ["그건 문제만 봐서는 몰라요.", "수학 밖의 일은 제가 답하기 어렵네요.", "어느 줄을 말씀하시는 거예요?"],
  facts: [
    { id: "k1", text: "14번은 쉬어 가는 문제다. 조건 셋을 다 읽으면 ②가 나온다. 정답률이 91퍼센트다.", say: "14번은 쉬어 가는 문제예요. 조건 셋만 다 읽으면 ②. 정답률이 91퍼센트예요.", gives: "G5", rule: [{ always: true }] },
    { id: "k0", text: "14번의 조건은 세 줄이다. (가) x는 방정식 x² − 6x + 8 = 0의 해이다. (나) x < 3. (다) x는 정수이다. 이 셋을 모두 만족시키는 x의 값의 합을 묻는다.", say: "읽어 드릴게요. (가) x는 방정식 x² − 6x + 8 = 0의 해이다. (나) x < 3. (다) x는 정수이다. 이 셋을 다 만족하는 x의 값을 더하라는 문제예요.", gives: "G6", mark: [["(가)"], ["(나)"], ["(다)"]], rule: [{ ask: [["조건", "지문", "읽어", "뭐라고", "내용", "어떤 문제", "무슨 문제", "문제가"]] }] },
    { id: "k2", text: "④는 조건 한 줄을 놓치면 나오는 답이다. 전국적으로 흔한 오답이다.", say: "④는 조건 한 줄을 놓치면 나와요. 전국적으로 흔한 오답이에요.", rule: [{ ask: [["④", "4번", "오답", "틀린", "틀렸", "틀리", "흔한", "흔히"]] }, { shown: ["T2"] }, { shown: ["A1"] }] },
    { id: "k_na", text: "(나) 줄이 없으면 x는 2와 4가 둘 다 남는다. 합은 6이고 선택지로는 ④다.", say: "(나)가 없으면요? x가 2와 4 둘 다 남아요. 합이 6이니까 ④가 되죠.", gives: "G2", rule: [{ shown: ["G1"], flags: ["cover_na"] }, { ask: [["(나)", "나)", "x < 3", "x<3", "3보다", "둘째 조건", "두 번째 조건", "둘째 줄", "두 번째 줄"], ["없", "빼", "가려", "가린", "안 보", "못 보", "놓치", "지우", "덮"]] }] },
    { id: "k_da", text: "(다) 줄이 없어도 답은 그대로 ②다. 남는 해 2는 어차피 정수다.", say: "(다)가 없으면요? 그래도 ②예요. 남는 해가 2 하나인데 그건 어차피 정수니까요.", gives: "G3", rule: [{ shown: ["G1"], flags: ["cover_da"] }, { ask: [["(다)", "다)", "정수", "셋째 조건", "세 번째 조건", "셋째 줄", "세 번째 줄"], ["없", "빼", "가려", "가린", "안 보", "못 보", "놓치", "지우", "덮"]] }] },
    { id: "k_ga", text: "(가) 줄이 없으면 풀 수 없다. 3보다 작은 정수는 끝없이 많다.", say: "(가)가 없으면 못 풀어요. 3보다 작은 정수는 끝이 없잖아요. 답을 고를 수가 없어요.", gives: "G4", rule: [{ shown: ["G1"], flags: ["cover_ga"] }, { ask: [["(가)", "가)", "방정식", "첫째 조건", "첫 번째 조건", "첫째 줄", "첫 번째 줄"], ["없", "빼", "가려", "가린", "안 보", "못 보", "놓치", "지우", "덮"]] }] },
  ],
  barks: {},
};
const NARAE = {
  id: "narae", name: "표나래", role: "고3 · 12시험실 9번 자리", trust: 48, phone: true, when: { flags: ["narae_ok"] },
  persona: "열아홉. 조심스럽고 예의 바른 존댓말. 묻는 말에 차분히 답한다. 시험 날 무슨 일이 있었는지는 모른다.",
  situation: "월요일, 집에서 전화를 받는다. 감독관이었던 선생님이 기자에게 번호를 알려 주어도 되느냐고 먼저 물어 왔다. 표나래 자신은 부정행위와 상관이 없다. 수학 14번은 조건 셋을 다 읽고 ②로 맞게 풀었다. 틀렸다고 말하지 않는다.",
  again: ["네, 기자님.", "더 필요한 게 있으세요?"],
  opening: ["여보세요. …모현주 선생님께 들었어요.", "제 자리가 왜요?"],
  deflect: ["그건 잘 모르겠어요.", "기억이 안 나요.", "저는 그냥 시험만 봤어요."],
  facts: [
    { id: "n1", text: "수학 문제지는 집에 있다. 14번이 있는 쪽을 찍어 보내 주겠다.", say: "수학 문제지요? 집에 있어요. 14번 있는 쪽을 찍어서 보내 드릴게요. …보냈어요.", gives: "P1", rule: [{ ask: [["문제지", "14번", "시험지", "보내", "사진"]] }, { shown: ["G1"] }, { trust: 52 }] },
    { id: "n2", text: "문제를 풀 때 컴퓨터용 사인펜을 문제지 위에 올려놓고 줄을 따라 내리며 읽는다. 14번은 금방 풀어서 펜을 올려 둔 채로 답안지에 옮겼다.", say: "저는 풀 때 컴퓨터용 사인펜을 문제지에 올려놓고 줄 따라 내리면서 읽어요. 14번은 금방 풀어서, 펜을 올려 둔 채로 답안지에 옮겼을 거예요.", gives: "P2", rule: [{ ask: [["펜", "사인펜", "버릇", "어떻게 풀", "올려", "가렸", "가려"]] }, { shown: ["G1"] }] },
    { id: "n3", text: "내 자리 바로 위에 카메라가 있었다. 신경 쓰였지만 올해부터 다는 것이라고 들었다. 내 답은 ②였다.", say: "제 자리 바로 위에 카메라가 있었어요. 신경 쓰였는데 올해부터 다는 거라고 해서요. 14번요? 저는 ② 썼어요.", gives: "P3", rule: [{ ask: [["카메라", "천장", "자리", "답", "14번", "위"]] }, { shown: ["C2"] }] },
  ],
  barks: {},
};
const CAST = [YEOM, TAEYUN, PYEON, MO, LABHEAD, TAK, NARAE];

// 돔 카메라의 보조등이 켜지는 때: 주무관이 야간 모드로 돌려 주었거나, 교실의 전등을 껐을 때.
// 전등을 끄면 낮에도 화면의 교실이 어두워진다. 본 것(어두운 방)과 반응이 어긋나지 않게, 몇 시인지는 따지지 않는다.
const RING_ON = { any: [{ flags: ["night_on"] }, { flags: ["lights_off"] }] };

// ── 다섯 공간 ──
// secret: 표시도 이름도 뜨지 않는 조사점. 맞는 도구(tool)를 그 빛(source)에 맞추고 있어야만 일어난다.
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
      { id: "nr_board", node: "spot_board", kind: "object", label: "추리 노트", verb: "편다", minutes: 0, open: "report", instant: true },
      { id: "nr_phone", node: "spot_phone", kind: "object", label: "휴대폰", verb: "연락처를 연다", minutes: 0, contacts: true, instant: true },
      { id: "nr_plan", node: "spot_plan", kind: "doc", label: "지면 계획표", minutes: 1, view: { dist: 1.5 },
        text: ["내일 자 지면 계획표. 사회면 머리기사 자리가 비어 있다.", "빈칸 옆에 염 부장의 글씨. 「14번?」"], note: "내일 자 사회면 머리기사 자리가 비어 있다. 옆에 염 부장의 글씨로 「14번?」." },
      { id: "nr_tv", node: "spot_tv", kind: "object", label: "벽의 텔레비전", minutes: 1, far: true, radius: 5,
        text: ["뉴스 채널. 자막이 흐른다. 「국가시험원 \"근거 없는 글… 수사 의뢰 검토\"」.", "앵커 뒤로 내 기사의 제목이 자료 화면으로 지나간다."], note: "국가시험원은 자수 글을 '근거 없는 글'이라고 했다. 수사 의뢰를 검토한다고 한다." },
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
        text: ["수험표 뒷면에 옮겨 적은 수학 답. 스무 칸.", "14번 칸에는 ④가 적혀 있다.", "옆에 놓인 문제지에는 풀이를 적은 흔적이 거의 없다."], gives: { evidence: ["T2"] } },
      { id: "ty_lens", node: "spot_lens_bottle", kind: "object", label: "렌즈 보존액과 렌즈 통", minutes: 2, view: { dist: 0.6 },
        text: ["렌즈 보존액 한 병과 빈 렌즈 통. 통은 바싹 말라 있다.", "뚜껑 안쪽에 작은 라벨. 「LUMION LAB · NIR-07 · 시제품」."], gives: { evidence: ["T3"] } },
      { id: "ty_checkup", node: "spot_checkup", kind: "doc", label: "옷장 문의 종이", minutes: 2, view: { dist: 0.8 },
        text: ["옷장 문에 붙여 둔 병역 판정 검사 결과 통보서.", "시력 좌 1.5, 우 1.5. 교정 없음."], gives: { evidence: ["T4"] } },
      { id: "ty_watch", node: "spot_watch", kind: "object", label: "손목시계", minutes: 2, view: { dist: 0.6 },
        text: ["초침이 있는 아날로그 손목시계.", "초침이 똑딱이며 돈다. 눈금판에는 누군가 연필로 점을 찍어 두었다. 분 눈금 네 칸마다 하나씩.", "태윤의 왼쪽 손목에는 시계 자국이 하얗게 남아 있다."], gives: { evidence: ["T5"] } },
      { id: "ty_books", node: "spot_books", kind: "object", label: "침대 옆의 책 더미", minutes: 1,
        text: ["수학 문제집 더미. 앞쪽 몇 장만 손때가 묻었다.", "맨 위에 「온결 입시컨설팅」 봉투. 안은 비어 있다."], gives: { evidence: ["T6"] } },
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
        text: ["지난 목요일의 녹화 목록이 떠 있다. 시험실마다 작은 화면 하나.", "거의 다 컬러다. 세 곳만 흑백이다. 그 가운데 하나가 12시험실.", "흑백 화면도 녹화는 멀쩡하다."], gives: { evidence: ["M1"] } },
      { id: "ad_still", node: "spot_monitors", kind: "doc", label: "멈춰 둔 화면", verb: "들여다본다", minutes: 0, probe: "still", instant: true, showIf: { flags: ["still_ok"] } },
      { id: "ad_memo", node: "spot_memo", kind: "trace", label: "모니터 옆의 메모", minutes: 1, view: { dist: 0.6 },
        text: ["모니터 옆에 붙은 노란 메모지.", "「시험실 화면 흑백 — 업체 문의?」", "물음표에서 볼펜이 멈췄다."], gives: { evidence: ["M2"] } },
      { id: "ad_nvr", node: "spot_nvr", kind: "object", label: "녹화기", verb: "영상을 튼다", minutes: 0, probe: "blink", instant: true,
        lock: { flags: ["footage_ok"] }, lockText: "녹화기 화면에 잠금 표시가 떠 있다." },
      { id: "ad_notice", node: "spot_admin_notice", kind: "doc", label: "벽의 안내문", minutes: 2, view: { dist: 1.2 },
        text: ["「시험실 CCTV 감시 시범 운영 안내」. 국가시험원.", "「돔 카메라는 시험 전날 설치·점검을 마쳤으며, 시험 전후 전수 조사 대상에서 제외합니다(기설치 감시 장비).」"], gives: { evidence: ["M6"] } },
      { id: "ad_keybox", node: "spot_keybox", kind: "object", label: "열쇠 보관함", minutes: 1,
        text: ["시험실 열쇠가 번호대로 걸려 있다. 12번 고리는 비어 있다.", "아래에 적힌 메모. 「12 — 모현주 선생님 (감독 보고서 정정)」."], note: "12시험실 열쇠 고리는 비어 있다. 메모에는 「12 — 모현주 선생님 (감독 보고서 정정)」." },
      { id: "ad_stairs", node: "spot_stairs_up", kind: "object", label: "3층으로 가는 계단", verb: "올라간다", minutes: 0, instant: true,
        lock: { talked: "pyeon" }, lockText: "행정실에 말하지 않고 올라갈 수는 없다.",
        goto: { site: "oq_floor3" } },
    ],
    npcs: [PYEON],
  },
  {
    id: "oq_floor3", key: "floor3", title: "새솔고 3층", place: "서울 노원구 중계동 · 새솔고 본관 3층 · 12시험실", spawn: "spawn_floor3", arrive: "spawn_floor3",
    sketch: ["3층 복도 끝, 12시험실. 책상 스물네 개가 시험 날 그대로 놓여 있다.", "천장 한가운데쯤에 검은 반구가 하나 달려 있다."],
    light: { sun: { dir: [0.25, 0.5, 0.83], color: 0xffe2bd, intensity: 3.0 }, sunset: 17.4, sky: 0xcfd9e6, ground: 0x6b6257, ambient: 0.52, exposure: 0.9, lamp: 1.4, skyBg: 0xc4d6e8, lampOff: "lights_off" },
    map: { labels: [{ text: "12시험실", x: 0.4, z: 0 }, { text: "복도", x: 0, z: -5 }, { text: "계단", x: -7, z: -5 }, { text: "교탁", x: -3.6, z: 0 }] },
    fx: { dust: { box: [-4.3, -3.4, 4.3, 3.4], top: 2.4, count: 200 } },
    // 보이지 않는 빛들. 첫째가 재현 장면에서 깜빡이는 등이다. box: 그 안에 서 있을 때만 보인다(복도에서 본 유리창의 비침).
    ir: [
      { id: "ring", node: "fx_ir_ring", when: RING_ON, blocked: { flags: ["seated"], shown: ["sup_aisle"] }, size: 0.16, ring: true },
      { id: "glass", node: "spot_door_glass", when: RING_ON, size: 0.34, box: [-7.7, -6.4, 7.7, -3.72] },
    ],
    nodes: { sup_front: false, sup_back: false, sup_aisle: false, col_sup_aisle: false, replay_people: false, replay_sheets: false, door_front_closed: false, door_front_open: true },
    spots: [
      { id: "f3_stairs", node: "spot_stairs_down", kind: "object", label: "1층으로 가는 계단", verb: "내려간다", minutes: 0, instant: true, goto: { site: "oq_admin", spawn: "spawn_admin_stairs" } },
      { id: "f3_oldcam", node: "spot_old_cam", kind: "object", label: "복도의 낡은 방범 카메라", minutes: 2, far: true, radius: 4.5,
        text: ["복도 천장 모서리의 낡은 방범 카메라. 시범 사업의 돔 카메라와는 생김새부터 다르다.", "렌즈가 12시험실 앞문 쪽을 비스듬히 향하고 있다. 앞문 위쪽은 유리다."], gives: { evidence: ["C1"] } },
      { id: "f3_glass", node: "spot_door_glass", kind: "object", label: "앞문의 유리창", minutes: 1,
        text: ["앞문 위쪽에 낸 유리창. 복도에서 시험실 천장 한쪽이 들여다보인다.", "유리에는 천장의 형광등이 비친다."], gives: { evidence: ["C4"] } },
      { id: "f3_lockers", node: "spot_lockers", kind: "object", label: "복도의 사물함", minutes: 1,
        text: ["복도의 사물함. 지금은 다 비어 있다.", "문마다 「시험 중 개방 금지 · 소지품 보관」 스티커가 남아 있다."], gives: { evidence: ["C5"] } },
      { id: "f3_light_off", at: [-2.9, 1.25, -3.592], plate: true, kind: "object", label: "전등 스위치", verb: "끈다", minutes: 0, instant: true, reach: 1.6, hideIf: { flags: ["lights_off"] }, gives: { flags: ["lights_off"] } },
      { id: "f3_light_on", at: [-2.9, 1.25, -3.592], kind: "object", label: "전등 스위치", verb: "켠다", minutes: 0, instant: true, reach: 1.6, showIf: { flags: ["lights_off"] }, gives: { unflag: ["lights_off"] } },
      { id: "f3_dome", node: "spot_dome", kind: "object", label: "천장의 돔 카메라", minutes: 2, far: true, radius: 5.5,
        text: ["천장에 달린 검은 반구. 올해 처음 단 시험실 CCTV다.", "반구 안쪽, 렌즈 둘레에 작은 등이 빙 둘러 박혀 있다. 불빛은 보이지 않는다.", "바로 아래에 책상이 하나 있다. 9번."], gives: { evidence: ["C2"] } },
      { id: "f3_ring_seat", node: "fx_ir_ring", kind: "scan", secret: true, source: "ring", tool: "lens", minutes: 2, far: true, showIf: { flags: ["seated"] }, view: { stay: true },
        text: ["17번 자리에 앉은 채로 유리판을 눈앞에 댄다.", "검은 반구의 렌즈 둘레가 붉은 고리로 빛난다. 앞사람의 머리 위, 정면이다."], gives: { evidence: ["F3"] } },
      { id: "f3_ring", node: "fx_ir_ring", kind: "scan", secret: true, source: "ring", tool: "lens", minutes: 2, far: true,
        text: ["맨눈에는 검은 반구. 유리판을 눈앞에 대자, 렌즈 둘레가 붉은 고리로 빛난다.", "유리판을 내리면 다시 검은 반구다."], gives: { evidence: ["E2"] } },
      { id: "f3_ring_phone", node: "fx_ir_ring", kind: "scan", secret: true, source: "ring", tool: "phone", minutes: 2, far: true,
        text: ["휴대폰 화면 속에서, 검은 반구의 렌즈 둘레가 희보랏빛 고리로 빛난다.", "화면에서 눈을 떼면 검은 반구일 뿐이다."], gives: { evidence: ["X2"] } },
      { id: "f3_glass_ir", node: "spot_door_glass", kind: "scan", secret: true, source: "glass", tools: ["lens", "phone"], minutes: 2, far: true,
        text: ["복도에 서서 앞문의 유리창을 본다.", "맨눈에는 유리에 더 비치는 것이 없다. 너머로 보면 유리 위에 빛 한 점이 얹혀 있다. 천장의 반구가 있는 쪽이다."], gives: { evidence: ["X3"] } },
      { id: "f3_chart", node: "spot_seatchart", kind: "doc", label: "교탁 위의 좌석표", minutes: 2, view: { dist: 0.6 },
        text: ["교탁 유리 밑에 끼워 둔 좌석표. 스물네 자리.", "자리마다 번호와 이름이 적혀 있다."], gives: { evidence: ["C3"] } },
      { id: "f3_narae", node: "spot_seat_narae", kind: "object", label: "9번 자리", minutes: 1,
        text: ["9번 책상. 고개를 들면 검은 반구가 머리 바로 위에 있다."], gives: { evidence: ["C6"] } },
      { id: "f3_seat", node: "spot_seat_taeyun", kind: "object", label: "17번 자리", verb: "앉아 본다", minutes: 1, instant: true, showIf: { flags: ["know_room"] }, perch: { view: "view_seat_taeyun", flag: "seated", look: "spot_blackboard", label: "17번 자리", leave: { hide: ["sup_front", "sup_back", "sup_aisle", "col_sup_aisle"] } } },
      { id: "f3_up", node: "spot_dome", kind: "object", label: "천장", verb: "고개를 든다", minutes: 1, far: true, radius: 6, showIf: { flags: ["seated"] }, view: { stay: true },
        text: ["앉은 채로 고개를 든다. 형광등, 천장, 그리고 검은 반구.", "앞사람의 머리 위로, 가리는 것 없이 보인다."], gives: { evidence: ["F1"] } },
      { id: "f3_sup", node: "spot_seatchart", kind: "object", label: "감독관", verb: "세워 본다", minutes: 1, far: true, radius: 9, showIf: { flags: ["seated"] }, view: { stay: true },
        pick: {
          prompt: "감독관을 어디에 세워 볼까", lookAt: "spot_dome",
          options: [
            { id: "front", label: "교탁 옆", sub: "", show: ["sup_front"], hide: ["sup_back", "sup_aisle"], text: ["감독관이 교탁 옆에 선다. 이쪽을 보고 있다.", "고개를 든다. 검은 반구는 그대로 보인다."],
              gives: { evidence: ["F2"], memo: { F2: { front: "교탁 옆에 세우면: 17번 자리에서 검은 반구가 그대로 보인다." } } } },
            { id: "back", label: "뒷문 쪽", sub: "", show: ["sup_back"], hide: ["sup_front", "sup_aisle"], text: ["감독관이 뒷문 쪽에 선다. 등 뒤다.", "고개를 든다. 검은 반구는 그대로 보인다."],
              gives: { evidence: ["F2"], memo: { F2: { back: "뒷문 쪽에 세우면: 17번 자리에서 검은 반구가 그대로 보인다." } } } },
            { id: "aisle", label: "책상 앞 통로", sub: "", show: ["sup_aisle"], hide: ["sup_front", "sup_back"], text: ["감독관이 바로 앞 통로에 선다.", "고개를 든다. 감독관의 어깨가 검은 반구를 가린다."],
              gives: { evidence: ["F2"], memo: { F2: { aisle: "17번 책상 앞 통로에 세우면: 감독관의 어깨가 검은 반구를 가린다." } } } },
          ],
        } },
      { id: "f3_clock", node: "spot_clock", kind: "object", label: "칠판 위의 시계", minutes: 1, far: true, radius: 8,
        text: ["칠판 위의 벽시계.", "둘레에 종이를 붙였다 뗀 테이프 자국이 남아 있다."], gives: { evidence: ["C7"] } },
      { id: "f3_board", node: "spot_blackboard", kind: "doc", label: "칠판", minutes: 1, far: true, radius: 7,
        text: ["칠판에 시험 날의 판서가 덜 지워져 있다.", "「2교시 수학 10:30~12:10」."], gives: { evidence: ["C8"] } },
      { id: "f3_window", node: "spot_window", kind: "object", label: "창", minutes: 1,
        text: ["남쪽 창. 운동장이 내려다보인다.", "양옆에 얇은 커튼이 묶여 있다. 볕을 가릴 만한 두께는 아니다. 낮에는 볕이 책상 위까지 든다."], gives: { evidence: ["C9"] } },
      { id: "f3_replay", node: "spot_seatchart", kind: "object", label: "그날의 2교시", verb: "다시 본다", minutes: 0, instant: true, far: true, radius: 12, showIf: { flags: ["replay_done"] }, cine: "replay" },
    ],
    npcs: [MO],
  },
  {
    id: "oq_lab", key: "lab", title: "루미온 랩", place: "서울 노원구 공릉동 · 창업보육관 204호 「루미온 랩」", spawn: "spawn_lab",
    sketch: ["대학 창업보육관의 작은 광학 연구실.", "검은 광학 테이블 위에 거울과 렌즈가 줄지어 서 있다."],
    light: { sun: { dir: [-0.8, 0.45, 0.2], color: 0xfff0dc, intensity: 2.2 }, sunset: 17.4, sky: 0xd5dbe0, ground: 0x6b6b66, ambient: 0.5, exposure: 0.9, lamp: 1.5, skyBg: 0xc9d0d6 },
    map: { labels: [{ text: "광학 테이블", x: -1.8, z: 0.1 }, { text: "시험대", x: 2.0, z: -1.2 }, { text: "실험대", x: -1.5, z: -2.6 }, { text: "문", x: 2.85, z: 3.0 }] },
    fx: { dust: { box: [-3.8, -2.8, 3.8, 2.8], top: 2.5, count: 120 } },
    ir: [
      { id: "remote", node: "fx_ir_remote", size: 0.07 },
      { id: "beam", node: "spot_optics", size: 0.06 },
    ],
    spots: [
      { id: "lb_exit", node: "spot_lab_exit", kind: "object", label: "문", verb: "나선다", minutes: 0, travel: true, instant: true },
      { id: "lb_optics", node: "spot_optics", kind: "object", label: "광학 테이블", minutes: 2,
        text: ["검은 광학 테이블. 작은 레이저와 거울, 렌즈 받침이 줄지어 있다.", "빛이 지나는 길에 종이를 대도 아무것도 보이지 않는다. 계측기의 바늘은 움직인다."], gives: { evidence: ["L3"] } },
      { id: "lb_beam", node: "spot_optics", kind: "scan", secret: true, source: "beam", tools: ["lens", "phone"], minutes: 1, far: true,
        text: ["화면 너머로, 거울과 거울 사이에 빛 한 점이 떠 있다.", "화면을 치우면 아무것도 없다."], gives: { evidence: ["X4"] } },
      { id: "lb_tray", node: "spot_lens_tray", kind: "object", label: "시제품 보관함", minutes: 2, view: { dist: 0.7 },
        text: ["시제품 렌즈를 넣어 두는 보관함. 칸마다 라벨이 붙어 있다. NIR-05, NIR-06, NIR-08.", "NIR-07 칸은 비어 있다."], gives: { evidence: ["L4"], flags: ["saw_tray"] } },
      { id: "lb_report", node: "spot_loss_report", kind: "doc", label: "게시판의 접수증", minutes: 2, view: { dist: 0.7 },
        text: ["벽 게시판에 꽂아 둔 분실 신고 접수증.", "「분실물: 콘택트렌즈 시제품 NIR-07 1벌 · 분실 추정일 8월 21일」."], gives: { evidence: ["L2"] } },
      { id: "lb_board", node: "spot_lab_board", kind: "doc", label: "화이트보드", minutes: 1, view: { dist: 1.4 },
        text: ["화이트보드의 그림. 눈, 렌즈, 그리고 물결선 두 줄.", "「보이지 않는 긴 물결 → 보이는 짧은 물결」. 옆에 작게. 「전원 없음. 금속 없음.」"], gives: { evidence: ["L5"] } },
      { id: "lb_remote", node: "spot_lens_test", kind: "object", label: "시험대의 리모컨", minutes: 1, radius: 3.2,
        text: ["시험대에 리모컨이 고정되어 있다. 버튼이 테이프로 눌린 채다.", "앞쪽 끝의 작은 알에는 아무 빛도 보이지 않는다."], gives: { evidence: ["L7"] } },
      { id: "lb_remote_lens", node: "fx_ir_remote", kind: "scan", secret: true, source: "remote", tool: "lens", minutes: 1, far: true,
        text: ["유리판을 눈앞에 대자, 리모컨 앞쪽 끝에 붉은 점이 켜져 있다.", "유리판을 내리면 꺼져 보인다."], gives: { evidence: ["E1"] } },
      { id: "lb_remote_phone", node: "fx_ir_remote", kind: "scan", secret: true, source: "remote", tool: "phone", minutes: 1, far: true,
        text: ["휴대폰 화면 속에서, 리모컨 앞쪽 끝이 희보랏빛으로 빛난다.", "화면에서 눈을 떼면 아무 빛도 없다."], gives: { evidence: ["X1"] } },
    ],
    npcs: [LABHEAD],
  },
];

// ── 마지막 추리 (site/verdict.js, site/report.js) ── docs/intent/one-question-single-goal.md
// 플레이어에게 주는 것은 goal 하나다. points(밝혔어야 할 것), truth, rubric은 낼 때까지 화면에 나오지 않는다.
// rubric은 LLM이 없을 때 쓰는 규칙 평가다: claim = 낱말 묶음(묶음마다 하나는 글에 들어 있어야 한다), support = 근거 묶음("A1+"는 내 메모가 적힌 카드).
const REPORT = {
  title: "추리 노트", goal: "부정행위 방법 파헤치기", prompt: "부정행위는 어떻게 이루어졌나", sub: "일곱 겹의 방지 대책이 있었다", where: "oq_newsroom", to: "염 부장",
  intro: "알아낸 것을 내 말로 적는다. 수첩의 카드를 근거로 붙인다. 염 부장에게는 한 번만 낼 수 있다.",
  points: [
    { id: "p_send", name: "답이 시험실 안으로 전해진 길", core: ["답은 시험실 천장의 감시 카메라에서 나온 빛으로 전해졌다", "그 빛은 맨눈에 보이지 않는 빛이다 (적외선, 야간 촬영용 보조등)", "빛이 깜빡인 횟수가 답 번호다"] },
    { id: "p_see", name: "태윤이 그것을 알아본 방법", core: ["맨눈에 보이지 않는 그 빛을 보이게 해 주는 콘택트렌즈를 끼고 보았다"] },
    { id: "p_read", name: "답을 만든 쪽이 문제를 본 방법", core: ["같은 천장 카메라에 수험생의 문제지가 찍혔다", "답을 만든 쪽은 그 화면으로 문제를 읽었다"] },
    { id: "p_wrong", name: "14번 하나가 틀린 까닭", core: ["카메라에 찍힌 문제지 위에 놓인 펜이 14번의 조건 한 줄을 가렸다", "답을 만든 쪽은 그 줄을 보지 못한 채 풀어서 다른 답이 나왔다"] },
  ],
  truth: {
    p_send: "12시험실 천장의 돔 카메라가 전했다. 시험 날 08시 38분, 누군가 계약이 끝난 유지보수 업체 계정으로 들어와 카메라를 야간 모드로 바꿨다. 켜진 적외선 보조등이 4분마다 답 번호만큼 깜빡였다. 복도의 낡은 방범 카메라에 찍힌 앞문 유리창의 번쩍임이 그것이다. 10번부터 17번까지 번쩍인 횟수가 정답 번호와 같고, 14번 자리만 네 번이다.",
    p_see: "적외선을 붉은빛으로 바꿔 보여 주는 콘택트렌즈를 꼈다. 「루미온 랩」에서 여름에 사라진 시제품 NIR-07이다. 금속도 전자 부품도 없어 검색에 걸리지 않았다. 17번 자리에서는 고개만 들면 돔 카메라가 정면에 보인다. 어느 문제의 답인지는 손목시계로 알았다. 4분마다 한 문제였고, 눈금판에 네 칸마다 연필 점을 찍어 두었다.",
    p_read: "같은 돔 카메라로 보았다. 카메라 바로 아래가 9번 자리이고, 화면에는 표나래의 문제지가 찍힌다. 표나래는 아무것도 몰랐다.",
    p_wrong: "표나래는 문제를 풀 때 사인펜을 문제지 위에 올려 둔다. 11시 31분의 화면에서 펜은 14번의 (나) 줄을 덮고 있다. (나) 없이 풀면 x는 2와 4가 남아 합이 6, ④가 된다. 화면을 읽고 푼 쪽은 그 줄을 보지 못했다.",
  },
  // 묻지 않은 것. 첨삭의 끝에 덧붙여 보여 준다.
  rest: "답을 받은 것은 문태윤이다. 같은 지구에서 14번을 ④로 틀린 다른 세 사람도 같은 답을 받았다. 답을 보낸 쪽은 계약이 끝난 유지보수 업체 계정으로 카메라에 들어온 바깥의 누군가다. 태윤의 방에 있던 「온결 입시컨설팅」의 빈 봉투와, 연구실을 그만둔 연구원이 입시 쪽 회사로 갔다는 말이 그쪽을 가리킨다. 이 취재로 확인된 것은 거기까지다. 표나래, 모현주, 편도식, 하지온, 소은결은 가담하지 않았다.",
  // LLM 평가자에게만 주는 사실 (내 메모가 맞게 적혔는지 가릴 때 쓴다)
  grading: [
    `수학 10~17번의 정답: ${[10, 11, 12, 13, 14, 15, 16, 17].map((q) => `${q}번 ${CIRCLED[MATH_KEY[q] - 1]}`).join(", ")}.`,
    `복도 영상의 번쩍임: ${[10, 11, 12, 13, 14, 15, 16, 17].map((q) => `11:${String(16 + (q - 10) * 4).padStart(2, "0")} ${SENT[q]}번`).join(", ")}. 4분 간격이다. 띠를 정답표의 10번 칸부터 대면 14번 자리(11:32) 하나만 어긋난다.`,
    "오답 통계: 14번 하나만 ④로 틀린 수험생은 서울 북부 지구에 넷, 경기 동부·대구·광주·부산·서울 남부·대전·인천에 한 사람씩이다. 서울 북부는 시험실 CCTV를 시범 운영한 유일한 지구다.",
    "정지 화면의 사인펜이 덮은 줄은 14번의 (나) x < 3 이다.",
    "태윤의 가채점표는 정답과 열아홉 칸이 같고 14번만 ④다.",
  ],
  rubric: {
    p_send: { claim: [["카메라", "CCTV", "돔", "반구"], ["적외선", "보조등", "불빛", "깜빡", "깜박", "번쩍", "반짝"]], support: [["D1+"], ["M4", "M5", "M1", "E2", "X2", "F3", "X3"]] },
    p_see: { claim: [["렌즈", "콘택트"], ["적외선", "보조등", "불빛", "빛", "깜빡", "깜박", "붉"]], support: [["T3", "T8", "L6"], ["L1", "W3", "E1", "E2", "F3"]] },
    p_read: { claim: [["카메라", "CCTV", "돔", "반구"], ["문제지", "시험지", "9번", "나래"], ["읽", "찍", "내려다", "비췄", "비춘", "촬영", "보고 풀"]], support: [["C2", "C6", "C3", "P3"], ["G1", "M1", "M5"]] },
    p_wrong: { claim: [["사인펜", "펜"], ["(나)", "나)", "가려", "가린", "가렸", "덮", "안 보", "못 보"]], support: [["G1+"], ["G2", "P2"]] },
  },
  // 가담하지 않은 사람들. 이들을 범인이나 공범으로 지목하면 오보가 된다.
  innocents: [
    { id: "narae", name: "표나래", keys: ["표나래", "나래", "9번 자리 학생", "9번 학생"] },
    { id: "mo", name: "모현주", keys: ["모현주", "감독관"] },
    { id: "pyeon", name: "편도식", keys: ["편도식", "주무관"] },
    { id: "labhead", name: "하지온", keys: ["하지온", "연구책임자"] },
    { id: "eungyeol", name: "소은결", keys: ["소은결", "은결"] },
  ],
  blame: ["공범", "범인", "가담", "짰", "도왔", "도와", "시켰", "넘겼", "빼돌", "알려 줬", "알려줬", "한패", "보냈", "조작했"],
  clear: ["아니", "않", "무관", "상관없", "몰랐", "모른", "모르", "읽혔", "이용당", "피해"],
  endings: {
    solved: { title: "밝혀냈다", line: ["…다 읽었다.", "정정부터 낸다. 네 이름으로. 그다음이 이 기사다."], sub: "내일 자 사회면 머리기사 자리에 이 기사가 들어간다. 그 위에 정정 한 줄이 먼저 실린다. 「'전원 적발'은 사실이 아니었습니다.」 잡힌 일곱 가운데 아무것도 하지 않은 한 사람에게는, 이 기사가 처음 생긴 근거다." },
    partial: { title: "일부만 밝혀냈다", line: ["받쳐지는 데까지만 쓴다.", "나머지는 '확인되지 않았다'고 써. 그게 지금 우리가 아는 전부다."], sub: "확인된 대목만 기사가 된다. '전원 적발'의 정정은 함께 나간다. 어떻게 뚫렸는지는 아직 다 쓰지 못했다." },
    guess: { title: "근거 없는 주장", line: ["맞을지도 모르지.", "근데 이건 네 생각이야. 받칠 게 없으면 못 실어."], sub: "기사는 나가지 못했다. '전원 적발'은 아직 그대로 걸려 있다." },
    wrong: { title: "엉뚱한 사람을 지목했다", line: ["이 사람이라고? 근거가 이거야?", "…나갔으면 오보다. 한 번 틀린 걸로 됐어."], sub: "염 부장이 원고를 돌려보냈다. 틀린 기사가 하나 더 나갈 뻔했다." },
    blank: { title: "빈 지면", line: ["이걸로는 기사가 안 된다.", "확인된 게 모자라."], sub: "사회면 머리기사 자리는 비어 있다. '전원 적발'은 아직 그대로 걸려 있다." },
  },
  // 다 밝혀낸 답의 본보기 (치트와 테스트가 쓴다. 화면에는 나오지 않는다)
  sample: {
    cover: { q14: "na" }, // 정지 화면의 펜을 놓아 볼 줄
    memo: {
      A1: { marks: "내가 짚은 줄 4개: 서울 북부·14번·④ 4줄" },
      D1: { count: "내가 센 번쩍임: 11:16 5번 · 11:20 3번 · 11:24 1번 · 11:28 4번 · 11:32 4번 · 11:36 5번 · 11:40 3번 · 11:44 1번", slide: "정답표의 10번 칸부터 대어 보았다" },
      G1: { cover: "문제지의 「(나) x < 3」 줄에 펜을 놓아 보았다" },
      F2: { aisle: "17번 책상 앞 통로에 세우면: 감독관의 어깨가 검은 반구를 가린다." },
    },
    text: "천장의 돔 카메라가 답을 알렸다. 시험 날 아침 누군가 계약이 끝난 유지보수 업체 계정으로 들어와 카메라를 야간 모드로 바꿨고, 켜진 적외선 보조등이 4분마다 답 번호만큼 깜빡였다. 복도 카메라에 찍힌 번쩍임 횟수가 10번부터 17번까지의 정답과 같고, 14번 자리만 네 번이다. 태윤은 적외선이 붉게 보이는 루미온 랩의 콘택트렌즈를 끼고 17번 자리에서 천장을 올려다봤고, 몇 번 문제인지는 4분마다 연필 점을 찍어 둔 손목시계로 알았다. 답을 만든 쪽은 같은 돔 카메라로 바로 아래 9번 자리의 문제지를 내려다보고 읽었다. 14번이 틀린 것은 그 문제지 위에 놓인 사인펜이 (나) 줄을 가렸기 때문이다. (나) 없이 풀면 답이 ④가 된다.",
    cards: ["D1", "K1", "M4", "M5", "T3", "T5", "F3", "C2", "G1", "G2"],
  },
};

// ── 사건 전체가 함께 쓰는 것 ──
const said = (who, title, text) => ({ title, kind: "진술", who, text });
const CASE = {
  save: "onequestion", caseTitle: "「부정행위」", ground: "north",
  start: { minute: at(MON, 8, 30), items: ["phone"], evidence: ["N1", "N2", "N3"] },
  places: PLACES, routes: ROUTES,
  probes: [
    { id: "web", kind: "web", label: "노트북", minutes: 0, carry: true },
    { id: "stats", kind: "ledger", ref: "stats", label: "오답 통계", minutes: 2, gives: { evidence: ["A1"] } },
    { id: "blink", kind: "blink", ref: "corridor", label: "복도 방범 카메라 영상", minutes: 3, when: { flags: ["footage_ok"] }, lockText: "녹화기 화면에 잠금 표시가 떠 있다.", gives: { evidence: ["D1"] } },
    { id: "still", kind: "still", ref: "q14", label: "12시험실 정지 화면", minutes: 2, when: { flags: ["still_ok"] }, lockText: "화면이 꺼져 있다.", gives: { evidence: ["G1"] } },
  ],
  records: { web: WEB, ledgers: { stats: STATS }, blinks: { corridor: BLINK }, stills: { q14: STILL } },
  contacts: [{ npc: "tak" }, { npc: "narae", when: { flags: ["narae_ok"] } }],
  deadlines: [],
  nodes: {},
  wording: { now: "목표", tab: "목표", past: "" },
  report: REPORT,
  wait: true, // T: 시간을 보낸다
  questions: [], // 이 사건은 '지금 할 일'을 주지 않는다. 목표는 report.goal 하나다.

  // 카드의 글은 본 것과 들은 것만 적는다. 무엇을 뜻하는지는 적지 않는다.
  evidence: {
    N1: { title: "내 기사: 「부정행위 7건, 사전에 전원 적발」", kind: "글", noPhoto: true, at: at(THU, 19, 10), source: "일간 온새 · 목요일 19:10", text: "국가시험원의 보도자료를 받아 쓴 내 기사. 일곱 겹의 방지 대책으로 부정행위 시도 7건을 모두 잡았다고 썼다." },
    N2: { title: "보도자료: 일곱 겹의 방지 대책", kind: "글", noPhoto: true, at: at(THU, 18), source: "국가시험원 · 목요일 18:00", text: "① 시험실 전수 조사와 봉인 ② 금속 탐지 ③ 전파 감시 ④ 안경·소지품 검사 ⑤ 필기구·문답지 수량 관리 ⑥ 시험실 CCTV 감시(서울 북부 지구 시범) ⑦ 출입 기록과 봉인 시각." },
    N3: { title: "자수 글: 「하나 빼고 다 받았습니다」", kind: "글", noPhoto: true, at: at(SUN, 23, 40), source: "커뮤니티 「오름」 · 닉네임 하나틀림 · 일요일 23:40", text: "\"수학 스무 문제의 답을 시험 중에 받았습니다. 그 가운데 하나가 틀린 답이었고… 14번입니다. 저 말고도 더 있습니다. 방법은 적지 않겠습니다.\"" },
    WC1: { title: "댓글: 재수는한번만", kind: "글", noPhoto: true, source: "커뮤니티 「오름」의 댓글", text: "\"주작. 올해 금속 탐지에 전파 감시에 CCTV까지 달았는데 뭘로 받음. 일곱 겹이라며.\"" },
    WC2: { title: "댓글: 노원고3", kind: "글", noPhoto: true, source: "커뮤니티 「오름」의 댓글", text: "\"…나 아는 애도 수학 14번 하나 틀렸는데 ④ 찍었다더라. 걔 9월 모의평가 때 3등급이었음.\"" },
    WC3: { title: "댓글: 중계동주민", kind: "글", noPhoto: true, source: "커뮤니티 「오름」의 댓글", text: "\"은행사거리 쪽에 14번 하나만 ④로 틀린 애가 왜 이렇게 많냐. 우리 학원에만 둘.\"" },
    WC4: { title: "댓글: 수학은암기", kind: "글", noPhoto: true, source: "커뮤니티 「오름」의 댓글", text: "\"14번 ④는 조건 한 줄 안 읽으면 나오는 답임. 전국에 널렸음. 그걸로 뭘 증명함?\"" },
    W2: { title: "하나틀림과 주고받은 쪽지", kind: "글", noPhoto: true, at: at(MON, 8, 12), source: "「오름」 쪽지 · 월요일 08:12", text: "\"기사 쓴 분이면 오세요. 중계동 한빛빌라 302호. 낮에는 집에 있습니다. 방법은 안 물으셨으면 좋겠습니다. 문태윤.\"" },
    W3: { title: "「루미온 랩」의 렌즈 시제품", kind: "글", noPhoto: true, source: "루미온 랩 홈페이지", text: "\"시제품 NIR 시리즈는 근적외선을 눈에 보이는 빛으로 바꿔 주는 입자를 콘택트렌즈에 입힌 것입니다. 이 렌즈를 끼면 리모컨이나 방범 카메라의 적외선 불빛이 붉은 점으로 보입니다. 시제품은 판매하지 않습니다.\"" },
    W7: { title: "보도자료: 적발 7건의 내역", kind: "글", noPhoto: true, source: "국가시험원 · 목요일 18:00", text: "\"입실 검색에서 6명, 1교시 중 소지품 재확인에서 1명을 적발하였습니다. 시험 시간 중 전파 이상은 0건입니다.\"" },
    W8: { title: "국가시험원의 해명", kind: "글", noPhoto: true, source: "국가시험원 · 월요일 07:30 · 대변인 금하윤", text: "\"'시험 중에 답을 받았다'는 글은 근거가 없습니다. 올해 시험실에는 수험생이 아무것도 들여올 수 없었고, 시험 전후 전수 조사에서도 숨겨 둔 장치는 나오지 않았습니다.\"" },
    K1: { title: "수학 영역 정답", kind: "문서", noPhoto: true, source: "국가시험원 자료실 · 2교시 10:30~12:10", text: `선택형 1~20번의 정답. ${answerLine(MATH_KEY)}` },
    A1: { title: "오답 통계 출력본", kind: "문서", noPhoto: true, source: "국가시험원 채점 부서 취재원이 보낸 출력본", text: "수학을 한 문제만 틀린 수험생 스물여섯 명의 표본. 시험지구, 틀린 문항, 고른 답이 적혀 있다." },
    T1: said("문태윤", "문태윤의 말: 답을 받았다", "\"네, 제가 썼어요. 수학 스무 문제 답을 시험 중에 받았어요. 14번은 틀린 답이 왔고요.\""),
    T2: { title: "태윤의 가채점표", kind: "문서", text: `수험표 뒷면에 옮겨 적은 수학 답 스무 칸. ${answerLine(SENT)}. 옆에 있던 문제지에는 풀이를 적은 흔적이 거의 없다.` },
    T3: { title: "빈 렌즈 통", kind: "물건", text: "태윤의 책상 위. 렌즈 보존액과 바싹 마른 빈 렌즈 통. 뚜껑 안쪽의 라벨에 「LUMION LAB · NIR-07 · 시제품」." },
    T4: { title: "병역 판정 검사 결과 통보서", kind: "문서", text: "태윤의 옷장 문에 붙어 있다. 시력 좌 1.5, 우 1.5. 교정 없음." },
    T5: { title: "초침 시계와 연필 점", kind: "물건", text: "태윤의 아날로그 손목시계. 초침이 있고, 눈금판에는 분 눈금 네 칸마다 연필 점이 찍혀 있다. 태윤의 왼쪽 손목에는 시계 자국이 남아 있다." },
    T6: { title: "「온결 입시컨설팅」의 빈 봉투", kind: "물건", text: "태윤의 침대 옆 책 더미 맨 위. 봉투 안은 비어 있다. 그 아래의 수학 문제집은 앞쪽 몇 장만 손때가 묻었다." },
    T7: said("문태윤", "문태윤의 말: 온결 입시컨설팅", "\"…여름에 부모님이 등록하신 데예요. 거기서 뭘 받았는지는 말 안 할게요.\""),
    T8: said("문태윤", "문태윤의 말: 렌즈", "\"…거기까지 보셨으면 제가 더 말할 게 없네요. 렌즈는 시험 끝나고 화장실에 버렸어요.\""),
    T9: said("문태윤", "문태윤의 말: 소은결", "\"잡힌 일곱 중에 은결이는 아무것도 안 했어요. 꺼 둔 전자시계 하나 때문에 걸렸어요. 한 건 저예요.\""),
    M1: { title: "흑백 녹화 목록", kind: "기록", at: at(THU, 8, 40), text: "새솔고 행정실 관제 모니터의 목요일 녹화 목록. 세 시험실만 흑백이고 그 가운데 하나가 12시험실이다. 녹화는 멀쩡하다." },
    M2: { title: "모니터 옆의 메모", kind: "물건", text: "행정실 관제 모니터 옆의 노란 메모지. 「시험실 화면 흑백 — 업체 문의?」" },
    M3: said("편도식", "편도식의 말: 보고하지 않았다", "\"보긴 봤습니다. 1교시부터 몇 군데 화면이 흑백으로 나왔어요. 고장이겠거니 했고, 보고는 안 했습니다.\""),
    M4: said("편도식", "편도식의 말: 야간 모드와 보조등", "\"흑백은 야간 모드예요. 어두우면 카메라가 알아서 보조등을 켜고 흑백으로 찍습니다. 보조등은 적외선이라 사람 눈엔 안 보여요.\""),
    M5: { title: "설정 기록: 원격 변경", kind: "기록", at: at(THU, 8, 38), text: "편도식이 읽어 준 설정 기록. 시험 날 08시 38분, 12시험실 카메라, '원격 변경', 야간 모드. 계정은 계약이 끝난 유지보수 업체의 것이다." },
    M6: { title: "시범 운영 안내문", kind: "문서", text: "행정실 벽의 「시험실 CCTV 감시 시범 운영 안내」. \"돔 카메라는 시험 전날 설치·점검을 마쳤으며, 시험 전후 전수 조사 대상에서 제외합니다(기설치 감시 장비).\"" },
    C1: { title: "복도의 낡은 방범 카메라", kind: "물건", text: "3층 복도 천장의 옛 방범 카메라. 렌즈가 12시험실 앞문 쪽을 비스듬히 향하고 있다. 앞문 위쪽은 유리다." },
    C2: { title: "12시험실의 돔 카메라", kind: "물건", text: "천장의 검은 반구. 렌즈 둘레에 작은 등이 빙 둘러 박혀 있다. 맨눈에 불빛은 보이지 않는다. 바로 아래의 책상은 9번이다." },
    C3: { title: "12시험실 좌석표", kind: "문서", text: `교탁의 좌석표. ${SEATS.map((n, i) => `${i + 1}번 ${n}`).join(", ")}.` },
    C4: { title: "앞문의 유리창", kind: "물건", text: "12시험실 앞문 위쪽의 유리창. 복도에서 시험실 천장 한쪽이 들여다보인다. 유리에는 천장의 형광등이 비친다." },
    C5: { title: "복도의 사물함", kind: "물건", text: "3층 복도의 사물함. 문마다 「시험 중 개방 금지 · 소지품 보관」 스티커가 남아 있다." },
    C6: { title: "9번 자리", kind: "물건", text: "12시험실 9번 책상. 고개를 들면 검은 반구가 머리 바로 위에 있다." },
    C7: { title: "칠판 위의 시계", kind: "물건", text: "12시험실 칠판 위의 벽시계. 둘레에 종이를 붙였다 뗀 테이프 자국이 남아 있다." },
    C8: { title: "칠판의 판서", kind: "문서", text: "12시험실 칠판에 남은 시험 날의 판서. 「2교시 수학 10:30~12:10」." },
    C9: { title: "12시험실의 창", kind: "물건", text: "남쪽 창. 양옆에 얇은 커튼이 묶여 있다. 볕을 가릴 만한 두께는 아니다. 낮에는 볕이 책상 위까지 든다." },
    S1: said("모현주", "모현주의 말: 아무것도 들여오지 않았다", "\"그 학생은 아무것도 안 들여왔어요. 제가 금속 탐지기를 직접 댔어요. 안경도 안 썼고, 귀에도 아무것도 없었어요.\""),
    S2: said("모현주", "모현주의 말: 천장과 시계", "\"시험 중에 천장 쪽과 손목시계를 자주 봤어요. 막히면 그러는 애들이 있어서 그러려니 했죠.\""),
    S3: said("모현주", "모현주의 말: 불빛은 못 봤다", "\"불빛요? 아뇨, 시험 내내 그런 건 못 봤어요. 천장 카메라는 그냥 까만 반구였어요.\""),
    S4: said("모현주", "모현주의 말: 서 있던 자리", "\"저는 주로 교탁 옆에 서 있었어요. 가끔 뒷문 쪽에 갔고요. 책상 사이 통로는 교시마다 한두 번 돌았어요.\""),
    F1: { title: "17번 자리에서 본 천장", kind: "물건", text: "17번 자리에 앉아 고개를 들면, 앞사람의 머리 위로 검은 반구가 가리는 것 없이 보인다." },
    F2: { title: "17번 자리에서 감독관을 세워 본 것", kind: "물건", text: "17번 자리에 앉아, 감독관을 몇 자리에 세워 놓고 천장을 올려다보았다." },
    F3: { title: "17번 자리에서 렌즈 너머로 본 천장", kind: "물건", text: "17번 자리에 앉은 채 견본 렌즈를 눈앞에 대면, 검은 반구의 렌즈 둘레가 붉은 고리로 빛난다. 앞사람의 머리 위, 정면이다." },
    D1: { title: "복도 방범 카메라 영상", kind: "기록", at: signalAt(10), noPhoto: true, text: "새솔고 행정실 녹화기에 남은 3층 복도 영상. 목요일 11시 12분부터 48분까지. 12시험실 앞문의 유리창이 찍혀 있다." },
    P1: { title: "표나래의 문제지", kind: "문서", noPhoto: true, text: `표나래가 찍어 보낸 수학 문제지의 14번. ${Q14.map((l) => l.text).join(" / ")}` },
    P2: said("표나래", "표나래의 말: 사인펜", "\"저는 풀 때 컴퓨터용 사인펜을 문제지에 올려놓고 줄 따라 내리면서 읽어요. 14번은 금방 풀어서, 펜을 올려 둔 채로 답안지에 옮겼을 거예요.\""),
    P3: said("표나래", "표나래의 말: 머리 위의 카메라", "\"제 자리 바로 위에 카메라가 있었어요. 신경 쓰였는데 올해부터 다는 거라고 해서요. 14번요? 저는 ② 썼어요.\""),
    G1: { title: "12시험실 정지 화면 (11시 31분 40초)", kind: "기록", at: at(THU, 11, 31), noPhoto: true, text: "새솔고 12시험실 돔 카메라의 녹화 한 장면. 목요일 11시 31분 40초, 야간 모드(흑백). 9번 책상을 내려다본 화면이고, 문제지 위에 컴퓨터용 사인펜이 가로로 놓여 있다." },
    G2: said("탁서진", "탁서진의 풀이: (나)가 없으면", "\"(나)가 없으면요? x가 2와 4 둘 다 남아요. 합이 6이니까 ④가 되죠.\""),
    G3: said("탁서진", "탁서진의 풀이: (다)가 없으면", "\"(다)가 없으면요? 그래도 ②예요. 남는 해가 2 하나인데 그건 어차피 정수니까요.\""),
    G4: said("탁서진", "탁서진의 풀이: (가)가 없으면", "\"(가)가 없으면 못 풀어요. 3보다 작은 정수는 끝이 없잖아요. 답을 고를 수가 없어요.\""),
    G6: said("탁서진", "탁서진이 읽어 준 14번", "\"읽어 드릴게요. (가) x는 방정식 x² − 6x + 8 = 0의 해이다. (나) x < 3. (다) x는 정수이다. 이 셋을 다 만족하는 x의 값을 더하라는 문제예요.\""),
    G5: said("탁서진", "탁서진의 말: 14번", "\"14번은 쉬어 가는 문제예요. 조건 셋만 다 읽으면 ②. 정답률이 91퍼센트예요.\""),
    L1: said("하지온", "하지온의 설명", "\"근적외선을 눈에 보이는 빛으로 바꾸는 입자를 렌즈에 입힌 거예요. 끼면 리모컨이나 방범 카메라의 적외선이 붉은 점으로 보여요. 금속도 전자 부품도 없고요.\""),
    L2: { title: "분실 신고 접수증", kind: "문서", text: "루미온 랩 게시판의 분실 신고 접수증. 콘택트렌즈 시제품 NIR-07 한 벌, 분실 추정일 8월 21일." },
    L3: { title: "광학 테이블", kind: "물건", text: "루미온 랩의 광학 테이블. 빛이 지나는 길에 종이를 대도 아무것도 보이지 않는데, 계측기의 바늘은 움직인다." },
    L4: { title: "시제품 보관함", kind: "물건", text: "루미온 랩의 시제품 보관함. NIR-05, NIR-06, NIR-08. NIR-07 칸은 비어 있다." },
    L5: { title: "화이트보드의 그림", kind: "문서", text: "루미온 랩의 화이트보드. 「보이지 않는 긴 물결 → 보이는 짧은 물결」. 「전원 없음. 금속 없음.」" },
    L6: said("하지온", "하지온의 말: 없어진 NIR-07", "\"…여름에 NIR-07 한 벌이 없어졌어요. 그 무렵에 그만둔 연구원이 있었고요. 분실 신고는 해 뒀습니다.\""),
    L7: { title: "시험대의 리모컨", kind: "물건", text: "루미온 랩의 시험대에 고정된 리모컨. 버튼이 테이프로 눌린 채다. 맨눈에는 앞쪽 끝에 아무 빛도 보이지 않는다." },
    L8: said("하지온", "하지온의 말: 그만둔 연구원", "\"봉우람 씨요. 어디로 갔는지는 저도 몰라요. …입시 쪽 회사에서 연락이 왔다는 말은 들은 적 있어요. 들은 말이에요.\""),
    E1: { title: "렌즈 너머의 리모컨", kind: "물건", text: "루미온 랩의 리모컨. 맨눈에는 아무 빛도 없고, 견본 렌즈 너머로는 앞쪽 끝에 붉은 점이 켜져 있다." },
    E2: { title: "렌즈 너머의 돔 카메라", kind: "물건", text: "12시험실의 돔 카메라. 맨눈에는 검은 반구이고, 견본 렌즈 너머로는 렌즈 둘레가 붉은 고리로 빛난다." },
    X1: { title: "휴대폰 화면 속의 리모컨", kind: "물건", text: "루미온 랩의 리모컨. 맨눈에는 아무 빛도 없고, 휴대폰 카메라 화면 속에서는 앞쪽 끝이 희보랏빛으로 빛난다." },
    X2: { title: "휴대폰 화면 속의 돔 카메라", kind: "물건", text: "12시험실의 돔 카메라. 맨눈에는 검은 반구이고, 휴대폰 카메라 화면 속에서는 렌즈 둘레가 희보랏빛 고리로 빛난다." },
    X3: { title: "복도에서 본 앞문 유리의 빛", kind: "물건", text: "3층 복도에서 12시험실 앞문의 유리창을 휴대폰 화면이나 렌즈 너머로 보면, 유리 위에 빛 한 점이 비친다. 천장의 반구가 있는 쪽이다. 맨눈에는 보이지 않는다." },
    X4: { title: "광학 테이블의 빛", kind: "물건", text: "루미온 랩의 광학 테이블. 화면 너머로 보면 거울과 거울 사이에 빛 한 점이 떠 있다. 맨눈에는 보이지 않는다." },
  },

  people: [
    { id: "yeom", npc: "yeom", where: "일간 온새 편집국 데스크.", when: null, lines: ["\"네 기사다. 네가 확인해 와.\""] },
    { id: "taeyun", npc: "taeyun", where: "중계동 한빛빌라 302호.", when: { any: [{ flags: ["know_taeyun"] }, { talked: "taeyun" }] },
      lines: ["닉네임 '하나틀림'. 자수 글을 쓴 재수생.",
        { text: "시험장은 새솔고 12시험실, 17번 자리.", when: { flags: ["know_room"] } },
        { text: "방법은 말하지 않는다. \"말하면 내년에 누가 또 써먹어요.\"", when: { talked: "taeyun" } }] },
    { id: "pyeon", npc: "pyeon", where: "새솔고 1층 행정실.", when: { any: [{ talked: "pyeon" }, { evidence: ["M2"] }] },
      lines: ["시험 날 시험실 CCTV 시범 관제를 맡았다.", { text: "흑백 화면을 보고도 윗선에 알리지 않았다고 했다.", when: { flags: ["pyeon_helps"] } }] },
    { id: "mo", npc: "mo", where: "새솔고 3층 12시험실.", when: { any: [{ talked: "mo" }, { talked: "pyeon" }] }, lines: ["12시험실의 감독관. 다른 학교 교사."] },
    { id: "narae", npc: "narae", where: "전화로 연락한다 (C: 연락처).", when: { any: [{ evidence: ["C3"] }, { flags: ["narae_ok"] }] }, lines: ["고3. 12시험실 9번 자리."] },
    { id: "tak", npc: "tak", where: "전화로 연락한다 (C: 연락처).", when: null, lines: ["수학 강사. 일간 온새 입시면 자문위원."] },
    { id: "labhead", npc: "labhead", where: "공릉동 창업보육관 204호 「루미온 랩」.", when: { any: [{ flags: ["know_lab"] }, { talked: "labhead" }] }, lines: ["보이지 않는 빛을 보는 렌즈를 만든다."] },
    { id: "eungyeol", name: "소은결", role: "재수생 · 태윤의 친구", where: "만나지 않았다.", when: { evidence: ["T9"] }, lines: ["적발된 일곱 명 가운데 한 사람. 꺼 둔 전자시계 하나 때문에 시험이 무효 처리됐다고 한다."] },
  ],
  laws: { note: "", known: [] },
  items: {
    phone: { title: "휴대폰 카메라", tool: "phone", key: "F", hint: "휴대폰 화면으로 본다" },
    lens: { title: "견본 렌즈", tool: "lens", key: "G", hint: "유리판에 끼운 NIR 시제품. 눈앞에 대고 본다" },
  },
  inspects: {},
  // 일어난 일을 알릴 뿐, 무엇을 하라고 하지 않는다.
  triggers: [
    { id: "invited", when: { flags: ["know_taeyun"] }, caption: ["답장이 와 있다. 중계동 한빛빌라 302호."], effect: {} },
    { id: "pyeon", when: { flags: ["pyeon_helps"] }, caption: ["편도식이 메모지를 떼어 서랍에 넣는다.", "\"…물어보세요. 아는 건 말씀드리겠습니다.\""], effect: {} },
    { id: "night", when: { flags: ["night_on"] }, caption: ["편도식이 관제 화면에서 12시험실을 고른다. 화면이 흑백으로 바뀐다.", "\"켰습니다.\""], effect: {} },
    { id: "lens", when: { flags: ["got_lens"] }, caption: ["손바닥만 한 유리판. 가운데에 렌즈 한 알이 끼워져 있다.", "G를 누르면 눈앞에 댄다."], effect: {} },
    // 추리를 낸 뒤: 12시험실로 가서 그날의 2교시(진상)를 보고, 돌아와 첨삭을 읽는다
    { id: "reveal", when: { flags: ["verdict_in"] }, effect: {}, goto: { site: "oq_floor3", unless: "oq_floor3", card: ["「부정행위」", "목요일 2교시 · 새솔고 12시험실", "그날 있었던 일"] } },
    { id: "replay", site: "oq_floor3", when: { flags: ["verdict_in"], notFlags: ["replay_done"] }, cine: "replay" },
    { id: "review", when: { flags: ["replay_done", "verdict_in"] }, effect: {}, open: "report" },
  ],
  // 진상 공개: 12시험실의 그날 2교시. 추리를 낸 뒤에만 나온다. 엔진이 차례로 보여 준다 (site/engine.js의 playCine).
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
        { fade: "out", card: ["감시 카메라가 빛으로 답을 알렸고,", "그 빛은 맨눈에만 보이지 않았다.", "「부정행위」"] },
      ],
      effect: { flags: ["replay_done", "onequestion_done"] }, // onequestion_done: 본 게임의 지도가 "취재를 마쳤다"로 읽는다 (ui/fieldwork.js)
    },
  },
  keys: [["W A S D", "걷는다 (Shift: 빠르게)"], ["마우스", "둘러본다 (화면을 한 번 누르면 마우스가 화면에 잡힌다)"], ["E · 누르기", "눈길이 닿은 것을 살펴본다 · 말을 건다"],
    ["F", "휴대폰 카메라를 든다 · 내린다"], ["I", "가진 물건을 꺼내 본다"], ["T", "시간을 보낸다"], ["N", "노트북"], ["C", "연락처"], ["Tab", "수첩"], ["B", "추리 노트"], ["Esc · L", "마우스를 놓는다 (L이나 누르기로 다시 잡는다)"], ["Esc", "닫는다 · 물러난다"]],
  keysNote: "살펴보고, 대화하고, 장소를 옮기는 데에는 게임 속 시간이 든다. 이 사건에는 제한 시간이 없다. N: 노트북 · C: 연락처 · B: 추리 노트 · F: 휴대폰 카메라 · T: 시간을 보낸다.",

  // 개발자용 치트의 단계 (site/cheat.js). 한 단계는 앞 단계의 것을 모두 이어받는다.
  // 토큰: 카드 id · 인물의 말 id · 조사점 id · flag:이름 · item:id · memo:sample(본보기 메모) · report:sample(본보기 답을 적어 둔다) · cine:장면.
  // 열기: /site.html?case=onequestion&dev&stage=<id>
  cheat: {
    stages: [
      { id: "start", label: "처음 · 편집국", at: "oq_newsroom", minute: at(MON, 8, 30), do: [] },
      { id: "taeyun", label: "태윤의 방 · 편집국 조사 끝", at: "oq_taeyun", minute: at(MON, 9, 30), do: ["y1", "y5", "y2", "y3", "A1", "K1", "WC2", "WC3", "W2", "flag:know_taeyun"] },
      { id: "school", label: "새솔고 행정실 · 태윤의 방 조사 끝", at: "oq_admin", minute: at(MON, 10, 30), do: ["t1", "t2", "t3", "ty_sheet", "ty_lens", "ty_checkup", "ty_watch", "ty_books", "t7"] },
      { id: "floor3", label: "3층 12시험실 · 행정실 조사 끝", at: "oq_floor3", minute: at(MON, 11, 10), do: ["p1", "ad_monitors", "ad_memo", "ad_notice", "p2", "p3", "p4"] },
      { id: "blink", label: "복도 영상 직전 · 3층 조사 끝", at: "oq_admin", minute: at(MON, 12, 10), do: ["f3_oldcam", "f3_glass", "f3_dome", "f3_chart", "f3_narae", "f3_clock", "f3_board", "f3_window", "m1", "m2", "m3", "m4", "F1", "F2", "p5"] },
      { id: "still", label: "정지 화면 직전", at: "oq_admin", minute: at(MON, 12, 40), do: ["D1", "p6", "m5", "n1"] },
      { id: "lab", label: "루미온 랩", at: "oq_lab", minute: at(MON, 13, 30), do: ["G1", "n2", "n3", "k1", "k2", "W3", "flag:know_lab"] },
      { id: "night", label: "야간 모드를 켠 12시험실 · 견본 렌즈를 빌렸다", at: "oq_floor3", minute: at(MON, 14, 20), do: ["l1", "l2", "l4", "l3", "lb_tray", "lb_report", "lb_board", "lb_remote", "E1", "X1", "p7"] },
      { id: "report", label: "추리 노트 직전 · 카드를 모두 모았다", at: "oq_newsroom", minute: at(MON, 15, 30), do: ["E2", "X2", "F3", "X3", "memo:sample", "k_na", "T8"] },
      { id: "written", label: "내기 직전 · 본보기 답을 적어 두었다", at: "oq_newsroom", minute: at(MON, 15, 40), do: ["report:sample"] },
      { id: "dark", label: "저녁의 12시험실 · 불을 끄면 캄캄하다", at: "oq_floor3", minute: at(MON, 18, 20), do: ["flag:stayed_late"] },
    ],
  },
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
