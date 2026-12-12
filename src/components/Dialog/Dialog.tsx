import type {
  ComponentPropsWithoutRef,
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  ReactNode,
  RefObject,
  SyntheticEvent,
} from 'react';
import { forwardRef, useEffect, useId, useRef } from 'react';
import clsx from 'clsx';

import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Heading } from '../Typography/Typography';
import { useBodyScrollLock } from './useBodyScrollLock';
import * as styles from './Dialog.css';

export type DialogReturnFocus =
  | HTMLElement
  | RefObject<HTMLElement | null>
  | (() => HTMLElement | null);

export type DialogSize = 'small' | 'medium' | 'large';

export type DialogProps = Omit<
  ComponentPropsWithoutRef<'dialog'>,
  'children' | 'open' | 'title'
> & {
  children: ReactNode;
  bodyPadding?: 'default' | 'none';
  closeLabel?: string;
  closeOnEscape?: boolean;
  closeOnBackdropClick?: boolean;
  showCloseButton?: boolean;
  returnFocus?: DialogReturnFocus;
  returnFocusOptions?: FocusOptions;
  position?: 'center' | 'top';
  footer?: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  size?: DialogSize;
  title: ReactNode;
};

function showDialog(dialog: HTMLDialogElement): void {
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
    return;
  }

  dialog.setAttribute('open', '');
}

function closeDialog(
  dialog: HTMLDialogElement,
  pendingCloseEvents: { current: number },
): void {
  if (typeof dialog.close === 'function') {
    pendingCloseEvents.current += 1;
    dialog.close();
    return;
  }

  dialog.removeAttribute('open');
}

function restoreFocus(
  target: DialogReturnFocus | undefined,
  fallback: HTMLElement | null,
  options: FocusOptions | undefined,
): void {
  const element = typeof target === 'function' ? target() : target;
  const resolved = element && 'current' in element ? element.current : element;
  for (const candidate of [resolved, fallback]) {
    if (
      candidate?.isConnected &&
      !candidate.closest('[inert],[hidden]') &&
      !candidate.matches(':disabled,[aria-disabled="true"]')
    ) {
      if (options === undefined) {
        candidate.focus();
      } else {
        candidate.focus(options);
      }
      if (document.activeElement === candidate) {
        return;
      }
    }
  }
}

