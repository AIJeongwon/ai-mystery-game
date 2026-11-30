// 국가 지도와 거기에 꽂히는 사건 — 지도에서는 개요만 보인다. 자세한 것은 현장(3D)의 사건 자료(data/sites/)에 있다.
// 새 사건은 CASE_PINS에 한 줄을 더한다. 그 나라에 시·도 지도가 있어야 한다(NATION_MAPS).
//
//   id        사건의 이름. data/sites의 사건 id와 같다 (/site.html?case=<id>)
//   country   세계지도의 나라 번호      region  시·도의 번호(assets/geo/admin1-<나라>.json)      at  [경도, 위도]
//   eyebrow   제목 위의 작은 글씨       title   사건의 제목
//   where     곳 (지도에서 보이는 만큼만)       when  때       travel  가는 데 걸리는 시간
//   outline   개요. 누구나 아는 것만 적는다. 현장에서 알아낼 것은 적지 않는다
//   first     현장에 처음 들어설 곳과 시각. 사건 자료와 같아야 한다 (tests/nation.test.mjs가 본다)
//   wire      세계지도 위로 흐르는 그날 아침의 소식. 개요와 마찬가지로 현장에서 알아낼 것은 적지 않는다
//   shelved   지도에 올리지 않는다. 자료는 남아 있어 주소(/site.html?case=<id>)로는 열린다
//
// 실제 지명만 쓴다. 사람, 학교, 학원, 기관, 매체의 이름은 모두 지어낸 것이다.

// 시·도 지도가 있는 나라. 경계 자료는 tools/build-admin1.mjs가 만든다(assets/geo/admin1-<나라 번호>.json).
//   fit   처음에 화면에 채울 범위 [[서, 남], [동, 북]]. 멀리 떨어진 섬 때문에 본토가 작아지지 않게 한다
//   grat  경위선 간격(도)
export const NATION_MAPS = {
  "410": { fit: [[124.9, 33.0], [130.1, 38.75]], grat: 1 },
  "392": { fit: [[127.4, 25.9], [146.0, 45.7]], grat: 2 },
};
export const hasNationMap = (id) => Boolean(NATION_MAPS[id]);

// 기자가 사는 곳 — 국가 지도에 '현재 위치'로 찍힌다.
export const HOME_BASE = { country: "410", region: "KR-11", at: [126.905, 37.556], label: "망원동 옥탑방" };

export const CASE_PINS = [
  {
    // 3D 캠페인의 사건 (docs/roadmap/scenario-one-question.md). 2026-11-28에 지도에 올렸다
    id: "onequestion", country: "410", region: "KR-11", at: [126.978, 37.566],
    eyebrow: "사건", title: "「부정행위」",
    where: "서울", when: "수능 나흘 뒤, 월요일 아침",
    travel: "서울 시내입니다. 별도의 이동 시간이 들지 않습니다.",
    wire: [
      { src: "국가시험원", text: "\"시험 중에 답을 받았다는 글은 근거 없다\" 아침 일찍 해명 발표" },
      { src: "오름", text: "일요일 밤의 글 「하나 빼고 다 받았습니다」 조회 8만 넘겨" },
      { src: "일간 온새", text: "지난 목요일 보도 「부정행위 7건, 사전에 전원 적발」" },
      { src: "학원가", text: "수능 끝난 은행사거리, 재수 선행반 현수막 내걸려" },
      { src: "날씨", text: "서울 흐림 · 아침 기온 1도 · 은행잎 거의 져" },
    ],
    outline: [
      "지난 목요일, 대학수학능력시험이 전국에서 치러졌다.",
      "국가시험원은 부정행위 시도를 시험 전에 모두 잡아냈다고 발표했다. 나는 그 발표를 받아 기사로 썼다.",
      "일요일 밤, 수험생 커뮤니티에 글 하나가 올라왔다. 시험 중에 답을 받았고, 하나만 빼고 다 맞혔다는 글이다.",
    ],
    first: { place: "서울 중구 · 일간 온새 편집국", clock: "월요일 오전 8시 30분" },
  },
  {
    // 옛 3D 캠페인의 프롤로그. 「부정행위」가 대신하므로 지도에서는 내렸다 (자료와 현장은 그대로 있다)
    shelved: true,
    id: "prologue", country: "410", region: "KR-11", at: [126.875, 37.527],
    eyebrow: "프롤로그", title: "「시험 전」",
    where: "서울", when: "수능 다음 날, 금요일 아침",
    travel: "서울 안이다. 가는 데 시간이 들지 않는다.",
    wire: [
      { src: "일간 세한", text: "이번 수능 철저한 감독 이행 끝에 시험 전 AI부정행위 전부 검거" },
      { src: "국가시험관리원", text: "대학수학능력시험 시행 결과 발표" },
      { src: "수험생 광장", text: "가채점 인증 글 하나에 밤새 댓글 수백 개" },
      { src: "학원가", text: "수능 다음 날 아침, 「기적의 재수」 현수막 내걸려" },
      { src: "날씨", text: "서울 맑음 · 아침 기온 3도 · 은행잎 절정" },
    ],
    outline: [
      "목요일, 대학수학능력시험이 전국에서 치러졌다.",
      "당국은 시험이 시작되기 전에 부정행위를 모두 잡아냈다고 발표했다.",
      "그날 밤, 수험생 커뮤니티가 시끄러워졌다.",
    ],
    first: { place: "서울 마포구 · 망원동 옥탑방", clock: "금요일 오전 8시" },
  },
];

// 지도에 올라 있는 사건
export const OPEN_PINS = CASE_PINS.filter((c) => !c.shelved);
export const casesIn = (country) => OPEN_PINS.filter((c) => c.country === country);
export const caseCounts = () => OPEN_PINS.reduce((m, c) => ((m[c.country] = (m[c.country] || 0) + 1), m), {});
