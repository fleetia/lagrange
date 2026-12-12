import type {
  ChangeEvent,
  ChangeEventHandler,
  ComponentPropsWithoutRef,
  FocusEvent,
  KeyboardEvent,
  ForwardedRef,
  ReactElement,
  ReactNode,
  Ref,
} from 'react';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';

import { joinIds, useFormFieldContext } from '../FormField/FormFieldContext';
import * as styles from './NumberField.css';

export type NumberFieldCommitDetails = {
  reason: 'step' | 'enter' | 'blur' | 'imperative';
};

export type NumberFieldCommitErrorDetails = {
  kind:
    | 'required'
    | 'format'
    | 'min'
    | 'max'
    | 'step'
    | 'negative'
    | 'validate';
};

export type NumberFieldHandle = {
  /** Returns false if a pending draft is rejected or editing is blocked. */
  commit: () => boolean;
  /** Discards a pending draft and internal error without moving focus. */
  cancel: () => void;
  hasDraft: () => boolean;
};

export type NumberFieldProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'defaultValue' | 'onChange' | 'prefix' | 'type' | 'value'
> & {
  allowNegative?: boolean;
  /** Draft controls for onCommit mode. The forwarded ref remains an HTMLInputElement. */
  commitRef?: Ref<NumberFieldHandle>;
  defaultValue?: string;
  formatOnBlur?: boolean;
  formatValue?: (rawValue: string) => string;
  isInvalid?: boolean;
  /** Receives the native input text, including unnormalized drafts in onCommit mode. */
  onChange?: ChangeEventHandler<HTMLInputElement>;
  /** Commits on blur or a non-composing Enter with pending edits. Opted-in steps commit immediately. Unedited Enter may submit the form. */
  onCommit?: (value: number | null, details: NumberFieldCommitDetails) => void;
  onCommitError?: (
    rawValue: string,
    message?: string,
    details?: NumberFieldCommitErrorDetails,
  ) => void;
  /** Validated draft in onCommit mode; null for invalid/empty/composing, undefined when the draft ends. */
  onDraftChange?: (value: number | null | undefined) => void;
  /** Normalized numeric text by default; verbatim draft text in onCommit mode. Rollback does not emit. */
  onRawValueChange?: (rawValue: string) => void;
  prefix?: ReactNode;
  /** Change this key to discard a pending commit draft without remounting the input. */
  resetKey?: string | number;
  /** Defaults to multiple. none keeps step as the keyboard increment only. */
  stepValidation?: 'multiple' | 'none';
  /** Enables keyboard stepping. Defaults to false regardless of role. */
  stepping?: boolean;
  suffix?: ReactNode;
  validate?: (value: number, raw: string) => string | undefined | null;
  value?: string;
};

function parseNumericValue(text: string): number | null {
  const trimmed = text.trim();
  const normalized = /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?(?:e[+-]?\d+)?$/i.test(
    trimmed,
  )
    ? trimmed.replaceAll(',', '')
    : trimmed;
  if (normalized === '') {
    return null;
  }
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)
    ? Number(normalized)
    : NaN;
}

function decimalParts(value: number): { digits: bigint; scale: number } {
  const [mantissa = '', exponent = '0'] = String(value).split('e');
  return {
    digits: BigInt(mantissa.replace('.', '')),
    scale: (mantissa.split('.')[1]?.length ?? 0) - Number(exponent),
  };
}

function scaleDecimals(...values: number[]): {
  digits: bigint[];
  scale: number;
} {
  const parts = values.map(decimalParts);
  const scale = Math.max(...parts.map((part) => part.scale));
  return {
    digits: parts.map(
      (part) => part.digits * 10n ** BigInt(scale - part.scale),
    ),
    scale,
  };
}

function addStep(value: number, step: number, multiplier: number): number {
  const {
    digits: [current = 0n, increment = 1n],
    scale,
  } = scaleDecimals(value, step);
  const sum = current + increment * BigInt(multiplier);
  return Number(`${sum}e${-scale}`);
}

