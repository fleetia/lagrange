---
'@fleetia/lagrange': major
---

컨트롤·탐색·반복 행·SaveStatus·Dialog slot의 장식용 한쪽 선을 제거합니다. Metric의 선과 그 선을 위한 padding도 제거해 시각적 계약이 바뀝니다. 입력은 기존 strong `control.border` 색의 사방 hairline을 사용합니다. SectionHeader의 기본 boundary, Toolbar의 아래쪽 구획 경계와 structural 쌍 선은 유지합니다.

바깥 focus 고리를 복원하고 잘림이 있는 칸·행·세그먼트에만 대비되는 안쪽 고리를 사용합니다. 강제 색상 모드는 시스템색 focus·선택 marker와 RTL 논리 방향을 지원합니다.

소비자는 밑줄 보정 CSS를 제거하고 변경된 모양을 확인하세요. `component.table.rowDivider`는 공개 theme 계약에 남지만 기본 변형의 행 구분선을 그리지 않습니다. 구획에는 Rule을 사용하세요. SectionHeader·Toolbar의 기본 prop은 변경하지 않습니다. `docs/integration.md`와 README의 Rule 의미를 참고하세요.
