import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { componentVars, semanticVars } from '../theme/themeContract.css';

export const variant = styleVariants({
  default: {},
  matrix: {},
});

export const rowHeaderColumn = style({});

globalStyle(
  `${variant.matrix} > :where(thead, tbody, tfoot) > tr:not([data-boundary]) > :where(th, td):not(:last-child)`,
  {
    borderInlineEnd: `${semanticVars.border.width.hairline} solid ${componentVars.table.rowDivider}`,
    '@media': {
      '(forced-colors: active)': { borderInlineEndColor: 'CanvasText' },
    },
  },
);

globalStyle(
  `${variant.matrix} > tbody > tr:not(:last-child) > :where(th, td)`,
  {
    borderBlockEnd: `${semanticVars.border.width.hairline} solid ${componentVars.table.rowDivider}`,
    '@media': {
      '(forced-colors: active)': { borderBlockEndColor: 'CanvasText' },
    },
  },
);

globalStyle(`${variant.matrix} > tbody > tr > th[scope="row"]`, {
  color: componentVars.table.headerText,
  fontWeight: 650,
});

globalStyle(`${variant.matrix} > tbody > tr > :where(th[scope="row"])`, {
  backgroundColor: componentVars.table.headerSurface,
});

globalStyle(
  `${variant.matrix} > :is(thead, tfoot) > tr > ${rowHeaderColumn}:not(:last-child), ${variant.matrix} > tbody > tr > th[scope="row"]:not(:last-child)`,
  {
    borderInlineEndColor: componentVars.table.structuralBorder,
    '@media': {
      '(forced-colors: active)': { borderInlineEndColor: 'CanvasText' },
    },
  },
);
