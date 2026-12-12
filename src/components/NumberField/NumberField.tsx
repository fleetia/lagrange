import type {
  ChangeEvent,
  ChangeEventHandler,
  ComponentPropsWithoutRef,
  FocusEvent,
  KeyboardEvent,
  ForwardedRef,
  ReactElement,
  ReactNode,
} from 'react';
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

import { joinIds, useFormFieldContext } from '../FormField/FormFieldContext';
import * as styles from './NumberField.css';

export type NumberFieldProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'defaultValue' | 'onChange' | 'prefix' | 'type' | 'value'
> & {
  allowNegative?: boolean;
  defaultValue?: string;
  formatOnBlur?: boolean;
  formatValue?: (rawValue: string) => string;
  isInvalid?: boolean;
  /** Receives the native input text, including unnormalized drafts in onCommit mode. */
  onChange?: ChangeEventHandler<HTMLInputElement>;
  /** Commits on blur or a non-composing Enter with pending edits. Unedited Enter may submit the form. */
  onCommit?: (value: number | null) => void;
  onCommitError?: (rawValue: string, message?: string) => void;
  /** Normalized numeric text by default; verbatim draft text in onCommit mode. Rollback does not emit. */
  onRawValueChange?: (rawValue: string) => void;
  prefix?: ReactNode;
  /** Change this key to discard a pending commit draft without remounting the input. */
  resetKey?: string | number;
  suffix?: ReactNode;
  validate?: (value: number, raw: string) => string | undefined | null;
  value?: string;
};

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
  const parts = [value, base, step].map((number) => {
    const [mantissa = '', exponent = '0'] = String(number).split('e');
    const fractionLength = mantissa.split('.')[1]?.length ?? 0;
    return {
      digits: BigInt(mantissa.replace('.', '')),
      scale: fractionLength - Number(exponent),
    };
  });
  const scale = Math.max(...parts.map((part) => part.scale));
  const [current = 0n, start = 0n, increment = 1n] = parts.map(
    (part) => part.digits * 10n ** BigInt(scale - part.scale),
  );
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
      onKeyDown,
      onFocus,
      onRawValueChange,
      prefix,
      resetKey,
      required,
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
      setCommitError(false);
    }
    const committedValueRef = useRef(value ?? defaultValue);
    const hasPendingCommitRef = useRef(false);
    const isControlled = value !== undefined;
    const sourceValue = isControlled ? value : uncontrolledRawValue;
    const rawValue = onCommit
      ? sourceValue
      : getRawNumericValue(sourceValue, allowNegative);
    const displayValue =
      onCommit && draft !== null && isFocused
        ? draft
        : isFocused || !formatOnBlur
          ? rawValue
          : formatValue(rawValue);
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

    useEffect(() => {
      if (hasCommitHandler) {
        committedValueRef.current = value ?? uncontrolledRawValue;
        hasPendingCommitRef.current = false;
      }
    }, [value, hasCommitHandler, uncontrolledRawValue, resetKey]);

    useEffect(() => {
      const formElement = inputRef.current?.form;

      if (isControlled || !formElement) {
        return undefined;
      }

      function handleReset(event: Event): void {
        queueMicrotask(() => {
          if (event.defaultPrevented) {
            return;
          }

          setUncontrolledRawValue(
            hasCommitHandler
              ? defaultValue
              : getRawNumericValue(defaultValue, allowNegative),
          );
          setDraft(null);
          setCommitError(false);
          committedValueRef.current = defaultValue;
          hasPendingCommitRef.current = false;
        });
      }

      formElement.addEventListener('reset', handleReset);

      return () => formElement.removeEventListener('reset', handleReset);
    }, [allowNegative, defaultValue, form, isControlled, hasCommitHandler]);

    function handleChange(event: ChangeEvent<HTMLInputElement>): void {
      const nextRawValue = onCommit
        ? event.currentTarget.value
        : getRawNumericValue(event.currentTarget.value, allowNegative);
      setCommitError(false);
      if (onCommit) {
        setDraft(nextRawValue);
        hasPendingCommitRef.current = true;
      }

      if (!isControlled && !onCommit) {
        setUncontrolledRawValue(nextRawValue);
      }

      onRawValueChange?.(nextRawValue);
      onChange?.(event);
    }

    function handleFocus(event: FocusEvent<HTMLInputElement>): void {
      setIsFocused(true);
      if (onCommit && !hasPendingCommitRef.current) {
        committedValueRef.current = rawValue;
        setDraft(rawValue);
      }
      onFocus?.(event);
    }

    function handleBlur(event: FocusEvent<HTMLInputElement>): void {
      onBlur?.(event);
      if (!event.defaultPrevented && onCommit) {
        commit(event.currentTarget.value);
      }
      setIsFocused(false);
      setDraft(null);
      setCommitError(false);
      hasPendingCommitRef.current = false;
    }

    function commit(text: string): void {
      if (!onCommit) {
        return;
      }
      if (!hasPendingCommitRef.current) {
        setDraft(null);
        return;
      }
      const trimmed = text.trim();
      const normalized =
        /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?(?:e[+-]?\d+)?$/i.test(trimmed)
          ? trimmed.replaceAll(',', '')
          : trimmed;
      const empty = normalized === '';
      const number = Number(normalized);
      const stepSize =
        step === undefined || step === 'any' ? undefined : Number(step);
      const invalid = empty
        ? isRequired
        : !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized) ||
          !Number.isFinite(number) ||
          (!allowNegative && number < 0) ||
          (min !== undefined && number < Number(min)) ||
          (max !== undefined && number > Number(max)) ||
          (stepSize !== undefined &&
            stepSize > 0 &&
            Number.isFinite(stepSize) &&
            !isStepAligned(number, Number(min ?? 0), stepSize));
      const message = !invalid && !empty ? validate?.(number, text) : undefined;
      hasPendingCommitRef.current = false;
      if (invalid || typeof message === 'string') {
        setCommitError(true);
        setDraft(committedValueRef.current);
        if (typeof message === 'string') {
          onCommitError?.(text, message);
        } else {
          onCommitError?.(text);
        }
        return;
      }
      const next = empty ? '' : String(number);
      committedValueRef.current = next;
      if (!isControlled) {
        setUncontrolledRawValue(next);
      }
      setDraft(null);
      onCommit(empty ? null : number);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        event.key !== 'Enter' ||
        event.nativeEvent.isComposing ||
        event.keyCode === 229 ||
        !onCommit ||
        !hasPendingCommitRef.current
      ) {
        return;
      }
      event.preventDefault();
      commit(event.currentTarget.value);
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
          min={min}
          max={max}
          step={step}
          onKeyDown={handleKeyDown}
          name={usesHiddenRawInput ? undefined : name}
          onBlur={handleBlur}
          onChange={handleChange}
          onFocus={handleFocus}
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
