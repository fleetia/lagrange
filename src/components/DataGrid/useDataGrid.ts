import type { Key, KeyboardEvent } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';

import {
  getNextCellPosition,
  getCommitError,
  isEditableColumn,
  type DataGridCellPosition,
} from './helpers';
import type {
  DataGridCellCommit,
  DataGridColumn,
  DataGridEditReason,
  DataGridSelectionMode,
} from './types';

type UseDataGridOptions<TData> = {
  columns: readonly DataGridColumn<TData>[];
  containerId: string;
  getRowKey: (row: TData, rowIndex: number) => Key;
  onCellCommit?: (change: DataGridCellCommit<TData>) => unknown;
  onRowSelectionChange?: (rowKey: Key, row: TData, isSelected: boolean) => void;
  rows: readonly TData[];
  selectedRowKeys: ReadonlySet<Key>;
  selectionMode: DataGridSelectionMode;
};

type UseDataGridReturn<TData> = {
  draft: string;
  editReason: DataGridEditReason;
  editError: string | undefined;
  editingCell: DataGridCellIdentity | null;
  finishEditing: (
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
    shouldCommit: boolean,
    shouldRestoreFocus: boolean,
  ) => void;
  focusedCell: DataGridCellIdentity | null;
  handleCellKeyDown: (
    event: KeyboardEvent<HTMLTableCellElement>,
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
  ) => void;
  handleEditorKeyDown: (
    event: KeyboardEvent<HTMLElement>,
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
  ) => void;
  setDraftValue: (value: string) => void;
  setFocusedCell: (position: DataGridCellPosition) => void;
  startEditing: (
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
    reason?: DataGridEditReason,
  ) => void;
};

type DataGridCellIdentity = {
  columnId: string;
  rowKey: Key;
};

const NAVIGATION_KEYS: ReadonlySet<string> = new Set([
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'End',
  'Home',
]);

