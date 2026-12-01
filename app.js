/* GeoTV Hub — vanilla JS, file://-compatible (no modules, no fetch of local files) */
'use strict';

/* ── default channels (validated live HLS, CORS-enabled) ─────────────── */
var DEFAULT_CHANNELS = [
  { name: 'პირველი არხი (1TV)', urls: ['https://tv.cdn.xsg.ge/gpb-1tv/index.m3u8'] },
  { name: 'იმედი (Imedi TV)',   urls: ['https://tv.cdn.xsg.ge/imedihd/index.m3u8'] },
  { name: 'რუსთავი 2 (Rustavi 2)', urls: [
      'http://nue01-edge01.itdc.ge/rustavi2hqnew/index.m3u8',
      'http://md-store4.tulix.tv/rustavi2/index.m3u8',
      'http://dvrfl05.bozztv.com/gin-rustavi2/index.m3u8'
  ], vlcUrl: 'http://nue01-edge01.itdc.ge/rustavi2hqnew/mpegts',
     note: 'ბრაუზერისთვის ღია HLS ამ წუთას გათიშულია — VLC-ში (ტელეფონი/PC) მუშაობს' },
  { name: 'ფორმულა (Formula)', urls: [
      'https://c4635.cdn.xsg.ge/c4635/TVFormula/index.m3u8',
      'https://tv.cdn.xsg.ge/c4635/TVFormula/playlist.m3u8'
  ] },
  { name: 'მეორე არხი (2TV)', urls: ['https://tv.cdn.xsg.ge/gpb-2tv/index.m3u8'] },
  { name: 'Palitra News', urls: [
      'https://live.palitranews.ge/hls/palitratv/index.m3u8',
      'https://livestream.palitra.ge/hls/palitratv/index.m3u8'
  ] },
  { name: 'GDS TV', urls: ['http://85.117.61.84/gds/index.m3u8'] },
  { name: 'Setanta Sports+ Georgia', urls: ['http://85.117.61.84/setanta2/index.m3u8'] },
  { name: 'Setanta Sports 3', urls: ['http://85.117.61.84/setanta3/index.m3u8'] },
  { name: 'Ertsoni (Ertsulovneba)', urls: ['https://stream.sstv.ge/live/sstv/playlist.m3u8'] },
  { name: 'BMG TV', urls: [
      'https://tv.nucast.tv/lb/ge/bmg/index.m3u8',
      'https://edge02.tbs.nucast.tv/ge/bmg/index.m3u8'
  ] },
  { name: 'მთავარი არხი (Mtavari)', urls: [
      'https://bozztv.com/36bay2/mtavariarxi/playlist.m3u8'
  ], note: 'წყარო ამ წუთას მიუწვდომელია' },
  { name: 'Euronews Georgia (VLC)', urls: [
      'http://nue01-edge01.itdc.ge/euronewsgeorgia/mpegts'
  ], vlcUrl: 'http://nue01-edge01.itdc.ge/euronewsgeorgia/mpegts',
     note: 'მხოლოდ VLC-ში მუშაობს (ტელეფონი/PC) — ბრაუზერს TS ფორმატი არ უჯდება' },
  { name: 'TV პირველი (VLC)', urls: [
      'http://nue01-edge01.itdc.ge/pirvelitv/mpegts'
  ], vlcUrl: 'http://nue01-edge01.itdc.ge/pirvelitv/mpegts',
     note: 'მხოლოდ VLC-ში მუშაობს (ტელეფონი/PC) — ბრაუზერს TS ფორმატი არ უჯდება' },
  { name: 'Apsua TV', urls: [
      'https://gcmx3v3owcj.a.trbcdn.net/livemaster/ba7pu_fgej0zelpw.smil/playlist.m3u8?blstid=null'
  ], vlcUrl: 'https://gcmx3v3owcj.a.trbcdn.net/livemaster/ba7pu_fgej0zelpw.smil/playlist.m3u8?blstid=null',
     note: 'CORS არ აქვს — ბრაუზერში იბლოკება, VLC-ში მუშაობს' }
];

var LS_KEY = 'geotv_hub_v1';
var store = loadState();

