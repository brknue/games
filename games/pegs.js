/* Peg Solitaire — English cross board (33 holes). */
(function () {
  var C = CrbG, h = C.h;
  function valid(r, c) { return r >= 0 && r < 7 && c >= 0 && c < 7 && ((r >= 2 && r <= 4) || (c >= 2 && c <= 4)); }
  C.register({
    id: 'pegs', solo: true,
    s: {
      en: { left: 'Pegs left', stuck: 'No more moves. {n} pegs left.', perfect: 'Perfect! One peg in the centre!', one: 'Only one peg left – great!' },
      zh: { left: '剩余棋子', stuck: '无路可走。剩下 {n} 颗棋子。', perfect: '完美！只剩中心一颗！', one: '只剩一颗——太棒了！' },
      hi: { left: 'बची खूँटियाँ', stuck: 'अब कोई चाल नहीं। {n} खूँटियाँ बचीं।', perfect: 'परफ़ेक्ट! बीच में सिर्फ़ एक खूँटी!', one: 'सिर्फ़ एक खूँटी बची – बढ़िया!' },
      es: { left: 'Fichas', stuck: 'No hay más movimientos. Quedan {n} fichas.', perfect: '¡Perfecto! ¡Una ficha en el centro!', one: '¡Solo queda una ficha, genial!' },
      de: { left: 'Übrige Stifte', stuck: 'Keine Züge mehr. {n} Stifte übrig.', perfect: 'Perfekt! Ein Stift in der Mitte!', one: 'Nur noch ein Stift – super!' }
    },
    rules: {
      en: 'All holes except the centre are filled. A peg may jump over a neighbouring peg (up, down, left or right) into an empty hole right behind it; the jumped peg is removed.\nTap a peg, then the hole to jump to. Try to finish with a single peg – best of all in the centre.',
      zh: '除中心外所有孔都有棋子。一颗棋子可以跳过相邻棋子（上下左右）落到其后的空孔，被跳过的棋子移除。\n先点棋子，再点要跳到的空孔。争取只剩一颗——最好在正中心。',
      hi: 'बीच को छोड़कर सारे छेद भरे हैं। कोई खूँटी पास की खूँटी के ऊपर से (ऊपर, नीचे, बाएँ या दाएँ) उसके ठीक पीछे के ख़ाली छेद में कूद सकती है; जिसके ऊपर से कूदी, वह हट जाती है।\nखूँटी टैप करें, फिर छेद। कोशिश करें कि सिर्फ़ एक खूँटी बचे – सबसे अच्छा बीच में।',
      es: 'Todos los agujeros están llenos menos el centro. Una ficha puede saltar sobre una vecina (arriba, abajo, izquierda o derecha) a un agujero vacío justo detrás; la saltada se retira.\nToca una ficha y luego el agujero de destino. Intenta terminar con una sola ficha, mejor aún en el centro.',
      de: 'Alle Löcher außer der Mitte sind besetzt. Ein Stift springt über einen Nachbarstift (oben, unten, links, rechts) in ein freies Loch direkt dahinter; der übersprungene Stift wird entfernt.\nTipp einen Stift und dann das Zielloch. Versuch, mit einem einzigen Stift zu enden – am besten in der Mitte.'
    },
    start: function (el, ui) {
      var b, sel, hist, hud = h('div', { class: 'hud' }), box = h('div'), msg = h('p', { class: 'note center' });
      el.append(C.row(C.btn('↶ ' + ui.t('undo'), function () { if (hist.length) { b = hist.pop(); sel = -1; draw(); } }, 'sm'), C.btn('↻ ' + ui.t('restart'), reset, 'sm')), hud, box, msg);
      function reset() { b = []; for (var i = 0; i < 49; i++) b.push(valid((i / 7) | 0, i % 7) ? (i === 24 ? 0 : 1) : -1); sel = -1; hist = []; draw(); }
      function jumps(i) { var r = (i / 7) | 0, c = i % 7, out = []; if (b[i] !== 1) return out; [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) { var r1 = r + d[0], c1 = c + d[1], r2 = r + 2 * d[0], c2 = c + 2 * d[1]; if (valid(r2, c2) && b[r1 * 7 + c1] === 1 && b[r2 * 7 + c2] === 0) out.push({ t: r2 * 7 + c2, x: r1 * 7 + c1 }); }); return out; }
      function anyMove() { for (var i = 0; i < 49; i++) if (jumps(i).length) return true; return false; }
      function draw() {
        var n = b.filter(function (x) { return x === 1; }).length;
        hud.innerHTML = ''; hud.append(h('span', null, ui.t('left') + ': ', h('b', { text: n })), h('span', null, '🏆 ', h('b', { text: ui.best('left') || '–' })));
        var tg = sel >= 0 ? jumps(sel) : [];
        box.innerHTML = '';
        var g = h('div', { class: 'board pg', style: { '--n': 7 } });
        b.forEach(function (v, i) {
          if (v < 0) { g.appendChild(h('span')); return; }
          var t = tg.filter(function (j) { return j.t === i; })[0];
          var c = h('button', { type: 'button', class: 'cell' + (v ? ' peg' : '') + (i === sel ? ' selc' : '') + (t ? ' hl' : '') + (v && jumps(i).length ? ' can' : '') });
          c.onclick = function () {
            if (t) { hist.push(b.slice()); b[sel] = 0; b[t.x] = 0; b[i] = 1; sel = jumps(i).length ? i : -1; finish(); draw(); return; }
            sel = v && jumps(i).length && sel !== i ? i : -1; draw();
          };
          g.appendChild(c);
        });
        box.appendChild(g);
      }
      function finish() {
        if (anyMove()) { msg.textContent = ''; return; }
        var n = b.filter(function (x) { return x === 1; }).length; ui.best('left', n, true);
        msg.textContent = n === 1 ? (b[24] === 1 ? '🏆 ' + ui.t('perfect') : '🎉 ' + ui.t('one')) : ui.t('stuck', { n: n });
      }
      reset();
      return function () {};
    }
  });
  C.css('pg-css', '.board.pg{gap:6px;width:min(90vw,calc(100dvh - 250px),480px);background:var(--board);padding:14px;border-radius:24px;overflow:visible}.pg .cell{border-radius:50%;background:var(--board2);box-shadow:inset 0 3px 5px rgba(0,0,0,.4)}.pg .cell.peg{background:radial-gradient(circle at 35% 30%,#ff8a65,#d84315);box-shadow:0 3px 4px rgba(0,0,0,.4)}.pg .cell.can{outline:2px solid rgba(255,255,255,.35)}.pg .cell.selc{box-shadow:0 0 0 4px #fbc02d}');
})();
