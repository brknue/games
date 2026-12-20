/* Self-check for js/extras.js bracket + daily logic. Usage: JSDOM=/path/to/jsdom node test/extras.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const { JSDOM } = require(process.env.JSDOM || 'jsdom');
const W = new JSDOM('', { runScripts: 'outside-only', url: 'https://example.test/games/' }).window;
W.TextEncoder = TextEncoder; W.TextDecoder = TextDecoder;
['js/i18n.js', 'js/catalog.js', 'js/core.js', 'js/extras.js'].forEach(f => W.eval(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')));
const X = W.CrbG.extras;
const r = X.bracket(['a', 'b', 'c', 'd', 'e']);           // 5 players → 8 slots, 3 byes
assert.strictEqual(r.length, 3);
assert.strictEqual(r[0].filter(m => m.w).length, 3, 'byes advance');
r[0].forEach(m => { if (!m.w) m.w = m.a; }); X.advance(r);
r[1].forEach(m => { m.w = m.a; }); X.advance(r);
r[2][0].w = r[2][0].a; assert.ok(X.advance(r), 'champion');
assert.strictEqual(X.dailyGame('2026-12-19'), X.dailyGame('2026-12-19'));
const un = X.seedRandom('2026-12-19'); const a = W.Math.random(); un();
const un2 = X.seedRandom('2026-12-19'); assert.strictEqual(W.Math.random(), a); un2();
// weekly league
assert.strictEqual(X.monday('2026-12-20'), '2026-12-14');
assert.strictEqual(X.monday('2026-12-14'), '2026-12-14');
assert.strictEqual(JSON.stringify(X.dec(X.enc({ n: 'Zoë 🦀', w: '2026-12-14' }))), JSON.stringify({ n: 'Zoë 🦀', w: '2026-12-14' }));
assert.strictEqual(X.dec('%%%'), null);
const L = {};
assert.ok(X.leagueMerge(L, { n: 'Ann', w: '2026-12-14', d: { '2026-12-14': 90, '2026-12-15': 80, '2026-12-22': 5, '2026-12-16': 'x' } }));
assert.strictEqual(Object.keys(L['2026-12-14'].Ann).sort().join(), '2026-12-14,2026-12-15', 'other weeks and junk dropped');
X.leagueMerge(L, { n: 'Bob', w: '2026-12-14', d: { '2026-12-14': 50, '2026-12-15': 60 } });
X.leagueMerge(L, { n: 'Cy', w: '2026-12-14', d: { '2026-12-14': 10 } });
assert.strictEqual(X.leagueTable(L['2026-12-14']).map(r => r.n).join(), 'Bob,Ann,Cy', 'more days first, then faster');
assert.strictEqual(X.leagueMerge(L, { n: 1 }), false);
// replays rebuild positions with the real rules and stop at an illegal move
W.eval(fs.readFileSync(path.join(__dirname, '..', 'games', 'chess.js'), 'utf8'));
const g = W.CrbG.games.chess;
const mate = [[53, 45], [12, 28], [54, 38], [3, 39]];          // fool's mate: f3 e5 g4 Qh4#
const pos = X.positions(g, mate);
assert.strictEqual(pos.length, 5); assert.ok(pos[4].over && pos[4].winners[0] === 1, 'fool\'s mate ends the game');
assert.strictEqual(X.positions(g, [[53, 45], [53, 37]]).length, 2, 'illegal move stops the replay');
console.log('extras ok');
