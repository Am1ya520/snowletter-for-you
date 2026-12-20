/* Keep gesture input separate from the existing three-stage opening flow. */
(function (window) {
  'use strict';

  var LOCK = 10;
  var COMMIT = 54;
  var AXIS_RATIO = 1.35;
  var RETURN_MS = 280; // Slightly longer than the CSS rebound, to avoid clipping its last frame.
  var CLICK_GUARD_MS = 500;

  function mount(options) {
    var envelope = options.envelope;
    var open = options.open;
    var letter = options.letter;
    var onOpen = options.onOpen;
    var cover = envelope.querySelector('.envelope');
    var sheet = envelope.querySelector('.envelope-sheet');
    var frontSheet;
    var gesture = null;
    var preview = false;
    var returnTimer = null;
    var suppressClickUntil = 0;
    var motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var lite = /(?:^|[?&])lite=1(?:&|$)/.test(window.location.search);
    var supported = cover && window.PointerEvent && window.CSS && window.CSS.supports &&
      window.CSS.supports('touch-action', 'pan-y') &&
      window.CSS.supports('clip-path', 'polygon(0 0, 100% 0, 50% 100%)');

    if (sheet) {
      // Both copies travel together; opacity swaps the stacking layers once the paper clears the pocket.
      frontSheet = sheet.cloneNode(true);
      frontSheet.classList.add('envelope-sheet-front');
      sheet.parentNode.appendChild(frontSheet);
      envelope.classList.add('unseal-layered');
    }

    function enabled() { return supported && !lite && !(motion && motion.matches); }

    function syncMotion() {
      open.classList.toggle('unseal-swipe-ready', !!enabled());
      if (!enabled()) {
        cancelGesture(false);
        resetPreview();
      }
    }

    function resetCommit() {
      if (!cover) return;
      envelope.classList.remove('unseal-commit');
      cover.style.removeProperty('--unseal-release-x');
    }

    function resetPreview() {
      if (returnTimer !== null) window.clearTimeout(returnTimer);
      returnTimer = null;
      if (!preview) return;
      envelope.hidden = true;
      envelope.classList.remove('unseal-preview', 'unseal-rebound');
      cover.style.removeProperty('--unseal-x');
      cover.style.removeProperty('--unseal-overshoot');
      preview = false;
    }

    function start(event) {
      if (!event.isPrimary || event.button !== 0 || gesture) return;
      if (!enabled() || !letter.hidden || open.disabled || (!envelope.hidden && !preview)) return;
      resetCommit();
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, offset: 0 };
    }

    function track(event) {
      if (!gesture || event.pointerId !== gesture.id) return;
      var dx = event.clientX - gesture.x;
      var dy = event.clientY - gesture.y;
      var horizontal = Math.abs(dx);
      var vertical = Math.abs(dy);
      if (!gesture.axis && Math.max(horizontal, vertical) >= LOCK) {
        if (horizontal >= vertical * AXIS_RATIO) {
          gesture.axis = 'x';
          resetPreview();
          preview = true;
          envelope.classList.add('unseal-preview');
          envelope.hidden = false;
          gesture.travel = Math.max(0, (window.innerWidth - cover.offsetWidth) / 2 - 8);
          // Leave implicit touch capture on the original hit target. Window listeners
          // already track release; transferring capture mid-gesture can cancel the swipe.
        } else if (vertical >= horizontal * AXIS_RATIO || Math.max(horizontal, vertical) >= LOCK * 2) {
          gesture.axis = 'y'; // Give vertical and ambiguous diagonal gestures to the browser.
        }
      }
      if (gesture.axis !== 'x') return;
      // Resist pulls in the wrong direction and cap the movement so the cover stays in view.
      gesture.offset = dx < 0 ? Math.max(dx * 0.3, -Math.min(30, gesture.travel)) : Math.min(dx, gesture.travel, 112);
      cover.style.setProperty('--unseal-x', gesture.offset + 'px');
      if (event.type === 'pointermove' && event.cancelable) event.preventDefault();
    }

    function rebound(offset) {
      if (!preview) return;
      if (!enabled() || Math.abs(offset) < 1) { resetPreview(); return; }
      cover.style.setProperty('--unseal-overshoot', Math.max(-8, Math.min(8, -offset * 0.13)) + 'px');
      envelope.classList.add('unseal-rebound');
      returnTimer = window.setTimeout(resetPreview, RETURN_MS);
    }

    function end(event) {
      if (!gesture || event.pointerId !== gesture.id) return;
      track(event);
      var completed = gesture;
      var dx = event.clientX - completed.x;
      var dy = event.clientY - completed.y;
      gesture = null;
      // Guard the click browsers may synthesize after a drag or scroll, without blocking keyboard activation.
      if (completed.axis || Math.max(Math.abs(dx), Math.abs(dy)) >= LOCK) {
        suppressClickUntil = Date.now() + CLICK_GUARD_MS;
      }
      if (completed.axis === 'x') {
        if (enabled() && letter.hidden && !open.disabled && dx >= COMMIT && dx >= Math.abs(dy) * AXIS_RATIO) {
          resetPreview();
          cover.style.setProperty('--unseal-release-x', completed.offset + 'px');
          envelope.classList.add('unseal-commit');
          onOpen();
          if (envelope.hidden) resetCommit();
        } else {
          rebound(completed.offset);
        }
      }
    }

    function cancelGesture(animate) {
      if (!gesture) return;
      var cancelled = gesture;
      gesture = null;
      suppressClickUntil = Date.now() + CLICK_GUARD_MS;
      if (open.hasPointerCapture && open.hasPointerCapture(cancelled.id)) open.releasePointerCapture(cancelled.id);
      if (cancelled.axis === 'x') {
        if (animate) rebound(cancelled.offset);
        else resetPreview();
      }
    }

    function cancel(event) {
      // Touch implicitly captures on the inner label; transferring to the button
      // bubbles lostpointercapture from that label, not from the button itself.
      if (event.type === 'lostpointercapture' && event.target !== open) return;
      if (gesture && event.pointerId === gesture.id) cancelGesture(true);
    }

    function blur() { cancelGesture(false); resetPreview(); }

    function newPointer(event) {
      if (!gesture && event.isPrimary !== false) suppressClickUntil = 0;
    }

    function guardClick(event) {
      // Capture before any handler, including a link hit after the letter has scrolled into view.
      if (event.detail === 0 || Date.now() >= suppressClickUntil) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    function click(event) {
      guardClick(event);
      if (event.defaultPrevented) return;
      blur();
      if (envelope.hidden) resetCommit();
      onOpen(event);
    }

    open.addEventListener('click', click);
    if (supported) {
      syncMotion();
      window.addEventListener('pointerdown', newPointer, true);
      window.addEventListener('click', guardClick, true);
      open.addEventListener('pointerdown', start);
      open.addEventListener('lostpointercapture', cancel);
      window.addEventListener('pointermove', track, { passive: false });
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', cancel);
      window.addEventListener('blur', blur);
      if (motion && motion.addEventListener) motion.addEventListener('change', syncMotion);
      else if (motion && motion.addListener) motion.addListener(syncMotion);
    }

    return function unmount() {
      blur();
      resetCommit();
      open.classList.remove('unseal-swipe-ready');
      open.removeEventListener('click', click);
      open.removeEventListener('pointerdown', start);
      open.removeEventListener('lostpointercapture', cancel);
      window.removeEventListener('pointerdown', newPointer, true);
      window.removeEventListener('click', guardClick, true);
      window.removeEventListener('pointermove', track);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', blur);
      if (motion && motion.removeEventListener) motion.removeEventListener('change', syncMotion);
      else if (motion && motion.removeListener) motion.removeListener(syncMotion);
      if (frontSheet) frontSheet.parentNode.removeChild(frontSheet);
      envelope.classList.remove('unseal-layered');
    };
  }

  window.SnowUnseal = { mount: mount };
}(window));
