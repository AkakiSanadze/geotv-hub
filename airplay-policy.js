(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GeoTVAirplay = factory();
})(this, function () {
  'use strict';
  var RETRY_DELAYS = [300, 700, 1500, 3000, 6000, 10000];
  function retryDelay(attempt) {
    var n = Math.max(0, Math.floor(attempt || 0));
    return RETRY_DELAYS[Math.min(n, RETRY_DELAYS.length - 1)];
  }
  function mutedFallbackAllowed(airplaying) { return !airplaying; }
  function recoveryDecision(ctx) {
    ctx = ctx || {};
    if (ctx.hidden) return 'none';
    if (ctx.error) return 'soft_reload';
    if ((ctx.stuckSec || 0) >= 12) return 'soft_reload';
    if (ctx.paused) return 'play';
    if ((ctx.readyState || 0) < 2) return 'soft_reload';
    return 'none';
  }
  return {
    RETRY_DELAYS: RETRY_DELAYS,
    retryDelay: retryDelay,
    mutedFallbackAllowed: mutedFallbackAllowed,
    recoveryDecision: recoveryDecision
  };
});
