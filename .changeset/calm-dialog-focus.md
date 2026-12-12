---
'@fleetia/lagrange': minor
---

Dialog에 `returnFocusOptions?: FocusOptions`를 추가합니다. `{ preventScroll: true }`를 전달하면 Dialog가 복귀 대상과 폴백 요소에 포커스를 줄 때 화면 밖 요소로 스크롤하지 않도록 요청할 수 있습니다. 닫기와 열린 채 unmount 시 최신 옵션을 사용하며, 생략하면 1.0.0처럼 `focus()`를 인자 없이 호출합니다.
