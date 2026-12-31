/* GeoTV Hub — vanilla JS, file://-compatible (no modules, no fetch of local files) */
'use strict';

/* ── default channels ─────────────────────────────────────────────────── */
/* silk: slug on api-new.silkgo.ge (guest token → HLS with CORS, works on file:// and https) */
var DEFAULT_CHANNELS = [
  { name: 'პირველი არხი (1TV)', urls: ['https://tv.cdn.xsg.ge/gpb-1tv/index.m3u8', 'silk:gpb'] },
  { name: 'იმედი (Imedi TV)',   urls: ['https://tv.cdn.xsg.ge/imedihd/index.m3u8', 'silk:imedihd'] },
  { name: 'რუსთავი 2 (Rustavi 2)', urls: ['silk:rustavi2hqnew'],
     vlcUrl: 'http://nue01-edge01.itdc.ge/rustavi2hqnew/mpegts',
     note: 'Silk-ის ღია სტრიმი; თუ არ გაიხსნა — VLC-ში მუშაობს' },
  { name: 'ფორმულა (Formula)', urls: [
      'https://c4635.cdn.xsg.ge/c4635/TVFormula/index.m3u8',
      'https://tv.cdn.xsg.ge/c4635/TVFormula/playlist.m3u8',
      'silk:formula'
  ] },
  { name: 'მეორე არხი (2TV)', urls: ['https://tv.cdn.xsg.ge/gpb-2tv/index.m3u8'] },
  { name: 'Palitra News', urls: [
      'https://live.palitranews.ge/hls/palitratv/index.m3u8',
      'https://livestream.palitra.ge/hls/palitratv/index.m3u8',
      'silk:palitra'
  ] },
  { name: 'GDS TV', urls: ['silk:gdstv', 'http://85.117.61.84/gds/index.m3u8'] },
  /* v5 removed (verified dead 2026-12): მთავარი არხი (bozztv 404), Setanta Sports+/3
     (http-only → mixed-content on https), Apsua TV (no CORS — unplayable in browser) */
  { name: 'Ertsoni (Ertsulovneba)', urls: ['https://stream.sstv.ge/live/sstv/playlist.m3u8', 'silk:ertsulovneba'] },
  { name: 'BMG TV', urls: [
      'https://tv.nucast.tv/lb/ge/bmg/index.m3u8',
      'https://edge02.tbs.nucast.tv/ge/bmg/index.m3u8',
      'silk:bmg'
  ] },
  { name: 'TV პირველი (TV Pirveli)', urls: ['silk:pirvelitv'],
     vlcUrl: 'http://nue01-edge01.itdc.ge/pirvelitv/mpegts' },
  { name: 'Euronews Georgia', urls: ['silk:euronewsgeorgia'],
     vlcUrl: 'http://nue01-edge01.itdc.ge/euronewsgeorgia/mpegts' },
  /* ── Silk-ის ღია არხები ── */
  /* 2026-12: Silk-ის ხელმოწერილი ნაკადები ამ არხებზე 404/ტაიმაუთს იძლევა (API მუშაობს,
     CDN არა). MarTV-ის სარკე (tv.mar.tv, https + CORS, კადრებით გადამოწმებული) ჩასმულია
     პირველ ადგილას; silk: slug რჩება fallback-ად. TV 25-ს MarTV-ზე სატესტო ბარათი აქვს. */
  { name: 'აჭარის ტელევიზია', urls: ['https://live2.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/19rd/index.m3u8', 'silk:adjara'] },
  { name: 'კავკასია (Kavkasia)', urls: ['https://live2.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/6e/index.m3u8', 'silk:caucasia'] },
  { name: 'POSTV', urls: ['https://live6.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/postvw/index.m3u8', 'silk:postv'] },
  { name: 'TV 25', urls: ['https://live6.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/23tv25/index.m3u8', 'silk:tv25'] },
  { name: 'O2 TV', urls: ['silk:o2'] },
  { name: 'გირჩი TV', urls: ['silk:girchitv'] },
  { name: 'კომედი არხი', urls: ['silk:comedy'] },
  { name: 'მარაო', urls: ['https://live2.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/12sd/index.m3u8', 'silk:marao'] },
  { name: 'TV 24', urls: ['silk:tv24'] },
  { name: 'ილონი TV', urls: ['silk:ilontv'] },
  { name: 'TV5 (მეხუთე არხი)', urls: ['https://live6.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/50/index.m3u8', 'silk:tv5geo'] },
  { name: 'სილქ უნივერსალი', urls: ['silk:silk_sport4'] },
  { name: 'ჯორჯიან თაიმსი', urls: ['https://live5.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/57/index.m3u8', 'silk:gttv'] },
  { name: 'ობიექტივი', urls: ['silk:obiektivi'] },
  { name: 'სტერეო +', urls: ['https://live6.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/35m/index.m3u8', 'silk:stereoplus'] },
  { name: 'სტარვიზია', urls: ['https://live5.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/22/index.m3u8', 'silk:starvision'] },
  { name: 'ქართული TV', urls: ['silk:qartuli'] },
  { name: 'ქართული არხი', urls: ['silk:kartuliarkhi'] },
  { name: 'ჩვენი არხი', urls: ['silk:chveniarkhi'] },
  { name: 'სამეფო არხი', urls: ['https://live5.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/29/index.m3u8', 'silk:drotv'] },
  { name: 'TV მონიტორინგი', urls: ['silk:tvmonitoring'] },
  { name: 'არტარეა', urls: ['silk:artarea'] },
  { name: 'Music Box', urls: ['silk:musicbox'] },
  { name: 'აფხაზეთის ხმა', urls: ['silk:abkhaz'] },
  { name: 'ბასტი ბუბუ', urls: ['https://live2.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/16sd/index.m3u8', 'silk:bbb'] },
  { name: 'ენკიბენკი', urls: ['https://live2.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/17e/index.m3u8', 'silk:enkibenki'] },
  { name: 'პულსი TV', urls: ['silk:puls'] },
  { name: 'ჭადრაკი TV', urls: ['silk:chadrakitv'] },
  { name: 'აგრო TV', urls: ['https://live5.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/28/index.m3u8', 'silk:agrotv'] },
  { name: 'ბათუმი TV', urls: ['https://live5.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/46/index.m3u8', 'silk:batumitv'] },
  { name: 'რიონი', urls: ['https://live6.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/20rionn/index.m3u8', 'https://video.rionitv.com/hls/live/rioni.m3u8', 'silk:rioni'] },
  { name: 'თრიალეთი', urls: ['silk:trialeti'] },
  { name: 'TV 4', urls: ['https://live6.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/24tw4/index.m3u8', 'silk:qvemoqartli'] },
  { name: 'Mega TV', urls: ['https://live4.mar.tv/8e2fea88074c3e04cdb944ffaa4207a8d6d93e095736d0cd9501e967b28ffd36/32st/index.m3u8', 'silk:megatv'] },
  { name: 'ოდიში TV', urls: ['silk:odishi'] }
];

/* v6 rubric: category tabs (kept as a map so DEFAULT_CHANNELS stays readable;
   user-added channels without a cat show only under ყველა/რჩეული) */
var CATS = ['მთავარი', 'ახალი ამბები', 'სპორტი', 'მუსიკა', 'ბავშვები', 'გასართობი', 'თემატური'];
var CAT_MAP = {
  'პირველი არხი (1TV)': 'მთავარი', 'იმედი (Imedi TV)': 'მთავარი', 'რუსთავი 2 (Rustavi 2)': 'მთავარი',
  'მეორე არხი (2TV)': 'მთავარი', 'TV პირველი (TV Pirveli)': 'მთავარი', 'აჭარის ტელევიზია': 'მთავარი',
  'რიონი': 'მთავარი', 'თრიალეთი': 'მთავარი', 'TV 4': 'მთავარი', 'ოდიში TV': 'მთავარი',
  'ბათუმი TV': 'მთავარი', 'Mega TV': 'მთავარი', 'ჩვენი არხი': 'მთავარი', 'სამეფო არხი': 'მთავარი',
  'ქართული TV': 'მთავარი', 'ქართული არხი': 'მთავარი', 'აფხაზეთის ხმა': 'მთავარი', 'TV5 (მეხუთე არხი)': 'მთავარი',
  'ფორმულა (Formula)': 'ახალი ამბები', 'Palitra News': 'ახალი ამბები', 'Euronews Georgia': 'ახალი ამბები',
  'TV 24': 'ახალი ამბები', 'ობიექტივი': 'ახალი ამბები', 'TV მონიტორინგი': 'ახალი ამბები',
  'არტარეა': 'ახალი ამბები', 'კავკასია (Kavkasia)': 'ახალი ამბები', 'ჯორჯიან თაიმსი': 'ახალი ამბები',
  'სილქ უნივერსალი': 'სპორტი', 'TV 25': 'სპორტი', 'O2 TV': 'სპორტი', 'ჭადრაკი TV': 'სპორტი',
  'Ertsoni (Ertsulovneba)': 'თემატური', 'BMG TV': 'ახალი ამბები', 'Music Box': 'მუსიკა', 'სტერეო +': 'მუსიკა',
  'ბასტი ბუბუ': 'ბავშვები', 'ენკიბენკი': 'ბავშვები',
  'GDS TV': 'გასართობი', 'POSTV': 'გასართობი', 'გირჩი TV': 'ახალი ამბები', 'კომედი არხი': 'გასართობი',
  'მარაო': 'გასართობი', 'ილონი TV': 'გასართობი', 'სტარვიზია': 'გასართობი', 'პულსი TV': 'თემატური', 'აგრო TV': 'თემატური'
};
var CAT_LABELS = {
  'მთავარი': '🏠 მთავარი', 'ახალი ამბები': '📰 ახალი ამბები', 'სპორტი': '⚽ სპორტი',
  'მუსიკა': '🎵 მუსიკა', 'ბავშვები': '🧸 ბავშვები', 'გასართობი': '🎬 გასართობი', 'თემატური': '🧩 თემატური'
};
DEFAULT_CHANNELS.forEach(function (c) { c.cat = CAT_MAP[c.name] || 'გასართობი'; });
(function buildCatButtons() {
  var bar = document.querySelector('.filterbar');
  if (!bar) return;
  CATS.forEach(function (cat) {
    var b = document.createElement('button');
    b.className = 'fbtn cat';
    b.dataset.f = cat;
    b.textContent = CAT_LABELS[cat] || cat;
    b.setAttribute('aria-label', 'არხები: ' + cat);
    bar.appendChild(b);
  });
})();

var LS_KEY = 'geotv_hub_v1';
var STORE_VERSION = 10;
var store = loadState();

