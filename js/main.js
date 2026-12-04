/* Insadong Spa & Sauna — shared behaviour (vanilla JS) */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  // Indicative rates only — edit here. 1 KRW = x
  var RATES = { KRW: 1, USD: 0.00072, JPY: 0.108, CNY: 0.0052 };
  var SYM = { KRW: '₩', USD: '$', JPY: 'JP¥', CNY: 'CN¥' };
  var state = { cur: 'KRW', pay: 'cash' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  try { var sv = JSON.parse(localStorage.getItem('insadong') || '{}'); if (Object.prototype.hasOwnProperty.call(RATES, sv.cur)) state.cur = sv.cur; if (sv.pay === 'card' || sv.pay === 'cash') state.pay = sv.pay; } catch (e) {}

  function fmt(krw) {
    var v = krw * RATES[state.cur], s;
    if (state.cur === 'USD') s = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    else if (state.cur === 'CNY') s = v.toLocaleString('en-US', { maximumFractionDigits: v < 100 ? 1 : 0 });
    else s = Math.round(v).toLocaleString('en-US');
    return SYM[state.cur] + s;
  }
  function withVat(krw, on) { return on && state.pay === 'card' ? Math.round(krw * 1.1) : krw; }

  function render() {
    document.body.classList.toggle('card-mode', state.pay === 'card');
    $$('[data-krw]:not(input)').forEach(function (el) { el.textContent = fmt(withVat(+el.dataset.krw, 'vat' in el.dataset)); });
    $$('[data-pay]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.pay === state.pay); });
    $$('.cur').forEach(function (s) { s.value = state.cur; });
    calc();
    try { localStorage.setItem('insadong', JSON.stringify(state)); } catch (e) {}
  }

  // Cash/Card + currency controls (any number of toolbars per page)
  $$('.cur').forEach(function (s) { s.addEventListener('change', function () { state.cur = s.value; render(); }); });
  $$('[data-pay]').forEach(function (b) { b.addEventListener('click', function () { state.pay = b.dataset.pay; render(); }); });

  // Mobile menu
  var head = $('.site-head'), mb = $('.menu-btn'), nav = $('.bar nav'), cta = $('.bar > .btn');
  if (mb && nav) {
    if (!nav.id) nav.id = 'site-nav';
    mb.setAttribute('aria-controls', nav.id);
    mb.setAttribute('aria-expanded', 'false');
    if (cta && !$('.nav-cta', nav)) {
      var navCta = cta.cloneNode(true);
      navCta.className = 'btn nav-cta';
      nav.appendChild(navCta);
    }
    var norm = function (p) { return p.toLowerCase().replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/(.)\/$/, '$1'); };
    var here = norm(location.pathname);
    $$('a', nav).forEach(function (a) {
      if (!a.classList.contains('nav-cta') && !a.hasAttribute('aria-current')) {
        try { if (norm(new URL(a.href, location.href).pathname) === here) a.setAttribute('aria-current', 'page'); } catch (e) {}
      }
    });
    function setMenu(open) {
      nav.classList.toggle('open', open);
      if (head) head.classList.toggle('menu-open', open);
      document.body.classList.toggle('nav-open', open);
      mb.setAttribute('aria-expanded', String(open));
    }
    mb.addEventListener('click', function () {
      setMenu(!nav.classList.contains('open'));
    });
    $$('a', nav).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        setMenu(false);
        mb.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && head && !head.contains(e.target)) {
        setMenu(false);
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && nav.classList.contains('open')) setMenu(false);
    });
  }

  // Plan My Visit calculator (admission page)
  // Fields: adults, kids, entry (KRW), pkg (KRW), pkgQty, snacks (KRW), plus add-on checkboxes [data-krw]
  function calc() {
    var f = $('#calc'); if (!f) return;
    var n = function (k) { return Math.max(0, +(f.elements[k] || {}).value || 0); };
    var adults = n('adults'), kids = n('kids'), entry = n('entry'), pkg = n('pkg');
    var qty = pkg ? Math.min(Math.max(n('pkgQty'), 1), adults) : 0;
    var addons = 0; $$('input[type=checkbox][data-krw]', f).forEach(function (c) { if (c.checked) addons += +c.dataset.krw; });
    var total = (adults - qty) * entry + kids * 7000 + addons + n('snacks') + withVat(qty * pkg, true);
    var out = $('#calc-total');
    if (out && !out.hasAttribute('aria-live')) out.setAttribute('aria-live', 'polite');
    if (out) out.textContent = fmt(total);
    var note = $('#calc-note');
    if (note) note.textContent = state.pay === 'card' ? 'Card: +10% VAT included on spa packages.' : 'Cash price. Card payments add 10% VAT to spa packages.';
  }
  var cf = $('#calc'); if (cf) { cf.addEventListener('input', calc); cf.addEventListener('change', calc); }

  // First-timer stepper (first-visit page)
  $$('[data-stepper]').forEach(function (s) {
    var pr = $('.progress', s);
    var steps = $$('.step', s), i = 0, bar = $('.progress i', s), p = $('[data-prev]', s), nx = $('[data-next]', s);
    function show(k, focus) {
      i = Math.max(0, Math.min(steps.length - 1, k));
      steps.forEach(function (el, j) { el.classList.toggle('on', j === i); });
      if (bar) bar.style.width = ((i + 1) / steps.length * 100) + '%';
      if (pr) { pr.setAttribute('role','progressbar'); pr.setAttribute('aria-valuemin','1'); pr.setAttribute('aria-valuemax', String(steps.length)); pr.setAttribute('aria-valuenow', String(i + 1)); pr.setAttribute('aria-valuetext', 'Step ' + (i + 1) + ' of ' + steps.length); }
      if (p) p.disabled = i === 0;
      if (nx) nx.disabled = i === steps.length - 1;
      if (focus) { steps[i].setAttribute('tabindex', '-1'); steps[i].focus({ preventScroll: true }); }
    }
    if (p) p.addEventListener('click', function () { show(i - 1, true); });
    if (nx) nx.addEventListener('click', function () { show(i + 1, true); });
    show(0);
  });

  // Snack filter: buttons [data-filter="all|drinks|traditional|eggs"], items [data-cat]
  $$('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      $$('[data-cat]').forEach(function (it) { it.hidden = b.dataset.filter !== 'all' && it.dataset.cat !== b.dataset.filter; });
    });
  });
  var fbs = $$('[data-filter]');
  if (fbs.length && !fbs.some(function (b) { return b.getAttribute('aria-pressed') === 'true'; })) {
    var allb = fbs.filter(function (b) { return b.dataset.filter === 'all'; })[0] || fbs[0];
    allb.setAttribute('aria-pressed', 'true');
  }

  // Copy Korean address for taxi: <button data-copy="...">
  var live = document.createElement('div');
  live.className = 'toast'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  live.style.opacity = '0'; live.style.pointerEvents = 'none';
  document.body.appendChild(live);
  var tt;
  function toast(m) { live.textContent = m; live.style.opacity = '1'; clearTimeout(tt); tt = setTimeout(function () { live.style.opacity = '0'; live.textContent = ''; }, 2600); }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.dataset.copy, ok = function () { toast('Copied. Show this to your taxi driver.'); }, fail = function () { toast('Copy failed. Please select the text manually.'); };
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(txt).then(ok, fail); return; }
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length);
      var done = false; try { done = document.execCommand('copy'); } catch (e) {}
      ta.remove(); done ? ok() : fail();
    });
  });

  // Hide any photo that fails to load so the gradient fallback shows
  $$('img[data-photo]').forEach(function (im) { im.addEventListener('error', function () { im.style.display = 'none'; }); if (im.complete && im.naturalWidth === 0) im.style.display = 'none'; });

  render();
})();
