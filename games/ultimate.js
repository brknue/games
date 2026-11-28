/* Ultimate Tic-Tac-Toe */
(function () {
  var C = CrbG, h = C.h;
  var L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function win3(a) { for (var k = 0; k < 8; k++) { var l = L[k]; if (a[l[0]] >= 0 && a[l[0]] === a[l[1]] && a[l[1]] === a[l[2]]) return a[l[0]]; } return -1; }
  function setup() { return { c: new Array(81).fill(-1), big: new Array(9).fill(-1), next: -1, turn: 0, last: -1, over: false, winners: [] }; }
  // big[b]: -1 open, 0/1 won, 2 full (draw)
  function legal(s) {
    var out = [];
    for (var b = 0; b < 9; b++) { if (s.big[b] !== -1 || (s.next >= 0 && s.next !== b)) continue; for (var k = 0; k < 9; k++) if (s.c[b * 9 + k] < 0) out.push(b * 9 + k); }
    return out;
  }
  function apply(s, p, a) {
    if (p !== s.turn || !a || legal(s).indexOf(a.i) < 0) return false;
    s.c[a.i] = p; s.last = a.i;
    var b = (a.i / 9) | 0, sub = s.c.slice(b * 9, b * 9 + 9), w = win3(sub);
    if (w >= 0) s.big[b] = w; else if (sub.indexOf(-1) < 0) s.big[b] = 2;
    var bw = win3(s.big.map(function (x) { return x === 2 ? -1 : x; }));
    if (bw >= 0) { s.over = true; s.winners = [bw]; return true; }
    if (s.big.indexOf(-1) < 0) {
      s.over = true; var a0 = s.big.filter(function (x) { return x === 0; }).length, a1 = s.big.filter(function (x) { return x === 1; }).length;
      s.winners = a0 > a1 ? [0] : a1 > a0 ? [1] : []; return true;
    }
    var nb = a.i % 9; s.next = s.big[nb] === -1 ? nb : -1;
    s.turn = 1 - p; return true;
  }
  function bot(s, p) {
    var ms = legal(s), best = null, bv = -1e9;
    ms.forEach(function (i) {
      var c = C.clone(s); apply(c, p, { i: i }); var v = Math.random();
      if (c.over) v += c.winners[0] === p ? 1e4 : 0;
      var b = (i / 9) | 0;
      if (c.big[b] === p && s.big[b] === -1) v += 50;
      var t = C.clone(s); t.c[i] = 1 - p; if (win3(t.c.slice(b * 9, b * 9 + 9)) === 1 - p) v += 30; // block small board
      if (c.next === -1 && !c.over) v -= 20; // sending to free choice is bad
      if (c.next >= 0) { var sub = c.c.slice(c.next * 9, c.next * 9 + 9); for (var k = 0; k < 9; k++) if (sub[k] < 0) { sub[k] = 1 - p; if (win3(sub) === 1 - p) v -= 25; sub[k] = -1; } }
      if (i % 9 === 4) v += 2;
      if (v > bv) { bv = v; best = i; }
    });
    return { i: best };
  }
  var SYM = ['✕', '◯'];
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me, ms = mine ? legal(s) : [];
    var big = h('div', { class: 'utt' });
    for (var b = 0; b < 9; b++) {
      var sb = h('div', { class: 'ub' + (ms.some(function (i) { return ((i / 9) | 0) === b; }) ? ' act' : '') + (s.big[b] >= 0 && s.big[b] < 2 ? ' won' : '') });
      for (var k = 0; k < 9; k++) (function (i) {
        var v = s.c[i], can = ms.indexOf(i) >= 0;
        var cell = h('button', { type: 'button', class: 'cell' + (s.last === i ? ' last' : ''), disabled: can ? null : true, style: v >= 0 ? { color: ui.color(v) } : null, text: v >= 0 ? SYM[v] : '' });
        cell.onclick = function () { act({ i: i }); };
        sb.appendChild(cell);
      })(b * 9 + k);
      if (s.big[b] === 0 || s.big[b] === 1) sb.appendChild(h('span', { class: 'ubw', style: { color: ui.color(s.big[b]) }, text: SYM[s.big[b]] }));
      big.appendChild(sb);
    }
    el.appendChild(big);
  }
  C.css('utt-css', '.utt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(94vw,calc(100dvh - 230px),600px);aspect-ratio:1;background:var(--fg);padding:8px;border-radius:10px}.ub{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:var(--line);position:relative;border-radius:4px;overflow:hidden}.ub.act{box-shadow:0 0 0 4px var(--acc)}.ub .cell{font-size:min(5.5vw,30px);font-weight:700;background:var(--bg)}.ub .cell.last{background:var(--hover)}.ub.won .cell{opacity:.25}.ubw{position:absolute;inset:0;display:grid;place-items:center;font-size:min(24vw,150px);font-weight:800;pointer-events:none;line-height:1}');
  C.register({
    id: 'ultimate', min: 2, max: 2, setup: setup, active: function (s) { return [s.turn]; },
    moves: function (s) { return legal(s).map(function (i) { return { i: i }; }); }, apply: apply, bot: bot, view: view,
    info: function (s, i) { return SYM[i] + ' ' + s.big.filter(function (x) { return x === i; }).length; },
    rules: {
      en: 'The board is made of nine small tic-tac-toe boards. Win a small board by getting three in a row inside it.\nWhere you play inside a small board sends your opponent to the matching small board (top-right square → top-right board). If that board is already decided, they may play anywhere. Allowed boards are outlined.\nWin three small boards in a row to win. If no line is possible, the player with more small boards wins.',
      zh: '大棋盘由九个小井字棋盘组成。在小棋盘内连成三子即赢得该小棋盘。\n你在小棋盘中下的位置，决定对手下一步必须在哪个小棋盘下（右上格 → 右上棋盘）。若该棋盘已分胜负，对手可任意落子。可下的棋盘会高亮。\n赢得三个连成一线的小棋盘即获胜。若无法连线，赢得小棋盘多者胜。',
      hi: 'बड़ा बोर्ड नौ छोटे टिक-टैक-टो बोर्ड से बना है। छोटे बोर्ड में तीन की लाइन बनाकर उसे जीतें।\nछोटे बोर्ड में आप जहाँ चलते हैं, विरोधी को उसी जगह वाले छोटे बोर्ड में चलना होगा (ऊपर-दाएँ खाना → ऊपर-दायाँ बोर्ड)। अगर वह बोर्ड तय हो चुका है, तो वह कहीं भी चल सकता है। चलने लायक बोर्ड हाइलाइट होते हैं।\nतीन छोटे बोर्ड लाइन में जीतकर गेम जीतें। लाइन संभव न हो तो ज़्यादा छोटे बोर्ड वाला जीतता है।',
      es: 'El tablero está formado por nueve tableros pequeños de tres en raya. Gana uno haciendo tres en línea dentro de él.\nLa casilla donde juegas manda a tu rival al tablero pequeño correspondiente (casilla de arriba a la derecha → tablero de arriba a la derecha). Si ese tablero ya está decidido, puede jugar donde quiera. Los tableros permitidos se resaltan.\nGana tres tableros pequeños en línea para ganar. Si no es posible, gana quien tenga más tableros.',
      de: 'Das Brett besteht aus neun kleinen Tic-Tac-Toe-Feldern. Ein kleines Feld gewinnst du mit drei in einer Reihe darin.\nWo du in einem kleinen Feld setzt, schickt den Gegner in das entsprechende kleine Feld (Kästchen oben rechts → Feld oben rechts). Ist dieses Feld schon entschieden, darf er überall setzen. Erlaubte Felder sind markiert.\nDrei kleine Felder in einer Reihe gewinnen. Ist keine Reihe möglich, gewinnt, wer mehr kleine Felder hat.'
    }
  });
})();
