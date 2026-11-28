/* Hex Claim — claim hexagons; when the board is full, your largest connected group is your score. */
(function () {
  var C = CrbG, NS = 'http://www.w3.org/2000/svg', D = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
  var G = {};
  function geo(R) {
    if (G[R]) return G[R];
    var cube = [], idx = {};
    for (var x = -R; x <= R; x++) for (var y = -R; y <= R; y++) { var z = -x - y; if (Math.abs(z) <= R) { idx[x + ',' + y + ',' + z] = cube.length; cube.push([x, y, z]); } }
    var nbs = cube.map(function (c) { return D.map(function (d) { var k = (c[0] + d[0]) + ',' + (c[1] + d[1]) + ',' + (c[2] + d[2]); return k in idx ? idx[k] : -1; }).filter(function (j) { return j >= 0; }); });
    return (G[R] = { cube: cube, nbs: nbs });
  }
  function radius(n) { return n <= 2 ? 4 : 5; }
  function setup(n) { var g = geo(radius(n)), cells = new Array(g.cube.length).fill(-1); return { n: n, R: radius(n), cells: cells, turn: 0, last: -1, over: false, winners: [] }; }
  function groups(s, p) { var g = geo(s.R), seen = {}, best = 0; s.cells.forEach(function (v, i) { if (v !== p || seen[i]) return; var st = [i], n = 0; seen[i] = 1; while (st.length) { var k = st.pop(); n++; g.nbs[k].forEach(function (j) { if (!seen[j] && s.cells[j] === p) { seen[j] = 1; st.push(j); } }); } best = Math.max(best, n); }); return best; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a || !(a.i >= 0 && a.i < s.cells.length) || s.cells[a.i] >= 0) return false;
    s.cells[a.i] = p; s.last = a.i;
    if (s.cells.indexOf(-1) < 0) { var sc = C.range(s.n).map(function (q) { return groups(s, q); }), m = Math.max.apply(null, sc); s.over = true; s.winners = C.range(s.n).filter(function (q) { return sc[q] === m; }); if (s.winners.length === s.n) s.winners = []; return true; }
    s.turn = (p + 1) % s.n; return true;
  }
  function moves(s) { var o = []; s.cells.forEach(function (v, i) { if (v < 0) o.push({ i: i }); }); return o; }
  function bot(s, p) {
    var g = geo(s.R), best = null, bv = -1e9;
    s.cells.forEach(function (v, i) {
      if (v >= 0) return;
      var own = g.nbs[i].filter(function (j) { return s.cells[j] === p; }).length, opp = g.nbs[i].filter(function (j) { return s.cells[j] >= 0 && s.cells[j] !== p; }).length;
      var t = C.clone(s); t.cells[i] = p; var mine = groups(t, p), cut = 0;
      for (var q = 0; q < s.n; q++) if (q !== p) { var b = C.clone(s); b.cells[i] = q; cut = Math.max(cut, groups(b, q) - groups(s, q)); }
      var val = mine * 3 + cut * 2 + own * 0.5 + opp * 0.3 + Math.random();
      if (val > bv) { bv = val; best = i; }
    });
    return { i: best };
  }
  function se(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var g = geo(s.R), mine = !s.over && s.turn === me, S = Math.sqrt(3);
    var W = (2 * s.R + 1) * S + 1, H = (2 * s.R) * 1.5 + 3;
    var svg = se('svg', { viewBox: (-W / 2) + ' ' + (-H / 2) + ' ' + W + ' ' + H, class: 'svgb hx' });
    g.cube.forEach(function (c, i) {
      var cx = S * (c[0] + c[2] / 2), cy = 1.5 * c[2], pts = [];
      for (var k = 0; k < 6; k++) { var an = Math.PI / 180 * (60 * k - 30); pts.push((cx + 0.97 * Math.cos(an)).toFixed(3) + ',' + (cy + 0.97 * Math.sin(an)).toFixed(3)); }
      var v = s.cells[i];
      var poly = se('polygon', { points: pts.join(' '), fill: v >= 0 ? ui.color(v) : 'var(--hover)', stroke: i === s.last ? 'var(--fg)' : 'var(--line)', 'stroke-width': i === s.last ? 0.14 : 0.05, class: v < 0 && mine ? 'free' : '' });
      if (v < 0 && mine) poly.addEventListener('click', function () { act({ i: i }); });
      svg.appendChild(poly);
    });
    el.appendChild(svg);
  }
  C.css('hx-css', '.hx .free{cursor:pointer}.hx .free:hover{fill:var(--line)}');
  C.register({
    id: 'hexclaim', min: 2, max: 4, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '⬢ ' + groups(s, i); },
    rules: {
      en: 'Take turns claiming one free hexagon.\nWhen every hexagon is taken, each player scores the size of their largest connected group (hexagons touching side by side). The biggest group wins.\nGrow your own group – and cut others apart!',
      zh: '轮流占领一个空的六边形。\n所有六边形都被占领后，每位玩家以其最大连通区域（边相邻的六边形）的大小计分。最大的区域获胜。\n扩大自己的区域——并把别人切断！',
      hi: 'बारी-बारी एक ख़ाली षट्भुज पर क़ब्ज़ा करें।\nजब सारे षट्भुज भर जाएँ, हर खिलाड़ी का स्कोर उसके सबसे बड़े जुड़े समूह (भुजा से भुजा मिलते षट्भुज) का आकार है। सबसे बड़ा समूह जीतता है।\nअपना समूह बढ़ाएँ – और दूसरों के टुकड़े करें!',
      es: 'Por turnos, conquista un hexágono libre.\nCuando todos estén ocupados, cada jugador puntúa el tamaño de su mayor grupo conectado (hexágonos que se tocan por un lado). Gana el grupo más grande.\nHaz crecer tu grupo… ¡y corta los de los demás!',
      de: 'Reihum besetzt jeder ein freies Sechseck.\nSind alle besetzt, zählt für jeden die Größe seiner größten zusammenhängenden Gruppe (Sechsecke, die sich an einer Seite berühren). Die größte Gruppe gewinnt.\nLass deine Gruppe wachsen – und schneide die anderen auseinander!'
    }
  });
})();
