import type { CSSProperties, Key, ReactElement } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { Stack } from '../Layout/Layout';
import { Text } from '../Typography/Typography';
import { ThemeRoot } from '../../theme/ThemeRoot';
import { Button } from '../Button/Button';
import { TextField } from '../TextField/TextField';
import { NumberField } from '../NumberField/NumberField';
import { Select } from '../Select/Select';
import { Combobox } from '../Combobox/Combobox';
import { DataGrid } from './DataGrid';
import type {
  DataGridCellCommit,
  DataGridColumn,
  DataGridProps,
  DataGridSort,
  DataGridEditorRenderProps,
} from './types';

type LedgerRow = {
  amount: string;
  category: string;
  id: string;
  memo: string;
};

const INITIAL_ROWS: readonly LedgerRow[] = [
  { amount: '6,500', category: '식비 › 카페', id: '1', memo: '카페라떼' },
  { amount: '12,000', category: '식비 › 외식', id: '2', memo: '점심 식사' },
  {
    amount: '1,200',
    category: '교통비 › 대중교통',
    id: '3',
    memo: '버스 환승',
  },
] as const;

const COLUMNS: readonly DataGridColumn<LedgerRow>[] = [
  {
    header: '카테고리',
    id: 'category',
    renderCell: (row) => <Text truncate>{row.category}</Text>,
    sortable: true,
    width: 180,
  },
  {
    getEditValue: (row) => row.memo,
    getEditorLabel: (_row, rowIndex) => `내용 ${rowIndex + 1}`,
    header: '내용',
    id: 'memo',
    renderCell: (row) => <Text truncate>{row.memo}</Text>,
  },
  {
    align: 'end',
    getEditValue: (row) => row.amount,
    getEditorLabel: (_row, rowIndex) => `금액 ${rowIndex + 1}`,
    header: '금액',
    id: 'amount',
    renderCell: (row) => <Text variant="data">₩ {row.amount}</Text>,
    sortable: true,
    width: 120,
  },
];

const READ_ONLY_COLUMNS: readonly DataGridColumn<LedgerRow>[] = COLUMNS.map(
  ({ align, header, id, renderCell, sortable, width }) => ({
    align,
    header,
    id,
    renderCell,
    sortable,
    width,
  }),
);

function updateRows(
  rows: readonly LedgerRow[],
  change: DataGridCellCommit<LedgerRow>,
): readonly LedgerRow[] {
  return rows.map((row, rowIndex) =>
    rowIndex === change.rowIndex
      ? { ...row, [change.columnId]: change.value }
      : row,
  );
}

function LedgerDataGrid(props: DataGridProps<LedgerRow>): ReactElement {
  return <DataGrid {...props} />;
}

function DataGridExample(): ReactElement {
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<Key>>(new Set());
  const [sort, setSort] = useState<DataGridSort>({
    columnId: 'category',
    direction: 'ascending',
  });
  const totals = useMemo(
    () => [
      <Text key="label" weight="strong">
        합계
      </Text>,
      null,
      <Text key="amount" variant="data" weight="strong">
        ₩ 19,700
      </Text>,
    ],
    [],
  );

  function handleCellCommit(change: DataGridCellCommit<LedgerRow>): void {
    setRows((currentRows) => updateRows(currentRows, change));
  }

  function handleSelectionChange(
    rowKey: Key,
    _row: LedgerRow,
    isSelected: boolean,
  ): void {
    setSelectedKeys((currentKeys) => {
      const nextKeys = new Set(currentKeys);

      if (isSelected) {
        nextKeys.add(rowKey);
      } else {
        nextKeys.delete(rowKey);
      }

      return nextKeys;
    });
  }

  return (
    <ThemeRoot style={{ minHeight: 360, padding: 32 }}>
      <DataGrid
        aria-label="편집 가능한 거래 내역"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        onCellCommit={handleCellCommit}
        onRowSelectionChange={handleSelectionChange}
        onSortChange={setSort}
        rows={rows}
        selectedRowKeys={selectedKeys}
        selectionMode="multiple"
        sort={sort}
        totals={totals}
      />
    </ThemeRoot>
  );
}

const meta = {
  title: 'Components/Data/DataGrid',
  id: 'components-datagrid',
  component: LedgerDataGrid,
  args: {
    'aria-label': '거래 내역',
    columns: COLUMNS,
    getRowKey: (row: LedgerRow) => row.id,
    rows: INITIAL_ROWS,
  },
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'Keyboard cell navigation, sorting, row selection, inline editing을 제공하는 generic data grid입니다. 조회 전용 semantic table만 필요하면 DataTable을 사용합니다.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof LedgerDataGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: DataGridExample,
};

