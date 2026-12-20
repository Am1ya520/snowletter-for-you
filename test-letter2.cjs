'use strict';

// No browser or packages required: node --test test-letter2.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const script = read('letter2.js');
const html = read('letter2.html');
const css = read('letter2.css');
const REVEAL = '骗你的啦，逗你玩的';
const width = 348;
const height = 640;
const font = width * .047;
const rows = Math.floor(height / (font * 1.54));
const chars = Math.floor(width / (font * 3.46)) * 3;
const step = (r) => 10 + 190 * .78 ** r;
const startOf = (r) => Array.from({ length: r }, (_, i) => (chars + (i === 0 ? 1 : 0)) * step(i)).reduce((a, b) => a + b, 0);
const fillEnd = startOf(rows);
const rollEnd = fillEnd + 4_000;
const holdEnd = rollEnd + 1_000;
const crescendoEnd = holdEnd + 850;
const clearEnd = crescendoEnd + 200;
const quietEnd = clearEnd + 1_500;
const warmEnd = quietEnd + 2_000;
const afterwordStart = warmEnd + (REVEAL.length - 1) * 150 + 1_000;
const returnStart = afterwordStart + 650;
const returnEnd = returnStart + 550;

function events() {
  const listeners = new Map();
  return {
    addEventListener(name, listener) { listeners.set(name, [...(listeners.get(name) || []), listener]); },
    dispatch(name, event = {}) { for (const listener of listeners.get(name) || []) listener(event); }
  };
}

function element(tag = '', document) {
  const attributes = new Map();
  const href = tag.match(/href="([^"]+)"/);
  if (href) attributes.set('href', href[1].replaceAll('&amp;', '&'));
  let text = '';
  return {
    ...events(),
    hidden: /\bhidden(?=\s|>)/.test(tag), removed: 0, children: [], className: '', style: {},
    set textContent(value) { text = value; this.children = []; },
    get textContent() { return text + this.children.map((child) => child.textContent).join(''); },
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    removeAttribute: (name) => attributes.delete(name),
    appendChild(child) { child.parentElement = this; this.children.push(child); },
    removeChild(child) {
      assert.equal(child.parentElement, this);
      this.children.splice(this.children.indexOf(child), 1);
      child.parentElement = null;
      child.removed++;
    },
    focus() { document.activeElement = this; }
  };
}

function load({ storage = new Map(), blocked = false, type = 'navigate', search = '', reduced = false, entry = { state: null } } = {}) {
  const nodes = {};
  const scene = element();
  scene.dataset = {};
  const document = Object.assign(events(), { hidden: false, getElementById: (id) => nodes[id], createElement: () => element('', document) });
  for (const id of ['unease', 'unease-text', 'escape-link', 'warmth', 'reveal', 'reveal-text', 'afterword', 'return-link']) {
    const tag = html.match(new RegExp(`<[^>]+\\bid="${id}"[^>]*>`))[0];
    nodes[id] = element(tag, document);
    scene.appendChild(nodes[id]);
  }
  Object.assign(nodes['unease-text'], { clientWidth: width, clientHeight: height });
  nodes.unease.appendChild(nodes['unease-text']);
  const frames = new Map();
  const preference = { matches: reduced };
  let clock = 0;
  let nextFrame = 1;
  const window = Object.assign(events(), {
    location: { search },
    history: { get state() { return entry.state; }, replaceState(value) { entry.state = value; } },
    performance: { getEntriesByType: () => [{ type }] },
    matchMedia: () => preference,
    requestAnimationFrame(callback) { frames.set(nextFrame, callback); return nextFrame++; },
    cancelAnimationFrame(id) { frames.delete(id); },
  });
  Object.defineProperty(window, 'sessionStorage', {
    get() {
      if (blocked) throw new Error('Storage unavailable');
      return { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) };
    }
  });
  vm.runInNewContext(script, { Date: { now: () => clock }, window, document }, { filename: 'letter2.js' });
  return {
    nodes, scene, frames, storage, entry, document, window, preference, phase: () => scene.dataset.phase,
    stack: nodes['unease-text'].children[0],
    at(ms) { clock = ms; },
    tick(ms) {
      this.at(ms);
      const due = [...frames.values()];
      frames.clear();
      for (const callback of due) callback();
    }
  };
}

function visible(line) {
  return line.children.flatMap((word) => word.children)
    .filter((char) => char.className.includes('is-typed')).map((char) => char.textContent).join('');
}

const near = (actual, expected) => assert.ok(Math.abs(Number(actual) - expected) < 1e-6, `${actual} != ${expected}`);

