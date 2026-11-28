/* Chess — full rules: castling, en passant, promotion, check, mate, stalemate, 50-move, repetition, insufficient material. */
(function () {
  var C = CrbG;
  var N = { N: [-17, -15, -10, -6, 6, 10, 15, 17] };
  var VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
  function rc(i) { return [i >> 3, i & 7]; }
  function on(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  function setup() {
    var b = new Array(64).fill(null), back = 'RNBQKBNR';
    for (var c = 0; c < 8; c++) { b[c] = 'b' + back[c]; b[8 + c] = 'bP'; b[48 + c] = 'wP'; b[56 + c] = 'w' + back[c]; }
    var s = { b: b, turn: 0, cr: { wK: 1, wQ: 1, bK: 1, bQ: 1 }, ep: -1, hm: 0, last: null, rep: {}, over: false, winners: [] };
    s.rep[key(s)] = 1;
    return s;
  }
  function key(s) { return s.b.map(function (x) { return x || '.'; }).join('') + s.turn + JSON.stringify(s.cr) + s.ep; }
  function col(t) { return t === 0 ? 'w' : 'b'; }
  function attacked(b, sq, by) { // is square attacked by colour `by`
    var r = sq >> 3, c = sq & 7, i, d, rr, cc, p;
    var pd = by === 'w' ? 1 : -1; // white pawns attack upward (from higher rows)
    for (d = -1; d <= 1; d += 2) { rr = r + pd; cc = c + d; if (on(rr, cc) && b[rr * 8 + cc] === by + 'P') return true; }
    var kn = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (i = 0; i < 8; i++) { rr = r + kn[i][0]; cc = c + kn[i][1]; if (on(rr, cc) && b[rr * 8 + cc] === by + 'N') return true; }
    for (rr = -1; rr <= 1; rr++) for (cc = -1; cc <= 1; cc++) if ((rr || cc) && on(r + rr, c + cc) && b[(r + rr) * 8 + c + cc] === by + 'K') return true;
    var dirs = [[1, 0, 'RQ'], [-1, 0, 'RQ'], [0, 1, 'RQ'], [0, -1, 'RQ'], [1, 1, 'BQ'], [1, -1, 'BQ'], [-1, 1, 'BQ'], [-1, -1, 'BQ']];
    for (i = 0; i < 8; i++) {
      rr = r + dirs[i][0]; cc = c + dirs[i][1];
      while (on(rr, cc)) { p = b[rr * 8 + cc]; if (p) { if (p[0] === by && dirs[i][2].indexOf(p[1]) >= 0) return true; break; } rr += dirs[i][0]; cc += dirs[i][1]; }
    }
    return false;
  }
  function kingSq(b, me) { return b.indexOf(me + 'K'); }
  function pseudo(s, me) {
    var b = s.b, out = [], i;
    for (i = 0; i < 64; i++) {
      var p = b[i]; if (!p || p[0] !== me) continue;
      var r = i >> 3, c = i & 7, t = p[1], rr, cc, d, k;
      if (t === 'P') {
        var dir = me === 'w' ? -1 : 1, start = me === 'w' ? 6 : 1, last = me === 'w' ? 0 : 7;
        rr = r + dir;
        if (on(rr, c) && !b[rr * 8 + c]) {
          addP(out, i, rr * 8 + c, rr === last);
          if (r === start && !b[(r + 2 * dir) * 8 + c]) out.push({ f: i, t: (r + 2 * dir) * 8 + c });
        }
        for (d = -1; d <= 1; d += 2) {
          cc = c + d; if (!on(rr, cc)) continue;
          var to = rr * 8 + cc;
          if (b[to] && b[to][0] !== me) addP(out, i, to, rr === last);
          else if (to === s.ep) out.push({ f: i, t: to, ep: 1 });
        }
      } else if (t === 'N') {
        var kn = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        for (k = 0; k < 8; k++) { rr = r + kn[k][0]; cc = c + kn[k][1]; if (on(rr, cc) && (!b[rr * 8 + cc] || b[rr * 8 + cc][0] !== me)) out.push({ f: i, t: rr * 8 + cc }); }
      } else if (t === 'K') {
        for (rr = -1; rr <= 1; rr++) for (cc = -1; cc <= 1; cc++) if ((rr || cc) && on(r + rr, c + cc)) { var q = (r + rr) * 8 + c + cc; if (!b[q] || b[q][0] !== me) out.push({ f: i, t: q }); }
        var opp = me === 'w' ? 'b' : 'w', home = me === 'w' ? 60 : 4;
        if (i === home && !attacked(b, i, opp)) {
          if (s.cr[me + 'K'] && !b[i + 1] && !b[i + 2] && b[i + 3] === me + 'R' && !attacked(b, i + 1, opp) && !attacked(b, i + 2, opp)) out.push({ f: i, t: i + 2, cs: 1 });
          if (s.cr[me + 'Q'] && !b[i - 1] && !b[i - 2] && !b[i - 3] && b[i - 4] === me + 'R' && !attacked(b, i - 1, opp) && !attacked(b, i - 2, opp)) out.push({ f: i, t: i - 2, cs: 1 });
        }
      } else {
        var ds = t === 'R' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : t === 'B' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (k = 0; k < ds.length; k++) {
          rr = r + ds[k][0]; cc = c + ds[k][1];
          while (on(rr, cc)) { var x = b[rr * 8 + cc]; if (x) { if (x[0] !== me) out.push({ f: i, t: rr * 8 + cc }); break; } out.push({ f: i, t: rr * 8 + cc }); rr += ds[k][0]; cc += ds[k][1]; }
        }
      }
    }
    return out;
  }
  function addP(out, f, t, promo) { if (promo) ['Q', 'R', 'B', 'N'].forEach(function (p) { out.push({ f: f, t: t, pr: p }); }); else out.push({ f: f, t: t }); }
  function doMove(s, m) { // mutates s (board + rights + ep), returns captured piece
    var b = s.b, p = b[m.f], me = p[0], cap = b[m.t];
    b[m.t] = m.pr ? me + m.pr : p; b[m.f] = null;
    if (m.ep) { var cs = m.t + (me === 'w' ? 8 : -8); cap = b[cs]; b[cs] = null; }
    if (m.cs) { if (m.t > m.f) { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = null; } else { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = null; } }
    if (p[1] === 'K') { s.cr[me + 'K'] = 0; s.cr[me + 'Q'] = 0; }
    [[56, 'wQ'], [63, 'wK'], [0, 'bQ'], [7, 'bK']].forEach(function (x) { if (m.f === x[0] || m.t === x[0]) s.cr[x[1]] = 0; });
    s.ep = p[1] === 'P' && Math.abs(m.t - m.f) === 16 ? (m.f + m.t) / 2 : -1;
    return { cap: cap, p: p };
  }
  function legal(s, t) {
    var me = col(t), opp = col(1 - t);
    return pseudo(s, me).filter(function (m) {
      var c = { b: s.b.slice(), cr: Object.assign({}, s.cr), ep: s.ep };
      doMove(c, m);
      return !attacked(c.b, kingSq(c.b, me), opp);
    });
  }
  function insufficient(b) {
    var ps = b.filter(Boolean).filter(function (p) { return p[1] !== 'K'; });
    if (!ps.length) return true;
    if (ps.length === 1 && (ps[0][1] === 'B' || ps[0][1] === 'N')) return true;
    return false;
  }
  function apply(s, p, a) {
    if (p !== s.turn || !a) return false;
    var ms = legal(s, s.turn), m = ms.filter(function (x) { return x.f === a.f && x.t === a.t && (x.pr || null) === (a.pr || null); })[0];
    if (!m) return false;
    var r = doMove(s, m);
    s.hm = r.p[1] === 'P' || r.cap ? 0 : s.hm + 1;
    s.last = [m.f, m.t];
    s.turn = 1 - s.turn;
    var k = key(s); s.rep[k] = (s.rep[k] || 0) + 1;
    var next = legal(s, s.turn), inCheck = attacked(s.b, kingSq(s.b, col(s.turn)), col(1 - s.turn));
    s.msg = null;
    if (!next.length) { s.over = true; s.winners = inCheck ? [1 - s.turn] : []; s.msg = { k: inCheck ? 'mate' : 'stalemate' }; }
    else if (s.hm >= 100) { s.over = true; s.winners = []; s.msg = { k: 'fifty' }; }
    else if (s.rep[k] >= 3) { s.over = true; s.winners = []; s.msg = { k: 'rep' }; }
    else if (insufficient(s.b)) { s.over = true; s.winners = []; s.msg = { k: 'insuf' }; }
    else if (inCheck) s.msg = { k: 'check' };
    return true;
  }
  function material(b, me) { var v = 0; b.forEach(function (p, i) { if (p) { var x = VAL[p[1]] + (p[1] === 'P' ? ((p[0] === 'w' ? 6 - (i >> 3) : (i >> 3) - 1) * 0.05) : 0) + ((i >> 3) > 1 && (i >> 3) < 6 && (i & 7) > 1 && (i & 7) < 6 ? 0.05 : 0); v += p[0] === me ? x : -x; } }); return v; }
  function bot(s, p) {
    var me = col(p), ms = legal(s, p), best = null, bv = -1e9;
    C.shuffle(ms);
    ms.forEach(function (m) {
      var c = C.clone(s); apply(c, p, m);
      var v;
      if (c.over) v = c.winners.length ? 1000 : -2;
      else {
        var worst = 1e9, rs = legal(c, 1 - p);
        rs.forEach(function (r) { var d = { b: c.b.slice(), cr: Object.assign({}, c.cr), ep: c.ep }; doMove(d, r); var mv = material(d.b, me); if (d.b.indexOf(me + 'K') < 0) mv = -1000; if (mv < worst) worst = mv; });
        v = worst;
      }
      if (v > bv) { bv = v; best = m; }
    });
    return best;
  }
  var GL = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  var BASE = '<rect x="9" y="36" width="27" height="5" rx="1.5"/>';
  var SHAPE = {
    P: '<circle cx="22.5" cy="13" r="5.5"/><path d="M15 35 C16 27 19 22 22.5 21 C26 22 29 27 30 35 Z"/>',
    R: '<path d="M12 8 h5 v4 h3 v-4 h5 v4 h3 v-4 h5 v8 h-21 z"/><path d="M14 16 h17 l1 19 h-19 z"/>',
    B: '<circle cx="22.5" cy="6.5" r="2.6"/><path d="M22.5 9 C14 16 14.5 27 17 33 H28 C30.5 27 31 16 22.5 9 Z"/><path d="M25 14 L20 20" stroke-width="1.6" fill="none"/>',
    N: '<path d="M13 35 C12 27 16 23 20 21 C16 21.5 12.5 20 11.5 16.5 L21 8.5 L24 4.5 L26.5 8.5 C33 12 35 23 31.5 35 Z"/><circle cx="20" cy="12.5" r="1.3" class="eye"/>',
    Q: '<path d="M10.5 33 L8 13 L15.5 23 L18 10 L22.5 21.5 L27 10 L29.5 23 L37 13 L34.5 33 Z"/><circle cx="8" cy="11.5" r="2.2"/><circle cx="18" cy="8.5" r="2.2"/><circle cx="27" cy="8.5" r="2.2"/><circle cx="37" cy="11.5" r="2.2"/><circle cx="22.5" cy="20" r="0.1"/>',
    K: '<rect x="21" y="3" width="3" height="11" rx="0.5"/><rect x="17.5" y="6" width="10" height="3" rx="0.5"/><path d="M11.5 33 C8.5 23 15 17.5 22.5 22 C30 17.5 36.5 23 33.5 33 Z"/>'
  };
  function piece(cl, t) {
    var sp = C.h('span', { class: 'pc ' + cl, 'aria-hidden': 'true' });
    sp.innerHTML = '<svg viewBox="0 0 45 45"><g fill="' + (cl === 'w' ? '#fafafa' : '#222') + '" stroke="' + (cl === 'w' ? '#222' : '#000') + '" stroke-width="1.5" stroke-linejoin="round">' + SHAPE[t] + BASE + '</g></svg>';
    return sp;
  }
  function view(el, s, me, act, ui) {
    var flip = !ui.local && me === 1;
    var mem = ui.mem, mine = !s.over && s.turn === me;
    var ms = mine ? legal(s, me) : [];
    var b = el.querySelector('.board.chess');
    el.innerHTML = '';
    b = C.h('div', { class: 'board chess', style: { '--n': 8 } });
    var targets = mem.sel != null ? ms.filter(function (m) { return m.f === mem.sel; }) : [];
    var chk = !s.over && s.msg && s.msg.k === 'check' ? kingSq(s.b, col(s.turn)) : -1;
    for (var vi = 0; vi < 64; vi++) (function (vi) {
      var i = flip ? 63 - vi : vi, r = i >> 3, c = i & 7, p = s.b[i];
      var dark = (r + c) % 2 === 1;
      var isT = targets.some(function (m) { return m.t === i; });
      var cell = C.h('button', { type: 'button', class: 'cell sq' + (dark ? ' dk' : ' lt') + (isT ? ' hl' : '') + (mem.sel === i ? ' selc' : '') + (s.last && (s.last[0] === i || s.last[1] === i) ? ' lastm' : '') + (i === chk ? ' chk' : ''), 'aria-label': 'abcdefgh'[c] + (8 - r) + (p ? ' ' + p : '') });
      if (p) cell.appendChild(piece(p[0], p[1]));
      if ((flip ? vi % 8 === 0 : c === 0)) cell.appendChild(C.h('i', { class: 'coord r', text: 8 - r }));
      if ((flip ? vi >= 56 : r === 7)) cell.appendChild(C.h('i', { class: 'coord f', text: 'abcdefgh'[c] }));
      cell.onclick = function () {
        if (!mine) return;
        if (isT) {
          var opts = targets.filter(function (m) { return m.t === i; });
          if (opts.length > 1) { mem.promo = { f: mem.sel, t: i }; view(el, s, me, act, ui); return; }
          mem.sel = null; act({ f: opts[0].f, t: i }); return;
        }
        mem.sel = p && p[0] === col(me) && mem.sel !== i ? i : null; mem.promo = null;
        view(el, s, me, act, ui);
      };
      b.appendChild(cell);
    })(vi);
    el.appendChild(b);
    if (mem.promo && mine) {
      el.appendChild(C.h('div', { class: 'brow' }, ['Q', 'R', 'B', 'N'].map(function (x) {
        return C.h('button', { type: 'button', class: 'btn promo', onclick: function () { var pr = mem.promo; mem.promo = null; mem.sel = null; act({ f: pr.f, t: pr.t, pr: x }); } }, piece(col(me), x));
      })));
    }
    var caps = { w: [], b: [] }, start = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
    ['w', 'b'].forEach(function (cl) { Object.keys(start).forEach(function (t) { var n = start[t] - s.b.filter(function (x) { return x === cl + t; }).length; for (var k = 0; k < n; k++) caps[cl].push(GL[t]); }); });
    el.appendChild(C.h('div', { class: 'note caps' }, C.h('span', { text: '⚪ ' + caps.b.join('') }), ' · ', C.h('span', { text: '⚫ ' + caps.w.join('') })));
  }
  C.css('chess-css', '.board.chess{border:2px solid var(--board2)}.sq.lt{background:#eedbb5}.sq.dk{background:#b5875a}.sq.lastm{box-shadow:inset 0 0 0 100px rgba(255,235,59,.35)}.sq.chk{box-shadow:inset 0 0 0 100px rgba(229,57,53,.55)}.pc{font-size:min(9.5vw,calc((100dvh - 230px)/8*.8),62px);line-height:1;font-family:"Segoe UI Symbol","Apple Symbols","Noto Sans Symbols 2","DejaVu Sans",serif}.pc{display:block;width:88%;height:88%;pointer-events:none}.pc svg{width:100%;height:100%;display:block;filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}.pc.b .eye{fill:#fafafa}.pc.w .eye{fill:#222}.btn.promo .pc{width:40px;height:40px}.coord{position:absolute;font-style:normal;font-size:10px;color:rgba(0,0,0,.55);font-weight:700}.coord.r{left:2px;top:1px}.coord.f{right:3px;bottom:0}.caps{font-size:18px;letter-spacing:1px}');
  C.register({
    id: 'chess', min: 2, max: 2, setup: setup,
    active: function (s) { return [s.turn]; },
    apply: apply, moves: function (s, p) { return legal(s, p).map(function (m) { return { f: m.f, t: m.t, pr: m.pr }; }); },
    bot: bot, view: view,
    info: function (s, i) { return i === 0 ? '⚪' : '⚫'; },
    s: {
      en: { check: 'Check!', mate: 'Checkmate!', stalemate: 'Stalemate – draw.', fifty: '50 moves without capture – draw.', rep: 'Same position three times – draw.', insuf: 'Not enough pieces to mate – draw.' },
      zh: { check: '将军！', mate: '将死！', stalemate: '逼和——平局。', fifty: '50 步无吃子——平局。', rep: '同一局面重复三次——平局。', insuf: '子力不足以将死——平局。' },
      hi: { check: 'शह!', mate: 'शह और मात!', stalemate: 'पाट – बराबरी।', fifty: '50 चालों में कोई कटाई नहीं – बराबरी।', rep: 'तीन बार एक ही स्थिति – बराबरी।', insuf: 'मात के लिए मोहरे कम – बराबरी।' },
      es: { check: '¡Jaque!', mate: '¡Jaque mate!', stalemate: 'Ahogado: tablas.', fifty: '50 jugadas sin captura: tablas.', rep: 'Misma posición tres veces: tablas.', insuf: 'Material insuficiente: tablas.' },
      de: { check: 'Schach!', mate: 'Schachmatt!', stalemate: 'Patt – unentschieden.', fifty: '50 Züge ohne Schlagen – unentschieden.', rep: 'Dreimal dieselbe Stellung – unentschieden.', insuf: 'Zu wenig Material zum Mattsetzen – unentschieden.' }
    },
    rules: {
      en: 'White (player 1) starts. Tap a piece to see where it can go, then tap the target square.\nCastling, en passant and pawn promotion are supported. You may never leave your king in check.\nCheckmate wins. Stalemate, 50 moves without a capture or pawn move, three-fold repetition and insufficient material are draws.',
      zh: '白方（玩家 1）先走。点击棋子查看可走位置，再点击目标格。\n支持王车易位、吃过路兵和兵的升变。不能让自己的王处于被将军状态。\n将死获胜。逼和、50 步无吃子无兵动、三次重复局面和子力不足判和。',
      hi: 'सफ़ेद (खिलाड़ी 1) पहले चलता है। मोहरा टैप करें, फिर लक्ष्य खाना टैप करें।\nकैसलिंग, एन पासां और प्यादा प्रमोशन शामिल हैं। अपने राजा को कभी शह में न छोड़ें।\nशह-मात से जीत। पाट, 50 चालें बिना कटाई या प्यादा चाल, तीन बार दोहराव और कम मोहरे बराबरी हैं।',
      es: 'Empiezan las blancas (jugador 1). Toca una pieza para ver sus movimientos y luego la casilla de destino.\nHay enroque, captura al paso y coronación. Nunca puedes dejar a tu rey en jaque.\nEl jaque mate gana. Ahogado, 50 jugadas sin captura ni peón, triple repetición y material insuficiente son tablas.',
      de: 'Weiß (Spieler 1) beginnt. Tipp eine Figur an, um ihre Züge zu sehen, dann das Zielfeld.\nRochade, en passant und Bauernumwandlung sind dabei. Dein König darf nie im Schach stehen bleiben.\nMatt gewinnt. Patt, 50 Züge ohne Schlagen oder Bauernzug, dreifache Wiederholung und zu wenig Material sind remis.'
    }
  });
})();
