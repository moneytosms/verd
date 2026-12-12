// Shared by every page: the bar, copy buttons, and "where am I" in the bar and the table of contents.
(function () {
  var bar = document.getElementById('bar');
  function each(sel, fn) { [].forEach.call(document.querySelectorAll(sel), fn) }
  function clip(text, btn, done) {
    var old = btn.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
      function () { btn.textContent = 'Copied'; if (done) done(); setTimeout(function () { btn.textContent = old }, 1500) },
      function () { btn.textContent = 'Select + copy'; setTimeout(function () { btn.textContent = old }, 2000) });
  }

  // the bar steps aside on the way down, returns on the way up, and shows how far you are
  var last = 0, prog = bar.querySelector('.prog');
  addEventListener('scroll', function () {
    var y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    if (!bar.classList.contains('open')) bar.classList.toggle('away', y > last && y > 400);
    last = y; prog.style.setProperty('--p', max > 0 ? y / max : 0);
  }, { passive: true });
  var burger = bar.querySelector('.burger');
  function menu(open) { bar.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.textContent = open ? 'Close' : 'Menu'; document.body.style.overflow = open ? 'hidden' : '' }
  burger.onclick = function () { menu(!bar.classList.contains('open')); if (bar.classList.contains('open')) bar.querySelector('.links a').focus() };
  each('.bar .links a', function (a, n) { a.style.setProperty('--n', n); a.addEventListener('click', function () { menu(false) }) });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && bar.classList.contains('open')) { menu(false); burger.focus() } });

  addEventListener('resize', function () { if (innerWidth > 820 && bar.classList.contains('open')) menu(false) });
  // copy: any [data-copy] button, and every code block in the docs
  each('[data-copy]', function (b) {
    b.onclick = function () { var box = b.parentNode; clip(b.dataset.copy, b, function () { box.classList.add('ok'); setTimeout(function () { box.classList.remove('ok') }, 1500) }) };
  });
  each('.prose pre', function (p) {
    var b = document.createElement('button'); b.className = 'copy'; b.textContent = 'Copy';
    b.onclick = function () { clip(p.querySelector('code').textContent, b) }; p.appendChild(b);
  });

  var filter = document.getElementById('filter');
  if (filter) {
    filter.parentElement.hidden = false;
    filter.oninput = function () {
      var query = filter.value.trim().toLowerCase(), count = 0;
      each('.docgrid a', function (link) {
        link.hidden = !link.textContent.toLowerCase().includes(query);
        if (!link.hidden) count++;
      });
      filter.parentElement.querySelector('output').textContent = count ? count + (count === 1 ? ' chapter' : ' chapters') : 'No matches. Try a shorter search.';
    };
    filter.oninput();
  }
  if (!('IntersectionObserver' in window)) return;

  // where am I: links that point at something on this page follow the scroll
  var spy = {};
  each('.bar .links a[href*="#"],.toc a', function (a) {
    var id = decodeURIComponent(a.hash.slice(1)), t = id && a.pathname === location.pathname && document.getElementById(id);
    if (t) spy[id] = { a: a, t: t };
  });
  var ids = Object.keys(spy);
  if (ids.length) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        ids.forEach(function (id) { spy[id].a.classList.toggle('on', spy[id].t === e.target) });
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    ids.forEach(function (id) { so.observe(spy[id].t) });
  }
})();
