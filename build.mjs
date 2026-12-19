// Stamps a content hash on every script/style URL in index.html so browsers never mix old and new files.
// Also checks that every catalog entry has a game file. Run: node build.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const files = ['js/i18n.js', 'js/catalog.js', 'js/core.js', 'js/qr.js', 'js/extras.js', 'js/app.js', 'css/app.css', ...readdirSync('games').map(f => 'games/' + f)];
const h = createHash('sha1'); files.forEach(f => h.update(readFileSync(f)));
const ver = h.digest('hex').slice(0, 10);
let html = readFileSync('index.html', 'utf8');
html = html.replace(/(\.(?:js|css))\?v=[\w]+/g, '$1?v=' + ver).replace(/CrbG\.VER = '[\w]*'/, "CrbG.VER = '" + ver + "'");
writeFileSync('index.html', html);
const cat = readFileSync('js/catalog.js', 'utf8'), ids = [...cat.matchAll(/\{ id: '(\w+)'/g)].map(m => m[1]);
const missing = ids.filter(id => !existsSync('games/' + id + '.js'));
if (missing.length) { console.error('missing game files:', missing.join(', ')); process.exit(1); }
console.log('ok', ids.length, 'games, version', ver);
