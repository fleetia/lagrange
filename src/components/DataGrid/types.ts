import type { CSSProperties, Key, ReactNode, TableHTMLAttributes } from 'react';

export type DataGridAlign = 'start' | 'center' | 'end';
export type DataGridRowTone = 'default' | 'muted' | 'critical';
export type DataGridSelectionMode = 'none' | 'single' | 'multiple';
export type DataGridSortDirection = 'ascending' | 'descending';
export type DataGridEditReason = 'pointer' | 'keyboard';
export type DataGridEditMode = 'onDemand' | 'always';

export type DataGridCellState = {
  invalid?: boolean;
  describedBy?: string;
  changed?: boolean;
};

export type DataGridEditOptions = {
  restoreFocus?: boolean;
};

export type DataGridCommitResult =
  | void
  | boolean
  | { accepted: false; message: string };

export type DataGridSort = {
  columnId: string;
  direction: DataGridSortDirection;
};

export type DataGridCellCommit<TData> = {
  columnId: string;
  row: TData;
  rowIndex: number;
  value: string;
};

export type DataGridEditorRenderProps<TData> = {
  ariaLabel: string;
  cancel: (options?: DataGridEditOptions) => void;
  commit: {
    (options?: DataGridEditOptions): void;
    (value: string, options?: DataGridEditOptions): void;
  };
  editReason: DataGridEditReason;
  error?: string;
  invalid?: boolean;
  describedBy?: string;
  onValueChange: (value: string) => void;
  row: TData;
  rowIndex: number;
  value: string;
};

export type DataGridColumn<TData> = {
  align?: DataGridAlign;
  getCellState?: (row: TData, rowIndex: number) => DataGridCellState;
  getEditValue?: (row: TData, rowIndex: number) => string;
  getEditorLabel?: (row: TData, rowIndex: number) => string;
  header: ReactNode;
  id: string;
  isEditable?: boolean | ((row: TData, rowIndex: number) => boolean);
  renderCell: (row: TData, rowIndex: number) => ReactNode;
  renderEditor?: (editor: DataGridEditorRenderProps<TData>) => ReactNode;
  rowHeader?: boolean;
  sortable?: boolean;
  width?: CSSProperties['width'];
};

export type DataGridProps<TData> = Omit<
  TableHTMLAttributes<HTMLTableElement>,
  'children' | 'onChange'
> & {
  columns: readonly DataGridColumn<TData>[];
  commitOnBlur?: boolean;
  containerClassName?: string;
  editMode?: DataGridEditMode;
  editTrigger?: 'doubleClick' | 'click';
  emptyState?: ReactNode;
  getRowKey: (row: TData, rowIndex: number) => Key;
  getRowTone?: (row: TData, rowIndex: number) => DataGridRowTone;
  onCellCommit?: (change: DataGridCellCommit<TData>) => unknown;
  onRowSelectionChange?: (rowKey: Key, row: TData, isSelected: boolean) => void;
  onSortChange?: (sort: DataGridSort) => void;
  rows: readonly TData[];
  selectedRowKeys?: ReadonlySet<Key>;
  selectionMode?: DataGridSelectionMode;
  sort?: DataGridSort;
  stickyHeader?: boolean;
  totals?: readonly ReactNode[];
  variant?: 'default' | 'matrix';
};
