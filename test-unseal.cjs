const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Target {
  constructor() {
    this.classNames = new Set();
    this.handlers = new Map();
    this.classList = {
      add: (...names) => names.forEach(name => this.classNames.add(name)),
      remove: (...names) => names.forEach(name => this.classNames.delete(name)),
      toggle: (name, force) => force ? this.classNames.add(name) : this.classNames.delete(name)
    };
  }
  addEventListener(type, handler) { this.handlers.set(type, handler); }
  removeEventListener(type) { this.handlers.delete(type); }
  emit(type, props) {
    const event = { type, defaultPrevented: false, cancelable: true, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() {}, ...props };
    this.handlers.get(type)?.(event);
    return event;
  }
}

const source = fs.readFileSync(require.resolve('./unseal.js'), 'utf8');
function setup({ search = '', reduced = false, supports = true, showOnOpen = false } = {}) {
  const window = new Target();
  const envelope = new Target();
  const open = new Target();
  const letter = { hidden: true };
  const cover = { style: new Map() };
  const sheet = new Target();
  let front;
  sheet.cloneNode = () => new Target();
  sheet.parentNode = cover;
  cover.appendChild = node => { front = node; node.parentNode = cover; };
  cover.removeChild = node => { assert.equal(node, front); front = null; };
  cover.style.setProperty = cover.style.set.bind(cover.style);
  cover.style.removeProperty = cover.style.delete.bind(cover.style);
  envelope.hidden = true;
  envelope.querySelector = selector => ({ '.envelope': cover, '.envelope-sheet': sheet })[selector];
  window.CSS = { supports: () => supports };
  window.PointerEvent = function PointerEvent() {};
  window.innerWidth = 390;
  cover.offsetWidth = 288;
  window.location = { search };
  const motion = new Target();
  motion.matches = reduced;
  window.matchMedia = () => motion;
  let timeout;
  window.setTimeout = handler => { timeout = handler; return 1; };
  window.clearTimeout = () => { timeout = undefined; };
  vm.runInNewContext(source, { window });
  const opened = [];
  const unmount = window.SnowUnseal.mount({ envelope, open, letter, onOpen: event => {
    opened.push(event);
    if (showOnOpen) envelope.hidden = false;
  } });
  const emit = (target, type, x, y, props) => target.emit(type, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, ...props });
  const start = props => {
    emit(window, 'pointerdown', 0, 0, props); // Window capture precedes the button listener.
    return emit(open, 'pointerdown', 0, 0, props);
  };
  const move = (x, y, props) => emit(window, 'pointermove', x, y, props);
  const end = (x, y, props) => emit(window, 'pointerup', x, y, props);
  return { window, envelope, open, cover, letter, opened, motion, unmount, start, move, end, finishRebound: () => timeout?.(), front: () => front };
}

{
  const t = setup();
  assert(t.open.classNames.has('unseal-swipe-ready'));
  assert(t.front().classNames.has('envelope-sheet-front'));
  t.start();
  assert(t.move(42, 5).defaultPrevented);
  assert.equal(t.envelope.hidden, false);
  assert.equal(t.cover.style.get('--unseal-x'), '42px');
  t.move(63, 4, { pointerId: 2 });
  assert.equal(t.cover.style.get('--unseal-x'), '42px');
  t.end(72, 3);
  assert.equal(t.opened.length, 1);
  assert.equal(t.opened[0], undefined);
  assert.equal(t.envelope.hidden, true);
  assert(!t.envelope.classNames.has('unseal-preview'));
  assert(t.open.emit('click', { detail: 1 }).defaultPrevented);
  assert.equal(t.opened.length, 1);
  assert(!t.open.emit('click', { detail: 0 }).defaultPrevented);
  assert.equal(t.opened.length, 2);
  t.unmount();
  assert(!t.open.classNames.has('unseal-swipe-ready'));
  assert.equal(t.front(), null);
  t.open.emit('click', { detail: 0 });
  assert.equal(t.opened.length, 2);
}

