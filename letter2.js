(() => {
  'use strict';

  const FEAR = '我会一直看着你\n看着你看着你......';
  const REVEAL = '骗你的啦，逗你玩的';
  const FEAR_END = 15000;
  const CLEAR_END = FEAR_END + 200;
  const QUIET_END = CLEAR_END + 1500;
  const WARM_END = QUIET_END + 2000;
  const TYPE_STEP = 150;
  const SEEN_KEY = 'snowletter:letter2:seen';

  const unease = document.getElementById('unease');
  const scene = unease.parentElement;
  const fearText = document.getElementById('unease-text');
  const warmth = document.getElementById('warmth');
  const reveal = document.getElementById('reveal');
  const revealText = document.getElementById('reveal-text');
  const afterword = document.getElementById('afterword');
  const returnLink = document.getElementById('return-link');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const AFTERWORD_START = WARM_END + (motion.matches ? 0 : (REVEAL.length - 1) * TYPE_STEP) + 1_000;
  const RETURN_START = AFTERWORD_START + 650;
  const RETURN_END = RETURN_START + 550;
  if (new URLSearchParams(window.location.search).get('lite') === '1') {
    returnLink.setAttribute('href', './?open=1&lite=1#letter');
  }

  // Claim the sequence before the first frame, including reloads during act one.
  const timing = window.performance;
  const entries = timing && timing.getEntriesByType && timing.getEntriesByType('navigation');
  const navigation = entries && entries[0] && entries[0].type;
  let seen = navigation === 'reload' || navigation === 'back_forward';
  try {
    const storage = window.sessionStorage;
    seen = storage.getItem(SEEN_KEY) === '1' || seen;
    storage.setItem(SEEN_KEY, '1');
  } catch (e) {
    // If storage is blocked, navigation type and the document's own clock still work.
  }

  const glitches = [];
  if (!seen && !motion.matches) {
    for (let time = 2_500 + Math.random() * 900; time < FEAR_END - 240;
      time += 2_450 + Math.random() * 1_350) {
      glitches.push({ time, x: (Math.random() < .5 ? -1 : 1) * (1.5 + Math.random() * 2) });
    }
  }

  let start = Date.now();
  let elapsed = seen ? RETURN_END : 0;
  let frame = null;
  let fearRemoved = false;
  let pageLeaving = false;
  const unit = (n) => Math.max(0, Math.min(1, n));
  const setText = (element, value) => {
    if (element.textContent !== value) element.textContent = value;
  };
  const setPhase = (phase) => {
    if (scene.dataset.phase !== phase) scene.dataset.phase = phase;
  };

  // Integrating a gradually rising rate gives a repeatable, accelerating typewriter.
  // A short hold after each line pair makes the completed sentence readable.
  function fearAt(time) {
    const typed = Math.floor(time / 115 + (time / FEAR_END) ** 2 * 82);
    const inCycle = typed % (FEAR.length + 9);
    return FEAR.slice(0, inCycle + 1);
  }

  function render() {
    const reduced = motion.matches;
    if (elapsed < CLEAR_END) {
      const clearing = elapsed >= FEAR_END;
      setPhase(clearing ? 'clear' : 'fear');
      if (unease.hidden) {
        unease.hidden = false;
        setText(fearText, reduced ? FEAR : fearAt(elapsed));
      }
      if (clearing) {
        unease.style.opacity = reduced ? '0' : String(1 - unit((elapsed - FEAR_END) / 200));
        scene.dataset.glitch = 'false';
      } else {
        setText(fearText, reduced ? FEAR : fearAt(elapsed));
        if (!reduced) {
          const glitch = glitches.find(({ time }) => elapsed >= time && elapsed < time + 210);
          const shift = glitch ? Math.sin(Math.PI * (elapsed - glitch.time) / 210) * glitch.x : 0;
          scene.style.setProperty('--sway', `${(.65 + 1.7 * elapsed / FEAR_END).toFixed(2)}px`);
          scene.style.setProperty('--glitch-x', `${shift.toFixed(2)}px`);
          scene.style.setProperty('--glitch-y', `${(shift * -.25).toFixed(2)}px`);
          scene.dataset.glitch = String(Boolean(glitch));
        } else {
          scene.dataset.glitch = 'false';
        }
      }
      return;
    }

    if (!fearRemoved) {
      fearRemoved = true;
      unease.remove();
      delete scene.dataset.glitch;
      scene.style.removeProperty('--sway');
      scene.style.removeProperty('--glitch-x');
      scene.style.removeProperty('--glitch-y');
    }
    if (elapsed < QUIET_END) {
      setPhase('quiet');
      return;
    }

    warmth.style.opacity = String(reduced ? 1 : unit((elapsed - QUIET_END) / 2_000));
    if (elapsed < WARM_END) {
      setPhase('warming');
      return;
    }

    setPhase(elapsed >= RETURN_END ? 'done' : 'reveal');
    reveal.hidden = false;
    const count = reduced ? REVEAL.length : 1 + Math.floor((elapsed - WARM_END) / TYPE_STEP);
    // Toggling the motion preference mid-sentence must never erase typed characters.
    setText(revealText, REVEAL.slice(0, Math.max(count, revealText.textContent.length)));
    if (elapsed >= AFTERWORD_START) {
      afterword.hidden = false;
      afterword.style.opacity = String(reduced ? 1 : unit((elapsed - AFTERWORD_START) / 650));
    }
    if (elapsed >= RETURN_START) {
      const opacity = reduced ? 1 : unit((elapsed - RETURN_START) / 550);
      returnLink.hidden = false;
      returnLink.style.opacity = String(opacity);
      if (opacity < 1) returnLink.setAttribute('tabindex', '-1');
      else returnLink.removeAttribute('tabindex');
    }
  }

  function update(minimum = 0) {
    elapsed = Math.max(elapsed, Date.now() - start, minimum);
    render();
    if (frame === null && elapsed < RETURN_END && !document.hidden && !pageLeaving) {
      frame = window.requestAnimationFrame(() => {
        frame = null;
        update();
      });
    }
  }

  function pauseFrame() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseFrame();
    else if (!pageLeaving) update();
  });
  window.addEventListener('pagehide', () => {
    pageLeaving = true;
    pauseFrame();
    // Prevent an early BFCache restore from painting a stale scary frame.
    if (!fearRemoved) {
      unease.hidden = true;
      const now = Date.now();
      if (Math.max(elapsed, now - start) < CLEAR_END) {
        elapsed = CLEAR_END;
        start = now - CLEAR_END;
      }
    }
  });
  window.addEventListener('pageshow', (event) => {
    pageLeaving = false;
    update(event.persisted ? CLEAR_END : 0);
  });
  update();
})();
