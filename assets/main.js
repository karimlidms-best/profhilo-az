// Profhilo.az — ümumi skriptlər
(function () {
  var header = document.querySelector('header');
  var burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', function () { header.classList.toggle('open'); });

  // Banner slayd-şou: 4 saniyədən bir, oxlar, nöqtələr, sürüşdürmə
  var hs = document.querySelector('.hs');
  if (hs) {
    var slides = hs.querySelectorAll('.hs-slide'), dots = hs.parentNode.querySelectorAll('.hs-dots button'), cur = 0, timer;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function show(n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
      dots.forEach(function (d, i) { d.classList.toggle('on', i === cur); d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
    }
    function start() { stop(); if (!reduce) timer = setInterval(function () { show(cur + 1); }, 4000); }
    function stop() { clearInterval(timer); }
    hs.querySelector('.hs-prev').addEventListener('click', function () { show(cur - 1); start(); });
    hs.querySelector('.hs-next').addEventListener('click', function () { show(cur + 1); start(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); start(); }); });
    hs.addEventListener('mouseenter', stop); hs.addEventListener('mouseleave', start);
    var x0 = null;
    hs.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; stop(); }, { passive: true });
    hs.addEventListener('touchend', function (e) {
      if (x0 !== null) { var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); }
      x0 = null; start();
    });
    start();
  }

  // Əvvəl / sonra: modal müqayisə
  var modal = document.getElementById('baModal');
  if (modal) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.ba-card'));
    var cmp = document.getElementById('cmp'), knob = cmp.querySelector('.cmp-knob');
    var imgB = document.getElementById('cmpBefore'), imgA = document.getElementById('cmpAfter');
    var lblL = cmp.querySelector('.cmp-l'), lblR = cmp.querySelector('.cmp-r'), count = document.getElementById('baCount');
    var idx = 0, drag = false;
    function setP(p) {
      p = Math.max(0, Math.min(100, p));
      cmp.style.setProperty('--p', p + '%');
      knob.setAttribute('aria-valuenow', Math.round(p));
      lblL.style.opacity = p < 12 ? 0 : 1; lblR.style.opacity = p > 88 ? 0 : 1;
    }
    function load(i) {
      idx = (i + cards.length) % cards.length;
      var c = cards[idx];
      cmp.classList.toggle('p', c.dataset.r === 'p');
      imgB.src = c.dataset.b; imgA.src = c.dataset.a;
      count.textContent = (idx + 1) + ' / ' + cards.length;
      setP(50);
    }
    function fromEvent(e) { var r = cmp.getBoundingClientRect(); setP((e.clientX - r.left) / r.width * 100); }
    cards.forEach(function (c, i) { c.addEventListener('click', function () { load(i); modal.showModal(); knob.focus(); }); });
    cmp.addEventListener('pointerdown', function (e) { drag = true; cmp.setPointerCapture(e.pointerId); fromEvent(e); });
    cmp.addEventListener('pointermove', function (e) { if (drag) fromEvent(e); });
    cmp.addEventListener('pointerup', function () { drag = false; });
    cmp.addEventListener('pointercancel', function () { drag = false; });
    knob.addEventListener('keydown', function (e) {
      var p = parseFloat(knob.getAttribute('aria-valuenow'));
      if (e.key === 'ArrowLeft') { setP(p - 5); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setP(p + 5); e.preventDefault(); }
    });
    document.getElementById('baPrev').addEventListener('click', function () { load(idx - 1); });
    document.getElementById('baNext').addEventListener('click', function () { load(idx + 1); });
    document.getElementById('baClose').addEventListener('click', function () { modal.close(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
  }

  // Əlaqə forması → WhatsApp
  var form = document.getElementById('waForm');
  if (form) {
    if (/[?&]rol=hekim/.test(location.search)) form.elements.role.value = 'Həkiməm';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, ok = true;
      ['role', 'first', 'phone'].forEach(function (n) {
        var el = f[n], bad = !el.value.trim();
        el.closest('label').classList.toggle('invalid', bad);
        if (bad && ok) { el.focus(); ok = false; }
      });
      if (!ok) return;
      var name = (f.first.value.trim() + ' ' + f.last.value.trim()).trim();
      var lines = ['Salam! Profhilo.az saytından yazıram.', 'Mən: ' + f.role.value, 'Ad, soyad: ' + name, 'Telefon: ' + f.phone.value.trim()];
      if (f.product.value) lines.push('Maraqlandığım məhsul: ' + f.product.value);
      if (f.msg.value.trim()) lines.push('Mesaj: ' + f.msg.value.trim());
      window.open('https://wa.me/' + form.dataset.wa + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
    form.querySelectorAll('input,select').forEach(function (el) {
      el.addEventListener('input', function () { el.closest('label').classList.remove('invalid'); });
      el.addEventListener('change', function () { el.closest('label').classList.remove('invalid'); });
    });
  }

  // Həkimlər kataloqu: axtarış, şəhər, sıralama, səhifələmə (1 2 3 …)
  var list = document.getElementById('list');
  if (!list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll('.dcard'));
  var q = document.getElementById('q'), city = document.getElementById('city'), sort = document.getElementById('sort');
  var cnt = document.getElementById('cnt'), empty = document.getElementById('empty'), pager = document.getElementById('pager');
  var PER = 12, page = 1;
  function fold(t) {
    return t.toLocaleLowerCase('az').replace(/ə/g, 'e').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u')
      .replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/\u0307/g, '');
  }

  function btn(label, p, opts) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    if (opts && opts.cls) b.className = opts.cls;
    if (opts && opts.aria) b.setAttribute('aria-label', opts.aria);
    if (p === page && !(opts && opts.nav)) { b.className += ' on'; b.setAttribute('aria-current', 'page'); }
    if (opts && opts.disabled) b.disabled = true;
    else b.addEventListener('click', function () { page = p; apply(); var top = list.getBoundingClientRect().top + window.pageYOffset - 140; window.scrollTo({ top: top, behavior: 'smooth' }); });
    return b;
  }
  function renderPager(pages) {
    pager.innerHTML = '';
    if (pages <= 1) { pager.style.display = 'none'; return; }
    pager.style.display = 'flex';
    pager.appendChild(btn('‹', page - 1, { nav: true, cls: 'pg-nav', aria: 'Əvvəlki səhifə', disabled: page === 1 }));
    var nums = [], i;
    for (i = 1; i <= pages; i++) if (pages <= 7 || i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    nums.forEach(function (n, k) {
      if (k && n - nums[k - 1] > 1) { var d = document.createElement('span'); d.className = 'pg-dots'; d.textContent = '…'; pager.appendChild(d); }
      pager.appendChild(btn(String(n), n, { aria: n + '-ci səhifə' }));
    });
    pager.appendChild(btn('›', page + 1, { nav: true, cls: 'pg-nav', aria: 'Növbəti səhifə', disabled: page === pages }));
  }
  function apply() {
    var order = sort.value === 'za' ? cards.slice().reverse() : cards;
    order.forEach(function (c) { list.appendChild(c); });
    var raw = (q.value || '').trim(), c = city.value;
    var s = fold(raw).replace(/^@/, '').replace(/\s+/g, ' ');
    var digits = raw.replace(/\D/g, '');
    var isPhone = digits.length >= 3 && digits.length >= raw.replace(/[\s+()\-]/g, '').length - 1;
    var match = order.filter(function (card) {
      if (c && card.dataset.city !== c) return false;
      if (!raw) return true;
      if (isPhone) return (card.dataset.p || '').indexOf(digits) > -1;
      return s.split(' ').every(function (w) { return card.dataset.s.indexOf(w) > -1; });
    });
    var pages = Math.max(1, Math.ceil(match.length / PER));
    if (page > pages) page = pages;
    var from = (page - 1) * PER, to = from + PER;
    order.forEach(function (card) { card.classList.add('hide'); });
    match.forEach(function (card, i) { if (i >= from && i < to) card.classList.remove('hide'); });
    cnt.textContent = match.length;
    empty.style.display = match.length ? 'none' : 'block';
    renderPager(pages);
  }
  q.addEventListener('input', function () { page = 1; apply(); });
  city.addEventListener('change', function () { page = 1; apply(); });
  sort.addEventListener('change', function () { page = 1; apply(); });
  apply();
})();