// First paint is black even before either asset loads. The original letter is still reachable without scripting.
test('mobile metadata, versioned relative asset URLs, black first paint, no-script link and accessible escape', () => {
  assert.match(html, /name="viewport"[^>]*width=device-width/);
  assert.match(html, /href="\.\/letter2\.css\?v=3\.2"/);
  assert.match(html, /src="\.\/letter2\.js\?v=3\.2"/);
  assert.match(html, /<style>html, body \{ background: #000; \}<\/style>[\s\S]*<link/);
  assert.match(html, /<noscript>[\s\S]*href="\.\/\?open=1#letter"[\s\S]*<\/noscript>/);
  assert.match(html, /id="escape-link"[^>]*href="\.\/\?open=1#letter"/);
  assert.match(css, /\.unease\s*\{[^}]*z-index: 0;[^}]*pointer-events: none;/);
  assert.match(css, /\.unease-crescendo\s*\{[^}]*pointer-events: none;/);
  assert.match(css, /\.escape-link\s*\{[^}]*z-index: 1;[^}]*min-width: 44px;[^}]*min-height: 44px;/);
  assert.match(css, /\.escape-link:focus\s*\{[^}]*opacity: 1/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(script, /set(?:Timeout|Interval)\b|\?\./);
});

test('fills from the top at 200 ms/character, accelerates by row, and styles words stably', () => {
  const page = load();
  const { stack } = page;
  assert.equal(page.phase(), 'fill');
  assert.equal(stack.children.length, 1);
  assert.equal(visible(stack.children[0]), '我');
  const original = stack.children[0].children[0];
  const originalStyle = { ...original.style };
  assert.equal(original.className, 'unease-word');
  assert.equal(stack.children[0].children[1].className, 'unease-word is-red');
  assert.notDeepEqual(originalStyle, stack.children[0].children[1].style);
  page.tick(199);
  assert.equal(visible(stack.children[0]), '我');
  page.tick(200);
  assert.equal(visible(stack.children[0]), '我会');
  page.tick(400);
  assert.equal(visible(stack.children[0]), '我会一');
  page.tick(startOf(1));
  assert.equal(visible(stack.children[0]), '我会一直看着你' + '看着你'.repeat(chars / 3 - 2));
  assert.equal(visible(stack.children[1]), '看');
  page.tick(startOf(1) + step(1) + .001);
  assert.equal(visible(stack.children[1]), '看着');
  assert.equal(stack.children[0].children[0], original);
  assert.deepEqual(original.style, originalStyle);
  assert.equal(stack.children[1].children[0].className, 'unease-word is-red');
});

test('four seconds of rolling retain nearby rows, then hold a full, motionless final viewport for one second', () => {
  const page = load();
  const { stack, nodes } = page;
  page.tick(fillEnd - 1);
  assert.equal(page.phase(), 'fill');
  assert.equal(stack.children.length, rows);
  const last = stack.children[rows - 1];
  page.tick(fillEnd + 110);
  assert.equal(page.phase(), 'roll');
  assert.match(stack.style.transform, /translateY\(-\d/);
  assert.equal(stack.children.length, rows + 1);
  assert.equal(stack.children[rows - 1], last);
  assert.ok(visible(stack.children[rows]).length < chars);
  page.tick(fillEnd + 230);
  assert.equal(stack.children[rows - 2], last);
  page.tick(rollEnd);
  assert.equal(page.phase(), 'hold');
  assert.equal(stack.children.length, rows);
  assert.ok(stack.children.every((line) => visible(line).length === chars));
  const heldRows = [...stack.children];
  const heldTransform = stack.style.transform;
  page.tick(holdEnd - 1);
  assert.equal(page.phase(), 'hold');
  assert.equal(stack.style.transform, heldTransform);
  assert.deepEqual(stack.children, heldRows);
  assert.equal(nodes['unease-text'].children.length, 1);
  page.tick(crescendoEnd + 100);
  assert.equal(page.phase(), 'clear');
  assert.ok(Number(nodes.unease.style.opacity) > 0 && Number(nodes.unease.style.opacity) < .5);
  page.tick(clearEnd);
  assert.equal(page.phase(), 'quiet');
  assert.equal(nodes.unease.removed, 1);
  assert.equal(nodes['escape-link'].hidden, false);
});

function crescendoTrack(page) {
  return page.nodes['unease-text'].children.find((node) => node.className === 'unease-crescendo');
}

const wordScale = (word) => Number(word.style.transform.match(/scale\(([^)]+)\)/)[1]);

