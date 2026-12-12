import type { ReactElement } from 'react';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Toolbar } from './Toolbar';
import { Radio, RadioGroup } from '../RadioGroup';

afterEach(cleanup);

it('navigates native radio fieldsets without :has selector support', () => {
  const querySelectorAll = Element.prototype.querySelectorAll;
  const matches = Element.prototype.matches;
  const closest = Element.prototype.closest;
  function checkSelector(selector: string): void {
    if (selector.includes(':has(')) {
      throw new DOMException('Unsupported selector', 'SyntaxError');
    }
  }
  const spies = [
    vi
      .spyOn(Element.prototype, 'querySelectorAll')
      .mockImplementation(function (this: Element, selector: string) {
        checkSelector(selector);
        return querySelectorAll.call(this, selector);
      }),
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      checkSelector(selector);
      return matches.call(this, selector);
    }),
    vi.spyOn(Element.prototype, 'closest').mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      checkSelector(selector);
      return closest.call(this, selector);
    }),
  ];
  try {
    render(
      <Toolbar label="Formatting" role="toolbar">
        <button>Before</button>
        <fieldset>
          <legend>Alignment</legend>
          <input aria-label="Left" type="radio" defaultChecked />
          <input aria-label="Right" type="radio" tabIndex={-1} />
        </fieldset>
        <fieldset>
          <legend>Actions</legend>
          <button>After</button>
          <button>Last</button>
        </fieldset>
      </Toolbar>,
    );
    const before = screen.getByRole('button', { name: 'Before' });
    fireEvent.keyDown(before, { key: 'ArrowRight' });
    const radio = screen.getByRole('radio', { name: 'Left' });
    expect(document.activeElement).toBe(radio);
    expect(fireEvent.keyDown(radio, { key: 'ArrowRight' })).toBe(true);
    const after = screen.getByRole('button', { name: 'After' });
    expect(after.tabIndex).toBe(0);
    fireEvent.keyDown(after, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Last' }),
    );
  } finally {
    spies.forEach((spy) => spy.mockRestore());
  }
});

it('releases detached tab stops and keeps its forwarded ref stable', async () => {
  const ref = vi.fn();
  const { rerender, unmount } = render(
    <Toolbar ref={ref} label="Actions" role="toolbar">
      <button>First</button>
      <button>Second</button>
    </Toolbar>,
  );
  const second = screen.getByRole('button', { name: 'Second' });
  expect(second.tabIndex).toBe(-1);
  rerender(
    <Toolbar ref={ref} label="Actions" role="toolbar">
      <button>First</button>
    </Toolbar>,
  );
  await waitFor(() => expect(second.hasAttribute('tabindex')).toBe(false));
  expect(ref).toHaveBeenCalledTimes(1);
  second.tabIndex = 5;
  unmount();
  expect(second.tabIndex).toBe(5);
});

