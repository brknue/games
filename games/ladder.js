/* Word Ladder — turn the top word into the bottom word, changing one letter per step; every step must be a real word.
   Word lists: English, Spanish, German (4 letters). Chinese and Hindi use the English list; their rules say so.
   Puzzles are picked by breadth-first search in the word graph, so they are always solvable. */
(function () {
  var C = CrbG, h = C.h;
  var WORDS = {
    en: 'able ache acid aged also area army away baby back bake bald ball band bank bare bark barn base bath bead beak beam bean bear beat beef been beer bell belt bend bent best bike bill bind bird bite blow blue boat body bold bolt bone book boot bore born boss both bowl bulk bull bump burn bush busy cage cake call calm came camp cane cape card care cart case cash cast cave cell chat chin chip city clap clay coal coat code coin cold come cone cook cool cope copy cord core corn cost cove crab crew crop crow cube cure cute dame damp dare dark dart dash date dawn days dead deal dear debt deck deep deer desk dial dice died diet dine dirt dish dock does doll dome done door dose dove down drag draw drip drop drum duck dull dust duty each earn ease east easy edge else even ever exit face fact fade fail fair fake fall fame farm fast fate fear feed feel feet fell felt file fill film find fine fire firm fish fist five flag flat flew flow foam fold folk fond food fool foot fork form fort four free frog from fuel full fund fuse gain game gate gave gear gift girl give glad glow glue goal goat gold golf gone good gown grab gray grew grey grid grin grip grow gulf hail hair half hall hand hang hard hare harm hate have head heal heap hear heat heel held hell helm help herb here hero hide high hike hill hint hire hold hole holy home hood hook hope horn hose host hour huge hunt hurt idea inch iron item jail joke jump just keen keep kept kick kind king kiss kite knee knew knit know lace lack lady laid lake lamb lamp land lane last late lead leaf lean left lend less lick life lift like lime line link lion list live load loaf loan lock loft long look loop lord lose loss lost loud love luck lump lung made mail main make male mall many mare mark mask mast mate meal mean meat meet melt menu mere mess mild mile milk mill mind mine mint miss mist moan mode mole mood moon more most move much mule must name navy near neat neck need nest news next nice nine none nose note oath once only open oven over pace pack page paid pain pair pale palm park part pass past path peak pear peel pick pier pile pill pine pink pipe plan play plot plug plus poem pole poll pond pony pool poor pore pork port pose post pour pull pump pure push race rack rage raid rail rain rake ramp rang rank rare rate read real rear rely rent rest rice rich ride ring rise risk road roar robe rock rode role roll roof room root rope rose rude ruin rule rush rust safe sail sake sale salt same sand sang save seal seat seed seek seem seen self sell send sent ship shoe shop shot show shut sick side sigh sign silk sing sink site size skin slip slow snow soap sock soft soil sold sole some song soon sore sort soul soup sour spin spot star stay stem step stir stop such suit sung sunk sure swim tail take tale talk tall tame tank tape task team tear tell tend tent term test text than that then they thin this tide tidy tile till time tiny tire toad told toll tone took tool tore torn tour town trap tray tree trim trip true tube tune turn twin type ugly unit upon used vast very vote wage wait wake walk wall want ward warm warn wash wave weak wear week well went were west what when whip wide wife wild will wind wine wing wire wise wish with wolf wood wool word wore work worm worn wrap yard yarn year yell your zero zone',
    es: 'agua alma alto amor ante arte asar azul bajo bala bata beso boca bola bota cabo cada cama caro casa caso cena cera cero cesa cine cita col0 coma come copa cosa cubo cura dado daño dama dar0 deja demo dice dijo dios dona duda duro faro fama fila filo fino foca fosa foto gama gana gato giro goma gota hace hada hija hijo hilo hora hoja huso idea isla jefe joya lado lago lana lata lava lee0 lejos lima lindo listo lobo loca loco lodo lona loro losa luna mala malo mano mapa mar0 masa mata mate mayo mesa meta miel mina mira misa mito moda modo mono mora mosca moto muda mula mulo nada nana nata nave nido niña niño nota nube nudo obra ocio odio ojos olla onda oro0 osos paga pago palo pan0 papa para paro pasa paso pata pato pava pavo pelo pena peso pico pila pino pipa piso playa poca poco polo pomo pone popa poro pose puro rama rana raro rata rato raya rayo reja reto rico rima rio0 risa rito roba rosa roca ropa rosa roto rubí rudo rueda ruta sabe saco sala sana sano seda sede seis sepa seta silla sola solo sopa suma sumo taco tapa tela tema teme toda todo toma tono topo toro tos0 tubo tuna vaca vale vaso vela velo vena veo0 vida vino visa vive vivo voto yate yeso zona zumo',
    de: 'aber acht alle alte arme arzt auch baum bein bett bier biss bild bitte blau blut boot brot bude buch dach dame dank denn dich dort dose drei eben ehre eile eins eis0 ende ente erde esel fach fahr fall farn fass fast fein feld fels fest fett feuer film fisch form frau froh fuss gans ganz gase gast geld gern gift glas gold gras grau groß gurt gute haar hafen hahn hals hand hase haus haut heer heft heim held hell hemd herd herz heu0 hier hilfe hirn hose hund hut0 jahr kalb kalt kamm kampf kann kerl kern kind kinn kino kiste klar klug knie kohl kopf korb korn kost kuh0 kurs land lang last laub laus leer lehm leid licht lied list loch lohn luft lust mahl mais mann mark maus meer mehl mein miete mild mine mist mond moor moos mund mut0 nabel nase nest netz neun nuss ofen ohne ohr0 orte paar pech pein pilz post rabe rand rang rast raum reh0 reis rest riff ring rock rohr rose ross rost rot0 ruhe rund saal sack saft sage salz same sand sang satt saum sein seil seit senf sieb sohn sorge stab stein stern stil stoff strom tag0 tal0 tank tanz tasse teil tier tisch topf tor0 tote traum treu turm uhr0 wahl wald wand wann ware warm wein weit welt wert wild wind wolf wort wurm zahl zahn zaun zehn zeit zelt ziel zoll zone zopf zug0'
  };
  // the lists keep only real 4-letter words (placeholders ending in 0 and longer words are dropped)
  var cache = {};
  function dict(lang) {
    var L = WORDS[lang] ? lang : 'en';
    if (cache[L]) return cache[L];
    var list = WORDS[L].split(' ').filter(function (w) { return w.length === 4 && /^\p{L}+$/u.test(w); });
    var set = {}; list.forEach(function (w) { set[w] = 1; });
    list = Object.keys(set);
    var nb = {};
    list.forEach(function (w) { nb[w] = []; });
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) if (diff(list[i], list[j]) === 1) { nb[list[i]].push(list[j]); nb[list[j]].push(list[i]); }
    return (cache[L] = { lang: L, list: list, set: set, nb: nb });
  }
  function diff(a, b) { if (a.length !== b.length) return 9; var n = 0; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; }
  // shortest path a → b (array of words), or null
  function path(D, a, b) {
    var prev = {}, q = [a]; prev[a] = a;
    while (q.length) { var w = q.shift(); if (w === b) break; D.nb[w].forEach(function (x) { if (!(x in prev)) { prev[x] = w; q.push(x); } }); }
    if (!(b in prev)) return null;
    var out = [b]; while (out[0] !== a) out.unshift(prev[out[0]]); return out;
  }
  // random start with a word exactly `dist` steps away
  function puzzle(D, dist) {
    var starts = C.shuffle(D.list.filter(function (w) { return D.nb[w].length; }).slice());
    for (var s = 0; s < starts.length && s < 400; s++) {
      var a = starts[s], depth = {}, q = [a]; depth[a] = 0;
      while (q.length) { var w = q.shift(); if (depth[w] >= dist) continue; D.nb[w].forEach(function (x) { if (!(x in depth)) { depth[x] = depth[w] + 1; q.push(x); } }); }
      var far = Object.keys(depth).filter(function (w) { return depth[w] === dist; });
      if (far.length) return { a: a, b: C.pick(far), best: dist };
    }
    return null;
  }
  var S = {
    en: { solved: 'Solved in {n} steps!', notWord: 'Not in the word list', oneLetter: 'Change exactly one letter', hint: 'Hint', give: 'Show answer', words: 'English words', par: 'Shortest: {n} steps' },
    zh: { solved: '用 {n} 步完成！', notWord: '不在词表中', oneLetter: '只能改一个字母', hint: '提示', give: '显示答案', words: '英语单词', par: '最短：{n} 步' },
    hi: { solved: '{n} चालों में हल!', notWord: 'शब्द सूची में नहीं', oneLetter: 'ठीक एक अक्षर बदलें', hint: 'संकेत', give: 'उत्तर दिखाएँ', words: 'अंग्रेज़ी शब्द', par: 'सबसे छोटा: {n} चालें' },
    es: { solved: '¡Resuelto en {n} pasos!', notWord: 'No está en la lista', oneLetter: 'Cambia exactamente una letra', hint: 'Pista', give: 'Ver solución', words: 'Palabras en español', par: 'Mínimo: {n} pasos' },
    de: { solved: 'Gelöst in {n} Schritten!', notWord: 'Nicht in der Wortliste', oneLetter: 'Ändere genau einen Buchstaben', hint: 'Tipp', give: 'Lösung zeigen', words: 'Deutsche Wörter', par: 'Kürzester Weg: {n} Schritte' }
  };
  C.register({
    id: 'ladder', solo: true, s: S,
    rules: {
      en: 'Change the top word into the bottom word.\nEach step changes exactly one letter and must be a real word (FOOT → FORT → FORK).\nTry to match the shortest ladder. Use Hint to see the next word on a shortest path.',
      zh: '把上面的单词变成下面的单词。\n每一步只改一个字母，而且必须是真实的单词（FOOT → FORT → FORK）。\n尽量用最少的步数。点“提示”可看到最短路线上的下一个词。中文界面使用英语单词。',
      hi: 'ऊपर वाले शब्द को नीचे वाले शब्द में बदलें।\nहर चाल में ठीक एक अक्षर बदलें और वह असली शब्द होना चाहिए (FOOT → FORT → FORK)।\nसबसे छोटी सीढ़ी बनाने की कोशिश करें। "संकेत" से अगला शब्द दिखता है। हिंदी में खेलते समय अंग्रेज़ी शब्द इस्तेमाल होते हैं।',
      es: 'Convierte la palabra de arriba en la de abajo.\nCada paso cambia exactamente una letra y debe ser una palabra real (CASA → CASO → PASO).\nIntenta igualar la escalera más corta. Pista muestra la siguiente palabra del camino más corto.',
      de: 'Verwandle das obere Wort in das untere.\nJeder Schritt ändert genau einen Buchstaben und muss ein echtes Wort sein (HAUS → MAUS → MAIS).\nVersuch, die kürzeste Leiter zu schaffen. Tipp zeigt das nächste Wort auf einem kürzesten Weg.'
    },
    selftest: function () {
      ['en', 'es', 'de'].forEach(function (L) {
        var D = dict(L), p = puzzle(D, 3);
        if (!p) throw new Error('no ladder puzzle for ' + L);
        var pa = path(D, p.a, p.b);
        if (!pa || pa.length !== 4) throw new Error('bad path ' + L);
        pa.forEach(function (w, i) { if (!D.set[w] || (i && diff(w, pa[i - 1]) !== 1)) throw new Error('bad step ' + w); });
      });
    },
    start: function (el, ui) {
      var D = dict(C.lang), level = C.store.get('ladder.level', 1), P, steps, done;
      var hud = h('div', { class: 'hud' }), box = h('div', { class: 'ldr' }), msg = h('p', { class: 'note center', 'aria-live': 'polite' });
      var inp = h('input', { type: 'text', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Word', class: 'ldr-in' });
      var form = h('form', { class: 'brow' }, inp, C.btn('↵', function () { add(inp.value.trim().toLowerCase()); }, 'primary'));
      form.onsubmit = function (e) { e.preventDefault(); add(inp.value.trim().toLowerCase()); };
      el.append(C.row(C.btn('↻ ' + ui.t('newGame'), function () { load(); }, 'sm'), C.btn('💡 ' + ui.t('hint'), hint, 'sm'), C.btn(ui.t('give'), give, 'sm')), hud, box, form, msg);
      function load() {
        P = puzzle(D, Math.min(2 + level, 6)) || puzzle(D, 3);
        steps = [P.a]; done = false; msg.textContent = ''; inp.value = ''; draw();
      }
      function last() { return steps[steps.length - 1]; }
      function add(w) {
        if (done || !w) return;
        if (w.length !== 4 || diff(w, last()) !== 1) { msg.textContent = ui.t('oneLetter'); return; }
        if (!D.set[w]) { msg.textContent = ui.t('notWord'); return; }
        var back = steps.indexOf(w); if (back >= 0) steps = steps.slice(0, back + 1); else steps.push(w);   // going back to an earlier word trims the ladder
        inp.value = ''; msg.textContent = '';
        if (w === P.b) win(); else draw();
      }
      function win() {
        done = true; var n = steps.length - 1;
        msg.textContent = '🎉 ' + ui.t('solved', { n: n });
        if (n <= P.best) { level++; C.store.set('ladder.level', level); ui.best('level', level); }
        draw();
      }
      function hint() { if (done) return; var p = path(D, last(), P.b); if (p && p[1]) { inp.value = p[1].toUpperCase(); inp.focus(); } }
      function give() { if (done) return; var p = path(D, last(), P.b) || []; steps = steps.concat(p.slice(1)); done = true; msg.textContent = p.map(function (w) { return w.toUpperCase(); }).join(' → '); draw(); }
      function draw() {
        hud.innerHTML = '';
        hud.append(h('span', null, ui.t('level') + ' ', h('b', { text: level })), h('span', null, ui.t('moves') + ': ', h('b', { text: steps.length - 1 })), h('span', { text: ui.t('par', { n: P.best }) }), h('span', { class: 'small', text: '🔤 ' + (S[D.lang] ? ui.t('words') : '') }));
        box.innerHTML = '';
        steps.forEach(function (w, i) { box.appendChild(h('div', { class: 'ldr-row' + (i === 0 ? ' a' : '') }, w.split('').map(function (ch, j) { return h('span', { class: i && ch !== steps[i - 1][j] ? 'chg' : '', text: ch.toUpperCase() }); }))); });
        if (!done) box.appendChild(h('div', { class: 'ldr-gap', text: '⋮' }));
        if (!done) box.appendChild(h('div', { class: 'ldr-row b' }, P.b.split('').map(function (ch) { return h('span', { text: ch.toUpperCase() }); })));
        inp.disabled = done; if (!done) try { inp.focus({ preventScroll: true }); } catch (e) {}
      }
      load();
      return function () {};
    }
  });
  C.css('ldr-css', '.ldr{display:flex;flex-direction:column;align-items:center;gap:6px;margin:10px 0}.ldr-row{display:flex;gap:6px}.ldr-row span{width:44px;height:44px;display:grid;place-items:center;font:700 22px/1 system-ui;border:2px solid var(--line,#444);border-radius:8px}.ldr-row.a span,.ldr-row.b span{background:var(--fg,#eee);color:var(--bg,#111)}.ldr-row span.chg{border-color:#4caf50;color:#4caf50}.ldr-gap{opacity:.5}.ldr-in{width:8ch;text-transform:uppercase;font:700 20px/1 system-ui;text-align:center;padding:8px;letter-spacing:.2em}');
})();
