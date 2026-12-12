---
'@fleetia/lagrange': minor
---

Dialog에 `returnFocus`, `showCloseButton`, `closeOnEscape`, `closeOnBackdropClick`, `bodyPadding`, `position`을 추가합니다. 기존 기본값과 truthy footer 조건, 고정 footer slot을 유지합니다.

`closeOnEscape={false}`는 자손과 소비자 `onKeyDown`에 Escape를 전달한 뒤 기본 닫기만 막아 연속 Escape에도 열림을 유지합니다. IME 조합 중 Escape는 닫지 않습니다. 예상 밖 native close는 소비자 상태에 반영합니다. 지정한 복귀 대상이 없으면 이전 포커스로 복귀하며 unmount에도 적용합니다. 너비·상단 위치·padding 변수와 top-layer 알림 사용법을 문서화합니다.
