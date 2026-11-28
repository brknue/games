/* Higher or Lower — guess the next card. Keep going to build a streak, bank it before you miss. First to 15 banked points. */
(function () {
  var C = CrbG, h = C.h, GOAL = 15;
  function setup(n) { var d = C.deck(2); return { n: n, deck: d, cur: d.pop(), prev: null, score: new Array(n).fill(0), run: 0, turn: 0, over: false, winners: [] }; }
  function draw(s) { if (!s.deck.length) s.deck = C.deck(2); return s.deck.pop(); }
  function apply(s, p, a) {
    if (s.over || p !== s.turn || !a) return false;
    if (a.k === 'bank') { if (!s.run) return false; s.score[p] += s.run; s.msg = { k: 'banked', p: p, v: { n: s.run } }; s.run = 0; if (s.score[p] >= GOAL) { s.over = true; s.winners = [p]; return true; } s.turn = (p + 1) % s.n; return true; }
    if (a.k !== 'hi' && a.k !== 'lo') return false;
    var c = draw(s), r0 = C.rank(s.cur), r1 = C.rank(c);
    s.prev = s.cur; s.cur = c;
    var right = a.k === 'hi' ? r1 > r0 : r1 < r0;
    if (right) { s.run++; s.msg = { k: 'right', p: p }; if (s.score[p] + s.run >= GOAL) { s.score[p] += s.run; s.run = 0; s.over = true; s.winners = [p]; } }
    else { s.msg = { k: r1 === r0 ? 'same' : 'wrong', p: p, v: { n: s.run } }; s.run = 0; s.turn = (p + 1) % s.n; }
    return true;
  }
  function moves(s) { var o = [{ k: 'hi' }, { k: 'lo' }]; if (s.run) o.push({ k: 'bank' }); return o; }
  function bot(s, p) {
    var r = C.rank(s.cur), pHi = (14 - r) / 13, pLo = (r - 2) / 13, best = Math.max(pHi, pLo);
    if (s.run && (best < 0.62 || s.run >= 3 || s.score[p] + s.run >= GOAL)) return { k: 'bank' };
    return { k: pHi >= pLo ? 'hi' : 'lo' };
  }
  function view(el, s, me, act, ui) {
    el.innerHTML = '';
    var mine = !s.over && s.turn === me;
    el.appendChild(h('div', { class: 'table' }, h('div', { class: 'pile' }, s.prev != null ? C.card(s.prev, { cls: 'dim' }) : null, h('span', { text: '→' }), C.card(s.cur, { cls: 'bigc' }), C.card(null, { back: true })), h('p', { text: ui.t('streak', { n: s.run }) })));
    if (mine) el.appendChild(C.row(C.btn('⬆ ' + ui.t('higher'), function () { act({ k: 'hi' }); }, 'primary'), C.btn('⬇ ' + ui.t('lower'), function () { act({ k: 'lo' }); }, 'primary'), C.btn('🏦 ' + ui.t('bank', { n: s.run }), function () { act({ k: 'bank' }); }, '', !s.run)));
    el.appendChild(h('p', { class: 'note center', text: ui.t('goal', { n: GOAL }) }));
  }
  C.css('hl-css', '.card.bigc{--cw:clamp(60px,18vw,96px)}');
  C.register({
    id: 'hilo', min: 2, max: 8, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: moves, bot: bot, view: view,
    info: function (s, i) { return s.score[i]; },
    s: {
      en: { higher: 'Higher', lower: 'Lower', bank: 'Bank {n}', streak: 'Streak: {n}', goal: 'First to {n} banked points wins. Ace is high; equal counts as wrong.', right: '{name} was right!', wrong: '{name} was wrong and lost a streak of {n}.', same: 'Same rank! {name} loses a streak of {n}.', banked: '{name} banked {n}.' },
      zh: { higher: '更大', lower: '更小', bank: '存入 {n}', streak: '连胜：{n}', goal: '先存满 {n} 分者获胜。A 最大；相同算错。', right: '{name} 猜对了！', wrong: '{name} 猜错了，失去 {n} 连胜。', same: '点数相同！{name} 失去 {n} 连胜。', banked: '{name} 存入 {n}。' },
      hi: { higher: 'ऊँचा', lower: 'नीचा', bank: '{n} जमा करें', streak: 'सिलसिला: {n}', goal: 'पहले {n} जमा अंक वाला जीतता है। इक्का सबसे बड़ा; बराबर ग़लत माना जाता है।', right: '{name} सही था!', wrong: '{name} ग़लत था और {n} का सिलसिला गया।', same: 'एक ही रैंक! {name} का {n} का सिलसिला गया।', banked: '{name} ने {n} जमा किए।' },
      es: { higher: 'Mayor', lower: 'Menor', bank: 'Guardar {n}', streak: 'Racha: {n}', goal: 'Gana quien guarde {n} puntos. El as es alto; igual cuenta como fallo.', right: '¡{name} acertó!', wrong: '{name} falló y perdió una racha de {n}.', same: '¡Mismo valor! {name} pierde una racha de {n}.', banked: '{name} guardó {n}.' },
      de: { higher: 'Höher', lower: 'Tiefer', bank: '{n} sichern', streak: 'Serie: {n}', goal: 'Wer zuerst {n} gesicherte Punkte hat, gewinnt. Ass ist hoch; gleich zählt als falsch.', right: '{name} lag richtig!', wrong: '{name} lag falsch und verliert eine Serie von {n}.', same: 'Gleicher Wert! {name} verliert eine Serie von {n}.', banked: '{name} sichert {n}.' }
    },
    rules: {
      en: 'Guess whether the next card will be higher or lower than the face-up card (ace is high). An equal card counts as wrong.\nEach right guess adds 1 to your streak and you may keep guessing – or bank your streak as points. A wrong guess loses the unbanked streak and ends your turn.\nThe first player with 15 banked points wins.',
      zh: '猜下一张牌比翻开的牌更大还是更小（A 最大）。点数相同算猜错。\n每猜对一次连胜加 1，你可以继续猜，也可以把连胜存为分数。猜错则失去未存入的连胜，并结束你的回合。\n最先存满 15 分者获胜。',
      hi: 'अंदाज़ा लगाएँ कि अगला पत्ता खुले पत्ते से ऊँचा होगा या नीचा (इक्का सबसे बड़ा)। बराबर पत्ता ग़लत माना जाता है।\nहर सही अंदाज़े पर सिलसिले में 1 जुड़ता है और आप आगे खेल सकते हैं – या सिलसिला अंकों में जमा करें। ग़लत अंदाज़े पर बिना जमा सिलसिला जाता है और बारी ख़त्म।\nपहले 15 जमा अंक वाला जीतता है।',
      es: 'Adivina si la próxima carta será mayor o menor que la descubierta (el as es alto). Una carta igual cuenta como fallo.\nCada acierto suma 1 a tu racha y puedes seguir… o guardar la racha como puntos. Un fallo pierde la racha no guardada y acaba tu turno.\nGana el primero con 15 puntos guardados.',
      de: 'Rate, ob die nächste Karte höher oder tiefer als die offene ist (Ass ist hoch). Eine gleiche Karte zählt als falsch.\nJeder Treffer erhöht deine Serie um 1, und du darfst weiterraten – oder die Serie als Punkte sichern. Ein Fehler kostet die ungesicherte Serie und beendet deinen Zug.\nWer zuerst 15 gesicherte Punkte hat, gewinnt.'
    }
  });
})();
