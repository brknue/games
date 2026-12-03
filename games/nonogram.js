/* Nonogram — paint the grid so every row and column matches its number clues. Puzzles are generated and only kept
   when a line-by-line logic solver can finish them, so they never need guessing and have exactly one solution. */
(function () {
  var C = CrbG, h = C.h;
  var SIZES = [[5, 'easy'], [10, 'medium'], [15, 'hard']];

  /* ---------- logic ---------- */
  function clues(line) { var out = [], run = 0; line.forEach(function (v) { if (v === 1) run++; else if (run) { out.push(run); run = 0; } }); if (run) out.push(run); return out.length ? out : [0]; }
  /* one line: cells -1 unknown / 0 empty / 1 filled → returns new cells (or null if impossible) */
  function solveLine(cl, line) {
    var n = line.length, k = cl[0] === 0 ? 0 : cl.length, memo = {};
    function f(i, j) {
      if (i >= n) return j === k;
      var key = i * 64 + j; if (memo[key] != null) return memo[key];
      var r = false;
      if (j === k) { r = true; for (var q = i; q < n; q++) if (line[q] === 1) { r = false; break; } }
      else {
        if (line[i] !== 1 && f(i + 1, j)) r = true;
        if (!r && fits(i, cl[j])) { var nx = i + cl[j]; if (nx >= n) r = j + 1 === k; else r = f(nx + 1, j + 1); }
      }
      return (memo[key] = r);
    }
    function fits(i, len) { if (i + len > n) return false; for (var q = i; q < i + len; q++) if (line[q] === 0) return false; return i + len === n || line[i + len] !== 1; }
    if (!f(0, 0)) return null;
    var canF = new Array(n).fill(false), canE = new Array(n).fill(false), seen = {}, st = [[0, 0]];
    while (st.length) {
      var x = st.pop(), i = x[0], j = x[1], sk = i * 64 + j;
      if (seen[sk] || i >= n) continue; seen[sk] = 1;
      if (j === k) { for (var q = i; q < n; q++) canE[q] = true; continue; }
      if (line[i] !== 1 && f(i + 1, j)) { canE[i] = true; st.push([i + 1, j]); }
      if (fits(i, cl[j])) {
        var nx = i + cl[j];
        var good = nx >= n ? j + 1 === k : f(nx + 1, j + 1);
        if (good) { for (var z = i; z < nx; z++) canF[z] = true; if (nx < n) { canE[nx] = true; st.push([nx + 1, j + 1]); } }
      }
    }
    return line.map(function (v, i) { return canF[i] && !canE[i] ? 1 : canE[i] && !canF[i] ? 0 : v; });
  }
  /* solve by lines only; returns true if fully determined */
  function logicSolvable(n, rows, cols) {
    var g = new Array(n * n).fill(-1), changed = true, guard = 0;
    while (changed && guard++ < 200) {
      changed = false;
      for (var r = 0; r < n; r++) {
        var line = g.slice(r * n, r * n + n), res = solveLine(rows[r], line);
        if (!res) return false;
        for (var c = 0; c < n; c++) if (res[c] !== line[c]) { g[r * n + c] = res[c]; changed = true; }
      }
      for (var c2 = 0; c2 < n; c2++) {
        var col = []; for (var r2 = 0; r2 < n; r2++) col.push(g[r2 * n + c2]);
        var res2 = solveLine(cols[c2], col);
        if (!res2) return false;
        for (var r3 = 0; r3 < n; r3++) if (res2[r3] !== col[r3]) { g[r3 * n + c2] = res2[r3]; changed = true; }
      }
    }
    return g.indexOf(-1) < 0;
  }
  function makeClues(n, sol) {
    var rows = [], cols = [];
    for (var r = 0; r < n; r++) rows.push(clues(sol.slice(r * n, r * n + n)));
    for (var c = 0; c < n; c++) { var col = []; for (var r2 = 0; r2 < n; r2++) col.push(sol[r2 * n + c]); cols.push(clues(col)); }
    return { rows: rows, cols: cols };
  }
  /* random picture: noise smoothed into blobs, optionally mirrored for a "drawn" look */
  function generate(n) {
    for (var tries = 0; tries < 400; tries++) {
      var dens = 0.5 + Math.random() * 0.15, g = [];
      for (var i = 0; i < n * n; i++) g.push(Math.random() < dens ? 1 : 0);
      for (var pass = 0; pass < (n === 10 ? 2 : 1); pass++) {
        var g2 = g.slice();
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
          var cnt = 0, tot = 0;
          for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { var rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n) { tot++; cnt += g[rr * n + cc]; } }
          g2[r * n + c] = cnt * 2 > tot ? 1 : cnt * 2 === tot ? g[r * n + c] : 0;
        }
        g = g2;
      }
      if (Math.random() < 0.45) for (var r4 = 0; r4 < n; r4++) for (var c4 = 0; c4 < n / 2; c4++) g[r4 * n + (n - 1 - c4)] = g[r4 * n + c4];
      var filled = g.reduce(function (a, v) { return a + v; }, 0);
      if (filled < n * n * 0.35 || filled > n * n * 0.75) continue;
      var cl = makeClues(n, g);
      if (cl.rows.concat(cl.cols).some(function (x) { return x[0] === 0; }) && n > 5) continue;
      if (logicSolvable(n, cl.rows, cl.cols)) return { n: n, sol: g, rows: cl.rows, cols: cl.cols };
    }
    // fallback that is always solvable: a framed plus
    var f = []; for (var a = 0; a < n * n; a++) { var y = (a / n) | 0, x = a % n; f.push(y === 0 || x === 0 || y === n - 1 || x === n - 1 || y === (n >> 1) || x === (n >> 1) ? 1 : 0); }
    var c5 = makeClues(n, f); return { n: n, sol: f, rows: c5.rows, cols: c5.cols };
  }

  /* ---------- game ---------- */
  function start(el, ui) {
    var sizeIdx = C.store.get('nonogram.size', 0), check = C.store.get('nonogram.check', true), tool = 'fill';
    var P, cells, undoStack, mistakes, hints, t0, timer = null, won, drag = null;
    var bar = h('div', { class: 'brow' }), hud = h('div', { class: 'hud' }), boardBox = h('div', { class: 'nonowrap' }), msg = h('p', { class: 'note center' });
    el.append(bar, hud, boardBox, msg);
    function drawBar() {
      bar.innerHTML = '';
      var sizes = h('span', { class: 'seg' }, SIZES.map(function (s, i) { return h('button', { type: 'button', 'aria-pressed': String(i === sizeIdx), onclick: function () { sizeIdx = i; C.store.set('nonogram.size', i); newPuzzle(); } }, s[0] + '×' + s[0]); }));
      var tools = h('span', { class: 'seg' },
        h('button', { type: 'button', 'aria-pressed': String(tool === 'fill'), onclick: function () { tool = 'fill'; drawBar(); } }, '■ ' + ui.t('fill')),
        h('button', { type: 'button', 'aria-pressed': String(tool === 'mark'), onclick: function () { tool = 'mark'; drawBar(); } }, '✕ ' + ui.t('mark')));
      var chk = h('label', { class: 'nonochk' }, h('input', { type: 'checkbox', checked: check ? true : null, onchange: function (e) { check = e.target.checked; C.store.set('nonogram.check', check); } }), ' ' + ui.t('check'));
      bar.append(sizes, tools, C.btn('↶ ' + ui.t('undo'), undo, 'sm'), C.btn('💡 ' + ui.t('hint'), hint, 'sm'), C.btn('↻ ' + ui.t('newGame'), newPuzzle, 'sm'), chk);
    }
    function newPuzzle() {
      P = generate(SIZES[sizeIdx][0]);
      cells = new Array(P.n * P.n).fill(0); // 0 empty, 1 filled, 2 marked ✕, 3 wrong (shown as red ✕)
      undoStack = []; mistakes = 0; hints = 0; won = false; t0 = Date.now(); msg.textContent = '';
      drawBar(); drawBoard(); tick();
    }
    function tick() {
      clearInterval(timer);
      timer = setInterval(function () { if (!won) paintHud(); }, 1000);
      paintHud();
    }
    function elapsed() { return Math.floor((Date.now() - t0) / 1000); }
    function fmt(sec) { return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
    function paintHud() {
      var best = ui.best('time' + P.n, null);
      hud.innerHTML = '';
      hud.append(h('span', null, ui.t('time') + ' ', h('b', { text: fmt(elapsed()) })), h('span', null, ui.t('mistakes') + ' ', h('b', { text: mistakes })),
        h('span', null, ui.t('hints') + ' ', h('b', { text: hints })));
      if (best != null) hud.append(h('span', null, ui.t('best') + ' ', h('b', { text: fmt(best) })));
    }
    function rowDone(r) { for (var c = 0; c < P.n; c++) if ((cells[r * P.n + c] === 1) !== (P.sol[r * P.n + c] === 1)) return false; return true; }
    function colDone(c) { for (var r = 0; r < P.n; r++) if ((cells[r * P.n + c] === 1) !== (P.sol[r * P.n + c] === 1)) return false; return true; }
    var gridEl, cellEls;
    function drawBoard() {
      var n = P.n, maxR = Math.max.apply(null, P.rows.map(function (x) { return x.length; })), maxC = Math.max.apply(null, P.cols.map(function (x) { return x.length; }));
      boardBox.innerHTML = '';
      gridEl = h('div', { class: 'nono' + (won ? ' won' : ''), style: { '--n': n, '--cr': maxR, '--cc': maxC } });
      gridEl.appendChild(h('div', { class: 'corner' }));
      var colClues = h('div', { class: 'cclues' });
      P.cols.forEach(function (cl, c) { colClues.appendChild(h('div', { class: 'cc' + (colDone(c) ? ' done' : '') + (c % 5 === 4 && c < n - 1 ? ' sep' : '') }, cl.map(function (v) { return h('span', { text: v }); }))); });
      var rowClues = h('div', { class: 'rclues' });
      P.rows.forEach(function (cl, r) { rowClues.appendChild(h('div', { class: 'rc' + (rowDone(r) ? ' done' : '') + (r % 5 === 4 && r < n - 1 ? ' sep' : '') }, cl.map(function (v) { return h('span', { text: v }); }))); });
      var field = h('div', { class: 'field' });
      cellEls = [];
      for (var i = 0; i < n * n; i++) {
        var r = (i / n) | 0, c = i % n;
        var ce = h('div', { class: 'nc s' + cells[i] + (c % 5 === 4 && c < n - 1 ? ' vr' : '') + (r % 5 === 4 && r < n - 1 ? ' hr' : '') + (won && P.sol[i] ? ' pic' : ''), 'data-i': i, role: 'gridcell' });
        cellEls.push(ce); field.appendChild(ce);
      }
      gridEl.append(colClues, rowClues, field);
      boardBox.appendChild(gridEl);
      bindPointer(field);
    }
    function repaint(i) {
      var n = P.n, r = (i / n) | 0, c = i % n;
      cellEls[i].className = 'nc s' + cells[i] + (c % 5 === 4 && c < n - 1 ? ' vr' : '') + (r % 5 === 4 && r < n - 1 ? ' hr' : '');
      gridEl.querySelectorAll('.rc')[r].classList.toggle('done', rowDone(r));
      gridEl.querySelectorAll('.cc')[c].classList.toggle('done', colDone(c));
    }
    /* drag painting: the action is decided by the first cell, and the stroke is locked to its row or column */
    function bindPointer(field) {
      function idxAt(e) { var t = document.elementFromPoint(e.clientX, e.clientY); return t && t.classList && t.classList.contains('nc') ? +t.getAttribute('data-i') : -1; }
      field.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      field.addEventListener('pointerdown', function (e) {
        if (won) return;
        var i = idxAt(e); if (i < 0) return;
        e.preventDefault();
        var useMark = tool === 'mark' || e.button === 2;
        var cur = cells[i], target;
        if (useMark) target = cur === 2 ? 0 : (cur === 0 ? 2 : -1);
        else target = cur === 1 ? 0 : (cur === 0 ? 1 : -1);
        if (target < 0) return;
        drag = { start: i, target: target, axis: null, batch: [] };
        try { field.setPointerCapture(e.pointerId); } catch (x) {}
        setCell(i);
      });
      field.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var i = idxAt(e); if (i < 0 || i === drag.last) return;
        var n = P.n, sr = (drag.start / n) | 0, sc = drag.start % n, r = (i / n) | 0, c = i % n;
        if (!drag.axis && (r !== sr || c !== sc)) drag.axis = r === sr ? 'row' : c === sc ? 'col' : null;
        if (drag.axis === 'row') i = sr * n + c; else if (drag.axis === 'col') i = r * n + sc; else return;
        // fill every cell between the start and here
        var a = drag.axis === 'row' ? Math.min(sc, c) : Math.min(sr, r), b = drag.axis === 'row' ? Math.max(sc, c) : Math.max(sr, r);
        for (var k = a; k <= b; k++) setCell(drag.axis === 'row' ? sr * n + k : k * n + sc);
        drag.last = i;
      });
      function end() { if (drag && drag.batch.length) { undoStack.push(drag.batch); afterMove(); } drag = null; }
      field.addEventListener('pointerup', end); field.addEventListener('pointercancel', end);
    }
    /* a stroke either fills (1), marks (2) or erases (0) – erasing only touches cells in the same state as the first one */
    function setCell(i) {
      var from = cells[i], to = drag.target;
      if (to === -9) return; // stroke stopped after a mistake
      if (to === 0) { if (drag.eraseFrom == null) drag.eraseFrom = from; if (from !== drag.eraseFrom || from === 0) return; }
      else if (from !== 0) return;
      if (to === 1 && check && P.sol[i] !== 1) { cells[i] = 3; mistakes++; drag.batch.push([i, from, 3]); repaint(i); paintHud(); drag.target = -9; return; }
      cells[i] = to; drag.batch.push([i, from, to]); repaint(i);
    }
    function afterMove() {
      var n = P.n, ok = true;
      for (var i = 0; i < n * n; i++) if ((cells[i] === 1) !== (P.sol[i] === 1)) { ok = false; break; }
      if (ok) win();
    }
    function undo() { if (won || !undoStack.length) return; undoStack.pop().reverse().forEach(function (u) { cells[u[0]] = u[1]; repaint(u[0]); }); }
    function hint() {
      if (won) return;
      var wrong = []; for (var i = 0; i < cells.length; i++) { var want = P.sol[i] === 1; if ((cells[i] === 1) !== want || (!want && cells[i] === 0)) wrong.push(i); }
      var pick = wrong.filter(function (i) { return P.sol[i] === 1 || cells[i] === 1; });
      if (!pick.length) pick = wrong;
      if (!pick.length) return;
      var k = C.pick(pick), from = cells[k];
      cells[k] = P.sol[k] === 1 ? 1 : 2; hints++;
      undoStack.push([[k, from, cells[k]]]); repaint(k); paintHud();
      var c = cellEls[k]; c.classList.add('flash'); setTimeout(function () { c.classList.remove('flash'); }, 900);
      afterMove();
    }
    function win() {
      won = true; clearInterval(timer);
      var t = elapsed(), best = null;
      if (!hints) best = ui.best('time' + P.n, t, true);
      drawBoard(); paintHud();
      msg.innerHTML = '';
      msg.append('🎉 ' + ui.t('solved', { t: fmt(t) }) + (best === t && !hints ? ' ' + ui.t('newBest') : ''), ' ', C.btn('↻ ' + ui.t('next'), newPuzzle, 'primary sm'));
    }
    newPuzzle();
    return function () { clearInterval(timer); };
  }
  C.css('nono-css', [
    '.nonowrap{width:100%;display:flex;justify-content:center;overflow:auto;padding:4px 0}',
    '.nono{--cs:min(calc((min(96vw,760px) - 8px) / (var(--n) + var(--cr) * .62)),calc((100dvh - 280px) / (var(--n) + var(--cc) * .62)),44px);display:grid;grid-template-columns:calc(var(--cr) * .62 * var(--cs)) calc(var(--n) * var(--cs));grid-template-rows:calc(var(--cc) * .62 * var(--cs)) calc(var(--n) * var(--cs));user-select:none;-webkit-user-select:none}',
    '.nono .cclues{display:grid;grid-template-columns:repeat(var(--n),var(--cs))}.nono .cc{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:calc(var(--cs) * .48);line-height:1.15;padding-bottom:3px;border-left:1px solid transparent}',
    '.nono .rclues{display:grid;grid-template-rows:repeat(var(--n),var(--cs))}.nono .rc{display:flex;justify-content:flex-end;align-items:center;gap:calc(var(--cs) * .2);font-size:calc(var(--cs) * .48);padding-right:4px}',
    '.nono .cc.done,.nono .rc.done{color:var(--mut);opacity:.45}.nono .cc.sep{border-right:2px solid transparent}',
    '.nono .field{display:grid;grid-template-columns:repeat(var(--n),var(--cs));grid-template-rows:repeat(var(--n),var(--cs));border:2px solid var(--fg);touch-action:none}',
    '.nono .nc{border-right:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--bg);position:relative;cursor:pointer}',
    '.nono .nc.vr{border-right:2px solid var(--fg)}.nono .nc.hr{border-bottom:2px solid var(--fg)}',
    '.nono .nc.s1{background:var(--fg)}',
    '.nono .nc.s2::after,.nono .nc.s3::after{content:"✕";position:absolute;inset:0;display:grid;place-items:center;font-size:calc(var(--cs) * .6);color:var(--mut)}.nono .nc.s3::after{color:#e53935;font-weight:700}',
    '.nono .nc.flash{outline:3px solid #fbc02d;outline-offset:-3px}',
    '.nono.won .nc{cursor:default}.nono.won .nc.pic{background:linear-gradient(135deg,#1e88e5,#8e24aa)}.nono.won .nc.s2::after,.nono.won .nc.s3::after{content:""}',
    '.nonochk{display:inline-flex;align-items:center;gap:4px;font-size:14px;cursor:pointer}'
  ].join(''));
  C.register({
    id: 'nonogram', solo: true, start: start,
    s: {
      en: { fill: 'Fill', mark: 'Mark', check: 'Check as I go', hint: 'Hint', hints: 'Hints', mistakes: 'Mistakes', solved: 'Solved in {t}!', newBest: 'New best time!' },
      zh: { fill: '涂色', mark: '标记', check: '即时检查', hint: '提示', hints: '提示次数', mistakes: '错误', solved: '用时 {t} 完成！', newBest: '新纪录！' },
      hi: { fill: 'भरें', mark: 'निशान', check: 'साथ-साथ जाँचें', hint: 'संकेत', hints: 'संकेत', mistakes: 'गलतियाँ', solved: '{t} में हल हुआ!', newBest: 'नया सबसे अच्छा समय!' },
      es: { fill: 'Rellenar', mark: 'Marcar', check: 'Comprobar al jugar', hint: 'Pista', hints: 'Pistas', mistakes: 'Errores', solved: '¡Resuelto en {t}!', newBest: '¡Nuevo mejor tiempo!' },
      de: { fill: 'Füllen', mark: 'Markieren', check: 'Sofort prüfen', hint: 'Tipp', hints: 'Tipps', mistakes: 'Fehler', solved: 'Gelöst in {t}!', newBest: 'Neue Bestzeit!' }
    },
    rules: {
      en: 'The numbers next to each row and above each column tell you the lengths of the filled blocks in that line, in order. Between two blocks there is at least one empty cell.\nFill cells to reveal the hidden picture. Use Mark (or right-click) to put an ✕ in cells you know are empty. Drag to fill several cells in a line.\nEvery puzzle can be solved by logic alone. With “Check as I go” a wrong fill is shown as a red ✕ and counts as a mistake.',
      zh: '每行左边和每列上方的数字，按顺序表示这一行（列）中连续涂色块的长度。两个色块之间至少有一个空格。\n涂色以揭开隐藏的图画。用“标记”（或右键）在确定为空的格子里画 ✕。拖动可以一次涂一整段。\n每道题只靠逻辑就能解开。开启“即时检查”时，涂错的格子会显示红色 ✕ 并记为错误。',
      hi: 'हर पंक्ति के बगल और हर कॉलम के ऊपर के नंबर बताते हैं कि उस लाइन में भरे हुए ब्लॉक कितने लंबे हैं, क्रम से। दो ब्लॉकों के बीच कम से कम एक ख़ाली खाना होता है।\nछिपी तस्वीर दिखाने के लिए खाने भरें। जिन खानों को आप ख़ाली जानते हैं, उनमें “निशान” (या राइट-क्लिक) से ✕ लगाएँ। एक लाइन में कई खाने भरने के लिए खींचें।\nहर पहेली सिर्फ़ तर्क से हल हो सकती है। “साथ-साथ जाँचें” चालू हो तो गलत भरा खाना लाल ✕ बनता है और गलती गिनी जाती है।',
      es: 'Los números junto a cada fila y sobre cada columna indican, en orden, la longitud de los bloques rellenos de esa línea. Entre dos bloques hay al menos una casilla vacía.\nRellena casillas para descubrir el dibujo oculto. Usa Marcar (o clic derecho) para poner una ✕ en las casillas que sabes que están vacías. Arrastra para rellenar varias en línea.\nTodos los puzles se resuelven solo con lógica. Con «Comprobar al jugar», una casilla mal rellenada se muestra como ✕ roja y cuenta como error.',
      de: 'Die Zahlen neben jeder Zeile und über jeder Spalte geben der Reihe nach die Längen der gefüllten Blöcke in dieser Linie an. Zwischen zwei Blöcken liegt mindestens ein leeres Feld.\nFülle Felder, um das versteckte Bild aufzudecken. Mit Markieren (oder Rechtsklick) setzt du ein ✕ in Felder, die sicher leer sind. Ziehen füllt mehrere Felder in einer Linie.\nJedes Rätsel ist allein durch Logik lösbar. Mit „Sofort prüfen“ wird eine falsche Füllung als rotes ✕ gezeigt und als Fehler gezählt.'
    },
    selftest: function () {
      for (var k = 0; k < 6; k++) { var P = generate(SIZES[k % 3][0]); var cl = makeClues(P.n, P.sol); if (!logicSolvable(P.n, cl.rows, cl.cols)) throw new Error('generated puzzle not solvable'); }
    }
  });
  C.games.nonogram._t = { generate: generate, solveLine: solveLine, logicSolvable: logicSolvable, clues: clues };
})();
