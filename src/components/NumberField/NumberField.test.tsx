import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLayoutEffect, useRef, useState, type ReactElement } from 'react';

import { FormField } from '../FormField/FormField';
import { NumberField } from './NumberField';

afterEach(cleanup);

it.each(['Enter', 'blur'])(
  'preserves 1.0 DOM commits after input without focus on %s',
  (action) => {
    const commit = vi.fn();
    render(<NumberField defaultValue="1200" onCommit={commit} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.input(input, { target: { value: '14' } });
    expect(input.value).toBe('1,200');
    if (action === 'blur') {
      fireEvent.blur(input);
    } else {
      fireEvent.keyDown(input, { key: 'Enter' });
    }
    expect(commit).toHaveBeenCalledExactlyOnceWith(1200, {
      reason: action === 'blur' ? 'blur' : 'enter',
    });
    expect(input.value).toBe('1,200');
  },
);

it.each(['Enter', 'blur'])(
  'preserves 1.0 DOM commits when the visible value changes after the last input on %s',
  (action) => {
    const commit = vi.fn();
    render(<NumberField defaultValue="12" onCommit={commit} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    input.value = '16';
    if (action === 'blur') {
      fireEvent.blur(input);
    } else {
      fireEvent.keyDown(input, { key: 'Enter' });
    }
    expect(commit).toHaveBeenCalledExactlyOnceWith(16, {
      reason: action === 'blur' ? 'blur' : 'enter',
    });
    expect(input.value).toBe('16');
  },
);

it('preserves 1.0 pending edits until passive effects after a prop change', () => {
  const commit = vi.fn();
  function Parent({ value }: { value: string }): ReactElement {
    const input = useRef<HTMLInputElement>(null);
    useLayoutEffect(() => {
      if (value === '20') {
        input.current?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
        );
      }
    }, [value]);
    return <NumberField ref={input} value={value} onCommit={commit} />;
  }
  const { rerender } = render(<Parent value="12" />);
  const input = screen.getByRole('textbox');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: '14' } });
  rerender(<Parent value="20" />);
  expect(commit).toHaveBeenCalledExactlyOnceWith(20, { reason: 'enter' });
  fireEvent.blur(input);
  expect(commit).toHaveBeenCalledTimes(1);
});

it.each(['Enter', 'blur'])(
  'preserves the pending draft when validate throws on %s',
  (action) => {
    const error = new Error('Validation unavailable');
    const validate = vi.fn<() => undefined>().mockImplementationOnce(() => {
      throw error;
    });
    const commit = vi.fn();
    const commitError = vi.fn();
    const errors: unknown[] = [];
    function handleError(event: ErrorEvent): void {
      errors.push(event.error);
      event.preventDefault();
    }
    window.addEventListener('error', handleError);
    try {
      render(
        <NumberField
          aria-label="Size"
          defaultValue="12"
          onCommit={commit}
          onCommitError={commitError}
          validate={validate}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: '14.50' } });
      if (action === 'blur') {
        fireEvent.blur(input);
      } else {
        fireEvent.keyDown(input, { key: 'Enter' });
      }
      expect(errors).toEqual([error]);
      expect(input.value).toBe('14.50');
      expect(commit).not.toHaveBeenCalled();
      expect(commitError).not.toHaveBeenCalled();
      fireEvent.focus(input);
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(commit).toHaveBeenCalledExactlyOnceWith(14.5, { reason: 'enter' });
      expect(validate).toHaveBeenCalledTimes(2);
    } finally {
      window.removeEventListener('error', handleError);
    }
  },
);

it('renders each legacy controlled input update once', () => {
  const format = vi.fn((value: string) => value);
  function Controlled(): ReactElement {
    const [value, setValue] = useState('12');
    return (
      <NumberField
        aria-label="Size"
        value={value}
        onRawValueChange={setValue}
        formatValue={format}
      />
    );
  }
  render(<Controlled />);
  format.mockClear();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '14' } });
  expect(format).toHaveBeenCalledExactlyOnceWith('14');
});

