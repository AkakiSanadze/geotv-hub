'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const policy = require('../airplay-policy.js');

test('retryDelay backs off and caps', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 99, -1].map(policy.retryDelay),
    [300, 700, 1500, 3000, 6000, 10000, 10000, 10000, 300]);
});
test('muted fallback is forbidden while AirPlaying', () => {
  assert.equal(policy.mutedFallbackAllowed(true), false);
  assert.equal(policy.mutedFallbackAllowed(false), true);
});
test('recoveryDecision: hidden never acts', () => {
  assert.equal(policy.recoveryDecision({ hidden: true, error: 1, stuckSec: 99, paused: true, readyState: 0 }), 'none');
});
test('recoveryDecision: error needs soft reload', () => {
  assert.equal(policy.recoveryDecision({ hidden: false, error: 1, stuckSec: 0, paused: false, readyState: 4 }), 'soft_reload');
});
test('recoveryDecision: stuck >= 12s needs soft reload', () => {
  assert.equal(policy.recoveryDecision({ hidden: false, error: 0, stuckSec: 11, paused: false, readyState: 4 }), 'none');
  assert.equal(policy.recoveryDecision({ hidden: false, error: 0, stuckSec: 12, paused: false, readyState: 4 }), 'soft_reload');
});
test('recoveryDecision: paused asks play, not reload', () => {
  assert.equal(policy.recoveryDecision({ hidden: false, error: 0, stuckSec: 0, paused: true, readyState: 4 }), 'play');
});
test('recoveryDecision: not ready while playing needs soft reload', () => {
  assert.equal(policy.recoveryDecision({ hidden: false, error: 0, stuckSec: 0, paused: false, readyState: 1 }), 'soft_reload');
});
test('recoveryDecision: healthy returns none', () => {
  assert.equal(policy.recoveryDecision({ hidden: false, error: 0, stuckSec: 0, paused: false, readyState: 4 }), 'none');
});
