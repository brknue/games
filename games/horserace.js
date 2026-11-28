/* Horse Race — 6 horses. Everyone secretly backs a horse, then players take turns rolling two dice: the horses with those numbers run. 3 races. */
(function () {
  var C = CrbG, h = C.h, LEN = 12, RACES = 3, HORSE = ['🐎', '🏇', '🦄', '🐴', '🦓', '🫏'];
  function newRace(s) { s.phase = 'bet'; s.bet = new Array(s.n).fill(null); s.pos = [0, 0, 0, 0, 0, 0]; s.dice = null; }
  function setup(n) { var s = { n: n, score: new Array(n).fill(0), race: 0, turn: 0, over: false, winners: [] }; newRace(s); return s; }
  function active(s) { if (s.over) return []; if (s.phase === 'bet') return C.range(s.n).filter(function (p) { return s.bet[p] == null; }); return [s.turn]; }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    if (s.phase === 'bet') { if (!(a.horse >= 0 && a.horse < 6)) return false; s.bet[p] = a.horse; if (s.bet.every(function (x) { return x != null; })) { s.phase = 'race'; s.msg = { k: 'go' }; } return true; }
    if (a.k !== 'roll') return false;
    var d1 = C.d6(), d2 = C.d6(); s.dice = [d1, d2];
    s.pos[d1 - 1]++; s.pos[d2 - 1]++;
    var fin = s.pos.map(function (v, i) { return v >= LEN ? i : -1; }).filter(function (i) { return i >= 0; });
    if (fin.length) {
      var best = Math.max.apply(null, fin.map(function (i) { return s.pos[i]; })), win = fin.filter(function (i) { return s.pos[i] === best; });
      var backers = C.range(s.n).filter(function (q) { return win.indexOf(s.bet[q]) >= 0; });
      // second place also scores 1
      var order = [0, 1, 2, 3, 4, 5].filter(function (i) { return win.indexOf(i) < 0; }).sort(function (a, b) { return s.pos[b] - s.pos[a]; });
      backers.forEach(function (q) { s.score[q] += 3; });
      C.range(s.n).forEach(function (q) { if (s.bet[q] === order[0]) s.score[q] += 1; });
      s.lastRace = { win: win, pos: s.pos.slice(), bet: s.bet.slice() };
      s.msg = { k: 'won', v: { h: win.map(function (i) { return HORSE[i] + (i + 1); }).join(' & ') } };
      s.race++; s.turn = (p + 1) % s.n;
      if (s.race >= RACES) { var m = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === m; }); if (m === 0) s.winners = []; return true; }
      newRace(s); return true;
    }
    s.msg = null; s.turn = (p + 1) % s.n; return true;
  }
  function moves(s) { return s.phase === 'bet' ? [0, 1, 2, 3, 4, 5].map(function (i) { return { horse: i }; }) : [{ k: 'roll' }]; }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var pos = s.phase === 'bet' && s.lastRace ? s.lastRace.pos : s.pos;
    el.appendChild(h('p', { class: 'note', text: ui.t('race', { n: Math.min(s.race + 1, RACES) + '/' + RACES }) }));
    var track = h('div', { class: 'hrtrack' });
    for (var i = 0; i < 6; i++) {
      var backers = s.phase === 'race' ? C.range(s.n).filter(function (q) { return s.bet[q] === i; }) : [];
      track.appendChild(h('div', { class: 'hrlane' + (s.dice && s.dice.indexOf(i + 1) >= 0 && s.phase === 'race' ? ' moved' : '') },
        h('b', { class: 'hrn', text: i + 1 }),
        h('div', { class: 'hrrun' }, h('span', { class: 'hrh', style: { left: 'calc(' + (Math.min(pos[i], LEN) / LEN * 100) + '% - ' + (Math.min(pos[i], LEN) / LEN * 34) + 'px)' }, text: HORSE[i] }), h('i', { class: 'hrfin' })),
        h('span', { class: 'hrb' }, backers.map(function (q) { return h('i', { class: 'dot', style: { background: ui.color(q) }, title: ui.name(q) }); }))));
    }
    el.appendChild(track);
    if (s.dice && s.phase === 'race') el.appendChild(h('div', { class: 'dice' }, C.die(s.dice[0], { sm: true }), C.die(s.dice[1], { sm: true })));
    if (me < 0 || s.over) return;
    if (s.phase === 'bet') {
      if (s.bet[me] == null) el.appendChild(h('div', { class: 'panel center' }, h('p', { text: ui.t('pick') }), h('div', { class: 'brow' }, HORSE.map(function (e, k) { return C.btn(e + ' ' + (k + 1), function () { act({ horse: k }); }, 'sm'); }))));
      else el.appendChild(h('p', { class: 'center', text: ui.t('backed', { h: HORSE[s.bet[me]] + (s.bet[me] + 1) }) + ' · ' + ui.t('waitOthers') }));
    } else if (s.turn === me) el.appendChild(C.row(C.btn('🎲 ' + ui.t('roll'), function () { act({ k: 'roll' }); }, 'primary')));
  }
  C.css('hr-css', '.hrtrack{width:100%;max-width:640px;display:grid;gap:6px;background:#2e7d32;padding:10px;border-radius:12px}.hrlane{display:grid;grid-template-columns:24px 1fr 56px;align-items:center;gap:6px;background:#a1887f;border-radius:6px;padding:2px 6px;color:#fff}.hrlane.moved{background:#bcaaa4}.hrrun{position:relative;height:34px}.hrh{position:absolute;top:0;font-size:28px;transition:left .35s;transform:scaleX(-1)}.hrfin{position:absolute;right:0;top:0;bottom:0;width:6px;background:repeating-linear-gradient(#fff 0 6px,#111 6px 12px)}.hrb{display:flex;gap:2px;flex-wrap:wrap}');
  C.register({
    id: 'horserace', min: 2, max: 8, hidden: function (s) { return s.phase === 'bet'; }, setup: setup, active: active, apply: apply, moves: moves, view: view,
    info: function (s, i) { return s.score[i]; },
    s: {
      en: { race: 'Race {n}', pick: 'Back a horse (secretly):', backed: 'You backed {h}.', go: 'All bets are in – and they’re off!', won: '{h} wins the race!' },
      zh: { race: '第 {n} 场', pick: '（秘密）押一匹马：', backed: '你押了 {h}。', go: '下注完毕——比赛开始！', won: '{h} 赢得比赛！' },
      hi: { race: 'रेस {n}', pick: '(छिपकर) एक घोड़ा चुनें:', backed: 'आपने {h} चुना।', go: 'सारे दाँव लग गए – दौड़ शुरू!', won: '{h} रेस जीता!' },
      es: { race: 'Carrera {n}', pick: 'Apuesta por un caballo (en secreto):', backed: 'Apostaste por {h}.', go: '¡Apuestas cerradas: salen!', won: '¡{h} gana la carrera!' },
      de: { race: 'Rennen {n}', pick: 'Setz (geheim) auf ein Pferd:', backed: 'Du setzt auf {h}.', go: 'Alle Wetten sind drin – und los!', won: '{h} gewinnt das Rennen!' }
    },
    rules: {
      en: 'Before each race everyone secretly backs one of six horses. Then players take turns rolling two dice: the horses with those numbers move one step each (a double moves one horse two steps).\nThe first horse past the finish line wins. Its backers get 3 points; backers of the second horse get 1.\nAfter 3 races the most points win.',
      zh: '每场比赛前，每人秘密押六匹马中的一匹。然后玩家轮流掷两颗骰子：对应点数的马各前进一步（对子则同一匹马前进两步）。\n第一匹冲过终点的马获胜，押它的人得 3 分；押第二名的人得 1 分。\n3 场后得分最多者获胜。',
      hi: 'हर रेस से पहले सब छिपकर छह में से एक घोड़ा चुनते हैं। फिर बारी-बारी दो पासे फेंकें: उन नंबरों वाले घोड़े एक-एक कदम चलते हैं (जोड़ी पर एक घोड़ा दो कदम)।\nपहला घोड़ा जो फ़िनिश पार करे जीतता है। उसे चुनने वालों को 3 अंक; दूसरे घोड़े वालों को 1।\n3 रेस के बाद सबसे ज़्यादा अंक जीतते हैं।',
      es: 'Antes de cada carrera todos apuestan en secreto por uno de seis caballos. Luego, por turnos, se tiran dos dados: los caballos con esos números avanzan un paso (un doble mueve un caballo dos pasos).\nGana el primer caballo que cruce la meta. Quienes apostaron por él ganan 3 puntos; por el segundo, 1.\nTras 3 carreras gana quien tenga más puntos.',
      de: 'Vor jedem Rennen setzt jeder geheim auf eines von sechs Pferden. Dann würfelt ihr reihum mit zwei Würfeln: Die Pferde mit diesen Zahlen laufen je einen Schritt (ein Pasch bewegt ein Pferd zwei Schritte).\nDas erste Pferd über der Ziellinie gewinnt. Wer darauf gesetzt hat, bekommt 3 Punkte; für das zweite Pferd gibt es 1.\nNach 3 Rennen gewinnen die meisten Punkte.'
    }
  });
})();
