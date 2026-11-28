/* Dots and Boxes — 2 to 4 players. Close a box: score and move again. */
(function () {
  var C = CrbG, h = C.h, NS = 'http://www.w3.org/2000/svg';
  function setup(n) {
    var R = n === 2 ? 5 : 6, Cc = n === 2 ? 5 : 6;
    return { n: n, R: R, C: Cc, h: new Array((R + 1) * Cc).fill(-1), v: new Array(R * (Cc + 1)).fill(-1), box: new Array(R * Cc).fill(-1), turn: 0, last: null, over: false, winners: [] };
  }
  function sides(s, r, c) { // number of drawn sides of box r,c
    return (s.h[r * s.C + c] >= 0) + (s.h[(r + 1) * s.C + c] >= 0) + (s.v[r * (s.C + 1) + c] >= 0) + (s.v[r * (s.C + 1) + c + 1] >= 0);
  }
  function boxesOf(s, k, i) { // boxes touching line
    var out = [];
    if (k === 'h') { var r = Math.floor(i / s.C), c = i % s.C; if (r > 0) out.push([r - 1, c]); if (r < s.R) out.push([r, c]); }
    else { var r2 = Math.floor(i / (s.C + 1)), c2 = i % (s.C + 1); if (c2 > 0) out.push([r2, c2 - 1]); if (c2 < s.C) out.push([r2, c2]); }
    return out;
  }
  function moves(s) {
    var out = [];
    s.h.forEach(function (v, i) { if (v < 0) out.push({ k: 'h', i: i }); });
    s.v.forEach(function (v, i) { if (v < 0) out.push({ k: 'v', i: i }); });
    return out;
  }
  function apply(s, p, a) {
    if (p !== s.turn || !a || (a.k !== 'h' && a.k !== 'v')) return false;
    var arr = s[a.k]; if (a.i == null || a.i < 0 || a.i >= arr.length || arr[a.i] >= 0) return false;
    arr[a.i] = p; s.last = a;
    var got = 0;
    boxesOf(s, a.k, a.i).forEach(function (b) { if (sides(s, b[0], b[1]) === 4 && s.box[b[0] * s.C + b[1]] < 0) { s.box[b[0] * s.C + b[1]] = p; got++; } });
    if (s.box.indexOf(-1) < 0) {
      s.over = true; var best = -1, w = [];
      for (var q = 0; q < s.n; q++) { var c = s.box.filter(function (x) { return x === q; }).length; if (c > best) { best = c; w = [q]; } else if (c === best) w.push(q); }
      s.winners = w.length === s.n ? [] : w; return true;
    }
    if (!got) s.turn = (s.turn + 1) % s.n;
    return true;
  }
  function bot(s, p) {
    var ms = moves(s), take = [], safe = [], rest = [];
    ms.forEach(function (m) {
      var bs = boxesOf(s, m.k, m.i), completes = false, gives = false;
      bs.forEach(function (b) { var sd = sides(s, b[0], b[1]); if (sd === 3) completes = true; if (sd === 2) gives = true; });
      if (completes) take.push(m); else if (!gives) safe.push(m); else rest.push(m);
    });
    if (take.length) return C.pick(take);
    if (safe.length) return C.pick(safe);
    // give away the fewest boxes: pick the move whose chain is shortest (approximation: random among rest)
    return C.pick(rest);
  }
  function el(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function view(root, s, me, act, ui) {
    root.innerHTML = '';
    var mine = !s.over && s.turn === me, G = 60, P = 22, W = s.C * G + 2 * P, H = s.R * G + 2 * P;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'svgb dots' });
    s.box.forEach(function (o, i) {
      var r = Math.floor(i / s.C), c = i % s.C;
      if (o >= 0) { svg.appendChild(el('rect', { x: P + c * G + 4, y: P + r * G + 4, width: G - 8, height: G - 8, rx: 6, fill: ui.color(o), opacity: 0.55 })); }
    });
    function line(k, i, x1, y1, x2, y2) {
      var v = s[k][i], isLast = s.last && s.last.k === k && s.last.i === i;
      var g = el('g', { class: 'ln' + (v < 0 && mine ? ' free' : '') });
      g.appendChild(el('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: 'transparent', 'stroke-width': 26, 'stroke-linecap': 'round' }));
      g.appendChild(el('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'vis', stroke: v >= 0 ? ui.color(v) : 'var(--line)', 'stroke-width': v >= 0 ? (isLast ? 9 : 7) : 4, 'stroke-linecap': 'round', 'stroke-dasharray': v >= 0 ? '' : '2 8' }));
      if (v < 0 && mine) g.addEventListener('click', function () { act({ k: k, i: i }); });
      svg.appendChild(g);
    }
    for (var r = 0; r <= s.R; r++) for (var c = 0; c < s.C; c++) line('h', r * s.C + c, P + c * G, P + r * G, P + (c + 1) * G, P + r * G);
    for (r = 0; r < s.R; r++) for (c = 0; c <= s.C; c++) line('v', r * (s.C + 1) + c, P + c * G, P + r * G, P + c * G, P + (r + 1) * G);
    for (r = 0; r <= s.R; r++) for (c = 0; c <= s.C; c++) svg.appendChild(el('circle', { cx: P + c * G, cy: P + r * G, r: 5, fill: 'var(--fg)' }));
    root.appendChild(svg);
  }
  C.css('dots-css', '.dots .ln.free{cursor:pointer}.dots .ln.free:hover .vis{stroke:var(--acc);stroke-dasharray:none;stroke-width:6}');
  C.register({
    id: 'dots', min: 2, max: 4, setup: setup, active: function (s) { return [s.turn]; }, moves: moves, apply: apply, bot: bot, view: view,
    info: function (s, i) { return '▣ ' + s.box.filter(function (x) { return x === i; }).length; },
    rules: {
      en: 'Take turns drawing one line between two neighbouring dots.\nIf your line completes the fourth side of a box, the box is yours and you must draw another line.\nWhen all boxes are taken, the player with the most boxes wins. Careful: drawing the third side of a box gives it away!',
      zh: '轮流在相邻两点之间画一条线。\n如果你的线画出了一个格子的第四条边，这个格子归你，并且你必须再画一条线。\n所有格子都被占领后，格子最多者获胜。注意：画出格子的第三条边就等于送给别人！',
      hi: 'बारी-बारी दो पास के बिंदुओं के बीच एक रेखा खींचें।\nअगर आपकी रेखा किसी डिब्बे की चौथी भुजा पूरी करे, तो डिब्बा आपका है और आपको एक और रेखा खींचनी होगी।\nसारे डिब्बे भरने पर सबसे ज़्यादा डिब्बों वाला जीतता है। सावधान: तीसरी भुजा खींचना डिब्बा दूसरे को देना है!',
      es: 'Por turnos, traza una línea entre dos puntos vecinos.\nSi tu línea cierra el cuarto lado de una caja, la caja es tuya y debes trazar otra línea.\nCuando todas las cajas están tomadas, gana quien tenga más. Cuidado: trazar el tercer lado regala la caja.',
      de: 'Reihum zieht jeder eine Linie zwischen zwei benachbarten Punkten.\nSchließt deine Linie die vierte Seite eines Kästchens, gehört es dir und du musst noch eine Linie ziehen.\nSind alle Kästchen vergeben, gewinnt, wer die meisten hat. Vorsicht: Die dritte Seite zu ziehen verschenkt das Kästchen!'
    }
  });
})();