describe('NumberField', () => {
  it('exposes a canonical numeric string without coercing it to number', () => {
    const handleRawValueChange = vi.fn();

    render(
      <NumberField
        aria-label="수량"
        onRawValueChange={handleRawValueChange}
        prefix="≈"
        suffix="units"
      />,
    );
    const input = screen.getByRole('textbox', { name: '수량' });

    fireEvent.change(input, { target: { value: '9,007,199,254,740,993.50' } });

    expect(handleRawValueChange).toHaveBeenLastCalledWith(
      '9007199254740993.50',
    );
    expect(input.getAttribute('inputmode')).toBe('decimal');
  });

  it('formats on blur and restores the raw string while editing', () => {
    render(<NumberField aria-label="금액" defaultValue="12345.00" />);
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: '금액',
    });

    expect(input.value).toBe('12,345.00');

    fireEvent.focus(input);
    expect(input.value).toBe('12345.00');

    fireEvent.change(input, { target: { value: '9876543.20' } });
    fireEvent.blur(input);
    expect(input.value).toBe('9,876,543.20');
  });

  it('submits the unformatted raw string through native FormData', () => {
    const { container } = render(
      <form>
        <NumberField
          aria-label="측정값"
          defaultValue="12345.00"
          name="measurement"
        />
      </form>,
    );
    const form = container.querySelector('form');

    expect(form).not.toBeNull();
    expect(new FormData(form ?? undefined).get('measurement')).toBe('12345.00');
  });

  it('restores its uncontrolled default through native form reset', async () => {
    const { container } = render(
      <form>
        <NumberField
          aria-label="측정값"
          defaultValue="12345.00"
          name="measurement"
        />
      </form>,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: '측정값',
    });
    const form = container.querySelector('form');

    if (!form) {
      throw new Error('Expected NumberField test form.');
    }

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '9876.50' } });
    fireEvent.blur(input);

    expect(input.value).toBe('9,876.50');
    expect(new FormData(form).get('measurement')).toBe('9876.50');

    await act(async () => {
      form.reset();
      await Promise.resolve();
    });

    expect(input.value).toBe('12,345.00');
    expect(new FormData(form).get('measurement')).toBe('12345.00');
  });

  it('inherits accessible form state and respects a non-negative constraint', () => {
    const handleRawValueChange = vi.fn();

    render(
      <FormField error="0 이상의 값을 입력하세요." label="수량" required>
        <NumberField
          allowNegative={false}
          onRawValueChange={handleRawValueChange}
        />
      </FormField>,
    );
    const input = screen.getByLabelText('수량*');

    fireEvent.change(input, { target: { value: '-120.5' } });

    expect(handleRawValueChange).toHaveBeenLastCalledWith('120.5');
    expect(input.hasAttribute('required')).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('NumberField commit editing', () => {
  it('resets a same-value draft and error without replacing or blurring the input', () => {
    const commit = vi.fn();
    const raw = vi.fn();
    const change = vi.fn();
    const props = {
      value: '12',
      onCommit: commit,
      onRawValueChange: raw,
      onChange: change,
    };
    const { rerender } = render(<NumberField {...props} resetKey={0} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    act(() => input.focus());
    fireEvent.change(input, { target: { value: '-' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    rerender(<NumberField {...props} resetKey={1} />);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    fireEvent.change(input, { target: { value: '14' } });
    rerender(<NumberField {...props} resetKey={2} />);
    expect(screen.getByRole('textbox')).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('12');
    expect(raw).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenCalledTimes(2);
    fireEvent.blur(input);
    expect(commit).not.toHaveBeenCalled();
  });

  it('resets an uncontrolled draft to the latest accepted value', () => {
    const commit = vi.fn();
    const { rerender } = render(
      <NumberField defaultValue="12" onCommit={commit} resetKey="a" />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.change(input, { target: { value: '16' } });
    rerender(<NumberField defaultValue="12" onCommit={commit} resetKey="b" />);
    expect(input.value).toBe('14');
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledExactlyOnceWith(14, { reason: 'enter' });
  });

  it.each(['허용된 조판 크기가 아닙니다.', ''])(
    'rejects consumer validation message %j using the existing rollback path',
    (message) => {
      const commit = vi.fn();
      const error = vi.fn();
      const validate = vi
        .fn()
        .mockReturnValueOnce(message)
        .mockReturnValue(null);
      render(
        <NumberField
          defaultValue="12"
          onCommit={commit}
          onCommitError={error}
          validate={validate}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: ' 014.0 ' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(validate).toHaveBeenCalledExactlyOnceWith(14, ' 014.0 ');
      expect(error).toHaveBeenCalledExactlyOnceWith(' 014.0 ', message, {
        kind: 'validate',
      });
      expect(commit).not.toHaveBeenCalled();
      expect(input.value).toBe('12');
      expect(input.getAttribute('aria-invalid')).toBe('true');
      fireEvent.blur(input);
      expect(error).toHaveBeenCalledTimes(1);
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: '16' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(commit).toHaveBeenCalledExactlyOnceWith(16, { reason: 'enter' });
    },
  );

  it('validates numeric blur commits after built-in constraints and skips optional empty values', () => {
    const commit = vi.fn();
    const error = vi.fn();
    const validate = vi.fn().mockReturnValue('사용할 수 없는 크기');
    render(
      <NumberField
        defaultValue="12"
        min={8}
        max={72}
        step={0.5}
        onCommit={commit}
        onCommitError={error}
        validate={validate}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '12.1' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(validate).not.toHaveBeenCalled();
    expect(error).toHaveBeenLastCalledWith('12.1', undefined, { kind: 'step' });
    fireEvent.change(input, { target: { value: '14' } });
    fireEvent.blur(input);
    expect(error).toHaveBeenLastCalledWith('14', '사용할 수 없는 크기', {
      kind: 'validate',
    });
    expect(input.value).toBe('12');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(validate).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledExactlyOnceWith(null, { reason: 'enter' });
  });

  it('preserves draft strings and commits once on Enter then blur', () => {
    const commit = vi.fn();
    const raw = vi.fn();
    render(
      <NumberField
        aria-label="Type size"
        defaultValue="12"
        min={8}
        max={72}
        step={0.5}
        suffix="pt"
        onCommit={commit}
        onRawValueChange={raw}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '013.50' } });
    expect(input.value).toBe('013.50');
    expect(raw).toHaveBeenLastCalledWith('013.50');
    expect(commit).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(commit).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledExactlyOnceWith(13.5, { reason: 'enter' });
    expect(input.value).toBe('13.5');
    expect(input.type).toBe('text');
  });

  it.each([
    ['73', 'max'],
    ['7', 'min'],
    ['12.1', 'step'],
    ['-', 'format'],
    ['1.2.3', 'format'],
    ['Infinity', 'format'],
  ])(
    'rejects %s and restores the committed value with invalid feedback',
    (value, kind) => {
      const commit = vi.fn();
      const error = vi.fn();
      render(
        <NumberField
          aria-label="Type size"
          defaultValue="12"
          min={8}
          max={72}
          step={0.5}
          onCommit={commit}
          onCommitError={error}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value } });
      expect(input.value).toBe(value);
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(input.value).toBe('12');
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(error).toHaveBeenCalledExactlyOnceWith(value, undefined, { kind });
      expect(commit).not.toHaveBeenCalled();
      fireEvent.blur(input);
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: '14' } });
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      fireEvent.blur(input);
      expect(commit).toHaveBeenCalledExactlyOnceWith(14, { reason: 'blur' });
    },
  );

  it('discards a controlled draft on external value changes and permits empty commits', () => {
    const commit = vi.fn();
    const { rerender } = render(
      <NumberField aria-label="Size" value="12" onCommit={commit} />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '0014.' } });
    rerender(<NumberField aria-label="Size" value="14" onCommit={commit} />);
    expect(input.value).toBe('14');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledExactlyOnceWith(null, { reason: 'blur' });
  });
});

