/* Self-check for js/extras.js bracket + daily logic. Usage: JSDOM=/path/to/jsdom node test/extras.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const { JSDOM } = require(process.env.JSDOM || 'jsdom');
const W = new JSDOM('', { runScripts: 'outside-only', url: 'https://example.test/games/' }).window;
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
console.log('extras ok');
