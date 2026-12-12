import { style, styleVariants } from '@vanilla-extract/css';

import { componentVars, semanticVars } from '../../theme/themeContract.css';

export const toolbar = style({
  position: 'relative',
  display: 'flex',
  minWidth: 0,
  alignItems: 'center',
  gap: semanticVars.space.md,
  paddingBlock: semanticVars.space.sm,
  selectors: {
    '&[aria-orientation="vertical"]': {
      flexDirection: 'column',
      alignItems: 'stretch',
    },
  },
});

export const align = styleVariants({
  start: { justifyContent: 'flex-start' },
  end: { justifyContent: 'flex-end' },
  between: { justifyContent: 'space-between' },
});

export const wrap = styleVariants({
  true: { flexWrap: 'wrap' },
  false: { flexWrap: 'nowrap' },
});

export const boundary = styleVariants({
  none: {},
  weak: {
    borderBlockEnd: `${semanticVars.border.width.hairline} dotted ${semanticVars.color.border.subtle}`,
  },
  boundary: {
    borderBlockEnd: `${semanticVars.border.width.hairline} solid ${semanticVars.color.border.strong}`,
  },
  structural: {
    paddingBlockEnd: `calc(${semanticVars.space.sm} + ${componentVars.rule.gap} + ${semanticVars.border.width.hairline})`,
    backgroundImage: `linear-gradient(${semanticVars.color.border.strong}, ${semanticVars.color.border.strong}), linear-gradient(${semanticVars.color.border.strong}, ${semanticVars.color.border.strong})`,
    backgroundPosition: 'left bottom, left bottom 3px',
    backgroundRepeat: 'no-repeat',
    backgroundSize: `100% ${semanticVars.border.width.hairline}, 100% ${semanticVars.border.width.hairline}`,
  },
});

export const density = styleVariants({
  default: {},
  compact: {
    gap: semanticVars.space.xs,
    paddingBlock: semanticVars.space.xxs,
    selectors: {
      '&[data-boundary="structural"]': {
        paddingBlockEnd: `calc(${semanticVars.space.xxs} + ${componentVars.rule.gap} + ${semanticVars.border.width.hairline})`,
      },
    },
  },
});