function loadState() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) {
      var s = JSON.parse(raw);
      var clean = (typeof GeoTvStore !== 'undefined' && GeoTvStore.sanitizeStored)
        ? GeoTvStore.sanitizeStored(s) : null;
      if (clean) {
        var migrated = migrate(clean);
        /* invariants must hold even when migrate() early-returns on a current version */
        migrated.channels.forEach(function (c) { if (!c.cat && CAT_MAP[c.name]) c.cat = CAT_MAP[c.name]; });
        if (migrated.filter !== 'all' && migrated.filter !== 'fav' && CATS.indexOf(migrated.filter) === -1) migrated.filter = 'all';
        migrated.volume = (typeof migrated.volume === 'number' && isFinite(migrated.volume))
          ? Math.min(1, Math.max(0, migrated.volume)) : 1;
        migrated.muted = !!migrated.muted;
        migrated.collapsed = !!migrated.collapsed;
        if (!Array.isArray(migrated.favorites)) migrated.favorites = [];
        migrated.favorites = migrated.favorites.filter(function (f, i, a) {
          return typeof f === 'number' && Math.floor(f) === f && f >= 0 && f < migrated.channels.length && a.indexOf(f) === i;
        });
        migrated.lastChannel = (typeof migrated.lastChannel === 'number' && Math.floor(migrated.lastChannel) === migrated.lastChannel)
          ? Math.min(Math.max(migrated.lastChannel, 0), migrated.channels.length - 1) : 0;
        migrated.version = STORE_VERSION;
        return migrated;
      }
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
    version: STORE_VERSION
  };
  return fresh;
}
/* drop default channels by name and remap favorites/lastChannel by name (never index) */
function dropChannels(s, dead) {
  var lastIdx = Math.min(Math.max(s.lastChannel || 0, 0), s.channels.length - 1);
  var lastName = s.channels[lastIdx] ? s.channels[lastIdx].name : '';
  if (!Array.isArray(s.favorites)) s.favorites = [];
  var favNames = s.favorites.map(function (f) { return s.channels[f] && s.channels[f].name; });
  s.channels = s.channels.filter(function (c) { return dead.indexOf(c.name) === -1; });
  s.favorites = [];
  s.channels.forEach(function (c, i) { if (favNames.indexOf(c.name) !== -1) s.favorites.push(i); });
  var ni = s.channels.findIndex(function (c) { return c.name === lastName; });
  s.lastChannel = ni === -1 ? 0 : ni;
}
/* keep user's channels/edits, inject silk sources + new default channels, prune dead defaults */
function migrate(s) {
  if (s.version >= STORE_VERSION) return s;
  var prevVer = s.version || 0;
  var have = {};
  s.channels.forEach(function (c) { have[c.name] = true; });
  // attach missing silk sources to matching default channels
  DEFAULT_CHANNELS.forEach(function (d) {
    var silk = d.urls.filter(isSilk);
    if (!silk.length) return;
    var silkFirst = isSilk(d.urls[0]);
    s.channels.forEach(function (c) {
      if (c.name !== d.name) return;
      var missing = silk.filter(function (u) { return (c.urls || []).indexOf(u) === -1; });
      if (!missing.length) return;
      if (prevVer < 3 && silkFirst) c.urls = missing.concat(c.urls || []);
      else c.urls = (c.urls || []).concat(missing);
    });
  });
  // append genuinely new default channels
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
  if (prevVer < 5) {
    /* v5: drop permanently dead / browser-unplayable defaults (Mtavari 404, Setanta+/3
       http-only → mixed-content, Apsua no-CORS) */
    dropChannels(s, ['მთავარი არხი (Mtavari)', 'Setanta Sports+ Georgia', 'Setanta Sports 3', 'Apsua TV']);
  }
  if (prevVer < 8) {
    /* v8: დარდიმანდი (silk:musictv) has answered 404 since 2026-12 — prune the dead default */
    dropChannels(s, ['დარდიმანდი']);
  }
  if (prevVer < 9) {
    /* v9: Silk-ის ხელმოწერილი ნაკადები ამ არხებზე 404/ტაიმაუთს იძლევა (2026-12-23) — უკვე
       შენახულ სიაში MarTV-ის სარკე წინ უნდა ჩაემატოს (მხოლოდ გამოტოვებული არა-silk URL-ები;
       მომხმარებლის რედაქტირება არ იშლება). */
    var v9Mar = ['აჭარის ტელევიზია', 'კავკასია (Kavkasia)', 'POSTV', 'TV 25', 'მარაო',
      'TV5 (მეხუთე არხი)', 'ჯორჯიან თაიმსი', 'სტერეო +', 'სტარვიზია', 'სამეფო არხი',
      'ბასტი ბუბუ', 'ენკიბენკი', 'აგრო TV', 'ბათუმი TV', 'რიონი', 'TV 4', 'Mega TV'];
    DEFAULT_CHANNELS.forEach(function (d) {
      if (v9Mar.indexOf(d.name) === -1) return;
      var extra = d.urls.filter(function (u) { return !isSilk(u); });
      s.channels.forEach(function (c) {
        if (c.name !== d.name) return;
        var missing = extra.filter(function (u) { return (c.urls || []).indexOf(u) === -1; });
        if (!missing.length) return;
        c.urls = missing.concat(c.urls || []);
      });
    });
  }
  if (prevVer < 10) {
    /* v10: რიონი — video.rionitv.com-ის ნაკადი native HLS-ში (Safari/iOS, Chrome) დეკოდების
       შეცდომით იჭედება, MarTV-ის სარკე კი მუშაობს; ამიტომ ის სიის სათავეში გადადის */
    s.channels.forEach(function (c) {
      if (c.name !== 'რიონი' || !Array.isArray(c.urls)) return;
      var mar = c.urls.filter(function (u) { return u.indexOf('mar.tv/') !== -1; });
      if (!mar.length || c.urls[0].indexOf('mar.tv/') !== -1) return;
      c.urls = mar.concat(c.urls.filter(function (u) { return u.indexOf('mar.tv/') === -1; }));
    });
  }
  /* rubric cats are re-derived from CAT_MAP every migration (categories are
     app-owned, user edits don't touch them) */
  s.channels.forEach(function (c) { if (CAT_MAP[c.name]) c.cat = CAT_MAP[c.name]; });
  if (s.filter !== 'all' && s.filter !== 'fav' && CATS.indexOf(s.filter) === -1) s.filter = 'all';
  s.version = STORE_VERSION;
  return s;
}
function deepCopy(a) { return JSON.parse(JSON.stringify(a)); }
var saveWarnAt = 0;
function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(plainStore())); return true; }
  catch (e) {
    var now = Date.now();
    if (now - saveWarnAt > 5000) {
      saveWarnAt = now;
      try { showOsd('⚠ ცვლილებები ვერ შეინახა — საცავი მიუწვდომელია ან სავსეა', 4000); } catch (e2) {}
    }
    return false;
  }
}
/* strip runtime-only fields (_status, _probedAt) before persisting; note stays */
function plainStore() {
  return {
    channels: store.channels.map(function (c) {
      var o = { name: c.name, urls: c.urls };
      if (c.cat) o.cat = c.cat;
      if (c.note) o.note = c.note;
      if (c.vlcUrl) o.vlcUrl = c.vlcUrl;
      return o;
    }),
    lastChannel: store.lastChannel,
    volume: store.volume,
    muted: store.muted,
    favorites: store.favorites,
    collapsed: store.collapsed,
    filter: store.filter,
    version: STORE_VERSION
  };
}

/* ── DOM ─────────────────────────────────────────────────────────────── */
var $ = function (sel) { return document.querySelector(sel); };
var video = $('#video');
var screenBox = $('#screen');
var chlist = $('#chlist');
var osd = $('#osd');
var centerMsg = $('#centerMsg');
var badgeDead = $('#badgeDead');
var chSearch = $('#chSearch');
var searchQuery = '';
var searchProbeTimer = null;

var AP_LOG_KEY = 'geotv_ap_log_v1';
var apLogBuf = [];
try {
  var savedLog = JSON.parse(localStorage.getItem(AP_LOG_KEY) || '[]');
  apLogBuf = Array.isArray(savedLog) ? savedLog.filter(function (r) { return r && typeof r === 'object'; }) : [];
} catch (e) { apLogBuf = []; }
var apLogDirty = false;
var apLogFlushTimer = null;
function flushApLog() {
  if (apLogFlushTimer) { clearTimeout(apLogFlushTimer); apLogFlushTimer = null; }
  if (!apLogDirty) return;
  apLogDirty = false;
  try { localStorage.setItem(AP_LOG_KEY, JSON.stringify(apLogBuf)); } catch (e) {}
}
var diagEl = $('#apDiag');
var diagLogEl = $('#apDiagLog');
var bootAt = Date.now();
function apLog(kind, extra) {
  var rec = { t: Math.round((Date.now() - bootAt) / 100) / 10, k: kind };
  if (video) {
    rec.w = video.webkitCurrentPlaybackTargetIsWireless ? 1 : 0;
    rec.fs = video.webkitDisplayingFullscreen ? 1 : 0;
    rec.p = video.paused ? 1 : 0;
    rec.rs = video.readyState;
    rec.ct = Math.round(video.currentTime * 10) / 10;
    rec.err = video.error ? (video.error.code || -1) : 0;
    rec.r = nativeRetry;
  }
  rec.v = document.hidden ? 'h' : 'v';
  rec.net = navigator.onLine ? 'on' : 'off';
  if (extra) {
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) rec[k] = extra[k];
  }
  apLogBuf.push(rec);
  if (apLogBuf.length > 150) apLogBuf.shift();
  /* defer the synchronous localStorage rewrite: heartbeat + video events used
     to rewrite the whole buffer every few seconds (battery drain on iPad) */
  apLogDirty = true;
  if (!apLogFlushTimer) apLogFlushTimer = setTimeout(flushApLog, 15000);
  if (diagEl && diagEl.classList.contains('open')) renderDiag();
}
function renderDiag() {
  if (!diagLogEl) return;
  diagLogEl.textContent = apLogBuf.map(function (r) {
    return r.t + 's ' + r.k + ' w' + r.w + ' fs' + r.fs + ' p' + r.p + ' rs' + r.rs +
      ' ct' + r.ct + ' e' + r.err + ' ' + r.v + ' ' + r.net + ' r' + r.r +
      (r.m ? ' ' + r.m : '');
  }).join('\n');
}

var hls = null;            // current hls.js instance
var onLoadedData = null;   // native HLS loadeddata listener (cleaned on switch)
var current = -1;          // index into store.channels
var urlIndex = 0;          // which fallback candidate is in use
var probeTimers = {};
var digitBuf = '';
var digitTimer = null;
var statusState = '';      // 'on' | 'off' | 'connecting' | '' — mirrored to remote.html
var switchToken = 0;       // guards async loads against rapid switching
var autoMuted = false;     // muted by the autoplay fallback, not by the user
var loadRun = 0;           // guards the url-preflight chain against stale callbacks
var loadAbort = null;      // aborts the in-flight preflight fetches on switch
var nativeRetry = 0;       // consecutive in-place native reload attempts
var nativeRetryTimer = null;
var nativeLastTime = 0;    // watchdog previous currentTime
var nativeStuckSec = 0;    // watchdog accumulated stall seconds
var nativeStableTicks = 0; // consecutive 4s ticks with advancing playback

/* ── capabilities ────────────────────────────────────────────────────── */
function nativeHLS() {
  var v = document.createElement('video');
  return !!(v.canPlayType('application/vnd.apple.mpegurl') ||
            v.canPlayType('application/x-mpegURL'));
}
var IS_NATIVE = nativeHLS();
var IS_WEBKIT = !!(window.WebKitPlaybackTargetAvailabilityEvent ||
                    (video && video.webkitShowPlaybackTargetPicker));

/* ── remote.html embed bridge ────────────────────────────────────────── */
/* index.html?embed=1 inside remote.html's iframe: hide chrome, post state
   to the parent page, accept channel commands from it. */
var EMBEDDED = window.parent !== window && location.search.indexOf('embed=1') !== -1;
if (EMBEDDED && document.body) document.body.classList.add('embed');
function postParent(msg) {
  if (!EMBEDDED || !window.parent) return;
  var orig = (location.origin && location.origin !== 'null') ? location.origin : '*';
  try { window.parent.postMessage(msg, orig); } catch (e) {}
}
function postState() {
  if (!EMBEDDED) return;
  var ch = current >= 0 ? store.channels[current] : null;
  postParent({
    src: 'geotv-remote', evt: 'state',
    state: {
      current: current >= 0 ? current + 1 : 0,
      name: ch ? ch.name : '',
      count: store.channels.length,
      muted: !!(video && (video.muted || video.volume === 0)),
      status: statusState,
      airplay: !!(video && video.webkitCurrentPlaybackTargetIsWireless)
    }
  });
}
window.addEventListener('message', function (e) {
  if (!EMBEDDED) return;
  if (location.origin !== 'null' && e.origin !== location.origin) return;
  if (e.source !== window.parent) return;
  var d = e.data;
  if (!d || d.src !== 'geotv-remote' || typeof d.cmd !== 'string') return;
  if (d.cmd === 'play') {
    var n = parseInt(d.n, 10);
    if (GeoTvRemote.validChannel(n, store.channels.length)) play(n - 1, 'remote');
    else showOsd('არხი ' + d.n + ' არ არსებობს');
  } else if (d.cmd === 'next') {
    nextChannel(1);
  } else if (d.cmd === 'prev') {
    nextChannel(-1);
  } else if (d.cmd === 'toggleMute') {
    toggleMute();
  } else if (d.cmd === 'reload') {
    if (current >= 0) play(current, 'remote-reload');
  } else if (d.cmd === 'getState') {
    postState();
  }
});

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
      if (i >= HLS_CDNS.length) { hlsReady = null; resolve(false); return; } // allow retry on next switch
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
function clearNativeRetry() {
  if (nativeRetryTimer) { clearTimeout(nativeRetryTimer); nativeRetryTimer = null; }
  nativeRetry = 0;
}
function resetNativeState() {
  clearNativeRetry();
  nativeLastTime = 0;
  nativeStuckSec = 0;
  nativeStableTicks = 0;
}
function resolveSilkTimed(slug, ms) {
  return new Promise(function (resolve, reject) {
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      reject(new Error('silk timeout'));
    }, ms || 8000);
    resolveSilk(slug).then(function (u) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(u);
    }, function (err) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(err);
    });
  });
}
function destroyHls() {
  clearNativeRetry();
  if (hls) {
    try { hls.destroy(); } catch (e) {}
    hls = null;
  }
  if (onLoadedData) {
    video.removeEventListener('loadeddata', onLoadedData);
    onLoadedData = null;
  }
  video.onerror = null;
  video.removeAttribute('src');
  try { video.load(); } catch (e) {}
}

