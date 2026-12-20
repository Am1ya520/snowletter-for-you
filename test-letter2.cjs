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
const FEAR = '我会一直看着你\n看着你看着你......';
const REVEAL = '骗你的啦，逗你玩的';

function events() {
  const listeners = new Map();
  return {
    addEventListener(name, listener) { listeners.set(name, [...(listeners.get(name) || []), listener]); },
    dispatch(name, event = {}) { for (const listener of listeners.get(name) || []) listener(event); }
  };
}

function element(id) {
  const tag = html.match(new RegExp(`<[^>]+\\bid="${id}"[^>]*>`))?.[0];
  assert.ok(tag, `Missing #${id} in ${html.length} bytes of markup`);
  const attributes = new Map();
  const href = tag.match(/href="([^"]+)"/);
  if (href) attributes.set('href', href[1].replaceAll('&amp;', '&'));
  return {
    hidden: /\bhidden(?=\s|>)/.test(tag), removed: 0, textContent: '',
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    removeAttribute: (name) => attributes.delete(name),
    style: { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } },
    remove() { this.removed++; }
  };
}

function load({ storage = new Map(), blocked = false, type = 'navigate', search = '', reduced = false } = {}) {
  const scene = { dataset: {}, style: element('warmth').style };
  const nodes = Object.fromEntries(['unease', 'unease-text', 'warmth', 'reveal', 'reveal-text', 'afterword', 'return-link']
    .map((id) => [id, element(id)]));
  nodes.unease.parentElement = scene;
  const document = Object.assign(events(), { hidden: false, getElementById: (id) => nodes[id] });
  const frames = new Map();
  const preference = { matches: reduced };
  let clock = 100_000;
  let nextFrame = 1;
  const window = Object.assign(events(), {
    location: { search },
    performance: { getEntriesByType: () => [{ type }] },
    get sessionStorage() { return undefined; },
    matchMedia: () => preference,
    requestAnimationFrame(callback) { frames.set(nextFrame, callback); return nextFrame++; },
    cancelAnimationFrame: (id) => frames.delete(id),
  });
  Object.defineProperty(window, 'sessionStorage', {
    get() {
      if (blocked) throw new Error('Storage unavailable');
      return { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) };
    }
  });
  vm.runInNewContext(script, {
    Date: { now: () => clock }, Math: Object.assign(Object.create(Math), { random: () => .5 }),
    URLSearchParams, window, document
  }, { filename: 'letter2.js' });
  return {
    nodes, scene, frames, storage, document, window, preference, phase: () => scene.dataset.phase,
    at(ms) { clock = 100_000 + ms; },
    tick(ms) {
      this.at(ms);
      const due = [...frames.values()];
      frames.clear();
      for (const callback of due) callback();
    }
  };
}

