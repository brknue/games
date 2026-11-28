/* Checkers (English draughts): forced captures, multi-jumps, kings move one step in any diagonal. */
(function () {
  var C = CrbG, h = C.h;
  // cell values: 0 empty, 1 man p0, 2 king p0, 3 man p1, 4 king p1
  function owner(v) { return v === 1 || v === 2 ? 0 : v === 3 || v === 4 ? 1 : -1; }
  function king(v) { return v === 2 || v === 4; }
  function setup() {
    var b = new Array(64).fill(0);
    for (var i = 0; i < 64; i++) { var r = i >> 3, c = i & 7; if ((r + c) % 2 === 1) { if (r < 3) b[i] = 3; else if (r > 4) b[i] = 1; } }
    return { b: b, turn: 0, chain: -1, quiet: 0, last: null, over: false, winners: [] };
  }
  function dirs(v) { var p = owner(v); if (king(v)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]]; return p === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]; }
  function jumpsFrom(b, i) {
    var v = b[i], p = owner(v), r = i >> 3, c = i & 7, out = [];
    dirs(v).forEach(function (d) {
      var mr = r + d[0], mc = c + d[1], tr = r + 2 * d[0], tc = c + 2 * d[1];
      if (tr < 0 || tr > 7 || tc < 0 || tc > 7) return;
      var mid = mr * 8 + mc, to = tr * 8 + tc;
      if (owner(b[mid]) === 1 - p && b[to] === 0) out.push({ f: i, t: to, x: mid });
    });
    return out;
  }
  function stepsFrom(b, i) {
    var v = b[i], r = i >> 3, c = i & 7, out = [];
    dirs(v).forEach(function (d) { var tr = r + d[0], tc = c + d[1]; if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && b[tr * 8 + tc] === 0) out.push({ f: i, t: tr * 8 + tc }); });
    return out;
  }
  function legal(s, p) {
    if (s.chain >= 0) return jumpsFrom(s.b, s.chain);
    var j = [], st = [], i;
    for (i = 0; i < 64; i++) if (owner(s.b[i]) === p) { j = j.concat(jumpsFrom(s.b, i)); }
    if (j.length) return j;
    for (i = 0; i < 64; i++) if (owner(s.b[i]) === p) st = st.concat(stepsFrom(s.b, i));
    return st;
  }
  function apply(s, p, a) {
    if (p !== s.turn || !a) return false;
    var m = legal(s, p).filter(function (x) { return x.f === a.f && x.t === a.t; })[0];
    if (!m) return false;
    var v = s.b[m.f]; s.b[m.f] = 0;
    var promoted = false;
    if ((v === 1 && m.t < 8) || (v === 3 && m.t >= 56)) { v++; promoted = true; }
    s.b[m.t] = v; s.last = [m.f, m.t];
    if (m.x != null) { s.b[m.x] = 0; s.quiet = 0; } else s.quiet++;
    if (m.x != null && !promoted && jumpsFrom(s.b, m.t).length) { s.chain = m.t; return true; }
    s.chain = -1; s.turn = 1 - p;
    if (!legal(s, s.turn).length) { s.over = true; s.winners = [p]; }
    else if (s.quiet >= 80) { s.over = true; s.winners = []; s.msg = { k: 'quiet' }; }
    return true;
  }
  function bot(s, p) {
    var ms = legal(s, p), best = null, bv = -1e9;
    ms.forEach(function (m) {
      var c = C.clone(s); apply(c, p, m);
      var v = 0;
      c.b.forEach(function (x, i) { var o = owner(x); if (o < 0) return; var w = king(x) ? 3 : 1 + (o === 0 ? (7 - (i >> 3)) : (i >> 3)) * 0.05; v += o === p ? w : -w; });
      if (c.over) v += c.winners[0] === p ? 100 : 0;
      else if (c.turn !== p) { // opponent's best capture
        var worst = 0; legal(c, c.turn).forEach(function (r) { if (r.x != null) worst = Math.max(worst, king(c.b[r.x]) ? 3 : 1); });
        v -= worst;
      } else v += 0.5;
      v += Math.random() * 0.1;
      if (v > bv) { bv = v; best = m; }
    });
    return best;
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me, flip = !ui.local && me === 1;
    var ms = mine ? legal(s, me) : [];
    if (s.chain >= 0) mem.sel = s.chain;
    var movable = ms.map(function (m) { return m.f; });
    var targets = ms.filter(function (m) { return m.f === mem.sel; });
    var b = h('div', { class: 'board ck', style: { '--n': 8 } });
    for (var vi = 0; vi < 64; vi++) (function (vi) {
      var i = flip ? 63 - vi : vi, r = i >> 3, c = i & 7, v = s.b[i], dark = (r + c) % 2 === 1;
      var isT = targets.some(function (m) { return m.t === i; });
      var cell = h('button', { type: 'button', class: 'cell ' + (dark ? 'dk' : 'lt') + (isT ? ' hl' : '') + (mem.sel === i ? ' selc' : '') + (s.last && (s.last[0] === i || s.last[1] === i) ? ' lastm' : '') + (mine && movable.indexOf(i) >= 0 && mem.sel !== i ? ' can' : ''), disabled: !dark ? true : null });
      if (v) cell.appendChild(h('span', { class: 'stone', style: { '--pc': owner(v) === 0 ? '#e53935' : '#222' } }, king(v) ? '♛' : ''));
      cell.onclick = function () {
        if (!mine) return;
        if (isT) { var from = mem.sel; mem.sel = null; act({ f: from, t: i }); return; }
        if (s.chain >= 0) return;
        mem.sel = movable.indexOf(i) >= 0 && mem.sel !== i ? i : null;
        view(el, s, me, act, ui);
      };
      b.appendChild(cell);
    })(vi);
    el.appendChild(b);
    if (mine && ms.length && ms[0].x != null) el.appendChild(h('p', { class: 'note', text: ui.t('mustJump') }));
  }
  C.css('ck-css', '.board.ck{border:3px solid var(--board2)}.ck .lt{background:#f0dfbf}.ck .dk{background:#7a5636}.ck .lastm{box-shadow:inset 0 0 0 100px rgba(255,235,59,.25)}.ck .can::before{content:"";position:absolute;inset:6%;border-radius:50%;box-shadow:0 0 0 2px #fbc02d}.ck .stone{width:76%;height:76%;color:#ffd54f;font-size:min(5vw,26px);border:2px solid rgba(255,255,255,.35)}');
  C.register({
    id: 'checkers', min: 2, max: 2, setup: setup, active: function (s) { return [s.turn]; },
    moves: function (s, p) { return legal(s, p).map(function (m) { return { f: m.f, t: m.t }; }); }, apply: apply, bot: bot, view: view,
    info: function (s, i) { var n = s.b.filter(function (v) { return owner(v) === i; }).length; return (i === 0 ? '🔴 ' : '⚫ ') + n; },
    s: {
      en: { mustJump: 'You must capture!', quiet: '40 moves each without a capture – draw.' },
      zh: { mustJump: '必须吃子！', quiet: '双方各 40 步未吃子——平局。' },
      hi: { mustJump: 'आपको काटना ही होगा!', quiet: '40-40 चालों में कोई कटाई नहीं – बराबरी।' },
      es: { mustJump: '¡Debes capturar!', quiet: '40 jugadas cada uno sin captura: tablas.' },
      de: { mustJump: 'Du musst schlagen!', quiet: 'Je 40 Züge ohne Schlagen – unentschieden.' }
    },
    rules: {
      en: 'Red (player 1) starts. Pieces move one square diagonally forward on the dark squares.\nJump over an enemy piece to capture it. Capturing is compulsory, and if the same piece can jump again it must keep going.\nReaching the far row makes a king (♛), which can move and capture backwards too.\nYou win when your opponent has no pieces or no legal move left.',
      zh: '红方（玩家 1）先走。棋子在深色格上斜向前进一格。\n跳过敌方棋子即可吃掉它。必须吃子，若同一棋子还能继续跳则必须连跳。\n到达对方底线升为王（♛），王可以后退移动和吃子。\n对手没有棋子或无棋可走时你获胜。',
      hi: 'लाल (खिलाड़ी 1) पहले चलता है। मोहरे गहरे खानों पर एक खाना तिरछा आगे चलते हैं।\nदुश्मन के मोहरे के ऊपर से कूदकर उसे काटें। काटना ज़रूरी है, और अगर वही मोहरा फिर कूद सके तो उसे कूदना होगा।\nआख़िरी पंक्ति पर पहुँचकर मोहरा राजा (♛) बनता है, जो पीछे भी चल और काट सकता है।\nविरोधी के पास कोई मोहरा या चाल न बचे तो आप जीतते हैं।',
      es: 'Empieza el rojo (jugador 1). Las fichas avanzan una casilla en diagonal por las casillas oscuras.\nSalta sobre una ficha rival para capturarla. Capturar es obligatorio y, si la misma ficha puede seguir saltando, debe hacerlo.\nAl llegar a la última fila se corona dama (♛), que también se mueve y captura hacia atrás.\nGanas cuando el rival no tiene fichas ni movimientos.',
      de: 'Rot (Spieler 1) beginnt. Steine ziehen ein Feld diagonal vorwärts auf den dunklen Feldern.\nÜberspring einen gegnerischen Stein, um ihn zu schlagen. Schlagen ist Pflicht, und kann derselbe Stein weiterspringen, muss er weiter.\nAuf der letzten Reihe wird ein Stein zur Dame (♛), die auch rückwärts zieht und schlägt.\nDu gewinnst, wenn der Gegner keine Steine oder keinen Zug mehr hat.'
    }
  });
})();
