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

test('remote.html Concept A wiring (last channel, sheet, favourites, preview toggle)', () => {
  for (const id of ['rDev', 'rSheetBtn', 'rPrevToggle', 'rFavs', 'rPName', 'rLast', 'rSheetBg', 'rSheetList', 'rSheetSearch', 'rSheetClose', 'rSheetReload']) {
    assert.ok(remoteHtml.includes('id="' + id + '"'), 'remote.html missing #' + id);
  }
  assert.match(remoteHtml, /id="rSheetSearch"[^>]*placeholder="[^"]+"/);
  assert.match(remoteHtml, /id="playerFrame"[^>]*src="index\.html\?embed=1"/);
  assert.match(remoteJs, /getElementById\('rLast'\)/);
  assert.match(remoteJs, /send\('reload'\)/);
  assert.match(remoteJs, /localStorage\.getItem\(LS_KEY\)/);
  assert.match(remoteJs, /classList\.toggle\('noprev'/);
  const css = read('remote.css');
  assert.match(css, /@media \(min-width:700px\) and \(orientation:portrait\)/);
  assert.match(css, /@media \(orientation:landscape\) and \(max-height:520px\)/);
  assert.match(css, /\.r-ok\.ready/);
});

test('embed mode + remote bridge safety contracts', () => {
  assert.ok(!appJs.includes('var nativeCand'), 'dead write-only variable nativeCand should be removed');
  assert.ok(!appJs.includes('var nativeLastUrl'), 'dead write-only variable nativeLastUrl should be removed');
  assert.ok(!appJs.includes("typeof apLog === 'function'"), 'redundant typeof apLog guards should be removed');
  assert.match(appJs, /if \(!EMBEDDED\) renderList\(\);/, 'embed mode must skip rendering the hidden sidebar list');
  assert.match(appJs, /if \(!EMBEDDED\) window\.setInterval\(function \(\) \{ probeAll\(false\); \}, 300000\);/,
    'embed mode must skip scheduling the unused 5-min probe interval');
  assert.match(appJs, /function nextChannel\(dir\)\s*\{[\s\S]*?EMBEDDED/,
    'nextChannel in embed mode must step through all channels, not a filtered sidebar');
  assert.match(appJs, /video\.addEventListener\('waiting'[\s\S]*?if \(IS_NATIVE\) return/,
    'stall watchdog should not double-fire alongside nativeWatchTick on Safari/iOS');
  assert.match(appJs, /var orig = \(location\.origin && location\.origin !== 'null'\) \? location\.origin : '\*';/,
    'postParent should target location.origin on http(s)');
  assert.match(remoteJs, /var targetOrigin = \(location\.origin && location\.origin !== 'null'\) \? location\.origin : '\*';/,
    'remote.js send() should target location.origin on http(s)');
  assert.match(remoteJs, /if \(location\.origin !== 'null' && e\.origin !== location\.origin\) return;/,
    'remote.js message listener should verify e.origin on http(s)');
  assert.match(remoteJs, /if \(k === 'm' \|\| k === 'M'\)/,
    'remote.js keyboard handler should support M for mute');
  assert.match(remoteJs, /var d = t\.closest \? t\.closest\('\[data-d\]'\) : null;\s*if \(d\) \{ maybeAutoConnect\(\);/,
    'maybeAutoConnect should only trigger on actual button clicks, not keypad gutter taps');
  assert.match(remoteJs, /numEl\.textContent = buf \? \(buf \+ '…'\) :/,
    'paint() must keep updating status/mute/airplay while a digit is buffered');
  assert.match(styleCss, /main\{flex:1;display:flex;min-height:0;overflow:hidden\}/,
    'main must clip off-screen collapsed aside so scrollWidth stays equal to innerWidth');
  assert.match(styleCss, /@supports not \(gap: 1px\)[\s\S]*?header > \*:last-child/,
    'legacy gap fallback should clear margin-right on last child');
  assert.match(read('remote.css'), /focus-visible/,
    'remote.css must provide :focus-visible styles for keyboard navigation');
});

test('wake lock + picture-in-picture contracts', () => {
  assert.match(appJs, /function wakeLockWanted\(\) \{\s*return !EMBEDDED && !document\.hidden && current >= 0 &&\s*!video\.paused && !video\.ended && !isAirplaying\(\);/,
    'wake lock must require visible playing video and no AirPlay');
  assert.match(appJs, /navigator\.wakeLock\.request\('screen'\)/,
    'wake lock must request the screen lock');
  assert.match(appJs, /function setAirplayMode\(on\) \{[\s\S]{0,180}?if \(on\) releaseWakeLock\(\); else syncWakeLock\(\);/,
    'AirPlay on must release the wake lock, AirPlay off must re-acquire it');
  assert.match(appJs, /document\.addEventListener\('visibilitychange', function \(\) \{[\s\S]{0,260}?releaseWakeLock\(\);/,
    'visibilitychange (hidden) must release the wake lock');
  assert.match(appJs, /function enterWebkitPiP\(\)/);
  assert.match(appJs, /webkitSetPresentationMode\('picture-in-picture'\)/,
    'PiP must fall back to Safari presentation mode');
  assert.match(appJs, /PiP Home Screen აპში Apple-მა დაბლოკა/,
    'standalone iOS PiP failure must explain the Apple limitation');
});

test('iOS PiP fallbacks: action sheet, Safari hand-off, audio-only background', () => {
  assert.match(indexHtml, /id="iosSheet"/);
  assert.match(indexHtml, /id="sheetAudio"/);
  assert.match(indexHtml, /id="sheetSafari"/);
  assert.match(indexHtml, /id="sheetClose"/);
  assert.match(styleCss, /\.sheet\.open\{display:flex\}/);
  assert.match(styleCss, /body\.embed \.sheet\{display:none!important\}/);
  assert.match(appJs, /window\.location\.href = 'x-safari-' \+ target/,
    'Safari hand-off must use the x-safari-https: scheme');
  assert.match(appJs, /function safariHandoffUrl\(\) \{[\s\S]{0,220}?\/index\.html\?ch=/,
    'hand-off URL must carry the channel in ?ch=');
  assert.match(appJs, /function queryChannelIdx\(\) \{[\s\S]{0,420}?decodeURIComponent/,
    'boot must resolve ?ch=<name> against the channel list');
  assert.match(appJs, /var qIdx = queryChannelIdx\(\);/);
  assert.match(appJs, /function startBgAudio\(url\)/);
  assert.match(appJs, /bgAudio\.setAttribute\('playsinline', ''\)/);
  assert.match(appJs, /if \(bgAudioOn\) \{ exitBgAudio\(true\); return; \}/,
    'the ⧉ button must exit audio-only mode back to video');
  assert.match(appJs, /if \(bgAudioFollow\) \{/,
    'hidden channel switch must stay audio-only');
  assert.match(appJs, /id="bgReturnBtn"/);
  assert.match(appJs, /e\.target\.id === 'bgReturnBtn'/);
});

test('settings modal + media session + service worker wiring', () => {
  assert.match(indexHtml, /id="exportBtn"/);
  assert.match(indexHtml, /id="importBtn"/);
  assert.match(indexHtml, /id="importFile"/);
  assert.match(indexHtml, /id="mMsg"/);
  const st = indexHtml.indexOf('<script src="store-policy.js"></script>');
  assert.ok(st > indexHtml.indexOf('<script src="remote-policy.js"></script>'), 'store-policy.js must load after remote-policy.js');
  assert.ok(indexHtml.indexOf('<script src="app.js"></script>') > st, 'store-policy.js must load before app.js');
  assert.match(appJs, /function initMediaSession\(\)/);
  assert.match(appJs, /function updateMediaSession\(idx\)/);
  assert.match(appJs, /updateMediaSession\(idx\);/);
  assert.match(appJs, /function registerServiceWorker\(\)/);
  assert.match(appJs, /data-cat="/, 'modal rows must include a category select');
  assert.match(appJs, /data-up="/, 'modal rows must include a move-up button');
  assert.match(appJs, /data-down="/, 'modal rows must include a move-down button');
  assert.match(appJs, /GeoTvStore\.sanitizeImport\(/, 'import must use store-policy sanitizer');
  assert.match(appJs, /resetArmed/, 'reset to defaults must require a second confirming tap');
});
