# @fleetia/lagrange

## 1.2.0

### Minor Changes

- fb2da3f: NumberField의 1.0.0 호환 동작을 복구합니다. Enter·blur는 마지막 change에 저장한 초안 대신 현재 DOM 값을 확정하고, pending 해제는 다시 passive effect에서 수행합니다. 서버 렌더에서 발생하던 useLayoutEffect 경고도 제거합니다.

  거부되거나 예외가 발생한 증감은 직접 입력한 초안을 보존하며, controlled 증감의 낙관적 표시는 blur에서 prop 값으로 돌아갑니다. 빈 값·유효하지 않은 값의 증감은 이전 숫자를 기억하지 않고 HTML stepUp·stepDown의 0 시작값과 격자·경계 규칙을 따릅니다. allowNegative=false이면 min이 없어도 Home과 증감의 하한을 0으로 사용합니다. controlled 문자열 모드에서 부모가 변경을 거부해도 키 기본 동작은 이미 취소된다는 계약을 문서에 명시합니다.

  steppingKeys="arrows"를 추가해 ArrowUp·ArrowDown만 증감하고 PageUp·PageDown·Home·End는 가로채지 않도록 선택할 수 있습니다. 기본값 "all"은 1.1.0의 키 구성을 유지합니다.

## 1.1.0

### Minor Changes

- 83e55d0: Dialog에 `returnFocusOptions?: FocusOptions`를 추가합니다. `{ preventScroll: true }`를 전달하면 Dialog가 복귀 대상과 폴백 요소에 포커스를 줄 때 화면 밖 요소로 스크롤하지 않도록 요청할 수 있습니다. 닫기와 열린 채 unmount 시 최신 옵션을 사용하며, 생략하면 1.0.0처럼 `focus()`를 인자 없이 호출합니다.
- 83e55d0: NumberField에 opt-in 키보드 증감을 추가합니다. `stepping` 기본값은 false이며, 새 옵션을 쓰지 않는 1.0.0 소비자의 키 동작은 바뀌지 않습니다. `role="spinbutton"`만으로 증감을 켜지 않으며, spinbutton은 `stepping`과 함께 사용합니다. 방향키는 한 단계, Page 키는 10단계이며 Shift 조합은 Page 키를 포함해 모두 기존 동작을 유지합니다. `stepValidation="multiple"`은 양의 유한한 step을 명시했을 때만 min 또는 0 기준 격자에 맞춥니다. step 생략 시 `10.25 → 11.25`처럼 소수를 보존해 1을 더하며, `"none"`은 격자 없이 지정한 step을 더합니다.

  `onCommit`의 두 번째 인자에 step·enter·blur·imperative 사유를 전달합니다. 기존 한 인자 callback은 호환됩니다. 선택적 두 번째 매개변수를 가진 기존 콜백 `(value, silent = false)`은 이제 `{ reason }` 객체를 받으므로, 한 인자 래퍼를 두거나 새 인자의 의미에 맞게 수정해야 합니다. 다만 `NumberFieldProps['onCommit']`처럼 callback 타입을 받아 직접 호출하는 래퍼는 이제 두 번째 인자 `{ reason }`도 넘겨야 하므로 타입 검사에서 수정이 필요할 수 있습니다. 내장 검증 실패의 `onCommitError` 두 번째 인자는 1.0.0처럼 undefined이며, 실패 종류만 선택적 세 번째 인자의 `kind`로 제공합니다. 사용자 validate의 메시지는 그대로 전달합니다.

  `onDraftChange`는 유효한 숫자, 유효하지 않은 초안의 null, 초안 종료의 undefined를 구분하고 같은 값의 연속 통지를 생략합니다. `commitRef`는 수명 동안 같은 핸들로 최신 초안을 확정·취소·조회하며 기존 DOM ref는 유지합니다. stepping을 켠 spinbutton에는 화면에 표시되는 단위를 포함한 aria-valuetext와 음수 금지에 맞춘 aria-valuemin을 제공합니다. 초안 없는 증감은 onDraftChange를 호출하지 않으며, 초안이 있는 채 언마운트하면 undefined로 종료를 알립니다.

  controlled 증감은 현재 표시값에서 매번 확정하고 낙관적으로 표시합니다. value prop 변경·resetKey 변경·재포커스 때 prop 값으로 맞추며 요청값을 중복 제거하지 않습니다. 저장을 거부하는 부모는 resetKey로 복원하고, 비동기 응답 순서·저장 중복은 소비 앱에서 처리합니다. 새 prop을 쓰지 않는 입력의 min/max/step 검증·Enter 조합 조건·마지막 확정값 복원은 1.0.0 동작을 유지합니다.

