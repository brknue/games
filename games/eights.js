/* Crazy Eights — match suit or rank, 8s are wild, draw when stuck. First to empty their hand wins. */
(function () {
  var C = CrbG, h = C.h;
  function setup(n) {
    var d = C.deck(), k = n === 2 ? 7 : 5, s = { n: n, hands: [], turn: 0, drew: false, over: false, winners: [] };
    for (var p = 0; p < n; p++) s.hands.push(d.splice(0, k));
    var i = d.findIndex(function (c) { return C.rank(c) !== 8; }); s.pile = d.splice(i, 1); s.deck = d; s.suit = C.suit(s.pile[0]);
    return s;
  }
  function top(s) { return s.pile[s.pile.length - 1]; }
  function ok(s, c) { return C.rank(c) === 8 || C.suit(c) === s.suit || C.rank(c) === C.rank(top(s)); }
  function refill(s) { if (!s.deck.length && s.pile.length > 1) { var t = s.pile.pop(); s.deck = C.shuffle(s.pile); s.pile = [t]; } }
  function moves(s, p) {
    var out = [];
    s.hands[p].forEach(function (c) { if (ok(s, c)) { if (C.rank(c) === 8) [0, 1, 2, 3].forEach(function (x) { out.push({ c: c, suit: x }); }); else out.push({ c: c }); } });
    if (!s.drew && (s.deck.length || s.pile.length > 1)) out.push({ k: 'draw' });
    if (s.drew || (!s.deck.length && s.pile.length <= 1)) out.push({ k: 'pass' });
    return out;
  }
  function next(s) { s.turn = (s.turn + 1) % s.n; s.drew = false; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'draw') { if (s.drew) return false; refill(s); if (!s.deck.length) return false; s.hands[p].push(s.deck.pop()); s.drew = true; s.msg = { k: 'drew', p: p }; return true; }
    if (a.k === 'pass') { if (!s.drew && (s.deck.length || s.pile.length > 1)) return false; s.msg = { k: 'passed', p: p }; next(s); return true; }
    var i = s.hands[p].indexOf(a.c); if (i < 0 || !ok(s, a.c)) return false;
    if (C.rank(a.c) === 8 && !(a.suit >= 0 && a.suit <= 3)) return false;
    s.hands[p].splice(i, 1); s.pile.push(a.c); s.suit = C.rank(a.c) === 8 ? a.suit : C.suit(a.c);
    s.msg = C.rank(a.c) === 8 ? { k: 'wild', p: p, v: { s: C.SUITS[s.suit] } } : null;
    if (!s.hands[p].length) { s.over = true; s.winners = [p]; return true; }
    next(s); return true;
  }
  function bot(s, p) {
    var hand = s.hands[p], play = hand.filter(function (c) { return ok(s, c) && C.rank(c) !== 8; });
    if (play.length) { play.sort(function (a, b) { return C.rank(b) - C.rank(a); }); return { c: play[0] }; }
    var e = hand.filter(function (c) { return C.rank(c) === 8; });
    if (e.length) { var cnt = [0, 0, 0, 0]; hand.forEach(function (c) { if (C.rank(c) !== 8) cnt[C.suit(c)]++; }); return { c: e[0], suit: cnt.indexOf(Math.max.apply(null, cnt)) }; }
    return null;
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: '🂠 ' + s.hands[i].length })));
    el.appendChild(opp);
    var deckEl = h('button', { type: 'button', class: 'deckbtn', disabled: mine && !s.drew && (s.deck.length || s.pile.length > 1) ? null : true, onclick: function () { act({ k: 'draw' }); } }, C.card(null, { back: true }), h('small', { text: s.deck.length }));
    el.appendChild(h('div', { class: 'table' }, h('div', { class: 'pile' }, deckEl, C.card(top(s)), h('div', { class: 'suitnow' + (s.suit === 1 || s.suit === 2 ? ' red' : ''), text: C.SUITS[s.suit] }))));
    if (me < 0) return;
    if (mem.wild != null && s.hands[me].indexOf(mem.wild) < 0) mem.wild = null;
    if (mine && mem.wild != null) el.appendChild(h('div', { class: 'panel center' }, h('p', { text: ui.t('chooseSuit') }), h('div', { class: 'brow' }, [0, 1, 2, 3].map(function (x) { return h('button', { type: 'button', class: 'btn suitbtn' + (x === 1 || x === 2 ? ' red' : ''), onclick: function () { var c = mem.wild; mem.wild = null; act({ c: c, suit: x }); } }, C.SUITS[x]); }))));
    if (mine && (s.drew || (!s.deck.length && s.pile.length <= 1))) el.appendChild(C.row(C.btn(ui.t('pass'), function () { act({ k: 'pass' }); })));
    el.appendChild(C.hand(C.sortHand(s.hands[me]), { onclick: function (c) { if (!mine) return; if (C.rank(c) === 8) { mem.wild = c; view(el, s, me, act, ui); } else act({ c: c }); }, playable: function (c) { return mine && ok(s, c); }, sel: function (c) { return c === mem.wild; } }));
  }
  C.css('ce-css', '.deckbtn{background:none;border:0;padding:0;display:flex;flex-direction:column;align-items:center;color:#fff;cursor:pointer}.deckbtn:disabled{cursor:default;opacity:.8}.suitnow{font-size:42px;width:60px;text-align:center;background:#fff;border-radius:50%;color:#111;line-height:60px}.suitnow.red{color:#c62828}.suitbtn{font-size:30px;min-width:64px}.suitbtn.red{color:#c62828}');
  C.register({
    id: 'eights', min: 2, max: 6, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '🂠 ' + s.hands[i].length; },
    s: {
      en: { chooseSuit: 'Choose the new suit:', drew: '{name} drew a card.', passed: '{name} passed.', wild: '{name} played an 8 and chose {s}.' },
      zh: { chooseSuit: '选择新花色：', drew: '{name} 摸了一张牌。', passed: '{name} 跳过。', wild: '{name} 打出 8 并选择了 {s}。' },
      hi: { chooseSuit: 'नया रंग चुनें:', drew: '{name} ने एक पत्ता उठाया।', passed: '{name} ने पास किया।', wild: '{name} ने आठ चला और {s} चुना।' },
      es: { chooseSuit: 'Elige el nuevo palo:', drew: '{name} robó una carta.', passed: '{name} pasó.', wild: '{name} jugó un 8 y eligió {s}.' },
      de: { chooseSuit: 'Wähl die neue Farbe:', drew: '{name} hat eine Karte gezogen.', passed: '{name} passt.', wild: '{name} spielt eine 8 und wünscht {s}.' }
    },
    rules: {
      en: 'Everyone gets 5 cards (7 with two players). On your turn play a card that matches the top card’s suit or rank.\nAn 8 can be played on anything – then you choose the next suit.\nIf you can’t (or don’t want to) play, draw one card from the deck; then you may play a fitting card or pass.\nThe first player with no cards left wins.',
      zh: '每人 5 张牌（两人时 7 张）。轮到你时，打出与顶牌花色或点数相同的牌。\n8 可以打在任何牌上，然后由你指定下一个花色。\n不能（或不想）出牌时，从牌堆摸一张；之后可以出一张合适的牌或跳过。\n最先出完手牌者获胜。',
      hi: 'सबको 5 पत्ते (दो खिलाड़ियों में 7)। अपनी बारी पर ऊपर वाले पत्ते के रंग या रैंक से मिलता पत्ता चलें।\nआठ किसी पर भी चल सकता है – फिर आप अगला रंग चुनते हैं।\nन चल सकें (या न चाहें) तो गड्डी से एक पत्ता उठाएँ; फिर मिलता पत्ता चलें या पास करें।\nसबसे पहले पत्ते ख़त्म करने वाला जीतता है।',
      es: 'Cada uno recibe 5 cartas (7 si sois dos). En tu turno juega una carta del mismo palo o número que la de arriba.\nUn 8 se puede jugar sobre cualquier carta y eliges el siguiente palo.\nSi no puedes (o no quieres) jugar, roba una carta; luego puedes jugar una que encaje o pasar.\nGana quien se quede antes sin cartas.',
      de: 'Jeder bekommt 5 Karten (zu zweit 7). Leg eine Karte, die in Farbe oder Wert zur obersten Karte passt.\nEine 8 passt auf alles – dann wünschst du dir die nächste Farbe.\nKannst (oder willst) du nicht legen, zieh eine Karte; danach darfst du eine passende Karte legen oder passen.\nWer zuerst keine Karten mehr hat, gewinnt.'
    }
  });
})();
