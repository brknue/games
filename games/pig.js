/* Pig — push your luck with one die. A 1 wipes your turn. First to 100. */
(function () {
  var C = CrbG, h = C.h, GOAL = 100;
  function setup(n) { return { n: n, score: new Array(n).fill(0), turn: 0, run: 0, die: 0, rolls: 0, over: false, winners: [] }; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'roll') {
      var d = C.d6(); s.die = d; s.rolls++;
      if (d === 1) { s.msg = { k: 'pig', p: p, v: { n: s.run } }; s.run = 0; s.turn = (p + 1) % s.n; s.rolls = 0; return true; }
      s.run += d; s.msg = null;
      if (s.score[p] + s.run >= GOAL) { s.score[p] += s.run; s.run = 0; s.over = true; s.winners = [p]; }
      return true;
    }
    if (a.k === 'hold') { if (!s.rolls) return false; s.score[p] += s.run; s.msg = { k: 'banked', p: p, v: { n: s.run } }; s.run = 0; s.die = 0; s.rolls = 0; s.turn = (p + 1) % s.n; return true; }
    return false;
  }
  function moves(s) { return s.rolls ? [{ k: 'roll' }, { k: 'hold' }] : [{ k: 'roll' }]; }
  function bot(s, p) {
    if (!s.rolls) return { k: 'roll' };
    var lead = Math.max.apply(null, s.score.filter(function (_, i) { return i !== p; }));
    var target = lead >= 80 ? 30 : 20 + Math.max(0, (lead - s.score[p]) / 8);
    if (s.score[p] + s.run >= GOAL) return { k: 'hold' };
    return s.run >= target ? { k: 'hold' } : { k: 'roll' };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me;
    var track = h('div', { class: 'pigtrack' });
    for (var i = 0; i < s.n; i++) track.appendChild(h('div', { class: 'pigrow' }, h('span', { class: 'pn', text: ui.name(i) }), h('div', { class: 'bar' }, h('i', { style: { width: Math.min(100, s.score[i]) + '%', background: ui.color(i) } }), i === s.turn && s.run ? h('i', { class: 'run', style: { width: Math.min(100 - Math.min(100, s.score[i]), s.run) + '%', background: ui.color(i) } }) : null), h('b', { text: s.score[i] })));
    el.appendChild(track);
    el.appendChild(h('div', { class: 'dice' }, C.die(s.die || null)));
    el.appendChild(h('p', { class: 'big-num', text: '+' + s.run }));
    if (mine) el.appendChild(C.row(C.btn('🎲 ' + ui.t('roll'), function () { act({ k: 'roll' }); }, 'primary'), C.btn('🏦 ' + ui.t('hold') + ' (+' + s.run + ')', function () { act({ k: 'hold' }); }, '', !s.rolls)));
  }
  C.css('pig-css', '.pigtrack{width:100%;max-width:560px;display:grid;gap:6px}.pigrow{display:grid;grid-template-columns:7em 1fr 3em;gap:8px;align-items:center}.pigrow .pn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pigrow .bar{height:16px;border-radius:8px;background:var(--hover);display:flex;overflow:hidden}.pigrow .bar i{display:block;height:100%}.pigrow .bar i.run{opacity:.4}');
  C.register({
    id: 'pig', min: 2, max: 8, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.score[i]; },
    s: {
      en: { pig: '{name} rolled a 1 and lost {n} points!', banked: '{name} banked {n} points.' },
      zh: { pig: '{name} 掷出 1，失去了 {n} 分！', banked: '{name} 存下了 {n} 分。' },
      hi: { pig: '{name} का 1 आया और {n} अंक गए!', banked: '{name} ने {n} अंक बचाए।' },
      es: { pig: '¡{name} sacó un 1 y perdió {n} puntos!', banked: '{name} guardó {n} puntos.' },
      de: { pig: '{name} würfelt eine 1 und verliert {n} Punkte!', banked: '{name} sichert {n} Punkte.' }
    },
    rules: {
      en: 'On your turn roll the die as often as you like. Every roll adds to your turn total.\nIf you roll a 1, you lose the turn total and the next player goes. Hold to add your turn total to your score.\nThe first player to reach 100 wins.',
      zh: '轮到你时，想掷几次骰子都可以，每次点数累加到本回合总分。\n掷出 1 则本回合分数清零，轮到下一位。选择“保留”可把本回合分数加入总分。\n最先达到 100 分者获胜。',
      hi: 'अपनी बारी पर जितनी बार चाहें पासा फेंकें। हर फेंक बारी के कुल में जुड़ती है।\n1 आया तो बारी का कुल गया और अगले की बारी। “रखें” दबाकर बारी का कुल अपने स्कोर में जोड़ें।\nसबसे पहले 100 तक पहुँचने वाला जीतता है।',
      es: 'En tu turno tira el dado cuantas veces quieras. Cada tirada se suma al total del turno.\nSi sacas un 1, pierdes el total del turno y pasa al siguiente. Guarda para sumar el total a tu puntuación.\nGana el primero en llegar a 100.',
      de: 'In deinem Zug würfelst du so oft du willst. Jeder Wurf zählt zur Zugsumme.\nWürfelst du eine 1, ist die Zugsumme weg und der Nächste ist dran. Halte, um die Zugsumme zu deinem Punktestand zu addieren.\nWer zuerst 100 erreicht, gewinnt.'
    }
  });
})();
