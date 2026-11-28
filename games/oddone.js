/* Odd One Out — everyone sees the secret place except the spy. Ask each other questions out loud, then vote (the spy may guess the place instead). */
(function () {
  var C = CrbG, h = C.h;
  var LOC = [
    ['🏖️', 'Beach', '海滩', 'समुद्र तट', 'Playa', 'Strand'], ['🏥', 'Hospital', '医院', 'अस्पताल', 'Hospital', 'Krankenhaus'], ['🏫', 'School', '学校', 'स्कूल', 'Escuela', 'Schule'],
    ['✈️', 'Airplane', '飞机', 'हवाई जहाज़', 'Avión', 'Flugzeug'], ['🍽️', 'Restaurant', '餐厅', 'रेस्टोरेंट', 'Restaurante', 'Restaurant'], ['🛒', 'Supermarket', '超市', 'सुपरमार्केट', 'Supermercado', 'Supermarkt'],
    ['🎬', 'Cinema', '电影院', 'सिनेमा हॉल', 'Cine', 'Kino'], ['🦁', 'Zoo', '动物园', 'चिड़ियाघर', 'Zoo', 'Zoo'], ['🚆', 'Train', '火车', 'रेलगाड़ी', 'Tren', 'Zug'],
    ['🛰️', 'Space station', '空间站', 'अंतरिक्ष स्टेशन', 'Estación espacial', 'Raumstation'], ['🏴‍☠️', 'Pirate ship', '海盗船', 'समुद्री डाकू जहाज़', 'Barco pirata', 'Piratenschiff'], ['🏦', 'Bank', '银行', 'बैंक', 'Banco', 'Bank'],
    ['📚', 'Library', '图书馆', 'पुस्तकालय', 'Biblioteca', 'Bibliothek'], ['🎪', 'Circus', '马戏团', 'सर्कस', 'Circo', 'Zirkus'], ['🚜', 'Farm', '农场', 'खेत', 'Granja', 'Bauernhof'],
    ['🏛️', 'Museum', '博物馆', 'संग्रहालय', 'Museo', 'Museum'], ['🏟️', 'Stadium', '体育场', 'स्टेडियम', 'Estadio', 'Stadion'], ['🏨', 'Hotel', '酒店', 'होटल', 'Hotel', 'Hotel'],
    ['🚓', 'Police station', '警察局', 'पुलिस थाना', 'Comisaría', 'Polizeiwache'], ['🌊', 'Submarine', '潜水艇', 'पनडुब्बी', 'Submarino', 'U-Boot'], ['💒', 'Wedding', '婚礼', 'शादी', 'Boda', 'Hochzeit'],
    ['🏰', 'Castle', '城堡', 'क़िला', 'Castillo', 'Burg'], ['🏊', 'Swimming pool', '游泳池', 'स्विमिंग पूल', 'Piscina', 'Schwimmbad'], ['🎭', 'Theatre', '剧院', 'थिएटर', 'Teatro', 'Theater']
  ];
  var LI = { en: 1, zh: 2, hi: 3, es: 4, de: 5 };
  function locName(i) { return LOC[i][0] + ' ' + LOC[i][LI[C.lang] || 1]; }
  function rounds(n) { return Math.min(n, 5); }
  function newRound(s) {
    var pool = C.range(s.n).filter(function (p) { return s.spies.indexOf(p) < 0; }); if (!pool.length) pool = C.range(s.n);
    s.spy = C.pick(pool); s.spies.push(s.spy); s.loc = C.rnd(LOC.length); s.phase = 'look'; s.ok = new Array(s.n).fill(false); s.votes = {};
    s.first = C.rnd(s.n);
  }
  function setup(n) { var s = { n: n, score: new Array(n).fill(0), round: 0, spies: [], over: false, winners: [], last: null }; newRound(s); return s; }
  function active(s) { if (s.over) return []; if (s.phase === 'look') return C.range(s.n).filter(function (p) { return !s.ok[p]; }); return C.range(s.n).filter(function (p) { return s.votes[p] == null; }); }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    if (s.phase === 'look') { if (a.k !== 'ok') return false; s.ok[p] = true; if (!active(s).length) s.phase = 'vote'; return true; }
    if (a.k === 'guess') { if (p !== s.spy || !(a.l >= 0 && a.l < LOC.length)) return false; s.votes[p] = { g: a.l }; }
    else if (a.k === 'vote') { if (!(a.t >= 0 && a.t < s.n) || a.t === p) return false; s.votes[p] = { t: a.t }; }
    else return false;
    if (active(s).length) return true;
    var sv = s.votes[s.spy], res;
    if (sv.g != null) { if (sv.g === s.loc) { s.score[s.spy] += 3; res = 'spyGuessed'; } else { C.range(s.n).forEach(function (q) { if (q !== s.spy) s.score[q] += 1; }); res = 'spyWrong'; } }
    else {
      var cnt = {}; C.range(s.n).forEach(function (q) { var v = s.votes[q]; if (v.t != null) cnt[v.t] = (cnt[v.t] || 0) + 1; });
      var best = -1, top = []; Object.keys(cnt).forEach(function (k) { if (cnt[k] > best) { best = cnt[k]; top = [+k]; } else if (cnt[k] === best) top.push(+k); });
      if (top.length === 1 && top[0] === s.spy) { C.range(s.n).forEach(function (q) { if (q !== s.spy) s.score[q] += 1 + (s.votes[q].t === s.spy ? 1 : 0); }); res = 'caught'; }
      else { s.score[s.spy] += 2; res = 'escaped'; }
    }
    s.last = { spy: s.spy, loc: s.loc, votes: s.votes, res: res };
    s.msg = { k: res, p: s.spy };
    s.round++;
    if (s.round >= rounds(s.n)) { var m = Math.max.apply(null, s.score); s.over = true; s.winners = C.range(s.n).filter(function (q) { return s.score[q] === m; }); return true; }
    newRound(s); return true;
  }
  function moves(s, p) {
    if (s.phase === 'look') return [{ k: 'ok' }];
    var o = C.range(s.n).filter(function (q) { return q !== p; }).map(function (q) { return { k: 'vote', t: q }; });
    if (p === s.spy) o.push({ k: 'guess', l: C.rnd(LOC.length) });
    return o;
  }
  function bot(s, p) {
    if (s.phase === 'look') return { k: 'ok' };
    if (p === s.spy) return Math.random() < 0.3 ? { k: 'guess', l: C.rnd(LOC.length) } : { k: 'vote', t: C.pick(C.range(s.n).filter(function (q) { return q !== p; })) };
    // bots are not good detectives: they follow existing votes or vote randomly, slightly biased to the spy
    if (Math.random() < 0.35) return { k: 'vote', t: s.spy };
    return { k: 'vote', t: C.pick(C.range(s.n).filter(function (q) { return q !== p; })) };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = active(s).indexOf(me) >= 0;
    el.appendChild(h('p', { class: 'note', text: ui.t('round', { n: Math.min(s.round + 1, rounds(s.n)) + '/' + rounds(s.n) }) }));
    if (s.last) el.appendChild(h('p', { class: 'note center', text: ui.t('lastWas', { name: ui.name(s.last.spy), l: locName(s.last.loc) }) }));
    if (me >= 0 && !s.over) {
      var spy = me === s.spy;
      el.appendChild(h('div', { class: 'panel center ooc' + (spy ? ' spy' : '') }, h('div', { class: 'big-num', text: spy ? '🕵️' : LOC[s.loc][0] }), h('b', { text: spy ? ui.t('youSpy') : locName(s.loc).slice(LOC[s.loc][0].length + 1) }), h('p', { class: 'note', text: spy ? ui.t('spyHint') : ui.t('nonHint') })));
    }
    if (s.phase === 'look' && mine) { el.appendChild(C.row(C.btn(ui.t('gotIt'), function () { act({ k: 'ok' }); }, 'primary'))); return; }
    if (s.phase === 'vote' && !s.over) {
      el.appendChild(h('p', { class: 'center', text: ui.t('askFirst', { name: ui.name(s.first) }) }));
      if (mine) {
        el.appendChild(h('p', { class: 'note center', text: ui.t('voteSpy') }));
        el.appendChild(h('div', { class: 'brow' }, C.range(s.n).filter(function (q) { return q !== me; }).map(function (q) { return C.btn(ui.name(q), function () { act({ k: 'vote', t: q }); }, 'sm'); })));
        if (me === s.spy) { el.appendChild(h('p', { class: 'note center', text: ui.t('orGuess') })); el.appendChild(h('div', { class: 'brow' }, LOC.map(function (_, i) { return C.btn(locName(i), function () { act({ k: 'guess', l: i }); }, 'sm'); }))); }
      } else el.appendChild(h('p', { class: 'note center', text: ui.t('waitOthers') }));
    }
    el.appendChild(h('details', { class: 'panel' }, h('summary', { text: ui.t('places') }), h('div', { class: 'note', text: LOC.map(function (_, i) { return locName(i); }).join(' · ') })));
  }
  C.css('ooc-css', '.ooc{max-width:420px}.ooc.spy{background:#263238;color:#fff}.ooc.spy .note{color:#cfd8dc}');
  C.register({
    id: 'oddone', min: 4, max: 10, hidden: true, setup: setup, active: active, apply: apply, moves: moves, bot: bot, view: view, botDelay: 900,
    status: function (s, me, ui) { return s.over ? '' : s.phase === 'look' ? ui.t('lookNow') : ui.t('discuss'); },
    info: function (s, i) { return s.score[i]; },
    s: {
      en: { youSpy: 'You are the SPY!', spyHint: 'Listen carefully and work out the place. Don’t get caught!', nonHint: 'Ask and answer questions about this place – without making it too easy for the spy.', gotIt: 'Got it', askFirst: '{name} asks the first question. Take turns asking each other.', voteSpy: 'When you are ready, vote for the spy:', orGuess: '…or, as the spy, guess the place:', places: 'All possible places', lastWas: 'Last round: the spy was {name}, the place was {l}.', lookNow: 'Everyone look at your card', discuss: 'Talk, then vote', spyGuessed: '{name} (the spy) guessed the place! +3', spyWrong: '{name} (the spy) guessed wrong! Everyone else +1.', caught: 'The spy {name} was caught! Everyone else +1 (+1 for a vote on the spy).', escaped: 'The spy {name} got away! +2' },
      zh: { youSpy: '你是卧底！', spyHint: '仔细听，推断出地点。别被抓住！', nonHint: '围绕这个地点互相提问和回答——别让卧底太容易猜到。', gotIt: '知道了', askFirst: '{name} 先提问，然后轮流互相提问。', voteSpy: '准备好后，投票选出卧底：', orGuess: '……或者作为卧底猜地点：', places: '所有可能的地点', lastWas: '上一轮：卧底是 {name}，地点是 {l}。', lookNow: '所有人查看自己的卡片', discuss: '讨论，然后投票', spyGuessed: '{name}（卧底）猜中了地点！+3', spyWrong: '{name}（卧底）猜错了！其他人 +1。', caught: '卧底 {name} 被抓住了！其他人 +1（投中卧底再 +1）。', escaped: '卧底 {name} 逃脱了！+2' },
      hi: { youSpy: 'आप जासूस हैं!', spyHint: 'ध्यान से सुनें और जगह का अंदाज़ा लगाएँ। पकड़े न जाएँ!', nonHint: 'इस जगह के बारे में सवाल पूछें और जवाब दें – पर जासूस के लिए बहुत आसान न बनाएँ।', gotIt: 'समझ गया', askFirst: '{name} पहला सवाल पूछता है। फिर बारी-बारी एक-दूसरे से पूछें।', voteSpy: 'तैयार हों तो जासूस को वोट दें:', orGuess: '…या जासूस के तौर पर जगह बताएँ:', places: 'सारी संभावित जगहें', lastWas: 'पिछला राउंड: जासूस {name} था, जगह {l} थी।', lookNow: 'सब अपना कार्ड देखें', discuss: 'बात करें, फिर वोट', spyGuessed: '{name} (जासूस) ने जगह पहचान ली! +3', spyWrong: '{name} (जासूस) ग़लत था! बाकी सबको +1।', caught: 'जासूस {name} पकड़ा गया! बाकी सबको +1 (जासूस को वोट देने पर +1 और)।', escaped: 'जासूस {name} बच निकला! +2' },
      es: { youSpy: '¡Eres el ESPÍA!', spyHint: 'Escucha con atención y adivina el lugar. ¡Que no te pillen!', nonHint: 'Haced preguntas y respuestas sobre este lugar, sin ponérselo fácil al espía.', gotIt: 'Entendido', askFirst: '{name} hace la primera pregunta. Luego preguntaos por turnos.', voteSpy: 'Cuando estés listo, vota al espía:', orGuess: '…o, como espía, adivina el lugar:', places: 'Todos los lugares posibles', lastWas: 'Ronda anterior: el espía era {name}, el lugar era {l}.', lookNow: 'Todos miran su carta', discuss: 'Hablad y luego votad', spyGuessed: '¡{name} (el espía) adivinó el lugar! +3', spyWrong: '¡{name} (el espía) falló! Los demás +1.', caught: '¡Pillado el espía {name}! Los demás +1 (+1 por votarle).', escaped: '¡El espía {name} escapó! +2' },
      de: { youSpy: 'Du bist der SPION!', spyHint: 'Hör genau zu und finde den Ort heraus. Lass dich nicht erwischen!', nonHint: 'Stellt euch Fragen zu diesem Ort und antwortet – aber macht es dem Spion nicht zu leicht.', gotIt: 'Verstanden', askFirst: '{name} stellt die erste Frage. Dann fragt euch reihum.', voteSpy: 'Wenn du so weit bist, stimm für den Spion:', orGuess: '…oder rate als Spion den Ort:', places: 'Alle möglichen Orte', lastWas: 'Letzte Runde: Der Spion war {name}, der Ort war {l}.', lookNow: 'Alle schauen auf ihre Karte', discuss: 'Redet, dann abstimmen', spyGuessed: '{name} (der Spion) hat den Ort erraten! +3', spyWrong: '{name} (der Spion) lag falsch! Alle anderen +1.', caught: 'Der Spion {name} wurde erwischt! Alle anderen +1 (+1 für eine Stimme auf den Spion).', escaped: 'Der Spion {name} ist entkommen! +2' }
    },
    rules: {
      en: 'Every round all players see the same secret place – except one random spy, who sees only “You are the spy”.\nTake turns asking each other questions out loud about the place (“Would you dress up to go here?”). Answer so that the others know you know – but the spy doesn’t learn the place.\nThen everyone votes for the spy. If the spy is caught, everyone else scores; if not, the spy scores. Instead of voting, the spy can guess the place: right +3, wrong gives everyone else a point.',
      zh: '每一轮所有玩家都看到同一个秘密地点——只有随机的一名卧底只看到“你是卧底”。\n轮流大声向别人提问关于地点的问题（“去这里你会打扮吗？”）。回答要让别人知道你知道——但又不能让卧底猜到地点。\n然后所有人投票选卧底。卧底被抓，其他人得分；否则卧底得分。卧底也可以不投票而猜地点：猜对 +3，猜错则其他人各得 1 分。',
      hi: 'हर राउंड में सब खिलाड़ी एक ही गुप्त जगह देखते हैं – सिवाय एक रैंडम जासूस के, जिसे सिर्फ़ “आप जासूस हैं” दिखता है।\nबारी-बारी ज़ोर से एक-दूसरे से जगह के बारे में सवाल पूछें (“क्या यहाँ जाने के लिए तैयार होंगे?”)। ऐसे जवाब दें कि दूसरे समझें आप जानते हैं – पर जासूस को जगह पता न चले।\nफिर सब जासूस को वोट देते हैं। जासूस पकड़ा जाए तो बाकी सबको अंक; नहीं तो जासूस को। वोट की जगह जासूस जगह बता सकता है: सही +3, ग़लत पर बाकी सबको 1 अंक।',
      es: 'Cada ronda todos ven el mismo lugar secreto, menos un espía al azar que solo ve “Eres el espía”.\nPor turnos, haced preguntas en voz alta sobre el lugar (“¿Te arreglarías para ir aquí?”). Responde para que los demás sepan que lo conoces, sin que el espía lo adivine.\nLuego todos votan al espía. Si lo pillan, puntúan los demás; si no, puntúa el espía. En lugar de votar, el espía puede adivinar el lugar: acierto +3, fallo da un punto a los demás.',
      de: 'In jeder Runde sehen alle denselben geheimen Ort – außer einem zufälligen Spion, der nur „Du bist der Spion“ sieht.\nStellt euch reihum laut Fragen zum Ort („Würdest du dich dafür schick machen?“). Antworte so, dass die anderen merken, dass du ihn kennst – aber der Spion ihn nicht errät.\nDann stimmen alle für den Spion. Wird er erwischt, punkten die anderen; sonst punktet der Spion. Statt abzustimmen kann der Spion den Ort raten: richtig +3, falsch gibt allen anderen einen Punkt.'
    }
  });
})();
