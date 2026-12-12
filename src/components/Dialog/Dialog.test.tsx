import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useRef, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '../Button/Button';
import { Dialog } from './Dialog';
import { Combobox } from '../Combobox/Combobox';
import { DataGrid } from '../DataGrid/DataGrid';

afterEach(() => {
  cleanup();
  document.body.removeAttribute('style');
  vi.restoreAllMocks();
});

it('lets descendants handle Escape before a locked dialog and its consumer', () => {
  const change = vi.fn();
  const keyDown = vi.fn();
  const commit = vi.fn();
  render(
    <Dialog
      title="Editor"
      isOpen
      closeOnEscape={false}
      onOpenChange={change}
      onKeyDown={keyDown}
    >
      <Combobox
        aria-label="Font"
        options={[{ value: 'serif', label: 'Serif' }]}
      />
      <DataGrid
        rows={[{ id: 'size', value: '12' }]}
        getRowKey={(row) => row.id}
        columns={[
          {
            id: 'value',
            header: 'Size',
            renderCell: (row) => row.value,
            getEditValue: (row) => row.value,
          },
        ]}
        onCellCommit={commit}
      />
    </Dialog>,
  );
  const combo = screen.getByRole('combobox');
  fireEvent.focus(combo);
  expect(combo.getAttribute('aria-expanded')).toBe('true');
  fireEvent.keyDown(combo, { key: 'Escape' });
  expect(combo.getAttribute('aria-expanded')).toBe('false');
  expect(keyDown).not.toHaveBeenCalled();
  fireEvent.keyDown(combo, { key: 'Escape' });
  expect(keyDown).toHaveBeenCalledTimes(1);

  fireEvent.doubleClick(screen.getByRole('gridcell'));
  const editor = screen.getByRole('textbox', { name: 'Size' });
  fireEvent.change(editor, { target: { value: '20' } });
  fireEvent.keyDown(editor, { key: 'Escape' });
  expect(screen.queryByRole('textbox', { name: 'Size' })).toBeNull();
  expect(commit).not.toHaveBeenCalled();
  expect(keyDown).toHaveBeenCalledTimes(1);
  expect(change).not.toHaveBeenCalled();
  for (let index = 0; index < 3; index += 1) {
    expect(
      fireEvent.keyDown(screen.getByRole('gridcell'), { key: 'Escape' }),
    ).toBe(false);
  }
  expect(keyDown).toHaveBeenCalledTimes(4);
  expect(change).not.toHaveBeenCalled();
});

