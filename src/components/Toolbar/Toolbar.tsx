import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react';
import { forwardRef, useCallback, useEffect, useRef } from 'react';
import clsx from 'clsx';

import * as styles from './Toolbar.css';

export type ToolbarAlign = 'start' | 'end' | 'between';
export type ToolbarBoundary = 'none' | 'weak' | 'boundary' | 'structural';

export type ToolbarProps = Omit<
  ComponentPropsWithoutRef<'div'>,
  'aria-label' | 'aria-labelledby' | 'children' | 'role'
> & {
  align?: ToolbarAlign;
  boundary?: ToolbarBoundary;
  children: ReactNode;
  label: string;
  wrap?: boolean;
  role?: 'group' | 'toolbar';
  density?: 'default' | 'compact';
  orientation?: 'horizontal' | 'vertical';
};

const COMPOSITE =
  'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]),textarea,select,[contenteditable="true"],fieldset,[role="radiogroup"],[role="listbox"],[role="tablist"],[role="grid"],[role="combobox"],[role="slider"],[role="spinbutton"]';

function isComposite(item: Element): boolean {
  return (
    item.matches(COMPOSITE) &&
    (!item.matches('fieldset') ||
      item.querySelector('input[type="radio"]') !== null)
  );
}

function closestComposite(item: Element | null): Element | null {
  for (let current = item; current; current = current.parentElement) {
    if (isComposite(current)) {
      return current;
    }
  }
  return null;
}

function restoreTabIndex(item: HTMLElement, value: string | null): void {
  if (value === null) {
    item.removeAttribute('tabindex');
  } else {
    item.setAttribute('tabindex', value);
  }
}

function getItems(root: HTMLDivElement): HTMLElement[] {
  return [
    ...root.querySelectorAll<HTMLElement>(
      `button,a[href],input:not([type="hidden"]),[tabindex],${COMPOSITE}`,
    ),
  ].filter((item) => {
    const ancestor = closestComposite(item.parentElement);
    return (
      (!item.matches('fieldset') || isComposite(item)) &&
      !item.matches(':disabled,[aria-disabled="true"]') &&
      !item.closest('[hidden],[inert]') &&
      (!ancestor || !root.contains(ancestor)) &&
      (!isComposite(item) || getFocusTarget(item) !== null) &&
      item.closest('[role="toolbar"]') === root
    );
  });
}

function getFocusTarget(item: HTMLElement): HTMLElement | null {
  if (!isComposite(item)) {
    return item;
  }
  return (
    item.querySelector<HTMLElement>(
      '[tabindex="0"]:not(:disabled):not([aria-disabled="true"]),input:checked:not(:disabled)',
    ) ??
    item.querySelector<HTMLElement>(
      'input:not(:disabled),button:not(:disabled)',
    ) ??
    (item.matches('input,textarea,select,[tabindex],[contenteditable="true"]')
      ? item
      : null)
  );
}

function focusItem(item: HTMLElement | undefined): void {
  if (item) {
    getFocusTarget(item)?.focus();
  }
}

export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(
  (
    {
      align = 'start',
      boundary = 'boundary',
      children,
      className,
      label,
      role = 'group',
      density = 'default',
      orientation = 'horizontal',
      onKeyDown,
      onFocus,
      wrap = true,
      ...props
    },
    ref,
  ): ReactElement => {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const originalTabIndices = useRef(new Map<HTMLElement, string | null>());
    const lastFocusedRef = useRef<HTMLElement | null>(null);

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

    function syncTabStops(root: HTMLDivElement): void {
      const items = getItems(root);
      const managed = new Set(items.filter((item) => !isComposite(item)));
      originalTabIndices.current.forEach((value, item) => {
        if (!managed.has(item)) {
          restoreTabIndex(item, value);
          originalTabIndices.current.delete(item);
        }
      });
      if (lastFocusedRef.current && !items.includes(lastFocusedRef.current)) {
        lastFocusedRef.current = null;
      }
      let group: HTMLElement[] = [];
      function updateGroup(): void {
        const active =
          group.find((item) => item === lastFocusedRef.current) ??
          group.find((item) => item.tabIndex === 0) ??
          group[0];
        group.forEach((item) => {
          if (!originalTabIndices.current.has(item)) {
            originalTabIndices.current.set(item, item.getAttribute('tabindex'));
          }
          item.tabIndex = item === active ? 0 : -1;
        });
        group = [];
      }
      items.forEach((item) => {
        if (isComposite(item)) {
          updateGroup();
        } else {
          group.push(item);
        }
      });
      updateGroup();
    }

    useEffect(() => {
      const root = rootRef.current;
      const originals = originalTabIndices.current;
      if (role !== 'toolbar' || !root) {
        return;
      }
      syncTabStops(root);
      const observer = new MutationObserver(() => syncTabStops(root));
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
          'disabled',
          'aria-disabled',
          'hidden',
          'inert',
          'type',
          'role',
          'contenteditable',
        ],
      });
      return () => {
        observer.disconnect();
        originals.forEach((value, item) => {
          restoreTabIndex(item, value);
        });
        originals.clear();
      };
    }, [role]);
    useEffect(() => {
      if (role === 'toolbar' && rootRef.current) {
        syncTabStops(rootRef.current);
      }
    });
    return (
      <div
        ref={setRootRef}
        {...props}
        aria-label={label}
        className={clsx(
          styles.toolbar,
          styles.density[density],
          styles.align[align],
          styles.boundary[boundary],
          wrap ? styles.wrap.true : styles.wrap.false,
          className,
        )}
        data-align={align}
        data-boundary={boundary}
        role={role}
        aria-orientation={role === 'toolbar' ? orientation : undefined}
        data-density={density}
        onFocus={(event) => {
          onFocus?.(event);
          if (role !== 'toolbar') {
            return;
          }
          const item = getItems(event.currentTarget).find((candidate) =>
            candidate.contains(event.target),
          );
          if (item) {
            lastFocusedRef.current = item;
            syncTabStops(event.currentTarget);
          }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (
            role !== 'toolbar' ||
            event.defaultPrevented ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.nativeEvent.isComposing ||
            event.keyCode === 229
          ) {
            return;
          }
          const target = event.target as HTMLElement;
          const composite = closestComposite(target);
          if (composite && event.currentTarget.contains(composite)) {
            return;
          }
          const items = getItems(event.currentTarget);
          const index = items.indexOf(target);
          if (index < 0) {
            return;
          }
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const forward =
            orientation === 'vertical'
              ? 'ArrowDown'
              : rtl
                ? 'ArrowLeft'
                : 'ArrowRight';
          const backward =
            orientation === 'vertical'
              ? 'ArrowUp'
              : rtl
                ? 'ArrowRight'
                : 'ArrowLeft';
          let next: number;
          switch (event.key) {
            case forward:
              next = (index + 1) % items.length;
              break;
            case backward:
              next = (index - 1 + items.length) % items.length;
              break;
            case 'Home':
              next = 0;
              break;
            case 'End':
              next = items.length - 1;
              break;
            default:
              return;
          }
          event.preventDefault();
          focusItem(items[next]);
        }}
      >
        {children}
      </div>
    );
  },
);

Toolbar.displayName = 'Toolbar';
