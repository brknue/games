/* Sudoku — generated puzzles with a unique solution, notes, conflict marks, saved progress. */
(function () {
  var C = CrbG, h = C.h;
  function ok(g, i, v) { var r = (i / 9) | 0, c = i % 9, br = r - r % 3, bc = c - c % 3; for (var k = 0; k < 9; k++) { if (g[r * 9 + k] === v || g[k * 9 + c] === v || g[(br + ((k / 3) | 0)) * 9 + bc + k % 3] === v) return false; } return true; }
  function solve(g, limit) { // counts solutions up to limit, fills g with first
    var cnt = 0, first = null;
    (function rec() {
      if (cnt >= limit) return;
      var i = g.indexOf(0); if (i < 0) { cnt++; if (!first) first = g.slice(); return; }
      var vs = C.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (var k = 0; k < 9 && cnt < limit; k++) if (ok(g, i, vs[k])) { g[i] = vs[k]; rec(); g[i] = 0; }
    })();
    return { n: cnt, sol: first };
  }
  function make(clues) {
    var full = solve(new Array(81).fill(0), 1).sol, p = full.slice(), order = C.shuffle(C.range(81)), filled = 81;
    for (var k = 0; k < 81 && filled > clues; k++) { var i = order[k], v = p[i]; p[i] = 0; if (solve(p.slice(), 2).n !== 1) p[i] = v; else filled--; }
    return { p: p, sol: full };
  }
  var CL = { easy: 40, medium: 32, hard: 26 };
  C.register({
    id: 'sudoku', solo: true,
    s: {
      en: { notes: 'Notes', erase: 'Erase', solved: 'Solved! Well done.', mistakes: 'Mistakes' },
      zh: { notes: '笔记', erase: '擦除', solved: '完成！太棒了。', mistakes: '错误' },
      hi: { notes: 'नोट्स', erase: 'मिटाएँ', solved: 'हल हो गया! शाबाश।', mistakes: 'गलतियाँ' },
      es: { notes: 'Notas', erase: 'Borrar', solved: '¡Resuelto! Muy bien.', mistakes: 'Errores' },
      de: { notes: 'Notizen', erase: 'Löschen', solved: 'Gelöst! Gut gemacht.', mistakes: 'Fehler' }
    },
    rules: {
      en: 'Fill every empty square with a digit from 1 to 9 so that each row, each column and each 3×3 box contains every digit exactly once.\nTap a square, then a number. Notes mode lets you pencil in small candidates. Wrong digits turn red. Your game is saved automatically.',
      zh: '在每个空格中填入 1 到 9 的数字，使每行、每列和每个 3×3 宫都恰好包含每个数字一次。\n先点格子，再点数字。笔记模式可写下候选数。错误的数字会变红。进度会自动保存。',
      hi: 'हर ख़ाली खाने में 1 से 9 तक का अंक भरें ताकि हर पंक्ति, हर कॉलम और हर 3×3 बॉक्स में हर अंक ठीक एक बार हो।\nखाना टैप करें, फिर नंबर। नोट्स मोड में छोटे संभावित अंक लिख सकते हैं। गलत अंक लाल हो जाते हैं। गेम अपने आप सेव होता है।',
      es: 'Rellena cada casilla vacía con una cifra del 1 al 9 de forma que cada fila, columna y caja de 3×3 tenga todas las cifras una sola vez.\nToca una casilla y luego un número. El modo notas permite apuntar candidatos. Las cifras erróneas se ven en rojo. La partida se guarda sola.',
      de: 'Füll jedes leere Feld mit einer Ziffer von 1 bis 9, sodass jede Zeile, jede Spalte und jede 3×3-Box jede Ziffer genau einmal enthält.\nTipp ein Feld und dann eine Zahl. Im Notizen-Modus trägst du kleine Kandidaten ein. Falsche Ziffern werden rot. Das Spiel wird automatisch gespeichert.'
    },
    start: function (el, ui) {
      var st = C.store.get('sudoku.save', null), sel = -1, notesMode = false;
      var lv = (st && st.lv) || C.store.get('sudoku.lv', 'easy');
      var lvRow = h('div', { class: 'seg' }), hud = h('div', { class: 'hud' }), board = h('div'), pad = h('div', { class: 'sdpad' }), msg = h('p', { class: 'note center' });
      ['easy', 'medium', 'hard'].forEach(function (k) { lvRow.appendChild(h('button', { type: 'button', 'aria-pressed': String(k === lv), onclick: function () { lv = k; C.store.set('sudoku.lv', k); [].forEach.call(lvRow.children, function (b, i) { b.setAttribute('aria-pressed', String(['easy', 'medium', 'hard'][i] === lv)); }); fresh(); } }, ui.t(k))); });
      el.append(C.row(lvRow, C.btn('↻ ' + ui.t('newGame'), fresh, 'sm')), hud, board, pad, msg);
      function fresh() { var m = make(CL[lv]); st = { lv: lv, p: m.p, sol: m.sol, g: m.p.slice(), notes: C.range(81).map(function () { return []; }), err: 0, t: 0, done: false }; sel = -1; save(); draw(); }
      function save() { C.store.set('sudoku.save', st); }
      function put(v) {
        if (sel < 0 || st.p[sel] || st.done) return;
        if (notesMode && v) { var n = st.notes[sel], k = n.indexOf(v); if (k >= 0) n.splice(k, 1); else n.push(v); }
        else { if (v && v !== st.sol[sel] && st.g[sel] !== v) st.err++; st.g[sel] = v; st.notes[sel] = []; if (v === st.sol[sel]) clearNotes(sel, v); }
        if (st.g.every(function (x, i) { return x === st.sol[i]; })) { st.done = true; var b = ui.best(st.lv, st.t, true); msg.textContent = '🎉 ' + ui.t('solved') + ' ' + fmt(st.t) + ' · ' + ui.t('best') + ' ' + fmt(b); }
        save(); draw();
      }
      function clearNotes(i, v) { var r = (i / 9) | 0, c = i % 9; for (var j = 0; j < 81; j++) { var rr = (j / 9) | 0, cc = j % 9; if (rr === r || cc === c || ((rr / 3 | 0) === (r / 3 | 0) && (cc / 3 | 0) === (c / 3 | 0))) { var k = st.notes[j].indexOf(v); if (k >= 0) st.notes[j].splice(k, 1); } } }
      function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
      function draw() {
        hud.innerHTML = ''; hud.append(h('span', null, '⏱ ', h('b', { text: fmt(st.t) })), h('span', null, '✕ ' + ui.t('mistakes') + ': ', h('b', { text: st.err })));
        board.innerHTML = '';
        var b = h('div', { class: 'board sd', style: { '--n': 9 } }), sv = sel >= 0 ? st.g[sel] : 0;
        for (var i = 0; i < 81; i++) (function (i) {
          var r = (i / 9) | 0, c = i % 9, v = st.g[i], rel = sel >= 0 && (((sel / 9) | 0) === r || sel % 9 === c || (((sel / 9) | 0) / 3 | 0) === (r / 3 | 0) && ((sel % 9) / 3 | 0) === (c / 3 | 0));
          var cell = h('button', { type: 'button', class: 'cell' + (st.p[i] ? ' giv' : '') + (i === sel ? ' sel' : rel ? ' rel' : '') + (v && sv === v ? ' same' : '') + (v && v !== st.sol[i] ? ' bad' : '') + (c % 3 === 2 && c < 8 ? ' br' : '') + (r % 3 === 2 && r < 8 ? ' bb' : '') });
          if (v) cell.textContent = v;
          else if (st.notes[i].length) { var nn = h('span', { class: 'nts' }); for (var k = 1; k <= 9; k++) nn.appendChild(h('i', { text: st.notes[i].indexOf(k) >= 0 ? k : '' })); cell.appendChild(nn); }
          cell.onclick = function () { sel = i; draw(); };
          b.appendChild(cell);
        })(i);
        board.appendChild(b);
        pad.innerHTML = '';
        for (var k = 1; k <= 9; k++) (function (k) { var left = 9 - st.g.filter(function (x, i) { return x === k && x === st.sol[i]; }).length; pad.appendChild(h('button', { type: 'button', class: 'btn', disabled: left ? null : true, onclick: function () { put(k); } }, h('b', { text: k }), h('small', { text: left }))); })(k);
        pad.appendChild(C.btn('⌫', function () { put(0); }));
        var nb = C.btn('✎ ' + ui.t('notes'), function () { notesMode = !notesMode; draw(); }, notesMode ? 'primary' : '');
        pad.appendChild(nb);
      }
      function key(e) { if (/^[1-9]$/.test(e.key)) put(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0); else if (e.key.indexOf('Arrow') === 0) { e.preventDefault(); if (sel < 0) sel = 0; else sel = (sel + { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key] + 81) % 81; draw(); } }
      document.addEventListener('keydown', key);
      var tm = setInterval(function () { if (st && !st.done && !document.hidden) { st.t++; if (st.t % 5 === 0) save(); hud.querySelector('b').textContent = fmt(st.t); } }, 1000);
      if (st && st.g && !st.done) draw(); else fresh();
      return function () { clearInterval(tm); document.removeEventListener('keydown', key); if (st) save(); };
    }
  });
  C.css('sd-css', '.board.sd{border:2px solid var(--fg);gap:0;width:min(94vw,calc(100dvh - 320px),540px)}.sd .cell{background:var(--bg);border:1px solid var(--line);font-size:min(6vw,28px);color:var(--acc);border-radius:0}.sd .cell.giv{color:var(--fg);font-weight:700}.sd .cell.br{border-right:2px solid var(--fg)}.sd .cell.bb{border-bottom:2px solid var(--fg)}.sd .cell.rel{background:var(--hover)}.sd .cell.same{background:rgba(30,136,229,.18)}.sd .cell.sel{background:rgba(30,136,229,.35)}.sd .cell.bad{color:var(--bad)}.nts{display:grid;grid-template-columns:repeat(3,1fr);width:100%;height:100%;font-size:min(2.2vw,11px);color:var(--mut);font-style:normal}.nts i{font-style:normal;display:grid;place-items:center}.sdpad{display:grid;grid-template-columns:repeat(11,1fr);gap:4px;width:min(96vw,600px)}.sdpad .btn{padding:4px 0;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}.sdpad .btn b{font-size:20px}.sdpad .btn small{font-size:10px;color:var(--mut)}@media (max-width:520px){.sdpad{grid-template-columns:repeat(6,1fr)}.sdpad .btn:nth-last-child(-n+2){grid-column:span 3}}');
})();
