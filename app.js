/* Winter adaptation of local-host-8080/love-confession (MIT).
 * Heart, Point and Branch are supplied by the unchanged upstream love.js. */
(function () {
  'use strict';
  var lite = new URLSearchParams(location.search).get('lite') === '1';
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
  open.addEventListener('click', function () {
    letter.hidden = false;
    open.setAttribute('aria-expanded', 'true');
    tryPlay();
    letter.scrollIntoView({ behavior: reduced || lite ? 'auto' : 'smooth', block: 'start' });
    letter.focus({ preventScroll: true });
  });
  document.getElementById('close-letter').addEventListener('click', function () {
    letter.hidden = true; open.setAttribute('aria-expanded', 'false'); open.focus();
  });
  if (lite) {
    document.body.classList.add('lite'); letter.hidden = false; open.setAttribute('aria-expanded', 'true');
    document.getElementById('lite-link').textContent = '返回雪夜版';
    document.getElementById('lite-link').href = './';
  }
  var canvas = document.getElementById('tree');
  var ctx = canvas.getContext('2d');
  if (ctx && window.Branch && window.Heart) {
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
  }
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
