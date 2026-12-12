// @vitest-environment node
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import { NumberField, type NumberFieldHandle } from './NumberField';

it('renders legacy and opted-in NumberFields on the server without console errors', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const html = renderToString(
    <>
      <NumberField defaultValue="1200" onCommit={() => {}} />
      <NumberField
        stepping
        steppingKeys="arrows"
        role="spinbutton"
        value="12"
        onCommit={() => {}}
        commitRef={createRef<NumberFieldHandle>()}
      />
    </>,
  );
  expect(html).toContain('value="1,200"');
  expect(html).toContain('aria-valuenow="12"');
  expect(error).not.toHaveBeenCalled();
});
