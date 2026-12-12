/* ValueVille MALL: motion system (vanilla JS, no libraries). */
(function () {
  /* 2. scroll reveal. "js" keeps content visible if this script never runs. */
  document.documentElement.classList.add('js');

  var SEL = '.v-head,.sh,.cat,.v-card,.v-step,.v-plan,.pc,.band,details.faq,.rv-g>*,.pil,.plan,.adc';
  var SKIP = '.drawer,.menu,.mega,.hd,.hero,.vmod-c';
  var io = null;

  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.style.transitionDelay = (n++ % 3 * 90) + 'ms';
        el.classList.add('m-in');
        io.unobserve(el);
        /* once revealed, hand the element back to its own hover styles */
        setTimeout(function () {
          el.classList.remove('m-rv', 'm-in');
          el.style.transitionDelay = '';
        }, 960);
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
  }

  function tag(root) {
    var list = [].slice.call(root.querySelectorAll(SEL));
    if (root.matches && root.matches(SEL)) list.unshift(root);
    list.forEach(function (el) {
      if (el.classList.contains('m-rv') || el.closest(SKIP)) return;
      el.classList.add('m-rv');
      if (io) io.observe(el);
      else el.classList.add('m-in'); /* no IntersectionObserver: show everything */
    });
  }

  tag(document);

  /* safety net (iOS Safari): never leave content invisible. Anything still hidden shortly
     after load, or when the page is shown from the back/forward cache, is revealed. */
  function revealAll() {
    var vh = window.innerHeight || 800;
    [].forEach.call(document.querySelectorAll('.m-rv'), function (el) {
      var r = el.getBoundingClientRect();
      /* only rescue what is on screen or too tall to ever trigger the observer */
      if (r.height < vh * 3 && (r.bottom < 0 || r.top > vh)) return;
      el.classList.remove('m-rv', 'm-in');
      el.style.transitionDelay = '';
    });
  }
  setTimeout(revealAll, 2500);
  window.addEventListener('pageshow', function (e) { if (e.persisted) revealAll(); });

  /* cards that store.js renders after load get the same reveal */
  if ('MutationObserver' in window) {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        [].forEach.call(m.addedNodes, function (n) {
          if (n.nodeType === 1) tag(n);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* 3. rotating headline word */
  var role = document.getElementById('role');
  if (role && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var words = ['home', 'shop', 'office'], i = 0;
    setInterval(function () {
      role.classList.add('out');
      setTimeout(function () {
        i = (i + 1) % words.length;
        role.textContent = words[i];
        role.classList.remove('out');
      }, 350);
    }, 2800);
  }
})();
