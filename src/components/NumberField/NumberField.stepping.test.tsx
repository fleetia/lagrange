import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import {
  createRef,
  StrictMode,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Toolbar } from '../Toolbar';
import { ColorPicker } from '../ColorPicker';
import { NumberField, type NumberFieldHandle } from './NumberField';

afterEach(cleanup);

describe('NumberField stepping', () => {
  it.each(['reject', 'throw'])(
    'preserves a typed draft when step validation returns %s',
    (outcome) => {
      const failure = new Error('Unavailable');
      const errors: unknown[] = [];
      const onError = (event: ErrorEvent): void => {
        errors.push(event.error);
        event.preventDefault();
      };
      window.addEventListener('error', onError);
      try {
        const controls = createRef<NumberFieldHandle>();
        const commit = vi.fn();
        const draft = vi.fn();
        const raw = vi.fn();
        const error = vi.fn();
        render(
          <NumberField
            stepping
            defaultValue="12"
            step={0.1}
            commitRef={controls}
            onCommit={commit}
            onDraftChange={draft}
            onRawValueChange={raw}
            onCommitError={error}
            validate={(value) => {
              if (value !== 13.3) {
                return undefined;
              }
              if (outcome === 'throw') {
                throw failure;
              }
              return 'Reserved size';
            }}
          />,
        );
        const input = screen.getByRole<HTMLInputElement>('textbox');
        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: '13.2' } });
        raw.mockClear();
        expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(true);
        expect(input.value).toBe('13.2');
        expect(controls.current?.hasDraft()).toBe(true);
        expect(draft.mock.calls).toEqual([[13.2]]);
        expect(raw).not.toHaveBeenCalled();
        expect(commit).not.toHaveBeenCalled();
        expect(input.hasAttribute('aria-invalid')).toBe(false);
        if (outcome === 'throw') {
          expect(errors).toEqual([failure]);
          expect(error).not.toHaveBeenCalled();
        } else {
          expect(errors).toEqual([]);
          expect(error).toHaveBeenCalledExactlyOnceWith(
            '13.3',
            'Reserved size',
            {
              kind: 'validate',
            },
          );
        }
        act(() => {
          expect(controls.current?.commit()).toBe(true);
        });
        expect(commit).toHaveBeenCalledExactlyOnceWith(13.2, {
          reason: 'imperative',
        });
        expect(draft.mock.calls).toEqual([[13.2], [undefined]]);
      } finally {
        window.removeEventListener('error', onError);
      }
    },
  );

  it.each([false, true])(
    'limits stepping to arrows in commit mode %s',
    (commitMode) => {
      const commit = vi.fn();
      const raw = vi.fn();
      render(
        <NumberField
          stepping
          steppingKeys="arrows"
          defaultValue="12"
          min={0}
          max={20}
          onCommit={commitMode ? commit : undefined}
          onRawValueChange={raw}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      for (const key of ['PageUp', 'PageDown', 'Home', 'End']) {
        expect(fireEvent.keyDown(input, { key })).toBe(true);
      }
      expect(input.value).toBe('12');
      expect(raw).not.toHaveBeenCalled();
      expect(commit).not.toHaveBeenCalled();
      expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(false);
      expect(input.value).toBe('13');
      expect(fireEvent.keyDown(input, { key: 'ArrowDown' })).toBe(false);
      expect(input.value).toBe('12');
      expect(raw.mock.calls).toEqual([['13'], ['12']]);
      expect(commit).toHaveBeenCalledTimes(commitMode ? 2 : 0);
    },
  );

  it.each(['all', 'arrows'] as const)(
    'ignores steppingKeys=%s when stepping is disabled',
    (steppingKeys) => {
      const raw = vi.fn();
      render(
        <NumberField
          steppingKeys={steppingKeys}
          defaultValue="12"
          min={0}
          max={20}
          onRawValueChange={raw}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      for (const key of stepKeys) {
        expect(fireEvent.keyDown(input, { key })).toBe(true);
      }
      expect(input.value).toBe('12');
      expect(raw).not.toHaveBeenCalled();
    },
  );

  it.each([false, true])(
    'uses zero for Home and the lower clamp when negatives are disabled (commit mode %s)',
    (commitMode) => {
      const commit = vi.fn();
      const raw = vi.fn();
      render(
        <NumberField
          stepping
          role="spinbutton"
          defaultValue="1"
          allowNegative={false}
          step={2}
          onCommit={commitMode ? commit : undefined}
          onRawValueChange={raw}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('spinbutton');
      expect(input.getAttribute('aria-valuemin')).toBe('0');
      expect(fireEvent.keyDown(input, { key: 'Home' })).toBe(false);
      expect(input.value).toBe('0');
      expect(fireEvent.keyDown(input, { key: 'ArrowDown' })).toBe(true);
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: '1' } });
      expect(fireEvent.keyDown(input, { key: 'ArrowDown' })).toBe(false);
      expect(input.value).toBe('0');
      expect(input.getAttribute('aria-valuenow')).toBe('0');
      expect(raw.mock.calls).toEqual([['0'], ['1'], ['0']]);
      expect(commit).toHaveBeenCalledTimes(commitMode ? 2 : 0);
    },
  );

  it('keeps tiny stepped values numeric in the legacy string mode', () => {
    const raw = vi.fn();
    render(
      <NumberField
        stepping
        defaultValue="0.0000002"
        step={1e-7}
        onRawValueChange={raw}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('0.0000003');
    expect(raw).toHaveBeenCalledExactlyOnceWith('0.0000003');
  });

  it.each([
    ['0.2', 0.1, 'ArrowUp', 0.3],
    ['0.3', 0.1, 'ArrowDown', 0.2],
    ['10.25', 0.1, 'ArrowUp', 10.35],
    ['-0.25', 0.1, 'ArrowDown', -0.35],
    ['1.005', 0.01, 'ArrowUp', 1.015],
    ['0.0000002', 1e-7, 'ArrowUp', '0.0000003'],
    ['10', 0.1, 'PageUp', 11],
    ['10', 0.1, 'PageDown', 9],
    ['1000', 1e2, 'ArrowUp', 1100],
  ])('steps %s by %s with %s', (value, step, key, expected) => {
    const commit = vi.fn();
    render(
      <NumberField
        stepping
        defaultValue={value}
        step={step}
        stepValidation="none"
        onCommit={commit}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    expect(fireEvent.keyDown(input, { key })).toBe(false);
    expect(input.value).toBe(String(expected));
    expect(commit).toHaveBeenCalledExactlyOnceWith(Number(expected), {
      reason: 'step',
    });
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it('clamps after rounding, preserves exact bounds, and skips repeated boundary commits', () => {
    const commit = vi.fn();
    render(
      <NumberField
        stepping
        defaultValue="0.4"
        min={0.05}
        max={0.45}
        step={0.1}
        stepValidation="none"
        onCommit={commit}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(false);
    expect(input.value).toBe('0.45');
    expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(true);
    expect(commit).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input.value).toBe('0.05');
    fireEvent.keyDown(input, { key: 'End' });
    expect(input.value).toBe('0.45');
    expect(commit.mock.calls.map(([value]) => value)).toEqual([
      0.45, 0.05, 0.45,
    ]);
  });

  it('leaves unbounded Home/End and modified editing shortcuts to the text input', () => {
    const raw = vi.fn();
    render(<NumberField stepping defaultValue="12" onRawValueChange={raw} />);
    const input = screen.getByRole('textbox');
    for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight']) {
      expect(fireEvent.keyDown(input, { key })).toBe(true);
    }
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
      expect(
        fireEvent.keyDown(input, { key: 'ArrowUp', [modifier]: true }),
      ).toBe(true);
    }
    expect(raw).not.toHaveBeenCalled();
  });

  it.each([undefined, 'any', 0, -1, 'invalid'])(
    'uses increment 1 for step %s in string mode',
    (step) => {
      const raw = vi.fn();
      render(
        <NumberField
          stepping
          defaultValue="0"
          step={step}
          allowNegative={false}
          onRawValueChange={raw}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(raw).not.toHaveBeenCalled();
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(input.value).toBe('1');
      expect(raw).toHaveBeenCalledExactlyOnceWith('1');
    },
  );

  it('updates a controlled string field through the same onChange path as typing', () => {
    const change = vi.fn();
    function Controlled(): ReactElement {
      const [value, setValue] = useState('12');
      return (
        <NumberField
          stepping
          value={value}
          onChange={(event) => {
            change(event.target.value);
            setValue(event.target.value);
          }}
          step={0.5}
        />
      );
    }
    render(<Controlled />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('11');
    expect(change.mock.calls).toEqual([['11.5'], ['11']]);
  });

  it('retries from the prop when a controlled onChange parent rejects the change', () => {
    const change = vi.fn();
    const raw = vi.fn();
    render(
      <NumberField
        stepping
        value="12"
        onChange={(event) => change(event.currentTarget.value)}
        onRawValueChange={raw}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(false);
    expect(input.value).toBe('12');
    expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(false);
    expect(input.value).toBe('12');
    expect(fireEvent.keyDown(input, { key: 'ArrowDown' })).toBe(false);
    expect(input.value).toBe('12');
    expect(change.mock.calls).toEqual([['13'], ['13'], ['11']]);
    expect(raw.mock.calls).toEqual(change.mock.calls);
  });

  it('steps from numeric drafts and restarts invalid drafts from zero', () => {
    const commit = vi.fn();
    render(
      <NumberField stepping defaultValue="12" step={0.1} onCommit={commit} />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '13.2' } });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.change(input, { target: { value: '-' } });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(commit.mock.calls.map(([value]) => value)).toEqual([13.3, 0.1]);
    expect(input.value).toBe('0.1');
  });

  it('does not reuse a typed or committed number after the field is cleared', () => {
    const commit = vi.fn();
    render(<NumberField stepping defaultValue="12" onCommit={commit} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '25' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('1');
    expect(commit.mock.calls).toEqual([
      [25, { reason: 'enter' }],
      [1, { reason: 'step' }],
    ]);
  });

  it.each([
    'disabled',
    'readOnly',
    'prevented',
    'isComposing',
    'keyCode',
    'composition',
  ])('ignores stepping while %s', (guard) => {
    const commit = vi.fn();
    render(
      <fieldset>
        <NumberField
          stepping
          defaultValue="12"
          min={0}
          max={20}
          onCommit={commit}
          disabled={guard === 'disabled'}
          readOnly={guard === 'readOnly'}
          onKeyDown={(event) => {
            if (guard === 'prevented') {
              event.preventDefault();
            }
          }}
        />
      </fieldset>,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    if (guard === 'composition') {
      fireEvent.compositionStart(input);
    }
    for (const key of [
      'ArrowUp',
      'ArrowDown',
      'PageUp',
      'PageDown',
      'Home',
      'End',
    ]) {
      fireEvent.keyDown(input, {
        key,
        isComposing: guard === 'isComposing',
        keyCode: guard === 'keyCode' ? 229 : 0,
      });
    }
    expect(input.value).toBe('12');
    expect(commit).not.toHaveBeenCalled();
  });

  it('validates step commits and reports a domain rejection without emitting a new raw value', () => {
    const error = vi.fn();
    const raw = vi.fn();
    render(
      <NumberField
        stepping
        defaultValue="12"
        onCommit={() => {}}
        onCommitError={error}
        onRawValueChange={raw}
        validate={(value) => (value === 13 ? 'Reserved size' : undefined)}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '-' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    error.mockClear();
    raw.mockClear();
    expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(true);
    expect(error).toHaveBeenCalledExactlyOnceWith('13', 'Reserved size', {
      kind: 'validate',
    });
    expect(input.value).toBe('12');
    expect(raw).not.toHaveBeenCalled();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });
});

describe('NumberField validation and accessibility', () => {
  it('keeps zero suffix text consistent with the legacy visual rendering', () => {
    const { container } = render(
      <NumberField stepping role="spinbutton" defaultValue="12" suffix={0} />,
    );
    expect(screen.getByRole('spinbutton').getAttribute('aria-valuetext')).toBe(
      '12',
    );
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('uses only the numeric text for a ReactNode suffix unless aria-valuetext is supplied', () => {
    const props = {
      stepping: true,
      role: 'spinbutton',
      defaultValue: '12',
      suffix: <strong>pt</strong>,
    };
    const { rerender } = render(<NumberField {...props} />);
    const input = screen.getByRole('spinbutton');
    expect(
      screen.getByText('pt').closest('[aria-hidden="true"]'),
    ).not.toBeNull();
    expect(input.getAttribute('aria-valuetext')).toBe('12');
    rerender(<NumberField {...props} aria-valuetext="12 points" />);
    expect(input.getAttribute('aria-valuetext')).toBe('12 points');
  });

  it('keeps multiple validation by default and separates step errors from range errors', () => {
    const error = vi.fn();
    const commit = vi.fn();
    const props = {
      defaultValue: '10',
      step: 0.1,
      min: 1,
      max: 20,
      onCommit: commit,
      onCommitError: error,
    };
    const { rerender } = render(<NumberField stepping {...props} />);
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    for (const value of ['10.25', '0', '21']) {
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: 'Enter' });
    }
    expect(error.mock.calls).toEqual([
      ['10.25', undefined, { kind: 'step' }],
      ['0', undefined, { kind: 'min' }],
      ['21', undefined, { kind: 'max' }],
    ]);
    expect(commit).not.toHaveBeenCalled();
    rerender(<NumberField stepping {...props} stepValidation="none" />);
    fireEvent.change(input, { target: { value: '10.25' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(commit).toHaveBeenCalledExactlyOnceWith(10.25, { reason: 'enter' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(commit).toHaveBeenLastCalledWith(10.35, { reason: 'step' });
  });

  it('keeps textbox semantics by default and exposes numeric ARIA only for an opted-in spinbutton', () => {
    const props = { defaultValue: '10.25', min: 1, max: 20, onCommit: vi.fn() };
    const { rerender } = render(<NumberField stepping {...props} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    expect(input.hasAttribute('aria-valuenow')).toBe(false);
    rerender(<NumberField stepping {...props} role="spinbutton" />);
    expect(screen.getByRole('spinbutton')).toBe(input);
    expect(input.type).toBe('text');
    expect(input.getAttribute('aria-valuenow')).toBe('10.25');
    expect(input.getAttribute('aria-valuemin')).toBe('1');
    expect(input.getAttribute('aria-valuemax')).toBe('20');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '-' } });
    expect(input.hasAttribute('aria-valuenow')).toBe(false);
    fireEvent.change(input, { target: { value: '12.5' } });
    expect(input.getAttribute('aria-valuenow')).toBe('12.5');
  });

  it('reports validated drafts without committing and excludes IME composition', () => {
    const commit = vi.fn();
    const draft = vi.fn();
    const error = vi.fn();
    render(
      <NumberField
        stepping
        defaultValue="12"
        min={0}
        max={2000}
        step={0.1}
        stepValidation="none"
        onCommit={commit}
        onDraftChange={draft}
        onCommitError={error}
        validate={(value) => (value === 13 ? 'Reserved' : undefined)}
      />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    for (const value of ['10.25', '1,000.50', '', '-', '2001', '13']) {
      fireEvent.change(input, { target: { value } });
    }
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: '14' } });
    fireEvent.compositionEnd(input);
    expect(draft.mock.calls).toEqual([[10.25], [1000.5], [null], [14]]);
    expect(commit).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledExactlyOnceWith(14, { reason: 'blur' });
  });
});

describe('real usage patterns', () => {
  it.each([false, true])(
    'preserves Toolbar composition with stepping %s',
    (stepping) => {
      const commit = vi.fn();
      render(
        <Toolbar label="Tools" role="toolbar" orientation="vertical">
          <button>Before</button>
          <NumberField
            stepping={stepping}
            defaultValue="12"
            onCommit={commit}
          />
          <button>After</button>
        </Toolbar>,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      act(() => input.focus());
      expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(!stepping);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe(stepping ? '13' : '12');
      expect(fireEvent.keyDown(input, { key: 'ArrowLeft' })).toBe(true);
      expect(
        fireEvent.keyDown(input, { key: 'ArrowDown', shiftKey: true }),
      ).toBe(true);
      expect(document.activeElement).toBe(input);
    },
  );

  it('preserves selection and modified shortcuts when stepping is enabled', () => {
    const commit = vi.fn();
    render(
      <NumberField
        stepping
        defaultValue="12"
        min={0}
        max={20}
        onCommit={commit}
      />,
    );
    const input = screen.getByRole('textbox');
    for (const key of stepKeys) {
      for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
        expect(fireEvent.keyDown(input, { key, [modifier]: true })).toBe(true);
      }
    }
    for (const key of stepKeys) {
      expect(fireEvent.keyDown(input, { key, shiftKey: true })).toBe(true);
    }
    expect(commit).not.toHaveBeenCalled();
  });

  it('blocks stepping and imperative commits through a disabled fieldset ancestor', () => {
    const controls = createRef<NumberFieldHandle>();
    const commit = vi.fn();
    const { rerender } = render(
      <fieldset>
        <NumberField
          stepping
          defaultValue="12"
          commitRef={controls}
          onCommit={commit}
        />
      </fieldset>,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    rerender(
      <fieldset disabled>
        <NumberField
          stepping
          defaultValue="12"
          commitRef={controls}
          onCommit={commit}
        />
      </fieldset>,
    );
    for (const key of stepKeys) {
      expect(fireEvent.keyDown(input, { key })).toBe(true);
    }
    act(() => {
      expect(controls.current?.commit()).toBe(false);
    });
    expect(input.value).toBe('14');
    expect(controls.current?.hasDraft()).toBe(true);
    expect(commit).not.toHaveBeenCalled();
  });

  it('commits on composing blur and clears composition even without compositionend', () => {
    const commit = vi.fn();
    render(<NumberField stepping defaultValue="12" onCommit={commit} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: '14' } });
    expect(fireEvent.keyDown(input, { key: 'Enter', isComposing: true })).toBe(
      true,
    );
    expect(commit).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledExactlyOnceWith(14, { reason: 'blur' });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(commit).toHaveBeenLastCalledWith(15, { reason: 'step' });
  });

  it('keeps an imperative draft pending while editing is blocked', () => {
    const controls = createRef<NumberFieldHandle>();
    const commit = vi.fn();
    const props = { defaultValue: '12', commitRef: controls, onCommit: commit };
    const { rerender } = render(<NumberField stepping {...props} />);
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    fireEvent.compositionStart(input);
    act(() => {
      expect(controls.current?.commit()).toBe(false);
    });
    fireEvent.compositionEnd(input);
    rerender(<NumberField stepping {...props} readOnly />);
    act(() => {
      expect(controls.current?.commit()).toBe(false);
    });
    expect(controls.current?.hasDraft()).toBe(true);
    expect(commit).not.toHaveBeenCalled();
    rerender(<NumberField stepping {...props} />);
    act(() => {
      expect(controls.current?.commit()).toBe(true);
    });
    expect(commit).toHaveBeenCalledExactlyOnceWith(14, {
      reason: 'imperative',
    });
  });

  it('commits before a pointerdown removes the field, exactly once in StrictMode', () => {
    const commit = vi.fn();
    function Popup(): ReactElement {
      const controls = useRef<NumberFieldHandle>(null);
      const [open, setOpen] = useState(true);
      return (
        <>
          {open && (
            <NumberField
              stepping
              defaultValue="12"
              commitRef={controls}
              onCommit={commit}
            />
          )}
          <button
            type="button"
            onPointerDown={() => {
              if (controls.current?.commit()) {
                setOpen(false);
              }
            }}
          >
            Close
          </button>
        </>
      );
    }
    render(
      <StrictMode>
        <Popup />
      </StrictMode>,
    );
    expect(commit).not.toHaveBeenCalled();
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '10.25' } });
    fireEvent.pointerDown(screen.getByRole('button'));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(commit).toHaveBeenCalledExactlyOnceWith(10.25, {
      reason: 'imperative',
    });
  });

  it('preserves the DOM ref and focus while committing and cancelling pending edits', () => {
    const controls = createRef<NumberFieldHandle>();
    const inputRef = createRef<HTMLInputElement>();
    const commit = vi.fn();
    const raw = vi.fn();
    const { unmount } = render(
      <StrictMode>
        <NumberField
          stepping
          ref={inputRef}
          commitRef={controls}
          defaultValue="12"
          onCommit={commit}
          onRawValueChange={raw}
        />
      </StrictMode>,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    expect(inputRef.current).toBe(input);
    act(() => inputRef.current?.focus());
    fireEvent.change(input, { target: { value: '14' } });
    expect(controls.current?.hasDraft()).toBe(true);
    act(() => {
      expect(controls.current?.commit()).toBe(true);
    });
    act(() => {
      expect(controls.current?.commit()).toBe(true);
    });
    expect(controls.current?.hasDraft()).toBe(false);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('14');
    fireEvent.change(input, { target: { value: '16' } });
    act(() => controls.current?.cancel());
    expect(input.value).toBe('14');
    expect(controls.current?.hasDraft()).toBe(false);
    expect(document.activeElement).toBe(input);
    fireEvent.blur(input);
    unmount();
    expect(commit).toHaveBeenCalledExactlyOnceWith(14, {
      reason: 'imperative',
    });
    expect(raw.mock.calls).toEqual([['14'], ['16']]);
    expect(controls.current).toBeNull();
  });

  it('rejects an imperative commit and clears its error on cancel without publishing', () => {
    const controls = createRef<NumberFieldHandle>();
    const commit = vi.fn();
    const error = vi.fn();
    render(
      <NumberField
        stepping
        defaultValue="12"
        commitRef={controls}
        onCommit={commit}
        onCommitError={error}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '-' } });
    act(() => {
      expect(controls.current?.commit()).toBe(false);
    });
    expect(input.value).toBe('12');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    act(() => controls.current?.cancel());
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(commit).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledExactlyOnceWith('-', undefined, {
      kind: 'format',
    });
  });

  it('uses the latest draft within one event and discards pending state on reset', () => {
    const controls = createRef<NumberFieldHandle>();
    const commit = vi.fn();
    const props = { defaultValue: '12', commitRef: controls, onCommit: commit };
    const { rerender } = render(
      <NumberField
        stepping
        {...props}
        resetKey={0}
        onChange={() => controls.current?.commit()}
      />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    expect(commit).toHaveBeenCalledExactlyOnceWith(14, {
      reason: 'imperative',
    });
    rerender(<NumberField stepping {...props} resetKey={0} />);
    fireEvent.change(input, { target: { value: '16' } });
    rerender(<NumberField stepping {...props} resetKey={1} />);
    expect(controls.current?.hasDraft()).toBe(false);
    act(() => {
      expect(controls.current?.commit()).toBe(true);
    });
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it('does not save an abandoned draft when unmounted', () => {
    const commit = vi.fn();
    const { unmount } = render(
      <StrictMode>
        <NumberField stepping defaultValue="12" onCommit={commit} />
      </StrictMode>,
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '14' } });
    unmount();
    expect(commit).not.toHaveBeenCalled();
  });
});

const stepKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];

