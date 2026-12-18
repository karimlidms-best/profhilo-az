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

  // Həkimlər kataloqu: axtarış, şəhər, sıralama, "daha çox"
  var list = document.getElementById('list');
  if (!list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll('.dcard'));
  var q = document.getElementById('q'), city = document.getElementById('city'), sort = document.getElementById('sort');
  var cnt = document.getElementById('cnt'), empty = document.getElementById('empty'), more = document.getElementById('moreBtn');
  var STEP = 24, shown = STEP;

  function apply() {
    var order = sort.value === 'za' ? cards.slice().reverse() : cards;
    order.forEach(function (c) { list.appendChild(c); });
    var s = (q.value || '').toLocaleLowerCase('az'), c = city.value, n = 0;
    order.forEach(function (card) {
      var ok = (!c || card.dataset.city === c) && (!s || card.dataset.s.indexOf(s) > -1);
      if (ok) n++;
      card.classList.toggle('hide', !ok || n > shown);
    });
    cnt.textContent = n;
    empty.style.display = n ? 'none' : 'block';
    more.style.display = n > shown ? 'inline-flex' : 'none';
    more.textContent = 'Daha çox göstər (' + Math.max(0, n - shown) + ')';
  }
  q.addEventListener('input', function () { shown = STEP; apply(); });
  city.addEventListener('change', function () { shown = STEP; apply(); });
  sort.addEventListener('change', function () { shown = STEP; apply(); });
  more.addEventListener('click', function () { shown += STEP; apply(); });
  apply();
})();
