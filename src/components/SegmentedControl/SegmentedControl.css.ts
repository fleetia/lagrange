import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { componentVars, semanticVars } from '../../theme/themeContract.css';

export const root = style({
  display: 'inline-flex',
  boxSizing: 'border-box',
  maxWidth: '100%',
  minWidth: 0,
  alignItems: 'stretch',
  backgroundColor: semanticVars.color.surface.raised,
  border: `${semanticVars.border.width.hairline} solid ${semanticVars.color.border.strong}`,
  borderRadius: semanticVars.shape.radius.none,
  selectors: {
    '&[data-disabled="true"]': {
      borderStyle: 'dotted',
      opacity: 0.62,
    },
  },
});

export const fill = style({
  display: 'flex',
  width: '100%',
});

export const segment = style({
  position: 'relative',
  display: 'inline-flex',
  boxSizing: 'border-box',
  minWidth: 0,
  alignItems: 'center',
  justifyContent: 'center',
  gap: semanticVars.space.sm,
  margin: 0,
  color: componentVars.navigation.text,
  backgroundColor: 'transparent',
  border: 0,
  borderRadius: semanticVars.shape.radius.none,
  fontFamily: semanticVars.typography.family.ui,
  fontWeight: 650,
  lineHeight: semanticVars.typography.lineHeight.compact,
  letterSpacing: '0.045em',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  selectors: {
    '& + &': {
      borderInlineStart: `${semanticVars.border.width.hairline} solid ${semanticVars.color.border.subtle}`,
    },
    '&:hover:not(:disabled):not([aria-checked="true"])': {
      color: componentVars.navigation.hoverText,
      backgroundColor: componentVars.navigation.hoverSurface,
    },
    '&:focus': {
      outline: 'none',
    },
    '&:focus-visible': {
      outline: `${semanticVars.border.width.hairline} solid ${semanticVars.color.interaction.focus}`,
      outlineOffset: '-3px',
    },
    '&[aria-checked="true"]': {
      color: semanticVars.color.content.onAccent,
      backgroundColor: semanticVars.color.interaction.primary,
    },
    '&:disabled': {
      cursor: 'not-allowed',
      opacity: 0.48,
    },
    '[data-disabled="true"] > &:disabled': {
      opacity: 1,
    },
  },
});

export const fillSegment = style({
  flex: '1 1 0',
});

export const segmentSize = styleVariants({
  default: {
    minHeight: `calc(${componentVars.control.height} - 2 * ${semanticVars.border.width.hairline})`,
    padding: `0 ${semanticVars.space.md}`,
    fontSize: semanticVars.typography.size.label,
  },
  compact: {
    minHeight: `calc(${componentVars.control.compactHeight} - 2 * ${semanticVars.border.width.hairline})`,
    padding: `0 ${semanticVars.space.sm}`,
    fontSize: semanticVars.typography.size.caption,
  },
});

export const label = style({
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

export const count = style({
  flexShrink: 0,
  color: semanticVars.color.border.strong,
  fontWeight: 500,
  fontVariantNumeric: 'tabular-nums',
});

globalStyle(`${segment}[aria-checked="true"] ${count}`, {
  color: semanticVars.color.interaction.focusSurface,
});
