---
'@fleetia/lagrange': minor
---

Checkbox에 `block` 배치를 추가하고 disabled fieldset을 포함한 native `:disabled` 상태를 스타일에 반영합니다. `:has()` 미지원 엔진에서도 명시적 disabled의 `[data-disabled]` 스타일을 유지합니다. 명시한 `aria-label`이 있으면 내부 `aria-labelledby`를 생성하지 않습니다.
