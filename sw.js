/* GeoTV Hub service worker — network-first for the same-origin app shell,
   cache fallback when offline or the network stalls. Stream URLs and analytics
   are never touched. */
var CACHE = 'geotv-shell-v3';
var NET_TIMEOUT = 5000;
var ASSETS = [
  './',
  './index.html',
  './remote.html',
  './style.css',
  './remote.css',
  './app.js',
  './remote.js',
  './airplay-policy.js',
  './remote-policy.js',
  './store-policy.js',
  './manifest.webmanifest',
  './remote.webmanifest',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
function networkWithTimeout(req) {
  return new Promise(function (resolve, reject) {
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      reject(new Error('network timeout'));
    }, NET_TIMEOUT);
    fetch(req).then(function (res) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(res);
    }, function (err) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(err);
    });
  });
}
function cacheFallback(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    if (req.mode === 'navigate') {
      return caches.match('./index.html').then(function (shell) {
        return shell || Response.error();
      });
    }
    return Response.error();
  });
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;            // streams, Silk API — untouched
  if (url.pathname.indexOf('/_vercel/') === 0) return;        // Vercel analytics — untouched
  e.respondWith(
    networkWithTimeout(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        var key = url.origin + url.pathname;            // strip ?query so cache keys stay unique
        caches.open(CACHE).then(function (c) { c.put(key, copy); }).catch(function () {});
        return res;
      }
      if (res && !res.ok) {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate' && res.status >= 500) {
            return caches.match('./index.html').then(function (shell) { return shell || res; });
          }
          return res;
        });
      }
      return res;
    }).catch(function () {
      return cacheFallback(req);
    })
  );
});
