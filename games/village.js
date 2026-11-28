/* Night Village — hidden roles. Wolves pick a victim at night, the seer checks one player, the doctor protects one. By day everyone votes. */
(function () {
  var C = CrbG, h = C.h, ICON = { wolf: '🐺', seer: '🔮', doctor: '💉', villager: '🧑‍🌾' };
  function setup(n) {
    var wolves = n >= 9 ? 3 : n >= 7 ? 2 : 1, roles = [];
    for (var i = 0; i < wolves; i++) roles.push('wolf');
    roles.push('seer'); if (n >= 6) roles.push('doctor');
    while (roles.length < n) roles.push('villager');
    return { n: n, roles: C.shuffle(roles), alive: new Array(n).fill(true), phase: 'role', ok: new Array(n).fill(false), acts: {}, votes: {}, seen: {}, day: 0, log: [], over: false, winners: [] };
  }
  function al(s) { return C.range(s.n).filter(function (p) { return s.alive[p]; }); }
  function nightActors(s) { return al(s).filter(function (p) { return s.roles[p] !== 'villager'; }); }
  function active(s) {
    if (s.over) return [];
    if (s.phase === 'role') return C.range(s.n).filter(function (p) { return !s.ok[p]; });
    if (s.phase === 'night') return nightActors(s).filter(function (p) { return s.acts[p] == null; });
    return al(s).filter(function (p) { return s.votes[p] == null; });
  }
  function targets(s, p) {
    var r = s.roles[p];
    if (s.phase === 'night') { if (r === 'wolf') return al(s).filter(function (q) { return s.roles[q] !== 'wolf'; }); if (r === 'seer') { var u = al(s).filter(function (q) { return q !== p && !(s.seen[p] || []).some(function (x) { return x.p === q; }); }); return u.length ? u : al(s).filter(function (q) { return q !== p; }); } if (r === 'doctor') return al(s); return []; }
    if (s.phase === 'day') return al(s).filter(function (q) { return q !== p; }).concat([-1]);
    return [];
  }
  function checkWin(s) {
    var w = al(s).filter(function (p) { return s.roles[p] === 'wolf'; }).length, v = al(s).length - w;
    if (!w) { s.over = true; s.winners = C.range(s.n).filter(function (p) { return s.roles[p] !== 'wolf'; }); s.msg = { k: 'villageWins' }; return true; }
    if (w >= v) { s.over = true; s.winners = C.range(s.n).filter(function (p) { return s.roles[p] === 'wolf'; }); s.msg = { k: 'wolvesWin' }; return true; }
    return false;
  }
  function plurality(votes) { var c = {}; votes.forEach(function (v) { c[v] = (c[v] || 0) + 1; }); var best = -1, ws = []; Object.keys(c).forEach(function (k) { if (c[k] > best) { best = c[k]; ws = [+k]; } else if (c[k] === best) ws.push(+k); }); return ws; }
  function apply(s, p, a) {
    if (active(s).indexOf(p) < 0 || !a) return false;
    if (s.phase === 'role') { if (a.k !== 'ok') return false; s.ok[p] = true; if (!active(s).length) { s.phase = 'night'; s.day = 1; } return true; }
    if (targets(s, p).indexOf(a.t) < 0) return false;
    if (s.phase === 'night') {
      s.acts[p] = a.t;
      if (active(s).length) return true;
      var wolfVotes = al(s).filter(function (q) { return s.roles[q] === 'wolf'; }).map(function (q) { return s.acts[q]; });
      var cand = plurality(wolfVotes), victim = C.pick(cand);
      var docs = al(s).filter(function (q) { return s.roles[q] === 'doctor'; }), saved = docs.some(function (d) { return s.acts[d] === victim; });
      al(s).filter(function (q) { return s.roles[q] === 'seer'; }).forEach(function (q) { (s.seen[q] = s.seen[q] || []).push({ p: s.acts[q], wolf: s.roles[s.acts[q]] === 'wolf' }); });
      if (saved) { s.msg = { k: 'saved' }; s.log.push({ d: s.day, k: 'saved' }); }
      else { s.alive[victim] = false; s.msg = { k: 'killed', p: victim, v: { r: '' } }; s.log.push({ d: s.day, k: 'killed', p: victim }); }
      s.acts = {};
      if (checkWin(s)) return true;
      s.phase = 'day'; s.votes = {}; return true;
    }
    s.votes[p] = a.t;
    if (active(s).length) return true;
    var res = plurality(al(s).map(function (q) { return s.votes[q]; }));
    if (res.length === 1 && res[0] >= 0) { var out = res[0]; s.alive[out] = false; s.log.push({ d: s.day, k: 'voted', p: out, r: s.roles[out] }); s.msg = { k: 'votedOut', p: out, v: { r: ICON[s.roles[out]] } }; }
    else { s.log.push({ d: s.day, k: 'novote' }); s.msg = { k: 'noVote' }; }
    s.lastVotes = Object.assign({}, s.votes); s.votes = {};
    if (checkWin(s)) return true;
    s.phase = 'night'; s.day++; return true;
  }
  function moves(s, p) { if (s.phase === 'role') return [{ k: 'ok' }]; return targets(s, p).map(function (t) { return { t: t }; }); }
  function bot(s, p) {
    if (s.phase === 'role') return { k: 'ok' };
    var T = targets(s, p).filter(function (t) { return t !== -1; }), r = s.roles[p];
    if (s.phase === 'night') {
      if (r === 'wolf') { var other = al(s).filter(function (q) { return s.roles[q] === 'wolf' && q !== p && s.acts[q] != null; }); if (other.length) return { t: s.acts[other[0]] }; }
      if (r === 'doctor') return { t: Math.random() < 0.4 ? p : C.pick(T) };
      return { t: C.pick(T) };
    }
    if (r === 'wolf') { var non = T.filter(function (q) { return s.roles[q] !== 'wolf'; }); return { t: C.pick(non.length ? non : T) }; }
    if (r === 'seer') { var known = (s.seen[p] || []).filter(function (x) { return x.wolf && s.alive[x.p]; }); if (known.length) return { t: known[0].p }; }
    // follow the current leading vote sometimes
    var vs = Object.keys(s.votes).map(function (k) { return s.votes[k]; }).filter(function (t) { return t >= 0 && t !== p; });
    if (vs.length && Math.random() < 0.5) return { t: C.pick(vs) };
    return { t: C.pick(T) };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = active(s).indexOf(me) >= 0;
    var roleName = function (r) { return ICON[r] + ' ' + ui.t('r_' + r); };
    if (me >= 0) {
      var r = s.roles[me];
      el.appendChild(h('div', { class: 'panel center vrole' }, h('div', { class: 'big-num', text: ICON[r] }), h('b', { text: ui.t('youAre', { r: ui.t('r_' + r) }) }), h('p', { class: 'note', text: ui.t('d_' + r) }),
        r === 'wolf' ? h('p', { class: 'note', text: ui.t('pack') + ': ' + C.range(s.n).filter(function (q) { return s.roles[q] === 'wolf'; }).map(ui.name).join(', ') }) : null,
        r === 'seer' && s.seen[me] ? h('p', { class: 'note', text: s.seen[me].map(function (x) { return ui.name(x.p) + (x.wolf ? ' 🐺' : ' ✅'); }).join(' · ') }) : null,
        s.alive[me] ? null : h('p', { text: '👻 ' + ui.t('dead') })));
    }
    var phaseTxt = s.phase === 'role' ? ui.t('p_role') : s.phase === 'night' ? '🌙 ' + ui.t('p_night', { n: s.day }) : '☀️ ' + ui.t('p_day', { n: s.day });
    el.appendChild(h('p', { class: 'note center', text: phaseTxt }));
    var grid = h('div', { class: 'vgrid' });
    var T = mine ? targets(s, me) : [];
    for (var i = 0; i < s.n; i++) (function (i) {
      var votes = s.phase === 'day' ? Object.keys(s.votes).filter(function (k) { return s.votes[k] === i; }).length : 0;
      var wolfMark = me >= 0 && s.roles[me] === 'wolf' && s.phase === 'night' ? C.range(s.n).filter(function (q) { return s.roles[q] === 'wolf' && s.acts[q] === i; }).length : 0;
      var can = T.indexOf(i) >= 0;
      var showRole = !s.alive[i] || s.over || (me >= 0 && s.roles[me] === 'wolf' && s.roles[i] === 'wolf') || i === me;
      grid.appendChild(h(can ? 'button' : 'div', { type: can ? 'button' : null, class: 'vcard' + (s.alive[i] ? '' : ' dead') + (can ? ' can' : ''), style: { '--pc': ui.color(i) }, onclick: can ? function () { act({ t: i }); } : null },
        h('b', { text: ui.name(i) }), h('div', { class: 'vr', text: showRole ? ICON[s.roles[i]] : (s.alive[i] ? '❓' : '') }), votes ? h('small', { text: '🗳 ' + votes }) : null, wolfMark ? h('small', { text: '🐺 ' + wolfMark }) : null));
    })(i);
    el.appendChild(grid);
    if (mine) {
      if (s.phase === 'role') el.appendChild(C.row(C.btn(ui.t('gotIt'), function () { act({ k: 'ok' }); }, 'primary')));
      else el.appendChild(h('p', { class: 'center', text: ui.t('a_' + (s.phase === 'day' ? 'day' : s.roles[me])) }));
      if (s.phase === 'day') el.appendChild(C.row(C.btn(ui.t('skip'), function () { act({ t: -1 }); })));
    } else if (s.phase === 'night' && !s.over && me >= 0 && s.alive[me]) el.appendChild(h('p', { class: 'center note', text: s.roles[me] === 'villager' ? '😴 ' + ui.t('sleep') : ui.t('waitOthers') }));
    if (s.phase === 'day' && !s.over) el.appendChild(h('p', { class: 'note center', text: ui.t('talk') }));
    if (s.log.length) el.appendChild(h('details', { class: 'panel' }, h('summary', { text: ui.t('history') }), s.log.map(function (x) { return h('div', { class: 'note', text: ui.t('day', { n: x.d }) + ': ' + (x.k === 'killed' ? ui.t('killed', { name: ui.name(x.p) }) : x.k === 'saved' ? ui.t('saved') : x.k === 'voted' ? ui.t('votedOut', { name: ui.name(x.p), r: ICON[x.r] }) : ui.t('noVote')) }); })));
    if (s.over) el.appendChild(h('div', { class: 'panel' }, C.range(s.n).map(function (q) { return h('div', { text: ui.name(q) + ': ' + roleName(s.roles[q]) }); })));
  }
  C.css('vil-css', '.vgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;width:100%;max-width:640px}.vcard{border:1px solid var(--line);border-radius:12px;padding:8px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:2px;background:var(--bg);font:inherit;color:inherit;border-top:4px solid var(--pc)}.vcard.can{cursor:pointer;box-shadow:0 0 0 2px var(--acc) inset}.vcard.dead{opacity:.45;text-decoration:line-through}.vr{font-size:26px}.vrole{max-width:460px}');
  C.register({
    id: 'village', min: 5, max: 10, hidden: true, setup: setup, active: active, apply: apply, moves: moves, bot: bot, view: view, botDelay: 900,
    status: function (s, me, ui) { if (s.over) return ''; return s.phase === 'night' ? '🌙 ' + ui.t('night') : s.phase === 'day' ? '☀️ ' + ui.t('vote') : ui.t('p_role'); },
    info: function (s, i) { return s.alive[i] ? '' : '💀'; },
    s: {
      en: { r_wolf: 'Wolf', r_seer: 'Seer', r_doctor: 'Doctor', r_villager: 'Villager', d_wolf: 'At night, agree with the other wolves on a victim. By day, pretend to be a villager.', d_seer: 'Each night you learn whether one player is a wolf.', d_doctor: 'Each night you protect one player (you may pick yourself).', d_villager: 'Find the wolves and vote them out by day.', youAre: 'You are the {r}', pack: 'Your pack', dead: 'You are out – keep watching quietly.', p_role: 'Look at your secret role.', p_night: 'Night {n}', p_day: 'Day {n}', gotIt: 'Got it', a_wolf: 'Choose a victim.', a_seer: 'Choose a player to check.', a_doctor: 'Choose a player to protect.', a_day: 'Vote for who to throw out of the village.', skip: 'Skip vote', sleep: 'You are asleep…', talk: 'Talk it over (in person or on a call), then vote. A tie means nobody leaves.', history: 'What happened', day: 'Day {n}', killed: '{name} was found dead in the morning.', saved: 'The doctor saved the victim – nobody died.', votedOut: '{name} was voted out ({r}).', noVote: 'No decision – nobody was voted out.', villageWins: 'All wolves are gone – the village wins!', wolvesWin: 'The wolves took over the village!', night: 'Night – special roles act in secret', vote: 'Day – everyone votes' },
      zh: { r_wolf: '狼人', r_seer: '预言家', r_doctor: '医生', r_villager: '村民', d_wolf: '夜里和其他狼人商定一名受害者。白天假装是村民。', d_seer: '每晚你可以查验一名玩家是不是狼人。', d_doctor: '每晚你可以保护一名玩家（可以选自己）。', d_villager: '找出狼人，白天投票把他们赶走。', youAre: '你是{r}', pack: '你的同伴', dead: '你已出局——请安静观战。', p_role: '查看你的秘密身份。', p_night: '第 {n} 夜', p_day: '第 {n} 天', gotIt: '知道了', a_wolf: '选择一名受害者。', a_seer: '选择要查验的玩家。', a_doctor: '选择要保护的玩家。', a_day: '投票选出要赶出村子的人。', skip: '弃票', sleep: '你睡着了…', talk: '先讨论（当面或通话），再投票。平票则无人出局。', history: '发生了什么', day: '第 {n} 天', killed: '早上发现 {name} 死了。', saved: '医生救下了受害者——无人死亡。', votedOut: '{name} 被投票出局（{r}）。', noVote: '没有结果——无人出局。', villageWins: '狼人全部出局——村民获胜！', wolvesWin: '狼人占领了村子！', night: '夜晚——特殊身份秘密行动', vote: '白天——所有人投票' },
      hi: { r_wolf: 'भेड़िया', r_seer: 'भविष्यवक्ता', r_doctor: 'डॉक्टर', r_villager: 'गाँव वाला', d_wolf: 'रात में दूसरे भेड़ियों के साथ शिकार तय करें। दिन में गाँव वाला होने का नाटक करें।', d_seer: 'हर रात आप जानते हैं कि एक खिलाड़ी भेड़िया है या नहीं।', d_doctor: 'हर रात आप एक खिलाड़ी को बचाते हैं (ख़ुद को भी चुन सकते हैं)।', d_villager: 'भेड़ियों को ढूँढें और दिन में वोट से बाहर करें।', youAre: 'आप {r} हैं', pack: 'आपका झुंड', dead: 'आप बाहर हैं – चुपचाप देखते रहें।', p_role: 'अपनी गुप्त भूमिका देखें।', p_night: 'रात {n}', p_day: 'दिन {n}', gotIt: 'समझ गया', a_wolf: 'शिकार चुनें।', a_seer: 'जाँचने के लिए खिलाड़ी चुनें।', a_doctor: 'बचाने के लिए खिलाड़ी चुनें।', a_day: 'वोट दें कि किसे गाँव से निकालना है।', skip: 'वोट छोड़ें', sleep: 'आप सो रहे हैं…', talk: 'पहले बात करें (आमने-सामने या कॉल पर), फिर वोट दें। बराबरी पर कोई नहीं निकलता।', history: 'क्या हुआ', day: 'दिन {n}', killed: 'सुबह {name} मरा मिला।', saved: 'डॉक्टर ने शिकार बचा लिया – कोई नहीं मरा।', votedOut: '{name} वोट से बाहर ({r})।', noVote: 'कोई फ़ैसला नहीं – कोई नहीं निकला।', villageWins: 'सारे भेड़िए गए – गाँव जीता!', wolvesWin: 'भेड़ियों ने गाँव पर क़ब्ज़ा कर लिया!', night: 'रात – ख़ास भूमिकाएँ छिपकर काम करती हैं', vote: 'दिन – सब वोट दें' },
      es: { r_wolf: 'Lobo', r_seer: 'Vidente', r_doctor: 'Médico', r_villager: 'Aldeano', d_wolf: 'De noche, acuerda una víctima con los otros lobos. De día, finge ser aldeano.', d_seer: 'Cada noche descubres si un jugador es lobo.', d_doctor: 'Cada noche proteges a un jugador (puedes elegirte a ti).', d_villager: 'Descubre a los lobos y expúlsalos de día.', youAre: 'Eres el {r}', pack: 'Tu manada', dead: 'Estás fuera: sigue mirando en silencio.', p_role: 'Mira tu rol secreto.', p_night: 'Noche {n}', p_day: 'Día {n}', gotIt: 'Entendido', a_wolf: 'Elige una víctima.', a_seer: 'Elige a quién investigar.', a_doctor: 'Elige a quién proteger.', a_day: 'Vota a quién echar de la aldea.', skip: 'No votar', sleep: 'Estás dormido…', talk: 'Hablad (en persona o por llamada) y luego votad. Un empate significa que nadie sale.', history: 'Qué pasó', day: 'Día {n}', killed: '{name} apareció muerto por la mañana.', saved: 'El médico salvó a la víctima: nadie murió.', votedOut: '{name} fue expulsado ({r}).', noVote: 'Sin decisión: nadie fue expulsado.', villageWins: '¡No quedan lobos: gana la aldea!', wolvesWin: '¡Los lobos se adueñaron de la aldea!', night: 'Noche: los roles especiales actúan en secreto', vote: 'Día: todos votan' },
      de: { r_wolf: 'Wolf', r_seer: 'Seherin', r_doctor: 'Ärztin', r_villager: 'Dorfbewohner', d_wolf: 'Einigt euch nachts mit den anderen Wölfen auf ein Opfer. Tagsüber spielst du einen Dorfbewohner.', d_seer: 'Jede Nacht erfährst du, ob ein Spieler ein Wolf ist.', d_doctor: 'Jede Nacht schützt du einen Spieler (auch dich selbst).', d_villager: 'Finde die Wölfe und wähl sie tagsüber aus dem Dorf.', youAre: 'Du bist: {r}', pack: 'Dein Rudel', dead: 'Du bist raus – schau leise weiter zu.', p_role: 'Sieh dir deine geheime Rolle an.', p_night: 'Nacht {n}', p_day: 'Tag {n}', gotIt: 'Verstanden', a_wolf: 'Wähle ein Opfer.', a_seer: 'Wähle, wen du prüfen willst.', a_doctor: 'Wähle, wen du schützen willst.', a_day: 'Stimm ab, wer das Dorf verlassen muss.', skip: 'Enthalten', sleep: 'Du schläfst…', talk: 'Redet darüber (vor Ort oder im Anruf), dann stimmt ab. Bei Gleichstand geht niemand.', history: 'Was geschah', day: 'Tag {n}', killed: '{name} wurde am Morgen tot aufgefunden.', saved: 'Die Ärztin hat das Opfer gerettet – niemand ist gestorben.', votedOut: '{name} wurde rausgewählt ({r}).', noVote: 'Keine Entscheidung – niemand muss gehen.', villageWins: 'Alle Wölfe sind weg – das Dorf gewinnt!', wolvesWin: 'Die Wölfe haben das Dorf übernommen!', night: 'Nacht – Sonderrollen handeln geheim', vote: 'Tag – alle stimmen ab' }
    },
    rules: {
      en: 'Everyone gets a secret role: wolves 🐺, the seer 🔮, the doctor 💉 (6+ players) and villagers. Wolves know each other.\nNight: the wolves choose a victim, the seer checks whether one player is a wolf, the doctor protects one player. In the morning the app tells who died.\nDay: talk (in the same room or on a call) and vote. The player with the most votes leaves and their role is revealed; a tie means nobody leaves.\nThe village wins when all wolves are gone. The wolves win when there are as many wolves as other players.',
      zh: '每人获得一个秘密身份：狼人 🐺、预言家 🔮、医生 💉（6 人以上）和村民。狼人互相认识。\n夜晚：狼人选择一名受害者，预言家查验一名玩家是否是狼人，医生保护一名玩家。早上应用会公布谁死了。\n白天：大家讨论（在同一房间或通话中）并投票。得票最多的玩家出局并公开身份；平票则无人出局。\n狼人全部出局时村民获胜；狼人数量与其他玩家相等时狼人获胜。',
      hi: 'हर किसी को एक गुप्त भूमिका मिलती है: भेड़िए 🐺, भविष्यवक्ता 🔮, डॉक्टर 💉 (6+ खिलाड़ी) और गाँव वाले। भेड़िए एक-दूसरे को जानते हैं।\nरात: भेड़िए शिकार चुनते हैं, भविष्यवक्ता जाँचता है कि कोई भेड़िया है या नहीं, डॉक्टर किसी को बचाता है। सुबह ऐप बताता है कौन मरा।\nदिन: बात करें (एक कमरे में या कॉल पर) और वोट दें। सबसे ज़्यादा वोट वाला बाहर जाता है और उसकी भूमिका खुलती है; बराबरी पर कोई नहीं जाता।\nसारे भेड़िए जाने पर गाँव जीतता है। भेड़िए बाकी खिलाड़ियों जितने हो जाएँ तो भेड़िए जीतते हैं।',
      es: 'Todos reciben un rol secreto: lobos 🐺, la vidente 🔮, el médico 💉 (6+ jugadores) y aldeanos. Los lobos se conocen.\nNoche: los lobos eligen una víctima, la vidente comprueba si alguien es lobo y el médico protege a alguien. Por la mañana la app dice quién murió.\nDía: hablad (en la misma sala o por llamada) y votad. Quien tenga más votos se va y se revela su rol; un empate significa que nadie sale.\nLa aldea gana cuando no quedan lobos. Los lobos ganan cuando son tantos como el resto.',
      de: 'Jeder bekommt eine geheime Rolle: Wölfe 🐺, die Seherin 🔮, die Ärztin 💉 (ab 6 Spielern) und Dorfbewohner. Die Wölfe kennen sich.\nNacht: Die Wölfe wählen ein Opfer, die Seherin prüft, ob jemand ein Wolf ist, die Ärztin schützt einen Spieler. Am Morgen verrät die App, wer gestorben ist.\nTag: Redet (im selben Raum oder im Anruf) und stimmt ab. Wer die meisten Stimmen hat, muss gehen und seine Rolle wird aufgedeckt; bei Gleichstand geht niemand.\nDas Dorf gewinnt, wenn alle Wölfe weg sind. Die Wölfe gewinnen, wenn es so viele Wölfe wie andere Spieler gibt.'
    }
  });
})();
