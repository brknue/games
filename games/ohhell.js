/* Oh Hell — 3–6 players, rounds of 1..7 cards, turned-up trump, the last bidder may not make the bids add up. Exact bid = 10 + bid. */
(function () {
  var C = CrbG, h = C.h;
  function rounds(n) { var m = Math.min(7, Math.floor(51 / n)); return C.range(m).map(function (i) { return i + 1; }); }
  function deal(s) {
    var k = s.plan[s.round], d = C.deck(); s.hands = [];
    for (var p = 0; p < s.n; p++) s.hands.push(d.splice(0, k));
    s.trumpCard = d.length ? d[0] : null; s.trump = s.trumpCard == null ? -1 : C.suit(s.trumpCard);
    s.bids = new Array(s.n).fill(null); s.tricks = new Array(s.n).fill(0); s.trick = []; s.lastTrick = null;
    s.phase = 'bid'; s.turn = (s.dealer + 1) % s.n;
  }
  function setup(n) { var s = { n: n, plan: rounds(n), round: 0, dealer: n - 1, score: new Array(n).fill(0), over: false, winners: [] }; deal(s); return s; }
  function forbidden(s, p) { // the dealer (last bidder) may not make total = cards
    if (p !== s.dealer) return -1;
    var sum = 0; s.bids.forEach(function (b, i) { if (i !== p && b != null) sum += b; });
    return s.plan[s.round] - sum;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (s.phase === 'bid') {
      var b = a.bid, k = s.plan[s.round];
      if (typeof b !== 'number' || b < 0 || b > k || b !== Math.floor(b) || b === forbidden(s, p)) return false;
      s.bids[p] = b; s.turn = (p + 1) % s.n;
      if (s.bids.every(function (x) { return x != null; })) { s.phase = 'play'; s.turn = (s.dealer + 1) % s.n; }
      return true;
    }
    var L = C.legalPlays(s.hands[p], s.trick);
    if (L.indexOf(a.c) < 0) return false;
    s.hands[p].splice(s.hands[p].indexOf(a.c), 1); s.trick.push({ p: p, c: a.c });
    if (s.trick.length < s.n) { s.turn = (p + 1) % s.n; return true; }
    var w = C.trickWinner(s.trick, s.trump); s.tricks[w]++; s.lastTrick = s.trick; s.trick = []; s.turn = w;
    if (!s.hands[0].length) {
      var made = [];
      for (var q = 0; q < s.n; q++) if (s.tricks[q] === s.bids[q]) { s.score[q] += 10 + s.bids[q]; made.push(q); }
      s.msg = { k: 'made', ps: made };
      s.round++;
      if (s.round >= s.plan.length) { var best = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === best; }); return true; }
      s.dealer = (s.dealer + 1) % s.n; deal(s);
    }
    return true;
  }
  function moves(s, p) {
    if (s.phase === 'bid') { var f = forbidden(s, p); return C.range(s.plan[s.round] + 1).filter(function (b) { return b !== f; }).map(function (b) { return { bid: b }; }); }
    return C.legalPlays(s.hands[p], s.trick).map(function (c) { return { c: c }; });
  }
  function est(s, p) { var e = 0; s.hands[p].forEach(function (c) { var r = C.rank(c); if (C.suit(c) === s.trump) e += r >= 11 ? 0.9 : 0.5; else if (r === 14) e += 0.8; else if (r === 13) e += 0.45; }); return Math.round(e); }
  function bot(s, p) {
    if (s.phase === 'bid') { var e = Math.min(est(s, p), s.plan[s.round]), f = forbidden(s, p); if (e === f) e = e > 0 ? e - 1 : e + 1; return { bid: e }; }
    var L = C.legalPlays(s.hands[p], s.trick);
    return { c: C.trickBot(s.hands[p], s.trick, s.trump, L, s.tricks[p] >= s.bids[p]) };
  }
  function view(el, s, me, act, ui) {
    var ctr = null;
    if (s.phase === 'bid' && s.turn === me && !s.over) {
      var f = forbidden(s, me);
      ctr = h('div', { class: 'panel center' }, h('p', { text: ui.t('bidQ') }), h('div', { class: 'brow' }, C.range(s.plan[s.round] + 1).map(function (b) { return C.btn(String(b), function () { act({ bid: b }); }, 'sm', b === f); })), f >= 0 ? h('p', { class: 'note', text: ui.t('hook', { n: f }) }) : null);
    }
    var top = h('div', { class: 'brow' }, h('span', { class: 'note', text: ui.t('round', { n: (s.round + 1) + '/' + s.plan.length }) + ' · ' + ui.t('cards', { n: s.plan[s.round] }) + ' · ' + ui.t('trump') + ':' }), s.trumpCard != null ? C.card(s.trumpCard, { small: true }) : h('b', { text: '–' }));
    C.trickView(el, s, me, act, ui, {
      info: function (i) { return ui.t('bid') + ' ' + (s.bids[i] == null ? '–' : s.bids[i]) + ' · ' + ui.t('tricks') + ' ' + s.tricks[i]; },
      top: top, controls: ctr, legal: s.phase === 'play' && s.turn === me && !s.over ? C.legalPlays(s.hands[me], s.trick) : []
    });
  }
  C.register({
    id: 'ohhell', min: 3, max: 6, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.score[i] + ' · ' + (s.bids[i] == null ? '?' : s.tricks[i] + '/' + s.bids[i]); },
    s: {
      en: { bidQ: 'How many tricks will you take – exactly?', hook: 'As the last bidder you may not bid {n}.', made: 'Exact bids: {names}' },
      zh: { bidQ: '你恰好能赢几墩？', hook: '作为最后叫牌者，你不能叫 {n}。', made: '准确叫中：{names}' },
      hi: { bidQ: 'आप ठीक कितने हाथ जीतेंगे?', hook: 'आख़िरी बोली लगाने वाले के तौर पर आप {n} नहीं बोल सकते।', made: 'सटीक बोली: {names}' },
      es: { bidQ: '¿Cuántas bazas harás exactamente?', hook: 'Como último en apostar no puedes decir {n}.', made: 'Apuestas exactas: {names}' },
      de: { bidQ: 'Wie viele Stiche machst du – genau?', hook: 'Als Letzter darfst du nicht {n} ansagen.', made: 'Genau getroffen: {names}' }
    },
    rules: {
      en: 'Round 1 everyone gets 1 card, round 2 two cards, and so on up to 7. The next card is turned up: its suit is trump.\nEveryone bids how many tricks they will take. The last bidder may not make the total equal the number of cards, so someone will miss.\nFollow suit if you can. The highest trump wins a trick, otherwise the highest card of the led suit.\nHit your bid exactly to score 10 + your bid. Most points after the last round wins.',
      zh: '第 1 轮每人 1 张牌，第 2 轮 2 张，依此类推直到 7 张。随后翻开一张牌，其花色为王牌。\n每人叫自己能赢几墩。最后叫牌者不能让总数等于手牌数，因此一定有人失手。\n能跟花色必须跟。最大的王牌赢得一墩，否则所出花色最大者赢。\n恰好完成叫墩可得 10 + 叫墩数。最后一轮后分数最多者获胜。',
      hi: 'राउंड 1 में सबको 1 पत्ता, राउंड 2 में 2, ऐसे ही 7 तक। अगला पत्ता खोला जाता है: उसका रंग तुरुप है।\nहर कोई बोली लगाता है कि कितने हाथ जीतेगा। आख़िरी बोली वाला कुल जोड़ पत्तों की संख्या के बराबर नहीं कर सकता, ताकि कोई चूके।\nहो सके तो रंग मिलाएँ। सबसे बड़ा तुरुप हाथ जीतता है, नहीं तो चले रंग का सबसे बड़ा पत्ता।\nठीक अपनी बोली जितने हाथ जीतें तो 10 + बोली अंक। आख़िरी राउंड के बाद सबसे ज़्यादा अंक वाला जीतता है।',
      es: 'En la ronda 1 cada uno recibe 1 carta, en la 2 dos, y así hasta 7. Se gira la siguiente carta: su palo es triunfo.\nTodos apuestan cuántas bazas harán. El último no puede hacer que la suma sea igual al número de cartas, así que alguien fallará.\nSigue el palo si puedes. Gana el triunfo más alto o, si no hay, la carta más alta del palo de salida.\nCumple tu apuesta exacta para sumar 10 + tu apuesta. Gana quien más puntos tenga al final.',
      de: 'In Runde 1 bekommt jeder 1 Karte, in Runde 2 zwei, und so weiter bis 7. Die nächste Karte wird aufgedeckt: Ihre Farbe ist Trumpf.\nJeder sagt an, wie viele Stiche er macht. Der Letzte darf die Summe nicht gleich der Kartenzahl machen – irgendwer liegt also daneben.\nFarbe bedienen, wenn möglich. Der höchste Trumpf gewinnt den Stich, sonst die höchste Karte der ausgespielten Farbe.\nTriffst du deine Ansage genau, gibt es 10 + Ansage. Nach der letzten Runde gewinnt die höchste Punktzahl.'
    }
  });
})();
