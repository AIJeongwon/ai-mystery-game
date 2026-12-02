// 현장 취재로 여는 장 — 지도에 올라 있는 사건(data/cases.js. 지금은 「부정행위」)의 현장까지 데려간다.
// 줄거리와 조사는 3D 현장에 있다 (data/sites/one-question.js, /site.html?case=onequestion). 장의 id는 옛 저장과 맞추려고 prologue로 둔다.
// 본 게임에서 이 장이 하는 일은 현장까지 데려가는 것뿐이다: 세계지도 → 국가 지도 → 사건 개요 → 현장.
// (진행 순서는 docs/dev/site.md의 '본 게임에서 들어가기'. 화면은 ui/fieldwork.js와 ui/nation.js가 맡는다.)
const flag = (k) => (g) => Boolean(g.campaign.flags[k]);

export const PROLOGUE = {
  id: "prologue",
  label: "사건 · 부정행위",
  // 현장 취재로 진행하는 장: 경영 화면과 세계 시뮬레이션을 쓰지 않는다 (core/store.js의 FIELD_CHAPTERS와 맞춘다)
  field: true,
  beats: [
    {
      id: "p_entry",
      enter: (api) => api.flag("quietWorld"),
      // 추리를 내고 평가를 받으면(ui/fieldwork.js가 caseResult를 적는다) 제목과 안내가 결과로 바뀐다
      objective: {
        title: (g) => {
          const r = g.campaign.flags.caseResult;
          return r ? `취재 완료 · ${r.title}` : "사건이 난 곳으로 간다";
        },
        hint: (g) => {
          const r = g.campaign.flags.caseResult;
          if (r) return `추리 평가: ${r.proven}/${r.total} 증거로 밝힘. 사건 개요에서 평가 결과와 첨삭을 다시 볼 수 있다.`;
          return g.campaign.flags.departed ? "취재는 현장에서 이어진다. 사건 개요에서 현장으로 돌아간다." : "지도에는 개요만 있다. 자세한 것은 현장에서 찾는다.";
        },
        items: [
          { id: "nation", text: "세계지도에서 대한민국을 누른다", check: flag("nationOpened") },
          { id: "case", text: "서울의 사건을 눌러 개요를 읽는다", check: flag("caseSeen") },
          { id: "site", text: "현장으로 간다", check: flag("departed") },
          { id: "result", text: "편집국에 추리를 내고 평가를 받는다", check: flag("caseResult") },
        ],
      },
      // 현장에서 본 게임으로 돌아오는 길은 아직 정하지 않았다. 이 장은 여기서 다음 장으로 넘어가지 않는다.
      done: () => false,
    },
  ],
};
