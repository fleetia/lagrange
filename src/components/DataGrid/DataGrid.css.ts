import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { componentVars, semanticVars } from '../../theme/themeContract.css';
import { control, select } from '../controls.css';
import * as numberFieldStyles from '../NumberField/NumberField.css';
import * as comboboxStyles from '../Combobox/Combobox.css';
import { variant } from '../table.css';

export const container = style({
  width: '100%',
  minWidth: 0,
  overflow: 'auto',
});

export const table = style({
  width: '100%',
  minWidth: 'var(--lagrange-data-grid-min-width, 40rem)',
  color: componentVars.table.text,
  backgroundColor: 'transparent',
  borderCollapse: 'separate',
  borderSpacing: 0,
  fontFamily: semanticVars.typography.family.ui,
  fontSize: semanticVars.typography.size.data,
  lineHeight: semanticVars.typography.lineHeight.compact,
  tableLayout: 'fixed',
});

export const headerCell = style({
  boxSizing: 'border-box',
  height: componentVars.table.rowHeight,
  padding: `${semanticVars.space.xs} ${semanticVars.space.sm}`,
  color: componentVars.table.headerText,
  backgroundColor: componentVars.table.headerSurface,
  borderTop: `${semanticVars.border.width.hairline} solid ${componentVars.table.structuralBorder}`,
  fontSize: semanticVars.typography.size.caption,
  fontWeight: 750,
  letterSpacing: '0.045em',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
});

export const stickyHeader = style({
  position: 'sticky',
  zIndex: 4,
  top: 0,
});

