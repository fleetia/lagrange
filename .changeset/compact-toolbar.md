---
'@fleetia/lagrange': minor
---

Toolbar에 선택적 `role="toolbar"`, `density`, `orientation`을 추가합니다. 버튼 묶음은 마지막 roving 정지점을 기억하며 입력·복합 위젯은 자체 Tab과 방향키 동작을 유지합니다. 세로 탐색·RTL·IME를 지원하고 기본 group 역할·밀도·아래쪽 구획 경계는 유지합니다.

JavaScript 선택자는 `:has()` 없이 radio fieldset을 구분합니다. 제거된 요소의 tabIndex 기록을 해제하며 forwarded ref와 observer를 재렌더마다 다시 연결하지 않습니다.
