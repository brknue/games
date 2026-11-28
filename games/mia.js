/* Mia — roll two dice in secret, announce a higher score (true or not). The next player believes and rolls, or doubts. 3 lives. */
(function () {
  var C = CrbG, h = C.h, LIVES = 3;
  var ORDER = [31, 32, 41, 42, 43, 51, 52, 53, 54, 61, 62, 63, 64, 65, 11, 22, 33, 44, 55, 66, 21];
  function rk(v) { return ORDER.indexOf(v); }
  function rollVal() { var a = C.d6(), b = C.d6(), hi = Math.max(a, b), lo = Math.min(a, b); return hi === 2 && lo === 1 ? 21 : hi * 10 + lo; }
  function setup(n) { return { n: n, lives: new Array(n).fill(LIVES), turn: 0, claim: null, roll: null, reveal: null, over: false, winners: [] }; }
  function alive(s, p) { return s.lives[p] > 0; }
  function nextAlive(s, p) { for (var k = 1; k <= s.n; k++) { var q = (p + k) % s.n; if (alive(s, q)) return q; } return p; }
  function lose(s, p, actual) {
    s.lives[p]--; s.reveal = { actual: actual, claim: s.claim.v, loser: p };
    s.msg = { k: 'loses', p: p, v: { a: actual, c: s.claim.v } };
    s.claim = null; s.roll = null;
    var al = C.range(s.n).filter(function (q) { return alive(s, q); });
    if (al.length <= 1) { s.over = true; s.winners = al; return; }
    s.turn = alive(s, p) ? p : nextAlive(s, p);
  }
  function moves(s, p) {
    if (s.roll == null) { var o = [{ k: 'roll' }]; if (s.claim) o.push({ k: 'doubt' }); return o; }
    var min = s.claim ? rk(s.claim.v) + 1 : 0, out = [];
    for (var i = min; i < ORDER.length; i++) out.push({ k: 'say', v: ORDER[i] });
    return out.length ? out : [{ k: 'say', v: 21 }];
  }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'doubt') {
      if (!s.claim || s.roll != null) return false;
      var actual = s.claim.real, claimer = s.claim.p;
      if (rk(actual) >= rk(s.claim.v)) lose(s, p, actual); else lose(s, claimer, actual);
      return true;
    }
    if (a.k === 'roll') { if (s.roll != null) return false; s.roll = rollVal(); s.reveal = null; s.msg = null; return true; }
    if (a.k === 'say') {
      if (s.roll == null || rk(a.v) < 0) return false;
      if (s.claim && rk(a.v) <= rk(s.claim.v)) { if (!(s.claim.v === 21 && a.v === 21)) return false; }
      s.claim = { p: p, v: a.v, real: s.roll }; s.roll = null;
      s.msg = { k: 'says', p: p, v: { v: a.v === 21 ? 'Mia (21)' : a.v } };
      s.turn = nextAlive(s, p); return true;
    }
    return false;
  }
  function bot(s, p) {
    if (s.roll == null) {
      if (!s.claim) return { k: 'roll' };
      var r = rk(s.claim.v); // chance that a random roll is >= claim
      var pTrue = (ORDER.length - r) / ORDER.length;
      return Math.random() > pTrue + 0.15 ? { k: 'doubt' } : { k: 'roll' };
    }
    var min = s.claim ? rk(s.claim.v) + 1 : 0;
    if (rk(s.roll) >= min) return { k: 'say', v: s.roll };
    return { k: 'say', v: ORDER[Math.min(ORDER.length - 1, min + C.rnd(2))] };
  }
  function lab(v) { return v === 21 ? 'Mia' : String(v); }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mem = ui.mem, mine = !s.over && s.turn === me;
    el.appendChild(h('div', { class: 'table' },
      s.claim ? h('p', { text: ui.t('claimIs', { name: ui.name(s.claim.p) }) }) : h('p', { class: 'note', text: ui.t('newRound') }),
      s.claim ? h('div', { class: 'big-num', text: lab(s.claim.v) }) : null,
      s.reveal ? h('p', { text: ui.t('revealed', { a: lab(s.reveal.actual), c: lab(s.reveal.claim) }) }) : null));
    if (!mine) return;
    if (s.roll == null) {
      el.appendChild(C.row(C.btn('🎲 ' + ui.t(s.claim ? 'believe' : 'roll'), function () { act({ k: 'roll' }); }, 'primary'), s.claim ? C.btn('🤨 ' + ui.t('doubt'), function () { act({ k: 'doubt' }); }) : null));
      return;
    }
    var hi = Math.floor(s.roll / 10), lo = s.roll % 10;
    el.appendChild(h('p', { class: 'note center', text: ui.t('yourRoll') }));
    el.appendChild(h('div', { class: 'dice' }, C.die(hi), C.die(lo)));
    el.appendChild(h('p', { class: 'big-num center', text: lab(s.roll) }));
    var min = s.claim ? rk(s.claim.v) + 1 : 0;
    el.appendChild(h('p', { class: 'note center', text: ui.t('announce') }));
    var opts = ORDER.slice(min); if (!opts.length) opts = [21];
    el.appendChild(h('div', { class: 'brow' }, opts.map(function (v) { return C.btn(lab(v), function () { act({ k: 'say', v: v }); }, 'sm' + (v === s.roll ? ' primary' : '')); })));
    void mem;
  }
  C.register({
    id: 'mia', min: 2, max: 8, hidden: true, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.lives[i] > 0 ? '❤️'.repeat(s.lives[i]) : '💀'; },
    s: {
      en: { claimIs: '{name} announced:', newRound: 'New round – roll and announce anything.', revealed: 'Revealed: it was {a} (announced {c}).', believe: 'Believe & roll', doubt: 'Doubt!', yourRoll: 'Your secret roll:', announce: 'Announce a higher value (you may lie):', says: '{name} says {v}.', loses: '{name} loses a life (real {a}, announced {c}).' },
      zh: { claimIs: '{name} 宣称：', newRound: '新一轮——掷骰后随意宣称。', revealed: '揭晓：实际是 {a}（宣称 {c}）。', believe: '相信并掷骰', doubt: '怀疑！', yourRoll: '你秘密掷出：', announce: '宣称一个更大的点数（可以撒谎）：', says: '{name} 说 {v}。', loses: '{name} 失去一条命（实际 {a}，宣称 {c}）。' },
      hi: { claimIs: '{name} ने कहा:', newRound: 'नया राउंड – फेंकें और कुछ भी बोलें।', revealed: 'खुलासा: असल में {a} था ({c} बोला था)।', believe: 'यक़ीन करें और फेंकें', doubt: 'शक है!', yourRoll: 'आपकी छिपी फेंक:', announce: 'ऊँची संख्या बोलें (झूठ चलेगा):', says: '{name} कहता है {v}।', loses: '{name} की एक जान गई (असल {a}, बोला {c})।' },
      es: { claimIs: '{name} anunció:', newRound: 'Nueva ronda: tira y anuncia lo que quieras.', revealed: 'Destapado: era {a} (anunció {c}).', believe: 'Creer y tirar', doubt: '¡Dudo!', yourRoll: 'Tu tirada secreta:', announce: 'Anuncia un valor mayor (puedes mentir):', says: '{name} dice {v}.', loses: '{name} pierde una vida (real {a}, anunciado {c}).' },
      de: { claimIs: '{name} hat angesagt:', newRound: 'Neue Runde – würfle und sag irgendwas an.', revealed: 'Aufgedeckt: Es war {a} (angesagt {c}).', believe: 'Glauben & würfeln', doubt: 'Anzweifeln!', yourRoll: 'Dein geheimer Wurf:', announce: 'Sag einen höheren Wert an (du darfst lügen):', says: '{name} sagt {v}.', loses: '{name} verliert ein Leben (echt {a}, angesagt {c}).' }
    },
    rules: {
      en: 'Roll two dice in secret and read them high digit first (5 and 3 = 53). Order from low to high: 31, 32, 41 … 65, then doubles 11 … 66, and the best is 21 = “Mia”.\nAnnounce a value higher than the previous announcement – true or a lie. The next player either believes it (and must roll and announce even higher) or doubts it.\nWhen doubted, the dice are revealed: if the real roll is at least the announced value, the doubter loses a life; otherwise the liar does. Everyone has 3 lives; the last one standing wins.',
      zh: '秘密掷两颗骰子，大数在前读（5 和 3 = 53）。从小到大：31、32、41……65，然后对子 11……66，最大的是 21 =“米亚”。\n宣称一个比上一位更大的点数——可以是真的也可以是谎言。下一位玩家要么相信（然后自己掷骰并宣称更大的点数），要么怀疑。\n被怀疑时揭开骰子：若实际点数不小于宣称值，怀疑者失去一条命；否则撒谎者失去一条命。每人 3 条命，最后存活者获胜。',
      hi: 'छिपकर दो पासे फेंकें और बड़ा अंक पहले पढ़ें (5 और 3 = 53)। छोटे से बड़े: 31, 32, 41 … 65, फिर जोड़े 11 … 66, और सबसे बड़ा 21 = “मिया”।\nपिछली घोषणा से ऊँची संख्या बोलें – सच या झूठ। अगला खिलाड़ी यक़ीन करे (फिर फेंककर और ऊँचा बोले) या शक करे।\nशक होने पर पासे खुलते हैं: असली फेंक बोली संख्या जितनी या ज़्यादा हो तो शक करने वाले की जान जाती है; नहीं तो झूठे की। सबके पास 3 जान हैं; आख़िरी बचा जीतता है।',
      es: 'Tira dos dados en secreto y léelos con la cifra alta primero (5 y 3 = 53). De menor a mayor: 31, 32, 41… 65, luego dobles 11… 66, y lo mejor es 21 = “Mia”.\nAnuncia un valor mayor que el anterior, sea verdad o mentira. El siguiente lo cree (y debe tirar y anunciar aún más) o duda.\nSi duda, se destapan los dados: si la tirada real es al menos lo anunciado, pierde una vida quien dudó; si no, el mentiroso. Todos tienen 3 vidas; gana el último que quede.',
      de: 'Würfle verdeckt mit zwei Würfeln und lies die höhere Zahl zuerst (5 und 3 = 53). Von niedrig nach hoch: 31, 32, 41 … 65, dann Pasche 11 … 66, das Beste ist 21 = „Mäxchen“.\nSag einen höheren Wert als die vorige Ansage an – wahr oder gelogen. Der Nächste glaubt es (und muss würfeln und noch höher ansagen) oder zweifelt.\nBeim Zweifeln wird aufgedeckt: Ist der echte Wurf mindestens so hoch wie die Ansage, verliert der Zweifler ein Leben, sonst der Lügner. Jeder hat 3 Leben; wer übrig bleibt, gewinnt.'
    }
  });
})();
