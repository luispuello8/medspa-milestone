/* Decorative, one-time enhancement. The complete illustration is the default. */
(function () {
  'use strict';
  const scene = document.querySelector('[data-hero-story]');
  if (!scene || !window.matchMedia || !('IntersectionObserver' in window)) return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const replay = scene.querySelector('.mm-story-replay');
  const photo = scene.querySelector('.mm-scene-photo');
  let observer;
  let finishTimer;
  let replayFrame;
  let completed = false;

  function finish() {
    window.clearTimeout(finishTimer);
    window.cancelAnimationFrame(replayFrame);
    scene.classList.remove('is-loading', 'is-ready', 'is-playing');
    completed = true;
    replay.hidden = preference.matches;
    replay.setAttribute('aria-disabled', 'false');
    if (observer) observer.disconnect();
  }

  function play() {
    if (preference.matches) return finish();
    completed = false;
    scene.classList.add('is-ready', 'is-playing');
    replay.setAttribute('aria-disabled', 'true');
    finishTimer = window.setTimeout(finish, 4900);
  }

  if (preference.matches) return;
  scene.classList.add('is-ready', 'is-loading');
  observer = new IntersectionObserver(function (entries) {
    if (entries.some(function (entry) { return entry.isIntersecting; })) {
      observer.disconnect();
      play();
    }
  }, { threshold: .25 });
  function preparePhoto() {
    function ready() {
      scene.classList.remove('is-loading');
      if (!completed) observer.observe(scene);
    }
    if (photo.decode) photo.decode().then(ready, ready);
    else ready();
  }
  if (photo.complete) {
    preparePhoto();
  } else {
    photo.addEventListener('load', preparePhoto, { once: true });
    photo.addEventListener('error', finish, { once: true });
  }

  replay.addEventListener('click', function () {
    if (!completed || preference.matches) return;
    completed = false;
    scene.classList.add('is-ready');
    replayFrame = window.requestAnimationFrame(function () {
      replayFrame = window.requestAnimationFrame(play);
    });
  });
  if (preference.addEventListener) preference.addEventListener('change', function (event) {
    if (event.matches) finish();
  });
  window.addEventListener('beforeprint', finish);
  window.addEventListener('pagehide', finish);
})();
