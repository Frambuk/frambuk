/* Frambuk Audiobook Bundle – shared behaviour for allthebooks.html (sales) and premiumbooks.html (access page) */
(function () {
  'use strict';
  var D = document, PAGE = D.body.getAttribute('data-ab-page');
  var PAY_URL = 'https://pay.squadco.com/VYS357';
  var NAME = 'Get Over 250 Free Audiobooks';
  var CART_KEY = 'frambuk_audiobook_cart', DONE_KEY = 'frambuk_ab_done', WA = '2349067040308';
  var mem = { cart: false, done: [] };
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function toast(m, t) { if (typeof frambukToast === 'function') frambukToast(m, t || 'info'); }
  function wa(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }

  /* ---------- one-item cart (kept separate from the shop cart) ---------- */
  function inCart() { var v = read(CART_KEY); return v === null ? mem.cart : v === '1'; }
  function setCart(v) { mem.cart = v; write(CART_KEY, v ? '1' : '0'); renderCart(); }
  function renderCart() {
    var n = inCart() ? 1 : 0;
    $$('[data-ab-count]').forEach(function (e) { e.textContent = n; });
    $$('[data-ab-add]').forEach(function (b) {
      b.classList.toggle('in', !!n);
      var t = b.querySelector('.ab-txt'); if (t) t.textContent = n ? 'In Cart ✓' : 'Add To Cart';
    });
  }
  function addToCart() {
    if (inCart()) { toast('🛒 Already in your cart. Only 1 can be added.', 'info'); return; }
    setCart(true); toast('🛒 ' + NAME + ' added to cart', 'success');
    $$('[data-ab-add]').forEach(function (b) { b.classList.remove('ab-bump'); void b.offsetWidth; b.classList.add('ab-bump'); });
  }
  function clearShopCart() {   // also removes any old audiobook item from the main shop cart
    try {
      if (typeof loadCart === 'function' && typeof saveCart === 'function') {
        saveCart(loadCart().filter(function (i) { return !/audiobook/i.test(i.name || ''); }));
        if (typeof updateCartCount === 'function') updateCartCount();
      }
    } catch (e) {}
  }
  function checkout() {        // clears the cart, then sends the buyer to the payment page
    setCart(false); clearShopCart(); closeModals();
    toast('Taking you to secure checkout…', 'success');
    setTimeout(function () { window.location.assign(PAY_URL); }, 400);
  }
  window.abAddToCart = addToCart; window.abCheckout = checkout;

  /* ---------- modal ---------- */
  function openModal(id) { var m = D.getElementById(id); if (m) { m.classList.add('open'); } }
  function closeModals() { $$('.ab-modal.open').forEach(function (m) { m.classList.remove('open'); }); }

  /* ---------- clicks (delegated, so search results work too) ---------- */
  D.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-ab-add]')) { addToCart(); return; }
    if (t.closest('[data-ab-checkout]')) { e.preventDefault(); checkout(); return; }
    if (t.closest('[data-ab-close]') || t.classList.contains('ab-modal')) { closeModals(); return; }
    var lb = t.closest('.listen-button');
    if (PAGE === 'sales' && (t.closest('[data-url^="#buy"], a[href^="#buy"]') || (lb && lb.querySelector('a[href^="#buy"]')))) {
      e.preventDefault(); openModal('abLock'); return;
    }
    var sp = t.closest('[data-ab-speak]');
    if (sp) {
      if (!('speechSynthesis' in window)) { toast('Audio is not supported on this browser', 'info'); return; }
      var s = window.speechSynthesis;
      if (s.speaking) { s.cancel(); sp.classList.remove('on'); return; }
      var u = new SpeechSynthesisUtterance(sp.getAttribute('data-text')); u.rate = 0.95;
      u.onend = u.onerror = function () { sp.classList.remove('on'); };
      sp.classList.add('on'); s.speak(u); return;
    }
    var cp = t.closest('[data-ab-copy]');
    if (cp) {
      var url = location.href.split('#')[0];
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('🔗 Page link copied. Keep it safe!', 'success'); }, function () { window.prompt('Copy this page link:', url); });
      return;
    }
    if (t.closest('[data-ab-random]')) { surprise(); return; }
    var dn = t.closest('[data-ab-done]');
    if (dn) { var li = dn.closest('li'), id = idOf(li), a = getDone(), i = a.indexOf(id); if (i < 0) a.push(id); else a.splice(i, 1); setDone(a); }
  });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModals(); });

  /* ---------- numbers, reveal, scroll helpers ---------- */
  function books() { return $$('.ab-library ul.accordion-list > li').filter(function (li) { return !li.closest('#search-results'); }); }
  function countUp() {
    var total = books().length, cats = $$('.ab-library .section').length;
    $$('[data-ab-books]').forEach(function (e) { e.setAttribute('data-to', total); });
    $$('[data-ab-cats]').forEach(function (e) { e.setAttribute('data-to', cats); });
    $$('[data-to]').forEach(function (e) {
      var to = +e.getAttribute('data-to'), st = null;
      (function step(ts) { st = st || ts; var p = Math.min((ts - st) / 1100, 1); e.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(performance.now());
    });
    $$('[data-ab-total]').forEach(function (e) { e.textContent = total; });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .12 });
    $$('.ab-reveal').forEach(function (e) { io.observe(e); });
  } else { $$('.ab-reveal').forEach(function (e) { e.classList.add('in'); }); }
  function onScroll() { D.body.classList.toggle('ab-past', window.scrollY > 520); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* keep anchor jumps clear of the header + search/category bar */
  function measure() {
    var h = $('#abHeader'), bar = $('.ab-library .sticky');
    if (h) D.documentElement.style.setProperty('--ab-stack', (h.offsetHeight + (bar ? bar.offsetHeight : 0)) + 'px');
  }
  window.addEventListener('load', measure); window.addEventListener('resize', measure);
  if (window.ResizeObserver && $('.ab-library .sticky')) new ResizeObserver(measure).observe($('.ab-library .sticky'));

  /* ---------- bank-transfer popup (sales page): show the real amount ---------- */
  if (typeof window.openBankDetails === 'function') {
    var ob = window.openBankDetails;
    window.openBankDetails = function () { ob.apply(this, arguments); var t = $('#bankTotal'); if (t) t.textContent = 'Amount: ₦15,000 (or $10.99)'; };
  }
  window.abWhatsApp = function () { window.open(wa('Hello Frambuk, I want to get "' + NAME + '" (₦15,000 / $10.99) by bank transfer. Please guide me.'), '_blank'); };

  /* ---------- access page: listening tracker, surprise pick, report links ---------- */
  function getDone() { try { return JSON.parse(read(DONE_KEY) || '[]'); } catch (e) { return mem.done; } }
  function setDone(a) { mem.done = a; write(DONE_KEY, JSON.stringify(a)); paint(); }
  function idOf(li) { var c = li && li.querySelector('input[type=checkbox]'); return c ? c.id.replace(/^search-/, '') : null; }
  function titleOf(li) { var h = li.querySelector('h3'); return h && h.firstChild ? h.firstChild.textContent.trim() : ''; }
  function paint() {
    var done = getDone(), all = books(), n = 0;
    $$('.ab-library ul.accordion-list > li, #search-results li').forEach(function (li) {
      var on = done.indexOf(idOf(li)) > -1; li.classList.toggle('ab-listened', on);
      var b = li.querySelector('.ab-done'); if (b) b.textContent = on ? '✓ Listened (tap to undo)' : '✓ Mark as listened';
    });
    all.forEach(function (li) { if (li.classList.contains('ab-listened')) n++; });
    $$('[data-ab-done-count]').forEach(function (e) { e.textContent = n; });
    $$('[data-ab-bar]').forEach(function (e) { e.style.width = (all.length ? n / all.length * 100 : 0) + '%'; });
  }
  function surprise() {
    var pool = books(), fresh = pool.filter(function (l) { return !l.classList.contains('ab-listened'); });
    if (fresh.length) pool = fresh; if (!pool.length) return;
    var li = pool[Math.floor(Math.random() * pool.length)], box = li.querySelector('input[type=checkbox]');
    if (box) box.checked = true;
    li.scrollIntoView({ behavior: 'smooth', block: 'center' }); li.classList.add('ab-flash');
    setTimeout(function () { li.classList.remove('ab-flash'); }, 2000);
    toast('🎲 How about: ' + titleOf(li), 'success');
  }
  if (PAGE === 'library') {
    books().forEach(function (li) {
      var box = li.querySelector('.accordion-content'); if (!box || box.querySelector('.ab-tools')) return;
      var d = D.createElement('div'); d.className = 'ab-tools';
      d.innerHTML = '<button type="button" class="ab-done" data-ab-done>✓ Mark as listened</button>' +
        '<a class="ab-report" target="_blank" rel="noopener" href="' + wa('Hello Frambuk, this audiobook link is not working: ' + titleOf(li)) + '">⚠ Report a broken link</a>';
      box.appendChild(d);
    });
    var hd = $('#abHideDone'); if (hd) hd.addEventListener('change', function () { D.body.classList.toggle('ab-hide-done', hd.checked); });
    var sb = $('#search-bar'); if (sb) sb.addEventListener('input', function () { setTimeout(paint, 60); });
  }

  D.addEventListener('DOMContentLoaded', function () { renderCart(); countUp(); paint(); measure(); });
  window.addEventListener('pageshow', renderCart);   // back button from the payment page
})();
