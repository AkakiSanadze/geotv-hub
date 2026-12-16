(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GeoTvRemote = factory();
})(this, function () {
  'use strict';
  /* Channel-number entry shared by the keyboard handler in app.js and
     remote.html. Mirrors the original keyboard rule:
     - with <= 9 channels any single digit is a complete number;
     - otherwise, a digit that cannot begin a longer valid number commits
       at once (5-9 with 46 channels), and ambiguous digits wait ~700 ms. */
  function digitStep(buf, digit, total) {
    var next = String(buf == null ? '' : buf) + String(digit);
    var n = parseInt(next, 10);
    if (next.length === 1 && total <= 9) return { buf: next, commit: n, wait: false };
    if (n * 10 > total) return { buf: next, commit: n, wait: false };
    return { buf: next, commit: 0, wait: true };
  }
  function validChannel(n, total) {
    return typeof n === 'number' && isFinite(n) && Math.floor(n) === n && n >= 1 && n <= total;
  }
  return { digitStep: digitStep, validChannel: validChannel };
});
