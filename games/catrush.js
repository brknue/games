/* Category Rush — a letter is drawn; write a word for each category that starts with it. Then everyone can veto answers. Unique answer 10, shared 5. 3 rounds. */
(function () {
  var C = CrbG, h = C.h, WRITE = 90000, AFTER = 15000, REVIEW = 60000, ROUNDS = 3;
  var CATS = ['city', 'country', 'animal', 'food', 'name', 'job', 'thing'];
  var LETTERS = 'ABCDEFGHIKLMNOPRSTUVW'.split('');
  var BOT = {
    city: 'Amsterdam Berlin Cairo Delhi Edinburgh Florence Geneva Hamburg Istanbul Kyoto Lisbon Madrid Nairobi Oslo Paris Rome Sydney Tokyo Utrecht Vienna Warsaw',
    country: 'Austria Brazil Canada Denmark Egypt France Germany Hungary India Kenya Laos Mexico Nepal Oman Peru Russia Spain Turkey Uganda Vietnam Wales',
    animal: 'Antelope Bear Cat Dog Eagle Fox Giraffe Horse Iguana Kangaroo Lion Monkey Newt Owl Penguin Rabbit Snake Tiger Unicorn Vulture Wolf',
    food: 'Apple Bread Cheese Donut Egg Fries Grapes Honey Ice-cream Kiwi Lemon Mango Noodles Olive Pizza Rice Soup Tomato Udon Vanilla Waffle'
  };
  function setup(n) { var s = { n: n, cats: C.shuffle(CATS.slice()).slice(0, 5), round: 0, score: new Array(n).fill(0), used: [], over: false, winners: [] }; start(s, 0); return s; }
  function start(s, now) {
    var free = LETTERS.filter(function (l) { return s.used.indexOf(l) < 0; }), L = C.pick(free); s.used.push(L);
    s.letter = L; s.phase = 'write'; s.ans = new Array(s.n).fill(null); s.veto = {}; s.done = new Array(s.n).fill(false); s.deadline = now ? now + WRITE : 0; s.res = null;
  }
  function norm(t) { return String(t || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' '); }
  function startsOk(s, t) { var n = norm(t); if (!n) return false; var c = n[0]; if (/[a-z]/.test(c)) return c === s.letter.toLowerCase(); return true; }
  function active(s) { if (s.over) return []; if (s.phase === 'write') return C.range(s.n).filter(function (p) { return s.ans[p] == null; }); if (s.phase === 'review') return C.range(s.n).filter(function (p) { return !s.done[p]; }); return []; }
  function vetoes(s, q, c) { return Object.keys(s.veto).filter(function (k) { var v = s.veto[k]; return v[q + ':' + c]; }).length; }
  function score(s) {
    var res = C.range(s.n).map(function () { return []; });
    s.cats.forEach(function (cat, c) {
      var valid = C.range(s.n).map(function (q) { var t = (s.ans[q] || [])[c] || ''; var need = Math.max(1, Math.ceil((s.n - 1) / 2)); return t && startsOk(s, t) && vetoes(s, q, c) < need ? norm(t) : ''; });
      C.range(s.n).forEach(function (q) { var v = valid[q], pts = 0; if (v) pts = valid.filter(function (x) { return x === v; }).length > 1 ? 5 : 10; res[q].push(pts); s.score[q] += pts; });
    });
    return res;
  }
  function toReview(s, now) { s.ans = s.ans.map(function (a) { return a || s.cats.map(function () { return ''; }); }); s.phase = 'review'; s.deadline = now + REVIEW; }
  function finishRound(s, now) {
    s.res = score(s); s.lastAns = s.ans; s.lastLetter = s.letter; s.round++;
    if (s.round >= ROUNDS) { var m = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === m; }); s.phase = 'end'; return; }
    var keep = { res: s.res, lastAns: s.lastAns, lastLetter: s.lastLetter }; start(s, now); s.res = keep.res; s.lastAns = keep.lastAns; s.lastLetter = keep.lastLetter;
  }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    var now = Date.now();
    if (s.phase === 'write') {
      if (a.k !== 'submit' || !Array.isArray(a.a) || a.a.length !== s.cats.length) return false;
      s.ans[p] = a.a.map(function (t) { return String(t || '').slice(0, 40); });
      if (!active(s).length) toReview(s, now); else if (s.deadline) s.deadline = Math.min(s.deadline, now + AFTER);
      return true;
    }
    if (a.k === 'veto') { if (!(a.q >= 0 && a.q < s.n) || a.q === p || !(a.c >= 0 && a.c < s.cats.length)) return false; var v = s.veto[p] = s.veto[p] || {}, key = a.q + ':' + a.c; if (v[key]) delete v[key]; else v[key] = 1; return true; }
    if (a.k === 'done') { s.done[p] = true; if (!active(s).length) finishRound(s, now); return true; }
    return false;
  }
  function tick(s, now) {
    if (s.over) return false;
    if (!s.deadline) { s.deadline = now + (s.phase === 'write' ? WRITE : REVIEW); return true; }
    if (now < s.deadline) return false;
    if (s.phase === 'write') { toReview(s, now); return true; }
    if (s.phase === 'review') { finishRound(s, now); return true; }
    return false;
  }
  function botAnswers(s) { return s.cats.map(function (cat) { var list = (BOT[cat] || '').split(' ').filter(function (w) { return w && w[0] === s.letter; }); return list.length && Math.random() < 0.75 ? list[0] : ''; }); }
  function moves(s, p) {
    if (s.phase === 'write') return [{ k: 'submit', a: botAnswers(s) }, { k: 'submit', a: s.cats.map(function () { return s.letter + 'x'; }) }];
    var o = [{ k: 'done' }]; for (var q = 0; q < s.n; q++) if (q !== p) o.push({ k: 'veto', q: q, c: C.rnd(s.cats.length) }); return o;
  }
  function bot(s, p, ui) {
    if (s.phase === 'write') { var started = s.deadline - WRITE; return Date.now() - started > 20000 + p * 3000 ? { k: 'submit', a: botAnswers(s) } : false; }
    return { k: 'done' };
  }
  function view(el, s, me, act, ui) {
    var mem = ui.mem, key = s.round + ':' + s.phase + ':' + me + ':' + C.lang + ':' + (me >= 0 && s.ans[me] != null);
    if (el.getAttribute('data-k') !== key || !el.querySelector('.crwrap')) {
      el.setAttribute('data-k', key); el.innerHTML = '';
      var wrap = h('div', { class: 'crwrap' }); el.appendChild(wrap);
      wrap.appendChild(h('div', { class: 'brow' }, h('div', { class: 'crletter', text: s.letter }), h('div', null, h('div', { class: 'note', text: ui.t('round', { n: Math.min(s.round + 1, ROUNDS) + '/' + ROUNDS }) }), h('div', { class: 'crcd' }))));
      if (s.res && s.lastAns && s.phase === 'write') wrap.appendChild(results(s, ui, s.lastAns, s.res, s.lastLetter));
      if (s.phase === 'write' && me >= 0 && s.ans[me] == null) {
        mem.a = mem.a && mem.a.round === s.round ? mem.a : { round: s.round, v: s.cats.map(function () { return ''; }) };
        var form = h('form', { class: 'crform' });
        var inputs = s.cats.map(function (cat, c) { var inp = h('input', { class: 'txt', type: 'text', maxlength: 40, autocomplete: 'off', value: mem.a.v[c], placeholder: s.letter + '…', 'aria-label': ui.t('c_' + cat) }); inp.oninput = function () { mem.a.v[c] = inp.value; inp.classList.toggle('bad', !!inp.value && !startsOk(s, inp.value)); }; form.appendChild(h('label', null, h('span', { text: ui.t('c_' + cat) }), inp)); return inp; });
        var submit = function () { act({ k: 'submit', a: inputs.map(function (i) { return i.value; }) }); };
        form.appendChild(C.btn('✋ ' + ui.t('stop'), null, 'primary'));
        form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
        wrap.appendChild(form);
        clearTimeout(mem.auto);
        if (s.deadline) mem.auto = setTimeout(function () { if (document.body.contains(form)) submit(); }, Math.max(500, s.deadline - ui.now() - 700));
        wrap.appendChild(h('p', { class: 'note center', text: ui.t('hint', { l: s.letter }) }));
      } else if (s.phase === 'write') wrap.appendChild(h('p', { class: 'center', text: ui.t('waitOthers') }));
      if (s.phase === 'review') {
        wrap.appendChild(h('p', { class: 'note center', text: ui.t('reviewHint') }));
        wrap.appendChild(h('div', { class: 'crtbl' }));
        if (me >= 0 && !s.done[me]) wrap.appendChild(C.row(C.btn('✔ ' + ui.t('done'), function () { act({ k: 'done' }); }, 'primary')));
      }
      if (s.over && s.res) wrap.appendChild(results(s, ui, s.lastAns, s.res, s.lastLetter));
    }
    var cd = el.querySelector('.crcd'); if (cd) { cd.innerHTML = ''; if (!s.over && s.deadline) cd.append('⏱ ', ui.countdown(s.deadline)); }
    var tb = el.querySelector('.crtbl');
    if (tb && s.phase === 'review') {
      tb.innerHTML = '';
      var t = h('table', { class: 'scoretbl' }), hr = h('tr', null, h('th'));
      s.cats.forEach(function (cat) { hr.appendChild(h('th', { text: ui.t('c_' + cat) })); }); t.appendChild(hr);
      C.range(s.n).forEach(function (q) {
        var tr = h('tr', null, h('th', { text: ui.name(q), style: { color: ui.color(q) } }));
        s.cats.forEach(function (cat, c) {
          var txt = (s.ans[q] || [])[c] || '', vt = vetoes(s, q, c), mineV = me >= 0 && s.veto[me] && s.veto[me][q + ':' + c];
          var td = h('td', { class: (txt && !startsOk(s, txt) ? 'bad ' : '') + (vt ? 'vet' : '') }, txt || '–', vt ? h('small', { text: ' ✗' + vt }) : null);
          if (me >= 0 && q !== me && txt && !s.done[me]) { td.style.cursor = 'pointer'; td.title = ui.t('vetoTip'); td.onclick = function () { act({ k: 'veto', q: q, c: c }); }; if (mineV) td.classList.add('myv'); }
          tr.appendChild(td);
        });
        t.appendChild(tr);
      });
      tb.appendChild(h('div', { style: { overflowX: 'auto', maxWidth: '100%' } }, t));
    }
  }
  function results(s, ui, ans, res, letter) {
    var t = h('table', { class: 'scoretbl' }), hr = h('tr', null, h('th', { text: letter }));
    s.cats.forEach(function (cat) { hr.appendChild(h('th', { text: ui.t('c_' + cat) })); }); hr.appendChild(h('th', { text: '+' })); t.appendChild(hr);
    C.range(s.n).forEach(function (q) { var tr = h('tr', null, h('th', { text: ui.name(q) })); s.cats.forEach(function (_, c) { tr.appendChild(h('td', { text: ((ans[q] || [])[c] || '–') + ' ' + (res[q][c] ? '+' + res[q][c] : '') })); }); tr.appendChild(h('td', { text: res[q].reduce(function (a, b) { return a + b; }, 0) })); t.appendChild(tr); });
    return h('details', { class: 'panel', open: s.over ? true : null }, h('summary', { text: ui.t('lastRound') }), h('div', { style: { overflowX: 'auto' } }, t));
  }
  C.css('cr3-css', '.crwrap{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%}.crletter{width:72px;height:72px;border-radius:16px;background:var(--fg);color:var(--bg);display:grid;place-items:center;font-size:44px;font-weight:800}.crform{display:grid;gap:8px;width:min(96vw,460px)}.crform label{display:grid;grid-template-columns:7.5em 1fr;align-items:center;gap:8px}.crform .txt.bad{border-color:var(--bad)}.crtbl td{min-width:5em}.crtbl td.bad{color:var(--bad);text-decoration:line-through}.crtbl td.vet{background:rgba(229,57,53,.12)}.crtbl td.myv{outline:2px solid var(--bad)}');
  C.register({
    id: 'catrush', min: 2, max: 10, hidden: function (s) { return s.phase === 'write'; }, setup: setup, active: active, apply: apply, tick: tick, moves: moves, bot: bot, view: view, botDelay: 1200, testLimit: 3000,
    status: function (s, me, ui) { if (s.over) return ''; return s.phase === 'write' ? ui.t('writeNow', { l: s.letter }) : ui.t('reviewNow'); },
    info: function (s, i) { return s.score[i] + ((s.phase === 'write' && s.ans[i] != null) || (s.phase === 'review' && s.done[i]) ? ' ✓' : ''); },
    s: {
      en: { c_city: 'City', c_country: 'Country', c_animal: 'Animal', c_food: 'Food', c_name: 'First name', c_job: 'Job', c_thing: 'Thing', stop: 'Done – stop!', hint: 'Every answer must start with {l}. When the first player is done, the rest have 15 seconds.', reviewHint: 'Tap an answer you think is wrong to veto it. Answers vetoed by half of the others don’t count.', done: 'Done checking', vetoTip: 'Veto this answer', lastRound: 'Last round', writeNow: 'Letter {l} – write fast!', reviewNow: 'Check the answers' },
      zh: { c_city: '城市', c_country: '国家', c_animal: '动物', c_food: '食物', c_name: '名字', c_job: '职业', c_thing: '物品', stop: '写完了——停！', hint: '每个答案都必须以 {l} 开头（拉丁字母，可用拼音）。第一个人写完后，其他人还有 15 秒。', reviewHint: '点击你认为错误的答案来否决。被一半其他玩家否决的答案不计分。', done: '检查完毕', vetoTip: '否决这个答案', lastRound: '上一轮', writeNow: '字母 {l}——快写！', reviewNow: '检查答案' },
      hi: { c_city: 'शहर', c_country: 'देश', c_animal: 'जानवर', c_food: 'खाना', c_name: 'नाम', c_job: 'पेशा', c_thing: 'चीज़', stop: 'हो गया – रुको!', hint: 'हर जवाब {l} से शुरू होना चाहिए (रोमन अक्षर)। पहला खिलाड़ी पूरा करे तो बाकी के पास 15 सेकंड।', reviewHint: 'जो जवाब ग़लत लगे उसे टैप करके रद्द करें। आधे दूसरे खिलाड़ियों से रद्द जवाब नहीं गिना जाता।', done: 'जाँच पूरी', vetoTip: 'यह जवाब रद्द करें', lastRound: 'पिछला राउंड', writeNow: 'अक्षर {l} – जल्दी लिखें!', reviewNow: 'जवाब जाँचें' },
      es: { c_city: 'Ciudad', c_country: 'País', c_animal: 'Animal', c_food: 'Comida', c_name: 'Nombre', c_job: 'Profesión', c_thing: 'Cosa', stop: '¡Basta!', hint: 'Cada respuesta debe empezar por {l}. Cuando el primero termine, el resto tiene 15 segundos.', reviewHint: 'Toca una respuesta que creas incorrecta para vetarla. Las vetadas por la mitad de los demás no cuentan.', done: 'Revisión hecha', vetoTip: 'Vetar esta respuesta', lastRound: 'Ronda anterior', writeNow: 'Letra {l}: ¡escribe rápido!', reviewNow: 'Revisad las respuestas' },
      de: { c_city: 'Stadt', c_country: 'Land', c_animal: 'Tier', c_food: 'Essen', c_name: 'Vorname', c_job: 'Beruf', c_thing: 'Gegenstand', stop: 'Fertig – Stopp!', hint: 'Jede Antwort muss mit {l} anfangen. Ist der Erste fertig, haben die anderen noch 15 Sekunden.', reviewHint: 'Tipp eine Antwort an, die du für falsch hältst, um sie abzulehnen. Von der Hälfte der anderen abgelehnte Antworten zählen nicht.', done: 'Fertig geprüft', vetoTip: 'Diese Antwort ablehnen', lastRound: 'Letzte Runde', writeNow: 'Buchstabe {l} – schnell schreiben!', reviewNow: 'Antworten prüfen' }
    },
    rules: {
      en: 'A random letter is drawn. Everyone writes one word for each category (city, country, animal …) that starts with that letter – as fast as possible. When the first player presses Stop, everyone else has 15 more seconds.\nThen all answers are shown. Tap answers you think are wrong; an answer vetoed by at least half of the other players doesn’t count.\nA valid answer nobody else wrote scores 10, a shared answer 5. After 3 rounds the most points win. (Chinese and Hindi players can type their answers in Latin letters.)',
      zh: '随机抽出一个字母。每人尽快为每个类别（城市、国家、动物……）写一个以该字母开头的词。第一个人按下“停”后，其他人还有 15 秒。\n然后公布所有答案。点击你认为错误的答案；被至少一半其他玩家否决的答案不计分。\n无人重复的有效答案得 10 分，与他人相同得 5 分。3 轮后得分最多者获胜。（可以用拼音等拉丁字母作答。）',
      hi: 'एक रैंडम अक्षर निकलता है। हर कोई हर श्रेणी (शहर, देश, जानवर …) के लिए उस अक्षर से शुरू होने वाला एक शब्द जितना जल्दी हो सके लिखता है। पहला खिलाड़ी “रुको” दबाए तो बाकी के पास 15 सेकंड और।\nफिर सारे जवाब दिखते हैं। जो ग़लत लगे उसे टैप करें; कम से कम आधे दूसरे खिलाड़ियों से रद्द जवाब नहीं गिना जाता।\nजो सही जवाब किसी और ने न लिखा हो उसके 10, साझा जवाब के 5 अंक। 3 राउंड के बाद सबसे ज़्यादा अंक जीतते हैं। (जवाब रोमन अक्षरों में लिखें।)',
      es: 'Sale una letra al azar. Todos escriben una palabra por categoría (ciudad, país, animal…) que empiece por esa letra, lo más rápido posible. Cuando el primero pulsa ¡Basta!, los demás tienen 15 segundos más.\nLuego se muestran todas las respuestas. Toca las que creas incorrectas; una respuesta vetada por al menos la mitad de los demás no cuenta.\nUna respuesta válida que nadie más escribió vale 10, una repetida 5. Tras 3 rondas gana quien más puntos tenga.',
      de: 'Ein Zufallsbuchstabe wird gezogen. Alle schreiben so schnell wie möglich für jede Kategorie (Stadt, Land, Tier …) ein Wort mit diesem Anfangsbuchstaben. Drückt der Erste auf Stopp, haben die anderen noch 15 Sekunden.\nDann werden alle Antworten gezeigt. Tipp Antworten an, die du für falsch hältst; eine Antwort, die mindestens die Hälfte der anderen ablehnt, zählt nicht.\nEine gültige Antwort, die sonst keiner hat, bringt 10, eine doppelte 5 Punkte. Nach 3 Runden gewinnen die meisten Punkte.'
    }
  });
})();
