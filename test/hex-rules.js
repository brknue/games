/* Rule checks for Hex plus computer-vs-random and timing. Usage: JSDOM=/path/to/jsdom node test/hex-rules.js */
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM || 'jsdom');
const root = path.join(__dirname, '..');
const W = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
W.TextEncoder = TextEncoder; W.TextDecoder = TextDecoder;
['js/i18n.js', 'js/catalog.js', 'js/core.js', 'games/hex.js'].forEach(f => W.eval(fs.readFileSync(path.join(root, f), 'utf8')));
const C = W.CrbG, g = C.games.hex, T = g._t, N = T.N;
let fails = 0;
function ok(c, m) { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; }

let b = new Array(N * N).fill(-1);
for (let r = 0; r < N; r++) b[r * N + 3] = 0; // straight column for player 0
ok(T.chain(b, 0) && T.chain(b, 0).length === N, 'a straight top-bottom column wins for player 1');
ok(!T.chain(b, 1), 'that column is not a left-right win');
b = new Array(N * N).fill(-1);
for (let r = 0; r < N; r++) b[r * N + (N - 1 - r)] = 0; // anti-diagonal is connected in hex (neighbour (r+1,c-1))
ok(!!T.chain(b, 0), 'the (r+1, c-1) diagonal is a connected chain');
b = new Array(N * N).fill(-1);
for (let r = 0; r < N; r++) b[r * N + r] = 0; // main diagonal is NOT connected
ok(!T.chain(b, 0), 'the main diagonal is not connected (cells only touch at corners)');
// no draws: a full random board always has exactly one winner
let exactlyOne = true;
for (let k = 0; k < 300; k++) {
  const fb = Array.from({ length: N * N }, () => Math.random() < 0.5 ? 0 : 1);
  const a = !!T.chain(fb, 0), c = !!T.chain(fb, 1);
  if (a === c) { exactlyOne = false; break; }
}
ok(exactlyOne, 'every full board has exactly one winner (300 random boards)');
// swap mirrors the first stone
let s = T.setup(); g.apply(s, 0, { i: 2 * N + 7 });
ok(g.apply(s, 1, { k: 'swap' }) && s.b[7 * N + 2] === 1 && s.b[2 * N + 7] === -1 && s.turn === 0, 'swap takes over the first stone, mirrored');
s = T.setup(); g.apply(s, 0, { i: 5 }); g.apply(s, 1, { i: 6 });
ok(!g.apply(s, 0, { k: 'swap' }) && !g.apply(s, 1, { k: 'swap' }), 'swap is only allowed as the second move');
// distance sanity
b = new Array(N * N).fill(-1);
ok(T.dist(b, 0) === 5, 'empty board: 5 stones connect using bridges and edge templates (got ' + T.dist(b, 0) + ')');
// bot vs random
function game(botSeat) {
  let st = g.setup(2);
  while (!st.over) {
    const p = st.turn, mv = p === botSeat ? g.bot(st, p, { mem: {} }) : C.pick(g.moves(st, p));
    if (!g.apply(st, p, mv)) throw new Error('rejected ' + JSON.stringify(mv));
  }
  return st.winners[0];
}
let wins = 0, n = 12, t0 = Date.now();
for (let i = 0; i < n; i++) if (game(i % 2) === i % 2) wins++;
console.log('computer beat random in', wins, 'of', n, '(' + ((Date.now() - t0) / n).toFixed(0) + ' ms/game)');
ok(wins === n, 'computer always beats random play');
console.log(fails ? fails + ' failure(s)' : 'all rules ok');
process.exit(fails ? 1 : 0);
