/* Draw & Guess — one player draws a secret word, everyone else types guesses. Guesses in any of the 5 languages count. */
(function () {
  var C = CrbG, h = C.h, TIME = 80000, PICK = 15000, SHOW = 5000;
  var W = [
    ['cat', '猫', 'बिल्ली', 'gato', 'Katze'], ['dog', '狗', 'कुत्ता', 'perro', 'Hund'], ['house', '房子', 'घर', 'casa', 'Haus'], ['tree', '树', 'पेड़', 'árbol', 'Baum'], ['sun', '太阳', 'सूरज', 'sol', 'Sonne'],
    ['car', '汽车', 'गाड़ी', 'coche', 'Auto'], ['fish', '鱼', 'मछली', 'pez', 'Fisch'], ['flower', '花', 'फूल', 'flor', 'Blume'], ['apple', '苹果', 'सेब', 'manzana', 'Apfel'], ['banana', '香蕉', 'केला', 'plátano', 'Banane'],
    ['moon', '月亮', 'चाँद', 'luna', 'Mond'], ['star', '星星', 'तारा', 'estrella', 'Stern'], ['boat', '船', 'नाव', 'barco', 'Boot'], ['airplane', '飞机', 'हवाई जहाज़', 'avión', 'Flugzeug'], ['bicycle', '自行车', 'साइकिल', 'bicicleta', 'Fahrrad'],
    ['clock', '时钟', 'घड़ी', 'reloj', 'Uhr'], ['glasses', '眼镜', 'चश्मा', 'gafas', 'Brille'], ['hat', '帽子', 'टोपी', 'sombrero', 'Hut'], ['shoe', '鞋', 'जूता', 'zapato', 'Schuh'], ['key', '钥匙', 'चाबी', 'llave', 'Schlüssel'],
    ['book', '书', 'किताब', 'libro', 'Buch'], ['phone', '手机', 'फ़ोन', 'teléfono', 'Handy'], ['guitar', '吉他', 'गिटार', 'guitarra', 'Gitarre'], ['pizza', '披萨', 'पिज़्ज़ा', 'pizza', 'Pizza'], ['cake', '蛋糕', 'केक', 'pastel', 'Kuchen'],
    ['snake', '蛇', 'साँप', 'serpiente', 'Schlange'], ['elephant', '大象', 'हाथी', 'elefante', 'Elefant'], ['bird', '鸟', 'पक्षी', 'pájaro', 'Vogel'], ['spider', '蜘蛛', 'मकड़ी', 'araña', 'Spinne'], ['rabbit', '兔子', 'खरगोश', 'conejo', 'Hase'],
    ['rain', '雨', 'बारिश', 'lluvia', 'Regen'], ['snowman', '雪人', 'हिममानव', 'muñeco de nieve', 'Schneemann'], ['mountain', '山', 'पहाड़', 'montaña', 'Berg'], ['bridge', '桥', 'पुल', 'puente', 'Brücke'], ['castle', '城堡', 'क़िला', 'castillo', 'Burg'],
    ['ball', '球', 'गेंद', 'pelota', 'Ball'], ['robot', '机器人', 'रोबोट', 'robot', 'Roboter'], ['rocket', '火箭', 'रॉकेट', 'cohete', 'Rakete'], ['heart', '心', 'दिल', 'corazón', 'Herz'], ['umbrella', '雨伞', 'छाता', 'paraguas', 'Regenschirm'],
    ['ice cream', '冰淇淋', 'आइसक्रीम', 'helado', 'Eis'], ['train', '火车', 'रेलगाड़ी', 'tren', 'Zug'], ['bed', '床', 'बिस्तर', 'cama', 'Bett'], ['chair', '椅子', 'कुर्सी', 'silla', 'Stuhl'], ['cloud', '云', 'बादल', 'nube', 'Wolke'],
    ['ghost', '幽灵', 'भूत', 'fantasma', 'Gespenst'], ['crown', '王冠', 'मुकुट', 'corona', 'Krone'], ['butterfly', '蝴蝶', 'तितली', 'mariposa', 'Schmetterling']
  ];
  var LI = { en: 0, zh: 1, hi: 2, es: 3, de: 4 };
  function wName(i) { return W[i][LI[C.lang] || 0]; }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ''); }
  function matches(i, t) { var g = norm(t); return g.length > 0 && W[i].some(function (x) { return norm(x) === g; }); }
  function humansOf(seats) { return seats; }
  function setup(n, opts) {
    var s = { n: n, order: C.range(n), turnNo: 0, turns: Math.max(n, 3), score: new Array(n).fill(0), over: false, winners: [], chat: [] };
    void humansOf; void opts;
    start(s, 0); return s;
  }
  function drawerOf(s) { return s.order[s.turnNo % s.order.length]; }
  function start(s, now) { s.phase = 'pick'; s.opts = C.shuffle(C.range(W.length)).slice(0, 3); s.word = null; s.strokes = []; s.got = {}; s.deadline = now ? now + PICK : 0; s.drawer = drawerOf(s); }
  function guessers(s) { return C.range(s.n).filter(function (q) { return q !== s.drawer; }); }
  function active(s) {
    if (s.over) return [];
    if (s.phase === 'pick') return [s.drawer];
    if (s.phase === 'draw') return [s.drawer].concat(guessers(s).filter(function (q) { return s.got[q] == null; }));
    return [];
  }
  function endTurn(s, now) { s.phase = 'show'; s.deadline = now + SHOW; s.msg = { k: 'was', v: { w: '' } }; s.reveal = s.word; }
  function nextTurn(s, now) {
    s.turnNo++;
    if (s.turnNo >= s.turns) { var m = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === m; }); return; }
    start(s, now);
  }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    var now = Date.now();
    if (s.phase === 'pick') { if (a.k !== 'pick' || s.opts.indexOf(a.w) < 0) return false; s.word = a.w; s.phase = 'draw'; s.deadline = now + TIME; s.chat = []; return true; }
    if (p === s.drawer) {
      if (a.k === 'line') { if (!Array.isArray(a.pts) || a.pts.length < 2 || a.pts.length > 1200) return false; s.strokes.push({ c: String(a.c || '#000').slice(0, 9), w: Math.max(2, Math.min(40, +a.w || 6)), pts: a.pts.map(function (v) { return Math.max(0, Math.min(1000, Math.round(+v || 0))); }) }); if (s.strokes.length > 400) s.strokes.shift(); return true; }
      if (a.k === 'undo') { s.strokes.pop(); return true; }
      if (a.k === 'clear') { s.strokes = []; return true; }
      if (a.k === 'skip') { endTurn(s, now); return true; }
      if (a.k === 'award') { if (!(a.q >= 0 && a.q < s.n) || a.q === p || s.got[a.q] != null) return false; correct(s, a.q, now); return true; }
      return false;
    }
    if (a.k !== 'guess') return false;
    var t = String(a.t || '').slice(0, 40);
    if (!t.trim()) return false;
    if (matches(s.word, t)) correct(s, p, now);
    else { s.chat.push({ p: p, t: t }); if (s.chat.length > 30) s.chat.shift(); }
    return true;
  }
  function correct(s, p, now) {
    var left = Math.max(0, s.deadline - now), pts = 50 + Math.round(left / TIME * 100), order = Object.keys(s.got).length;
    pts = Math.max(20, pts - order * 10);
    s.got[p] = pts; s.score[p] += pts; s.score[s.drawer] += 25;
    s.chat.push({ p: p, ok: true });
    if (guessers(s).every(function (q) { return s.got[q] != null; })) endTurn(s, now);
  }
  function tick(s, now) {
    if (s.over) return false;
    if (!s.deadline) { s.deadline = now + (s.phase === 'pick' ? PICK : TIME); return true; }
    if (now < s.deadline) return false;
    if (s.phase === 'pick') { s.word = s.opts[0]; s.phase = 'draw'; s.deadline = now + TIME; s.chat = []; return true; }
    if (s.phase === 'draw') { endTurn(s, now); return true; }
    if (s.phase === 'show') { nextTurn(s, now); return true; }
    return false;
  }
  function moves(s, p) {
    if (s.phase === 'pick') return s.opts.map(function (w) { return { k: 'pick', w: w }; });
    if (p === s.drawer) return [{ k: 'line', pts: [C.rnd(1000), C.rnd(750), C.rnd(1000), C.rnd(750)], c: '#222', w: 6 }, { k: 'undo' }];
    return [{ k: 'guess', t: W[C.rnd(W.length)][0] }, { k: 'guess', t: W[s.word][0] }];
  }
  function bot(s, p) {
    if (s.phase === 'pick') return { k: 'pick', w: s.opts[0] };
    if (p === s.drawer) { // computer draws a simple "hint": a few random strokes, then skips
      if (s.strokes.length < 3) { var pts = []; var x = 200 + C.rnd(600), y = 150 + C.rnd(450); for (var k = 0; k < 12; k++) { x = Math.max(0, Math.min(1000, x + C.rnd(120) - 60)); y = Math.max(0, Math.min(750, y + C.rnd(120) - 60)); pts.push(x, y); } return { k: 'line', pts: pts, c: '#455a64', w: 8 }; }
      return Date.now() > s.deadline - TIME + 25000 ? { k: 'skip' } : false;
    }
    if (Math.random() < 0.25) return { k: 'guess', t: Math.random() < 0.12 + s.strokes.length * 0.01 ? W[s.word][LI[C.lang] || 0] : wName(C.rnd(W.length)) };
    return false;
  }
  var COLORS = ['#222222', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#6d4c41', '#ffffff'];
  function paint(cv, strokes, extra) {
    var ctx = cv.getContext && cv.getContext('2d'); if (!ctx) return;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    var sx = cv.width / 1000, sy = cv.height / 750;
    strokes.concat(extra ? [extra] : []).forEach(function (st) {
      ctx.strokeStyle = st.c; ctx.lineWidth = st.w * sx; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(st.pts[0] * sx, st.pts[1] * sy);
      for (var i = 2; i < st.pts.length; i += 2) ctx.lineTo(st.pts[i] * sx, st.pts[i + 1] * sy);
      if (st.pts.length === 2) ctx.lineTo(st.pts[0] * sx + 0.1, st.pts[1] * sy);
      ctx.stroke();
    });
  }
  function view(el, s, me, act, ui) {
    var mem = ui.mem, key = s.turnNo + ':' + s.phase + ':' + me + ':' + C.lang;
    var drawer = me === s.drawer;
    if (el.getAttribute('data-k') !== key || !el.querySelector('.dgwrap')) {
      el.setAttribute('data-k', key); el.innerHTML = '';
      var head = h('div', { class: 'dghead' }), cv = h('canvas', { class: 'dgcv', width: 800, height: 600 }), tools = h('div', { class: 'brow dgtools' }), chat = h('div', { class: 'dgchat' }), form = h('form', { class: 'dgform' });
      var wrap = h('div', { class: 'dgwrap' }, head, cv, tools, form, chat);
      el.appendChild(wrap);
      mem.c = mem.c || '#222222'; mem.w = mem.w || 6;
      if (s.phase === 'draw' && drawer) {
        COLORS.forEach(function (c) { tools.appendChild(h('button', { type: 'button', class: 'dgcol' + (mem.c === c ? ' on' : ''), style: { background: c }, 'aria-label': c, onclick: function () { mem.c = c; [].forEach.call(tools.querySelectorAll('.dgcol'), function (b) { b.classList.toggle('on', b.style.background === this.style.background); }, this); } })); });
        [4, 10, 24].forEach(function (w) { tools.appendChild(C.btn('●', function () { mem.w = w; }, 'sm dgw w' + w)); });
        tools.appendChild(C.btn('↶', function () { act({ k: 'undo' }); }, 'sm'));
        tools.appendChild(C.btn('🗑', function () { act({ k: 'clear' }); }, 'sm'));
        var cur = null;
        var pos = function (e) { var r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.height * 750)]; };
        cv.addEventListener('pointerdown', function (e) { e.preventDefault(); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); var p = pos(e); cur = { c: mem.c, w: mem.w, pts: [p[0], p[1]] }; paint(cv, mem.strokes || [], cur); });
        cv.addEventListener('pointermove', function (e) { if (!cur) return; var p = pos(e), n = cur.pts.length; if (Math.hypot(p[0] - cur.pts[n - 2], p[1] - cur.pts[n - 1]) < 4) return; cur.pts.push(p[0], p[1]); paint(cv, mem.strokes || [], cur); });
        var up = function () { if (!cur) return; var c = cur; cur = null; mem.pending = c; act({ k: 'line', pts: c.pts, c: c.c, w: c.w }); };
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        mem.cur = function () { return cur; };
      } else mem.cur = function () { return null; };
      if (s.phase === 'draw' && !drawer && me >= 0 && s.got[me] == null) {
        var inp = h('input', { class: 'txt', type: 'text', maxlength: 40, autocomplete: 'off', placeholder: ui.t('typeGuess'), 'aria-label': ui.t('typeGuess') });
        form.append(inp, C.btn(ui.t('send'), null, 'primary'));
        form.addEventListener('submit', function (e) { e.preventDefault(); var t = inp.value.trim(); if (t) act({ k: 'guess', t: t }); inp.value = ''; inp.focus(); });
      }
      if (s.phase === 'pick' && drawer) { head.appendChild(h('p', { text: ui.t('choose') })); head.appendChild(h('div', { class: 'brow' }, s.opts.map(function (w) { return C.btn(wName(w), function () { act({ k: 'pick', w: w }); }, 'primary'); }))); }
    }
    var wrap2 = el.querySelector('.dgwrap'), head2 = wrap2.querySelector('.dghead'), cv2 = wrap2.querySelector('.dgcv'), chat2 = wrap2.querySelector('.dgchat'), form2 = wrap2.querySelector('.dgform');
    mem.strokes = s.strokes;
    paint(cv2, s.strokes || [], mem.cur && mem.cur());
    if (!(s.phase === 'pick' && drawer)) {
      head2.innerHTML = '';
      var dl = ui.countdown(s.deadline || ui.now());
      if (s.phase === 'pick') head2.appendChild(h('p', { text: ui.t('picking', { name: ui.name(s.drawer) }) }));
      else if (s.phase === 'draw') {
        var hideLocal = ui.local && drawer && !mem.peek;
        var wd = h('b', { class: 'dgword', text: hideLocal ? '👁 ' + ui.t('peek') : drawer || s.got[me] != null ? wName(s.word) : wName(s.word).replace(/\S/g, '_ ').trim() });
        if (ui.local && drawer) { wd.style.cursor = 'pointer'; wd.onclick = function () { mem.peek = !mem.peek; view(el, s, me, act, ui); }; }
        head2.appendChild(h('div', { class: 'brow' }, wd, h('span', { text: '⏱ ' }), dl, drawer ? C.btn(ui.t('giveUp'), function () { act({ k: 'skip' }); }, 'sm') : null));
        if (ui.local && drawer) head2.appendChild(h('div', { class: 'brow' }, h('span', { class: 'note', text: ui.t('whoGot') }), guessers(s).filter(function (q) { return s.got[q] == null && !ui.isBot(q); }).map(function (q) { return C.btn('✅ ' + ui.name(q), function () { act({ k: 'award', q: q }); }, 'sm'); })));
      }
      else if (s.phase === 'show') head2.appendChild(h('p', { class: 'big-num', text: '✏️ ' + wName(s.reveal) }));
      head2.appendChild(h('p', { class: 'note', text: ui.t('turnN', { n: Math.min(s.turnNo + 1, s.turns) + '/' + s.turns, name: ui.name(s.drawer) }) }));
    }
    if (form2 && s.got[me] != null) form2.innerHTML = '<p class="note">✅ ' + C.esc(ui.t('gotIt', { n: s.got[me] })) + '</p>';
    chat2.innerHTML = '';
    (s.chat || []).slice(-8).forEach(function (m) { chat2.appendChild(h('div', { class: 'dgmsg' + (m.ok ? ' ok' : '') }, h('b', { text: ui.name(m.p) + ': ', style: { color: ui.color(m.p) } }), m.ok ? ui.t('guessed') : m.t)); });
  }
  C.css('dg-css', '.dgwrap{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}.dgcv{width:min(96vw,calc((100dvh - 330px) * 4 / 3),760px);aspect-ratio:4/3;background:#fff;border-radius:12px;border:1px solid var(--line);touch-action:none;cursor:crosshair}.dgcol{width:30px;height:30px;border-radius:50%;border:2px solid var(--line);cursor:pointer}.dgcol.on{outline:3px solid var(--acc)}.dgw.w4{font-size:10px}.dgw.w10{font-size:16px}.dgw.w24{font-size:26px}.dgform{display:flex;gap:6px;width:min(96vw,520px)}.dgform .txt{flex:1}.dgchat{width:min(96vw,520px);font-size:14px}.dgmsg.ok{color:var(--good)}.dgword{font-size:22px;letter-spacing:2px}.dghead{text-align:center}');
  C.register({
    id: 'draw', min: 3, max: 10, hidden: function (s) { return s.phase === 'pick'; }, setup: setup, active: active, apply: apply, tick: tick, moves: moves, bot: bot, view: view, botDelay: 1500, testLimit: 3000,
    status: function (s, me, ui) { if (s.over) return ''; return me === s.drawer ? ui.t('youDraw') : ui.t('guessNow', { name: ui.name(s.drawer) }); },
    info: function (s, i) { return s.score[i] + (i === s.drawer && !s.over ? ' ✏️' : s.got && s.got[i] != null ? ' ✅' : ''); },
    s: {
      en: { typeGuess: 'Type your guess…', send: 'Guess', choose: 'Choose a word to draw:', picking: '{name} is choosing a word…', giveUp: 'Give up', turnN: 'Turn {n} – {name} draws', gotIt: 'You got it! +{n}', guessed: 'guessed the word! ✅', youDraw: 'You draw – no letters or numbers!', guessNow: '{name} draws – guess!', was: 'Time is up.', peek: 'tap to see your word', whoGot: 'Who said it out loud?' },
      zh: { typeGuess: '输入你的猜测…', send: '猜', choose: '选择一个要画的词：', picking: '{name} 正在选词…', giveUp: '放弃', turnN: '第 {n} 轮——{name} 画', gotIt: '猜对了！+{n}', guessed: '猜中了！✅', youDraw: '你来画——不能写字或数字！', guessNow: '{name} 在画——快猜！', was: '时间到。', peek: '点击查看你的词', whoGot: '谁大声说对了？' },
      hi: { typeGuess: 'अपना अंदाज़ा लिखें…', send: 'बताएँ', choose: 'बनाने के लिए एक शब्द चुनें:', picking: '{name} शब्द चुन रहा है…', giveUp: 'छोड़ें', turnN: 'बारी {n} – {name} बना रहा है', gotIt: 'सही! +{n}', guessed: 'ने शब्द पहचान लिया! ✅', youDraw: 'आप बनाएँ – कोई अक्षर या अंक नहीं!', guessNow: '{name} बना रहा है – अंदाज़ा लगाएँ!', was: 'समय ख़त्म।', peek: 'अपना शब्द देखने के लिए टैप करें', whoGot: 'किसने ज़ोर से सही बताया?' },
      es: { typeGuess: 'Escribe tu respuesta…', send: 'Adivinar', choose: 'Elige una palabra para dibujar:', picking: '{name} está eligiendo palabra…', giveUp: 'Rendirse', turnN: 'Turno {n}: dibuja {name}', gotIt: '¡Acertaste! +{n}', guessed: '¡adivinó la palabra! ✅', youDraw: 'Dibujas tú: ¡sin letras ni números!', guessNow: 'Dibuja {name}: ¡adivina!', was: 'Se acabó el tiempo.', peek: 'toca para ver tu palabra', whoGot: '¿Quién lo dijo en voz alta?' },
      de: { typeGuess: 'Tipp hier deinen Rateversuch…', send: 'Raten', choose: 'Wähl ein Wort zum Malen:', picking: '{name} wählt ein Wort…', giveUp: 'Aufgeben', turnN: 'Zug {n} – {name} malt', gotIt: 'Richtig! +{n}', guessed: 'hat das Wort erraten! ✅', youDraw: 'Du malst – keine Buchstaben oder Zahlen!', guessNow: '{name} malt – rate!', was: 'Die Zeit ist um.', peek: 'tippen, um dein Wort zu sehen', whoGot: 'Wer hat es laut gesagt?' }
    },
    rules: {
      en: 'Players take turns drawing. The drawer picks one of three secret words and draws it on the canvas (no letters or numbers!).\nEveryone else types guesses. A correct guess in any of the five languages counts. The faster you guess, the more points you get; the drawer gets points for every player who guesses.\nEach turn lasts 80 seconds. After every player has drawn (at least 3 turns), the most points win. Best online, but on one device players can also guess out loud.',
      zh: '玩家轮流画画。画手从三个秘密词中选一个，在画布上画出来（不能写字或数字！）。\n其他人输入猜测。用五种语言中任何一种猜对都算。猜得越快得分越多；每有一人猜中，画手也得分。\n每轮 80 秒。每位玩家都画过后（至少 3 轮），得分最多者获胜。最适合在线玩；在同一台设备上也可以大声猜。',
      hi: 'खिलाड़ी बारी-बारी चित्र बनाते हैं। बनाने वाला तीन गुप्त शब्दों में से एक चुनकर कैनवास पर बनाता है (कोई अक्षर या अंक नहीं!)।\nबाकी सब अंदाज़ा लिखते हैं। पाँचों भाषाओं में से किसी में भी सही जवाब गिना जाता है। जितना जल्दी, उतने ज़्यादा अंक; हर सही अंदाज़े पर बनाने वाले को भी अंक।\nहर बारी 80 सेकंड की है। सबके बनाने के बाद (कम से कम 3 बारी) सबसे ज़्यादा अंक जीतते हैं। ऑनलाइन सबसे अच्छा, पर एक डिवाइस पर ज़ोर से भी बता सकते हैं।',
      es: 'Por turnos, un jugador dibuja. Elige una de tres palabras secretas y la dibuja en el lienzo (¡sin letras ni números!).\nLos demás escriben sus respuestas. Vale acertar en cualquiera de los cinco idiomas. Cuanto antes aciertes, más puntos; quien dibuja gana puntos por cada acierto.\nCada turno dura 80 segundos. Cuando todos han dibujado (al menos 3 turnos), gana quien más puntos tenga. Mejor en línea, pero en un solo dispositivo también se puede adivinar en voz alta.',
      de: 'Reihum malt ein Spieler. Er wählt eines von drei geheimen Wörtern und malt es auf die Leinwand (keine Buchstaben oder Zahlen!).\nAlle anderen tippen ihre Rateversuche. Richtig zählt in jeder der fünf Sprachen. Je schneller, desto mehr Punkte; der Maler bekommt Punkte für jeden, der es errät.\nJeder Zug dauert 80 Sekunden. Wenn jeder gemalt hat (mindestens 3 Züge), gewinnen die meisten Punkte. Am besten online – auf einem Gerät kann man auch laut raten.'
    }
  });
})();
