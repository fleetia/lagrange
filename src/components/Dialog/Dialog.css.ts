import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { componentVars, semanticVars } from '../../theme/themeContract.css';

export const dialog = style({
  boxSizing: 'border-box',
  width: `calc(100% - ${semanticVars.space.xxl})`,
  maxHeight: `calc(100dvh - ${semanticVars.space.xxl})`,
  margin: 'auto',
  padding: 0,
  overflow: 'hidden',
  color: componentVars.overlay.text,
  backgroundColor: componentVars.overlay.surface,
  border: `${semanticVars.border.width.hairline} solid ${componentVars.overlay.border}`,
  borderRadius: semanticVars.shape.radius.none,
  selectors: {
    '&[data-position="top"]': {
      marginBlockStart: `var(--lagrange-dialog-top, ${semanticVars.space.xl})`,
      marginBlockEnd: 'auto',
      maxHeight: `calc(100dvh - var(--lagrange-dialog-top, ${semanticVars.space.xl}) - ${semanticVars.space.lg})`,
    },
  },
});

globalStyle(`${dialog}:not([open])`, {
  display: 'none',
});

globalStyle(`${dialog}::backdrop`, {
  background: componentVars.overlay.backdrop,
});

export const size = styleVariants({
  small: { maxWidth: 'var(--lagrange-dialog-width, 24rem)' },
  medium: { maxWidth: 'var(--lagrange-dialog-width, 36rem)' },
  large: { maxWidth: 'var(--lagrange-dialog-width, 56rem)' },
});

export const frame = style({
  display: 'flex',
  maxHeight: 'inherit',
  flexDirection: 'column',
});

export const header = style({
  display: 'flex',
  flexShrink: 0,
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: semanticVars.space.md,
  padding: `${semanticVars.space.sm} ${semanticVars.space.lg}`,
});

export const title = style({
  minWidth: 0,
  color: componentVars.overlay.text,
});

export const body = style({
  minHeight: 0,
  padding: `var(--lagrange-dialog-body-padding, ${semanticVars.space.lg})`,
  selectors: { '&[data-padding="none"]': { padding: 0 } },
  overflowY: 'auto',
});

export const footer = style({
  display: 'flex',
  flexShrink: 0,
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: semanticVars.space.sm,
  padding: `${semanticVars.space.sm} ${semanticVars.space.lg}`,
});
