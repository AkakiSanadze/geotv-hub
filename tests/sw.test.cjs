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
