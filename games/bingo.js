/* Bingo (75 balls) — a number is called every few seconds. Tap called numbers on your card; complete a line and press BINGO! */
(function () {
  var C = CrbG, h = C.h, GAP = 4500;
  function card() { var c = []; for (var col = 0; col < 5; col++) { var nums = C.shuffle(C.range(15).map(function (i) { return col * 15 + i + 1; })).slice(0, 5); for (var r = 0; r < 5; r++) c[r * 5 + col] = nums[r]; } c[12] = 0; return c; }
  function setup(n) { return { n: n, cards: C.range(n).map(card), marks: C.range(n).map(function () { var m = new Array(25).fill(false); m[12] = true; return m; }), called: [], bag: C.shuffle(C.range(75).map(function (i) { return i + 1; })), next: 0, over: false, winners: [] }; }
  var LINES = (function () { var L = []; for (var i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].map(function (k) { return i * 5 + k; })); L.push([0, 1, 2, 3, 4].map(function (k) { return k * 5 + i; })); } L.push([0, 6, 12, 18, 24]); L.push([4, 8, 12, 16, 20]); return L; })();
  function line(s, p) { return LINES.filter(function (l) { return l.every(function (i) { return s.marks[p][i]; }); })[0] || null; }
  function apply(s, p, a) {
    if (s.over || !a) return false;
    if (a.k === 'wait') return true;
    if (a.k === 'mark') { var i = a.i; if (!(i >= 0 && i < 25) || s.marks[p][i] || s.called.indexOf(s.cards[p][i]) < 0) return false; s.marks[p][i] = true; return true; }
    if (a.k === 'bingo') { var l = line(s, p); if (!l) return false; s.over = true; s.winners = [p]; s.win = { p: p, line: l }; return true; }
    return false;
  }
  function tick(s, now) {
    if (!s.next) { s.next = now + 2500; return true; }
    if (now < s.next) return false;
    if (!s.bag.length) { s.over = true; s.winners = []; return true; }
    s.called.push(s.bag.pop()); s.next = now + GAP; return true;
  }
  function moves(s, p) {
    var o = []; if (line(s, p)) o.push({ k: 'bingo' });
    s.cards[p].forEach(function (v, i) { if (!s.marks[p][i] && s.called.indexOf(v) >= 0) o.push({ k: 'mark', i: i }); });
    return o.length ? o : [{ k: 'wait' }];
  }
  function bot(s, p) {
    if (line(s, p)) return Math.random() < 0.7 ? { k: 'bingo' } : false;
    var todo = []; s.cards[p].forEach(function (v, i) { if (!s.marks[p][i] && s.called.indexOf(v) >= 0) todo.push(i); });
    return todo.length && Math.random() < 0.8 ? { k: 'mark', i: todo[0] } : false;
  }
  function cardEl(s, p, ui, act, big) {
    var can = !s.over, L = line(s, p);
    var g = h('div', { class: 'bgcard' + (big ? ' big' : ''), style: { '--pc': ui.color(p) } }, 'BINGO'.split('').map(function (c) { return h('b', { text: c }); }));
    s.cards[p].forEach(function (v, i) {
      var called = s.called.indexOf(v) >= 0, m = s.marks[p][i];
      var cell = h('button', { type: 'button', class: 'bgc' + (m ? ' m' : '') + (s.win && s.win.p === p && s.win.line.indexOf(i) >= 0 ? ' w' : ''), disabled: !can || m ? true : null, text: v || '★' });
      cell.onclick = function () { if (called) act({ k: 'mark', i: i }); else { cell.classList.add('no'); setTimeout(function () { cell.classList.remove('no'); }, 300); } };
      g.appendChild(cell);
    });
    var wrap = h('div', { class: 'bgwrap' }, h('div', { class: 'note', text: ui.name(p) }), g);
    if (can && L) wrap.appendChild(C.btn('🎉 BINGO!', function () { act({ k: 'bingo' }); }, 'primary bgbtn'));
    return wrap;
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var last = s.called[s.called.length - 1];
    var top = h('div', { class: 'table' }, h('div', { class: 'brow' }, h('div', { class: 'ball', text: last ? 'BINGO'[Math.floor((last - 1) / 15)] + ' ' + last : '…' }), h('div', { class: 'recent' }, s.called.slice(-6, -1).reverse().map(function (v) { return h('span', { class: 'ballsm', text: v }); }))), h('p', { class: 'note', text: ui.t('called', { n: s.called.length }) }));
    el.appendChild(top);
    var humans = ui.local ? C.range(s.n).filter(function (p) { return !ui.isBot(p); }) : (me >= 0 ? [me] : []);
    var cards = h('div', { class: 'bgcards' });
    humans.forEach(function (p) { cards.appendChild(cardEl(s, p, ui, function (a) { if (p === me) act(a); else ui.actAs(p, a); }, humans.length === 1)); });
    el.appendChild(cards);
    var others = C.range(s.n).filter(function (p) { return humans.indexOf(p) < 0; });
    if (others.length) el.appendChild(h('div', { class: 'opp' }, others.map(function (p) { var best = Math.max.apply(null, LINES.map(function (l) { return l.filter(function (i) { return s.marks[p][i]; }).length; })); return h('div', { class: 'oppbox', style: { '--pc': ui.color(p) } }, h('b', { text: ui.name(p) }), h('div', { text: '★'.repeat(best) + '☆'.repeat(5 - best) })); })));
    el.appendChild(h('details', { class: 'panel' }, h('summary', { text: ui.t('board') }), h('div', { class: 'bgall' }, C.range(75).map(function (i) { return h('span', { class: s.called.indexOf(i + 1) >= 0 ? 'on' : '', text: i + 1 }); }))));
  }
  C.css('bingo-css', '.ball{width:84px;height:84px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ffca28);color:#3e2723;display:grid;place-items:center;font-size:24px;font-weight:800;box-shadow:0 3px 8px rgba(0,0,0,.4)}.recent{display:flex;gap:4px;flex-wrap:wrap}.ballsm{width:36px;height:36px;border-radius:50%;background:#fff;color:#333;display:grid;place-items:center;font-weight:700;font-size:14px}.bgcards{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}.bgwrap{display:flex;flex-direction:column;align-items:center;gap:6px}.bgcard{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;width:min(46vw,260px);background:var(--pc);padding:6px;border-radius:12px}.bgcard.big{width:min(92vw,calc(100dvh - 330px),420px)}.bgcard>b{color:#fff;text-align:center;font-size:clamp(14px,4vw,24px)}.bgc{aspect-ratio:1;border:0;border-radius:6px;background:#fff;color:#222;font-weight:700;font-size:clamp(12px,3.6vw,24px);cursor:pointer;padding:0}.bgc.m{background:#ffeb3b;box-shadow:inset 0 0 0 3px #f57f17}.bgc.w{background:#66bb6a;color:#fff}.bgc.no{animation:shake .25s 2}.bgc:disabled{cursor:default;color:#222}.bgbtn{animation:pulse .5s infinite alternate;font-size:20px}.bgall{display:grid;grid-template-columns:repeat(15,1fr);gap:2px;font-size:11px;text-align:center}.bgall span{border-radius:4px;color:var(--mut)}.bgall span.on{background:var(--fg);color:var(--bg)}');
  C.register({
    id: 'bingo', min: 2, max: 10, setup: setup, active: function (s) { return s.over ? [] : C.range(s.n); }, apply: apply, tick: tick, moves: moves, bot: bot, view: view, botDelay: 900, testLimit: 3000,
    status: function (s, me, ui) { return s.over ? '' : ui.t('listen'); },
    info: function (s, i) { return s.marks[i].filter(Boolean).length - 1 + ' ✓'; },
    s: {
      en: { called: '{n} of 75 numbers called', board: 'All called numbers', listen: 'Mark the called numbers on your card!' },
      zh: { called: '已叫 {n}/75 个号码', board: '所有已叫号码', listen: '在你的卡片上标记叫到的号码！' },
      hi: { called: '75 में से {n} नंबर बोले गए', board: 'सारे बोले गए नंबर', listen: 'अपने कार्ड पर बोले गए नंबर काटें!' },
      es: { called: '{n} de 75 números cantados', board: 'Todos los números cantados', listen: '¡Marca en tu cartón los números cantados!' },
      de: { called: '{n} von 75 Zahlen gezogen', board: 'Alle gezogenen Zahlen', listen: 'Markier die gezogenen Zahlen auf deiner Karte!' }
    },
    rules: {
      en: 'Everyone has a 5×5 card with random numbers (B 1–15, I 16–30, N 31–45, G 46–60, O 61–75); the centre is free.\nEvery few seconds a new number is called. Tap it on your card if you have it – you can only mark numbers that were called.\nThe first player to complete a row, column or diagonal and press BINGO! wins. Be quick: the computer players are watching too!',
      zh: '每人有一张 5×5 的随机号码卡（B 1–15、I 16–30、N 31–45、G 46–60、O 61–75），中间是免费格。\n每隔几秒叫一个新号码。如果你的卡上有，就点击它——只能标记已叫过的号码。\n最先完成一行、一列或一条对角线并按下 BINGO! 的玩家获胜。要快：电脑玩家也在盯着！',
      hi: 'हर किसी के पास रैंडम नंबरों वाला 5×5 कार्ड है (B 1–15, I 16–30, N 31–45, G 46–60, O 61–75); बीच का खाना मुफ़्त है।\nहर कुछ सेकंड में एक नया नंबर बोला जाता है। आपके कार्ड पर हो तो टैप करें – सिर्फ़ बोले गए नंबर ही काट सकते हैं।\nजो पहले कोई पंक्ति, कॉलम या तिरछी लाइन पूरी करके BINGO! दबाए, वह जीतता है। जल्दी करें: कंप्यूटर खिलाड़ी भी देख रहे हैं!',
      es: 'Todos tienen un cartón de 5×5 con números al azar (B 1–15, I 16–30, N 31–45, G 46–60, O 61–75); el centro es libre.\nCada pocos segundos se canta un número. Tócalo en tu cartón si lo tienes: solo puedes marcar números cantados.\nGana el primero que complete una fila, columna o diagonal y pulse ¡BINGO! Sé rápido: el ordenador también está atento.',
      de: 'Jeder hat eine 5×5-Karte mit Zufallszahlen (B 1–15, I 16–30, N 31–45, G 46–60, O 61–75); die Mitte ist frei.\nAlle paar Sekunden wird eine neue Zahl gezogen. Tipp sie auf deiner Karte an, wenn du sie hast – nur gezogene Zahlen lassen sich markieren.\nWer zuerst eine Reihe, Spalte oder Diagonale voll hat und BINGO! drückt, gewinnt. Sei schnell: Die Computerspieler passen auch auf!'
    }
  });
})();
