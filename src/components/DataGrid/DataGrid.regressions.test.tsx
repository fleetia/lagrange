import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Dialog } from '../Dialog/Dialog';
import { Combobox } from '../Combobox/Combobox';
import { DataGrid } from './DataGrid';
import type { DataGridColumn, DataGridProps } from './types';

type Row = { id: string; label: string; value: string };
const ROWS: readonly Row[] = [
  { id: 'size', label: '글자 크기', value: '12' },
  { id: 'spacing', label: '줄 간격', value: '18' },
];
const COLUMNS: readonly DataGridColumn<Row>[] = [
  {
    id: 'label',
    header: '속성',
    rowHeader: true,
    renderCell: (row) => <strong>{row.label}</strong>,
  },
  {
    id: 'value',
    header: <span>본문</span>,
    getEditValue: (row) => row.value,
    renderCell: (row) => row.value,
  },
];
const PROPS = {
  columns: COLUMNS,
  rows: ROWS,
  getRowKey: (row: Row): string => row.id,
};

afterEach(cleanup);

it('keeps the default onDemand headers and input free of extra wrappers', () => {
  render(
    <DataGrid {...PROPS} columns={[{ ...COLUMNS[1]!, header: '본문' }]} />,
  );
  expect(screen.getByRole('columnheader').children).toHaveLength(0);
  const cell = screen.getAllByRole('gridcell')[0]!;
  fireEvent.doubleClick(cell);
  expect(screen.getByRole('textbox', { name: '본문' }).parentElement).toBe(
    cell,
  );
});

describe.each(['onDemand', 'always'] as const)(
  'DataGrid %s commits',
  (editMode) => {
    function editFirst(): HTMLInputElement {
      if (editMode === 'onDemand') {
        fireEvent.doubleClick(screen.getAllByRole('gridcell')[0]!);
      }
      const input = screen.getByRole<HTMLInputElement>('textbox', {
        name: '글자 크기 본문',
      });
      fireEvent.change(input, { target: { value: '20' } });
      return input;
    }

    it.each([
      () => undefined,
      () => null,
      () => true,
      () => 0,
      () => 'saved',
      () => ({}),
      () => ({ accepted: 0 }),
      () => ({ accepted: true }),
      async () => false,
    ] satisfies NonNullable<DataGridProps<Row>['onCellCommit']>[])(
      'accepts legacy return values without treating them as rejection',
      (onCellCommit) => {
        render(
          <DataGrid
            {...PROPS}
            editMode={editMode}
            onCellCommit={onCellCommit}
          />,
        );
        fireEvent.keyDown(editFirst(), { key: 'Enter' });
        expect(screen.queryByRole('alert')).toBeNull();
        if (editMode === 'onDemand') {
          expect(screen.queryByRole('textbox')).toBeNull();
        } else {
          expect(
            screen.getByRole<HTMLInputElement>('textbox', {
              name: '글자 크기 본문',
            }).value,
          ).toBe('12');
        }
      },
    );

    it.each([
      false,
      { accepted: false },
      { accepted: false, message: '범위 오류' },
    ])(
      'keeps rejection feedback without retrying an unchanged draft',
      (result) => {
        const commit = vi.fn(() => result);
        render(
          <DataGrid {...PROPS} editMode={editMode} onCellCommit={commit} />,
        );
        const input = editFirst();
        fireEvent.keyDown(input, { key: 'Enter' });
        const error = screen.getByRole('alert');
        fireEvent.blur(input);
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(commit).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('alert')).toBe(error);
        expect(input.value).toBe('20');
        fireEvent.change(input, { target: { value: '21' } });
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(commit).toHaveBeenCalledTimes(2);
        fireEvent.keyDown(input, { key: 'Escape' });
        expect(screen.queryByRole('alert')).toBeNull();
      },
    );
  },
);