export const Variants: Story = {
  render: (): ReactElement => (
    <ThemeRoot style={{ minHeight: 640, padding: 32 }}>
      <Stack gap="xl">
        <Stack gap="sm">
          <Text as="p" variant="label" weight="strong">
            조회 전용
          </Text>
          <DataGrid
            aria-label="조회 전용 거래 내역"
            columns={READ_ONLY_COLUMNS}
            getRowKey={(row) => row.id}
            rows={INITIAL_ROWS}
          />
        </Stack>
        <Stack gap="sm">
          <Text as="p" variant="label" weight="strong">
            단일 선택
          </Text>
          <DataGrid
            aria-label="단일 선택 거래 내역"
            columns={READ_ONLY_COLUMNS}
            getRowKey={(row) => row.id}
            rows={INITIAL_ROWS}
            selectedRowKeys={new Set<Key>(['2'])}
            selectionMode="single"
          />
        </Stack>
      </Stack>
    </ThemeRoot>
  ),
};

export const States: Story = {
  render: (): ReactElement => (
    <ThemeRoot style={{ minHeight: 580, padding: 32 }}>
      <Stack gap="xl">
        <Stack gap="sm">
          <Text as="p" variant="label" weight="strong">
            행 상태
          </Text>
          <DataGrid
            aria-label="상태별 거래 내역"
            columns={READ_ONLY_COLUMNS}
            getRowKey={(row) => row.id}
            getRowTone={(row) => {
              if (row.id === '2') {
                return 'muted';
              }

              return row.id === '3' ? 'critical' : 'default';
            }}
            rows={INITIAL_ROWS}
          />
        </Stack>
        <Stack gap="sm">
          <Text as="p" variant="label" weight="strong">
            빈 상태
          </Text>
          <DataGrid
            aria-label="빈 거래 내역"
            columns={READ_ONLY_COLUMNS}
            emptyState="아직 등록된 거래가 없습니다."
            getRowKey={(row) => row.id}
            rows={[]}
          />
        </Stack>
      </Stack>
    </ThemeRoot>
  ),
};

function AccessibleDataGridExample(): ReactElement {
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<Key>>(new Set());

  function handleCellCommit(change: DataGridCellCommit<LedgerRow>): void {
    setRows((currentRows) => updateRows(currentRows, change));
  }

  function handleSelectionChange(rowKey: Key, isSelected: boolean): void {
    setSelectedKeys((currentKeys) => {
      const nextKeys = new Set(currentKeys);

      if (isSelected) {
        nextKeys.add(rowKey);
      } else {
        nextKeys.delete(rowKey);
      }

      return nextKeys;
    });
  }

  return (
    <ThemeRoot style={{ minHeight: 360, padding: 32 }}>
      <DataGrid
        aria-label="키보드 거래 내역"
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        onCellCommit={handleCellCommit}
        onRowSelectionChange={(rowKey, _row, isSelected) =>
          handleSelectionChange(rowKey, isSelected)
        }
        rows={rows}
        selectedRowKeys={selectedKeys}
        selectionMode="multiple"
      />
    </ThemeRoot>
  );
}

export const Accessibility: Story = {
  render: AccessibleDataGridExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const grid = canvas.getByRole('grid', { name: '키보드 거래 내역' });
    const categoryCell = canvas.getByRole('gridcell', {
      name: '식비 › 카페',
    });

    await expect(grid).toHaveAttribute('aria-multiselectable', 'true');
    await userEvent.tab();
    await expect(categoryCell).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{Enter}');

    const editor = canvas.getByRole('textbox', { name: '내용 1' });
    await expect(editor).toHaveFocus();
    await userEvent.clear(editor);
    await userEvent.type(editor, '저녁 식사');
    await userEvent.keyboard('{Enter}');

    const committedCell = canvas.getByRole('gridcell', { name: '저녁 식사' });
    await expect(committedCell).toHaveFocus();
    await userEvent.keyboard('[Space]');
    await expect(committedCell.closest('tr')).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
};

