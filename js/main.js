(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- mobile nav ---- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---- generic carousel: items, prev, next, counter ---- */
  function carousel(root, itemSel, opts) {
    var items = Array.prototype.slice.call(root.querySelectorAll(itemSel));
    if (items.length < 2) return;
    var i = 0, timer = null;
    var prev = root.querySelector('[data-prev]');
    var next = root.querySelector('[data-next]');
    var cur = root.querySelector('[data-cur]');
    function show(n) {
      i = (n + items.length) % items.length;
      items.forEach(function (el, k) {
        var on = k === i;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (opts.inert) { if (on) el.removeAttribute('inert'); else el.setAttribute('inert', ''); }
      });
      if (cur) cur.textContent = i + 1;
    }
    function play() {
      if (!opts.auto || reduce) return;
      stop();
      timer = setInterval(function () { show(i + 1); }, opts.auto);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    if (prev) prev.addEventListener('click', function () { show(i - 1); play(); });
    if (next) next.addEventListener('click', function () { show(i + 1); play(); });
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', play);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', play);
    show(0); play();
    root.classList.add('js-ready');
  }
  var hero = document.querySelector('[data-hero]');
  if (hero) carousel(hero, '.slide', { auto: 6500, inert: true });
  var voices = document.querySelector('[data-voices]');
  if (voices) carousel(voices, '.voice', { inert: true });

  /* ---- product thumbnails ---- */
  document.querySelectorAll('[data-product]').forEach(function (art) {
    var main = art.querySelector('[data-main]');
    if (!main) return;
    var img = main.querySelector('img');
    art.querySelectorAll('[data-thumb]').forEach(function (b) {
      b.addEventListener('click', function () {
        img.src = b.dataset.thumb;
        img.alt = b.dataset.alt || img.alt;
        main.dataset.full = b.dataset.full;
        art.querySelectorAll('[data-thumb]').forEach(function (o) { o.setAttribute('aria-current', 'false'); });
        b.setAttribute('aria-current', 'true');
      });
    });
  });

  /* ---- product index scroll-spy ---- */
  var idx = document.querySelectorAll('.index a');
  if (idx.length && 'IntersectionObserver' in window) {
    var map = {};
    idx.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          idx.forEach(function (a) { a.classList.remove('is-current'); });
          var a = map[e.target.id];
          if (a) { a.classList.add('is-current'); a.scrollIntoView({ block: 'nearest' }); }
        }
      });
    }, { rootMargin: '-15% 0px -70% 0px' });
    document.querySelectorAll('[data-product]').forEach(function (p) { io.observe(p); });
  }

  /* ---- lightbox ---- */
  var dlg = document.getElementById('lightbox');
  if (dlg && dlg.showModal) {
    var lbImg = dlg.querySelector('img'), lbCap = dlg.querySelector('.lb-cap');
    var group = [], gi = 0;
    function lbShow(n) {
      gi = (n + group.length) % group.length;
      var el = group[gi];
      lbImg.src = el.dataset.full || el.getAttribute('href');
      lbImg.alt = el.dataset.cap || '';
      lbCap.textContent = el.dataset.cap || '';
    }
    function collect(el) {
      if (el.hasAttribute('data-main')) {
        var th = Array.prototype.slice.call(el.closest('[data-product]').querySelectorAll('[data-thumb]'));
        return th.length ? th : [el];
      }
      var g = el.dataset.group;
      var all = Array.prototype.slice.call(document.querySelectorAll('[data-lb]'));
      return all.filter(function (x) { return x.dataset.group === g && !x.hidden; });
    }
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-lb]');
      if (!el || el.classList.contains('shot--art')) return;
      e.preventDefault();
      group = collect(el);
      gi = Math.max(0, group.indexOf(el));
      if (el.hasAttribute('data-main')) {
        group.forEach(function (t, k) { if (t.dataset.full === el.dataset.full) gi = k; });
      }
      lbShow(gi);
      dlg.showModal();
    });
    dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('.lb-prev').addEventListener('click', function () { lbShow(gi - 1); });
    dlg.querySelector('.lb-next').addEventListener('click', function () { lbShow(gi + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('lb-inner')) dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') lbShow(gi - 1);
      if (e.key === 'ArrowRight') lbShow(gi + 1);
    });
  }

  /* ---- gallery filter ---- */
  var filters = document.querySelector('[data-filters]');
  if (filters) {
    var tiles = document.querySelectorAll('[data-cat]');
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      filters.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      var cat = b.dataset.filter;
      tiles.forEach(function (t) { t.hidden = !(cat === 'all' || t.dataset.cat === cat); });
    });
  }

  /* ---- contact form: opens the visitor's email app ---- */
  var form = document.getElementById('enquiry');
  if (form) {
    var qs = new URLSearchParams(location.search), p = qs.get('product');
    if (p) form.elements.message.value = 'I would like to know more about: ' + p + '\n\n';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var f = form.elements;
      var body = 'Name: ' + f.name.value + '\nEmail: ' + f.email.value + '\nMobile: ' + f.mobile.value + '\n\n' + f.message.value;
      location.href = 'mailto:jayaraj.a@gdembsolutions.com?cc=gdembsolutions@gmail.com&subject=' +
        encodeURIComponent('Website enquiry from ' + f.name.value) + '&body=' + encodeURIComponent(body);
    });
  }
})();

// About page: reveal content gently as it enters the viewport.
(() => {
  const items = document.querySelectorAll('[data-reveal]');
  if (!items.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(item => item.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  items.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 3, 2) * 90}ms`;
    observer.observe(item);
  });
})();

// Home page: scroll-reveal for the upgraded About / Products sections.
(() => {
  const els = document.querySelectorAll('.rv');
  if (!els.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(el => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => io.observe(el));
})();