function DialogHarness(): ReactElement {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Open settings</Button>
      <Dialog
        footer={<Button onClick={() => setIsOpen(false)}>Save</Button>}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Settings"
      >
        <button type="button">Inner action</button>
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  it('restores overflow declarations and their priority after closing', () => {
    document.body.style.setProperty('overflow-x', 'clip', 'important');
    document.body.style.setProperty('overflow-y', 'scroll');
    render(<DialogHarness />);

    expect(document.body.style.overflowY).toBe('scroll');
    fireEvent.click(screen.getByRole('button', { name: 'Open settings' }));
    expect(document.body.style.overflow).toBe('hidden');
    document.body.style.setProperty('color', 'red');

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(document.body.style.overflowX).toBe('clip');
    expect(document.body.style.getPropertyPriority('overflow-x')).toBe(
      'important',
    );
    expect(document.body.style.overflowY).toBe('scroll');
    expect(document.body.style.getPropertyPriority('overflow-y')).toBe('');
    expect(document.body.style.color).toBe('red');
  });

  it('keeps the body locked until the last open dialog unmounts', () => {
    const onOpenChange = vi.fn();
    function dialogs(showFirst: boolean, secondOpen: boolean): ReactElement {
      return (
        <StrictMode>
          {showFirst ? (
            <Dialog isOpen onOpenChange={onOpenChange} title="First">
              First content
            </Dialog>
          ) : null}
          <Dialog
            isOpen={secondOpen}
            onOpenChange={onOpenChange}
            title="Second"
          >
            Second content
          </Dialog>
        </StrictMode>
      );
    }
    const { rerender, unmount } = render(dialogs(true, true));
    expect(document.body.style.overflow).toBe('hidden');

    rerender(dialogs(false, true));
    expect(document.body.style.overflow).toBe('hidden');

    rerender(dialogs(false, false));
    expect(document.body.style.getPropertyValue('overflow')).toBe('');

    rerender(dialogs(false, true));
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.getPropertyValue('overflow')).toBe('');
  });

  it('opens modally, ignores content clicks, and restores trigger focus after backdrop close', () => {
    render(<DialogHarness />);
    const trigger = screen.getByRole('button', { name: 'Open settings' });

    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole<HTMLDialogElement>('dialog', {
      name: 'Settings',
    });

    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Inner action' }));
    expect(dialog.open).toBe(true);

    fireEvent.click(dialog);
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps native cancel controlled and requests an Escape close', () => {
    const handleOpenChange = vi.fn();

    render(
      <Dialog
        isOpen
        onOpenChange={handleOpenChange}
        size="large"
        title="Preferences"
      >
        Preferences content
      </Dialog>,
    );
    const dialog = screen.getByRole<HTMLDialogElement>('dialog', {
      name: 'Preferences',
    });
    const cancelEvent = new Event('cancel', { cancelable: true });

    fireEvent(dialog, cancelEvent);

    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(handleOpenChange).toHaveBeenCalledWith(false);
    expect(dialog.getAttribute('data-size')).toBe('large');
  });

  it('renders a footer and lets the close control request a controlled close', () => {
    const handleOpenChange = vi.fn();

    render(
      <Dialog
        closeLabel="Close preferences"
        footer={<Button>Apply</Button>}
        isOpen
        onOpenChange={handleOpenChange}
        title="Preferences"
      >
        Content
      </Dialog>,
    );

    expect(screen.getByRole('button', { name: 'Apply' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Close preferences' }));

    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });

  it('ignores a delayed internal close event after reopening', async () => {
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(
      function (this: HTMLDialogElement): void {
        this.setAttribute('open', '');
      },
    );
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
      this: HTMLDialogElement,
    ): void {
      this.removeAttribute('open');
      setTimeout(() => this.dispatchEvent(new Event('close')), 0);
    });
    const handleOpenChange = vi.fn();

    function renderDialog(isOpen: boolean): ReactElement {
      return (
        <Dialog
          isOpen={isOpen}
          onOpenChange={handleOpenChange}
          title="Preferences"
        >
          Preferences content
        </Dialog>
      );
    }

    const { rerender } = render(renderDialog(true));
    rerender(renderDialog(false));
    rerender(renderDialog(true));

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(handleOpenChange).not.toHaveBeenCalled();
    expect(
      screen.getByRole<HTMLDialogElement>('dialog', { name: 'Preferences' })
        .open,
    ).toBe(true);
  });
});

function ConfirmationComposition({
  onConfirm,
  onOpenChange,
}: {
  onConfirm: () => void;
  onOpenChange: (isOpen: boolean) => void;
}): ReactElement {
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <Dialog
      aria-describedby="discard-description"
      footer={
        <>
          <Button
            ref={cancelButtonRef}
            onClick={() => onOpenChange(false)}
            variant="secondary"
          >
            Keep editing
          </Button>
          <Button onClick={onConfirm} variant="critical">
            Discard changes
          </Button>
        </>
      }
      initialFocusRef={cancelButtonRef}
      isOpen
      onOpenChange={onOpenChange}
      role="alertdialog"
      size="small"
      title="Discard changes?"
    >
      <span id="discard-description">Unsaved changes will be lost.</span>
    </Dialog>
  );
}

