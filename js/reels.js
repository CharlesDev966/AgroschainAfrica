/* Loved by customers: reels from the site_reels table. Hidden until at least one reel is active. */
(function () {
  var sec = document.getElementById('reels');
  if (!sec || typeof rest !== 'function' || typeof SUPA_URL === 'undefined' || !SUPA_URL) return;
  var BASE = (typeof SUPA_DIRECT !== 'undefined' ? SUPA_DIRECT : SUPA_URL) + '/storage/v1/object/public/site-media/';
  var fmt = function (s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) };
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var L = [];
  function chip(r) {
    var p = r.product_id && typeof P === 'function' ? P(r.product_id) : null;
    return p ? '<a class="rl-pr" href="' + E(purl(r.product_id)) + '" onclick="event.stopPropagation()"><small>' + E(p.name) + '</small><b>' + naira(p.price) + '</b></a>' : ''
  }
  function draw() {
    var cards = L.map(function (r, i) {
      var v = r.kind == 'video', src = BASE + E(r.media_path);
      return '<div class="rl" role="button" tabindex="0" data-i="' + i + '" aria-label="Open customer ' + (v ? 'video' : 'photo') + '">'
        + (v ? '<video src="' + src + '#t=0.1" preload="metadata" muted playsinline></video>' : '<img src="' + src + '" alt="" loading="lazy">')
        + '<div class="rl-top"><span class="rl-av">' + E((r.buyer || 'V')[0].toUpperCase()) + '</span><span class="rl-nm">' + E(r.buyer || 'ValueVille MALL') + '</span>' + (v ? '<span class="rl-dur" hidden></span>' : '') + '</div>'
        + (v ? '<span class="rl-play"></span>' : '')
        + '<div class="rl-bot">' + (r.caption ? '<span class="rl-cap">' + E(r.caption) + '</span>' : '') + chip(r) + '</div></div>'
    }).join('');
    sec.querySelector('.rl-row').innerHTML = cards + '<a class="rl-share" href="/contact"><i>📷</i><b>Share your post</b><span>Bought from us? Send your photo or video and we may feature it here.</span></a>';
    [].forEach.call(sec.querySelectorAll('.rl video'), function (v) {
      v.addEventListener('loadedmetadata', function () { var d = v.parentNode.querySelector('.rl-dur'); if (d && isFinite(v.duration)) { d.textContent = fmt(v.duration); d.hidden = false } })
    });
    sec.hidden = false
  }
  function open(i) {
    var r = L[i], v = r.kind == 'video', src = BASE + E(r.media_path), p = r.product_id && typeof P === 'function' ? P(r.product_id) : null, m = document.createElement('div');
    m.className = 'rl-md';
    m.innerHTML = '<div><button class="rl-x" aria-label="Close">×</button>' + (v ? '<video src="' + src + '" controls autoplay playsinline></video>' : '<img src="' + src + '" alt="">')
      + (r.caption ? '<p>' + E(r.caption) + '</p>' : '') + (p ? '<a href="' + E(purl(r.product_id)) + '">View ' + E(p.name) + ' · ' + naira(p.price) + '</a>' : '') + '</div>';
    var close = function () { m.remove(); document.removeEventListener('keydown', k) }, k = function (e) { if (e.key == 'Escape') close() };
    m.onclick = function (e) { if (e.target == m || e.target.className == 'rl-x') close() };
    document.addEventListener('keydown', k);
    document.body.appendChild(m)
  }
  sec.addEventListener('click', function (e) { var c = e.target.closest('.rl'); if (c) open(+c.dataset.i) });
  sec.addEventListener('keydown', function (e) { if ((e.key == 'Enter' || e.key == ' ') && e.target.classList.contains('rl')) { e.preventDefault(); open(+e.target.dataset.i) } });
  Promise.race([window._dbp || Promise.resolve(), new Promise(function (r) { setTimeout(r, 6000) })]).then(function () {
    return rest('site_reels?select=*&active=eq.true&order=sort.asc,created_at.desc&limit=12', { headers: { Authorization: 'Bearer ' + SUPA_KEY } })
  }).then(function (r) { if (r && r.length) { L = r; draw() } }).catch(function () {})
})();
