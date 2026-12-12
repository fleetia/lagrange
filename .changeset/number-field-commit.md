---
'@fleetia/lagrange': minor
---

NumberField에 선택적 `onCommit`·`onCommitError`를 추가합니다. 확정 모드는 입력 원문을 초안으로 유지하고 blur·조합 중이 아닌 Enter에서 숫자와 범위·step을 검사합니다. 변경 없는 Enter는 form 제출을 허용하고, Enter 직후 blur는 중복 확정하지 않습니다. 거부 시 이전 값으로 돌아가며 입력 callback을 다시 호출하지 않습니다.

`resetKey`는 DOM과 포커스를 유지하며 초안·내부 오류·pending을 지웁니다. `validate`의 문자열 반환은 거부하고 오류 메시지를 `onCommitError` 두 번째 인자로 전달합니다. 검증 예외는 전파하되 초안과 pending은 보존합니다.

확정 모드의 controlled `value`에는 마지막 확정값을 유지해야 합니다. 입력마다 초안을 반영하면 외부 값 교체로 간주해 pending을 버립니다. 기존 문자열 모드는 정규화·정렬·grid 배치와 suffix 위치를 유지하며 입력마다 추가 렌더를 만들지 않습니다. 확정 모드만 flex와 끝 정렬을 사용하고 필드와 접사를 하나의 focus 고리로 감쌉니다.
