---
'@fleetia/lagrange': minor
---

NumberField에 opt-in 키보드 증감을 추가합니다. `stepping` 기본값은 false이며, 새 옵션을 쓰지 않는 1.0.0 소비자의 키 동작은 바뀌지 않습니다. `role="spinbutton"`만으로 증감을 켜지 않으며, spinbutton은 `stepping`과 함께 사용합니다. 방향키는 한 단계, Page 키는 10단계이며 Shift 조합은 Page 키를 포함해 모두 기존 동작을 유지합니다. `stepValidation="multiple"`은 양의 유한한 step을 명시했을 때만 min 또는 0 기준 격자에 맞춥니다. step 생략 시 `10.25 → 11.25`처럼 소수를 보존해 1을 더하며, `"none"`은 격자 없이 지정한 step을 더합니다.

`onCommit`의 두 번째 인자에 step·enter·blur·imperative 사유를 전달합니다. 기존 한 인자 callback은 호환됩니다. 선택적 두 번째 매개변수를 가진 기존 콜백 `(value, silent = false)`은 이제 `{ reason }` 객체를 받으므로, 한 인자 래퍼를 두거나 새 인자의 의미에 맞게 수정해야 합니다. 다만 `NumberFieldProps['onCommit']`처럼 callback 타입을 받아 직접 호출하는 래퍼는 이제 두 번째 인자 `{ reason }`도 넘겨야 하므로 타입 검사에서 수정이 필요할 수 있습니다. 내장 검증 실패의 `onCommitError` 두 번째 인자는 1.0.0처럼 undefined이며, 실패 종류만 선택적 세 번째 인자의 `kind`로 제공합니다. 사용자 validate의 메시지는 그대로 전달합니다.

`onDraftChange`는 유효한 숫자, 유효하지 않은 초안의 null, 초안 종료의 undefined를 구분하고 같은 값의 연속 통지를 생략합니다. `commitRef`는 수명 동안 같은 핸들로 최신 초안을 확정·취소·조회하며 기존 DOM ref는 유지합니다. stepping을 켠 spinbutton에는 화면에 표시되는 단위를 포함한 aria-valuetext와 음수 금지에 맞춘 aria-valuemin을 제공합니다. 초안 없는 증감은 onDraftChange를 호출하지 않으며, 초안이 있는 채 언마운트하면 undefined로 종료를 알립니다.

controlled 증감은 현재 표시값에서 매번 확정하고 낙관적으로 표시합니다. value prop 변경·resetKey 변경·재포커스 때 prop 값으로 맞추며 요청값을 중복 제거하지 않습니다. 저장을 거부하는 부모는 resetKey로 복원하고, 비동기 응답 순서·저장 중복은 소비 앱에서 처리합니다. 새 prop을 쓰지 않는 입력의 min/max/step 검증·Enter 조합 조건·마지막 확정값 복원은 1.0.0 동작을 유지합니다.