function play(idx, why) {
  if (idx < 0 || idx >= store.channels.length) return;
  if (bgAudioOn) {
    /* switching channel while audio-only: stay audio-only when hidden,
       otherwise drop the <audio> and go back to the normal video player */
    bgAudioFollow = document.hidden;
    stopBgAudio();
    centerMsg.style.display = 'none';
    centerMsg.innerHTML = '';
  } else {
    bgAudioFollow = false;
  }
  if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
  wasPlayingWhenHidden = false;
  stalling = false;
  if (stallTimer) { clearTimeout(stallTimer); stallTimer = null; }
  var token = ++switchToken;
  current = idx;
  urlIndex = 0;
  updateMediaSession(idx);
  /* an autoplay-mute fallback from the previous channel must not leak into the
     next one as permanent silence (the user's own mute preference is store.muted) */
  if (autoMuted) {
    autoMuted = false;
    if (!store.muted && video.muted) { video.muted = false; syncMuteBtn(); }
  }
  resetNativeState();
  store.lastChannel = idx;
  apLog('play', { m: store.channels[idx].name });
  saveState();
  if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; digitBuf = ''; }
  updateActive();
  updateStatusUI('connecting');
  badgeDead.style.display = 'none';
  centerMsg.style.display = 'flex';
  centerMsg.innerHTML = '<div class="spin"></div><div>დაკავშირება… ' +
    escapeHtml(store.channels[idx].name) + '</div>';
  showOsd((idx + 1) + ' · ' + store.channels[idx].name);
  if (IS_NATIVE && isAirplaying()) {
    /* keep the AVPlayer item + AirPlay route alive: assign a new src in place */
    stopLoad();
    softReloadNative(idx, token, why || 'select');
    return;
  }
  loadUrl(idx, token, why || 'select');
}

function tryPlay() {
  var tok = switchToken;
  var p = video.play();
  if (p && p.catch) {
    p.catch(function (err) {
      if (tok !== switchToken) return;              // stale play from a previous channel/load
      if (err && err.name === 'AbortError') return; // interrupted by pause/new src — not an autoplay block
      if (!GeoTVAirplay.mutedFallbackAllowed(isAirplaying())) {
        apLog('muted_fallback_blocked');
        return;
      }
      // autoplay blocked → retry muted (browsers allow muted autoplay).
      // Remember it was OUR decision: muted playback breaks AirPlay (no audio
      // reaches the Apple TV), so we undo it as soon as audio is allowed again.
      autoMuted = true;
      video.muted = true;
      var p2 = video.play();
      if (p2 && p2.catch) p2.catch(function (e2) {
        if (e2 && e2.name === 'AbortError') return;
      });
      showOsd('🔇 ავტოპლეი უხმოდ — დააჭირეთ 🔊 ხმის ჩასართავად');
    });
  }
}

/* preflight: is this host reachable at all? (no-cors: opaque response = reachable,
   regardless of CORS — dead hosts fail fast instead of burning the player's own timeouts) */
function probeReachable(url, ms, extSignal) {
  return new Promise(function (res) {
    if (extSignal && extSignal.aborted) { res(false); return; }
    var done = false;
    var ctl = window.AbortController ? new AbortController() : null;
    function onExtAbort() {
      if (ctl) { try { ctl.abort(); } catch (e) {} }
      settle(false);
    }
    if (extSignal) extSignal.addEventListener('abort', onExtAbort, { once: true });
    var t = setTimeout(function () {
      if (ctl) { try { ctl.abort(); } catch (e) {} }
      settle(false);
    }, ms);
    function settle(val) {
      if (done) return;
      done = true;
      clearTimeout(t);
      if (extSignal) extSignal.removeEventListener('abort', onExtAbort);
      res(val);
    }
    try {
      fetch(url, { cache: 'no-store', mode: 'no-cors', signal: ctl ? ctl.signal : undefined })
        .then(function () {
          settle(true);
          if (ctl) { try { ctl.abort(); } catch (e) {} }  // stop the body transfer (live TS never ends)
        })
        .catch(function () { settle(false); });
    } catch (e) { settle(false); }
  });
}

/* ── silk: guest API resolver (api-new.silkgo.ge) ─────────────────────── */
var SILK_API = 'https://api-new.silkgo.ge/api/v1';
var silkTok = null;
var silkTokPromise = null;
function getSilkToken() {
  if (silkTok && silkTok.exp > Date.now() + 3600e3) return Promise.resolve(silkTok.t);
  if (silkTokPromise) return silkTokPromise;
  /* silent token fetch must not hang every Silk resolve forever */
  var ctl = ('AbortController' in window) ? new AbortController() : null;
  var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 8000) : null;
  silkTokPromise = fetch(SILK_API + '/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ grant_type: 'client_implicit', client_id: 7 }),
    signal: ctl ? ctl.signal : undefined
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (timer) clearTimeout(timer);
    if (!j.access_token) throw 0;
    silkTok = { t: j.access_token, exp: Date.now() + (j.expires_in || 86400) * 1000 };
    silkTokPromise = null;
    return silkTok.t;
  }).catch(function (err) {
    if (timer) clearTimeout(timer);
    silkTokPromise = null;
    throw err;
  });
  return silkTokPromise;
}
function isSilk(u) { return u.indexOf('silk:') === 0; }
function resolveSilk(slug, signal) {
  return getSilkToken().then(function (t) {
    if (signal && signal.aborted) return Promise.reject(new Error('aborted'));
    return fetch(SILK_API + '/channel/chunk/' + encodeURIComponent(slug), {
      headers: { Authorization: 'Bearer ' + t },
      signal: signal
    });
  }).then(function (r) { return r.ok ? r.json() : Promise.reject(0); })
    .then(function (j) {
      var f = j && j.data && j.data.attributes && j.data.attributes.file;
      if (!f) throw 0;
      return f;
    });
}

function stopLoad() {
  loadRun++;
  if (loadAbort) {
    try { loadAbort.abort(); } catch (e) {}
    loadAbort = null;
  }
}
function loadUrl(idx, token, why) {
  destroyHls();
  if (token !== switchToken) return; // user already switched elsewhere
  stopLoad();                        // cancel the previous channel's preflight chain
  var run = loadRun;
  var ch = store.channels[idx];
  // preflight chain: start at urlIndex, skip unreachable hosts in ~6s each;
  // 'silk:' candidates are resolved to a fresh signed HLS URL first. Each
  // candidate gets an AbortController + a hard timeout so a stalled Silk API
  // cannot freeze the whole switch; a newer loadUrl aborts this chain.
  function chain(i) {
    if (token !== switchToken || run !== loadRun) return;
    if (!ch || !ch.urls || i >= ch.urls.length) { tryFallback(idx, token, 'exhausted'); return; }
    urlIndex = i;
    var cand = ch.urls[i];
    if (location.protocol === 'https:' && cand.indexOf('http://') === 0) {
      chain(i + 1);
      return;
    }
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var sig = ctl ? ctl.signal : undefined;
    loadAbort = ctl;                 // stopLoad() aborts the in-flight candidate
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      if (ctl) { try { ctl.abort(); } catch (e) {} }
      chain(i + 1);
    }, 9000);
    function done(realUrl) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (token !== switchToken || run !== loadRun) return;
      if (realUrl) {
        startPlayer(idx, realUrl, token, why);
      } else {
        chain(i + 1);
      }
    }
    (isSilk(cand) ? resolveSilk(cand.slice(5), sig)
        .then(function (u) {
          return probeReachable(u, 6000, sig).then(function (ok) { return ok ? u : false; });
        })
        .catch(function () { return false; })
      : probeReachable(cand, 6000, sig).then(function (ok) { return ok ? cand : false; })
    ).then(done);
  }
  chain(urlIndex);
}

function nativeFail(idx, token, why, reason) {
  if (token !== switchToken) return;
  if (bgAudioOn) return;        // audio-only mode owns playback right now
  if (nativeRetryTimer) return; // one retry is already scheduled for this failure
  if (nativeRetry > 6) {
    apLog('native_fail_exhausted', { m: reason || '' });
    tryFallback(idx, token, why);
    return;
  }
  var attempt = nativeRetry++;
  var delay = GeoTVAirplay.retryDelay(attempt);
  apLog('native_fail', { m: (reason || '') + ':' + attempt + ':' + delay });
  showOsd('⟳ კავშირი ხელახლა მყარდება…');
  nativeRetryTimer = setTimeout(function () {
    nativeRetryTimer = null;
    if (token !== switchToken) return;
    softReloadNative(idx, token, why);
  }, delay);
}

function softReloadNative(idx, token, why) {
  if (token !== switchToken) return;
  if (bgAudioOn) return;        // never re-create the video while <audio> is playing
  var ch = store.channels[idx];
  var cand = (ch && ch.urls && ch.urls[urlIndex]) || '';
  if (!cand) { tryFallback(idx, token, why); return; }
  function apply(u) {
    if (token !== switchToken) return;
    centerMsg.style.display = 'none';
    nativeLastTime = 0;
    nativeStuckSec = 0;
    nativeStableTicks = 0;
    lastNativeUrl = u;
    if (video.getAttribute('src') === u) {
      try { video.load(); } catch (e) {} // same direct URL: reload is the only way
    } else {
      video.src = u;                     // new signed URL: assign in place, keep the element/route
    }
    bindNativeSource(idx, token, why);
    apLog('soft_apply');
    tryPlay();
  }
  if (isSilk(cand)) {
    apLog('soft_reload', { m: why || '' });
    resolveSilkTimed(cand.slice(5), 8000).then(function (u) {
      if (token !== switchToken) return;
      apply(u);
    }).catch(function () {
      if (token !== switchToken) return;
      nativeFail(idx, token, why, 'resolve');
    });
  } else {
    apply(cand);
  }
}

var nativeWatchTimer = null;
function nativeWatchTick() {
  if (!IS_NATIVE || current < 0 || document.hidden) return;
  if (video.error) {
    nativeFail(current, switchToken, 'watchdog', 'error');
    return;
  }
  if (video.paused || video.ended) {
    nativeStuckSec = 0;
    nativeLastTime = video.currentTime;
    return;
  }
  var t = video.currentTime;
  if (t > nativeLastTime + 0.2) {
    nativeStuckSec = 0;
    if (nativeStableTicks < 4) nativeStableTicks++;
    if (nativeStableTicks >= 4) nativeRetry = 0; // ~16s steady playback clears backoff
  } else {
    nativeStuckSec += 4;
    if (nativeStuckSec >= 4) nativeStableTicks = 0;
  }
  nativeLastTime = t;
  var decision = GeoTVAirplay.recoveryDecision({
    hidden: document.hidden,
    airplay: isAirplaying(),
    paused: false,
    readyState: video.readyState,
    error: 0,
    stuckSec: nativeStuckSec
  });
  if (decision === 'soft_reload') {
    nativeStuckSec = 0;
    nativeFail(current, switchToken, 'watchdog', 'stall');
  }
}
function startNativeWatch() {
  if (nativeWatchTimer || !IS_NATIVE) return;
  nativeWatchTimer = setInterval(nativeWatchTick, 4000);
}

/* (re)bind the native-element error/loadeddata listeners to the CURRENT load.
   A soft reload reuses the same <video>, so without rebinding the old closures
   keep an OLD switchToken + idx: status never flipped to LIVE and errors waited
   for the 4 s watchdog after an AirPlay channel switch. */
function bindNativeSource(idx, token, why) {
  video.onerror = function () {
    if (token !== switchToken) return;
    nativeFail(idx, token, why, 'error');
  };
  if (onLoadedData) {
    video.removeEventListener('loadeddata', onLoadedData);
    onLoadedData = null;
  }
  onLoadedData = function () {
    if (onLoadedData) {
      video.removeEventListener('loadeddata', onLoadedData);
      onLoadedData = null;
    }
    if (token === switchToken) {
      updateStatusUI('on');
      nativeRetry = 0;
      nativeStuckSec = 0;
      nativeLastTime = video.currentTime;
      nativeStableTicks = 0;
    }
  };
  video.addEventListener('loadeddata', onLoadedData);
}

