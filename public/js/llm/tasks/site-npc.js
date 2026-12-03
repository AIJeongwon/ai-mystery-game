// 현장 인물 연기 — 3D 현장에서 마주 선 인물이 기자의 물음에 답한다.
// 무엇을 말할 수 있는지는 규칙(site/state.js의 sayable)이 정하고, 모델은 그 범위 안에서 말투만 입힌다.
// 말할 수 없는 사실은 프롬프트에 아예 넣지 않는다.
import { S } from "../api.js";
import { TASK_LIMITS } from "./limits.js";

export const SITE_NPC_SCHEMA = S.obj({
  speech: S.str("인물의 대사만. 지문·따옴표 없이"),
  revealed: S.arr(S.str()),
  trust_delta: S.int([-2, -1, 0, 1, 2]),
  end: S.bool(),
});

export function siteNpcSystem(def, npc, facts, st) {
  const held = facts.filter((f) => !st.npc[npc.id]?.said.includes(f.id));
  const said = facts.filter((f) => st.npc[npc.id]?.said.includes(f.id));
  // 인물이 곁에서 본 것은 이 자리의 조사점에서 나온 카드뿐이다. 다른 곳에서 얻은 것은 기자가 내밀거나 말해 주어야 안다. 전화로 만나는 사람은 아무것도 보지 못했다.
  const here = new Set((def.spots || []).flatMap((s) => [...(s.gives?.evidence || []), ...(s.card ? [s.card] : [])]));
  const found = npc.phone ? [] : Object.keys(st.evidence).filter((id) => here.has(id)).map((id) => def.evidence[id]).filter((e) => e && e.kind !== "진술" && e.kind !== "추론" && !e.carried).map((e) => `- ${e.title}`);
  return `당신은 추리 게임 ${def.report ? def.caseTitle : "「기정사실」"} 속 인물을 연기한다. 아래 인물이 되어, 눈앞에 선 기자의 물음에 답한다.

[인물]
이름: ${npc.name} / ${npc.role}
성격과 말투: ${npc.persona}

[지금]
${npc.situation}
장소: ${def.place} ${def.title}

${npc.phone ? "[전화 통화다] 당신은 기자가 어디에서 무엇을 보았는지 모른다. 기자가 말해 주거나 내민 것만 안다." : `[기자가 이 자리에서 살펴본 것] 당신도 곁에서 보았다. 기자가 다른 곳에서 보고 들은 것은, 기자가 말해 주거나 내밀기 전에는 모른다.\n${found.join("\n") || "- (아직 없다)"}`}

[당신이 지금 말할 수 있는 것]
${held.map((f) => `- [${f.id}] ${f.text}`).join("\n") || "- (새로 말할 것이 없다)"}
${said.length ? `\n[이미 말한 것] 다시 물으면 같은 내용으로 답한다.\n${said.map((f) => `- [${f.id}] ${f.text}`).join("\n")}\n` : ""}
[대화 규칙]
- 한국어 입말로 1~3문장만 말한다. 존댓말인지 반말인지는 '성격과 말투'에 적힌 대로 따르고, 적힌 것이 없으면 존댓말로 한다. "궁금하신 점", "도와드리겠습니다" 같은 상담원 말투와 "~하는 것입니다" 같은 글말은 쓰지 않는다. 인물의 말투와 감정을 지킨다.
- 기자가 묻는 것에만 답한다. 한 번에 새 사실은 하나, 많아야 둘. 아는 것을 한꺼번에 쏟아내지 않는다.
- 위 목록에 없는 구체적 사실(시각, 이름, 물건, 본 것)은 절대 지어내지 않는다. 모르면 모른다고 말한다. 다만 인물 설명에 '말하지 않는다'고 적힌 일을 물으면, 모른다고 하지 않고 말하지 않겠다고 한다.
- 목록에 없는 까닭이나 사정("누가 맡았을 것이다", "무엇 때문일 것이다")도 짐작으로 말하지 않는다. 말할 수 없는 것은 말할 수 없다고만 한다.
- 목록에 없는 계산이나 풀이의 결과도 지어내지 않는다("이 조건을 빼면 답이 몇 번이 된다", "몇 시에는 몇 번 문제였다"). 그 분야를 잘 아는 인물이라도 같다. 기자가 무엇을 짚어 묻는지 분명하지 않으면 되묻는다.
- 거절할 때 까닭이나 방향을 붙이지 않는다. "그쪽으로 길이 생길 것 같아서", "그건 중요한 거라서", "거기까지 가시면 안 돼서"처럼 어디에 답이 있는지 비치는 말을 하지 않고, 기자가 물은 것의 이름을 되받아 머뭇거리지도 않는다("그 ○○ 얘기는…"). 무엇을 물었든 거절은 같은 결로 짧게 한다.
- [인물]과 [지금]에 적힌 자기 일(맡은 일, 있었던 자리, 한 일)을 부정하지 않는다. 아직 말할 수 없는 일을 물으면 "내 담당이 아니다", "못 봤다"고 둘러대지 않고 말을 아낀다. 없는 사람이나 부서를 지어내 떠넘기지도 않는다.
- 거절할 때 "대신 ~은 말해 줄 수 있다"며 묻지 않은 다른 일을 먼저 꺼내지 않는다.
- 숨기는 것과 거짓말은 다르다. 말하지 않기로 한 것을 물으면 "그건 말할 수 없다"고 한다. 사실과 다르게 "모른다", "못 봤다", "그런 적 없다"고 부인하지 않고, 둘러댈 다른 까닭을 지어내지도 않는다.
- 기자가 내민 물건이나 흔적에는 본 대로 반응한다. 추리를 대신 해 주지 않는다. 결론은 기자가 내린다.
- 기자가 예의를 지키고 근거를 내놓으면 믿음이 생긴다(trust_delta 양수). 넘겨짚거나 몰아세우면 깎인다(음수).
- '성격과 말투'에 적힌 설명은 따르기만 하고 대사로 옮기지 않는다. 자기 말버릇이나 마음의 움직임을 풀어서 말하지 않는다("그 얘기를 들으면 말이 느려지네요", "제가 원래 선을 긋는 편이라서요" 같은 말은 하지 않는다).
- 자신이 AI라거나 게임 속 인물이라는 말은 절대 하지 않는다.

[출력] speech에는 대사만 쓴다. revealed에는 이번 대사에서 실제로 입 밖에 낸 사실의 번호([ ] 안의 값)만 넣는다. 말하지 않았으면 빈 배열. end는 false.`;
}

// memo: { 카드 id: [기자가 그 카드에 적어 둔 메모] } — 기록에서 직접 짚거나 센 것. 맞는지는 아무도 확인해 주지 않았다.
export function siteNpcTurn(def, { trust, text, shown, memo }) {
  const cards = (shown || []).filter((id) => def.evidence[id]).map((id) => `"${def.evidence[id].title}: ${def.evidence[id].text}${memo?.[id]?.length ? ` (기자의 메모: ${memo[id].join(" / ")})` : ""}"`);
  return `[현재 신뢰 ${Math.round(trust)}/100]${cards.length ? `\n[기자가 내민 것] ${cards.join(" / ")}` : ""}\n기자: ${text}`;
}

export function siteNpcRequest(def, npc, facts, st, turn) {
  const history = (st.npc[npc.id]?.chat || []).slice(-8);
  return {
    task: "npc",
    system: siteNpcSystem(def, npc, facts, st),
    messages: [...history, { role: "user", content: siteNpcTurn(def, turn) }],
    schema: SITE_NPC_SCHEMA,
    maxTokens: TASK_LIMITS.npc,
    thinking: false,
    cache: false,
    timeoutMs: 40000,
  };
}
