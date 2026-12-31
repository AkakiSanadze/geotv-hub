'use strict';
/* Boot-time storage normalization regression tests: app.js storage layer is evaluated
   in a minimal VM with a fake localStorage + real store-policy.js. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const storageHead = appSrc.slice(0, appSrc.indexOf('/* ── DOM'));
const storePolicy = require('../store-policy.js');

function bootWith(rawStore) {
  const mem = new Map();
  if (rawStore !== undefined) mem.set('geotv_hub_v1', typeof rawStore === 'string' ? rawStore : JSON.stringify(rawStore));
  const osds = [];
  const ctx = {
    localStorage: {
      getItem: function (k) { return mem.has(k) ? mem.get(k) : null; },
      setItem: function (k, v) { mem.set(k, String(v)); },
      removeItem: function (k) { mem.delete(k); }
    },
    document: { querySelector: function () { return null; }, querySelectorAll: function () { return []; }, addEventListener: function () {} },
    GeoTvStore: storePolicy,
    isSilk: function (u) { return typeof u === 'string' && u.indexOf('silk:') === 0; },
    showOsd: function (text) { osds.push(text); },
    console: console
  };
  vm.createContext(ctx);
  vm.runInContext(storageHead, ctx);
  return { ctx: ctx, mem: mem, osds: osds };
}

test('boot: corrupted v10 store (missing urls/favorites/volume) does not crash', () => {
  const b = bootWith({
    version: 10,
    channels: [{ name: 'Broken' }, null, { name: 'Mine', urls: ['https://a/x.m3u8'] }],
    lastChannel: 99,
    volume: 5,
    muted: 1,
    collapsed: 0,
    filter: 'bogus'
  });
  assert.equal(b.ctx.store.channels.length, 1);
  assert.equal(b.ctx.store.channels[0].name, 'Mine');
  assert.deepEqual(b.ctx.store.favorites, []);
  assert.equal(b.ctx.store.volume, 1);
  assert.equal(b.ctx.store.lastChannel, 0);
  assert.equal(b.ctx.store.filter, 'all');
  assert.equal(b.ctx.store.version, 10);
});

test('boot: null row in older store keeps valid sibling channel', () => {
  const b = bootWith({
    version: 4,
    channels: [{ name: 'Mine', urls: ['https://a/x.m3u8'] }, null],
    favorites: [0],
    lastChannel: 0
  });
  assert.ok(b.ctx.store.channels.some(function (c) { return c.name === 'Mine'; }));
});

test('boot: SILK: url is normalized and duplicate names collapse', () => {
  const b = bootWith({
    version: 10,
    channels: [
      { name: 'Dup', urls: ['SILK:GPB'] },
      { name: 'Dup', urls: ['https://a/2.m3u8'] }
    ],
    favorites: [1]
  });
  assert.equal(b.ctx.store.channels.length, 1);
  assert.deepEqual(b.ctx.store.channels[0].urls, ['silk:gpb']);
});

test('saveState reports storage failure and warns once', () => {
  const b = bootWith(undefined);
  b.ctx.localStorage.setItem = function () { throw new Error('QuotaExceededError'); };
  assert.equal(b.ctx.saveState(), false);
  assert.ok(b.osds.length >= 1 && b.osds[0].indexOf('ვერ შეინახა') !== -1);
  assert.equal(b.ctx.saveState(), false);
  assert.equal(b.osds.length, 1, 'repeated warning is throttled');
});