test('mobile-friendly document uses only relative assets and offers a no-script route', () => {
  assert.match(html, /name="viewport"[^>]*width=device-width/);
  assert.match(html, /href="\.\/letter2\.css"/);
  assert.match(html, /src="\.\/letter2\.js"/);
  assert.match(html, /<noscript>[\s\S]*href="\.\/\?open=1#letter"[\s\S]*<\/noscript>/);
  assert.doesNotMatch(html, /<(?:img|audio|video|iframe)\b|https?:\/\//i);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('first act types both lines, loops, accelerates and applies a brief random glitch', () => {
  const page = load();
  assert.equal(page.phase(), 'fear');
  assert.equal(page.nodes['unease-text'].textContent, '我');
  page.tick(2_100);
  assert.equal(page.nodes['unease-text'].textContent, FEAR);
  page.tick(3_050);
  assert.ok(page.nodes['unease-text'].textContent.length < FEAR.length);
  assert.equal(page.scene.dataset.glitch, 'true');
  page.tick(3_160);
  assert.equal(page.scene.dataset.glitch, 'false');
  for (const [start, end] of [[0, 300], [11_900, 12_200]]) {
    // Each independent load uses a fresh tab, so no deliberate clock rollback is needed.
    const sample = load();
    sample.tick(start);
    const before = sample.nodes['unease-text'].textContent.length;
    sample.tick(end);
    const gain = sample.nodes['unease-text'].textContent.length - before;
    assert.equal(gain, start === 0 ? 2 : 5);
  }
});

test('one wall-clock progression clears, goes black, warms, types and fades in both ending controls', () => {
  const page = load();
  const { nodes, window, document, frames, scene } = page;
  page.tick(14_999);
  assert.equal(page.phase(), 'fear');
  page.tick(15_100);
  assert.equal(page.phase(), 'clear');
  assert.equal(nodes.unease.style.opacity, '0.5');
  page.tick(15_200);
  assert.equal(page.phase(), 'quiet');
  assert.equal(nodes.unease.removed, 1);
  assert.equal(scene.dataset.glitch, undefined);
  assert.equal(scene.style['--sway'], undefined);
  page.tick(16_699);
  assert.equal(page.phase(), 'quiet');
  assert.equal(nodes.reveal.hidden, true);
  page.tick(17_700);
  assert.equal(page.phase(), 'warming');
  assert.equal(nodes.warmth.style.opacity, '0.5');
  page.tick(18_700);
  assert.equal(nodes['reveal-text'].textContent, '骗');
  assert.equal(nodes.afterword.hidden, true);
  page.tick(19_900);
  assert.equal(nodes['reveal-text'].textContent, REVEAL);
  page.tick(20_899);
  assert.equal(nodes.afterword.hidden, true);
  page.tick(21_225);
  assert.equal(nodes.afterword.style.opacity, '0.5');
  assert.equal(nodes['return-link'].hidden, true);
  page.tick(21_825);
  assert.equal(nodes['return-link'].style.opacity, '0.5');
  page.tick(22_100);
  assert.equal(page.phase(), 'done');
  assert.equal(nodes['return-link'].getAttribute('href'), './?open=1#letter');
  assert.equal(nodes['return-link'].style.opacity, '1');
  assert.equal(frames.size, 0);
  page.at(500); // Clock correction and repeated lifecycle events never rewind the scene.
  window.dispatch('pageshow', { persisted: true });
  document.dispatch('visibilitychange');
  assert.equal(page.phase(), 'done');
  assert.equal(nodes.unease.removed, 1);
  assert.equal(frames.size, 0);
});

test('background visibility catches up without chaining or replaying missed stages', () => {
  const page = load();
  page.tick(1_200);
  page.document.hidden = true;
  page.document.dispatch('visibilitychange');
  assert.equal(page.frames.size, 0);
  page.at(18_500);
  page.document.hidden = false;
  page.document.dispatch('visibilitychange');
  assert.equal(page.phase(), 'warming');
  assert.equal(page.nodes.warmth.style.opacity, '0.9');
  assert.equal(page.nodes.unease.removed, 1);
  assert.equal(page.frames.size, 1);
  page.tick(25_000);
  assert.equal(page.phase(), 'done');
  assert.equal(page.frames.size, 0);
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
  page.tick(2_300);
  assert.equal(page.phase(), 'warming');

  const late = load();
  late.tick(800);
  late.window.dispatch('pagehide', { persisted: true });
  late.at(25_000);
  late.window.dispatch('pageshow', { persisted: true });
  assert.equal(late.phase(), 'done');
  assert.equal(late.nodes['reveal-text'].textContent, REVEAL);
});

test('the session is marked at the first view, repeat entries go straight to the ending', () => {
  const first = load();
  const second = load({ storage: first.storage, search: '?lite=1' });
  assert.equal(second.phase(), 'done');
  assert.equal(second.nodes.unease.removed, 1);
  assert.equal(second.nodes['reveal-text'].textContent, REVEAL);
  assert.equal(second.nodes['return-link'].getAttribute('href'), './?open=1&lite=1#letter');
  assert.equal(second.frames.size, 0);
  assert.equal(load().phase(), 'fear');
  assert.equal(load({ blocked: true, type: 'reload' }).phase(), 'done');
  assert.equal(load({ blocked: true, type: 'back_forward' }).phase(), 'done');
  assert.equal(load({ blocked: true }).phase(), 'fear');
});

test('reduced motion keeps text static and avoids fades and glitch, preserving the order', () => {
  const page = load({ reduced: true });
  assert.equal(page.nodes['unease-text'].textContent, FEAR);
  page.tick(3_050);
  assert.equal(page.nodes['unease-text'].textContent, FEAR);
  assert.equal(page.scene.dataset.glitch, 'false');
  assert.equal(page.scene.style['--sway'], undefined);
  page.tick(15_200);
  assert.equal(page.phase(), 'quiet');
  page.tick(16_700);
  assert.equal(page.nodes.warmth.style.opacity, '1');
  page.tick(18_700);
  assert.equal(page.nodes['reveal-text'].textContent, REVEAL);
  page.tick(19_700);
  assert.equal(page.nodes.afterword.style.opacity, '1');
  page.tick(20_350);
  assert.equal(page.nodes['return-link'].style.opacity, '1');
});
