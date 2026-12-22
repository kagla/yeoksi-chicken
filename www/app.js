// 문의를 화면 이동 없이 보낸다. 실패하면 쓴 내용이 그대로 남는다.
(function () {
  var form = document.getElementById('form'), say = document.getElementById('say'), done = document.getElementById('done');
  if (!form || !window.fetch || !window.AbortController) return;
  var button = form.querySelector('button'), label = button.textContent, busy = false;

  // 같은 문의를 다시 눌러도 메일이 두 통 가지 않게 하는 표. 내용을 고치면 새로 만든다.
  function newToken() {
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    form.elements.token.value = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  newToken();
  form.addEventListener('input', function () { if (!busy) newToken(); });

  function fail(message) {
    say.textContent = message + ' 쓰신 내용은 그대로 있습니다.';
    say.hidden = false;
    say.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    var body = new FormData(form), stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 80000);
    busy = true; button.disabled = true; button.textContent = '보내는 중입니다'; say.hidden = true;
    form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = true; });
    fetch(form.getAttribute('action'), { method: 'POST', body: body, headers: { Accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok !== true || !data.number) { fail(data.message || '보내지 못했습니다.'); return; }
        document.getElementById('number').textContent = data.number;
        form.reset(); newToken(); form.hidden = true; done.hidden = false; done.focus();
      })
      .catch(function () { fail('접수됐는지 확인하지 못했습니다. 다시 보내기를 눌러주세요. 이미 접수됐다면 두 번 가지 않습니다.'); })
      .finally(function () {
        clearTimeout(timer); busy = false; button.disabled = false; button.textContent = say.hidden ? label : '다시 보내기';
        form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = false; });
      });
  });
  document.getElementById('again').addEventListener('click', function () { done.hidden = true; form.hidden = false; form.elements.name.focus(); });
})();

