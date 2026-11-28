/* Nine Men's Morris — placing, moving, flying with three pieces, mills remove pieces. */
(function () {
  var C = CrbG, NS = 'http://www.w3.org/2000/svg';
  var XY = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
  var ADJ = [[1, 9], [0, 2, 4], [1, 14], [4, 10], [1, 3, 5, 7], [4, 13], [7, 11], [4, 6, 8], [7, 12], [0, 10, 21], [3, 9, 11, 18], [6, 10, 15], [8, 13, 17], [5, 12, 14, 20], [2, 13, 23], [11, 16], [15, 17, 19], [12, 16], [10, 19], [16, 18, 20, 22], [13, 19], [9, 22], [19, 21, 23], [14, 22]];
  var MILLS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23], [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]];
  function setup() { return { pts: new Array(24).fill(-1), hand: [9, 9], turn: 0, rm: false, quiet: 0, last: null, over: false, winners: [] }; }
  function inMill(pts, i) { var p = pts[i]; return p >= 0 && MILLS.some(function (m) { return m.indexOf(i) >= 0 && m.every(function (j) { return pts[j] === p; }); }); }
  function count(s, p) { return s.pts.filter(function (x) { return x === p; }).length; }
  function legal(s, p) {
    var out = [], i;
    if (s.rm) {
      var opp = 1 - p, all = [], free = [];
      for (i = 0; i < 24; i++) if (s.pts[i] === opp) { all.push(i); if (!inMill(s.pts, i)) free.push(i); }
      return (free.length ? free : all).map(function (i) { return { k: 'r', i: i }; });
    }
    if (s.hand[p] > 0) { for (i = 0; i < 24; i++) if (s.pts[i] < 0) out.push({ k: 'p', i: i }); return out; }
    var fly = count(s, p) === 3;
    for (i = 0; i < 24; i++) if (s.pts[i] === p) {
      (fly ? C.range(24) : ADJ[i]).forEach(function (t) { if (s.pts[t] < 0) out.push({ k: 'm', f: i, t: t }); });
    }
    return out;
  }
  function same(a, b) { return a.k === b.k && a.i === b.i && a.f === b.f && a.t === b.t; }
  function apply(s, p, a) {
    if (p !== s.turn || !a || s.over) return false;
    if (!legal(s, p).some(function (m) { return same(m, a); })) return false;
    s.msg = null;
    if (a.k === 'r') {
      s.pts[a.i] = -1; s.rm = false; s.last = { r: a.i };
      var opp = 1 - p;
      if (count(s, opp) + s.hand[opp] < 3) { s.over = true; s.winners = [p]; return true; }
      return next(s, p);
    }
    var at;
    if (a.k === 'p') { s.pts[a.i] = p; s.hand[p]--; at = a.i; s.last = { t: a.i }; }
    else { s.pts[a.t] = p; s.pts[a.f] = -1; at = a.t; s.last = { f: a.f, t: a.t }; }
    if (inMill(s.pts, at)) { s.rm = true; s.quiet = 0; s.msg = { k: 'mill', p: p }; return true; }
    if (s.hand[0] === 0 && s.hand[1] === 0) s.quiet++;
    return next(s, p);
  }
  function next(s, p) {
    s.turn = 1 - p;
    if (!legal(s, s.turn).length) { s.over = true; s.winners = [p]; s.msg = { k: 'blocked', p: s.turn }; }
    else if (s.quiet >= 60) { s.over = true; s.winners = []; s.msg = { k: 'quiet' }; }
    return true;
  }
  function bot(s, p) {
    var ms = legal(s, p), best = null, bv = -1e9;
    ms.forEach(function (m) {
      var c = C.clone(s); apply(c, p, m); var v = Math.random();
      if (c.over && c.winners[0] === p) v += 1000;
      if (c.rm && c.turn === p) v += 50;
      if (m.k === 'r') { v += 10; var t = C.clone(s); t.pts[m.i] = p; if (inMill(t.pts, m.i)) v += 20; } // remove pieces that block our mills
      // avoid letting the opponent complete a mill next
      if (!c.over && c.turn !== p) legal(c, 1 - p).forEach(function (r) { if (r.k === 'r') return; var d = C.clone(c); apply(d, 1 - p, r); if (d.rm) v -= 15; });
      if (v > bv) { bv = v; best = m; }
    });
    return best;
  }
  function svgEl(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function view(root, s, me, act, ui) {
    root.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me, ms = mine ? legal(s, me) : [];
    var G = 60, P = 30, S = 6 * G + 2 * P;
    var svg = svgEl('svg', { viewBox: '0 0 ' + S + ' ' + S, class: 'svgb morris' });
    svg.appendChild(svgEl('rect', { x: 4, y: 4, width: S - 8, height: S - 8, rx: 18, fill: 'var(--board)' }));
    [[0, 6], [1, 5], [2, 4]].forEach(function (q) { var a = P + q[0] * G, b = (q[1] - q[0]) * G; svg.appendChild(svgEl('rect', { x: a, y: a, width: b, height: b, fill: 'none', stroke: 'var(--board2)', 'stroke-width': 4 })); });
    [[3, 0, 3, 2], [3, 4, 3, 6], [0, 3, 2, 3], [4, 3, 6, 3]].forEach(function (l) { svg.appendChild(svgEl('line', { x1: P + l[0] * G, y1: P + l[1] * G, x2: P + l[2] * G, y2: P + l[3] * G, stroke: 'var(--board2)', 'stroke-width': 4 })); });
    var targets = ms.filter(function (m) { return m.k === 'm' && m.f === mem.sel; }).map(function (m) { return m.t; });
    XY.forEach(function (xy, i) {
      var x = P + xy[0] * G, y = P + xy[1] * G, v = s.pts[i];
      var can = ms.some(function (m) { return (m.k === 'p' || m.k === 'r') && m.i === i || (m.k === 'm' && m.f === i); }) || targets.indexOf(i) >= 0;
      var g = svgEl('g', { class: 'pt' + (can ? ' can' : '') });
      g.appendChild(svgEl('circle', { cx: x, cy: y, r: 24, fill: 'transparent' }));
      g.appendChild(svgEl('circle', { cx: x, cy: y, r: 7, fill: 'var(--board2)' }));
      if (v >= 0) g.appendChild(svgEl('circle', { cx: x, cy: y, r: 20, fill: v === 0 ? '#f5f5f5' : '#222', stroke: mem.sel === i ? '#fbc02d' : (s.last && (s.last.t === i) ? 'var(--acc)' : '#777'), 'stroke-width': mem.sel === i || (s.last && s.last.t === i) ? 5 : 2 }));
      if (can && v < 0) g.appendChild(svgEl('circle', { cx: x, cy: y, r: 9, fill: 'var(--acc)', opacity: 0.6 }));
      if (can && s.rm && v >= 0) g.appendChild(svgEl('text', { x: x, y: y + 7, 'text-anchor': 'middle', 'font-size': 22, fill: '#e53935' }, null)).textContent = '✕';
      g.addEventListener('click', function () {
        if (!mine) return;
        if (s.rm || s.hand[me] > 0) { var m = ms.filter(function (m) { return m.i === i; })[0]; if (m) act(m); return; }
        if (targets.indexOf(i) >= 0) { var f = mem.sel; mem.sel = null; act({ k: 'm', f: f, t: i }); return; }
        mem.sel = s.pts[i] === me && mem.sel !== i ? i : null; view(root, s, me, act, ui);
      });
      svg.appendChild(g);
    });
    root.appendChild(svg);
    if (mine && s.rm) root.appendChild(C.h('p', { class: 'note', text: ui.t('remove') }));
  }
  C.css('morris-css', '.morris .pt.can{cursor:pointer}');
  C.register({
    id: 'morris', min: 2, max: 2, setup: setup, active: function (s) { return [s.turn]; }, moves: legal, apply: apply, bot: bot, view: view,
    info: function (s, i) { return (i === 0 ? '⚪ ' : '⚫ ') + count(s, i) + (s.hand[i] ? ' (+' + s.hand[i] + ')' : ''); },
    s: {
      en: { mill: '{name} made a mill!', remove: 'Mill! Tap an opponent piece to remove it.', blocked: '{name} cannot move.', quiet: 'No mill for 30 moves each – draw.' },
      zh: { mill: '{name} 成磨了！', remove: '成磨！点击对方一枚棋子将其移除。', blocked: '{name} 无法移动。', quiet: '双方各 30 步未成磨——平局。' },
      hi: { mill: '{name} ने मिल बनाई!', remove: 'मिल! विरोधी की एक गोटी हटाने के लिए टैप करें।', blocked: '{name} चल नहीं सकता।', quiet: '30-30 चालों में कोई मिल नहीं – बराबरी।' },
      es: { mill: '¡{name} hizo molino!', remove: '¡Molino! Toca una ficha rival para quitarla.', blocked: '{name} no puede mover.', quiet: '30 jugadas cada uno sin molino: tablas.' },
      de: { mill: '{name} hat eine Mühle!', remove: 'Mühle! Tipp einen gegnerischen Stein an, um ihn zu entfernen.', blocked: '{name} kann nicht ziehen.', quiet: 'Je 30 Züge ohne Mühle – unentschieden.' }
    },
    rules: {
      en: 'Each player has 9 pieces. First, take turns placing them on empty points. Then move a piece along a line to a free neighbouring point.\nThree of your pieces in a row on a line form a mill: you then remove one opponent piece (pieces in a mill are protected unless there is nothing else).\nWith only three pieces left you may fly to any free point. A player with fewer than three pieces or no legal move loses.',
      zh: '每人 9 枚棋子。先轮流把棋子放在空点上，然后沿线把棋子移到相邻的空点。\n同一条线上连成三枚即成“磨”：你可以移除对方一枚棋子（在磨中的棋子受保护，除非对方只剩磨中的棋子）。\n只剩三枚棋子时可以“飞”到任意空点。棋子少于三枚或无法移动者输。',
      hi: 'हर खिलाड़ी के पास 9 गोटियाँ हैं। पहले बारी-बारी उन्हें ख़ाली बिंदुओं पर रखें। फिर किसी गोटी को लाइन पर पास के ख़ाली बिंदु तक चलाएँ।\nएक लाइन पर आपकी तीन गोटियाँ मिल बनाती हैं: तब विरोधी की एक गोटी हटाएँ (मिल वाली गोटियाँ सुरक्षित हैं, जब तक कोई और न हो)।\nसिर्फ़ तीन गोटियाँ बचें तो आप किसी भी ख़ाली बिंदु पर उड़ सकते हैं। तीन से कम गोटियों या बिना चाल वाला हारता है।',
      es: 'Cada jugador tiene 9 fichas. Primero, por turnos, colócalas en puntos libres. Después mueve una ficha por una línea a un punto vecino libre.\nTres fichas tuyas en línea forman un molino: quitas una ficha rival (las fichas en molino están protegidas salvo que no haya otras).\nCon solo tres fichas puedes volar a cualquier punto libre. Pierde quien tenga menos de tres fichas o no pueda mover.',
      de: 'Jeder hat 9 Steine. Zuerst setzt ihr sie abwechselnd auf freie Punkte. Danach zieht ihr einen Stein entlang einer Linie auf einen freien Nachbarpunkt.\nDrei eigene Steine auf einer Linie sind eine Mühle: Du nimmst dem Gegner einen Stein weg (Steine in einer Mühle sind geschützt, außer es gibt keine anderen).\nMit nur drei Steinen darfst du springen. Wer weniger als drei Steine hat oder nicht ziehen kann, verliert.'
    }
  });
})();
