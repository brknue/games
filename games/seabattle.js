/* Sea Battle — hidden fleets on 10x10, fleet 5-4-3-3-2. A hit lets you shoot again. */
(function () {
  var C = CrbG, h = C.h, N = 10, FLEET = [5, 4, 3, 3, 2];
  function place() {
    for (;;) {
      var g = new Array(N * N).fill(-1), ships = [], ok = true;
      for (var k = 0; k < FLEET.length && ok; k++) {
        var tries = 0, done = false;
        while (!done && tries++ < 200) {
          var hor = Math.random() < 0.5, len = FLEET[k];
          var r = C.rnd(hor ? N : N - len + 1), c = C.rnd(hor ? N - len + 1 : N), cells = [];
          for (var j = 0; j < len; j++) cells.push((r + (hor ? 0 : j)) * N + c + (hor ? j : 0));
          var free = cells.every(function (i) {
            var rr = (i / N) | 0, cc = i % N;
            for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { var r2 = rr + dr, c2 = cc + dc; if (r2 >= 0 && r2 < N && c2 >= 0 && c2 < N && g[r2 * N + c2] !== -1) return false; }
            return true;
          });
          if (free) { cells.forEach(function (i) { g[i] = k; }); ships.push(cells); done = true; }
        }
        if (!done) ok = false;
      }
      if (ok) return { g: g, ships: ships };
    }
  }
  function setup() {
    var a = place(), b = place();
    return { ph: 'place', ready: [false, false], fleets: [a, b], shots: [new Array(N * N).fill(0), new Array(N * N).fill(0)], turn: 0, last: -1, over: false, winners: [] };
    // shots[p][i]: what player p fired at the OTHER fleet: 0 none, 1 miss, 2 hit, 3 sunk
  }
  function sunk(s, owner, k) { var shots = s.shots[1 - owner]; return s.fleets[owner].ships[k].every(function (i) { return shots[i] >= 2; }); }
  function active(s) { if (s.ph === 'place') return [0, 1].filter(function (p) { return !s.ready[p]; }); return [s.turn]; }
  function moves(s, p) {
    if (s.ph === 'place') return [{ k: 'ready' }, { k: 'shuffle' }];
    var out = []; s.shots[p].forEach(function (v, i) { if (!v) out.push({ k: 'fire', i: i }); }); return out;
  }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    if (s.ph === 'place') {
      if (a.k === 'shuffle') { s.fleets[p] = place(); return true; }
      if (a.k === 'ready') { s.ready[p] = true; if (s.ready[0] && s.ready[1]) s.ph = 'fire'; return true; }
      return false;
    }
    if (a.k !== 'fire' || a.i == null || a.i < 0 || a.i >= N * N || s.shots[p][a.i]) return false;
    var opp = 1 - p, k = s.fleets[opp].g[a.i];
    s.last = a.i;
    if (k < 0) { s.shots[p][a.i] = 1; s.turn = opp; s.msg = { k: 'miss', p: p }; return true; }
    s.shots[p][a.i] = 2;
    if (sunk(s, opp, k)) {
      s.fleets[opp].ships[k].forEach(function (i) { s.shots[p][i] = 3; });
      // mark water around a sunk ship as known misses
      s.fleets[opp].ships[k].forEach(function (i) { var r = (i / N) | 0, c = i % N; for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { var r2 = r + dr, c2 = c + dc; if (r2 >= 0 && r2 < N && c2 >= 0 && c2 < N && !s.shots[p][r2 * N + c2]) s.shots[p][r2 * N + c2] = 1; } });
      s.msg = { k: 'sunk', p: p, v: { n: FLEET[k] } };
      if (s.fleets[opp].ships.every(function (_, j) { return sunk(s, opp, j); })) { s.over = true; s.winners = [p]; }
    } else s.msg = { k: 'hit', p: p };
    return true;
  }
  function bot(s, p) {
    if (s.ph === 'place') return { k: 'ready' };
    var sh = s.shots[p], cand = [];
    // hunt around unsunk hits
    sh.forEach(function (v, i) {
      if (v !== 2) return;
      var r = (i / N) | 0, c = i % N;
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) {
        var r2 = r + d[0], c2 = c + d[1]; if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return;
        var j = r2 * N + c2; if (sh[j]) return;
        var w = 1, r3 = r - d[0], c3 = c - d[1];
        if (r3 >= 0 && r3 < N && c3 >= 0 && c3 < N && sh[r3 * N + c3] === 2) w = 5; // continue the line
        cand.push({ i: j, w: w });
      });
    });
    if (cand.length) { cand.sort(function (a, b) { return b.w - a.w; }); var top = cand.filter(function (x) { return x.w === cand[0].w; }); return { k: 'fire', i: C.pick(top).i }; }
    var free = []; sh.forEach(function (v, i) { if (!v && (((i / N) | 0) + i % N) % 2 === 0) free.push(i); });
    if (!free.length) sh.forEach(function (v, i) { if (!v) free.push(i); });
    return { k: 'fire', i: C.pick(free) };
  }
  function grid(s, owner, viewer, clickable, act, small) {
    var b = h('div', { class: 'board sb' + (small ? ' small' : ''), style: { '--n': N } });
    var shots = s.shots[1 - owner], showShips = viewer === owner || s.over;
    for (var i = 0; i < N * N; i++) (function (i) {
      var v = shots[i], ship = s.fleets[owner].g[i] >= 0;
      var cls = 'cell' + (showShips && ship ? ' ship' : '') + (v === 1 ? ' miss' : v === 2 ? ' hit' : v === 3 ? ' sunk' : '') + (s.last === i && s.turn !== owner ? '' : '');
      var c = h('button', { type: 'button', class: cls, disabled: !clickable || v ? true : null, 'aria-label': 'ABCDEFGHIJ'[i % N] + (((i / N) | 0) + 1) });
      if (v === 1) c.textContent = '•'; else if (v >= 2) c.textContent = '✕';
      c.onclick = function () { act({ k: 'fire', i: i }); };
      b.appendChild(c);
    })(i);
    return b;
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    if (me < 0) { el.appendChild(h('div', { class: 'sbwrap' }, [0, 1].map(function (o) { return h('div', null, h('p', { class: 'note', text: ui.name(o) }), grid(s, o, -1, false, act, true)); }))); return; }
    if (s.ph === 'place') {
      el.appendChild(h('p', { class: 'note', text: s.ready[me] ? ui.t('waitOther') : ui.t('placeHint') }));
      el.appendChild(grid(s, me, me, false, act));
      if (!s.ready[me]) el.appendChild(C.row(C.btn('🔀 ' + ui.t('shuffle'), function () { act({ k: 'shuffle' }); }), C.btn('✔ ' + ui.t('ready'), function () { act({ k: 'ready' }); }, 'primary')));
      return;
    }
    var mine = !s.over && s.turn === me;
    el.appendChild(h('p', { class: 'note', text: ui.t('enemy') }));
    el.appendChild(grid(s, 1 - me, me, mine, act));
    el.appendChild(h('p', { class: 'note', text: ui.t('yours') }));
    el.appendChild(grid(s, me, me, false, act, true));
  }
  C.css('sb-css', '.board.sb{background:#0d47a1;gap:1px;padding:1px;width:min(94vw,calc(100dvh - 330px),520px)}.board.sb.small{width:min(60vw,calc(100dvh - 520px),300px);min-width:180px}.sb .cell{background:#1976d2;color:#fff;font-size:min(4vw,20px);border-radius:0}.sb .cell.ship{background:#90a4ae}.sb .cell.miss{color:#bbdefb}.sb .cell.hit{background:#ef6c00}.sb .cell.sunk{background:#b71c1c}.sb .cell:not(:disabled):hover{background:#42a5f5}.sbwrap{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}');
  C.register({
    id: 'seabattle', min: 2, max: 2, hidden: true, setup: setup, active: active, moves: moves, apply: apply, bot: bot, view: view,
    info: function (s, i) { var left = s.fleets[i].ships.filter(function (_, k) { return !sunk(s, i, k); }).length; return '🚢 ' + left; },
    s: {
      en: { placeHint: 'This is your secret fleet. Shuffle until you like it, then tap Ready.', shuffle: 'Shuffle ships', ready: 'Ready', waitOther: 'Waiting for the other player…', enemy: 'Enemy waters – tap to fire', yours: 'Your fleet', miss: '{name}: miss.', hit: '{name}: hit! Shoot again.', sunk: '{name} sank a ship of length {n}! Shoot again.' },
      zh: { placeHint: '这是你的秘密舰队。不满意就重新排列，然后点“准备好”。', shuffle: '重新排列', ready: '准备好', waitOther: '等待对方…', enemy: '敌方海域——点击开火', yours: '你的舰队', miss: '{name}：未命中。', hit: '{name}：命中！再开一炮。', sunk: '{name} 击沉了一艘长度为 {n} 的船！再开一炮。' },
      hi: { placeHint: 'यह आपका गुप्त बेड़ा है। पसंद आने तक बदलें, फिर तैयार दबाएँ।', shuffle: 'जहाज़ बदलें', ready: 'तैयार', waitOther: 'दूसरे खिलाड़ी का इंतज़ार…', enemy: 'दुश्मन का समुद्र – फ़ायर के लिए टैप करें', yours: 'आपका बेड़ा', miss: '{name}: चूक गया।', hit: '{name}: निशाना लगा! फिर चलाएँ।', sunk: '{name} ने {n} लंबाई का जहाज़ डुबो दिया! फिर चलाएँ।' },
      es: { placeHint: 'Esta es tu flota secreta. Mézclala hasta que te guste y pulsa Listo.', shuffle: 'Mezclar barcos', ready: 'Listo', waitOther: 'Esperando al otro jugador…', enemy: 'Aguas enemigas: toca para disparar', yours: 'Tu flota', miss: '{name}: agua.', hit: '{name}: ¡tocado! Dispara otra vez.', sunk: '¡{name} hundió un barco de {n}! Dispara otra vez.' },
      de: { placeHint: 'Das ist deine geheime Flotte. Misch neu, bis sie dir gefällt, dann tipp auf Bereit.', shuffle: 'Schiffe neu mischen', ready: 'Bereit', waitOther: 'Warte auf den anderen Spieler…', enemy: 'Feindliche Gewässer – tippen zum Feuern', yours: 'Deine Flotte', miss: '{name}: Wasser.', hit: '{name}: Treffer! Nochmal schießen.', sunk: '{name} hat ein Schiff der Länge {n} versenkt! Nochmal schießen.' }
    },
    rules: {
      en: 'Each player has a secret fleet of five ships (5, 4, 3, 3 and 2 squares) that never touch. Shuffle until you like your layout and tap Ready.\nTake turns firing at a square in enemy waters. • is a miss, ✕ is a hit. After a hit you may fire again.\nSink all enemy ships to win.',
      zh: '每位玩家有一支由五艘船（5、4、3、3、2 格）组成的秘密舰队，船与船互不相邻。满意布局后点“准备好”。\n轮流向敌方海域的一格开火。• 表示未命中，✕ 表示命中。命中后可以再开一炮。\n击沉所有敌舰即获胜。',
      hi: 'हर खिलाड़ी के पास पाँच जहाज़ों (5, 4, 3, 3 और 2 खाने) का गुप्त बेड़ा है, जो आपस में नहीं छूते। पसंद आने पर तैयार दबाएँ।\nबारी-बारी दुश्मन के समुद्र के किसी खाने पर फ़ायर करें। • चूक है, ✕ निशाना। निशाना लगने पर फिर चला सकते हैं।\nदुश्मन के सारे जहाज़ डुबोकर जीतें।',
      es: 'Cada jugador tiene una flota secreta de cinco barcos (5, 4, 3, 3 y 2 casillas) que no se tocan. Mézclala y pulsa Listo.\nPor turnos, dispara a una casilla del agua enemiga. • es agua, ✕ es tocado. Tras un acierto puedes disparar otra vez.\nHunde todos los barcos enemigos para ganar.',
      de: 'Jeder hat eine geheime Flotte aus fünf Schiffen (5, 4, 3, 3 und 2 Felder), die sich nicht berühren. Misch, bis es passt, und tipp auf Bereit.\nAbwechselnd schießt ihr auf ein Feld in feindlichen Gewässern. • ist Wasser, ✕ ein Treffer. Nach einem Treffer darfst du nochmal.\nVersenke alle feindlichen Schiffe, um zu gewinnen.'
    }
  });
})();
