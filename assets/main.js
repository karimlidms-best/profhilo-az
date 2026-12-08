// Profhilo.az — ümumi skriptlər
(function () {
  // Mobil menyu
  var header = document.querySelector('header');
  var burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', function () { header.classList.toggle('open'); });

  // Əlaqə forması: rol seçimi
  var roles = document.querySelectorAll('#roles .rb');
  roles.forEach(function (b) {
    b.addEventListener('click', function () {
      roles.forEach(function (x) { x.classList.toggle('on', x === b); });
      var ex = document.getElementById('extra'); if (ex) ex.textContent = b.dataset.x;
    });
  });

  // Həkimlər kataloqu: axtarış, şəhər, hərf, "daha çox"
  var list = document.getElementById('list');
  if (!list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll('.dcard'));
  var q = document.getElementById('q'), city = document.getElementById('city');
  var lettersBox = document.getElementById('letters'), cnt = document.getElementById('cnt');
  var empty = document.getElementById('empty'), more = document.getElementById('moreBtn');
  var AZ = 'ABCÇDEƏFGĞHXIİJKQLMNOÖPRSŞTUÜVYZ'.split('');
  var have = {}; cards.forEach(function (c) { have[c.dataset.l] = 1; });
  var STEP = 24, shown = STEP, letter = '';

  function drawLetters() {
    lettersBox.innerHTML = '<button type="button" data-l=""' + (letter ? '' : ' class="on"') + '>Hamısı</button>' +
      AZ.map(function (l) { return '<button type="button" data-l="' + l + '"' + (l === letter ? ' class="on"' : '') + (have[l] ? '' : ' disabled') + '>' + l + '</button>'; }).join('');
  }
  function apply() {
    var s = (q.value || '').toLocaleLowerCase('az'), c = city.value, n = 0;
    cards.forEach(function (card) {
      var ok = (!letter || card.dataset.l === letter) && (!c || card.dataset.city === c) && (!s || card.dataset.s.indexOf(s) > -1);
      if (ok) n++;
      card.classList.toggle('hide', !ok || n > shown);
    });
    cnt.textContent = n;
    empty.style.display = n ? 'none' : 'block';
    more.style.display = n > shown ? 'inline-flex' : 'none';
    more.textContent = 'Daha çox göstər (' + Math.max(0, n - shown) + ')';
    drawLetters();
  }
  lettersBox.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    letter = b.dataset.l; shown = STEP; apply();
  });
  q.addEventListener('input', function () { shown = STEP; apply(); });
  city.addEventListener('change', function () { shown = STEP; apply(); });
  more.addEventListener('click', function () { shown += STEP; apply(); });
  document.getElementById('reset').addEventListener('click', function () { q.value = ''; city.value = ''; letter = ''; shown = STEP; apply(); });
  apply();
})();
