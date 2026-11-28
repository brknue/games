/* Sevens — build each suit up and down from its 7. Pass only if you cannot play. */
(function () {
  var C = CrbG, h = C.h, START = 13 * 2 + 5; // 7♦
  function setup(n) {
    var d = C.deck(), s = { n: n, hands: C.range(n).map(function () { return []; }), lay: [null, null, null, null], turn: 0, over: false, winners: [] };
    d.forEach(function (c, i) { s.hands[i % n].push(c); });
    s.turn = s.hands.findIndex(function (hd) { return hd.indexOf(START) >= 0; });
    return s;
  }
  function ok(s, c) {
    var su = C.suit(c), r = C.rank(c) === 14 ? 1 : C.rank(c), L = s.lay[su];
    if (!L) return r === 7 && (s.lay[2] || c === START);
    return r === L[0] - 1 || r === L[1] + 1;
  }
  function legal(s, p) { return s.hands[p].filter(function (c) { return ok(s, c); }); }
  function moves(s, p) { var L = legal(s, p); return L.length ? L.map(function (c) { return { c: c }; }) : [{ k: 'pass' }]; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'pass') { if (legal(s, p).length) return false; s.msg = { k: 'passed', p: p }; }
    else {
      if (s.hands[p].indexOf(a.c) < 0 || !ok(s, a.c)) return false;
      var su = C.suit(a.c), r = C.rank(a.c) === 14 ? 1 : C.rank(a.c);
      s.lay[su] = s.lay[su] ? [Math.min(s.lay[su][0], r), Math.max(s.lay[su][1], r)] : [7, 7];
      s.hands[p].splice(s.hands[p].indexOf(a.c), 1); s.msg = null;
      if (!s.hands[p].length) { s.over = true; s.winners = [p]; return true; }
    }
    s.turn = (p + 1) % s.n; return true;
  }
  function bot(s, p) {
    var L = legal(s, p); if (!L.length) return { k: 'pass' };
    // prefer cards that unlock our own further cards
    var best = null, bv = -1;
    L.forEach(function (c) { var su = C.suit(c), mine = s.hands[p].filter(function (x) { return C.suit(x) === su; }).length; var v = mine + (C.rank(c) === 7 ? 0.5 : 0) + Math.random() * 0.3; if (v > bv) { bv = v; best = c; } });
    return { c: best };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me, L = mine ? legal(s, me) : [];
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: '🂠 ' + s.hands[i].length })));
    el.appendChild(opp);
    var tb = h('div', { class: 'table sev' });
    [0, 1, 3, 2].forEach(function (su) {
      var row = h('div', { class: 'sevrow' }), Lr = s.lay[su];
      for (var r = 1; r <= 13; r++) { var c = su * 13 + (r === 1 ? 12 : r - 2); row.appendChild(Lr && r >= Lr[0] && r <= Lr[1] ? C.card(c, { small: true }) : h('div', { class: 'sevslot' + (r === 7 ? ' seven' : ''), text: r === 7 ? '7' + C.SUITS[su] : '' })); }
      tb.appendChild(row);
    });
    el.appendChild(tb);
    if (me < 0) return;
    if (mine && !L.length) el.appendChild(C.row(C.btn(ui.t('pass'), function () { act({ k: 'pass' }); }, 'primary')));
    el.appendChild(C.hand(C.sortHand(s.hands[me], [0, 1, 3, 2]), { onclick: function (c) { act({ c: c }); }, playable: function (c) { return L.indexOf(c) >= 0; } }));
  }
  C.css('sev-css', '.sev{gap:4px;padding:8px}.sevrow{display:grid;grid-template-columns:repeat(13,minmax(0,1fr));gap:2px;width:100%;max-width:600px}.sevrow .card{--cw:min(5.6vw,42px);width:100%;height:auto;aspect-ratio:1/1.42}.sevrow .card .cs{display:none}.sevrow .card .cr{font-size:calc(var(--cw)*.5);position:static}.sevslot{width:100%;aspect-ratio:1/1.42;border:1px dashed rgba(255,255,255,.3);border-radius:4px;font-size:11px;display:grid;place-items:center;color:#d7ecd9}.sevslot.seven{border-color:#fff}');
  C.register({
    id: 'sevens', min: 3, max: 7, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '🂠 ' + s.hands[i].length; },
    s: { en: { passed: '{name} could not play and passed.' }, zh: { passed: '{name} 无牌可出，跳过。' }, hi: { passed: '{name} चल नहीं सका, पास।' }, es: { passed: '{name} no pudo jugar y pasó.' }, de: { passed: '{name} konnte nicht legen und passt.' } },
    rules: {
      en: 'All cards are dealt. The player with the 7♦ starts by playing it.\nAfter that you may play any 7, or a card that continues a suit row up or down from its 7 (6 and 8, then 5 and 9, …). Aces are low.\nIf you can play, you must. If you can’t, you pass. The first player to get rid of all cards wins.',
      zh: '所有牌发完。持有方块 7 的玩家先出它。\n之后可以出任意 7，或者把某花色从 7 开始向上或向下接龙的牌（6 和 8，然后 5 和 9……）。A 最小。\n能出就必须出，不能出才可以跳过。最先出完所有牌者获胜。',
      hi: 'सारे पत्ते बाँटे जाते हैं। ईंट का सत्ता जिसके पास है, वह उसे चलकर शुरू करता है।\nउसके बाद आप कोई भी सत्ता चल सकते हैं, या वह पत्ता जो किसी रंग की लाइन को सत्ते से ऊपर या नीचे बढ़ाए (6 और 8, फिर 5 और 9, …)। इक्का सबसे छोटा है।\nचल सकते हैं तो चलना ज़रूरी है। न चल सकें तो पास। सबसे पहले सारे पत्ते ख़त्म करने वाला जीतता है।',
      es: 'Se reparten todas las cartas. Empieza quien tenga el 7♦ jugándolo.\nDespués puedes jugar cualquier 7 o una carta que continúe la fila de su palo hacia arriba o abajo desde el 7 (6 y 8, luego 5 y 9…). El as es bajo.\nSi puedes jugar, debes hacerlo; si no, pasas. Gana quien se quede antes sin cartas.',
      de: 'Alle Karten werden verteilt. Wer die Karo-7 hat, beginnt und legt sie.\nDanach darfst du jede 7 legen oder eine Karte, die eine Farbreihe von ihrer 7 aus nach oben oder unten fortsetzt (6 und 8, dann 5 und 9 …). Asse sind niedrig.\nWer legen kann, muss legen. Sonst passt du. Wer zuerst alle Karten los ist, gewinnt.'
    }
  });
})();
