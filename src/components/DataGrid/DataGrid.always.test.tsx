import type { ReactElement } from 'react';
import { useState } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { userEvent } from 'storybook/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Combobox } from '../Combobox/Combobox';
import { NumberField } from '../NumberField/NumberField';
import { Select } from '../Select/Select';
import { TextField } from '../TextField/TextField';
import { DataGrid } from './DataGrid';
import type { DataGridColumn, DataGridEditorRenderProps } from './types';
import * as styles from './DataGrid.css';
import * as tableStyles from '../table.css';

type Setting = {
  id: string;
  label: string;
  body: string;
  note: string;
  kind: 'number' | 'select' | 'text' | 'combobox';
  disabled?: boolean;
};

const SETTINGS: readonly Setting[] = [
  { id: 'size', label: '글자 크기', body: '12', note: '10', kind: 'number' },
  {
    id: 'direction',
    label: '방향',
    body: '가로',
    note: '세로',
    kind: 'select',
  },
];

function SettingsEditor({
  ariaLabel,
  describedBy,
  invalid,
  value,
  onValueChange,
  commit,
  row,
}: DataGridEditorRenderProps<Setting>): ReactElement {
  const props = {
    'aria-label': ariaLabel,
    'aria-describedby': describedBy,
    isInvalid: invalid,
    value,
  };
  switch (row.kind) {
    case 'number':
      return (
        <NumberField {...props} onRawValueChange={onValueChange} suffix="pt" />
      );
    case 'select':
      return (
        <Select
          {...props}
          onChange={(event) => commit(event.currentTarget.value)}
        >
          <option>가로</option>
          <option>세로</option>
        </Select>
      );
    case 'combobox':
      return (
        <Combobox
          {...props}
          options={[
            { value: '가로', label: '가로' },
            { value: '세로', label: '세로' },
          ]}
          onValueChange={(next) => {
            onValueChange(next);
            commit();
          }}
        />
      );
    case 'text':
      return (
        <TextField
          {...props}
          onChange={(event) => onValueChange(event.currentTarget.value)}
        />
      );
  }
}

const COLUMNS: readonly DataGridColumn<Setting>[] = [
  {
    id: 'label',
    header: '속성',
    rowHeader: true,
    renderCell: (row) => <strong>{row.label}</strong>,
  },
  ...(['body', 'note'] as const).map((id): DataGridColumn<Setting> => ({
    id,
    header: <span>{id === 'body' ? '본문' : '각주'}</span>,
    getEditValue: (row) => row[id],
    renderCell: (row) => row[id],
    renderEditor: (props) => <SettingsEditor {...props} />,
    isEditable: (row) => !row.disabled,
  })),
];

const GRID_PROPS = {
  editMode: 'always' as const,
  columns: COLUMNS,
  rows: SETTINGS,
  getRowKey: (row: Setting): string => row.id,
};

afterEach(cleanup);

