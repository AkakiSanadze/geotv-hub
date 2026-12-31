'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('sw.js exists, parses and declaims a versioned cache name', () => {
  const sw = read('sw.js');
  assert.match(sw, /var CACHE = 'geotv-shell-v\d+';/);
  assert.match(sw, /self\.addEventListener\('install'/);
  assert.match(sw, /self\.addEventListener\('activate'/);
  assert.match(sw, /self\.addEventListener\('fetch'/);
});

test('sw.js precache list covers every static runtime asset and exists on disk', () => {
  const sw = read('sw.js');
  const m = sw.match(/var ASSETS = \[([\s\S]*?)\];/);
  assert.ok(m, 'ASSETS list not found');
  const assets = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
  for (const need of ['index.html', 'remote.html', 'style.css', 'remote.css', 'app.js', 'remote.js',
    'airplay-policy.js', 'remote-policy.js', 'store-policy.js', 'manifest.webmanifest', 'remote.webmanifest',
    'favicon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
    assert.ok(assets.some(a => a.replace(/^\.\//, '') === need), 'precache missing ' + need);
  }
  for (const a of assets) {
    const rel = a.replace(/^\.\//, '');
    if (!rel || rel === '') continue;
    assert.ok(fs.existsSync(path.join(ROOT, rel)), 'precache asset not on disk: ' + a);
  }
});

test('sw.js is same-origin only and never caches streams or analytics', () => {
  const sw = read('sw.js');
  assert.match(sw, /url\.origin !== self\.location\.origin\) return/);
  assert.match(sw, /\/_vercel\//);
  assert.match(sw, /ignoreSearch: true/);
});

test('app.js registers sw.js only over http(s) on load', () => {
  const app = read('app.js');
  assert.match(app, /navigator\.serviceWorker\.register\('sw\.js'\)/);
  assert.match(app, /location\.protocol/);
});

const vm = require('node:vm');
function loadSw(options) {
  const opts = options || {};
  const listeners = {};
  const shell = { ok: true, status: 200, type: 'basic', body: 'shell' };
  const caches = {
    open: async function () { return { addAll: async function () {}, put: async function () {} }; },
    keys: async function () { return []; },
    delete: async function () { return true; },
    match: async function (req) {
      const url = typeof req === 'string' ? req : req.url;
      if (opts.cached && url.indexOf(opts.cached) !== -1) return { ok: true, status: 200, body: 'cached' };
      if (url.indexOf('index.html') !== -1) return shell;
      return undefined;
    }
  };
  const sandbox = {
    self: {
      addEventListener: function (ev, fn) { listeners[ev] = fn; },
      skipWaiting: function () {},
      clients: { claim: function () {} },
      location: { origin: 'https://app.test' }
    },
    caches: caches,
    fetch: opts.fetch || function () { return Promise.reject(new Error('offline')); },
    URL: URL,
    Promise: Promise,
    setTimeout: opts.immediateTimeout ? function (fn) { fn(); return 1; } : function (fn, ms) { return setTimeout(fn, ms); },
    clearTimeout: function (id) { clearTimeout(id); },
    Response: { error: function () { return { ok: false, status: 0, type: 'error' }; } },
    console: console
  };
  vm.createContext(sandbox);
  vm.runInContext(read('sw.js'), sandbox);
  return function handle(req) {
    return new Promise(function (resolve) {
      listeners.fetch({ request: req, respondWith: function (p) {
        Promise.resolve(p).then(resolve, function (err) { resolve({ threw: String(err) }); });
      } });
    });
  };
}

test('sw.js offline fallback: only navigations get the HTML shell', async () => {
  const handle = loadSw({});
  const missingAsset = await handle({ method: 'GET', url: 'https://app.test/missing.js', mode: 'cors' });
  assert.equal(missingAsset.status, 0, 'missing subresource must fail, not return HTML');
  const nav = await handle({ method: 'GET', url: 'https://app.test/some/route', mode: 'navigate' });
  assert.equal(nav.body, 'shell', 'offline navigation should get the cached index shell');
});

test('sw.js falls back to cache on 5xx / stalled network', async () => {
  const handle503 = loadSw({ fetch: function () { return Promise.resolve({ ok: false, status: 503, type: 'basic' }); } });
  const nav503 = await handle503({ method: 'GET', url: 'https://app.test/some/route', mode: 'navigate' });
  assert.equal(nav503.body, 'shell');
  const handle404 = loadSw({ fetch: function () { return Promise.resolve({ ok: false, status: 404, type: 'basic' }); } });
  const asset404 = await handle404({ method: 'GET', url: 'https://app.test/missing.js', mode: 'cors' });
  assert.equal(asset404.status, 404, 'real 404 for an uncached asset must be preserved');
  const handleHang = loadSw({
    immediateTimeout: true,
    fetch: function () { return new Promise(function () {}); }
  });
  const hung = await handleHang({ method: 'GET', url: 'https://app.test/index.html', mode: 'navigate' });
  assert.equal(hung.body, 'shell', 'stalled network must fall back to the cache');
});