## 1.0.0

### Major Changes

- 68ff37c: 배포 CSS를 `@layer lagrange`에 넣어 cascade 계약을 변경합니다. 레이어 없는 요소 reset은 낮은 specificity로도 component 스타일을 덮어씁니다. 두 레이어가 처음 등장하기 전에 `@layer reset, lagrange;`를 선언하고 전역·요소 reset을 `@layer reset { ... }`으로 감싸세요. `button, input, select, textarea { font: inherit; }`도 포함됩니다. 앱 override 레이어를 쓰면 `@layer reset, lagrange, app;` 순서를 한 번 선언합니다. 이미 레이어가 있는 import를 다시 lagrange 레이어로 감싸지 마세요. 전체 예제는 `docs/theming.md`를 참고하세요.

  같은 스타일에서 CDN 글꼴 선언만 제외한 `styles.no-fonts.css`를 추가합니다. 두 CSS 진입점 중 하나만 import하세요. 기존 `styles.css`의 글꼴 로딩 기본값은 유지하며 오프라인 소비자는 로컬 글꼴이나 typography family override를 제공합니다.

- 68ff37c: 컨트롤·탐색·반복 행·SaveStatus·Dialog slot의 장식용 한쪽 선을 제거합니다. Metric의 선과 그 선을 위한 padding도 제거해 시각적 계약이 바뀝니다. 입력은 기존 strong `control.border` 색의 사방 hairline을 사용합니다. SectionHeader의 기본 boundary, Toolbar의 아래쪽 구획 경계와 structural 쌍 선은 유지합니다.

  바깥 focus 고리를 복원하고 잘림이 있는 칸·행·세그먼트에만 대비되는 안쪽 고리를 사용합니다. 강제 색상 모드는 시스템색 focus·선택 marker와 RTL 논리 방향을 지원합니다.

  소비자는 밑줄 보정 CSS를 제거하고 변경된 모양을 확인하세요. `component.table.rowDivider`는 공개 theme 계약에 남지만 기본 변형의 행 구분선을 그리지 않습니다. 구획에는 Rule을 사용하세요. SectionHeader·Toolbar의 기본 prop은 변경하지 않습니다. `docs/integration.md`와 README의 Rule 의미를 참고하세요.

- 68ff37c: SegmentedControl은 `fill`을 생략하면 grid·세로 flex 부모 안에서도 내용 폭을 사용합니다. `width: fit-content`와 `justify-self: start`를 적용하고 가운데 정렬된 Toolbar의 교차축 정렬은 유지합니다.

  기존 자동 늘어남에 의존한 소비자는 `fill`을 지정하세요. 마이그레이션은 `docs/integration.md`에 설명합니다.

### Minor Changes

- 68ff37c: Checkbox에 `block` 배치를 추가하고 disabled fieldset을 포함한 native `:disabled` 상태를 스타일에 반영합니다. `:has()` 미지원 엔진에서도 명시적 disabled의 `[data-disabled]` 스타일을 유지합니다. 명시한 `aria-label`이 있으면 내부 `aria-labelledby`를 생성하지 않습니다.
- 68ff37c: Combobox에 `openOnFocus`(기본 true)와 `selectOnFocus`(기본 false)를 추가합니다. 닫힌 목록의 Escape는 바깥으로 전달하고 열린 목록의 Escape만 소비합니다. IME 조합 중 탐색은 무시하며 검색 query와 선택 label을 분리해 다시 열 때 전체 목록을 보여 줍니다.
- 68ff37c: Toolbar에 선택적 `role="toolbar"`, `density`, `orientation`을 추가합니다. 버튼 묶음은 마지막 roving 정지점을 기억하며 입력·복합 위젯은 자체 Tab과 방향키 동작을 유지합니다. 세로 탐색·RTL·IME를 지원하고 기본 group 역할·밀도·아래쪽 구획 경계는 유지합니다.

  JavaScript 선택자는 `:has()` 없이 radio fieldset을 구분합니다. 제거된 요소의 tabIndex 기록을 해제하며 forwarded ref와 observer를 재렌더마다 다시 연결하지 않습니다.