export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(
  (
    {
      'aria-labelledby': ariaLabelledBy,
      children,
      className,
      bodyPadding = 'default',
      closeLabel = 'Close dialog',
      closeOnEscape = true,
      closeOnBackdropClick = true,
      showCloseButton = true,
      returnFocus,
      returnFocusOptions,
      position = 'center',
      footer,
      initialFocusRef,
      isOpen,
      onCancel,
      onClick,
      onClose,
      onBlurCapture,
      onFocusCapture,
      onKeyUpCapture,
      onCompositionStart,
      onCompositionEnd,
      onKeyDownCapture,
      onKeyDown,
      onOpenChange,
      size = 'medium',
      title,
      ...props
    },
    ref,
  ): ReactElement => {
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const pendingCloseEventsRef = useRef(0);
    const previouslyFocusedRef = useRef<HTMLElement | null>(null);
    const wasOpenRef = useRef(false);
    const composingRef = useRef<HTMLElement | null>(null);
    const blockedEscapeRef = useRef(false);
    const returnFocusRef = useRef(returnFocus);
    const returnFocusOptionsRef = useRef(returnFocusOptions);

    useEffect(() => {
      returnFocusRef.current = returnFocus;
      returnFocusOptionsRef.current = returnFocusOptions;
    }, [returnFocus, returnFocusOptions]);
    const titleId = `lagrange-dialog-${useId()}-title`;

    useBodyScrollLock(dialogRef, isOpen);

    function setDialogRef(node: HTMLDialogElement | null): void {
      dialogRef.current = node;

      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    }

    useEffect(() => {
      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      if (isOpen) {
        if (!wasOpenRef.current) {
          previouslyFocusedRef.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
        }

        if (!dialog.open) {
          showDialog(dialog);
        }

        wasOpenRef.current = true;
        initialFocusRef?.current?.focus();
        return;
      }

      if (dialog.open) {
        closeDialog(dialog, pendingCloseEventsRef);
      }

      if (wasOpenRef.current) {
        restoreFocus(
          returnFocusRef.current,
          previouslyFocusedRef.current,
          returnFocusOptionsRef.current,
        );
      }

      wasOpenRef.current = false;
      composingRef.current = null;
      blockedEscapeRef.current = false;
    }, [initialFocusRef, isOpen]);

    useEffect(() => {
      const dialog = dialogRef.current;
      return (): void => {
        if (dialog?.open) {
          closeDialog(dialog, pendingCloseEventsRef);
        }

        if (wasOpenRef.current) {
          restoreFocus(
            returnFocusRef.current,
            previouslyFocusedRef.current,
            returnFocusOptionsRef.current,
          );
        }

        wasOpenRef.current = false;
      };
    }, []);

    function handleCancel(event: SyntheticEvent<HTMLDialogElement>): void {
      onCancel?.(event);
      const wasCancelled = event.defaultPrevented;
      if (composingRef.current && !composingRef.current.isConnected) {
        composingRef.current = null;
        blockedEscapeRef.current = false;
      }

      event.preventDefault();

      if (
        !wasCancelled &&
        closeOnEscape &&
        !composingRef.current &&
        !blockedEscapeRef.current
      ) {
        onOpenChange(false);
      }
    }

    function handleClick(event: MouseEvent<HTMLDialogElement>): void {
      onClick?.(event);

      if (
        closeOnBackdropClick &&
        !event.defaultPrevented &&
        event.target === event.currentTarget
      ) {
        onOpenChange(false);
      }
    }

    function handleKeyDownCapture(
      event: KeyboardEvent<HTMLDialogElement>,
    ): void {
      onKeyDownCapture?.(event);
      if (
        composingRef.current !== event.target ||
        !composingRef.current?.isConnected
      ) {
        composingRef.current = null;
      }
      blockedEscapeRef.current =
        event.key === 'Escape' &&
        (composingRef.current !== null ||
          event.nativeEvent.isComposing ||
          event.keyCode === 229);
      if (blockedEscapeRef.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    function handleClose(event: SyntheticEvent<HTMLDialogElement>): void {
      onClose?.(event);

      if (pendingCloseEventsRef.current > 0) {
        pendingCloseEventsRef.current -= 1;
        return;
      }

      if (isOpen) {
        onOpenChange(false);
      }
    }

    return (
      <dialog
        {...props}
        ref={setDialogRef}
        aria-labelledby={ariaLabelledBy ?? titleId}
        aria-modal="true"
        className={clsx(styles.dialog, styles.size[size], className)}
        data-size={size}
        data-position={position}
        onCompositionStart={(event) => {
          composingRef.current = event.target as HTMLElement;
          onCompositionStart?.(event);
        }}
        onCompositionEnd={(event) => {
          composingRef.current = null;
          blockedEscapeRef.current = false;
          onCompositionEnd?.(event);
        }}
        onBlurCapture={(event) => {
          composingRef.current = null;
          blockedEscapeRef.current = false;
          onBlurCapture?.(event);
        }}
        onFocusCapture={(event) => {
          if (composingRef.current !== event.target) {
            composingRef.current = null;
            blockedEscapeRef.current = false;
          }
          onFocusCapture?.(event);
        }}
        onKeyUpCapture={(event) => {
          blockedEscapeRef.current = false;
          onKeyUpCapture?.(event);
        }}
        onKeyDownCapture={handleKeyDownCapture}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key === 'Escape' && !closeOnEscape) {
            event.preventDefault();
          }
        }}
        onCancel={handleCancel}
        onClick={handleClick}
        onClose={handleClose}
      >
        <div className={styles.frame}>
          <header className={styles.header}>
            <Heading
              className={styles.title}
              id={titleId}
              level={2}
              variant="subsection"
            >
              {title}
            </Heading>
            {showCloseButton ? (
              <IconButton
                label={closeLabel}
                onClick={() => onOpenChange(false)}
                size="compact"
                variant="quiet"
              >
                <Icon size="sm" viewBox="0 0 16 16">
                  <path d="M3 3l10 10M13 3L3 13" />
                </Icon>
              </IconButton>
            ) : null}
          </header>
          <div className={styles.body} data-padding={bodyPadding}>
            {children}
          </div>
          {footer ? <footer className={styles.footer}>{footer}</footer> : null}
        </div>
      </dialog>
    );
  },
);

Dialog.displayName = 'Dialog';