describe('Toolbar', () => {
  it('groups native controls under a required accessible name', () => {
    render(
      <Toolbar label="거래 도구">
        <button type="button">추가</button>
        <button type="button">삭제</button>
      </Toolbar>,
    );

    const toolbar = screen.getByRole('group', { name: '거래 도구' });

    expect(toolbar.dataset.align).toBe('start');
    expect(toolbar.dataset.boundary).toBe('boundary');
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('preserves child activation and native disabled behavior', () => {
    const handleAdd = vi.fn();
    const handleDelete = vi.fn();

    render(
      <Toolbar
        align="between"
        boundary="structural"
        label="편집 도구"
        wrap={false}
      >
        <button onClick={handleAdd} type="button">
          추가
        </button>
        <button disabled onClick={handleDelete} type="button">
          삭제
        </button>
      </Toolbar>,
    );

    fireEvent.click(screen.getByRole('button', { name: '추가' }));
    fireEvent.click(screen.getByRole('button', { name: '삭제' }));

    const toolbar = screen.getByRole('group', { name: '편집 도구' });

    expect(toolbar.dataset.align).toBe('between');
    expect(toolbar.dataset.boundary).toBe('structural');
    expect(handleAdd).toHaveBeenCalledTimes(1);
    expect(handleDelete).not.toHaveBeenCalled();
  });
});

it('supports a compact toolbar with a single tab stop and arrow navigation', () => {
  render(
    <Toolbar label="Formatting" role="toolbar" density="compact">
      <button>Bold</button>
      <button disabled>Unavailable</button>
      <button>Italic</button>
    </Toolbar>,
  );
  const toolbar = screen.getByRole('toolbar');
  const bold = screen.getByRole('button', { name: 'Bold' });
  const italic = screen.getByRole('button', { name: 'Italic' });
  expect(toolbar.dataset.density).toBe('compact');
  expect(bold.tabIndex).toBe(0);
  expect(italic.tabIndex).toBe(-1);
  fireEvent.keyDown(bold, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(italic);
  expect(italic.tabIndex).toBe(0);
  fireEvent.keyDown(italic, { key: 'Home' });
  expect(document.activeElement).toBe(bold);
  fireEvent.keyDown(bold, { key: 'End' });
  expect(document.activeElement).toBe(italic);
});

it('keeps input and composite stops reachable without taking ownership of their children', () => {
  render(
    <Toolbar label="Mixed" role="toolbar">
      <button>Before</button>
      <input aria-label="Search" />
      <div role="radiogroup" aria-label="Alignment">
        <button role="radio" aria-checked="true" tabIndex={0}>
          Left
        </button>
        <button role="radio" aria-checked="false" tabIndex={-1}>
          Right
        </button>
      </div>
      <button>After</button>
      <button>Last</button>
    </Toolbar>,
  );
  const input = screen.getByRole('textbox');
  const [left, right] = screen.getAllByRole('radio');
  const after = screen.getByRole('button', { name: 'After' });
  expect(input.tabIndex).toBe(0);
  expect(left?.tabIndex).toBe(0);
  expect(right?.tabIndex).toBe(-1);
  expect(after.tabIndex).toBe(0);
  fireEvent.keyDown(screen.getByRole('button', { name: 'Before' }), {
    key: 'ArrowRight',
  });
  expect(document.activeElement).toBe(input);
  expect(fireEvent.keyDown(input, { key: 'ArrowRight' })).toBe(true);
  expect(fireEvent.keyDown(left!, { key: 'ArrowRight' })).toBe(true);
  fireEvent.keyDown(after, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Last' }),
  );
  expect(left?.tabIndex).toBe(0);
  expect(right?.tabIndex).toBe(-1);
});

it('remembers the last stop after leaving and parent rerender, then restores native indices on role change', () => {
  const controls = (role: 'toolbar' | 'group'): ReactElement => (
    <>
      <Toolbar label="Format" role={role}>
        <button>Bold</button>
        <button>Italic</button>
      </Toolbar>
      <button>Outside</button>
    </>
  );
  const { rerender } = render(controls('toolbar'));
  const bold = screen.getByRole('button', { name: 'Bold' });
  const italic = screen.getByRole('button', { name: 'Italic' });
  fireEvent.keyDown(bold, { key: 'ArrowRight' });
  screen.getByRole('button', { name: 'Outside' }).focus();
  rerender(controls('toolbar'));
  expect(italic.tabIndex).toBe(0);
  expect(bold.tabIndex).toBe(-1);
  rerender(controls('group'));
  expect(bold.hasAttribute('tabindex')).toBe(false);
  expect(italic.hasAttribute('tabindex')).toBe(false);
});

it('navigates vertical and RTL toolbars and ignores IME keyCode 229', () => {
  const { rerender } = render(
    <Toolbar label="Format" role="toolbar" orientation="vertical">
      <button>One</button>
      <button>Two</button>
    </Toolbar>,
  );
  const [one, two] = screen.getAllByRole('button');
  fireEvent.keyDown(one!, { key: 'ArrowDown', keyCode: 229 });
  expect(document.activeElement).not.toBe(two);
  fireEvent.keyDown(one!, { key: 'ArrowDown' });
  expect(document.activeElement).toBe(two);
  fireEvent.keyDown(two!, { key: 'ArrowUp' });
  expect(document.activeElement).toBe(one);
  rerender(
    <Toolbar label="Format" role="toolbar" style={{ direction: 'rtl' }}>
      <button>One</button>
      <button>Two</button>
    </Toolbar>,
  );
  fireEvent.keyDown(one!, { key: 'ArrowLeft' });
  expect(document.activeElement).toBe(two);
});

it('treats native RadioGroup as one stop without rewriting its radio tab indices', () => {
  render(
    <Toolbar role="toolbar" label="Options">
      <button>Before</button>
      <RadioGroup label="Style" defaultValue="b">
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </RadioGroup>
      <button>After</button>
    </Toolbar>,
  );
  const radios = screen.getAllByRole('radio');
  expect(radios.every((radio) => !radio.hasAttribute('tabindex'))).toBe(true);
  fireEvent.keyDown(screen.getByRole('button', { name: 'Before' }), {
    key: 'ArrowRight',
  });
  expect(document.activeElement).toBe(radios[1]);
  expect(screen.getByRole('button', { name: 'After' }).tabIndex).toBe(0);
  expect(fireEvent.keyDown(radios[1]!, { key: 'ArrowRight' })).toBe(true);
});

it('skips composite widgets without a reachable item', () => {
  render(
    <Toolbar role="toolbar" label="Options">
      <button>Before</button>
      <div role="listbox" aria-label="Empty" />
      <div role="radiogroup" aria-label="Unavailable">
        <button role="radio" disabled tabIndex={0}>
          Disabled
        </button>
      </div>
      <button>After</button>
    </Toolbar>,
  );
  fireEvent.keyDown(screen.getByRole('button', { name: 'Before' }), {
    key: 'ArrowRight',
  });
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'After' }),
  );
});
