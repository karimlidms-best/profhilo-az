// Profhilo.az — ümumi skriptlər
(function () {
  var header = document.querySelector('header');
  var burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', function () { header.classList.toggle('open'); });

  // Əvvəl / sonra müqayisə sürüşdürücüsü
  document.querySelectorAll('.ba input[type=range]').forEach(function (r) {
    var box = r.closest('.ba');
    r.addEventListener('input', function () { box.style.setProperty('--p', r.value + '%'); });
  });

  // Əlaqə forması → WhatsApp
  var form = document.getElementById('waForm');
  if (form) {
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
