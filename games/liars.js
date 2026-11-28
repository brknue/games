/* Liar's Dice — five hidden dice each, 1s are wild (unless bidding on 1s). Raise or call "Liar!". Lose a die when wrong. */
(function () {
  var C = CrbG, h = C.h;
  function roll(s) { s.dice = s.dice.map(function (d) { return d.map(C.d6); }); s.bid = null; }
  function setup(n) { var s = { n: n, dice: C.range(n).map(function () { return [0, 0, 0, 0, 0]; }), turn: 0, bid: null, reveal: null, over: false, winners: [] }; roll(s); return s; }
  function total(s) { return s.dice.reduce(function (a, d) { return a + d.length; }, 0); }
  function count(s, f) { var c = 0; s.dice.forEach(function (d) { d.forEach(function (v) { if (v === f || (v === 1 && f !== 1)) c++; }); }); return c; }
  function higher(b, q, f) { return !b || q > b.q || (q === b.q && f > b.f); }
  function nextAlive(s, p) { for (var k = 1; k <= s.n; k++) { var q = (p + k) % s.n; if (s.dice[q].length) return q; } return p; }
  function moves(s, p) {
    var out = [], T = total(s), b = s.bid;
    if (b) out.push({ k: 'call' });
    var q0 = b ? b.q : 1;
    for (var q = q0; q <= Math.min(T, q0 + 2); q++) for (var f = 1; f <= 6; f++) if (higher(b, q, f)) out.push({ k: 'bid', q: q, f: f });
    return out;
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'bid') {
      var q = a.q, f = a.f; if (!(q >= 1 && q <= total(s) && f >= 1 && f <= 6 && q === Math.floor(q) && f === Math.floor(f)) || !higher(s.bid, q, f)) return false;
      s.bid = { p: p, q: q, f: f }; s.reveal = null; s.msg = { k: 'bids', p: p, v: { q: q, f: f } }; s.turn = nextAlive(s, p); return true;
    }
    if (a.k === 'call') {
      if (!s.bid) return false;
      var c = count(s, s.bid.f), loser = c >= s.bid.q ? p : s.bid.p;
      s.reveal = { dice: s.dice.map(function (d) { return d.slice(); }), bid: s.bid, count: c, loser: loser };
      s.msg = { k: 'called', p: loser, v: { c: c, q: s.bid.q, f: s.bid.f } };
      s.dice[loser].pop();
      var al = C.range(s.n).filter(function (x) { return s.dice[x].length; });
      if (al.length <= 1) { s.over = true; s.winners = al; return true; }
      s.turn = s.dice[loser].length ? loser : nextAlive(s, loser);
      roll(s); return true;
    }
    return false;
  }
  function bot(s, p) {
    var mine = s.dice[p], T = total(s), others = T - mine.length, b = s.bid;
    function expect(f) { var own = mine.filter(function (v) { return v === f || (v === 1 && f !== 1); }).length; return own + others * (f === 1 ? 1 / 6 : 1 / 3); }
    if (b && expect(b.f) < b.q - 0.6) return { k: 'call' };
    var best = null, bv = -1e9;
    for (var f = 1; f <= 6; f++) { var e = expect(f), q = b ? (f > b.f ? b.q : b.q + 1) : Math.max(1, Math.floor(e)); if (!higher(b, q, f) || q > T) continue; var v = e - q + Math.random() * 0.3; if (v > bv) { bv = v; best = { k: 'bid', q: q, f: f }; } }
    if (!best || (b && bv < -1.2)) return b ? { k: 'call' } : { k: 'bid', q: 1, f: 6 };
    return best;
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me, T = total(s), b = s.bid;
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: s.dice[i].length ? '🎲 × ' + s.dice[i].length : '💀' })));
    el.appendChild(opp);
    var tb = h('div', { class: 'table' }, h('p', { class: 'note', text: ui.t('total', { n: T }) }));
    if (b) tb.appendChild(h('div', { class: 'brow' }, h('span', { text: ui.name(b.p) + ': ' }), h('b', { class: 'big-num', text: b.q + ' ×' }), C.die(b.f)));
    if (s.reveal) { var R = s.reveal; tb.appendChild(h('details', { class: 'reveal' }, h('summary', { text: ui.t('lastCall', { c: R.count, q: R.bid.q }) }), R.dice.map(function (d, i) { return h('div', { class: 'brow' }, h('small', { text: ui.name(i) }), d.map(function (v) { return C.die(v, { sm: true, cls: v === R.bid.f || (v === 1 && R.bid.f !== 1) ? 'hit' : '' }); })); }))); }
    el.appendChild(tb);
    if (me < 0) return;
    if (s.dice[me].length) { el.appendChild(h('p', { class: 'note center', text: ui.t('yours') })); el.appendChild(h('div', { class: 'dice' }, s.dice[me].map(function (v) { return C.die(v); }))); }
    if (!mine) return;
    if (mem.q == null || (b && !higher(b, mem.q, 6))) mem.q = b ? b.q : 1;
    if (mem.f == null) mem.f = b ? b.f : 6;
    if (!higher(b, mem.q, mem.f)) { if (higher(b, mem.q, 6)) { mem.f = b ? b.f + 1 : 6; if (mem.f > 6) { mem.q++; mem.f = 1; } } else { mem.q = b.q + 1; } }
    var ok = higher(b, mem.q, mem.f) && mem.q <= T;
    el.appendChild(h('div', { class: 'panel center' },
      h('div', { class: 'stepper' }, h('span', { class: 'lbl', text: ui.t('qty') }), C.btn('−', function () { mem.q = Math.max(1, mem.q - 1); view(el, s, me, act, ui); }, 'sm'), h('b', { text: mem.q }), C.btn('+', function () { mem.q = Math.min(T, mem.q + 1); view(el, s, me, act, ui); }, 'sm')),
      h('div', { class: 'dice' }, [1, 2, 3, 4, 5, 6].map(function (f) { return C.die(f, { sm: true, held: mem.f === f, onclick: function () { mem.f = f; view(el, s, me, act, ui); } }); })),
      C.row(C.btn(ui.t('bidBtn', { q: mem.q, f: mem.f }), function () { act({ k: 'bid', q: mem.q, f: mem.f }); }, 'primary', !ok), b ? C.btn('🤥 ' + ui.t('liar'), function () { act({ k: 'call' }); }) : null)));
  }
  C.css('ld-css', '.die.hit{box-shadow:0 0 0 3px #fbc02d}.reveal summary{cursor:pointer;color:#fff}');
  C.register({
    id: 'liars', min: 2, max: 6, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return '🎲 ' + s.dice[i].length; },
    s: {
      en: { total: '{n} dice on the table (1s are wild)', yours: 'Your dice', qty: 'How many', bidBtn: 'Bid {q} × {f}', liar: 'Liar!', bids: '{name} bids {q} × {f}.', called: 'There were {c} × {f} (bid {q}). {name} loses a die.', lastCall: 'Last call: {c} found, {q} bid' },
      zh: { total: '桌上共 {n} 颗骰子（1 为万能）', yours: '你的骰子', qty: '数量', bidBtn: '叫 {q} 个 {f}', liar: '你吹牛！', bids: '{name} 叫 {q} 个 {f}。', called: '实际有 {c} 个 {f}（叫了 {q}）。{name} 失去一颗骰子。', lastCall: '上次开骰：实际 {c}，叫了 {q}' },
      hi: { total: 'मेज़ पर {n} पासे (1 जोकर है)', yours: 'आपके पासे', qty: 'कितने', bidBtn: '{q} × {f} बोलें', liar: 'झूठा!', bids: '{name} ने {q} × {f} बोला।', called: '{c} × {f} थे ({q} बोले गए)। {name} का एक पासा गया।', lastCall: 'पिछली चुनौती: {c} मिले, {q} बोले' },
      es: { total: '{n} dados en la mesa (los 1 son comodines)', yours: 'Tus dados', qty: 'Cantidad', bidBtn: 'Apostar {q} × {f}', liar: '¡Mentiroso!', bids: '{name} apuesta {q} × {f}.', called: 'Había {c} × {f} (apuesta {q}). {name} pierde un dado.', lastCall: 'Última acusación: {c} encontrados, {q} apostados' },
      de: { total: '{n} Würfel am Tisch (1er sind Joker)', yours: 'Deine Würfel', qty: 'Anzahl', bidBtn: '{q} × {f} bieten', liar: 'Lügner!', bids: '{name} bietet {q} × {f}.', called: 'Es gab {c} × {f} (Gebot {q}). {name} verliert einen Würfel.', lastCall: 'Letzte Prüfung: {c} gefunden, {q} geboten' }
    },
    rules: {
      en: 'Everyone rolls five dice in secret. Take turns bidding how many dice of one face are on the whole table, e.g. “four 5s”. 1s are wild and count as any face (except when bidding on 1s).\nEach bid must be higher: more dice, or the same number with a higher face. Instead of bidding you can call “Liar!”.\nAll dice are revealed. If there are at least as many as bid, the caller loses a die; otherwise the bidder does. The loser starts the next round. Last player with dice wins.',
      zh: '每人秘密掷五颗骰子。轮流叫全桌某个点数共有几颗，例如“四个 5”。1 是万能的，可当任何点数（叫 1 时除外）。\n每次叫价必须更高：更多的数量，或数量相同但点数更大。也可以不叫而喊“你吹牛！”。\n所有骰子揭开。若实际数量不少于叫价，喊的人失去一颗骰子；否则叫价者失去一颗。输家开始下一轮。最后还有骰子的人获胜。',
      hi: 'सब छिपकर पाँच पासे फेंकते हैं। बारी-बारी बोली लगाएँ कि पूरी मेज़ पर किसी अंक के कितने पासे हैं, जैसे “चार 5”। 1 जोकर है और किसी भी अंक के रूप में गिना जाता है (1 पर बोली को छोड़कर)।\nहर बोली ऊँची होनी चाहिए: ज़्यादा पासे, या उतने ही पर बड़ा अंक। बोली की जगह “झूठा!” कह सकते हैं।\nसारे पासे खुलते हैं। बोली जितने या ज़्यादा हों तो चुनौती देने वाले का एक पासा जाता है; नहीं तो बोली लगाने वाले का। हारने वाला अगला राउंड शुरू करता है। आख़िर तक पासे वाला जीतता है।',
      es: 'Todos tiran cinco dados en secreto. Por turnos, apuesta cuántos dados de un valor hay en toda la mesa, p. ej. “cuatro cincos”. Los 1 son comodines y valen cualquier cara (salvo si se apuesta a los 1).\nCada apuesta debe ser mayor: más dados, o los mismos con una cara mayor. En lugar de apostar puedes gritar “¡Mentiroso!”.\nSe destapan todos los dados. Si hay al menos los apostados, pierde un dado quien acusó; si no, quien apostó. El perdedor empieza la siguiente ronda. Gana el último con dados.',
      de: 'Alle würfeln verdeckt fünf Würfel. Reihum bietet ihr, wie viele Würfel einer Augenzahl auf dem ganzen Tisch liegen, z. B. „vier Fünfen“. 1er sind Joker und zählen für jede Zahl (außer beim Gebot auf 1er).\nJedes Gebot muss höher sein: mehr Würfel, oder gleich viele mit höherer Zahl. Statt zu bieten kannst du „Lügner!“ rufen.\nAlle Würfel werden aufgedeckt. Sind es mindestens so viele wie geboten, verliert der Rufer einen Würfel, sonst der Bieter. Der Verlierer beginnt die nächste Runde. Wer zuletzt noch Würfel hat, gewinnt.'
    }
  });
})();
