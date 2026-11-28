/* Snake — arrows / WASD, swipe, or the on-screen pad. */
(function () {
  var C = CrbG, h = C.h;
  C.register({
    id: 'snake', solo: true,
    s: {
      en: { hint: 'Swipe, use the arrow keys or the buttons.', walls: 'Walls', wrap: 'No walls' },
      zh: { hint: '滑动屏幕、方向键或按钮控制。', walls: '有墙', wrap: '无墙' },
      hi: { hint: 'स्वाइप करें, ऐरो कीज़ या बटन इस्तेमाल करें।', walls: 'दीवारें', wrap: 'बिना दीवार' },
      es: { hint: 'Desliza, usa las flechas o los botones.', walls: 'Con muros', wrap: 'Sin muros' },
      de: { hint: 'Wischen, Pfeiltasten oder die Knöpfe benutzen.', walls: 'Mit Wänden', wrap: 'Ohne Wände' }
    },
    rules: {
      en: 'Steer the snake to the apples. Every apple makes it longer and a bit faster.\nDon’t run into yourself (or into the wall when walls are on). Swipe, use the arrow keys/WASD or the on-screen buttons. Space or a tap pauses.',
      zh: '控制蛇去吃苹果。每吃一个苹果，蛇就会变长并稍微变快。\n不要撞到自己（开启墙壁时也不能撞墙）。可用滑动、方向键/WASD 或屏幕按钮控制。空格或点击暂停。',
      hi: 'साँप को सेबों तक ले जाएँ। हर सेब से वह लंबा और थोड़ा तेज़ होता है।\nख़ुद से न टकराएँ (दीवारें चालू हों तो दीवार से भी नहीं)। स्वाइप, ऐरो कीज़/WASD या स्क्रीन बटन इस्तेमाल करें। स्पेस या टैप से रोकें।',
      es: 'Guía a la serpiente hasta las manzanas. Cada una la hace más larga y algo más rápida.\nNo choques contigo (ni con el muro si hay muros). Desliza, usa flechas/WASD o los botones. Espacio o un toque pausa.',
      de: 'Steuere die Schlange zu den Äpfeln. Jeder Apfel macht sie länger und etwas schneller.\nBeiß dich nicht selbst (und fahr nicht gegen die Wand, wenn Wände an sind). Wischen, Pfeiltasten/WASD oder die Knöpfe. Leertaste oder Tippen pausiert.'
    },
    start: function (el, ui) {
      var N = 20, walls = C.store.get('snake.walls', true), cv = h('canvas', { class: 'game', width: 400, height: 400 }), ctx = cv.getContext && cv.getContext('2d');
      var hud = h('div', { class: 'hud' }), info = h('p', { class: 'note center', text: ui.t('hint') });
      var snake, dir, queue, food, score, alive, paused, acc = 0, last = 0, raf = 0, running = false;
      var wallBtn = C.btn('', function () { walls = !walls; C.store.set('snake.walls', walls); wallBtn.textContent = walls ? '🧱 ' + ui.t('walls') : '🌀 ' + ui.t('wrap'); reset(); }, 'sm');
      wallBtn.textContent = walls ? '🧱 ' + ui.t('walls') : '🌀 ' + ui.t('wrap');
      function turn(d) { var l = queue.length ? queue[queue.length - 1] : dir; if (d[0] === -l[0] && d[1] === -l[1]) return; if (d[0] === l[0] && d[1] === l[1]) return; if (queue.length < 3) queue.push(d); if (!running && alive) go(); }
      var U = [0, -1], D = [0, 1], Lf = [-1, 0], R = [1, 0];
      var pad = h('div', { class: 'pad' }, h('span'), C.btn('▲', function () { turn(U); }), h('span'), C.btn('◀', function () { turn(Lf); }), C.btn('▼', function () { turn(D); }), C.btn('▶', function () { turn(R); }));
      el.append(C.row(wallBtn, C.btn('↻ ' + ui.t('restart'), reset, 'sm')), hud, cv, pad, info);
      function size() { var s = Math.min(el.clientWidth || 400, window.innerHeight - 330, 520); s = Math.max(240, s); cv.style.width = s + 'px'; cv.style.height = s + 'px'; }
      function place() { for (;;) { var f = [C.rnd(N), C.rnd(N)]; if (!snake.some(function (p) { return p[0] === f[0] && p[1] === f[1]; })) return f; } }
      function reset() { snake = [[9, 10], [8, 10], [7, 10]]; dir = R; queue = []; score = 0; alive = true; paused = false; running = false; food = place(); cancelAnimationFrame(raf); draw(); }
      function go() { running = true; last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); }
      function speed() { return Math.max(55, 150 - score * 3); }
      function loop(t) {
        if (!running) return;
        acc += t - last; last = t;
        while (acc >= speed() && alive && !paused) { acc -= speed(); step(); }
        draw();
        if (alive) raf = requestAnimationFrame(loop);
      }
      function step() {
        if (queue.length) dir = queue.shift();
        var hd = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
        if (!walls) { hd[0] = (hd[0] + N) % N; hd[1] = (hd[1] + N) % N; }
        var eat = hd[0] === food[0] && hd[1] === food[1];
        var body = eat ? snake : snake.slice(0, -1);
        if (hd[0] < 0 || hd[1] < 0 || hd[0] >= N || hd[1] >= N || body.some(function (p) { return p[0] === hd[0] && p[1] === hd[1]; })) {
          alive = false; running = false; var b = ui.best((walls ? 'w' : 'n'), score); info.textContent = '💀 ' + ui.t('gameOver') + ' · ' + ui.t('score') + ' ' + score + ' · ' + ui.t('best') + ' ' + b; return;
        }
        snake.unshift(hd); if (eat) { score++; food = place(); } else snake.pop();
      }
      function draw() {
        hud.innerHTML = ''; hud.append(h('span', null, '🍎 ', h('b', { text: score })), h('span', null, '🏆 ', h('b', { text: ui.best(walls ? 'w' : 'n') || 0 })));
        if (!ctx) return;
        var c = 400 / N, dark = document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.fillStyle = dark ? '#0b140b' : '#e8f5e9'; ctx.fillRect(0, 0, 400, 400);
        ctx.fillStyle = dark ? '#112211' : '#dcefdc';
        for (var y = 0; y < N; y++) for (var x = (y % 2); x < N; x += 2) ctx.fillRect(x * c, y * c, c, c);
        if (walls) { ctx.strokeStyle = '#795548'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 394, 394); }
        ctx.font = (c * 0.9) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🍎', food[0] * c + c / 2, food[1] * c + c / 2 + 1);
        snake.forEach(function (p, i) { ctx.fillStyle = i === 0 ? '#1b5e20' : (i % 2 ? '#43a047' : '#388e3c'); var m = i === 0 ? 1 : 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(p[0] * c + m, p[1] * c + m, c - 2 * m, c - 2 * m, 5); else ctx.rect(p[0] * c + m, p[1] * c + m, c - 2 * m, c - 2 * m); ctx.fill(); });
        var hd = snake[0]; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hd[0] * c + c / 2 + dir[0] * 4 - dir[1] * 4, hd[1] * c + c / 2 + dir[1] * 4 - dir[0] * 4, 2.5, 0, 7); ctx.arc(hd[0] * c + c / 2 + dir[0] * 4 + dir[1] * 4, hd[1] * c + c / 2 + dir[1] * 4 + dir[0] * 4, 2.5, 0, 7); ctx.fill();
        if (!running && alive) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 170, 400, 60); ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.fillText(paused ? ui.t('paused') : ui.t('tapStart'), 200, 200); }
      }
      function key(e) {
        var k = e.key, m = { ArrowUp: U, w: U, W: U, ArrowDown: D, s: D, S: D, ArrowLeft: Lf, a: Lf, A: Lf, ArrowRight: R, d: R, D: R }[k];
        if (m) { e.preventDefault(); turn(m); }
        else if (k === ' ') { e.preventDefault(); toggle(); }
      }
      function toggle() { if (!alive) { reset(); return; } if (!running) { paused = false; go(); } else { paused = !paused; if (!paused) { last = performance.now(); } } draw(); }
      var sx = 0, sy = 0, moved = false;
      cv.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; moved = false; });
      cv.addEventListener('pointermove', function (e) { if (e.buttons === 0 && e.pointerType === 'mouse') return; var dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? R : Lf) : (dy > 0 ? D : U)); sx = e.clientX; sy = e.clientY; moved = true; } });
      cv.addEventListener('pointerup', function () { if (!moved) toggle(); });
      document.addEventListener('keydown', key);
      window.addEventListener('resize', size);
      size(); reset();
      return function () { running = false; cancelAnimationFrame(raf); document.removeEventListener('keydown', key); window.removeEventListener('resize', size); };
    }
  });
})();
