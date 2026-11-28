/* Blackjack — play chips only. Everyone bets, then hits/stands/doubles against the dealer (stands on 17). 6 rounds, most chips wins. */
(function () {
  var C = CrbG, h = C.h, ROUNDS = 6, START = 100, BETS = [5, 10, 25, 50];
  function val(cards) { var t = 0, a = 0; cards.forEach(function (c) { var r = C.rank(c); if (r === 14) { a++; t += 11; } else t += r >= 10 ? 10 : r; }); while (t > 21 && a) { t -= 10; a--; } return t; }
  function bj(cards) { return cards.length === 2 && val(cards) === 21; }
  function setup(n) { var s = { n: n, chips: new Array(n).fill(START), round: 0, shoe: C.deck(4), over: false, winners: [] }; newRound(s); return s; }
  function draw(s) { if (s.shoe.length < 20) s.shoe = C.deck(4); return s.shoe.pop(); }
  function newRound(s) { s.phase = 'bet'; s.bets = new Array(s.n).fill(0); s.hands = C.range(s.n).map(function () { return []; }); s.done = new Array(s.n).fill(false); s.dealer = []; s.turn = -1; s.result = null; }
  function active(s) {
    if (s.over) return [];
    if (s.phase === 'bet') return C.range(s.n).filter(function (p) { return !s.bets[p] && s.chips[p] > 0; });
    return [s.turn];
  }
  function nextPlayer(s, from) { for (var p = from + 1; p < s.n; p++) if (s.bets[p] && !s.done[p]) return p; return -1; }
  function deal(s) {
    s.phase = 'play';
    for (var k = 0; k < 2; k++) { for (var p = 0; p < s.n; p++) if (s.bets[p]) s.hands[p].push(draw(s)); s.dealer.push(draw(s)); }
    for (p = 0; p < s.n; p++) if (s.bets[p] && bj(s.hands[p])) s.done[p] = true;
    s.turn = nextPlayer(s, -1);
    if (s.turn < 0) settle(s);
  }
  function settle(s) {
    while (val(s.dealer) < 17) s.dealer.push(draw(s));
    var dv = val(s.dealer), dbj = bj(s.dealer); s.result = [];
    for (var p = 0; p < s.n; p++) {
      if (!s.bets[p]) { s.result.push(null); continue; }
      var pv = val(s.hands[p]), b = s.bets[p], d;
      if (pv > 21) d = -b; else if (bj(s.hands[p]) && !dbj) d = Math.floor(b * 1.5); else if (dbj && !bj(s.hands[p])) d = -b; else if (dv > 21 || pv > dv) d = b; else if (pv === dv) d = 0; else d = -b;
      s.chips[p] += d; s.result.push(d);
    }
    s.phase = 'done'; s.round++;
    s.last = { dealer: s.dealer.slice(), hands: s.hands.map(function (x) { return x.slice(); }), result: s.result.slice(), bets: s.bets.slice() };
    if (s.round >= ROUNDS || s.chips.every(function (c) { return c <= 0; })) { var m = Math.max.apply(null, s.chips); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.chips[q] === m; }); return; }
    newRound(s);
    if (!active(s).length) { s.over = true; var m2 = Math.max.apply(null, s.chips); s.winners = C.range(s.n).filter(function (q) { return s.chips[q] === m2; }); }
  }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    if (s.phase === 'bet') {
      if (a.k !== 'bet' || BETS.indexOf(a.n) < 0) return false;
      s.bets[p] = Math.min(a.n, s.chips[p]);
      if (!active(s).length) deal(s);
      return true;
    }
    var hd = s.hands[p];
    if (a.k === 'hit') { hd.push(draw(s)); if (val(hd) >= 21) s.done[p] = true; }
    else if (a.k === 'stand') s.done[p] = true;
    else if (a.k === 'double') { if (hd.length !== 2 || s.chips[p] < s.bets[p] * 2) return false; s.bets[p] *= 2; hd.push(draw(s)); s.done[p] = true; }
    else return false;
    if (s.done[p]) { s.turn = nextPlayer(s, p); if (s.turn < 0) settle(s); }
    return true;
  }
  function moves(s, p) {
    if (s.phase === 'bet') return BETS.map(function (n) { return { k: 'bet', n: n }; });
    var o = [{ k: 'hit' }, { k: 'stand' }]; if (s.hands[p].length === 2 && s.chips[p] >= s.bets[p] * 2) o.push({ k: 'double' }); return o;
  }
  function bot(s, p) {
    if (s.phase === 'bet') return { k: 'bet', n: s.chips[p] > 150 ? 25 : 10 };
    var v = val(s.hands[p]), up = C.rank(s.dealer[0]), uv = up === 14 ? 11 : up >= 10 ? 10 : up;
    if (s.hands[p].length === 2 && (v === 11 || (v === 10 && uv < 10)) && s.chips[p] >= s.bets[p] * 2) return { k: 'double' };
    if (v <= 11) return { k: 'hit' };
    if (v >= 17) return { k: 'stand' };
    if (v >= 13 && uv <= 6) return { k: 'stand' };
    if (v === 12 && uv >= 4 && uv <= 6) return { k: 'stand' };
    return { k: 'hit' };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = active(s).indexOf(me) >= 0;
    var table = h('div', { class: 'table' });
    var dealerShown = s.phase === 'play' ? [s.dealer[0], null] : s.dealer;
    table.appendChild(h('p', { class: 'note', text: ui.t('dealer') + (s.phase !== 'bet' && s.phase !== 'play' ? ' · ' + val(s.dealer) : '') }));
    table.appendChild(h('div', { class: 'pile' }, s.phase === 'bet' && s.last ? s.last.dealer.map(function (c) { return C.card(c, { small: true }); }) : dealerShown.map(function (c) { return C.card(c, { small: true, back: c == null }); })));
    var seats = h('div', { class: 'bjseats' });
    for (var i = 0; i < s.n; i++) {
      var hd = s.phase === 'bet' && s.last ? s.last.hands[i] : s.hands[i], res = s.phase === 'bet' && s.last ? s.last.result[i] : null;
      seats.appendChild(h('div', { class: 'bjseat' + (s.turn === i && s.phase === 'play' ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }),
        h('div', { class: 'pile' }, hd.map(function (c) { return C.card(c, { small: true }); })),
        h('small', { text: (hd.length ? val(hd) + ' · ' : '') + (s.bets[i] ? '🪙' + s.bets[i] : '') + (res != null ? (res > 0 ? ' +' : ' ') + res : '') })));
    }
    table.appendChild(seats);
    el.appendChild(table);
    el.appendChild(h('p', { class: 'note center', text: ui.t('round', { n: Math.min(s.round + 1, ROUNDS) + '/' + ROUNDS }) + (me >= 0 ? ' · 🪙 ' + s.chips[me] : '') }));
    if (!mine) return;
    if (s.phase === 'bet') el.appendChild(h('div', { class: 'panel center' }, h('p', { text: ui.t('placeBet') }), h('div', { class: 'brow' }, BETS.map(function (n) { return C.btn('🪙 ' + n, function () { act({ k: 'bet', n: n }); }, 'primary', s.chips[me] < 1); }))));
    else el.appendChild(C.row(C.btn(ui.t('hit'), function () { act({ k: 'hit' }); }, 'primary'), C.btn(ui.t('stand'), function () { act({ k: 'stand' }); }), s.hands[me].length === 2 && s.chips[me] >= s.bets[me] * 2 ? C.btn(ui.t('double'), function () { act({ k: 'double' }); }) : null));
  }
  C.css('bj-css', '.bjseats{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.bjseat{border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:6px;text-align:center;min-width:90px;display:flex;flex-direction:column;align-items:center;gap:4px}.bjseat.on{box-shadow:0 0 0 3px var(--pc) inset}');
  C.register({
    id: 'blackjack', min: 1, max: 6, setup: setup, active: active, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '🪙 ' + s.chips[i]; },
    s: {
      en: { dealer: 'Dealer', placeBet: 'Place your bet (play chips):', hit: 'Hit', stand: 'Stand', double: 'Double' },
      zh: { dealer: '庄家', placeBet: '下注（游戏筹码）：', hit: '要牌', stand: '停牌', double: '加倍' },
      hi: { dealer: 'डीलर', placeBet: 'दाँव लगाएँ (गेम चिप्स):', hit: 'हिट', stand: 'स्टैंड', double: 'डबल' },
      es: { dealer: 'Banca', placeBet: 'Haz tu apuesta (fichas de juego):', hit: 'Pedir', stand: 'Plantarse', double: 'Doblar' },
      de: { dealer: 'Dealer', placeBet: 'Setz deinen Einsatz (Spielchips):', hit: 'Karte', stand: 'Bleiben', double: 'Verdoppeln' }
    },
    rules: {
      en: 'Everyone starts with 100 play chips (no real money). Each round, place a bet, then get two cards. The dealer shows one card.\nCards count their number, pictures 10, aces 1 or 11. Hit to take a card, stand to stop, or double your bet for exactly one more card. Over 21 loses.\nThe dealer draws until at least 17. Beat the dealer to win your bet; a blackjack (ace + 10 with two cards) pays 3:2; a tie returns the bet. After 6 rounds the most chips wins.',
      zh: '每人以 100 个游戏筹码开始（不涉及真钱）。每轮先下注，然后拿两张牌。庄家亮出一张牌。\n数字牌按点数，人头牌 10，A 为 1 或 11。要牌、停牌，或加倍下注并只再拿一张。超过 21 即输。\n庄家要牌直到至少 17 点。比庄家大即赢得赌注；黑杰克（两张牌 A + 10）赔 3:2；平局退回赌注。6 轮后筹码最多者获胜。',
      hi: 'सब 100 गेम चिप्स से शुरू करते हैं (कोई असली पैसा नहीं)। हर राउंड में दाँव लगाएँ, फिर दो पत्ते मिलते हैं। डीलर एक पत्ता दिखाता है।\nपत्ते अपनी संख्या के, तस्वीरें 10, इक्का 1 या 11। हिट से पत्ता लें, स्टैंड से रुकें, या दाँव डबल करके ठीक एक पत्ता और लें। 21 से ऊपर हार।\nडीलर कम से कम 17 तक पत्ते लेता है। डीलर को हराकर दाँव जीतें; ब्लैकजैक (दो पत्तों में इक्का + 10) 3:2 देता है; बराबरी पर दाँव वापस। 6 राउंड बाद सबसे ज़्यादा चिप्स जीतते हैं।',
      es: 'Todos empiezan con 100 fichas de juego (sin dinero real). Cada ronda apuesta y recibe dos cartas. La banca muestra una carta.\nLas cartas valen su número, las figuras 10 y el as 1 u 11. Pide carta, plántate o dobla la apuesta para recibir exactamente una carta más. Pasarse de 21 pierde.\nLa banca pide hasta tener al menos 17. Gánale para cobrar tu apuesta; un blackjack (as + 10 con dos cartas) paga 3:2; el empate devuelve la apuesta. Tras 6 rondas gana quien tenga más fichas.',
      de: 'Jeder startet mit 100 Spielchips (kein echtes Geld). Jede Runde setzt du und bekommst zwei Karten. Der Dealer zeigt eine Karte.\nKarten zählen ihren Wert, Bilder 10, Asse 1 oder 11. Nimm eine Karte, bleib stehen oder verdopple den Einsatz für genau eine weitere Karte. Über 21 verliert.\nDer Dealer zieht bis mindestens 17. Schlägst du ihn, gewinnst du deinen Einsatz; Blackjack (Ass + 10 mit zwei Karten) zahlt 3:2; Gleichstand gibt den Einsatz zurück. Nach 6 Runden gewinnen die meisten Chips.'
    }
  });
})();
