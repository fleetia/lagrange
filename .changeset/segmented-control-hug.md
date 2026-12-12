---
'@fleetia/lagrange': major
---

SegmentedControl은 `fill`을 생략하면 grid·세로 flex 부모 안에서도 내용 폭을 사용합니다. `width: fit-content`와 `justify-self: start`를 적용하고 가운데 정렬된 Toolbar의 교차축 정렬은 유지합니다.

기존 자동 늘어남에 의존한 소비자는 `fill`을 지정하세요. 마이그레이션은 `docs/integration.md`에 설명합니다.
