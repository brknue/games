/* Go Fish — ask for ranks, collect books of four. */
(function () {
  var C = CrbG, h = C.h;
  function setup(n) {
    var d = C.deck(), k = n <= 3 ? 7 : 5, s = { n: n, hands: [], books: [], turn: 0, over: false, winners: [], seen: [] };
    for (var p = 0; p < n; p++) { s.hands.push(d.splice(0, k)); s.books.push([]); s.seen.push([]); }
    s.deck = d; for (p = 0; p < n; p++) collect(s, p);
    return s;
  }
  function collect(s, p) {
    var by = {}; s.hands[p].forEach(function (c) { (by[C.rank(c)] = by[C.rank(c)] || []).push(c); });
    Object.keys(by).forEach(function (r) { if (by[r].length === 4) { s.hands[p] = s.hands[p].filter(function (c) { return C.rank(c) !== +r; }); s.books[p].push(+r); } });
  }
  function total(s) { return s.books.reduce(function (a, b) { return a + b.length; }, 0); }
  function refillHand(s, p) { if (!s.hands[p].length && s.deck.length) s.hands[p].push(s.deck.pop()); }
  function advance(s) {
    if (total(s) === 13) { var best = Math.max.apply(null, s.books.map(function (b) { return b.length; })); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.books[q].length === best; }); return; }
    for (var j = 0; j < s.n; j++) { refillHand(s, j); collect(s, j); }
    if (total(s) === 13) return advance(s);
    for (var k = 1; k <= s.n; k++) { var q = (s.turn + k) % s.n; if (s.hands[q].length && moves(s, q).length) { s.turn = q; return; } }
    var best2 = Math.max.apply(null, s.books.map(function (b) { return b.length; })); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.books[q].length === best2; });
  }
  function moves(s, p) {
    var ranks = []; s.hands[p].forEach(function (c) { if (ranks.indexOf(C.rank(c)) < 0) ranks.push(C.rank(c)); });
    var out = []; for (var q = 0; q < s.n; q++) if (q !== p && s.hands[q].length) ranks.forEach(function (r) { out.push({ q: q, r: r }); });
    return out;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (!moves(s, p).some(function (m) { return m.q === a.q && m.r === a.r; })) return false;
    s.seen[p].push(a.r);
    var got = s.hands[a.q].filter(function (c) { return C.rank(c) === a.r; });
    if (got.length) {
      s.hands[a.q] = s.hands[a.q].filter(function (c) { return C.rank(c) !== a.r; }); s.hands[p] = s.hands[p].concat(got);
      s.msg = { k: 'gave', p: a.q, q: p, v: { n: got.length, r: C.rankLabel(a.r) } };
      collect(s, p); refillHand(s, a.q); refillHand(s, p);
      if (total(s) === 13 || !s.hands[p].length || !moves(s, p).length) advance(s);
      return true;
    }
    var drew = s.deck.length ? s.deck.pop() : null;
    s.msg = { k: 'fish', p: a.q, q: p, v: { r: C.rankLabel(a.r) } };
    if (drew != null) { s.hands[p].push(drew); collect(s, p); refillHand(s, p); if (C.rank(drew) === a.r) { s.msg = { k: 'lucky', p: p }; if (s.hands[p].length && moves(s, p).length && total(s) < 13) return true; } }
    advance(s);
    return true;
  }
  function bot(s, p) {
    var ms = moves(s, p); if (!ms.length) return null;
    // ask for ranks others asked for (they probably hold them)
    var smart = ms.filter(function (m) { return s.seen[m.q].indexOf(m.r) >= 0; });
    if (smart.length && Math.random() < 0.8) return C.pick(smart);
    var cnt = {}; s.hands[p].forEach(function (c) { cnt[C.rank(c)] = (cnt[C.rank(c)] || 0) + 1; });
    ms.sort(function (a, b) { return cnt[b.r] - cnt[a.r]; });
    return ms[Math.floor(Math.random() * Math.min(3, ms.length))];
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    if (mem.r != null && !s.hands[me] || (mem.r != null && !s.hands[me].some(function (c) { return C.rank(c) === mem.r; }))) mem.r = null;
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) (function (i) {
      var can = mine && mem.r != null && s.hands[i].length;
      opp.appendChild(h(can ? 'button' : 'div', { type: can ? 'button' : null, class: 'oppbox' + (s.turn === i ? ' on' : '') + (can ? ' ask' : ''), style: { '--pc': ui.color(i) }, onclick: can ? function () { var r = mem.r; mem.r = null; act({ q: i, r: r }); } : null },
        h('b', { text: ui.name(i) }), h('div', { text: '🂠 ' + s.hands[i].length }), h('div', { class: 'note', text: '📚 ' + s.books[i].map(C.rankLabel).join(' ') })));
    })(i);
    el.appendChild(opp);
    el.appendChild(h('div', { class: 'table' }, h('div', { class: 'pile' }, C.card(null, { back: true }), h('span', { text: '× ' + s.deck.length })), me >= 0 ? h('p', { class: 'note', text: '📚 ' + (s.books[me].map(C.rankLabel).join(' ') || '–') }) : null));
    if (me < 0) return;
    if (mine) el.appendChild(h('p', { class: 'note center', text: mem.r == null ? ui.t('pickCard') : ui.t('pickPlayer', { r: C.rankLabel(mem.r) }) }));
    el.appendChild(C.hand(C.sortHand(s.hands[me]).sort(function (a, b) { return C.rank(a) - C.rank(b); }), { onclick: function (c) { if (!mine) return; mem.r = C.rank(c); view(el, s, me, act, ui); }, playable: function () { return mine; }, sel: function (c) { return C.rank(c) === mem.r; } }));
  }
  C.css('gf-css', '.oppbox.ask{cursor:pointer;background:var(--hover);box-shadow:0 0 0 2px var(--acc) inset;font:inherit;color:inherit}');
  C.register({
    id: 'gofish', min: 2, max: 6, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '📚 ' + s.books[i].length; },
    s: {
      en: { pickCard: 'Tap a card to choose which rank to ask for.', pickPlayer: 'Now tap the player you ask for {r}s.', gave: '{name} gave {other} {n} × {r}.', fish: '{name} says: Go fish! ({other} asked for {r})', lucky: '{name} fished the right card – go again!' },
      zh: { pickCard: '点击一张牌来选择要的点数。', pickPlayer: '现在点击你要向其要 {r} 的玩家。', gave: '{name} 给了 {other} {n} 张 {r}。', fish: '{name} 说：去钓鱼！（{other} 要的是 {r}）', lucky: '{name} 钓到了想要的牌——再来一次！' },
      hi: { pickCard: 'कौन-सी रैंक माँगनी है, उसके लिए पत्ता टैप करें।', pickPlayer: 'अब उस खिलाड़ी को टैप करें जिससे {r} माँगना है।', gave: '{name} ने {other} को {n} × {r} दिए।', fish: '{name} कहता है: गो फ़िश! ({other} ने {r} माँगा)', lucky: '{name} को सही पत्ता मिला – फिर चलें!' },
      es: { pickCard: 'Toca una carta para elegir qué valor pedir.', pickPlayer: 'Ahora toca al jugador al que pides {r}.', gave: '{name} dio a {other} {n} × {r}.', fish: '{name} dice: ¡Ve a pescar! ({other} pidió {r})', lucky: '¡{name} pescó la carta buena: otra vez!' },
      de: { pickCard: 'Tipp eine Karte an, um den Wert zu wählen, nach dem du fragst.', pickPlayer: 'Jetzt tipp den Spieler an, den du nach {r} fragst.', gave: '{name} gibt {other} {n} × {r}.', fish: '{name} sagt: Geh angeln! ({other} wollte {r})', lucky: '{name} hat die richtige Karte geangelt – nochmal!' }
    },
    rules: {
      en: 'Everyone gets 7 cards (5 with four or more players). On your turn, ask one player for a rank you already hold.\nIf they have any, they must give you all of them and you ask again. If not, they say “Go fish” and you draw a card – if it is the rank you asked for, you go again.\nFour cards of the same rank form a book and are put down. When all 13 books are made, the player with the most books wins.',
      zh: '每人 7 张牌（4 人及以上 5 张）。轮到你时，向一名玩家要一个你手中已有的点数。\n如果对方有，必须全部交给你，你可以继续要。如果没有，对方说“去钓鱼”，你摸一张牌——若正是你要的点数，你可以再来一次。\n同点数四张组成一套并放下。13 套全部凑齐后，套数最多者获胜。',
      hi: 'सबको 7 पत्ते (चार या ज़्यादा खिलाड़ियों में 5)। अपनी बारी पर किसी खिलाड़ी से वह रैंक माँगें जो आपके पास पहले से है।\nउसके पास हो तो उसे सारे देने होंगे और आप फिर माँगें। न हो तो वह कहता है “गो फ़िश” और आप एक पत्ता उठाते हैं – वही रैंक निकले तो फिर चलें।\nएक रैंक के चार पत्ते एक सेट बनाते हैं और नीचे रखे जाते हैं। सारे 13 सेट बनने पर सबसे ज़्यादा सेट वाला जीतता है।',
      es: 'Cada uno recibe 7 cartas (5 con cuatro o más jugadores). En tu turno, pide a un jugador un valor que ya tengas.\nSi lo tiene, debe darte todas esas cartas y vuelves a pedir. Si no, dice “Ve a pescar” y robas una carta; si es el valor pedido, repites.\nCuatro cartas del mismo valor forman un grupo y se bajan. Cuando estén los 13 grupos, gana quien tenga más.',
      de: 'Jeder bekommt 7 Karten (ab vier Spielern 5). In deinem Zug fragst du einen Spieler nach einem Wert, den du selbst hast.\nHat er welche, muss er dir alle geben und du fragst nochmal. Sonst sagt er „Geh angeln“ und du ziehst eine Karte – ist es der gewünschte Wert, bist du nochmal dran.\nVier gleiche Werte sind ein Quartett und werden abgelegt. Sind alle 13 Quartette da, gewinnt, wer die meisten hat.'
    }
  });
})();