test('crescendo enters from seeded directions, grows smoothly, and freezes for the 200 ms clear', () => {
  const page = load();
  assert.equal(crescendoTrack(page), undefined);
  page.tick(holdEnd + 225);
  assert.equal(page.phase(), 'crescendo');
  const overlay = crescendoTrack(page);
  const words = [...overlay.children];
  assert.equal(words.length, 5);
  assert.ok(words.every((word) => word.textContent === '看着你'));
  assert.equal(new Set(words.map((word) => word.style.transform)).size, words.length);
  assert.ok(Number(words[0].style.opacity) > 0);
  assert.equal(words.at(-1).style.opacity, '0');
  const initialScales = words.map(wordScale);

  page.tick(crescendoEnd - 1);
  const peak = words.map((word) => ({ ...word.style }));
  assert.deepEqual(overlay.children, words);
  assert.ok(words.every((word, index) => wordScale(word) > initialScales[index]));
  // The CJK word spans more than 80% of the available width at its peak.
  assert.ok(wordScale(words.at(-1)) * 20 * 3 > width * .8);
  const replay = load();
  replay.tick(crescendoEnd - 1);
  assert.deepEqual(crescendoTrack(replay).children.map((word) => word.style), peak);

  page.tick(crescendoEnd);
  assert.equal(page.phase(), 'clear');
  const frozen = words.map((word) => ({ ...word.style }));
  page.tick(clearEnd - 1);
  assert.equal(page.phase(), 'clear');
  assert.deepEqual(words.map((word) => word.style), frozen);
  assert.equal(page.frames.size, 1);
  page.tick(clearEnd);
  assert.equal(crescendoTrack(page), undefined);
  assert.equal(page.phase(), 'quiet');
});

test('resize and motion preference changes reuse the same frame and preserve the active timeline', () => {
  const page = load();
  page.tick(crescendoEnd - 40);
  const overlay = crescendoTrack(page);
  const finale = overlay.children.at(-1);
  const scale = wordScale(finale);
  page.nodes['unease-text'].clientWidth = 640;
  page.nodes['unease-text'].clientHeight = 348;
  page.window.dispatch('resize');
  page.tick(crescendoEnd - 39);
  assert.equal(crescendoTrack(page), overlay);
  assert.ok(wordScale(finale) > scale);
  page.preference.matches = true;
  page.tick(crescendoEnd - 38);
  assert.equal(crescendoTrack(page), undefined);
  assert.equal(page.stack.style.opacity, '');
  assert.equal(page.frames.size, 1);
  page.tick(clearEnd);
  assert.equal(page.phase(), 'quiet');
});

test('one wall-clock progression goes black, preserves the warm typography and control delays, and never rewinds', () => {
  const page = load();
  const { nodes, window, document, frames } = page;
  page.tick(quietEnd - 1);
  assert.equal(page.phase(), 'quiet');
  assert.equal(nodes.warmth.style.opacity, undefined);
  assert.equal(nodes.reveal.hidden, true);
  page.tick(quietEnd + 1_000);
  assert.equal(page.phase(), 'warming');
  near(nodes.warmth.style.opacity, .5);
  page.tick(warmEnd + .001);
  assert.equal(nodes['reveal-text'].textContent, '骗');
  assert.equal(nodes.afterword.hidden, true);
  page.tick(afterwordStart - 1);
  assert.equal(nodes['reveal-text'].textContent, REVEAL);
  assert.equal(nodes.afterword.hidden, true);
  page.tick(afterwordStart + 325);
  near(nodes.afterword.style.opacity, .5);
  assert.equal(nodes['return-link'].hidden, true);
  page.tick(returnStart + 275);
  near(nodes['return-link'].style.opacity, .5);
  assert.equal(nodes['return-link'].getAttribute('tabindex'), '-1');
  nodes['escape-link'].focus();
  page.tick(returnEnd + .001);
  assert.equal(page.phase(), 'done');
  assert.equal(document.activeElement, nodes['return-link']);
  assert.equal(nodes['escape-link'].hidden, true);
  assert.equal(frames.size, 0);
  page.at(500);
  window.dispatch('pageshow', { persisted: true });
  document.dispatch('visibilitychange');
  assert.equal(page.phase(), 'done');
  assert.equal(nodes.unease.removed, 1);
  assert.equal(frames.size, 0);
});

test('visibility catch-up and resize use one frame and never extend deadlines', () => {
  const page = load();
  page.tick(1_200);
  page.nodes['unease-text'].clientWidth = 640;
  page.nodes['unease-text'].clientHeight = 348;
  page.window.dispatch('resize');
  assert.equal(page.frames.size, 1);
  page.tick(1_201);
  assert.equal(page.stack.children[0].style.height, `${348 / Math.floor(348 / (640 * .047 * 1.54))}px`);
  page.document.hidden = true;
  page.document.dispatch('visibilitychange');
  assert.equal(page.frames.size, 0);
  page.at(quietEnd + 1_800);
  page.document.hidden = false;
  page.document.dispatch('visibilitychange');
  assert.equal(page.phase(), 'warming');
  near(page.nodes.warmth.style.opacity, .9);
  assert.equal(page.nodes.unease.removed, 1);
  assert.equal(page.frames.size, 1);
});

