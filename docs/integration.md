# Compact editor integration

Lagrange를 편집기·설정 패널에 넣을 때 필요한 공개 API와 기존 구현에서 옮기는 방법을 설명합니다. 컨트롤의 내부 DOM 선택자 대신 prop, `className`, 문서화된 CSS 변수를 사용합니다. 배포 CSS의 cascade와 글꼴 설정은 [Theming guide](./theming.md)가 기준입니다.

## Lines and layout

컨트롤에는 사방 hairline 테두리를 두거나 테두리를 두지 않습니다. quiet Button, Action, IconButton, Tabs, Breadcrumb, 선택 행에는 밑줄을 넣지 않습니다. 입력은 기존 `component.control.border`(기본 strong) 색의 사방 hairline 테두리를 쓰며 focus·error에서 두께를 바꾸지 않습니다. 선택은 바탕색·글자색·marker, focus-visible은 기존 바깥 offset의 고리로 구분합니다. 잘림이 생기는 표 셀·목록 행·세그먼트는 2px inset outline을 쓰고, 어두운 선택 세그먼트에는 밝은 고리를 사용합니다. 강제 색상 모드에서는 시스템색 outline·선택 marker를 사용하며, 선택과 focus가 겹치는 항목은 double outline으로 구분합니다. 사용자 theme은 고리와 인접 색의 대비를 3:1 이상으로 유지해야 합니다.

`SectionHeader`의 기본 `rule`은 기존과 같은 `boundary`입니다. `weak`, `boundary`, `structural`은 명시적으로 요청할 수 있습니다. `Toolbar`의 `weak`·`boundary`는 기존 아래쪽 구획 경계이며 `structural`은 쌍 선을 유지합니다. 기존 컨테이너에 이미 경계가 있으면 `boundary="none"`을 사용합니다. DataTable·DataGrid의 기본 변형은 행 사이 선이 없으며, `variant="matrix"`에서는 값을 따라 읽을 수 있도록 내부 행·열 경계에 hairline 하나씩을 둡니다. 두 변형 모두 header/body·total 경계의 structural 쌍 선을 유지합니다.

