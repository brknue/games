/* Mines — tap to reveal, long-press or flag mode to flag. First tap is always safe. */
(function () {
  var C = CrbG, h = C.h;
  var LV = { easy: [9, 9, 10], medium: [12, 14, 28], hard: [14, 20, 50] };
  C.register({
    id: 'mines', solo: true,
    s: {
      en: { flag: 'Flag mode', mines: 'Mines', boom: 'Boom! You hit a mine.', clear: 'Field cleared!' },
      zh: { flag: '插旗模式', mines: '地雷', boom: '轰！你踩到地雷了。', clear: '雷区已清空！' },
      hi: { flag: 'झंडा मोड', mines: 'माइंस', boom: 'धमाका! माइन पर पैर पड़ गया।', clear: 'मैदान साफ़!' },
      es: { flag: 'Modo bandera', mines: 'Minas', boom: '¡Bum! Pisaste una mina.', clear: '¡Campo despejado!' },
      de: { flag: 'Flaggen-Modus', mines: 'Minen', boom: 'Bumm! Du hast eine Mine erwischt.', clear: 'Feld geräumt!' }
    },
    rules: {
      en: 'Tap a square to reveal it. A number shows how many mines touch that square (also diagonally). Empty areas open by themselves.\nMark mines with a flag: long-press a square or switch on flag mode. Reveal every safe square to win. Your first tap is always safe.',
      zh: '点击方块将其翻开。数字表示周围（含斜向）有几颗地雷。空白区域会自动展开。\n长按方块或打开插旗模式来标记地雷。翻开所有安全方块即获胜。第一次点击永远安全。',
      hi: 'खाना खोलने के लिए टैप करें। नंबर बताता है कि उस खाने को (तिरछे भी) कितनी माइन छूती हैं। ख़ाली हिस्से अपने आप खुलते हैं।\nमाइन पर झंडा लगाएँ: खाने को देर तक दबाएँ या झंडा मोड चालू करें। सारे सुरक्षित खाने खोलकर जीतें। पहला टैप हमेशा सुरक्षित है।',
      es: 'Toca una casilla para descubrirla. El número indica cuántas minas la tocan (también en diagonal). Las zonas vacías se abren solas.\nMarca minas con una bandera: mantén pulsada una casilla o activa el modo bandera. Descubre todas las casillas seguras para ganar. El primer toque siempre es seguro.',
      de: 'Tipp ein Feld an, um es aufzudecken. Die Zahl zeigt, wie viele Minen es berühren (auch diagonal). Leere Bereiche öffnen sich von selbst.\nMarkier Minen mit einer Flagge: Feld lange drücken oder den Flaggen-Modus einschalten. Deck alle sicheren Felder auf, um zu gewinnen. Der erste Tipp ist immer sicher.'
    },
    start: function (el, ui) {
      var lv = C.store.get('mines.lv', 'easy'), W, H, M, mines, open, flag, started, over, flagMode = false, t0 = 0, timer = null;
      var hud = h('div', { class: 'hud' }), board = h('div'), msg = h('p', { class: 'note center' });
      var lvRow = h('div', { class: 'seg' });
      ['easy', 'medium', 'hard'].forEach(function (k) { lvRow.appendChild(h('button', { type: 'button', 'aria-pressed': String(k === lv), onclick: function () { lv = k; C.store.set('mines.lv', k); [].forEach.call(lvRow.children, function (b, i) { b.setAttribute('aria-pressed', String(['easy', 'medium', 'hard'][i] === lv)); }); reset(); } }, ui.t(k))); });
      var flagBtn = C.btn('🚩 ' + ui.t('flag'), function () { flagMode = !flagMode; flagBtn.classList.toggle('primary', flagMode); }, 'sm');
      el.append(C.row(lvRow, flagBtn, C.btn('↻ ' + ui.t('newGame'), reset, 'sm')), hud, board, msg);
      function nb(i) { var x = i % W, y = (i / W) | 0, o = []; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; var xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) o.push(yy * W + xx); } return o; }
      function cnt(i) { return nb(i).filter(function (j) { return mines[j]; }).length; }
      function reset() {
        var d = LV[lv]; W = d[0]; H = d[1]; M = d[2];
        if (window.innerWidth < window.innerHeight && W > H) { var t = W; W = H; H = t; }
        if (window.innerWidth > window.innerHeight && H > W) { var t2 = W; W = H; H = t2; }
        mines = new Array(W * H).fill(false); open = new Array(W * H).fill(false); flag = new Array(W * H).fill(false);
        started = false; over = false; clearInterval(timer); msg.textContent = ''; draw();
      }
      function plant(safe) {
        var ban = nb(safe).concat([safe]), c = 0;
        while (c < M) { var i = C.rnd(W * H); if (!mines[i] && ban.indexOf(i) < 0) { mines[i] = true; c++; } }
        started = true; t0 = Date.now(); timer = setInterval(drawHud, 1000);
      }
      function reveal(i) {
        var st = [i];
        while (st.length) { var j = st.pop(); if (open[j] || flag[j]) continue; open[j] = true; if (!mines[j] && cnt(j) === 0) nb(j).forEach(function (k) { if (!open[k]) st.push(k); }); }
      }
      function tap(i, asFlag) {
        if (over) return;
        if (asFlag) { if (!open[i]) { flag[i] = !flag[i]; draw(); } return; }
        if (flag[i]) return;
        if (!started) plant(i);
        if (open[i]) { // chord: open neighbours when flags match
          var n = cnt(i); if (n && nb(i).filter(function (k) { return flag[k]; }).length === n) nb(i).forEach(function (k) { if (!flag[k] && !open[k]) { if (mines[k]) lose(k); else reveal(k); } });
        } else if (mines[i]) { lose(i); return draw(); } else reveal(i);
        if (!over && open.filter(Boolean).length === W * H - M) { over = true; clearInterval(timer); var sec = Math.round((Date.now() - t0) / 1000); var b = ui.best(lv, sec, true); msg.textContent = '🎉 ' + ui.t('clear') + ' ' + ui.t('time') + ': ' + sec + 's · ' + ui.t('best') + ': ' + b + 's'; mines.forEach(function (m, k) { if (m) flag[k] = true; }); }
        draw();
      }
      function lose(i) { over = true; clearInterval(timer); open[i] = true; mines.forEach(function (m, k) { if (m) open[k] = true; }); msg.textContent = '💥 ' + ui.t('boom'); }
      function drawHud() { hud.innerHTML = ''; hud.append(h('span', null, '💣 ', h('b', { text: M - flag.filter(Boolean).length })), h('span', null, '⏱ ', h('b', { text: started ? Math.round(((over ? Date.now() : Date.now()) - t0) / 1000) : 0 }))); }
      function draw() {
        drawHud();
        board.innerHTML = '';
        var b = h('div', { class: 'board mn', style: { '--n': W, '--m': H } });
        for (var i = 0; i < W * H; i++) (function (i) {
          var c = h('button', { type: 'button', class: 'cell' + (open[i] ? ' op' : '') + (open[i] && mines[i] ? ' bm' : '') });
          if (open[i]) { if (mines[i]) c.textContent = '💣'; else { var n = cnt(i); if (n) { c.textContent = n; c.classList.add('n' + n); } } }
          else if (flag[i]) c.textContent = '🚩';
          var pt = null, long = false;
          c.addEventListener('pointerdown', function () { long = false; pt = setTimeout(function () { long = true; tap(i, true); if (navigator.vibrate) navigator.vibrate(20); }, 420); });
          c.addEventListener('pointerup', function () { clearTimeout(pt); });
          c.addEventListener('pointerleave', function () { clearTimeout(pt); });
          c.addEventListener('contextmenu', function (e) { e.preventDefault(); if (!long) tap(i, true); long = true; });
          c.addEventListener('click', function () { if (long) { long = false; return; } tap(i, flagMode); });
          b.appendChild(c);
        })(i);
        board.appendChild(b);
      }
      reset();
      return function () { clearInterval(timer); };
    }
  });
  C.css('mn-css', '.board.mn{gap:2px;background:var(--line);padding:2px;width:min(96vw,calc((100dvh - 250px) * var(--n) / var(--m)),620px)}.mn .cell{background:#90a4ae;border-radius:3px;font-weight:800;font-size:min(4.6vw,22px);-webkit-touch-callout:none}.mn .cell.op{background:var(--bg)}.mn .cell.bm{background:#ef9a9a}.mn .n1{color:#1e88e5}.mn .n2{color:#43a047}.mn .n3{color:#e53935}.mn .n4{color:#5e35b1}.mn .n5{color:#8d6e63}.mn .n6{color:#00897b}.mn .n7,.mn .n8{color:#555}');
})();