test('BFCache hides fear before a quick restore and catches up on a long absence', () => {
  const page = load();
  page.tick(700);
  page.window.dispatch('pagehide', { persisted: true });
  assert.equal(page.nodes.unease.hidden, true);
  assert.equal(page.frames.size, 0);
  page.at(800);
  page.window.dispatch('pageshow', { persisted: true });
  assert.equal(page.phase(), 'quiet');
  assert.equal(page.nodes.unease.removed, 1);
  page.tick(2_301);
  assert.equal(page.phase(), 'warming');

  const late = load();
  late.tick(800);
  late.window.dispatch('pagehide', { persisted: true });
  late.at(returnEnd + 1_000);
  late.window.dispatch('pageshow', { persisted: true });
  assert.equal(late.phase(), 'done');
  assert.equal(late.nodes['reveal-text'].textContent, REVEAL);
});

test('fresh entry replays in the same WebView and retains lite routing', () => {
  const first = load();
  const reopened = load({ storage: first.storage, search: '?lite=1', type: 'reload' });
  assert.equal(reopened.phase(), 'fill');
  assert.equal(reopened.nodes['escape-link'].getAttribute('href'), './?open=1&lite=1#letter');
});

test('opening line types the complete phrase', () => {
  const page = load();
  page.tick(1200);
  assert.equal(visible(page.stack.children[0]), '我会一直看着你');
});

test('same history entry shows ending without affecting other entries', () => {
  const first = load();
  const second = load({ entry: first.entry, search: '?a=b&lite=1' });
  assert.equal(second.phase(), 'done');
  assert.equal(second.nodes.unease.removed, 1);
  assert.equal(second.nodes['reveal-text'].textContent, REVEAL);
  assert.equal(second.nodes['return-link'].getAttribute('href'), './?open=1&lite=1#letter');
  assert.equal(second.nodes['escape-link'].hidden, true);
  assert.equal(second.frames.size, 0);
  assert.equal(load({ blocked: true, type: 'reload' }).phase(), 'fill');
  assert.equal(load({ blocked: true, type: 'back_forward', entry: first.entry }).phase(), 'done');
  assert.equal(load({ blocked: true }).phase(), 'fill');
});

test('escape uses native immediate navigation and permanently stops the animation, even on BFCache return', () => {
  const page = load({ search: '?lite=1' });
  const link = page.nodes['escape-link'];
  assert.equal(link.hidden, false);
  assert.equal(link.getAttribute('href'), './?open=1&lite=1#letter');
  link.dispatch('click', { ctrlKey: true });
  assert.equal(page.phase(), 'fill');
  page.tick(holdEnd + 225);
  assert.ok(crescendoTrack(page));
  link.dispatch('click', { preventDefault() { assert.fail('native navigation should not be prevented'); } });
  assert.equal(page.phase(), 'exited');
  assert.equal(crescendoTrack(page), undefined);
  assert.equal(page.nodes.unease.hidden, true);
  assert.equal(page.frames.size, 0);
  page.window.dispatch('pagehide', { persisted: true });
  page.at(returnEnd + 1_000);
  page.window.dispatch('pageshow', { persisted: true });
  page.document.dispatch('visibilitychange');
  assert.equal(page.phase(), 'exited');
  assert.equal(page.nodes.reveal.hidden, true);
  assert.equal(page.nodes.warmth.style.opacity, '0');
  assert.equal(page.frames.size, 0);
});

test('reduced motion uses static unrotated text, no scrolling or fades, and preserves the warm order', () => {
  const page = load({ reduced: true });
  const clearEnd = holdEnd + 200;
  const quietEnd = clearEnd + 1_500;
  const warmEnd = quietEnd + 2_000;
  const row = page.stack.children[0];
  const initial = visible(row);
  const offset = page.stack.style.transform;
  assert.equal(initial, '我会一直看着你' + '看着你'.repeat(chars / 3 - 2));
  assert.equal(row.children[0].style.transform, undefined);
  assert.equal(row.children[1].className, 'unease-word');
  page.tick(fillEnd + 3_000);
  assert.equal(visible(page.stack.children[0]), initial);
  assert.equal(page.stack.style.transform, offset);
  page.tick(holdEnd + 100);
  assert.equal(page.nodes.unease.style.opacity, '0');
  page.tick(clearEnd);
  assert.equal(page.phase(), 'quiet');
  page.tick(quietEnd + .001);
  assert.equal(page.nodes.warmth.style.opacity, '1');
  page.tick(warmEnd + .001);
  assert.equal(page.nodes['reveal-text'].textContent, REVEAL);
  page.tick(warmEnd + 1_000.001);
  assert.equal(page.nodes.afterword.style.opacity, '1');
  page.tick(warmEnd + 1_650.001);
  assert.equal(page.nodes['return-link'].style.opacity, '1');
});
