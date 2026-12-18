(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GeoTvStore = factory();
})(this, function () {
  'use strict';
  /* Validate an exported/imported channel list JSON (Settings → ექსპორტი/იმპორტი).
     Accepts a JSON string or object; returns { channels, favorites } or null. */
  var MAX_CHANNELS = 200;
  var URL_RE = /^(https?:\/\/\S+|silk:[a-z0-9_]+)$/i;
  var VLC_RE = /^https?:\/\/\S+$/i;

  function cleanStr(v, max) {
    return typeof v === 'string' ? v.trim().slice(0, max) : '';
  }
  function cleanUrls(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var s = cleanStr(list[i], 1000);
      if (s && URL_RE.test(s) && out.indexOf(s) === -1) out.push(s);
    }
    return out;
  }
  function sanitizeImport(input) {
    var data = input;
    if (typeof input === 'string') {
      try { data = JSON.parse(input); } catch (e) { return null; }
    }
    if (!data || typeof data !== 'object' || !Array.isArray(data.channels)) return null;
    var channels = [];
    var seen = {};
    var origToNew = {};
    for (var i = 0; i < data.channels.length && channels.length < MAX_CHANNELS; i++) {
      var c = data.channels[i];
      if (!c || typeof c !== 'object') continue;
      var name = cleanStr(c.name, 80);
      var urls = cleanUrls(c.urls);
      if (!name || !urls.length || seen[name]) continue;
      seen[name] = true;
      var item = { name: name, urls: urls };
      var cat = cleanStr(c.cat, 40);
      if (cat) item.cat = cat;
      var note = cleanStr(c.note, 200);
      if (note) item.note = note;
      var vlc = cleanStr(c.vlcUrl, 1000);
      if (vlc && VLC_RE.test(vlc)) item.vlcUrl = vlc;
      origToNew[i] = channels.length;
      channels.push(item);
    }
    if (!channels.length) return null;
    var favorites = [];
    if (Array.isArray(data.favorites)) {
      for (var j = 0; j < data.favorites.length; j++) {
        var f = data.favorites[j];
        var idx = -1;
        if (typeof f === 'number' && Math.floor(f) === f && origToNew[f] !== undefined) {
          idx = origToNew[f];
        } else if (typeof f === 'string' && seen[f]) {
          idx = channels.findIndex(function (ch) { return ch.name === f; });
        }
        if (idx >= 0 && favorites.indexOf(idx) === -1) favorites.push(idx);
      }
    }
    return { channels: channels, favorites: favorites };
  }
  return { sanitizeImport: sanitizeImport, MAX_CHANNELS: MAX_CHANNELS };
});
