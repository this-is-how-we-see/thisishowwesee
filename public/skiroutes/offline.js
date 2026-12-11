// Offline save for the ski route pages. Each button stores every file of one page in the browser cache,
// and /ski-sw.js serves the stored copy when the network does not answer.
// The save time is kept in localStorage, so each page shows how old its saved copy is.
(function () {
  var CACHE = 'ski-routes-v1', DAY = 864e5;
  var boxes = [].slice.call(document.querySelectorAll('.offline')); if (!boxes.length) return;
  var ok = ('serviceWorker' in navigator) && window.caches;
  if (ok) navigator.serviceWorker.register('/ski-sw.js').catch(function () {});
  function day(t) { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function getT(k) { try { return +localStorage.getItem('ski-saved:' + k) || 0; } catch (e) { return 0; } }
  function setT(k) { try { localStorage.setItem('ski-saved:' + k, Date.now()); } catch (e) {} }
  boxes.forEach(function (box) {
    var btn = box.querySelector('button'), out = box.querySelector('span'), label = btn.textContent;
    if (!ok) { btn.disabled = true; out.textContent = 'This browser cannot save pages for offline use.'; return; }
    var lists = box.getAttribute('data-lists').split(' '), key = box.getAttribute('data-key') || lists[lists.length - 1];
    var built = Date.parse(box.getAttribute('data-built') || '') || 0;
    function urls() {
      return Promise.all(lists.map(function (u) { return fetch(u).then(function (r) { return r.json(); }); }))
        .then(function (a) { return [].concat.apply(['/skiroutes/offline.js'], a); });
    }
    function saved(n) {
      var t = getT(key), age = t ? Math.floor((Date.now() - t) / DAY) : 0, s = 'Saved on this device';
      box.classList.remove('old');
      if (t) s += ' on ' + day(t) + (age > 0 ? ', ' + age + (age === 1 ? ' day ago' : ' days ago') : '');
      s += '. ' + n + ' files.';
      if (t && built > t) { s += ' The page changed on ' + day(built) + '. Save it again.'; box.classList.add('old'); }
      else if (age >= 7) { s += ' Save it again before the trip.'; box.classList.add('old'); }
      out.textContent = s; btn.textContent = 'Save again';
    }
    function check() {
      urls().then(function (us) {
        return caches.open(CACHE).then(function (c) { return Promise.all(us.map(function (u) { return c.match(u); })); })
          .then(function (m) { if (m.every(Boolean)) saved(us.length); });
      }).catch(function () {});
    }
    btn.addEventListener('click', function () {
      btn.disabled = true; out.textContent = 'Getting the file list.';
      urls().then(function (us) {
        return caches.open(CACHE).then(function (c) {
          var done = 0, bad = 0, i = 0;
          function next() {
            if (i >= us.length) return Promise.resolve();
            var u = us[i++];
            return fetch(u, { cache: 'reload' }).then(function (r) { if (!r.ok) throw 0; return c.put(u, r); })
              .catch(function () { bad++; })
              .then(function () { done++; out.textContent = 'Saved ' + done + ' of ' + us.length + ' files.'; return next(); });
          }
          return Promise.all([next(), next(), next(), next()]).then(function () {
            if (bad) { out.textContent = bad + ' of ' + us.length + ' files did not save. Try again with a better connection.'; btn.textContent = label; }
            else { setT(key); saved(us.length); }
          });
        });
      }).catch(function () { out.textContent = 'The save did not work. Try again with a connection.'; })
        .then(function () { btn.disabled = false; });
    });
    check();
  });
})();
