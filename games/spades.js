/* Spades — 4 players in two teams (1+3 vs 2+4). Bid, spades are trump, nil bids, bags. Game to 300. */
(function () {
  var C = CrbG, h = C.h, TARGET = 300, SP = 0;
  function team(p) { return p % 2; }
  function deal(s) {
    var d = C.deck(); s.hands = [[], [], [], []]; for (var i = 0; i < 52; i++) s.hands[i % 4].push(d[i]);
    s.bids = [null, null, null, null]; s.tricks = [0, 0, 0, 0]; s.trick = []; s.lastTrick = null; s.broken = false;
    s.phase = 'bid'; s.turn = (s.dealer + 1) % 4;
  }
  function setup() { var s = { score: [0, 0], bags: [0, 0], dealer: 3, over: false, winners: [] }; deal(s); return s; }
  function legal(s, p) {
    var L = C.legalPlays(s.hands[p], s.trick);
    if (!s.trick.length && !s.broken) { var ns = L.filter(function (c) { return C.suit(c) !== SP; }); if (ns.length) L = ns; }
    return L;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (s.phase === 'bid') {
      var b = a.bid; if (typeof b !== 'number' || b < 0 || b > 13 || b !== Math.floor(b)) return false;
      s.bids[p] = b; s.turn = (p + 1) % 4;
      if (s.bids.every(function (x) { return x !== null; })) { s.phase = 'play'; s.turn = (s.dealer + 1) % 4; }
      return true;
    }
    if (legal(s, p).indexOf(a.c) < 0) return false;
    s.hands[p].splice(s.hands[p].indexOf(a.c), 1); s.trick.push({ p: p, c: a.c });
    if (C.suit(a.c) === SP) s.broken = true;
    if (s.trick.length < 4) { s.turn = (p + 1) % 4; return true; }
    var w = C.trickWinner(s.trick, SP); s.tricks[w]++; s.lastTrick = s.trick; s.trick = []; s.turn = w;
    if (!s.hands[0].length) endHand(s);
    return true;
  }
  function endHand(s) {
    var gained = [0, 0];
    for (var t = 0; t < 2; t++) {
      var a = t, b = t + 2, bid = 0, got = 0;
      [a, b].forEach(function (p) {
        if (s.bids[p] === 0) { gained[t] += s.tricks[p] === 0 ? 100 : -100; s.bags[t] += s.tricks[p]; }
        else { bid += s.bids[p]; got += s.tricks[p]; }
      });
      if (bid > 0) { if (got >= bid) { gained[t] += 10 * bid + (got - bid); s.bags[t] += got - bid; } else gained[t] -= 10 * bid; }
      while (s.bags[t] >= 10) { s.bags[t] -= 10; gained[t] -= 100; }
      s.score[t] += gained[t];
    }
    s.msg = { k: 'hand', v: { a: (gained[0] >= 0 ? '+' : '') + gained[0], b: (gained[1] >= 0 ? '+' : '') + gained[1] } };
    if (s.score[0] <= -200 || s.score[1] <= -200) { var lw = s.score[0] > s.score[1] ? 0 : 1; s.over = true; s.winners = [lw, lw + 2]; return; }
    if (s.score[0] >= TARGET || s.score[1] >= TARGET) {
      if (s.score[0] !== s.score[1]) { var w = s.score[0] > s.score[1] ? 0 : 1; s.over = true; s.winners = [w, w + 2]; return; }
    }
    s.dealer = (s.dealer + 1) % 4; deal(s);
  }
  function estimate(hand) {
    var e = 0;
    hand.forEach(function (c) { var r = C.rank(c), su = C.suit(c); if (su === SP) e += r >= 12 ? 1 : r >= 9 ? 0.6 : 0.3; else if (r === 14) e += 0.9; else if (r === 13) e += 0.6; });
    return Math.max(1, Math.round(e));
  }
  function moves(s, p) { if (s.phase === 'bid') return C.range(14).map(function (b) { return { bid: b }; }); return legal(s, p).map(function (c) { return { c: c }; }); }
  function bot(s, p) {
    if (s.phase === 'bid') return { bid: estimate(s.hands[p]) };
    var L = legal(s, p), partner = (p + 2) % 4, need = (s.bids[p] || 0) + (s.bids[partner] || 0) - s.tricks[p] - s.tricks[partner];
    if (s.bids[p] === 0) return { c: C.trickBot(s.hands[p], s.trick, SP, L, true) };
    if (s.trick.length && C.trickWinner(s.trick, SP) === partner && s.trick.length >= 2) return { c: C.trickBot(s.hands[p], s.trick, SP, L, true) };
    return { c: C.trickBot(s.hands[p], s.trick, SP, L, need <= 0) };
  }
  function view(el, s, me, act, ui) {
    var ctr = null;
    if (s.phase === 'bid' && s.turn === me && !s.over) {
      ctr = h('div', { class: 'panel center' }, h('p', { text: ui.t('bidQ') }), h('div', { class: 'brow' }, C.range(14).map(function (b) { return C.btn(b === 0 ? 'Nil' : String(b), function () { act({ bid: b }); }, 'sm' + (b === estimate(s.hands[me]) ? ' primary' : '')); })));
    }
    C.trickView(el, s, me, act, ui, {
      info: function (i) { return ui.t('bid') + ' ' + (s.bids[i] === null ? '–' : s.bids[i] === 0 ? 'Nil' : s.bids[i]) + ' · ' + ui.t('tricks') + ' ' + s.tricks[i]; },
      top: h('div', { class: 'note', text: '♠ ' + ui.t('teamA') + ' ' + s.score[0] + ' (' + s.bags[0] + ')  ·  ' + ui.t('teamB') + ' ' + s.score[1] + ' (' + s.bags[1] + ')' }),
      controls: ctr, legal: s.phase === 'play' && s.turn === me && !s.over ? legal(s, me) : [], order: [1, 3, 2, 0]
    });
  }
  C.register({
    id: 'spades', min: 4, max: 4, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return (team(i) === 0 ? 'A ' : 'B ') + s.score[team(i)]; },
    s: {
      en: { bidQ: 'How many tricks will you take?', teamA: 'Team A (1+3)', teamB: 'Team B (2+4)', hand: 'Hand over – Team A {a}, Team B {b}' },
      zh: { bidQ: '你能赢几墩？', teamA: 'A 队 (1+3)', teamB: 'B 队 (2+4)', hand: '本局结束——A 队 {a}，B 队 {b}' },
      hi: { bidQ: 'आप कितने हाथ जीतेंगे?', teamA: 'टीम A (1+3)', teamB: 'टीम B (2+4)', hand: 'हाथ ख़त्म – टीम A {a}, टीम B {b}' },
      es: { bidQ: '¿Cuántas bazas harás?', teamA: 'Equipo A (1+3)', teamB: 'Equipo B (2+4)', hand: 'Fin de la mano: Equipo A {a}, Equipo B {b}' },
      de: { bidQ: 'Wie viele Stiche machst du?', teamA: 'Team A (1+3)', teamB: 'Team B (2+4)', hand: 'Runde vorbei – Team A {a}, Team B {b}' }
    },
    rules: {
      en: 'Players 1 & 3 play against 2 & 4. Each player bids how many of the 13 tricks they will take. “Nil” means none.\nFollow suit if you can. Spades are always trump and cannot be led until a spade has been played.\nIf your team makes its combined bid you get 10 points per bid trick plus 1 per extra trick (“bag”); otherwise you lose 10 per bid trick. Every 10 bags cost 100. Nil: +100 or −100.\nFirst team to 300 wins; a team that falls to −200 loses.',
      zh: '玩家 1 和 3 对抗 2 和 4。每人叫自己能赢 13 墩中的几墩，“Nil”表示一墩不赢。\n能跟花色必须跟。黑桃永远是王牌，在有人出过黑桃前不能首出黑桃。\n若你队达成合计叫墩，每叫一墩得 10 分，每多一墩得 1 分（“沙袋”）；否则每叫一墩扣 10 分。每 10 个沙袋扣 100 分。Nil：成功 +100，失败 −100。\n先到 300 分的队获胜；跌到 −200 分的队判负。',
      hi: 'खिलाड़ी 1 और 3, 2 और 4 के ख़िलाफ़ खेलते हैं। हर खिलाड़ी बोली लगाता है कि 13 में से कितने हाथ जीतेगा। “Nil” यानी एक भी नहीं।\nहो सके तो रंग मिलाएँ। हुकुम हमेशा तुरुप है और जब तक हुकुम न चले, उससे शुरुआत नहीं कर सकते।\nटीम अपनी कुल बोली पूरी करे तो हर बोले हाथ के 10 अंक और हर अतिरिक्त हाथ का 1 अंक (“बैग”); नहीं तो हर बोले हाथ के 10 अंक कटते हैं। हर 10 बैग पर 100 कटते हैं। Nil: +100 या −100।\nपहले 300 तक पहुँचने वाली टीम जीतती है; −200 तक गिरने वाली टीम हारती है।',
      es: 'Los jugadores 1 y 3 juegan contra 2 y 4. Cada uno apuesta cuántas de las 13 bazas hará. “Nil” significa ninguna.\nSigue el palo si puedes. Las picas siempre son triunfo y no se puede salir con ellas hasta que se haya jugado una.\nSi tu equipo cumple su apuesta conjunta, gana 10 puntos por baza apostada y 1 por cada baza extra (“saco”); si no, pierde 10 por baza apostada. Cada 10 sacos restan 100. Nil: +100 o −100.\nGana el primer equipo en llegar a 300; el que baje a −200 pierde.',
      de: 'Spieler 1 und 3 spielen gegen 2 und 4. Jeder sagt an, wie viele der 13 Stiche er macht. „Nil“ heißt keinen.\nFarbe bedienen, wenn möglich. Pik ist immer Trumpf und darf erst ausgespielt werden, wenn schon Pik gefallen ist.\nErfüllt dein Team die gemeinsame Ansage, gibt es 10 Punkte pro angesagtem Stich und 1 pro Extrastich („Bag“); sonst minus 10 pro angesagtem Stich. Je 10 Bags kosten 100. Nil: +100 oder −100.\nDas erste Team mit 300 Punkten gewinnt; wer auf −200 fällt, verliert.'
    }
  });
})();
