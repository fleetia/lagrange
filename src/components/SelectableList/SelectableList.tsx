import type {
  ComponentPropsWithoutRef,
  CSSProperties,
  ReactElement,
  ReactNode,
} from 'react';
import {
  createContext,
  forwardRef,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';

import * as styles from './SelectableList.css';

type ListContext = {
  value?: string;
  disabled: boolean;
  select: (value: string) => void;
};
const Context = createContext<ListContext | null>(null);
const ROW = '[data-lagrange-part="selectable-list-row"]';

function syncTabStop(root: HTMLDivElement, preferSelection = false): void {
  const rows = [...(root?.querySelectorAll<HTMLElement>(ROW) ?? [])].filter(
    (row) => row.closest('[role="listbox"]') === root,
  );
  const enabled = rows.filter(
    (row) => row.getAttribute('aria-disabled') !== 'true',
  );
  const target =
    (!preferSelection &&
      enabled.find((row) => row === document.activeElement)) ||
    enabled.find((row) => row.getAttribute('aria-selected') === 'true') ||
    enabled[0];
  rows.forEach((row) => {
    row.tabIndex = row === target ? 0 : -1;
  });
}

export type SelectableListProps = Omit<
  ComponentPropsWithoutRef<'div'>,
  'defaultValue' | 'onChange' | 'role'
> & {
  defaultValue?: string;
  value?: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
  selectionFollowsFocus?: boolean;
  notifyOnReselect?: boolean;
};

export const SelectableList = forwardRef<HTMLDivElement, SelectableListProps>(
  (
    {
      children,
      className,
      defaultValue,
      value,
      disabled = false,
      onValueChange,
      selectionFollowsFocus = false,
      notifyOnReselect = false,
      onBlur,
      onKeyDown,
      onFocus,
      ...props
    },
    ref,
  ): ReactElement => {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [internalValue, setInternalValue] = useState(defaultValue);
    const selectedValue = value ?? internalValue;

    function select(next: string): void {
      if (disabled || (!notifyOnReselect && next === selectedValue)) {
        return;
      }
      if (value === undefined) {
        setInternalValue(next);
      }
      onValueChange?.(next);
    }

    const setRootRef = useCallback(
      (node: HTMLDivElement | null): void => {
        rootRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    useEffect(() => {
      const root = rootRef.current;
      if (!root) {
        return;
      }
      syncTabStop(root);
      const observer = new MutationObserver(() => syncTabStop(root));
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-disabled', 'aria-selected'],
      });
      return () => observer.disconnect();
    }, []);
    useEffect(() => {
      if (rootRef.current) {
        syncTabStop(rootRef.current);
      }
    });

    return (
      <Context.Provider value={{ value: selectedValue, disabled, select }}>
        <div
          {...props}
          ref={setRootRef}
          role="listbox"
          aria-disabled={disabled || undefined}
          className={clsx(styles.list, className)}
          onBlur={(event) => {
            onBlur?.(event);
            if (!event.currentTarget.contains(event.relatedTarget)) {
              syncTabStop(event.currentTarget, true);
            }
          }}
          onFocus={(event) => {
            onFocus?.(event);
            const row = event.target.closest<HTMLElement>(ROW);
            if (
              !row ||
              row.closest('[role="listbox"]') !== event.currentTarget ||
              row.getAttribute('aria-disabled') === 'true'
            ) {
              return;
            }
            event.currentTarget
              .querySelectorAll<HTMLElement>(ROW)
              .forEach((item) => {
                if (item.closest('[role="listbox"]') !== event.currentTarget) {
                  return;
                }
                item.tabIndex = item === row ? 0 : -1;
              });
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (
              event.defaultPrevented ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              event.nativeEvent.isComposing ||
              event.keyCode === 229 ||
              disabled
            ) {
              return;
            }
            const rows = [
              ...event.currentTarget.querySelectorAll<HTMLElement>(ROW),
            ].filter(
              (row) =>
                row.getAttribute('aria-disabled') !== 'true' &&
                row.closest('[role="listbox"]') === event.currentTarget,
            );
            const index = rows.indexOf(event.target as HTMLElement);
            if (index < 0) {
              return;
            }
            let next: number;
            switch (event.key) {
              case 'ArrowDown':
                next = Math.min(index + 1, rows.length - 1);
                break;
              case 'ArrowUp':
                next = Math.max(index - 1, 0);
                break;
              case 'Home':
                next = 0;
                break;
              case 'End':
                next = rows.length - 1;
                break;
              default:
                return;
            }
            event.preventDefault();
            const row = rows[next];
            row?.focus();
            if (selectionFollowsFocus && row?.dataset.value !== undefined) {
              select(row.dataset.value);
            }
          }}
        >
          {children}
        </div>
      </Context.Provider>
    );
  },
);
SelectableList.displayName = 'SelectableList';

export type SelectableListRowProps = Omit<
  ComponentPropsWithoutRef<'div'>,
  'role' | 'tabIndex' | 'aria-selected'
> & {
  value: string;
  disabled?: boolean;
  auxiliary?: ReactNode;
  indent?: number;
};

export const SelectableListRow = forwardRef<
  HTMLDivElement,
  SelectableListRowProps
>(
  (
    {
      value,
      disabled = false,
      auxiliary,
      indent = 0,
      className,
      children,
      onClick,
      onKeyDown,
      style,
      ...props
    },
    ref,
  ): ReactElement => {
    const context = useContext(Context);
    if (!context) {
      throw new Error(
        'SelectableListRow must be rendered inside SelectableList.',
      );
    }
    const isDisabled = disabled || context.disabled;
    return (
      <div
        {...props}
        ref={ref}
        role="option"
        tabIndex={-1}
        aria-selected={context.value === value}
        aria-disabled={isDisabled || undefined}
        data-lagrange-part="selectable-list-row"
        data-value={value}
        className={clsx(styles.row, className)}
        style={
          {
            ...style,
            '--lagrange-list-indent': Math.max(0, indent),
          } as CSSProperties
        }
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented && !isDisabled) {
            event.currentTarget.focus();
            context.select(value);
          }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (
            !event.defaultPrevented &&
            !isDisabled &&
            !event.nativeEvent.isComposing &&
            event.keyCode !== 229 &&
            (event.key === 'Enter' || event.key === ' ')
          ) {
            event.preventDefault();
            context.select(value);
          }
        }}
      >
        <span className={styles.label}>{children}</span>
        {auxiliary != null ? (
          <span className={styles.auxiliary}>{auxiliary}</span>
        ) : null}
      </div>
    );
  },
);
SelectableListRow.displayName = 'SelectableListRow';
