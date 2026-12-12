import { style } from '@vanilla-extract/css';
import { componentVars, semanticVars } from '../../theme/themeContract.css';

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});
export const row = style({
  display: 'flex',
  boxSizing: 'border-box',
  minWidth: 0,
  minHeight: componentVars.control.compactHeight,
  alignItems: 'baseline',
  gap: semanticVars.space.sm,
  padding: `${semanticVars.space.xxs} ${semanticVars.space.sm}`,
  paddingInlineStart: `calc(${semanticVars.space.sm} + var(--lagrange-list-indent, 0) * ${semanticVars.space.md})`,
  color: componentVars.navigation.text,
  backgroundColor: 'transparent',
  border: 0,
  fontFamily: semanticVars.typography.family.ui,
  fontSize: semanticVars.typography.size.label,
  lineHeight: semanticVars.typography.lineHeight.compact,
  cursor: 'pointer',
  selectors: {
    '&:hover:not([aria-disabled="true"])': {
      backgroundColor: componentVars.navigation.hoverSurface,
    },
    '&[aria-selected="true"]:focus-visible': {
      '@media': {
        '(forced-colors: active)': {
          outline: '4px double Highlight',
          outlineOffset: '-4px',
        },
      },
    },
    '&[aria-selected="true"]': {
      '@media': {
        '(forced-colors: active)': {
          outline: '2px solid Highlight',
          outlineOffset: '-2px',
        },
      },
      backgroundColor: componentVars.navigation.selectedSurface,
      color: componentVars.navigation.selectedText,
    },
    '&:focus-visible': {
      outline: `2px solid ${semanticVars.color.content.accent}`,
      outlineOffset: '-3px',
      '@media': { '(forced-colors: active)': { outlineColor: 'Highlight' } },
    },
    '&[aria-disabled="true"]': { opacity: 0.55, cursor: 'not-allowed' },
  },
});
export const label = style({
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
export const auxiliary = style({
  marginInlineStart: 'auto',
  flexShrink: 0,
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'end',
});
