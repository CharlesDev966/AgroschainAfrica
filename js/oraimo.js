/* oraimo-style top strips: dismissible app bar + notice bar. Hidden inside the installed app. */
(function () {
  var K = 'vv-ora-dismissed', d = {};
  try {
    d = JSON.parse(sessionStorage.getItem(K) || '{}')
  } catch (e) {}
  function save() {
    try {
      sessionStorage.setItem(K, JSON.stringify(d))
    } catch (e) {}
  }
  var standalone = false;
  try {
    standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone
  } catch (e) {}
  function init() {
    [].slice.call(document.querySelectorAll('[data-ora-bar]')).forEach(function (b) {
      var id = b.getAttribute('data-ora-bar');
      if (d[id] || (id === 'app' && standalone)) {
        b.hidden = true;
        return
      }
      var x = b.querySelector('.ora-x');
      if (x) x.addEventListener('click', function () {
        b.hidden = true;
        d[id] = 1;
        save()
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* Top notice text is edited in Admin > Settings (store_settings key "top_note"). */
(function () {
  var CK = 'vv-top-note', U = 'https://asgboqvwrbeaeylexryt.supabase.co', K = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzZ2JvcXZ3cmJlYWV5bGV4cnl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyNDA3ODMsImV4cCI6MjEwNzgxNjc4M30.q4q--vjLHw4_8ykhpGrdJ6xLevT3Hg5VYxtOTTDMKd8';
  function apply(v) {
    if (!v) return;
    [].slice.call(document.querySelectorAll('[data-ora-bar="note"]')).forEach(function (bar) {
      var tx = bar.querySelector('.tx');
      if (!tx) return;
      if (v.on === false || (!v.b && !v.t)) { bar.style.display = 'none'; return }
      bar.style.display = '';
      tx.textContent = '';
      if (v.b) { var b = document.createElement('b'); b.textContent = v.b; tx.appendChild(b); tx.appendChild(document.createTextNode(' ')) }
      tx.appendChild(document.createTextNode(v.t || ''));
    });
  }
  function go() {
    try { apply(JSON.parse(localStorage.getItem(CK))) } catch (e) {}
    fetch(U + '/rest/v1/store_settings?select=value&key=eq.top_note', { headers: { apikey: K, Authorization: 'Bearer ' + K } })
      .then(function (r) { return r.ok ? r.json() : [] })
      .then(function (a) {
        var v = a && a[0] && a[0].value;
        if (!v) return;
        try { localStorage.setItem(CK, JSON.stringify(v)) } catch (e) {}
        apply(v);
      }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
