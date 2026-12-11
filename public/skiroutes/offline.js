// Offline save for the ski route pages. The button stores every file of the page in the browser cache,
// and /ski-sw.js serves the stored copy when the network does not answer.
(function () {
  var CACHE = 'ski-routes-v1';
  var box = document.querySelector('.offline'); if (!box) return;
  var btn = box.querySelector('button'), out = box.querySelector('span'), label = btn.textContent;
  if (!('serviceWorker' in navigator) || !window.caches) { btn.disabled = true; out.textContent = 'This browser cannot save pages for offline use.'; return; }
  navigator.serviceWorker.register('/ski-sw.js').catch(function () {});
  var lists = box.getAttribute('data-lists').split(' ');
  function urls() {
    return Promise.all(lists.map(function (u) { return fetch(u).then(function (r) { return r.json(); }); }))
      .then(function (a) { return [].concat.apply(['/skiroutes/offline.js'], a); });
  }
  function check() {
    urls().then(function (us) {
      return caches.open(CACHE).then(function (c) { return Promise.all(us.map(function (u) { return c.match(u); })); })
        .then(function (m) { if (m.every(Boolean)) { out.textContent = 'Saved on this device. ' + us.length + ' files.'; btn.textContent = 'Save again'; } });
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
          out.textContent = bad ? (bad + ' of ' + us.length + ' files did not save. Try again with a better connection.') : ('Saved on this device. ' + us.length + ' files.');
          btn.textContent = bad ? label : 'Save again';
        });
      });
    }).catch(function () { out.textContent = 'The save did not work. Try again with a connection.'; })
      .then(function () { btn.disabled = false; });
  });
  check();
})();