- 68ff37c: DataGrid에 `editMode="always"`를 추가합니다. 편집 가능한 칸은 처음부터 테두리 없는 컨트롤을 표시하며, 칸마다 초안과 확정 오류를 독립적으로 유지합니다. 기본값 `onDemand`의 읽기·편집 전환과 키보드 탐색은 유지합니다.

  always 모드는 일반 표 역할과 컨트롤의 Tab 순서를 사용합니다. 행·열 머리글을 편집기의 접근 이름으로 연결하고, blur·Enter 확정, Esc 취소, IME 조합 제외와 invalid·changed 표시를 지원합니다. 기존 `commit(options?)`에 문자열을 직접 확정하는 `commit(value, options?)` 호출을 추가합니다.

  두 모드의 최소 폭은 공개 CSS 변수 `--lagrange-data-grid-min-width`로 조절할 수 있으며 기본 `40rem`은 유지합니다.

  초안이 있을 때만 Enter·Esc를 소비하며 변경 없는 Enter의 form 제출과 Escape 전달을 유지합니다. 행 선택 동작은 제공하지 않으므로 별도 Checkbox 열로 구성해야 합니다. `selectedRowKeys`는 시각적 강조에만 사용합니다.

- 68ff37c: DataGrid에 `rowHeader`, 기본값이 `doubleClick`인 `editTrigger`, 편집 시작 원인을 전달하는 `editReason`을 추가합니다. 사용자 편집기의 `commit`·`cancel`은 `restoreFocus` 옵션으로 blur 후 포커스 복귀를 생략할 수 있습니다.

  열의 `getCellState`로 invalid·설명·변경 상태를 연결합니다. `onCellCommit`은 반환값에 제한이 없으며 정확히 `false` 또는 `{ accepted: false }` 객체만 거부합니다. 메시지를 함께 반환할 수 있고, `null`·Promise·그 밖의 값은 즉시 수락합니다. Promise는 기다리지 않습니다. 거부된 같은 초안은 값이 바뀌기 전까지 재확정하지 않으며, 행·열이 사라지면 초안·오류·편집 ref를 함께 정리합니다.

  TextField·NumberField·Select·Combobox 편집기는 표의 행 높이를 유지하고 칸의 편집 테두리 하나를 사용합니다. onDemand의 머리글에는 span을 추가하지 않고 기본 input은 칸의 직계 자식으로 유지합니다. 사용자 편집기에만 높이를 맞추는 `editorContainer`를 둡니다. 상대 위치는 marker가 필요한 칸에만 적용합니다. 두 모드의 기본 접근 이름은 DOM 조회 없이 행·열 머리글 값으로 계산하며 기존 `getEditorLabel`이 우선합니다. always 칸의 숫자는 논리 방향 `end`와 `column.align`을 따르고 오류와 focus가 겹치면 3px double outline을 사용합니다.

- 68ff37c: Dialog에 `returnFocus`, `showCloseButton`, `closeOnEscape`, `closeOnBackdropClick`, `bodyPadding`, `position`을 추가합니다. 기존 기본값과 truthy footer 조건, 고정 footer slot을 유지합니다.

  `closeOnEscape={false}`는 자손과 소비자 `onKeyDown`에 Escape를 전달한 뒤 기본 닫기만 막아 연속 Escape에도 열림을 유지합니다. IME 조합 중 Escape는 닫지 않습니다. 예상 밖 native close는 소비자 상태에 반영합니다. 지정한 복귀 대상이 없으면 이전 포커스로 복귀하며 unmount에도 적용합니다. 너비·상단 위치·padding 변수와 top-layer 알림 사용법을 문서화합니다.

- 68ff37c: FormField에 `layout="inline"`을 추가하며 기본값은 `stacked`입니다. DataTable의 column `rowHeader`는 본문 칸을 의미 있는 `th scope="row"`로 렌더합니다.
- 68ff37c: NumberField에 선택적 `onCommit`·`onCommitError`를 추가합니다. 확정 모드는 입력 원문을 초안으로 유지하고 blur·조합 중이 아닌 Enter에서 숫자와 범위·step을 검사합니다. 변경 없는 Enter는 form 제출을 허용하고, Enter 직후 blur는 중복 확정하지 않습니다. 거부 시 이전 값으로 돌아가며 입력 callback을 다시 호출하지 않습니다.

  `resetKey`는 DOM과 포커스를 유지하며 초안·내부 오류·pending을 지웁니다. `validate`의 문자열 반환은 거부하고 오류 메시지를 `onCommitError` 두 번째 인자로 전달합니다. 검증 예외는 전파하되 초안과 pending은 보존합니다.

  확정 모드의 controlled `value`에는 마지막 확정값을 유지해야 합니다. 입력마다 초안을 반영하면 외부 값 교체로 간주해 pending을 버립니다. 기존 문자열 모드는 정규화·정렬·grid 배치와 suffix 위치를 유지하며 입력마다 추가 렌더를 만들지 않습니다. 확정 모드만 flex와 끝 정렬을 사용하고 필드와 접사를 하나의 focus 고리로 감쌉니다.

