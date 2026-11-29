# 의도: 「한 문제」 기준 문서 정리

2026-11-27 사용자와 확정함.

## 목표 (Why)

「한 문제」([scenario-one-question.md](../roadmap/scenario-one-question.md))를 3D 캠페인의 새 시나리오로 삼는다. 그래서 포크 문서에서 옛 3D 캠페인의 이야기를 걷어 낸다. 옛 이야기는 목원고 「오답 하나」, 프롤로그 「시험 전」, 임시 책상이다.

이 저장소에서는 사람과 AI가 함께 일하고, `AGENTS.md`에 따라 AI가 `docs/`를 전부 읽는다. 낡은 사건 설정이 「한 문제」와 섞여 읽히지 않게 하는 것이 목적이다.

- **대체 범위:** 「한 문제」는 3D 캠페인만 대체한다. 게임 전체를 대체하지는 않는다.
- **남길 것:** 3D 현장 엔진, 수첩과 증거판, 조사 방식 화면 같은 시스템 설명. 짧게 줄여 개발 문서 쪽으로 옮긴다.
- **지울 것:** `docs/roadmap/campaign-3d-design.md`, `docs/roadmap/direction-proposal.md`, 그리고 다른 문서에 있는 이 둘을 가리키는 낡은 참조와 사건 설명. 지운 내용은 git 이력에 남는다.
- **완료 기준:** 포크 `feature/campaign-3d`에 커밋하고 푸시한 상태에서, 남은 문서가 「한 문제」와 어긋나지 않는다.

## 제약

- 작업 폴더에 있는 다른 작업의 미커밋 코드 변경은 커밋에 넣지 않는다.
- `README.md`와 `docs/dev/architecture.md`에는 이미 미커밋 변경이 있다. 내용을 확인한 뒤 이번 커밋에 함께 넣을지 정한다.

## 하지 않을 것 (Out of scope)

- 본 저장소(AIJeongwon/ai-mystery-game) PR. 정리는 포크에서만 한다.
- 세계관(`world.md`), 보도(`reporting.md`), LLM(`llm.md`), 경영 게임(`management.md`, `campaign.md`) 문서의 정리.
- 코드 변경. 옛 프롤로그 코드는 그대로 둔다.
- `D:\기정사실` 보관본 정리.
- 「한 문제」 문서 세 개(`scenario-one-question.md`, `-map.html`, `-assets.md`)의 내용 수정.