function startPlayer(idx, url, token, why) {
  if (IS_NATIVE) {
    // Safari / iOS: native HLS → best for AirPlay. Soft reloads keep this element alive.
    lastNativeUrl = url;
    if (bgAudioFollow) {
      /* channel switched from the lock screen / another app while in
         audio-only mode: keep the <video> empty and play the new URL in <audio> */
      bgAudioFollow = false;
      centerMsg.style.display = 'none';
      apLog('native_bg_follow', { m: why || '' });
      startBgAudio(url, function () {
        if (token === switchToken && current === idx) play(idx, 'bg-fail');
      });
      return;
    }
    centerMsg.style.display = 'none';
    nativeRetry = 0;
    nativeStuckSec = 0;
    nativeLastTime = 0;
    nativeStableTicks = 0;
    apLog('native_start', { m: why || '' });
    video.src = url;
    bindNativeSource(idx, token, why);
    tryPlay();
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
    var inst = hls = new Hls(conf);
    var started = false;     // MANIFEST_PARSED fired → mid-stream recovery is meaningful
    var netRetried = false;
    var mediaRetried = false;
    inst.on(Hls.Events.MANIFEST_PARSED, function () {
      if (token !== switchToken || hls !== inst) return;
      started = true;
      centerMsg.style.display = 'none';
      tryPlay();
    });
    inst.on(Hls.Events.FRAG_LOADED, function () {
      if (token === switchToken && hls === inst && statusState !== 'on') updateStatusUI('on');
    });
    inst.on(Hls.Events.ERROR, function (evt, data) {
      if (token !== switchToken || hls !== inst) return;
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
            if (token === switchToken && hls === inst) { try { inst.startLoad(); } catch (e) {} }
          }, 1200);
          break;
        case Hls.ErrorTypes.MEDIA_ERROR:
          if (mediaRetried) { tryFallback(idx, token, 'fallback'); break; }
          mediaRetried = true;
          try { inst.recoverMediaError(); } catch (e) { tryFallback(idx, token, 'fallback'); }
          break;
        default:
          tryFallback(idx, token, 'fallback');
      }
    });
    inst.loadSource(url);
    inst.attachMedia(video);
  });
}

