/* Dominoes (draw game, double-six) — match the open ends; draw when stuck. Winner of a round scores the pips left in the other hands. First to 60. */
(function () {
  var C = CrbG, h = C.h, GOAL = 60;
  function set() { var t = []; for (var a = 0; a <= 6; a++) for (var b = a; b <= 6; b++) t.push([a, b]); return C.shuffle(t); }
  function deal(s) {
    var t = set(), k = s.n === 2 ? 7 : s.n === 3 ? 6 : 5;
    s.hands = C.range(s.n).map(function () { return t.splice(0, k); }); s.yard = t; s.line = []; s.passes = 0;
    // highest double starts
    var best = -1, who = s.starter % s.n;
    s.hands.forEach(function (hd, p) { hd.forEach(function (d) { if (d[0] === d[1] && d[0] > best) { best = d[0]; who = p; } }); });
    s.turn = who;
  }
  function setup(n) { var s = { n: n, score: new Array(n).fill(0), starter: 0, over: false, winners: [], round: 1 }; deal(s); return s; }
  function ends(s) { return s.line.length ? [s.line[0][0], s.line[s.line.length - 1][1]] : null; }
  function fits(s, d) { var e = ends(s); if (!e) return ['R']; var o = []; if (d[0] === e[0] || d[1] === e[0]) o.push('L'); if (d[0] === e[1] || d[1] === e[1]) o.push('R'); return o; }
  function pips(hd) { return hd.reduce(function (a, d) { return a + d[0] + d[1]; }, 0); }
  function moves(s, p) {
    var o = []; s.hands[p].forEach(function (d, i) { fits(s, d).forEach(function (e) { o.push({ i: i, e: e }); }); });
    if (!o.length) o.push(s.yard.length ? { k: 'draw' } : { k: 'pass' });
    return o;
  }
  function endRound(s, w, blocked) {
    var gain = 0; s.hands.forEach(function (hd, q) { if (q !== w) gain += pips(hd); });
    if (blocked) gain -= pips(s.hands[w]);
    s.score[w] += Math.max(0, gain);
    s.lastRound = { w: w, gain: Math.max(0, gain), hands: s.hands.map(function (x) { return x.slice(); }) };
    s.msg = { k: blocked ? 'blocked' : 'domino', p: w, v: { n: Math.max(0, gain) } };
    if (s.score[w] >= GOAL) { s.over = true; s.winners = [w]; return; }
    s.starter = w; s.round++; deal(s);
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'draw') { if (!s.yard.length || s.hands[p].some(function (d) { return fits(s, d).length; })) return false; s.hands[p].push(s.yard.pop()); s.msg = { k: 'drew', p: p }; return true; }
    if (a.k === 'pass') {
      if (s.yard.length || s.hands[p].some(function (d) { return fits(s, d).length; })) return false;
      s.passes++; s.msg = { k: 'passed', p: p };
      if (s.passes >= s.n) { var lo = Infinity, w = 0; s.hands.forEach(function (hd, q) { if (pips(hd) < lo) { lo = pips(hd); w = q; } }); endRound(s, w, true); return true; }
      s.turn = (p + 1) % s.n; return true;
    }
    var d = s.hands[p][a.i]; if (!d || fits(s, d).indexOf(a.e) < 0) return false;
    var e = ends(s), t = d.slice();
    if (!e) s.line.push(t);
    else if (a.e === 'L') { if (t[1] !== e[0]) t.reverse(); s.line.unshift(t); }
    else { if (t[0] !== e[1]) t.reverse(); s.line.push(t); }
    s.hands[p].splice(a.i, 1); s.passes = 0; s.msg = null;
    if (!s.hands[p].length) { endRound(s, p, false); return true; }
    s.turn = (p + 1) % s.n; return true;
  }
  function bot(s, p) {
    var ms = moves(s, p); if (ms[0].k) return ms[0];
    ms.sort(function (a, b) { var da = s.hands[p][a.i], db = s.hands[p][b.i]; return (db[0] + db[1] + (db[0] === db[1] ? 3 : 0)) - (da[0] + da[1] + (da[0] === da[1] ? 3 : 0)); });
    return ms[0];
  }
  var PIP = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function half(v) { var e = h('span', { class: 'dh' }); for (var i = 0; i < 9; i++) e.appendChild(h('i', { class: PIP[v].indexOf(i) >= 0 ? 'p' : '' })); return e; }
  function tile(d, o) { o = o || {}; var e = h(o.onclick ? 'button' : 'div', { type: o.onclick ? 'button' : null, class: 'dom' + (d[0] === d[1] && o.line ? ' dbl' : '') + (o.sel ? ' sel' : '') + (o.dim ? ' dim' : ''), 'aria-label': d[0] + '-' + d[1] }, half(d[0]), h('b'), half(d[1])); if (o.onclick) e.addEventListener('click', o.onclick); return e; }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: '🁢 ' + s.hands[i].length })));
    el.appendChild(opp);
    var e = ends(s);
    var sel = mem.sel != null && s.hands[me] && s.hands[me][mem.sel] ? mem.sel : null, selFits = sel != null ? fits(s, s.hands[me][sel]) : [];
    var table = h('div', { class: 'table' }, h('p', { class: 'note', text: ui.t('round', { n: s.round }) + ' · ' + ui.t('yard', { n: s.yard.length }) }));
    var line = h('div', { class: 'domline' });
    if (mine && selFits.indexOf('L') >= 0 && e) line.appendChild(C.btn('◀', function () { mem.sel = null; act({ i: sel, e: 'L' }); }, 'sm primary'));
    s.line.forEach(function (d) { line.appendChild(tile(d, { line: true })); });
    if (!s.line.length) line.appendChild(h('p', { class: 'note', text: ui.t('first') }));
    if (mine && selFits.indexOf('R') >= 0) line.appendChild(C.btn(e ? '▶' : '✔', function () { mem.sel = null; act({ i: sel, e: 'R' }); }, 'sm primary'));
    table.appendChild(line);
    el.appendChild(table);
    if (me < 0) return;
    if (mine) { var ms = moves(s, me); if (ms[0].k) el.appendChild(C.row(C.btn(ui.t(ms[0].k === 'draw' ? 'drawTile' : 'pass'), function () { act(ms[0]); }, 'primary'))); else el.appendChild(h('p', { class: 'note center', text: ui.t('hint') })); }
    el.appendChild(h('div', { class: 'domhand' }, s.hands[me].map(function (d, i) { var f = fits(s, d); return tile(d, { sel: sel === i, dim: mine && !f.length, onclick: mine && f.length ? function () { if (f.length === 1 && (!e || true)) { if (!e || f.length === 1) { mem.sel = null; act({ i: i, e: f[0] }); return; } } mem.sel = i; view(el, s, me, act, ui); } : null }); })));
  }
  C.css('dom-css', '.dom{display:inline-flex;flex-direction:row;align-items:center;background:#fafafa;border:1px solid #999;border-radius:6px;padding:2px;gap:0;box-shadow:0 1px 2px rgba(0,0,0,.3);flex:none}.dom b{width:1px;align-self:stretch;background:#999;margin:2px}.dh{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:var(--dw,26px);height:var(--dw,26px);padding:2px}.dh i{border-radius:50%;margin:15%}.dh i.p{background:#111}.domline{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;align-items:center;--dw:clamp(14px,3.6vw,22px)}.domline .dom.dbl{flex-direction:column}.domline .dom.dbl b{width:auto;height:1px;align-self:stretch}.domhand{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;--dw:clamp(22px,7vw,32px)}button.dom{cursor:pointer}.dom.sel{box-shadow:0 0 0 3px var(--acc);transform:translateY(-4px)}.dom.dim{opacity:.45}');
  C.register({
    id: 'dominoes', min: 2, max: 4, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.score[i] + ' · 🁢' + s.hands[i].length; },
    s: {
      en: { yard: '{n} tiles left to draw', first: 'Play any tile to start.', hint: 'Tap a tile to play it. If it fits both ends, then tap ◀ or ▶.', drawTile: 'Draw a tile', drew: '{name} drew a tile.', passed: '{name} passed.', domino: '{name} played their last tile and scores {n}!', blocked: 'Blocked! {name} has the fewest pips and scores {n}.' },
      zh: { yard: '还剩 {n} 张可摸', first: '出任意骨牌开始。', hint: '点击骨牌出牌。若两端都能接，再点 ◀ 或 ▶。', drawTile: '摸一张', drew: '{name} 摸了一张。', passed: '{name} 跳过。', domino: '{name} 出完最后一张，得 {n} 分！', blocked: '堵死了！{name} 点数最少，得 {n} 分。' },
      hi: { yard: 'उठाने को {n} टाइलें बचीं', first: 'शुरू करने के लिए कोई भी टाइल चलें।', hint: 'टाइल चलने के लिए टैप करें। दोनों सिरों पर फिट हो तो ◀ या ▶ टैप करें।', drawTile: 'टाइल उठाएँ', drew: '{name} ने टाइल उठाई।', passed: '{name} ने पास किया।', domino: '{name} ने आख़िरी टाइल चली और {n} अंक पाए!', blocked: 'रुकावट! {name} के सबसे कम बिंदु, {n} अंक।' },
      es: { yard: 'Quedan {n} fichas para robar', first: 'Juega cualquier ficha para empezar.', hint: 'Toca una ficha para jugarla. Si encaja en ambos extremos, toca ◀ o ▶.', drawTile: 'Robar ficha', drew: '{name} robó una ficha.', passed: '{name} pasó.', domino: '¡{name} colocó su última ficha y suma {n}!', blocked: '¡Cerrado! {name} tiene menos puntos y suma {n}.' },
      de: { yard: 'Noch {n} Steine zum Ziehen', first: 'Leg einen beliebigen Stein zum Start.', hint: 'Tipp einen Stein an. Passt er an beide Enden, tipp danach ◀ oder ▶.', drawTile: 'Stein ziehen', drew: '{name} zieht einen Stein.', passed: '{name} passt.', domino: '{name} legt den letzten Stein und bekommt {n}!', blocked: 'Blockiert! {name} hat die wenigsten Augen und bekommt {n}.' }
    },
    rules: {
      en: 'Double-six set. Each player gets 7 tiles (6 with three players, 5 with four). The highest double starts.\nOn your turn place a tile whose number matches one open end of the line. If you can’t, draw from the boneyard until you can; if it’s empty, pass.\nThe first to play all tiles scores the pips left in everyone else’s hands. If nobody can move, the player with the fewest pips scores the difference. First to 60 points wins.',
      zh: '使用双六骨牌。每人 7 张（三人 6 张，四人 5 张）。最大的对子先出。\n轮到你时，放一张与链条某一端数字相同的骨牌。不能出就从牌堆摸牌，直到能出为止；牌堆空了就跳过。\n最先出完者获得其他人手中剩余的点数。若都无法出牌，点数最少者获得差值。先到 60 分者获胜。',
      hi: 'डबल-सिक्स सेट। हर खिलाड़ी को 7 टाइलें (तीन में 6, चार में 5)। सबसे बड़ा डबल शुरू करता है।\nअपनी बारी पर ऐसी टाइल रखें जिसका अंक लाइन के किसी खुले सिरे से मिले। न हो सके तो ढेर से तब तक उठाएँ जब तक चल न सकें; ढेर ख़ाली हो तो पास।\nसबसे पहले सारी टाइलें चलने वाले को बाकी सबके हाथ के बिंदु मिलते हैं। कोई न चल सके तो सबसे कम बिंदु वाले को अंतर मिलता है। पहले 60 अंक वाला जीतता है।',
      es: 'Juego doble seis. Cada jugador recibe 7 fichas (6 con tres, 5 con cuatro). Empieza el doble más alto.\nEn tu turno coloca una ficha cuyo número coincida con un extremo abierto. Si no puedes, roba del pozo hasta poder; si está vacío, pasa.\nQuien coloque todas sus fichas suma los puntos de las manos de los demás. Si nadie puede jugar, quien tenga menos puntos suma la diferencia. Gana el primero en llegar a 60.',
      de: 'Doppel-Sechs-Set. Jeder bekommt 7 Steine (zu dritt 6, zu viert 5). Der höchste Pasch beginnt.\nLeg in deinem Zug einen Stein, dessen Zahl zu einem offenen Ende passt. Kannst du nicht, zieh aus dem Vorrat, bis es geht; ist er leer, passt du.\nWer zuerst alle Steine gelegt hat, bekommt die Augen der anderen Hände. Kann keiner mehr, bekommt der mit den wenigsten Augen die Differenz. Wer zuerst 60 Punkte hat, gewinnt.'
    }
  });
})();