// 치킨 고르기와 3D 옥상. 글자를 먼저 보여준 뒤에 3D를 불러오고, 문제가 생기면 사진으로 바꾼다.
(function () {
  var STATE = { fry: '튀기는 중입니다', sauce: '바구니에 담습니다', done: '다 튀겨졌습니다' }, CUT = { bone: '뼈 있는 것', soft: '순살', leg: '다리와 날개' };
  // 인원에 맞는 양. 1명부터 12명까지 차례로 적는다.
  var GUIDE = ['한 마리, 남으면 싸 드립니다', '한 마리와 치즈볼 하나', '두 마리', '두 마리와 감자튀김 하나', '세 마리', '세 마리와 감자튀김 하나', '네 마리', '네 마리와 감자튀김 둘', '다섯 마리', '다섯 마리와 감자튀김 둘', '여섯 마리', '여섯 마리와 감자튀김 둘'];
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var scene = null, want = { taste: 1, cut: 'bone', birds: 1 }, list = {}, more = { bone: 0, soft: 2000, leg: 3000 }, filled = '', people = 4;

  // 차림표에서 사진 번호가 있는 치킨의 이름과 값을 읽는다.
  window.refreshPicks = function () {
    list = {}; document.querySelectorAll('#plates article').forEach(function (a) { list[a.dataset.n] = { name: a.querySelector('h3').textContent, price: Number(a.dataset.price) || 0 }; });
    document.querySelectorAll('#side li').forEach(function (l) { var name = l.querySelector('b').textContent.trim(), n = Number(l.querySelector('span').textContent.replace(/\D/g, '')); if (n && name === '순살로') more.soft = n; if (n && name === '다리와 날개로') more.leg = n; });
    var on = Object.keys(list).filter(function (n) { return n <= 4 && list[n].price; }).map(Number), box = $('taste');
    $('pick').hidden = !on.length; if (!on.length) return;
    if (on.indexOf(want.taste) < 0) want.taste = on[0];
    box.textContent = '';
    on.forEach(function (n) { var b = document.createElement('button'), i = document.createElement('img'), s = document.createElement('span'); b.type = 'button'; b.dataset.taste = n; i.src = 'chicken-' + n + '.jpg'; i.alt = ''; s.textContent = list[n].name; b.appendChild(i); b.appendChild(s); box.appendChild(b); });
    draw(); serve(true);
  };
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function name() { return list[want.taste].name + ', ' + CUT[want.cut] + ', ' + (want.birds === 2 ? '두 마리' : '한 마리'); }
  function price() { return (list[want.taste].price + more[want.cut]) * want.birds; }
  function serve(first) { if (scene) scene.serve({ taste: want.taste, cut: want.cut, birds: want.birds }, first); }
  function draw() {
    ['taste', 'cut', 'birds'].forEach(function (k) { document.querySelectorAll('#' + k + ' button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset[k] === String(want[k]))); }); });
    $('what').textContent = name(); $('sum').textContent = won(price());
  }
  ['taste', 'cut', 'birds'].forEach(function (k) { $(k).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; want[k] = k === 'cut' ? b.dataset.cut : Number(b.dataset[k]); draw(); serve(); }); });
  function write(text) {
    var box = $('form').elements.message;
    if (filled && box.value.indexOf(filled) === 0) box.value = box.value.slice(filled.length);
    filled = text; box.value = text + box.value; box.dispatchEvent(new Event('input', { bubbles: true }));
    $('ask').scrollIntoView(); $('form').elements.name.focus({ preventScroll: true });
  }
  $('book').addEventListener('click', function () { write(name() + ' ' + won(price()) + '\n'); });
  $('form').addEventListener('reset', function () { filled = ''; });

  function count(n) { people = Math.max(1, Math.min(GUIDE.length, people + n)); $('people').textContent = people + '명'; $('advice').textContent = GUIDE[people - 1]; $('less').disabled = people === 1; $('plus').disabled = people === GUIDE.length; }
  $('less').addEventListener('click', function () { count(-1); }); $('plus').addEventListener('click', function () { count(1); });
  $('use').addEventListener('click', function () { write(people + '명, ' + GUIDE[people - 1].split(',')[0] + '\n맛: \n'); });

  // 받는 방법을 누르면 양식에 적힌다.
  var kind = $('kind');
  function ways() { document.querySelectorAll('.ways button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.kind === kind.value)); }); }
  $('way').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { kind.value = b.dataset.kind; kind.dispatchEvent(new Event('input', { bubbles: true })); ways(); $('ask').scrollIntoView(); } });
  kind.addEventListener('change', ways);

  function flat() { scene = null; root.classList.remove('d3'); $('state').textContent = '주문을 받고 튀깁니다'; }
  window.refreshPicks();
  if (!root.classList.contains('d3')) return;
  function load() {
    var font = document.fonts ? Promise.race([document.fonts.load('400 80px "Jua"', '옥상통닭오늘의치킨배달'), new Promise(function (ok) { setTimeout(ok, 2500); })]) : Promise.resolve();
    font.catch(function () {}).then(function () { return import('./scene.js'); }).then(function (m) {
      return m.start($('cv'), { sign: $('cv').dataset.sign, still: matchMedia('(prefers-reduced-motion: reduce)').matches, onLost: flat, onState: function (s) { $('state').textContent = STATE[s]; } });
    }).then(function (s) { scene = s; serve(true); $('cv').classList.add('on'); }).catch(flat);
  }
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
})();

// 엑셀 파일이나 구글 시트에 적은 메뉴와 소식을 보여준다. 읽지 못하면 index.html 에 적힌 내용이 그대로 남는다.
(function () {
  if (!window.fetch) return;
  var last = '';
  // 시트에 적힌 글은 태그로 해석하지 않고 글자로만 넣는다.
  function add(parent, tag, text, name) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = name;
    parent.appendChild(el);
    return el;
  }
  function drawMenu(items) {
    var plates = document.getElementById('plates'), side = document.getElementById('side'), lists = {};
    plates.textContent = side.textContent = '';
    items.forEach(function (item) {
      var number = /^[\d,]+$/.test(item.price) ? Number(item.price.replace(/,/g, '')) : 0, price = item.soldout ? '품절' : number ? number.toLocaleString('ko-KR') : item.price;
      if (item.photo) {
        var one = add(plates, 'article'), img = add(one, 'img'), text = add(one, 'div');
        one.dataset.n = item.photo; one.dataset.price = item.soldout ? 0 : number;
        img.alt = item.name; img.width = 640; img.height = 480; img.loading = 'lazy';
        img.onerror = function () { img.remove(); };
        img.src = 'chicken-' + item.photo + '.jpg';
        add(text, 'h3', item.name); add(text, 'p', item.text); add(text, 'b', price);
        return;
      }
      var key = 'g' + item.group;
      if (!lists[key]) { var part = add(side, 'div'); if (item.group) add(part, 'h3', item.group); lists[key] = add(part, 'ul'); }
      var row = add(lists[key], 'li'); add(row, 'b', item.name); add(row, 'small', item.text); add(row, 'span', price);
    });
    window.refreshPicks();
  }
  function drawNews(items) {
    var section = document.getElementById('news'), box = section.querySelector('.two > div'), notice = document.getElementById('notice'), top = null;
    box.textContent = ''; section.hidden = !items.length;
    document.querySelector('header nav a[href="#news"]').hidden = !items.length;
    items.forEach(function (item) {
      var one = add(box, 'details'), head = add(one, 'summary', item.title);
      if (item.date) add(head, 'span', item.date);
      if (item.text) add(one, 'p', item.text);
      if (item.top && !top) top = { title: item.title, one: one };
    });
    notice.hidden = !top;
    if (top) { notice.textContent = top.title; notice.onclick = function () { top.one.open = true; }; }
  }
  function draw(data) {
    var now = JSON.stringify([data.menu, data.news]);
    if (now !== last) { last = now; if (data.menu) drawMenu(data.menu); if (data.news) drawNews(data.news); }
    return data;
  }
  function read(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(draw); }
  // 읽어 둔 내용을 먼저 보여준다. 구글 시트를 쓰고 1분이 지난 것이면 시트를 다시 읽는다.
  read('content.php').then(function (data) { if (data.more) return read('content.php?refresh=1'); }).catch(function () {});
})();
