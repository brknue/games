/* Court Piece (Rang) — 4 players in two teams. The caller sees 5 cards and picks trump. First team to 7 tricks wins the hand; 7–0 is a "court" (2 points). First team to 5 points wins. */
(function () {
  var C = CrbG, h = C.h, TARGET = 5;
  function team(p) { return p % 2; }
  function deal(s) {
    var d = C.deck(); s.deck = d; s.hands = [[], [], [], []];
    for (var p = 0; p < 4; p++) s.hands[p] = d.splice(0, 5);
    s.caller = (s.dealer + 1) % 4; s.trump = -1; s.phase = 'trump'; s.turn = s.caller;
    s.trick = []; s.lastTrick = null; s.tt = [0, 0];
  }
  function setup() { var s = { dealer: 3, pts: [0, 0], over: false, winners: [] }; deal(s); return s; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (s.phase === 'trump') {
      if (typeof a.suit !== 'number' || a.suit < 0 || a.suit > 3) return false;
      s.trump = a.suit; for (var q = 0; q < 4; q++) s.hands[q] = s.hands[q].concat(s.deck.splice(0, 8));
      s.deck = []; s.phase = 'play'; s.turn = s.caller; s.msg = { k: 'called', p: p, v: { s: C.SUITS[a.suit] } };
      return true;
    }
    var L = C.legalPlays(s.hands[p], s.trick);
    if (L.indexOf(a.c) < 0) return false;
    s.hands[p].splice(s.hands[p].indexOf(a.c), 1); s.trick.push({ p: p, c: a.c });
    if (s.trick.length < 4) { s.turn = (p + 1) % 4; return true; }
    var w = C.trickWinner(s.trick, s.trump); s.tt[team(w)]++; s.lastTrick = s.trick; s.trick = []; s.turn = w;
    var t = s.tt[0] >= 7 ? 0 : s.tt[1] >= 7 ? 1 : -1;
    if (t >= 0) {
      var court = s.tt[1 - t] === 0, gain = court ? 2 : 1;
      s.pts[t] += gain; s.msg = { k: court ? 'court' : 'won', v: { t: t ? 'B' : 'A' } };
      if (s.pts[t] >= TARGET) { s.over = true; s.winners = [t, t + 2]; return true; }
      // the dealer passes on only if the calling team lost
      if (team(s.caller) !== t) s.dealer = (s.dealer + 1) % 4;
      deal(s);
    }
    return true;
  }
  function moves(s, p) { if (s.phase === 'trump') return [0, 1, 2, 3].map(function (x) { return { suit: x }; }); return C.legalPlays(s.hands[p], s.trick).map(function (c) { return { c: c }; }); }
  function bot(s, p) {
    if (s.phase === 'trump') { var sc = [0, 0, 0, 0]; s.hands[p].forEach(function (c) { sc[C.suit(c)] += 1 + C.rank(c) / 14; }); return { suit: sc.indexOf(Math.max.apply(null, sc)) }; }
    var L = C.legalPlays(s.hands[p], s.trick), partner = (p + 2) % 4;
    var partnerWins = s.trick.length >= 2 && C.trickWinner(s.trick, s.trump) === partner;
    return { c: C.trickBot(s.hands[p], s.trick, s.trump, L, partnerWins) };
  }
  function view(el, s, me, act, ui) {
    var ctr = null;
    if (s.phase === 'trump' && s.turn === me && !s.over) ctr = h('div', { class: 'panel center' }, h('p', { text: ui.t('pick') }), h('div', { class: 'brow' }, [0, 1, 2, 3].map(function (x) { return h('button', { type: 'button', class: 'btn suitbtn' + (x === 1 || x === 2 ? ' red' : ''), onclick: function () { act({ suit: x }); } }, C.SUITS[x]); })));
    else if (s.phase === 'trump') ctr = h('p', { class: 'note center', text: ui.t('waitTrump', { name: ui.name(s.caller) }) });
    C.trickView(el, s, me, act, ui, {
      info: function (i) { return (team(i) ? 'B' : 'A') + (i === s.caller ? ' · 👑' : ''); },
      top: h('div', { class: 'note', text: ui.t('trump') + ': ' + (s.trump >= 0 ? C.SUITS[s.trump] : '?') + '  ·  ' + ui.t('tricks') + ' A ' + s.tt[0] + ' – B ' + s.tt[1] + '  ·  ' + ui.t('score') + ' A ' + s.pts[0] + ' – B ' + s.pts[1] }),
      controls: ctr, legal: s.phase === 'play' && s.turn === me && !s.over ? C.legalPlays(s.hands[me], s.trick) : []
    });
  }
  C.css('cp-css', '.suitbtn{font-size:30px;min-width:64px}.suitbtn.red{color:#c62828}');
  C.register({
    id: 'courtpiece', min: 4, max: 4, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return (team(i) ? 'B ' : 'A ') + s.pts[team(i)]; },
    s: {
      en: { pick: 'You are the caller. Look at your 5 cards and choose trump:', waitTrump: '{name} is choosing trump…', called: '{name} chose {s} as trump.', won: 'Team {t} wins the hand!', court: 'COURT! Team {t} won 7–0 (2 points)!' },
      zh: { pick: '你是叫主者。看看你的 5 张牌并选择王牌：', waitTrump: '{name} 正在选择王牌…', called: '{name} 选择 {s} 为王牌。', won: '{t} 队赢得本局！', court: 'COURT！{t} 队 7–0 完胜（2 分）！' },
      hi: { pick: 'आप रंग बोलने वाले हैं। अपने 5 पत्ते देखें और तुरुप चुनें:', waitTrump: '{name} तुरुप चुन रहा है…', called: '{name} ने {s} को तुरुप चुना।', won: 'टीम {t} ने हाथ जीता!', court: 'कोर्ट! टीम {t} ने 7–0 से जीता (2 अंक)!' },
      es: { pick: 'Eres quien canta. Mira tus 5 cartas y elige triunfo:', waitTrump: '{name} está eligiendo triunfo…', called: '{name} eligió {s} como triunfo.', won: '¡El equipo {t} gana la mano!', court: '¡COURT! ¡El equipo {t} ganó 7–0 (2 puntos)!' },
      de: { pick: 'Du bist der Ansager. Sieh dir deine 5 Karten an und wähl Trumpf:', waitTrump: '{name} wählt Trumpf…', called: '{name} hat {s} als Trumpf gewählt.', won: 'Team {t} gewinnt die Runde!', court: 'COURT! Team {t} gewinnt 7:0 (2 Punkte)!' }
    },
    rules: {
      en: 'Players 1 & 3 (team A) play against 2 & 4 (team B). The caller gets 5 cards first and chooses the trump suit; then everyone gets 8 more.\nThe caller leads. Follow suit if you can; otherwise you may trump or throw any card. Highest trump wins, else the highest card of the led suit.\nThe first team to win 7 tricks wins the hand (1 point). Winning 7 tricks while the other team has none is a “court” (2 points). If the calling team loses, the next player becomes caller.\nFirst team to 5 points wins.',
      zh: '玩家 1 和 3（A 队）对抗 2 和 4（B 队）。叫主者先拿 5 张牌并选定王牌花色，然后每人再拿 8 张。\n叫主者先出。能跟花色必须跟，否则可以出王牌或任意牌。王牌最大者赢，否则所出花色最大者赢。\n先赢 7 墩的队赢得本局（1 分）。在对方一墩未得时赢下 7 墩称为“court”（2 分）。若叫主队输了，下一位玩家成为叫主者。\n先得 5 分的队获胜。',
      hi: 'खिलाड़ी 1 और 3 (टीम A), 2 और 4 (टीम B) के ख़िलाफ़ खेलते हैं। रंग बोलने वाले को पहले 5 पत्ते मिलते हैं और वह तुरुप चुनता है; फिर सबको 8 और मिलते हैं।\nबोलने वाला पहले चलता है। हो सके तो रंग मिलाएँ; नहीं तो तुरुप या कोई भी पत्ता। सबसे बड़ा तुरुप जीतता है, नहीं तो चले रंग का सबसे बड़ा पत्ता।\nपहले 7 हाथ जीतने वाली टीम हाथ जीतती है (1 अंक)। दूसरी टीम के शून्य रहते 7 हाथ जीतना “कोर्ट” है (2 अंक)। बोलने वाली टीम हारे तो अगला खिलाड़ी बोलता है।\nपहले 5 अंक वाली टीम जीतती है।',
      es: 'Los jugadores 1 y 3 (equipo A) juegan contra 2 y 4 (equipo B). Quien canta recibe primero 5 cartas y elige el triunfo; después todos reciben 8 más.\nQuien canta sale. Sigue el palo si puedes; si no, puedes fallar con triunfo o tirar cualquiera. Gana el triunfo más alto o la carta más alta del palo de salida.\nEl primer equipo en ganar 7 bazas gana la mano (1 punto). Ganar 7 sin que el rival tenga ninguna es un “court” (2 puntos). Si el equipo que cantó pierde, canta el siguiente jugador.\nGana el primer equipo en llegar a 5 puntos.',
      de: 'Spieler 1 und 3 (Team A) spielen gegen 2 und 4 (Team B). Der Ansager bekommt zuerst 5 Karten und wählt die Trumpffarbe, danach bekommt jeder 8 weitere.\nDer Ansager spielt aus. Farbe bedienen, wenn möglich, sonst darfst du trumpfen oder abwerfen. Der höchste Trumpf gewinnt, sonst die höchste Karte der ausgespielten Farbe.\nDas Team, das zuerst 7 Stiche hat, gewinnt die Runde (1 Punkt). 7 Stiche, während das andere Team keinen hat, sind ein „Court“ (2 Punkte). Verliert das ansagende Team, wird der nächste Spieler Ansager.\nDas erste Team mit 5 Punkten gewinnt.'
    }
  });
})();
