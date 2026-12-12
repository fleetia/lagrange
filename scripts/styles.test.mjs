import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { preprocessCSS, resolveConfig } from 'vite';
import {
  Checkbox,
  ColorField,
  DataGrid,
  DataTable,
  NumberField,
  Toolbar,
} from '../dist/index.js';

test('published focus and disabled fallbacks do not require :has support', async () => {
  const css = await readFile(
    new URL('../dist/styles.css', import.meta.url),
    'utf8',
  );
  for (const Component of [NumberField, ColorField, Checkbox]) {
    const markup = renderToStaticMarkup(
      createElement(
        Component,
        { 'aria-label': 'Field', disabled: true },
        Component === Checkbox ? 'Choice' : undefined,
      ),
    );
    const rootClass = markup.match(/class="([^"]+)"/)[1].split(' ')[0];
    const selector =
      Component === Checkbox ? '[data-disabled=true]' : ':focus-within';
    const rules = [];
    const config = await resolveConfig(
      {
        configFile: false,
        css: {
          postcss: {
            plugins: [
              {
                postcssPlugin: 'inspect-legacy-fallbacks',
                Once(root) {
                  root.walkRules((rule) => {
                    if (
                      rule.selectors
                        .map((value) => value.replace(/["']/g, ''))
                        .includes(`.${rootClass}${selector}`)
                    ) {
                      assert.ok(!rule.selector.includes(':has('));
                      const properties = rule.nodes
                        .filter((node) => node.type === 'decl')
                        .map((node) => node.prop);
                      rules.push(properties);
                    }
                  });
                },
              },
            ],
          },
        },
      },
      'build',
    );
    await preprocessCSS(css, 'styles.css', config);
    assert.ok(
      rules.some((properties) =>
        properties.includes(Component === Checkbox ? 'opacity' : 'outline'),
      ),
      `Missing fallback: ${rootClass}${selector}`,
    );
  }
});

function hasBottomOnlyBorder(declarations) {
  const sides = Array.from({ length: 4 }, () => ({ width: '0', style: '' }));
  const sideIndex = {
    top: 0,
    right: 1,
    bottom: 2,
    left: 3,
    'block-start': 0,
    'block-end': 2,
    'inline-start': 3,
    'inline-end': 1,
  };
  const styles =
    /^(none|hidden|solid|dotted|dashed|double|groove|ridge|inset|outset)$/;
  const zero = /^(?:0(?:[a-z%]+)?|none|hidden)$/;
  function apply(indices, value, part) {
    const tokens = value.match(/var\((?:[^()]|\([^()]*\))*\)|[^\s]+/g) ?? [];
    indices.forEach((index) => {
      if (part === 'width' || part === 'style') {
        sides[index][part] = value;
      } else if (!part) {
        sides[index].width =
          tokens.find((token) =>
            /^(\d|\.|var\(|thin|medium|thick)/.test(token),
          ) ?? 'medium';
        sides[index].style =
          tokens.find((token) => styles.test(token)) ?? 'none';
      }
    });
  }
  for (const { prop, value } of declarations) {
    if (prop === 'border') {
      apply([0, 1, 2, 3], value);
    } else if (prop === 'border-width' || prop === 'border-style') {
      const parts = value.split(/\s+/);
      const expanded = [
        parts[0],
        parts[1] ?? parts[0],
        parts[2] ?? parts[0],
        parts[3] ?? parts[1] ?? parts[0],
      ];
      expanded.forEach((part, index) => apply([index], part, prop.slice(7)));
    } else {
      const match = prop.match(
        /^border-(top|right|bottom|left|block-start|block-end|inline-start|inline-end)(?:-(width|style|color))?$/,
      );
      if (match) {
        apply([sideIndex[match[1]]], value, match[2]);
      }
    }
  }
  const visible = sides.map(
    ({ width, style }) =>
      !zero.test(width) && !['none', 'hidden'].includes(style),
  );
  return visible[2] && !visible[0] && !visible[1] && !visible[3];
}

for (const declarations of [
  [{ prop: 'border-block-end', value: '1px solid red' }],
  [
    { prop: 'border-style', value: 'solid' },
    { prop: 'border-width', value: '0 0 1px' },
  ],
  [
    { prop: 'border-bottom', value: '1px solid red' },
    { prop: 'border-top', value: '0' },
  ],
  [
    { prop: 'border', value: '0' },
    { prop: 'border-bottom-width', value: '1px' },
    { prop: 'border-bottom-style', value: 'solid' },
  ],
]) {
  test(`detects decorative underline ${JSON.stringify(declarations)}`, () => {
    assert.equal(hasBottomOnlyBorder(declarations), true);
  });
}
test('accepts full borders and genuine paired structural rules', () => {
  assert.equal(
    hasBottomOnlyBorder([{ prop: 'border', value: '1px solid red' }]),
    false,
  );
  assert.equal(
    hasBottomOnlyBorder([
      { prop: 'border-top', value: '1px solid red' },
      { prop: 'border-bottom', value: '1px solid red' },
    ]),
    false,
  );
});

test('published CSS keeps every style in lagrange and provides identical rules without fonts', async () => {
  const matrixDividerSelectors = new Set(
    [DataGrid, DataTable].flatMap((Table) => {
      const classes = ['default', 'matrix'].map((variant) => {
        const markup = renderToStaticMarkup(
          createElement(Table, {
            columns: [],
            rows: [],
            getRowKey: (row) => row,
            variant,
          }),
        );
        return markup.match(/<table[^>]*class="([^"]+)"/)[1].split(' ');
      });
      const matrixClasses = classes[1].filter(
        (name) => !classes[0].includes(name),
      );
      assert.equal(matrixClasses.length, 1);
      return matrixClasses.map(
        (name) => `.${name}>tbody>tr:not(:last-child)>:where(th,td)`,
      );
    }),
  );
  const structuralClasses = new Set(
    ['weak', 'boundary'].flatMap((boundary) => {
      const markup = renderToStaticMarkup(
        createElement(
          Toolbar,
          { boundary, label: 'Section boundary' },
          'Actions',
        ),
      );
      return markup
        .match(/class="([^"]+)"/)[1]
        .split(' ')
        .map((name) => `.${name}`);
    }),
  );
  const inspected = [];
  for (const filename of ['styles.css', 'styles.no-fonts.css']) {
    let fontCount = 0;
    let layerCount = 0;
    let matrixDividerCount = 0;
    let rules = '';
    const config = await resolveConfig(
      {
        configFile: false,
        css: {
          postcss: {
            plugins: [
              {
                postcssPlugin: 'inspect-distribution',
                Once(root) {
                  for (const node of root.nodes) {
                    if (node.type === 'comment') {
                      continue;
                    }
                    assert.equal(node.type, 'atrule');
                    if (node.name === 'font-face') {
                      fontCount++;
                      continue;
                    }
                    assert.equal(node.name, 'layer');
                    assert.equal(node.params, 'lagrange');
                    layerCount++;
                    rules += node.toString();
                  }
                  root.walkRules((rule) => {
                    let parent = rule.parent;
                    while (
                      parent &&
                      !(
                        parent.type === 'atrule' &&
                        parent.name === 'layer' &&
                        parent.params === 'lagrange'
                      )
                    ) {
                      parent = parent.parent;
                    }
                    assert.ok(parent, `Unlayered selector: ${rule.selector}`);
                    const declarations = rule.nodes.filter(
                      (node) => node.type === 'decl',
                    );
                    const isMatrixDivider = matrixDividerSelectors.has(
                      rule.selector.replace(/\s+/g, ''),
                    );
                    if (isMatrixDivider) {
                      const divider = declarations.find(
                        ({ prop }) => prop === 'border-block-end',
                      );
                      if (divider) {
                        assert.match(
                          divider.value,
                          /--lagrange-semantic-border-width-hairline/,
                        );
                        assert.match(divider.value, / solid /);
                        assert.match(
                          divider.value,
                          /--lagrange-component-table-row-divider/,
                        );
                        matrixDividerCount++;
                      }
                    }
                    assert.ok(
                      !hasBottomOnlyBorder(declarations) ||
                        structuralClasses.has(rule.selector) ||
                        isMatrixDivider,
                      `Bottom-only decorative border: ${rule.selector}`,
                    );
                  });
                },
              },
            ],
          },
        },
      },
      'build',
    );
    await preprocessCSS(
      await readFile(new URL(`../dist/${filename}`, import.meta.url), 'utf8'),
      filename,
      config,
    );
    assert.equal(layerCount, 1);
    assert.equal(matrixDividerCount, matrixDividerSelectors.size);
    assert.equal(fontCount, filename === 'styles.css' ? 2 : 0);
    inspected.push(rules);
  }
  assert.equal(inspected[0], inspected[1]);
});
