import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DataGrid } from './DataGrid';
import type { DataGridColumn } from './types';
import * as styles from './DataGrid.css';
import * as tableStyles from '../table.css';
import { Combobox } from '../Combobox/Combobox';
import { NumberField } from '../NumberField/NumberField';
import { Select } from '../Select/Select';
import { TextField } from '../TextField/TextField';

type Row = {
  amount: string;
  id: string;
  memo: string;
};

const ROWS: readonly Row[] = [
  { amount: '6500', id: 'row-1', memo: '카페라떼' },
  { amount: '12000', id: 'row-2', memo: '점심 식사' },
];

const COLUMNS: readonly DataGridColumn<Row>[] = [
  {
    getEditValue: (row) => row.memo,
    getEditorLabel: (_row, rowIndex) => `내용 ${rowIndex + 1}`,
    header: '내용',
    id: 'memo',
    renderCell: (row) => row.memo,
    sortable: true,
  },
  {
    align: 'end',
    getEditValue: (row) => row.amount,
    getEditorLabel: (_row, rowIndex) => `금액 ${rowIndex + 1}`,
    header: '금액',
    id: 'amount',
    renderCell: (row) => row.amount,
  },
];

afterEach(cleanup);

describe('DataGrid', () => {
  it.each([undefined, 'default', 'matrix'] as const)(
    'applies the %s variant without changing row headers, sorting or alignment',
    (variant) => {
      const onSortChange = vi.fn();
      render(
        <DataGrid
          variant={variant}
          className="consumer-grid"
          columns={COLUMNS.map((column, index) => ({
            ...column,
            rowHeader: index === 0,
            align: index === 0 ? 'center' : column.align,
          }))}
          rows={ROWS}
          getRowKey={(row) => row.id}
          onSortChange={onSortChange}
        />,
      );
      const grid = screen.getByRole('grid');
      expect(
        grid.classList.contains(tableStyles.variant[variant ?? 'default']),
      ).toBe(true);
      expect(grid.classList.contains('consumer-grid')).toBe(true);
      expect(grid.hasAttribute('variant')).toBe(false);
      const rowHeader = screen.getByRole('rowheader', { name: '카페라떼' });
      expect(rowHeader.tagName).toBe('TH');
      expect(rowHeader.getAttribute('scope')).toBe('row');
      const header = screen.getByRole('columnheader', { name: '내용' });
      expect(header.classList.contains(tableStyles.rowHeaderColumn)).toBe(true);
      const columnHeaders = screen.getAllByRole('columnheader');
      for (const [index, align] of (['center', 'end'] as const).entries()) {
        expect(
          columnHeaders[index]?.classList.contains(styles.align[align]),
        ).toBe(true);
        expect(
          rowHeader.parentElement?.children[index]?.classList.contains(
            styles.align[align],
          ),
        ).toBe(true);
      }
      fireEvent.click(screen.getByRole('button', { name: '내용' }));
      expect(onSortChange).toHaveBeenCalledWith({
        columnId: 'memo',
        direction: 'ascending',
      });
    },
  );

  it('accepts a direct empty commit value with existing focus options in onDemand mode', async () => {
    const handleCommit = vi.fn();
    render(
      <DataGrid
        columns={[
          {
            ...COLUMNS[0]!,
            renderEditor: ({ commit }) => (
              <button
                autoFocus
                onClick={() => commit('', { restoreFocus: false })}
              >
                비우기
              </button>
            ),
          },
        ]}
        getRowKey={(row) => row.id}
        rows={ROWS.slice(0, 1)}
        onCellCommit={handleCommit}
      />,
    );
    const cell = screen.getByRole('gridcell');
    fireEvent.doubleClick(cell);
    fireEvent.click(screen.getByRole('button', { name: '비우기' }));
    await act(async () => {});
    expect(handleCommit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ value: '' }),
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(document.activeElement).not.toBe(cell);
  });

  it('leaves custom editor events to the consumer and preserves switching between cells', () => {
    const commit = vi.fn();
    render(
      <DataGrid
        columns={[
          {
            ...COLUMNS[0]!,
            renderEditor: ({ ariaLabel, value }) => (
              <TextField
                aria-label={ariaLabel}
                autoFocus
                defaultValue={value}
              />
            ),
          },
        ]}
        rows={ROWS}
        getRowKey={(row) => row.id}
        onCellCommit={commit}
      />,
    );
    const cells = screen.getAllByRole('gridcell');
    fireEvent.doubleClick(cells[0]!);
    const input = screen.getByRole('textbox', { name: '내용 1' });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(screen.getByRole('textbox', { name: '내용 1' })).toBe(input);
    expect(commit).not.toHaveBeenCalled();
    fireEvent.doubleClick(cells[1]!);
    expect(screen.getByRole('textbox', { name: '내용 2' })).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: '내용 1' })).toBeNull();
  });

  it('does not start click editing from read-only cells or interactive children', () => {
    render(
      <DataGrid
        editTrigger="click"
        columns={[
          { ...COLUMNS[0]!, isEditable: false },
          { ...COLUMNS[1]!, renderCell: () => <button>상세 보기</button> },
        ]}
        rows={ROWS.slice(0, 1)}
        getRowKey={(row) => row.id}
      />,
    );
    fireEvent.click(screen.getAllByRole('gridcell')[0]!);
    const button = screen.getByRole('button');
    act(() => button.focus());
    fireEvent.click(button);
    expect(document.activeElement).toBe(button);
    expect(screen.queryByRole('textbox')).toBeNull();
  });
  it('uses row headers in default editor names and preserves explicit labels', () => {
    render(
      <DataGrid
        columns={[
          {
            id: 'memo',
            header: '설정',
            rowHeader: true,
            renderCell: (row) => <strong>{row.memo}</strong>,
          },
          {
            id: 'amount',
            header: '값',
            getEditValue: (row) => row.amount,
            renderCell: (row) => row.amount,
          },
        ]}
        getRowKey={(row: Row) => row.id}
        rows={ROWS}
      />,
    );
    const header = screen.getByRole('rowheader', { name: '카페라떼' });
    expect(header.tagName).toBe('TH');
    expect(header.getAttribute('scope')).toBe('row');
    header.focus();
    fireEvent.keyDown(header, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'F2' });
    expect(screen.getByRole('textbox', { name: '카페라떼 값' })).toBe(
      document.activeElement,
    );
  });

  it('keeps single click as navigation by default and opens click editors with a pointer reason', async () => {
    const column: DataGridColumn<Row> = {
      ...COLUMNS[0]!,
      renderEditor: ({
        ariaLabel,
        editReason,
        value,
        onValueChange,
        commit,
        cancel,
      }) => (
        <div
          onKeyDown={(event) => {
            if (
              !event.defaultPrevented &&
              !event.nativeEvent.isComposing &&
              event.keyCode !== 229 &&
              event.key === 'Escape'
            ) {
              cancel();
            }
          }}
        >
          <Combobox
            aria-label={ariaLabel}
            autoFocus
            openOnFocus={editReason === 'pointer'}
            value={value}
            options={[
              { value: '카페라떼', label: '카페라떼' },
              { value: '차', label: '차' },
            ]}
            onValueChange={(next) => {
              onValueChange(next);
              commit();
            }}
          />
        </div>
      ),
    };
    const commit = vi.fn();
    const { rerender } = render(
      <DataGrid
        columns={[column]}
        getRowKey={(row) => row.id}
        rows={ROWS.slice(0, 1)}
        onCellCommit={commit}
      />,
    );
    const cell = screen.getByRole('gridcell');
    fireEvent.click(cell);
    expect(screen.queryByRole('combobox')).toBeNull();
    rerender(
      <DataGrid
        columns={[column]}
        editTrigger="click"
        getRowKey={(row) => row.id}
        rows={ROWS.slice(0, 1)}
        onCellCommit={commit}
      />,
    );
    fireEvent.click(cell);
    expect(screen.getByRole('combobox').getAttribute('aria-expanded')).toBe(
      'true',
    );
    fireEvent.click(screen.getByRole('option', { name: /차/ }));
    await act(async () => {});
    expect(commit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ value: '차' }),
    );
    expect(document.activeElement).toBe(cell);
    fireEvent.keyDown(cell, { key: 'F2' });
    expect(screen.getByRole('combobox').getAttribute('aria-expanded')).toBe(
      'false',
    );
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(screen.getByRole('combobox').getAttribute('aria-expanded')).toBe(
      'false',
    );
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it.each(['Enter', 'Escape'])(
    'ignores composing %s in cells and editors',
    (key) => {
      const commit = vi.fn();
      render(
        <DataGrid
          columns={COLUMNS}
          getRowKey={(row) => row.id}
          rows={ROWS}
          onCellCommit={commit}
        />,
      );
      const cell = screen.getAllByRole('gridcell')[0]!;
      fireEvent.keyDown(cell, { key: 'Enter', isComposing: true });
      fireEvent.keyDown(cell, { key: 'Enter', keyCode: 229 });
      expect(screen.queryByRole('textbox')).toBeNull();
      fireEvent.keyDown(cell, { key: 'F2' });
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.change(input, { target: { value: '조합 중' } });
      fireEvent.keyDown(input, { key, isComposing: true });
      fireEvent.keyDown(input, { key, keyCode: 229 });
      expect(screen.getByRole('textbox')).toBe(input);
      expect(input.value).toBe('조합 중');
      expect(commit).not.toHaveBeenCalled();
    },
  );

  it.each(['default', 'custom'] as const)(
    'does not reclaim outside focus after %s editor blur',
    async (kind) => {
      const commit = vi.fn();
      const column: DataGridColumn<Row> = {
        ...COLUMNS[0]!,
        renderEditor:
          kind === 'custom'
            ? ({ ariaLabel, value, onValueChange, commit }) => (
                <TextField
                  autoFocus
                  aria-label={ariaLabel}
                  value={value}
                  onChange={(event) => onValueChange(event.currentTarget.value)}
                  onBlur={() => commit({ restoreFocus: false })}
                />
              )
            : undefined,
      };
      render(
        <>
          <DataGrid
            columns={[column]}
            getRowKey={(row) => row.id}
            rows={ROWS.slice(0, 1)}
            onCellCommit={commit}
          />
          <button>외부</button>
        </>,
      );
      fireEvent.doubleClick(screen.getByRole('gridcell'));
      fireEvent.change(screen.getByRole('textbox'), {
        target: { value: '변경' },
      });
      const outside = screen.getByRole('button', { name: '외부' });
      act(() => outside.focus());
      await act(async () => {});
      expect(document.activeElement).toBe(outside);
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(commit).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps focus inside a custom editor and allows cancel without restoration', async () => {
    const commit = vi.fn();
    render(
      <DataGrid
        columns={[
          {
            ...COLUMNS[0]!,
            renderEditor: ({ value, cancel }) => (
              <>
                <TextField aria-label="초안" autoFocus defaultValue={value} />
                <button onClick={() => cancel({ restoreFocus: false })}>
                  취소
                </button>
              </>
            ),
          },
        ]}
        getRowKey={(row) => row.id}
        rows={ROWS.slice(0, 1)}
        onCellCommit={commit}
      />,
    );
    fireEvent.doubleClick(screen.getByRole('gridcell'));
    const button = screen.getByRole('button');
    act(() => button.focus());
    expect(screen.getByRole('textbox')).toBeTruthy();
    fireEvent.click(button);
    await act(async () => {});
    expect(commit).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(screen.getByRole('gridcell'));
  });

  it('keeps editors open on blur when commitOnBlur is false', () => {
    const commit = vi.fn();
    render(
      <>
        <DataGrid
          commitOnBlur={false}
          columns={COLUMNS}
          getRowKey={(row) => row.id}
          rows={ROWS}
          onCellCommit={commit}
        />
        <button>외부</button>
      </>,
    );
    fireEvent.doubleClick(screen.getAllByRole('gridcell')[0]!);
    act(() => screen.getByRole('button').focus());
    expect(screen.getByRole('textbox')).toBeTruthy();
    expect(commit).not.toHaveBeenCalled();
  });

  it.each([false, { accepted: false, message: '금액을 확인하세요.' }] as const)(
    'retains a rejected draft, exposes feedback, and retries',
    async (result) => {
      const commit = vi.fn().mockReturnValueOnce(result);
      render(
        <DataGrid
          columns={COLUMNS}
          getRowKey={(row) => row.id}
          rows={ROWS}
          onCellCommit={commit}
        />,
      );
      const cell = screen.getAllByRole('gridcell')[1]!;
      fireEvent.doubleClick(cell);
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.change(input, { target: { value: '거부' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      const error = screen.getByRole('alert');
      expect(error.textContent).toBe(
        result === false ? '값을 확인하세요.' : result.message,
      );
      expect(input.value).toBe('거부');
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toContain(error.id);
      expect(cell.getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(input);
      fireEvent.change(input, { target: { value: '7000' } });
      expect(screen.queryByRole('alert')).toBeNull();
      fireEvent.keyDown(input, { key: 'Enter' });
      await act(async () => {});
      expect(commit).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(document.activeElement).toBe(cell);
    },
  );

  it('retains a blur-rejected editor without moving outside focus', async () => {
    render(
      <>
        <DataGrid
          columns={COLUMNS}
          editTrigger="click"
          getRowKey={(row) => row.id}
          rows={ROWS}
          onCellCommit={() => false}
        />
        <button>외부</button>
      </>,
    );
    const cells = screen.getAllByRole('gridcell');
    fireEvent.click(cells[0]!);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.change(input, { target: { value: '거부' } });
    const outside = screen.getByRole('button');
    act(() => outside.focus());
    await act(async () => {});
    expect(document.activeElement).toBe(outside);
    expect(input.value).toBe('거부');
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(cells[1]!);
    expect(screen.getByRole('textbox')).toBe(input);
  });

  it('exposes read-state descriptions and non-color markers, including in custom editors', () => {
    const state = { invalid: true, describedBy: 'amount-error', changed: true };
    render(
      <>
        <p id="amount-error">금액 범위</p>
        <DataGrid
          columns={[
            {
              ...COLUMNS[1]!,
              getCellState: () => state,
              renderEditor: ({ ariaLabel, invalid, describedBy, value }) => (
                <TextField
                  autoFocus
                  aria-label={ariaLabel}
                  isInvalid={invalid}
                  aria-describedby={describedBy}
                  defaultValue={value}
                />
              ),
            },
          ]}
          getRowKey={(row) => row.id}
          rows={ROWS.slice(0, 1)}
        />
      </>,
    );
    const cell = screen.getByRole('gridcell');
    expect(cell.getAttribute('aria-invalid')).toBe('true');
    expect(cell.getAttribute('aria-describedby')).toBe('amount-error');
    expect(cell.getAttribute('data-changed')).toBe('true');
    expect(cell.querySelector('[aria-hidden="true"]')?.textContent).toBe('!');
    fireEvent.doubleClick(cell);
    expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe(
      'amount-error',
    );
    expect(screen.getByRole('textbox').getAttribute('aria-invalid')).toBe(
      'true',
    );
  });

  it.each(['text', 'number', 'select', 'combobox'] as const)(
    'mounts a %s control in the grid editor and restores focus on Escape',
    async (kind) => {
      render(
        <DataGrid
          columns={[
            {
              ...COLUMNS[0]!,
              renderEditor: ({ ariaLabel, cancel }) => {
                const props = {
                  autoFocus: true,
                  'aria-label': ariaLabel,
                  onKeyDown: (
                    event: import('react').KeyboardEvent<HTMLElement>,
                  ): void => {
                    if (
                      event.key === 'Escape' &&
                      !event.nativeEvent.isComposing &&
                      event.keyCode !== 229
                    ) {
                      cancel();
                    }
                  },
                };
                if (kind === 'number') {
                  return <NumberField {...props} defaultValue="12" />;
                }
                if (kind === 'select') {
                  return (
                    <Select {...props}>
                      <option>차</option>
                    </Select>
                  );
                }
                if (kind === 'combobox') {
                  return (
                    <Combobox {...props} openOnFocus={false} options={[]} />
                  );
                }
                return <TextField {...props} />;
              },
            },
          ]}
          getRowKey={(row) => row.id}
          rows={ROWS.slice(0, 1)}
        />,
      );
      const cell = screen.getByRole('gridcell');
      fireEvent.doubleClick(cell);
      const input = screen.getByRole(
        kind === 'select' || kind === 'combobox' ? 'combobox' : 'textbox',
      );
      expect(cell.contains(input)).toBe(true);
      expect(document.activeElement).toBe(input);
      fireEvent.keyDown(input, { key: 'Escape' });
      await act(async () => {});
      expect(cell.contains(input)).toBe(false);
      expect(document.activeElement).toBe(cell);
    },
  );

  it('navigates to grid edges with Control Home and End', () => {
    render(
      <DataGrid columns={COLUMNS} getRowKey={(row) => row.id} rows={ROWS} />,
    );
    const cells = screen.getAllByRole('gridcell');
    cells[0]!.focus();
    fireEvent.keyDown(cells[0]!, { key: 'End', ctrlKey: true });
    expect(document.activeElement).toBe(cells.at(-1));
    fireEvent.keyDown(cells.at(-1)!, { key: 'Home', ctrlKey: true });
    expect(document.activeElement).toBe(cells[0]);
  });
  it('renders a semantic editable grid with totals', () => {
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        rows={ROWS}
        totals={['합계', '18500']}
      />,
    );

    const grid = screen.getByRole('grid', { name: '거래' });
    expect(grid.getAttribute('aria-readonly')).toBe('false');
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(screen.getAllByRole('gridcell')).toHaveLength(6);
    expect(
      document.querySelectorAll('[data-boundary="structural"]'),
    ).toHaveLength(2);
  });

  it('sorts a sortable column through a controlled callback', () => {
    const handleSortChange = vi.fn();
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        onSortChange={handleSortChange}
        rows={ROWS}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /내용/ }));

    expect(handleSortChange).toHaveBeenCalledWith({
      columnId: 'memo',
      direction: 'ascending',
    });
  });

  it('moves between cells and commits an edit with the keyboard', () => {
    const handleCellCommit = vi.fn();
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        onCellCommit={handleCellCommit}
        rows={ROWS}
      />,
    );

    const cells = screen.getAllByRole('gridcell');
    cells[0]?.focus();
    fireEvent.keyDown(cells[0] as HTMLElement, { key: 'ArrowRight' });

    expect(document.activeElement).toBe(cells[1]);

    fireEvent.keyDown(cells[1] as HTMLElement, { key: 'Enter' });
    const editor = screen.getByRole('textbox', { name: '금액 1' });
    editor.focus();
    fireEvent.click(editor);
    expect(document.activeElement).toBe(editor);
    expect(fireEvent.keyDown(editor, { key: ' ' })).toBe(true);
    fireEvent.change(editor, { target: { value: '7000' } });
    fireEvent.keyDown(editor, { key: 'Enter' });

    expect(handleCellCommit).toHaveBeenCalledWith(
      expect.objectContaining({
        columnId: 'amount',
        row: ROWS[0],
        rowIndex: 0,
        value: '7000',
      }),
    );
    expect(screen.queryByRole('textbox', { name: '금액 1' })).toBeNull();
  });

  it('toggles row selection with Space', () => {
    const handleSelectionChange = vi.fn();
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        onRowSelectionChange={handleSelectionChange}
        rows={ROWS}
        selectionMode="multiple"
      />,
    );

    const firstCell = screen.getAllByRole('gridcell')[0] as HTMLElement;
    fireEvent.keyDown(firstCell, { key: ' ' });

    expect(handleSelectionChange).toHaveBeenCalledWith('row-1', ROWS[0], true);
  });

  it('cancels an edit with Escape', () => {
    const handleCellCommit = vi.fn();
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        onCellCommit={handleCellCommit}
        rows={ROWS}
      />,
    );

    const firstCell = screen.getAllByRole('gridcell')[0] as HTMLElement;
    fireEvent.keyDown(firstCell, { key: 'Enter' });
    const editor = screen.getByRole('textbox', { name: '내용 1' });
    fireEvent.change(editor, { target: { value: '취소할 값' } });
    fireEvent.keyDown(editor, { key: 'Escape' });

    expect(handleCellCommit).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox', { name: '내용 1' })).toBeNull();
  });

  it('commits the latest value from a synchronous custom editor action', () => {
    const handleCellCommit = vi.fn();
    const columns: readonly DataGridColumn<Row>[] = [
      {
        getEditValue: (row) => row.memo,
        header: '내용',
        id: 'memo',
        renderCell: (row) => row.memo,
        renderEditor: ({ commit, onValueChange }) => (
          <button
            onClick={() => {
              onValueChange('빠른 저장 값');
              commit();
            }}
            type="button"
          >
            빠른 저장
          </button>
        ),
      },
    ];
    render(
      <DataGrid
        aria-label="거래"
        columns={columns}
        getRowKey={(row) => row.id}
        onCellCommit={handleCellCommit}
        rows={ROWS.slice(0, 1)}
      />,
    );

    fireEvent.doubleClick(screen.getByRole('gridcell'));
    fireEvent.click(screen.getByRole('button', { name: '빠른 저장' }));

    expect(handleCellCommit).toHaveBeenCalledWith(
      expect.objectContaining({
        row: ROWS[0],
        value: '빠른 저장 값',
      }),
    );
  });

  it('does not steal focus from interactive cell content', () => {
    const columns: readonly DataGridColumn<Row>[] = [
      {
        header: '내용',
        id: 'memo',
        renderCell: (row) => row.memo,
      },
      {
        header: '작업',
        id: 'action',
        renderCell: () => <button type="button">상세 보기</button>,
      },
    ];
    render(
      <DataGrid
        aria-label="거래"
        columns={columns}
        getRowKey={(row) => row.id}
        rows={ROWS.slice(0, 1)}
      />,
    );
    const cells = screen.getAllByRole('gridcell');
    const actionCell = cells[1] as HTMLElement;
    const button = screen.getByRole('button', { name: '상세 보기' });

    button.focus();
    fireEvent.click(button);

    expect(document.activeElement).toBe(button);
    expect(actionCell.tabIndex).toBe(-1);
  });

  it('preserves an editor draft when its input is double-clicked', () => {
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        rows={ROWS}
      />,
    );
    const firstCell = screen.getAllByRole('gridcell')[0] as HTMLElement;

    fireEvent.doubleClick(firstCell);
    const editor = screen.getByRole<HTMLInputElement>('textbox', {
      name: '내용 1',
    });
    fireEvent.change(editor, { target: { value: '선택 중인 문장' } });
    fireEvent.doubleClick(editor);

    expect(editor.value).toBe('선택 중인 문장');
  });

  it('keeps editing attached to row and column identities after reordering', () => {
    const handleCellCommit = vi.fn();
    const { rerender } = render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        onCellCommit={handleCellCommit}
        rows={ROWS}
      />,
    );

    fireEvent.doubleClick(screen.getAllByRole('gridcell')[0] as HTMLElement);
    fireEvent.change(screen.getByRole('textbox', { name: '내용 1' }), {
      target: { value: '재정렬 뒤 저장' },
    });

    rerender(
      <DataGrid
        aria-label="거래"
        columns={[COLUMNS[1]!, COLUMNS[0]!]}
        getRowKey={(row) => row.id}
        onCellCommit={handleCellCommit}
        rows={[ROWS[1]!, ROWS[0]!]}
      />,
    );

    const editor = screen.getByRole('textbox', { name: '내용 2' });
    fireEvent.keyDown(editor, { key: 'Enter' });

    expect(handleCellCommit).toHaveBeenCalledWith({
      columnId: 'memo',
      row: ROWS[0],
      rowIndex: 1,
      value: '재정렬 뒤 저장',
    });
  });

  it('restores a tabbable cell when the focused row and column are removed', () => {
    const { rerender } = render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        rows={ROWS}
      />,
    );
    const cells = screen.getAllByRole('gridcell');
    const lastCell = cells.at(-1) as HTMLElement;
    fireEvent.click(lastCell);
    expect(lastCell.tabIndex).toBe(0);

    rerender(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS.slice(0, 1)}
        getRowKey={(row) => row.id}
        rows={ROWS.slice(0, 1)}
      />,
    );

    expect((screen.getByRole('gridcell') as HTMLElement).tabIndex).toBe(0);
  });

  it('exposes multiple selection semantics without an incorrect row count', () => {
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        rows={ROWS}
        selectionMode="multiple"
      />,
    );

    const grid = screen.getByRole('grid', { name: '거래' });
    expect(grid.getAttribute('aria-multiselectable')).toBe('true');
    expect(grid.hasAttribute('aria-rowcount')).toBe(false);
  });

  it('prevents page scrolling at grid navigation boundaries', () => {
    render(
      <DataGrid
        aria-label="거래"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        rows={ROWS}
      />,
    );
    const firstCell = screen.getAllByRole('gridcell')[0] as HTMLElement;
    firstCell.focus();

    expect(fireEvent.keyDown(firstCell, { key: 'ArrowUp' })).toBe(false);
    expect(document.activeElement).not.toBe(document.body);
  });
});
