/* CrbG extras: daily challenge, weekly league, profile + achievements, tournament bracket, bot difficulty, replays.
   shortcut: labels are English only; add them to i18n.js when the features settle. */
(function () {
  'use strict';
  var C = window.CrbG, h = C.h, X = C.extras = {};

  /* ---------- stats (all local) ---------- */
  function stats() { return C.store.get('stats', null) || { played: {}, wins: 0, daily: {}, champs: 0 }; }
  function saveStats(s) { C.store.set('stats', s); }
  X.played = function (id) { var s = stats(); s.played[id] = (s.played[id] || 0) + 1; saveStats(s); };
  X.won = function () { var s = stats(); s.wins++; saveStats(s); };

  /* ---------- bot difficulty: 1 easy, 2 normal, 3 hard (= the original bot) ---------- */
  X.LEVEL_GAMES = ['chess', 'checkers', 'reversi', 'backgammon'];
  X.level = function () { return C.store.get('botLevel', 3); };
  // chance that a bot plays a random legal move instead of its best one
  X.randomChance = function (id) { return X.LEVEL_GAMES.indexOf(id) < 0 ? 0 : [0, 0.6, 0.25, 0][X.level()] || 0; };
  X.levelPicker = function () {
    var seg = h('span', { class: 'seg', role: 'group', 'aria-label': 'Computer strength' });
    [[1, 'Easy'], [2, 'Normal'], [3, 'Hard']].forEach(function (l) {
      seg.appendChild(h('button', { type: 'button', 'aria-pressed': String(X.level() === l[0]), onclick: function () {
        C.store.set('botLevel', l[0]);
        [].forEach.call(seg.children, function (b, i) { b.setAttribute('aria-pressed', String(i + 1 === l[0])); });
      } }, l[1]));
    });
    return h('div', { class: 'stepper' }, h('span', { class: 'lbl', text: '🤖 Strength' }), seg);
  };

  /* ---------- daily challenge ---------- */
  var DAILY = ['sudoku', 'nonogram', 'mines'];
  X.today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function seedOf(str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  X.dailyGame = function (day) { return DAILY[seedOf(day || X.today()) % DAILY.length]; };
  // Same date → same puzzle for everyone: Math.random is seeded while the daily game runs.
  X.seedRandom = function (day) {
    var a = seedOf('crbg' + day), real = Math.random;
    Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    return function () { Math.random = real; };
  };
  X.dailyDone = function (id, val) {
    var s = stats(), day = X.today();
    if (s.daily[day]) return;
    s.daily[day] = { g: id, v: val }; saveStats(s);
    var text = 'CrbG Daily ' + day + ' · ' + id + ' ✅ ' + val + 's · streak ' + X.streak() + '🔥\n' + X.leagueLink();
    var share = function () { (navigator.share ? navigator.share({ text: text }) : navigator.clipboard.writeText(text).then(function () { C.toast('Copied'); })).catch(function () {}); };
    var d = h('dialog', { class: 'dlg' }, h('div', { class: 'dlgin' },
      h('h2', { text: '📅 Daily challenge done!' }), h('p', { text: text.split('\n')[0] }),
      h('div', { class: 'brow' }, C.btn('📤 Share result', share, 'primary'), C.btn('Close', function () { d.close(); }))));
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); }); d.showModal();
  };
  X.streak = function () {
    var s = stats(), n = 0, d = new Date();
    for (;;) { var k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (!s.daily[k]) break; n++; d.setDate(d.getDate() - 1); }
    return n;
  };

  /* ---------- links: JSON in the URL hash (base64url), nothing is sent anywhere ---------- */
  X.enc = function (o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  X.dec = function (str) { try { return JSON.parse(decodeURIComponent(escape(atob(String(str).replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } };
  function shareText(text, done) { (navigator.share ? navigator.share({ text: text }) : navigator.clipboard.writeText(text).then(function () { C.toast(done || 'Copied'); })).catch(function () {}); }
  function bar(app, title) { app.innerHTML = ''; app.appendChild(h('div', { class: 'gbar' }, h('button', { type: 'button', class: 'iconbtn', text: '←', 'aria-label': 'Back', onclick: function () { location.hash = ''; } }), h('h1', { text: title }))); }

  /* ---------- weekly league: friends' daily results on one scoreboard, merged from share links ---------- */
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  X.monday = function (day) { var d = new Date((day || X.today()) + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
  function mine() {
    var s = stats(), w = X.monday(), d = {};
    Object.keys(s.daily).forEach(function (k) { if (X.monday(k) === w && typeof s.daily[k].v === 'number') d[k] = s.daily[k].v; });
    return { n: (C.store.get('name', '') || 'Player').slice(0, 16), w: w, d: d };
  }
  X.leagueLink = function () { return location.origin + location.pathname + '#league/' + X.enc(mine()); };
  // league store: { monday: { name: { day: seconds } } }; a newer link from the same name replaces the older one
  X.leagueMerge = function (L, p) {
    if (!p || typeof p.n !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(p.w) || !p.d || typeof p.d !== 'object') return false;
    var d = {}; Object.keys(p.d).forEach(function (k) { var v = +p.d[k]; if (X.monday(k) === p.w && isFinite(v) && v >= 0 && v < 864e3) d[k] = Math.round(v); });
    (L[p.w] = L[p.w] || {})[p.n.slice(0, 16)] = d;
    return true;
  };
  X.leagueTable = function (week) {
    return Object.keys(week || {}).map(function (n) { var d = week[n], ks = Object.keys(d); return { n: n, days: ks.length, secs: ks.reduce(function (a, k) { return a + d[k]; }, 0) }; })
      .sort(function (a, b) { return b.days - a.days || a.secs - b.secs || (a.n < b.n ? -1 : 1); });
  };
  X.league = function (app, payload) {
    var L = C.store.get('league', {}), friend = payload ? X.dec(payload) : null, me = mine();
    if (friend && friend.n === me.n) friend = null;               // your own link
    if (friend && X.leagueMerge(L, friend)) C.toast(friend.n + ' added to the league');
    X.leagueMerge(L, me);
    Object.keys(L).forEach(function (w) { if (w < X.monday(ymd(new Date(Date.now() - 28 * 864e5)))) delete L[w]; }); // keep 4 weeks
    C.store.set('league', L);
    bar(app, '🏁 Weekly league');
    var box = h('div', { class: 'setup' }), rows = X.leagueTable(L[me.w]);
    box.append(h('p', { class: 'lead', text: 'Week of ' + me.w + '. Most daily challenges this week wins; ties go to the faster total time. Share your link with friends and open theirs to add them.' }),
      h('ol', { class: 'badges' }, rows.map(function (r, i) { return h('li', { class: r.n === me.n ? 'ok' : '', text: (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + r.n + ' · ' + r.days + ' / 7 days · ' + r.secs + 's' }); })),
      h('div', { class: 'actions' }, C.btn('📅 Play today\'s daily', function () { location.hash = 'daily'; }, 'primary'),
        C.btn('📤 Share my results', function () { shareText('CrbG weekly league · ' + me.n + ': ' + Object.keys(me.d).length + ' / 7 days\n' + X.leagueLink()); }),
        C.btn('Clear friends', function () { if (confirm('Remove everyone else from this week\'s league?')) { L[me.w] = {}; C.store.set('league', L); X.league(app); } })),
      h('p', { class: 'note small', text: 'Results travel only inside the links you share. Saved in this browser.' }));
    app.appendChild(box);
  };

  /* ---------- replays: a finished Chess or Checkers game as a move-list link ---------- */
  X.REPLAY = ['chess', 'checkers'];
  X.shareReplay = function (id, names, moves) {
    var m = moves.map(function (a) { return a.pr ? [a.f, a.t, a.pr] : [a.f, a.t]; });
    shareText('CrbG ' + id + ' replay: ' + names.join(' vs ') + ' (' + m.length + ' moves)\n' + location.origin + location.pathname + '#replay/' + id + '/' + X.enc({ n: names.slice(0, 2), m: m }));
  };
  // rebuild every position by replaying the moves with the game's own rules; stops at the first illegal one
  X.positions = function (g, moves) {
    var st = g.setup(2, {}), out = [C.clone(st)];
    for (var i = 0; i < moves.length && !st.over; i++) {
      var a = { f: moves[i][0], t: moves[i][1] }; if (moves[i][2]) a.pr = moves[i][2];
      if (!g.apply(st, g.active(st)[0], a)) break;
      out.push(C.clone(st));
    }
    return out;
  };
  X.replay = function (app, id, payload) {
    var data = X.dec(payload);
    bar(app, '🔁 Replay');
    if (X.REPLAY.indexOf(id) < 0 || !data || !Array.isArray(data.m)) { app.appendChild(h('p', { class: 'note center', text: 'This replay link is broken.' })); return; }
    C.load(id).then(function (g) {
      var pos = X.positions(g, data.m.slice(0, 2000)), i = 0, timer = null, names = (data.n || []).map(function (x) { return String(x).slice(0, 16); });
      var ui = { t: function (k, v) { return C.gt(g, k, v); }, h: h, C: C, mem: {}, n: 2, local: true, mode: 'replay', name: function (p) { return names[p] || 'Player ' + (p + 1); }, color: function (p) { return C.COLORS[p % C.COLORS.length]; }, isBot: function () { return false; }, now: Date.now, actAs: function () {}, countdown: function () { return h('span'); } };
      var stage = h('div', { class: 'stage' }), info = h('p', { class: 'note center', 'aria-live': 'polite' });
      function show() { stage.innerHTML = ''; g.view(stage, C.clone(pos[i]), -1, function () {}, ui); info.textContent = 'Move ' + i + ' of ' + (pos.length - 1) + (i === pos.length - 1 && pos[i].over ? ' · game over' : ''); }
      function go(n) { i = Math.max(0, Math.min(pos.length - 1, n)); show(); }
      var playBtn = C.btn('▶', function () { if (timer) { clearInterval(timer); timer = null; playBtn.textContent = '▶'; return; } playBtn.textContent = '❚❚'; timer = setInterval(function () { if (i >= pos.length - 1) { clearInterval(timer); timer = null; playBtn.textContent = '▶'; } else go(i + 1); }, 900); });
      app.append(h('p', { class: 'lead center', text: names.join(' vs ') }), stage, info,
        h('div', { class: 'brow' }, C.btn('⏮', function () { go(0); }), C.btn('◀', function () { go(i - 1); }), playBtn, C.btn('▶|', function () { go(i + 1); }), C.btn('⏭', function () { go(pos.length - 1); })));
      show();
    }, function () { app.appendChild(h('p', { class: 'note center', text: 'Could not load the game.' })); });
  };

  /* ---------- achievements + profile ---------- */
  var BADGES = [
    ['🎮', 'First game', function (s, k) { return k.total >= 1; }],
    ['🔟', '10 games played', function (s, k) { return k.total >= 10; }],
    ['💯', '100 games played', function (s, k) { return k.total >= 100; }],
    ['🧭', 'Tried 10 different games', function (s, k) { return k.kinds >= 10; }],
    ['🗺️', 'Tried 30 different games', function (s, k) { return k.kinds >= 30; }],
    ['👑', 'Played every game', function (s, k) { return k.kinds >= C.CATALOG.length; }],
    ['🏅', 'First win', function (s) { return s.wins >= 1; }],
    ['🥇', '25 wins', function (s) { return s.wins >= 25; }],
    ['📅', 'First daily challenge', function (s) { return Object.keys(s.daily).length >= 1; }],
    ['🔥', '7-day daily streak', function () { return X.streak() >= 7; }],
    ['🏆', 'Won a tournament', function (s) { return s.champs >= 1; }]
  ];
  X.badges = function () {
    var s = stats(), ids = Object.keys(s.played);
    var k = { total: ids.reduce(function (a, id) { return a + s.played[id]; }, 0), kinds: ids.length };
    return { s: s, k: k, list: BADGES.map(function (b) { return { i: b[0], n: b[1], ok: b[2](s, k) }; }) };
  };
  X.profile = function () {
    var B = X.badges(), name = C.store.get('name', '') || 'Player';
    var d = h('dialog', { class: 'dlg' }, h('div', { class: 'dlgin' },
      h('div', { class: 'dhead' }, h('h2', { text: '👤 ' + name }), h('button', { type: 'button', class: 'iconbtn', text: '✕', 'aria-label': 'Close', onclick: function () { d.close(); } })),
      h('p', { text: B.k.total + ' games played · ' + B.k.kinds + ' of ' + C.CATALOG.length + ' tried · ' + B.s.wins + ' wins · daily streak ' + X.streak() + ' 🔥' }),
      h('ul', { class: 'badges' }, B.list.map(function (b) { return h('li', { class: b.ok ? 'ok' : '', text: (b.ok ? b.i : '🔒') + ' ' + b.n }); })),
      h('p', { class: 'note small', text: 'Saved only in this browser.' })));
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); }); d.showModal();
  };

  /* ---------- tournament (single elimination, byes for odd counts) ---------- */
  X.bracket = function (names) {
    var size = 1; while (size < names.length) size *= 2;
    // n > size/2, so every match gets a real player as 'a'; null = bye
    var rounds = [], cur = [], half = size / 2;
    for (var i = 0; i < half; i++) cur.push({ a: names[i], b: names[i + half] || null, w: null });
    rounds.push(cur);
    while (cur.length > 1) { var nx = []; for (var j = 0; j < cur.length; j += 2) nx.push({ a: null, b: null, w: null }); rounds.push(nx); cur = nx; }
    X.advance(rounds);
    return rounds;
  };
  // fill winners forward; byes win automatically
  X.advance = function (rounds) {
    rounds.forEach(function (r, ri) {
      r.forEach(function (m, mi) {
        if (!m.w && m.a && !m.b && ri === 0) m.w = m.a;
        if (!m.w && m.b && !m.a && ri === 0) m.w = m.b;
        var nx = rounds[ri + 1]; if (!nx) return;
        nx[mi >> 1][mi % 2 ? 'b' : 'a'] = m.w;
      });
    });
    var last = rounds[rounds.length - 1][0];
    return last.w;
  };
  X.tournament = function (app) {
    var T = C.store.get('tour', null);
    app.innerHTML = '';
    var box = h('div', { class: 'setup' });
    app.append(h('div', { class: 'gbar' }, h('button', { type: 'button', class: 'iconbtn', text: '←', 'aria-label': 'Back', onclick: function () { location.hash = ''; } }), h('h1', { text: '🏆 Tournament' })), box);
    var duel = C.CATALOG.filter(function (g) { return g.min <= 2 && g.max >= 2; });
    if (!T) {
      var sel = h('select', { 'aria-label': 'Game' }, duel.map(function (g) { return h('option', { value: g.id, text: g.i + ' ' + C.tr(g.n) }); }));
      var ta = h('textarea', { rows: 8, placeholder: 'One name per line (4–16 players)', 'aria-label': 'Players' });
      box.append(h('p', { class: 'lead', text: 'Pick a two-player game, enter 4–16 names, and play the bracket on this device.' }), sel, ta,
        h('div', { class: 'actions' }, C.btn('Start tournament', function () {
          var names = ta.value.split('\n').map(function (s) { return s.trim().slice(0, 16); }).filter(Boolean);
          if (names.length < 4 || names.length > 16) { C.toast('Enter 4 to 16 names'); return; }
          C.shuffle(names);
          C.store.set('tour', { g: sel.value, rounds: X.bracket(names) });
          X.tournament(app);
        }, 'primary')));
      return;
    }
    var meta = duel.find(function (g) { return g.id === T.g; }) || duel[0];
    var champ = X.advance(T.rounds);
    box.appendChild(h('p', { class: 'lead', text: meta.i + ' ' + C.tr(meta.n) + ' · tap the winner of each match' }));
    T.rounds.forEach(function (r, ri) {
      box.appendChild(h('h2', { class: 'sect', text: ri === T.rounds.length - 1 ? 'Final' : 'Round ' + (ri + 1) }));
      r.forEach(function (m) {
        var ready = m.a && m.b && !m.w;
        var pick = function (who) { return h('button', { type: 'button', 'aria-pressed': String(!!who && m.w === who), disabled: ready ? null : true, onclick: function () { m.w = who; C.store.set('tour', T); X.tournament(app); } }, who || '—'); };
        box.appendChild(h('div', { class: 'seat' }, h('span', { class: 'seg' }, pick(m.a), pick(m.b)),
          ready ? C.btn('▶ Play', function () { window.open(location.pathname + '#play/' + T.g, '_blank'); }) : null));
      });
    });
    if (champ) box.appendChild(h('p', { class: 'h2 big center', text: '🏆 ' + champ + ' wins the tournament!' }));
    box.appendChild(h('div', { class: 'actions' }, C.btn('New tournament', function () {
      if (champ) { var s = stats(); s.champs++; saveStats(s); }
      C.store.del('tour'); X.tournament(app);
    })));
  };
})();
