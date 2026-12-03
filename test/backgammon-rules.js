/* Rule checks for Backgammon on hand-built positions, plus computer-vs-random matches.
   Usage: JSDOM=/path/to/node_modules/jsdom node test/backgammon-rules.js */
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM || 'jsdom');
const root = path.join(__dirname, '..');
const W = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
W.TextEncoder = TextEncoder; W.TextDecoder = TextDecoder;
['js/i18n.js', 'js/catalog.js', 'js/core.js', 'games/backgammon.js'].forEach(f => W.eval(fs.readFileSync(path.join(root, f), 'utf8')));
const C = W.CrbG, g = C.games.backgammon, T = g._t;
let fails = 0;
function ok(cond, msg) { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fails++; }
function empty() { const s = T.setup(); s.b = new Array(24).fill(0); s.turn = 0; s.phase = 'move'; return s; }
const total = (s, p) => s.b.reduce((a, v) => a + (p === 0 ? Math.max(v, 0) : Math.max(-v, 0)), 0) + s.bar[p] + s.off[p];

let s = T.setup();
ok(total(s, 0) === 15 && total(s, 1) === 15, 'start position has 15 checkers each');
ok(T.pips(s, 0) === 167 && T.pips(s, 1) === 167, 'start pip count is 167 each');

// bar entry is forced
s = T.setup(); s.turn = 0; s.phase = 'move'; s.b[23] = 1; s.bar[0] = 1; s.dice = [3, 5];
let L = T.legal(s, 0);
ok(L.length > 0 && L.every(m => m.f === -1), 'with a checker on the bar only bar moves are allowed');
// entry blocked by a made point
s = empty(); s.bar[0] = 1; s.b[21] = -2; s.b[19] = -2; s.b[10] = 3; s.dice = [3, 5];
ok(T.legal(s, 0).length === 0, 'no legal move when both entry points are blocked');

// larger-die rule: only one die playable, must play the 6 when possible
s = empty(); s.b[20] = 1; s.b[14] = -2; s.b[9] = -2; s.b[13] = -2; s.dice = [6, 1];
// 20-6=14 blocked, 20-1=19 then 19-6=13 blocked; 20-1 = 19 ok alone. Single 6 from elsewhere? add checker at 8: 8-6=2 ok, 8-1=7 ok
s.b[8] = 1;
L = T.legal(s, 0);
ok(L.length > 0, 'some moves exist');
// can both dice be used? 8-6=2 then 2-1=1, yes → no restriction expected
ok(L.some(m => m.d === 1) && L.some(m => m.d === 6), 'both dice usable → both dice offered');
s = empty(); s.b[10] = 1; s.b[4] = -2; s.b[9] = -2; s.b[3] = -2; s.dice = [6, 5]; s.b[15] = -2;
// 10-6=4 blocked; 10-5=5 ok, then 5-6 = -1 not allowed (not all home: checker... only checker), after 10-5 → 5, all home: 5-6 → bear off? exact -1 → allowed!
L = T.legal(s, 0);
ok(L.length === 1 && L[0].d === 5, 'only the 5 can start the play (6 is blocked)');
s = empty(); s.b[12] = 1; s.b[6] = -2; s.b[1] = -2; s.b[7] = -2; s.dice = [6, 5];
// 12-6=6 blocked; 12-5=7 blocked → nothing
ok(T.legal(s, 0).length === 0, 'nothing playable → empty');
s = empty(); s.b[12] = 1; s.b[7] = -2; s.b[1] = -2; s.b[0] = -2; s.dice = [6, 5];
// 12-6=6 ok then 6-5=1 blocked; 12-5=7 blocked → only one die (6) usable
L = T.legal(s, 0);
ok(L.length === 1 && L[0].d === 6, 'only the 6 is playable');
s = empty(); s.b[12] = 1; s.b[1] = -2; s.b[2] = -2; s.dice = [6, 5];
// 12-6=6 → 6-5=1 blocked; 12-5=7 → 7-6=1 blocked: only one die can be used, either works → must use the larger (6)
L = T.legal(s, 0);
ok(L.length === 1 && L[0].d === 6, 'larger-die rule: must play the 6 when only one die can be used');

// bearing off: exact and overshoot
s = empty(); s.b[3] = 1; s.b[1] = 2; s.dice = [6, 2];
L = T.legal(s, 0);
ok(L.some(m => m.f === 3 && m.t === 99 && m.d === 6), 'overshoot from the highest point is allowed');
ok(!L.some(m => m.f === 1 && m.t === 99 && m.d === 6), 'overshoot from a lower point is not allowed while a higher checker exists');
s = empty(); s.b[5] = 1; s.b[8] = 1; s.dice = [6, 1];
L = T.legal(s, 0);
ok(!L.some(m => m.t === 99 && m.f === 5), 'no bearing off while a checker is outside the home board');
// player 1 mirror
s = empty(); s.turn = 1; s.b[20] = -1; s.b[22] = -2; s.dice = [6, 2];
L = T.legal(s, 1);
ok(L.some(m => m.f === 20 && m.t === 99 && m.d === 6), 'player 2 overshoot from the farthest point');

// hitting
s = empty(); s.b[10] = 1; s.b[7] = -1; s.b[20] = -1; s.dice = [3, 4]; s.phase = 'move';
ok(g.apply(s, 0, { k: 'mv', f: 10, t: 7 }) && s.bar[1] === 1 && s.b[7] === 1, 'landing on a blot hits it');

// matches: computer vs random and computer vs computer
function playGame(bots) {
  let st = g.setup(2), k = 0;
  while (!st.over && k < 6000) {
    k++;
    const p = g.active(st)[0];
    let mv = bots[p] ? g.bot(st, p, { mem: {} }) : null;
    if (!mv) { const ms = g.moves(st, p); mv = ms[Math.floor(Math.random() * ms.length)]; }
    if (!g.apply(st, p, mv)) throw new Error('rejected ' + JSON.stringify(mv));
    if (total(st, 0) !== 15 || total(st, 1) !== 15) throw new Error('checker count broken');
  }
  return st.over ? st.winners[0] : -1;
}
let wins = 0, N = 30;
const t0 = Date.now();
for (let i = 0; i < N; i++) { const w = playGame(i % 2 ? [true, false] : [false, true]); if (w === (i % 2 ? 0 : 1)) wins++; }
console.log('computer beat random in', wins, 'of', N, 'games (' + ((Date.now() - t0) / N).toFixed(0) + ' ms/game)');
ok(wins >= N * 0.8, 'computer wins at least 80% against random play');
console.log(fails ? fails + ' failure(s)' : 'all rules ok');
process.exit(fails ? 1 : 0);
