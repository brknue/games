/* President — climbing game, 3 rounds. 2 is the highest card. Play the same number of cards with a higher rank or pass. */
(function () {
  var C = CrbG, h = C.h, ROUNDS = 3;
  function val(c) { var r = C.rank(c); return r === 2 ? 15 : r; }
  function deal(s) {
    var d = C.deck(); s.hands = C.range(s.n).map(function () { return []; });
    d.forEach(function (c, i) { s.hands[i % s.n].push(c); });
    s.cur = null; s.passed = []; s.finished = [];
    if (s.lastOrder) { // the last gives their best card to the President, who gives back the lowest
      var pres = s.lastOrder[0], scum = s.lastOrder[s.lastOrder.length - 1];
      var best = s.hands[scum].slice().sort(function (a, b) { return val(b) - val(a); })[0];
      s.hands[scum].splice(s.hands[scum].indexOf(best), 1); s.hands[pres].push(best);
      var low = s.hands[pres].slice().sort(function (a, b) { return val(a) - val(b); })[0];
      s.hands[pres].splice(s.hands[pres].indexOf(low), 1); s.hands[scum].push(low);
      s.turn = scum; s.msg = { k: 'swap', p: scum, q: pres };
    } else { s.turn = s.hands.findIndex(function (hd) { return hd.indexOf(40) >= 0; }); } // 3♣ starts
  }
  function setup(n) { var s = { n: n, round: 0, pts: new Array(n).fill(0), over: false, winners: [], lastOrder: null }; deal(s); return s; }
  function inPlay(s, p) { return s.finished.indexOf(p) < 0; }
  function groups(hand) { var g = {}; hand.forEach(function (c) { (g[val(c)] = g[val(c)] || []).push(c); }); return g; }
  function moves(s, p) {
    var out = [], g = groups(s.hands[p]);
    Object.keys(g).forEach(function (v) {
      v = +v; var cs = g[v];
      if (!s.cur) { for (var k = 1; k <= cs.length; k++) out.push({ cards: cs.slice(0, k) }); }
      else if (v > s.cur.v && cs.length >= s.cur.n) out.push({ cards: cs.slice(0, s.cur.n) });
    });
    if (s.cur) out.push({ k: 'pass' });
    return out;
  }
  function nextTurn(s, from) {
    for (var k = 1; k <= s.n; k++) { var q = (from + k) % s.n; if (inPlay(s, q) && s.passed.indexOf(q) < 0) return q; }
    return -1;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'pass') {
      if (!s.cur) return false;
      s.passed.push(p);
    } else {
      var cs = a.cards; if (!Array.isArray(cs) || !cs.length) return false;
      if (cs.some(function (c, i) { return s.hands[p].indexOf(c) < 0 || cs.indexOf(c) !== i; })) return false;
      var v = val(cs[0]); if (cs.some(function (c) { return val(c) !== v; })) return false;
      if (s.cur && (cs.length !== s.cur.n || v <= s.cur.v)) return false;
      s.hands[p] = s.hands[p].filter(function (c) { return cs.indexOf(c) < 0; });
      s.cur = { p: p, v: v, n: cs.length, cards: cs.slice() };
      if (!s.hands[p].length) { s.finished.push(p); s.msg = { k: 'out', p: p, v: { n: s.finished.length } }; }
    }
    var left = C.range(s.n).filter(function (q) { return inPlay(s, q); });
    if (left.length <= 1) { if (left.length) s.finished.push(left[0]); endRound(s); return true; }
    var nx = nextTurn(s, p);
    // trick over when nobody else can still respond
    var responders = left.filter(function (q) { return q !== s.cur.p && s.passed.indexOf(q) < 0; });
    if (!responders.length || nx === -1) {
      var leader = s.cur.p; s.cur = null; s.passed = [];
      s.turn = inPlay(s, leader) ? leader : nextTurn(s, leader);
      return true;
    }
    s.turn = nx; return true;
  }
  function endRound(s) {
    s.finished.forEach(function (q, i) { s.pts[q] += s.n - 1 - i; });
    s.lastOrder = s.finished.slice(); s.round++;
    s.msg = { k: 'round', p: s.finished[0] };
    if (s.round >= ROUNDS) { var b = Math.max.apply(null, s.pts); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.pts[q] === b; }); return; }
    deal(s);
  }
  function bot(s, p) {
    var ms = moves(s, p).filter(function (m) { return m.cards; });
    if (!ms.length) return { k: 'pass' };
    if (!s.cur) { ms.sort(function (a, b) { return val(a.cards[0]) - val(b.cards[0]) || b.cards.length - a.cards.length; }); var low = val(ms[0].cards[0]); var same = ms.filter(function (m) { return val(m.cards[0]) === low; }); return same[same.length - 1]; }
    ms.sort(function (a, b) { return val(a.cards[0]) - val(b.cards[0]); });
    if (val(ms[0].cards[0]) >= 14 && s.hands[p].length > 4 && Math.random() < 0.6) return { k: 'pass' };
    return ms[0];
  }
  var ORDER = function (hand) { return hand.slice().sort(function (a, b) { return val(a) - val(b) || C.suit(a) - C.suit(b); }); };
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    mem.pick = (mem.pick || []).filter(function (c) { return me >= 0 && s.hands[me].indexOf(c) >= 0; });
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) { var fin = s.finished.indexOf(i); opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: fin >= 0 ? '🏁 #' + (fin + 1) : '🂠 ' + s.hands[i].length + (s.passed.indexOf(i) >= 0 ? ' · ' + ui.t('pass') : '') }))); }
    el.appendChild(opp);
    el.appendChild(h('div', { class: 'table' }, h('p', { class: 'note', text: ui.t('round', { n: (s.round + 1) + '/' + ROUNDS }) }), s.cur ? h('div', { class: 'pile' }, s.cur.cards.map(function (c) { return C.card(c); })) : h('p', { text: ui.t('lead') }), s.cur ? h('small', { text: ui.name(s.cur.p) }) : null));
    if (me < 0 || !inPlay(s, me)) return;
    if (mine) {
      var okSel = mem.pick.length && mem.pick.every(function (c) { return val(c) === val(mem.pick[0]); }) && (!s.cur || (mem.pick.length === s.cur.n && val(mem.pick[0]) > s.cur.v));
      el.appendChild(C.row(C.btn(ui.t('play'), function () { var c = mem.pick; mem.pick = []; act({ cards: c }); }, 'primary', !okSel), s.cur ? C.btn(ui.t('pass'), function () { mem.pick = []; act({ k: 'pass' }); }) : null));
      el.appendChild(h('p', { class: 'note center', text: s.cur ? ui.t('beat', { n: s.cur.n }) : ui.t('any') }));
    }
    el.appendChild(C.hand(ORDER(s.hands[me]), { onclick: function (c) { if (!mine) return; var k = mem.pick.indexOf(c); if (k >= 0) mem.pick.splice(k, 1); else { if (mem.pick.length && val(mem.pick[0]) !== val(c)) mem.pick = []; mem.pick.push(c); } view(el, s, me, act, ui); }, playable: function (c) { return mine && (!s.cur || val(c) > s.cur.v); }, sel: function (c) { return mem.pick.indexOf(c) >= 0; } }));
  }
  C.register({
    id: 'president', min: 3, max: 7, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.pts[i] + ' · 🂠 ' + s.hands[i].length; },
    s: {
      en: { lead: 'Lead any single, pair, triple or four of a kind.', beat: 'Play {n} card(s) of a higher rank, or pass.', any: 'You lead: play 1–4 cards of the same rank.', out: '{name} is out – place {n}!', round: 'Round over. {name} is President!', swap: '{name} gave their best card to {other}.' },
      zh: { lead: '首出任意单张、对子、三张或四张。', beat: '出 {n} 张更大的牌，或者过。', any: '由你首出：出 1–4 张相同点数的牌。', out: '{name} 出完了——第 {n} 名！', round: '本轮结束。{name} 是总统！', swap: '{name} 把最好的牌给了 {other}。' },
      hi: { lead: 'कोई भी एक, जोड़ी, तिकड़ी या चौकड़ी चलें।', beat: 'ऊँची रैंक के {n} पत्ते चलें, या पास करें।', any: 'आप शुरू करें: एक ही रैंक के 1–4 पत्ते चलें।', out: '{name} बाहर – स्थान {n}!', round: 'राउंड ख़त्म। {name} प्रेसिडेंट है!', swap: '{name} ने अपना सबसे अच्छा पत्ता {other} को दिया।' },
      es: { lead: 'Sal con una carta, pareja, trío o póker.', beat: 'Juega {n} carta(s) de valor mayor o pasa.', any: 'Sales tú: juega 1–4 cartas del mismo valor.', out: '¡{name} terminó: puesto {n}!', round: 'Fin de la ronda. ¡{name} es presidente!', swap: '{name} dio su mejor carta a {other}.' },
      de: { lead: 'Spiel eine Einzelkarte, ein Paar, Drilling oder Vierling aus.', beat: 'Spiel {n} Karte(n) mit höherem Wert oder passe.', any: 'Du spielst aus: 1–4 Karten mit gleichem Wert.', out: '{name} ist fertig – Platz {n}!', round: 'Runde vorbei. {name} ist Präsident!', swap: '{name} gibt die beste Karte an {other}.' }
    },
    rules: {
      en: 'All cards are dealt. Ranks from low to high: 3, 4 … K, A, 2.\nThe leader plays 1–4 cards of the same rank. Others must play the same number of cards of a higher rank, or pass (then they sit out until the next lead). When everyone else has passed, the last player to play leads again.\nThe first to empty their hand becomes President and gets the most points. After each round the last player gives their best card to the President and gets the President’s lowest card. After 3 rounds the most points win.',
      zh: '所有牌发完。点数从小到大：3、4……K、A、2。\n首出者出 1–4 张相同点数的牌。其他人必须出相同张数、更大点数的牌，或者过（过后本轮不能再出）。其他人都过后，最后出牌的人重新首出。\n最先出完的人成为总统，得分最多。每轮结束后，最后一名把最好的牌交给总统，并拿到总统最小的牌。3 轮后得分最多者获胜。',
      hi: 'सारे पत्ते बाँटे जाते हैं। रैंक छोटे से बड़े: 3, 4 … K, A, 2।\nशुरू करने वाला एक ही रैंक के 1–4 पत्ते चलता है। बाकी को उतने ही ऊँची रैंक के पत्ते चलने होंगे, या पास (फिर अगली शुरुआत तक बाहर)। सब पास करें तो आख़िरी चलने वाला फिर शुरू करता है।\nसबसे पहले पत्ते ख़त्म करने वाला प्रेसिडेंट बनता है और सबसे ज़्यादा अंक पाता है। हर राउंड के बाद आख़िरी खिलाड़ी अपना सबसे अच्छा पत्ता प्रेसिडेंट को देता है और उसका सबसे छोटा पत्ता लेता है। 3 राउंड के बाद सबसे ज़्यादा अंक जीतते हैं।',
      es: 'Se reparten todas las cartas. Valores de menor a mayor: 3, 4… K, A, 2.\nQuien sale juega 1–4 cartas del mismo valor. Los demás deben jugar el mismo número de cartas de valor mayor o pasar (y no juegan hasta la siguiente salida). Cuando todos han pasado, sale de nuevo el último que jugó.\nEl primero en vaciar su mano es Presidente y gana más puntos. Tras cada ronda, el último da su mejor carta al Presidente y recibe su carta más baja. Tras 3 rondas gana quien tenga más puntos.',
      de: 'Alle Karten werden verteilt. Reihenfolge von niedrig nach hoch: 3, 4 … K, A, 2.\nWer ausspielt, legt 1–4 Karten mit gleichem Wert. Die anderen müssen gleich viele Karten mit höherem Wert legen oder passen (dann setzen sie bis zum nächsten Ausspielen aus). Haben alle anderen gepasst, spielt der Letzte, der gelegt hat, neu aus.\nWer zuerst keine Karten mehr hat, wird Präsident und bekommt die meisten Punkte. Nach jeder Runde gibt der Letzte seine beste Karte an den Präsidenten und bekommt dessen niedrigste. Nach 3 Runden gewinnen die meisten Punkte.'
    }
  });
})();
