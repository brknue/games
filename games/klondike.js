/* Solitaire (Klondike, draw 1 or 3) — tap a card, then tap where it should go. Tap a selected card again to auto-move it. */
(function () {
  var C = CrbG, h = C.h;
  function red(c) { var s = C.suit(c); return s === 1 || s === 2; }
  C.register({
    id: 'klondike', solo: true,
    s: {
      en: { draw1: 'Draw 1', draw3: 'Draw 3', auto: 'Finish', won: 'You solved it!' },
      zh: { draw1: '翻 1 张', draw3: '翻 3 张', auto: '自动完成', won: '你完成了！' },
      hi: { draw1: '1 पत्ता', draw3: '3 पत्ते', auto: 'पूरा करें', won: 'आपने हल कर लिया!' },
      es: { draw1: 'Robar 1', draw3: 'Robar 3', auto: 'Terminar', won: '¡Lo resolviste!' },
      de: { draw1: '1 ziehen', draw3: '3 ziehen', auto: 'Fertig legen', won: 'Geschafft!' }
    },
    rules: {
      en: 'Goal: move all cards to the four foundations (top right), each suit from ace up to king.\nIn the seven columns, build down in alternating colours (red on black). Only a king may go into an empty column. You can move a face-up card together with all cards on top of it.\nTap the deck to turn cards. Tap a card to select it, then tap the target. Tap a selected card again to move it automatically.',
      zh: '目标：把所有牌移到右上角的四个收牌区，每种花色从 A 排到 K。\n在七列中按红黑交替、点数递减的顺序叠放。只有 K 可以放进空列。翻开的牌可以连同其上方的牌一起移动。\n点击牌堆翻牌。点击一张牌选中，再点击目标位置。再次点击已选中的牌可自动移动。',
      hi: 'लक्ष्य: सारे पत्ते ऊपर दाईं ओर के चार ढेरों में पहुँचाएँ, हर रंग इक्के से बादशाह तक।\nसात कॉलमों में घटते क्रम में लाल-काला बदलते हुए जमाएँ। ख़ाली कॉलम में सिर्फ़ बादशाह जा सकता है। खुला पत्ता उसके ऊपर के सारे पत्तों के साथ हिल सकता है।\nपत्ते पलटने के लिए गड्डी टैप करें। पत्ता चुनने के लिए टैप करें, फिर जगह टैप करें। चुने पत्ते को दोबारा टैप करें तो वह अपने आप जाता है।',
      es: 'Objetivo: llevar todas las cartas a las cuatro bases (arriba a la derecha), cada palo del as al rey.\nEn las siete columnas, construye en orden descendente alternando colores (rojo sobre negro). Solo un rey puede ir a una columna vacía. Puedes mover una carta descubierta con todas las de encima.\nToca el mazo para girar cartas. Toca una carta para seleccionarla y luego el destino. Tócala otra vez para moverla automáticamente.',
      de: 'Ziel: Alle Karten auf die vier Ablagestapel (oben rechts), jede Farbe vom Ass bis zum König.\nIn den sieben Spalten legst du absteigend mit wechselnden Farben an (Rot auf Schwarz). Nur ein König darf in eine leere Spalte. Eine offene Karte kann mit allen Karten darauf bewegt werden.\nTipp auf den Stapel, um Karten aufzudecken. Tipp eine Karte an und dann das Ziel. Tippst du die gewählte Karte nochmal, wird sie automatisch gelegt.'
    },
    start: function (el, ui) {
      var S, hist = [], sel = null, draw3 = C.store.get('klondike.d3', false), msg = h('p', { class: 'note center' }), area = h('div', { class: 'kl' }), hud = h('div', { class: 'hud' });
      var dBtn = C.btn('', function () { draw3 = !draw3; C.store.set('klondike.d3', draw3); dBtn.textContent = draw3 ? ui.t('draw3') : ui.t('draw1'); deal(); }, 'sm');
      dBtn.textContent = draw3 ? ui.t('draw3') : ui.t('draw1');
      var undoBtn = C.btn('↶ ' + ui.t('undo'), function () { if (hist.length) { S = hist.pop(); sel = null; render(); } }, 'sm');
      var autoBtn = C.btn('⚡ ' + ui.t('auto'), autoFinish, 'sm primary');
      el.append(C.row(dBtn, undoBtn, C.btn('↻ ' + ui.t('newGame'), deal, 'sm'), autoBtn), hud, area, msg);
      function deal() {
        var d = C.deck(); S = { stock: [], waste: [], f: [[], [], [], []], t: [[], [], [], [], [], [], []], moves: 0, won: false };
        for (var i = 0; i < 7; i++) for (var j = i; j < 7; j++) S.t[j].push({ c: d.pop(), up: j === i });
        S.stock = d; hist = []; sel = null; msg.textContent = ''; render();
      }
      function snap() { hist.push(C.clone(S)); if (hist.length > 200) hist.shift(); }
      function canF(c, k) { var f = S.f[k]; return C.suit(c) === k && (f.length ? C.rank(f[f.length - 1]) % 14 + 1 === C.rank(c) % 14 : C.rank(c) === 14) && (f.length ? true : true); }
      function fNext(c) { var k = C.suit(c), f = S.f[k], top = f.length ? C.rank(f[f.length - 1]) : 0; var r = C.rank(c) === 14 ? 1 : C.rank(c); var tr = top === 14 ? 1 : top; return (f.length === 0 && r === 1) || (f.length > 0 && r === tr + 1); }
      function canT(c, col) { var t = S.t[col]; if (!t.length) return C.rank(c) === 13; var top = t[t.length - 1]; return top.up && red(top.c) !== red(c) && (C.rank(top.c) === 14 ? 1 : C.rank(top.c)) === (C.rank(c) === 14 ? 1 : C.rank(c)) + 1; }
      void canF;
      function cardsOf(src) { if (src.w) return [S.waste[S.waste.length - 1]]; if (src.f != null) return [S.f[src.f][S.f[src.f].length - 1]]; return S.t[src.t].slice(src.i).map(function (x) { return x.c; }); }
      function remove(src) { if (src.w) S.waste.pop(); else if (src.f != null) S.f[src.f].pop(); else { S.t[src.t].splice(src.i); var t = S.t[src.t]; if (t.length && !t[t.length - 1].up) t[t.length - 1].up = true; } }
      function tryMove(src, dst) {
        var cs = cardsOf(src); if (!cs.length || cs[0] == null) return false;
        if (dst.f != null) { if (cs.length !== 1 || C.suit(cs[0]) !== dst.f || !fNext(cs[0])) return false; snap(); remove(src); S.f[dst.f].push(cs[0]); }
        else { if (src.t === dst.t || !canT(cs[0], dst.t)) return false; snap(); remove(src); cs.forEach(function (c) { S.t[dst.t].push({ c: c, up: true }); }); }
        S.moves++; check(); return true;
      }
      function auto(src) {
        var cs = cardsOf(src); if (!cs.length) return false;
        if (cs.length === 1 && tryMove(src, { f: C.suit(cs[0]) })) return true;
        for (var k = 0; k < 7; k++) if (S.t[k].length && tryMove(src, { t: k })) return true;
        for (k = 0; k < 7; k++) if (tryMove(src, { t: k })) return true;
        return false;
      }
      function check() { if (S.f.every(function (f) { return f.length === 13; })) { S.won = true; var b = ui.best('moves', S.moves, true); msg.textContent = '🎉 ' + ui.t('won') + ' ' + ui.t('moves') + ': ' + S.moves + ' · ' + ui.t('best') + ': ' + b; } }
      function stock() {
        snap();
        if (!S.stock.length) { S.stock = S.waste.reverse(); S.waste = []; }
        else for (var k = 0; k < (draw3 ? 3 : 1) && S.stock.length; k++) S.waste.push(S.stock.pop());
        sel = null; render();
      }
      function allUp() { return !S.stock.length && !S.waste.length && S.t.every(function (t) { return t.every(function (x) { return x.up; }); }); }
      function autoFinish() {
        var moved = true;
        var step = function () {
          if (S.won) return render();
          moved = false;
          if (S.waste.length && fNext(S.waste[S.waste.length - 1])) { tryMove({ w: 1 }, { f: C.suit(S.waste[S.waste.length - 1]) }); moved = true; }
          else for (var k = 0; k < 7; k++) { var t = S.t[k]; if (t.length && fNext(t[t.length - 1].c)) { tryMove({ t: k, i: t.length - 1 }, { f: C.suit(t[t.length - 1].c) }); moved = true; break; } }
          render(); if (moved) setTimeout(step, 70);
        };
        step();
      }
      function click(src) {
        if (S.won) return;
        if (sel) {
          var same = sel.w && src.w || (sel.f != null && sel.f === src.f) || (sel.t != null && sel.t === src.t && sel.i === src.i);
          if (same) { auto(sel); sel = null; return render(); }
          var dst = src.f != null ? { f: src.f } : src.t != null ? { t: src.t } : null;
          if (dst && tryMove(sel, dst)) { sel = null; return render(); }
        }
        sel = null;
        if (src.w && S.waste.length) sel = src;
        else if (src.f != null && S.f[src.f].length) sel = src;
        else if (src.t != null && src.i != null && S.t[src.t][src.i] && S.t[src.t][src.i].up) sel = src;
        render();
      }
      function cardEl(c, up, isSel, onclick) { var e = up ? C.card(c, { sel: isSel }) : C.card(null, { back: true }); e.addEventListener('click', function (ev) { ev.stopPropagation(); onclick(); }); return e; }
      function slot(label, onclick) { var e = h('div', { class: 'slot', text: label || '' }); e.addEventListener('click', onclick); return e; }
      function render() {
        hud.innerHTML = ''; hud.append(h('span', null, ui.t('moves') + ': ', h('b', { text: S.moves })));
        autoBtn.hidden = !(allUp() && !S.won); undoBtn.disabled = !hist.length;
        area.innerHTML = '';
        var top = h('div', { class: 'kltop' });
        var st = S.stock.length ? cardEl(null, false, false, stock) : slot('↻', stock);
        top.appendChild(st);
        var w = h('div', { class: 'klwaste' });
        var show = S.waste.slice(draw3 ? -3 : -1);
        if (!show.length) w.appendChild(slot('', function () {}));
        show.forEach(function (c, i) { var last = i === show.length - 1; var e = cardEl(c, true, last && sel && sel.w, last ? function () { click({ w: 1 }); } : function () {}); if (i) e.style.marginLeft = 'calc(var(--cw) * -0.7)'; w.appendChild(e); });
        top.appendChild(w); top.appendChild(h('div', { class: 'gap' }));
        S.f.forEach(function (f, k) { top.appendChild(f.length ? cardEl(f[f.length - 1], true, sel && sel.f === k, function () { click({ f: k }); }) : slot(C.SUITS[k], function () { click({ f: k }); })); });
        area.appendChild(top);
        var tab = h('div', { class: 'kltab' });
        S.t.forEach(function (col, k) {
          var ce = h('div', { class: 'klcol' });
          ce.addEventListener('click', function () { click({ t: k }); });
          if (!col.length) ce.appendChild(slot('K', function () { click({ t: k }); }));
          col.forEach(function (x, i) { var e = cardEl(x.c, x.up, sel && sel.t === k && i >= sel.i, function () { click({ t: k, i: i }); }); if (i) e.style.marginTop = x.up && col[i - 1].up ? 'calc(var(--cw) * -1.02)' : 'calc(var(--cw) * -1.22)'; ce.appendChild(e); });
          tab.appendChild(ce);
        });
        area.appendChild(tab);
      }
      deal();
      return function () {};
    }
  });
  C.css('kl-css', '.kl{--cw:min(calc((100vw - 32px - 36px) / 7),84px);width:calc(var(--cw)*7 + 36px);max-width:100%}.kl .card{--cw:inherit}.kltop{display:flex;gap:6px;margin-bottom:12px}.klwaste{display:flex;width:calc(var(--cw)*1.6)}.kltop .gap{flex:1}.kltab{display:grid;grid-template-columns:repeat(7,var(--cw));gap:6px;min-height:calc(var(--cw)*4)}.klcol{display:flex;flex-direction:column;min-height:calc(var(--cw)*1.42);padding-bottom:40px}.slot{width:var(--cw);height:calc(var(--cw)*1.42);border:2px dashed var(--line);border-radius:calc(var(--cw)*.12);display:grid;place-items:center;color:var(--mut);font-size:calc(var(--cw)*.4);flex:none;cursor:pointer}.kl .card.sel{transform:none;box-shadow:0 0 0 3px var(--acc)}.kl .card .cr{font-size:calc(var(--cw)*.3);position:absolute;top:3%;left:6%}.kl .card .cs{font-size:calc(var(--cw)*.45);margin-top:20%}.kl .card{cursor:pointer}.kl .card .cr::after{content:attr(data-s);font-size:.85em}');
})();
