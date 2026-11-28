/* Ship, Captain and Crew — get 6, 5, 4 (in that order) in up to 3 rolls; the other two dice are your cargo. 5 rounds. */
(function () {
  var C = CrbG, h = C.h, ROUNDS = 5;
  function setup(n) { return { n: n, round: 0, turn: 0, total: new Array(n).fill(0), last: new Array(n).fill(null), dice: [], got: [], rolls: 0, over: false, winners: [] }; }
  function cargo(s) { return s.got.length === 3 ? s.dice.reduce(function (a, b) { return a + b; }, 0) : 0; }
  function lock(s) { [6, 5, 4].forEach(function (need) { if (s.got.indexOf(need) < 0 && s.got.length === [6, 5, 4].indexOf(need)) { var i = s.dice.indexOf(need); if (i >= 0) { s.dice.splice(i, 1); s.got.push(need); } } }); }
  function finish(s, p) {
    var c = cargo(s); s.last[p] = c; s.total[p] += c; s.msg = { k: s.got.length === 3 ? 'cargo' : 'sunk', p: p, v: { n: c } };
    s.dice = []; s.got = []; s.rolls = 0; s.turn = (p + 1) % s.n;
    if (s.turn === 0) { s.round++; if (s.round >= ROUNDS) { var b = Math.max.apply(null, s.total); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.total[q] === b; }); } }
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'roll') {
      if (s.rolls >= 3) return false;
      s.dice = C.range(5 - s.got.length).map(C.d6); s.rolls++; lock(s);
      if (s.rolls >= 3) finish(s, p);
      return true;
    }
    if (a.k === 'stop') { if (s.got.length < 3 || !s.rolls) return false; finish(s, p); return true; }
    return false;
  }
  function moves(s) { var o = []; if (s.rolls < 3) o.push({ k: 'roll' }); if (s.got.length === 3 && s.rolls) o.push({ k: 'stop' }); return o; }
  function bot(s) { if (s.got.length === 3 && s.rolls && cargo(s) >= 8) return { k: 'stop' }; return { k: 'roll' }; }
  var ICON = { 6: '🚢', 5: '👨‍✈️', 4: '👥' };
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me;
    el.appendChild(h('p', { class: 'note', text: ui.t('round', { n: Math.min(s.round + 1, ROUNDS) + '/' + ROUNDS }) }));
    el.appendChild(h('div', { class: 'brow' }, [6, 5, 4].map(function (v) { var ok = s.got.indexOf(v) >= 0; return h('div', { class: 'scc' + (ok ? ' ok' : '') }, h('div', { text: ICON[v] }), C.die(ok ? v : null, { sm: true }), h('small', { text: ui.t('n' + v) })); })));
    el.appendChild(h('div', { class: 'dice' }, s.dice.length ? s.dice.map(function (v) { return C.die(v); }) : C.range(5 - s.got.length).map(function () { return C.die(null); })));
    if (s.got.length === 3) el.appendChild(h('p', { class: 'big-num', text: '📦 ' + cargo(s) }));
    if (mine) el.appendChild(C.row(C.btn('🎲 ' + ui.t('roll') + ' (' + (3 - s.rolls) + ')', function () { act({ k: 'roll' }); }, 'primary', s.rolls >= 3), s.got.length === 3 && s.rolls ? C.btn('⚓ ' + ui.t('stop', { n: cargo(s) }), function () { act({ k: 'stop' }); }) : null));
  }
  C.css('sc-css', '.scc{display:flex;flex-direction:column;align-items:center;gap:2px;border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:22px;opacity:.55}.scc.ok{opacity:1;border-color:var(--good);box-shadow:0 0 0 2px var(--good) inset}.scc small{font-size:12px}');
  C.register({
    id: 'shipcap', min: 2, max: 8, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.total[i] + (s.last[i] != null ? ' (+' + s.last[i] + ')' : ''); },
    s: {
      en: { n6: 'Ship', n5: 'Captain', n4: 'Crew', stop: 'Keep cargo {n}', cargo: '{name} sails with cargo {n}.', sunk: '{name} has no full crew – 0 points.' },
      zh: { n6: '船', n5: '船长', n4: '船员', stop: '保留货物 {n}', cargo: '{name} 载着 {n} 的货物启航。', sunk: '{name} 没凑齐船员——0 分。' },
      hi: { n6: 'जहाज़', n5: 'कप्तान', n4: 'दल', stop: 'माल {n} रखें', cargo: '{name} {n} के माल के साथ चला।', sunk: '{name} का दल पूरा नहीं – 0 अंक।' },
      es: { n6: 'Barco', n5: 'Capitán', n4: 'Tripulación', stop: 'Quedarse con {n}', cargo: '{name} zarpa con carga {n}.', sunk: '{name} no completó la tripulación: 0 puntos.' },
      de: { n6: 'Schiff', n5: 'Kapitän', n4: 'Mannschaft', stop: 'Ladung {n} behalten', cargo: '{name} segelt mit Ladung {n}.', sunk: '{name} hat keine volle Mannschaft – 0 Punkte.' }
    },
    rules: {
      en: 'You have up to three rolls with five dice. You need a 6 (ship), then a 5 (captain), then a 4 (crew) – in that order. They are set aside automatically.\nOnce you have all three, the two other dice are your cargo (their sum). You may stop and keep it or use remaining rolls to improve it.\nWithout ship, captain and crew you score 0. After 5 rounds the highest total wins.',
      zh: '你最多可以用五颗骰子掷三次。你需要先掷出 6（船），然后 5（船长），再 4（船员）——必须按此顺序，它们会自动放到一边。\n三者齐全后，另外两颗骰子之和就是你的货物。你可以停下保留，或用剩余次数改善。\n没有船、船长和船员则得 0 分。5 轮后总分最高者获胜。',
      hi: 'आपके पास पाँच पासों से तीन फेंक हैं। आपको पहले 6 (जहाज़), फिर 5 (कप्तान), फिर 4 (दल) चाहिए – इसी क्रम में। ये अपने आप अलग रखे जाते हैं।\nतीनों मिलने पर बाकी दो पासों का जोड़ आपका माल है। आप रुककर उसे रख सकते हैं या बची फेंकों से बेहतर कर सकते हैं।\nजहाज़, कप्तान और दल के बिना 0 अंक। 5 राउंड के बाद सबसे ज़्यादा कुल वाला जीतता है।',
      es: 'Tienes hasta tres tiradas con cinco dados. Necesitas un 6 (barco), luego un 5 (capitán) y luego un 4 (tripulación), en ese orden. Se apartan solos.\nCon los tres, los otros dos dados son tu carga (su suma). Puedes plantarte o usar las tiradas restantes para mejorarla.\nSin barco, capitán y tripulación sumas 0. Tras 5 rondas gana el total más alto.',
      de: 'Du hast bis zu drei Würfe mit fünf Würfeln. Du brauchst eine 6 (Schiff), dann eine 5 (Kapitän), dann eine 4 (Mannschaft) – in dieser Reihenfolge. Sie werden automatisch beiseitegelegt.\nHast du alle drei, ist die Summe der zwei anderen Würfel deine Ladung. Du kannst aufhören oder mit den restlichen Würfen verbessern.\nOhne Schiff, Kapitän und Mannschaft gibt es 0. Nach 5 Runden gewinnt die höchste Summe.'
    }
  });
})();