export const KeyboardEditing: Story = {
  render: DataGridExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const cell = canvas.getByRole('gridcell', { name: '카페라떼' });
    await userEvent.click(cell);
    await userEvent.keyboard('{Enter}');
    const editor = canvas.getByRole('textbox', { name: '내용 1' });
    await userEvent.clear(editor);
    await userEvent.type(editor, '아침 커피');
    await userEvent.keyboard('{Enter}');
    await expect(
      canvas.getByRole('gridcell', { name: '아침 커피' }),
    ).toBeVisible();
  },
};

type SettingRow = {
  id: string;
  label: string;
  value: string;
  kind: 'text' | 'number' | 'select' | 'combobox';
  disabled?: boolean;
};

const SETTINGS: readonly SettingRow[] = [
  { id: 'title', label: '제목', value: '첫 장', kind: 'text' },
  { id: 'size', label: '글자 크기', value: '12', kind: 'number' },
  { id: 'direction', label: '조판 방향', value: '가로', kind: 'select' },
  { id: 'font', label: '글꼴', value: '명조', kind: 'combobox' },
  {
    id: 'locked',
    label: '잠긴 설정',
    value: '수정 불가',
    kind: 'text',
    disabled: true,
  },
];

function SettingsEditor({
  ariaLabel,
  describedBy,
  invalid,
  editReason,
  onValueChange,
  commit,
  cancel,
  row,
  value,
}: DataGridEditorRenderProps<SettingRow>): ReactElement {
  const selectRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (editReason !== 'pointer' || !selectRef.current?.showPicker) {
      return;
    }
    try {
      selectRef.current.showPicker();
    } catch {
      selectRef.current.focus();
    }
  }, [editReason]);
  const props = {
    'aria-label': ariaLabel,
    'aria-describedby': describedBy,
    isInvalid: invalid,
    autoFocus: true,
    value,
  };
  let editor: ReactElement;
  if (row.kind === 'number') {
    editor = (
      <NumberField {...props} suffix="pt" onRawValueChange={onValueChange} />
    );
  } else if (row.kind === 'select') {
    editor = (
      <Select
        {...props}
        ref={selectRef}
        onChange={(event) => {
          onValueChange(event.currentTarget.value);
          commit();
        }}
      >
        <option>가로</option>
        <option>세로</option>
      </Select>
    );
  } else if (row.kind === 'combobox') {
    editor = (
      <Combobox
        {...props}
        openOnFocus={editReason === 'pointer'}
        options={[
          { label: '명조', value: '명조' },
          { label: '고딕', value: '고딕' },
        ]}
        onValueChange={(next) => {
          onValueChange(next);
          commit();
        }}
      />
    );
  } else {
    editor = (
      <TextField
        {...props}
        onChange={(event) => onValueChange(event.currentTarget.value)}
      />
    );
  }
  return (
    <div
      style={{ height: '100%' }}
      onBlur={(event) => {
        if (!(
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        )) {
          commit({ restoreFocus: false });
        }
      }}
      onKeyDown={(event) => {
        if (
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          event.keyCode === 229
        ) {
          return;
        }
        if (event.key === 'Escape' || event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          if (event.key === 'Escape') {
            cancel();
          } else {
            commit();
          }
        }
      }}
    >
      {editor}
    </div>
  );
}

function SettingsGridExample(): ReactElement {
  const [rows, setRows] = useState(SETTINGS);
  const columns: readonly DataGridColumn<SettingRow>[] = [
    {
      id: 'label',
      header: '설정',
      rowHeader: true,
      renderCell: (row) => row.label,
      width: '40%',
    },
    {
      id: 'value',
      header: '값',
      getEditValue: (row) => row.value,
      isEditable: (row) => !row.disabled,
      getCellState: (row, index) => ({
        changed: row.value !== SETTINGS[index]?.value,
      }),
      renderCell: (row) => row.value,
      renderEditor: (props) => <SettingsEditor {...props} />,
    },
  ];
  return (
    <ThemeRoot style={{ minHeight: 400, padding: 32 }}>
      <Stack gap="md">
        <Text as="p">
          한 번 클릭하거나 Enter·F2로 편집합니다. 글자 크기는 8–72 pt입니다.
        </Text>
        <DataGrid
          aria-label="조판 설정"
          columns={columns}
          rows={rows}
          editTrigger="click"
          getRowKey={(row) => row.id}
          onCellCommit={({ row, value }) => {
            if (
              row.kind === 'number' &&
              (!value ||
                !Number.isFinite(Number(value)) ||
                Number(value) < 8 ||
                Number(value) > 72)
            ) {
              return {
                accepted: false,
                message: '글자 크기는 8–72 pt로 입력하세요.',
              };
            }
            setRows((current) =>
              current.map((item) =>
                item.id === row.id ? { ...item, value } : item,
              ),
            );
          }}
        />
        <Button>표 밖으로 이동</Button>
      </Stack>
    </ThemeRoot>
  );
}