function loadState() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) {
      var s = JSON.parse(raw);
      if (s && Array.isArray(s.channels) && s.channels.length) return migrate(s);
    }
  } catch (e) { /* corrupted or blocked storage — fall back to defaults */ }
  var fresh = {
    channels: deepCopy(DEFAULT_CHANNELS),
    lastChannel: 0,
    volume: 1,
    muted: false,
    favorites: [],
    collapsed: false,
    filter: 'all',
    version: 2
  };
  return fresh;
}
/* v2 migration: keep user's channels/edits, append newly added default channels,
   and attach vlcUrl/note updates for channels that match default names */
function migrate(s) {
  if (s.version === 2) return s;
  var have = {};
  s.channels.forEach(function (c) { have[c.name] = true; });
  DEFAULT_CHANNELS.forEach(function (d) {
    if (!have[d.name]) s.channels.push(deepCopy(d));
  });
  s.channels.forEach(function (c) {
    for (var i = 0; i < DEFAULT_CHANNELS.length; i++) {
      var d = DEFAULT_CHANNELS[i];
      if (d.name === c.name && !c.vlcUrl && d.vlcUrl) {
        c.vlcUrl = d.vlcUrl;
        if (d.note) c.note = d.note;
      }
    }
  });
  s.version = 2;
  return s;
}
function deepCopy(a) { return JSON.parse(JSON.stringify(a)); }
function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch (e) {}
}

/* ── DOM ─────────────────────────────────────────────────────────────── */
var $ = function (sel) { return document.querySelector(sel); };
var video = $('#video');
var screenBox = $('#screen');
var chlist = $('#chlist');
var osd = $('#osd');
var centerMsg = $('#centerMsg');
var badgeDead = $('#badgeDead');
var statusName = $('#statusName');
var statusSt = $('#statusSt');

var hls = null;            // current hls.js instance
var current = -1;          // index into store.channels
var urlIndex = 0;          // which fallback candidate is in use
var probeTimers = {};
var digitBuf = '';
var digitTimer = null;
var switchToken = 0;       // guards async loads against rapid switching

/* ── capabilities ────────────────────────────────────────────────────── */
function nativeHLS() {
  var v = document.createElement('video');
  return !!(v.canPlayType('application/vnd.apple.mpegurl') ||
            v.canPlayType('application/x-mpegURL'));
}
var IS_NATIVE = nativeHLS();
var IS_WEBKIT = !!(window.WebKitPlaybackTargetAvailabilityEvent ||
                    (video && video.webkitShowPlaybackTargetPicker));

/* ── hls.js loader (CDN with fallback) ──────────────────────────────── */
var HLS_CDNS = [
  'https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js',
  'https://unpkg.com/hls.js@1.5.20/dist/hls.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.20/hls.min.js'
];
var hlsReady = null;
function ensureHls() {
  if (window.Hls && Hls.isSupported()) return Promise.resolve(true);
  if (IS_NATIVE) return Promise.resolve(false); // not needed
  if (hlsReady) return hlsReady;
  hlsReady = new Promise(function (resolve) {
    var i = 0;
    function tryNext() {
      if (i >= HLS_CDNS.length) { resolve(false); return; }
      var s = document.createElement('script');
      s.src = HLS_CDNS[i++];
      s.onload = function () {
        if (window.Hls && Hls.isSupported()) resolve(true); else tryNext();
      };
      s.onerror = tryNext;
      document.head.appendChild(s);
    }
    tryNext();
  });
  return hlsReady;
}

/* ── channel switching ───────────────────────────────────────────────── */
function destroyHls() {
  if (hls) {
    try { hls.destroy(); } catch (e) {}
    hls = null;
  }
  video.removeAttribute('src');
  try { video.load(); } catch (e) {}
}

function play(idx, why) {
  if (idx < 0 || idx >= store.channels.length) return;
  var token = ++switchToken;
  current = idx;
  urlIndex = 0;
  store.lastChannel = idx;
  saveState();
  renderList();
  updateStatusUI('connecting');
  badgeDead.style.display = 'none';
  centerMsg.style.display = 'flex';
  centerMsg.innerHTML = '<div class="spin"></div><div>დაკავშირება… ' +
    escapeHtml(store.channels[idx].name) + '</div>';
  showOsd((idx + 1) + ' · ' + store.channels[idx].name);
  var url = store.channels[idx].urls[0];
  loadUrl(idx, url, token, why || 'select');
}

