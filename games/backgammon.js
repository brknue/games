/* Backgammon — full rules: hitting, entering from the bar, bearing off, "play as many dice as you can" and
   "if only one die can be played, play the larger", gammons and backgammons. The computer looks at every
   possible way to play its roll and picks the position it likes best (race, blots, points, primes). */
(function () {
  var C = CrbG, h = C.h, BAR = -1, OFF = 99;
  /* Board: b[i] > 0 = player 0 checkers on point i, b[i] < 0 = player 1. Player 0 moves 23 → 0 and bears off below 0,
     player 1 moves 0 → 23 and bears off above 23. */
  function setup() {
    var b = new Array(24).fill(0);
    b[23] = 2; b[12] = 5; b[7] = 3; b[5] = 5;
    b[0] = -2; b[11] = -5; b[16] = -3; b[18] = -5;
    return { n: 2, b: b, bar: [0, 0], off: [0, 0], turn: C.rnd(2), phase: 'roll', dice: [], rolled: [], snap: null, moved: 0, last: [], over: false, winners: [] };
  }
  function own(b, i, p) { return p === 0 ? Math.max(b[i], 0) : Math.max(-b[i], 0); }
  function opp(b, i, p) { return own(b, i, 1 - p); }
  function homeAll(st, p) {
    if (st.bar[p]) return false;
    for (var i = 0; i < 24; i++) if (own(st.b, i, p) && (p === 0 ? i > 5 : i < 18)) return false;
    return true;
  }
  /* every single-checker move with die d */
  function single(st, p, d) {
    var out = [], b = st.b;
    if (st.bar[p]) {
      var e = p === 0 ? 24 - d : d - 1;
      if (opp(b, e, p) <= 1) out.push({ f: BAR, t: e, d: d });
      return out;
    }
    var home = homeAll(st, p);
    for (var i = 0; i < 24; i++) {
      if (!own(b, i, p)) continue;
      var t = p === 0 ? i - d : i + d;
      if (t >= 0 && t <= 23) { if (opp(b, t, p) <= 1) out.push({ f: i, t: t, d: d }); continue; }
      if (!home) continue;
      if (t === -1 || t === 24) { out.push({ f: i, t: OFF, d: d }); continue; }
      // overshoot: only from the checker farthest from home
      var farther = false;
      if (p === 0) { for (var j = i + 1; j <= 5; j++) if (own(b, j, 0)) { farther = true; break; } }
      else { for (var k = i - 1; k >= 18; k--) if (own(b, k, 1)) { farther = true; break; } }
      if (!farther) out.push({ f: i, t: OFF, d: d });
    }
    return out;
  }
  function play(st, p, m) { // mutates a light state {b, bar, off}
    var sg = p === 0 ? 1 : -1;
    if (m.f === BAR) st.bar[p]--; else st.b[m.f] -= sg;
    if (m.t === OFF) { st.off[p]++; return false; }
    var hit = opp(st.b, m.t, p) === 1;
    if (hit) { st.b[m.t] = 0; st.bar[1 - p]++; }
    st.b[m.t] += sg;
    return hit;
  }
  function lite(st) { return { b: st.b.slice(), bar: st.bar.slice(), off: st.off.slice() }; }
  function key(st) { return st.b.join(',') + '|' + st.bar.join(',') + '|' + st.off.join(','); }
  function uniqDice(d) { var o = []; d.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function without(d, x) { var o = d.slice(); o.splice(o.indexOf(x), 1); return o; }
  /* most dice that can still be played from this position */
  function maxUse(st, p, dice, memo) {
    if (!dice.length) return 0;
    var k = key(st) + '#' + dice.join('');
    if (memo[k] != null) return memo[k];
    var best = 0;
    uniqDice(dice).forEach(function (d) {
      if (best === dice.length) return;
      single(st, p, d).forEach(function (m) {
        if (best === dice.length) return;
        var s2 = lite(st); play(s2, p, m);
        best = Math.max(best, 1 + maxUse(s2, p, without(dice, d), memo));
      });
    });
    return (memo[k] = best);
  }
  /* legal next moves this turn, respecting the maximum-dice and larger-die rules */
  function legal(s, p) {
    if (s.over || s.phase !== 'move' || p !== s.turn || !s.dice.length) return [];
    var memo = {}, st = lite(s), total = maxUse(st, p, s.dice, memo);
    if (!total) return [];
    var out = [];
    uniqDice(s.dice).forEach(function (d) {
      single(st, p, d).forEach(function (m) {
        var s2 = lite(st); play(s2, p, m);
        if (1 + maxUse(s2, p, without(s.dice, d), memo) === total) out.push(m);
      });
    });
    // only one die playable from a fresh non-double roll: it must be the larger one if possible
    if (total === 1 && s.dice.length === 2 && s.dice[0] !== s.dice[1]) {
      var hi = Math.max(s.dice[0], s.dice[1]);
      if (out.some(function (m) { return m.d === hi; })) out = out.filter(function (m) { return m.d === hi; });
    }
    return out;
  }
  function pips(st, p) { var n = st.bar[p] * 25; for (var i = 0; i < 24; i++) n += own(st.b, i, p) * (p === 0 ? i + 1 : 24 - i); return n; }
  function endTurn(s) { s.turn = 1 - s.turn; s.phase = 'roll'; s.dice = []; s.snap = null; s.moved = 0; }
  function finishCheck(s, p) {
    if (s.off[p] < 15) return false;
    s.over = true; s.winners = [p]; s.phase = 'done';
    var o = 1 - p;
    if (s.off[o] === 0) {
      var back = s.bar[o] > 0;
      for (var i = 0; i < 24 && !back; i++) if (own(s.b, i, o) && (p === 0 ? i <= 5 : i >= 18)) back = true;
      s.msg = { k: back ? 'backgammon' : 'gammon', p: p };
    } else s.msg = null;
    return true;
  }
  function apply(s, p, a) {
    if (s.over || !a || p !== s.turn) return false;
    if (a.k === 'roll') {
      if (s.phase !== 'roll') return false;
      var d1 = C.d6(), d2 = C.d6();
      s.rolled = [d1, d2]; s.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
      s.phase = 'move'; s.moved = 0; s.last = []; s.msg = null;
      s.snap = { b: s.b.slice(), bar: s.bar.slice(), off: s.off.slice(), dice: s.dice.slice() };
      if (!legal(s, p).length) { s.msg = { k: 'noMoves', p: p }; endTurn(s); }
      return true;
    }
    if (a.k === 'undo') {
      if (s.phase !== 'move' || !s.snap || !s.moved) return false;
      s.b = s.snap.b.slice(); s.bar = s.snap.bar.slice(); s.off = s.snap.off.slice(); s.dice = s.snap.dice.slice(); s.moved = 0; s.last = []; s.msg = null;
      return true;
    }
    if (a.k === 'mv') {
      var L = legal(s, p), m = L.filter(function (x) { return x.f === a.f && x.t === a.t && (a.d == null || x.d === a.d); })
        .sort(function (x, y) { return x.d - y.d; })[0];
      if (!m) return false;
      var hit = play(s, p, m);
      s.dice = without(s.dice, m.d); s.moved++; s.last = [m.f, m.t];
      s.msg = hit ? { k: 'hit', p: p } : null;
      if (finishCheck(s, p)) return true;
      if (!s.dice.length || !legal(s, p).length) endTurn(s);
      return true;
    }
    return false;
  }
  function moves(s, p) {
    if (s.over || p !== s.turn) return [];
    if (s.phase === 'roll') return [{ k: 'roll' }];
    return legal(s, p).map(function (m) { return { k: 'mv', f: m.f, t: m.t, d: m.d }; });
  }

  /* ---------- computer player ---------- */
  function contact(st) {
    // furthest-back checker of each side (the bar counts as furthest back)
    var back0 = st.bar[0] ? 24 : -1, back1 = st.bar[1] ? -1 : 24;
    for (var j = 0; j < 24; j++) { if (st.b[j] > 0) back0 = Math.max(back0, j); if (st.b[j] < 0) back1 = Math.min(back1, j); }
    return back0 > back1; // player 0's last checker is behind player 1's last checker → they can still meet
  }
  function shotsAt(st, i, p) { // ways (out of 36) the opponent hits a checker of p on point i
    var o = 1 - p, ways = 0;
    for (var a = 1; a <= 6; a++) for (var c = 1; c <= 6; c++) {
      var hit = false, steps = a === c ? [a, a * 2, a * 3, a * 4] : [a, c, a + c];
      for (var q = 0; q < steps.length && !hit; q++) {
        var from = o === 0 ? i + steps[q] : i - steps[q];
        if (from === 24 && o === 0 && st.bar[0]) hit = true;
        else if (from === -1 && o === 1 && st.bar[1]) hit = true;
        else if (from >= 0 && from <= 23 && own(st.b, from, o)) {
          if (steps[q] > 6 && a !== c) { // combined roll needs a free landing spot in between
            var mid1 = o === 0 ? from - a : from + a, mid2 = o === 0 ? from - c : from + c;
            hit = own(st.b, mid1, p) < 2 || own(st.b, mid2, p) < 2;
          } else hit = true;
        }
      }
      if (hit) ways++;
    }
    return ways;
  }
  function evaluate(st, p) {
    var o = 1 - p, v = (pips(st, o) - pips(st, p)) * 1.0 + st.off[p] * 2;
    if (!contact(st)) { // pure race: bear off efficiently, avoid gaps on high points
      for (var i = 0; i < 24; i++) { var c = own(st.b, i, p); if (c > 3) v -= (c - 3) * 0.6; }
      return v;
    }
    v += st.bar[o] * 9;
    var run = 0, bestRun = 0;
    for (var k = 0; k < 24; k++) {
      var idx = p === 0 ? k : 23 - k; // k = distance from p's own bear-off edge
      var n = own(st.b, idx, p);
      if (n >= 2) {
        v += 2.5 + (k <= 5 ? 3.5 : k <= 8 ? 1.5 : 0) + (k === 4 || k === 5 || k === 6 ? 1.5 : 0);
        if (n > 3) v -= (n - 3) * 0.8;
        run++; bestRun = Math.max(bestRun, run);
      } else run = 0;
      if (n === 1) {
        var w = shotsAt(st, idx, p);
        if (w) v -= (w / 36) * (25 - (k + 1)) * 0.9 + 1;
      }
    }
    v += bestRun * bestRun * 1.2;
    // opponent's anchors in our home board are annoying
    for (var z = 0; z < 6; z++) { var hidx = p === 0 ? z : 23 - z; if (own(st.b, hidx, o) >= 2) v -= 3; }
    return v;
  }
  function plans(s, p) { // all distinct end positions reachable with a legal full play, with the first move
    var seen = {}, best = null, memo = {}, start = lite(s), total = maxUse(start, p, s.dice, memo);
    function rec(st, dice, first, used) {
      if (used === total || !dice.length) {
        var kk = key(st); if (seen[kk]) return; seen[kk] = 1;
        var val = evaluate(st, p);
        if (!best || val > best.v) best = { v: val, m: first };
        return;
      }
      var any = false;
      uniqDice(dice).forEach(function (d) {
        single(st, p, d).forEach(function (m) {
          var s2 = lite(st); play(s2, p, m);
          if (1 + used + maxUse(s2, p, without(dice, d), memo) !== total) return;
          any = true; rec(s2, without(dice, d), first || m, used + 1);
        });
      });
      if (!any && first) { var k2 = key(st); if (!seen[k2]) { seen[k2] = 1; var v2 = evaluate(st, p); if (!best || v2 > best.v) best = { v: v2, m: first }; } }
    }
    rec(start, s.dice.slice(), null, 0);
    return best && best.m;
  }
  function bot(s, p) {
    if (s.phase === 'roll') return { k: 'roll' };
    var L = legal(s, p); if (!L.length) return null;
    if (L.length === 1) return { k: 'mv', f: L[0].f, t: L[0].t, d: L[0].d };
    var m = plans(s, p);
    if (!m || !L.some(function (x) { return x.f === m.f && x.t === m.t && x.d === m.d; })) m = L[0];
    return { k: 'mv', f: m.f, t: m.t, d: m.d };
  }

  /* ---------- board drawing ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function se(tag, a, txt) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; }
  var W = 1000, H = 760, M = 20, PW = 64, BW = 56, TW = 76, CR = 28;
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, persp = me === 1 ? 1 : 0;
    var mine = !s.over && s.turn === me && s.phase === 'move';
    var L = mine ? legal(s, me) : [];
    if (mem.sel != null && !L.some(function (m) { return m.f === mem.sel; })) mem.sel = null;
    if (mine && s.bar[me] && L.length) mem.sel = BAR;
    var targets = L.filter(function (m) { return m.f === mem.sel; }).map(function (m) { return m.t; });
    var sources = {}; L.forEach(function (m) { sources[m.f] = 1; });
    // display column (0..11 left→right) and row (0 top, 1 bottom) of point i, seen from `persp`
    function slot(i) { var d = persp === 1 ? 23 - i : i; return d <= 11 ? { col: 11 - d, row: 1 } : { col: d - 12, row: 0 }; }
    function colX(col) { return M + col * PW + (col >= 6 ? BW : 0); }
    var boardR = M + 12 * PW + BW, svg = se('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'bgsvg', role: 'img', 'aria-label': 'Backgammon board' });
    svg.appendChild(se('rect', { x: 0, y: 0, width: W, height: H, rx: 18, fill: '#5d3a1f' }));
    svg.appendChild(se('rect', { x: M, y: M, width: 12 * PW + BW, height: H - 2 * M, fill: '#d8bf94' }));
    svg.appendChild(se('rect', { x: M + 6 * PW, y: M, width: BW, height: H - 2 * M, fill: '#6b4426' }));
    var trayX = boardR + 14, trayW = W - trayX - M;
    svg.appendChild(se('rect', { x: trayX, y: M, width: trayW, height: H - 2 * M, rx: 8, fill: '#4a2e18', stroke: targets.indexOf(OFF) >= 0 ? '#ffeb3b' : 'none', 'stroke-width': 5 }));
    function clickPoint(i) {
      if (!mine) return;
      if (mem.sel != null && targets.indexOf(i) >= 0) { var f = mem.sel; mem.sel = null; act({ k: 'mv', f: f, t: i }); return; }
      if (sources[i] && !s.bar[me]) { mem.sel = mem.sel === i ? null : i; view(el, s, me, act, ui); }
    }
    for (var i = 0; i < 24; i++) (function (i) {
      var sl = slot(i), x = colX(sl.col), top = sl.row === 0, tipY = top ? H / 2 - 40 : H / 2 + 40, baseY = top ? M : H - M;
      var dark = (sl.col + sl.row) % 2 === 0, isT = targets.indexOf(i) >= 0;
      var g = se('g', { class: 'bgpt' + (isT || (sources[i] && !s.bar[me] && mine) ? ' can' : '') });
      g.appendChild(se('rect', { x: x, y: top ? M : H / 2, width: PW, height: H / 2 - M, fill: 'transparent' }));
      g.appendChild(se('polygon', { points: x + ',' + baseY + ' ' + (x + PW) + ',' + baseY + ' ' + (x + PW / 2) + ',' + tipY, fill: isT ? '#ffd54f' : dark ? '#8a3324' : '#f3e5c8', stroke: isT ? '#f57f17' : 'rgba(0,0,0,.25)', 'stroke-width': isT ? 3 : 1 }));
      var n = Math.abs(s.b[i]), who = s.b[i] > 0 ? 0 : 1;
      for (var k = 0; k < Math.min(n, 5); k++) {
        var cy = top ? M + CR + 2 + k * (CR * 2 - 2) : H - M - CR - 2 - k * (CR * 2 - 2);
        var topC = k === Math.min(n, 5) - 1, sel = mem.sel === i && topC, canMove = topC && mine && mem.sel == null && sources[i] && !s.bar[me];
        g.appendChild(se('circle', { cx: x + PW / 2, cy: cy, r: CR - 1, fill: ui.color(who), stroke: sel ? '#ffeb3b' : canMove ? 'rgba(255,235,59,.85)' : (s.last[1] === i && topC ? '#fff' : 'rgba(0,0,0,.45)'), 'stroke-width': sel ? 6 : canMove ? 4 : 3, 'stroke-dasharray': canMove ? '6 4' : 'none' }));
      }
      if (n > 5) g.appendChild(se('text', { x: x + PW / 2, y: top ? M + CR + 2 + 4 * (CR * 2 - 2) + 9 : H - M - CR - 2 - 4 * (CR * 2 - 2) + 9, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700, fill: '#fff' }, n));
      g.appendChild(se('text', { x: x + PW / 2, y: top ? H / 2 - 18 : H / 2 + 30, 'text-anchor': 'middle', 'font-size': 15, fill: 'rgba(0,0,0,.45)' }, persp === 0 ? i + 1 : 24 - i));
      g.addEventListener('click', function () { clickPoint(i); });
      svg.appendChild(g);
    })(i);
    // bar: my checkers in the lower half, opponent's in the upper half
    [0, 1].forEach(function (p) {
      var low = p === (me < 0 ? 0 : me), cnt = s.bar[p];
      for (var k = 0; k < Math.min(cnt, 4); k++) {
        var cy = low ? H / 2 + 60 + k * 54 : H / 2 - 60 - k * 54;
        svg.appendChild(se('circle', { cx: M + 6 * PW + BW / 2, cy: cy, r: CR - 3, fill: ui.color(p), stroke: mem.sel === BAR && low ? '#ffeb3b' : 'rgba(0,0,0,.45)', 'stroke-width': mem.sel === BAR && low ? 6 : 3 }));
      }
      if (cnt > 4) svg.appendChild(se('text', { x: M + 6 * PW + BW / 2, y: low ? H / 2 + 60 + 3 * 54 + 9 : H / 2 - 60 - 3 * 54 + 9, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, fill: '#fff' }, cnt));
    });
    // borne-off trays: mine bottom, opponent top
    [0, 1].forEach(function (p) {
      var low = p === (me < 0 ? 0 : me), cnt = s.off[p];
      for (var k = 0; k < cnt; k++) svg.appendChild(se('rect', { x: trayX + 8, y: low ? H - M - 8 - (k + 1) * 20 : M + 8 + k * 20, width: trayW - 16, height: 16, rx: 4, fill: ui.color(p), stroke: 'rgba(0,0,0,.4)' }));
      svg.appendChild(se('text', { x: trayX + trayW / 2, y: low ? H / 2 + 34 : H / 2 - 20, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700, fill: '#f3e5c8' }, cnt));
    });
    var tray = se('rect', { x: trayX, y: H / 2, width: trayW, height: H / 2 - M, fill: 'transparent', class: targets.indexOf(OFF) >= 0 ? 'bgpt can' : '' });
    tray.addEventListener('click', function () { if (mine && mem.sel != null && targets.indexOf(OFF) >= 0) { var f = mem.sel; mem.sel = null; act({ k: 'mv', f: f, t: OFF }); } });
    svg.appendChild(tray);
    // dice in the right half of the board
    if (s.rolled.length && (s.phase === 'move' || s.turn !== me)) {
      var left = s.dice.slice();
      s.rolled.forEach(function (v, k) {
        var dbl = s.rolled[0] === s.rolled[1];
        var used = s.phase !== 'move' || (dbl ? left.length <= (1 - k) * 2 : left.indexOf(v) < 0);
        var dx = M + 9 * PW + BW - 60 + k * 76, dy = H / 2 - 30;
        svg.appendChild(se('rect', { x: dx, y: dy, width: 60, height: 60, rx: 10, fill: '#fff', stroke: ui.color(s.phase === 'move' ? s.turn : 1 - s.turn), 'stroke-width': 4, opacity: used ? 0.35 : 1 }));
        svg.appendChild(se('text', { x: dx + 30, y: dy + 43, 'text-anchor': 'middle', 'font-size': 40, 'font-weight': 700, fill: '#222', opacity: used ? 0.35 : 1 }, v));
      });
      if (s.phase === 'move' && s.rolled[0] === s.rolled[1]) svg.appendChild(se('text', { x: M + 9 * PW + BW + 30, y: H / 2 + 62, 'text-anchor': 'middle', 'font-size': 20, fill: '#5d3a1f' }, '× ' + left.length));
    }
    el.appendChild(h('div', { class: 'bgwrap' }, svg));
    var row = [];
    if (!s.over && s.turn === me && s.phase === 'roll') row.push(C.btn('🎲 ' + ui.t('roll'), function () { act({ k: 'roll' }); }, 'primary'));
    if (mine && s.moved) row.push(C.btn('↶ ' + ui.t('undo'), function () { mem.sel = null; act({ k: 'undo' }); }));
    if (row.length) el.appendChild(C.row.apply(null, row));
    if (mine) el.appendChild(h('p', { class: 'note center', text: mem.sel == null ? ui.t('pick') : ui.t(targets.indexOf(OFF) >= 0 ? 'pickOff' : 'pickTo') }));
  }
  C.css('bg-css', '.bgwrap{width:min(96vw,calc((100dvh - 230px) * 1.32),900px);margin:0 auto}.bgsvg{width:100%;height:auto;display:block;touch-action:manipulation;user-select:none}.bgsvg .bgpt{cursor:default}.bgsvg .bgpt.can{cursor:pointer}');
  C.register({
    id: 'backgammon', min: 2, max: 2, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view, botDelay: 700, testLimit: 6000,
    info: function (s, i) { return '🏁 ' + s.off[i] + ' · ' + pips(s, i); },
    s: {
      en: { pick: 'Tap a checker to move (or the bar to enter).', pickTo: 'Now tap a highlighted point.', pickOff: 'Now tap a highlighted point – or the tray on the right to bear off.', noMoves: '{name} cannot move with this roll.', hit: '{name} hit a checker!', gammon: 'Gammon – {name} wins double!', backgammon: 'Backgammon – {name} wins triple!' },
      zh: { pick: '点击要移动的棋子（被吃的棋子先从中间栏进入）。', pickTo: '再点击高亮的位置。', pickOff: '再点击高亮的位置——或点右侧托盘把棋子移出。', noMoves: '{name} 这次掷骰无法移动。', hit: '{name} 吃掉了一枚棋子！', gammon: '全胜——{name} 赢得双倍！', backgammon: '大全胜——{name} 赢得三倍！' },
      hi: { pick: 'चलाने के लिए एक गोटी टैप करें (या अंदर लाने के लिए बार)।', pickTo: 'अब चमकता हुआ पॉइंट टैप करें।', pickOff: 'अब चमकता हुआ पॉइंट टैप करें – या बाहर निकालने के लिए दाईं ट्रे।', noMoves: '{name} इस पासे से नहीं चल सकता।', hit: '{name} ने एक गोटी मारी!', gammon: 'गैमन – {name} दुगना जीता!', backgammon: 'बैकगैमन – {name} तिगुना जीता!' },
      es: { pick: 'Toca una ficha para moverla (o la barra para entrar).', pickTo: 'Ahora toca un punto resaltado.', pickOff: 'Ahora toca un punto resaltado, o la bandeja de la derecha para sacar.', noMoves: '{name} no puede mover con esta tirada.', hit: '¡{name} ha comido una ficha!', gammon: 'Gammon: ¡{name} gana doble!', backgammon: 'Backgammon: ¡{name} gana triple!' },
      de: { pick: 'Tippe einen Stein an (oder die Bar zum Einwürfeln).', pickTo: 'Jetzt ein markiertes Feld antippen.', pickOff: 'Jetzt ein markiertes Feld antippen – oder rechts die Ablage zum Auswürfeln.', noMoves: '{name} kann mit diesem Wurf nicht ziehen.', hit: '{name} hat einen Stein geschlagen!', gammon: 'Gammon – {name} gewinnt doppelt!', backgammon: 'Backgammon – {name} gewinnt dreifach!' }
    },
    rules: {
      en: 'Each player has 15 checkers and moves them around the board towards their own home board (bottom right for you). Roll two dice and move one checker by each number; doubles are played four times.\nYou may land on any point that has at most one enemy checker. Landing on a single enemy checker (a blot) hits it: it goes to the bar and must re-enter in your opponent’s home board before that player may move anything else.\nYou must use as many dice as possible; if only one die can be played, it has to be the larger one when possible.\nOnce all your checkers are in your home board you bear them off. The first to bear off all 15 wins. If the loser has borne off none, it is a gammon (double); if the loser also still has a checker on the bar or in the winner’s home board, it is a backgammon (triple).',
      zh: '每位玩家有 15 枚棋子，要把它们沿棋盘移回自己的内盘（对你来说在右下角）。掷两颗骰子，按每个点数各移动一枚棋子；掷出对子则走四次。\n可以落在最多只有一枚对方棋子的位置上。落在对方单独的一枚棋子上就把它吃掉：它被放到中间栏，必须先回到对方内盘重新进入，该玩家才能移动其他棋子。\n必须尽量用完所有点数；如果只能用一个点数，在可能时必须用较大的那个。\n所有棋子都进入内盘后才能把棋子移出棋盘。先移出全部 15 枚者获胜。若输家一枚都没移出，为全胜（双倍）；若输家还有棋子在中间栏或赢家的内盘中，为大全胜（三倍）。',
      hi: 'हर खिलाड़ी के पास 15 गोटियाँ हैं जिन्हें बोर्ड के चारों ओर अपने होम बोर्ड (आपके लिए नीचे दाएँ) तक लाना है। दो पासे फेंकें और हर अंक से एक गोटी चलाएँ; जोड़ा आए तो चार बार चलें।\nआप ऐसे पॉइंट पर रुक सकते हैं जहाँ विरोधी की ज़्यादा से ज़्यादा एक गोटी हो। अकेली विरोधी गोटी (ब्लॉट) पर रुकने से वह मार दी जाती है: वह बार पर जाती है और पहले विरोधी के होम बोर्ड में दोबारा अंदर आनी चाहिए।\nजितने हो सकें उतने पासे इस्तेमाल करने होंगे; अगर सिर्फ़ एक ही चल सकता है तो संभव हो तो बड़ा वाला।\nसारी गोटियाँ होम बोर्ड में आ जाएँ तो उन्हें बाहर निकालें। जो पहले सभी 15 निकाल दे, वह जीतता है। हारने वाले ने एक भी नहीं निकाली हो तो गैमन (दुगना); और अगर उसकी गोटी बार पर या विजेता के होम बोर्ड में भी हो तो बैकगैमन (तिगुना)।',
      es: 'Cada jugador tiene 15 fichas y las lleva alrededor del tablero hasta su propio cuadrante interior (abajo a la derecha para ti). Tira dos dados y mueve una ficha por cada número; los dobles se juegan cuatro veces.\nPuedes caer en cualquier punto con como mucho una ficha rival. Si caes en una ficha rival sola, la comes: va a la barra y debe volver a entrar por tu cuadrante interior antes de que su dueño mueva otra cosa.\nDebes usar tantos dados como sea posible; si solo se puede jugar uno, ha de ser el mayor si se puede.\nCuando todas tus fichas están en tu cuadrante interior, las sacas del tablero. Gana quien saque las 15 primero. Si el perdedor no ha sacado ninguna es gammon (doble); si además tiene una ficha en la barra o en el cuadrante del ganador, es backgammon (triple).',
      de: 'Jeder hat 15 Steine und zieht sie rund ums Brett in sein eigenes Heimfeld (für dich unten rechts). Würfle mit zwei Würfeln und ziehe für jede Augenzahl einen Stein; ein Pasch wird viermal gezogen.\nDu darfst auf jedes Feld mit höchstens einem gegnerischen Stein ziehen. Landest du auf einem einzelnen gegnerischen Stein (Blot), wird er geschlagen: Er kommt auf die Bar und muss erst in deinem Heimfeld wieder eingewürfelt werden, bevor sein Besitzer etwas anderes ziehen darf.\nDu musst so viele Würfel wie möglich nutzen; geht nur einer, dann wenn möglich der höhere.\nSind alle deine Steine im Heimfeld, würfelst du sie aus. Wer zuerst alle 15 ausgewürfelt hat, gewinnt. Hat der Verlierer noch keinen ausgewürfelt, ist es ein Gammon (doppelt); steht dann noch ein Stein von ihm auf der Bar oder im Heimfeld des Siegers, ein Backgammon (dreifach).'
    },
    selftest: null
  });
  C.games.backgammon._t = { setup: setup, legal: legal, single: single, apply: apply, pips: pips }; // exposed for the rules test
})();