describe('1.0 keyboard compatibility', () => {
  it.each([false, true])(
    'leaves all step keys untouched by default (commit mode %s)',
    (commitMode) => {
      const commit = vi.fn();
      const raw = vi.fn();
      render(
        <NumberField
          defaultValue="12"
          min={0}
          max={20}
          onCommit={commitMode ? commit : undefined}
          onRawValueChange={raw}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      for (const key of stepKeys) {
        for (const shiftKey of [false, true]) {
          expect(fireEvent.keyDown(input, { key, shiftKey })).toBe(true);
        }
      }
      expect(input.value).toBe('12');
      expect(commit).not.toHaveBeenCalled();
      expect(raw).not.toHaveBeenCalled();
    },
  );

  it('preserves ColorPicker ChannelInput keys and Enter commits', () => {
    const change = vi.fn();
    render(
      <ColorPicker label="Color" value="#663399" onValueChange={change} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Color: #663399' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Color format' }), {
      target: { value: 'rgba' },
    });
    const red = screen.getByRole<HTMLInputElement>('textbox', { name: 'R' });
    for (const key of stepKeys) {
      expect(fireEvent.keyDown(red, { key })).toBe(true);
      expect(fireEvent.keyDown(red, { key, shiftKey: true })).toBe(true);
    }
    expect(red.value).toBe('102');
    expect(change).not.toHaveBeenCalled();
    fireEvent.focus(red);
    fireEvent.change(red, { target: { value: '255' } });
    expect(fireEvent.keyDown(red, { key: 'Enter' })).toBe(false);
    expect(change).toHaveBeenCalledExactlyOnceWith('#ff3399');
  });

  it.each(['readOnly', 'disabled'] as const)(
    'retains legacy blur and Enter commits after %s changes',
    (prop) => {
      const commit = vi.fn();
      const props = { defaultValue: '12', onCommit: commit };
      const { rerender } = render(<NumberField {...props} />);
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: '14' } });
      rerender(<NumberField {...props} {...{ [prop]: true }} />);
      expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
      expect(commit).toHaveBeenCalledExactlyOnceWith(14, { reason: 'enter' });
      rerender(<NumberField {...props} />);
      fireEvent.change(input, { target: { value: '16' } });
      rerender(<NumberField {...props} {...{ [prop]: true }} />);
      fireEvent.blur(input);
      expect(commit).toHaveBeenLastCalledWith(16, { reason: 'blur' });
      expect(commit).toHaveBeenCalledTimes(2);
      expect(input.value).toBe('16');
    },
  );

  it.each([
    [NaN, undefined],
    ['abc', undefined],
    [-Infinity, undefined],
    [Infinity, 'min'],
  ] as const)('preserves 1.0 commit validation with min %s', (min, kind) => {
    const commit = vi.fn();
    const error = vi.fn();
    render(
      <NumberField
        defaultValue="10"
        min={min}
        step={5}
        onCommit={commit}
        onCommitError={error}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '12' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    if (kind) {
      expect(commit).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledExactlyOnceWith('12', undefined, { kind });
      expect(input.value).toBe('10');
    } else {
      expect(commit).toHaveBeenCalledExactlyOnceWith(12, { reason: 'enter' });
      expect(error).not.toHaveBeenCalled();
      expect(input.value).toBe('12');
    }
  });

  it.each([NaN, Infinity, -Infinity])(
    'preserves 1.0 commit validation with max %s',
    (max) => {
      const commit = vi.fn();
      const error = vi.fn();
      render(
        <NumberField
          defaultValue="10"
          max={max}
          onCommit={commit}
          onCommitError={error}
        />,
      );
      const input = screen.getByRole('textbox');
      fireEvent.change(input, { target: { value: '12' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      if (max === -Infinity) {
        expect(error).toHaveBeenCalledExactlyOnceWith('10', undefined, {
          kind: 'max',
        });
        expect(commit).not.toHaveBeenCalled();
      } else {
        expect(commit).toHaveBeenCalledExactlyOnceWith(10, { reason: 'enter' });
        expect(error).not.toHaveBeenCalled();
      }
    },
  );

  it('restores the last commit after invalid Enter even when the parent kept its value', () => {
    const commit = vi.fn();
    render(<NumberField value="12" onCommit={commit} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('12');
    fireEvent.change(input, { target: { value: '-' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('14');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    fireEvent.blur(input);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '-' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('12');
    expect(commit).toHaveBeenCalledExactlyOnceWith(14, { reason: 'enter' });
  });

  it('uses the native composing flags for Enter, as in 1.0', () => {
    const commit = vi.fn();
    render(<NumberField defaultValue="12" onCommit={commit} />);
    const input = screen.getByRole('textbox');
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: '14' } });
    expect(fireEvent.keyDown(input, { key: 'Enter', isComposing: true })).toBe(
      true,
    );
    expect(fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })).toBe(true);
    expect(commit).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
    expect(commit).toHaveBeenCalledExactlyOnceWith(12, { reason: 'enter' });
  });
});

describe('decimal grid and bounds', () => {
  describe.each([
    'controlled string',
    'uncontrolled string',
    'controlled commit',
    'uncontrolled commit',
  ])('empty and invalid starting values in %s mode', (mode) => {
    it.each([
      ['', undefined, undefined, 1, 'ArrowUp', '1'],
      ['-', undefined, undefined, 2, 'ArrowDown', '-2'],
      ['', 8, undefined, 3, 'ArrowUp', '8'],
      ['-', 8, undefined, 3, 'ArrowUp', '8'],
      ['', 8, undefined, 3, 'ArrowDown', ''],
      ['', -8, undefined, 3, 'ArrowUp', '1'],
      ['', -8, undefined, 3, 'ArrowDown', '-2'],
      ['', undefined, -8, 3, 'ArrowDown', '-9'],
      ['', undefined, -8, 3, 'ArrowUp', ''],
      ['', 0, undefined, 1, 'ArrowDown', '0'],
    ])(
      'steps %s between %s and %s by %s with %s to %s',
      (initial, min, max, step, key, expected) => {
        const changes = vi.fn();
        const controlled = mode.startsWith('controlled');
        const commitMode = mode.endsWith('commit');
        function Field(): ReactElement {
          const [value, setValue] = useState(initial);
          return (
            <NumberField
              stepping
              value={controlled ? value : undefined}
              defaultValue={controlled ? undefined : initial}
              min={min}
              max={max}
              step={step}
              onCommit={
                commitMode
                  ? (next) => {
                      const text = next === null ? '' : String(next);
                      changes(text);
                      setValue(text);
                    }
                  : undefined
              }
              onChange={
                commitMode
                  ? undefined
                  : (event) => {
                      changes(event.currentTarget.value);
                      setValue(event.currentTarget.value);
                    }
              }
            />
          );
        }
        render(<Field />);
        const input = screen.getByRole<HTMLInputElement>('textbox');
        fireEvent.focus(input);
        expect(fireEvent.keyDown(input, { key })).toBe(expected === initial);
        expect(input.value).toBe(expected);
        if (expected === initial) {
          expect(changes).not.toHaveBeenCalled();
        } else {
          expect(changes).toHaveBeenCalledExactlyOnceWith(expected);
        }
      },
    );
  });

  it.each([
    ['12', 5, undefined, undefined, 'ArrowUp', '15'],
    ['12', 5, undefined, undefined, 'ArrowDown', '10'],
    ['1.5', 1, undefined, undefined, 'ArrowUp', '2'],
    ['1.5', 1, undefined, undefined, 'ArrowDown', '1'],
    ['-1.5', 1, undefined, undefined, 'ArrowUp', '-1'],
    ['-1.5', 1, undefined, undefined, 'ArrowDown', '-2'],
    ['10.25', 0.1, undefined, undefined, 'ArrowUp', '10.3'],
    ['-0.25', 0.1, undefined, undefined, 'ArrowDown', '-0.3'],
    ['12', 5, undefined, undefined, 'PageUp', '60'],
    ['12', 5, undefined, undefined, 'PageDown', '-35'],
    ['0.2', 0.1, 0.05, 0.45, 'ArrowUp', '0.25'],
    ['6', 3, 0, 10, 'PageUp', '9'],
    ['6', 3, 0, 10, 'End', '9'],
    ['6', 3, 0, 10, 'Home', '0'],
    ['10.25', undefined, undefined, undefined, 'ArrowUp', '11.25'],
    ['10.25', undefined, undefined, undefined, 'PageDown', '0.25'],
    ['10.25', undefined, 0.05, 10.45, 'End', '10.45'],
    ['10.25', 'any', undefined, undefined, 'ArrowUp', '11.25'],
  ])(
    'aligns %s step %s between %s and %s with %s to %s',
    (value, step, min, max, key, expected) => {
      const commit = vi.fn();
      const error = vi.fn();
      render(
        <NumberField
          stepping
          defaultValue={value}
          step={step}
          min={min}
          max={max}
          onCommit={commit}
          onCommitError={error}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      expect(fireEvent.keyDown(input, { key })).toBe(false);
      expect(input.value).toBe(expected);
      expect(commit).toHaveBeenCalledExactlyOnceWith(Number(expected), {
        reason: 'step',
      });
      expect(error).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['9', 'ArrowUp'],
    ['9', 'PageUp'],
    ['9', 'End'],
    ['0', 'ArrowDown'],
    ['0', 'PageDown'],
    ['0', 'Home'],
  ])(
    'does not prevent %s %s at the last available grid point',
    (value, key) => {
      const commit = vi.fn();
      render(
        <NumberField
          stepping
          defaultValue={value}
          min={0}
          max={10}
          step={3}
          onCommit={commit}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      expect(fireEvent.keyDown(input, { key })).toBe(true);
      expect(input.value).toBe(value);
      expect(commit).not.toHaveBeenCalled();
    },
  );

  it.each(['multiple', 'none'] as const)(
    'treats NaN boundaries as absent with %s validation',
    (stepValidation) => {
      const commit = vi.fn();
      render(
        <NumberField
          stepping
          defaultValue="1.5"
          min="abc"
          max="abc"
          step={1}
          stepValidation={stepValidation}
          onCommit={commit}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      expect(fireEvent.keyDown(input, { key: 'Home' })).toBe(true);
      expect(fireEvent.keyDown(input, { key: 'End' })).toBe(true);
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(input.value).toBe(stepValidation === 'multiple' ? '2' : '2.5');
      expect(commit).toHaveBeenCalledTimes(1);
    },
  );

  it('uses the same empty and invalid string starting values after external replacements', () => {
    const raw = vi.fn();
    const change = vi.fn();
    const { rerender } = render(
      <NumberField
        stepping
        min={8}
        onChange={(event) => change(event.currentTarget.value)}
        onRawValueChange={raw}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(raw).toHaveBeenLastCalledWith('8');
    fireEvent.change(input, { target: { value: '20' } });
    fireEvent.change(input, { target: { value: '-' } });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(raw).toHaveBeenLastCalledWith('8');
    expect(change).toHaveBeenLastCalledWith('8');
    rerender(<NumberField stepping value="30" onRawValueChange={raw} />);
    rerender(<NumberField stepping value="" onRawValueChange={raw} />);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(raw).toHaveBeenLastCalledWith('-1');
  });
});

describe('controlled commit requests', () => {
  it('steps optimistically from the visible value and permits retries after a reset', () => {
    const commit = vi.fn();
    const props = { stepping: true, value: '12', onCommit: commit };
    const { rerender } = render(<NumberField {...props} resetKey={0} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('13');
    expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(false);
    expect(input.value).toBe('14');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('13');
    rerender(<NumberField {...props} resetKey={1} />);
    expect(input.value).toBe('12');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('13');
    expect(commit.mock.calls.map(([value]) => value)).toEqual([13, 14, 13, 13]);
    fireEvent.blur(input);
    expect(input.value).toBe('12');
    fireEvent.focus(input);
    expect(input.value).toBe('12');
    rerender(<NumberField {...props} value="20" resetKey={1} />);
    expect(input.value).toBe('20');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('21');
    expect(commit).toHaveBeenLastCalledWith(21, { reason: 'step' });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledTimes(5);
  });

  it('accepts the latest delayed response and lets the parent ignore an older response', () => {
    const responses: Array<() => void> = [];
    const commit = vi.fn();
    function Delayed(): ReactElement {
      const [value, setValue] = useState('12');
      const latest = useRef(0);
      return (
        <form>
          <NumberField
            stepping
            role="spinbutton"
            name="size"
            value={value}
            onCommit={(next, details) => {
              commit(next, details);
              const request = ++latest.current;
              responses.push(() => {
                if (request === latest.current) {
                  setValue(String(next));
                }
              });
            }}
          />
        </form>
      );
    }
    const { container } = render(<Delayed />);
    const input = screen.getByRole<HTMLInputElement>('spinbutton');
    const form = container.querySelector('form')!;
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('14');
    expect(input.getAttribute('aria-valuenow')).toBe('14');
    expect(new FormData(form).get('size')).toBe('12');
    fireEvent.blur(input);
    expect(input.value).toBe('12');
    expect(input.getAttribute('aria-valuenow')).toBe('12');
    expect(new FormData(form).get('size')).toBe('12');
    act(() => responses[1]?.());
    expect(input.value).toBe('14');
    expect(new FormData(form).get('size')).toBe('14');
    act(() => responses[0]?.());
    expect(input.value).toBe('14');
    expect(input.getAttribute('aria-valuenow')).toBe('14');
    expect(new FormData(form).get('size')).toBe('14');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('13');
    act(() => responses[2]?.());
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(input.value).toBe('13');
    expect(new FormData(form).get('size')).toBe('13');
    expect(commit.mock.calls).toEqual([
      [13, { reason: 'step' }],
      [14, { reason: 'step' }],
      [13, { reason: 'step' }],
    ]);
  });

  it('does not commit an invisible stepped value after validate throws', () => {
    const failure = new Error('Unavailable');
    const validate = vi.fn().mockImplementationOnce(() => {
      throw failure;
    });
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent): void => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener('error', onError);
    try {
      const commit = vi.fn();
      const controls = createRef<NumberFieldHandle>();
      render(
        <NumberField
          stepping
          value="12"
          onCommit={commit}
          validate={validate}
          commitRef={controls}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      fireEvent.focus(input);
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(errors).toEqual([failure]);
      expect(input.value).toBe('12');
      expect(controls.current?.hasDraft()).toBe(false);
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.blur(input);
      act(() => {
        controls.current?.commit();
      });
      expect(commit).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('error', onError);
    }
  });
});

describe('draft lifecycle and handle', () => {
  it('does not emit draft notifications for pure stepping', () => {
    const draft = vi.fn();
    const commit = vi.fn();
    render(
      <StrictMode>
        <NumberField
          stepping
          defaultValue="12"
          onCommit={commit}
          onDraftChange={draft}
        />
      </StrictMode>,
    );
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.blur(input);
    expect(commit).toHaveBeenCalledTimes(2);
    expect(draft).not.toHaveBeenCalled();
  });

  it.each(['14', '-'])(
    'ends an abandoned %s preview once on unmount in StrictMode',
    async (text) => {
      const draft = vi.fn();
      const nextDraft = vi.fn();
      const commit = vi.fn();
      const { rerender, unmount } = render(
        <StrictMode>
          <NumberField
            defaultValue="12"
            onCommit={commit}
            onDraftChange={draft}
          />
        </StrictMode>,
      );
      await act(async () => {});
      expect(draft).not.toHaveBeenCalled();
      const input = screen.getByRole('textbox');
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: text } });
      rerender(
        <StrictMode>
          <NumberField
            defaultValue="12"
            onCommit={commit}
            onDraftChange={nextDraft}
          />
        </StrictMode>,
      );
      expect(nextDraft).not.toHaveBeenCalled();
      await act(async () => unmount());
      expect(draft).toHaveBeenCalledExactlyOnceWith(text === '14' ? 14 : null);
      expect(nextDraft).toHaveBeenCalledExactlyOnceWith(undefined);
      expect(commit).not.toHaveBeenCalled();
    },
  );

  it.each([
    'enter',
    'step',
    'cancel',
    'reset',
    'external',
    'reject',
    'blur',
    'formReset',
  ])(
    'ends previews with undefined on %s without duplicate notifications',
    async (ending) => {
      const draft = vi.fn();
      const commit = vi.fn();
      const controls = createRef<NumberFieldHandle>();
      const props = {
        stepping: true,
        defaultValue: '12',
        onCommit: commit,
        onDraftChange: draft,
        commitRef: controls,
      };
      const { rerender, container } = render(
        <form>
          <NumberField {...props} resetKey={0} />
        </form>,
      );
      const input = screen.getByRole('textbox');
      fireEvent.focus(input);
      expect(draft).not.toHaveBeenCalled();
      fireEvent.change(input, { target: { value: '14' } });
      fireEvent.change(input, { target: { value: '14.0' } });
      if (ending === 'reject') {
        fireEvent.change(input, { target: { value: '-' } });
        fireEvent.change(input, { target: { value: '.' } });
        fireEvent.keyDown(input, { key: 'Enter' });
      } else if (ending === 'enter') {
        fireEvent.keyDown(input, { key: 'Enter' });
      } else if (ending === 'step') {
        fireEvent.keyDown(input, { key: 'ArrowUp' });
      } else if (ending === 'cancel') {
        act(() => controls.current?.cancel());
      } else if (ending === 'reset') {
        rerender(
          <form>
            <NumberField {...props} resetKey={1} />
          </form>,
        );
      } else if (ending === 'external') {
        rerender(
          <form>
            <NumberField {...props} value="20" />
          </form>,
        );
      } else if (ending === 'blur') {
        fireEvent.blur(input);
      } else {
        await act(async () => {
          container.querySelector('form')?.reset();
          await Promise.resolve();
        });
      }
      expect(draft.mock.calls).toEqual(
        ending === 'reject' ? [[14], [null], [undefined]] : [[14], [undefined]],
      );
      expect(controls.current?.hasDraft()).toBe(false);
      fireEvent.blur(input);
      act(() => controls.current?.cancel());
      expect(draft).toHaveBeenCalledTimes(ending === 'reject' ? 3 : 2);
    },
  );

  it('never emits a stale preview after a synchronous imperative commit in onChange', () => {
    const draft = vi.fn();
    const controls = createRef<NumberFieldHandle>();
    render(
      <NumberField
        defaultValue="12"
        onCommit={() => {}}
        commitRef={controls}
        onDraftChange={draft}
        onChange={() => controls.current?.commit()}
      />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    expect(draft).not.toHaveBeenCalled();
    expect(controls.current?.hasDraft()).toBe(false);
  });

  it('keeps the same handle with latest props and makes retained handles inert after unmount', () => {
    const controls = createRef<NumberFieldHandle>();
    const oldCommit = vi.fn();
    const nextCommit = vi.fn();
    const error = vi.fn();
    const { rerender, unmount } = render(
      <StrictMode>
        <NumberField
          defaultValue="12"
          onCommit={oldCommit}
          commitRef={controls}
        />
      </StrictMode>,
    );
    const handle = controls.current;
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '14' } });
    rerender(
      <StrictMode>
        <NumberField
          defaultValue="12"
          max={13}
          onCommit={nextCommit}
          onCommitError={error}
          commitRef={controls}
        />
      </StrictMode>,
    );
    expect(controls.current).toBe(handle);
    act(() => {
      expect(handle?.commit()).toBe(false);
    });
    expect(error).toHaveBeenCalledExactlyOnceWith('14', undefined, {
      kind: 'max',
    });
    fireEvent.change(input, { target: { value: '13' } });
    act(() => {
      expect(handle?.commit()).toBe(true);
    });
    expect(nextCommit).toHaveBeenCalledExactlyOnceWith(13, {
      reason: 'imperative',
    });
    expect(oldCommit).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: '11' } });
    unmount();
    expect(controls.current).toBeNull();
    act(() => {
      expect(handle?.commit()).toBe(false);
      handle?.cancel();
    });
    expect(handle?.hasDraft()).toBe(false);
    expect(nextCommit).toHaveBeenCalledTimes(1);
  });

  it('requires stepping even with a spinbutton role and preserves explicit ARIA overrides', () => {
    const commit = vi.fn();
    const props = {
      role: 'spinbutton',
      defaultValue: '12',
      min: 0,
      max: 20,
      suffix: 'pt',
      allowNegative: false,
      onCommit: commit,
    };
    const { rerender } = render(<NumberField {...props} />);
    const input = screen.getByRole<HTMLInputElement>('spinbutton');
    for (const attribute of [
      'aria-valuenow',
      'aria-valuemin',
      'aria-valuemax',
      'aria-valuetext',
    ]) {
      expect(input.hasAttribute(attribute)).toBe(false);
    }
    for (const key of stepKeys) {
      expect(fireEvent.keyDown(input, { key })).toBe(true);
    }
    expect(commit).not.toHaveBeenCalled();
    rerender(<NumberField {...props} stepping />);
    expect(input.getAttribute('aria-valuetext')).toBe('12 pt');
    expect(input.getAttribute('aria-valuemin')).toBe('0');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(commit).toHaveBeenCalledExactlyOnceWith(13, { reason: 'step' });
    rerender(
      <NumberField {...props} stepping={false} aria-valuetext="custom" />,
    );
    expect(input.getAttribute('aria-valuetext')).toBe('custom');
    expect(input.hasAttribute('aria-valuenow')).toBe(false);
    expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(true);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['', 'required'],
    ['-1', 'negative'],
  ] as const)('preserves absent built-in messages for %s', (text, kind) => {
    const error = vi.fn();
    render(
      <NumberField
        defaultValue="12"
        required
        allowNegative={false}
        onCommit={() => {}}
        onCommitError={error}
      />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: text } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(error).toHaveBeenCalledExactlyOnceWith(text, undefined, { kind });
  });
});