function tryFallback(idx, token, why) {
  if (token !== switchToken) return;
  var ch = store.channels[idx];
  var next = urlIndex + 1;
  if (next < ch.urls.length) {
    urlIndex = next;
    showOsd('სარეზერვო წყარო…');
    loadUrl(idx, token, 'fallback');
  } else {
    updateStatusUI('off');
    var html = 'არხი ამ წუთას მიუწვდომელია' +
      (ch.note ? '<br><small>' + escapeHtml(ch.note) + '</small>' : '');
    if (ch.vlcUrl) {
      html += '<br><button class="btn" id="vlcCopy" style="margin-top:8px">📋 VLC-სთვის ბმულის დაკოპირება</button>' +
        '<input readonly id="vlcUrlBox" class="vlcbox" value="' + escapeHtml(ch.vlcUrl) + '">' +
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
  statusState = state || '';
  if (current >= 0) {
    if (state === 'on') {
      badgeDead.style.display = 'none';
      store.channels[current]._status = 'on';
    } else if (state === 'off') {
      store.channels[current]._status = 'off';
      badgeDead.style.display = 'block';
    } else {
      delete store.channels[current]._status;
    }
    renderDot(current);
  }
  postState();
}

/* ── OSD ─────────────────────────────────────────────────────────────── */
var osdTimer = null;
function showOsd(text, ms) {
  osd.textContent = text;
  osd.classList.add('show');
  if (osdTimer) clearTimeout(osdTimer);
  osdTimer = setTimeout(function () { osd.classList.remove('show'); }, ms || 2200);
  if (EMBEDDED) postParent({ src: 'geotv-remote', evt: 'osd', text: text, ms: ms || 2200 });
}

/* ── channel list rendering ──────────────────────────────────────────── */
function visibleChannels() {
  var idxs = store.channels.map(function (c, i) { return i; });
  if (store.filter === 'fav') {
    idxs = idxs.filter(function (i) { return store.favorites.indexOf(i) !== -1; });
  } else if (CATS.indexOf(store.filter) !== -1) {
    idxs = idxs.filter(function (i) { return store.channels[i].cat === store.filter; });
  }
  if (searchQuery) {
    idxs = idxs.filter(function (i) {
      return store.channels[i].name.toLowerCase().indexOf(searchQuery) !== -1;
    });
  }
  return idxs;
}
function buildRow(i) {
  var ch = store.channels[i];
  var fav = store.favorites.indexOf(i) !== -1;
  var row = document.createElement('div');
  row.className = 'ch' + (i === current ? ' active' : '');
  row.dataset.idx = i;
  row.tabIndex = 0;
  row.setAttribute('role', 'button');
  if (i === current) row.setAttribute('aria-current', 'true');
  row.innerHTML =
    '<div class="num">' + (i + 1) + '</div>' +
    '<div class="cinfo"><div class="nm">' + escapeHtml(ch.name) + '</div>' +
    '<div class="q">' + (ch.urls.some(isSilk) ? 'HLS · Silk' : (ch.vlcUrl ? 'HLS · VLC' : (ch.urls.length > 1 ? ch.urls.length + ' წყარო' : 'HLS'))) + '</div></div>' +
    '<span class="dot" data-dot="' + i + '"></span>' +
    '<button class="star' + (fav ? ' on' : '') + '" data-star="' + i + '" aria-label="რჩეული" aria-pressed="' + fav + '">' +
    (fav ? '★' : '☆') + '</button>' +
    '<button class="ch-edit" data-edit="' + i + '" aria-label="URL შეცვლა">✎</button>';
  return row;
}
function renderList() {
  var vis = visibleChannels();
  if (!vis.length) {
    if (searchQuery) {
      chlist.innerHTML = '<div class="empty">„' + escapeHtml(chSearch ? chSearch.value.trim() : searchQuery) + '“ — არხი ვერ მოიძებნა.</div>';
    } else if (store.filter === 'fav') {
      chlist.innerHTML = '<div class="empty">★ რჩეული არხები ჯერ არ გაქვთ.<br>დააჭირეთ ვარსკვლავს არხის გვერდით,<br>რომ აქ გამოჩნდეს.</div>';
    } else {
      chlist.innerHTML = '<div class="empty">ამ კატეგორიაში არხები არ არის.</div>';
    }
    return;
  }
  var frag = document.createDocumentFragment();
  vis.forEach(function (i) { frag.appendChild(buildRow(i)); });
  chlist.innerHTML = '';
  chlist.appendChild(frag);
  renderDots();
}
/* update only the .active marker + aria, so the sidebar keeps its scroll position on channel switch */
function updateActive() {
  var rows = chlist.querySelectorAll('.ch');
  for (var i = 0; i < rows.length; i++) {
    var isA = parseInt(rows[i].dataset.idx, 10) === current;
    rows[i].classList.toggle('active', isA);
    if (isA) rows[i].setAttribute('aria-current', 'true');
    else rows[i].removeAttribute('aria-current');
  }
  var a = chlist.querySelector('.ch.active');
  if (a && a.scrollIntoView) { try { a.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
}
function renderDot(i) {
  var d = chlist.querySelector('[data-dot="' + i + '"]');
  if (!d) return;
  var c = store.channels[i];
  if (!c) return;
  var s;
  if (probeTimers[i]) s = 'probe';
  else if (i === current) s = c._status === 'off' ? 'off' : c._status === 'on' ? 'on' : 'probe';
  else s = c._status || '';
  d.className = 'dot' + (s === 'on' ? ' on' : s === 'off' ? ' off' : s === 'probe' ? ' probe' : '');
}
function renderDots() {
  var dots = chlist.querySelectorAll('[data-dot]');
  for (var k = 0; k < dots.length; k++) {
    renderDot(parseInt(dots[k].dataset.dot, 10));
  }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/* ── stream probing (status dots) ────────────────────────────────────── */
function removeAbort(ctl) {
  if (!ctl) return;
  var idx = probeAborts.indexOf(ctl);
  if (idx !== -1) probeAborts.splice(idx, 1);
}
function probeChannel(i, onDone, runToken) {
  var ch = store.channels[i];
  if (!ch || !ch.urls || !ch.urls.length) { if (onDone) onDone(); return; }
  probeTimers[i] = true;
  renderDot(i);
  var done = false;
  function finish(state) {
    if (done) return;
    done = true;
    delete probeTimers[i];
    var aborted = runToken !== undefined && runToken !== probeRunToken;
    if (!aborted) {
      ch._probedAt = Date.now();
      if (i !== current) ch._status = state; // playback owns the active row's status
    }
    renderDot(i);
    if (onDone) onDone();
  }
  /* Walk the same candidate chain playback uses: https skips http, and a dead
     first URL falls through to the next source instead of marking the whole
     channel offline. Each candidate has its own abort + timeout so a hanging
     Silk API or host can't block the rest of the chain. */
  function next(pos) {
    if (done) return;
    if (pos >= ch.urls.length) { finish('off'); return; }
    var cand = ch.urls[pos];
    if (location.protocol === 'https:' && cand.indexOf('http://') === 0) { next(pos + 1); return; }
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    if (ctl) probeAborts.push(ctl);
    var settled = false;
    var timer = setTimeout(function () {
      if (ctl) { try { ctl.abort(); } catch (e) {} }
      settle(false);
    }, isSilk(cand) ? 9000 : 8000);
    function settle(ok) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (ctl) removeAbort(ctl);
      if (done) return;
      if (runToken !== undefined && runToken !== probeRunToken) { finish('off'); return; }
      if (ok) finish('on');
      else next(pos + 1);
    }
    if (isSilk(cand)) {
      resolveSilk(cand.slice(5), ctl ? ctl.signal : undefined)
        .then(function (u) { return probeReachable(u, 6000, ctl ? ctl.signal : undefined); })
        .then(function (ok) { settle(!!ok); })
        .catch(function () { settle(false); });
    } else {
      try {
        fetch(cand, { method: 'GET', signal: ctl ? ctl.signal : undefined, cache: 'no-store' })
          .then(function (r) {
            if (!r.ok) { settle(false); return; }
            return r.text().then(function (txt) { settle(/^#EXTM3U/.test(txt)); });
          })
          .catch(function () { settle(false); });
      } catch (e) { settle(false); }
    }
  }
  next(0);
}
var probeRunToken = 0;
var probeAborts = [];
var lastProbeAt = 0;
function isAirplaying() {
  return !!(video && video.webkitCurrentPlaybackTargetIsWireless);
}
/* Battery / data: probe ONLY the rows that are on screen, concurrency 3, and
   never while the page is hidden or while AirPlay owns the stream.
   The old version fetched 46 manifests every 2 minutes forever — constant
   radio wakeups for status dots nobody was looking at. */
function probeAll(force) {
  if (EMBEDDED) return;
  if (!force && (document.hidden || isAirplaying())) return;
  cancelProbes();                    // abort in-flight probes from the previous run
  lastProbeAt = Date.now();
  var runToken = ++probeRunToken;
  var queue = [];
  var vis = visibleChannels();
  /* least-recently-probed first: with the 12-row cap a fixed top slice would
     re-fetch the same channels every 5 minutes and the rest never get a dot */
  vis.sort(function (a, b) {
    var pa = (store.channels[a] && store.channels[a]._probedAt) || 0;
    var pb = (store.channels[b] && store.channels[b]._probedAt) || 0;
    return (pa - pb) || (a - b);
  });
  for (var k = 0; k < vis.length && queue.length < 12; k++) {
    if (vis[k] !== current) queue.push(vis[k]); // active channel is the player's job
  }
  var pos = 0;
  var active = 0;
  var limit = 3;
  function pump() {
    if (runToken !== probeRunToken) return;
    while (active < limit && pos < queue.length) {
      active++;
      probeChannel(queue[pos++], function () {
        active--;
        pump();
      }, runToken);
    }
  }
  pump();
}
/* called on hide / AirPlay start: stop the queue and kill in-flight manifests */
function cancelProbes() {
  probeRunToken++;
  probeAborts.forEach(function (c) { try { c.abort(); } catch (e) {} });
  probeAborts = [];
}

/* ── favorites ───────────────────────────────────────────────────────── */
function toggleFav(i) {
  var p = store.favorites.indexOf(i);
  var nowFav = p === -1;
  if (nowFav) store.favorites.push(i); else store.favorites.splice(p, 1);
  saveState();
  if (store.filter === 'fav') {
    renderList();
  } else {
    var star = chlist.querySelector('[data-star="' + i + '"]');
    if (star) {
      star.classList.toggle('on', nowFav);
      star.setAttribute('aria-pressed', nowFav ? 'true' : 'false');
      star.textContent = nowFav ? '★' : '☆';
      try { star.focus({ preventScroll: true }); } catch (e) { star.focus(); }
    }
  }
}

/* ── keyboard (remote-control emulation) ─────────────────────────────── */
function nextChannel(dir) {
  if (EMBEDDED) {
    var total = store.channels.length;
    if (!total) return;
    var nxt = current < 0 ? 0 : (current + dir + total) % total;
    play(nxt, 'remote');
    return;
  }
  var vis = visibleChannels();
  if (!vis.length) return;
  var pos = vis.indexOf(current);
  var np = pos === -1 ? 0 : (pos + dir + vis.length) % vis.length;
  play(vis[np]);
}
function commitDigits() {
  var n = parseInt(digitBuf, 10);
  digitBuf = '';
  if (digitTimer) { clearTimeout(digitTimer); digitTimer = null; }
  if (!isNaN(n) && GeoTvRemote.validChannel(n, store.channels.length)) play(n - 1);
  else if (!isNaN(n)) showOsd('არხი ' + n + ' არ არსებობს');
}
document.addEventListener('keydown', function (e) {
  if ($('.overlay.open')) {
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key === 'Tab') {
      var items = Array.prototype.filter.call(
        overlay.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)'),
        function (el) { return el.tabIndex !== -1 && el.getClientRects().length > 0; }
      );
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !overlay.contains(active)) { e.preventDefault(); last.focus(); }
      } else if (active === last || !overlay.contains(active)) { e.preventDefault(); first.focus(); }
    }
    return;
  }
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  var k = e.key;
  if (k >= '0' && k <= '9') {
    e.preventDefault();
    var step = GeoTvRemote.digitStep(digitBuf, k, store.channels.length);
    digitBuf = step.buf;
    showOsd('არხი: ' + digitBuf + (step.wait ? '_' : ''));
    if (digitTimer) clearTimeout(digitTimer);
    if (step.commit) commitDigits();
    else digitTimer = setTimeout(commitDigits, 700);
    return;
  }
  switch (k) {
    case 'ArrowUp': case 'p': case 'P': e.preventDefault(); nextChannel(-1); break;
    case 'ArrowDown': case 'n': case 'N': e.preventDefault(); nextChannel(1); break;
    case 'f': case 'F': toggleFullscreen(); break;
    case 'm': case 'M': toggleMute(); break;
    case 'i': case 'I': togglePiP(); break;
    case 's': case 'S': e.preventDefault(); toggleSidebar(); break;
    case 'Escape':
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      break;
  }
});

/* ── fullscreen / mute / pip ─────────────────────────────────────────── */
function syncMuteBtn() {
  var btn = $('#muteBtn');
  if (!btn) return;
  var isMuted = video.muted || video.volume === 0;
  btn.textContent = isMuted ? '🔇' : '🔊';
  btn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
  postState();
}
function syncCollapseBtn() {
  var btn = $('#collapseBtn');
  if (!btn) return;
  btn.textContent = store.collapsed ? '▶' : '◀';
  btn.setAttribute('aria-expanded', store.collapsed ? 'false' : 'true');
}
function toggleFullscreen() {
  if (IS_NATIVE && video.webkitEnterFullscreen) {
    if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) {
      try { video.webkitExitFullscreen(); } catch (e) {}
    } else {
      try { video.webkitEnterFullscreen(); } catch (e) {}
    }
    return;
  }
  if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
  else if (screenBox.requestFullscreen) screenBox.requestFullscreen().catch(function () {});
}
/* restore audible playback: volume 0 also counts as muted in the UI */
function ensureSound() {
  if (!video.muted && video.volume > 0) return;
  if (video.volume === 0) video.volume = 1;
  video.muted = false;
  autoMuted = false;
  syncMuteBtn();
}
function toggleMute() {
  var muted = video.muted || video.volume === 0;
  if (muted) {
    if (video.volume === 0) video.volume = 1;
    video.muted = false;
  } else {
    video.muted = true;
  }
  autoMuted = false;              // explicit user choice — stop treating it as fallback
  store.muted = video.muted;
  if (bgAudio) bgAudio.muted = video.muted;
  syncMuteBtn();
  saveState();
  showOsd(video.muted ? '🔇 ხმა გათიშულია' : '🔊 ხმა ჩართულია');
}
/* Screen Wake Lock: keep the display on while a channel plays locally.
   Released on pause, when the tab goes hidden, and while AirPlaying — the
   TV does the playing then, so the phone/tablet screen may sleep. */
var wakeLock = null;
var wakeLockPending = false;
function wakeLockWanted() {
  return !EMBEDDED && !document.hidden && current >= 0 &&
         !video.paused && !video.ended && !isAirplaying();
}
function releaseWakeLock() {
  if (!wakeLock) return;
  var lock = wakeLock;
  wakeLock = null;
  try { lock.release(); } catch (e) {}
}
function syncWakeLock() {
  if (!wakeLockWanted()) { releaseWakeLock(); return; }
  if (wakeLock || wakeLockPending || !navigator.wakeLock) return;
  wakeLockPending = true;
  try {
    navigator.wakeLock.request('screen').then(function (lock) {
      wakeLockPending = false;
      if (!wakeLockWanted()) { try { lock.release(); } catch (e) {} return; }
      wakeLock = lock;
      if (lock.addEventListener) {
        lock.addEventListener('release', function () { if (wakeLock === lock) wakeLock = null; });
      }
    }, function () { wakeLockPending = false; });
  } catch (e) { wakeLockPending = false; }
}
video.addEventListener('play', syncWakeLock);
video.addEventListener('playing', syncWakeLock);
video.addEventListener('pause', syncWakeLock);
video.addEventListener('ended', syncWakeLock);
document.addEventListener('click', syncWakeLock);

/* ── Picture-in-Picture + iOS alternates (Safari hand-off, audio-only bg) ─ */
function isIOSDevice() {
  return /iP(hone|ad|od)/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function isStandalonePWA() {
  try {
    if (window.navigator.standalone === true) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
  } catch (e) {}
  return false;
}
function closeIosSheet() {
  var sheet = $('#iosSheet');
  if (sheet) sheet.classList.remove('open');
}
function openIosSheet() {
  var sheet = $('#iosSheet');
  if (!sheet) { showOsd('PiP მიუწვდომელია'); return; }
  var standalone = isStandalonePWA() && isIOSDevice();
  var safariBtn = $('#sheetSafari');
  if (safariBtn) safariBtn.style.display = standalone ? '' : 'none';
  var title = $('#sheetTitle');
  if (title) {
    title.textContent = standalone
      ? 'PiP Home Screen აპში Apple-მა დაბლოკა'
      : 'PiP მიუწვდომელია';
  }
  sheet.classList.add('open');
}
function showPipUnavailable() {
  if (isIOSDevice() && IS_NATIVE && !EMBEDDED) { openIosSheet(); return; }
  showOsd('PiP მიუწვდომელია');
}
/* Hand the current channel to real Safari. A Home Screen web app cannot open
   Safari directly, so ask iOS with the undocumented x-safari-https: scheme;
   if iOS ignores it, fall back to the same app on the other Vercel host
   (iOS shows that in an in-app Safari view with Share → Open in Safari). */
var SAFARI_HANDOFF_HOST = 'geotvhub.vercel.app';
var safariHandoffTimer = null;
var safariOnVis = null;
function channelName() {
  return (current >= 0 && store.channels[current]) ? store.channels[current].name : '';
}
function safariHandoffUrl() {
  var base = /^https?:$/.test(location.protocol) ? location.origin : 'https://' + SAFARI_HANDOFF_HOST;
  return base + '/index.html?ch=' + encodeURIComponent(channelName());
}
function openInSafari() {
  closeIosSheet();
  var target = safariHandoffUrl();
  apLog('safari_handoff');
  if (safariHandoffTimer) {
    clearTimeout(safariHandoffTimer);
    safariHandoffTimer = null;
    if (safariOnVis) { document.removeEventListener('visibilitychange', safariOnVis); safariOnVis = null; }
  }
  var left = document.hidden;
  function onVis() { if (document.hidden) left = true; }
  safariOnVis = onVis;
  document.addEventListener('visibilitychange', onVis);
  try { window.location.href = 'x-safari-' + target; } catch (e) {}
  safariHandoffTimer = setTimeout(function () {
    safariHandoffTimer = null;
    if (safariOnVis) { document.removeEventListener('visibilitychange', safariOnVis); safariOnVis = null; }
    if (left || document.hidden) return;        // Safari opened — nothing to do
    var host = location.hostname;
    var alt = host === SAFARI_HANDOFF_HOST ? 'geotv-hub.vercel.app'
      : (host === 'geotv-hub.vercel.app' ? SAFARI_HANDOFF_HOST : '');
    if (!alt) { showOsd('Safari ვერ გაიხსნა — გახსენით Safari ხელით', 4500); return; }
    apLog('safari_handoff_alt');
    try { window.location.href = 'https://' + alt + '/index.html?ch=' + encodeURIComponent(channelName()); } catch (e) {}
  }, 1600);
}

/* ── audio-only background mode ────────────────────────────────────────
   On iPhone/iPad WebKit pauses a <video> when the app is backgrounded or the
   screen locks, but an <audio> element keeps playing (and in a Home Screen
   web app too). So this mode swaps the <video> for a hidden <audio> fed with
   the same HLS stream; returning to the video reloads a fresh signed URL. */
var bgAudio = null;
var bgAudioOn = false;
var bgAudioFollow = false;   // channel switched while hidden → stay audio-only
var bgAudioErrCount = 0;
var bgAudioGen = 0;          // invalidates pending play()/retry callbacks after stop/switch
var lastNativeUrl = '';
function ensureBgAudioEl() {
  if (bgAudio) return bgAudio;
  bgAudio = document.createElement('audio');
  bgAudio.setAttribute('playsinline', '');
  bgAudio.preload = 'auto';
  bgAudio.style.display = 'none';
  document.body.appendChild(bgAudio);
  bgAudio.addEventListener('play', function () {
    if (bgAudioOn) try { navigator.mediaSession.playbackState = 'playing'; } catch (e) {}
  });
  bgAudio.addEventListener('pause', function () {
    if (bgAudioOn) try { navigator.mediaSession.playbackState = 'paused'; } catch (e) {}
  });
  bgAudio.addEventListener('error', function () {
    if (!bgAudioOn) return;
    var gen = bgAudioGen;
    apLog('bg_audio_err');
    bgAudioErrCount++;
    if (bgAudioErrCount <= 2) setTimeout(function () {
      if (bgAudioOn && gen === bgAudioGen) reloadBgAudioStream();
    }, 1500 * bgAudioErrCount);
  });
  return bgAudio;
}
function showBgAudioOverlay() {
  centerMsg.style.display = 'flex';
  centerMsg.innerHTML =
    '<div style="font-size:34px">🎧</div>' +
    '<div><b>ფონური ხმა ჩართულია</b><br>' +
    escapeHtml(channelName()) + ' — ვიდეო გამორთულია.<br>' +
    'შეგიძლიათ აპი ჩაკეცოთ ან ეკრანი ჩაკეტოთ — ხმა გაგრძელდება.</div>' +
    '<button class="btn primary" id="bgReturnBtn" type="button">▶ ვიდეოზე დაბრუნება</button>';
}
function releaseVideoForBg() {
  try { video.pause(); } catch (e) {}
  if (video.getAttribute('src')) {
    video.removeAttribute('src');
    try { video.load(); } catch (e) {}
  }
}
function startBgAudio(url, onFail) {
  if (EMBEDDED || !IS_NATIVE || !url) return false;
  var a = ensureBgAudioEl();
  var gen = ++bgAudioGen;
  clearNativeRetry();
  bgAudioErrCount = 0;
  autoMuted = false;
  a.muted = !!store.muted;
  a.volume = video.volume > 0 ? video.volume : 1;
  if (!a.muted && video.muted) { video.muted = false; syncMuteBtn(); }
  a.src = url;
  var ok = function () {
    if (gen !== bgAudioGen) { try { a.pause(); } catch (e) {} return; }
    bgAudioOn = true;
    lastNativeUrl = url;
    releaseVideoForBg();
    showBgAudioOverlay();
    var pb = $('#pipBtn');
    if (pb) pb.classList.add('on');
    releaseWakeLock();
    apLog('bg_audio_on');
    try { navigator.mediaSession.playbackState = 'playing'; } catch (e) {}
  };
  var fail = function () {
    if (gen !== bgAudioGen) return;
    apLog('bg_audio_fail');
    showOsd('🎧 ფონური ხმა ვერ ჩაირთო — სცადეთ ხელახლა');
    if (onFail) onFail();
  };
  try {
    var p = a.play();
    if (p && p.then) p.then(ok, fail);
    else ok();
  } catch (e) {
    fail();
    return false;
  }
  return true;
}
function reloadBgAudioStream() {
  if (!bgAudioOn || current < 0) return;
  var idx = current;
  var gen = bgAudioGen;
  var ch = store.channels[idx];
  if (!ch || !Array.isArray(ch.urls) || !ch.urls.length) return;
  var pos = (urlIndex >= 0 && urlIndex < ch.urls.length) ? urlIndex : 0;
  var cand = ch.urls[pos] || '';
  if (location.protocol === 'https:' && cand.indexOf('http://') === 0) {
    cand = '';
    for (var k = 0; k < ch.urls.length; k++) {
      if (ch.urls[k].indexOf('http://') !== 0) { cand = ch.urls[k]; break; }
    }
  }
  if (!cand) return;
  var use = function (u) {
    if (!bgAudioOn || !bgAudio || gen !== bgAudioGen || current !== idx) return;
    lastNativeUrl = u;
    bgAudio.src = u;
    try {
      var p = bgAudio.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  };
  if (isSilk(cand)) resolveSilkTimed(cand.slice(5), 8000).then(use).catch(function () {});
  else use(cand);
}
function enterBgAudioMode() {
  closeIosSheet();
  if (bgAudioOn) return;
  if (EMBEDDED) { showOsd('პულტის რეჟიმში ფონური ხმა არ მუშაობს'); return; }
  if (!IS_NATIVE) { showOsd('ფონური ხმა მხოლოდ Safari/iOS-ზე მუშაობს'); return; }
  if (isAirplaying()) { showOsd('AirPlay-ის დროს ხმა ტელევიზორზე მიდის'); return; }
  var url = video.currentSrc || lastNativeUrl || '';
  if (current < 0 || !url) { showOsd('ჯერ ჩართეთ არხი — მერე 🎧'); return; }
  startBgAudio(url);
}
function stopBgAudio() {
  bgAudioGen++;
  bgAudioOn = false;
  if (bgAudio) {
    try { bgAudio.pause(); } catch (e) {}
    bgAudio.removeAttribute('src');
    try { bgAudio.load(); } catch (e) {}
  }
  var pb = $('#pipBtn');
  if (pb) pb.classList.remove('on');
  try { navigator.mediaSession.playbackState = 'paused'; } catch (e) {}
  apLog('bg_audio_off');
}
function exitBgAudio(resumeVideo) {
  if (!bgAudioOn) { closeIosSheet(); return; }
  stopBgAudio();
  centerMsg.style.display = 'none';
  centerMsg.innerHTML = '';
  if (resumeVideo && current >= 0) play(current, 'bg-return');
}

function enterWebkitPiP() {
  if (typeof video.webkitSetPresentationMode !== 'function') return false;
  if (video.webkitSupportsPresentationMode &&
      !video.webkitSupportsPresentationMode('picture-in-picture')) return false;
  try { video.webkitSetPresentationMode('picture-in-picture'); return true; } catch (e) { return false; }
}
var pipRequestPending = false;
function togglePiP() {
  if (bgAudioOn) { exitBgAudio(true); return; }
  if (document.pictureInPictureElement) {
    try { document.exitPictureInPicture().catch(function () {}); } catch (e) {}
    return;
  }
  if (video.webkitPresentationMode === 'picture-in-picture') {
    try { video.webkitSetPresentationMode('inline'); } catch (e) {}
    return;
  }
  if (pipRequestPending) return;
  var failedCalled = false;
  var failed = function () {
    if (failedCalled) return;
    failedCalled = true;
    pipRequestPending = false;
    showPipUnavailable();
  };
  if (typeof video.requestPictureInPicture === 'function' && document.pictureInPictureEnabled !== false) {
    pipRequestPending = true;
    try {
      var pp = video.requestPictureInPicture();
      if (pp && pp.then) {
        pp.then(function () { pipRequestPending = false; }, failed);
      } else {
        pipRequestPending = false;
      }
    } catch (e) { failed(); }
    /* iOS Home Screen web app: requestPictureInPicture may silently no-op
       (WebKit bug 303885) instead of rejecting → do not hang on it */
    if (isIOSDevice() && isStandalonePWA() && !EMBEDDED) {
      setTimeout(function () {
        if (!document.pictureInPictureElement && video.webkitPresentationMode !== 'picture-in-picture') failed();
      }, 800);
    }
    return;
  }
  if (enterWebkitPiP()) return;
  failed();
}
function toggleSidebar() {
  store.collapsed = !store.collapsed;
  document.body.classList.toggle('collapsed', store.collapsed);
  syncCollapseBtn();
  saveState();
}

/* ── AirPlay ─────────────────────────────────────────────────────────── */
var airplayBtn = $('#airplayBtn');
var tip = $('#tip');
var tipTimer = null;
function showTip(text, x, y) {
  tip.textContent = text;
  tip.style.left = Math.max(8, Math.min(x - 130, window.innerWidth - 270)) + 'px';
  tip.style.top = (y + 40) + 'px';
  tip.classList.add('show');
  if (tipTimer) clearTimeout(tipTimer);
  tipTimer = setTimeout(function () { tip.classList.remove('show'); }, 2600);
}
function openAirplayPicker(x, y) {
  if (!(IS_WEBKIT && video.webkitShowPlaybackTargetPicker)) {
    showTip('AirPlay-სთვის გახსენით Safari-ში ან გამოიყენეთ ეკრანის გაზიარება', typeof x === 'number' ? x : 0, typeof y === 'number' ? y : 0);
    return;
  }
  if (video.paused) tryPlay();
  ensureSound();
  var pickerDone = false;
  function showPicker() {
    if (pickerDone) return;
    pickerDone = true;
    apLog('picker_call');
    try { video.webkitShowPlaybackTargetPicker(); }
    catch (err) { if (typeof x === 'number') showTip('AirPlay: ჯერ დაიწყეთ დაკვრა', x, y); }
  }
  if (IS_NATIVE && video.webkitEnterFullscreen && !video.webkitDisplayingFullscreen) {
    var began = false;
    function onBegin() {
      if (began) return;
      began = true;
      video.removeEventListener('webkitbeginfullscreen', onBegin);
      clearTimeout(fallback);
      apLog('fs_begin');
      showPicker();
    }
    video.addEventListener('webkitbeginfullscreen', onBegin);
    var fallback = setTimeout(function () {
      video.removeEventListener('webkitbeginfullscreen', onBegin);
      if (!began) {
        apLog('picker_fallback');
        showPicker();
      }
    }, 450);
    try {
      apLog('fs_enter');
      video.webkitEnterFullscreen();
      showOsd('აირჩიეთ Apple TV პლეერის კონტროლებში — ჩაკეტვისასაც გაგრძელდება');
    } catch (err) {
      clearTimeout(fallback);
      video.removeEventListener('webkitbeginfullscreen', onBegin);
      showPicker();
    }
  } else {
    showPicker();
  }
}
if (airplayBtn) {
  airplayBtn.addEventListener('click', function (e) {
    apLog('ap_tap');
    openAirplayPicker(e.clientX, e.clientY);
  });
  video.addEventListener('webkitplaybacktargetavailabilitychanged', function (e) {
    var avail = e.availability === 'available';
    airplayBtn.style.opacity = avail ? '1' : '.45';
    // a route-less button that still looks clickable is the "it doesn't work" bug
    airplayBtn.disabled = !avail;
    airplayBtn.title = avail ? 'AirPlay' : 'AirPlay მოწყობილობა ვერ მოიძებნა (Safari / iOS)';
    apLog('availability', { m: avail ? 'available' : 'unavailable' });
  });
}

/* AirPlay + screen lock: inline <video> pauses when the iPad/iPhone locks
   (WebKit pauses tab playback on lock), which kills the stream on the Apple TV.
   The native fullscreen player (AVPlayer) keeps playing through the lock and
   gives lock-screen controls — so while AirPlay is active we keep playback in
   the native fullscreen player and return to inline when AirPlay ends.

   IMPORTANT: webkitEnterFullscreen only works inside a user gesture. The old
   code tried it 400ms after the route changed — outside any gesture, so it
   silently failed (or threw) and the stream died on the next lock. Now: if the
   picker was opened from our own button we are already fullscreen; if the user
   picked the route from Safari's native controls we show a ONE-TAP chip over
   the video instead of a doomed attempt. */
var airplayWasWireless = false;
var airplayFsAuto = false;      // we entered native fullscreen for AirPlay
var airplayFsBlocked = false;   // user exited fullscreen — don't nag this session
var airplayDisconnectTimer = null;
var apHint = null;

function setAirplayMode(on) {
  document.body.classList.toggle('airplay', on);
  if (airplayBtn) airplayBtn.classList.toggle('on', on);
  if (on) releaseWakeLock(); else syncWakeLock();
  postState();
}
function hideAirplayHint() {
  if (apHint && apHint.parentNode) apHint.parentNode.removeChild(apHint);
  apHint = null;
}
function showAirplayHint(mode) {
  mode = mode || 'fullscreen';
  if (!IS_NATIVE || EMBEDDED) return;
  if (mode === 'fullscreen') {
    if (apHint || airplayFsBlocked) return;
    if (video.webkitDisplayingFullscreen) return;
  } else if (apHint) {
    return;
  }
  hideAirplayHint();
  apHint = document.createElement('button');
  apHint.type = 'button';
  apHint.className = 'ap-hint';
  apHint.textContent = mode === 'reconnect'
    ? '📡 Apple TV-სთან ხელახლა დაკავშირება'
    : '⛶ სრულ ეკრანზე — ჩაკეტვისას სტრიმი სტაბილურია';
  // real tap → gesture-eligible fullscreen / picker
  apHint.addEventListener('click', function () {
    hideAirplayHint();
    if (mode === 'reconnect') { openAirplayPicker(); return; }
    try { video.webkitEnterFullscreen(); airplayFsAuto = true; } catch (e) {}
  });
  screenBox.appendChild(apHint);
}
video.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', function () {
  var wireless = !!video.webkitCurrentPlaybackTargetIsWireless;
  apLog('wireless', { m: wireless ? 'on' : 'off' });
  if (wireless) {
    if (airplayDisconnectTimer) { clearTimeout(airplayDisconnectTimer); airplayDisconnectTimer = null; }
    if (!airplayWasWireless) {
      setAirplayMode(true);
      airplayFsBlocked = false;
      // our own button already put us in the native player (inside the tap);
      // otherwise only a real tap can get us there — offer it.
      if (video.webkitDisplayingFullscreen) {
        airplayFsAuto = true;
        hideAirplayHint();
        showOsd('📡 AirPlay ჩართულია — ტრანსლიაცია Apple TV-ზეა');
      } else {
        showAirplayHint('fullscreen');   // the chip IS the notice — don't stack an OSD on top of it
      }
      // A muted element AirPlays silence to the TV — force sound on for the session.
      ensureSound();
      cancelProbes();                    // TV does the streaming — stop burning radio
    }
    airplayWasWireless = true;
    return;
  }
  if (!airplayWasWireless) return;
  /* Old iOS can flap the route during Wi-Fi handoff — wait 1.5 s before
     declaring AirPlay gone. Never destroy the media element here. */
  if (airplayDisconnectTimer) clearTimeout(airplayDisconnectTimer);
  airplayDisconnectTimer = setTimeout(function () {
    airplayDisconnectTimer = null;
    apLog('route_disconnect_timer');
    if (video.webkitCurrentPlaybackTargetIsWireless) return; // route came back
    airplayWasWireless = false;
    setAirplayMode(false);
    airplayFsBlocked = false;
    hideAirplayHint();
    if (airplayFsAuto) {
      airplayFsAuto = false;
      try { video.webkitExitFullscreen(); } catch (e) {}
    }
    if (video.paused) { var pp = video.play(); if (pp && pp.catch) pp.catch(function () {}); }
    showOsd('📡 AirPlay გათიშულია — ისევ დასაკავშირებლად შეეხეთ 📡-ს');
    showAirplayHint('reconnect');
    probeAll();
  }, 1500);
});
video.addEventListener('webkitendfullscreen', function () {
  apLog('fs_end');
  if (airplayFsAuto && isAirplaying()) {
    airplayFsAuto = false;
    airplayFsBlocked = true;
    hideAirplayHint();
  }
});

/* ── recovery: lock, sleep, expired signed URL ────────────────────────────
   Silk URLs are signed and expire; a long lock or a network blip leaves the
   element with a dead playlist. Instead of a frozen frame we re-resolve the
   source (fresh signature) and resume. */
var wasPlayingWhenHidden = false;
var resumeTimer = null;
var stalling = false;
var stallTimer = null;
function recoverPlayback(why) {
  if (current < 0) return;
  var token = ++switchToken;
  urlIndex = 0;
  resetNativeState();
  loadUrl(current, token, why || 'resume');
}
function armStall() {
  if (stallTimer) return;
  stallTimer = setTimeout(function () {
    stallTimer = null;
    if (!stalling || video.readyState >= 2 || document.hidden || isAirplaying()) {
      stalling = false;
      return;
    }
    stalling = false;
    showOsd('⟳ ტრანსლიაციის აღდგენა…');
    recoverPlayback('stall');
  }, 20000);
}
video.addEventListener('waiting', function () {
  if (IS_NATIVE) return; // Safari/iOS uses nativeWatchTick (non-destructive softReloadNative)
  stalling = true;
  armStall();
});
['playing', 'canplay', 'timeupdate'].forEach(function (ev) {
  video.addEventListener(ev, function () {
    stalling = false;
    if (stallTimer) { clearTimeout(stallTimer); stallTimer = null; }
  });
});
document.addEventListener('visibilitychange', function () {
  apLog('vis', { m: document.hidden ? 'h' : 'v' });
  if (document.hidden) {
    wasPlayingWhenHidden = !video.paused && !video.ended;
    releaseWakeLock();                    // hidden: release right away
    cancelProbes();                       // no radio while the screen is off
    flushApLog();                         // persist diagnostics before iOS suspends the page
    if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
    return;
  }
  /* back from lock / tab switch */
  syncWakeLock();
  if (wasPlayingWhenHidden) {
    if (video.paused) tryPlay();
    if (resumeTimer) clearTimeout(resumeTimer);
    var resumeToken = switchToken;
    resumeTimer = setTimeout(function () {
      resumeTimer = null;
      if (!wasPlayingWhenHidden) return;
      if (resumeToken !== switchToken) { wasPlayingWhenHidden = false; return; }
      if (isAirplaying()) {
        /* NEVER destroy the element while AirPlay is active: removeAttribute+load()
           ends the AVPlayer item and drops the Apple TV route. Decide softly. */
        var decision = GeoTVAirplay.recoveryDecision({
          hidden: document.hidden,
          airplay: true,
          paused: video.paused,
          readyState: video.readyState,
          error: video.error ? 1 : 0,
          stuckSec: 0
        });
        if (decision === 'soft_reload') {
          showOsd('⟳ სტრიმი აღდგება…');
          nativeFail(current, switchToken, 'resume', 'resume');
        } else if (decision === 'play') {
          tryPlay();
        }
      } else if (video.paused || video.readyState < 2 || video.error) {
        showOsd('⟳ ტრანსლაციის აღდგენა…');
        recoverPlayback('resume');
      }
      wasPlayingWhenHidden = false;
    }, 3000);
  }
  // AirPlay still selected but the remote session got paused → nudge it back
  if (isAirplaying() && video.paused) tryPlay();
  if (!bgAudioOn && Date.now() - lastProbeAt > 180000) probeAll();
});

window.addEventListener('offline', function () {
  apLog('net_offline');
  showOsd('⚠ ინტერნეტი გაითიშა');
});
window.addEventListener('pagehide', flushApLog);
window.addEventListener('online', function () {
  apLog('net_online');
  if (current < 0 || document.hidden) return;
  var onlineIdx = current;
  var onlineToken = switchToken;
  showOsd('⟳ ინტერნეტი დაბრუნდა — ვამოწმებ სტრიმს…');
  setTimeout(function () {
    if (current < 0 || document.hidden) return;
    if (current !== onlineIdx || switchToken !== onlineToken) return;
    if (video.error || (!video.paused && video.readyState < 2)) {
      if (IS_NATIVE) nativeFail(current, switchToken, 'online', 'network');
      else recoverPlayback('online');
    }
  }, 1500);
});

/* ── settings modal ──────────────────────────────────────────────────── */
var overlay = $('#overlay');
var modalReturnFocus = null;
var mMsgTimer = null;
function mMsg(text, cls) {
  var el = $('#mMsg');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'mmsg' + (cls ? ' ' + cls : '');
  if (mMsgTimer) { clearTimeout(mMsgTimer); mMsgTimer = null; }
  if (text) mMsgTimer = setTimeout(function () { el.textContent = ''; el.className = 'mmsg'; }, 4000);
}
function openModal(editIdx) {
  modalReturnFocus = (document.activeElement && typeof document.activeElement.focus === 'function')
    ? document.activeElement : null;
  overlay.classList.add('open');
  mMsg('');
  disarmReset();
  renderModalList(editIdx === undefined ? -1 : editIdx);
  if (editIdx === undefined || editIdx < 0) $('#addRow').focus();
}
function closeModal() {
  overlay.classList.remove('open');
  disarmReset();
  mMsg('');
  var back = modalReturnFocus;
  modalReturnFocus = null;
  if (back && back !== document.body && document.contains(back) && typeof back.focus === 'function') {
    try { back.focus(); } catch (e) {}
  } else if ($('#settingsBtn')) {
    try { $('#settingsBtn').focus(); } catch (e) {}
  }
}
function catOptions(sel) {
  return CATS.map(function (c) {
    return '<option value="' + escapeHtml(c) + '"' + (c === sel ? ' selected' : '') + '>' +
      escapeHtml(CAT_LABELS[c] || c) + '</option>';
  }).join('');
}
function modalRow(c, i, isNew) {
  var row = document.createElement('div');
  row.className = 'mrow';
  if (!isNew) row.dataset.orig = c.name;   // original name → keeps cat/note across rename
  row.innerHTML =
    '<span class="mnum">' + (i + 1) + '</span>' +
    '<div class="mfields">' +
      '<input type="text" maxlength="80" value="' + escapeHtml(c.name) + '" data-nm="' + i + '" placeholder="არხის სახელი" aria-label="არხის სახელი">' +
      '<input type="text" maxlength="1000" value="' + escapeHtml(c.urls.join(' | ')) + '" data-ur="' + i +
      '" placeholder="https://…/index.m3u8 (რამდენიმე: | -ით)" aria-label="HLS ბმული">' +
      '<input type="text" maxlength="1000" value="' + escapeHtml(c.vlcUrl || '') + '" data-vlc="' + i +
      '" placeholder="VLC ბმული (არასავალდებულო — mpegts ან CORS-გარეშე სტრიმი)" aria-label="VLC ბმული">' +
      '<select data-cat="' + i + '" aria-label="კატეგორია">' + catOptions(c.cat || 'გასართობი') + '</select>' +
    '</div>' +
    '<div class="macts">' +
      '<button type="button" class="mv" data-up="' + i + '" aria-label="ზემოთ გადატანა" title="ზემოთ">▲</button>' +
      '<button type="button" class="mv" data-down="' + i + '" aria-label="ქვემოთ გადატანა" title="ქვემოთ">▼</button>' +
      '<button type="button" class="del" data-del="' + i + '" aria-label="წაშლა" title="წაშლა">✕</button>' +
    '</div>';
  return row;
}
function renderModalList(editIdx) {
  var box = $('#mList');
  box.innerHTML = '';
  store.channels.forEach(function (c, i) { box.appendChild(modalRow(c, i)); });
  if (editIdx >= 0) {
    var target = box.querySelector('[data-ur="' + editIdx + '"]');
    if (target) {
      target.closest('.mrow').scrollIntoView({ block: 'nearest' });
      target.focus();
    }
  }
}
/* rows are aligned positionally on read, so data-* index attributes only affect labels/focus */
function renumberModal() {
  var rows = overlay.querySelectorAll('#mList .mrow');
  for (var i = 0; i < rows.length; i++) {
    rows[i].querySelector('.mnum').textContent = i + 1;
    var up = rows[i].querySelector('[data-up]');
    var dn = rows[i].querySelector('[data-down]');
    if (up) up.disabled = i === 0;
    if (dn) dn.disabled = i === rows.length - 1;
  }
}
function moveRow(row, dir) {
  if (!row) return;
  var box = $('#mList');
  var sib = dir < 0 ? row.previousElementSibling : row.nextElementSibling;
  if (!sib) return;
  if (dir < 0) box.insertBefore(row, sib);
  else box.insertBefore(sib, row);
  renumberModal();
  var btn = row.querySelector(dir < 0 ? '[data-up]' : '[data-down]');
  if (btn && !btn.disabled) btn.focus();
}
function collectModal() {
  var names = overlay.querySelectorAll('[data-nm]');
  var urls = overlay.querySelectorAll('[data-ur]');
  var vlcs = overlay.querySelectorAll('[data-vlc]');
  var cats = overlay.querySelectorAll('[data-cat]');
  var oldByName = {};
  store.channels.forEach(function (c) { oldByName[c.name] = c; }); // name-based: index shifts can't leak note/vlc
  var out = [];
  for (var i = 0; i < names.length; i++) {
    var nm = names[i].value.trim().slice(0, 80);
    var u = urls[i].value.trim();
    var v = vlcs[i] ? vlcs[i].value.trim().slice(0, 1000) : '';
    if (!nm || !u) continue;
    var list = u.split('|').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 20);
    if (!list.length) continue;
    var row = names[i].closest('.mrow');
    var orig = (row && row.dataset.orig) || '';
    var old = (orig && oldByName[orig]) || oldByName[nm] || {};
    var item = { name: nm, urls: list };
    var chosenCat = cats[i] ? cats[i].value : '';
    if (CATS.indexOf(chosenCat) !== -1) item.cat = chosenCat;
    else if (old.cat) item.cat = old.cat;
    else item.cat = CAT_MAP[nm] || 'გასართობი';
    if (old.note) item.note = old.note;
    if (v) item.vlcUrl = v;
    if (orig) item._orig = orig;     // transient: lets saveModal remap by the original name
    out.push(item);
  }
  return out;
}
$('#settingsBtn').addEventListener('click', function () { openModal(); });
$('#closeModal').addEventListener('click', closeModal);
overlay.addEventListener('click', function (e) {
  if (e.target === overlay) { closeModal(); return; }
  var t = e.target;
  if (t.dataset && t.dataset.up !== undefined) { moveRow(t.closest('.mrow'), -1); return; }
  if (t.dataset && t.dataset.down !== undefined) { moveRow(t.closest('.mrow'), 1); return; }
  if (t.dataset && t.dataset.del !== undefined) {
    var row = t.closest('.mrow');
    if (row) row.remove();
    renumberModal();
  }
});
$('#addRow').addEventListener('click', function () {
  var box = $('#mList');
  var defCat = (store.filter !== 'all' && store.filter !== 'fav' && CATS.indexOf(store.filter) !== -1) ? store.filter : 'გასართობი';
  var row = modalRow({ name: 'ახალი არხი', urls: [''], cat: defCat }, box.children.length, true);
  box.appendChild(row);
  renumberModal();
  row.scrollIntoView({ block: 'nearest' });
  row.querySelector('[data-ur]').focus();
});
$('#saveModal').addEventListener('click', function () {
  var data = collectModal();
  if (!data.length) {
    mMsg('მინიმუმ ერთი არხი უნდა დარჩეს — შეავსეთ სახელი და ბმული', 'err');
    return;
  }
  var seenNames = Object.create(null);
  var badName = '';
  var badUrl = '';
  for (var vi = 0; vi < data.length; vi++) {
    var chk = data[vi];
    if (Object.prototype.hasOwnProperty.call(seenNames, chk.name)) { badName = chk.name; break; }
    seenNames[chk.name] = true;
    for (var ui = 0; ui < chk.urls.length; ui++) {
      if (!(window.GeoTvStore && GeoTvStore.isValidUrl(chk.urls[ui]))) { badUrl = chk.urls[ui]; break; }
    }
    if (badUrl) break;
    if (chk.vlcUrl && !(window.GeoTvStore && GeoTvStore.isValidVlcUrl(chk.vlcUrl))) { badUrl = chk.vlcUrl; break; }
  }
  if (badName) { mMsg('არხის სახელი მეორდება: ' + badName, 'err'); return; }
  if (badUrl) { mMsg('არასწორი ბმული: ' + badUrl.slice(0, 60), 'err'); return; }
  // remap favorites/current by ORIGINAL channel name before indexes shift
  var favNames = store.favorites.map(function (f) { return store.channels[f] && store.channels[f].name; });
  var curName = store.channels[current] ? store.channels[current].name : '';
  store.channels = data;
  store.favorites = [];
  data.forEach(function (c, i) {
    if (favNames.indexOf(c.name) !== -1 || (c._orig && favNames.indexOf(c._orig) !== -1)) store.favorites.push(i);
  });
  var ni = data.findIndex(function (c) { return c.name === curName || c._orig === curName; });
  data.forEach(function (c) { delete c._orig; });
  current = ni === -1 ? Math.max(0, Math.min(current, data.length - 1)) : ni;
  saveState();
  renderList();
  probeAll();
  play(current, 'reload');
  closeModal();
});
var resetArmed = false;
var resetArmTimer = null;
function disarmReset() {
  resetArmed = false;
  if (resetArmTimer) { clearTimeout(resetArmTimer); resetArmTimer = null; }
  var b = $('#resetModal');
  if (b) { b.classList.remove('armed'); b.textContent = '↺ სტანდარტულზე დაბრუნება'; }
}
$('#resetModal').addEventListener('click', function () {
  if (!resetArmed) {
    resetArmed = true;
    this.classList.add('armed');
    this.textContent = 'ნამდვილად დავაბრუნოთ? დაჭირეთ ხელახლა';
    resetArmTimer = setTimeout(disarmReset, 3000);
    return;
  }
  disarmReset();
  store.channels = deepCopy(DEFAULT_CHANNELS);
  store.favorites = [];
  store.filter = 'all';
  searchQuery = '';
  if (chSearch) chSearch.value = '';
  syncFilterButtons();
  current = 0;
  saveState();
  renderList();
  probeAll();
  play(0, 'reset');
  closeModal();
});

/* export / import channel list as JSON (store-policy.js validates imports) */
function applyImported(res) {
  var curName = store.channels[current] ? store.channels[current].name : '';
  store.channels = res.channels;
  store.favorites = res.favorites.slice();
  var ni = store.channels.findIndex(function (c) { return c.name === curName; });
  current = ni === -1 ? 0 : ni;
  store.lastChannel = current;
  saveState();
  if (!EMBEDDED) renderList();
  probeAll();
  play(current, 'import');
  renderModalList(-1);
}
$('#exportBtn').addEventListener('click', function () {
  try {
    var blob = new Blob([JSON.stringify(plainStore(), null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'geotv-hub-channels.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    mMsg('ფაილი ჩამოიტვირთა ✓', 'ok');
  } catch (e) {
    mMsg('ექსპორტი ვერ შესრულდა', 'err');
  }
});
$('#importBtn').addEventListener('click', function () { $('#importFile').click(); });
var MAX_IMPORT_BYTES = 2 * 1024 * 1024;
$('#importFile').addEventListener('change', function () {
  var input = this;
  var file = input.files && input.files[0];
  if (!file) return;
  if (file.size > MAX_IMPORT_BYTES) {
    input.value = '';
    mMsg('ფაილი ძალიან დიდია — მაქსიმუმ 2 MB', 'err');
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    input.value = '';
    var res = window.GeoTvStore ? GeoTvStore.sanitizeImport(String(reader.result)) : null;
    if (!res) { mMsg('ფაილი არ არის ვალიდური არხების სია', 'err'); return; }
    applyImported(res);
    mMsg('არხები იმპორტირდა: ' + res.channels.length, 'ok');
  };
  reader.onerror = function () { input.value = ''; mMsg('ფაილის წაკითხვა ვერ მოხდა', 'err'); };
  reader.readAsText(file);
});

/* ── UI wiring ───────────────────────────────────────────────────────── */
$('#collapseBtn').addEventListener('click', toggleSidebar);
$('#expandBtn').addEventListener('click', toggleSidebar);
function syncFilterButtons() {
  document.querySelectorAll('.fbtn').forEach(function (x) {
    var on = x.dataset.f === store.filter;
    x.classList.toggle('on', on);
    x.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  /* keep the active chip visible in the scrollable mobile rubric row */
  var on = document.querySelector('.fbtn.on');
  var bar = document.querySelector('.filterbar');
  if (on && bar) {
    var r = on.getBoundingClientRect(), br = bar.getBoundingClientRect();
    if (r.left < br.left || r.right > br.right) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
}
function setFilter(f) {
  store.filter = f;
  saveState();
  syncFilterButtons();
  renderList();
  probeAll();   // the newly visible rows get their dots; skipped while hidden/AirPlay
}
document.querySelectorAll('.fbtn').forEach(function (b) {
  b.addEventListener('click', function () { setFilter(b.dataset.f); });
});
if (chSearch) {
  chSearch.addEventListener('input', function () {
    searchQuery = chSearch.value.trim().toLowerCase();
    renderList();
    if (searchProbeTimer) clearTimeout(searchProbeTimer);
    searchProbeTimer = setTimeout(function () {
      searchProbeTimer = null;
      probeAll();   // status dots for the rows that just became visible
    }, 450);
  });
}
$('#remoteBtn').addEventListener('click', function () { location.href = 'remote.html'; });
$('#fsBtn').addEventListener('click', toggleFullscreen);
$('#muteBtn').addEventListener('click', toggleMute);
$('#pipBtn').addEventListener('click', togglePiP);
if ($('#sheetAudio')) $('#sheetAudio').addEventListener('click', enterBgAudioMode);
if ($('#sheetSafari')) $('#sheetSafari').addEventListener('click', openInSafari);
if ($('#sheetClose')) $('#sheetClose').addEventListener('click', closeIosSheet);
var embedApBtn = $('#embedApBtn');
/* called synchronously from remote.html taps so the browser keeps the user
   gesture; works with any device target: AirPlay (Safari/iOS) or
   Remote Playback / Cast (Chrome/Android/Smart TV) */
window.__gtvRemoteConnect = function () {
  var canAirplay = IS_WEBKIT && video.webkitShowPlaybackTargetPicker;
  var canRemote = !!(video.remote && typeof video.remote.prompt === 'function');
  if (!canAirplay && !canRemote) {
    showOsd('მოწყობილობასთან დაკავშირება ამ ბრაუზერში მიუწვდომელია');
    return false;
  }
  ensureSound();
  if (video.paused) tryPlay();
  if (canAirplay) {
    try { video.webkitShowPlaybackTargetPicker(); return true; }
    catch (e) { showOsd('დაკავშირება: ჯერ დაიწყეთ დაკვრა'); return false; }
  }
  try {
    var p = video.remote.prompt();
    if (p && p.catch) p.catch(function () {});
    return true;
  } catch (e) {
    showOsd('მოწყობილობასთან დაკავშირება ვერ გაიხსნა');
    return false;
  }
};
if (embedApBtn) {
  embedApBtn.addEventListener('click', function () { window.__gtvRemoteConnect(); });
}
$('#reloadBtn').addEventListener('click', function () {
  if (current >= 0) play(current, 'select');
});
if ($('#apDiagBtn')) {
  $('#apDiagBtn').addEventListener('click', function () {
    closeModal();
    flushApLog();
    if (diagEl) diagEl.classList.add('open');
    renderDiag();
  });
  $('#apDiagCopy').addEventListener('click', function () {
    copyText((diagLogEl && diagLogEl.textContent) || '');
  });
  $('#apDiagClear').addEventListener('click', function () {
    apLogBuf = [];
    apLogDirty = false;
    if (apLogFlushTimer) { clearTimeout(apLogFlushTimer); apLogFlushTimer = null; }
    try { localStorage.removeItem(AP_LOG_KEY); } catch (e) {}
    renderDiag();
  });
  $('#apDiagClose').addEventListener('click', function () {
    if (diagEl) diagEl.classList.remove('open');
  });
}

chlist.addEventListener('click', function (e) {
  var star = e.target.closest('.star');
  if (star) { toggleFav(parseInt(star.dataset.star, 10)); return; }
  var ed = e.target.closest('.ch-edit');
  if (ed) { openModal(parseInt(ed.dataset.edit, 10)); return; }
  var row = e.target.closest('.ch');
  if (row) play(parseInt(row.dataset.idx, 10));
});
/* keyboard rows: Enter/Space plays the focused channel row */
chlist.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var row = e.target.closest('.ch');
  if (row && e.target === row) { e.preventDefault(); play(parseInt(row.dataset.idx, 10)); }
});

video.addEventListener('volumechange', function () {
  store.volume = video.volume;
  if (autoMuted && !video.muted) autoMuted = false; // user unmuted via native controls
  if (!autoMuted) store.muted = video.muted;        // never persist our own autoplay mute
  syncMuteBtn(); saveState();
});

centerMsg.addEventListener('click', function (e) {
  if (e.target && e.target.id === 'vlcUrlBox') { e.target.select(); return; }
  if (e.target && e.target.id === 'vlcCopy' && current >= 0 && store.channels[current].vlcUrl) {
    copyText(store.channels[current].vlcUrl);
  }
  if (e.target && e.target.id === 'bgReturnBtn') { exitBgAudio(true); }
});

/* ── mobile browser-zoom kill switch ─────────────────────────────────── */
/* touch-action:manipulation (CSS) stops double-tap zoom; iOS Safari also
   ignores user-scalable=no on iOS 10+, so pinch is blocked here explicitly.
   Desktop pinching/zooming is untouched (gesture* events are iOS-only). */
['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
  document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
});
document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });

/* ── lock-screen media controls (Media Session API) ──────────────────── */
function updateMediaSession(idx) {
  if (!('mediaSession' in navigator) || typeof window.MediaMetadata !== 'function') return;
  var c = store.channels[idx];
  if (!c) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: c.name,
      artist: 'GeoTV Hub',
      album: 'ქართული ტელეარხები',
      artwork: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
      ]
    });
  } catch (e) {}
}
function initMediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    var ms = navigator.mediaSession;
    if (typeof ms.setActionHandler !== 'function') return;
    var handlers = {
      previoustrack: function () { nextChannel(-1); },
      nexttrack: function () { nextChannel(1); },
      play: function () {
        if (bgAudioOn && bgAudio) {
          try { var p = bgAudio.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
        } else tryPlay();
      },
      pause: function () {
        try { if (bgAudioOn && bgAudio) bgAudio.pause(); else video.pause(); } catch (e) {}
      }
    };
    Object.keys(handlers).forEach(function (k) {
      try { ms.setActionHandler(k, handlers[k]); } catch (e) {}
    });
  } catch (e) {}
  video.addEventListener('play', function () {
    if (bgAudioOn) return;
    try { navigator.mediaSession.playbackState = 'playing'; } catch (e) {}
  });
  video.addEventListener('pause', function () {
    if (bgAudioOn) return;
    try { navigator.mediaSession.playbackState = 'paused'; } catch (e) {}
  });
}

