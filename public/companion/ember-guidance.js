/* Presentation only. Selection and prioritization belong to MMGuide. */
(function (root) {
  "use strict";
  function nudge(host, id, text) {
    if (host.recall("ember:" + id)) return "";
    return (
      '<aside class="ember-note"><img src="/images/ember/encouragement.svg" alt=""><p>' +
      host.esc(text) +
      '</p><button type="button" class="mmv-text" data-v-action="dismiss-tip" data-v-id="' +
      host.esc(id) +
      '" aria-label="Dismiss this tip">Dismiss</button></aside>'
    );
  }
  function transition(host, details) {
    const e = host.esc;
    return (
      '<section class="ember-transition"><img width="96" height="96" src="/images/ember/celebration.svg" alt=""><h2>' +
      e(details.accomplished) +
      "</h2>" +
      (details.next ? "<p>" + e(details.next) + "</p>" : "") +
      (details.advice ? "<p>" + e(details.advice) + "</p>" : "") +
      "</section>"
    );
  }
  root.MMEmber = { nudge, transition };
})(window);