function tryPlay() {
  var p = video.play();
  if (p && p.catch) {
    p.catch(function () {
      // autoplay blocked → retry muted (browsers allow muted autoplay)
      video.muted = true;
      var p2 = video.play();
      if (p2 && p2.catch) p2.catch(function () {});
      showOsd('🔇 ავტოპლეი ხმაგარეშედ — დააჭირეთ 🔊 ღილაკს ხმის ჩასართავად');
    });
  }
}

/* preflight: is this host reachable at all? (no-cors: opaque response = reachable,
   regardless of CORS — dead hosts fail fast instead of burning the player's own timeouts) */
function probeReachable(url, ms) {
  return new Promise(function (res) {
    var done = false;
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () {
      if (ctl) { try { ctl.abort(); } catch (e) {} }
      if (!done) { done = true; res(false); }
    }, ms);
    try {
      fetch(url, { cache: 'no-store', mode: 'no-cors', signal: ctl ? ctl.signal : undefined })
        .then(function (r) {
          if (!done) { done = true; clearTimeout(t); res(true); }
          if (ctl) { try { ctl.abort(); } catch (e) {} }  // stop the body transfer (live TS never ends)
        })
        .catch(function () { if (!done) { done = true; clearTimeout(t); res(false); } });
    } catch (e) { if (!done) { done = true; clearTimeout(t); res(false); } }
  });
}

function loadUrl(idx, url, token, why) {
  destroyHls();
  if (token !== switchToken) return; // user already switched elsewhere
  var ch = store.channels[idx];
  // preflight chain: start at urlIndex, skip unreachable hosts in ~6s each
  function chain(i) {
    if (token !== switchToken) return;
    if (!ch || i >= ch.urls.length) { tryFallback(idx, token, 'exhausted'); return; }
    urlIndex = i;
    probeReachable(ch.urls[i], 6000).then(function (ok) {
      if (token !== switchToken) return;
      if (ok) startPlayer(idx, ch.urls[i], token, why);
      else chain(i + 1);
    });
  }
  chain(urlIndex);
}

function startPlayer(idx, url, token, why) {
  if (IS_NATIVE) {
    // Safari / iOS: native HLS → best for AirPlay
    centerMsg.style.display = 'none';
    video.src = url;
    tryPlay();
    video.onerror = function () { tryFallback(idx, token, why); };
    video.addEventListener('loadeddata', function onld() {
      video.removeEventListener('loadeddata', onld);
      if (token === switchToken) updateStatusUI('on');
    });
    return;
  }

  ensureHls().then(function (ok) {
    if (token !== switchToken) return;
    if (!ok) { updateStatusUI('off'); showCenter('hls.js ვერ ჩაიტვირთა CDN-იდან — შეამოწმეთ ინტერნეტი'); return; }
    var conf = {
      enableWorker: true,
      lowLatencyMode: true,
      backBufferLength: 30,
      maxBufferLength: 12,
      maxMaxBufferLength: 30,
      liveSyncDurationCount: 3,
      manifestLoadingTimeOut: 8000,
      manifestLoadingMaxRetry: 1,
      fragLoadingTimeOut: 20000,
      fragLoadingMaxRetry: 4
    };
    hls = new Hls(conf);
    var started = false;     // MANIFEST_PARSED fired → mid-stream recovery is meaningful
    var netRetried = false;
    hls.on(Hls.Events.MANIFEST_PARSED, function () {
      if (token !== switchToken) return;
      started = true;
      centerMsg.style.display = 'none';
      tryPlay();
    });
    hls.on(Hls.Events.FRAG_LOADED, function () {
      if (token === switchToken) updateStatusUI('on');
    });
    hls.on(Hls.Events.ERROR, function (evt, data) {
      if (token !== switchToken || !hls) return;
      var isManifestErr = data.details === 'manifestLoadError' ||
                          data.details === 'manifestParsingError' ||
                          data.details === 'manifestIncompatibleCodecsError';
      if (!data.fatal) {
        // dead host: don't sit through hls.js's own retry ladder — jump to the next candidate
        if (isManifestErr && !started) tryFallback(idx, token, why);
        return;
      }
      switch (data.type) {
        case Hls.ErrorTypes.NETWORK_ERROR:
          if (!started || isManifestErr) { tryFallback(idx, token, why); break; }
          if (netRetried) { tryFallback(idx, token, why); break; }
          netRetried = true;
          setTimeout(function () {
            if (token === switchToken && hls) { try { hls.startLoad(); } catch (e) {} }
          }, 1200);
          break;
        case Hls.ErrorTypes.MEDIA_ERROR:
          try { hls.recoverMediaError(); } catch (e) { tryFallback(idx, token, 'fallback'); }
          break;
        default:
          tryFallback(idx, token, 'fallback');
      }
    });
    hls.loadSource(url);
    hls.attachMedia(video);
  });
}