it('keeps committed exponential values numeric and submits only the accepted value', () => {
  const commit = vi.fn();
  const { container } = render(
    <form>
      <NumberField
        aria-label="Scale"
        defaultValue="12"
        name="scale"
        formatOnBlur={false}
        onCommit={commit}
      />
    </form>,
  );
  const input = screen.getByRole<HTMLInputElement>('textbox');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: '1e21' } });
  const form = container.querySelector('form')!;
  expect(new FormData(form).get('scale')).toBe('12');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(commit).toHaveBeenCalledExactlyOnceWith(1e21, { reason: 'enter' });
  expect(input.value).toBe('1e+21');
  expect(new FormData(form).get('scale')).toBe('1e+21');
});

it('discards errors and pending edits when another controlled value arrives', () => {
  const commit = vi.fn();
  const raw = vi.fn();
  const change = vi.fn();
  const { rerender } = render(
    <NumberField
      value="1000"
      onCommit={commit}
      onRawValueChange={raw}
      onChange={change}
    />,
  );
  const input = screen.getByRole<HTMLInputElement>('textbox');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: '-' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(raw).toHaveBeenCalledExactlyOnceWith('-');
  expect(change).toHaveBeenCalledTimes(1);
  rerender(<NumberField value="2000" onCommit={commit} />);
  expect(input.value).toBe('2000');
  expect(input.hasAttribute('aria-invalid')).toBe(false);
  fireEvent.blur(input);
  expect(input.value).toBe('2,000');
  expect(commit).not.toHaveBeenCalled();
});

