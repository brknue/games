/* Rock Paper Scissors Party — everyone picks at once; a point for every player you beat. 7 rounds. */
(function () {
  var C = CrbG, h = C.h, ROUNDS = 7, EM = ['✊', '✋', '✌️'];
  function beats(a, b) { return (a === 0 && b === 2) || (a === 1 && b === 0) || (a === 2 && b === 1); }
  function setup(n) { return { n: n, pick: new Array(n).fill(null), score: new Array(n).fill(0), round: 0, last: null, over: false, winners: [] }; }
  function active(s) { return s.over ? [] : C.range(s.n).filter(function (p) { return s.pick[p] == null; }); }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a || [0, 1, 2].indexOf(a.c) < 0) return false;
    s.pick[p] = a.c;
    if (s.pick.every(function (x) { return x != null; })) {
      var gain = s.pick.map(function (x, i) { return s.pick.filter(function (y, j) { return j !== i && beats(x, y); }).length; });
      gain.forEach(function (g, i) { s.score[i] += g; });
      s.last = { pick: s.pick.slice(), gain: gain }; s.pick = new Array(s.n).fill(null); s.round++;
      if (s.round >= ROUNDS) { var m = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === m; }); if (s.winners.length === s.n) s.winners = []; }
    }
    return true;
  }
  function bot(s) { // counter the most popular last choice
    if (!s.last) return { c: C.rnd(3) };
    var c = [0, 0, 0]; s.last.pick.forEach(function (x) { c[x]++; });
    var pop = c.indexOf(Math.max.apply(null, c));
    return { c: Math.random() < 0.5 ? (pop + 1) % 3 : C.rnd(3) };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    el.appendChild(h('p', { class: 'note', text: ui.t('round', { n: Math.min(s.round + 1, ROUNDS) + '/' + ROUNDS }) }));
    if (s.last) el.appendChild(h('div', { class: 'table' }, h('p', { class: 'note', text: ui.t('lastRound') }), h('div', { class: 'brow' }, s.last.pick.map(function (x, i) { return h('div', { class: 'tcard rps' }, h('span', { class: 'rpsbig', text: EM[x] }), h('small', { text: ui.name(i) + ' +' + s.last.gain[i], style: { borderBottom: '3px solid ' + ui.color(i) } })); }))));
    var waiting = C.range(s.n).filter(function (p) { return s.pick[p] == null; });
    el.appendChild(h('p', { class: 'note center', text: ui.t('waitingFor', { names: waiting.map(ui.name).join(', ') }) }));
    if (me >= 0 && !s.over) {
      if (s.pick[me] == null) el.appendChild(h('div', { class: 'brow' }, EM.map(function (e, c) { return h('button', { type: 'button', class: 'btn rpsbtn', onclick: function () { act({ c: c }); } }, h('span', { class: 'rpsbig', text: e }), h('small', { text: ui.t('c' + c) })); })));
      else el.appendChild(h('p', { class: 'center', text: ui.t('chosen') + ' ' + EM[s.pick[me]] }));
    }
  }
  C.css('rps-css', '.rpsbig{font-size:44px;line-height:1.1}.rpsbtn{display:flex;flex-direction:column;align-items:center;min-width:92px;padding:10px}.rps small{color:#fff}');
  C.register({
    id: 'handduel', min: 2, max: 8, hidden: true, setup: setup, active: active, apply: apply, moves: function () { return [{ c: 0 }, { c: 1 }, { c: 2 }]; }, bot: bot, view: view,
    info: function (s, i) { return s.score[i] + (s.pick[i] != null && !s.over ? ' ✓' : ''); },
    status: function (s, me, ui) { if (s.over) return ''; return ui.t('pickNow'); },
    s: {
      en: { c0: 'Rock', c1: 'Paper', c2: 'Scissors', lastRound: 'Last round', waitingFor: 'Waiting for: {names}', chosen: 'You chose', pickNow: 'Everyone choose!' },
      zh: { c0: '石头', c1: '布', c2: '剪刀', lastRound: '上一轮', waitingFor: '等待：{names}', chosen: '你选择了', pickNow: '大家出拳！' },
      hi: { c0: 'पत्थर', c1: 'कागज़', c2: 'कैंची', lastRound: 'पिछला राउंड', waitingFor: 'इंतज़ार: {names}', chosen: 'आपने चुना', pickNow: 'सब चुनें!' },
      es: { c0: 'Piedra', c1: 'Papel', c2: 'Tijera', lastRound: 'Última ronda', waitingFor: 'Esperando a: {names}', chosen: 'Elegiste', pickNow: '¡Todos a elegir!' },
      de: { c0: 'Stein', c1: 'Papier', c2: 'Schere', lastRound: 'Letzte Runde', waitingFor: 'Warte auf: {names}', chosen: 'Du hast gewählt', pickNow: 'Alle wählen!' }
    },
    rules: {
      en: 'Every round all players secretly choose rock, paper or scissors at the same time. Rock beats scissors, scissors beat paper, paper beats rock.\nWhen everyone has chosen, all choices are shown. You score one point for every player you beat.\nAfter 7 rounds the most points win.',
      zh: '每一轮所有玩家同时秘密选择石头、剪刀或布。石头胜剪刀，剪刀胜布，布胜石头。\n所有人都选好后同时亮出。每赢一名玩家得一分。\n7 轮后得分最多者获胜。',
      hi: 'हर राउंड में सब खिलाड़ी एक साथ छिपकर पत्थर, कागज़ या कैंची चुनते हैं। पत्थर कैंची को, कैंची कागज़ को, कागज़ पत्थर को हराता है।\nसबके चुनने पर सबकी पसंद दिखती है। जिस-जिस खिलाड़ी को आप हराते हैं, हर एक का एक अंक।\n7 राउंड बाद सबसे ज़्यादा अंक जीतते हैं।',
      es: 'Cada ronda todos eligen en secreto y a la vez piedra, papel o tijera. La piedra gana a la tijera, la tijera al papel y el papel a la piedra.\nCuando todos han elegido, se muestran las elecciones. Ganas un punto por cada jugador al que vences.\nTras 7 rondas gana quien tenga más puntos.',
      de: 'In jeder Runde wählen alle gleichzeitig und geheim Schere, Stein oder Papier. Stein schlägt Schere, Schere schlägt Papier, Papier schlägt Stein.\nHaben alle gewählt, wird aufgedeckt. Du bekommst einen Punkt für jeden Spieler, den du schlägst.\nNach 7 Runden gewinnen die meisten Punkte.'
    }
  });
})();
