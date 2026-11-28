/* Light Switch — toggle a light and its 4 neighbours; turn all off. Puzzles are made from random presses, so they are always solvable. */
(function () {
  var C = CrbG, h = C.h;
  C.register({
    id: 'lights', solo: true,
    s: { en: { solved: 'All lights off!' }, zh: { solved: '灯全关了！' }, hi: { solved: 'सारी लाइटें बंद!' }, es: { solved: '¡Todas apagadas!' }, de: { solved: 'Alle Lichter aus!' } },
    rules: {
      en: 'Tapping a light switches it and its neighbours above, below, left and right (on becomes off, off becomes on).\nSwitch every light off. Each level adds more lights to start with. Every puzzle can be solved.',
      zh: '点击一盏灯会切换它以及上下左右相邻的灯（亮变灭，灭变亮）。\n把所有灯都关掉。每一关开始时亮着的灯更多。每道题都有解。',
      hi: 'किसी लाइट पर टैप करने से वह और उसके ऊपर, नीचे, बाएँ, दाएँ वाली लाइटें बदलती हैं (चालू से बंद, बंद से चालू)।\nसारी लाइटें बंद करें। हर लेवल में शुरुआत में ज़्यादा लाइटें होती हैं। हर पहेली हल हो सकती है।',
      es: 'Tocar una luz la cambia a ella y a sus vecinas de arriba, abajo, izquierda y derecha (encendida ↔ apagada).\nApaga todas las luces. Cada nivel empieza con más luces. Todos los puzles tienen solución.',
      de: 'Ein Tipp schaltet ein Licht und seine Nachbarn oben, unten, links und rechts um (an ↔ aus).\nMach alle Lichter aus. Jedes Level beginnt mit mehr Lichtern. Jedes Rätsel ist lösbar.'
    },
    start: function (el, ui) {
      var N = 5, level = C.store.get('lights.level', 1), g, moves, won, hud = h('div', { class: 'hud' }), box = h('div'), msg = h('p', { class: 'note center' });
      el.append(C.row(C.btn('↻ ' + ui.t('restart'), function () { load(false); }, 'sm'), C.btn('⏭ ' + ui.t('next'), function () { level++; C.store.set('lights.level', level); load(); }, 'sm')), hud, box, msg);
      var seed;
      function press(a, i) { var r = (i / N) | 0, c = i % N; [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var rr = r + d[0], cc = c + d[1]; if (rr >= 0 && rr < N && cc >= 0 && cc < N) a[rr * N + cc] = !a[rr * N + cc]; }); }
      function load(newSeed) {
        if (newSeed !== false || !seed) { seed = []; var k = Math.min(3 + level, 18), pool = C.shuffle(C.range(N * N)); seed = pool.slice(0, k); }
        g = new Array(N * N).fill(false); seed.forEach(function (i) { press(g, i); });
        if (g.every(function (x) { return !x; })) return load();
        moves = 0; won = false; msg.textContent = ''; draw();
      }
      function draw() {
        hud.innerHTML = ''; hud.append(h('span', null, ui.t('level') + ' ', h('b', { text: level })), h('span', null, ui.t('moves') + ': ', h('b', { text: moves })));
        box.innerHTML = '';
        var b = h('div', { class: 'board lt5', style: { '--n': N } });
        g.forEach(function (on, i) { var c = h('button', { type: 'button', class: 'cell' + (on ? ' on' : ''), disabled: won ? true : null, 'aria-label': on ? 'on' : 'off' }); c.onclick = function () { press(g, i); moves++; if (g.every(function (x) { return !x; })) { won = true; ui.best('level', level); msg.textContent = '🎉 ' + ui.t('solved'); setTimeout(function () { level++; C.store.set('lights.level', level); load(); }, 1400); } draw(); }; b.appendChild(c); });
        box.appendChild(b);
      }
      load();
      return function () {};
    }
  });
  C.css('lt-css', '.board.lt5{gap:8px;width:min(90vw,calc(100dvh - 260px),460px);overflow:visible}.lt5 .cell{border-radius:14px;background:#263238;transition:background .15s,box-shadow .15s}.lt5 .cell.on{background:#ffeb3b;box-shadow:0 0 18px #ffeb3b}');
})();