function snapToStep(
  value: number,
  base: number,
  step: number,
  up: boolean,
): number {
  const {
    digits: [current = 0n, start = 0n, increment = 1n],
    scale,
  } = scaleDecimals(value, base, step);
  const offset = current - start;
  const remainder = offset % increment;
  const index =
    offset / increment +
    (up && remainder > 0n ? 1n : !up && remainder < 0n ? -1n : 0n);
  return Number(`${start + index * increment}e${-scale}`);
}

function finiteBoundary(
  value: number | string | undefined,
): number | undefined {
  return value !== undefined && Number.isFinite(Number(value))
    ? Number(value)
    : undefined;
}

function stepText(value: number): string {
  const { digits, scale } = decimalParts(value);
  if (scale <= 0) {
    return `${digits}${'0'.repeat(-scale)}`;
  }
  const sign = digits < 0n ? '-' : '';
  const unsigned = String(digits < 0n ? -digits : digits).padStart(
    scale + 1,
    '0',
  );
  return `${sign}${unsigned.slice(0, -scale)}.${unsigned.slice(-scale)}`;
}

function getRawNumericValue(
  inputValue: string,
  allowNegative: boolean,
): string {
  const compactValue = inputValue.replace(/[\s,]/g, '');
  const isNegative = allowNegative && compactValue.startsWith('-');
  const unsignedValue = compactValue.replaceAll('-', '');
  const hasDecimal = unsignedValue.includes('.');
  const [integerPart = '', ...fractionParts] = unsignedValue.split('.');
  const integerDigits = integerPart.replace(/\D/g, '');
  const fractionDigits = fractionParts.join('').replace(/\D/g, '');
  const sign = isNegative ? '-' : '';

  if (!integerDigits && !hasDecimal) {
    return sign;
  }

  return `${sign}${integerDigits}${hasDecimal ? `.${fractionDigits}` : ''}`;
}

function formatNumericValue(rawValue: string): string {
  if (!rawValue || rawValue === '-' || rawValue === '.' || rawValue === '-.') {
    return rawValue;
  }

  const isNegative = rawValue.startsWith('-');
  const unsignedValue = isNegative ? rawValue.slice(1) : rawValue;
  const [integerPart = '', fractionPart] = unsignedValue.split('.');
  const normalizedInteger = integerPart || '0';
  const groupedInteger = normalizedInteger.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ',',
  );
  const sign = isNegative ? '-' : '';
  const decimal = fractionPart === undefined ? '' : `.${fractionPart}`;

  return `${sign}${groupedInteger}${decimal}`;
}

function isStepAligned(value: number, base: number, step: number): boolean {
  if (!Number.isFinite(base)) {
    return true;
  }
  const {
    digits: [current = 0n, start = 0n, increment = 1n],
  } = scaleDecimals(value, base, step);
  return (current - start) % increment === 0n;
}