describe('DataGrid always editing settings', () => {
  it('keeps matrix row headers, aligned controls and selected cell states', () => {
    render(
      <DataGrid
        {...GRID_PROPS}
        variant="matrix"
        dir="rtl"
        selectedRowKeys={new Set(['size'])}
        columns={COLUMNS.map((column): DataGridColumn<Setting> => ({
          ...column,
          align: column.rowHeader ? 'start' : 'end',
          getCellState: (row) => ({
            invalid: column.id === 'body' && row.id === 'size',
            changed: column.id === 'note' && row.id === 'size',
          }),
        }))}
      />,
    );
    const table = screen.getByRole('table');
    expect(table.classList.contains(tableStyles.variant.matrix)).toBe(true);
    expect(table.getAttribute('dir')).toBe('rtl');
    const rowHeader = screen.getByRole('rowheader', { name: '글자 크기' });
    expect(rowHeader.tagName).toBe('TH');
    expect(rowHeader.getAttribute('scope')).toBe('row');
    expect(
      rowHeader.parentElement?.classList.contains(styles.selectedRow),
    ).toBe(true);
    const number = screen.getByRole('textbox', { name: '글자 크기 본문' });
    expect(number.getAttribute('aria-invalid')).toBe('true');
    expect(number.closest('td')?.classList.contains(styles.align.end)).toBe(
      true,
    );
    expect(
      screen
        .getByRole('columnheader', { name: '본문' })
        .classList.contains(styles.align.end),
    ).toBe(true);
    expect(
      screen
        .getByRole('textbox', { name: '글자 크기 각주' })
        .closest('td')
        ?.getAttribute('data-changed'),
    ).toBe('true');
    expect(screen.getByRole('combobox', { name: '방향 본문' })).toBeDefined();
  });

  it('keeps simultaneous rejection messages associated with their own controls', () => {
    render(
      <DataGrid
        {...GRID_PROPS}
        onCellCommit={({ columnId }) => ({
          accepted: false,
          message: `${columnId} 범위 오류`,
        })}
      />,
    );
    const first = screen.getByRole('textbox', { name: '글자 크기 본문' });
    const second = screen.getByRole('textbox', { name: '글자 크기 각주' });
    for (const input of [first, second]) {
      fireEvent.change(input, { target: { value: '99' } });
      fireEvent.keyDown(input, { key: 'Enter' });
    }
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect(
      document.getElementById(first.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('body 범위 오류');
    expect(
      document.getElementById(second.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('note 범위 오류');
    fireEvent.keyDown(first, { key: 'Escape' });
    expect(screen.getByRole('alert').textContent).toBe('note 범위 오류');
    expect(second.getAttribute('aria-invalid')).toBe('true');
  });

  it('renders named controls immediately in a table with native Tab order and no cell stops', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button>이전</button>
        <DataGrid
          {...GRID_PROPS}
          aria-label="설정"
          selectionMode="multiple"
          totals={['합계', '', '']}
        />
        <button>다음</button>
      </>,
    );
    const table = screen.getByRole('table', { name: '설정' });
    expect(screen.queryByRole('grid')).toBeNull();
    expect(screen.queryByRole('gridcell')).toBeNull();
    expect(table.hasAttribute('aria-readonly')).toBe(false);
    expect(table.hasAttribute('aria-multiselectable')).toBe(false);
    expect(table.querySelector('[tabindex]')).toBeNull();
    expect(table.querySelector('[aria-selected]')).toBeNull();
    expect(
      screen
        .getByRole('rowheader', { name: '글자 크기' })
        .getAttribute('scope'),
    ).toBe('row');
    const first = screen.getByRole<HTMLInputElement>('textbox', {
      name: '글자 크기 본문',
    });
    expect(first.value).toBe('12');
    await act(async () => {
      await user.click(first);
    });
    expect(document.activeElement).toBe(first);
    expect(fireEvent.keyDown(first, { key: 'ArrowLeft' })).toBe(true);
    expect(document.activeElement).toBe(first);
    act(() => screen.getByRole('button', { name: '이전' }).focus());
    for (const control of [
      first,
      screen.getByRole('textbox', { name: '글자 크기 각주' }),
      screen.getByRole('combobox', { name: '방향 본문' }),
      screen.getByRole('combobox', { name: '방향 각주' }),
      screen.getByRole('button', { name: '다음' }),
    ]) {
      await act(async () => {
        await user.tab();
      });
      expect(document.activeElement).toBe(control);
    }
    await act(async () => {
      await user.tab({ shift: true });
    });
    expect(document.activeElement).toBe(
      screen.getByRole('combobox', { name: '방향 각주' }),
    );
  });

  it('keeps drafts attached to row keys and column ids when the table is reordered', () => {
    const commit = vi.fn();
    const rows = [
      { ...SETTINGS[0]!, id: 'size-1' },
      { ...SETTINGS[0]!, id: 'size-2', label: '줄 간격' },
    ];
    const { rerender } = render(
      <DataGrid
        {...GRID_PROPS}
        rows={rows}
        commitOnBlur={false}
        onCellCommit={commit}
      />,
    );
    const first = screen.getByRole<HTMLInputElement>('textbox', {
      name: '글자 크기 본문',
    });
    const second = screen.getByRole<HTMLInputElement>('textbox', {
      name: '글자 크기 각주',
    });
    const third = screen.getByRole<HTMLInputElement>('textbox', {
      name: '줄 간격 본문',
    });
    fireEvent.change(first, { target: { value: '14' } });
    fireEvent.change(second, { target: { value: '9' } });
    fireEvent.change(third, { target: { value: '20' } });
    rerender(
      <DataGrid
        {...GRID_PROPS}
        rows={[rows[1]!, rows[0]!]}
        columns={[COLUMNS[0]!, COLUMNS[2]!, COLUMNS[1]!]}
        commitOnBlur={false}
        onCellCommit={commit}
      />,
    );
    expect(first.value).toBe('14');
    expect(second.value).toBe('9');
    expect(third.value).toBe('20');
    fireEvent.keyDown(first, { key: 'Enter' });
    expect(commit).toHaveBeenLastCalledWith({
      columnId: 'body',
      row: rows[0],
      rowIndex: 1,
      value: '14',
    });
    expect(second.value).toBe('9');
    fireEvent.keyDown(second, { key: 'Escape' });
    expect(second.value).toBe('10');
    expect(third.value).toBe('20');
    fireEvent.keyDown(third, { key: 'Enter' });
    expect(commit).toHaveBeenLastCalledWith({
      columnId: 'body',
      row: rows[1],
      rowIndex: 0,
      value: '20',
    });
    expect(commit).toHaveBeenCalledTimes(2);
  });

  it.each([
    false,
    { accepted: false, message: '크기 범위를 확인하세요.' },
  ] as const)(
    'isolates rejected drafts and feedback, clears on edit or cancel, and allows another cell to commit',
    (result) => {
      const commit = vi.fn().mockReturnValueOnce(result);
      render(<DataGrid {...GRID_PROPS} onCellCommit={commit} />);
      const first = screen.getByRole<HTMLInputElement>('textbox', {
        name: '글자 크기 본문',
      });
      const second = screen.getByRole<HTMLInputElement>('textbox', {
        name: '글자 크기 각주',
      });
      fireEvent.change(first, { target: { value: '99' } });
      fireEvent.keyDown(first, { key: 'Enter' });
      const error = screen.getByRole('alert');
      expect(error.textContent).toBe(
        result === false ? '값을 확인하세요.' : result.message,
      );
      expect(first.value).toBe('99');
      expect(first.getAttribute('aria-describedby')).toBe(error.id);
      expect(first.getAttribute('aria-invalid')).toBe('true');
      expect(first.closest('td')?.getAttribute('aria-invalid')).toBe('true');
      expect(second.hasAttribute('aria-invalid')).toBe(false);
      fireEvent.change(second, { target: { value: '9' } });
      fireEvent.keyDown(second, { key: 'Enter' });
      expect(commit).toHaveBeenLastCalledWith(
        expect.objectContaining({ columnId: 'note', value: '9' }),
      );
      expect(screen.getByRole('alert')).toBe(error);
      fireEvent.change(first, { target: { value: '14' } });
      expect(screen.queryByRole('alert')).toBeNull();
      commit.mockReturnValueOnce(result);
      fireEvent.keyDown(first, { key: 'Enter' });
      fireEvent.keyDown(first, { key: 'Escape' });
      expect(first.value).toBe('12');
      expect(screen.queryByRole('alert')).toBeNull();
      fireEvent.blur(first);
      expect(commit).toHaveBeenCalledTimes(3);
    },
  );

  it('commits on blur and Enter without remounting controls, moving focus, or committing twice', () => {
    const commit = vi.fn();
    function ControlledSettings(): ReactElement {
      const [rows, setRows] = useState(SETTINGS);
      return (
        <>
          <DataGrid
            {...GRID_PROPS}
            rows={rows}
            onCellCommit={(change) => {
              commit(change);
              setRows((current) =>
                current.map((row) =>
                  row.id === change.row.id
                    ? { ...row, [change.columnId]: change.value }
                    : row,
                ),
              );
            }}
          />
          <button>외부</button>
        </>
      );
    }
    render(<ControlledSettings />);
    const first = screen.getByRole<HTMLInputElement>('textbox', {
      name: '글자 크기 본문',
    });
    const second = screen.getByRole<HTMLInputElement>('textbox', {
      name: '글자 크기 각주',
    });
    act(() => first.focus());
    fireEvent.change(first, { target: { value: '14' } });
    act(() => second.focus());
    expect(first.value).toBe('14');
    expect(commit).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(second);
    fireEvent.change(second, { target: { value: '9' } });
    fireEvent.keyDown(second, { key: 'Enter' });
    expect(document.activeElement).toBe(second);
    expect(screen.getByRole('textbox', { name: '글자 크기 각주' })).toBe(
      second,
    );
    act(() => screen.getByRole('button').focus());
    expect(commit).toHaveBeenCalledTimes(2);
    expect(second.value).toBe('9');
  });

  it('retains a blur rejection locally without reclaiming focus', () => {
    render(<DataGrid {...GRID_PROPS} onCellCommit={() => false} />);
    const first = screen.getByRole<HTMLInputElement>('textbox', {
      name: '글자 크기 본문',
    });
    const second = screen.getByRole('textbox', { name: '글자 크기 각주' });
    act(() => first.focus());
    fireEvent.change(first, { target: { value: '99' } });
    act(() => second.focus());
    expect(document.activeElement).toBe(second);
    expect(first.value).toBe('99');
    expect(first.getAttribute('aria-invalid')).toBe('true');
  });

  it('honors commitOnBlur false and cancels to the latest external value', () => {
    const commit = vi.fn();
    const { rerender } = render(
      <DataGrid {...GRID_PROPS} commitOnBlur={false} onCellCommit={commit} />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: '글자 크기 본문',
    });
    fireEvent.change(input, { target: { value: '14' } });
    fireEvent.blur(input);
    expect(input.value).toBe('14');
    expect(commit).not.toHaveBeenCalled();
    rerender(
      <DataGrid
        {...GRID_PROPS}
        rows={[{ ...SETTINGS[0]!, body: '16' }, SETTINGS[1]!]}
        commitOnBlur={false}
        onCellCommit={commit}
      />,
    );
    expect(input.value).toBe('16');
    fireEvent.change(input, { target: { value: '18' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('16');
    expect(commit).not.toHaveBeenCalled();
  });

  it.each(['Enter', 'Escape'])(
    'ignores composing %s for custom and fallback editors',
    (key) => {
      const commit = vi.fn();
      render(
        <DataGrid
          {...GRID_PROPS}
          columns={[
            COLUMNS[0]!,
            COLUMNS[1]!,
            { ...COLUMNS[2]!, renderEditor: undefined },
          ]}
          onCellCommit={commit}
        />,
      );
      for (const input of screen.getAllByRole<HTMLInputElement>('textbox')) {
        fireEvent.change(input, { target: { value: '19' } });
        fireEvent.keyDown(input, { key, isComposing: true });
        fireEvent.keyDown(input, { key, keyCode: 229 });
        expect(input.value).toBe('19');
      }
      expect(commit).not.toHaveBeenCalled();
    },
  );

  it('uses native Select immediately and commits an explicit value without a stale draft', async () => {
    const user = userEvent.setup();
    const commit = vi.fn();
    render(<DataGrid {...GRID_PROPS} onCellCommit={commit} />);
    const select = screen.getByRole<HTMLSelectElement>('combobox', {
      name: '방향 본문',
    });
    expect(select.tagName).toBe('SELECT');
    await act(async () => {
      await user.selectOptions(select, '세로');
    });
    expect(commit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        columnId: 'body',
        row: SETTINGS[1],
        value: '세로',
      }),
    );
    expect(document.activeElement).toBe(select);
    expect(fireEvent.keyDown(select, { key: 'ArrowDown' })).toBe(true);
  });

  it('lets Combobox consume selection and Escape before grid commit or cancel', async () => {
    const user = userEvent.setup();
    const commit = vi.fn();
    render(
      <DataGrid
        {...GRID_PROPS}
        rows={[{ ...SETTINGS[1]!, kind: 'combobox' }]}
        onCellCommit={commit}
      />,
    );
    const input = screen.getByRole('combobox', { name: '방향 본문' });
    await act(async () => {
      await user.click(input);
    });
    expect(input.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(commit).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(commit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ value: '세로' }),
    );
    expect(document.activeElement).toBe(input);
  });

  it('preserves cell state descriptions and markers, explicit labels, and noneditable cells', () => {
    render(
      <>
        <p id="size-help">8–72 pt</p>
        <DataGrid
          {...GRID_PROPS}
          rows={[
            { ...SETTINGS[0]!, kind: 'text' },
            { ...SETTINGS[1]!, disabled: true },
          ]}
          columns={[
            COLUMNS[0]!,
            {
              ...COLUMNS[1]!,
              getEditorLabel: () => '본문 글자 크기',
              getCellState: () => ({
                invalid: true,
                describedBy: 'size-help',
                changed: true,
              }),
            },
            { ...COLUMNS[2]!, getCellState: () => ({ changed: true }) },
          ]}
        />
      </>,
    );
    const input = screen.getByRole('textbox', { name: '본문 글자 크기' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('size-help');
    expect(input.closest('td')?.getAttribute('data-changed')).toBe('true');
    expect(
      input.closest('td')?.querySelector('[title="오류"]')?.textContent,
    ).toBe('!');
    expect(
      screen
        .getByRole('textbox', { name: '글자 크기 각주' })
        .closest('td')
        ?.querySelector('[title="변경됨"]')?.textContent,
    ).toBe('•');
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByRole('cell', { name: '가로' })).toBeTruthy();
  });
});