/* ── service worker (offline app shell; never caches streams) ────────── */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;  // file:// has no SW scope
  var go = function () { navigator.serviceWorker.register('sw.js').catch(function () {}); };
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go);
}

/* ── boot ────────────────────────────────────────────────────────────── */
/* ?ch=<name> — set by the Safari hand-off from the Home Screen web app
   (its localStorage is isolated from Safari, so the channel travels in the URL) */
function queryChannelIdx() {
  var m = /[?&]ch=([^&]*)/.exec(location.search || '');
  if (!m) return -1;
  var name = '';
  try { name = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return -1; }
  if (!name) return -1;
  for (var i = 0; i < store.channels.length; i++) {
    if (store.channels[i].name === name) return i;
  }
  return -1;
}
function boot() {
  document.body.classList.toggle('collapsed', !!store.collapsed);
  syncCollapseBtn();
  syncFilterButtons();
  initMediaSession();
  registerServiceWorker();
  video.volume = typeof store.volume === 'number' ? store.volume : 1;
  video.muted = !!store.muted;
  autoMuted = false;
  syncMuteBtn();
  if (!EMBEDDED) renderList();
  var qIdx = queryChannelIdx();
  var start = qIdx >= 0 ? qIdx : Math.min(Math.max(store.lastChannel || 0, 0), store.channels.length - 1);
  if (qIdx >= 0) {
    try { if (window.history && history.replaceState) history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  play(start, 'boot');
  probeAll(true);
  startNativeWatch();
  /* 5 min (was 2) and only while visible & not AirPlaying — see probeAll */
  if (!EMBEDDED) window.setInterval(function () { probeAll(false); }, 300000);
  /* one-time icon legend — header glyphs are not self-explanatory on touch */
  try {
    if (!EMBEDDED && !localStorage.getItem('gtv_intro_v1')) {
      localStorage.setItem('gtv_intro_v1', '1');
      setTimeout(function () {
        showOsd('☰/◀ არხების პანელი · ⛶ სრული ეკრანი · 🔊 ხმა · 📡 AirPlay', 4200);
      }, 1600);
    }
  } catch (e) {}
  ['error', 'stalled', 'waiting', 'playing', 'pause', 'loadeddata', 'emptied', 'ended', 'abort'].forEach(function (ev) {
    video.addEventListener(ev, function () { apLog('v:' + ev); });
  });
  video.addEventListener('webkitbeginfullscreen', function () { apLog('fs_begin_evt'); });
  window.setInterval(function () {
    if (!document.hidden && (isAirplaying() || (diagEl && diagEl.classList.contains('open')))) apLog('hb');
  }, 5000);
  apLog('boot');
}
window.__geotv_ready = false;
try { boot(); window.__geotv_ready = true; } catch (e) {
  window.__geotv_boot_error = (e && e.stack) ? String(e.stack) : String(e);
}
