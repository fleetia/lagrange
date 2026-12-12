# @fleetia/lagrange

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
