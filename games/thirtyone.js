/* Thirty-One (Schwimmen) — 3 cards each, 3 in the middle. Swap one, swap all, pass or knock. Lowest hand loses a life. */
(function () {
  var C = CrbG, h = C.h, LIVES = 3;
  function pv(c) { var r = C.rank(c); return r === 14 ? 11 : r >= 10 ? 10 : r; }
  function value(hd) {
    var best = 0; for (var su = 0; su < 4; su++) { var t = 0; hd.forEach(function (c) { if (C.suit(c) === su) t += pv(c); }); best = Math.max(best, t); }
    if (hd.length === 3 && C.rank(hd[0]) === C.rank(hd[1]) && C.rank(hd[1]) === C.rank(hd[2])) best = Math.max(best, 30.5);
    return best;
  }
  function deal(s) {
    var d = C.deck(); s.deck = d; s.hands = C.range(s.n).map(function () { return []; });
    s.lives.forEach(function (l, p) { if (l > 0) s.hands[p] = d.splice(0, 3); });
    s.mid = d.splice(0, 3); s.knock = -1; s.left = 0; s.passes = 0; s.reveal = null;
    s.turn = alive(s, s.start) ? s.start : nextAlive(s, s.start);
    check31(s);
  }
  function alive(s, p) { return s.lives[p] > 0; }
  function nextAlive(s, p) { for (var k = 1; k <= s.n; k++) { var q = (p + k) % s.n; if (alive(s, q)) return q; } return p; }
  function setup(n) { var s = { n: n, lives: new Array(n).fill(LIVES), start: 0, over: false, winners: [] }; deal(s); return s; }
  function check31(s) { for (var p = 0; p < s.n; p++) if (alive(s, p) && value(s.hands[p]) === 31) { score(s, p); return true; } return false; }
  function score(s, by31) {
    var vals = s.hands.map(function (hd, p) { return alive(s, p) ? value(hd) : 99; });
    var losers;
    if (by31 != null) losers = C.range(s.n).filter(function (p) { return alive(s, p) && p !== by31; });
    else { var lo = Math.min.apply(null, vals); losers = C.range(s.n).filter(function (p) { return vals[p] === lo; }); }
    s.reveal = { hands: s.hands.map(function (x) { return x.slice(); }), vals: vals.map(function (v) { return v === 99 ? null : v; }), losers: losers };
    losers.forEach(function (p) { s.lives[p]--; });
    s.msg = by31 != null ? { k: 'hit31', p: by31 } : { k: 'lost', ps: losers };
    var al = C.range(s.n).filter(function (p) { return alive(s, p); });
    if (al.length <= 1) { s.over = true; s.winners = al.length ? al : losers; return; }
    s.start = nextAlive(s, s.start);
    var keep = s.reveal, m = s.msg; deal(s); s.lastReveal = keep; if (!s.msg || s.msg === m) s.msg = m;
  }
  function endTurn(s, p) {
    if (value(s.hands[p]) === 31) { score(s, p); return; }
    var nx = nextAlive(s, p);
    if (s.knock >= 0 && nx === s.knock) { score(s, null); return; }
    s.turn = nx;
  }
  function moves(s, p) {
    var out = [{ k: 'all' }, { k: 'pass' }];
    for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) out.push({ k: 'swap', h: a, m: b });
    if (s.knock < 0) out.push({ k: 'knock' });
    return out;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'swap') { if (!(a.h >= 0 && a.h < 3 && a.m >= 0 && a.m < 3)) return false; var t = s.hands[p][a.h]; s.hands[p][a.h] = s.mid[a.m]; s.mid[a.m] = t; s.passes = 0; s.msg = { k: 'swapped', p: p }; }
    else if (a.k === 'all') { var tt = s.hands[p]; s.hands[p] = s.mid; s.mid = tt; s.passes = 0; s.msg = { k: 'swappedAll', p: p }; }
    else if (a.k === 'knock') { if (s.knock >= 0) return false; s.knock = p; s.msg = { k: 'knocked', p: p }; }
    else if (a.k === 'pass') {
      s.passes++; s.msg = { k: 'passed', p: p };
      var al = s.lives.filter(function (l) { return l > 0; }).length;
      if (s.passes >= al && s.knock < 0) { if (s.deck.length >= 3) { s.mid = s.deck.splice(0, 3); s.msg = { k: 'newMid' }; } s.passes = 0; }
    } else return false;
    endTurn(s, p); return true;
  }
  function bot(s, p) {
    var hd = s.hands[p], cur = value(hd), best = { k: 'pass' }, bv = cur;
    for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) { var t = hd.slice(); t[a] = s.mid[b]; var v = value(t); if (v > bv) { bv = v; best = { k: 'swap', h: a, m: b }; } }
    if (value(s.mid) > bv) { bv = value(s.mid); best = { k: 'all' }; }
    if (s.knock < 0 && cur >= 27 && bv <= cur + 1) return { k: 'knock' };
    if (best.k === 'pass' && s.knock < 0 && cur >= 25) return { k: 'knock' };
    return best;
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me && alive(s, me);
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: s.lives[i] > 0 ? '❤️'.repeat(s.lives[i]) : '💀' }), s.knock === i ? h('div', { text: '✊ ' + ui.t('knock') }) : null));
    el.appendChild(opp);
    var R = s.over ? s.reveal : s.lastReveal;
    if (R) el.appendChild(h('details', { class: 'panel', open: s.over ? true : null }, h('summary', { text: ui.t('lastRound') }), h('div', null, R.hands.map(function (hd, p) { return R.vals[p] == null ? null : h('div', { class: 'brow' }, h('span', { text: ui.name(p) + ': ' + R.vals[p] + (R.losers.indexOf(p) >= 0 ? ' 💔' : '') }), hd.map(function (c) { return C.card(c, { small: true }); })); }))));
    if (s.over) return;
    var midSel = mem.mid, handSel = mem.hand;
    el.appendChild(h('div', { class: 'table' }, h('p', { class: 'note', text: ui.t('middle') }), h('div', { class: 'pile' }, s.mid.map(function (c, k) { var e = C.card(c, { sel: mine && midSel === k, onclick: mine ? function () { mem.mid = mem.mid === k ? null : k; tryAct(); } : null }); return e; }))));
    function tryAct() { if (mem.mid != null && mem.hand != null) { var a = { k: 'swap', h: mem.hand, m: mem.mid }; mem.mid = mem.hand = null; act(a); } else view(el, s, me, act, ui); }
    if (me < 0 || !alive(s, me)) return;
    if (mine) el.appendChild(C.row(C.btn('⇅ ' + ui.t('all'), function () { mem.mid = mem.hand = null; act({ k: 'all' }); }), C.btn(ui.t('pass'), function () { act({ k: 'pass' }); }), s.knock < 0 ? C.btn('✊ ' + ui.t('knock'), function () { act({ k: 'knock' }); }, 'primary') : null));
    if (mine) el.appendChild(h('p', { class: 'note center', text: ui.t('hint') }));
    el.appendChild(h('div', { class: 'hand' }, s.hands[me].map(function (c, k) { return C.card(c, { sel: mine && handSel === k, onclick: mine ? function () { mem.hand = mem.hand === k ? null : k; tryAct(); } : null }); })));
    el.appendChild(h('p', { class: 'big-num center', text: value(s.hands[me]) }));
  }
  C.register({
    id: 'thirtyone', min: 2, max: 8, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.lives[i] > 0 ? '❤️ ' + s.lives[i] : '💀'; },
    s: {
      en: { knock: 'Knock', all: 'Swap all 3', middle: 'Middle', hint: 'Tap one of your cards and one in the middle to swap them.', lastRound: 'Last round', swapped: '{name} swapped a card.', swappedAll: '{name} swapped all three.', knocked: '{name} knocked – everyone gets one last turn!', passed: '{name} passed.', newMid: 'Everyone passed – new cards in the middle.', hit31: '{name} has 31! Everyone else loses a life.', lost: 'Lowest hand loses a life: {names}' },
      zh: { knock: '敲桌', all: '三张全换', middle: '中间', hint: '点击你的一张牌和中间的一张牌进行交换。', lastRound: '上一轮', swapped: '{name} 换了一张牌。', swappedAll: '{name} 三张全换了。', knocked: '{name} 敲桌了——每人还有最后一次机会！', passed: '{name} 过。', newMid: '所有人都过了——中间换新牌。', hit31: '{name} 凑到 31！其他人各失去一条命。', lost: '最低者失去一条命：{names}' },
      hi: { knock: 'खटखटाएँ', all: 'तीनों बदलें', middle: 'बीच', hint: 'अपना एक पत्ता और बीच का एक पत्ता टैप करके बदलें।', lastRound: 'पिछला राउंड', swapped: '{name} ने एक पत्ता बदला।', swappedAll: '{name} ने तीनों बदले।', knocked: '{name} ने खटखटाया – सबको एक आख़िरी बारी!', passed: '{name} ने पास किया।', newMid: 'सबने पास किया – बीच में नए पत्ते।', hit31: '{name} के 31! बाकी सबकी एक जान गई।', lost: 'सबसे कम वाले की एक जान गई: {names}' },
      es: { knock: 'Plantarse', all: 'Cambiar las 3', middle: 'Centro', hint: 'Toca una carta tuya y una del centro para cambiarlas.', lastRound: 'Última ronda', swapped: '{name} cambió una carta.', swappedAll: '{name} cambió las tres.', knocked: '{name} se plantó: ¡todos tienen un último turno!', passed: '{name} pasó.', newMid: 'Todos pasaron: cartas nuevas en el centro.', hit31: '¡{name} tiene 31! Los demás pierden una vida.', lost: 'La mano más baja pierde una vida: {names}' },
      de: { knock: 'Klopfen', all: 'Alle 3 tauschen', middle: 'Mitte', hint: 'Tipp eine deiner Karten und eine in der Mitte an, um sie zu tauschen.', lastRound: 'Letzte Runde', swapped: '{name} tauscht eine Karte.', swappedAll: '{name} tauscht alle drei.', knocked: '{name} klopft – jeder hat noch einen Zug!', passed: '{name} schiebt.', newMid: 'Alle haben geschoben – neue Karten in die Mitte.', hit31: '{name} hat 31! Alle anderen verlieren ein Leben.', lost: 'Niedrigste Hand verliert ein Leben: {names}' }
    },
    rules: {
      en: 'Everyone has 3 cards and 3 lives; 3 cards lie open in the middle. Your hand is worth the total of one suit (ace 11, pictures 10). Three of a kind is 30½.\nOn your turn swap one card with the middle, swap all three, pass, or knock. After a knock, everyone else gets one more turn. If all players pass, the middle is replaced.\nThen the lowest hand loses a life. Exactly 31 ends the round at once and everyone else loses a life. The last player with lives wins.',
      zh: '每人 3 张牌、3 条命；中间翻开 3 张牌。手牌价值为同一花色的点数之和（A 11，人头牌 10）。三张同点为 30½。\n轮到你时，可与中间交换一张、三张全换、过，或者敲桌。敲桌后其他人各再行动一次。若所有人都过，中间换新牌。\n然后最低者失去一条命。恰好 31 点立即结束本轮，其他人各失去一条命。最后还有命的人获胜。',
      hi: 'हर किसी के पास 3 पत्ते और 3 जान; बीच में 3 पत्ते खुले हैं। हाथ की क़ीमत एक रंग का कुल जोड़ (इक्का 11, तस्वीर 10)। तीन एक जैसे पत्ते 30½।\nअपनी बारी पर बीच से एक पत्ता बदलें, तीनों बदलें, पास करें या खटखटाएँ। खटखटाने के बाद बाकी सबको एक और बारी। सब पास करें तो बीच के पत्ते बदलते हैं।\nफिर सबसे कम हाथ वाले की एक जान जाती है। ठीक 31 होते ही राउंड ख़त्म और बाकी सबकी एक जान जाती है। आख़िर तक जान बचाने वाला जीतता है।',
      es: 'Todos tienen 3 cartas y 3 vidas; 3 cartas están boca arriba en el centro. Tu mano vale la suma de un palo (as 11, figuras 10). Un trío vale 30½.\nEn tu turno cambia una carta con el centro, cambia las tres, pasa o plántate. Tras plantarse, los demás tienen un turno más. Si todos pasan, se renueva el centro.\nLuego la mano más baja pierde una vida. Un 31 exacto termina la ronda y todos los demás pierden una vida. Gana el último con vidas.',
      de: 'Jeder hat 3 Karten und 3 Leben, 3 Karten liegen offen in der Mitte. Deine Hand zählt die Summe einer Farbe (Ass 11, Bilder 10). Drei Gleiche zählen 30½.\nIn deinem Zug tauschst du eine Karte mit der Mitte, tauschst alle drei, schiebst oder klopfst. Nach dem Klopfen hat jeder andere noch einen Zug. Schieben alle, kommen neue Karten in die Mitte.\nDann verliert die niedrigste Hand ein Leben. Genau 31 beendet die Runde sofort, alle anderen verlieren ein Leben. Wer zuletzt noch Leben hat, gewinnt.'
    }
  });
})();
