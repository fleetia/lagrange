---
'@fleetia/lagrange': minor
---

DataGrid와 DataTable에 `variant="matrix"`를 추가합니다. 속성을 행, 대상을 열로 놓는 설정 표에서 행 머리글의 면과 글자, 구조 경계를 구분하고 값 사이에는 옅은 행·열 구분선을 표시합니다. 기본 변형은 기존 모양을 유지합니다.

matrix는 열의 `align`을 머리글과 값에 적용하며 RTL의 논리 정렬과 강제 색상 모드의 경계선을 지원합니다. DataGrid의 `editMode="always"`와 함께 사용해도 칸 컨트롤의 hover·focus·오류·변경 표시와 선택 행 표시를 유지합니다.