export const sortButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: semanticVars.space.xs,
  margin: 0,
  padding: 0,
  color: 'inherit',
  background: 'transparent',
  border: 0,
  font: 'inherit',
  letterSpacing: 'inherit',
  textTransform: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${componentVars.table.headerText}`,
      outlineOffset: '-3px',
      '@media': { '(forced-colors: active)': { outlineColor: 'Highlight' } },
    },
  },
});

export const sortMarker = style({
  minWidth: semanticVars.space.sm,
  fontFamily: semanticVars.typography.family.data,
});

export const row = style({
  backgroundColor: 'transparent',
});

export const rowTone = styleVariants({
  default: {},
  muted: { color: componentVars.table.rowMutedText },
  critical: {
    color: componentVars.table.rowCriticalText,
    backgroundColor: componentVars.table.rowCriticalSurface,
  },
});

export const selectedRow = style({
  backgroundColor: componentVars.table.rowSelectedSurface,
});

export const cell = style({
  boxSizing: 'border-box',
  height: componentVars.table.rowHeight,
  maxWidth: 0,
  padding: `${semanticVars.space.xs} ${semanticVars.space.sm}`,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  verticalAlign: 'middle',
  whiteSpace: 'nowrap',
  selectors: {
    '&:focus': {
      outline: 'none',
    },
    '&:focus-visible': {
      backgroundColor: componentVars.table.rowSelectedSurface,
      outline: `2px solid ${semanticVars.color.content.accent}`,
      outlineOffset: '-3px',
      '@media': { '(forced-colors: active)': { outlineColor: 'Highlight' } },
    },
    '&[data-editable="true"]': {
      cursor: 'text',
    },
    '&[data-editing="true"]': {
      padding: 0,
      overflow: 'visible',
      backgroundColor: semanticVars.color.surface.raised,
      outline: `2px solid ${semanticVars.color.content.accent}`,
      outlineOffset: '-3px',
      '@media': { '(forced-colors: active)': { outlineColor: 'Highlight' } },
    },
    '&[scope="row"]': { fontWeight: 'inherit' },
    '&[aria-invalid="true"], &[data-changed="true"]': { position: 'relative' },
    '&[aria-invalid="true"]': {
      backgroundColor: componentVars.control.invalidSurface,
      outline: `2px dashed ${componentVars.control.invalidIndicator}`,
      outlineOffset: '-3px',
      '@media': { '(forced-colors: active)': { outlineColor: 'CanvasText' } },
    },
    '&[aria-invalid="true"]:focus-visible, &[aria-invalid="true"]:focus-within':
      {
        outlineStyle: 'double',
        outlineWidth: '3px',
        outlineColor: semanticVars.color.content.accent,
        '@media': { '(forced-colors: active)': { outlineColor: 'Highlight' } },
      },
    '&[aria-invalid="true"]:not([data-editing="true"]), &[data-changed="true"]:not([data-editing="true"])':
      {
        paddingInlineEnd: semanticVars.space.lg,
      },
  },
});

export const stateMarker = style({
  position: 'absolute',
  insetInlineEnd: semanticVars.space.xs,
  top: '50%',
  transform: 'translateY(-50%)',
  fontWeight: 700,
  pointerEvents: 'none',
  '@media': { '(forced-colors: active)': { color: 'CanvasText' } },
});

export const error = style({
  padding: semanticVars.space.sm,
  color: componentVars.control.invalidIndicator,
});

export const editorContainer = style({
  boxSizing: 'border-box',
  width: '100%',
  height: componentVars.table.rowHeight,
  minWidth: 0,
});

export const editor = style({
  boxSizing: 'border-box',
  width: '100%',
  height: componentVars.table.rowHeight,
  margin: 0,
  padding: `${semanticVars.space.xxs} ${semanticVars.space.sm}`,
  color: componentVars.table.text,
  backgroundColor: 'transparent',
  border: 0,
  borderRadius: 0,
  fontFamily: semanticVars.typography.family.ui,
  fontSize: semanticVars.typography.size.data,
  outline: 'none',
});

export const alwaysCell = style({
  selectors: {
    '&[data-editing="true"]': {
      backgroundColor: 'transparent',
      outline: 'none',
    },
    '&[data-editing="true"]:hover': {
      backgroundColor: componentVars.control.focusSurface,
    },
    '&[data-editing="true"][aria-invalid="true"]': {
      backgroundColor: componentVars.control.invalidSurface,
      outline: `2px dashed ${componentVars.control.invalidIndicator}`,
      '@media': { '(forced-colors: active)': { outlineColor: 'CanvasText' } },
    },
    '&[data-editing="true"]:focus-within': {
      backgroundColor: componentVars.table.rowSelectedSurface,
      outline: `2px solid ${semanticVars.color.content.accent}`,
      outlineOffset: '-3px',
      '@media': { '(forced-colors: active)': { outlineColor: 'Highlight' } },
    },
    '&[data-editing="true"][aria-invalid="true"]:focus-within': {
      outlineStyle: 'double',
      outlineWidth: '3px',
    },
  },
});

globalStyle(
  `${editorContainer} ${control}, ${editorContainer} ${numberFieldStyles.field}, ${editorContainer} ${numberFieldStyles.field}:focus-within`,
  {
    height: '100%',
    maxHeight: '100%',
    border: 0,
    outline: 'none',
    backgroundColor: 'transparent',
  },
);

globalStyle(
  `${editorContainer} ${control}, ${editorContainer} ${numberFieldStyles.input}`,
  {
    paddingBlock: 0,
    paddingInlineStart: semanticVars.space.sm,
    fontSize: semanticVars.typography.size.data,
  },
);

globalStyle(
  `${editorContainer} ${comboboxStyles.root}, ${editorContainer} ${comboboxStyles.inputWrap}`,
  {
    width: '100%',
    height: '100%',
  },
);

globalStyle(
  `${alwaysCell}[data-editing="true"] ${editorContainer} ${control}, ${alwaysCell}[data-editing="true"] ${editorContainer} ${numberFieldStyles.field}`,
  {
    backgroundColor: 'transparent',
    border: 0,
    outline: 'none',
    '@media': {
      '(forced-colors: active)': {
        border: `${semanticVars.border.width.hairline} solid CanvasText`,
      },
    },
  },
);

globalStyle(`${alwaysCell} ${editor}`, {
  '@media': {
    '(forced-colors: active)': {
      border: `${semanticVars.border.width.hairline} solid CanvasText`,
    },
  },
});

globalStyle(`${alwaysCell} ${select}`, {
  '@media': {
    '(forced-colors: active)': {
      appearance: 'auto',
      backgroundImage: 'none',
    },
  },
});

globalStyle(
  `${alwaysCell} ${numberFieldStyles.input}, ${alwaysCell} input[type="number"]`,
  {
    paddingInlineEnd: semanticVars.space.sm,
    textAlign: 'end',
    fontVariantNumeric: 'tabular-nums',
  },
);

globalStyle(
  `${alwaysCell}[data-align] ${editorContainer} ${control}, ${alwaysCell}[data-align] ${numberFieldStyles.input}, ${alwaysCell}[data-align] ${editor}`,
  { textAlign: 'inherit' },
);

globalStyle(
  `${alwaysCell}[aria-invalid="true"] ${editorContainer}, ${alwaysCell}[data-changed="true"] ${editorContainer}`,
  { paddingInlineEnd: semanticVars.space.lg },
);

globalStyle(
  `${variant.matrix} > tbody > tr:not(:last-child) > ${cell} > ${editorContainer}, ${variant.matrix} > tbody > tr:not(:last-child) > ${cell} > ${editor}`,
  {
    height: `calc(${componentVars.table.rowHeight} - ${semanticVars.border.width.hairline})`,
  },
);

globalStyle(`${variant.matrix} ${editorContainer} ${editor}`, {
  height: '100%',
});

globalStyle(
  `${variant.matrix} ${editorContainer} ${control}, ${variant.matrix} ${editorContainer} ${numberFieldStyles.input}, ${variant.matrix} ${editorContainer} ${editor}`,
  { textAlign: 'inherit' },
);

globalStyle(
  `${variant.matrix} ${alwaysCell}[data-editing="true"] ${editorContainer} ${control}, ${variant.matrix} ${alwaysCell}[data-editing="true"] ${editorContainer} ${numberFieldStyles.field}, ${variant.matrix} ${alwaysCell} ${editor}`,
  { '@media': { '(forced-colors: active)': { border: 0 } } },
);

export const align = styleVariants({
  start: {
    textAlign: 'left',
    selectors: {
      [`${table}[data-edit-mode="always"] &, ${variant.matrix} &`]: {
        textAlign: 'start',
      },
    },
  },
  center: { textAlign: 'center' },
  end: {
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums',
    selectors: {
      [`${table}[data-edit-mode="always"] &, ${variant.matrix} &`]: {
        textAlign: 'end',
      },
    },
  },
});

export const structuralCell = style({
  boxSizing: 'border-box',
  height: `calc(${semanticVars.border.width.hairline} * 2 + ${componentVars.rule.gap})`,
  padding: 0,
  borderTop: `${semanticVars.border.width.hairline} solid ${componentVars.table.structuralBorder}`,
  borderBottom: `${semanticVars.border.width.hairline} solid ${componentVars.table.structuralBorder}`,
});

export const totalCell = style({
  boxSizing: 'border-box',
  height: `calc(${componentVars.table.rowHeight} + ${semanticVars.space.xs})`,
  padding: `${semanticVars.space.xs} ${semanticVars.space.sm}`,
  color: componentVars.table.totalText,
  backgroundColor: componentVars.table.totalSurface,
  fontFamily: semanticVars.typography.family.data,
  fontWeight: 700,
  verticalAlign: 'middle',
});

export const emptyCell = style({
  padding: `${semanticVars.space.xl} ${semanticVars.space.sm}`,
  color: componentVars.table.emptyText,
  textAlign: 'center',
});

globalStyle(`${selectedRow} > ${cell}:first-child`, { position: 'relative' });

globalStyle(`${selectedRow} > ${cell}:first-child::before`, {
  content: '',
  position: 'absolute',
  insetBlock: 0,
  insetInlineStart: 0,
  borderInlineStart: `2px solid ${componentVars.table.rowSelectedIndicator}`,
  pointerEvents: 'none',
  '@media': { '(forced-colors: active)': { borderColor: 'Highlight' } },
});