function tryFallback(idx, token, why) {
  if (token !== switchToken) return;
  var ch = store.channels[idx];
  var next = urlIndex + 1;
  if (next < ch.urls.length) {
    urlIndex = next;
    showOsd('სარეზერვო წყარო…');
    loadUrl(idx, ch.urls[next], token, 'fallback');
  } else {
    updateStatusUI('off');
    var html = 'არხი ამ წუთას მიუწვდომელია' +
      (ch.note ? '<br><small>' + escapeHtml(ch.note) + '</small>' : '');
    if (ch.vlcUrl) {
      html += '<br><button class="btn" id="vlcCopy" style="margin-top:8px">📋 VLC-სთვის ბმულის დაკოპირება</button>' +
        '<input readonly id="vlcUrlBox" class="vlcbox" value="' + escapeHtml(ch.vlcUrl) + '" onclick="this.select()">' +
        '<br><small>VLC (iPhone / Android / PC) ამ ბმულს უკრავს — დააჭირეთ ველს და დააკოპირეთ</small>';
    } else {
      html += '<br><small>Settings ⚙-დან შეგიძლიათ URL-ის შეცვლა</small>';
    }
    showCenter(html);
  }
}

/* ── clipboard ───────────────────────────────────────────────────────── */
function copyText(t) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(t).then(function () { showOsd('დაკოპირდა ✓'); })
      .catch(function () { fallbackCopy(t); });
  } else fallbackCopy(t);
}
function fallbackCopy(t) {
  var ta = document.createElement('textarea');
  ta.value = t;
  ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  var ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
  showOsd(ok ? 'დაკოპირდა ✓' : 'დააკოპირეთ ხელით: ' + t.slice(0, 70));
}

function showCenter(html) {
  centerMsg.style.display = 'flex';
  centerMsg.innerHTML = '<div style="font-size:30px">📡</div><div>' + html + '</div>';
}
function updateStatusUI(state) {
  if (current >= 0) {
    if (state === 'on') {
      badgeDead.style.display = 'none';
      store.channels[current]._status = 'on';
    } else if (state === 'off') {
      store.channels[current]._status = 'off';
      badgeDead.style.display = 'block';
      if (!centerMsg.innerHTML) showCenter('არხი მიუწვდომელია');
    }
  }
  if (statusName && current >= 0) {
    statusName.textContent = (current + 1) + ' · ' + store.channels[current].name;
    var u = store.channels[current].urls[urlIndex] || '';
    statusSt.textContent = state === 'on' ? '● Live' :
      state === 'off' ? '● offline' : '● connecting…';
    statusSt.title = u;
  }
  renderDots();
}

/* ── OSD ─────────────────────────────────────────────────────────────── */
var osdTimer = null;
function showOsd(text) {
  osd.textContent = text;
  osd.classList.add('show');
  if (osdTimer) clearTimeout(osdTimer);
  osdTimer = setTimeout(function () { osd.classList.remove('show'); }, 2200);
}

