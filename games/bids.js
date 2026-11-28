/* Sealed Bids — everyone holds cards 1–15. Each round a prize (−5…10) is shown and everyone bids one card in secret.
   Positive prize: highest unique bid wins it. Negative prize: lowest unique bid must take it. Ties cancel. Unwon prizes carry over. */
(function () {
  var C = CrbG, h = C.h;
  function setup(n) {
    var prizes = C.shuffle([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    var s = { n: n, hands: C.range(n).map(function () { return C.range(15).map(function (i) { return i + 1; }); }), prizes: prizes, pot: [prizes.pop()], bids: new Array(n).fill(null), score: new Array(n).fill(0), last: null, over: false, winners: [] };
    return s;
  }
  function active(s) { return s.over ? [] : C.range(s.n).filter(function (p) { return s.bids[p] == null; }); }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a || s.hands[p].indexOf(a.c) < 0) return false;
    s.bids[p] = a.c;
    if (active(s).length) return true;
    var val = s.pot.reduce(function (x, y) { return x + y; }, 0), bids = s.bids.slice();
    var cnt = {}; bids.forEach(function (b) { cnt[b] = (cnt[b] || 0) + 1; });
    var uniq = bids.filter(function (b) { return cnt[b] === 1; });
    var win = -1;
    if (uniq.length) { var target = val >= 0 ? Math.max.apply(null, uniq) : Math.min.apply(null, uniq); win = bids.indexOf(target); }
    bids.forEach(function (b, q) { s.hands[q].splice(s.hands[q].indexOf(b), 1); });
    s.last = { bids: bids, pot: s.pot.slice(), win: win };
    if (win >= 0) { s.score[win] += val; s.msg = { k: 'won', p: win, v: { n: val } }; s.pot = []; } else s.msg = { k: 'carry' };
    s.bids = new Array(s.n).fill(null);
    if (!s.prizes.length) { var m = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === m; }); if (s.winners.length === s.n) s.winners = []; return true; }
    s.pot.push(s.prizes.pop());
    return true;
  }
  function bot(s, p) {
    var hand = s.hands[p].slice().sort(function (a, b) { return a - b; }), val = s.pot.reduce(function (x, y) { return x + y; }, 0);
    var frac = Math.min(1, Math.abs(val) / 10), idx = Math.round(frac * (hand.length - 1));
    idx = Math.max(0, Math.min(hand.length - 1, idx + C.rnd(3) - 1));
    if (val < 0) idx = Math.max(0, Math.min(hand.length - 1, Math.round(frac * (hand.length - 1) * 0.8) + C.rnd(2)));
    return { c: hand[idx] };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var val = s.pot.reduce(function (x, y) { return x + y; }, 0);
    el.appendChild(h('div', { class: 'table' }, h('p', { class: 'note', text: ui.t('prize') + ' · ' + ui.t('left', { n: s.prizes.length }) }), h('div', { class: 'brow' }, s.pot.map(function (v) { return h('div', { class: 'prize' + (v < 0 ? ' neg' : ''), text: (v > 0 ? '+' : '') + v }); })), h('p', { text: val >= 0 ? ui.t('highWins') : ui.t('lowTakes') }),
      s.last ? h('div', { class: 'brow' }, s.last.bids.map(function (b, i) { return h('span', { class: 'tag', style: { color: '#fff', borderColor: ui.color(i) }, text: ui.name(i) + ': ' + b + (s.last.win === i ? ' ✓' : '') }); })) : null));
    var waiting = active(s);
    el.appendChild(h('p', { class: 'note center', text: ui.t('waitingFor', { names: waiting.map(ui.name).join(', ') }) }));
    if (me < 0 || s.over) return;
    if (s.bids[me] != null) { el.appendChild(h('p', { class: 'center', text: ui.t('youBid', { n: s.bids[me] }) })); return; }
    el.appendChild(h('div', { class: 'bidcards' }, s.hands[me].map(function (c) { return h('button', { type: 'button', class: 'bidc', onclick: function () { act({ c: c }); } }, String(c)); })));
  }
  C.css('bids-css', '.prize{width:64px;height:84px;border-radius:10px;background:#ffd54f;color:#5d4037;display:grid;place-items:center;font-size:28px;font-weight:800;box-shadow:0 2px 4px rgba(0,0,0,.3)}.prize.neg{background:#ef5350;color:#fff}.bidcards{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:560px}.bidc{width:52px;height:70px;border-radius:8px;border:1px solid var(--line);background:var(--bg);font-size:22px;font-weight:700;cursor:pointer;box-shadow:0 2px 3px rgba(0,0,0,.15)}.bidc:hover{transform:translateY(-3px)}');
  C.register({
    id: 'bids', min: 3, max: 5, hidden: true, setup: setup, active: active, apply: apply, moves: function (s, p) { return s.hands[p].map(function (c) { return { c: c }; }); }, bot: bot, view: view,
    info: function (s, i) { return s.score[i] + (s.bids[i] != null && !s.over ? ' ✓' : ''); },
    status: function (s, me, ui) { return s.over ? '' : ui.t('bidNow'); },
    s: {
      en: { prize: 'Prize', left: '{n} prizes left', highWins: 'Highest unique bid wins it.', lowTakes: 'Lowest unique bid must take it!', waitingFor: 'Waiting for: {names}', youBid: 'You bid {n}.', bidNow: 'Everyone bid a card!', won: '{name} gets {n} points.', carry: 'All bids tied – the prize carries over!' },
      zh: { prize: '奖品', left: '还剩 {n} 个奖品', highWins: '唯一的最高出价赢得它。', lowTakes: '唯一的最低出价必须拿走它！', waitingFor: '等待：{names}', youBid: '你出了 {n}。', bidNow: '所有人出一张牌！', won: '{name} 获得 {n} 分。', carry: '出价全部相同——奖品留到下一轮！' },
      hi: { prize: 'इनाम', left: '{n} इनाम बाकी', highWins: 'सबसे ऊँची अकेली बोली इसे जीतती है।', lowTakes: 'सबसे कम अकेली बोली को इसे लेना होगा!', waitingFor: 'इंतज़ार: {names}', youBid: 'आपकी बोली {n}।', bidNow: 'सब एक कार्ड की बोली लगाएँ!', won: '{name} को {n} अंक मिले।', carry: 'सारी बोलियाँ बराबर – इनाम आगे जाता है!' },
      es: { prize: 'Premio', left: 'Quedan {n} premios', highWins: 'La puja única más alta lo gana.', lowTakes: '¡La puja única más baja debe quedárselo!', waitingFor: 'Esperando a: {names}', youBid: 'Pujaste {n}.', bidNow: '¡Todos pujan una carta!', won: '{name} recibe {n} puntos.', carry: 'Todas las pujas empataron: ¡el premio se acumula!' },
      de: { prize: 'Preis', left: 'Noch {n} Preise', highWins: 'Das höchste einzigartige Gebot gewinnt ihn.', lowTakes: 'Das niedrigste einzigartige Gebot muss ihn nehmen!', waitingFor: 'Warte auf: {names}', youBid: 'Du bietest {n}.', bidNow: 'Alle bieten eine Karte!', won: '{name} bekommt {n} Punkte.', carry: 'Alle Gebote gleich – der Preis bleibt liegen!' }
    },
    rules: {
      en: 'Everyone has cards 1 to 15. Each round a prize card (from −5 to +10) is revealed and every player bids one card in secret. Used cards are gone.\nPositive prize: the highest bid wins it. Negative prize: the lowest bid has to take it. Bids that tie with another player cancel each other out – then the next highest (or lowest) single bid counts.\nIf every bid is tied, the prize stays and is added to the next one. After 15 prizes the most points win.',
      zh: '每人有 1 到 15 的牌。每轮翻开一张奖品牌（−5 到 +10），所有玩家秘密出一张牌竞价，用过的牌作废。\n正分奖品：最高出价者赢得；负分奖品：最低出价者必须拿走。与他人相同的出价互相抵消——然后由下一个唯一的最高（或最低）出价决定。\n若所有出价都相同，奖品保留并与下一张累加。15 张奖品后得分最多者获胜。',
      hi: 'सबके पास 1 से 15 तक के कार्ड हैं। हर राउंड एक इनाम कार्ड (−5 से +10) खुलता है और हर खिलाड़ी छिपकर एक कार्ड की बोली लगाता है। इस्तेमाल हुए कार्ड चले जाते हैं।\nधनात्मक इनाम: सबसे ऊँची बोली जीतती है। ऋणात्मक इनाम: सबसे कम बोली को लेना पड़ता है। दूसरे से बराबर बोलियाँ एक-दूसरे को रद्द करती हैं – तब अगली अकेली ऊँची (या कम) बोली गिनी जाती है।\nसारी बोलियाँ बराबर हों तो इनाम अगले में जुड़ जाता है। 15 इनाम के बाद सबसे ज़्यादा अंक जीतते हैं।',
      es: 'Todos tienen cartas del 1 al 15. Cada ronda se revela un premio (de −5 a +10) y cada jugador puja una carta en secreto. Las cartas usadas se pierden.\nPremio positivo: lo gana la puja más alta. Premio negativo: se lo queda la más baja. Las pujas empatadas se anulan entre sí y cuenta la siguiente puja única más alta (o baja).\nSi todas empatan, el premio se queda y se suma al siguiente. Tras 15 premios gana quien tenga más puntos.',
      de: 'Jeder hat Karten von 1 bis 15. Jede Runde wird ein Preis (−5 bis +10) aufgedeckt und jeder bietet verdeckt eine Karte. Gespielte Karten sind weg.\nPositiver Preis: Das höchste Gebot gewinnt. Negativer Preis: Das niedrigste Gebot muss ihn nehmen. Gleiche Gebote heben sich auf – dann zählt das nächsthöhere (bzw. -niedrigere) einzelne Gebot.\nSind alle Gebote gleich, bleibt der Preis liegen und kommt zum nächsten dazu. Nach 15 Preisen gewinnen die meisten Punkte.'
    }
  });
})();
