/* Farkle — 6 dice. 1 = 100, 5 = 50, three of a kind = face × 100 (1s = 1000), straight 1–6 = 1500, three pairs = 750. First to 5000. */
(function () {
  var C = CrbG, h = C.h, GOAL = 5000;
  function score(vals) { // score of exactly these dice (all must count), or 0 if some don't
    if (!vals.length) return 0;
    var c = [0, 0, 0, 0, 0, 0, 0]; vals.forEach(function (v) { c[v]++; });
    if (vals.length === 6 && c.slice(1).every(function (x) { return x === 1; })) return 1500;
    if (vals.length === 6 && c.filter(function (x) { return x === 2; }).length === 3) return 750;
    var pts = 0;
    for (var f = 1; f <= 6; f++) {
      var n = c[f];
      if (n >= 3) { var base = f === 1 ? 1000 : f * 100; pts += base * Math.pow(2, n - 3); n = 0; }
      if (f === 1) pts += n * 100; else if (f === 5) pts += n * 50; else if (n > 0) return 0;
    }
    return pts;
  }
  function anyScore(vals) { // can something be kept?
    var c = [0, 0, 0, 0, 0, 0, 0]; vals.forEach(function (v) { c[v]++; });
    return c[1] > 0 || c[5] > 0 || c.some(function (x) { return x >= 3; }) || score(vals) > 0;
  }
  function setup(n) { return { n: n, score: new Array(n).fill(0), turn: 0, dice: [], run: 0, free: 6, rolled: false, kept: false, over: false, winners: [], last: null }; }
  function roll(s) { s.dice = C.range(s.free).map(C.d6); s.rolled = true; s.kept = false; }
  function endTurn(s, bank) {
    var p = s.turn;
    if (bank) s.score[p] += s.run;
    if (s.last != null && s.last === p) { // final round reached its end
    }
    s.run = 0; s.free = 6; s.dice = []; s.rolled = false; s.kept = false;
    if (s.final >= 0) {
      s.turn = (p + 1) % s.n;
      if (s.turn === s.final) { var b = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === b; }); }
      return;
    }
    if (s.score[p] >= GOAL) { s.final = p; s.msg = { k: 'final', p: p }; }
    s.turn = (p + 1) % s.n;
    if (s.final >= 0 && s.turn === s.final) { s.over = true; s.winners = [p]; }
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (s.final == null) s.final = -1;
    if (a.k === 'roll') {
      if (s.rolled && !s.kept) return false;
      roll(s);
      if (!anyScore(s.dice)) { s.msg = { k: 'farkle', p: p, v: { n: s.run } }; s.farkled = s.dice.slice(); endTurn(s, false); }
      else { s.msg = null; s.farkled = null; }
      return true;
    }
    if (a.k === 'keep') {
      if (!s.rolled || !Array.isArray(a.idx) || !a.idx.length) return false;
      var used = {}, vals = [];
      for (var i = 0; i < a.idx.length; i++) { var k = a.idx[i]; if (k < 0 || k >= s.dice.length || used[k]) return false; used[k] = 1; vals.push(s.dice[k]); }
      var pts = score(vals); if (!pts) return false;
      s.run += pts; s.free -= vals.length; if (s.free === 0) s.free = 6; // hot dice
      s.dice = s.dice.filter(function (_, j) { return !used[j]; }); s.kept = true;
      if (a.bank) endTurn(s, true);
      return true;
    }
    return false;
  }
  function bestKeep(dice) { // greedy: biggest scoring subset
    var best = null, bv = 0, n = dice.length;
    for (var m = 1; m < (1 << n); m++) { var idx = [], vals = []; for (var i = 0; i < n; i++) if (m & (1 << i)) { idx.push(i); vals.push(dice[i]); } var v = score(vals); if (v > bv || (v === bv && best && idx.length < best.length)) { bv = v; best = idx; } }
    return best ? { idx: best, v: bv } : null;
  }
  function moves(s, p) {
    if (!s.rolled || (s.kept && !s.dice.length)) return [{ k: 'roll' }];
    var out = [];
    if (s.kept) out.push({ k: 'roll' });
    var b = bestKeep(s.dice); if (b) { out.push({ k: 'keep', idx: b.idx }); out.push({ k: 'keep', idx: b.idx, bank: true }); }
    s.dice.forEach(function (v, i) { if (v === 1 || v === 5) { out.push({ k: 'keep', idx: [i] }); } });
    return out;
  }
  function bot(s, p) {
    if (!s.rolled || (s.kept && !s.dice.length)) return { k: 'roll' };
    if (s.kept) return null;
    var b = bestKeep(s.dice); if (!b) return null;
    var after = s.run + b.v, freeAfter = s.free - b.idx.length === 0 ? 6 : s.free - b.idx.length;
    var bank = (after >= 350 && freeAfter <= 2) || (after >= 600 && freeAfter <= 3) || after >= 1000 || s.score[p] + after >= GOAL;
    if (s.final >= 0) bank = s.score[p] + after > Math.max.apply(null, s.score);
    return { k: 'keep', idx: b.idx, bank: bank };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    mem.sel = (mem.sel || []).filter(function (i) { return i < s.dice.length; });
    if (!s.rolled || mem.seq !== s.dice.join('') + s.run) { mem.sel = []; mem.seq = s.dice.join('') + s.run; }
    var selVals = mem.sel.map(function (i) { return s.dice[i]; }), selPts = score(selVals);
    var show = s.dice.length ? s.dice : (s.farkled || []);
    el.appendChild(h('div', { class: 'panel center' }, h('p', { class: 'note', text: ui.t('turnTotal') }), h('div', { class: 'big-num', text: s.run + (selPts ? ' + ' + selPts : '') })));
    el.appendChild(h('div', { class: 'dice' }, show.length ? show.map(function (v, i) { return C.die(v, { held: mem.sel.indexOf(i) >= 0, onclick: mine && s.dice.length && !s.kept ? function () { var k = mem.sel.indexOf(i); if (k >= 0) mem.sel.splice(k, 1); else mem.sel.push(i); view(el, s, me, act, ui); } : null }); }) : C.range(6).map(function () { return C.die(null); })));
    if (mine) {
      var row = C.row();
      if (!s.rolled || s.kept) row.appendChild(C.btn('🎲 ' + ui.t('roll') + ' (' + s.free + ')', function () { act({ k: 'roll' }); }, 'primary'));
      if (s.rolled && !s.kept) {
        row.appendChild(C.btn(ui.t('keepRoll'), function () { var idx = mem.sel; mem.sel = []; act({ k: 'keep', idx: idx }); }, 'primary', !selPts));
        row.appendChild(C.btn('🏦 ' + ui.t('keepBank', { n: s.run + selPts }), function () { var idx = mem.sel; mem.sel = []; act({ k: 'keep', idx: idx, bank: true }); }, '', !selPts));
      }
      el.appendChild(row);
      if (s.rolled && !s.kept) el.appendChild(h('p', { class: 'note center', text: selVals.length && !selPts ? ui.t('notScoring') : ui.t('pickDice') }));
    }
    el.appendChild(h('details', { class: 'panel' }, h('summary', { text: ui.t('table') }), h('p', { class: 'note', text: '⚀ = 100 · ⚄ = 50 · 3× = 100 × · 3×⚀ = 1000 · 4× = 2× · 1–6 = 1500 · 3 pairs = 750' })));
  }
  C.register({
    id: 'farkle', min: 2, max: 6, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view, testLimit: 8000,
    info: function (s, i) { return s.score[i]; },
    s: {
      en: { turnTotal: 'This turn', keepRoll: 'Keep & roll on', keepBank: 'Keep & bank {n}', pickDice: 'Tap scoring dice to keep them.', notScoring: 'Every kept die must score.', farkle: 'Farkle! {name} lost {n} points.', final: '{name} passed 5000 – everyone else gets one last turn!', table: 'Scoring' },
      zh: { turnTotal: '本回合', keepRoll: '保留并继续掷', keepBank: '保留并存入 {n}', pickDice: '点击得分的骰子来保留。', notScoring: '保留的每颗骰子都必须得分。', farkle: '爆了！{name} 失去 {n} 分。', final: '{name} 超过 5000——其他人各有最后一次机会！', table: '计分表' },
      hi: { turnTotal: 'इस बारी', keepRoll: 'रखें और फिर फेंकें', keepBank: 'रखें और {n} जमा करें', pickDice: 'अंक वाले पासे टैप करके रखें।', notScoring: 'रखा हर पासा अंक वाला होना चाहिए।', farkle: 'फ़ार्कल! {name} के {n} अंक गए।', final: '{name} 5000 पार – बाकी सबको एक आख़िरी बारी!', table: 'अंक तालिका' },
      es: { turnTotal: 'Este turno', keepRoll: 'Guardar y seguir', keepBank: 'Guardar y anotar {n}', pickDice: 'Toca los dados que puntúan para guardarlos.', notScoring: 'Cada dado guardado debe puntuar.', farkle: '¡Farkle! {name} perdió {n} puntos.', final: '¡{name} pasó de 5000: los demás tienen un último turno!', table: 'Puntuación' },
      de: { turnTotal: 'Dieser Zug', keepRoll: 'Behalten & weiter', keepBank: 'Behalten & {n} sichern', pickDice: 'Tipp Punktewürfel an, um sie zu behalten.', notScoring: 'Jeder behaltene Würfel muss punkten.', farkle: 'Niete! {name} verliert {n} Punkte.', final: '{name} hat 5000 überschritten – alle anderen haben noch einen Zug!', table: 'Wertung' }
    },
    rules: {
      en: 'Roll six dice. After each roll keep at least one scoring die: 1 = 100, 5 = 50, three of a kind = 100 × face (three 1s = 1000), each extra die of that kind doubles it, 1-2-3-4-5-6 = 1500, three pairs = 750.\nThen roll the rest again or bank your points. If a roll has nothing that scores, you lose everything from this turn (“Farkle”). If all six dice score, you may roll all six again.\nWhen someone reaches 5000, everyone else gets one last turn. Highest score wins.',
      zh: '掷六颗骰子。每次掷后至少保留一颗得分骰：1 = 100，5 = 50，三个相同 = 点数 × 100（三个 1 = 1000），每多一颗相同点数分数翻倍，1-2-3-4-5-6 = 1500，三对 = 750。\n然后继续掷剩下的骰子，或者把分数存入。若某次掷出的骰子没有任何得分，本回合分数全部作废（“爆了”）。六颗骰子都得分时，可以重新掷全部六颗。\n有人达到 5000 后，其他人各有最后一次机会。最高分获胜。',
      hi: 'छह पासे फेंकें। हर फेंक के बाद कम से कम एक अंक वाला पासा रखें: 1 = 100, 5 = 50, तीन एक जैसे = अंक × 100 (तीन 1 = 1000), हर अतिरिक्त एक जैसा पासा दोगुना करता है, 1-2-3-4-5-6 = 1500, तीन जोड़ी = 750।\nफिर बाकी पासे फेंकें या अंक जमा करें। अगर फेंक में कुछ भी अंक वाला न हो तो इस बारी के सारे अंक गए (“फ़ार्कल”)। छहों पासे अंक दें तो छहों फिर फेंक सकते हैं।\nकोई 5000 तक पहुँचे तो बाकी सबको एक आख़िरी बारी। सबसे ज़्यादा अंक जीतते हैं।',
      es: 'Tira seis dados. Tras cada tirada guarda al menos un dado que puntúe: 1 = 100, 5 = 50, trío = 100 × valor (tres 1 = 1000), cada dado extra igual lo duplica, 1-2-3-4-5-6 = 1500, tres parejas = 750.\nLuego vuelve a tirar el resto o anota los puntos. Si una tirada no puntúa nada, pierdes todo lo del turno (“Farkle”). Si los seis dados puntúan, puedes volver a tirar los seis.\nCuando alguien llega a 5000, los demás tienen un último turno. Gana la puntuación más alta.',
      de: 'Wirf sechs Würfel. Behalte nach jedem Wurf mindestens einen Punktewürfel: 1 = 100, 5 = 50, Drilling = Augenzahl × 100 (drei 1er = 1000), jeder weitere gleiche Würfel verdoppelt, 1-2-3-4-5-6 = 1500, drei Paare = 750.\nDann wirfst du den Rest erneut oder sicherst deine Punkte. Bringt ein Wurf gar nichts, ist alles aus diesem Zug weg („Niete“). Punkten alle sechs Würfel, darfst du wieder mit allen sechs werfen.\nErreicht jemand 5000, hat jeder andere noch einen Zug. Die höchste Punktzahl gewinnt.'
    }
  });
})();
