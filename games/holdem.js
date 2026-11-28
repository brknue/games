/* Texas Hold'em (play chips only) — no-limit, side pots, rising blinds every 8 hands. Last player with chips wins (or most chips after 40 hands). */
(function () {
  var C = CrbG, h = C.h, START = 1000, MAXH = 40;
  /* ---------- hand evaluation ---------- */
  function eval5(cs) {
    var r = cs.map(C.rank).sort(function (a, b) { return b - a; }), su = cs.map(C.suit);
    var flush = su.every(function (x) { return x === su[0]; });
    var uniq = r.filter(function (x, i) { return r.indexOf(x) === i; }), straight = 0;
    if (uniq.length === 5) { if (r[0] - r[4] === 4) straight = r[0]; else if (r[0] === 14 && r[1] === 5) straight = 5; }
    var cnt = {}; r.forEach(function (x) { cnt[x] = (cnt[x] || 0) + 1; });
    var groups = Object.keys(cnt).map(Number).sort(function (a, b) { return cnt[b] - cnt[a] || b - a; }), g0 = cnt[groups[0]], g1 = cnt[groups[1]];
    if (straight && flush) return [8, straight];
    if (g0 === 4) return [7].concat(groups);
    if (g0 === 3 && g1 === 2) return [6].concat(groups);
    if (flush) return [5].concat(r);
    if (straight) return [4, straight];
    if (g0 === 3) return [3].concat(groups);
    if (g0 === 2 && g1 === 2) return [2].concat(groups);
    if (g0 === 2) return [1].concat(groups);
    return [0].concat(r);
  }
  function cmp(a, b) { for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = a[i] || 0, y = b[i] || 0; if (x !== y) return x - y; } return 0; }
  function best7(cards) { if (cards.length <= 5) return eval5(cards.concat([]).slice(0, 5)); var b = null; var n = cards.length; var idx = C.range(n); (function rec(start, pick) { if (pick.length === 5) { var e = eval5(pick.map(function (k) { return cards[k]; })); if (!b || cmp(e, b) > 0) b = e; return; } for (var k = start; k < n; k++) { pick.push(k); rec(k + 1, pick); pick.pop(); } })(0, []); void idx; return b; }
  /* ---------- game flow ---------- */
  function alive(s) { return C.range(s.n).filter(function (p) { return s.chips[p] > 0; }); }
  function nextFrom(s, p, pred) { for (var k = 1; k <= s.n; k++) { var q = (p + k) % s.n; if (pred(q)) return q; } return -1; }
  function blinds(s) { var bb = 20 * Math.pow(2, Math.floor(s.handNo / 8)); return [bb / 2, bb]; }
  function post(s, p, amt) { var a = Math.min(amt, s.chips[p]); s.chips[p] -= a; s.bet[p] += a; s.total[p] += a; if (!s.chips[p]) s.allin[p] = true; }
  function canAct(s, q) { return !s.folded[q] && !s.allin[q]; }
  function order(s, from) { var o = []; for (var k = 1; k <= s.n; k++) { var q = (from + k) % s.n; if (canAct(s, q)) o.push(q); } return o; }
  function startHand(s) {
    var al = alive(s);
    if (al.length <= 1 || s.handNo >= MAXH) { var m = Math.max.apply(null, s.chips); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.chips[q] === m; }); return; }
    s.dealer = nextFrom(s, s.dealer, function (q) { return s.chips[q] > 0; });
    s.deck = C.deck(); s.board = []; s.street = 0;
    s.hole = C.range(s.n).map(function () { return []; }); s.bet = new Array(s.n).fill(0); s.total = new Array(s.n).fill(0);
    s.folded = C.range(s.n).map(function (q) { return s.chips[q] <= 0; }); s.allin = new Array(s.n).fill(false);
    al.forEach(function (q) { s.hole[q] = [s.deck.pop(), s.deck.pop()]; });
    var b = blinds(s), sb, bb;
    if (al.length === 2) { sb = s.dealer; bb = nextFrom(s, sb, function (q) { return !s.folded[q]; }); }
    else { sb = nextFrom(s, s.dealer, function (q) { return !s.folded[q]; }); bb = nextFrom(s, sb, function (q) { return !s.folded[q]; }); }
    post(s, sb, b[0]); post(s, bb, b[1]); s.sb = sb; s.bbSeat = bb;
    s.curBet = Math.max.apply(null, s.bet); s.minRaise = b[1];
    s.toAct = order(s, bb);
    // big blind keeps the option even if everyone just calls
    s.turn = s.toAct.length ? s.toAct[0] : -1;
    if (!s.toAct.length || (s.toAct.length === 1 && s.bet[s.toAct[0]] >= s.curBet)) { s.toAct = []; endStreet(s); }
  }
  function setup(n) { var s = { n: n, chips: new Array(n).fill(START), dealer: n - 1, handNo: 0, over: false, winners: [], last: null }; startHand(s); return s; }
  function pot(s) { return s.total.reduce(function (a, b) { return a + b; }, 0); }
  function inHand(s) { return C.range(s.n).filter(function (q) { return !s.folded[q]; }); }
  function endStreet(s) {
    for (;;) {
      s.bet = new Array(s.n).fill(0); s.curBet = 0; s.minRaise = blinds(s)[1];
      if (s.street === 3) return showdown(s);
      s.street++;
      s.deck.pop();
      if (s.street === 1) s.board.push(s.deck.pop(), s.deck.pop(), s.deck.pop()); else s.board.push(s.deck.pop());
      var o = order(s, s.dealer);
      if (o.length >= 2) { s.toAct = o; s.turn = o[0]; return; }
    }
  }
  function award(s, winners, amt, info) {
    var share = Math.floor(amt / winners.length), rem = amt - share * winners.length;
    winners.forEach(function (w, i) { s.chips[w] += share + (i === 0 ? rem : 0); info.push({ p: w, amt: share + (i === 0 ? rem : 0) }); });
  }
  function showdown(s) {
    var live = inHand(s), info = [], contrib = s.total.slice(), scores = {};
    live.forEach(function (q) { scores[q] = best7(s.hole[q].concat(s.board)); });
    while (contrib.some(function (c) { return c > 0; })) {
      var lv = live.filter(function (q) { return contrib[q] > 0; });
      if (!lv.length) { var rest = contrib.reduce(function (a, b) { return a + b; }, 0); var bestQ = live.slice().sort(function (a, b) { return cmp(scores[b], scores[a]); }); award(s, [bestQ[0]], rest, info); break; }
      var m = Math.min.apply(null, lv.map(function (q) { return contrib[q]; })), potAmt = 0;
      contrib = contrib.map(function (c) { var t = Math.min(c, m); potAmt += t; return c - t; });
      var top = null, ws = [];
      lv.forEach(function (q) { var c = top ? cmp(scores[q], top) : 1; if (c > 0) { top = scores[q]; ws = [q]; } else if (c === 0) ws.push(q); });
      award(s, ws, potAmt, info);
    }
    finish(s, info, true, scores);
  }
  function finish(s, info, shown, scores) {
    var merged = {}; info.forEach(function (x) { merged[x.p] = (merged[x.p] || 0) + x.amt; });
    s.last = { board: s.board.slice(), shown: shown ? inHand(s).map(function (q) { return { p: q, cards: s.hole[q], cat: scores[q][0] }; }) : [], won: Object.keys(merged).map(function (p) { return { p: +p, amt: merged[p], cat: shown ? scores[p][0] : -1 }; }) };
    var w = s.last.won[0]; s.msg = w ? { k: shown ? 'wonShow' : 'wonFold', p: w.p, v: { n: w.amt, h: shown ? HN[C.lang] ? HN[C.lang][w.cat] : HN.en[w.cat] : '' } } : null;
    s.handNo++; s.toAct = []; s.turn = -1;
    startHand(s);
  }
  function afterAction(s, p) {
    s.toAct = s.toAct.filter(function (q) { return q !== p && canAct(s, q); });
    var live = inHand(s);
    if (live.length === 1) { var amt = pot(s), info = []; award(s, live, amt, info); return finish(s, info, false, {}); }
    if (!s.toAct.length) return endStreet(s);
    s.turn = s.toAct[0];
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    var toCall = s.curBet - s.bet[p];
    if (a.k === 'fold') { s.folded[p] = true; }
    else if (a.k === 'check') { if (toCall > 0) return false; }
    else if (a.k === 'call') { if (toCall <= 0) return false; post(s, p, toCall); }
    else if (a.k === 'raise') {
      var X = a.to; if (typeof X !== 'number' || X !== Math.floor(X) || X <= s.curBet || X - s.curBet < s.minRaise || X - s.bet[p] >= s.chips[p]) return false;
      post(s, p, X - s.bet[p]); s.minRaise = X - s.curBet; s.curBet = X; s.toAct = order(s, p);
    } else if (a.k === 'allin') {
      if (s.chips[p] <= 0) return false;
      post(s, p, s.chips[p]);
      if (s.bet[p] > s.curBet) { if (s.bet[p] - s.curBet >= s.minRaise) s.minRaise = s.bet[p] - s.curBet; s.curBet = s.bet[p]; s.toAct = order(s, p); }
    } else return false;
    s.msg = { k: 'a_' + a.k, p: p, v: { n: a.k === 'raise' ? a.to : a.k === 'allin' ? s.bet[p] : toCall } };
    afterAction(s, p);
    return true;
  }
  function moves(s, p) {
    var toCall = s.curBet - s.bet[p], o = [];
    if (toCall > 0) { o.push({ k: 'fold' }); if (s.chips[p] > toCall) o.push({ k: 'call' }); } else o.push({ k: 'check' });
    var minTo = s.curBet + s.minRaise; if (minTo - s.bet[p] < s.chips[p]) o.push({ k: 'raise', to: minTo });
    if (Math.random() < 0.15 || !o.length) o.push({ k: 'allin' });
    if (toCall > 0 && s.chips[p] <= toCall) o.push({ k: 'allin' });
    return o;
  }
  function strength(s, p) {
    var hc = s.hole[p];
    if (!s.board.length) { var a = C.rank(hc[0]), b = C.rank(hc[1]), hi = Math.max(a, b), lo = Math.min(a, b); var v = (hi + lo) / 28 * 0.6; if (a === b) v = 0.55 + hi / 30; if (C.suit(hc[0]) === C.suit(hc[1])) v += 0.05; if (hi - lo === 1) v += 0.03; return Math.min(1, v); }
    var e = best7(hc.concat(s.board));
    return Math.min(1, e[0] / 6 + (e[1] || 0) / 60 + 0.1);
  }
  function bot(s, p) {
    var st = strength(s, p) + (Math.random() - 0.5) * 0.15, toCall = s.curBet - s.bet[p], P = pot(s), odds = toCall / (P + toCall || 1);
    var minTo = s.curBet + s.minRaise, canRaise = minTo - s.bet[p] < s.chips[p];
    if (st > 0.78 && canRaise) { var to = Math.max(minTo, s.curBet + Math.floor(P / 2)); to = Math.min(to, s.bet[p] + s.chips[p] - 1); if (to >= minTo) return { k: 'raise', to: to }; return { k: 'allin' }; }
    if (toCall <= 0) return { k: 'check' };
    if (st > odds + 0.12 || toCall <= blinds(s)[1] && st > 0.3) return s.chips[p] > toCall ? { k: 'call' } : { k: 'allin' };
    return { k: 'fold' };
  }
  var HN = {
    en: ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'],
    zh: ['高牌', '一对', '两对', '三条', '顺子', '同花', '葫芦', '四条', '同花顺'],
    hi: ['ऊँचा पत्ता', 'जोड़ी', 'दो जोड़ी', 'तीन एक जैसे', 'स्ट्रेट', 'फ़्लश', 'फ़ुल हाउस', 'चार एक जैसे', 'स्ट्रेट फ़्लश'],
    es: ['Carta alta', 'Pareja', 'Doble pareja', 'Trío', 'Escalera', 'Color', 'Full', 'Póker', 'Escalera de color'],
    de: ['Höchste Karte', 'Paar', 'Zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush']
  };
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me, hn = HN[C.lang] || HN.en;
    var opp = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i ? ' on' : ''), style: { '--pc': ui.color(i), opacity: s.folded[i] ? 0.45 : 1 } },
      h('b', { text: (i === s.dealer ? 'Ⓓ ' : '') + ui.name(i) }), h('div', { text: s.chips[i] > 0 || s.total[i] ? '🪙 ' + s.chips[i] : '💀' }), h('div', { class: 'note', text: s.folded[i] ? ui.t('folded') : s.allin[i] ? 'ALL-IN ' + s.total[i] : s.bet[i] ? '↳ ' + s.bet[i] : '' })));
    el.appendChild(opp);
    var tb = h('div', { class: 'table' }, h('p', { class: 'note', text: ui.t('hand', { n: s.handNo + 1 }) + ' · ' + ui.t('blinds', { a: blinds(s)[0], b: blinds(s)[1] }) }),
      h('div', { class: 'pile' }, C.range(5).map(function (k) { return s.board[k] != null ? C.card(s.board[k]) : h('div', { class: 'slot', style: { borderColor: 'rgba(255,255,255,.3)' } }); })),
      h('p', { class: 'big-num', text: '🪙 ' + pot(s) }));
    if (s.last) {
      var L = s.last;
      tb.appendChild(h('details', { class: 'reveal' }, h('summary', { text: ui.t('lastHand') + ': ' + L.won.map(function (w) { return ui.name(w.p) + ' +' + w.amt + (w.cat >= 0 ? ' (' + hn[w.cat] + ')' : ''); }).join(', ') }),
        h('div', { class: 'brow' }, L.board.map(function (c) { return C.card(c, { small: true }); })),
        L.shown.map(function (x) { return h('div', { class: 'brow' }, h('small', { text: ui.name(x.p) + ' – ' + hn[x.cat] }), x.cards.map(function (c) { return C.card(c, { small: true }); })); })));
    }
    el.appendChild(tb);
    if (me < 0 || !s.hole[me] || !s.hole[me].length) return;
    var info = s.folded[me] ? ui.t('folded') : (s.board.length >= 3 ? hn[best7(s.hole[me].concat(s.board))[0]] : '');
    el.appendChild(h('div', { class: 'brow' }, h('div', { class: 'hand' }, s.hole[me].map(function (c) { return C.card(c, { cls: 'bigc' }); })), h('div', null, h('div', { text: (me === s.dealer ? 'Ⓓ ' : '') + '🪙 ' + s.chips[me] }), h('div', { class: 'note', text: info + (s.bet[me] ? ' · ↳ ' + s.bet[me] : '') }))));
    if (!mine) return;
    var toCall = s.curBet - s.bet[me], minTo = s.curBet + s.minRaise, maxTo = s.bet[me] + s.chips[me];
    if (mem.to == null || mem.to < minTo || mem.to > maxTo) mem.to = Math.min(minTo, maxTo);
    var row = C.row(C.btn(ui.t('fold'), function () { act({ k: 'fold' }); }),
      toCall > 0 ? C.btn(s.chips[me] > toCall ? ui.t('call', { n: toCall }) : 'ALL-IN ' + s.chips[me], function () { act(s.chips[me] > toCall ? { k: 'call' } : { k: 'allin' }); }, 'primary') : C.btn(ui.t('check'), function () { act({ k: 'check' }); }, 'primary'));
    el.appendChild(row);
    if (maxTo > s.curBet && s.chips[me] > toCall) {
      var step = blinds(s)[1], P = pot(s);
      function set(v) { mem.to = Math.max(Math.min(minTo, maxTo), Math.min(maxTo, Math.round(v))); view(el, s, me, act, ui); }
      el.appendChild(h('div', { class: 'panel center' },
        h('div', { class: 'brow' }, C.btn('−', function () { set(mem.to - step); }, 'sm'), h('b', { class: 'big-num', text: mem.to }), C.btn('+', function () { set(mem.to + step); }, 'sm')),
        h('div', { class: 'brow' }, C.btn('Min', function () { set(minTo); }, 'sm'), C.btn('½', function () { set(s.curBet + P / 2); }, 'sm'), C.btn(ui.t('potBtn'), function () { set(s.curBet + P); }, 'sm'), C.btn('All-in', function () { set(maxTo); }, 'sm')),
        C.btn(mem.to >= maxTo ? 'ALL-IN ' + maxTo : ui.t('raiseTo', { n: mem.to }), function () { var to = mem.to; mem.to = null; act(to >= maxTo ? { k: 'allin' } : { k: 'raise', to: to }); }, 'primary', mem.to < minTo && mem.to < maxTo)));
    }
  }
  C.register({
    id: 'holdem', min: 2, max: 8, hidden: true, setup: setup, active: function (s) { return s.over || s.turn < 0 ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view, testLimit: 20000,
    info: function (s, i) { return s.chips[i] > 0 || s.total[i] ? '🪙 ' + s.chips[i] : '💀'; },
    s: {
      en: { folded: 'Folded', hand: 'Hand {n}', blinds: 'Blinds {a}/{b}', lastHand: 'Last hand', fold: 'Fold', check: 'Check', call: 'Call {n}', raiseTo: 'Raise to {n}', potBtn: 'Pot', a_fold: '{name} folds.', a_check: '{name} checks.', a_call: '{name} calls {n}.', a_raise: '{name} raises to {n}.', a_allin: '{name} is ALL-IN ({n})!', wonShow: '{name} wins {n} with {h}.', wonFold: '{name} wins {n} – everyone else folded.' },
      zh: { folded: '已弃牌', hand: '第 {n} 手', blinds: '盲注 {a}/{b}', lastHand: '上一手', fold: '弃牌', check: '过牌', call: '跟注 {n}', raiseTo: '加注到 {n}', potBtn: '底池', a_fold: '{name} 弃牌。', a_check: '{name} 过牌。', a_call: '{name} 跟注 {n}。', a_raise: '{name} 加注到 {n}。', a_allin: '{name} 全下（{n}）！', wonShow: '{name} 以{h}赢得 {n}。', wonFold: '{name} 赢得 {n}——其他人都弃牌了。' },
      hi: { folded: 'फ़ोल्ड', hand: 'हाथ {n}', blinds: 'ब्लाइंड {a}/{b}', lastHand: 'पिछला हाथ', fold: 'फ़ोल्ड', check: 'चेक', call: 'कॉल {n}', raiseTo: '{n} तक रेज़', potBtn: 'पॉट', a_fold: '{name} ने फ़ोल्ड किया।', a_check: '{name} ने चेक किया।', a_call: '{name} ने {n} कॉल किया।', a_raise: '{name} ने {n} तक बढ़ाया।', a_allin: '{name} ऑल-इन ({n})!', wonShow: '{name} ने {h} से {n} जीते।', wonFold: '{name} ने {n} जीते – बाकी सबने फ़ोल्ड किया।' },
      es: { folded: 'Retirado', hand: 'Mano {n}', blinds: 'Ciegas {a}/{b}', lastHand: 'Última mano', fold: 'Retirarse', check: 'Pasar', call: 'Igualar {n}', raiseTo: 'Subir a {n}', potBtn: 'Bote', a_fold: '{name} se retira.', a_check: '{name} pasa.', a_call: '{name} iguala {n}.', a_raise: '{name} sube a {n}.', a_allin: '¡{name} va ALL-IN ({n})!', wonShow: '{name} gana {n} con {h}.', wonFold: '{name} gana {n}: todos se retiraron.' },
      de: { folded: 'Ausgestiegen', hand: 'Hand {n}', blinds: 'Blinds {a}/{b}', lastHand: 'Letzte Hand', fold: 'Passen', check: 'Schieben', call: 'Mitgehen {n}', raiseTo: 'Erhöhen auf {n}', potBtn: 'Pot', a_fold: '{name} passt.', a_check: '{name} schiebt.', a_call: '{name} geht mit ({n}).', a_raise: '{name} erhöht auf {n}.', a_allin: '{name} geht ALL-IN ({n})!', wonShow: '{name} gewinnt {n} mit {h}.', wonFold: '{name} gewinnt {n} – alle anderen sind ausgestiegen.' }
    },
    rules: {
      en: 'Play chips only – no real money. Everyone starts with 1000. Each player gets two secret cards; five shared cards come in three steps (flop 3, turn 1, river 1).\nIn each betting round you can fold, check (if nothing is to pay), call the current bet, raise, or go all-in. The two players after the dealer post the blinds; blinds double every 8 hands.\nAt the showdown the best five-card hand from your two cards and the board wins the pot (side pots are handled automatically). Last player with chips wins, or the most chips after 40 hands.',
      zh: '只用游戏筹码——不涉及真钱。每人起始 1000。每人两张底牌；五张公共牌分三次发出（翻牌 3 张、转牌 1 张、河牌 1 张）。\n每轮下注时可以弃牌、过牌（无需付钱时）、跟注、加注或全下。庄家之后的两位下盲注，每 8 手盲注翻倍。\n摊牌时，用两张底牌和公共牌组成的最好五张牌赢得底池（边池自动处理）。最后还有筹码的人获胜，或 40 手后筹码最多者获胜。',
      hi: 'सिर्फ़ गेम चिप्स – कोई असली पैसा नहीं। सब 1000 से शुरू करते हैं। हर खिलाड़ी को दो गुप्त पत्ते; पाँच साझा पत्ते तीन बार में आते हैं (फ़्लॉप 3, टर्न 1, रिवर 1)।\nहर दाँव राउंड में आप फ़ोल्ड, चेक (जब कुछ देना न हो), कॉल, रेज़ या ऑल-इन कर सकते हैं। डीलर के बाद के दो खिलाड़ी ब्लाइंड देते हैं; हर 8 हाथ में ब्लाइंड दोगुने।\nशोडाउन पर अपने दो और बोर्ड के पत्तों से बना सबसे अच्छा पाँच पत्तों का हाथ पॉट जीतता है (साइड पॉट अपने आप)। आख़िर तक चिप्स वाला जीतता है, या 40 हाथ बाद सबसे ज़्यादा चिप्स।',
      es: 'Solo fichas de juego, sin dinero real. Todos empiezan con 1000. Cada jugador recibe dos cartas secretas; las cinco comunes salen en tres pasos (flop 3, turn 1, river 1).\nEn cada ronda de apuestas puedes retirarte, pasar (si no hay nada que pagar), igualar, subir o ir all-in. Los dos jugadores tras el repartidor ponen las ciegas, que se doblan cada 8 manos.\nEn el showdown gana el bote la mejor mano de cinco cartas con tus dos cartas y la mesa (los botes secundarios se calculan solos). Gana el último con fichas o quien más tenga tras 40 manos.',
      de: 'Nur Spielchips – kein echtes Geld. Jeder startet mit 1000. Jeder bekommt zwei geheime Karten; fünf Gemeinschaftskarten kommen in drei Schritten (Flop 3, Turn 1, River 1).\nIn jeder Setzrunde kannst du passen, schieben (wenn nichts zu zahlen ist), mitgehen, erhöhen oder all-in gehen. Die zwei Spieler nach dem Dealer setzen die Blinds; die verdoppeln sich alle 8 Hände.\nBeim Showdown gewinnt die beste Fünf-Karten-Hand aus deinen zwei Karten und dem Board den Pot (Side-Pots automatisch). Wer zuletzt Chips hat, gewinnt – oder die meisten Chips nach 40 Händen.'
    }
  });
})();
