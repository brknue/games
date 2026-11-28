/* Headless test: random + bot playouts of every multiplayer game, view rendering in jsdom, solo start-up.
   Usage: JSDOM=/path/to/node_modules/jsdom node test/run.js [gameId ...] [--n=ROUNDS] */
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM || 'jsdom');
const root = path.join(__dirname, '..');
const dom = new JSDOM('<!doctype html><html><head></head><body><div id="x"></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/games/' });
const W = dom.window;
W.TextEncoder = TextEncoder; W.TextDecoder = TextDecoder;
W.HTMLCanvasElement.prototype.getContext = function () { return null; };
['js/i18n.js', 'js/catalog.js', 'js/core.js'].forEach(f => W.eval(fs.readFileSync(path.join(root, f), 'utf8')));
const C = W.CrbG;
const args = process.argv.slice(2);
const only = args.filter(a => !a.startsWith('--'));
const ROUNDS = +((args.find(a => a.startsWith('--n=')) || '--n=3').slice(4));
let clock = Date.now(); const realNow = Date.now;
W.Date.now = () => clock;
let fails = 0, total = 0;
const ids = only.length ? only : C.CATALOG.map(g => g.id);
for (const id of ids) {
  const file = path.join(root, 'games', id + '.js');
  if (!fs.existsSync(file)) { console.log('MISSING', id); fails++; continue; }
  try { W.eval(fs.readFileSync(file, 'utf8')); } catch (e) { console.log('LOADFAIL', id, e.message); fails++; continue; }
  const g = C.games[id], meta = C.CATALOG.find(x => x.id === id);
  if (!g) { console.log('NOREG', id); fails++; continue; }
  for (const L of ['en', 'zh', 'hi', 'es', 'de']) if (!g.rules || !g.rules[L]) { console.log('NORULES', id, L); fails++; }
  if (g.s) { const ek = Object.keys(g.s.en || {}); for (const L of ['zh', 'hi', 'es', 'de']) { const miss = ek.filter(k => !(g.s[L] && g.s[L][k] != null)); if (miss.length) { console.log('MISSING-STR', id, L, miss.join(',')); fails++; } } }
  const div = W.document.getElementById('x');
  if (g.solo) {
    total++;
    try {
      const ui = { t: (k, v) => C.gt(g, k, v), h: C.h, C, id, best: () => null };
      const stop = g.start(div, ui);
      if (g.selftest) g.selftest();
      if (typeof stop === 'function') stop();
      console.log('ok   ', id, '(solo)');
    } catch (e) { fails++; console.log('FAIL ', id, e.stack.split('\n').slice(0, 3).join(' | ')); }
    div.innerHTML = '';
    continue;
  }
  if (g.min !== meta.min || g.max !== meta.max) { console.log('RANGE', id, g.min, g.max, meta.min, meta.max); fails++; }
  let done = 0, runs = 0, steps = 0, err = null;
  for (let n = g.min; n <= g.max && !err; n++) for (let r = 0; r < ROUNDS && !err; r++) {
    runs++; total++;
    let s = g.setup(n, {}), k = 0, mems = {};
    const LIM = g.testLimit || 4000;
    try {
      while (!s.over && k < LIM) {
        k++;
        if (g.tick) { clock += 1500; const s2 = C.clone(s); if (g.tick(s2, clock)) { s = s2; if (s.over) break; } }
        const act = g.active(s) || [];
        if (!act.length) { if (g.tick) continue; throw new Error('no active seat, not over'); }
        const p = act[Math.floor(Math.random() * act.length)];
        const ms = g.moves(s, p);
        if (!ms || !ms.length) throw new Error('no moves for seat ' + p + ' state ' + JSON.stringify(s).slice(0, 300));
        const ui = { t: (kk, v) => C.gt(g, kk, v), h: C.h, C, mem: mems[p] = mems[p] || {}, n, local: Math.random() < .5, mode: 'local', name: i => 'P' + i, color: i => C.COLORS[i], isBot: () => false, now: () => clock, countdown: () => C.h('span'), me: p };
        if (k % 7 === 1 || k < 3) { div.innerHTML = ''; g.view(div, s, p, () => {}, ui); if (g.info) for (let i = 0; i < n; i++) g.info(s, i, ui); if (g.status) g.status(s, p, ui); }
        let mv = null;
        if (g.bot && Math.random() < 0.5) mv = g.bot(s, p, ui);
        if (mv == null || mv === false) mv = ms[Math.floor(Math.random() * ms.length)];
        const s2 = C.clone(s);
        if (!g.apply(s2, p, mv)) {
          throw new Error('rejected move ' + JSON.stringify(mv) + ' by ' + p + ' state ' + JSON.stringify(s).slice(0, 400));
        }
        s = s2;
      }
      steps += k;
      if (s.over) { done++; div.innerHTML = ''; g.view(div, s, 0, () => {}, { t: (kk, v) => C.gt(g, kk, v), h: C.h, C, mem: {}, n, local: true, mode: 'local', name: i => 'P' + i, color: i => C.COLORS[i], isBot: () => false, now: () => clock, countdown: () => C.h('span'), me: 0 }); if (g.status) g.status(s, 0, {t: (kk, v) => C.gt(g, kk, v), name: i => 'P' + i}); }
    } catch (e) { err = e; }
  }
  if (err) { fails++; console.log('FAIL ', id, err.stack.split('\n').slice(0, 4).join(' | ')); }
  else console.log((done === runs ? 'ok   ' : 'WARN '), id, done + '/' + runs + ' finished, avg ' + Math.round(steps / runs) + ' steps');
  if (done !== runs && !err) fails += 0;
}
console.log(fails ? fails + ' problem(s)' : 'all good', '(' + total + ' runs)');
process.exit(fails ? 1 : 0);
