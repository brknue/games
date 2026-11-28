/* Echo — repeat the colour sequence (with tones). */
(function () {
  var C = CrbG, h = C.h, FREQ = [329.6, 261.6, 220, 164.8], COL = ['#43a047', '#e53935', '#fdd835', '#1e88e5'];
  C.register({
    id: 'echo', solo: true,
    s: {
      en: { watch: 'Watch…', go: 'Your turn!', wrong: 'Wrong! You reached round {n}.', sound: 'Sound' },
      zh: { watch: '仔细看…', go: '轮到你了！', wrong: '错了！你到达了第 {n} 轮。', sound: '声音' },
      hi: { watch: 'ध्यान से देखें…', go: 'आपकी बारी!', wrong: 'ग़लत! आप राउंड {n} तक पहुँचे।', sound: 'आवाज़' },
      es: { watch: 'Mira…', go: '¡Tu turno!', wrong: '¡Fallo! Llegaste a la ronda {n}.', sound: 'Sonido' },
      de: { watch: 'Aufpassen…', go: 'Du bist dran!', wrong: 'Falsch! Du hast Runde {n} erreicht.', sound: 'Ton' }
    },
    rules: {
      en: 'The pads light up in a sequence. Tap them in the same order.\nEach round adds one more step and plays a little faster. One mistake ends the game.',
      zh: '色块会按顺序亮起。按相同顺序点击它们。\n每一轮多一步，速度也会稍快。一次出错游戏就结束。',
      hi: 'पैड एक क्रम में चमकते हैं। उन्हें उसी क्रम में टैप करें।\nहर राउंड में एक कदम बढ़ता है और थोड़ा तेज़ चलता है। एक ग़लती पर गेम ख़त्म।',
      es: 'Los botones se iluminan en una secuencia. Tócalos en el mismo orden.\nCada ronda añade un paso más y va algo más rápido. Un error termina la partida.',
      de: 'Die Felder leuchten in einer Reihenfolge auf. Tipp sie in derselben Reihenfolge.\nJede Runde kommt ein Schritt dazu, und es wird etwas schneller. Ein Fehler beendet das Spiel.'
    },
    start: function (el, ui) {
      var seq = [], pos = 0, busy = false, alive = false, actx = null, sound = C.store.get('echo.sound', true), timers = [];
      var info = h('p', { class: 'note center big-txt', text: ui.t('tapStart') }), hud = h('div', { class: 'hud' });
      var pads = COL.map(function (c, i) { var b = h('button', { type: 'button', class: 'epad p' + i, style: { background: c }, 'aria-label': String(i + 1) }); b.addEventListener('pointerdown', function (e) { e.preventDefault(); press(i); }); return b; });
      var ring = h('div', { class: 'echo' }, pads, h('button', { type: 'button', class: 'ecenter', onclick: function () { if (!alive) begin(); } }, '▶'));
      var sBtn = C.btn('', function () { sound = !sound; C.store.set('echo.sound', sound); sBtn.textContent = (sound ? '🔊 ' : '🔇 ') + ui.t('sound'); }, 'sm');
      sBtn.textContent = (sound ? '🔊 ' : '🔇 ') + ui.t('sound');
      el.append(C.row(sBtn), hud, ring, info);
      function tone(i, ms) {
        if (!sound) return;
        try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); var o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = FREQ[i]; o.type = 'triangle'; g.gain.setValueAtTime(0.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + ms / 1000); o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000); } catch (e) {}
      }
      function flash(i, ms) { pads[i].classList.add('lit'); tone(i, ms); timers.push(setTimeout(function () { pads[i].classList.remove('lit'); }, ms)); }
      function hudDraw() { hud.innerHTML = ''; hud.append(h('span', null, ui.t('round', { n: seq.length || 0 })), h('span', null, '🏆 ', h('b', { text: ui.best('round') || 0 }))); }
      function begin() { seq = []; alive = true; next(); }
      function next() {
        seq.push(C.rnd(4)); pos = 0; busy = true; hudDraw(); info.textContent = ui.t('watch');
        var sp = Math.max(240, 620 - seq.length * 25);
        seq.forEach(function (v, k) { timers.push(setTimeout(function () { flash(v, sp * 0.7); }, 600 + k * sp)); });
        timers.push(setTimeout(function () { busy = false; info.textContent = ui.t('go'); }, 600 + seq.length * sp));
      }
      function press(i) {
        if (!alive) { flash(i, 200); return; }
        if (busy) return;
        flash(i, 220);
        if (seq[pos] !== i) {
          alive = false; var r = seq.length - 1; ui.best('round', r); info.textContent = '💥 ' + ui.t('wrong', { n: r }) + ' ▶'; hudDraw();
          pads.forEach(function (p) { p.classList.add('lit'); }); timers.push(setTimeout(function () { pads.forEach(function (p) { p.classList.remove('lit'); }); }, 500));
          return;
        }
        pos++;
        if (pos === seq.length) { busy = true; timers.push(setTimeout(next, 700)); }
      }
      hudDraw();
      return function () { timers.forEach(clearTimeout); try { actx && actx.close(); } catch (e) {} };
    }
  });
  C.css('echo-css', '.echo{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(86vw,calc(100dvh - 280px),440px);aspect-ratio:1}.epad{border:0;opacity:.45;transition:opacity .08s,transform .08s;cursor:pointer;touch-action:none}.epad.p0{border-radius:100% 8px 8px 8px}.epad.p1{border-radius:8px 100% 8px 8px}.epad.p2{border-radius:8px 8px 8px 100%}.epad.p3{border-radius:8px 8px 100% 8px}.epad.lit{opacity:1;transform:scale(.97);box-shadow:0 0 30px currentColor}.ecenter{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:28%;height:28%;border-radius:50%;border:6px solid var(--bg);background:var(--fg);color:var(--bg);font-size:28px;cursor:pointer}.big-txt{font-size:18px;font-weight:600;color:var(--fg)}');
})();
