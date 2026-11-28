/* Color Flood — 2–4 players grow from their corners by choosing colours. Biggest area wins. */
(function () {
  var C = CrbG, h = C.h, N = 14, PAL = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043'];
  var CORNERS = function (n) { return n === 2 ? [0, N * N - 1] : [0, N * N - 1, N - 1, N * (N - 1)]; };
  function nb(i) { var r = (i / N) | 0, c = i % N, o = []; if (r) o.push(i - N); if (r < N - 1) o.push(i + N); if (c) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; }
  function grow(s, p) { // absorb neighbours of p's colour
    var col = s.col[s.start[p]], st = [], changed = 0;
    s.own.forEach(function (o, i) { if (o === p) st.push(i); });
    while (st.length) { var i = st.pop(); nb(i).forEach(function (j) { if (s.own[j] < 0 && s.col[j] === col) { s.own[j] = p; changed++; st.push(j); } }); }
    return changed;
  }
  function setup(n) {
    var s = { n: n, col: C.range(N * N).map(function () { return C.rnd(6); }), own: new Array(N * N).fill(-1), turn: 0, stale: 0, over: false, winners: [] };
    s.start = CORNERS(n).slice(0, n);
    var used = [];
    s.start.forEach(function (i, p) { var c = s.col[i]; while (used.indexOf(c) >= 0) c = (c + 1) % 6; used.push(c); s.col[i] = c; s.own[i] = p; });
    for (var p = 0; p < n; p++) grow(s, p);
    return s;
  }
  function area(s, p) { return s.own.filter(function (o) { return o === p; }).length; }
  function allowed(s, p) { var taken = s.start.map(function (i) { return s.col[i]; }); return [0, 1, 2, 3, 4, 5].filter(function (c) { return taken.indexOf(c) < 0; }); }
  function gain(s, p, c) { var t = { col: s.col.slice(), own: s.own.slice(), start: s.start }; t.own.forEach(function (o, i) { if (o === p) t.col[i] = c; }); return grow(t, p); }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a || allowed(s, p).indexOf(a.c) < 0) return false;
    s.own.forEach(function (o, i) { if (o === p) s.col[i] = a.c; });
    var g = grow(s, p);
    s.stale = g ? 0 : s.stale + 1;
    var free = s.own.indexOf(-1) < 0;
    var stuck = !free && false;
    if (free || stuck || s.stale >= s.n * 2 || noGrowth(s)) {
      s.over = true; var ar = C.range(s.n).map(function (q) { return area(s, q); }), m = Math.max.apply(null, ar);
      s.winners = C.range(s.n).filter(function (q) { return ar[q] === m; }); if (s.winners.length === s.n) s.winners = []; return true;
    }
    s.turn = (p + 1) % s.n; return true;
  }
  function noGrowth(s) { // nobody can ever reach a free cell any more
    for (var p = 0; p < s.n; p++) { var seen = {}, st = [], ok = false; s.own.forEach(function (o, i) { if (o === p) { st.push(i); seen[i] = 1; } }); while (st.length && !ok) { var i = st.pop(); nb(i).forEach(function (j) { if (!seen[j] && s.own[j] < 0) { ok = true; } }); } if (ok) return false; }
    return true;
  }
  function bot(s, p) { var best = null, bv = -1; allowed(s, p).forEach(function (c) { var v = gain(s, p, c) + Math.random() * 0.5; if (v > bv) { bv = v; best = c; } }); return { c: best }; }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me;
    var b = h('div', { class: 'board fl', style: { '--n': N } });
    for (var i = 0; i < N * N; i++) {
      var o = s.own[i];
      b.appendChild(h('div', { class: 'cell' + (o >= 0 ? ' own' : ''), style: { background: PAL[s.col[i]], '--pc': o >= 0 ? ui.color(o) : 'transparent' } }));
    }
    el.appendChild(b);
    if (mine) el.appendChild(h('div', { class: 'brow' }, allowed(s, me).map(function (c) { return h('button', { type: 'button', class: 'flbtn', style: { background: PAL[c] }, 'aria-label': 'colour ' + (c + 1), onclick: function () { act({ c: c }); } }, '+' + gain(s, me, c)); })));
  }
  C.css('fl-css', '.board.fl{gap:0;width:min(94vw,calc(100dvh - 300px),560px)}.fl .cell{cursor:default;border-radius:0}.fl .cell.own{box-shadow:inset 0 0 0 2px var(--pc)}.fl .cell.own::after{content:"";width:28%;height:28%;border-radius:50%;background:var(--pc);border:1px solid #fff}.flbtn{width:56px;height:56px;border-radius:50%;border:3px solid var(--bg);box-shadow:0 0 0 1px var(--line);color:#fff;font-weight:800;text-shadow:0 1px 2px #000;cursor:pointer}');
  C.register({
    id: 'flood', min: 2, max: 4, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: function (s, p) { return allowed(s, p).map(function (c) { return { c: c }; }); }, bot: bot, view: view,
    info: function (s, i) { return '▦ ' + area(s, i); },
    rules: {
      en: 'Each player owns a corner area (marked with their dot). On your turn pick a colour: your whole area takes that colour and swallows every touching free square of the same colour.\nYou can’t pick your own colour or another player’s current colour. The buttons show how many squares each colour would win.\nWhen no free squares can be reached, the biggest area wins.',
      zh: '每位玩家拥有一个角落区域（用其圆点标记）。轮到你时选择一种颜色：你的整个区域变成该颜色，并吞并所有相邻的同色空格。\n不能选自己的颜色或其他玩家当前的颜色。按钮上显示每种颜色能获得多少格。\n当再也无法到达空格时，面积最大者获胜。',
      hi: 'हर खिलाड़ी के पास एक कोने का इलाका है (उसके बिंदु से चिह्नित)। अपनी बारी पर एक रंग चुनें: आपका पूरा इलाका उस रंग का हो जाता है और उसी रंग के छूते हर ख़ाली खाने को निगल लेता है।\nअपना या किसी दूसरे खिलाड़ी का मौजूदा रंग नहीं चुन सकते। बटन दिखाते हैं हर रंग से कितने खाने मिलेंगे।\nजब कोई ख़ाली खाना पहुँच में न रहे, सबसे बड़ा इलाका जीतता है।',
      es: 'Cada jugador tiene una zona en una esquina (marcada con su punto). En tu turno elige un color: toda tu zona toma ese color y absorbe las casillas libres contiguas de ese color.\nNo puedes elegir tu color ni el color actual de otro jugador. Los botones muestran cuántas casillas ganarías con cada color.\nCuando ya no se pueden alcanzar casillas libres, gana la zona más grande.',
      de: 'Jeder Spieler hat ein Gebiet in einer Ecke (mit seinem Punkt markiert). In deinem Zug wählst du eine Farbe: Dein ganzes Gebiet nimmt sie an und schluckt alle angrenzenden freien Felder dieser Farbe.\nDu darfst weder deine eigene noch die aktuelle Farbe eines anderen Spielers wählen. Die Knöpfe zeigen, wie viele Felder jede Farbe bringt.\nKann kein freies Feld mehr erreicht werden, gewinnt das größte Gebiet.'
    }
  });
})();
