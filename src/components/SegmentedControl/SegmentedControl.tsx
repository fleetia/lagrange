import type {
  ComponentPropsWithoutRef,
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  ReactNode,
} from 'react';
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';

import * as styles from './SegmentedControl.css';

export type SegmentedControlSize = 'compact' | 'default';

type SegmentedControlContextValue = {
  disabled: boolean;
  fill: boolean;
  onValueChange: (value: string) => void;
  size: SegmentedControlSize;
  tabStopValue?: string;
  value?: string;
};

const SegmentedControlContext =
  createContext<SegmentedControlContextValue | null>(null);

const ENABLED_SEGMENT_SELECTOR = '[role="radio"]:not(:disabled)';

export type SegmentedControlProps = Omit<
  ComponentPropsWithoutRef<'div'>,
  'defaultValue' | 'onChange' | 'role'
> & {
  children: ReactNode;
  defaultValue?: string;
  disabled?: boolean;
  fill?: boolean;
  onValueChange?: (value: string) => void;
  notifyOnReselect?: boolean;
  size?: SegmentedControlSize;
  value?: string;
};

export const SegmentedControl = forwardRef<
  HTMLDivElement,
  SegmentedControlProps
>(
  (
    {
      children,
      className,
      defaultValue,
      disabled = false,
      fill = false,
      onValueChange,
      notifyOnReselect = false,
      size = 'default',
      value,
      ...props
    },
    ref,
  ): ReactElement => {
    const [internalValue, setInternalValue] = useState(defaultValue);
    const [fallbackTabStop, setFallbackTabStop] = useState<string>();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const isControlled = value !== undefined;
    const selectedValue = isControlled ? value : internalValue;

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

    const updateValue = useCallback(
      (nextValue: string): void => {
        if (!isControlled) {
          setInternalValue(nextValue);
        }

        if (notifyOnReselect || nextValue !== selectedValue) {
          onValueChange?.(nextValue);
        }
      },
      [isControlled, notifyOnReselect, onValueChange, selectedValue],
    );

    useEffect(() => {
      const enabledSegments = [
        ...(rootRef.current?.querySelectorAll<HTMLButtonElement>(
          ENABLED_SEGMENT_SELECTOR,
        ) ?? []),
      ];
      const hasEnabledSelection = enabledSegments.some(
        (segment) => segment.dataset.segmentValue === selectedValue,
      );

      setFallbackTabStop(
        hasEnabledSelection
          ? undefined
          : enabledSegments[0]?.dataset.segmentValue,
      );
    }, [children, disabled, selectedValue]);

    const contextValue = useMemo<SegmentedControlContextValue>(
      () => ({
        disabled,
        fill,
        onValueChange: updateValue,
        size,
        tabStopValue: fallbackTabStop ?? selectedValue,
        value: selectedValue,
      }),
      [disabled, fallbackTabStop, fill, selectedValue, size, updateValue],
    );

    return (
      <SegmentedControlContext.Provider value={contextValue}>
        <div
          {...props}
          ref={setRootRef}
          aria-disabled={disabled || undefined}
          className={clsx(styles.root, fill && styles.fill, className)}
          data-disabled={disabled || undefined}
          data-size={size}
          role="radiogroup"
        >
          {children}
        </div>
      </SegmentedControlContext.Provider>
    );
  },
);

SegmentedControl.displayName = 'SegmentedControl';

export type SegmentProps = Omit<
  ComponentPropsWithoutRef<'button'>,
  'aria-checked' | 'children' | 'role' | 'tabIndex' | 'type' | 'value'
> & {
  children: ReactNode;
  count?: ReactNode;
  value: string;
};

function getNextIndex(key: string, index: number, length: number): number {
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (index + 1) % length;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (index - 1 + length) % length;
    case 'Home':
      return 0;
    case 'End':
      return length - 1;
    default:
      return -1;
  }
}

export const Segment = forwardRef<HTMLButtonElement, SegmentProps>(
  (
    {
      children,
      className,
      count,
      disabled = false,
      onClick,
      onKeyDown,
      value,
      ...props
    },
    ref,
  ): ReactElement => {
    const context = useContext(SegmentedControlContext);

    if (!context) {
      throw new Error('Segment must be rendered inside SegmentedControl.');
    }

    const isChecked = context.value === value;
    const isDisabled = context.disabled || disabled;

    function handleClick(event: MouseEvent<HTMLButtonElement>): void {
      onClick?.(event);

      if (!event.defaultPrevented) {
        context?.onValueChange(value);
      }
    }

    function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
      onKeyDown?.(event);

      if (event.defaultPrevented) {
        return;
      }

      const group = event.currentTarget.closest('[role="radiogroup"]');

      if (!(group instanceof HTMLElement)) {
        return;
      }

      const enabledSegments = [
        ...group.querySelectorAll<HTMLButtonElement>(ENABLED_SEGMENT_SELECTOR),
      ];
      const currentIndex = enabledSegments.indexOf(event.currentTarget);
      const nextIndex = getNextIndex(
        event.key,
        currentIndex,
        enabledSegments.length,
      );
      const nextSegment = enabledSegments[nextIndex];
      const nextValue = nextSegment?.dataset.segmentValue;

      if (currentIndex < 0 || !nextSegment || nextValue === undefined) {
        return;
      }

      event.preventDefault();
      nextSegment.focus();
      context?.onValueChange(nextValue);
    }

    return (
      <button
        {...props}
        ref={ref}
        aria-checked={isChecked}
        className={clsx(
          styles.segment,
          styles.segmentSize[context.size],
          context.fill && styles.fillSegment,
          className,
        )}
        data-segment-value={value}
        disabled={isDisabled}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        role="radio"
        tabIndex={context.tabStopValue === value ? 0 : -1}
        type="button"
      >
        <span className={styles.label}>{children}</span>
        {count !== undefined ? (
          <span className={styles.count}>{count}</span>
        ) : null}
      </button>
    );
  },
);

Segment.displayName = 'Segment';
