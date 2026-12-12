import { expect, test } from '@playwright/test';

test('locked Dialog lets children consume Escape and survives repeated Chromium close requests', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=components-dialog--escape-ownership&viewMode=story',
  );
  await page.getByRole('button', { name: 'Open editor' }).click();
  const dialog = page.getByRole('dialog', { name: 'Escape ownership' });
  const combo = dialog.getByRole('combobox', { name: 'Font' });
  await combo.click();
  await expect(combo).toHaveAttribute('aria-expanded', 'true');
  await combo.press('Escape');
  await expect(combo).toHaveAttribute('aria-expanded', 'false');
  await expect(dialog.getByRole('status')).toHaveText('0');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('gridcell', { name: '12' }).dblclick();
  const input = dialog.getByRole('textbox', { name: 'Size' });
  await input.fill('20');
  await input.press('Escape');
  await expect(input).toHaveCount(0);
  await expect(dialog.getByRole('status')).toHaveText('0');
  await expect(dialog.getByRole('gridcell', { name: '12' })).toBeFocused();
  for (let index = 1; index <= 4; index += 1) {
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('status')).toHaveText(String(index));
  }
});

test('keeps the sheet footer visible and returns typing focus after inert is released', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=components-dialog--editor-sheet&viewMode=story',
  );
  const editor = page.getByRole('textbox', { name: 'Manuscript' });
  await page.getByRole('button', { name: 'Open sheet' }).click();
  const dialog = page.getByRole('dialog', { name: 'Book settings' });
  const done = dialog.getByRole('button', { name: 'Done' });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Close dialog' }),
  ).toHaveCount(0);
  const footerBefore = await done.boundingBox();
  const firstSetting = dialog.getByText('Setting 1', { exact: true });
  const firstTop = await firstSetting.evaluate(
    (element) => element.getBoundingClientRect().top,
  );
  await firstSetting.hover();
  await page.mouse.wheel(0, 600);
  await expect
    .poll(() =>
      firstSetting.evaluate((element) => element.getBoundingClientRect().top),
    )
    .toBeLessThan(firstTop);
  await expect.poll(async () => done.boundingBox()).toEqual(footerBefore);
  await done.press('Escape');
  await done.press('Escape');
  await expect(dialog).toBeVisible();
  await done.click();
  await expect(dialog).not.toBeVisible();
  await expect(editor).toBeFocused();
  await page.keyboard.type('Still editing');
  await expect(editor).toHaveValue('Still editing');
});

test('Checkbox inherits fieldset disabled styling and block layout', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=components-checkbox--block-rows&viewMode=story',
  );
  const first = page.getByRole('checkbox', { name: 'Select preface' });
  const second = page.getByRole('checkbox', { name: 'Chapter one' });
  await expect(first).toBeDisabled();
  await expect(second).toBeDisabled();
  const labels = page.locator('label');
  await expect(labels.first()).toHaveCSS('opacity', '0.62');
  const boxes = await labels.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().top),
  );
  expect(boxes[1]).toBeGreaterThan(boxes[0] ?? 0);
});

test('mixed toolbar reaches every input, composite and trailing button group', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=components-toolbar--mixed-controls&viewMode=story',
  );
  await page.getByRole('button', { name: 'Before toolbar' }).focus();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Bold', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(
    page.getByRole('button', { name: 'Italic', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox', { name: 'Search' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('textbox', { name: 'Search' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Font' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox', { name: 'Size' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Left' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Right' })).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Left' })).toHaveAttribute(
    'tabindex',
    '-1',
  );
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Clear', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(
    page.getByRole('button', { name: 'Apply', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'After toolbar' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Before toolbar' }).click();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Italic', exact: true }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'After toolbar' }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(
    page.getByRole('button', { name: 'Apply', exact: true }),
  ).toBeFocused();
});

test('Combobox keeps the full label selected after mouse focus', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=components-combobox--focus-options&viewMode=story',
  );
  const input = page.getByRole('combobox', { name: 'Font collection' });
  await input.click();
  expect(
    await input.evaluate((element: HTMLInputElement) => [
      element.selectionStart,
      element.selectionEnd,
    ]),
  ).toEqual([0, 5]);
});

test('InlineEdit preserves the control box and text origin when editing starts', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=components-inlineedit--default&viewMode=story',
  );
  const trigger = page.getByRole('button');
  const before = await trigger.boundingBox();
  const inset = await trigger.evaluate((element) => {
    const style = getComputedStyle(element);
    return (
      Number.parseFloat(style.paddingLeft) +
      Number.parseFloat(style.borderLeftWidth)
    );
  });
  await trigger.click();
  const input = page.getByRole('textbox');
  expect(await input.boundingBox()).toEqual(before);
  expect(
    await input.evaluate((element) => {
      const style = getComputedStyle(element);
      return (
        Number.parseFloat(style.paddingLeft) +
        Number.parseFloat(style.borderLeftWidth)
      );
    }),
  ).toBe(inset);
});
