---
'@fleetia/lagrange': minor
---

DataGrid에 `editMode="always"`를 추가합니다. 편집 가능한 칸은 처음부터 테두리 없는 컨트롤을 표시하며, 칸마다 초안과 확정 오류를 독립적으로 유지합니다. 기본값 `onDemand`의 읽기·편집 전환과 키보드 탐색은 유지합니다.

always 모드는 일반 표 역할과 컨트롤의 Tab 순서를 사용합니다. 행·열 머리글을 편집기의 접근 이름으로 연결하고, blur·Enter 확정, Esc 취소, IME 조합 제외와 invalid·changed 표시를 지원합니다. 기존 `commit(options?)`에 문자열을 직접 확정하는 `commit(value, options?)` 호출을 추가합니다.

두 모드의 최소 폭은 공개 CSS 변수 `--lagrange-data-grid-min-width`로 조절할 수 있으며 기본 `40rem`은 유지합니다.

초안이 있을 때만 Enter·Esc를 소비하며 변경 없는 Enter의 form 제출과 Escape 전달을 유지합니다. 행 선택 동작은 제공하지 않으므로 별도 Checkbox 열로 구성해야 합니다. `selectedRowKeys`는 시각적 강조에만 사용합니다.
