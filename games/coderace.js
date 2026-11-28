/* Code Race — everyone cracks the same secret 4-digit code (all digits different). Everyone guesses once per round, at the same time.
   Feedback: ● right digit right place, ○ right digit wrong place. First round where someone cracks it ends the game. */
(function () {
  var C = CrbG, h = C.h, MAXR = 12;
  function code() { return C.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4); }
  function fb(sec, g) { var b = 0, c = 0; g.forEach(function (d, i) { if (sec[i] === d) b++; else if (sec.indexOf(d) >= 0) c++; }); return [b, c]; }
  function setup(n) { return { n: n, secret: code(), hist: C.range(n).map(function () { return []; }), cur: new Array(n).fill(null), round: 0, solved: new Array(n).fill(false), over: false, winners: [] }; }
  function active(s) { return s.over ? [] : C.range(s.n).filter(function (p) { return s.cur[p] == null; }); }
  function valid(g) { return Array.isArray(g) && g.length === 4 && g.every(function (d, i) { return d >= 0 && d <= 9 && d === Math.floor(d) && g.indexOf(d) === i; }); }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a || !valid(a.g)) return false;
    s.cur[p] = a.g.slice();
    if (active(s).length) return true;
    for (var q = 0; q < s.n; q++) { var r = fb(s.secret, s.cur[q]); s.hist[q].push({ g: s.cur[q], b: r[0], c: r[1] }); if (r[0] === 4) s.solved[q] = true; }
    s.cur = new Array(s.n).fill(null); s.round++;
    var sol = C.range(s.n).filter(function (q) { return s.solved[q]; });
    if (sol.length || s.round >= MAXR) {
      s.over = true;
      if (sol.length) s.winners = sol;
      else { var best = C.range(s.n).map(function (q) { var l = s.hist[q][s.hist[q].length - 1]; return l.b * 2 + l.c; }), m = Math.max.apply(null, best); s.winners = C.range(s.n).filter(function (q) { return best[q] === m; }); }
      s.msg = { k: 'code', v: { c: s.secret.join('') } };
    }
    return true;
  }
  var ALL = null;
  function all() { if (ALL) return ALL; ALL = []; for (var a = 0; a < 10; a++) for (var b = 0; b < 10; b++) for (var c = 0; c < 10; c++) for (var d = 0; d < 10; d++) { var g = [a, b, c, d]; if (valid(g)) ALL.push(g); } return ALL; }
  function bot(s, p) {
    var cand = all().filter(function (g) { return s.hist[p].every(function (x) { var r = fb(g, x.g); return r[0] === x.b && r[1] === x.c; }); });
    return { g: cand.length ? C.pick(cand) : code() };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem;
    el.appendChild(h('p', { class: 'note', text: ui.t('round', { n: Math.min(s.round + 1, MAXR) + '/' + MAXR }) + ' · ' + ui.t('legend') }));
    var others = h('div', { class: 'opp' });
    for (var i = 0; i < s.n; i++) if (i !== me) { var l = s.hist[i][s.hist[i].length - 1]; others.appendChild(h('div', { class: 'oppbox', style: { '--pc': ui.color(i) } }, h('b', { text: ui.name(i) }), h('div', { text: l ? '●'.repeat(l.b) + '○'.repeat(l.c) || '–' : '…' }), s.over ? h('div', { class: 'note', text: s.hist[i].map(function (x) { return x.g.join(''); }).slice(-1)[0] || '' }) : null, h('div', { class: 'note', text: s.cur[i] != null ? '✓' : '' }))); }
    el.appendChild(others);
    if (s.over) el.appendChild(h('p', { class: 'big-num center', text: '🔓 ' + s.secret.join('') }));
    if (me < 0) return;
    var tb = h('div', { class: 'crhist' });
    s.hist[me].forEach(function (x, k) { tb.appendChild(h('div', { class: 'crrow' }, h('small', { text: k + 1 }), h('b', { text: x.g.join(' ') }), h('span', { class: 'pegs', text: '●'.repeat(x.b) + '○'.repeat(x.c) || '—' }))); });
    el.appendChild(tb);
    if (s.over) return;
    if (s.cur[me] != null) { el.appendChild(h('p', { class: 'center', text: ui.t('waitOthers') + ' (' + s.cur[me].join('') + ')' })); return; }
    mem.g = (mem.g || []).filter(function (d, i, a) { return a.indexOf(d) === i; }).slice(0, 4);
    el.appendChild(h('div', { class: 'crslots' }, [0, 1, 2, 3].map(function (i) { return h('div', { class: 'crslot', text: mem.g[i] != null ? mem.g[i] : '' }); })));
    var pad = h('div', { class: 'crpad' });
    for (var d = 1; d <= 10; d++) (function (dig) { pad.appendChild(C.btn(String(dig), function () { if (mem.g.length < 4 && mem.g.indexOf(dig) < 0) { mem.g.push(dig); view(el, s, me, act, ui); } }, '', mem.g.indexOf(dig) >= 0)); })(d % 10);
    pad.appendChild(C.btn('⌫', function () { mem.g.pop(); view(el, s, me, act, ui); }));
    pad.appendChild(C.btn('✔', function () { var g = mem.g; mem.g = []; act({ g: g }); }, 'primary', mem.g.length !== 4));
    el.appendChild(pad);
  }
  C.css('cr-css', '.crhist{display:grid;gap:4px;width:100%;max-width:340px}.crrow{display:grid;grid-template-columns:2em 1fr 5em;gap:8px;align-items:center;border-bottom:1px solid var(--line);padding:2px 4px}.crrow b{font-size:20px;letter-spacing:3px;font-variant-numeric:tabular-nums}.pegs{color:var(--acc);font-size:18px}.crslots{display:flex;gap:8px}.crslot{width:52px;height:60px;border:2px solid var(--line);border-radius:10px;display:grid;place-items:center;font-size:28px;font-weight:800}.crpad{display:grid;grid-template-columns:repeat(4,64px);gap:6px}');
  C.register({
    id: 'coderace', min: 2, max: 6, hidden: true, setup: setup, active: active, apply: apply, moves: function (s, p) { return [bot(s, p), { g: code() }]; }, bot: bot, view: view,
    info: function (s, i) { var l = s.hist[i][s.hist[i].length - 1]; return (l ? '●' + l.b + ' ○' + l.c : '') + (s.cur[i] != null && !s.over ? ' ✓' : ''); },
    status: function (s, me, ui) { return s.over ? '' : ui.t('guessNow'); },
    s: {
      en: { legend: '● right place · ○ wrong place', guessNow: 'Everyone enter a guess!', code: 'The code was {c}.' },
      zh: { legend: '● 位置正确 · ○ 数字对位置错', guessNow: '所有人输入猜测！', code: '密码是 {c}。' },
      hi: { legend: '● सही जगह · ○ ग़लत जगह', guessNow: 'सब अपना अंदाज़ा डालें!', code: 'कोड था {c}।' },
      es: { legend: '● sitio correcto · ○ sitio incorrecto', guessNow: '¡Todos introducen un intento!', code: 'El código era {c}.' },
      de: { legend: '● richtige Stelle · ○ falsche Stelle', guessNow: 'Alle geben einen Tipp ab!', code: 'Der Code war {c}.' }
    },
    rules: {
      en: 'There is one secret 4-digit code with four different digits. Every round, all players enter a guess at the same time.\nYou only see your own guesses: ● means a right digit in the right place, ○ a right digit in the wrong place. Others just see how close you are.\nThe game ends in the first round where someone cracks the code – everyone who cracked it in that round wins. After 12 rounds the closest player wins.',
      zh: '有一个由四个不同数字组成的秘密密码。每一轮所有玩家同时输入一次猜测。\n你只能看到自己的猜测：● 表示数字和位置都对，○ 表示数字对但位置错。其他人只能看到你有多接近。\n在有人破解密码的那一轮游戏结束——该轮破解的所有人都获胜。12 轮后最接近者获胜。',
      hi: 'एक गुप्त 4 अंकों का कोड है जिसमें चारों अंक अलग हैं। हर राउंड सब खिलाड़ी एक साथ अंदाज़ा डालते हैं।\nआप सिर्फ़ अपने अंदाज़े देखते हैं: ● सही अंक सही जगह, ○ सही अंक ग़लत जगह। दूसरे सिर्फ़ देखते हैं कि आप कितने पास हैं।\nजिस राउंड में कोई कोड तोड़ दे, गेम ख़त्म – उस राउंड में तोड़ने वाले सब जीतते हैं। 12 राउंड बाद सबसे पास वाला जीतता है।',
      es: 'Hay un código secreto de 4 cifras distintas. Cada ronda todos introducen un intento a la vez.\nSolo ves tus intentos: ● cifra correcta en su sitio, ○ cifra correcta en otro sitio. Los demás solo ven lo cerca que estás.\nLa partida termina en la primera ronda en que alguien lo descifra: ganan todos los que lo logren esa ronda. Tras 12 rondas gana quien esté más cerca.',
      de: 'Es gibt einen geheimen 4-stelligen Code mit vier verschiedenen Ziffern. Jede Runde geben alle gleichzeitig einen Tipp ab.\nDu siehst nur deine eigenen Tipps: ● richtige Ziffer an richtiger Stelle, ○ richtige Ziffer an falscher Stelle. Die anderen sehen nur, wie nah du bist.\nDas Spiel endet in der ersten Runde, in der jemand den Code knackt – alle, die ihn in dieser Runde knacken, gewinnen. Nach 12 Runden gewinnt, wer am nächsten dran ist.'
    }
  });
})();
