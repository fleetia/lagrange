import type { ChangeEvent, Key, ReactElement, ReactNode } from 'react';
import { useId } from 'react';
import clsx from 'clsx';

import { joinIds } from '../FormField/FormFieldContext';
import {
  getEditorLabel,
  getNextSortDirection,
  getSortMarker,
  isEditableColumn,
  isInteractiveGridDescendant,
} from './helpers';
import * as styles from './DataGrid.css';
import * as tableStyles from '../table.css';
import type {
  DataGridColumn,
  DataGridCellState,
  DataGridEditOptions,
  DataGridEditorRenderProps,
  DataGridProps,
} from './types';
import { useDataGrid } from './useDataGrid';
import { DataGridAlwaysCell } from './DataGridAlwaysCell';

const EMPTY_SELECTED_KEYS: ReadonlySet<Key> = new Set<Key>();

type StructuralBoundaryProps = {
  columnCount: number;
};

function StructuralBoundary({
  columnCount,
}: StructuralBoundaryProps): ReactElement {
  return (
    <tr aria-hidden="true" data-boundary="structural">
      <td className={styles.structuralCell} colSpan={columnCount} />
    </tr>
  );
}

export function DataGrid<TData>({
  className,
  columns,
  commitOnBlur = true,
  containerClassName,
  editMode = 'onDemand',
  editTrigger = 'doubleClick',
  emptyState = '표시할 항목이 없습니다.',
  getRowKey,
  getRowTone,
  onCellCommit,
  onRowSelectionChange,
  onSortChange,
  rows,
  selectedRowKeys = EMPTY_SELECTED_KEYS,
  selectionMode = 'none',
  sort,
  stickyHeader = true,
  totals,
  variant = 'default',
  ...tableProps
}: DataGridProps<TData>): ReactElement {
  const generatedId = useId();
  const containerId = `lagrange-data-grid-${generatedId}`;
  const errorId = `${containerId}-error`;
  const isAlwaysEditing = editMode === 'always';
  const rowHeaderColumn = columns.find((column) => column.rowHeader);
  const hasEditableColumns = columns.some((column) =>
    Boolean(column.getEditValue || column.renderEditor),
  );
  const {
    draft,
    editReason,
    editError,
    editingCell,
    finishEditing,
    focusedCell,
    handleCellKeyDown,
    handleEditorKeyDown,
    setDraftValue,
    setFocusedCell,
    startEditing,
  } = useDataGrid({
    columns,
    containerId,
    getRowKey,
    onCellCommit,
    onRowSelectionChange,
    rows,
    selectedRowKeys,
    selectionMode,
  });

  function renderEditor(
    row: TData,
    rowIndex: number,
    column: DataGridColumn<TData>,
    columnIndex: number,
    cellState: DataGridCellState,
  ): ReactNode {
    const ariaLabel = getEditorLabel(column, rowHeaderColumn, row, rowIndex);
    const invalid = cellState.invalid || Boolean(editError) || undefined;
    const describedBy = joinIds(
      cellState.describedBy,
      editError ? errorId : undefined,
    );
    const editorProps: DataGridEditorRenderProps<TData> = {
      ariaLabel,
      cancel: ({ restoreFocus = true } = {}) =>
        finishEditing(row, rowIndex, column, columnIndex, false, restoreFocus),
      commit: (
        valueOrOptions?: string | DataGridEditOptions,
        options?: DataGridEditOptions,
      ) => {
        if (typeof valueOrOptions === 'string') {
          setDraftValue(valueOrOptions);
        }
        const { restoreFocus = true } =
          (typeof valueOrOptions === 'string' ? options : valueOrOptions) ?? {};
        finishEditing(row, rowIndex, column, columnIndex, true, restoreFocus);
      },
      editReason,
      error: editError,
      invalid,
      describedBy,
      onValueChange: setDraftValue,
      row,
      rowIndex,
      value: draft,
    };

    if (column.renderEditor) {
      return (
        <div className={styles.editorContainer}>
          {column.renderEditor(editorProps)}
        </div>
      );
    }

    function handleChange(event: ChangeEvent<HTMLInputElement>): void {
      setDraftValue(event.currentTarget.value);
    }

    return (
      <input
        aria-label={ariaLabel}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        autoFocus
        className={styles.editor}
        onChange={handleChange}
        onBlur={(event) => {
          if (commitOnBlur && !event.defaultPrevented) {
            finishEditing(row, rowIndex, column, columnIndex, true, false);
          }
        }}
        onKeyDown={(event) =>
          handleEditorKeyDown(event, row, rowIndex, column, columnIndex)
        }
        value={draft}
      />
    );
  }

  return (
    <div
      className={clsx(styles.container, containerClassName)}
      id={containerId}
    >
      <table
        {...tableProps}
        aria-colcount={columns.length}
        aria-multiselectable={
          !isAlwaysEditing && selectionMode === 'multiple' ? true : undefined
        }
        aria-readonly={isAlwaysEditing ? undefined : !hasEditableColumns}
        className={clsx(styles.table, tableStyles.variant[variant], className)}
        data-edit-mode={editMode}
        role={isAlwaysEditing ? 'table' : 'grid'}
      >
        <thead className={stickyHeader ? styles.stickyHeader : undefined}>
          <tr>
            {columns.map((column) => {
              const sortDirection =
                sort?.columnId === column.id ? sort.direction : undefined;

              return (
                <th
                  aria-sort={
                    column.sortable ? (sortDirection ?? 'none') : undefined
                  }
                  className={clsx(
                    styles.headerCell,
                    column.rowHeader && tableStyles.rowHeaderColumn,
                    styles.align[column.align ?? 'start'],
                  )}
                  key={column.id}
                  scope="col"
                  style={{ width: column.width }}
                >
                  {column.sortable && onSortChange ? (
                    <button
                      className={styles.sortButton}
                      onClick={() =>
                        onSortChange({
                          columnId: column.id,
                          direction: getNextSortDirection(sortDirection),
                        })
                      }
                      type="button"
                    >
                      {column.header}
                      <span aria-hidden="true" className={styles.sortMarker}>
                        {getSortMarker(sortDirection)}
                      </span>
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
          <StructuralBoundary columnCount={columns.length} />
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className={styles.emptyCell} colSpan={columns.length}>
                {emptyState}
              </td>
            </tr>
          ) : (
            rows.map((row, rowIndex) => {
              const rowKey = getRowKey(row, rowIndex);
              const isSelected = selectedRowKeys.has(rowKey);
              const rowTone = getRowTone?.(row, rowIndex) ?? 'default';

              return (
                <tr
                  aria-selected={
                    isAlwaysEditing || selectionMode === 'none'
                      ? undefined
                      : isSelected
                  }
                  className={clsx(
                    styles.row,
                    styles.rowTone[rowTone],
                    isSelected && styles.selectedRow,
                  )}
                  data-row-tone={rowTone}
                  key={rowKey}
                >
                  {columns.map((column, columnIndex) => {
                    const isEditing =
                      !isAlwaysEditing &&
                      editingCell?.rowKey === rowKey &&
                      editingCell.columnId === column.id;
                    const isEditable = isEditableColumn(column, row, rowIndex);
                    const isFocused =
                      focusedCell?.rowKey === rowKey &&
                      focusedCell.columnId === column.id;
                    if (isAlwaysEditing && isEditable) {
                      return (
                        <DataGridAlwaysCell
                          column={column}
                          columnIndex={columnIndex}
                          commitOnBlur={commitOnBlur}
                          key={column.id}
                          onCellCommit={onCellCommit}
                          row={row}
                          rowHeaderColumn={rowHeaderColumn}
                          rowIndex={rowIndex}
                        />
                      );
                    }

                    const cellState =
                      column.getCellState?.(row, rowIndex) ?? {};
                    const invalid =
                      cellState.invalid || (isEditing && Boolean(editError));
                    const Cell = column.rowHeader ? 'th' : 'td';

                    return (
                      <Cell
                        aria-invalid={invalid || undefined}
                        aria-describedby={joinIds(
                          cellState.describedBy,
                          isEditing && editError ? errorId : undefined,
                        )}
                        className={clsx(
                          styles.cell,
                          styles.align[column.align ?? 'start'],
                        )}
                        data-editable={isEditable || undefined}
                        data-editing={isEditing || undefined}
                        data-changed={cellState.changed || undefined}
                        data-grid-cell={`${rowIndex}-${columnIndex}`}
                        key={column.id}
                        onClick={(event) => {
                          if (isAlwaysEditing) {
                            return;
                          }
                          if (
                            event.target !== event.currentTarget &&
                            (isEditing ||
                              isInteractiveGridDescendant(
                                event.target,
                                event.currentTarget,
                              ))
                          ) {
                            return;
                          }

                          setFocusedCell({ columnIndex, rowIndex });
                          event.currentTarget.focus();
                          if (editTrigger === 'click') {
                            startEditing(
                              row,
                              rowIndex,
                              column,
                              columnIndex,
                              'pointer',
                            );
                          }
                        }}
                        onDoubleClick={(event) => {
                          if (isAlwaysEditing) {
                            return;
                          }
                          if (
                            event.target !== event.currentTarget &&
                            (isEditing ||
                              isInteractiveGridDescendant(
                                event.target,
                                event.currentTarget,
                              ))
                          ) {
                            return;
                          }

                          startEditing(row, rowIndex, column, columnIndex);
                        }}
                        onFocus={(event) => {
                          if (
                            !isAlwaysEditing &&
                            event.target === event.currentTarget
                          ) {
                            setFocusedCell({ columnIndex, rowIndex });
                          }
                        }}
                        onKeyDown={(event) => {
                          if (
                            isAlwaysEditing ||
                            event.target !== event.currentTarget
                          ) {
                            return;
                          }

                          handleCellKeyDown(
                            event,
                            row,
                            rowIndex,
                            column,
                            columnIndex,
                          );
                        }}
                        role={
                          isAlwaysEditing
                            ? undefined
                            : column.rowHeader
                              ? 'rowheader'
                              : 'gridcell'
                        }
                        scope={column.rowHeader ? 'row' : undefined}
                        tabIndex={
                          isAlwaysEditing ? undefined : isFocused ? 0 : -1
                        }
                      >
                        {isEditing ? (
                          renderEditor(
                            row,
                            rowIndex,
                            column,
                            columnIndex,
                            cellState,
                          )
                        ) : (
                          <>
                            {column.renderCell(row, rowIndex)}
                            {invalid || cellState.changed ? (
                              <span
                                aria-hidden="true"
                                className={styles.stateMarker}
                                title={invalid ? '오류' : '변경됨'}
                              >
                                {invalid ? '!' : '•'}
                              </span>
                            ) : null}
                          </>
                        )}
                      </Cell>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
        {totals ? (
          <tfoot>
            <StructuralBoundary columnCount={columns.length} />
            <tr>
              {columns.map((column, columnIndex) => (
                <td
                  className={clsx(
                    styles.totalCell,
                    column.rowHeader && tableStyles.rowHeaderColumn,
                    styles.align[column.align ?? 'start'],
                  )}
                  key={column.id}
                  role={isAlwaysEditing ? undefined : 'gridcell'}
                >
                  {totals[columnIndex]}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
      {editError && !isAlwaysEditing ? (
        <div className={styles.error} id={errorId} role="alert">
          {editError}
        </div>
      ) : null}
    </div>
  );
}