export const ClickEditing: Story = {
  render: SettingsGridExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    await userEvent.click(canvas.getByRole('gridcell', { name: '명조' }));
    await expect(
      canvas.getByRole('combobox', { name: '글꼴 값' }),
    ).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(canvas.getByRole('option', { name: /고딕/ }));
    const numberCell = canvas.getByRole('gridcell', { name: '12' });
    await userEvent.click(numberCell);
    const number = canvas.getByRole('textbox', { name: '글자 크기 값' });
    await userEvent.clear(number);
    await userEvent.type(number, '100{Enter}');
    await expect(number).toHaveValue('100');
    await expect(number).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByRole('alert')).toHaveTextContent('8–72 pt');
    await userEvent.clear(number);
    await userEvent.type(number, '14{Enter}');
    await expect(numberCell).toHaveFocus();
    await userEvent.click(canvas.getByRole('gridcell', { name: '첫 장' }));
    const text = canvas.getByRole('textbox', { name: '제목 값' });
    await userEvent.clear(text);
    await userEvent.type(text, '둘째 장');
    const outside = canvas.getByRole('button', { name: '표 밖으로 이동' });
    await userEvent.click(outside);
    await expect(outside).toHaveFocus();
    await expect(
      canvas.getByRole('gridcell', { name: '둘째 장' }),
    ).toBeVisible();
  },
};

export const CellStates: Story = {
  render: (): ReactElement => (
    <ThemeRoot style={{ minHeight: 320, padding: 32 }}>
      <p id="grid-size-error">글자 크기는 8–72 pt로 입력하세요.</p>
      <DataGrid
        aria-label="설정 상태"
        rows={SETTINGS}
        getRowKey={(row) => row.id}
        columns={[
          {
            id: 'label',
            header: '설정',
            rowHeader: true,
            renderCell: (row) => row.label,
          },
          {
            id: 'value',
            header: '값',
            renderCell: (row) => (row.id === 'size' ? '100' : row.value),
            getCellState: (row) => ({
              invalid: row.id === 'size',
              describedBy: row.id === 'size' ? 'grid-size-error' : undefined,
              changed: row.id === 'title',
            }),
          },
        ]}
      />
    </ThemeRoot>
  ),
};

export const EditorDensity: Story = {
  render: SettingsGridExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    for (const value of ['첫 장', '12', '가로', '명조']) {
      const cell = canvas.getByRole('gridcell', { name: value });
      const row = cell.closest('tr')!;
      const height = row.getBoundingClientRect().height;
      cell.focus();
      await userEvent.keyboard('{F2}');
      const input = cell.querySelector('input, select')!;
      await expect(row.getBoundingClientRect().height).toBe(height);
      await expect(input.getBoundingClientRect().height).toBe(height);
      await expect(getComputedStyle(input).borderTopWidth).toBe('0px');
      await expect(getComputedStyle(input).outlineStyle).toBe('none');
      await userEvent.keyboard('{Escape}');
      await expect(cell).toHaveFocus();
    }
  },
};

type TargetSettingRow = Omit<SettingRow, 'value'> & {
  body: string;
  note: string;
};

const TARGET_SETTINGS: readonly TargetSettingRow[] = [
  { id: 'size', label: '글자 크기', body: '12', note: '10', kind: 'number' },
  {
    id: 'direction',
    label: '조판 방향',
    body: '가로',
    note: '세로',
    kind: 'select',
  },
  { id: 'title', label: '제목', body: '본문', note: '주석', kind: 'text' },
  { id: 'font', label: '글꼴', body: '명조', note: '고딕', kind: 'combobox' },
  {
    id: 'locked',
    label: '잠긴 설정',
    body: '수정 불가',
    note: '수정 불가',
    kind: 'text',
    disabled: true,
  },
];

