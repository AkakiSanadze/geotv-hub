'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const rp = require('../remote-policy.js');

test('9 channels: single digit commits immediately', () => {
  assert.deepEqual(rp.digitStep('', '7', 9), { buf: '7', commit: 7, wait: false });
});
test('46 channels: 5-9 commit immediately', () => {
  assert.deepEqual(rp.digitStep('', '5', 46), { buf: '5', commit: 5, wait: false });
  assert.deepEqual(rp.digitStep('', '9', 46), { buf: '9', commit: 9, wait: false });
});
test('46 channels: 1-4 wait for the second digit', () => {
  assert.deepEqual(rp.digitStep('', '1', 46), { buf: '1', commit: 0, wait: true });
  assert.deepEqual(rp.digitStep('', '4', 46), { buf: '4', commit: 0, wait: true });
});
test('second digit commits a two-digit channel', () => {
  assert.deepEqual(rp.digitStep('1', '2', 46), { buf: '12', commit: 12, wait: false });
  assert.deepEqual(rp.digitStep('4', '6', 46), { buf: '46', commit: 46, wait: false });
});
test('out-of-range number commits so callers can reject it', () => {
  assert.deepEqual(rp.digitStep('4', '7', 46), { buf: '47', commit: 47, wait: false });
});
test('leading zero waits, then validChannel rejects 0', () => {
  assert.deepEqual(rp.digitStep('', '0', 46), { buf: '0', commit: 0, wait: true });
  assert.equal(rp.validChannel(0, 46), false);
});
test('validChannel accepts only integers in 1..total', () => {
  assert.equal(rp.validChannel(1, 46), true);
  assert.equal(rp.validChannel(46, 46), true);
  assert.equal(rp.validChannel(47, 46), false);
  assert.equal(rp.validChannel(1.5, 46), false);
  assert.equal(rp.validChannel(NaN, 46), false);
});
test('module exposes both helpers', () => {
  assert.equal(typeof rp.digitStep, 'function');
  assert.equal(typeof rp.validChannel, 'function');
});
