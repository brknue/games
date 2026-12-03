/* Hex — connect your two sides of an 11×11 rhombus. Player 1 joins top and bottom, player 2 left and right.
   Includes the swap rule. The computer measures each side's shortest connection (counting "bridges" – two stones
   with two empty cells between them – as already connected) and keeps its own bridges alive. */
(function () {
  var C = CrbG, h = C.h, N = 11, NN = N * N;
  var NB = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]];
  // bridge: target offset and its two carrier cells
  var BR = [[-2, 1, -1, 0, -1, 1], [-1, 2, -1, 1, 0, 1], [1, 1, 0, 1, 1, 0], [2, -1, 1, 0, 1, -1], [1, -2, 1, -1, 0, -1], [-1, -1, 0, -1, -1, 0]];
  function rc(i) { return [(i / N) | 0, i % N]; }
  function at(r, c) { return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1; }
  function setup() { return { n: 2, b: new Array(NN).fill(-1), turn: 0, mv: 0, last: -1, swapped: false, path: null, over: false, winners: [] }; }
  /* winning chain for p, or null. p = 0: row 0 → row N-1; p = 1: column 0 → column N-1 */
  function chain(b, p) {
    var prev = {}, q = [];
    for (var k = 0; k < N; k++) { var s = p === 0 ? at(0, k) : at(k, 0); if (b[s] === p) { prev[s] = -1; q.push(s); } }
    while (q.length) {
      var i = q.shift(), x = rc(i);
      if ((p === 0 && x[0] === N - 1) || (p === 1 && x[1] === N - 1)) { var path = []; while (i !== -1) { path.push(i); i = prev[i]; } return path; }
      for (var d = 0; d < 6; d++) { var j = at(x[0] + NB[d][0], x[1] + NB[d][1]); if (j >= 0 && b[j] === p && prev[j] == null) { prev[j] = i; q.push(j); } }
    }
    return null;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'swap') {
      if (s.mv !== 1 || p !== 1 || s.swapped) return false;
      var i0 = s.b.indexOf(0), x0 = rc(i0);
      s.b[i0] = -1; var m = at(x0[1], x0[0]); s.b[m] = 1; s.last = m; s.swapped = true; s.mv++; s.turn = 0;
      s.msg = { k: 'swapped', p: p };
      return true;
    }
    var i = a.i;
    if (i == null || i < 0 || i >= NN || s.b[i] !== -1) return false;
    s.b[i] = p; s.last = i; s.mv++; s.msg = null;
    var path = chain(s.b, p);
    if (path) { s.over = true; s.winners = [p]; s.path = path; return true; }
    s.turn = 1 - p;
    return true;
  }
  function moves(s, p) {
    if (s.over || p !== s.turn) return [];
    var out = [];
    for (var i = 0; i < NN; i++) if (s.b[i] === -1) out.push({ i: i });
    if (s.mv === 1 && p === 1 && !s.swapped) out.push({ k: 'swap' });
    return out;
  }

  /* ---------- computer player ---------- */
  /* shortest connection for p: own stones cost 0, empty 1, enemy blocks. Bridges with both carriers free connect for free. */
  function dist(b, p) {
    var D = new Array(NN).fill(1e9), done = new Array(NN).fill(false), o = 1 - p;
    function cost(i) { return b[i] === p ? 0 : b[i] === -1 ? 1 : 1e9; }
    function free(i) { return i >= 0 && b[i] !== o; }
    var heap = [];
    function push(i, d) { if (d < D[i]) { D[i] = d; heap.push([d, i]); } }
    for (var k = 0; k < N; k++) {
      var s0 = p === 0 ? at(0, k) : at(k, 0); if (b[s0] !== o) push(s0, cost(s0));
      // edge template: a cell on the second line with both edge cells in front of it free
      var s1 = p === 0 ? at(1, k) : at(k, 1), e1 = p === 0 ? at(0, k) : at(k, 0), e2 = p === 0 ? at(0, k + 1) : at(k + 1, 0);
      if (s1 >= 0 && b[s1] !== o && e2 >= 0 && b[e1] === -1 && b[e2] === -1) push(s1, cost(s1));
    }
    while (heap.length) {
      var bi = 0; for (var q = 1; q < heap.length; q++) if (heap[q][0] < heap[bi][0]) bi = q;
      var top = heap[bi]; heap[bi] = heap[heap.length - 1]; heap.pop();
      var i = top[1]; if (done[i] || top[0] > D[i]) continue; done[i] = true;
      var x = rc(i);
      if ((p === 0 && x[0] === N - 1) || (p === 1 && x[1] === N - 1)) return D[i];
      // reaching the far edge through an edge template
      if ((p === 0 && x[0] === N - 2) || (p === 1 && x[1] === N - 2)) {
        var f1 = p === 0 ? at(N - 1, x[1] - 1) : at(x[0] - 1, N - 1), f2 = p === 0 ? at(N - 1, x[1]) : at(x[0], N - 1);
        if (f1 >= 0 && f2 >= 0 && b[f1] === -1 && b[f2] === -1) return D[i];
      }
      for (var d = 0; d < 6; d++) { var j = at(x[0] + NB[d][0], x[1] + NB[d][1]); if (j >= 0 && b[j] !== o) push(j, D[i] + cost(j)); }
      for (var e = 0; e < 6; e++) {
        var t = at(x[0] + BR[e][0], x[1] + BR[e][1]), c1 = at(x[0] + BR[e][2], x[1] + BR[e][3]), c2 = at(x[0] + BR[e][4], x[1] + BR[e][5]);
        if (t >= 0 && b[t] !== o && free(c1) && free(c2) && b[c1] === -1 && b[c2] === -1) push(t, D[i] + cost(t));
      }
    }
    return 1e6;
  }
  function bot(s, p) {
    var o = 1 - p, b = s.b, center = at((N / 2) | 0, (N / 2) | 0);
    if (s.mv === 0) { var opts = [at(3, 7), at(7, 3), at(4, 5), at(6, 5), at(5, 4)]; return { i: C.pick(opts) }; }
    if (s.mv === 1 && p === 1 && !s.swapped) {
      var x0 = rc(b.indexOf(0));
      if (Math.abs(x0[0] - 5) + Math.abs(x0[1] - 5) <= 3) return { k: 'swap' };
    }
    // save an attacked bridge first
    if (s.last >= 0 && b[s.last] === o) {
      var lx = rc(s.last);
      for (var e = 0; e < 6; e++) { // is the last stone a carrier of one of our bridges?
        for (var k = 0; k < 2; k++) {
          // find stones A,B of ours with carriers {last, other}
          var ax = lx[0] - BR[e][2 + k * 2], ay = lx[1] - BR[e][3 + k * 2], A = at(ax, ay), B = at(ax + BR[e][0], ay + BR[e][1]);
          var other = at(ax + BR[e][2 + (1 - k) * 2], ay + BR[e][3 + (1 - k) * 2]);
          if (A >= 0 && B >= 0 && other >= 0 && b[A] === p && b[B] === p && b[other] === -1) return { i: other };
        }
      }
    }
    var best = -1, bv = -1e18, base = dist(b, o);
    for (var i = 0; i < NN; i++) {
      if (b[i] !== -1) continue;
      b[i] = p;
      var my = dist(b, p), th = dist(b, o);
      b[i] = -1;
      if (my === 0) return { i: i };
      var x = rc(i), cx = Math.abs(x[0] - 5) + Math.abs(x[1] - 5);
      var v = th * 1.0 - my * 1.15 - cx * 0.02 + (th > base ? 0.3 : 0) + Math.random() * 0.01;
      if (v > bv) { bv = v; best = i; }
    }
    return { i: best >= 0 ? best : center };
  }

  /* ---------- board ---------- */
  var NS = 'http://www.w3.org/2000/svg', R = 20, WID = Math.sqrt(3) * R;
  function se(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function center(i) { var x = rc(i); return [WID * (x[1] + x[0] / 2) + WID, 1.5 * R * x[0] + R * 1.6]; }
  function hexPts(cx, cy, r) { var p = []; for (var k = 0; k < 6; k++) { var a = Math.PI / 180 * (60 * k - 30); p.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2)); } return p.join(' '); }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me;
    var c0 = center(0), c1 = center(N - 1), c2 = center(NN - N), c3 = center(NN - 1);
    var vw = c3[0] + WID, vh = c3[1] + R * 1.6;
    var svg = se('svg', { viewBox: '0 0 ' + vw.toFixed(1) + ' ' + vh.toFixed(1), class: 'hexsvg', role: 'img', 'aria-label': 'Hex board' });
    // coloured borders: player 1 (index 0) top & bottom, player 2 left & right
    function edge(a, b2, col) { svg.appendChild(se('line', { x1: a[0], y1: a[1], x2: b2[0], y2: b2[1], stroke: col, 'stroke-width': 9, 'stroke-linecap': 'round' })); }
    edge([c0[0] - WID / 2, c0[1] - R * 1.2], [c1[0] + WID / 2, c1[1] - R * 1.2], ui.color(0));
    edge([c2[0] - WID / 2, c2[1] + R * 1.2], [c3[0] + WID / 2, c3[1] + R * 1.2], ui.color(0));
    edge([c0[0] - WID * 0.95, c0[1] - R * 0.5], [c2[0] - WID * 0.95, c2[1] + R * 0.5], ui.color(1));
    edge([c1[0] + WID * 0.95, c1[1] - R * 0.5], [c3[0] + WID * 0.95, c3[1] + R * 0.5], ui.color(1));
    var path = s.path ? s.path : [];
    for (var i = 0; i < NN; i++) (function (i) {
      var c = center(i), v = s.b[i], can = mine && v === -1;
      var g = se('g', { class: 'hx' + (can ? ' can' : '') });
      g.appendChild(se('polygon', { points: hexPts(c[0], c[1], R - 0.6), fill: v === -1 ? 'var(--bg)' : ui.color(v), stroke: 'var(--line)', 'stroke-width': 1.2 }));
      if (path.indexOf(i) >= 0) g.appendChild(se('circle', { cx: c[0], cy: c[1], r: R * 0.28, fill: '#fff', opacity: 0.85 }));
      else if (i === s.last) g.appendChild(se('circle', { cx: c[0], cy: c[1], r: R * 0.22, fill: 'none', stroke: '#fff', 'stroke-width': 2.5 }));
      g.addEventListener('click', function () { if (can) act({ i: i }); });
      svg.appendChild(g);
    })(i);
    el.appendChild(h('div', { class: 'hexwrap' }, svg));
    var row = [];
    if (mine && s.mv === 1 && me === 1 && !s.swapped) row.push(C.btn('⇄ ' + ui.t('swap'), function () { act({ k: 'swap' }); }));
    if (row.length) el.appendChild(C.row.apply(null, row));
    if (me >= 0 && !s.over) el.appendChild(h('p', { class: 'note center', text: ui.t(me === 0 ? 'goalTB' : 'goalLR') + (mine && s.mv === 1 && me === 1 && !s.swapped ? ' ' + ui.t('swapHint') : '') }));
  }
  C.css('hex-css', '.hexwrap{width:min(96vw,calc((100dvh - 230px) * 1.55),820px);margin:0 auto}.hexsvg{width:100%;height:auto;display:block;touch-action:manipulation;user-select:none}.hexsvg .hx.can{cursor:pointer}.hexsvg .hx.can:hover polygon{fill:var(--hover)}');
  C.register({
    id: 'hex', min: 2, max: 2, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view, botDelay: 500,
    info: function (s, i) { return i === 0 ? '↕' : '↔'; },
    s: {
      en: { swap: 'Swap', swapped: '{name} used the swap rule and took the first stone.', swapHint: 'You may also swap: take over the first stone instead of placing one.', goalTB: 'Connect the top and bottom edges (your colour).', goalLR: 'Connect the left and right edges (your colour).' },
      zh: { swap: '交换', swapped: '{name} 使用了交换规则，接管了第一颗棋子。', swapHint: '你也可以交换：接管第一颗棋子，而不是自己落子。', goalTB: '连接上边和下边（你的颜色）。', goalLR: '连接左边和右边（你的颜色）。' },
      hi: { swap: 'अदला-बदली', swapped: '{name} ने स्वैप नियम से पहला पत्थर ले लिया।', swapHint: 'आप स्वैप भी कर सकते हैं: अपना पत्थर रखने की जगह पहला पत्थर ले लें।', goalTB: 'ऊपर और नीचे की किनारियाँ जोड़ें (आपका रंग)।', goalLR: 'बाएँ और दाएँ की किनारियाँ जोड़ें (आपका रंग)।' },
      es: { swap: 'Cambiar', swapped: '{name} usó la regla de cambio y se quedó la primera piedra.', swapHint: 'También puedes cambiar: quedarte la primera piedra en vez de poner una.', goalTB: 'Une los bordes de arriba y abajo (tu color).', goalLR: 'Une los bordes izquierdo y derecho (tu color).' },
      de: { swap: 'Tauschen', swapped: '{name} hat die Tauschregel genutzt und den ersten Stein übernommen.', swapHint: 'Du darfst auch tauschen: Übernimm den ersten Stein, statt selbst zu setzen.', goalTB: 'Verbinde die obere und untere Kante (deine Farbe).', goalLR: 'Verbinde die linke und rechte Kante (deine Farbe).' }
    },
    rules: {
      en: 'Players take turns placing a stone of their colour on any empty hexagon. Stones never move.\nThe first player wins by connecting the top and bottom edges with an unbroken chain of their stones; the second player connects the left and right edges.\nA game of Hex can never end in a draw. Because moving first is a big advantage, the second player may answer the very first stone by swapping: they take that stone over (mirrored to their colour) instead of placing one.',
      zh: '玩家轮流在任意空的六边形格子上放一颗自己颜色的棋子，棋子不会移动。\n先手要用一条不间断的棋子链连接上下两边；后手要连接左右两边。\n六角连棋永远不会平局。由于先手优势很大，后手可以在第一步时选择交换：接管那颗棋子（翻转为自己的颜色），而不是自己落子。',
      hi: 'खिलाड़ी बारी-बारी किसी भी ख़ाली षट्कोण पर अपने रंग का पत्थर रखते हैं। पत्थर कभी नहीं हिलते।\nपहला खिलाड़ी अपने पत्थरों की अटूट कड़ी से ऊपर और नीचे की किनारी जोड़कर जीतता है; दूसरा खिलाड़ी बाईं और दाईं किनारी जोड़ता है।\nहेक्स कभी बराबरी पर ख़त्म नहीं होता। पहले चलने का बड़ा फ़ायदा है, इसलिए दूसरा खिलाड़ी सबसे पहले पत्थर के जवाब में अदला-बदली कर सकता है: अपना रखने की जगह वह पत्थर (अपने रंग में, उलटकर) ले लेता है।',
      es: 'Por turnos, cada jugador pone una piedra de su color en cualquier hexágono vacío. Las piedras nunca se mueven.\nEl primer jugador gana uniendo los bordes de arriba y abajo con una cadena continua de sus piedras; el segundo une los bordes izquierdo y derecho.\nEl Hex nunca termina en empate. Como empezar es una gran ventaja, el segundo jugador puede responder a la primera piedra cambiando: se queda esa piedra (reflejada a su color) en lugar de poner una.',
      de: 'Abwechselnd setzt jeder einen Stein seiner Farbe auf ein beliebiges leeres Sechseck. Steine werden nie bewegt.\nDer erste Spieler gewinnt, wenn er die obere und untere Kante mit einer ununterbrochenen Kette seiner Steine verbindet; der zweite verbindet die linke und rechte Kante.\nHex kann nie unentschieden enden. Weil Anfangen ein großer Vorteil ist, darf der zweite Spieler auf den allerersten Stein mit Tauschen antworten: Er übernimmt diesen Stein (gespiegelt in seine Farbe), statt selbst zu setzen.'
    }
  });
  C.games.hex._t = { setup: setup, chain: chain, dist: dist, apply: apply, N: N };
})();
