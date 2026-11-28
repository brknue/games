/* Ludo — 2–4 players, 4 tokens each. A 6 brings a token out and gives another roll. Capture sends opponents home. Exact roll to finish. */
(function () {
  var C = CrbG, h = C.h;
  var TRACK = [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0]];
  var HOME = [[[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]], [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]];
  var YARD = [[[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]], [[1.5, 10.5], [1.5, 12.5], [3.5, 10.5], [3.5, 12.5]], [[10.5, 10.5], [10.5, 12.5], [12.5, 10.5], [12.5, 12.5]], [[10.5, 1.5], [10.5, 3.5], [12.5, 1.5], [12.5, 3.5]]];
  var SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
  function quads(n) { return n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3]; }
  function setup(n) { return { n: n, q: quads(n), tok: C.range(n).map(function () { return [-1, -1, -1, -1]; }), turn: 0, die: 0, phase: 'roll', sixes: 0, over: false, winners: [], last: null }; }
  function sq(s, p, prog) { return (s.q[p] * 13 + prog) % 52; }
  function legal(s, p) {
    var d = s.die, out = [];
    s.tok[p].forEach(function (t, i) {
      if (t === 56) return;
      if (t < 0) { if (d === 6) out.push(i); return; }
      if (t + d > 56) return;
      out.push(i);
    });
    return out;
  }
  function next(s, p, extra) { s.phase = 'roll'; if (!extra) { s.turn = (p + 1) % s.n; s.sixes = 0; } }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (s.phase === 'roll') {
      if (a.k !== 'roll') return false;
      s.die = C.d6(); s.msg = null;
      if (s.die === 6) s.sixes++;
      if (s.sixes === 3) { s.msg = { k: 'three', p: p }; next(s, p, false); return true; }
      if (!legal(s, p).length) { s.msg = { k: 'nomove', p: p }; next(s, p, s.die === 6); return true; }
      s.phase = 'move'; return true;
    }
    if (a.k !== 'move' || legal(s, p).indexOf(a.t) < 0) return false;
    var t = s.tok[p][a.t], extra = s.die === 6;
    var np = t < 0 ? 0 : t + s.die; s.tok[p][a.t] = np; s.last = { p: p, t: a.t };
    if (np <= 50) {
      var g = sq(s, p, np);
      if (SAFE.indexOf(g) < 0) for (var o = 0; o < s.n; o++) if (o !== p) s.tok[o].forEach(function (ot, j) { if (ot >= 0 && ot <= 50 && sq(s, o, ot) === g) { s.tok[o][j] = -1; extra = true; s.msg = { k: 'capture', p: p, q: o }; } });
    }
    if (np === 56) { extra = true; s.msg = { k: 'home', p: p }; if (s.tok[p].every(function (x) { return x === 56; })) { s.over = true; s.winners = [p]; return true; } }
    next(s, p, extra); return true;
  }
  function moves(s, p) { return s.phase === 'roll' ? [{ k: 'roll' }] : legal(s, p).map(function (t) { return { k: 'move', t: t }; }); }
  function bot(s, p) {
    if (s.phase === 'roll') return { k: 'roll' };
    var best = null, bv = -1e9;
    legal(s, p).forEach(function (i) {
      var c = C.clone(s); apply(c, p, { k: 'move', t: i });
      var v = 0, t = s.tok[p][i], np = c.tok[p][i];
      if (c.over) v += 1000;
      if (np === 56) v += 50; if (t < 0) v += 30;
      for (var o = 0; o < s.n; o++) if (o !== p) v += (s.tok[o].filter(function (x) { return x >= 0; }).length - c.tok[o].filter(function (x) { return x >= 0; }).length) * 60;
      if (np <= 50 && SAFE.indexOf(sq(s, p, np)) >= 0) v += 15;
      v += np * 0.5 + Math.random();
      if (v > bv) { bv = v; best = i; }
    });
    return { k: 'move', t: best };
  }
  function pos(s, p, i) { var t = s.tok[p][i], q = s.q[p]; if (t < 0) return YARD[q][i]; if (t === 56) return [[7, 6.1], [6.1, 7], [7, 7.9], [7.9, 7]][q]; if (t > 50) return HOME[q][t - 51]; return TRACK[sq(s, p, t)]; }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me, L = mine && s.phase === 'move' ? legal(s, me) : [];
    var board = h('div', { class: 'ludo' });
    var colOf = {}; s.q.forEach(function (q, p) { colOf[q] = ui.color(p); });
    for (var r = 0; r < 15; r++) for (var c = 0; c < 15; c++) {
      var cls = 'lc', bg = null;
      var inYard = (r < 6 || r > 8) && (c < 6 || c > 8);
      if (inYard) { var yq = r < 6 ? (c < 6 ? 0 : 1) : (c > 8 ? 2 : 3); bg = colOf[yq] || '#9e9e9e'; cls += ' yard'; }
      else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) cls += ' mid';
      else {
        var ti = TRACK.findIndex(function (x) { return x[0] === r && x[1] === c; });
        HOME.forEach(function (hc, q) { if (hc.some(function (x) { return x[0] === r && x[1] === c; })) { bg = colOf[q] || '#bbb'; cls += ' home'; } });
        if (ti >= 0) { cls += ' tr'; if (ti % 13 === 0) { bg = colOf[ti / 13] || null; cls += ' start'; } if (SAFE.indexOf(ti) >= 0) cls += ' safe'; }
      }
      board.appendChild(h('div', { class: cls, style: bg ? { background: bg } : null }));
    }
    for (var p = 0; p < s.n; p++) for (var i = 0; i < 4; i++) (function (p, i) {
      var xy = pos(s, p, i), can = p === me && L.indexOf(i) >= 0;
      var stack = 0; for (var j = 0; j < i; j++) { var o = pos(s, p, j); if (o[0] === xy[0] && o[1] === xy[1]) stack++; }
      var tk = h('button', { type: 'button', class: 'ltok' + (can ? ' can' : '') + (s.last && s.last.p === p && s.last.t === i ? ' lastt' : ''), disabled: can ? null : true, style: { top: 'calc(' + (xy[0] / 15 * 100) + '% + ' + (stack * 3) + 'px)', left: 'calc(' + (xy[1] / 15 * 100) + '% + ' + (stack * 3) + 'px)', background: ui.color(p) } });
      tk.onclick = function () { act({ k: 'move', t: i }); };
      board.appendChild(tk);
    })(p, i);
    el.appendChild(board);
    el.appendChild(h('div', { class: 'brow' }, C.die(s.die || null), mine && s.phase === 'roll' ? C.btn('🎲 ' + ui.t('roll'), function () { act({ k: 'roll' }); }, 'primary') : null, mine && s.phase === 'move' ? h('span', { class: 'note', text: ui.t('pick') }) : null));
  }
  C.css('ludo-css', '.ludo{position:relative;display:grid;grid-template-columns:repeat(15,1fr);width:min(94vw,calc(100dvh - 250px),600px);aspect-ratio:1;border:2px solid var(--fg);background:var(--bg)}.lc{border:0.5px solid var(--line)}.lc.yard{border:0;opacity:.35}.lc.mid{background:conic-gradient(from 45deg,#888,#bbb,#888,#bbb)}.lc.safe::after{content:"★";display:grid;place-items:center;height:100%;font-size:min(3vw,16px);color:var(--mut)}.lc.start::after{color:#fff}.ltok{position:absolute;width:calc(100%/15*.8);height:calc(100%/15*.8);margin:calc(100%/15*.1);border-radius:50%;border:2px solid #fff;box-shadow:0 2px 3px rgba(0,0,0,.5);padding:0;transition:top .25s,left .25s;z-index:2}.ltok.can{cursor:pointer;animation:bob .6s infinite alternate;z-index:3;outline:3px solid var(--fg)}.ltok.lastt{outline:2px dashed var(--fg)}.ltok:disabled{cursor:default}@keyframes bob{to{transform:translateY(-4px)}}');
  C.register({
    id: 'ludo', min: 2, max: 4, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '🏠 ' + s.tok[i].filter(function (x) { return x === 56; }).length + '/4'; },
    s: {
      en: { pick: 'Tap a glowing token to move it.', three: '{name} rolled three 6s – turn over!', nomove: '{name} cannot move.', capture: '{name} knocked {other} back home!', home: '{name} brought a token home!' },
      zh: { pick: '点击闪动的棋子移动。', three: '{name} 连掷三个 6——回合结束！', nomove: '{name} 无法移动。', capture: '{name} 把 {other} 撞回了家！', home: '{name} 让一枚棋子到家了！' },
      hi: { pick: 'चमकती गोटी टैप करके चलाएँ।', three: '{name} के तीन 6 – बारी ख़त्म!', nomove: '{name} चल नहीं सकता।', capture: '{name} ने {other} को घर भेज दिया!', home: '{name} की एक गोटी घर पहुँची!' },
      es: { pick: 'Toca una ficha que brille para moverla.', three: '¡{name} sacó tres seises: pierde el turno!', nomove: '{name} no puede mover.', capture: '¡{name} mandó a {other} a casa!', home: '¡{name} llevó una ficha a la meta!' },
      de: { pick: 'Tipp eine leuchtende Figur an, um sie zu ziehen.', three: '{name} hat drei 6en – Zug vorbei!', nomove: '{name} kann nicht ziehen.', capture: '{name} schmeißt {other} raus!', home: '{name} hat eine Figur ins Ziel gebracht!' }
    },
    rules: {
      en: 'Each player has 4 tokens in their yard. You need a 6 to bring a token onto your start square. A 6 also gives you another roll (three 6s in a row end your turn).\nMove one token by the number rolled, clockwise around the board and then up your coloured home column. Landing on an opponent sends it back to its yard (not on ★ safe squares) and gives you another roll.\nYou need the exact number to reach the centre. First to bring all 4 tokens home wins.',
      zh: '每人有 4 枚棋子在基地里。掷出 6 才能让棋子走到起点。掷出 6 还能再掷一次（连续三个 6 则回合结束）。\n按点数移动一枚棋子，顺时针绕棋盘一圈后进入自己颜色的终点通道。停在对手棋子上会把它送回基地（★ 安全格除外），并可再掷一次。\n必须恰好掷到才能到达中心。最先让 4 枚棋子全部到家者获胜。',
      hi: 'हर खिलाड़ी की 4 गोटियाँ घर में हैं। गोटी को शुरुआती खाने पर लाने के लिए 6 चाहिए। 6 आने पर एक और बार फेंकें (लगातार तीन 6 पर बारी ख़त्म)।\nफेंके अंक जितनी एक गोटी घड़ी की दिशा में बोर्ड पर चलाएँ, फिर अपने रंग के घर वाले रास्ते पर। विरोधी पर रुकें तो वह घर लौटता है (★ सुरक्षित खानों पर नहीं) और आपको एक और फेंक मिलती है।\nबीच तक पहुँचने के लिए ठीक अंक चाहिए। सबसे पहले चारों गोटियाँ घर पहुँचाने वाला जीतता है।',
      es: 'Cada jugador tiene 4 fichas en casa. Necesitas un 6 para sacar una ficha a tu salida. Un 6 también da otra tirada (tres seises seguidos acaban tu turno).\nMueve una ficha tantas casillas como salgan, en sentido horario y luego por tu pasillo de color. Si caes sobre un rival lo mandas a su casa (no en las casillas ★ seguras) y vuelves a tirar.\nNecesitas el número exacto para llegar al centro. Gana quien meta antes sus 4 fichas.',
      de: 'Jeder hat 4 Figuren im Haus. Mit einer 6 kommt eine Figur auf dein Startfeld. Eine 6 gibt außerdem einen weiteren Wurf (drei 6en hintereinander beenden den Zug).\nZieh eine Figur um die Augenzahl im Uhrzeigersinn ums Brett und dann in deine farbige Zielspalte. Landest du auf einem Gegner, muss er zurück ins Haus (nicht auf ★-Feldern) und du würfelst nochmal.\nIns Ziel geht es nur mit genauer Zahl. Wer zuerst alle 4 Figuren im Ziel hat, gewinnt.'
    }
  });
})();
