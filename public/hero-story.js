/* Decorative, one-time enhancement. The complete illustration is the default. */
(function () {
  'use strict';
  const scene = document.querySelector('[data-hero-story]');
  if (!scene || !window.matchMedia) return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const replay = scene.querySelector('.mm-story-replay');
  if (!replay) return;
  let observer;
  let finishTimer;
  let replayFrame;
  let completed = false;
  let replaying = false; // A replay skips the headline lead-in (shorter start offset).

  function finish() {
    window.clearTimeout(finishTimer);
    window.cancelAnimationFrame(replayFrame);
    scene.classList.remove('is-playing');
    scene.classList.remove('is-replay');
    replaying = false;
    completed = true;
    replay.hidden = preference.matches;
    replay.setAttribute('aria-disabled', 'false');
    if (observer) observer.disconnect();
  }

  function play() {
    if (preference.matches) return finish();
    completed = false;
    window.clearTimeout(finishTimer);
    // Arm cleanup before changing the illustration. Nothing is hidden while
    // waiting for an image, an observer callback, or a replay animation frame.
    finishTimer = window.setTimeout(finish, replaying ? 6400 : 7300);
    replay.setAttribute('aria-disabled', 'true');
    scene.classList.add('is-playing');
  }

  replay.addEventListener('click', function () {
    if (!completed || preference.matches) return;
    completed = false;
    replaying = true;
    scene.classList.add('is-replay');
    replay.setAttribute('aria-disabled', 'true');
    replayFrame = window.requestAnimationFrame(function () {
      replayFrame = window.requestAnimationFrame(play);
    });
  });
  function preferenceChanged(event) {
    if (event.matches) finish();
    else replay.hidden = !completed;
  }
  if (preference.addEventListener) preference.addEventListener('change', preferenceChanged);
  else if (preference.addListener) preference.addListener(preferenceChanged);
  window.addEventListener('beforeprint', finish);
  window.addEventListener('pagehide', finish);

  if (preference.matches || !('IntersectionObserver' in window)) return finish();
  try {
    observer = new IntersectionObserver(function (entries) {
      if (!completed && entries.some(function (entry) { return entry.isIntersecting; })) {
        observer.disconnect();
        play();
      }
    }, { threshold: .25 });
    observer.observe(scene);
  } catch (_) {
    // Observer support is optional; the fully visible scene is the fallback.
    finish();
  }
})();
