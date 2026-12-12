---
'@fleetia/lagrange': minor
---

NumberField의 1.0.0 호환 동작을 복구합니다. Enter·blur는 마지막 change에 저장한 초안 대신 현재 DOM 값을 확정하고, pending 해제는 다시 passive effect에서 수행합니다. 서버 렌더에서 발생하던 useLayoutEffect 경고도 제거합니다.

거부되거나 예외가 발생한 증감은 직접 입력한 초안을 보존하며, controlled 증감의 낙관적 표시는 blur에서 prop 값으로 돌아갑니다. 빈 값·유효하지 않은 값의 증감은 이전 숫자를 기억하지 않고 HTML stepUp·stepDown의 0 시작값과 격자·경계 규칙을 따릅니다. allowNegative=false이면 min이 없어도 Home과 증감의 하한을 0으로 사용합니다. controlled 문자열 모드에서 부모가 변경을 거부해도 키 기본 동작은 이미 취소된다는 계약을 문서에 명시합니다.

steppingKeys="arrows"를 추가해 ArrowUp·ArrowDown만 증감하고 PageUp·PageDown·Home·End는 가로채지 않도록 선택할 수 있습니다. 기본값 "all"은 1.1.0의 키 구성을 유지합니다.
