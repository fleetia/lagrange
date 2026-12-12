import type { ReactElement } from 'react';
import { memo, useId } from 'react';
import clsx from 'clsx';

import { joinIds } from '../FormField/FormFieldContext';
import { VisuallyHidden } from '../VisuallyHidden/VisuallyHidden';
import * as styles from './DataGrid.css';
import type { DataGridCellCommit, DataGridColumn } from './types';
import { useDataGridCellEditor } from './useDataGridCellEditor';
import { getEditorLabel } from './helpers';

type DataGridAlwaysCellProps<TData> = {
  column: DataGridColumn<TData>;
  columnIndex: number;
  commitOnBlur: boolean;
  onCellCommit?: (change: DataGridCellCommit<TData>) => unknown;
  rowHeaderColumn?: DataGridColumn<TData>;
  row: TData;
  rowIndex: number;
};

function DataGridAlwaysCellComponent<TData>({
  column,
  columnIndex,
  commitOnBlur,
  onCellCommit,
  rowHeaderColumn,
  row,
  rowIndex,
}: DataGridAlwaysCellProps<TData>): ReactElement {
  const errorId = useId();
  const { value, error, hasDraft, onValueChange, commit, cancel } =
    useDataGridCellEditor({ column, row, rowIndex, onCellCommit });
  const cellState = column.getCellState?.(row, rowIndex) ?? {};
  const invalid = cellState.invalid || Boolean(error) || undefined;
  const describedBy = joinIds(
    cellState.describedBy,
    error ? errorId : undefined,
  );
  const ariaLabel = getEditorLabel(column, rowHeaderColumn, row, rowIndex);
  const Cell = column.rowHeader ? 'th' : 'td';

  return (
    <Cell
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className={clsx(
        styles.cell,
        styles.alwaysCell,
        styles.align[column.align ?? 'start'],
      )}
      data-align={column.align}
      data-editable="true"
      data-editing="true"
      data-changed={cellState.changed || undefined}
      data-grid-cell={`${rowIndex}-${columnIndex}`}
      scope={column.rowHeader ? 'row' : undefined}
    >
      {column.rowHeader ? (
        <VisuallyHidden data-grid-row-header>
          {column.renderCell(row, rowIndex)}
        </VisuallyHidden>
      ) : null}
      <div
        className={styles.editorContainer}
        onBlur={(event) => {
          if (
            commitOnBlur &&
            !event.defaultPrevented &&
            !(
              event.relatedTarget instanceof Node &&
              event.currentTarget.contains(event.relatedTarget)
            )
          ) {
            commit({ restoreFocus: false });
          }
        }}
        onKeyDown={(event) => {
          if (
            !hasDraft ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            event.keyCode === 229
          ) {
            return;
          }
          if (event.key !== 'Enter' && event.key !== 'Escape') {
            return;
          }
          if (!(event.target instanceof HTMLSelectElement)) {
            event.preventDefault();
            event.stopPropagation();
          }
          if (event.key === 'Escape') {
            cancel();
          } else {
            commit();
          }
        }}
      >
        {column.renderEditor ? (
          column.renderEditor({
            ariaLabel,
            cancel,
            commit,
            describedBy,
            editReason: 'pointer',
            error,
            invalid,
            onValueChange,
            row,
            rowIndex,
            value,
          })
        ) : (
          <input
            aria-label={ariaLabel}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={styles.editor}
            onChange={(event) => onValueChange(event.currentTarget.value)}
            value={value}
          />
        )}
      </div>
      {invalid || cellState.changed ? (
        <span
          aria-hidden="true"
          className={styles.stateMarker}
          title={error ?? (invalid ? '오류' : '변경됨')}
        >
          {invalid ? '!' : '•'}
        </span>
      ) : null}
      {error ? (
        <VisuallyHidden id={errorId} role="alert">
          {error}
        </VisuallyHidden>
      ) : null}
    </Cell>
  );
}

export const DataGridAlwaysCell = memo(
  DataGridAlwaysCellComponent,
) as typeof DataGridAlwaysCellComponent;
