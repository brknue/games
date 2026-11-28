/* Mancala (Kalah, 6 pits x 4 seeds). pits 0-5 = player 1, 6 = store 1, 7-12 = player 2, 13 = store 2. */
(function () {
  var C = CrbG, h = C.h;
  function setup() { var p = new Array(14).fill(4); p[6] = 0; p[13] = 0; return { p: p, turn: 0, last: -1, over: false, winners: [] }; }
  function mine(p, i) { return p === 0 ? i >= 0 && i <= 5 : i >= 7 && i <= 12; }
  function legal(s, p) { var out = []; for (var i = 0; i < 14; i++) if (mine(p, i) && s.p[i] > 0) out.push(i); return out; }
  function sow(s, p, i) { // returns true if extra turn
    var n = s.p[i], j = i; s.p[i] = 0;
    while (n > 0) { j = (j + 1) % 14; if ((p === 0 && j === 13) || (p === 1 && j === 6)) continue; s.p[j]++; n--; }
    s.last = j;
    var store = p === 0 ? 6 : 13;
    if (j === store) return true;
    if (mine(p, j) && s.p[j] === 1 && s.p[12 - j] > 0) { s.p[store] += s.p[12 - j] + 1; s.p[12 - j] = 0; s.p[j] = 0; s.msg = { k: 'capture', p: p }; }
    return false;
  }
  function apply(s, p, a) {
    if (p !== s.turn || !a || legal(s, p).indexOf(a.i) < 0) return false;
    s.msg = null;
    var extra = sow(s, p, a.i);
    var e0 = s.p.slice(0, 6).every(function (x) { return !x; }), e1 = s.p.slice(7, 13).every(function (x) { return !x; });
    if (e0 || e1) {
      for (var i = 0; i < 6; i++) { s.p[6] += s.p[i]; s.p[i] = 0; s.p[13] += s.p[i + 7]; s.p[i + 7] = 0; }
      s.over = true; s.winners = s.p[6] > s.p[13] ? [0] : s.p[13] > s.p[6] ? [1] : []; return true;
    }
    if (extra) s.msg = { k: 'again', p: p }; else s.turn = 1 - p;
    return true;
  }
  function bot(s, p) {
    var best = null, bv = -1e9, store = p === 0 ? 6 : 13;
    legal(s, p).forEach(function (i) {
      var c = C.clone(s); var before = c.p[store]; apply(c, p, { i: i });
      var v = (c.p[store] - before) * 2 + (c.turn === p && !c.over ? 3 : 0) + Math.random() * 0.5;
      if (c.over) v += c.winners[0] === p ? 100 : -50;
      if (v > bv) { bv = v; best = i; }
    });
    return { i: best };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var my = me === 1 ? 1 : 0, ms = !s.over && s.turn === me ? legal(s, me) : [];
    if (ui.local) my = me >= 0 ? me : 0;
    var top = my === 0 ? [12, 11, 10, 9, 8, 7] : [5, 4, 3, 2, 1, 0], bot = my === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
    var leftStore = my === 0 ? 13 : 6, rightStore = my === 0 ? 6 : 13;
    function pit(i, store) {
      var n = s.p[i], can = ms.indexOf(i) >= 0;
      var b = h('button', { type: 'button', class: 'pit' + (store ? ' store' : '') + (can ? ' can' : '') + (s.last === i ? ' last' : ''), disabled: can ? null : true, 'aria-label': String(n) });
      var seeds = h('span', { class: 'seeds' });
      for (var k = 0; k < Math.min(n, 18); k++) seeds.appendChild(h('i', { style: { background: ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc'][(i * 7 + k) % 5] } }));
      b.append(seeds, h('b', { text: n }));
      b.onclick = function () { act({ i: i }); };
      return b;
    }
    var board = h('div', { class: 'mancala' },
      pit(leftStore, true),
      h('div', { class: 'rows' }, h('div', { class: 'prow' }, top.map(function (i) { return pit(i); })), h('div', { class: 'prow' }, bot.map(function (i) { return pit(i); }))),
      pit(rightStore, true));
    el.appendChild(h('p', { class: 'note', text: '↑ ' + ui.name(1 - my) }));
    el.appendChild(board);
    el.appendChild(h('p', { class: 'note', text: '↓ ' + ui.name(my) + ' – ' + ui.t('store') + ' →' }));
  }
  C.css('mancala-css', '.mancala{display:flex;gap:6px;background:var(--board2);padding:8px;border-radius:40px;width:min(96vw,760px);align-items:stretch}.mancala .rows{flex:1;display:grid;gap:6px}.mancala .prow{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.pit{aspect-ratio:1;border-radius:50%;border:0;background:var(--board);display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;color:var(--fg);padding:2px;box-shadow:inset 0 3px 8px rgba(0,0,0,.35)}.pit.store{aspect-ratio:auto;width:clamp(44px,12vw,90px);border-radius:30px}.pit b{font-size:clamp(13px,3.4vw,20px);position:absolute;bottom:4%;text-shadow:0 0 3px var(--board)}.pit .seeds{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;width:70%}.pit .seeds i{width:clamp(5px,1.6vw,10px);height:clamp(5px,1.6vw,10px);border-radius:50%;display:block}.pit.can{cursor:pointer;box-shadow:inset 0 3px 8px rgba(0,0,0,.35),0 0 0 3px var(--acc)}.pit.last{outline:3px solid #fbc02d}.pit:disabled{cursor:default;color:var(--fg)}');
  C.register({
    id: 'mancala', min: 2, max: 2, setup: setup, active: function (s) { return [s.turn]; },
    moves: function (s, p) { return legal(s, p).map(function (i) { return { i: i }; }); }, apply: apply, bot: bot, view: view,
    info: function (s, i) { return '🥣 ' + s.p[i === 0 ? 6 : 13]; },
    s: {
      en: { store: 'your store', again: '{name} landed in the store – go again!', capture: '{name} captured seeds!' },
      zh: { store: '你的仓', again: '{name} 落入仓中——再走一次！', capture: '{name} 吃掉了种子！' },
      hi: { store: 'आपका भंडार', again: '{name} भंडार में पहुँचा – फिर चलें!', capture: '{name} ने बीज जीते!' },
      es: { store: 'tu almacén', again: '{name} terminó en su almacén: ¡otra vez!', capture: '¡{name} capturó semillas!' },
      de: { store: 'dein Speicher', again: '{name} landet im Speicher – nochmal!', capture: '{name} hat Samen erbeutet!' }
    },
    rules: {
      en: 'Your six pits are the bottom row; your store is on the right. Pick one of your pits: its seeds are sown one by one counter-clockwise into the following pits and your own store (never the opponent’s store).\nIf the last seed lands in your store, you play again. If it lands in an empty pit on your side, you capture it plus all seeds in the opposite pit.\nWhen one side is empty, the other side’s seeds go to their owner. Most seeds in the store wins.',
      zh: '下排六个坑是你的，你的仓在右边。选择你的一个坑：其中的种子按逆时针方向逐个播入后面的坑和你的仓（跳过对方的仓）。\n最后一颗落在自己仓里可再走一次。最后一颗落在自己一侧的空坑里，就能吃掉它和对面坑里的所有种子。\n一方坑全空时，另一方剩余的种子归各自主人。仓中种子最多者获胜。',
      hi: 'नीचे के छह गड्ढे आपके हैं; आपका भंडार दाईं ओर है। अपना एक गड्ढा चुनें: उसके बीज एक-एक करके घड़ी की उल्टी दिशा में अगले गड्ढों और आपके भंडार में जाते हैं (विरोधी का भंडार नहीं)।\nआख़िरी बीज आपके भंडार में गिरे तो फिर चलें। अगर वह आपकी ओर के ख़ाली गड्ढे में गिरे, तो वह और सामने वाले गड्ढे के सारे बीज आपके।\nएक ओर ख़ाली होने पर बाकी बीज उनके मालिक को मिलते हैं। भंडार में सबसे ज़्यादा बीज वाला जीतता है।',
      es: 'Tus seis hoyos son la fila de abajo; tu almacén está a la derecha. Elige un hoyo: sus semillas se siembran de una en una en sentido antihorario en los siguientes hoyos y en tu almacén (nunca en el del rival).\nSi la última cae en tu almacén, juegas otra vez. Si cae en un hoyo vacío de tu lado, capturas esa y todas las del hoyo de enfrente.\nCuando un lado queda vacío, las semillas restantes van a su dueño. Gana quien tenga más en su almacén.',
      de: 'Deine sechs Mulden sind die untere Reihe, dein Speicher ist rechts. Wähl eine Mulde: Ihre Samen werden einzeln gegen den Uhrzeigersinn in die folgenden Mulden und deinen Speicher verteilt (nie in den gegnerischen).\nLandet der letzte Samen in deinem Speicher, bist du nochmal dran. Landet er in einer leeren Mulde auf deiner Seite, erbeutest du ihn und alle Samen der gegenüberliegenden Mulde.\nIst eine Seite leer, bekommt jeder seine restlichen Samen. Die meisten Samen im Speicher gewinnen.'
    }
  });
})();
