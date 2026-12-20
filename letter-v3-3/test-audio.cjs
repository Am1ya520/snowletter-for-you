'use strict';

// No browser or dependencies: run with `node test-audio.cjs`.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

class EventTargetStub {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) || [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }
  dispatch(type) {
    for (const listener of this.listeners.get(type) || []) {
      listener.call(this, { type, target: this });
    }
  }
}

class ElementStub extends EventTargetStub {
  constructor() {
    super();
    this.attributes = new Map();
    this.textContent = '';
    this.hidden = false;
    this.focusCalls = [];
    this.scrollCalls = [];
    this.classes = new Set();
    this.classList = { add: (name) => this.classes.add(name) };
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  focus(options) { this.focusCalls.push(options); }
  scrollIntoView(options) { this.scrollCalls.push(options); }
  getContext(kind) {
    assert.equal(kind, '2d');
    return null; // Skip both tree and snow rendering deliberately.
  }
}

function createApp({ search = '', bridge = false, behaviors = [] } = {}) {
  const ids = ['letter', 'open-letter', 'soundtrack', 'music', 'audio-status',
    'close-letter', 'lite-link', 'tree', 'snowfield', 'unsealing', 'letter2-link'];
  const elements = Object.fromEntries(ids.map((id) => [id, new ElementStub()]));
  const document = new EventTargetStub();
  document.body = new ElementStub();
  document.hidden = false;
  document.getElementById = (id) => {
    assert.ok(elements[id], `Unexpected element lookup: ${id}`);
    return elements[id];
  };
  elements.letter.hidden = true;
  const label = new ElementStub();
  elements.music.querySelector = (selector) => {
    assert.equal(selector, 'span');
    return label;
  };
  const audio = elements.soundtrack;
  audio.paused = true;
  audio.playCalls = 0;
  audio.pauseCalls = 0;
  audio.play = () => {
    audio.playCalls++;
    const behavior = behaviors.shift() || 'success';
    if (behavior === 'throw') throw new Error('Synchronous playback failure');
    if (behavior === 'reject') return Promise.reject(new Error('Autoplay blocked'));
    if (typeof behavior === 'function') return behavior(audio);
    audio.paused = false;
    audio.dispatch('playing');
    return behavior === 'legacy' ? undefined : Promise.resolve();
  };
  audio.pause = () => {
    audio.pauseCalls++;
    audio.paused = true;
    audio.dispatch('pause');
  };
  const window = new EventTargetStub();
  window.matchMedia = () => ({ matches: false });
  if (bridge) window.WeixinJSBridge = {};
  const context = vm.createContext({
    window, document, location: { search }, URLSearchParams,
    requestAnimationFrame() { assert.fail('Null canvas must skip animation'); },
    cancelAnimationFrame() { assert.fail('Null canvas must skip animation'); }
  });
  vm.runInContext(source, context, { filename: 'app.js' });
  return { elements, document, audio, label,
    click: (id) => elements[id].dispatch('click'),
    bridgeEvent: (type) => document.dispatch(type) };
}

async function flushPromises() {
  // Drain play().then(...).catch(...) before the next user/bridge event.
  for (let i = 0; i < 4; i++) await Promise.resolve();
}

function assertPlaying(app) {
  assert.equal(app.audio.paused, false);
  assert.equal(app.elements.music.getAttribute('aria-pressed'), 'true');
  assert.equal(app.label.textContent, '暂停音乐');
  assert.equal(app.elements['audio-status'].textContent, '背景音乐正在播放');
}

function assertPaused(app) {
  assert.equal(app.audio.paused, true);
  assert.equal(app.elements.music.getAttribute('aria-pressed'), 'false');
  assert.equal(app.label.textContent, '开启音乐');
  assert.equal(app.elements['audio-status'].textContent, '音乐已暂停，点击开启音乐可播放');
}

const tests = [
  ['late Weixin and Yixin bridge events each attempt playback', async () => {
    for (const type of ['WeixinJSBridgeReady', 'YixinJSBridgeReady']) {
      const app = createApp();
      assert.equal(app.audio.playCalls, 0);
      app.bridgeEvent(type);
      await flushPromises();
      assert.equal(app.audio.playCalls, 1, type);
      assertPlaying(app);
      app.bridgeEvent(type);
      assert.equal(app.audio.playCalls, 1, 'Already playing must not restart');
      assert.equal(app.audio.volume, 0.35);
    }
  }],
  ['an already-present Weixin bridge attempts playback on startup', async () => {
    const app = createApp({ bridge: true });
    await flushPromises();
    assert.equal(app.audio.playCalls, 1);
    assertPlaying(app);
  }],
  ['rejected playback clears pending and a later bridge can retry', async () => {
    const app = createApp({ behaviors: ['reject', 'success'] });
    app.bridgeEvent('WeixinJSBridgeReady');
    await flushPromises();
    assert.equal(app.audio.playCalls, 1);
    assertPaused(app);
    app.bridgeEvent('YixinJSBridgeReady');
    await flushPromises();
    assert.equal(app.audio.playCalls, 2);
    assertPlaying(app);
  }],
  ['pending playback suppresses duplicate bridge and open-letter attempts', async () => {
    let rejectPending;
    const app = createApp({ behaviors: [() => new Promise((resolve, reject) => {
      rejectPending = reject;
    })] });
    app.bridgeEvent('WeixinJSBridgeReady');
    app.bridgeEvent('YixinJSBridgeReady');
    app.click('open-letter');
    assert.equal(app.audio.playCalls, 1);
    rejectPending(new Error('Autoplay blocked'));
    await flushPromises();
    app.click('music');
    await flushPromises();
    assert.equal(app.audio.playCalls, 2);
    assertPlaying(app);
  }],
  ['user pause survives both bridge events and opening; manual click resumes', async () => {
    const app = createApp({ bridge: true });
    await flushPromises();
    app.click('music');
    assert.equal(app.audio.pauseCalls, 1);
    assertPaused(app);
    app.bridgeEvent('WeixinJSBridgeReady');
    app.bridgeEvent('YixinJSBridgeReady');
    app.click('open-letter');
    await flushPromises();
    assert.equal(app.audio.playCalls, 1, 'Explicit pause must persist');
    assertPaused(app);
    assert.equal(app.elements.letter.hidden, false);
    assert.equal(app.elements['open-letter'].getAttribute('aria-expanded'), 'true');
    assert.equal(app.elements.letter.focusCalls.length, 1);
    app.click('music');
    await flushPromises();
    assert.equal(app.audio.playCalls, 2);
    assertPlaying(app);
  }],
  ['opening a letter retries playback after autoplay rejection', async () => {
    const app = createApp({ bridge: true, behaviors: ['reject', 'success'] });
    await flushPromises();
    assertPaused(app);
    app.click('open-letter');
    await flushPromises();
    assert.equal(app.audio.playCalls, 2);
    assertPlaying(app);
  }],
  ['synchronous play failure and legacy undefined play result are supported', async () => {
    const app = createApp({ behaviors: ['throw', 'legacy'] });
    app.bridgeEvent('WeixinJSBridgeReady');
    assertPaused(app);
    app.click('music');
    await flushPromises();
    assert.equal(app.audio.playCalls, 2);
    assertPlaying(app);
  }],
  ['lite mode shows the letter immediately without requiring audio playback', async () => {
    const app = createApp({ search: '?lite=1' });
    await flushPromises();
    assert.equal(app.elements.letter.hidden, false);
    assert.equal(app.elements['open-letter'].getAttribute('aria-expanded'), 'true');
    assert.ok(app.document.body.classes.has('lite'));
    assert.equal(app.elements['lite-link'].textContent, '返回雪夜版');
    assert.equal(app.elements['lite-link'].href, './');
    assert.equal(app.audio.playCalls, 0);
    app.click('open-letter');
    assert.equal(app.elements.letter.scrollCalls[0].behavior, 'auto');
  }]
];

(async () => {
  let failures = 0;
  for (const [name, run] of tests) {
    try {
      await run();
      console.log(`PASS ${name}`);
    } catch (error) {
      failures++;
      console.error(`FAIL ${name}`);
      console.error(error);
    }
  }
  console.log(`\n${tests.length - failures}/${tests.length} tests passed`);
  if (failures) process.exitCode = 1;
})();
