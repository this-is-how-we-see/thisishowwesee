// Service worker for the ski route pages only. It answers from the network first.
// If the network does not answer, it gives the copy that the "Save for offline use" button stored.
var CACHE = 'ski-routes-v1';
var PATHS = ["/skiroutes", "/craterlake", "/mountscott", "/bailey", "/thielsen", "/unionpeak", "/mcloughlin", "/brownmountain", "/mountashland", "/mountshasta", "/mounteddy"];
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (!PATHS.some(function (p) { return u.pathname === p || u.pathname.indexOf(p + '/') === 0; })) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    var alt = u.pathname.slice(-1) === '/' ? u.pathname.slice(0, -1) : u.pathname + '/';
    function stored() { return c.match(u.pathname).then(function (r) { return r || c.match(alt); }); }
    return fetch(e.request).then(function (r) {
      if (r.ok) { var copy = r.clone(); stored().then(function (old) { if (old) c.put(u.pathname, copy); }); }
      return r.ok ? r : stored().then(function (s) { return s || r; });
    }).catch(function () { return stored().then(function (s) { return s || Response.error(); }); });
  }));
});
