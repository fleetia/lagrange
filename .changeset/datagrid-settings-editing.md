---
'@fleetia/lagrange': minor
---

DataGrid에 `rowHeader`, 기본값이 `doubleClick`인 `editTrigger`, 편집 시작 원인을 전달하는 `editReason`을 추가합니다. 사용자 편집기의 `commit`·`cancel`은 `restoreFocus` 옵션으로 blur 후 포커스 복귀를 생략할 수 있습니다.

열의 `getCellState`로 invalid·설명·변경 상태를 연결합니다. `onCellCommit`은 반환값에 제한이 없으며 정확히 `false` 또는 `{ accepted: false }` 객체만 거부합니다. 메시지를 함께 반환할 수 있고, `null`·Promise·그 밖의 값은 즉시 수락합니다. Promise는 기다리지 않습니다. 거부된 같은 초안은 값이 바뀌기 전까지 재확정하지 않으며, 행·열이 사라지면 초안·오류·편집 ref를 함께 정리합니다.

TextField·NumberField·Select·Combobox 편집기는 표의 행 높이를 유지하고 칸의 편집 테두리 하나를 사용합니다. onDemand의 머리글에는 span을 추가하지 않고 기본 input은 칸의 직계 자식으로 유지합니다. 사용자 편집기에만 높이를 맞추는 `editorContainer`를 둡니다. 상대 위치는 marker가 필요한 칸에만 적용합니다. 두 모드의 기본 접근 이름은 DOM 조회 없이 행·열 머리글 값으로 계산하며 기존 `getEditorLabel`이 우선합니다. always 칸의 숫자는 논리 방향 `end`와 `column.align`을 따르고 오류와 focus가 겹치면 3px double outline을 사용합니다.
