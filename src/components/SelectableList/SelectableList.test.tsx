import type { ReactElement } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SelectableList, SelectableListRow } from './SelectableList';

afterEach(cleanup);

describe('SelectableList', () => {
  it('navigates book rows, skips disabled rows and explicitly selects the focused row', () => {
    const change = vi.fn();
    render(
      <SelectableList
        aria-label="Book structure"
        defaultValue="a"
        onValueChange={change}
      >
        <SelectableListRow value="a" auxiliary="1">
          Chapter A
        </SelectableListRow>
        <SelectableListRow value="b" disabled>
          Unavailable
        </SelectableListRow>
        <SelectableListRow value="c" indent={1} auxiliary="32">
          Chapter C
        </SelectableListRow>
      </SelectableList>,
    );
    const [first, disabled, last] = screen.getAllByRole('option');
    expect(first?.tabIndex).toBe(0);
    expect(disabled?.getAttribute('aria-disabled')).toBe('true');
    act(() => first?.focus());
    fireEvent.keyDown(first!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(last);
    expect(last?.tabIndex).toBe(0);
    expect(first?.tabIndex).toBe(-1);
    expect(change).not.toHaveBeenCalled();
    fireEvent.keyDown(last!, { key: 'Enter' });
    expect(change).toHaveBeenLastCalledWith('c');
    expect(last?.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(last!, { key: 'Home' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first!, { key: 'End' });
    expect(document.activeElement).toBe(last);
    fireEvent.click(disabled!);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('keeps controlled selection authoritative and supports focus selection', () => {
    const change = vi.fn();
    const { rerender } = render(
      <SelectableList value="a" onValueChange={change} selectionFollowsFocus>
        <SelectableListRow value="a">A</SelectableListRow>
        <SelectableListRow value="b">B</SelectableListRow>
      </SelectableList>,
    );
    const [a, b] = screen.getAllByRole('option');
    fireEvent.keyDown(a!, { key: 'End' });
    expect(change).toHaveBeenLastCalledWith('b');
    expect(a?.getAttribute('aria-selected')).toBe('true');
    expect(b?.getAttribute('aria-selected')).toBe('false');
    rerender(
      <SelectableList value="a" disabled>
        <SelectableListRow value="a">A</SelectableListRow>
      </SelectableList>,
    );
    expect(screen.getByRole('option').tabIndex).toBe(-1);
  });
});

it('suppresses reselect by default, including repeated navigation at the end', () => {
  const change = vi.fn();
  const renderList = (notifyOnReselect: boolean): ReactElement => (
    <SelectableList
      aria-label="Items"
      defaultValue="a"
      selectionFollowsFocus
      notifyOnReselect={notifyOnReselect}
      onValueChange={change}
    >
      <SelectableListRow value="a">A</SelectableListRow>
      <SelectableListRow value="b">B</SelectableListRow>
    </SelectableList>
  );
  const { rerender } = render(renderList(false));
  const [a, b] = screen.getAllByRole('option');
  fireEvent.click(a!);
  fireEvent.keyDown(a!, { key: ' ' });
  expect(change).not.toHaveBeenCalled();
  fireEvent.keyDown(a!, { key: 'End' });
  fireEvent.keyDown(b!, { key: 'ArrowDown' });
  fireEvent.click(b!);
  expect(change).toHaveBeenCalledExactlyOnceWith('b');
  rerender(renderList(true));
  fireEvent.keyDown(b!, { key: ' ' });
  expect(change).toHaveBeenCalledTimes(2);
});

it('re-enters on the selected row and replaces a removed tab stop', () => {
  const rows = (showB: boolean): ReactElement => (
    <>
      <SelectableList aria-label="Items" value="a">
        <SelectableListRow value="a" indent={2}>
          A
        </SelectableListRow>
        {showB && <SelectableListRow value="b">B</SelectableListRow>}
        <SelectableListRow value="c" indent={-1}>
          C
        </SelectableListRow>
      </SelectableList>
      <button>Outside</button>
    </>
  );
  const { rerender } = render(rows(true));
  const [a, b, c] = screen.getAllByRole('option');
  expect(a?.style.getPropertyValue('--lagrange-list-indent')).toBe('2');
  expect(c?.style.getPropertyValue('--lagrange-list-indent')).toBe('0');
  fireEvent.keyDown(a!, { key: 'ArrowDown' });
  act(() => screen.getByRole('button').focus());
  expect(a?.tabIndex).toBe(0);
  expect(b?.tabIndex).toBe(-1);
  fireEvent.keyDown(a!, { key: 'ArrowDown' });
  rerender(rows(false));
  expect(a?.tabIndex).toBe(0);
  expect(
    screen.getAllByRole('option').filter((row) => row.tabIndex === 0),
  ).toHaveLength(1);
});

it('handles empty and disabled lists without selecting or exposing disabled stops', () => {
  const change = vi.fn();
  const { rerender } = render(
    <SelectableList aria-label="Empty" onValueChange={change} />,
  );
  const list = screen.getByRole('listbox', { name: 'Empty' });
  fireEvent.keyDown(list, { key: 'ArrowDown' });
  expect(screen.queryAllByRole('option')).toHaveLength(0);
  rerender(
    <SelectableList aria-label="Disabled" onValueChange={change}>
      <SelectableListRow value="a" disabled>
        A
      </SelectableListRow>
    </SelectableList>,
  );
  const row = screen.getByRole('option');
  expect(row.tabIndex).toBe(-1);
  fireEvent.click(row);
  fireEvent.keyDown(row, { key: ' ' });
  expect(change).not.toHaveBeenCalled();
});
it('keeps the ref and observer attached across child and selection updates', () => {
  const ref = vi.fn();
  const observe = vi.spyOn(MutationObserver.prototype, 'observe');
  const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
  try {
    const { rerender, unmount } = render(
      <SelectableList ref={ref} value="a">
        <SelectableListRow value="a">A</SelectableListRow>
      </SelectableList>,
    );
    rerender(
      <SelectableList ref={ref} value="b">
        <SelectableListRow value="a">A</SelectableListRow>
        <SelectableListRow value="b">B</SelectableListRow>
      </SelectableList>,
    );
    expect(ref).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalledTimes(1);
    expect(disconnect).not.toHaveBeenCalled();
    expect(screen.getByRole('option', { name: 'B' }).tabIndex).toBe(0);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  } finally {
    observe.mockRestore();
    disconnect.mockRestore();
  }
});