describe('Dialog confirmation composition', () => {
  it('focuses the safe action and forwards both decisions', () => {
    const handleConfirm = vi.fn();
    const handleOpenChange = vi.fn();

    render(
      <ConfirmationComposition
        onConfirm={handleConfirm}
        onOpenChange={handleOpenChange}
      />,
    );

    const dialog = screen.getByRole('alertdialog', {
      name: 'Discard changes?',
    });
    const cancelButton = screen.getByRole('button', { name: 'Keep editing' });

    expect(dialog.getAttribute('aria-describedby')).toBeTruthy();
    expect(document.activeElement).toBe(cancelButton);

    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    fireEvent.click(cancelButton);

    expect(handleConfirm).toHaveBeenCalledTimes(1);
    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('Dialog editor integration', () => {
  it.each([
    ['explicit', { preventScroll: true }],
    ['fallback', { preventScroll: true }],
    ['explicit', undefined],
    ['fallback', undefined],
  ] as const)(
    'uses %s restoration with the latest focus options %j on close and open unmount',
    (kind, options) => {
      const trigger = document.createElement('button');
      const target = document.createElement(
        kind === 'explicit' ? 'textarea' : 'div',
      );
      document.body.append(trigger, target);
      trigger.focus();
      const targetFocus = vi.spyOn(target, 'focus');
      if (kind === 'fallback') {
        targetFocus.mockImplementation(() => {});
      }
      const fallbackFocus = vi.spyOn(trigger, 'focus');
      const renderDialog = (
        isOpen: boolean,
        returnFocusOptions: FocusOptions | undefined,
      ): ReactElement => (
        <Dialog
          title="Editor sheet"
          isOpen={isOpen}
          returnFocus={() => target}
          returnFocusOptions={returnFocusOptions}
          onOpenChange={() => {}}
        >
          <input aria-label="Draft" />
        </Dialog>
      );
      const { rerender, unmount } = render(
        renderDialog(true, { preventScroll: false }),
      );
      const expectedCalls = options === undefined ? [[]] : [[options]];
      const expectedFallbackCalls = kind === 'fallback' ? expectedCalls : [];
      const expectedTarget = kind === 'explicit' ? target : trigger;

      screen.getByRole('textbox', { name: 'Draft' }).focus();
      rerender(renderDialog(false, options));
      expect(targetFocus.mock.calls).toEqual(expectedCalls);
      expect(fallbackFocus.mock.calls).toEqual(expectedFallbackCalls);
      expect(document.activeElement).toBe(expectedTarget);

      trigger.focus();
      rerender(renderDialog(true, { preventScroll: false }));
      screen.getByRole('textbox', { name: 'Draft' }).focus();
      targetFocus.mockClear();
      fallbackFocus.mockClear();
      rerender(renderDialog(true, options));
      expect(targetFocus).not.toHaveBeenCalled();
      expect(fallbackFocus).not.toHaveBeenCalled();
      unmount();
      expect(targetFocus.mock.calls).toEqual(expectedCalls);
      expect(fallbackFocus.mock.calls).toEqual(expectedFallbackCalls);
      expect(document.activeElement).toBe(expectedTarget);
      trigger.remove();
      target.remove();
    },
  );

  it('resolves explicit return focus after the native dialog closes and on unmount', () => {
    const target = document.createElement('textarea');
    document.body.append(target);
    const onOpenChange = vi.fn();
    const getTarget = vi.fn(() => {
      expect(
        document.querySelector('dialog')?.hasAttribute('open') ?? false,
      ).toBe(false);
      return target;
    });
    const { rerender, unmount } = render(
      <Dialog
        isOpen
        onOpenChange={onOpenChange}
        returnFocus={getTarget}
        title="Editor sheet"
        showCloseButton={false}
        bodyPadding="none"
        position="top"
      >
        Content
      </Dialog>,
    );
    expect(screen.queryByRole('button', { name: 'Close dialog' })).toBeNull();
    expect(screen.getByRole('dialog').dataset.position).toBe('top');
    rerender(
      <Dialog
        isOpen={false}
        onOpenChange={onOpenChange}
        returnFocus={getTarget}
        title="Editor sheet"
      >
        Content
      </Dialog>,
    );
    expect(document.activeElement).toBe(target);
    rerender(
      <Dialog
        isOpen
        onOpenChange={onOpenChange}
        returnFocus={{ current: target }}
        title="Editor sheet"
      >
        Content
      </Dialog>,
    );
    unmount();
    expect(document.activeElement).toBe(target);
    target.remove();
  });

  it('honors dismissal opt-outs, IME Escape and detached return targets', () => {
    const change = vi.fn();
    const { rerender } = render(
      <Dialog
        isOpen
        onOpenChange={change}
        closeOnEscape={false}
        closeOnBackdropClick={false}
        title="Editor"
      >
        <input aria-label="Draft" />
      </Dialog>,
    );
    let dialog = screen.getByRole('dialog');
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    fireEvent.click(dialog);
    expect(change).not.toHaveBeenCalled();
    rerender(
      <Dialog
        isOpen
        onOpenChange={change}
        returnFocus={document.createElement('button')}
        title="Editor"
      >
        <input aria-label="Draft" />
      </Dialog>,
    );
    dialog = screen.getByRole('dialog');
    const input = screen.getByRole('textbox');
    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    fireEvent.compositionEnd(input);
    fireEvent.keyDown(input, { key: 'Escape', keyCode: 229 });
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(change).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(change).toHaveBeenCalledWith(false);
    rerender(
      <Dialog
        isOpen={false}
        onOpenChange={change}
        returnFocus={document.createElement('button')}
        title="Editor"
      >
        Content
      </Dialog>,
    );
  });
});

it.each([false, '', 0, null, undefined])(
  'does not render a footer for %s',
  (footer) => {
    const { container } = render(
      <Dialog title="Settings" isOpen onOpenChange={() => {}} footer={footer}>
        Content
      </Dialog>,
    );
    expect(container.querySelector('footer')).toBeNull();
  },
);

it.each(['null', 'detached', 'disabled'] as const)(
  'falls back from a %s returnFocus on close and open unmount',
  (kind) => {
    const trigger = document.createElement('button');
    const target = document.createElement('button');
    document.body.append(trigger);
    if (kind === 'disabled') {
      target.disabled = true;
      document.body.append(target);
    }
    trigger.focus();
    const returnFocus = kind === 'null' ? () => null : { current: target };
    const renderDialog = (isOpen: boolean): ReactElement => (
      <Dialog
        title="Return"
        isOpen={isOpen}
        returnFocus={returnFocus}
        onOpenChange={() => {}}
      >
        <input aria-label="Draft" />
      </Dialog>
    );
    const { rerender, unmount } = render(renderDialog(true));
    screen.getByRole('textbox').focus();
    rerender(renderDialog(false));
    expect(document.activeElement).toBe(trigger);
    rerender(renderDialog(true));
    screen.getByRole('textbox').focus();
    unmount();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
    target.remove();
  },
);

it('blocks repeated Escape keydowns but reconciles an unexpected native close', () => {
  const change = vi.fn();
  render(
    <Dialog title="Locked" isOpen closeOnEscape={false} onOpenChange={change}>
      <input />
    </Dialog>,
  );
  const input = screen.getByRole('textbox');
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
  const dialog = screen.getByRole('dialog');
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  expect(change).not.toHaveBeenCalled();
  dialog.removeAttribute('open');
  fireEvent(dialog, new Event('close'));
  expect(change).toHaveBeenCalledExactlyOnceWith(false);
});

it('clears abandoned composition on blur and composing input removal', () => {
  const change = vi.fn();
  const renderDialog = (showInput: boolean): ReactElement => (
    <Dialog title="Compose" isOpen onOpenChange={change}>
      {showInput && <input />}
      <button>Continue</button>
    </Dialog>
  );
  const { rerender } = render(renderDialog(true));
  const input = screen.getByRole('textbox');
  fireEvent.compositionStart(input);
  fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
  fireEvent.blur(input);
  fireEvent(
    screen.getByRole('dialog'),
    new Event('cancel', { cancelable: true }),
  );
  expect(change).toHaveBeenCalledTimes(1);
  fireEvent.compositionStart(input);
  fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
  rerender(renderDialog(false));
  fireEvent(
    screen.getByRole('dialog'),
    new Event('cancel', { cancelable: true }),
  );
  expect(change).toHaveBeenCalledTimes(2);
});
