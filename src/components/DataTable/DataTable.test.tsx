import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { DataTable, type DataTableColumn } from './DataTable';
import * as styles from './DataTable.css';
import * as tableStyles from '../table.css';

type Transaction = {
  amount: string;
  category: string;
  id: string;
  memo: string;
};

const COLUMNS: readonly DataTableColumn<Transaction>[] = [
  {
    header: '카테고리',
    id: 'category',
    renderCell: (transaction) => transaction.category,
    width: '30%',
  },
  {
    header: '내용',
    id: 'memo',
    renderCell: (transaction) => transaction.memo,
  },
  {
    align: 'end',
    header: '금액',
    id: 'amount',
    renderCell: (transaction) => transaction.amount,
    width: '25%',
  },
];

const TRANSACTIONS: readonly Transaction[] = [
  {
    amount: '₩ 6,500',
    category: '식비 › 카페',
    id: 'tx-1',
    memo: '카페라떼',
  },
  {
    amount: '₩ 12,000',
    category: '식비 › 점심',
    id: 'tx-2',
    memo: '점심 식사',
  },
];

afterEach(cleanup);

describe('DataTable', () => {
  it.each([undefined, 'default', 'matrix'] as const)(
    'applies the %s variant with row headers and matching column alignment',
    (variant) => {
      render(
        <DataTable
          className="consumer-table"
          variant={variant}
          columns={COLUMNS.map((column, index) => ({
            ...column,
            rowHeader: index === 0,
            align: index === 1 ? 'center' : column.align,
          }))}
          getRowKey={(row) => row.id}
          rows={TRANSACTIONS}
          getRowTone={() => 'selected'}
        />,
      );
      const table = screen.getByRole('table');
      expect(
        table.classList.contains(tableStyles.variant[variant ?? 'default']),
      ).toBe(true);
      expect(table.classList.contains('consumer-table')).toBe(true);
      expect(table.hasAttribute('variant')).toBe(false);
      const rowHeader = screen.getByRole('rowheader', { name: '식비 › 카페' });
      expect(rowHeader.tagName).toBe('TH');
      expect(rowHeader.getAttribute('scope')).toBe('row');
      expect(rowHeader.closest('tr')?.getAttribute('aria-selected')).toBe(
        'true',
      );
      expect(
        screen
          .getByRole('columnheader', { name: '카테고리' })
          .classList.contains(tableStyles.rowHeaderColumn),
      ).toBe(true);
      const columnHeaders = screen.getAllByRole('columnheader');
      for (const [index, align] of (
        ['start', 'center', 'end'] as const
      ).entries()) {
        expect(
          columnHeaders[index]?.classList.contains(styles.align[align]),
        ).toBe(true);
        expect(
          rowHeader.parentElement?.children[index]?.classList.contains(
            styles.align[align],
          ),
        ).toBe(true);
      }
    },
  );

  it('renders dense transaction data with semantic headers and totals', () => {
    const { container } = render(
      <DataTable
        caption="최근 거래"
        columns={COLUMNS}
        getRowKey={(transaction) => transaction.id}
        getRowTone={(transaction) =>
          transaction.id === 'tx-1' ? 'selected' : 'default'
        }
        rows={TRANSACTIONS}
        totals={['합계', '', '₩ 18,500']}
      />,
    );

    expect(screen.getByRole('table', { name: '최근 거래' })).toBeDefined();
    expect(screen.getAllByRole('columnheader')).toHaveLength(3);
    expect(screen.getByText('카페라떼')).toBeDefined();
    expect(screen.getByText('₩ 18,500')).toBeDefined();
    expect(
      container.querySelectorAll('[data-boundary="structural"]'),
    ).toHaveLength(2);
    expect(
      container.querySelector('[data-row-tone="selected"]'),
    ).not.toBeNull();
    expect(
      container
        .querySelector('[data-row-tone="selected"]')
        ?.getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('announces an empty table state across all columns', () => {
    render(
      <DataTable
        aria-label="거래 내역"
        columns={COLUMNS}
        emptyState="아직 기록이 없습니다."
        getRowKey={(transaction) => transaction.id}
        rows={[]}
      />,
    );

    const emptyCell = screen.getByText('아직 기록이 없습니다.');

    expect(emptyCell.getAttribute('colspan')).toBe('3');
  });

  it('marks muted and critical rows with their public tone', () => {
    render(
      <DataTable
        aria-label="상태별 거래 내역"
        columns={COLUMNS}
        getRowKey={(transaction) => transaction.id}
        getRowTone={(transaction) =>
          transaction.id === 'tx-1' ? 'muted' : 'critical'
        }
        rows={TRANSACTIONS}
      />,
    );

    expect(screen.getByText('카페라떼').closest('tr')?.dataset.rowTone).toBe(
      'muted',
    );
    expect(screen.getByText('점심 식사').closest('tr')?.dataset.rowTone).toBe(
      'critical',
    );
  });
});

it('renders designated columns as row headers', () => {
  render(
    <DataTable
      columns={[
        {
          id: 'name',
          header: 'Chapter',
          rowHeader: true,
          renderCell: (row: string) => row,
        },
      ]}
      rows={['Preface']}
      getRowKey={(row) => row}
    />,
  );
  expect(
    screen.getByRole('rowheader', { name: 'Preface' }).getAttribute('scope'),
  ).toBe('row');
});
