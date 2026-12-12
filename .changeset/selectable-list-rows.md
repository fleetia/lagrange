---
'@fleetia/lagrange': minor
---

밀도 높은 단일 선택 목록을 위한 SelectableList·SelectableListRow를 추가합니다. roving focus, 방향키·Home·End, 선택적 `selectionFollowsFocus`, disabled 행, 들여쓰기와 기준선을 맞춘 보조 값을 지원합니다. `notifyOnReselect`는 기본 false입니다. 재진입은 선택된 행이나 첫 활성 행으로 이동하고 행이 사라져도 정지점을 복구합니다. 소비자는 `aria-label` 또는 `aria-labelledby`를 지정해야 하며 행 사이 선은 없습니다. 자식·선택 상태 변경에도 forwarded ref와 MutationObserver 연결을 유지합니다.
