import { useLayoutEffect, useRef, useState } from 'react';

import type {
  DataGridCellCommit,
  DataGridColumn,
  DataGridEditOptions,
  DataGridEditorRenderProps,
} from './types';
import { getCommitError } from './helpers';

type CellDraft = {
  source: string;
  value: string;
  error?: string;
};

type UseDataGridCellEditorOptions<TData> = {
  column: DataGridColumn<TData>;
  row: TData;
  rowIndex: number;
  onCellCommit?: (change: DataGridCellCommit<TData>) => unknown;
};

type UseDataGridCellEditorReturn<TData> = Pick<
  DataGridEditorRenderProps<TData>,
  'value' | 'error' | 'onValueChange' | 'commit' | 'cancel'
> & { hasDraft: boolean };

export function useDataGridCellEditor<TData>({
  column,
  row,
  rowIndex,
  onCellCommit,
}: UseDataGridCellEditorOptions<TData>): UseDataGridCellEditorReturn<TData> {
  const currentValue = column.getEditValue?.(row, rowIndex) ?? '';
  const [draft, setDraft] = useState<CellDraft | null>(null);
  const pendingDraftRef = useRef<CellDraft | null>(null);
  if (draft && draft.source !== currentValue) {
    setDraft(null);
  }
  useLayoutEffect(() => {
    pendingDraftRef.current = null;
  }, [currentValue]);

  const activeDraft = draft?.source === currentValue ? draft : null;

  function onValueChange(value: string): void {
    if (pendingDraftRef.current?.value === value) {
      return;
    }
    const nextDraft = { source: currentValue, value };
    pendingDraftRef.current = nextDraft;
    setDraft(nextDraft);
  }

  function cancel(): void {
    pendingDraftRef.current = null;
    setDraft(null);
  }

  function commit(valueOrOptions?: string | DataGridEditOptions): void {
    const pending = pendingDraftRef.current;
    const next =
      typeof valueOrOptions === 'string'
        ? valueOrOptions
        : pending?.source === currentValue
          ? pending.value
          : currentValue;

    if (
      pending?.source === currentValue &&
      pending.value === next &&
      pending.error !== undefined
    ) {
      return;
    }
    if (next !== currentValue) {
      const result = onCellCommit?.({
        columnId: column.id,
        row,
        rowIndex,
        value: next,
      });
      const error = getCommitError(result);
      if (error !== undefined) {
        const rejected = {
          source: currentValue,
          value: next,
          error,
        };
        pendingDraftRef.current = rejected;
        setDraft(rejected);
        return;
      }
    }
    cancel();
  }

  return {
    hasDraft: activeDraft !== null,
    value: activeDraft?.value ?? currentValue,
    error: activeDraft?.error,
    onValueChange,
    commit,
    cancel,
  };
}
