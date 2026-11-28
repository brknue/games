/* Sliding Puzzle (3x3, 4x4, 5x5). Shuffled by random legal moves, so always solvable. Tap a tile in the row/column of the gap. */
(function () {
  var C = CrbG, h = C.h;
  C.register({
    id: 'slide15', solo: true,
    s: { en: { solved: 'Solved!' }, zh: { solved: '完成！' }, hi: { solved: 'हल हो गया!' }, es: { solved: '¡Resuelto!' }, de: { solved: 'Gelöst!' } },
    rules: {
      en: 'Put the tiles in order 1, 2, 3 … with the gap at the bottom right.\nTap a tile in the same row or column as the gap to slide it (and any tiles between) into the gap. Arrow keys work too.',
      zh: '把方块按 1、2、3……排好，空格在右下角。\n点击与空格同行或同列的方块，即可把它（以及中间的方块）滑入空格。也可以用方向键。',
      hi: 'टाइलें 1, 2, 3 … क्रम में लगाएँ, ख़ाली जगह नीचे दाईं ओर हो।\nख़ाली जगह की पंक्ति या कॉलम में किसी टाइल को टैप करें, वह (और बीच की टाइलें) खिसक जाएँगी। ऐरो कीज़ भी चलती हैं।',
      es: 'Ordena las fichas 1, 2, 3… con el hueco abajo a la derecha.\nToca una ficha en la misma fila o columna que el hueco para deslizarla (y las de en medio). También funcionan las flechas.',
      de: 'Bring die Steine in die Reihenfolge 1, 2, 3 … mit der Lücke unten rechts.\nTipp einen Stein in derselben Zeile oder Spalte wie die Lücke, um ihn (und alle dazwischen) hineinzuschieben. Pfeiltasten gehen auch.'
    },
    start: function (el, ui) {
      var N = C.store.get('slide.n', 4), t, moves, t0, won, hud = h('div', { class: 'hud' }), box = h('div'), msg = h('p', { class: 'note center' }), seg = h('div', { class: 'seg' });
      [3, 4, 5].forEach(function (k) { seg.appendChild(h('button', { type: 'button', 'aria-pressed': String(k === N), onclick: function () { N = k; C.store.set('slide.n', k); [].forEach.call(seg.children, function (b, i) { b.setAttribute('aria-pressed', String(i + 3 === N)); }); reset(); } }, k + '×' + k)); });
      el.append(C.row(seg, C.btn('↻ ' + ui.t('newGame'), function () { reset(); }, 'sm')), hud, box, msg);
      function reset() {
        t = C.range(N * N).map(function (i) { return (i + 1) % (N * N); });
        var gap = N * N - 1, prev = -1;
        for (var k = 0; k < N * N * 40; k++) { var r = (gap / N) | 0, c = gap % N, opts = []; if (r > 0) opts.push(gap - N); if (r < N - 1) opts.push(gap + N); if (c > 0) opts.push(gap - 1); if (c < N - 1) opts.push(gap + 1); opts = opts.filter(function (o) { return o !== prev; }); var o = C.pick(opts); t[gap] = t[o]; t[o] = 0; prev = gap; gap = o; }
        if (solved()) return reset();
        moves = 0; t0 = 0; won = false; msg.textContent = ''; draw();
      }
      function solved() { for (var i = 0; i < N * N - 1; i++) if (t[i] !== i + 1) return false; return true; }
      function tap(i) {
        if (won) return;
        var g = t.indexOf(0), gr = (g / N) | 0, gc = g % N, r = (i / N) | 0, c = i % N;
        if (r !== gr && c !== gc || i === g) return;
        if (!t0) t0 = Date.now();
        var step = r === gr ? (c > gc ? 1 : -1) : (r > gr ? N : -N);
        while (g !== i) { t[g] = t[g + step]; t[g + step] = 0; g += step; moves++; }
        if (solved()) { won = true; var sec = Math.round((Date.now() - t0) / 1000), b = ui.best('m' + N, moves, true); msg.textContent = '🎉 ' + ui.t('solved') + ' ' + ui.t('moves') + ': ' + moves + ' · ' + sec + 's · ' + ui.t('best') + ': ' + b; }
        draw();
      }
      function draw() {
        hud.innerHTML = ''; hud.append(h('span', null, ui.t('moves') + ': ', h('b', { text: moves })));
        box.innerHTML = '';
        var b = h('div', { class: 'board sl', style: { '--n': N } });
        t.forEach(function (v, i) { var c = h('button', { type: 'button', class: 'cell' + (v ? '' : ' gap') + (v === i + 1 ? ' ok' : ''), text: v || '' }); c.onclick = function () { tap(i); }; b.appendChild(c); });
        box.appendChild(b);
      }
      function key(e) { var g = t.indexOf(0), m = { ArrowLeft: g + 1, ArrowRight: g - 1, ArrowUp: g + N, ArrowDown: g - N }[e.key]; if (m == null) return; e.preventDefault(); if ((e.key === 'ArrowLeft' && g % N === N - 1) || (e.key === 'ArrowRight' && g % N === 0)) return; if (m >= 0 && m < N * N) tap(m); }
      document.addEventListener('keydown', key);
      reset();
      return function () { document.removeEventListener('keydown', key); };
    }
  });
  C.css('sl-css', '.board.sl{gap:6px;width:min(90vw,calc(100dvh - 250px),480px);overflow:visible}.sl .cell{border-radius:10px;background:#ff8f00;color:#fff;font-weight:800;font-size:min(8vw,40px);box-shadow:0 3px 0 #bf6900}.sl .cell.ok{background:#43a047;box-shadow:0 3px 0 #2e7d32}.sl .cell.gap{background:transparent;box-shadow:none}');
})();
