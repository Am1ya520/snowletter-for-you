/* Winter adaptation of local-host-8080/love-confession (MIT).
 * Heart, Point and Branch are supplied by the unchanged upstream love.js. */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var lite = params.get('lite') === '1';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var letter = document.getElementById('letter');
  var open = document.getElementById('open-letter');
  var audio = document.getElementById('soundtrack');
  var music = document.getElementById('music');
  var status = document.getElementById('audio-status');
  var userPaused = false;
  var pending = false;
  function audioState(playing) {
    music.setAttribute('aria-pressed', String(playing));
    music.querySelector('span').textContent = playing ? '暂停音乐' : '开启音乐';
    status.textContent = playing ? '背景音乐正在播放' : '音乐已暂停，点击开启音乐可播放';
  }
  function tryPlay() {
    if (userPaused || pending || !audio.paused) return;
    pending = true;
    try {
      var source = audio.getAttribute('data-src');
      if (source && !audio.getAttribute('src')) audio.setAttribute('src', source);
      var result = audio.play();
      if (result && result.then) result.then(function () { pending = false; }).catch(function () { pending = false; audioState(false); });
      else pending = false;
    } catch (e) { pending = false; audioState(false); }
  }
  audio.volume = 0.35;
  audio.addEventListener('playing', function () { audioState(true); });
  audio.addEventListener('pause', function () { audioState(false); });
  audio.addEventListener('error', function () { pending = false; audioState(false); status.textContent = '音乐加载失败，信件仍可正常阅读'; });
  music.addEventListener('click', function () {
    if (!audio.paused) { userPaused = true; audio.pause(); }
    else { userPaused = false; tryPlay(); }
  });
  // Register before attempting playback; late bridge injection is also supported.
  document.addEventListener('WeixinJSBridgeReady', tryPlay, false);
  document.addEventListener('YixinJSBridgeReady', tryPlay, false);
  if (window.WeixinJSBridge) tryPlay();
  var envelope = document.getElementById('unsealing');
  var second = document.getElementById('letter2-link');
  var opening = false;
  var sealTimeout;
  var leaving = false;
  var transitionTimeout;
  var canAnimate = !reduced && !lite && window.CSS && typeof window.CSS.supports === 'function' &&
    window.CSS.supports('clip-path', 'polygon(0 0, 100% 0, 50% 100%)');

  function reveal(scroll, animate) {
    letter.hidden = false;
    if (animate) letter.classList.add('letter-reveal');
    open.setAttribute('aria-expanded', 'true');
    if (!scroll) return;
    letter.focus({ preventScroll: true });
    // Explicit positioning avoids smooth-scroll races in mobile WebViews.
    if (typeof window.scrollTo === 'function' && window.getComputedStyle) {
      var root = document.documentElement;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, letter.getBoundingClientRect().top + window.pageYOffset - 16);
      root.style.scrollBehavior = previous;
    } else letter.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
  function finishOpening() {
    if (!opening) return;
    opening = false;
    clearTimeout(sealTimeout);
    envelope.hidden = true;
    reveal(true, !document.hidden);
    open.disabled = false;
  }
  function sealSound() {
    var AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext || userPaused) return;
    // Optional synthesized crack. Never make playback a prerequisite for reading.
    try {
      var sound = new AudioContext();
      var cleanup = setTimeout(closeSound, 800);
      var resume = sound.resume();
      if (resume && resume.catch) resume.catch(function () {});
      var length = Math.floor(sound.sampleRate * 0.09);
      var buffer = sound.createBuffer(1, length, sound.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4) * 0.16;
      var crack = sound.createBufferSource();
      crack.buffer = buffer;
      crack.connect(sound.destination);
      function closeSound() {
        try {
          if (sound.state !== 'closed') {
            var closed = sound.close();
            if (closed && closed.catch) closed.catch(function () {});
          }
        } catch (e) { /* Silent fallback. */ }
      }
      crack.onended = function () { clearTimeout(cleanup); closeSound(); };
      crack.start(sound.currentTime + 0.1);
    } catch (e) { /* Unsupported or blocked audio: the animation still runs. */ }
  }
  envelope.addEventListener('animationend', function (event) {
    if (event.animationName === 'envelope-paper') finishOpening();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) finishOpening(); });
  function openLetter() {
    tryPlay();
    if (opening) return;
    if (!canAnimate || !letter.hidden) { reveal(true); return; }
    opening = true;
    open.disabled = true;
    envelope.hidden = false;
    sealTimeout = setTimeout(finishOpening, 1950);
    sealSound();
  }
  if (window.SnowUnseal && canAnimate) window.SnowUnseal.mount({ envelope: envelope, open: open, letter: letter, onOpen: openLetter });
  else open.addEventListener('click', openLetter);
  document.getElementById('close-letter').addEventListener('click', function () {
    letter.hidden = true; letter.classList.remove('letter-reveal'); open.setAttribute('aria-expanded', 'false'); open.focus();
  });
  second.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (reduced || lite) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    document.body.classList.add('to-second');
    transitionTimeout = setTimeout(function () { location.assign(second.href); }, 190);
  });
  window.addEventListener('pageshow', function () {
    if (!leaving) return;
    clearTimeout(transitionTimeout);
    leaving = false;
    document.body.classList.remove('to-second');
  });
  if (lite) {
    document.body.classList.add('lite');
    document.getElementById('lite-link').textContent = '返回雪夜版';
    document.getElementById('lite-link').href = './';
    second.href = './letter2.html?v=3.1&lite=1';
  }
  if (params.get('open') === '1' || location.hash === '#letter') reveal(true);
  else if (lite) reveal(false);
  var canvas = document.getElementById('tree');
  function renderTree() {
    var ctx = canvas.getContext('2d');
    if (!ctx || !window.Branch || !window.Heart) return;
    // Reuse upstream's Bezier branch growth, not a replacement tree engine.
    var tree = { ctx: ctx, branchs: [], removeBranch: function (b) { this.branchs = this.branchs.filter(function (v) { return v !== b; }); }, addBranchs: function () {} };
    var originalDraw = Branch.prototype.draw;
    Branch.prototype.draw = function (p) {
      ctx.save(); ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.fillStyle = '#c7dfef'; ctx.shadowColor = '#b2d6ef'; ctx.shadowBlur = 5;
      ctx.arc(p.x, p.y, this.radius, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    tree.branchs.push(new Branch(tree, new Point(370, 690), new Point(363, 410), new Point(370, 150), 3, 130));
    for (var level = 0; level < 18; level++) {
      var y = 230 + level * 24, width = 28 + level * 11;
      [-1, 1].forEach(function (side) {
        tree.branchs.push(new Branch(tree, new Point(370, y - 23), new Point(370 + side * width * 0.5, y + 30), new Point(370 + side * width, y + 60), 1.6, 65));
      });
    }
    for (var step = 0; step < 135; step++) tree.branchs.slice().forEach(function (b) { b.grow(); });
    Branch.prototype.draw = originalDraw;
    // Seeded placement keeps the illustration stable across reloads.
    var seed = 20261220;
    function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 2100; i++) {
      var yy = 160 + rand() * 530, span = (yy - 120) * 0.43, xx = 370 + (rand() - 0.5) * 2 * span;
      ctx.globalAlpha = 0.15 + rand() * 0.6; ctx.fillStyle = i % 9 === 0 ? '#f1d49b' : '#c8e1f3';
      ctx.beginPath(); ctx.arc(xx, yy, 0.3 + rand() * 1.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    var heart = new Heart();
    for (var j = 0; j < 34; j++) {
      var hy = 230 + rand() * 430, hx = 370 + (rand() - 0.5) * (hy - 110) * 0.72;
      ctx.save(); ctx.translate(hx, hy); ctx.scale(0.22, 0.22); ctx.fillStyle = j % 3 ? '#b8d9ed' : '#f0d494'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 30;
      ctx.beginPath(); for (var k = 0; k < heart.length; k++) { var hp = heart.get(k); ctx.lineTo(hp.x, -hp.y); } ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = '#e8cf9e'; ctx.lineWidth = 1; ctx.shadowColor = '#e9c576'; ctx.shadowBlur = 8;
    ctx.beginPath(); for (var n = 0; n < 650; n++) { var t = n / 649, sy = 200 + t * 480, sx = 370 + Math.sin(t * Math.PI * 10) * (25 + t * 215); if (!n) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy); } ctx.stroke();
    canvas.classList.add('tree-ready');
    var skeleton = document.getElementById('tree-skeleton');
    if (skeleton) skeleton.classList.add('tree-ready');
  }
  function loadTree() {
    var script = document.createElement('script');
    script.src = 'demo/02/js/love.js';
    script.onload = renderTree;
    document.head.appendChild(script);
  }
  if (window.IntersectionObserver && document.createElement) {
    var observer = new window.IntersectionObserver(function (entries) {
      if (!entries[0] || !entries[0].isIntersecting) return;
      observer.disconnect();
      loadTree();
    }, { rootMargin: '160px' });
    observer.observe(canvas);
  } else if (document.createElement) loadTree();
  var snow = document.getElementById('snowfield'), sc = snow.getContext('2d');
  var w, h, flakes = [], last = 0, frame = 0;
  function resize() {
    w = innerWidth; h = innerHeight; var dpr = Math.min(devicePixelRatio || 1, 2);
    snow.width = w * dpr; snow.height = h * dpr; sc.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: w < 700 ? 45 : 95 }, function () { return { x: Math.random() * w, y: Math.random() * h, r: 0.5 + Math.random() * 1.4, v: 0.15 + Math.random() * 0.45 }; });
  }
  function draw(time) {
    frame = 0;
    if (time - last >= 32) {
      var delta = Math.min((time - last) / 16.67, 3); last = time; sc.clearRect(0, 0, w, h); sc.fillStyle = '#bfd7ed';
      flakes.forEach(function (f) { if (!reduced) { f.y = (f.y + f.v * delta) % h; } sc.globalAlpha = 0.2 + f.r * 0.15; sc.beginPath(); sc.arc(f.x, f.y, f.r, 0, Math.PI * 2); sc.fill(); });
    }
    if (!reduced && !document.hidden) frame = requestAnimationFrame(draw);
  }
  if (sc && !lite) {
    resize(); frame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else if (!frame) frame = requestAnimationFrame(draw); });
  }
})();
