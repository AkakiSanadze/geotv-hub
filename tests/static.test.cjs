'use strict';
/* Static contract tests: channel list integrity + HTML/JS wiring + asset manifest.
   Run all tests with: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); };
const exists = function (f) { return fs.existsSync(path.join(ROOT, f)); };

const appJs = read('app.js');
const styleCss = read('style.css');
const indexHtml = read('index.html');
const remoteHtml = read('remote.html');
const remoteJs = read('remote.js');
const readme = read('README.md');

function evalLiteral(src, re) {
  const m = src.match(re);
  assert.ok(m, 'declaration not found: ' + re);
  return new Function('return ' + m[1])();
}
/* Same regex the daily health cron uses — keep DEFAULT_CHANNELS multi-line. */
const channels = evalLiteral(appJs, /var DEFAULT_CHANNELS = (\[[\s\S]*?\n\]);/);
const CATS = evalLiteral(appJs, /var CATS = (\[[^\]]*\]);/);
const CAT_MAP = evalLiteral(appJs, /var CAT_MAP = (\{[\s\S]*?\n\});/);
const CAT_LABELS = evalLiteral(appJs, /var CAT_LABELS = (\{[\s\S]*?\n\});/);

test('channel list: unique names, playable sources, README count in sync', () => {
  const names = channels.map(c => c.name);
  assert.equal(new Set(names).size, names.length, 'duplicate channel names');
  assert.equal(channels.length, 46, 'update tests + README when the lineup changes');
  assert.ok(readme.includes(channels.length + ' არხი'), 'README channel count is stale');
  assert.ok(readme.includes(CATS.length + ' კატეგორი'), 'README category count is stale');
  for (const c of channels) {
    assert.ok(c.name && c.name.trim(), 'empty channel name');
    assert.ok(Array.isArray(c.urls) && c.urls.length, c.name + ': no urls');
    for (const u of c.urls) {
      assert.match(u, /^(https:\/\/|silk:[a-z0-9_]+$|http:\/\/)/, c.name + ': bad url ' + u);
      if (u.startsWith('silk:')) assert.match(u, /^silk:[a-z0-9_]+$/);
    }
    assert.ok(c.urls.some(u => u.startsWith('https://') || u.startsWith('silk:')),
      c.name + ': no source that works on the https deploy');
  }
  const httpOnly = channels.filter(c => c.urls.every(u => u.startsWith('http://')));
  assert.deepEqual(httpOnly, [], 'channels with only http sources are unplayable on https');
});

test('categories: CAT_MAP covers every channel exactly, labels complete', () => {
  const names = new Set(channels.map(c => c.name));
  assert.deepEqual(Object.keys(CAT_MAP).sort(), [...names].sort());
  for (const [name, cat] of Object.entries(CAT_MAP)) {
    assert.ok(CATS.includes(cat), name + ': unknown category ' + cat);
  }
  assert.deepEqual(Object.keys(CAT_LABELS).sort(), [...CATS].sort());
  assert.match(appJs, /DEFAULT_CHANNELS\.forEach\(function \(c\) \{ c\.cat = CAT_MAP\[c\.name\] \|\|/,
    'default channels must derive cat from CAT_MAP');
});

test('index.html: script order and referenced element ids exist', () => {
  const air = indexHtml.indexOf('<script src="airplay-policy.js"></script>');
  const rem = indexHtml.indexOf('<script src="remote-policy.js"></script>');
  const app = indexHtml.indexOf('<script src="app.js"></script>');
  assert.ok(air > 0 && rem > air && app > rem,
    'scripts must load airplay-policy.js → remote-policy.js → app.js');
  assert.ok(indexHtml.includes('href="style.css"'));
  assert.ok(styleCss.includes('body.embed .screen'));

  const ids = [...appJs.matchAll(/\$\('#([A-Za-z0-9_-]+)'\)/g)].map(m => m[1]);
  const missing = [...new Set(ids)].filter(id =>
    !new RegExp('id=["\']' + id + '["\']').test(indexHtml));
  assert.deepEqual(missing, [], 'app.js queries ids missing from index.html');
});

test('remote.html: script order, element ids, scripts present', () => {
  const rem = remoteHtml.indexOf('<script src="remote-policy.js"></script>');
  const rjs = remoteHtml.indexOf('<script src="remote.js"></script>');
  assert.ok(rem > 0 && rjs > rem, 'remote-policy.js must load before remote.js');
  assert.ok(remoteHtml.includes('href="remote.css"'));
  assert.ok(remoteHtml.includes('href="remote.webmanifest"'));
  const ids = [...remoteJs.matchAll(/getElementById\('([^']+)'\)/g)].map(m => m[1]);
  const missing = [...new Set(ids)].filter(id =>
    !new RegExp('id=["\']' + id + '["\']').test(remoteHtml));
  assert.deepEqual(missing, [], 'remote.js reads ids missing from remote.html');
});

test('local asset references in both pages exist', () => {
  for (const [page, html] of [['index.html', indexHtml], ['remote.html', remoteHtml]]) {
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      let ref = m[1];
      if (/^(https?:)?\/\//.test(ref) || ref.startsWith('#') || ref.startsWith('/_vercel/')) continue;
      ref = ref.split('?')[0].split('#')[0];
      assert.ok(exists(ref), page + ' references missing local file: ' + m[1]);
    }
  }
});

test('web manifests are valid and point at existing files', () => {
  for (const f of ['manifest.webmanifest', 'remote.webmanifest']) {
    const m = JSON.parse(read(f));
    assert.equal(m.display, 'standalone', f + ': standalone display required for lock-proof playback');
    assert.ok(exists((m.start_url || '').replace(/^\.\//, '')), f + ': start_url missing');
    assert.ok(Array.isArray(m.icons) && m.icons.length >= 2, f + ': icons missing');
    for (const ic of m.icons) assert.ok(exists(ic.src), f + ': icon missing ' + ic.src);
  }
  const main = JSON.parse(read('manifest.webmanifest'));
  const remote = JSON.parse(read('remote.webmanifest'));
  assert.equal(main.start_url, './index.html');
  assert.equal(remote.start_url, './remote.html');
});