/* ── channel list rendering ──────────────────────────────────────────── */
function visibleChannels() {
  if (store.filter === 'fav') {
    return store.channels.map(function (c, i) { return i; })
      .filter(function (i) { return store.favorites.indexOf(i) !== -1; });
  }
  return store.channels.map(function (c, i) { return i; });
}
function renderList() {
  var frag = document.createDocumentFragment();
  visibleChannels().forEach(function (i) {
    var ch = store.channels[i];
    var row = document.createElement('div');
    row.className = 'ch' + (i === current ? ' active' : '');
    row.dataset.idx = i;
    row.innerHTML =
      '<div class="num">' + (i + 1) + '</div>' +
      '<div class="cinfo"><div class="nm">' + escapeHtml(ch.name) + '</div>' +
      '<div class="q">' + (ch.vlcUrl ? 'HLS · VLC' : (ch.urls.length > 1 ? ch.urls.length + ' წყარო' : 'HLS')) + '</div></div>' +
      '<span class="dot" data-dot="' + i + '"></span>' +
      '<button class="star' + (store.favorites.indexOf(i) !== -1 ? ' on' : '') +
      '" data-star="' + i + '" aria-label="რჩეული">' +
      (store.favorites.indexOf(i) !== -1 ? '★' : '☆') + '</button>' +
      '<button class="ch-edit" data-edit="' + i + '" aria-label="URL შეცვლა">✎</button>';
    frag.appendChild(row);
  });
  chlist.innerHTML = '';
  chlist.appendChild(frag);
  renderDots();
}
function renderDots() {
  store.channels.forEach(function (c, i) {
    var d = chlist.querySelector('[data-dot="' + i + '"]');
    if (!d) return;
    var s = probeTimers[i] ? 'probe' : (c._status || '');
    d.className = 'dot' + (s === 'on' ? ' on' : s === 'off' ? ' off' : s === 'probe' ? ' probe' : '');
  });
  // active channel dot follows the player
  if (current >= 0) {
    var d = chlist.querySelector('[data-dot="' + current + '"]');
    if (d && !probeTimers[current]) d.className = 'dot ' + (store.channels[current]._status === 'off' ? 'off' : 'on');
  }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/* ── stream probing (status dots) ────────────────────────────────────── */
function probeChannel(i) {
  var ch = store.channels[i];
  if (!ch || !ch.urls.length) return;
  probeTimers[i] = true;
  renderDots();
  var done = false;
  function finish(state) {
    if (done) return;
    done = true;
    ch._status = state;
    delete probeTimers[i];
    renderDots();
  }
  var ctl = ('AbortController' in window) ? new AbortController() : null;
  var t = setTimeout(function () { if (ctl) ctl.abort(); finish('off'); }, 8000);
  try {
    var p = fetch(ch.urls[0], { method: 'GET', signal: ctl ? ctl.signal : undefined, cache: 'no-store' });
    p.then(function (r) {
      clearTimeout(t);
      r.text().then(function (txt) {
        finish(/^#EXTM3U/.test(txt) ? 'on' : 'off');
      }).catch(function () { finish('off'); });
    }).catch(function () { clearTimeout(t); finish('off'); });
  } catch (e) { clearTimeout(t); finish('off'); }
}
function probeAll() {
  store.channels.forEach(function (c, i) { probeChannel(i); });
}

/* ── favorites ───────────────────────────────────────────────────────── */
function toggleFav(i) {
  var p = store.favorites.indexOf(i);
  if (p === -1) store.favorites.push(i); else store.favorites.splice(p, 1);
  saveState();
  renderList();
}

/* ── keyboard (remote-control emulation) ─────────────────────────────── */
function nextChannel(dir) {
  var vis = visibleChannels();
  if (!vis.length) return;
  var pos = vis.indexOf(current);
  var np = pos === -1 ? 0 : (pos + dir + vis.length) % vis.length;
  play(vis[np]);
}
function commitDigits() {
  var n = parseInt(digitBuf, 10);
  digitBuf = '';
  if (!isNaN(n) && n >= 1 && n <= store.channels.length) play(n - 1);
  else if (!isNaN(n)) showOsd('არხი ' + n + ' არ არსებობს');
}
document.addEventListener('keydown', function (e) {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if ($('.overlay.open')) { if (e.key === 'Escape') closeModal(); return; }
  var k = e.key;
  if (k >= '0' && k <= '9') {
    e.preventDefault();
    digitBuf += k;
    showOsd('არხ: ' + digitBuf + '_');
    if (digitTimer) clearTimeout(digitTimer);
    // instant jump for single digits 1-9; two-digit channels (10+) wait 700ms
    if (digitBuf.length === 1 && store.channels.length <= 9) commitDigits();
    else if (parseInt(digitBuf, 10) * 10 > store.channels.length) commitDigits();
    else digitTimer = setTimeout(commitDigits, 700);
    return;
  }
  switch (k) {
    case 'ArrowUp': case 'p': case 'P': e.preventDefault(); nextChannel(-1); break;
    case 'ArrowDown': case 'n': case 'N': e.preventDefault(); nextChannel(1); break;
    case 'f': case 'F': toggleFullscreen(); break;
    case 'm': case 'M': toggleMute(); break;
    case 'i': case 'I': togglePiP(); break;
    case 's': case 'S': case 'Tab':
      // Tab is browser-native; 's' collapses the sidebar
      if (k !== 'Tab') { e.preventDefault(); toggleSidebar(); }
      break;
    case 'Escape':
      if (document.fullscreenElement) document.exitFullscreen();
      break;
  }
});

/* ── fullscreen / mute / pip ─────────────────────────────────────────── */
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else (screenBox.requestFullscreen ? screenBox.requestFullscreen() : video.webkitEnterFullscreen && video.webkitEnterFullscreen());
}
function toggleMute() {
  video.muted = !video.muted;
  store.muted = video.muted;
  saveState();
  showOsd(video.muted ? '🔇 ხმა გათიშულია' : '🔊 ხმა ჩართულია');
}
function togglePiP() {
  if (document.pictureInPictureElement) document.exitPictureInPicture();
  else if (video.requestPictureInPicture) video.requestPictureInPicture().catch(function () {
    showOsd('PiP მიუწვდომელია');
  });
  else showOsd('PiP მიუწვდომელია');
}
function toggleSidebar() {
  store.collapsed = !store.collapsed;
  document.body.classList.toggle('collapsed', store.collapsed);
  saveState();
}

/* ── AirPlay ─────────────────────────────────────────────────────────── */
var airplayBtn = $('#airplayBtn');
var tip = $('#tip');
function showTip(text, x, y) {
  tip.textContent = text;
  tip.style.left = Math.max(8, x - 130) + 'px';
  tip.style.top = (y + 40) + 'px';
  tip.classList.add('show');
  setTimeout(function () { tip.classList.remove('show'); }, 2600);
}
if (airplayBtn) {
  airplayBtn.addEventListener('click', function (e) {
    if (IS_WEBKIT && video.webkitShowPlaybackTargetPicker) {
      try { video.webkitShowPlaybackTargetPicker(); }
      catch (err) { showTip('AirPlay: ჯერ დაიწყეთ დაკვრა', e.clientX, e.clientY); }
    } else {
      showTip('AirPlay-სთვის გახსენით Safari-ში ან გამოიყენეთ ეკრანის გაზიარება', e.clientX, e.clientY);
    }
  });
  video.addEventListener('webkitplaybacktargetavailabilitychanged', function (e) {
    airplayBtn.style.opacity = e.availability === 'available' ? '1' : '.45';
  });
}

/* ── settings modal ──────────────────────────────────────────────────── */
var overlay = $('#overlay');
function openModal(editIdx) {
  overlay.classList.add('open');
  renderModalList(editIdx === undefined ? -1 : editIdx);
}
function closeModal() { overlay.classList.remove('open'); }
function renderModalList(editIdx) {
  var box = $('#mList');
  box.innerHTML = '';
  store.channels.forEach(function (c, i) {
    var row = document.createElement('div');
    row.className = 'mrow';
    row.innerHTML =
      '<span class="mnum">' + (i + 1) + '</span>' +
      '<div class="mfields">' +
        '<input type="text" value="' + escapeHtml(c.name) + '" data-nm="' + i + '" placeholder="არხის სახელი">' +
        '<input type="text" value="' + escapeHtml(c.urls.join(' | ')) + '" data-ur="' + i +
        '" placeholder="https://…/index.m3u8 (რამდენიმე: | -ით)">' +
        '<input type="text" value="' + escapeHtml(c.vlcUrl || '') + '" data-vlc="' + i +
        '" placeholder="VLC ბმული (არასავალდებულო — mpegts ან CORS-გარეშე სტრიმი)">' +
      '</div>' +
      '<button class="del" data-del="' + i + '" aria-label="წაშლა">✕</button>';
    box.appendChild(row);
  });
}
function collectModal() {
  var names = overlay.querySelectorAll('[data-nm]');
  var urls = overlay.querySelectorAll('[data-ur]');
  var vlcs = overlay.querySelectorAll('[data-vlc]');
  var out = [];
  for (var i = 0; i < names.length; i++) {
    var nm = names[i].value.trim();
    var u = urls[i].value.trim();
    var v = vlcs[i] ? vlcs[i].value.trim() : '';
    if (!nm || !u) continue;
    var list = u.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!list.length) continue;
    var old = store.channels[i] || {};
    var item = { name: nm, urls: list, note: old.note };
    if (v || old.vlcUrl) item.vlcUrl = v || old.vlcUrl;
    out.push(item);
  }
  return out;
}
$('#settingsBtn').addEventListener('click', function () { openModal(); });
$('#closeModal').addEventListener('click', closeModal);
overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
$('#addRow').addEventListener('click', function () {
  var data = collectModal();
  data.push({ name: 'ახალი არხი', urls: [''] });
  store.channels = data;
  renderModalList(data.length - 1);
  var last = overlay.querySelector('[data-ur="' + (data.length - 1) + '"]');
  if (last) last.focus();
});
$('#saveModal').addEventListener('click', function () {
  var data = collectModal();
  if (data.length) {
    var curName = store.channels[current] ? store.channels[current].name : '';
    store.channels = data;
    var ni = data.findIndex(function (c) { return c.name === curName; });
    current = ni === -1 ? Math.min(current, data.length - 1) : ni;
    store.favorites = store.favorites.filter(function (f) { return f < data.length; });
    saveState();
    renderList();
    probeAll();
    play(current, 'reload');
  }
  closeModal();
});
$('#resetModal').addEventListener('click', function () {
  store.channels = deepCopy(DEFAULT_CHANNELS);
  store.favorites = [];
  current = 0;
  saveState();
  renderList();
  probeAll();
  play(0, 'reset');
  closeModal();
});
overlay.addEventListener('click', function (e) {
  var t = e.target;
  if (t.dataset && t.dataset.del !== undefined) {
    var data = collectModal();
    data.splice(parseInt(t.dataset.del, 10), 1);
    store.channels = data;
    renderModalList(-1);
  }
});