배포 CSS의 cascade 변경은 major migration입니다. 앱 CSS가 레이어를 쓰지 않아도 요소·전역 reset은 `lagrange`보다 앞선 레이어에 넣어야 합니다. 진입점에서 `@layer reset, lagrange;`를 먼저 선언하고 reset을 `@layer reset { ... }`으로 감쌉니다. named app override까지 쓰면 한 줄을 `@layer reset, lagrange, app;`으로 지정합니다. `button, input, select, textarea { font: inherit; }`를 레이어 없이 남기면 Lagrange의 글꼴을 덮어씁니다. 두 CSS 진입점 모두 [cascade 예시](./theming.md#cascade-migration)를 따릅니다.

기존 소비자의 밑줄 제거 CSS와 내부 padding/display 덮어쓰기를 먼저 확인하세요. 밑줄 보정을 위한 음수 margin·border 제거 규칙은 삭제하고, 필요한 배치만 레이어 없는 `className` 규칙으로 남깁니다. 기존 snapshot은 의도한 선·여백·숫자 정렬 변경에 맞춰 재검토해야 합니다.

## Dialog

`Dialog`는 native `showModal()`을 사용합니다. 열려 있는 동안 바깥은 inert이며, `isOpen`과 `onOpenChange`로 상태를 제어합니다.

| API                    | 기본값                   | 동작                                                                                                                                                                                              |
| ---------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `returnFocus`          | 열기 직전 active element | HTMLElement, ref 또는 `() => HTMLElement \| null`. 닫힌 후 대상에 focus합니다. null·분리·disabled·inert 대상이거나 focus할 수 없으면 열기 직전 요소로 폴백합니다. 열린 채 unmount에도 적용합니다. |
| `showCloseButton`      | `true`                   | 머리의 닫기 버튼을 표시합니다. `false`일 때 소비자가 닫는 경로를 제공해야 합니다.                                                                                                                 |
| `closeOnEscape`        | `true`                   | native cancel이 닫힘을 요청할지 정합니다. 기존 `onCancel(event.preventDefault())`도 지원합니다.                                                                                                   |
| `closeOnBackdropClick` | `true`                   | backdrop 클릭이 닫힘을 요청할지 정합니다.                                                                                                                                                         |
| `bodyPadding`          | `'default'`              | `'none'`이면 본문 padding을 제거합니다.                                                                                                                                                           |
| `position`             | `'center'`               | `'top'`이면 위쪽 여백을 기준으로 고정합니다.                                                                                                                                                      |
| `footer`               | 없음                     | 기존 truthy 판정을 유지합니다. false·빈 문자열·0에는 footer를 만들지 않습니다. 본문 스크롤 밖에 유지합니다.                                                                                       |

IME 조합 중 Escape와 keyCode 229는 닫기로 처리하지 않습니다. `closeOnEscape={false}`는 자손에게 Escape를 먼저 전달합니다. 자손이 소비한 Escape는 거기서 끝나고, 남은 이벤트는 소비자의 `onKeyDown`을 호출한 뒤 기본 닫기만 막습니다. 연속 Escape에도 Dialog는 열려 있습니다. 예상 밖 native close가 발생하면 `onOpenChange(false)`로 소비자 상태를 맞춥니다. 소비자가 직접 Esc 흐름을 소유하려면 `closeOnEscape={false}`로 지정합니다. `onKeyDownCapture` 같은 native event prop도 유지됩니다.

```tsx
<Dialog
  isOpen={open}
  onOpenChange={setOpen}
  returnFocus={editorRef}
  showCloseButton={false}
  closeOnEscape={false}
  closeOnBackdropClick={false}
  bodyPadding="none"
  position="top"
  className="book-sheet"
  footer={<Button onClick={() => setOpen(false)}>Done</Button>}
  title="Book settings"
>
  <Settings />
</Dialog>
```

```css
.book-sheet {
  --lagrange-dialog-width: 48rem;
  --lagrange-dialog-top: 3rem;
  --lagrange-dialog-body-padding: 1rem;
}
```

폭 변수는 기존 `size`의 최대 폭을 대체하며 viewport 제한을 유지합니다. 본문 padding 변수보다 `bodyPadding="none"`이 우선합니다. native modal 바깥의 `role="alert"`는 z-index를 올려도 top layer 위로 올라오지 않습니다. 알림을 Dialog 안에 두거나 Dialog 이후에 여는 native popover를 사용하세요. `role="alert"` 자체는 시각적 top layer를 만들지 않습니다.

## SelectableList

`SelectableList`와 `SelectableListRow`는 책 구조나 글꼴 묶음처럼 하나를 고르는 compact 세로 목록입니다. 기본 의미는 listbox/option이며, 행에는 별도 버튼이나 입력 같은 interactive child를 넣지 않습니다. 접근 가능한 이름은 목록에 `aria-label` 또는 `aria-labelledby`로 제공합니다.

```tsx
<SelectableList
  aria-label="Book structure"
  value={chapter}
  onValueChange={setChapter}
>
  <SelectableListRow value="intro" auxiliary="1">
    Introduction
  </SelectableListRow>
  <SelectableListRow value="section" indent={1} auxiliary="12">
    First section
  </SelectableListRow>
  <SelectableListRow value="appendix" disabled>
    Appendix unavailable
  </SelectableListRow>
</SelectableList>
```

`value`/`defaultValue`는 선택값이고 `onValueChange`는 사용자 선택을 알립니다. `disabled`는 목록 또는 개별 행에 지정합니다. 방향키·Home·End는 비활성 행을 건너뛰며 focus를 옮기고 Enter·Space·클릭이 선택합니다. `selectionFollowsFocus`의 기본값은 `false`입니다. `true`면 방향키 이동 시에도 선택합니다. `notifyOnReselect=false`가 기본이므로 이미 선택된 값은 다시 통지하지 않습니다. `true`면 재선택도 알립니다. 한 행만 Tab으로 진입하며 재진입할 때 선택 행 또는 첫 활성 행을 사용합니다. 현재 진입점이 제거되면 남은 활성 행으로 복구합니다. 비활성 행만 있으면 진입점이 없습니다.

`auxiliary`는 오른쪽 끝에 기준선을 맞춰 놓고 tabular 숫자를 사용합니다. `indent`는 기본 0이며 단계당 `space.md`만큼 들여씁니다. 행 사이 선은 없으며 필요한 그룹 구분은 소비자가 `Rule`로 지정합니다.

## DataGrid

설정 표에는 이름 열의 `rowHeader: true`와 값 열의 `getEditValue`를 함께 지정합니다. 행 머리글은 DataTable과 같은 `th scope="row"`이며 grid 안에서는 `rowheader` 역할을 가집니다. 두 편집 모드는 행 머리글과 열 머리글의 값에서 글자를 추출해 접근 이름을 정합니다(예: `글자 크기 본문`). 문자열·숫자·React element의 children을 사용하며 DOM을 조회하지 않아 SSR에도 같은 이름이 나갑니다. 행 머리글이 없으면 열 머리글을, 열 머리글에도 글자가 없으면 `column.id`를 사용합니다. 자체 렌더링으로만 글자가 생기는 컴포넌트 머리글에는 `getEditorLabel`을 지정하세요. `getEditorLabel`이 있으면 항상 그 결과가 우선합니다.

| API                                           | 기본값                   | 동작                                                                                                                                    |
| --------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`                                     | `'default'`              | `'matrix'`는 행 머리글을 머리글 면으로 구분하고 내부 행·열 구분선을 표시합니다. DataTable도 같은 prop을 지원합니다.                     |
| column `rowHeader`                            | `false`                  | 행 머리글을 지정합니다. 일반 칸은 기존 `td role="gridcell"`입니다.                                                                      |
| `editMode`                                    | `'onDemand'`             | `'always'`는 모든 편집 가능한 칸에 컨트롤을 계속 표시하고 일반 표의 Tab 순서를 사용합니다.                                              |
| `editTrigger`                                 | `'doubleClick'`          | `'click'`이면 편집 가능한 칸을 한 번 클릭해 엽니다. 읽기 전용 칸과 칸 안의 버튼·링크는 편집을 시작하지 않습니다.                        |
| editor `editReason`                           | 시작 동작에 따라 결정    | 마우스·터치 클릭은 `'pointer'`, Enter·F2는 `'keyboard'`입니다.                                                                          |
| editor `commit(options?)`, `cancel(options?)` | `{ restoreFocus: true }` | 편집을 끝내고 원래 칸으로 돌아갑니다. blur에서는 `{ restoreFocus: false }`를 넘겨 클릭한 곳의 포커스를 보존합니다.                      |
| editor `commit(value, options?)`              | 현재 초안                | 문자열을 직접 넘겨 확정합니다. `onValueChange`와 별도 렌더를 기다리지 않고 Select의 새 선택값을 전달할 수 있습니다.                     |
| `commitOnBlur`                                | `true`                   | `onDemand`의 기본 input과 `always`의 모든 편집기에 적용합니다. `false`이면 blur로 확정하지 않습니다.                                    |
| column `getCellState(row, rowIndex)`          | 상태 없음                | `{ invalid?, describedBy?, changed? }`를 반환합니다. 읽기 칸에 `aria-invalid`, `aria-describedby`, `data-changed`를 연결합니다.         |
| `onCellCommit(change)` 반환값                 | `void`는 수락            | `false` 또는 `accepted`가 정확히 `false`인 객체만 거부합니다. 나머지 반환값은 모두 즉시 수락합니다. Promise의 완료는 기다리지 않습니다. |

거부된 값은 편집기에 남습니다. `onDemand`는 표 아래에 오류를 표시하고, 다른 칸을 편집하려면 남은 편집을 먼저 확정하거나 취소해야 합니다. `always`는 해당 칸에 오류 표시와 접근 가능한 숨김 alert를 두며 다른 칸의 편집을 막지 않습니다. `false`나 메시지 없는 거부 객체의 기본 메시지는 `값을 확인하세요.`입니다. `null`, 숫자, 문자열, 일반 객체, Promise를 반환하던 기존 핸들러도 계속 사용할 수 있습니다. Promise는 즉시 수락하므로 비동기 결과로 거부하려면 소비자가 별도로 오류 상태를 관리해야 합니다. 거부된 초안은 값이 다시 바뀌기 전까지 blur·Enter로 재확정하지 않으며 오류를 유지합니다. 편집 중인 행이나 열이 사라지면 초안·오류·편집 잠금을 지우고, 같은 키가 돌아와도 새 편집을 시작할 수 있습니다. 오류는 기본 input과 칸에 `aria-describedby`로 연결되고 `aria-invalid`가 켜집니다. 사용자 편집기는 render props의 `invalid`, `describedBy`, `error`를 받아 자신의 입력에 연결합니다. 다음 입력은 이번 확정 오류를 지우며, 외부 `getCellState().invalid`는 소비자가 해제합니다. blur 거부도 외부 포커스를 빼앗지 않고 편집기를 유지합니다.

invalid 칸에는 색과 함께 `!` 표시와 점선 outline을 사용합니다. changed 칸에는 점 표시를 붙이며 두 상태가 겹치면 오류 표시가 우선합니다. 강제 색상 모드에서도 시스템색 점선·문자 표시를 유지합니다. 오류와 변경 표시로 행 높이가 달라지지 않습니다.

```tsx
const columns: DataGridColumn<Setting>[] = [
  {
    id: 'label',
    header: '설정',
    rowHeader: true,
    renderCell: (row) => row.label,
  },
  {
    id: 'value',
    header: '값',
    getEditValue: (row) => row.value,
    renderCell: (row) => row.value,
    getCellState: (row) => ({
      invalid: Boolean(row.error),
      describedBy: row.error ? `${row.id}-error` : undefined,
      changed: row.changed,
    }),
  },
];

<DataGrid
  aria-label="조판 설정"
  columns={columns}
  rows={settings}
  getRowKey={(row) => row.id}
  editTrigger="click"
  onCellCommit={({ row, value }) => {
    const message = validateSetting(row, value);
    if (message) return { accepted: false, message };
    updateSetting(row.id, value);
  }}
/>;
```

`describedBy`는 소비자가 렌더한 설명·오류 요소의 ID입니다. 여러 ID는 공백으로 연결합니다. `onCellCommit`은 이전 값과 다른 초안에만 호출되며, 같은 이벤트에서 `onValueChange(next); commit();`을 호출해도 최신 초안을 전달합니다.

기본 input은 Enter 확정·Esc 취소 후 칸으로 복귀하고, `commitOnBlur=true`일 때 blur 확정은 복귀하지 않습니다. 방향키는 칸 사이, Home·End는 행 양끝, Ctrl+Home·End는 표 양끝으로 이동합니다. Enter·F2로 편집을 시작하며 글자 입력으로 편집을 시작하는 동작은 없습니다. 편집 중에는 입력이 방향키를 소유합니다. IME 조합 중(`isComposing` 또는 keyCode 229) Enter·Esc는 확정·취소로 처리하지 않습니다.

`onDemand`의 `renderEditor`는 기존처럼 포커스·키보드·blur 처리를 소비자가 소유합니다. 이 모드의 `commitOnBlur`는 기본 input에 적용됩니다. 사용자 편집기는 입력에 `autoFocus`, `aria-label={ariaLabel}`, `aria-invalid={invalid}`, `aria-describedby={describedBy}`를 연결하고, blur에 `commit({ restoreFocus: false })`를 연결합니다. 복합 편집기는 내부 포커스 이동을 제외하고 처리하세요. 키 핸들러는 복합 위젯 바깥에서 버블링된 이벤트를 받아 `defaultPrevented`, `isComposing`, keyCode 229를 먼저 확인한 뒤 Enter에 `commit()`, Esc에 `cancel()`을 호출합니다. 그러면 Combobox가 목록에서 소비한 Enter·Esc를 다시 처리하지 않습니다.

Combobox는 `autoFocus openOnFocus={editReason === 'pointer'}`로 클릭 진입과 동시에 목록을 열 수 있습니다. Select는 native select이므로 포인터 진입 때 ref의 `showPicker?.()`를 호출할 수 있지만 브라우저 지원·사용자 활성화 제한에 따라 거절될 수 있습니다. 실패하면 포커스를 유지하고 기본 키보드 선택을 허용합니다. 이 두 흐름과 확정 거부는 `DataGrid/ClickEditing` 스토리에 있습니다.

DataGrid 편집 영역의 TextField·NumberField·Select·Combobox는 `component.table.rowHeight`에 맞춰 채우며, 입력의 테두리·outline을 제거하고 칸의 편집 outline 하나를 사용합니다. 이 규칙은 DataGrid 편집 영역에만 적용됩니다. 소비자가 편집기 바깥에 wrapper를 추가한다면 `height: 100%`를 지정하고, 여러 줄 설명은 칸 밖에 놓습니다. `DataGrid/EditorDensity`는 네 컨트롤의 행 높이·입력 높이·중복 테두리를 확인하는 play 예제입니다. NumberField를 표에서 단순 문자열 편집기로 쓰는 예제는 `onRawValueChange`로 초안을 전달하고 DataGrid의 `onCellCommit`에서 검증합니다.

### 항상 조작 가능한 설정 표

속성을 행, 대상을 열로 놓을 때는 `variant="matrix"`와 `rowHeader: true`를 함께 지정합니다. 행 머리글은 `component.table.headerSurface`·`headerText`와 label 굵기(650)를 사용하고, 해당 열의 끝쪽에는 `table.structuralBorder` 색의 hairline 하나를 둡니다. 왼쪽 위 모서리도 기존 열 머리글 면을 유지합니다. 값 사이의 행·열 경계는 `table.rowDivider`의 옅은 hairline이며 바깥 테두리와 header/body·total의 structural 쌍 선은 바꾸지 않습니다. 선은 한쪽 칸에만 두어 겹치지 않습니다.

열 머리글과 값은 같은 `column.align`을 따릅니다. 숫자가 있는 대상 열에는 `align: 'end'`를 지정하세요. matrix의 `start`·`end`와 열 경계는 논리 방향을 사용하므로 RTL에서도 함께 반전됩니다. `variant`를 생략하거나 `'default'`로 지정하면 기존 모양과 정렬을 유지합니다. 조회용 설정 표는 DataTable에 같은 `variant`·`rowHeader`·`align` 조합을 사용합니다.

`editMode="always"`는 속성을 행, 편집 대상을 열로 놓는 설정 표에 사용합니다. `isEditable`인 칸은 처음부터 `renderEditor`를 렌더하며, 생략하면 기본 input을 사용합니다. 입력과 읽기 표시를 전환하지 않으므로 `autoFocus`나 마운트 시 `showPicker()`를 넣지 않습니다. `editTrigger`는 이 모드에서 사용하지 않습니다. `editReason`은 시작 이벤트가 없는 이 모드에서 `'pointer'`로 제공되며, 컨트롤의 focus나 목록 열림을 제어하는 기준으로 사용하지 않습니다.

접근성은 APG의 [Table 패턴](https://www.w3.org/WAI/ARIA/apg/patterns/table/)을 따릅니다. `role="table"`과 네이티브 `th`·`td`를 사용하고 셀의 roving tabIndex·방향키 탐색·Space 행 선택은 제공하지 않습니다. 모든 컨트롤이 DOM 순서대로 Tab과 Shift+Tab에 참여하며, 방향키·Home·End는 컨트롤이 처리합니다. `selectionMode`와 `onRowSelectionChange`는 이 모드에서 동작하지 않으며 grid ARIA 속성도 붙이지 않습니다. `selectedRowKeys`는 시각적 강조에만 사용합니다. 행 선택이 필요하면 별도 Checkbox 열을 구성하세요. 기존 정렬 버튼과 선택 행의 시각적 표시는 유지됩니다.

`ariaLabel`은 행 머리글과 열 머리글 값의 글자를 합칩니다(예: `글자 크기 본문`). 행 머리글이 없으면 열 머리글을, 열 머리글에 글자가 없으면 `column.id`를 사용합니다. 복잡한 머리글이나 별도 설명이 필요하면 `getEditorLabel`을 지정합니다. 컨트롤에는 반드시 `aria-label={ariaLabel}`을 전달합니다.

각 칸은 `getRowKey`와 열 `id`에 연결된 독립 초안과 오류를 가집니다. 입력은 `onValueChange`로 초안을 전달하며, Enter와 칸 밖 blur(`commitOnBlur=true`)는 확정하고 Esc는 현재 `getEditValue`로 되돌립니다. 확정·취소는 컨트롤을 재마운트하거나 포커스를 옮기지 않으며 `restoreFocus` 옵션도 이 모드에서는 포커스를 옮기지 않습니다. 외부 `getEditValue`가 바뀌면 해당 칸의 초안·확정 오류를 지웁니다. 수락된 값은 소비자가 `rows`에 반영해야 합니다. `false` 또는 `{ accepted: false, message }`로 거부하면 해당 초안과 오류를 유지합니다.

키보드·blur는 DataGrid가 버블링된 이벤트를 처리합니다. 초안이 있을 때만 Enter·Esc를 소비합니다. 초안이 없는 Enter는 form의 암시적 제출을 허용하고, Esc는 바깥 Dialog나 소비자에게 전달합니다. 내부 포커스 이동과 `defaultPrevented` 이벤트는 제외하며, IME 조합 중 Enter·Esc도 무시합니다. Select는 네이티브 목록의 키 동작을 유지하며 `onChange`에서 `commit(next)`로 즉시 확정합니다. Combobox가 목록 선택·닫기에 사용한 Enter·Esc는 DataGrid에서 다시 처리하지 않습니다. NumberField는 `value`와 `onRawValueChange`를 연결하고, 숫자 검증은 `onCellCommit`에서 처리합니다.

```tsx
const targetColumn: DataGridColumn<Setting> = {
  id: 'body',
  header: '본문',
  align: 'end',
  getEditValue: (row) => row.value,
  renderCell: (row) => row.value,
  renderEditor: ({
    ariaLabel,
    value,
    invalid,
    describedBy,
    onValueChange,
    commit,
    row,
  }) =>
    row.kind === 'number' ? (
      <NumberField
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        isInvalid={invalid}
        value={value}
        suffix="pt"
        onRawValueChange={onValueChange}
      />
    ) : (
      <Select
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        isInvalid={invalid}
        value={value}
        onChange={(event) => commit(event.currentTarget.value)}
      >
        <option>가로</option>
        <option>세로</option>
      </Select>
    ),
};

<DataGrid
  aria-label="조판 설정"
  className="settings-table"
  variant="matrix"
  editMode="always"
  columns={[
    {
      id: 'label',
      header: '속성',
      rowHeader: true,
      renderCell: (row) => row.label,
    },
    targetColumn,
  ]}
  rows={settings}
  getRowKey={(row) => row.id}
  onCellCommit={({ row, value }) => updateSetting(row.id, value)}
/>;
```

평상시 컨트롤은 투명한 배경과 테두리 없는 모양으로 칸을 채우며 Select·Combobox의 화살표는 계속 보입니다. hover는 칸의 `component.control.focusSurface`, focus-visible은 기존 셀과 같은 안쪽 고리로 표시합니다. invalid·changed 표시는 편집 중에도 유지하고 행 높이는 바꾸지 않습니다. 선택 행의 바탕과 시작쪽 표시도 유지됩니다. 강제 색상 모드에서 matrix는 내부 구분선을 시스템색으로 표시하고 컨트롤 테두리를 중복해서 그리지 않습니다. 기본 변형은 기존 시스템색 컨트롤 테두리를 유지합니다. 두 변형 모두 focus 고리·오류 표시와 Select의 네이티브 화살표를 사용합니다. 행렬 예제는 `DataGrid/Matrix`, 기본 변형의 편집 상호작용은 `DataGrid/AlwaysEditing`에서 확인할 수 있습니다.

### 표 최소 폭

`--lagrange-data-grid-min-width`는 두 편집 모드에 적용되는 공개 CSS 변수이며 기본값은 기존 `40rem`입니다. `className` 또는 `containerClassName`에 연결한 CSS에서 재정의합니다. `0`이면 부모 폭에 맞출 수 있고, 읽기 쉬운 최소 폭을 지정하면 그보다 좁은 컨테이너에서 기존 가로 스크롤을 유지합니다.

```css
.settings-table {
  --lagrange-data-grid-min-width: 24rem;
}
```

## NumberField

기존 `onRawValueChange` 전용 사용은 문자열 정규화와 `formatOnBlur=true` 동작을 유지합니다. `suffix`·`prefix`는 기존 API이며, 입력은 tabular 숫자·스핀 버튼 없는 text input입니다. 기존 정렬을 유지하고 `onCommit` 모드에서만 논리 끝 정렬을 적용합니다.

`onCommit`을 제공하면 편집 중에는 원문 문자열을 유지합니다. `onRawValueChange`와 `onChange`도 편집 중 정규화하지 않은 원문을 받습니다. 거부 후 복귀는 입력 이벤트가 아니므로 이 callback들을 다시 호출하지 않습니다. blur 또는 조합 중이 아닌 Enter에서 변경된 draft를 확정하고 유효한 숫자만 `onCommit(number)`에 전달합니다. 선택 입력의 빈 문자열은 `null`, required 입력의 빈 문자열은 오류입니다. Enter 확정 직후 blur로 같은 변경을 중복 통지하지 않습니다. pending draft가 있는 Enter만 기본 제출을 막습니다(거부된 draft도 포함). 변경 없는 Enter는 form의 암시적 제출을 허용합니다. `1,000.50` 같은 정상적인 천 단위 쉼표는 붙여 넣을 수 있고 잘못 묶인 `10,00`은 거부합니다.

`min`·`max`는 포함 범위이고 `step`은 min 또는 0을 기준으로 검사합니다. 생략한 step과 `step="any"`는 배수를 검사하지 않습니다. 불완전한 숫자, 범위·step 위반, 허용하지 않은 음수는 확정하지 않고 마지막 확정값으로 돌아갑니다. 이때 `aria-invalid`와 invalid 스타일을 켜고 `onCommitError(rawString)`을 호출합니다. 내부 오류는 거부 직후부터 다음 입력·blur·외부 value 변경까지 유지합니다. blur에서 거부하면 `onCommitError`로 알린 뒤 필드를 떠났으므로 내부 오류를 남기지 않습니다. 외부 `isInvalid`·FormField 오류는 소비자가 해제합니다. controlled `value`가 바뀌면 편집 대상이 바뀐 것으로 보고 draft·오류·미확정 변경을 버립니다. 변경 없이 blur해도 draft를 지우고 `formatOnBlur` 표시로 돌아갑니다.

```tsx
<NumberField
  value={size}
  min={8}
  max={72}
  step={0.5}
  suffix="pt"
  onCommit={(next) => setSize(next === null ? '' : String(next))}
  onCommitError={() => setError('Use 8–72 pt in half-point steps.')}
/>
```

이 모드의 callback은 JavaScript number를 사용합니다. 정수 정밀도를 보존해야 하는 금액·식별자처럼 number 범위를 넘는 값에는 기존 문자열 API를 유지합니다. 제출되는 이름 값은 확정된 raw 값입니다. `onCommit` 모드에서 `onRawValueChange`나 `onChange`로 받은 초안을 `value`에 매 입력마다 반영하면 안 됩니다. 외부 `value` 변경은 편집 대상 교체로 취급해 pending을 지우므로 확정 callback이 호출되지 않습니다. `value`에는 마지막 확정값을 유지하고 `onCommit`에서만 갱신하세요. 입력마다 controlled 값을 갱신해야 한다면 `onCommit` 없는 기존 문자열 모드를 사용합니다.

`resetKey?: string | number`를 바꾸면 `onCommit` 모드의 미확정 초안과 내부 오류를 버립니다. controlled 입력은 현재 `value`, uncontrolled 입력은 마지막 확정값으로 돌아가며 DOM input과 포커스를 유지합니다. 기본값은 생략이며 자동 초기화하지 않습니다. `onCommit`, `onRawValueChange`, `onChange`를 호출하지 않고 pending commit도 지우므로 직후 blur로 버린 값을 확정하지 않습니다. 외부 FormField 오류는 소비자가 함께 해제합니다. 기존 ref는 계속 `HTMLInputElement`입니다.

`validate?: (value: number, raw: string) => string | undefined | null`은 내장 숫자·min/max/step 검사를 통과한 비어 있지 않은 초안에만 실행됩니다. 두 번째 인자는 공백·쉼표를 포함한 입력 원문입니다. 문자열을 반환하면 빈 문자열도 거부로 취급하고, 내장 오류와 같은 경로로 invalid 표시·이전 값 복원을 수행하며 `onCommitError(raw, message)`를 호출합니다. `null`·`undefined`는 수락이고 선택 입력의 빈 값은 기존처럼 `null`로 확정됩니다. 내장 오류는 기존 `onCommitError(raw)` 호출을 유지하므로 한 인자 callback도 그대로 사용할 수 있습니다. `onCommit`이 없으면 `validate`를 실행하지 않습니다. `validate`가 예외를 던지면 그대로 전파하며 초안과 pending 상태를 보존합니다. 소비자가 예외 원인을 해결한 뒤 Enter·blur로 다시 확정할 수 있습니다.

```tsx
<NumberField
  value={size}
  resetKey={resetVersion}
  onCommit={(next) => setSize(next === null ? '' : String(next))}
  validate={(next) => (next === 13 ? '예약된 크기입니다.' : undefined)}
  onCommitError={(_raw, message) => setError(message ?? '숫자를 확인하세요.')}
/>
```

같은 `value`로 되돌리려면 input의 React `key`를 바꾸는 대신 `resetVersion`을 증가시킵니다. `NumberField/ResetAndValidation`은 Esc로 초안을 버리면서 포커스를 유지하는 예제입니다.

## Other controls

| Component        | 공개 선택지와 기본값                                                                                                                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Checkbox         | `aria-label`이 있으면 내부 `aria-labelledby`를 생성하지 않습니다. 명시한 외부 `aria-labelledby`는 유지합니다. `block=false`; `true`면 한 줄에 하나씩 배치합니다. fieldset의 native disabled도 스타일에 반영합니다.                                                      |
| Combobox         | `openOnFocus=true`, `selectOnFocus=false`. 목록이 닫힌 Esc는 바깥으로 전달하고 열린 목록의 Esc만 소비합니다. 검색 query와 선택 label을 분리해 다시 열 때 전체 목록을 보여 줍니다. `shouldFilter`는 기존 계약을 유지합니다.                                              |
| Toolbar          | 기본 `role="group"`, `density="default"`. `role="toolbar"`면 버튼 묶음의 roving과 방향키·Home·End를 제공합니다. 입력·복합 위젯은 각자 Tab 정지점을 유지합니다. `orientation="horizontal"` 기본, `'vertical'` 지원. `density="compact"`는 gap과 세로 padding을 줄입니다. |
| DataTable        | column에 `rowHeader: true`를 지정하면 본문 cell을 `th scope="row"`로 만듭니다. 기본은 기존 td입니다.                                                                                                                                                                    |
| FormField        | `layout="stacked"` 기본. `'inline'`은 label과 control을 한 줄에 두고 설명·오류를 control 아래에 둡니다.                                                                                                                                                                 |
| SegmentedControl | `notifyOnReselect=false`로 기존 동작을 유지합니다. `true`면 이미 선택된 값을 클릭하거나 방향키로 다시 고른 경우에도 알립니다. 서버 응답을 기다리는 controlled UI는 이를 켜서 연속 입력 의도를 받을 수 있습니다.                                                         |
| Text             | 기존 `variant="caption"` 등으로 크기를 정하고 오류는 `tone="critical"`, 보조 설명은 `tone="muted"`를 사용합니다.                                                                                                                                                        |

Toolbar의 방향키는 입력·Combobox·NumberField·radiogroup·listbox의 자체 동작을 가로채지 않습니다. 이 위젯들은 각자 한 Tab 정지점이며 내부 roving은 해당 위젯이 소유합니다. 그 사이의 연속 버튼 묶음마다 하나의 roving 정지점을 두어 Tab으로 다음 입력·위젯·버튼 묶음에 닿을 수 있습니다. 버튼으로만 구성하면 전체가 한 정지점이고 마지막으로 머문 버튼을 재진입점으로 기억합니다. 가로 방향키는 RTL 방향을 따릅니다.

행 구분선 제거로 `component.table.rowDivider`는 더 이상 렌더링에 사용하지 않습니다. 타입·theme 계약의 key는 유지하지만 이 토큰만 재정의해 선을 복원할 수 없습니다. 구획이 필요한 위치에 `Rule`을 배치하세요. 이는 선 제거 major changeset에 포함된 시각·토큰 계약 변경입니다.

## Migration

SegmentedControl은 `fill`을 생략하면 grid·세로 flex 안에서도 내용 폭만 차지합니다. 이전의 자동 늘어남에 의존했다면 `fill`을 지정해 부모 폭을 채우세요. 가운데 정렬된 Toolbar의 교차축 정렬은 유지합니다. 이 기본 폭 변경은 `notifyOnReselect`와 별도의 major changeset으로 제공합니다.

DataGrid의 기본 onDemand 경로에는 머리글 span을 추가하지 않습니다. 기본 input은 원래처럼 칸의 직계 자식으로 렌더하고, 사용자 편집기에만 컨트롤 높이를 맞추는 `editorContainer`를 둡니다. `position: relative`는 상태 marker나 선택 행 marker가 필요한 칸에만 적용됩니다. 기본 접근 이름은 두 모드 모두 행·열 머리글을 사용하므로 기존 `column.id` 이름을 기대한 테스트는 갱신하거나 `getEditorLabel`로 이름을 고정하세요. always 칸의 숫자는 논리 방향 `end`로 정렬하고, 명시한 `column.align`이 우선합니다. 오류와 focus가 겹치면 3px double outline으로 구분합니다.

NumberField의 기존 문자열 모드는 grid 배치와 suffix 위치를 유지합니다. `onCommit` 모드만 flex 배치를 사용합니다. NumberField·ColorField의 focus 표시는 `:focus-within`으로 제공하고, Checkbox의 명시적 disabled는 `[data-disabled]` 규칙으로 유지합니다. Checkbox의 fieldset disabled 스타일 보강에는 `:has()` 지원이 필요하지만 미지원 엔진에서도 명시적 disabled 스타일은 유지됩니다. Toolbar의 JavaScript 선택자는 `:has()`를 사용하지 않습니다.