- 68ff37c: SegmentedControl에 `notifyOnReselect`를 추가합니다. 기본값은 `false`이며, `true`이면 이미 선택된 값에 대한 반복 선택 의도도 알립니다.
- 68ff37c: 밀도 높은 단일 선택 목록을 위한 SelectableList·SelectableListRow를 추가합니다. roving focus, 방향키·Home·End, 선택적 `selectionFollowsFocus`, disabled 행, 들여쓰기와 기준선을 맞춘 보조 값을 지원합니다. `notifyOnReselect`는 기본 false입니다. 재진입은 선택된 행이나 첫 활성 행으로 이동하고 행이 사라져도 정지점을 복구합니다. 소비자는 `aria-label` 또는 `aria-labelledby`를 지정해야 하며 행 사이 선은 없습니다. 자식·선택 상태 변경에도 forwarded ref와 MutationObserver 연결을 유지합니다.
- 68ff37c: DataGrid와 DataTable에 `variant="matrix"`를 추가합니다. 속성을 행, 대상을 열로 놓는 설정 표에서 행 머리글의 면과 글자, 구조 경계를 구분하고 값 사이에는 옅은 행·열 구분선을 표시합니다. 기본 변형은 기존 모양을 유지합니다.

  matrix는 열의 `align`을 머리글과 값에 적용하며 RTL의 논리 정렬과 강제 색상 모드의 경계선을 지원합니다. DataGrid의 `editMode="always"`와 함께 사용해도 칸 컨트롤의 hover·focus·오류·변경 표시와 선택 행 표시를 유지합니다.

### Patch Changes

- 68ff37c: Action의 앞쪽 선 표시를 제거해 label이 컨트롤의 논리적 시작점에서 시작하도록 합니다.

## 0.5.0

### Minor Changes

- b6a395c: Add `SegmentedControl` and `Segment`: boxed toggle tabs that switch a view, filter, or period immediately. The selected segment is filled, segments can show a `count`, and the control supports `size="compact"`, `fill`, and disabled segments or groups. Arrow keys, Home, and End move focus and selection together, skipping disabled segments.

## 0.4.0

### Minor Changes

- 611eb58: Add a `shouldFilter` prop to Combobox. Set it to `false` when the caller already searches and ranks the options, so the list is shown as given instead of being filtered again by the input text. Filtering stays on by default.

### Patch Changes

- e70c120: InlineEdit 편집 버튼의 접근 가능한 이름에 화면에 보이는 값을 함께 넣어(`{ariaLabel} 수정: {값}`) axe의 label-content-name-mismatch 위반을 고칩니다.

## 0.3.0

### Minor Changes

- 896bbe8: Add IconTile, a native button with an icon and label. Vertical tiles wrap long labels in a scrollable viewport with keyboard access, while horizontal tiles retain single-line ellipsis. The component provides an 8px default gap, native button props, label customization and a forwarded ref.

## 0.2.2

### Patch Changes

- 9d48b56: 기본 display, UI, data 글꼴을 을유1945로 통일하고, 패키지 stylesheet에 Regular(400)·SemiBold(600) 웹폰트 로딩을 포함합니다.
- bb527de: Remove left accent bars from choice and input states while preserving underlines, background colors, and keyboard focus indicators.

## 0.2.1

### Patch Changes

- Replace left-edge focus markers with existing underline and surface treatments or thin outlines. Preserve selected, checked, editing, and invalid state markers.

## 0.2.0

### Minor Changes

- cdc5a01: Add a compact ColorPicker with an anchored dialog, keyboard-operable hue wheel, saturation and lightness controls, editable color channels, and native color selection that preserves alpha. Values use the existing ColorField normalized hex contract.

  Keep controlled HSL inputs synchronized when a parent rejects an edit, and preserve precise alpha values when an unchanged channel loses focus.

### Patch Changes

- cdc5a01: Lock background scrolling while dialogs are open and restore prior overflow styles after the last dialog closes or unmounts.

## 0.1.1

### Patch Changes

- 958e186: Add an accessible alpha percentage control to ColorField when showAlpha is enabled.

## 0.1.0

### Minor Changes

- 49a597b: Add the complete editorial component catalog, compact form controls, keyboard-editable data grid, save feedback, layout primitives, and accessible radial breakdown chart.
- 8653545: Add accessible Breadcrumb, Dialog, Tabs, ContextMenu, RangeField, ColorField, and PlacementPicker components with shared overlay, navigation, and range theme contracts.
- ed773f3: Introduce the Lagrange editorial design system foundations and first component set.
- ebe649c: Add composable primitive, semantic, and component theme tokens with stable CSS variables, custom ThemeRoot boundaries, and a dedicated theme authoring entry point.
