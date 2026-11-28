/* Number Bomb — a bomb hides between 1 and 100. Guess in turns; the range shrinks. Whoever hits the bomb loses a life. */
(function () {
  var C = CrbG, h = C.h;
  function arm(s) { s.lo = 0; s.hi = 101; s.bomb = 1 + C.rnd(100); }
  function setup(n) { var s = { n: n, lives: new Array(n).fill(n > 5 ? 1 : 2), turn: 0, over: false, winners: [], hist: [] }; arm(s); return s; }
  function nextAlive(s, p) { for (var k = 1; k <= s.n; k++) { var q = (p + k) % s.n; if (s.lives[q] > 0) return q; } return p; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    var g = a.g; if (!(g > s.lo && g < s.hi) || g !== Math.floor(g)) return false;
    if (g === s.bomb) {
      s.lives[p]--; s.msg = { k: 'boom', p: p, v: { n: g } }; s.hist = [];
      var al = C.range(s.n).filter(function (q) { return s.lives[q] > 0; });
      if (al.length <= 1) { s.over = true; s.winners = al; return true; }
      arm(s); s.turn = s.lives[p] > 0 ? p : nextAlive(s, p); return true;
    }
    if (g < s.bomb) s.lo = g; else s.hi = g;
    s.hist.push({ p: p, g: g });
    s.msg = { k: 'safe', p: p, v: { n: g } };
    s.turn = nextAlive(s, p); return true;
  }
  function moves(s) { var o = []; for (var g = s.lo + 1; g < s.hi; g++) o.push({ g: g }); return o; }
  function bot(s) { var span = s.hi - s.lo - 1; if (span <= 1) return { g: s.lo + 1 }; var g = s.lo + 1 + C.rnd(span); return { g: g }; }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    el.appendChild(h('div', { class: 'table' }, h('div', { class: 'big-num', text: (s.lo + 1) + ' – ' + (s.hi - 1) }), h('div', { class: 'bombbar' }, h('i', { style: { left: s.lo + '%', width: (s.hi - s.lo) + '%' } })), h('p', { text: '💣 ' + ui.t('hidden', { n: s.hi - s.lo - 1 }) })));
    if (!mine) return;
    if (mem.g == null || mem.g <= s.lo || mem.g >= s.hi) mem.g = Math.floor((s.lo + s.hi) / 2);
    function set(v) { mem.g = Math.max(s.lo + 1, Math.min(s.hi - 1, v)); view(el, s, me, act, ui); }
    el.appendChild(h('div', { class: 'panel center' }, h('div', { class: 'big-num', text: mem.g }),
      h('div', { class: 'brow' }, C.btn('−10', function () { set(mem.g - 10); }, 'sm'), C.btn('−1', function () { set(mem.g - 1); }, 'sm'), C.btn('+1', function () { set(mem.g + 1); }, 'sm'), C.btn('+10', function () { set(mem.g + 10); }, 'sm')),
      C.row(C.btn('💣 ' + ui.t('guess', { n: mem.g }), function () { var g = mem.g; mem.g = null; act({ g: g }); }, 'primary'))));
  }
  C.css('bomb-css', '.bombbar{position:relative;width:100%;max-width:420px;height:14px;border-radius:7px;background:rgba(255,255,255,.2)}.bombbar i{position:absolute;top:0;bottom:0;background:#ff7043;border-radius:7px;transition:all .3s}');
  C.register({
    id: 'bomb', min: 2, max: 10, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.lives[i] > 0 ? '❤️'.repeat(s.lives[i]) : '💀'; },
    s: {
      en: { hidden: 'The bomb is one of these {n} numbers.', guess: 'Guess {n}', boom: '💥 BOOM! {name} hit the bomb ({n}). New bomb armed.', safe: '{name} guessed {n} – safe.' },
      zh: { hidden: '炸弹就在这 {n} 个数字中。', guess: '猜 {n}', boom: '💥 轰！{name} 踩中炸弹（{n}）。新炸弹已就位。', safe: '{name} 猜了 {n}——安全。' },
      hi: { hidden: 'बम इन {n} नंबरों में से एक है।', guess: '{n} चुनें', boom: '💥 धमाका! {name} ने बम ({n}) छू लिया। नया बम तैयार।', safe: '{name} ने {n} चुना – सुरक्षित।' },
      es: { hidden: 'La bomba es uno de estos {n} números.', guess: 'Decir {n}', boom: '💥 ¡BUM! {name} encontró la bomba ({n}). Nueva bomba lista.', safe: '{name} dijo {n}: a salvo.' },
      de: { hidden: 'Die Bombe ist eine dieser {n} Zahlen.', guess: '{n} raten', boom: '💥 BUMM! {name} hat die Bombe getroffen ({n}). Neue Bombe scharf.', safe: '{name} rät {n} – sicher.' }
    },
    rules: {
      en: 'A bomb is hidden on a number from 1 to 100. Take turns naming a number inside the current range.\nIf it is not the bomb, the range shrinks to the side where the bomb is. Whoever names the bomb’s number loses a life and a new bomb is hidden.\nEveryone has 2 lives (1 with more than five players). The last player left wins.',
      zh: '炸弹藏在 1 到 100 之间的某个数字上。轮流说出当前范围内的一个数字。\n如果不是炸弹，范围就缩小到炸弹所在的一侧。说中炸弹数字的人失去一条命，然后藏入新炸弹。\n每人 2 条命（超过五人时 1 条）。最后剩下的玩家获胜。',
      hi: '1 से 100 के बीच किसी नंबर पर बम छिपा है। बारी-बारी मौजूदा दायरे के अंदर कोई नंबर बोलें।\nबम नहीं है तो दायरा उस ओर सिकुड़ जाता है जहाँ बम है। बम वाला नंबर बोलने वाले की एक जान जाती है और नया बम छिपता है।\nसबके पास 2 जान (पाँच से ज़्यादा खिलाड़ियों में 1)। आख़िरी बचा खिलाड़ी जीतता है।',
      es: 'Hay una bomba escondida en un número del 1 al 100. Por turnos, di un número dentro del rango actual.\nSi no es la bomba, el rango se reduce hacia el lado donde está. Quien diga el número de la bomba pierde una vida y se esconde una nueva.\nTodos tienen 2 vidas (1 con más de cinco jugadores). Gana el último que quede.',
      de: 'Eine Bombe versteckt sich auf einer Zahl von 1 bis 100. Reihum nennt ihr eine Zahl im aktuellen Bereich.\nIst es nicht die Bombe, schrumpft der Bereich zur Seite der Bombe. Wer die Bombenzahl nennt, verliert ein Leben, und eine neue Bombe wird versteckt.\nJeder hat 2 Leben (bei mehr als fünf Spielern 1). Wer übrig bleibt, gewinnt.'
    }
  });
})();