it('clears unedited drafts and rejected blur drafts while preserving formatted display', () => {
  const commit = vi.fn();
  const error = vi.fn();
  render(
    <NumberField defaultValue="1000" onCommit={commit} onCommitError={error} />,
  );
  const input = screen.getByRole<HTMLInputElement>('textbox');
  fireEvent.focus(input);
  expect(input.value).toBe('1000');
  expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true);
  fireEvent.blur(input);
  expect(input.value).toBe('1,000');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: 'bad' } });
  fireEvent.blur(input);
  expect(input.value).toBe('1,000');
  expect(input.hasAttribute('aria-invalid')).toBe(false);
  expect(error).toHaveBeenCalledExactlyOnceWith('bad', undefined, {
    kind: 'format',
  });
  expect(commit).not.toHaveBeenCalled();
});

it.each([
  ['1,000.50', 0.5, 1000.5],
  ['1000000.19', 0.01, 1000000.19],
  ['10.0000002', 0.0000001, 10.0000002],
])(
  'commits grouped or decimal text %s without floating step errors',
  (text, step, expected) => {
    const commit = vi.fn();
    render(<NumberField onCommit={commit} step={step} />);
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: text } });
    expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
    expect(commit).toHaveBeenCalledExactlyOnceWith(expected, {
      reason: 'enter',
    });
    expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true);
  },
);

it.each([
  ['10,00', 'format'],
  ['100000000.015', 'step'],
  ['0.00000031', 'step'],
])('rejects malformed grouping or off-step text %s', (text, kind) => {
  const commit = vi.fn();
  const error = vi.fn();
  render(
    <NumberField
      onCommit={commit}
      onCommitError={error}
      step={text.startsWith('0.') ? 0.0000001 : 0.01}
    />,
  );
  const input = screen.getByRole('textbox');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(commit).not.toHaveBeenCalled();
  expect(error).toHaveBeenCalledWith(text, undefined, { kind });
});

it('does not re-register form reset for a new inline commit handler', () => {
  const { container, rerender } = render(
    <form>
      <NumberField onCommit={() => {}} />
    </form>,
  );
  const form = container.querySelector('form')!;
  const add = vi.spyOn(form, 'addEventListener');
  const remove = vi.spyOn(form, 'removeEventListener');
  rerender(
    <form>
      <NumberField onCommit={() => {}} />
    </form>,
  );
  expect(add.mock.calls.filter(([type]) => type === 'reset')).toHaveLength(0);
  expect(remove.mock.calls.filter(([type]) => type === 'reset')).toHaveLength(
    0,
  );
});
