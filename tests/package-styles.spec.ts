import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';

for (const filename of ['styles.css', 'styles.no-fonts.css']) {
  for (const consumerFirst of [true, false]) {
    for (const namedLayer of [true, false]) {
      test(`${filename}: ${namedLayer ? 'named' : 'unlayered'} overrides loaded ${consumerFirst ? 'first' : 'last'} with layered element reset`, async ({
        page,
      }) => {
        await page.route('https://**/*', (route) => route.abort());
        const pkg = await import(pathToFileURL(resolve('dist/index.js')).href);
        const css = await readFile(`dist/${filename}`, 'utf8');
        const overrides =
          '.consumer{color:rgb(10,20,30);font-size:19px;margin:7px;padding:9px;width:123px;display:block}.theme{--lagrange-semantic-color-content-accent:rgb(40,50,60)}';
        const consumer = `@layer reset{button,input,select,textarea{font:inherit;padding:0;border:0}}${namedLayer ? `@layer app{${overrides}}` : overrides}`;
        const markup = renderToStaticMarkup(
          createElement(
            pkg.ThemeRoot,
            { className: 'theme' },
            createElement(pkg.Text, { className: 'consumer' }, 'Override'),
            createElement(
              pkg.Button,
              { variant: 'quiet', className: 'consumer' },
              'Save',
            ),
            createElement(pkg.Text, { tone: 'accent' }, 'Theme override'),
            createElement(pkg.TextField, { 'aria-label': 'Title' }),
          ),
        );
        await page.setContent(
          `<style>@layer reset, lagrange, app;</style><style>${consumerFirst ? consumer : css}</style><style>${consumerFirst ? css : consumer}</style>${markup}`,
        );
        const text = page.getByText('Override', { exact: true });
        await expect(text).toHaveCSS('color', 'rgb(10, 20, 30)');
        await expect(text).toHaveCSS('font-size', '19px');
        await expect(text).toHaveCSS('margin-top', '7px');
        await expect(text).toHaveCSS('padding-left', '9px');
        await expect(page.getByRole('button')).toHaveCSS('width', '123px');
        await expect(page.getByText('Theme override')).toHaveCSS(
          'color',
          'rgb(40, 50, 60)',
        );
        const input = page.getByRole('textbox');
        await expect(input).toHaveCSS('font-size', '13px');
        const before = await input.boundingBox();
        await input.focus();
        await expect(input).toHaveCSS('outline-style', 'solid');
        await expect(input).toHaveCSS('outline-offset', '2px');
        expect(await input.boundingBox()).toEqual(before);
        for (const side of ['top', 'right', 'bottom', 'left']) {
          await expect(input).toHaveCSS(`border-${side}-width`, '1px');
        }
        await input.blur();
        await expect(input).toHaveCSS('border-top-color', 'rgb(116, 106, 117)');
        await page.addStyleTag({ content: 'input{font:32px monospace}' });
        await expect(input).toHaveCSS('font-size', '32px');
      });
    }
  }

  test(`${filename}: separated focus, number alignment, status colors, RTL and forced-color selection`, async ({
    page,
  }) => {
    await page.route('https://**/*', (route) => route.abort());
    const pkg = await import(pathToFileURL(resolve('dist/index.js')).href);
    const css = await readFile(`dist/${filename}`, 'utf8');
    const markup = renderToStaticMarkup(
      createElement(
        pkg.ThemeRoot,
        { style: { padding: 20 } },
        createElement(pkg.Button, { variant: 'secondary' }, 'Secondary'),
        createElement(pkg.Button, { variant: 'critical' }, 'Critical'),
        createElement(pkg.NumberField, {
          'aria-label': 'Legacy',
          defaultValue: '12',
          suffix: 'pt',
        }),
        createElement(pkg.NumberField, {
          'aria-label': 'Commit',
          defaultValue: '12',
          suffix: 'pt',
          onCommit: () => {},
        }),
        createElement(pkg.Checkbox, {}, 'Check'),
        createElement(pkg.Switch, {}, 'Switch'),
        createElement(
          pkg.RadioGroup,
          { label: 'Radios', defaultValue: 'a' },
          createElement(pkg.Radio, { value: 'a' }, 'Radio'),
        ),
        createElement(pkg.Text, { tone: 'muted' }, 'Muted'),
        createElement(pkg.Text, { tone: 'accent' }, 'Accent'),
        createElement(
          pkg.SegmentedControl,
          { 'aria-label': 'Alignment', value: 'a' },
          createElement(pkg.Segment, { value: 'a' }, 'Left'),
          createElement(pkg.Segment, { value: 'b' }, 'Right'),
        ),
        createElement(
          pkg.SelectableList,
          { 'aria-label': 'Items', value: 'a' },
          createElement(pkg.SelectableListRow, { value: 'a' }, 'Selected item'),
        ),
        createElement(
          pkg.Tabs,
          { defaultValue: 'a' },
          createElement(
            pkg.TabList,
            { 'aria-label': 'Views' },
            createElement(pkg.Tab, { value: 'a' }, 'View'),
          ),
          createElement(pkg.TabPanel, { value: 'a' }, 'Panel'),
        ),
        createElement(pkg.DataTable, {
          dir: 'rtl',
          columns: [
            { id: 'name', header: 'Name', renderCell: () => 'Table row' },
          ],
          rows: ['a'],
          getRowKey: () => 'a',
          getRowTone: () => 'selected',
        }),
        createElement(pkg.DataGrid, {
          dir: 'rtl',
          columns: [
            { id: 'name', header: 'Name', renderCell: () => 'Grid row' },
          ],
          rows: ['a'],
          getRowKey: () => 'a',
          selectedRowKeys: new Set(['a']),
          selectionMode: 'single',
        }),
      ),
    );
    await page.setContent(`<style>${css}</style>${markup}`);
    for (const name of ['Secondary', 'Critical']) {
      const button = page.getByRole('button', { name });
      await button.focus();
      await expect(button).toHaveCSS('outline-offset', '2px');
    }
    for (const control of [
      page.getByRole('checkbox', { name: 'Check' }),
      page.getByRole('switch'),
      page.getByRole('radio', { name: 'Radio', exact: true }),
    ]) {
      await control.focus();
      const indicator = control.locator('+ span');
      await expect(indicator).toHaveCSS('outline-style', 'solid');
      await expect(indicator).toHaveCSS('outline-offset', '2px');
    }
    const legacy = page.getByRole('textbox', { name: 'Legacy' });
    const commit = page.getByRole('textbox', { name: 'Commit' });
    await expect(legacy).not.toHaveCSS('text-align', 'end');
    await expect(commit).toHaveCSS('text-align', 'end');
    await commit.focus();
    await expect(commit).toHaveCSS('outline-width', '0px');
    await expect(commit.locator('..')).toHaveCSS('outline-offset', '2px');
    await expect(page.getByText('Muted', { exact: true })).toHaveCSS(
      'color',
      'rgb(102, 94, 106)',
    );
    await expect(page.getByText('Accent', { exact: true })).not.toHaveCSS(
      'color',
      'rgb(165, 61, 44)',
    );
    await expect(page.getByRole('radiogroup', { name: 'Alignment' })).toHaveCSS(
      'align-self',
      'auto',
    );
    await expect(page.getByRole('radiogroup', { name: 'Alignment' })).toHaveCSS(
      'justify-self',
      'start',
    );
    const selected = page.getByRole('radio', { name: 'Left' });
    await selected.focus();
    await expect(selected).toHaveCSS('outline-width', '2px');
    const ratio = await selected.evaluate((element) => {
      const style = getComputedStyle(element);
      const luminance = (color: string): number => {
        const rgb = color
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number)
          .map((value) => {
            const channel = value / 255;
            return channel <= 0.04045
              ? channel / 12.92
              : ((channel + 0.055) / 1.055) ** 2.4;
          });
        return rgb[0]! * 0.2126 + rgb[1]! * 0.7152 + rgb[2]! * 0.0722;
      };
      const colors = [
        luminance(style.outlineColor),
        luminance(style.backgroundColor),
      ].sort((a, b) => b - a);
      return (colors[0]! + 0.05) / (colors[1]! + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(3);
    for (const text of ['Table row', 'Grid row']) {
      const marker = await page
        .getByText(text, { exact: true })
        .evaluate((element) => {
          const style = getComputedStyle(element, '::before');
          return {
            right: style.right,
            leftBorder: style.borderLeftWidth,
            rightBorder: style.borderRightWidth,
          };
        });
      expect(marker).toEqual({
        right: '0px',
        leftBorder: '0px',
        rightBorder: '2px',
      });
    }
    await page.emulateMedia({ forcedColors: 'active' });
    for (const locator of [
      selected,
      page.getByRole('option'),
      page.getByRole('tab'),
    ]) {
      await expect(locator).toHaveCSS(
        'outline-style',
        locator === selected ? 'double' : 'solid',
      );
      await expect(locator).not.toHaveCSS('outline-width', '0px');
    }
    for (const text of ['Table row', 'Grid row']) {
      expect(
        await page
          .getByText(text, { exact: true })
          .evaluate(
            (element) => getComputedStyle(element, '::before').borderRightStyle,
          ),
      ).toBe('solid');
    }
  });
}
