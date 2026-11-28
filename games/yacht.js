/* Yacht Dice — 5 dice, 3 rolls, 13 boxes, upper bonus 35 at 63+. */
(function () {
  var C = CrbG, h = C.h;
  var CATS = ['1', '2', '3', '4', '5', '6', 'tk', 'fk', 'fh', 'ss', 'ls', 'ch', 'y'];
  function cnt(d) { var c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(function (v) { c[v]++; }); return c; }
  function sum(d) { return d.reduce(function (a, b) { return a + b; }, 0); }
  function straight(d, len) { var u = cnt(d), run = 0, best = 0; for (var v = 1; v <= 6; v++) { run = u[v] ? run + 1 : 0; best = Math.max(best, run); } return best >= len; }
  function val(cat, d) {
    var c = cnt(d);
    if (/^[1-6]$/.test(cat)) return c[+cat] * +cat;
    if (cat === 'tk') return c.some(function (x) { return x >= 3; }) ? sum(d) : 0;
    if (cat === 'fk') return c.some(function (x) { return x >= 4; }) ? sum(d) : 0;
    if (cat === 'fh') return (c.indexOf(3) > 0 && c.indexOf(2) > 0) || c.indexOf(5) > 0 ? 25 : 0;
    if (cat === 'ss') return straight(d, 4) ? 30 : 0;
    if (cat === 'ls') return straight(d, 5) ? 40 : 0;
    if (cat === 'ch') return sum(d);
    if (cat === 'y') return c.indexOf(5) > 0 ? 50 : 0;
    return 0;
  }
  function total(card) { var up = 0, low = 0; CATS.forEach(function (k, i) { if (card[k] != null) { if (i < 6) up += card[k]; else low += card[k]; } }); return up + low + (up >= 63 ? 35 : 0); }
  function upper(card) { var up = 0; for (var i = 0; i < 6; i++) if (card[CATS[i]] != null) up += card[CATS[i]]; return up; }
  function setup(n) { return { n: n, cards: C.range(n).map(function () { return {}; }), turn: 0, dice: [0, 0, 0, 0, 0], held: [false, false, false, false, false], rolls: 0, over: false, winners: [] }; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'roll') {
      if (s.rolls >= 3) return false;
      var held = Array.isArray(a.held) && s.rolls ? a.held : [false, false, false, false, false];
      s.held = held.map(Boolean).slice(0, 5);
      s.dice = s.dice.map(function (v, i) { return s.held[i] ? v : C.d6(); }); s.rolls++; return true;
    }
    if (a.k === 'score') {
      if (!s.rolls || CATS.indexOf(a.cat) < 0 || s.cards[p][a.cat] != null) return false;
      var v = val(a.cat, s.dice); s.cards[p][a.cat] = v;
      s.msg = { k: 'scored', p: p, v: { n: v, c: label(a.cat) } };
      s.rolls = 0; s.held = [false, false, false, false, false]; s.dice = [0, 0, 0, 0, 0];
      s.turn = (p + 1) % s.n;
      if (s.cards.every(function (c) { return CATS.every(function (k) { return c[k] != null; }); })) {
        var t = s.cards.map(total), b = Math.max.apply(null, t); s.over = true; s.winners = C.range(s.n).filter(function (q) { return t[q] === b; });
      }
      return true;
    }
    return false;
  }
  var LAB = {};
  function label(k) { return LAB[k] || k; }
  function moves(s, p) {
    var out = [];
    if (s.rolls < 3) out.push({ k: 'roll', held: s.dice.map(function () { return Math.random() < 0.4; }) });
    if (s.rolls) CATS.forEach(function (k) { if (s.cards[p][k] == null) out.push({ k: 'score', cat: k }); });
    return out;
  }
  function bot(s, p) {
    var card = s.cards[p];
    if (!s.rolls) return { k: 'roll' };
    var open = CATS.filter(function (k) { return card[k] == null; });
    var best = null, bv = -1;
    open.forEach(function (k) { var v = val(k, s.dice), w = v; if (/^[1-6]$/.test(k)) w = v - (+k) * 3 + 2; if (k === 'ch') w = v - 22; if (k === 'y' && v) w = 100; if ((k === 'ls' || k === 'fh' || k === 'ss') && v) w = v + 5; if (w > bv) { bv = w; best = k; } });
    if (s.rolls < 3 && bv < 25) { // hold the most common face
      var c = cnt(s.dice), face = 0, m = 0; for (var f = 6; f >= 1; f--) if (c[f] > m) { m = c[f]; face = f; }
      if (straight(s.dice, 4) && card.ls == null) { var seen = {}; return { k: 'roll', held: s.dice.map(function (v) { var keep = !seen[v]; seen[v] = 1; return keep && (v >= 2 && v <= 5 || straight(s.dice, 4)); }) }; }
      return { k: 'roll', held: s.dice.map(function (v) { return v === face; }) };
    }
    if (bv <= 0) { var dump = ['y', '1', 'ls', '2', 'fk', 'ss', '3', 'fh'].filter(function (k) { return card[k] == null; })[0] || open[0]; return { k: 'score', cat: dump }; }
    return { k: 'score', cat: best };
  }
  function view(el, s, me, act, ui) {
    CATS.forEach(function (k) { LAB[k] = /^[1-6]$/.test(k) ? k : ui.t(k); });
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    if (mem.key !== s.rolls + ':' + s.turn) { mem.held = s.held.slice(); mem.key = s.rolls + ':' + s.turn; }
    el.appendChild(h('div', { class: 'dice' }, s.dice.map(function (v, i) { return C.die(v || null, { held: s.rolls && mem.held[i], onclick: mine && s.rolls && s.rolls < 3 ? function () { mem.held[i] = !mem.held[i]; view(el, s, me, act, ui); } : null }); })));
    if (mine) el.appendChild(C.row(C.btn('🎲 ' + ui.t('roll') + ' (' + (3 - s.rolls) + ')', function () { act({ k: 'roll', held: mem.held }); }, 'primary', s.rolls >= 3), h('span', { class: 'note', text: s.rolls ? ui.t('hint') : '' })));
    var tbl = h('table', { class: 'scoretbl' }), head = h('tr', null, h('th', { text: '' }));
    for (var i = 0; i < s.n; i++) head.appendChild(h('th', { style: { color: ui.color(i) }, text: ui.name(i).slice(0, 8) }));
    tbl.appendChild(head);
    CATS.forEach(function (k, ci) {
      var tr = h('tr', null, h('td', { text: label(k), style: { textAlign: 'left' } }));
      for (var q = 0; q < s.n; q++) (function (q) {
        var v = s.cards[q][k], can = mine && q === me && s.rolls && v == null;
        var td = h('td', { class: can ? 'pick' : '', text: v != null ? v : can ? '+' + val(k, s.dice) : '' });
        if (can) td.onclick = function () { act({ k: 'score', cat: k }); };
        tr.appendChild(td);
      })(q);
      tbl.appendChild(tr);
      if (ci === 5) { var bt = h('tr', null, h('td', { text: ui.t('bonus'), style: { textAlign: 'left' } })); for (var q2 = 0; q2 < s.n; q2++) bt.appendChild(h('td', { text: upper(s.cards[q2]) >= 63 ? 35 : upper(s.cards[q2]) + '/63' })); tbl.appendChild(bt); }
    });
    var tt = h('tr', null, h('th', { text: ui.t('score') })); for (var q3 = 0; q3 < s.n; q3++) tt.appendChild(h('th', { text: total(s.cards[q3]) })); tbl.appendChild(tt);
    el.appendChild(h('div', { style: { overflowX: 'auto', maxWidth: '100%' } }, tbl));
  }
  C.register({
    id: 'yacht', min: 1, max: 6, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return total(s.cards[i]); },
    s: {
      en: { tk: '3 of a kind', fk: '4 of a kind', fh: 'Full house', ss: 'Small straight', ls: 'Large straight', ch: 'Chance', y: 'Yacht', bonus: 'Bonus', hint: 'Tap dice to hold them, or tap a + box to score.', scored: '{name} scored {n} for {c}.' },
      zh: { tk: '三条', fk: '四条', fh: '葫芦', ss: '小顺', ls: '大顺', ch: '全选', y: '快艇', bonus: '奖励', hint: '点击骰子保留，或点击 + 格子计分。', scored: '{name} 在“{c}”得 {n} 分。' },
      hi: { tk: '3 एक जैसे', fk: '4 एक जैसे', fh: 'फ़ुल हाउस', ss: 'छोटा क्रम', ls: 'बड़ा क्रम', ch: 'चांस', y: 'याट', bonus: 'बोनस', hint: 'पासे रखने के लिए टैप करें, या अंक के लिए + खाना टैप करें।', scored: '{name} ने {c} में {n} अंक लिए।' },
      es: { tk: 'Trío', fk: 'Póker', fh: 'Full', ss: 'Escalera corta', ls: 'Escalera larga', ch: 'Suerte', y: 'Yate', bonus: 'Bono', hint: 'Toca dados para guardarlos o una casilla + para anotar.', scored: '{name} anotó {n} en {c}.' },
      de: { tk: 'Dreierpasch', fk: 'Viererpasch', fh: 'Full House', ss: 'Kleine Straße', ls: 'Große Straße', ch: 'Chance', y: 'Yacht', bonus: 'Bonus', hint: 'Tipp Würfel an, um sie zu halten, oder ein +-Feld zum Eintragen.', scored: '{name} trägt {n} bei {c} ein.' }
    },
    rules: {
      en: 'On your turn roll five dice up to three times; between rolls you may hold any dice. Then you must fill one empty box on your score card.\nUpper boxes 1–6 count those faces (63+ in total gives a 35 bonus). 3/4 of a kind and Chance: sum of all dice. Full house 25, small straight (4 in a row) 30, large straight (5) 40, Yacht (5 the same) 50. A box that doesn’t fit scores 0.\nAfter 13 turns each, the highest total wins.',
      zh: '轮到你时，最多掷五颗骰子三次，中间可以保留任意骰子。然后必须在计分卡上填一个空格。\n上半部 1–6 计对应点数之和（合计 63 以上奖励 35）。三条、四条和全选：所有骰子之和。葫芦 25，小顺（4 连）30，大顺（5 连）40，快艇（5 个相同）50。不符合条件的格子记 0。\n每人 13 回合后总分最高者获胜。',
      hi: 'अपनी बारी पर पाँच पासे तीन बार तक फेंकें; बीच में कोई भी पासे रख सकते हैं। फिर स्कोर कार्ड का एक ख़ाली खाना भरना ज़रूरी है।\nऊपर के खाने 1–6 उन अंकों का जोड़ हैं (कुल 63+ पर 35 बोनस)। 3/4 एक जैसे और चांस: सारे पासों का जोड़। फ़ुल हाउस 25, छोटा क्रम (4 लगातार) 30, बड़ा क्रम (5) 40, याट (5 एक जैसे) 50। मेल न खाए तो 0।\nसबके 13 बारी के बाद सबसे ज़्यादा कुल वाला जीतता है।',
      es: 'En tu turno tira cinco dados hasta tres veces; entre tiradas puedes guardar los que quieras. Después debes rellenar una casilla vacía de tu hoja.\nLas casillas 1–6 suman esos valores (63 o más dan un bono de 35). Trío, póker y suerte: suma de todos los dados. Full 25, escalera corta (4 seguidos) 30, larga (5) 40, yate (5 iguales) 50. Una casilla que no encaje vale 0.\nTras 13 turnos cada uno, gana el total más alto.',
      de: 'In deinem Zug wirfst du fünf Würfel bis zu dreimal und darfst dazwischen beliebige Würfel halten. Dann musst du ein freies Feld auf deinem Block ausfüllen.\nOben zählen 1–6 diese Augen (ab 63 gibt es 35 Bonus). Dreier-/Viererpasch und Chance: Summe aller Würfel. Full House 25, kleine Straße (4 in Folge) 30, große Straße (5) 40, Yacht (5 gleiche) 50. Passt es nicht, gibt es 0.\nNach je 13 Zügen gewinnt die höchste Summe.'
    }
  });
})();
