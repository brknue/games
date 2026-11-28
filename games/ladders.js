/* Snakes & Ladders — exact roll to reach 100 (bounce back), a 6 rolls again. */
(function () {
  var C = CrbG, h = C.h, NS = 'http://www.w3.org/2000/svg';
  var JUMP = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92, 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 95: 77, 99: 41 };
  function setup(n) { return { n: n, pos: new Array(n).fill(0), turn: 0, die: 0, over: false, winners: [] }; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a || a.k !== 'roll') return false;
    var d = C.d6(), t = s.pos[p] + d; s.die = d; s.from = s.pos[p];
    if (t > 100) t = 200 - t;
    var j = JUMP[t]; s.msg = j ? { k: j > t ? 'ladder' : 'snake', p: p, v: { a: t, b: j } } : null;
    if (j) t = j;
    s.pos[p] = t;
    if (t === 100) { s.over = true; s.winners = [p]; return true; }
    if (d !== 6) s.turn = (p + 1) % s.n; else if (!s.msg) s.msg = { k: 'six', p: p };
    return true;
  }
  function xy(sq) { var i = sq - 1, r = Math.floor(i / 10), c = i % 10; if (r % 2) c = 9 - c; return [c, 9 - r]; }
  function svg(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me;
    var wrap = h('div', { class: 'sl-wrap' }), b = h('div', { class: 'board sl-b', style: { '--n': 10 } });
    for (var row = 0; row < 10; row++) for (var col = 0; col < 10; col++) {
      var rr = 9 - row, sq = rr * 10 + (rr % 2 ? 9 - col : col) + 1;
      var cell = h('div', { class: 'cell slc' + ((row + col) % 2 ? ' a' : ' b') }, h('small', { text: sq }));
      var here = []; for (var p = 0; p < s.n; p++) if (s.pos[p] === sq) here.push(p);
      if (here.length) { var tk = h('div', { class: 'sltk' }); here.forEach(function (p) { tk.appendChild(h('i', { class: 'dot', style: { background: ui.color(p) } })); }); cell.appendChild(tk); }
      b.appendChild(cell);
    }
    wrap.appendChild(b);
    var o = svg('svg', { viewBox: '0 0 100 100', class: 'sl-ov' });
    Object.keys(JUMP).forEach(function (k) {
      var a = xy(+k), z = xy(JUMP[k]), x1 = a[0] * 10 + 5, y1 = a[1] * 10 + 5, x2 = z[0] * 10 + 5, y2 = z[1] * 10 + 5;
      if (JUMP[k] > +k) {
        var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * 1.6, ny = dx / L * 1.6;
        o.appendChild(svg('line', { x1: x1 + nx, y1: y1 + ny, x2: x2 + nx, y2: y2 + ny, stroke: '#8d6e63', 'stroke-width': 0.9 }));
        o.appendChild(svg('line', { x1: x1 - nx, y1: y1 - ny, x2: x2 - nx, y2: y2 - ny, stroke: '#8d6e63', 'stroke-width': 0.9 }));
        for (var t = 0.1; t < 0.95; t += 0.8 / Math.max(2, Math.round(L / 6))) o.appendChild(svg('line', { x1: x1 + dx * t + nx, y1: y1 + dy * t + ny, x2: x1 + dx * t - nx, y2: y1 + dy * t - ny, stroke: '#8d6e63', 'stroke-width': 0.7 }));
      } else {
        var mx = (x1 + x2) / 2 + (y2 - y1) * 0.25, my = (y1 + y2) / 2 - (x2 - x1) * 0.25;
        o.appendChild(svg('path', { d: 'M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2, stroke: '#43a047', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round', opacity: 0.85 }));
        o.appendChild(svg('circle', { cx: x1, cy: y1, r: 1.8, fill: '#2e7d32' }));
      }
    });
    wrap.appendChild(o);
    el.appendChild(wrap);
    el.appendChild(h('div', { class: 'brow' }, C.die(s.die || null), mine ? C.btn('🎲 ' + ui.t('roll'), function () { act({ k: 'roll' }); }, 'primary') : null));
  }
  C.css('sl2-css', '.sl-wrap{position:relative;width:min(94vw,calc(100dvh - 260px),600px)}.board.sl-b{width:100%;gap:0}.slc{cursor:default;align-items:start;justify-items:start;padding:2px;border-radius:0}.slc.a{background:#fff3e0}.slc.b{background:#ffe0b2}[data-theme=dark] .slc.a{background:#3e2723}[data-theme=dark] .slc.b{background:#4e342e}.slc small{font-size:min(2.4vw,11px);color:var(--mut)}.sltk{position:absolute;inset:18% 8% 8% 8%;display:flex;flex-wrap:wrap;gap:1px;align-items:center;justify-content:center;z-index:2}.sltk .dot{width:min(3.4vw,16px);height:min(3.4vw,16px);border:2px solid #fff;box-shadow:0 1px 2px #000}.sl-ov{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}');
  C.register({
    id: 'ladders', min: 2, max: 6, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: function () { return [{ k: 'roll' }]; }, view: view,
    info: function (s, i) { return s.pos[i]; },
    s: {
      en: { ladder: '{name} climbs a ladder from {a} to {b}!', snake: '{name} slides down a snake from {a} to {b}!', six: '{name} rolled a 6 – roll again!' },
      zh: { ladder: '{name} 从 {a} 爬梯子到 {b}！', snake: '{name} 从 {a} 滑到 {b}！', six: '{name} 掷出 6——再掷一次！' },
      hi: { ladder: '{name} सीढ़ी से {a} से {b} पहुँचा!', snake: '{name} साँप से {a} से {b} फिसला!', six: '{name} का 6 आया – फिर फेंकें!' },
      es: { ladder: '¡{name} sube una escalera de {a} a {b}!', snake: '¡{name} baja por una serpiente de {a} a {b}!', six: '¡{name} sacó un 6: tira otra vez!' },
      de: { ladder: '{name} klettert eine Leiter von {a} auf {b}!', snake: '{name} rutscht eine Schlange von {a} auf {b} runter!', six: '{name} hat eine 6 – nochmal würfeln!' }
    },
    rules: {
      en: 'Take turns rolling the die and moving your token that many squares. Land at the bottom of a ladder to climb up; land on a snake’s head to slide down.\nA 6 lets you roll again. You need the exact number to land on 100 – if you roll too much, you bounce back.\nThe first player on square 100 wins.',
      zh: '轮流掷骰子并按点数前进。停在梯子底部就爬上去；停在蛇头就滑下来。\n掷出 6 可以再掷一次。必须恰好到达 100——点数多了就往回退。\n最先到达 100 格者获胜。',
      hi: 'बारी-बारी पासा फेंकें और उतने खाने आगे बढ़ें। सीढ़ी के नीचे रुकें तो ऊपर चढ़ें; साँप के मुँह पर रुकें तो नीचे फिसलें।\n6 आने पर फिर फेंकें। 100 पर पहुँचने के लिए ठीक संख्या चाहिए – ज़्यादा आए तो वापस लौटें।\nसबसे पहले 100 पर पहुँचने वाला जीतता है।',
      es: 'Por turnos, tira el dado y avanza tantas casillas. Si caes al pie de una escalera, subes; si caes en la cabeza de una serpiente, bajas.\nUn 6 te deja tirar otra vez. Necesitas el número exacto para llegar a 100; si te pasas, rebotas hacia atrás.\nGana el primero en llegar a la casilla 100.',
      de: 'Reihum würfeln und so viele Felder vorziehen. Am Fuß einer Leiter kletterst du hoch, auf einem Schlangenkopf rutschst du runter.\nEine 6 erlaubt einen weiteren Wurf. Auf 100 musst du genau treffen – würfelst du zu viel, prallst du zurück.\nWer zuerst auf Feld 100 steht, gewinnt.'
    }
  });
})();
