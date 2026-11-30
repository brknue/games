/* CrbG core: helpers, i18n, cards, dice, online relay (MQTT over WebSocket). */
(function () {
  'use strict';
  var C = window.CrbG = window.CrbG || {};
  C.games = {};
  var waiters = {};
  C.register = function (g) { C.games[g.id] = g; (waiters[g.id] || []).forEach(function (f) { f(g); }); delete waiters[g.id]; };

  /* ---------- storage ---------- */
  C.store = {
    get: function (k, d) { try { var v = localStorage.getItem('crbg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('crbg.' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('crbg.' + k); } catch (e) {} }
  };

  /* ---------- language ---------- */
  var codes = C.LANGS.map(function (l) { return l[0]; });
  var qLang = null; try { qLang = new URLSearchParams(location.search).get('lang'); } catch (e) {}
  C.lang = codes.indexOf(qLang) >= 0 ? qLang : C.store.get('lang', null);   // ?lang= wins (used by the Google Translate link)
  if (codes.indexOf(C.lang) < 0) {
    var pl = null; try { pl = localStorage.getItem('plain.lang'); } catch (e) {}   // language picked on plain or the other CRB sites
    if (codes.indexOf(pl) >= 0) C.lang = pl;
  }
  if (codes.indexOf(C.lang) < 0) {
    var nav = (navigator.languages || [navigator.language || 'en']).map(function (x) { return String(x).slice(0, 2).toLowerCase(); });
    C.lang = nav.filter(function (x) { return codes.indexOf(x) >= 0; })[0] || 'en';
  }
  function fill(s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : s; }
  C.fill = fill;
  C.t = function (k, v) { var d = C.S[C.lang] || {}; return fill(d[k] != null ? d[k] : (C.S.en[k] != null ? C.S.en[k] : k), v); };
  C.tr = function (o) { if (o == null) return ''; if (typeof o === 'string') return o; return o[C.lang] != null ? o[C.lang] : o.en; };
  C.gt = function (g, k, v) {
    var s = g && g.s, d = s && (s[C.lang] || {}), e = s && (s.en || {});
    if (d && d[k] != null) return fill(d[k], v);
    if (e && e[k] != null) return fill(e[k], v);
    return C.t(k, v);
  };

  /* ---------- DOM ---------- */
  function h(tag, a) {
    var el = document.createElement(tag), i, k;
    if (a) for (k in a) {
      var v = a[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') { for (var s in v) el.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  C.h = h;
  C.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  C.toast = function (m) { var el = h('div', { class: 'toast', role: 'status', text: m }); document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2200); };
  C.clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  C.rnd = function (n) { return Math.floor(Math.random() * n); };
  C.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  C.shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  C.range = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; };
  C.COLORS = ['#e53935', '#1e88e5', '#43a047', '#f9a825', '#8e24aa', '#fb8c00', '#00acc1', '#d81b60', '#6d4c41', '#546e7a'];

  /* ---------- cards: c = 0..51, suit = c/13|0 (♠♥♦♣), rank = c%13+2 (2..14, 14 = ace) ---------- */
  C.SUITS = ['♠', '♥', '♦', '♣'];
  C.suit = function (c) { return Math.floor(c / 13); };
  C.rank = function (c) { return c % 13 + 2; };
  C.rankLabel = function (r) { return r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r); };
  C.deck = function (k) { var d = []; for (var j = 0; j < (k || 1); j++) for (var i = 0; i < 52; i++) d.push(i); return C.shuffle(d); };
  C.sortHand = function (a, order) { order = order || [0, 1, 3, 2]; return a.slice().sort(function (x, y) { return order.indexOf(C.suit(x)) - order.indexOf(C.suit(y)) || C.rank(x) - C.rank(y); }); };
  C.card = function (c, o) {
    o = o || {};
    if (c == null || o.back) return h('div', { class: 'card back' + (o.small ? ' sm' : '') + (o.cls ? ' ' + o.cls : '') });
    var s = C.suit(c), red = s === 1 || s === 2, lab = C.rankLabel(C.rank(c));
    var el = h(o.onclick ? 'button' : 'div', {
      class: 'card' + (red ? ' red' : '') + (o.small ? ' sm' : '') + (o.sel ? ' sel' : '') + (o.dim ? ' dim' : '') + (o.cls ? ' ' + o.cls : ''),
      type: o.onclick ? 'button' : null, 'aria-label': lab + C.SUITS[s], disabled: o.disabled ? true : null
    }, h('span', { class: 'cr', text: lab, 'data-s': C.SUITS[s] }), h('span', { class: 'cs', text: C.SUITS[s] }));
    if (o.onclick) el.addEventListener('click', o.onclick);
    return el;
  };
  C.hand = function (cards, o) {
    o = o || {};
    var wrap = h('div', { class: 'hand' + (o.fan === false ? '' : ' fan') + (o.small ? ' sm' : ''), style: { '--n': Math.max(2, cards.length) } });
    cards.forEach(function (c, i) {
      var playable = o.playable ? o.playable(c, i) : !!o.onclick;
      wrap.appendChild(C.card(o.back ? null : c, {
        small: o.small, back: o.back, sel: o.sel && o.sel(c, i), dim: o.onclick && !playable,
        onclick: o.onclick && playable ? function () { o.onclick(c, i); } : null
      }));
    });
    var fit = function () { var p = wrap.parentElement; if (p && p.clientWidth) wrap.style.setProperty('--avail', (p.clientWidth - 8) + 'px'); };
    if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(fit);
    return wrap;
  };
  /* dice */
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  C.die = function (v, o) {
    o = o || {};
    var el = h(o.onclick ? 'button' : 'div', { class: 'die' + (o.held ? ' held' : '') + (o.sm ? ' sm' : '') + (o.cls ? ' ' + o.cls : ''), type: o.onclick ? 'button' : null, 'aria-label': String(v || '?') });
    for (var i = 0; i < 9; i++) el.appendChild(h('i', { class: (PIPS[v] || []).indexOf(i) >= 0 ? 'p' : '' }));
    if (!v) { el.textContent = '?'; el.classList.add('q'); }
    if (o.onclick) el.addEventListener('click', o.onclick);
    return el;
  };
  C.d6 = function () { return 1 + Math.floor(Math.random() * 6); };
  /* k-in-a-row check around cell (x,y) on a w*h board stored row-major; returns winning cells or null */
  C.lineAt = function (cells, w, h, x, y, need, who) {
    who = who != null ? who : cells[y * w + x];
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var d = 0; d < 4; d++) {
      var line = [y * w + x];
      for (var sgn = -1; sgn <= 1; sgn += 2) {
        var cx = x + dirs[d][0] * sgn, cy = y + dirs[d][1] * sgn;
        while (cx >= 0 && cy >= 0 && cx < w && cy < h && cells[cy * w + cx] === who) { line.push(cy * w + cx); cx += dirs[d][0] * sgn; cy += dirs[d][1] * sgn; }
      }
      if (line.length >= need) return line;
    }
    return null;
  };
  /* longest run through (x,y) if `who` were placed there */
  C.runAt = function (cells, w, h, x, y, who) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]], best = 0, sum = 0;
    for (var d = 0; d < 4; d++) {
      var n = 1, open = 0;
      for (var sgn = -1; sgn <= 1; sgn += 2) {
        var cx = x + dirs[d][0] * sgn, cy = y + dirs[d][1] * sgn;
        while (cx >= 0 && cy >= 0 && cx < w && cy < h && cells[cy * w + cx] === who) { n++; cx += dirs[d][0] * sgn; cy += dirs[d][1] * sgn; }
        if (cx >= 0 && cy >= 0 && cx < w && cy < h && cells[cy * w + cx] === -1) open++;
      }
      if (n > best) best = n;
      sum += Math.pow(n, 3) * (open + 1);
    }
    return { best: best, score: sum };
  };
  /* factory for k-in-a-row games (with or without gravity) */
  C.rowGame = function (cfg) {
    function dims(n) { return cfg.size ? cfg.size(n) : [cfg.w, cfg.h]; }
    function setup(n) { var d = dims(n); return { n: n, w: d[0], h: d[1], cells: new Array(d[0] * d[1]).fill(-1), turn: 0, last: -1, line: null, over: false, winners: [] }; }
    function drop(s, c) { for (var y = s.h - 1; y >= 0; y--) if (s.cells[y * s.w + c] === -1) return y * s.w + c; return -1; }
    function moves(s) {
      var out = [], i;
      if (cfg.gravity) { for (i = 0; i < s.w; i++) if (s.cells[i] === -1) out.push({ i: drop(s, i) }); return out; }
      var any = s.cells.some(function (v) { return v !== -1; });
      for (i = 0; i < s.cells.length; i++) if (s.cells[i] === -1) {
        if (!any) { out.push({ i: i }); continue; }
        var x = i % s.w, y = (i / s.w) | 0, near = false;
        for (var dy = -2; dy <= 2 && !near; dy++) for (var dx = -2; dx <= 2; dx++) { var xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < s.w && yy < s.h && s.cells[yy * s.w + xx] !== -1) { near = true; break; } }
        if (near || s.cells.length <= 100) out.push({ i: i });
      }
      return out;
    }
    function legal(s, i) {
      if (i == null || i < 0 || i >= s.cells.length || s.cells[i] !== -1) return false;
      if (cfg.gravity) return drop(s, i % s.w) === i;
      return true;
    }
    function apply(s, p, a) {
      if (p !== s.turn || !a || !legal(s, a.i)) return false;
      s.cells[a.i] = p; s.last = a.i;
      var line = C.lineAt(s.cells, s.w, s.h, a.i % s.w, (a.i / s.w) | 0, cfg.need);
      if (line) { s.over = true; s.winners = [p]; s.line = line; return true; }
      if (s.cells.indexOf(-1) < 0) { s.over = true; s.winners = []; return true; }
      s.turn = (s.turn + 1) % s.n;
      return true;
    }
    function bot(s, p) {
      var ms = moves(s), best = null, bv = -1;
      ms.forEach(function (m) {
        var x = m.i % s.w, y = (m.i / s.w) | 0, v = 0;
        var mine = C.runAt(s.cells, s.w, s.h, x, y, p);
        if (mine.best >= cfg.need) v += 1e7;
        v += mine.score * 1.2;
        for (var o = 0; o < s.n; o++) if (o !== p) { var th = C.runAt(s.cells, s.w, s.h, x, y, o); if (th.best >= cfg.need) v += 1e6; v += th.score; }
        if (cfg.gravity && y > 0) { // don't give the next player a winning spot right above
          var nxt = (p + 1) % s.n, above = (y - 1) * s.w + x;
          if (C.runAt(s.cells, s.w, s.h, x, y - 1, nxt).best >= cfg.need) v -= 5e5;
          void above;
        }
        v += (s.w / 2 - Math.abs(x - (s.w - 1) / 2)) * 2 + Math.random() * 3;
        if (v > bv) { bv = v; best = m; }
      });
      return best;
    }
    function view(el, s, me, act, ui) {
      el.innerHTML = '';
      var mine = !s.over && s.turn === me;
      var b = h('div', { class: 'board wide rowg' + (cfg.gravity ? ' grav' : '') + (cfg.lines ? ' lines' : ''), style: { '--n': s.w, '--m': s.h } });
      for (var i = 0; i < s.cells.length; i++) (function (i) {
        var v = s.cells[i], target = cfg.gravity ? drop(s, i % s.w) : i;
        var cell = h('button', { type: 'button', class: 'cell' + (s.last === i ? ' last' : '') + (s.line && s.line.indexOf(i) >= 0 ? ' win' : ''), disabled: !mine || target < 0 || (!cfg.gravity && v !== -1) ? true : null, 'aria-label': String(i) });
        if (v !== -1) cell.appendChild(h('span', { class: 'stone', style: { '--pc': ui.color(v) } }, cfg.symbols ? cfg.symbols[v] : ''));
        else if (mine && cfg.gravity && target === i) cell.classList.add('drop');
        cell.onclick = function () { if (mine && target >= 0) act({ i: target }); };
        b.appendChild(cell);
      })(i);
      el.appendChild(b);
    }
    return {
      id: cfg.id, min: cfg.min, max: cfg.max, setup: setup, active: function (s) { return [s.turn]; },
      moves: function (s) { return moves(s); }, apply: apply, bot: bot, view: view, s: cfg.s, rules: cfg.rules,
      info: cfg.symbols ? function (s, i) { return cfg.symbols[i]; } : null
    };
  };
  /* Reversi factory: classic (2 players, must flank, pass if stuck) or party (n players, flip any colour, place next to a disc) */
  C.reversiGame = function (cfg) {
    var D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    function setup(n) {
      var b = new Array(64).fill(-1);
      if (!cfg.party) { b[27] = 1; b[28] = 0; b[35] = 0; b[36] = 1; }
      else { var order = [27, 28, 36, 35]; for (var i = 0; i < 4; i++) if (i < n) b[order[i]] = i; }
      return { n: n, b: b, turn: 0, last: -1, over: false, winners: [], passes: 0 };
    }
    function flips(b, i, p) {
      if (b[i] !== -1) return [];
      var r = i >> 3, c = i & 7, out = [];
      D.forEach(function (d) {
        var rr = r + d[0], cc = c + d[1], run = [];
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] !== -1 && b[rr * 8 + cc] !== p) { run.push(rr * 8 + cc); rr += d[0]; cc += d[1]; }
        if (run.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === p) out = out.concat(run);
      });
      return out;
    }
    function adj(b, i) { var r = i >> 3, c = i & 7; return D.some(function (d) { var rr = r + d[0], cc = c + d[1]; return rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] !== -1; }); }
    function legal(s, p) {
      var cap = [], near = [];
      for (var i = 0; i < 64; i++) if (s.b[i] === -1) { if (flips(s.b, i, p).length) cap.push(i); else if (cfg.party && adj(s.b, i)) near.push(i); }
      return cap.length ? cap : near;
    }
    function count(s, p) { return s.b.filter(function (v) { return v === p; }).length; }
    function finish(s) {
      s.over = true; var best = -1, w = [];
      for (var p = 0; p < s.n; p++) { var c = count(s, p); if (c > best) { best = c; w = [p]; } else if (c === best) w.push(p); }
      s.winners = w.length === s.n ? [] : w;
    }
    function apply(s, p, a) {
      if (p !== s.turn || !a || legal(s, p).indexOf(a.i) < 0) return false;
      var f = flips(s.b, a.i, p);
      s.b[a.i] = p; f.forEach(function (x) { s.b[x] = p; }); s.last = a.i; s.msg = null;
      if (s.b.indexOf(-1) < 0) { finish(s); return true; }
      for (var k = 1; k <= s.n; k++) {
        var nx = (p + k) % s.n;
        if (legal(s, nx).length) { if (k > 1) s.msg = { k: 'passed', p: (p + 1) % s.n }; s.turn = nx; return true; }
      }
      finish(s); return true;
    }
    var W = [100, -20, 10, 5, 5, 10, -20, 100, -20, -40, -2, -2, -2, -2, -40, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5];
    function wgt(i) { var r = i >> 3, c = i & 7; if (r > 3) r = 7 - r; return W[r * 8 + c] || 0; }
    function bot(s, p) {
      var best = null, bv = -1e9;
      legal(s, p).forEach(function (i) { var v = wgt(i) + flips(s.b, i, p).length * 1.5 + Math.random(); if (v > bv) { bv = v; best = i; } });
      return best == null ? null : { i: best };
    }
    function view(el, s, me, act, ui) {
      el.innerHTML = '';
      var mine = !s.over && s.turn === me, ms = mine ? legal(s, me) : [];
      var b = h('div', { class: 'board rv', style: { '--n': 8 } });
      for (var i = 0; i < 64; i++) (function (i) {
        var cell = h('button', { type: 'button', class: 'cell' + (ms.indexOf(i) >= 0 ? ' hl' : '') + (s.last === i ? ' last' : ''), disabled: ms.indexOf(i) < 0 ? true : null });
        if (s.b[i] !== -1) cell.appendChild(h('span', { class: 'stone', style: { '--pc': cfg.party ? ui.color(s.b[i]) : (s.b[i] === 0 ? '#111' : '#f5f5f5') } }));
        cell.onclick = function () { act({ i: i }); };
        b.appendChild(cell);
      })(i);
      el.appendChild(b);
    }
    return {
      id: cfg.id, min: cfg.min, max: cfg.max, setup: setup, active: function (s) { return [s.turn]; },
      moves: function (s, p) { return legal(s, p).map(function (i) { return { i: i }; }); }, apply: apply, bot: bot, view: view,
      info: function (s, i) { return (cfg.party ? '' : i === 0 ? '⚫ ' : '⚪ ') + count(s, i); }, s: cfg.s, rules: cfg.rules
    };
  };
  /* trick-taking helpers */
  C.legalPlays = function (hand, trick, extra) {
    if (!trick.length) return extra ? hand.filter(extra) : hand.slice();
    var led = C.suit(trick[0].c), f = hand.filter(function (c) { return C.suit(c) === led; });
    return f.length ? f : hand.slice();
  };
  C.trickWinner = function (trick, trump) {
    var led = C.suit(trick[0].c), best = trick[0];
    trick.forEach(function (t) {
      var bs = C.suit(best.c), ts = C.suit(t.c);
      if (ts === bs && C.rank(t.c) > C.rank(best.c)) best = t;
      else if (ts === trump && bs !== trump) best = t;
      void led;
    });
    return best.p;
  };
  /* simple trick bot: win cheaply if possible, else dump lowest */
  C.trickBot = function (hand, trick, trump, legal, avoid) {
    var L = legal.slice().sort(function (a, b) { return C.rank(a) - C.rank(b); });
    if (!trick.length) { var nonT = L.filter(function (c) { return C.suit(c) !== trump; }); return avoid ? L[0] : (nonT.length ? nonT[nonT.length - 1] : L[0]); }
    var winners = L.filter(function (c) { return C.trickWinner(trick.concat([{ p: -9, c: c }]), trump) === -9; });
    if (avoid) { var losers = L.filter(function (c) { return winners.indexOf(c) < 0; }); return losers.length ? losers[losers.length - 1] : L[L.length - 1]; }
    return winners.length ? winners[0] : L[0];
  };
  C.trickView = function (el, s, me, act, ui, o) {
    o = o || {};
    el.innerHTML = '';
    var n = s.hands.length;
    var opp = h('div', { class: 'opp' });
    for (var k = 1; k <= n; k++) {
      var i = me >= 0 ? (me + k) % n : k - 1; if (i === me) continue;
      opp.appendChild(h('div', { class: 'oppbox' + (s.turn === i && !s.over ? ' on' : ''), style: { '--pc': ui.color(i) } },
        h('b', { text: ui.name(i) }), h('div', { text: '🂠 ' + s.hands[i].length }), o.info ? h('div', { class: 'note', text: o.info(i) }) : null));
    }
    el.appendChild(opp);
    var table = h('div', { class: 'table' });
    var shown = s.trick.length ? s.trick : (s.lastTrick || []);
    if (o.top) table.appendChild(o.top);
    table.appendChild(h('div', { class: 'pile' + (s.trick.length ? '' : ' old') }, shown.map(function (t) {
      return h('div', { class: 'tcard' }, C.card(t.c), h('small', { text: ui.name(t.p), style: { color: '#fff', borderBottom: '3px solid ' + ui.color(t.p) } }));
    })));
    if (!shown.length) table.appendChild(h('p', { class: 'note', text: o.empty || '' }));
    el.appendChild(table);
    if (o.controls) el.appendChild(o.controls);
    if (me >= 0 && s.hands[me]) {
      var legal = o.legal || [];
      var hand = C.sortHand(s.hands[me], o.order);
      el.appendChild(C.hand(hand, { onclick: o.onCard || function (c) { act({ c: c }); }, playable: function (c) { return legal.indexOf(c) >= 0; }, sel: o.sel }));
    }
  };
  /* hop-game factory (Halma-style): step to a neighbour or chain-jump over pieces; fill the opposite camp */
  C.hopGame = function (cfg) {
    var cache = {};
    function geo(n) { return cache[n] || (cache[n] = cfg.build(n)); }
    function setup(n) {
      var G = geo(n), occ = new Array(G.cells.length).fill(-1);
      G.start.forEach(function (camp, p) { G.camps[camp].forEach(function (i) { occ[i] = p; }); });
      return { n: n, occ: occ, turn: 0, mv: 0, last: null, over: false, winners: [] };
    }
    function reach(G, occ, i) {
      var out = {}, D = G.nd;
      for (var d = 0; d < D; d++) { var j = G.nb(i, d); if (j >= 0 && occ[j] < 0) out[j] = 1; }
      var seen = {}; seen[i] = 1; var st = [i];
      while (st.length) { var k = st.pop(); for (d = 0; d < D; d++) { var m = G.nb(k, d); if (m < 0 || occ[m] < 0) continue; var t = G.nb(m, d); if (t >= 0 && occ[t] < 0 && !seen[t]) { seen[t] = 1; out[t] = 1; st.push(t); } } }
      return Object.keys(out).map(Number);
    }
    function legal(s, p) { var G = geo(s.n), o = []; s.occ.forEach(function (v, i) { if (v === p) reach(G, s.occ, i).forEach(function (t) { o.push({ f: i, t: t }); }); }); return o; }
    function inTarget(G, p, i) { return G.camps[G.target[p]].indexOf(i) >= 0; }
    function won(s, p) { var G = geo(s.n), camp = G.camps[G.target[p]]; var full = camp.every(function (i) { return s.occ[i] >= 0; }); return full && camp.some(function (i) { return s.occ[i] === p; }); }
    function apply(s, p, a) {
      if (s.over || p !== s.turn || !a) return false;
      var G = geo(s.n); if (s.occ[a.f] !== p || reach(G, s.occ, a.f).indexOf(a.t) < 0) return false;
      s.occ[a.t] = p; s.occ[a.f] = -1; s.last = [a.f, a.t]; s.mv++;
      if (won(s, p)) { s.over = true; s.winners = [p]; return true; }
      if (s.mv >= s.n * (cfg.cap || 150)) {
        var sc = C.range(s.n).map(function (q) { var c = 0, d = 0; s.occ.forEach(function (v, i) { if (v === q) { if (inTarget(G, q, i)) c++; d += G.dist(G.target[q], i); } }); return c * 1000 - d; });
        var m = Math.max.apply(null, sc); s.over = true; s.winners = C.range(s.n).filter(function (q) { return sc[q] === m; }); s.msg = { k: 'cap' }; return true;
      }
      for (var k = 1; k <= s.n; k++) { var q = (p + k) % s.n; if (legal(s, q).length) { s.turn = q; return true; } }
      s.over = true; s.winners = []; return true;
    }
    function bot(s, p) {
      var G = geo(s.n), tg = G.target[p], best = null, bv = -1e9;
      legal(s, p).forEach(function (m) {
        var gain = G.dist(tg, m.f) - G.dist(tg, m.t);
        var v = gain * 10 + (inTarget(G, p, m.f) && !inTarget(G, p, m.t) ? -50 : 0) + G.dist(tg, m.f) * 0.3 + Math.random();
        if (v > bv) { bv = v; best = m; }
      });
      return best;
    }
    function view(el, s, me, act, ui) {
      var G = geo(s.n), mem = ui.mem, mine = !s.over && s.turn === me, ms = mine ? legal(s, me) : [];
      el.innerHTML = '';
      var targets = ms.filter(function (m) { return m.f === mem.sel; }).map(function (m) { return m.t; });
      var movable = {}; ms.forEach(function (m) { movable[m.f] = 1; });
      var NS = 'http://www.w3.org/2000/svg';
      function se(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
      var xs = G.cells.map(function (c) { return c.x; }), ys = G.cells.map(function (c) { return c.y; });
      var minx = Math.min.apply(null, xs) - 1, miny = Math.min.apply(null, ys) - 1, w = Math.max.apply(null, xs) - minx + 1, hh = Math.max.apply(null, ys) - miny + 1;
      var svg = se('svg', { viewBox: minx + ' ' + miny + ' ' + w + ' ' + hh, class: 'svgb hop' });
      G.camps.forEach(function (camp, ci) { var owner = G.start.indexOf(ci), tgtOf = G.target.indexOf(ci); camp.forEach(function (i) { var c = G.cells[i]; svg.appendChild(se(cfg.square ? 'rect' : 'circle', cfg.square ? { x: c.x - 0.5, y: c.y - 0.5, width: 1, height: 1, fill: owner >= 0 ? ui.color(owner) : tgtOf >= 0 ? ui.color(tgtOf) : 'none', opacity: 0.18 } : { cx: c.x, cy: c.y, r: 0.62, fill: owner >= 0 ? ui.color(owner) : tgtOf >= 0 ? ui.color(tgtOf) : 'none', opacity: 0.22 })); }); });
      G.cells.forEach(function (c, i) {
        var v = s.occ[i], isT = targets.indexOf(i) >= 0;
        var g = se('g', { class: 'hc' + (isT || (movable[i] && v === me) ? ' can' : '') });
        if (cfg.square) g.appendChild(se('rect', { x: c.x - 0.5, y: c.y - 0.5, width: 1, height: 1, fill: 'transparent', stroke: 'var(--line)', 'stroke-width': 0.03 }));
        g.appendChild(se('circle', { cx: c.x, cy: c.y, r: 0.42, fill: 'transparent' }));
        g.appendChild(se('circle', { cx: c.x, cy: c.y, r: 0.16, fill: 'var(--mut)', opacity: 0.5 }));
        if (s.last && s.last[0] === i) g.appendChild(se('circle', { cx: c.x, cy: c.y, r: 0.3, fill: 'none', stroke: 'var(--acc)', 'stroke-width': 0.06, 'stroke-dasharray': '0.1 0.08' }));
        if (v >= 0) g.appendChild(se('circle', { cx: c.x, cy: c.y, r: 0.36, fill: ui.color(v), stroke: mem.sel === i ? '#fbc02d' : (s.last && s.last[1] === i ? 'var(--fg)' : 'rgba(0,0,0,.35)'), 'stroke-width': mem.sel === i ? 0.12 : 0.05 }));
        if (isT) g.appendChild(se('circle', { cx: c.x, cy: c.y, r: 0.18, fill: 'var(--acc)' }));
        g.addEventListener('click', function () {
          if (!mine) return;
          if (isT) { var f = mem.sel; mem.sel = null; act({ f: f, t: i }); return; }
          mem.sel = v === me && movable[i] && mem.sel !== i ? i : null; view(el, s, me, act, ui);
        });
        svg.appendChild(g);
      });
      el.appendChild(svg);
    }
    return {
      id: cfg.id, min: cfg.min, max: cfg.max, setup: setup, active: function (s) { return s.over ? [] : [s.turn]; }, apply: apply, moves: legal, bot: bot, view: view,
      info: function (s, i) { var G = geo(s.n); return '🎯 ' + s.occ.filter(function (v, k) { return v === i && inTarget(G, i, k); }).length + '/' + G.camps[G.target[i]].length; },
      s: cfg.s, rules: cfg.rules, testLimit: 20000
    };
  };
  C.css = function (id, text) { if (typeof document === 'undefined' || !document.head || document.getElementById(id)) return; var st = document.createElement('style'); st.id = id; st.textContent = text; document.head.appendChild(st); };
  C.btn = function (label, fn, cls, dis) { return h('button', { type: 'button', class: 'btn' + (cls ? ' ' + cls : ''), disabled: dis ? true : null, onclick: fn }, label); };
  C.row = function () { return h.apply(null, ['div', { class: 'brow' }].concat([].slice.call(arguments))); };

  /* ---------- best scores for solo games ---------- */
  C.best = function (key, val, lower) {
    var cur = C.store.get('best.' + key, null);
    if (val == null) return cur;
    if (cur == null || (lower ? val < cur : val > cur)) { C.store.set('best.' + key, val); return val; }
    return cur;
  };

  /* ---------- loading game modules on demand ---------- */
  C.load = function (id) {
    return new Promise(function (res, rej) {
      if (C.games[id]) return res(C.games[id]);
      (waiters[id] = waiters[id] || []).push(res);
      if (document.querySelector('script[data-g="' + id + '"]')) return;
      var s = document.createElement('script'); s.src = 'games/' + id + '.js?v=' + (C.VER || '1'); s.setAttribute('data-g', id);
      s.onerror = function () { rej(new Error('load ' + id)); s.remove(); };
      document.head.appendChild(s);
    });
  };

  /* ---------- MQTT 3.1.1 over WebSocket (QoS 0) ---------- */
  C.BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  var enc = new TextEncoder(), dec = new TextDecoder();
  function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
  function pkt(type, body) {
    var len = body.length, head = [type];
    do { var d = len % 128; len = Math.floor(len / 128); if (len > 0) d |= 128; head.push(d); } while (len > 0);
    var out = new Uint8Array(head.length + body.length); out.set(head, 0); out.set(body, head.length); return out;
  }
  function Mqtt(url, cid, onMsg, onClose) {
    var self = this, buf = new Uint8Array(0), subs = [], pid = 1, timer = null, ready = false;
    this.url = url;
    this.open = new Promise(function (res, rej) {
      var ws;
      try { ws = new WebSocket(url, ['mqtt']); } catch (e) { return rej(e); }
      self.ws = ws; ws.binaryType = 'arraybuffer';
      var to = setTimeout(function () { if (!ready) { try { ws.close(); } catch (e) {} rej(new Error('timeout')); } }, 7000);
      ws.onopen = function () {
        var body = str('MQTT').concat([4, 2, 0, 60]).concat(str(cid));
        ws.send(pkt(0x10, body));
      };
      ws.onerror = function () { if (!ready) { clearTimeout(to); rej(new Error('ws')); } };
      ws.onclose = function () { clearInterval(timer); if (ready) onClose && onClose(); else { clearTimeout(to); rej(new Error('closed')); } ready = false; };
      ws.onmessage = function (ev) {
        var d = new Uint8Array(ev.data), nb = new Uint8Array(buf.length + d.length); nb.set(buf); nb.set(d, buf.length); buf = nb;
        for (;;) {
          if (buf.length < 2) break;
          var mul = 1, len = 0, i = 1, b;
          do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
          if (buf.length < i + len) break;
          var type = buf[0] >> 4, body = buf.subarray(i, i + len);
          if (type === 2) { clearTimeout(to); if (body[1] === 0) { ready = true; timer = setInterval(function () { self.raw(pkt(0xC0, [])); }, 30000); res(self); } else rej(new Error('refused')); }
          else if (type === 3) {
            var tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)), qos = (buf[0] >> 1) & 3, off = 2 + tl + (qos ? 2 : 0);
            var payload = dec.decode(body.subarray(off));
            try { onMsg(topic, payload); } catch (e) { console.error(e); }
          }
          buf = buf.slice(i + len);
        }
      };
    });
    this.raw = function (p) { if (self.ws && self.ws.readyState === 1) self.ws.send(p); };
    this.sub = function (topic) { subs.push(topic); var id = pid++ & 0xffff || 1; self.raw(pkt(0x82, [id >> 8, id & 255].concat(str(topic)).concat([0]))); };
    this.pub = function (topic, msg, retain) { var t = str(topic), p = Array.from(enc.encode(msg)); self.raw(pkt(0x30 | (retain ? 1 : 0), t.concat(p))); };
    this.close = function () { ready = false; clearInterval(timer); try { self.raw(pkt(0xE0, [])); self.ws.close(); } catch (e) {} };
  }
  C.connect = function (cid, onMsg, onClose, prefer) {
    var order = prefer != null ? [prefer] : C.range(C.BROKERS.length);
    var i = 0;
    function next() {
      if (i >= order.length) return Promise.reject(new Error('no broker'));
      var bi = order[i++], m = new Mqtt(C.BROKERS[bi], cid, onMsg, onClose);
      return m.open.then(function () { m.bi = bi; return m; }, function () { return next(); });
    }
    return next();
  };
  C.uid = function (n) { var a = 'abcdefghijkmnpqrstuvwxyz23456789', s = ''; var r = new Uint8Array(n || 10); crypto.getRandomValues(r); for (var i = 0; i < r.length; i++) s += a[r[i] % a.length]; return s; };
})();
