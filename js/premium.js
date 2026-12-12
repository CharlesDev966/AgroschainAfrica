/* ValueVille premium layer: mobile search toggle and active nav link. */
(function () {
  var q = function (s) {
    return document.querySelector(s)
  };
  window.vvSrch = function () {
    var f = q('.hd .search'), i = q('#q');
    if (!f) return;
    f.classList.toggle('open');
    if (f.classList.contains('open') && i) i.focus()
  };
  document.addEventListener('click', function (e) {
    if (e.target.closest('.hd .search') || e.target.closest('.sbtn')) return;
    var f = q('.hd .search');
    if (f) f.classList.remove('open')
  });
  var p = location.pathname.replace(/\/$/, '').replace(/\.html$/, '') || '/';
  [].forEach.call(document.querySelectorAll('.mainnav a'), function (a) {
    var h = a.getAttribute('href');
    if (h === p || (h !== '/' && p.indexOf(h) === 0)) a.classList.add('on')
  });
})();