{
  const t = setup({ showOnOpen: true });
  t.window.innerWidth = 800;
  t.start();
  t.move(67, 3);
  t.end(68, 3);
  assert.equal(t.envelope.hidden, false);
  assert(t.envelope.classNames.has('unseal-commit'));
  assert(!t.envelope.classNames.has('unseal-preview'));
  assert.equal(t.cover.style.get('--unseal-release-x'), '68px');
  t.envelope.hidden = true;
  t.open.emit('click', { detail: 0 });
  assert(!t.envelope.classNames.has('unseal-commit'));
  assert(!t.cover.style.has('--unseal-release-x'));
}

for (const x of [-80, 30]) {
  const t = setup();
  t.start();
  t.move(x, 2);
  t.end(x, 2);
  assert(t.envelope.classNames.has('unseal-rebound'));
  assert.equal(t.envelope.hidden, false);
  assert(t.open.emit('click', { detail: 1 }).defaultPrevented);
  assert.equal(t.opened.length, 0);
  t.finishRebound();
  assert.equal(t.envelope.hidden, true);
  t.start();
  t.end(1, 1);
  assert(!t.open.emit('click', { detail: 1 }).defaultPrevented);
  assert.equal(t.opened.length, 1);
}

for (const [x, y] of [[5, 65], [25, 28]]) {
  const t = setup();
  t.start();
  assert(!t.move(x, y).defaultPrevented);
  t.end(x, y);
  assert.equal(t.envelope.hidden, true);
  assert(t.open.emit('click', { detail: 1 }).defaultPrevented);
  assert.equal(t.opened.length, 0);
}

{
  const t = setup();
  t.start();
  t.move(61, 3);
  t.window.emit('pointercancel', { pointerId: 1 });
  assert(t.envelope.classNames.has('unseal-rebound'));
  assert.equal(t.opened.length, 0);
  t.finishRebound();
  assert.equal(t.envelope.hidden, true);
  t.start();
  t.move(62, 2);
  t.motion.matches = true;
  t.motion.emit('change');
  assert.equal(t.envelope.hidden, true);
  assert(!t.open.classNames.has('unseal-swipe-ready'));
}

for (const options of [{ search: '?lite=1' }, { reduced: true }, { supports: false }]) {
  const t = setup(options);
  assert(!t.open.classNames.has('unseal-swipe-ready'));
  t.start();
  t.move(74, 2);
  t.end(74, 2);
  assert.equal(t.opened.length, 0);
  assert.equal(t.envelope.hidden, true);
  t.open.emit('click', { detail: 1 });
  assert.equal(t.opened.length, 1);
}

{
  const t = setup({ showOnOpen: true });
  t.start({ pointerType: 'touch', clientX: 0 });
  t.move(105, 2, { pointerType: 'touch' });
  assert.ok(parseFloat(t.cover.style.get('--unseal-x')) <= 45, 'mobile preview must not clip the envelope');
  t.end(105, 2, { pointerType: 'touch' });
  assert.equal(t.opened.length, 1);
}

{
  const t = setup({ showOnOpen: true });
  t.start({ pointerType: 'touch' });
  t.move(90, 2);
  // Touch initially captures on the inner span; transfer to the button bubbles this event.
  t.open.emit('lostpointercapture', { pointerId: 1, target: {} });
  t.end(90, 2);
  assert.equal(t.opened.length, 1);
  assert(t.window.emit('click', { detail: 1 }).defaultPrevented, 'a retargeted post-swipe click must not reach the second-letter link');
  t.window.emit('pointerdown', { pointerId: 2 });
  assert(!t.window.emit('click', { detail: 1 }).defaultPrevented, 'a separate tap is allowed immediately');
}

console.log('Unseal pointer, click, fallback, and cleanup tests passed.');
