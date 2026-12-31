(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GeoTvStore = factory();
})(this, function () {
  'use strict';
  /* Validate channel lists from imports and localStorage (Settings → ექსპორტი/იმპორტი,
     app boot). Returns a normalized object or null when no valid channel remains. */
  var MAX_CHANNELS = 200;
  var MAX_URLS = 20;
  var MAX_FAV_SCAN = MAX_CHANNELS * 20;
  var URL_RE = /^(?:https?:\/\/\S+|silk:[a-z0-9_]+)$/i;
  var VLC_RE = /^https?:\/\/\S+$/i;

  function hasOwn(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  function cleanStr(v, max) {
    return typeof v === 'string' ? v.trim().slice(0, max) : '';
  }
  function normalizeUrl(v) {
    var s = cleanStr(v, 1000);
    if (!s) return '';
    if (/^silk:/i.test(s)) s = 'silk:' + s.slice(5).toLowerCase();
    return s;
  }
  function cleanUrls(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length && out.length < MAX_URLS; i++) {
      var s = normalizeUrl(list[i]);
      if (s && URL_RE.test(s) && out.indexOf(s) === -1) out.push(s);
    }
    return out;
  }
  function cleanChannel(c) {
    var item = { name: cleanStr(c.name, 80), urls: cleanUrls(c.urls) };
    var cat = cleanStr(c.cat, 40);
    if (cat) item.cat = cat;
    var note = cleanStr(c.note, 200);
    if (note) item.note = note;
    var vlc = cleanStr(c.vlcUrl, 1000);
    if (vlc && VLC_RE.test(vlc)) item.vlcUrl = vlc;
    return item;
  }
  function cleanChannels(list, limit) {
    var channels = [];
    var seen = Object.create(null);
    var origToNew = Object.create(null);
    for (var i = 0; i < list.length && (limit === undefined || channels.length < limit); i++) {
      var c = list[i];
      if (!c || typeof c !== 'object') continue;
      var item = cleanChannel(c);
      if (!item.name || !item.urls.length || hasOwn(seen, item.name)) continue;
      seen[item.name] = true;
      origToNew[i] = channels.length;
      channels.push(item);
    }
    return { channels: channels, seen: seen, origToNew: origToNew };
  }
  function cleanFavorites(list, origToNew, channels, seen) {
    var favorites = [];
    if (!Array.isArray(list)) return favorites;
    var n = Math.min(list.length, MAX_FAV_SCAN);
    for (var j = 0; j < n; j++) {
      var f = list[j];
      var idx = -1;
      if (typeof f === 'number' && Math.floor(f) === f && hasOwn(origToNew, f)) {
        idx = origToNew[f];
      } else if (typeof f === 'string' && hasOwn(seen, f)) {
        idx = channels.findIndex(function (ch) { return ch.name === f; });
      }
      if (idx >= 0 && favorites.indexOf(idx) === -1) favorites.push(idx);
    }
    return favorites;
  }
  function sanitizeImport(input) {
    var data = input;
    if (typeof input === 'string') {
      try { data = JSON.parse(input); } catch (e) { return null; }
    }
    if (!data || typeof data !== 'object' || !Array.isArray(data.channels)) return null;
    var cleaned = cleanChannels(data.channels, MAX_CHANNELS);
    if (!cleaned.channels.length) return null;
    return {
      channels: cleaned.channels,
      favorites: cleanFavorites(data.favorites, cleaned.origToNew, cleaned.channels, cleaned.seen)
    };
  }
  /* Stored-state sanitizer: keeps every valid channel (no import cap), drops corrupt
     rows, remaps favorites/lastChannel by name/index and clamps scalar settings. */
  function sanitizeStored(input) {
    var data = input;
    if (typeof input === 'string') {
      try { data = JSON.parse(input); } catch (e) { return null; }
    }
    if (!data || typeof data !== 'object' || !Array.isArray(data.channels)) return null;
    var cleaned = cleanChannels(data.channels);
    if (!cleaned.channels.length) return null;
    var lastChannel = 0;
    var lc = data.lastChannel;
    if (typeof lc === 'number' && Math.floor(lc) === lc && lc >= 0 && lc < data.channels.length) {
      var old = data.channels[lc];
      var nm = old && typeof old === 'object' ? cleanStr(old.name, 80) : '';
      if (nm && hasOwn(cleaned.seen, nm)) {
        lastChannel = cleaned.channels.findIndex(function (ch) { return ch.name === nm; });
        if (lastChannel < 0) lastChannel = 0;
      } else if (hasOwn(cleaned.origToNew, lc)) {
        lastChannel = cleaned.origToNew[lc];
      }
    }
    var volume = (typeof data.volume === 'number' && isFinite(data.volume))
      ? Math.min(1, Math.max(0, data.volume)) : 1;
    var version = 0;
    if (typeof data.version === 'number' && isFinite(data.version)) version = data.version;
    else if (typeof data.version === 'string' && data.version.trim() !== '' && !isNaN(Number(data.version))) {
      version = Number(data.version);
    }
    return {
      channels: cleaned.channels,
      favorites: cleanFavorites(data.favorites, cleaned.origToNew, cleaned.channels, cleaned.seen),
      lastChannel: lastChannel,
      volume: volume,
      muted: !!data.muted,
      collapsed: !!data.collapsed,
      filter: typeof data.filter === 'string' ? data.filter : 'all',
      version: version
    };
  }
  function isValidUrl(v) {
    var s = typeof v === 'string' ? v.trim() : '';
    if (!s) return false;
    if (/^silk:/i.test(s)) s = 'silk:' + s.slice(5).toLowerCase();
    return URL_RE.test(s);
  }
  function isValidVlcUrl(v) {
    var s = typeof v === 'string' ? v.trim() : '';
    return !s || VLC_RE.test(s);
  }
  return {
    sanitizeImport: sanitizeImport,
    sanitizeStored: sanitizeStored,
    isValidUrl: isValidUrl,
    isValidVlcUrl: isValidVlcUrl,
    MAX_CHANNELS: MAX_CHANNELS,
    MAX_URLS: MAX_URLS
  };
});