it.each(['row', 'column'] as const)(
  'clears removed %s editing and rejection locks before the same key returns',
  (removed) => {
    const commit = vi.fn(() => false);
    const { rerender } = render(<DataGrid {...PROPS} onCellCommit={commit} />);
    for (const reject of [false, true]) {
      fireEvent.doubleClick(screen.getAllByRole('gridcell')[0]!);
      const input = screen.getByRole('textbox', { name: '글자 크기 본문' });
      fireEvent.change(input, { target: { value: '20' } });
      if (reject) {
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(screen.getByRole('alert')).toBeDefined();
      }
      rerender(
        <DataGrid
          {...PROPS}
          rows={removed === 'row' ? ROWS.slice(1) : ROWS}
          columns={removed === 'column' ? COLUMNS.slice(0, 1) : COLUMNS}
          onCellCommit={commit}
        />,
      );
      expect(screen.queryByRole('alert')).toBeNull();
      rerender(<DataGrid {...PROPS} onCellCommit={commit} />);
      fireEvent.doubleClick(screen.getAllByRole('gridcell')[0]!);
      expect(
        screen.getByRole<HTMLInputElement>('textbox', {
          name: '글자 크기 본문',
        }).value,
      ).toBe('12');
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
      fireEvent.doubleClick(screen.getAllByRole('gridcell')[1]!);
      expect(
        screen.getByRole('textbox', { name: '줄 간격 본문' }),
      ).toBeDefined();
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    }
  },
);

it('emits row and column header labels in server markup without mounting', () => {
  const markup = renderToString(<DataGrid {...PROPS} editMode="always" />);
  expect(markup).toContain('aria-label="글자 크기 본문"');
  expect(markup).toContain('aria-label="줄 간격 본문"');
});

it('does not render unchanged always editors when another row changes', () => {
  const editor = vi.fn(
    ({ ariaLabel, value }: { ariaLabel: string; value: string }) => (
      <input aria-label={ariaLabel} value={value} readOnly />
    ),
  );
  const columns = [COLUMNS[0]!, { ...COLUMNS[1]!, renderEditor: editor }];
  const { rerender } = render(
    <DataGrid {...PROPS} columns={columns} editMode="always" />,
  );
  expect(editor).toHaveBeenCalledTimes(2);
  editor.mockClear();
  rerender(
    <DataGrid
      {...PROPS}
      columns={columns}
      rows={[{ ...ROWS[0]!, value: '14' }, ROWS[1]!]}
      editMode="always"
    />,
  );
  expect(editor).toHaveBeenCalledTimes(1);
  expect(editor.mock.calls[0]?.[0].ariaLabel).toBe('글자 크기 본문');
});

it('lets unedited always Enter and Escape reach the form and dialog, consuming only drafts', () => {
  const keyDown = vi.fn();
  render(
    <Dialog isOpen title="Settings" onOpenChange={() => {}} onKeyDown={keyDown}>
      <form>
        <DataGrid {...PROPS} editMode="always" />
      </form>
    </Dialog>,
  );
  const input = screen.getByRole('textbox', { name: '글자 크기 본문' });
  expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true);
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(true);
  expect(keyDown).toHaveBeenCalledTimes(2);
  fireEvent.change(input, { target: { value: '20' } });
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
  expect(keyDown).toHaveBeenCalledTimes(2);
});

it('passes a closed always Combobox Escape through to the dialog', () => {
  const onKeyDown = vi.fn();
  render(
    <Dialog
      isOpen
      title="Settings"
      onOpenChange={() => {}}
      onKeyDown={onKeyDown}
    >
      <DataGrid
        {...PROPS}
        editMode="always"
        columns={[
          {
            ...COLUMNS[1]!,
            renderEditor: ({ ariaLabel, value, onValueChange }) => (
              <Combobox
                aria-label={ariaLabel}
                value={value}
                onValueChange={onValueChange}
                options={[{ value: '12', label: '12' }]}
              />
            ),
          },
        ]}
      />
    </Dialog>,
  );
  const input = screen.getAllByRole('combobox')[0]!;
  fireEvent.focus(input);
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(onKeyDown).not.toHaveBeenCalled();
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(true);
  expect(onKeyDown).toHaveBeenCalledTimes(1);
});