function AlwaysSettingsEditor({
  ariaLabel,
  describedBy,
  invalid,
  value,
  onValueChange,
  commit,
  row,
}: DataGridEditorRenderProps<TargetSettingRow>): ReactElement {
  const props = {
    'aria-label': ariaLabel,
    'aria-describedby': describedBy,
    isInvalid: invalid,
    value,
  };
  switch (row.kind) {
    case 'number':
      return (
        <NumberField {...props} suffix="pt" onRawValueChange={onValueChange} />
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
            { label: '명조', value: '명조' },
            { label: '고딕', value: '고딕' },
          ]}
          onValueChange={(next) => commit(next)}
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

function AlwaysEditingExample({
  variant = 'default',
}: Pick<DataGridProps<TargetSettingRow>, 'variant'> = {}): ReactElement {
  const [rows, setRows] = useState(TARGET_SETTINGS);
  const columns: readonly DataGridColumn<TargetSettingRow>[] = [
    {
      id: 'label',
      header: '속성',
      rowHeader: true,
      width: '36%',
      renderCell: (row) => row.label,
    },
    ...(['body', 'note'] as const).map(
      (id): DataGridColumn<TargetSettingRow> => ({
        id,
        header: id === 'body' ? '본문' : '각주',
        align: variant === 'matrix' ? 'end' : undefined,
        getEditValue: (row) => row[id],
        isEditable: (row) => !row.disabled,
        getCellState: (row, index) => ({
          changed: row[id] !== TARGET_SETTINGS[index]?.[id],
        }),
        renderCell: (row) => row[id],
        renderEditor: (props) => <AlwaysSettingsEditor {...props} />,
      }),
    ),
  ];
  return (
    <ThemeRoot style={{ minHeight: 480, padding: 32 }}>
      <Stack gap="md" style={{ maxWidth: 560 }}>
        <Text as="p">
          값을 바로 입력하거나 선택합니다. Tab으로 다음 컨트롤에 이동하고
          Enter로 확정, Esc로 취소합니다.
        </Text>
        <Button>표 앞으로 이동</Button>
        <DataGrid
          aria-label="대상별 조판 설정"
          columns={columns}
          rows={rows}
          editMode="always"
          variant={variant}
          style={{ '--lagrange-data-grid-min-width': '24rem' } as CSSProperties}
          getRowKey={(row) => row.id}
          onCellCommit={({ row, columnId, value }) => {
            if (
              row.kind === 'number' &&
              (!value ||
                !Number.isFinite(Number(value)) ||
                Number(value) < 8 ||
                Number(value) > 72)
            ) {
              return {
                accepted: false,
                message: '글자 크기는 8–72 pt로 입력하세요.',
              };
            }
            setRows((current) =>
              current.map((item) =>
                item.id === row.id ? { ...item, [columnId]: value } : item,
              ),
            );
          }}
        />
        <Button>표 뒤로 이동</Button>
      </Stack>
    </ThemeRoot>
  );
}

export const AlwaysEditing: Story = {
  render: AlwaysEditingExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const number = canvas.getByRole('textbox', { name: '글자 크기 본문' });
    const note = canvas.getByRole('textbox', { name: '글자 크기 각주' });
    const direction = canvas.getByRole('combobox', { name: '조판 방향 본문' });
    const row = number.closest('tr')!;
    const height = row.getBoundingClientRect().height;
    await expect(canvas.getByRole('table')).toBeVisible();
    await userEvent.click(number);
    await expect(number).toHaveFocus();
    await userEvent.clear(number);
    await userEvent.type(number, '100{Enter}');
    await expect(number).toHaveAttribute('aria-invalid', 'true');
    await expect(note).not.toHaveAttribute('aria-invalid');
    await expect(row.getBoundingClientRect().height).toBe(height);
    await userEvent.keyboard('{Escape}');
    await expect(number).toHaveValue('12');
    await userEvent.clear(number);
    await userEvent.type(number, '14{Enter}');
    await expect(number).toHaveFocus();
    await userEvent.tab();
    await expect(note).toHaveFocus();
    await userEvent.tab();
    await expect(direction).toHaveFocus();
    await userEvent.selectOptions(direction, '세로');
    await expect(direction).toHaveValue('세로');
    await expect(getComputedStyle(direction).borderTopWidth).toBe('0px');
    await expect(getComputedStyle(direction).backgroundImage).not.toBe('none');
    await expect(getComputedStyle(number).textAlign).toBe('end');
    await expect(row.getBoundingClientRect().height).toBe(height);
  },
};

export const Matrix: Story = {
  render: (): ReactElement => <AlwaysEditingExample variant="matrix" />,
  play: AlwaysEditing.play,
};
