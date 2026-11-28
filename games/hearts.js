/* Hearts — 4 players, pass 3 cards (left, right, across, none), hearts break, shoot the moon, game to 100. */
(function () {
  var C = CrbG, h = C.h, QS = 10, TWO_C = 39, TARGET = 100;
  function deal(s) {
    var d = C.deck(); s.hands = [[], [], [], []];
    for (var i = 0; i < 52; i++) s.hands[i % 4].push(d[i]);
    s.dir = s.handNo % 4; // 0 left, 1 right, 2 across, 3 none
    s.phase = s.dir === 3 ? 'play' : 'pass'; s.passed = [null, null, null, null];
    s.trick = []; s.lastTrick = null; s.taken = [0, 0, 0, 0]; s.broken = false; s.first = true;
    if (s.phase === 'play') startPlay(s);
  }
  function startPlay(s) { s.phase = 'play'; for (var p = 0; p < 4; p++) if (s.hands[p].indexOf(TWO_C) >= 0) s.turn = p; }
  function setup() { var s = { scores: [0, 0, 0, 0], handNo: 0, over: false, winners: [], turn: 0 }; deal(s); return s; }
  function pts(c) { return c === QS ? 13 : C.suit(c) === 1 ? 1 : 0; }
  function legal(s, p) {
    var hand = s.hands[p];
    if (s.first && !s.trick.length) return hand.indexOf(TWO_C) >= 0 ? [TWO_C] : [];
    var L = C.legalPlays(hand, s.trick);
    if (!s.trick.length && !s.broken) { var nh = L.filter(function (c) { return C.suit(c) !== 1; }); if (nh.length) L = nh; }
    if (s.first) { var clean = L.filter(function (c) { return !pts(c); }); if (clean.length) L = clean; }
    return L;
  }
  function active(s) { if (s.over) return []; if (s.phase === 'pass') return [0, 1, 2, 3].filter(function (p) { return !s.passed[p]; }); return [s.turn]; }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    if (s.phase === 'pass') {
      var cs = a.cards; if (!Array.isArray(cs) || cs.length !== 3) return false;
      if (cs.some(function (c, i) { return s.hands[p].indexOf(c) < 0 || cs.indexOf(c) !== i; })) return false;
      s.passed[p] = cs.slice();
      if (s.passed.every(Boolean)) {
        var off = [1, 3, 2][s.dir];
        for (var q = 0; q < 4; q++) s.hands[q] = s.hands[q].filter(function (c) { return s.passed[q].indexOf(c) < 0; });
        for (q = 0; q < 4; q++) s.hands[(q + off) % 4] = s.hands[(q + off) % 4].concat(s.passed[q]);
        startPlay(s);
      }
      return true;
    }
    if (legal(s, p).indexOf(a.c) < 0) return false;
    s.hands[p].splice(s.hands[p].indexOf(a.c), 1);
    s.trick.push({ p: p, c: a.c });
    if (C.suit(a.c) === 1 || a.c === QS) s.broken = true;
    if (s.trick.length < 4) { s.turn = (p + 1) % 4; return true; }
    var w = C.trickWinner(s.trick, -1);
    s.trick.forEach(function (t) { s.taken[w] += pts(t.c); });
    s.lastTrick = s.trick; s.trick = []; s.first = false; s.turn = w;
    if (!s.hands[0].length) endHand(s);
    return true;
  }
  function endHand(s) {
    var moon = s.taken.indexOf(26);
    for (var q = 0; q < 4; q++) s.scores[q] += moon >= 0 ? (q === moon ? 0 : 26) : s.taken[q];
    s.msg = moon >= 0 ? { k: 'moon', p: moon } : { k: 'hand', v: { pts: s.taken.join(' / ') } };
    if (s.scores.some(function (x) { return x >= TARGET; })) {
      var lo = Math.min.apply(null, s.scores); s.over = true; s.winners = [0, 1, 2, 3].filter(function (q) { return s.scores[q] === lo; }); return;
    }
    s.handNo++; deal(s);
  }
  function moves(s, p) {
    if (s.phase === 'pass') { var hs = C.shuffle(s.hands[p].slice()); return [{ cards: hs.slice(0, 3) }]; }
    return legal(s, p).map(function (c) { return { c: c }; });
  }
  function bot(s, p) {
    if (s.phase === 'pass') {
      var hs = s.hands[p].slice().sort(function (a, b) { var va = (a === QS ? 50 : 0) + (C.suit(a) === 0 && C.rank(a) > 12 ? 40 : 0) + C.rank(a) + (C.suit(a) === 1 ? 5 : 0), vb = (b === QS ? 50 : 0) + (C.suit(b) === 0 && C.rank(b) > 12 ? 40 : 0) + C.rank(b) + (C.suit(b) === 1 ? 5 : 0); return vb - va; });
      return { cards: hs.slice(0, 3) };
    }
    var L = legal(s, p);
    if (s.trick.length) {
      var led = C.suit(s.trick[0].c);
      if (!L.some(function (c) { return C.suit(c) === led; })) { // can't follow: dump queen, then high hearts, then highest
        if (L.indexOf(QS) >= 0) return { c: QS };
        var hh = L.filter(function (c) { return C.suit(c) === 1; }).sort(function (a, b) { return C.rank(b) - C.rank(a); });
        if (hh.length) return { c: hh[0] };
        return { c: L.sort(function (a, b) { return C.rank(b) - C.rank(a); })[0] };
      }
    }
    return { c: C.trickBot(s.hands[p], s.trick, -1, L, true) };
  }
  function view(el, s, me, act, ui) {
    var mem = ui.mem;
    if (s.phase === 'pass' && me >= 0) {
      mem.pick = (mem.pick || []).filter(function (c) { return s.hands[me].indexOf(c) >= 0; });
      if (s.passed[me]) mem.pick = [];
      var dirName = ui.t(['left', 'right', 'across'][s.dir]);
      var ctr = s.passed[me] ? h('p', { class: 'note center', text: ui.t('waitOthers') }) : C.row(h('span', { text: ui.t('passHint', { dir: dirName }) + ' (' + mem.pick.length + '/3)' }), C.btn(ui.t('confirm'), function () { var c = mem.pick; mem.pick = []; act({ cards: c }); }, 'primary', mem.pick.length !== 3));
      C.trickView(el, s, me, act, ui, { info: function (i) { return ui.t('pts', { n: s.scores[i] }); }, controls: ctr, legal: s.passed[me] ? [] : s.hands[me], sel: function (c) { return mem.pick.indexOf(c) >= 0; }, onCard: function (c) { var k = mem.pick.indexOf(c); if (k >= 0) mem.pick.splice(k, 1); else if (mem.pick.length < 3) mem.pick.push(c); view(el, s, me, act, ui); }, empty: '↔ ' + dirName });
      return;
    }
    C.trickView(el, s, me, act, ui, { info: function (i) { return ui.t('pts', { n: s.scores[i] }) + ' (+' + s.taken[i] + ')'; }, legal: !s.over && s.turn === me ? legal(s, me) : [], empty: s.broken ? '♥' : '' });
  }
  C.register({
    id: 'hearts', min: 4, max: 4, hidden: true, setup: setup, active: active, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.scores[i]; },
    s: {
      en: { left: 'to the left', right: 'to the right', across: 'across', passHint: 'Choose 3 cards to pass {dir}', moon: '{name} shot the moon! Everyone else gets 26.', hand: 'Hand points: {pts}' },
      zh: { left: '给左边', right: '给右边', across: '给对面', passHint: '选择 3 张牌传{dir}', moon: '{name} 全收！其他人各得 26 分。', hand: '本局得分：{pts}' },
      hi: { left: 'बाईं ओर', right: 'दाईं ओर', across: 'सामने', passHint: '{dir} देने के लिए 3 पत्ते चुनें', moon: '{name} ने सारे अंक ले लिए! बाकी सबको 26।', hand: 'इस हाथ के अंक: {pts}' },
      es: { left: 'a la izquierda', right: 'a la derecha', across: 'al de enfrente', passHint: 'Elige 3 cartas para pasar {dir}', moon: '¡{name} se llevó todo! Los demás suman 26.', hand: 'Puntos de la mano: {pts}' },
      de: { left: 'nach links', right: 'nach rechts', across: 'gegenüber', passHint: 'Wähle 3 Karten zum Weitergeben {dir}', moon: '{name} hat alle Strafpunkte! Alle anderen bekommen 26.', hand: 'Punkte dieser Runde: {pts}' }
    },
    rules: {
      en: 'Each hand everyone passes 3 cards (left, right, across, then no passing). The player with 2♣ leads it.\nFollow the led suit if you can; otherwise play anything. The highest card of the led suit wins the trick.\nEvery heart is 1 point, the queen of spades 13. Hearts cannot be led until one has been played. Taking all 26 points (“shooting the moon”) gives 26 to everyone else instead.\nWhen someone reaches 100, the lowest score wins.',
      zh: '每局每人传 3 张牌（依次传给左边、右边、对面，然后不传）。持有梅花 2 的玩家先出它。\n能跟花色必须跟，否则可出任意牌。所出花色最大的牌赢得这一墩。\n每张红心 1 分，黑桃 Q 13 分。在有人出过红心前不能首出红心。若一人吃下全部 26 分（“全收”），则改为其他人各得 26 分。\n有人达到 100 分时，分数最低者获胜。',
      hi: 'हर हाथ में सब 3 पत्ते देते हैं (बाएँ, दाएँ, सामने, फिर कोई नहीं)। जिसके पास चिड़ी की दुक्की है, वह पहले उसे चलता है।\nहो सके तो उसी रंग का पत्ता चलें; नहीं तो कोई भी। चले गए रंग का सबसे बड़ा पत्ता हाथ जीतता है।\nहर पान 1 अंक, हुकुम की बेगम 13 अंक। जब तक कोई पान न चले, पान से शुरुआत नहीं कर सकते। सारे 26 अंक लेने पर बाकी सबको 26 मिलते हैं।\nकोई 100 तक पहुँचे तो सबसे कम अंक वाला जीतता है।',
      es: 'En cada mano todos pasan 3 cartas (izquierda, derecha, enfrente y luego sin pasar). Quien tenga el 2♣ sale con él.\nSigue el palo si puedes; si no, juega cualquiera. La carta más alta del palo de salida gana la baza.\nCada corazón vale 1 punto y la reina de picas 13. No se puede salir con corazones hasta que se haya jugado uno. Quien se lleve los 26 puntos hace que los demás sumen 26.\nCuando alguien llega a 100, gana la puntuación más baja.',
      de: 'In jeder Runde gibt jeder 3 Karten weiter (links, rechts, gegenüber, dann gar nicht). Wer die Kreuz-2 hat, spielt sie aus.\nBedien die ausgespielte Farbe, wenn du kannst, sonst spiel irgendeine Karte. Die höchste Karte der ausgespielten Farbe gewinnt den Stich.\nJedes Herz zählt 1 Punkt, die Pik-Dame 13. Herz darf erst ausgespielt werden, wenn schon Herz gefallen ist. Wer alle 26 Punkte holt, gibt stattdessen allen anderen 26.\nErreicht jemand 100, gewinnt die niedrigste Punktzahl.'
    }
  });
})();