it('allows stepping inside the first legend of a disabled fieldset', () => {
  const commit = vi.fn();
  render(
    <fieldset disabled>
      <legend>
        <NumberField stepping defaultValue="12" onCommit={commit} />
      </legend>
    </fieldset>,
  );
  const input = screen.getByRole('textbox');
  expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(false);
  expect(commit).toHaveBeenCalledExactlyOnceWith(13, { reason: 'step' });
});

it('acknowledges a transformed controlled step before another step in the opposite direction', () => {
  const commit = vi.fn();
  function Transformed(): ReactElement {
    const [value, setValue] = useState('12');
    return (
      <NumberField
        stepping
        value={value}
        onCommit={(next) => {
          commit(next);
          setValue(String((next ?? 0) + 1));
        }}
      />
    );
  }
  render(<Transformed />);
  const input = screen.getByRole<HTMLInputElement>('textbox');
  fireEvent.focus(input);
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  expect(input.value).toBe('14');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(commit.mock.calls).toEqual([[13], [13]]);
  expect(input.value).toBe('13');
});

it('displays small controlled step results without exponential notation', () => {
  function Tiny(): ReactElement {
    const [value, setValue] = useState('0.0000002');
    return (
      <NumberField
        stepping
        value={value}
        step={1e-7}
        onCommit={(next) => setValue(String(next))}
      />
    );
  }
  render(<Tiny />);
  const input = screen.getByRole<HTMLInputElement>('textbox');
  fireEvent.focus(input);
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  expect(input.value).toBe('0.0000003');
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  expect(input.value).toBe('0.0000004');
  fireEvent.blur(input);
  expect(input.value).toBe('0.0000004');
});
