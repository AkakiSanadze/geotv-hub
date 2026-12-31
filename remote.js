/* GeoTV Hub remote — Concept A "Clean Hardware Remote"; controls the embedded player iframe */
(function () {
  'use strict';
  var LS_KEY = 'geotv_hub_v1';
  var HIDE_PREVIEW = 'პრევიუს დამალვა';
  var SHOW_PREVIEW = 'პრევიუს ჩვენება';
  var NO_CHANNEL = 'არხი არ არის არჩეული';
  var CONNECTING = 'დაკავშირება…';
  var RECONNECT = '⟳ ხელახლა დაკავშირება…';

  var frame = document.getElementById('playerFrame');
  var numEl = document.getElementById('rNum');
  var nameEl = document.getElementById('rName');
  var statusEl = document.getElementById('rStatus');
  var hintEl = document.getElementById('rHint');
  var muteBtn = document.getElementById('rMute');
  var prevBtn = document.getElementById('rPrev');
  var nextBtn = document.getElementById('rNext');
  var lastBtn = document.getElementById('rLast');
  var pad = document.getElementById('rPad');
  var okBtn = document.getElementById('rOk');
  var favsEl = document.getElementById('rFavs');
  var previewToggle = document.getElementById('rPrevToggle');
  var devBtn = document.getElementById('rDev');
  var sheetBtn = document.getElementById('rSheetBtn');
  var pNumEl = document.getElementById('rPNum');
  var pNameEl = document.getElementById('rPName');
  var wrap = document.getElementById('rWrap');
  var sheetBg = document.getElementById('rSheetBg');
  var sheetList = document.getElementById('rSheetList');
  var sheetSearch = document.getElementById('rSheetSearch');
  var sheetClose = document.getElementById('rSheetClose');
  var sheetReload = document.getElementById('rSheetReload');

  var state = { current: 0, name: '', count: 0, muted: false, status: '', airplay: false };
  var buf = '';
  var digitTimer = null;
  var hintTimer = null;
  var autoConnectTried = false;
  var wakeLock = null;
  var lastIndex = 0;           // previous channel, for the ↩ button
  var pendingTarget = 0;       // optimistically selected channel awaiting player state
  var previewOn = true;
  var channels = [];           // names from localStorage (same-origin store)
  var favorites = [];          // 0-based indexes
  var storeSig = '';

  function shortName(n) { return String(n || '').split(' (')[0]; }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function total() { return state.count || channels.length || 46; }

  /* keep the screen on while the remote is in use (Safari iOS 16.4+);
     prevents auto-lock from pausing the inline AirPlay stream */
  function keepAwake() {
    if (!navigator.wakeLock || document.hidden || wakeLock) return;
    try {
      navigator.wakeLock.request('screen').then(function (lock) {
        wakeLock = lock;
        if (lock.addEventListener) {
          lock.addEventListener('release', function () { wakeLock = null; });
        }
      }).catch(function () {});
    } catch (e) {}
  }
  document.addEventListener('click', keepAwake);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) keepAwake();
  });

  /* first remote-control tap asks the embedded player to open the AirPlay /
     Cast picker synchronously (same click stack = still a user gesture) */
  function connectDevice(silent) {
    if (!frame || !frame.contentWindow) return false;
    try {
      if (typeof frame.contentWindow.__gtvRemoteConnect === 'function') {
        frame.contentWindow.__gtvRemoteConnect();
        return true;
      } else if (!silent) {
        showHint(CONNECTING);
      }
    } catch (e) {}
    return false;
  }
  function maybeAutoConnect() {
    if (autoConnectTried || state.airplay) return;
    /* only consume the one-shot when the embedded player is actually ready */
    if (connectDevice(true)) autoConnectTried = true;
  }

  function send(cmd, extra) {
    if (!frame || !frame.contentWindow) return;
    var msg = { src: 'geotv-remote', cmd: cmd };
    if (extra) {
      for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) msg[k] = extra[k];
    }
    var targetOrigin = (location.origin && location.origin !== 'null') ? location.origin : '*';
    try { frame.contentWindow.postMessage(msg, targetOrigin); } catch (e) {}
  }
  function showHint(text, ms) {
    hintEl.textContent = text || '';
    hintEl.classList.toggle('show', !!text);
    if (hintTimer) clearTimeout(hintTimer);
    if (text) hintTimer = setTimeout(function () { hintEl.classList.remove('show'); }, ms || 2200);
  }

  /* ── favourites strip + channel sheet (read the shared localStorage store) ── */
  function paintFavs() {
    var nodes = favsEl.querySelectorAll('.fav');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].classList.toggle('on', +nodes[i].getAttribute('data-i') === state.current - 1);
    }
  }
  function paintSheet() {
    var rows = sheetList.querySelectorAll('.srow');
    for (var i = 0; i < rows.length; i++) {
      rows[i].classList.toggle('on', +rows[i].getAttribute('data-i') === state.current - 1);
    }
  }
  function renderFavs() {
    favsEl.innerHTML = '';
    for (var i = 0; i < favorites.length; i++) {
      var idx = favorites[i];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fav';
      b.setAttribute('data-i', idx);
      b.innerHTML = '<b>' + (idx + 1) + '</b> ' + escapeHtml(shortName(channels[idx] || String(idx + 1)));
      favsEl.appendChild(b);
    }
    paintFavs();
  }
  function filterSheet() {
    var q = sheetSearch.value.trim().toLowerCase();
    var rows = sheetList.querySelectorAll('.srow');
    for (var i = 0; i < rows.length; i++) {
      rows[i].style.display = (!q || rows[i].textContent.toLowerCase().indexOf(q) !== -1) ? '' : 'none';
    }
  }
  function renderSheet() {
    sheetList.innerHTML = '';
    var frag = document.createDocumentFragment();
    var n = channels.length || total();
    for (var i = 0; i < n; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'srow';
      b.setAttribute('data-i', i);
      var label = channels.length ? channels[i] : ('არხი ' + (i + 1));
      b.innerHTML = '<span>' + (i + 1) + '</span>' + escapeHtml(label);
      frag.appendChild(b);
    }
    sheetList.appendChild(frag);
    paintSheet();
    filterSheet();
  }
  function clearRemoteStore() {
    if (!channels.length && !favorites.length && !storeSig) return;
    channels = [];
    favorites = [];
    storeSig = '';
    renderFavs();
    if (sheetBg.classList.contains('open')) renderSheet();
  }
  function readStore() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) { clearRemoteStore(); return; }
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.channels)) { clearRemoteStore(); return; }
      var list = [];
      var idxMap = [];
      for (var i = 0; i < s.channels.length; i++) {
        if (s.channels[i] && s.channels[i].name) {
          idxMap[i] = list.length;
          list.push(String(s.channels[i].name));
        } else {
          idxMap[i] = -1;
        }
      }
      if (!list.length) { clearRemoteStore(); return; }
      var favs = [];
      if (Array.isArray(s.favorites)) {
        for (var j = 0; j < s.favorites.length; j++) {
          var f = s.favorites[j];
          if (typeof f === 'number' && Math.floor(f) === f && f >= 0 && f < idxMap.length &&
              idxMap[f] >= 0 && favs.indexOf(idxMap[f]) === -1) favs.push(idxMap[f]);
        }
      }
      favs = favs.slice(0, 8);
      var sig = list.join('\n') + '|' + favs.join(',');
      if (sig === storeSig) return;
      storeSig = sig;
      channels = list;
      favorites = favs;
      renderFavs();
      if (sheetBg.classList.contains('open')) renderSheet();
    } catch (e) { clearRemoteStore(); }
  }
  var sheetReturnFocus = null;
  function openSheet() {
    readStore();
    sheetReturnFocus = (document.activeElement && document.activeElement !== document.body &&
      typeof document.activeElement.focus === 'function') ? document.activeElement : sheetBtn;
    sheetSearch.value = '';
    renderSheet();
    sheetBg.classList.add('open');
    try { sheetSearch.focus(); } catch (e) {}
  }
  function closeSheet() {
    if (!sheetBg.classList.contains('open')) return;
    sheetBg.classList.remove('open');
    var back = sheetReturnFocus;
    sheetReturnFocus = null;
    if (back && document.contains(back) && typeof back.focus === 'function') {
      try { back.focus(); } catch (e) {}
    }
  }
  function trapSheetTab(e) {
    var items = Array.prototype.filter.call(
      sheetBg.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]'),
      function (el) { return el.getClientRects().length > 0; }
    );
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    var active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !sheetBg.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !sheetBg.contains(active)) { e.preventDefault(); first.focus(); }
  }

  /* ── rendering ── */
  function paint() {
    var shown = pendingTarget || state.current;
    numEl.textContent = buf ? (buf + '…') : (shown > 0 ? String(shown) : '—');
    nameEl.textContent = state.name || NO_CHANNEL;
    statusEl.textContent = state.status === 'on' ? '● LIVE' :
      state.status === 'off' ? '● OFFLINE' :
      state.status === 'connecting' ? '● ' + CONNECTING : '';
    statusEl.className = 'r-status' + (state.status ? ' ' + state.status : '');
    if (pNumEl) pNumEl.textContent = buf ? (buf + '…') : (shown > 0 ? String(shown) : '—');
    if (pNameEl) pNameEl.textContent = shortName(state.name || NO_CHANNEL);
    muteBtn.textContent = state.muted ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    okBtn.classList.toggle('ready', !!buf);
    document.body.classList.toggle('airplay', !!state.airplay);
    devBtn.classList.toggle('on', !!state.airplay);
    paintFavs();
    paintSheet();
  }
  function syncPreview() {
    wrap.classList.toggle('noprev', !previewOn);
    var label = previewOn ? HIDE_PREVIEW : SHOW_PREVIEW;
    previewToggle.textContent = previewOn ? '▾' : '👁';
    previewToggle.setAttribute('aria-label', label);
    previewToggle.title = label;
  }

  /* ── channel entry ── */
  function clearBuf() {
    buf = '';
    if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
    paint();
  }
  function optimistic(n) {
    numEl.textContent = String(n);
    nameEl.textContent = CONNECTING;
    if (pNumEl) pNumEl.textContent = String(n);
    if (pNameEl) pNameEl.textContent = CONNECTING;
  }
  function selectChannel(n) {
    if (!GeoTvRemote.validChannel(n, total())) {
      showHint('არხი ' + n + ' არ არსებობს');
      return false;
    }
    lastIndex = pendingTarget || state.current;
    pendingTarget = n;
    buf = '';
    if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
    okBtn.classList.remove('ready');
    send('play', { n: n });
    optimistic(n);
    return true;
  }
  function commit() {
    if (!buf) return;
    var n = parseInt(buf, 10);
    buf = '';
    if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
    if (!selectChannel(n)) paint();
  }
  function pressDigit(d) {
    var step = GeoTvRemote.digitStep(buf, d, total());
    buf = step.buf;
    if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
    if (step.commit) { commit(); return; }
    paint();
    digitTimer = setTimeout(commit, 700);
  }
  function nav(delta) {
    var base = pendingTarget || state.current;
    if (base < 1) return;
    var t = total();
    var n = ((base - 1 + delta + t) % t) + 1;
    selectChannel(n);
  }
  function jumpLast() {
    var cur = pendingTarget || state.current;
    if (!lastIndex || lastIndex === cur) return;
    var to = lastIndex;
    if (!GeoTvRemote.validChannel(to, total())) return;
    lastIndex = cur;
    pendingTarget = to;
    buf = '';
    if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
    okBtn.classList.remove('ready');
    send('play', { n: to });
    optimistic(to);
  }

  function onState(s) {
    if (!s) return;
    if (s.current && state.current && s.current !== state.current) lastIndex = state.current;
    state.current = s.current || 0;
    if (pendingTarget && state.current === pendingTarget) pendingTarget = 0;
    state.name = s.name || '';
    state.count = s.count || state.count;
    state.muted = !!s.muted;
    state.status = s.status || '';
    state.airplay = !!s.airplay;
    paint();
    readStore();
  }
  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow) return;
    if (location.origin !== 'null' && e.origin !== location.origin) return;
    var d = e.data;
    if (!d || d.src !== 'geotv-remote') return;
    if (d.evt === 'state') onState(d.state);
    else if (d.evt === 'osd' && d.text) showHint(d.text, d.ms);
  });
  if (frame) {
    frame.addEventListener('load', function () {
      setTimeout(function () { send('getState'); }, 150);
      setTimeout(function () { send('getState'); }, 600);
    });
  }
  pad.addEventListener('click', function (e) {
    var t = e.target;
    var d = t.closest ? t.closest('[data-d]') : null;
    if (d) { maybeAutoConnect(); pressDigit(d.getAttribute('data-d')); return; }
    if (t.closest && t.closest('#rBack')) { clearBuf(); return; }
    if (t.closest && t.closest('#rOk')) { maybeAutoConnect(); commit(); }
  });
  prevBtn.addEventListener('click', function () { maybeAutoConnect(); clearBuf(); nav(-1); });
  nextBtn.addEventListener('click', function () { maybeAutoConnect(); clearBuf(); nav(1); });
  lastBtn.addEventListener('click', function () { maybeAutoConnect(); jumpLast(); });
  muteBtn.addEventListener('click', function () { send('toggleMute'); });
  devBtn.addEventListener('click', function () { autoConnectTried = true; connectDevice(false); });
  previewToggle.addEventListener('click', function () { previewOn = !previewOn; syncPreview(); });
  favsEl.addEventListener('click', function (e) {
    var fav = e.target.closest ? e.target.closest('.fav') : null;
    if (!fav) return;
    maybeAutoConnect();
    selectChannel(+fav.getAttribute('data-i') + 1);
  });
  sheetBtn.addEventListener('click', openSheet);
  sheetClose.addEventListener('click', closeSheet);
  sheetBg.addEventListener('click', function (e) { if (e.target === sheetBg) closeSheet(); });
  sheetSearch.addEventListener('input', filterSheet);
  sheetReload.addEventListener('click', function () {
    closeSheet();
    send('reload');
    showHint(RECONNECT);
  });
  sheetList.addEventListener('click', function (e) {
    var row = e.target.closest ? e.target.closest('.srow') : null;
    if (!row) return;
    maybeAutoConnect();
    selectChannel(+row.getAttribute('data-i') + 1);
    closeSheet();
  });
  document.addEventListener('keydown', function (e) {
    var sheetOpen = sheetBg.classList.contains('open');
    if (e.key === 'Tab' && sheetOpen) { trapSheetTab(e); return; }
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
      if (e.key === 'Escape') closeSheet();
      return;
    }
    var k = e.key;
    if (sheetOpen) {
      if (k === 'Escape') { e.preventDefault(); closeSheet(); }
      return;
    }
    if (k >= '0' && k <= '9') { e.preventDefault(); pressDigit(k); return; }
    if (k === 'Backspace') { e.preventDefault(); clearBuf(); return; }
    if (k === 'Enter') { e.preventDefault(); commit(); return; }
    if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); clearBuf(); nav(-1); return; }
    if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); clearBuf(); nav(1); return; }
    if (k === 'm' || k === 'M') { e.preventDefault(); send('toggleMute'); return; }
  });
  /* iOS Safari ignores user-scalable=no — kill pinch zoom like the player page does */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  syncPreview();
  paint();
  readStore();
})();
