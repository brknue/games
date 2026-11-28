/* Bluff — play 1–4 cards face down claiming the required rank (A, 2, 3 … K, A …). The next player may call "Bluff!". */
(function () {
  var C = CrbG, h = C.h, SEQ = [14, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  function setup(n) {
    var d = C.deck(), s = { n: n, hands: [], pile: [], last: null, need: 0, turn: 0, pendingWin: -1, over: false, winners: [] };
    for (var p = 0; p < n; p++) s.hands.push([]);
    d.forEach(function (c, i) { s.hands[i % n].push(c); });
    return s;
  }
  function moves(s, p) {
    var out = [];
    if (s.last && s.last.p !== p) out.push({ k: 'call' });
    if (s.pendingWin >= 0) { out.push({ k: 'ok' }); return out; }
    var hd = s.hands[p], r = SEQ[s.need], same = hd.filter(function (c) { return C.rank(c) === r; });
    if (same.length) out.push({ cards: same });
    hd.forEach(function (c) { out.push({ cards: [c] }); });
    if (hd.length >= 2) out.push({ cards: hd.slice(0, 2) });
    return out;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'call') {
      if (!s.last || s.last.p === p) return false;
      var honest = s.last.cards.every(function (c) { return C.rank(c) === s.last.rank; });
      var loser = honest ? p : s.last.p;
      s.hands[loser] = s.hands[loser].concat(s.pile);
      s.msg = { k: honest ? 'wrongCall' : 'caught', p: p, q: s.last.p, v: { n: s.pile.length } };
      s.pile = []; s.last = null;
      if (s.pendingWin >= 0) { if (honest) { s.over = true; s.winners = [s.pendingWin]; return true; } s.pendingWin = -1; }
      return true; // the caller now plays
    }
    if (a.k === 'ok') { if (s.pendingWin < 0) return false; s.over = true; s.winners = [s.pendingWin]; return true; }
    if (s.pendingWin >= 0) return false;
    var cs = a.cards; if (!Array.isArray(cs) || cs.length < 1 || cs.length > 4) return false;
    if (cs.some(function (c, i) { return s.hands[p].indexOf(c) < 0 || cs.indexOf(c) !== i; })) return false;
    s.hands[p] = s.hands[p].filter(function (c) { return cs.indexOf(c) < 0; });
    s.pile = s.pile.concat(cs); s.last = { p: p, cards: cs.slice(), rank: SEQ[s.need], n: cs.length };
    s.msg = { k: 'claim', p: p, v: { n: cs.length, r: C.rankLabel(SEQ[s.need]) } };
    s.need = (s.need + 1) % 13; s.turn = (p + 1) % s.n;
    if (!s.hands[p].length) s.pendingWin = p;
    return true;
  }
  function bot(s, p) {
    if (s.last && s.last.p !== p) {
      var mine = s.hands[p].filter(function (c) { return C.rank(c) === s.last.rank; }).length;
      if (mine + s.last.n > 4) return { k: 'call' };
      if (s.pendingWin >= 0) return Math.random() < 0.7 ? { k: 'call' } : { k: 'ok' };
      if (Math.random() < 0.08 * s.last.n + (s.pile.length < 6 ? 0.1 : 0)) return { k: 'call' };
    }
    if (s.pendingWin >= 0) return { k: 'ok' };
    var r = SEQ[s.need], same = s.hands[p].filter(function (c) { return C.rank(c) === r; });
    if (same.length) return { cards: same };
    // bluff with the card we need least soon
    var far = s.hands[p].slice().sort(function (a, b) { var da = (SEQ.indexOf(C.rank(a)) - s.need + 13) % 13, db = (SEQ.indexOf(C.rank(b)) - s.need + 13) % 13; return db - da; });
    return { cards: far.slice(0, Math.random() < 0.3 && far.length > 1 ? 2 : 1) };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    mem.pick = (mem.pick || []).filter(function (c) { return me >= 0 && s.hands[me].indexOf(c) >= 0; });
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: '🂠 ' + s.hands[i].length })));
    el.appendChild(opp);
    var lastTxt = s.last ? ui.t('claimShort', { name: ui.name(s.last.p), n: s.last.n, r: C.rankLabel(s.last.rank) }) : '';
    el.appendChild(h('div', { class: 'table' }, h('div', { class: 'pile' }, s.pile.length ? C.card(null, { back: true }) : h('div', { class: 'slot' }), h('b', { text: '× ' + s.pile.length })), h('p', { text: lastTxt }), h('p', { class: 'big-num', text: s.pendingWin >= 0 ? '🏁' : ui.t('needNow', { r: C.rankLabel(SEQ[s.need]) }) })));
    if (me < 0) return;
    if (mine) {
      var row = C.row();
      if (s.last && s.last.p !== me) row.appendChild(C.btn('🤥 ' + ui.t('call'), function () { mem.pick = []; act({ k: 'call' }); }, 'primary'));
      if (s.pendingWin >= 0) row.appendChild(C.btn(ui.t('believe'), function () { act({ k: 'ok' }); }));
      else row.appendChild(C.btn(ui.t('playN', { n: mem.pick.length, r: C.rankLabel(SEQ[s.need]) }), function () { var c = mem.pick; mem.pick = []; act({ cards: c }); }, s.last ? '' : 'primary', mem.pick.length < 1 || mem.pick.length > 4));
      el.appendChild(row);
      if (s.pendingWin < 0) el.appendChild(h('p', { class: 'note center', text: ui.t('hint') }));
    }
    el.appendChild(C.hand(C.sortHand(s.hands[me]).sort(function (a, b) { return C.rank(a) - C.rank(b); }), { onclick: function (c) { if (!mine || s.pendingWin >= 0) return; var k = mem.pick.indexOf(c); if (k >= 0) mem.pick.splice(k, 1); else if (mem.pick.length < 4) mem.pick.push(c); view(el, s, me, act, ui); }, playable: function () { return mine && s.pendingWin < 0; }, sel: function (c) { return mem.pick.indexOf(c) >= 0; } }));
  }
  C.register({
    id: 'bluff', min: 3, max: 6, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '🂠 ' + s.hands[i].length; },
    s: {
      en: { needNow: 'Now: {r}', claim: '{name} played {n} × {r}.', claimShort: '{name} says: {n} × {r}', call: 'Bluff!', believe: 'I believe it', playN: 'Play {n} as “{r}”', hint: 'Select 1–4 cards (they don’t have to be real!) and play them.', caught: '{name} caught {other} bluffing! {other} takes {n} cards.', wrongCall: '{other} told the truth – {name} takes {n} cards.' },
      zh: { needNow: '现在：{r}', claim: '{name} 出了 {n} 张 {r}。', claimShort: '{name} 说：{n} 张 {r}', call: '吹牛！', believe: '我相信', playN: '以“{r}”出 {n} 张', hint: '选择 1–4 张牌（不必是真的！）然后打出。', caught: '{name} 抓住 {other} 吹牛！{other} 收走 {n} 张牌。', wrongCall: '{other} 说的是真话——{name} 收走 {n} 张牌。' },
      hi: { needNow: 'अभी: {r}', claim: '{name} ने {n} × {r} चले।', claimShort: '{name} कहता है: {n} × {r}', call: 'झाँसा!', believe: 'मुझे यक़ीन है', playN: '{n} पत्ते “{r}” बताकर चलें', hint: '1–4 पत्ते चुनें (असली होना ज़रूरी नहीं!) और चलें।', caught: '{name} ने {other} का झाँसा पकड़ा! {other} {n} पत्ते लेता है।', wrongCall: '{other} सच बोल रहा था – {name} {n} पत्ते लेता है।' },
      es: { needNow: 'Ahora: {r}', claim: '{name} jugó {n} × {r}.', claimShort: '{name} dice: {n} × {r}', call: '¡Mentira!', believe: 'Me lo creo', playN: 'Jugar {n} como «{r}»', hint: 'Elige 1–4 cartas (¡no tienen que ser de verdad!) y juégalas.', caught: '¡{name} pilló a {other} mintiendo! {other} se lleva {n} cartas.', wrongCall: '{other} decía la verdad: {name} se lleva {n} cartas.' },
      de: { needNow: 'Jetzt: {r}', claim: '{name} legt {n} × {r}.', claimShort: '{name} sagt: {n} × {r}', call: 'Gemogelt!', believe: 'Ich glaub’s', playN: '{n} als „{r}“ legen', hint: 'Wähl 1–4 Karten (sie müssen nicht stimmen!) und leg sie.', caught: '{name} hat {other} beim Mogeln erwischt! {other} nimmt {n} Karten.', wrongCall: '{other} hat die Wahrheit gesagt – {name} nimmt {n} Karten.' }
    },
    rules: {
      en: 'All cards are dealt. Players must play ranks in order: aces, then 2s, 3s … kings, then aces again.\nOn your turn put 1–4 cards face down and say they are the required rank – you may lie!\nThe next player can call “Bluff!”. If the cards were not all that rank, the liar takes the whole pile; if they were, the caller takes it. Then the caller continues.\nThe first player to get rid of all cards without being caught wins.',
      zh: '所有牌发完。玩家必须按顺序出点数：A，然后 2、3……K，再回到 A。\n轮到你时，扣着出 1–4 张牌并声称是当前要求的点数——可以撒谎！\n下一位玩家可以喊“吹牛！”。如果牌不全是那个点数，撒谎者收走整堆牌；如果是真的，喊的人收走。然后由喊的人继续出牌。\n最先出完所有牌且未被抓住的玩家获胜。',
      hi: 'सारे पत्ते बाँट दिए जाते हैं। रैंक क्रम से चलनी होती है: इक्के, फिर 2, 3 … बादशाह, फिर इक्के।\nअपनी बारी पर 1–4 पत्ते उल्टे रखें और कहें कि वे ज़रूरी रैंक के हैं – झूठ बोल सकते हैं!\nअगला खिलाड़ी “झाँसा!” कह सकता है। अगर सारे पत्ते उस रैंक के नहीं थे, झूठा पूरा ढेर लेता है; थे, तो कहने वाला लेता है। फिर कहने वाला आगे चलता है।\nबिना पकड़े सबसे पहले सारे पत्ते ख़त्म करने वाला जीतता है।',
      es: 'Se reparten todas las cartas. Hay que jugar los valores en orden: ases, luego 2, 3… reyes y otra vez ases.\nEn tu turno pon 1–4 cartas boca abajo y di que son del valor pedido: ¡puedes mentir!\nEl siguiente jugador puede gritar “¡Mentira!”. Si no eran todas de ese valor, el mentiroso se lleva el montón; si lo eran, se lo lleva quien acusó. Después sigue jugando quien acusó.\nGana el primero que se quede sin cartas sin que le pillen.',
      de: 'Alle Karten werden verteilt. Die Werte müssen der Reihe nach gelegt werden: Asse, dann 2er, 3er … Könige, dann wieder Asse.\nLeg in deinem Zug 1–4 Karten verdeckt ab und behaupte, es sei der verlangte Wert – du darfst lügen!\nDer nächste Spieler kann „Gemogelt!“ rufen. Waren nicht alle Karten dieser Wert, nimmt der Lügner den ganzen Stapel; sonst der Rufer. Danach spielt der Rufer weiter.\nWer zuerst alle Karten los ist, ohne erwischt zu werden, gewinnt.'
    }
  });
})();
