/* GeoTV Hub remote — separate page; controls the embedded player iframe */
(function () {
  'use strict';
  var frame = document.getElementById('playerFrame');
  var numEl = document.getElementById('rNum');
  var nameEl = document.getElementById('rName');
  var statusEl = document.getElementById('rStatus');
  var hintEl = document.getElementById('rHint');
  var muteBtn = document.getElementById('rMute');
  var pad = document.getElementById('rPad');

  var state = { current: 0, name: '', count: 0, muted: false, status: '', airplay: false };
  var buf = '';
  var digitTimer = null;
  var hintTimer = null;
  var autoConnectTried = false;
  var wakeLock = null;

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

  /* first remote-control tap asks the embedded player to open the AirPlay
     picker synchronously (same click stack = still a user gesture in WebKit) */
  function maybeAutoConnect() {
    if (autoConnectTried || state.airplay) return;
    autoConnectTried = true;
    if (!frame || !frame.contentWindow) return;
    try {
      if (typeof frame.contentWindow.__gtvRemoteConnect === 'function') {
        frame.contentWindow.__gtvRemoteConnect();
      }
    } catch (e) {}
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
  function paint() {
    numEl.textContent = buf ? (buf + '…') : (state.current > 0 ? String(state.current) : '—');
    nameEl.textContent = state.name || 'არხი არ არის არჩეული';
    statusEl.textContent = state.status === 'on' ? '● LIVE' :
      state.status === 'off' ? '● OFFLINE' :
      state.status === 'connecting' ? '● დაკავშირება…' : '';
    statusEl.className = 'r-status' + (state.status ? ' ' + state.status : '');
    muteBtn.textContent = state.muted ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    document.body.classList.toggle('airplay', !!state.airplay);
  }
  function clearBuf() {
    buf = '';
    if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
    paint();
  }
  function commit() {
    if (!buf) return;
    var n = parseInt(buf, 10);
    buf = '';
    if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
    if (!GeoTvRemote.validChannel(n, state.count || 46)) {
      showHint('არხი ' + n + ' არ არსებობს');
      paint();
      return;
    }
    send('play', { n: n });
    numEl.textContent = String(n);
    nameEl.textContent = 'დაკავშირება…';
  }
  function pressDigit(d) {
    var total = state.count || 46;
    var step = GeoTvRemote.digitStep(buf, d, total);
    buf = step.buf;
    if (digitTimer) clearTimeout(digitTimer);
    numEl.textContent = buf + (step.wait ? '…' : '');
    if (step.commit) commit();
    else digitTimer = setTimeout(commit, 700);
  }
  function onState(s) {
    if (!s) return;
    state.current = s.current || 0;
    state.name = s.name || '';
    state.count = s.count || state.count;
    state.muted = !!s.muted;
    state.status = s.status || '';
    state.airplay = !!s.airplay;
    paint();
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
  document.getElementById('rPrev').addEventListener('click', function () { maybeAutoConnect(); clearBuf(); send('prev'); });
  document.getElementById('rNext').addEventListener('click', function () { maybeAutoConnect(); clearBuf(); send('next'); });
  muteBtn.addEventListener('click', function () { send('toggleMute'); });
  document.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var k = e.key;
    if (k >= '0' && k <= '9') { e.preventDefault(); pressDigit(k); return; }
    if (k === 'Backspace') { e.preventDefault(); clearBuf(); return; }
    if (k === 'Enter') { e.preventDefault(); commit(); return; }
    if (k === 'ArrowUp') { e.preventDefault(); clearBuf(); send('prev'); return; }
    if (k === 'ArrowDown') { e.preventDefault(); clearBuf(); send('next'); return; }
    if (k === 'm' || k === 'M') { e.preventDefault(); send('toggleMute'); return; }
  });
  /* iOS Safari ignores user-scalable=no — kill pinch zoom like the player page does */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  paint();
})();
