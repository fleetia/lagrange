import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Segment, SegmentedControl } from './SegmentedControl';

afterEach(cleanup);

function renderStatusControl(
  props: {
    defaultValue?: string;
    disabled?: boolean;
    onValueChange?: (value: string) => void;
    value?: string;
  } = {},
): void {
  render(
    <SegmentedControl aria-label="작업 상태" {...props}>
      <Segment count={128} value="all">
        전체
      </Segment>
      <Segment count={24} value="active">
        진행
      </Segment>
      <Segment disabled value="held">
        보류
      </Segment>
      <Segment value="done">완료</Segment>
    </SegmentedControl>,
  );
}

describe('SegmentedControl', () => {
  it('exposes a labelled radio group with the default selection checked', () => {
    renderStatusControl({ defaultValue: 'active' });

    const active = screen.getByRole('radio', { name: '진행 24' });

    expect(screen.getByRole('radiogroup', { name: '작업 상태' })).toBeDefined();
    expect(active.getAttribute('aria-checked')).toBe('true');
    expect(active.getAttribute('tabindex')).toBe('0');
    expect(
      screen.getByRole('radio', { name: '전체 128' }).getAttribute('tabindex'),
    ).toBe('-1');
  });

  it('uses the first enabled segment as the tab stop without a selection', () => {
    renderStatusControl();

    expect(
      screen.getByRole('radio', { name: '전체 128' }).getAttribute('tabindex'),
    ).toBe('0');
    for (const segment of screen.getAllByRole('radio')) {
      expect(segment.getAttribute('aria-checked')).toBe('false');
    }
  });

  it('reports controlled selection without replacing the controlled value', () => {
    const handleValueChange = vi.fn();

    renderStatusControl({ onValueChange: handleValueChange, value: 'all' });

    fireEvent.click(screen.getByRole('radio', { name: '완료' }));

    expect(handleValueChange).toHaveBeenCalledWith('done');
    expect(
      screen
        .getByRole('radio', { name: '전체 128' })
        .getAttribute('aria-checked'),
    ).toBe('true');
  });

  it('moves focus and selection with arrow keys while skipping disabled segments', () => {
    const handleValueChange = vi.fn();

    renderStatusControl({
      defaultValue: 'active',
      onValueChange: handleValueChange,
    });

    const active = screen.getByRole('radio', { name: '진행 24' });
    const done = screen.getByRole('radio', { name: '완료' });
    const all = screen.getByRole('radio', { name: '전체 128' });

    active.focus();
    fireEvent.keyDown(active, { key: 'ArrowRight' });

    expect(document.activeElement).toBe(done);
    expect(done.getAttribute('aria-checked')).toBe('true');
    expect(handleValueChange).toHaveBeenLastCalledWith('done');

    fireEvent.keyDown(done, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(all);

    fireEvent.keyDown(all, { key: 'End' });
    expect(document.activeElement).toBe(done);

    fireEvent.keyDown(done, { key: 'Home' });
    expect(document.activeElement).toBe(all);
    expect(all.getAttribute('aria-checked')).toBe('true');
  });

  it('disables every segment when the group is disabled', () => {
    const handleValueChange = vi.fn();

    renderStatusControl({ disabled: true, onValueChange: handleValueChange });

    for (const segment of screen.getAllByRole('radio')) {
      expect(segment.hasAttribute('disabled')).toBe(true);
    }

    fireEvent.click(screen.getByRole('radio', { name: '완료' }));
    expect(handleValueChange).not.toHaveBeenCalled();
  });

  it('requires a SegmentedControl ancestor', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    expect(() => render(<Segment value="all">전체</Segment>)).toThrow(
      'Segment must be rendered inside SegmentedControl.',
    );

    consoleError.mockRestore();
  });
});

it('can notify every explicit choice while controlled state is awaiting confirmation', () => {
  const change = vi.fn();
  render(
    <SegmentedControl value="a" onValueChange={change} notifyOnReselect>
      <Segment value="a">A</Segment>
      <Segment value="b">B</Segment>
    </SegmentedControl>,
  );
  const [a, b] = screen.getAllByRole('radio');
  fireEvent.keyDown(a!, { key: 'ArrowRight' });
  fireEvent.keyDown(b!, { key: 'ArrowLeft' });
  fireEvent.click(a!);
  expect(change.mock.calls).toEqual([['b'], ['a'], ['a']]);
  expect(a?.getAttribute('aria-checked')).toBe('true');
});
