(function () {
  'use strict';

  var WORD = '看着你';
  var REVEAL = '骗你的啦，逗你玩的';
  var ROLL_MS = 4000;
  var ROLL_ROWS = 18;
  var ROLL_STEP = ROLL_MS / ROLL_ROWS;
  var HOLD_MS = 1000;
  var CLEAR_MS = 200;
  var QUIET_MS = 1500;
  var WARM_MS = 2000;
  var TYPE_STEP = 150;
  var OPENING_WORD = '我会一直看着你';

  var unease = document.getElementById('unease');
  var scene = unease.parentElement;
  var fearText = document.getElementById('unease-text');
  var escapeLink = document.getElementById('escape-link');
  var warmth = document.getElementById('warmth');
  var reveal = document.getElementById('reveal');
  var revealText = document.getElementById('reveal-text');
  var afterword = document.getElementById('afterword');
  var returnLink = document.getElementById('return-link');
  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var route = /(?:^|[?&])lite=1(?:&|$)/.test(window.location.search) ? './?open=1&lite=1#letter' : './?open=1#letter';
  returnLink.setAttribute('href', route);
  escapeLink.setAttribute('href', route);

  // Isolate replay protection to the browser history entry, not the whole WebView.
  var timing = window.performance;
  var entries = timing && timing.getEntriesByType && timing.getEntriesByType('navigation');
  var navigation = entries && entries[0] && entries[0].type;
  var seen = navigation === 'reload' || navigation === 'back_forward';
  try {
    var history = window.history;
    var state = history.state || {};
    var playedEntry = state.snowletterPlayed === true;
    state.snowletterPlayed = true;
    history.replaceState(state, '');
    seen = playedEntry;
  } catch (e) {
    // Navigation type and the in-document clock still cover older WebViews.
  }

  function measure() {
    var width = fearText.clientWidth || window.innerWidth || 360;
    var height = fearText.clientHeight || window.innerHeight || 640;
    var font = Math.max(13, Math.min(37, width * .047));
    var rows = Math.max(1, Math.floor(height / (font * 1.54)));
    var columns = Math.max(1, Math.floor(width / (font * 3.46)));
    return { font: font, rows: rows, columns: columns, lineHeight: height / rows };
  }

  function firstRowWords(columns) { return Math.max(1, columns - 1); }
  function rowLength(id, columns) {
    return id === 0 ? OPENING_WORD.length + (firstRowWords(columns) - 1) * WORD.length : columns * WORD.length;
  }
  function unit(n) { return Math.max(0, Math.min(1, n)); }
  function bezier(t, a, b) {
    var u = 1 - t;
    return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
  }
  // CSS-equivalent cubic-bezier(.22,.72,.3,1): invert x before sampling y.
  function ease(x) {
    if (x <= 0 || x >= 1) return unit(x);
    var low = 0;
    var high = 1;
    for (var i = 0; i < 15; i++) {
      var t = (low + high) / 2;
      if (bezier(t, .22, .3) < x) low = t;
      else high = t;
    }
    return bezier((low + high) / 2, .72, 1);
  }

  var layout;
  var rowStarts = [0];
  var rowSteps = [];
  var fillEnd = 0;
  var rollEnd = 0;
  var holdEnd = 0;
  var clearEnd = 0;
  var quietEnd = 0;
  var warmEnd = 0;
  var afterwordStart = 0;
  var returnStart = 0;
  var returnEnd = 0;
  function prepareTimeline() {
    layout = measure();
    for (var row = 0; row < layout.rows; row++) {
      // The first row is 200 ms/character, and each next row approaches 10 ms.
      var step = 10 + 190 * Math.pow(.78, row);
      rowSteps.push(step);
      rowStarts.push(rowStarts[row] + rowLength(row, layout.columns) * step);
    }
    fillEnd = rowStarts[layout.rows];
    rollEnd = fillEnd + ROLL_MS;
    holdEnd = rollEnd + HOLD_MS;
    clearEnd = holdEnd + CLEAR_MS;
    quietEnd = clearEnd + QUIET_MS;
    warmEnd = quietEnd + WARM_MS;
    afterwordStart = warmEnd + (motion.matches ? 0 : (REVEAL.length - 1) * TYPE_STEP) + 1000;
    returnStart = afterwordStart + 650;
    returnEnd = returnStart + 550;
  }

  // Row/column-derived variation stays attached to its word, even when old rows leave.
  function noise(row, column, salt) {
    var h = (((row + 1) * 1597334677) ^ ((column + 1) * 3812015801) ^ salt) >>> 0;
    h = (((h ^ (h >>> 16)) & 65535) * 25173 + 13849) & 65535;
    return h / 65535;
  }

  var lines = {};
  var stack = document.createElement('div');
  fearText.appendChild(stack);
  var viewport;
  var needsLayout = true;
  var reducedBefore;
  function makeLine(id) {
    var element = document.createElement('div');
    var chars = [];
    element.className = 'unease-line';
    element.style.height = viewport.lineHeight + 'px';
    var words = id === 0 ? firstRowWords(viewport.columns) : viewport.columns;
    for (var col = 0; col < words; col++) {
      var wordText = id === 0 && col === 0 ? OPENING_WORD : WORD;
      var word = document.createElement('span');
      var reduced = motion.matches;
      word.className = 'unease-word' + (!reduced && (id + col) % 2 ? ' is-red' : '');
      var scale = reduced ? 1 : .91 + noise(id, col, 62499) * .18;
      word.style.fontSize = (viewport.font * scale).toFixed(2) + 'px';
      if (!reduced) {
        word.style.transform = 'rotate(' + ((noise(id, col, 10521) - .5) * 6).toFixed(2) + 'deg)';
        word.style.opacity = (.76 + noise(id, col, 45756) * .22).toFixed(2);
      }
      if (wordText === OPENING_WORD) word.style.flexGrow = String(OPENING_WORD.length / WORD.length);
      for (var index = 0; index < wordText.length; index++) {
        var char = document.createElement('span');
        char.className = 'unease-character';
        char.textContent = wordText.charAt(index);
        word.appendChild(char);
        chars.push(char);
      }
      element.appendChild(word);
    }
    stack.appendChild(element);
    return { element: element, chars: chars, typed: 0 };
  }

  function typeRow(id, count) {
    var line = lines[id] || (lines[id] = makeLine(id));
    for (var i = line.typed; i < count; i++) line.chars[i].className = 'unease-character is-typed';
    for (var j = count; j < line.typed; j++) line.chars[j].className = 'unease-character';
    line.typed = count;
  }

  var elapsed = 0;
  var frame = null;
  var fearRemoved = false;
  var pageLeaving = false;
  var exited = false;
  function setText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }
  function setPhase(phase) {
    if (scene.dataset.phase !== phase) scene.dataset.phase = phase;
  }
  function refreshLayout() {
    var next = measure();
    needsLayout = false;
    if (viewport && viewport.font === next.font && viewport.lineHeight === next.lineHeight &&
      viewport.rows === next.rows && viewport.columns === next.columns && reducedBefore === motion.matches) return;
    viewport = next;
    reducedBefore = motion.matches;
    stack.textContent = '';
    lines = {};
  }
  function trimLines(first, last) {
    for (var id in lines) {
      if (+id < first || +id > last) {
        stack.removeChild(lines[id].element);
        delete lines[id];
      }
    }
  }

  function renderFear(time) {
    if (needsLayout || reducedBefore !== motion.matches) refreshLayout();
    var chars = viewport.columns * WORD.length;
    var first = 0;
    var last;
    var offset = 0;
    var id;
    if (motion.matches) {
      last = 0;
      offset = (viewport.rows - 1) / 2;
      typeRow(0, rowLength(0, viewport.columns));
    } else if (time < fillEnd) {
      var sourceRow = 0;
      while (time >= rowStarts[sourceRow + 1]) sourceRow++;
      var logicalChars = rowLength(sourceRow, layout.columns);
      var within = 1 + Math.floor((time - rowStarts[sourceRow]) / rowSteps[sourceRow]);
      var filled = (sourceRow + unit(within / logicalChars)) / layout.rows * viewport.rows;
      last = Math.min(viewport.rows - 1, Math.ceil(filled) - 1);
      for (id = 0; id <= last; id++) {
        var len = rowLength(id, viewport.columns);
        typeRow(id, Math.min(len, Math.ceil((filled - id) * len - 1e-7)));
      }
    } else {
      var roll = Math.min(ROLL_ROWS, (time - fillEnd) / ROLL_STEP);
      var passed = Math.floor(roll);
      first = passed;
      last = first + viewport.rows - 1;
      for (id = first; id <= last; id++) typeRow(id, rowLength(id, viewport.columns));
      if (passed < ROLL_ROWS) {
        var progress = roll - passed;
        // Shift one row per step; the incoming row types from the bottom as space opens.
        offset = -ease(progress);
        typeRow(++last, Math.min(chars, 1 + Math.floor(progress * chars)));
      }
    }
    trimLines(first, last);
    stack.style.transform = 'translateY(' + (offset * viewport.lineHeight).toFixed(3) + 'px)';
  }

  function render() {
    var reduced = motion.matches;
    if (exited) return;
    if (elapsed < clearEnd) {
      setPhase(elapsed < fillEnd ? 'fill' : elapsed < rollEnd ? 'roll' : elapsed < holdEnd ? 'hold' : 'clear');
      renderFear(Math.min(elapsed, rollEnd));
      unease.style.opacity = elapsed < holdEnd ? '1' : reduced ? '0' : String(1 - ease((elapsed - holdEnd) / CLEAR_MS));
      return;
    }

    if (!fearRemoved) {
      fearRemoved = true;
      unease.parentElement.removeChild(unease);
      lines = {};
      stack.textContent = '';
    }
    if (elapsed < quietEnd) {
      setPhase('quiet');
      return;
    }

    warmth.style.opacity = String(reduced ? 1 : unit((elapsed - quietEnd) / WARM_MS));
    if (elapsed < warmEnd) {
      setPhase('warming');
      return;
    }

    setPhase(elapsed >= returnEnd ? 'done' : 'reveal');
    reveal.hidden = false;
    var count = reduced ? REVEAL.length : 1 + Math.floor((elapsed - warmEnd) / TYPE_STEP);
    // Toggling the motion preference mid-sentence must never erase typed characters.
    setText(revealText, REVEAL.slice(0, Math.max(count, revealText.textContent.length)));
    if (elapsed >= afterwordStart) {
      afterword.hidden = false;
      afterword.style.opacity = String(reduced ? 1 : unit((elapsed - afterwordStart) / 650));
    }
    if (elapsed >= returnStart) {
      var opacity = reduced ? 1 : unit((elapsed - returnStart) / 550);
      returnLink.hidden = false;
      returnLink.style.opacity = String(opacity);
      if (opacity < 1) returnLink.setAttribute('tabindex', '-1');
      else {
        returnLink.removeAttribute('tabindex');
        if (document.activeElement === escapeLink) returnLink.focus();
        escapeLink.hidden = true;
      }
    }
  }

  function onFrame() {
    frame = null;
    update();
  }
  function update(minimum) {
    if (exited) return;
    elapsed = Math.max(elapsed, Date.now() - start, minimum || 0);
    render();
    if (frame === null && elapsed < returnEnd && !document.hidden && !pageLeaving) {
      frame = window.requestAnimationFrame(onFrame);
    }
  }
  function pauseFrame() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
  }

  escapeLink.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Let the real link navigate, but synchronously stop this document even if it is restored from BFCache.
    exited = true;
    pauseFrame();
    setPhase('exited');
    unease.hidden = true;
    warmth.style.opacity = '0';
    reveal.hidden = true;
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseFrame();
    else if (!pageLeaving) update();
  });
  window.addEventListener('resize', function () {
    if (exited || pageLeaving || fearRemoved) return;
    // Adapt geometry, not deadlines; orientation does not restart or extend the sequence.
    needsLayout = true;
    if (!document.hidden && frame === null) update();
  });
  window.addEventListener('pagehide', function () {
    pageLeaving = true;
    pauseFrame();
    if (!exited && !fearRemoved) {
      // Prevent an early BFCache restore from painting stale first-act text.
      unease.hidden = true;
      var now = Date.now();
      if (Math.max(elapsed, now - start) < clearEnd) {
        elapsed = clearEnd;
        start = now - clearEnd;
      }
    }
  });
  window.addEventListener('pageshow', function (event) {
    pageLeaving = false;
    update(event.persisted ? clearEnd : 0);
  });

  if (!seen) {
    unease.hidden = false;
    escapeLink.hidden = false;
  }
  prepareTimeline();
  if (seen) elapsed = returnEnd;
  var start = Date.now();
  update();
})();