/* ── UI wiring ───────────────────────────────────────────────────────── */
$('#collapseBtn').addEventListener('click', toggleSidebar);
$('#favBtn').addEventListener('click', function () {
  store.filter = store.filter === 'fav' ? 'all' : 'fav';
  this.classList.toggle('on', store.filter === 'fav');
  saveState();
  renderList();
});
document.querySelectorAll('.fbtn').forEach(function (b) {
  b.addEventListener('click', function () {
    store.filter = b.dataset.f;
    document.querySelectorAll('.fbtn').forEach(function (x) { x.classList.toggle('on', x === b); });
    saveState();
    renderList();
  });
});
$('#fsBtn').addEventListener('click', toggleFullscreen);
$('#muteBtn').addEventListener('click', toggleMute);
$('#pipBtn').addEventListener('click', togglePiP);
$('#reloadBtn').addEventListener('click', function () {
  if (current >= 0) play(current, 'select');
});

chlist.addEventListener('click', function (e) {
  var star = e.target.closest('.star');
  if (star) { toggleFav(parseInt(star.dataset.star, 10)); return; }
  var ed = e.target.closest('.ch-edit');
  if (ed) { openModal(parseInt(ed.dataset.edit, 10)); return; }
  var row = e.target.closest('.ch');
  if (row) play(parseInt(row.dataset.idx, 10));
});

video.addEventListener('volumechange', function () {
  store.volume = video.volume; store.muted = video.muted; saveState();
});

centerMsg.addEventListener('click', function (e) {
  if (e.target && e.target.id === 'vlcUrlBox') { e.target.select(); return; }
  if (e.target && e.target.id === 'vlcCopy' && current >= 0 && store.channels[current].vlcUrl) {
    copyText(store.channels[current].vlcUrl);
  }
});

/* ── boot ────────────────────────────────────────────────────────────── */
function boot() {
  document.body.classList.toggle('collapsed', !!store.collapsed);
  document.querySelectorAll('.fbtn').forEach(function (b) {
    b.classList.toggle('on', b.dataset.f === store.filter);
  });
  video.volume = typeof store.volume === 'number' ? store.volume : 1;
  video.muted = !!store.muted;
  renderList();
  var start = Math.min(Math.max(store.lastChannel || 0, 0), store.channels.length - 1);
  play(start, 'boot');
  probeAll();
  window.setInterval(probeAll, 120000); // re-probe every 2 min
}
window.__geotv_ready = false;
try { boot(); } catch (e) {
  window.__geotv_boot_error = (e && e.stack) ? String(e.stack) : String(e);
}
window.__geotv_ready = true;
