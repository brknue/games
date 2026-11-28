/* Brick Breaker — drag / mouse / arrow keys move the paddle. 3 lives, levels get harder. */
(function () {
  var C = CrbG, h = C.h;
  C.register({
    id: 'bricks', solo: true,
    s: { en: { hint: 'Drag or move the mouse to steer. Tap to launch.' }, zh: { hint: '拖动或移动鼠标控制挡板，点击发球。' }, hi: { hint: 'पैडल चलाने के लिए खींचें या माउस चलाएँ। गेंद छोड़ने के लिए टैप करें।' }, es: { hint: 'Arrastra o mueve el ratón para dirigir. Toca para lanzar.' }, de: { hint: 'Zum Steuern ziehen oder die Maus bewegen. Tippen zum Abschießen.' } },
    rules: {
      en: 'Move the paddle to keep the ball in play and break all bricks. Where the ball hits the paddle changes its angle.\nSome bricks need two hits. You have 3 lives; clearing a level gives a new, faster one. Controls: drag, mouse, or arrow keys + space.',
      zh: '移动挡板接住小球并打碎所有砖块。球击中挡板的位置会改变反弹角度。\n有的砖块需要打两次。你有 3 条命；清空一关后进入更快的新关卡。操作：拖动、鼠标或方向键 + 空格。',
      hi: 'पैडल हिलाकर गेंद को खेल में रखें और सारी ईंटें तोड़ें। गेंद पैडल पर जहाँ लगे, उससे कोण बदलता है।\nकुछ ईंटों को दो बार मारना पड़ता है। आपके पास 3 जान हैं; लेवल पूरा करने पर नया, तेज़ लेवल। कंट्रोल: खींचना, माउस या ऐरो कीज़ + स्पेस।',
      es: 'Mueve la pala para mantener la pelota en juego y rompe todos los ladrillos. El punto de impacto en la pala cambia el ángulo.\nAlgunos ladrillos necesitan dos golpes. Tienes 3 vidas; al limpiar un nivel llega otro más rápido. Controles: arrastrar, ratón o flechas + espacio.',
      de: 'Beweg den Schläger, halte den Ball im Spiel und zerschlag alle Steine. Wo der Ball den Schläger trifft, ändert den Winkel.\nManche Steine brauchen zwei Treffer. Du hast 3 Leben; nach jedem Level kommt ein schnelleres. Steuerung: Ziehen, Maus oder Pfeiltasten + Leertaste.'
    },
    start: function (el, ui) {
      var W = 480, H = 640, cv = h('canvas', { class: 'game', width: W, height: H }), ctx = cv.getContext && cv.getContext('2d');
      var hud = h('div', { class: 'hud' }), note = h('p', { class: 'note center', text: ui.t('hint') });
      el.append(hud, cv, note);
      var pad, ball, bricks, score, lives, level, stuck, over, raf, keys = {}, last = 0;
      function size() { var hgt = Math.max(300, Math.min(window.innerHeight - 200, 760)), w = Math.min(el.clientWidth || 480, hgt * W / H); cv.style.width = w + 'px'; cv.style.height = (w * H / W) + 'px'; }
      function build() {
        bricks = []; var rows = Math.min(4 + level, 9), cols = 8, bw = (W - 20) / cols, colors = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#00acc1', '#d81b60', '#6d4c41'];
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) { if (level > 2 && (r + c + level) % 7 === 0) continue; bricks.push({ x: 10 + c * bw + 2, y: 70 + r * 24, w: bw - 4, h: 20, hp: r < Math.floor(level / 2) ? 2 : 1, col: colors[r % colors.length] }); }
      }
      function newBall() { stuck = true; ball = { x: pad.x, y: pad.y - 12, vx: 0, vy: 0, r: 8 }; }
      function reset() { pad = { x: W / 2, y: H - 40, w: 90 }; score = 0; lives = 3; level = 1; over = false; build(); newBall(); hudDraw(); }
      function launch() { if (over) { reset(); return; } if (!stuck) return; stuck = false; var sp = 5 + level * 0.6, a = (Math.random() * 0.6 - 0.3); ball.vx = sp * Math.sin(a); ball.vy = -sp * Math.cos(a); }
      function hudDraw() { hud.innerHTML = ''; hud.append(h('span', null, ui.t('score') + ' ', h('b', { text: score })), h('span', null, ui.t('level') + ' ', h('b', { text: level })), h('span', null, '❤️ ', h('b', { text: lives })), h('span', null, '🏆 ', h('b', { text: ui.best('score') || 0 }))); }
      function update(dt) {
        if (keys.l) pad.x -= 8 * dt; if (keys.r) pad.x += 8 * dt;
        pad.x = Math.max(pad.w / 2, Math.min(W - pad.w / 2, pad.x));
        if (stuck) { ball.x = pad.x; ball.y = pad.y - 12; return; }
        var steps = 4;
        for (var s = 0; s < steps; s++) {
          ball.x += ball.vx * dt / steps; ball.y += ball.vy * dt / steps;
          if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
          if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); }
          if (ball.y < ball.r + 40) { ball.y = ball.r + 40; ball.vy = Math.abs(ball.vy); }
          if (ball.vy > 0 && ball.y + ball.r >= pad.y - 6 && ball.y < pad.y + 6 && Math.abs(ball.x - pad.x) < pad.w / 2 + ball.r) {
            var off = (ball.x - pad.x) / (pad.w / 2), sp = Math.hypot(ball.vx, ball.vy), a = off * 1.05;
            ball.vx = sp * Math.sin(a); ball.vy = -Math.abs(sp * Math.cos(a)); ball.y = pad.y - 6 - ball.r;
          }
          for (var i = 0; i < bricks.length; i++) {
            var b = bricks[i];
            if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
              var ox = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r)), oy = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
              if (ox < oy) ball.vx = -ball.vx; else ball.vy = -ball.vy;
              b.hp--; if (b.hp <= 0) { bricks.splice(i, 1); score += 10 * level; } else score += 2;
              hudDraw(); break;
            }
          }
          if (ball.y > H + 20) {
            lives--; hudDraw();
            if (lives <= 0) { over = true; ui.best('score', score); hudDraw(); note.textContent = '💀 ' + ui.t('gameOver') + ' · ' + ui.t('score') + ' ' + score + ' · ' + ui.t('tapStart'); return; }
            newBall(); return;
          }
        }
        if (!bricks.length) { level++; build(); newBall(); hudDraw(); }
      }
      function draw() {
        if (!ctx) return;
        var dark = document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.fillStyle = dark ? '#0a0a12' : '#f3f4fb'; ctx.fillRect(0, 0, W, H);
        bricks.forEach(function (b) { ctx.fillStyle = b.col; ctx.globalAlpha = b.hp > 1 ? 1 : 0.85; ctx.fillRect(b.x, b.y, b.w, b.h); if (b.hp > 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6); } });
        ctx.globalAlpha = 1;
        ctx.fillStyle = dark ? '#eee' : '#263238'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(pad.x - pad.w / 2, pad.y - 6, pad.w, 12, 6); else ctx.rect(pad.x - pad.w / 2, pad.y - 6, pad.w, 12); ctx.fill();
        ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill();
        if (stuck || over) { ctx.fillStyle = dark ? '#fff' : '#111'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'center'; ctx.fillText(over ? ui.t('gameOver') : ui.t('tapStart'), W / 2, H / 2); }
      }
      function loop(t) { var dt = Math.min(2.5, (t - (last || t)) / 16.67); last = t; if (!over) update(dt); draw(); raf = requestAnimationFrame(loop); }
      function toX(e) { var r = cv.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; }
      var dragging = false, downX = 0;
      cv.addEventListener('pointerdown', function (e) { dragging = true; downX = e.clientX; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); pad.x = toX(e); });
      cv.addEventListener('pointermove', function (e) { if (dragging || e.pointerType === 'mouse') pad.x = toX(e); });
      cv.addEventListener('pointerup', function (e) { dragging = false; if (Math.abs(e.clientX - downX) < 10) launch(); });
      function kd(e) { if (e.key === 'ArrowLeft') { keys.l = true; e.preventDefault(); } else if (e.key === 'ArrowRight') { keys.r = true; e.preventDefault(); } else if (e.key === ' ') { e.preventDefault(); launch(); } }
      function ku(e) { if (e.key === 'ArrowLeft') keys.l = false; else if (e.key === 'ArrowRight') keys.r = false; }
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); window.addEventListener('resize', size);
      size(); reset(); raf = requestAnimationFrame(loop);
      return function () { cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('resize', size); };
    }
  });
})();