export function useDataGrid<TData>({
  columns,
  containerId,
  getRowKey,
  onCellCommit,
  onRowSelectionChange,
  rows,
  selectedRowKeys,
  selectionMode,
}: UseDataGridOptions<TData>): UseDataGridReturn<TData> {
  function getCellIdentity(
    position: DataGridCellPosition,
  ): DataGridCellIdentity | null {
    if (
      position.rowIndex < 0 ||
      position.rowIndex >= rows.length ||
      position.columnIndex < 0 ||
      position.columnIndex >= columns.length
    ) {
      return null;
    }

    const row = rows[position.rowIndex] as TData;
    const column = columns[position.columnIndex];

    return column
      ? { columnId: column.id, rowKey: getRowKey(row, position.rowIndex) }
      : null;
  }

  function isCellAvailable(identity: DataGridCellIdentity): boolean {
    const hasColumn = columns.some(({ id }) => id === identity.columnId);
    const hasRow = rows.some(
      (row, rowIndex) => getRowKey(row, rowIndex) === identity.rowKey,
    );

    return hasColumn && hasRow;
  }

  const [focusedCellState, setFocusedCellIdentity] =
    useState<DataGridCellIdentity | null>(() =>
      getCellIdentity({ columnIndex: 0, rowIndex: 0 }),
    );
  const [editingCellState, setEditingCell] =
    useState<DataGridCellIdentity | null>(null);
  const [draft, setDraft] = useState('');
  const [editReason, setEditReason] = useState<DataGridEditReason>('pointer');
  const [editError, setEditError] = useState<string>();
  const editingCellRef = useRef<DataGridCellIdentity | null>(null);
  const hasRejectedCommitRef = useRef(false);
  const draftRef = useRef('');
  const defaultFocusedCell = getCellIdentity({ columnIndex: 0, rowIndex: 0 });
  const isFocusedCellAvailable = Boolean(
    focusedCellState && isCellAvailable(focusedCellState),
  );
  const isEditingCellAvailable = Boolean(
    editingCellState && isCellAvailable(editingCellState),
  );

  if (focusedCellState && !isFocusedCellAvailable) {
    setFocusedCellIdentity(defaultFocusedCell);
  }

  if (editingCellState && !isEditingCellAvailable) {
    setEditingCell(null);
    setDraft('');
    setEditError(undefined);
  }

  useLayoutEffect(() => {
    if (!editingCellState) {
      editingCellRef.current = null;
      hasRejectedCommitRef.current = false;
      draftRef.current = '';
    }
  }, [editingCellState]);

  const focusedCell = isFocusedCellAvailable
    ? focusedCellState
    : defaultFocusedCell;
  const editingCell = isEditingCellAvailable ? editingCellState : null;

  function setDraftValue(value: string): void {
    if (draftRef.current === value) {
      return;
    }
    hasRejectedCommitRef.current = false;
    draftRef.current = value;
    setDraft(value);
    setEditError(undefined);
  }

  function setFocusedCell(position: DataGridCellPosition): void {
    setFocusedCellIdentity(getCellIdentity(position));
  }

  function focusCell(position: DataGridCellPosition): void {
    setFocusedCell(position);
    const selector = `[data-grid-cell="${position.rowIndex}-${position.columnIndex}"]`;
    document
      .getElementById(containerId)
      ?.querySelector<HTMLElement>(selector)
      ?.focus();
  }

  function startEditing(
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
    reason: DataGridEditReason = 'pointer',
  ): void {
    if (!isEditableColumn(column, row, rowIndex)) {
      return;
    }

    const identity = getCellIdentity({ columnIndex, rowIndex });

    if (!identity) {
      return;
    }

    const current = editingCellRef.current;
    if (
      current &&
      isCellAvailable(current) &&
      (hasRejectedCommitRef.current ||
        (current.rowKey === identity.rowKey &&
          current.columnId === identity.columnId))
    ) {
      return;
    }

    setDraftValue(column.getEditValue?.(row, rowIndex) ?? '');
    setEditReason(reason);
    editingCellRef.current = identity;
    hasRejectedCommitRef.current = false;
    setFocusedCellIdentity(identity);
    setEditingCell(identity);
  }

  function finishEditing(
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
    shouldCommit: boolean,
    shouldRestoreFocus: boolean,
  ): void {
    if (
      editingCellRef.current?.rowKey !== getRowKey(row, rowIndex) ||
      editingCellRef.current.columnId !== column.id
    ) {
      return;
    }

    if (shouldCommit) {
      if (hasRejectedCommitRef.current) {
        return;
      }
      const initialValue = column.getEditValue?.(row, rowIndex) ?? '';

      if (draftRef.current !== initialValue) {
        const result = onCellCommit?.({
          columnId: column.id,
          row,
          rowIndex,
          value: draftRef.current,
        });
        const error = getCommitError(result);
        if (error !== undefined) {
          hasRejectedCommitRef.current = true;
          setEditError(error);
          return;
        }
      }
    }

    editingCellRef.current = null;
    hasRejectedCommitRef.current = false;
    setEditingCell(null);
    setEditError(undefined);

    if (shouldRestoreFocus) {
      queueMicrotask(() => focusCell({ columnIndex, rowIndex }));
    }
  }

  function handleCellKeyDown(
    event: KeyboardEvent<HTMLTableCellElement>,
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
  ): void {
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }
    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault();
      startEditing(row, rowIndex, column, columnIndex, 'keyboard');
      return;
    }

    if (event.key === ' ' && selectionMode !== 'none') {
      event.preventDefault();
      const rowKey = getRowKey(row, rowIndex);
      onRowSelectionChange?.(rowKey, row, !selectedRowKeys.has(rowKey));
      return;
    }

    if (!NAVIGATION_KEYS.has(event.key)) {
      return;
    }

    event.preventDefault();
    const nextPosition = getNextCellPosition(
      { columnIndex, rowIndex },
      event.key,
      rows.length,
      columns.length,
    );
    if (event.ctrlKey && (event.key === 'Home' || event.key === 'End')) {
      nextPosition.rowIndex = event.key === 'Home' ? 0 : rows.length - 1;
    }

    if (
      nextPosition.columnIndex === columnIndex &&
      nextPosition.rowIndex === rowIndex
    ) {
      return;
    }

    focusCell(nextPosition);
  }

  function handleEditorKeyDown(
    event: KeyboardEvent<HTMLElement>,
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
  ): void {
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finishEditing(row, rowIndex, column, columnIndex, false, true);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      finishEditing(row, rowIndex, column, columnIndex, true, true);
    }
  }

  return {
    draft,
    editReason,
    editError: editingCell ? editError : undefined,
    editingCell,
    finishEditing,
    focusedCell,
    handleCellKeyDown,
    handleEditorKeyDown,
    setDraftValue,
    setFocusedCell,
    startEditing,
  };
}
