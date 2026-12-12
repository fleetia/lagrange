import assert from 'node:assert/strict';
import console from 'node:console';

import { Window } from 'happy-dom';

const window = new Window({ url: 'http://localhost' });

globalThis.window = window;
globalThis.document = window.document;
globalThis.HTMLElement = window.HTMLElement;
globalThis.HTMLDialogElement = window.HTMLDialogElement;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: window.navigator,
});

window.HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '');
};

window.HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open');
  window.setTimeout(() => this.dispatchEvent(new window.Event('close')), 0);
};

const [
  { default: React, StrictMode },
  { createRoot },
  { Dialog, IconTile, NumberField },
] = await Promise.all([
  import('react'),
  import('react-dom/client'),
  import('@fleetia/lagrange'),
]);
const { renderToString } = await import('react-dom/server');
const serverErrors = [];
const originalConsoleError = console.error;
console.error = (...args) => serverErrors.push(args);
try {
  const html = renderToString(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(NumberField, {
        defaultValue: '1200',
        onCommit: () => {},
      }),
      React.createElement(NumberField, {
        value: '12',
        stepping: true,
        steppingKeys: 'arrows',
        role: 'spinbutton',
        commitRef: React.createRef(),
        onCommit: () => {},
      }),
    ),
  );
  assert.match(html, /value="1,200"/);
  assert.match(html, /aria-valuenow="12"/);
  assert.deepEqual(serverErrors, []);
} finally {
  console.error = originalConsoleError;
}
const container = window.document.createElement('div');
const openChanges = [];
const tileRef = React.createRef();
const numberRef = React.createRef();
const numberControls = React.createRef();
const numberCommits = [];
const numberDrafts = [];
const legacyNumberRef = React.createRef();
const optimisticNumberRef = React.createRef();
const optimisticCommits = [];
let tileActivations = 0;
window.document.body.append(container);

const root = createRoot(container);
root.render(
  React.createElement(
    StrictMode,
    null,
    React.createElement(
      Dialog,
      {
        isOpen: true,
        onOpenChange: (isOpen) => openChanges.push(isOpen),
        title: 'React 18 dialog',
      },
      'Dialog content',
    ),
    React.createElement(IconTile, {
      icon: React.createElement('span', { 'aria-hidden': true }, '☆'),
      label: 'React 18 icon tile',
      onClick: () => {
        tileActivations += 1;
      },
      ref: tileRef,
    }),
    React.createElement(NumberField, {
      ref: numberRef,
      commitRef: numberControls,
      defaultValue: '0.2',
      step: 0.1,
      stepping: true,
      steppingKeys: 'arrows',
      min: 0,
      max: 1,
      stepValidation: 'none',
      role: 'spinbutton',
      onCommit: (value, details) => numberCommits.push([value, details.reason]),
      onDraftChange: (value) => numberDrafts.push(value),
    }),
    React.createElement(NumberField, {
      ref: legacyNumberRef,
      defaultValue: '12',
      role: 'spinbutton',
      onCommit: (value) => numberCommits.push([value, 'legacy']),
    }),
    React.createElement(NumberField, {
      ref: optimisticNumberRef,
      value: '10.25',
      name: 'optimistic-number',
      stepping: true,
      role: 'spinbutton',
      onCommit: (value, details) =>
        optimisticCommits.push([value, details.reason]),
    }),
  ),
);

await new Promise((resolve) => window.setTimeout(resolve, 50));

assert.deepEqual(openChanges, []);
assert.equal(window.document.querySelector('dialog')?.open, true);
assert.equal(tileRef.current?.tagName, 'BUTTON');
assert.equal(tileRef.current?.type, 'button');
assert.equal(
  tileRef.current?.querySelector('[data-lagrange-part="icon-tile-label"]')
    ?.textContent,
  'React 18 icon tile',
);
tileRef.current.click();
assert.equal(tileActivations, 1);

assert.deepEqual(numberCommits, []);
assert.equal(numberRef.current?.tagName, 'INPUT');
assert.equal(numberControls.current?.hasDraft(), false);
numberRef.current.dispatchEvent(
  new window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
);
await new Promise((resolve) => window.setTimeout(resolve, 0));
assert.equal(numberRef.current.value, '0.3');
assert.equal(numberRef.current.getAttribute('aria-valuenow'), '0.3');
assert.deepEqual(numberCommits, [[0.3, 'step']]);
assert.equal(numberControls.current.commit(), true);
assert.equal(numberControls.current.commit(), true);
assert.deepEqual(numberDrafts, []);
for (const key of ['PageUp', 'PageDown', 'Home', 'End']) {
  assert.equal(
    numberRef.current.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      }),
    ),
    true,
  );
}
assert.equal(numberRef.current.value, '0.3');
assert.deepEqual(numberCommits, [[0.3, 'step']]);

assert.equal(legacyNumberRef.current.getAttribute('aria-valuenow'), null);
assert.equal(
  legacyNumberRef.current.dispatchEvent(
    new window.KeyboardEvent('keydown', {
      key: 'ArrowUp',
      bubbles: true,
      cancelable: true,
    }),
  ),
  true,
);
assert.equal(legacyNumberRef.current.value, '12');

optimisticNumberRef.current.focus();
await new Promise((resolve) => window.setTimeout(resolve, 0));
for (const key of ['ArrowUp', 'ArrowDown', 'ArrowUp']) {
  optimisticNumberRef.current.dispatchEvent(
    new window.KeyboardEvent('keydown', { key, bubbles: true }),
  );
  await new Promise((resolve) => window.setTimeout(resolve, 0));
}
assert.equal(optimisticNumberRef.current.value, '11.25');
assert.deepEqual(optimisticCommits, [
  [11.25, 'step'],
  [10.25, 'step'],
  [11.25, 'step'],
]);
assert.equal(
  optimisticNumberRef.current.dispatchEvent(
    new window.KeyboardEvent('keydown', {
      key: 'PageUp',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    }),
  ),
  true,
);
optimisticNumberRef.current.blur();
await new Promise((resolve) => window.setTimeout(resolve, 0));
assert.equal(optimisticNumberRef.current.value, '10.25');
assert.equal(
  optimisticNumberRef.current.getAttribute('aria-valuenow'),
  '10.25',
);
assert.equal(
  container.querySelector('input[name="optimistic-number"]').value,
  '10.25',
);

root.unmount();
await Promise.resolve();
assert.deepEqual(numberCommits, [[0.3, 'step']]);
assert.deepEqual(numberDrafts, []);
window.close();
