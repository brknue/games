/* Chain Reaction — add orbs; a cell explodes when it holds as many orbs as it has neighbours, taking over the neighbours. */
(function () {
  var C = CrbG, h = C.h;
  function dims(n) { return n <= 3 ? [6, 8] : n <= 5 ? [7, 10] : [8, 11]; }
  function setup(n) { var d = dims(n); return { n: n, W: d[0], H: d[1], own: new Array(d[0] * d[1]).fill(-1), cnt: new Array(d[0] * d[1]).fill(0), turn: 0, moved: new Array(n).fill(false), out: new Array(n).fill(false), last: -1, over: false, winners: [] }; }
  function nb(s, i) { var x = i % s.W, y = (i / s.W) | 0, o = []; if (x) o.push(i - 1); if (x < s.W - 1) o.push(i + 1); if (y) o.push(i - s.W); if (y < s.H - 1) o.push(i + s.W); return o; }
  function alivePlayers(s) { return C.range(s.n).filter(function (p) { return !s.out[p]; }); }
  function legal(s, p) { var o = []; for (var i = 0; i < s.own.length; i++) if (s.own[i] < 0 || s.own[i] === p) o.push(i); return o; }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a || legal(s, p).indexOf(a.i) < 0) return false;
    s.own[a.i] = p; s.cnt[a.i]++; s.last = a.i; s.moved[p] = true;
    var q = [a.i], guard = 0;
    while (q.length && guard++ < 5000) {
      var i = q.shift(), n = nb(s, i);
      if (s.cnt[i] < n.length) continue;
      s.cnt[i] -= n.length; if (!s.cnt[i]) s.own[i] = -1;
      n.forEach(function (j) { s.own[j] = p; s.cnt[j]++; if (s.cnt[j] >= nb(s, j).length) q.push(j); });
      if (s.cnt[i] >= n.length) q.push(i);
      if (s.moved.every(function (m, k) { return m || s.out[k]; }) && !s.own.some(function (o) { return o >= 0 && o !== p; })) break;
    }
    for (var k = 0; k < s.n; k++) if (!s.out[k] && s.moved[k] && s.own.indexOf(k) < 0) { s.out[k] = true; s.msg = { k: 'out', p: k }; }
    var al = alivePlayers(s);
    if (al.length === 1 && s.moved.every(function (m, k) { return m || s.out[k]; })) { s.over = true; s.winners = al; return true; }
    var nx = p; do { nx = (nx + 1) % s.n; } while (s.out[nx]);
    s.turn = nx; return true;
  }
  function bot(s, p) {
    var L = legal(s, p), best = null, bv = -1e9;
    L.forEach(function (i) {
      var c = C.clone(s); apply(c, p, { i: i });
      var mine = c.own.filter(function (o) { return o === p; }).length, theirs = c.own.filter(function (o) { return o >= 0 && o !== p; }).length;
      var v = mine - theirs + (c.over ? 1000 : 0) + Math.random();
      // danger: a neighbour enemy cell that is about to explode next to us
      nb(c, i).forEach(function (j) { if (c.own[j] >= 0 && c.own[j] !== p && c.cnt[j] === nb(c, j).length - 1) v -= 3; });
      if (v > bv) { bv = v; best = i; }
    });
    return { i: best };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me;
    var b = h('div', { class: 'board wide cr', style: { '--n': s.W, '--m': s.H, '--tc': ui.color(s.turn) } });
    for (var i = 0; i < s.own.length; i++) (function (i) {
      var o = s.own[i], n = s.cnt[i], crit = n === nb(s, i).length - 1;
      var cell = h('button', { type: 'button', class: 'cell' + (s.last === i ? ' last' : '') + (crit && o >= 0 ? ' crit' : ''), disabled: !mine || (o >= 0 && o !== me) ? true : null });
      if (n) { var orbs = h('span', { class: 'orbs o' + Math.min(n, 3) }); for (var k = 0; k < Math.min(n, 3); k++) orbs.appendChild(h('i', { style: { background: ui.color(o) } })); cell.appendChild(orbs); }
      cell.onclick = function () { act({ i: i }); };
      b.appendChild(cell);
    })(i);
    el.appendChild(b);
  }
  C.css('cr2-css', '.board.cr{gap:2px;background:var(--tc);padding:2px;width:min(94vw,calc((100dvh - 240px) * var(--n) / var(--m)),560px)}.cr .cell{background:var(--bg);border-radius:3px}.cr .cell.last{box-shadow:inset 0 0 0 2px var(--fg)}.orbs{position:relative;width:70%;height:70%;display:block}.orbs i{position:absolute;width:52%;height:52%;border-radius:50%;box-shadow:inset -2px -3px 5px rgba(0,0,0,.35)}.orbs.o1 i{left:24%;top:24%}.orbs.o2 i:nth-child(1){left:6%;top:24%}.orbs.o2 i:nth-child(2){left:42%;top:24%}.orbs.o3 i:nth-child(1){left:24%;top:4%}.orbs.o3 i:nth-child(2){left:6%;top:42%}.orbs.o3 i:nth-child(3){left:42%;top:42%}.cr .cell.crit .orbs{animation:shake .25s infinite}@keyframes shake{50%{transform:translate(1px,-1px) rotate(4deg)}}');
  C.register({
    id: 'chain', min: 2, max: 8, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: function (s, p) { return legal(s, p).map(function (i) { return { i: i }; }); }, bot: bot, view: view,
    info: function (s, i) { return s.out[i] ? '💀' : '● ' + s.own.filter(function (o) { return o === i; }).length; },
    s: { en: { out: '{name} has been wiped out!' }, zh: { out: '{name} 被消灭了！' }, hi: { out: '{name} का सफ़ाया हो गया!' }, es: { out: '¡{name} ha sido eliminado!' }, de: { out: '{name} wurde ausgelöscht!' } },
    rules: {
      en: 'Take turns placing an orb in an empty cell or one of your own cells.\nA cell explodes when it holds as many orbs as it has neighbours (corners 2, edges 3, middle 4): its orbs fly into the neighbouring cells and turn them all into your colour – which can set off a chain reaction.\nA player with no orbs left (after their first move) is out. The last colour on the board wins.',
      zh: '轮流在空格或自己的格子里放一个球。\n当格子里的球数等于其相邻格数时就会爆炸（角 2、边 3、中间 4）：球飞到相邻格子并把它们全部变成你的颜色——可能引发连锁反应。\n（第一次落子之后）没有球的玩家出局。最后留在棋盘上的颜色获胜。',
      hi: 'बारी-बारी किसी ख़ाली खाने या अपने खाने में एक गोला रखें।\nखाना तब फटता है जब उसमें उतने गोले हों जितने उसके पड़ोसी (कोना 2, किनारा 3, बीच 4): गोले पड़ोसी खानों में जाते हैं और उन्हें आपके रंग का बना देते हैं – जिससे चेन रिएक्शन हो सकता है।\n(पहली चाल के बाद) जिसके गोले ख़त्म, वह बाहर। बोर्ड पर बचा आख़िरी रंग जीतता है।',
      es: 'Por turnos, coloca un orbe en una celda vacía o en una tuya.\nUna celda explota cuando tiene tantos orbes como vecinas (esquinas 2, bordes 3, centro 4): sus orbes saltan a las celdas vecinas y las vuelven de tu color, lo que puede provocar una reacción en cadena.\nQuien se quede sin orbes (tras su primer movimiento) queda fuera. Gana el último color en el tablero.',
      de: 'Reihum legt jeder eine Kugel in ein leeres oder eigenes Feld.\nEin Feld explodiert, wenn es so viele Kugeln hat wie Nachbarn (Ecke 2, Rand 3, Mitte 4): Die Kugeln fliegen in die Nachbarfelder und färben sie alle in deine Farbe – das kann eine Kettenreaktion auslösen.\nWer (nach seinem ersten Zug) keine Kugeln mehr hat, ist raus. Die letzte Farbe auf dem Brett gewinnt.'
    }
  });
})();