function assignRef<T>(ref: ForwardedRef<T>, value: T | null): void {
  if (typeof ref === 'function') {
    ref(value);
    return;
  }

  if (ref) {
    ref.current = value;
  }
}

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(
  (
    {
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      allowNegative = true,
      className,
      commitRef,
      defaultValue = '',
      disabled = false,
      form,
      formatOnBlur = true,
      formatValue = formatNumericValue,
      id,
      inputMode = 'decimal',
      isInvalid: invalidProp,
      name,
      min,
      max,
      step,
      onBlur,
      onChange,
      onCommit,
      onCommitError,
      onCompositionStart,
      onCompositionEnd,
      onDraftChange,
      onKeyDown,
      onFocus,
      onRawValueChange,
      prefix,
      readOnly = false,
      resetKey,
      required,
      role,
      stepValidation = 'multiple',
      stepping = false,
      suffix,
      value,
      validate,
      ...props
    },
    ref,
  ): ReactElement => {
    const fieldContext = useFormFieldContext();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [uncontrolledRawValue, setUncontrolledRawValue] = useState(() =>
      onCommit ? defaultValue : getRawNumericValue(defaultValue, allowNegative),
    );
    const [isFocused, setIsFocused] = useState(false);
    const [draft, setDraft] = useState<string | null>(null);
    const [steppedValue, setSteppedValue] = useState<string | null>(null);
    const [commitError, setCommitError] = useState(false);
    const hasCommitHandler = Boolean(onCommit);
    const [source, setSource] = useState({ value, hasCommitHandler, resetKey });
    if (
      source.hasCommitHandler !== hasCommitHandler ||
      (hasCommitHandler &&
        (source.value !== value || source.resetKey !== resetKey))
    ) {
      setSource({ value, hasCommitHandler, resetKey });
      setDraft(null);
      setSteppedValue(null);
      setCommitError(false);
    }
    const pendingDraftRef = useRef<{ text: string } | null>(null);
    const committedValueRef = useRef(value ?? defaultValue);
    const lastValidValueRef = useRef<number | null>(null);
    const lastDraftNotificationRef = useRef<number | null | undefined>(
      undefined,
    );
    const actionsRef = useRef<NumberFieldHandle | null>(null);
    const draftCallbackRef = useRef(onDraftChange);
    const composingRef = useRef(false);
    const mountedRef = useRef(false);
    const isControlled = value !== undefined;
    const sourceValue = isControlled ? value : uncontrolledRawValue;
    const rawValue = onCommit
      ? sourceValue
      : getRawNumericValue(sourceValue, allowNegative);
    const visibleRawValue = onCommit ? (steppedValue ?? rawValue) : rawValue;
    const sourceNumber = parseNumericValue(visibleRawValue);
    const displayRawValue =
      stepping &&
      onCommit &&
      /e/i.test(visibleRawValue) &&
      sourceNumber !== null &&
      Number.isFinite(sourceNumber)
        ? stepText(sourceNumber)
        : visibleRawValue;
    const displayValue =
      onCommit && draft !== null && isFocused
        ? draft
        : isFocused || !formatOnBlur
          ? displayRawValue
          : formatValue(displayRawValue);
    const ariaValue =
      onCommit && draft !== null && isFocused
        ? parseNumericValue(draft)
        : sourceNumber;
    const lower = finiteBoundary(min);
    const upper = finiteBoundary(max);
    const effectiveLower = allowNegative ? lower : Math.max(0, lower ?? 0);
    const isSpinbutton = stepping && role === 'spinbutton';
    const hasAriaError =
      ariaInvalid !== undefined &&
      ariaInvalid !== false &&
      ariaInvalid !== 'false';
    const isInvalid = Boolean(
      invalidProp || fieldContext?.isInvalid || hasAriaError || commitError,
    );
    const isRequired = fieldContext?.isRequired ?? required ?? false;
    const resolvedAriaRequired = fieldContext
      ? isRequired || undefined
      : isRequired || ariaRequired || undefined;
    const resolvedAriaInvalid =
      ariaInvalid === 'grammar' || ariaInvalid === 'spelling'
        ? ariaInvalid
        : isInvalid || undefined;
    const usesHiddenRawInput = Boolean(name && (formatOnBlur || onCommit));
    const setInputRef = useCallback(
      (node: HTMLInputElement | null): void => {
        inputRef.current = node;
        assignRef(ref, node);
      },
      [ref],
    );

    useLayoutEffect(() => {
      draftCallbackRef.current = onDraftChange;
    });

    useLayoutEffect(() => {
      pendingDraftRef.current = null;
      lastValidValueRef.current = null;
      if (lastDraftNotificationRef.current !== undefined) {
        lastDraftNotificationRef.current = undefined;
        draftCallbackRef.current?.(undefined);
      }
    }, [value, hasCommitHandler, resetKey]);

    useLayoutEffect(() => {
      committedValueRef.current = value ?? uncontrolledRawValue;
      const number = parseNumericValue(rawValue);
      if (number !== null && Number.isFinite(number)) {
        lastValidValueRef.current = number;
      }
    }, [value, uncontrolledRawValue, rawValue, hasCommitHandler, resetKey]);

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        queueMicrotask(() => {
          if (
            !mountedRef.current &&
            lastDraftNotificationRef.current !== undefined
          ) {
            lastDraftNotificationRef.current = undefined;
            draftCallbackRef.current?.(undefined);
          }
        });
      };
    }, []);

    useEffect(() => {
      const formElement = inputRef.current?.form;

      if (isControlled || !formElement) {
        return undefined;
      }

      function handleReset(event: Event): void {
        queueMicrotask(() => {
          if (event.defaultPrevented || !inputRef.current) {
            return;
          }

          setUncontrolledRawValue(
            hasCommitHandler
              ? defaultValue
              : getRawNumericValue(defaultValue, allowNegative),
          );
          setDraft(null);
          setSteppedValue(null);
          setCommitError(false);
          pendingDraftRef.current = null;
          committedValueRef.current = defaultValue;
          const number = parseNumericValue(defaultValue);
          lastValidValueRef.current =
            number !== null && Number.isFinite(number) ? number : null;
          composingRef.current = false;
          if (lastDraftNotificationRef.current !== undefined) {
            lastDraftNotificationRef.current = undefined;
            draftCallbackRef.current?.(undefined);
          }
        });
      }

      formElement.addEventListener('reset', handleReset);

      return () => formElement.removeEventListener('reset', handleReset);
    }, [allowNegative, defaultValue, form, isControlled, hasCommitHandler]);

    function emitDraft(number: number | null | undefined): void {
      if (Object.is(lastDraftNotificationRef.current, number)) {
        return;
      }
      lastDraftNotificationRef.current = number;
      onDraftChange?.(number);
    }

    function finishDraft(): void {
      pendingDraftRef.current = null;
      setDraft(null);
      emitDraft(undefined);
    }

    function handleChange(event: ChangeEvent<HTMLInputElement>): void {
      const nextRawValue = onCommit
        ? event.currentTarget.value
        : getRawNumericValue(event.currentTarget.value, allowNegative);
      const pending = { text: nextRawValue };
      setCommitError(false);
      if (onCommit) {
        setDraft(nextRawValue);
        pendingDraftRef.current = pending;
      }
      if (!isControlled && !onCommit) {
        setUncontrolledRawValue(nextRawValue);
      }
      onRawValueChange?.(nextRawValue);
      onChange?.(event);
      if (pendingDraftRef.current === pending) {
        notifyDraft(nextRawValue);
      }
    }

    function handleFocus(event: FocusEvent<HTMLInputElement>): void {
      setIsFocused(true);
      if (onCommit && !pendingDraftRef.current) {
        committedValueRef.current = rawValue;
        const number = parseNumericValue(rawValue);
        lastValidValueRef.current =
          number !== null && Number.isFinite(number) ? number : null;
        setDraft(rawValue);
        setSteppedValue(null);
      }
      onFocus?.(event);
    }

    function handleBlur(event: FocusEvent<HTMLInputElement>): void {
      composingRef.current = false;
      onBlur?.(event);
      if (!event.defaultPrevented && onCommit) {
        commit('blur');
      }
      setIsFocused(false);
      finishDraft();
      setCommitError(false);
    }

    function validationError(
      text: string,
      number: number | null,
    ): (NumberFieldCommitErrorDetails & { message?: string }) | undefined {
      if (number === null) {
        return isRequired ? { kind: 'required' } : undefined;
      }
      if (!Number.isFinite(number)) {
        return { kind: 'format' };
      }
      if (!allowNegative && number < 0) {
        return { kind: 'negative' };
      }
      if (min !== undefined && number < Number(min)) {
        return { kind: 'min' };
      }
      if (max !== undefined && number > Number(max)) {
        return { kind: 'max' };
      }
      const stepSize = Number(step);
      if (
        stepValidation === 'multiple' &&
        stepSize > 0 &&
        Number.isFinite(stepSize) &&
        !isStepAligned(number, Number(min ?? 0), stepSize)
      ) {
        return { kind: 'step' };
      }
      const message = validate?.(number, text);
      return typeof message === 'string'
        ? { kind: 'validate', message }
        : undefined;
    }

    function notifyDraft(text: string): void {
      if (!onCommit || !onDraftChange) {
        return;
      }
      const number = parseNumericValue(text);
      emitDraft(
        composingRef.current || validationError(text, number) ? null : number,
      );
    }

    function isEditingBlocked(): boolean {
      const input = inputRef.current;
      if (
        disabled ||
        readOnly ||
        composingRef.current ||
        input?.matches(':disabled')
      ) {
        return true;
      }
      for (
        let ancestor = input?.parentElement;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        if (ancestor.matches('fieldset[disabled]')) {
          const legend = [...ancestor.children].find(
            (child) => child.tagName === 'LEGEND',
          );
          if (!legend?.contains(input)) {
            return true;
          }
        }
      }
      return false;
    }

    function commit(reason: NumberFieldCommitDetails['reason']): boolean {
      const pending = pendingDraftRef.current;
      if (!onCommit || !pending) {
        return true;
      }
      if (reason === 'imperative' && isEditingBlocked()) {
        return false;
      }
      const { text } = pending;
      const number = parseNumericValue(text);
      let error: ReturnType<typeof validationError>;
      try {
        error = validationError(text, number);
      } catch (error) {
        if (reason === 'step') {
          finishDraft();
          setCommitError(false);
        }
        throw error;
      }
      if (error) {
        finishDraft();
        setDraft(committedValueRef.current);
        setCommitError(reason !== 'step');
        onCommitError?.(text, error.message, { kind: error.kind });
        return false;
      }
      const next =
        number === null
          ? ''
          : reason === 'step'
            ? stepText(number)
            : String(number);
      if (!isControlled) {
        setUncontrolledRawValue(next);
      }
      committedValueRef.current = next;
      if (number !== null) {
        lastValidValueRef.current = number;
      }
      pendingDraftRef.current = null;
      setDraft(null);
      setSteppedValue(reason === 'step' ? next : null);
      setCommitError(false);
      emitDraft(undefined);
      onCommit(number, { reason });
      return true;
    }

    useLayoutEffect(() => {
      actionsRef.current = {
        commit: () => commit('imperative'),
        cancel: () => {
          finishDraft();
          setSteppedValue(null);
          setCommitError(false);
        },
        hasDraft: () => pendingDraftRef.current !== null,
      };
      return () => {
        actionsRef.current = null;
      };
    });
    const [handle] = useState<NumberFieldHandle>(() => ({
      commit: () => actionsRef.current?.commit() ?? false,
      cancel: () => actionsRef.current?.cancel(),
      hasDraft: () => actionsRef.current?.hasDraft() ?? false,
    }));
    useImperativeHandle(commitRef, () => handle, [handle]);

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        event.nativeEvent.isComposing ||
        event.keyCode === 229
      ) {
        return;
      }
      if (event.key === 'Enter') {
        if (onCommit && pendingDraftRef.current) {
          event.preventDefault();
          commit('enter');
        }
        return;
      }
      if (
        !stepping ||
        isEditingBlocked() ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return;
      }
      const stepSize = Number(step);
      const increment =
        Number.isFinite(stepSize) && stepSize > 0 ? stepSize : 1;
      const hasStepGrid =
        stepValidation === 'multiple' &&
        Number.isFinite(stepSize) &&
        stepSize > 0;
      const parsed = parseNumericValue(event.currentTarget.value);
      const current =
        parsed !== null && Number.isFinite(parsed)
          ? parsed
          : (lastValidValueRef.current ?? effectiveLower ?? 0);
      const base = lower ?? 0;
      let next: number;
      let direction = 0;
      switch (event.key) {
        case 'ArrowUp':
        case 'ArrowDown':
        case 'PageUp':
        case 'PageDown': {
          direction =
            event.key === 'ArrowUp' || event.key === 'PageUp' ? 1 : -1;
          const multiplier = event.key.startsWith('Page') ? 10 : 1;
          const aligned = hasStepGrid
            ? snapToStep(current, base, increment, direction > 0)
            : current;
          const count = multiplier - (aligned !== current ? 1 : 0);
          next = addStep(aligned, increment, direction * count);
          break;
        }
        case 'Home':
          if (lower === undefined) {
            return;
          }
          next = effectiveLower ?? lower;
          break;
        case 'End':
          if (upper === undefined) {
            return;
          }
          next = upper;
          break;
        default:
          return;
      }
      if (effectiveLower !== undefined && next < effectiveLower) {
        next = effectiveLower;
      }
      if (upper !== undefined && next > upper) {
        next = upper;
      }
      if (hasStepGrid) {
        if (effectiveLower !== undefined && next === effectiveLower) {
          next = snapToStep(next, base, increment, true);
        }
        if (upper !== undefined && next === upper) {
          next = snapToStep(next, base, increment, false);
        }
      }
      if (
        !Number.isFinite(next) ||
        next === parsed ||
        (direction > 0 && next <= current) ||
        (direction < 0 && next >= current) ||
        (effectiveLower !== undefined && next < effectiveLower) ||
        (upper !== undefined && next > upper) ||
        (hasStepGrid && !isStepAligned(next, base, increment))
      ) {
        return;
      }
      const text = stepText(next);
      if (onCommit) {
        pendingDraftRef.current = { text };
        if (commit('step')) {
          event.preventDefault();
          onRawValueChange?.(text);
        }
      } else {
        event.preventDefault();
        const input = event.currentTarget;
        const setter = Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(input),
          'value',
        )?.set;
        setter?.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    return (
      <span
        className={clsx(styles.field, className)}
        data-disabled={disabled || undefined}
        data-invalid={isInvalid || undefined}
        data-commit={hasCommitHandler || undefined}
      >
        {prefix ? (
          <span aria-hidden="true" className={styles.affix}>
            {prefix}
          </span>
        ) : null}
        <input
          ref={setInputRef}
          aria-describedby={joinIds(fieldContext?.describedBy, ariaDescribedBy)}
          aria-invalid={resolvedAriaInvalid}
          aria-required={resolvedAriaRequired}
          className={styles.input}
          data-invalid={isInvalid || undefined}
          data-commit={hasCommitHandler || undefined}
          disabled={disabled}
          form={form}
          id={fieldContext?.controlId ?? id}
          inputMode={inputMode}
          readOnly={readOnly}
          role={role}
          aria-valuenow={
            isSpinbutton && ariaValue !== null && Number.isFinite(ariaValue)
              ? ariaValue
              : undefined
          }
          aria-valuemin={isSpinbutton ? effectiveLower : undefined}
          aria-valuemax={isSpinbutton ? upper : undefined}
          aria-valuetext={
            isSpinbutton && ariaValue !== null && Number.isFinite(ariaValue)
              ? `${stepText(ariaValue)}${suffix && (typeof suffix === 'string' || typeof suffix === 'number') ? ` ${suffix}` : ''}`
              : undefined
          }
          min={min}
          max={max}
          step={step}
          onKeyDown={handleKeyDown}
          name={usesHiddenRawInput ? undefined : name}
          onBlur={handleBlur}
          onChange={handleChange}
          onFocus={handleFocus}
          onCompositionStart={(event) => {
            composingRef.current = true;
            if (pendingDraftRef.current) {
              notifyDraft(pendingDraftRef.current.text);
            }
            onCompositionStart?.(event);
          }}
          onCompositionEnd={(event) => {
            composingRef.current = false;
            onCompositionEnd?.(event);
            if (pendingDraftRef.current) {
              notifyDraft(pendingDraftRef.current.text);
            }
          }}
          required={isRequired}
          type="text"
          value={displayValue}
          {...props}
        />
        {suffix ? (
          <span aria-hidden="true" className={styles.affix}>
            {suffix}
          </span>
        ) : null}
        {usesHiddenRawInput ? (
          <input
            disabled={disabled}
            form={form}
            name={name}
            type="hidden"
            value={rawValue}
          />
        ) : null}
      </span>
    );
  },
);

NumberField.displayName = 'NumberField';
