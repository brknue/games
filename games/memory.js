/* Memory — find all pairs. */
(function () {
  var C = CrbG, h = C.h;
  var EM = ['🍎', '🍌', '🍇', '🍓', '🍒', '🥝', '🍍', '🥕', '🌽', '🍄', '🐶', '🐱', '🦊', '🐼', '🐸', '🐙', '🦋', '🐢', '🚀', '⚽', '🎸', '🎈', '⭐', '🌈'];
  var SZ = { easy: [4, 4], medium: [4, 6], hard: [6, 6] };
  C.register({
    id: 'memory', solo: true,
    s: { en: { done: 'All pairs found!' }, zh: { done: '全部配对完成！' }, hi: { done: 'सारे जोड़े मिल गए!' }, es: { done: '¡Todas las parejas encontradas!' }, de: { done: 'Alle Paare gefunden!' } },
    rules: {
      en: 'All cards are face down. Turn over two cards. If they match, they stay open; if not, they turn back.\nRemember where everything is and find all pairs in as few moves as possible.',
      zh: '所有牌都背面朝上。每次翻开两张。相同则保持翻开，不同则翻回去。\n记住每张牌的位置，用尽量少的步数找出所有配对。',
      hi: 'सारे कार्ड उल्टे हैं। दो कार्ड पलटें। एक जैसे हों तो खुले रहते हैं, वरना वापस पलट जाते हैं।\nयाद रखें कौन कहाँ है और कम से कम चालों में सारे जोड़े ढूँढें।',
      es: 'Todas las cartas están boca abajo. Gira dos. Si coinciden, quedan abiertas; si no, se vuelven a girar.\nRecuerda dónde está cada una y encuentra todas las parejas en el menor número de jugadas.',
      de: 'Alle Karten liegen verdeckt. Deck zwei Karten auf. Passen sie, bleiben sie offen, sonst werden sie wieder umgedreht.\nMerk dir, wo was liegt, und finde alle Paare mit möglichst wenigen Zügen.'
    },
    start: function (el, ui) {
      var lv = C.store.get('memory.lv', 'easy'), cards, open, done, moves, lock, t0, msg = h('p', { class: 'note center' }), hud = h('div', { class: 'hud' }), grid = h('div');
      var seg = h('div', { class: 'seg' });
      ['easy', 'medium', 'hard'].forEach(function (k) { seg.appendChild(h('button', { type: 'button', 'aria-pressed': String(k === lv), onclick: function () { lv = k; C.store.set('memory.lv', k); [].forEach.call(seg.children, function (b, i) { b.setAttribute('aria-pressed', String(['easy', 'medium', 'hard'][i] === lv)); }); reset(); } }, ui.t(k))); });
      el.append(C.row(seg, C.btn('↻ ' + ui.t('newGame'), reset, 'sm')), hud, grid, msg);
      function reset() { var d = SZ[lv], n = d[0] * d[1] / 2, pick = C.shuffle(EM.slice()).slice(0, n); cards = C.shuffle(pick.concat(pick)); open = []; done = []; moves = 0; lock = false; t0 = 0; msg.textContent = ''; draw(); }
      function flip(i) {
        if (lock || open.indexOf(i) >= 0 || done.indexOf(i) >= 0) return;
        if (!t0) t0 = Date.now();
        open.push(i);
        if (open.length === 2) {
          moves++;
          if (cards[open[0]] === cards[open[1]]) { done = done.concat(open); open = []; if (done.length === cards.length) { var b = ui.best(lv, moves, true); msg.textContent = '🎉 ' + ui.t('done') + ' ' + ui.t('moves') + ': ' + moves + ' · ' + ui.t('best') + ': ' + b + ' · ' + Math.round((Date.now() - t0) / 1000) + 's'; } }
          else { lock = true; setTimeout(function () { open = []; lock = false; draw(); }, 850); }
        }
        draw();
      }
      function draw() {
        var d = SZ[lv], cols = d[0], rows = d[1];
        if (window.innerWidth > window.innerHeight && rows > cols) { cols = d[1]; rows = d[0]; }
        hud.innerHTML = ''; hud.append(h('span', null, ui.t('moves') + ': ', h('b', { text: moves })), h('span', null, '✓ ', h('b', { text: done.length / 2 + '/' + cards.length / 2 })));
        grid.innerHTML = '';
        var g = h('div', { class: 'board mem', style: { '--n': cols, '--m': rows } });
        cards.forEach(function (e, i) {
          var up = open.indexOf(i) >= 0 || done.indexOf(i) >= 0;
          var c = h('button', { type: 'button', class: 'cell mc' + (up ? ' up' : '') + (done.indexOf(i) >= 0 ? ' ok' : ''), 'aria-label': up ? e : '?' }, h('span', { class: 'f', text: e }));
          c.onclick = function () { flip(i); };
          g.appendChild(c);
        });
        grid.appendChild(g);
      }
      reset();
      return function () {};
    }
  });
  C.css('mem-css', '.board.mem{gap:8px;width:min(94vw,calc((100dvh - 240px) * var(--n) / var(--m)),640px);overflow:visible}.mc{border-radius:12px;background:linear-gradient(135deg,#5c6bc0,#3949ab);font-size:min(9vw,46px);transition:transform .25s}.mc .f{opacity:0;transition:opacity .2s}.mc.up{background:var(--bg);box-shadow:inset 0 0 0 2px var(--line);transform:rotateY(180deg)}.mc.up .f{opacity:1;transform:rotateY(180deg)}.mc.ok{box-shadow:inset 0 0 0 3px var(--good)}');
})();
