/* CrbG app: menu, router, lobby, local + online sessions. */
(function () {
  'use strict';
  var C = window.CrbG, h = C.h, t = C.t;
  var $ = function (id) { return document.getElementById(id); };
  var app = $('app');
  var CAT = {}; C.CATALOG.forEach(function (g) { CAT[g.id] = g; });
  var cleanup = null;               // cleanup function of the current screen
  var rerender = null;              // re-render current screen (language change)

  /* ---------- theme (shared with the other CRB sites) ---------- */
  function theme() { return document.documentElement.getAttribute('data-theme'); }
  function paintTheme() {
    var d = theme() === 'dark';
    document.querySelectorAll('.themebtn').forEach(function (b) { b.textContent = d ? '☀' : '☾'; b.setAttribute('aria-label', t(d ? 'light' : 'dark')); b.title = t(d ? 'light' : 'dark'); });
    var m = $('themeColor'); if (m) m.setAttribute('content', d ? '#000000' : '#ffffff');
  }
  C.toggleTheme = function () { var n = theme() === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', n); try { localStorage.setItem('plain.theme', n); } catch (e) {} paintTheme(); };
  document.addEventListener('click', function (e) { if (e.target.closest('.themebtn')) C.toggleTheme(); });

  /* ---------- language ---------- */
  var sel = $('lang');
  C.LANGS.forEach(function (l) { sel.appendChild(h('option', { value: l[0], text: l[1] })); });
  var more = h('optgroup', { label: t('more') });
  (C.MORE_LANGS || []).forEach(function (l) { more.appendChild(h('option', { value: 'gt:' + l[0], text: l[1] })); });
  sel.appendChild(more);
  sel.value = C.lang;
  function googleTranslate(code) {
    var host = location.hostname.replace(/-/g, '--').replace(/\./g, '-') + '.translate.goog';
    location.href = 'https://' + host + location.pathname + '?lang=en&_x_tr_sl=en&_x_tr_tl=' + encodeURIComponent(code) + '&_x_tr_hl=' + encodeURIComponent(code) + location.hash;
  }
  sel.onchange = function () {
    var v = sel.value;
    if (v.indexOf('gt:') === 0) { if (confirm(t('moreNote'))) googleTranslate(v.slice(3)); sel.value = C.lang; return; }
    C.lang = v; C.store.set('lang', C.lang); paintStatic(); if (rerender) rerender();
  };
  function paintStatic() {
    document.documentElement.lang = C.lang === 'zh' ? 'zh-Hans' : C.lang;
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.getAttribute('data-t')); });
    $('lang').setAttribute('aria-label', t('language'));
    more.label = t('more');
    paintTheme();
  }

  function playersLabel(g) { return g.min === g.max ? (g.min === 1 ? t('pl1') : t('pln', { n: g.min })) : t('plr', { a: g.min, b: g.max }); }
  function catTitle(c) { return c === 1 ? t('pl1') : c === 6 ? t('cat6') : t('pln', { n: c }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  /* ---------- menu ---------- */
  function showMenu() {
    document.body.classList.remove('playing');
    document.title = 'CrbG';
    var filt = C.store.get('filter', 'all'), view = C.store.get('view', 'grid'), q = '';
    var scrollY = C.store.get('scroll', 0);
    app.innerHTML = '';
    var search = h('input', { class: 'search', type: 'search', id: 'q', autocomplete: 'off', spellcheck: 'false', placeholder: t('search'), 'aria-label': t('search') });
    var chips = h('div', { class: 'chips', role: 'group', 'aria-label': t('players') });
    var chipWrap = h('div', { class: 'chipwrap' }, h('span', { class: 'chiplbl', 'aria-hidden': 'true', text: '👤' }), chips);
    var views = h('span', { class: 'views', role: 'group' });
    var count = h('span', { class: 'count', 'aria-live': 'polite' });
    var list = h('div', { id: 'list' });
    const choose = h('button', { type:'button', class:'crb-extra', text:({de:'Zufälliges Spiel',tr:'Rastgele oyun',es:'Juego al azar',zh:'随机游戏',hi:'कोई भी खेल'})[C.lang]||'Random game' });
    const X=C.extras;
    const daily=h('a',{class:'crb-extra',href:'#daily',text:'📅 Daily'});
    const prof=h('button',{type:'button',class:'crb-extra',text:'👤 Profile',onclick:X.profile});
    const tour=h('a',{class:'crb-extra',href:'#tournament',text:'🏆 Tournament'});
    const league=h('a',{class:'crb-extra',href:'#league',text:'🏁 League'});
    const row=h('div',{class:'bar'},count,h('span',{class:'brow'},daily,league,tour,prof,choose));
    app.append(search, h('div', { class: 'bar' }, chipWrap, views), row, list);
    try { search.value=sessionStorage.getItem('crbg.query')||''; } catch {}
    var F = [['all', t('all')], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', t('cat6s')]];
    F.forEach(function (f) {
      chips.appendChild(h('button', { type: 'button', 'aria-pressed': String(filt === f[0]), title: f[0] === 'all' ? t('all') : f[0] === '6' ? t('cat6') : (f[0] === '1' ? t('pl1') : t('pln', { n: f[0] })), onclick: function () { filt = f[0]; C.store.set('filter', filt); [].forEach.call(chips.children, function (b, i) { b.setAttribute('aria-pressed', String(F[i][0] === filt)); }); draw(); } }, f[1]));
    });
    [['list', t('list')], ['grid', t('grid')]].forEach(function (v) {
      views.appendChild(h('button', { type: 'button', 'aria-pressed': String(view === v[0]), onclick: function () { view = v[0]; C.store.set('view', view); [].forEach.call(views.children, function (b) { b.setAttribute('aria-pressed', String(b.textContent === t(view))); }); draw(); } }, v[1]));
    });
    function item(g) {
      return h('a', { class: 'gitem', href: g.open || '#play/' + g.id, 'data-id': g.id },
        h('span', { class: 'gicon', 'aria-hidden': 'true', text: g.i }),
        h('span', { class: 'gtext' }, h('span', { class: 'name', text: C.tr(g.n) }), h('span', { class: 'desc', text: C.tr(g.d) }), h('span', { class: 'meta', text: playersLabel(g) + (g.min > 1 ? ' · ' + t('online') : '') })));
    }
    function draw() {
      try {sessionStorage.setItem('crbg.query',search.value)} catch {}
      var words = norm(search.value).split(/\s+/).filter(Boolean);
      var chess = ((window.CRB_CATALOG || {}).games || []).map(p => ({
        id:p.id, open:p.open, n:{en:p.name}, d:p.desc, i:'♞', c:2, min:1, max:p.id === 'rookstorm' ? 4 : 2
      }));
      var res = C.CATALOG.concat(chess).filter(function (g) {
        var hay = norm([g.id, C.tr(g.n), C.tr(g.d), g.n.en, g.d.en].join(' '));
        if (!words.every(function (w) { return hay.indexOf(w) >= 0; })) return false;
        if (filt === 'all') return true;
        var n = +filt;
        return n === 6 ? g.max >= 6 : (g.min <= n && g.max >= n);
      });
      if (filt !== 'all') { var n = +filt; res.sort(function (a, b) { return (a.c === n ? 0 : 1) - (b.c === n ? 0 : 1) || a.c - b.c; }); }
      list.innerHTML = ''; list.className = view;
      count.textContent = t('count', { n: res.length });
      choose.disabled=!res.length;
      choose.onclick=()=>{
        if (!res.length) return;
        const pick=res[Math.floor(Math.random()*res.length)];
        location.href=pick.open||'#play/'+pick.id;
      };
      if (!res.length) { list.appendChild(h('p', { class: 'empty', text: t('none') })); return; }
      if (filt === 'all' && !words.length) {
        [1, 2, 3, 4, 5, 6].forEach(function (c) {
          var gs = res.filter(function (g) { return g.c === c; });
          list.appendChild(h('h2', { class: 'sect' }, h('span', { text: catTitle(c) }), h('small', { text: gs.length })));
          list.appendChild(h('div', { class: 'items' }, gs.map(item)));
        });
      } else list.appendChild(h('div', { class: 'items' }, res.map(item)));
    }
    search.addEventListener('input', draw);
    search.addEventListener('keydown', function (e) { if (e.key === 'Escape') { search.value = ''; draw(); } });
    draw();
    requestAnimationFrame(function () { window.scrollTo(0, scrollY || 0); });
    var onScroll = function () { C.store.set('scroll', window.scrollY); };
    window.addEventListener('scroll', onScroll, { passive: true });
    rerender = function () { var v = search.value; window.removeEventListener('scroll',onScroll); showMenu(); $('q').value = v; $('q').dispatchEvent(new Event('input')); };
    cleanup = function () { window.removeEventListener('scroll', onScroll); };
  }

  /* ---------- game page frame ---------- */
  function frame(meta, onBack) {
    document.body.classList.add('playing');
    window.scrollTo(0, 0);
    app.innerHTML = '';
    var rulesBtn = h('button', { type: 'button', class: 'iconbtn', 'aria-label': t('rules'), title: t('rules'), text: '?' });
    var bar = h('div', { class: 'gbar' },
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': t('back'), title: t('back'), text: '←', onclick: onBack }),
      h('span', { class: 'gico', text: meta.i, 'aria-hidden': 'true' }),
      h('h1', { text: C.tr(meta.n) }),
      rulesBtn,
      h('button', { type: 'button', class: 'iconbtn themebtn' }));
    var body = h('div', { class: 'gbody' });
    app.append(bar, body);
    document.title = C.tr(meta.n) + ' – CrbG';
    paintTheme();
    return { body: body, rulesBtn: rulesBtn };
  }
  function rulesDialog(g, meta) {
    var d = h('dialog', { class: 'dlg' }, h('div', { class: 'dlgin' },
      h('div', { class: 'dhead' }, h('h2', { text: C.tr(meta.n) }), h('button', { type: 'button', class: 'iconbtn', text: '✕', 'aria-label': 'Close', onclick: function () { d.close(); } })),
      h('p', { class: 'meta', text: playersLabel(meta) }),
      h('div', { class: 'rules' }, String(C.tr(g.rules) || '').split('\n').map(function (p) { return h('p', { text: p }); }))));
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.showModal();
  }
  function goMenu() { location.hash = ''; }

  /* ---------- open a game (setup / lobby) ---------- */
  function openGame(id, join, isDaily) {
    var meta = CAT[id];
    if (!join) C.extras.played(id);
    var fr = frame(meta, function () { leave(); });
    var leaveFn = null;
    function leave() { if (leaveFn && !leaveFn()) return; goMenu(); }
    fr.body.appendChild(h('p', { class: 'note center', text: '…' }));
    C.load(id).then(function (g) {
      fr.rulesBtn.onclick = function () { rulesDialog(g, meta); };
      if (g.solo) return startSolo(g, meta, fr, isDaily);
      if (join) return startGuest(g, meta, fr, join, function (f) { leaveFn = f; });
      if (join === undefined && location.hash.indexOf('#host/') === 0) {
        var p = location.hash.slice(1).split('/');
        var saved = C.store.get('host.' + p[2], null);
        if (saved) return startHost(g, meta, fr, saved, function (f) { leaveFn = f; });
      }
      setup(g, meta, fr, function (f) { leaveFn = f; });
    }, function () { fr.body.innerHTML = ''; fr.body.appendChild(h('p', { class: 'note center', text: t('connFail') })); });
    rerender = function () { route(true); };
  }

  /* ---------- solo ---------- */
  function startSolo(g, meta, fr, isDaily) {
    fr.body.innerHTML = '';
    var stage = h('div', { class: 'stage solo' });
    fr.body.appendChild(stage);
    var day = isDaily ? C.extras.today() : null, unseed = day ? C.extras.seedRandom(day) : null;
    var ui = soloUI(g, meta, day);
    if (day) fr.body.insertBefore(h('p', { class: 'note center', text: '📅 Daily challenge ' + day + ' · same puzzle for everyone today' }), stage);
    var stop = g.start(stage, ui);
    cleanup = function () { if (unseed) unseed(); if (typeof stop === 'function') stop(); };
  }
  function soloUI(g, meta, day) {
    return {
      t: function (k, v) { return C.gt(g, k, v); },
      h: h, C: C, id: g.id,
      best: function (key, val, lower) {
        if (val != null) { C.extras.won(); if (day) C.extras.dailyDone(g.id, val); }
        return C.best(g.id + '.' + key, val, lower);
      }
    };
  }

  /* ---------- local setup screen ---------- */
  function defaultName(i) { return i === 0 ? (C.store.get('name', '') || t('player', { n: 1 })) : t('player', { n: i + 1 }); }
  function setup(g, meta, fr, setLeave) {
    var saved = C.store.get('seats.' + g.id, null);
    var n = Math.max(g.min, Math.min(g.max, (saved && saved.length) || g.def || g.min));
    var seats = C.range(10).map(function (i) { var s = saved && saved[i]; return { name: (s && s.name) || defaultName(i), bot: s ? !!s.bot : (i > 0 && false) }; });
    function draw() {
      fr.body.innerHTML = '';
      var box = h('div', { class: 'setup' });
      box.appendChild(h('p', { class: 'lead', text: C.tr(meta.d) }));
      var rules = h('details', { class: 'rulesbox' }, h('summary', { text: t('rules') }), h('div', { class: 'rules' }, String(C.tr(g.rules) || '').split('\n').map(function (p) { return h('p', { text: p }); })));
      box.appendChild(rules);
      var stepper = h('div', { class: 'stepper' },
        h('span', { class: 'lbl', text: t('players') }),
        h('button', { type: 'button', class: 'iconbtn', text: '−', disabled: n <= g.min ? true : null, 'aria-label': '−', onclick: function () { n--; draw(); } }),
        h('b', { text: n }),
        h('button', { type: 'button', class: 'iconbtn', text: '+', disabled: n >= g.max ? true : null, 'aria-label': '+', onclick: function () { n++; draw(); } }));
      if (g.min !== g.max) box.appendChild(stepper);
      if (C.extras.LEVEL_GAMES.indexOf(g.id) >= 0) box.appendChild(C.extras.levelPicker());
      var list = h('div', { class: 'seats' });
      for (var i = 0; i < n; i++) (function (i) {
        var s = seats[i];
        var inp = h('input', { type: 'text', maxlength: 16, value: s.bot ? '' : s.name, placeholder: s.bot ? t('bot') + ' ' + (i + 1) : t('player', { n: i + 1 }), disabled: s.bot ? true : null, 'aria-label': t('player', { n: i + 1 }) });
        inp.oninput = function () { s.name = inp.value; };
        list.appendChild(h('div', { class: 'seat' },
          h('span', { class: 'dot', style: { background: C.COLORS[i] } }), inp,
          h('span', { class: 'seg' },
            h('button', { type: 'button', 'aria-pressed': String(!s.bot), onclick: function () { s.bot = false; draw(); } }, '👤'),
            h('button', { type: 'button', 'aria-pressed': String(s.bot), onclick: function () { s.bot = true; draw(); } }, '🤖'))));
      })(i);
      box.appendChild(list);
      box.appendChild(h('p', { class: 'note', text: '👤 ' + t('human') + ' · 🤖 ' + t('bot') }));
      function chosen() {
        return seats.slice(0, n).map(function (s, i) { return { name: s.bot ? t('bot') + ' ' + (i + 1) : (String(s.name || '').trim() || t('player', { n: i + 1 })), bot: s.bot }; });
      }
      function save() { C.store.set('seats.' + g.id, seats.slice(0, n).map(function (s) { return { name: s.name, bot: s.bot }; })); var first = seats[0]; if (!first.bot && first.name) C.store.set('name', first.name); }
      box.appendChild(h('div', { class: 'actions' },
        C.btn(t('playHere'), function () { save(); var ch = chosen(); if (ch.every(function (s) { return s.bot; })) { ch[0].bot = false; ch[0].name = defaultName(0); } play(g, meta, fr, 'local', ch, null, setLeave); }, 'primary'),
        C.btn('🔗 ' + t('invite'), function () { save(); hostLobby(g, meta, fr, n, seats.slice(0, n), setLeave); })));
      box.appendChild(h('p', { class: 'note small', text: t('privacyText') }));
      fr.body.appendChild(box);
    }
    draw();
    setLeave(null);
    cleanup = null;
  }

  /* ---------- online: host ---------- */
  var myCid = (function () { var c = null; try { c = sessionStorage.getItem('crbg.cid'); } catch (e) {} if (!c) { c = C.uid(12); try { sessionStorage.setItem('crbg.cid', c); } catch (e) {} } return c; })();
  function inviteUrl(gid, room, bi) { return location.origin + location.pathname + '#join/' + gid + '/' + room + '/' + bi; }

  function hostLobby(g, meta, fr, n, localSeats, setLeave) {
    var room = C.uid(10);
    var me = (localSeats[0] && !localSeats[0].bot && String(localSeats[0].name || '').trim()) || C.store.get('name', '') || t('player', { n: 1 });
    var seats = C.range(n).map(function (i) { return i === 0 ? { name: me, bot: false, cid: myCid } : { name: localSeats[i] && localSeats[i].bot ? t('bot') + ' ' + (i + 1) : '', bot: !!(localSeats[i] && localSeats[i].bot), cid: null }; });
    startHost(g, meta, fr, { room: room, gid: g.id, seats: seats, ph: 'lobby', st: null, seq: 0, bi: null }, setLeave);
  }

  function startHost(g, meta, fr, R, setLeave) {
    var mq = null, closed = false, hb = null;
    var topic = 'crbg/1/' + R.room;
    fr.body.innerHTML = '';
    fr.body.appendChild(h('p', { class: 'note center', text: t('connecting') }));
    function persist() { C.store.set('host.' + R.room, R); }
    function snap() { return JSON.stringify({ k: 'snap', g: R.gid, ph: R.ph, seats: R.seats, st: R.st, seq: R.seq, now: Date.now() }); }
    function publish() { if (mq) mq.pub(topic + '/s', snap(), true); persist(); }
    var sess = null;
    function onMsg(tp, raw) {
      var m; try { m = JSON.parse(raw); } catch (e) { return; }
      if (!m || !m.cid || m.cid === myCid) return;
      var idx = R.seats.findIndex(function (s) { return s.cid === m.cid; });
      if (m.k === 'join') {
        var nm = String(m.name || '').slice(0, 16).trim() || t('player', { n: 0 });
        var base = nm, k = 2; while (R.seats.some(function (x, j) { return j !== idx && x.name === nm; })) nm = base.slice(0, 13) + ' ' + (k++);
        if (idx >= 0) { R.seats[idx].name = nm; R.seats[idx].seen = Date.now(); }
        else if (R.ph === 'lobby') {
          var open = R.seats.findIndex(function (s) { return !s.bot && !s.cid; });
          if (open >= 0) { R.seats[open] = { name: nm, bot: false, cid: m.cid, seen: Date.now() }; }
        }
        R.seq++; publish(); if (R.ph === 'lobby') drawLobby(); else if (sess) sess.render();
      } else if (m.k === 'act' && idx >= 0 && sess) { R.seats[idx].seen = Date.now(); sess.remoteAct(idx, m.a); }
      else if (m.k === 'ping' && idx >= 0) { R.seats[idx].seen = Date.now(); }
      else if (m.k === 'leave' && idx >= 0 && R.ph === 'lobby') { R.seats[idx] = { name: '', bot: false, cid: null }; R.seq++; publish(); drawLobby(); }
    }
    function connect() {
      C.connect(myCid + '-h' + C.uid(3), onMsg, function () { if (!closed) { mq = null; setTimeout(connect, 1500); } }, R.bi).then(function (m) {
        if (closed) { m.close(); return; }
        mq = m; R.bi = m.bi;
        history.replaceState(null, '', '#host/' + R.gid + '/' + R.room + '/' + R.bi);
        m.sub(topic + '/h');
        publish();
        if (R.ph === 'lobby') drawLobby(); else if (!sess) beginPlay(); else sess.render();
      }, function () {
        fr.body.innerHTML = '';
        fr.body.appendChild(h('div', { class: 'setup center' }, h('p', { text: t('connFail') }), C.btn(t('retry'), function () { fr.body.innerHTML = ''; fr.body.appendChild(h('p', { class: 'note center', text: t('connecting') })); connect(); }, 'primary')));
      });
    }
    hb = setInterval(function () { if (mq) publish(); }, 15000);
    function drawLobby() {
      if (R.ph !== 'lobby') return;
      fr.body.innerHTML = '';
      var url = inviteUrl(R.gid, R.room, R.bi);
      var box = h('div', { class: 'setup' });
      box.appendChild(h('h2', { class: 'h2', text: '🔗 ' + t('invite') }));
      box.appendChild(h('p', { class: 'note', text: t('inviteNote') }));
      var linkIn = h('input', { class: 'link', type: 'text', readonly: true, value: url, onclick: function () { this.select(); } });
      box.appendChild(linkIn);
      box.appendChild(h('div', { class: 'brow' },
        navigator.share ? C.btn('📤 ' + t('share'), function () { navigator.share({ title: 'CrbG – ' + C.tr(meta.n), text: t('joinTitle') + ' ' + C.tr(meta.n), url: url }).catch(function () {}); }, 'primary') : null,
        C.btn('📋 ' + t('copy'), function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { C.toast(t('copied')); }, function () { linkIn.select(); document.execCommand && document.execCommand('copy'); C.toast(t('copied')); }); }, navigator.share ? '' : 'primary')));
      box.appendChild(h('div', { class: 'qr' }, C.qr ? C.qr(url) : null));
      var n = R.seats.length;
      if (g.min !== g.max) box.appendChild(h('div', { class: 'stepper' },
        h('span', { class: 'lbl', text: t('players') }),
        h('button', { type: 'button', class: 'iconbtn', text: '−', disabled: n <= g.min || R.seats[n - 1].cid ? true : null, onclick: function () { R.seats.pop(); R.seq++; publish(); drawLobby(); } }),
        h('b', { text: n }),
        h('button', { type: 'button', class: 'iconbtn', text: '+', disabled: n >= g.max ? true : null, onclick: function () { R.seats.push({ name: '', bot: false, cid: null }); R.seq++; publish(); drawLobby(); } })));
      var list = h('div', { class: 'seats' });
      R.seats.forEach(function (s, i) {
        var label = s.bot ? '🤖 ' + (s.name || t('bot')) : s.cid ? '👤 ' + s.name + (i === 0 ? ' (' + t('you') + ', ' + t('host') + ')' : '') : '⏳ ' + t('openSeat');
        list.appendChild(h('div', { class: 'seat' + (s.cid || s.bot ? '' : ' open') },
          h('span', { class: 'dot', style: { background: C.COLORS[i] } }), h('span', { class: 'sname', text: label }),
          i > 0 && !s.cid ? h('span', { class: 'seg' },
            h('button', { type: 'button', 'aria-pressed': String(!s.bot), onclick: function () { R.seats[i] = { name: '', bot: false, cid: null }; R.seq++; publish(); drawLobby(); } }, '👤'),
            h('button', { type: 'button', 'aria-pressed': String(!!s.bot), onclick: function () { R.seats[i] = { name: t('bot') + ' ' + (i + 1), bot: true, cid: null }; R.seq++; publish(); drawLobby(); } }, '🤖')) : null));
      });
      box.appendChild(list);
      var filled = R.seats.filter(function (s) { return s.cid || s.bot; }).length;
      box.appendChild(h('p', { class: 'note', text: filled < R.seats.length ? t('botsFill') : '' }));
      box.appendChild(h('div', { class: 'actions' }, C.btn('▶ ' + t('start'), function () {
        R.seats = R.seats.map(function (s, i) { return s.cid || s.bot ? s : { name: t('bot') + ' ' + (i + 1), bot: true, cid: null }; });
        R.ph = 'play'; R.st = g.setup(R.seats.length, {}); R.seq++;
        publish(); beginPlay();
      }, 'primary')));
      box.appendChild(h('p', { class: 'note small', text: t('privacyText') }));
      fr.body.appendChild(box);
    }
    function beginPlay() {
      sess = play(g, meta, fr, 'host', R.seats, R, setLeave, function (st, seq) { R.st = st; R.seq = seq; publish(); });
    }
    setLeave(function () {
      if (R.ph === 'play' && !(R.st && R.st.over) && !confirm(t('leaveQ'))) return false;
      return true;
    });
    var prevCleanup = function () { closed = true; clearInterval(hb); if (mq) { R.ph = 'closed'; mq.pub(topic + '/s', snap(), true); var m = mq; setTimeout(function () { m.close(); }, 300); } C.store.del('host.' + R.room); };
    cleanup = function () { if (sess && sess.stop) sess.stop(); prevCleanup(); };
    connect();
  }

  /* ---------- online: guest ---------- */
  function startGuest(g, meta, fr, J, setLeave) {
    var mq = null, closed = false, R = null, sess = null, joinedAt = 0, lastSnap = 0, offTimer = null, pingT = null;
    var topic = 'crbg/1/' + J.room;
    var name = C.store.get('name', '');
    function ask() {
      fr.body.innerHTML = '';
      var inp = h('input', { type: 'text', maxlength: 16, value: name, placeholder: t('yourName'), 'aria-label': t('yourName') });
      var go = function () { name = inp.value.trim() || t('player', { n: 2 }); C.store.set('name', name); connect(); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      fr.body.appendChild(h('div', { class: 'setup center' },
        h('p', { class: 'note', text: t('joinTitle') }), h('h2', { class: 'h2 big', text: meta.i + ' ' + C.tr(meta.n) }),
        h('p', { class: 'lead', text: C.tr(meta.d) }),
        h('div', { class: 'seats' }, h('div', { class: 'seat' }, h('span', { class: 'dot' }), inp)),
        h('div', { class: 'actions' }, C.btn(t('join'), go, 'primary')),
        h('p', { class: 'note small', text: t('privacyText') })));
      setTimeout(function () { if (!name) inp.focus(); }, 50);
    }
    function status(msg, retry) {
      fr.body.innerHTML = '';
      fr.body.appendChild(h('div', { class: 'setup center' }, h('p', { text: msg }), retry ? C.btn(t('retry'), connect, 'primary') : null));
    }
    function send(o) { if (mq) { o.cid = myCid; mq.pub(topic + '/h', JSON.stringify(o)); } }
    function onMsg(tp, raw) {
      var m; try { m = JSON.parse(raw); } catch (e) { return; }
      if (!m || m.k !== 'snap' || m.g !== g.id) return;
      if (R && m.seq < R.seq && m.ph === R.ph) return;
      R = m; lastSnap = Date.now();
      var mine = R.seats.findIndex(function (s) { return s.cid === myCid; });
      if (R.ph === 'closed') { if (sess) sess.stop(); sess = null; status(t('hostOff')); return; }
      if (R.ph === 'lobby') {
        if (sess) { sess.stop(); sess = null; }
        if (mine < 0 && Date.now() - joinedAt > 2500 && !R.seats.some(function (s) { return !s.bot && !s.cid; })) { status(t('full')); return; }
        if (mine < 0 && Date.now() - joinedAt > 2500) send({ k: 'join', name: name });
        drawWait(mine);
        return;
      }
      if (!sess) sess = play(g, meta, fr, 'guest', R.seats, R, setLeave, null, { me: mine, send: function (a) { send({ k: 'act', a: a }); }, offset: m.now - Date.now() });
      else sess.update(R);
    }
    function drawWait(mine) {
      fr.body.innerHTML = '';
      fr.body.appendChild(h('div', { class: 'setup' },
        h('h2', { class: 'h2', text: meta.i + ' ' + C.tr(meta.n) }),
        h('p', { class: 'note', text: mine >= 0 ? t('joined') : t('connecting') }),
        h('div', { class: 'seats' }, R.seats.map(function (s, i) {
          return h('div', { class: 'seat' + (s.cid || s.bot ? '' : ' open') }, h('span', { class: 'dot', style: { background: C.COLORS[i] } }),
            h('span', { class: 'sname', text: s.bot ? '🤖 ' + s.name : s.cid ? '👤 ' + s.name + (s.cid === myCid ? ' (' + t('you') + ')' : i === 0 ? ' (' + t('host') + ')' : '') : '⏳ ' + t('openSeat') }));
        }))));
    }
    function connect() {
      status(t('connecting'));
      C.connect(myCid + '-g' + C.uid(3), onMsg, function () { if (!closed) { mq = null; setTimeout(connect, 1500); } }, J.bi).then(function (m) {
        if (closed) { m.close(); return; }
        mq = m; m.sub(topic + '/s'); joinedAt = Date.now(); send({ k: 'join', name: name });
        setTimeout(function () { if (!R && !closed) status(t('hostOff'), true); }, 9000);
      }, function () { status(t('connFail'), true); });
    }
    pingT = setInterval(function () { send({ k: 'ping' }); }, 10000);
    offTimer = setInterval(function () {
      var off = R && R.ph === 'play' && Date.now() - lastSnap > 40000;
      document.body.classList.toggle('hostoff', !!off);
    }, 3000);
    setLeave(function () { if (R && R.ph === 'play' && !(R.st && R.st.over) && !confirm(t('leaveQ'))) return false; return true; });
    cleanup = function () { closed = true; clearInterval(pingT); clearInterval(offTimer); document.body.classList.remove('hostoff'); if (R && R.ph === 'lobby') send({ k: 'leave' }); if (sess) sess.stop(); if (mq) { var m = mq; setTimeout(function () { m.close(); }, 200); } };
    if (name) connect(); else ask();
  }

  /* ---------- play session (local, host or guest) ---------- */
  function play(g, meta, fr, mode, seats, R, setLeave, onCommit, gopt) {
    gopt = gopt || {};
    var st = R && R.st ? R.st : g.setup(seats.length, {});
    var seq = R ? R.seq : 0, stopped = false, botT = null, tickT = null, shown = -1, lastMe = -1;
    var offset = gopt.offset || 0;
    var moveLog = R && R.st ? null : [];   // for replays; unknown when a saved game is resumed
    var humans = seats.filter(function (s) { return !s.bot; }).length;
    fr.body.innerHTML = '';
    var strip = h('div', { class: 'strip' });
    var statusEl = h('div', { class: 'status', 'aria-live': 'polite' });
    var stage = h('div', { class: 'stage' });
    var overbar = h('div', { class: 'overbar', hidden: true });
    var cover = h('div', { class: 'cover', hidden: true });
    var offEl = h('div', { class: 'offline', text: t('hostOff') });
    fr.body.append(strip, statusEl, stage, overbar, cover, offEl);
    var ui = {
      t: function (k, v) { return C.gt(g, k, v); }, h: h, C: C, mem: {}, n: seats.length,
      local: mode === 'local', mode: mode,
      name: function (i) { return seats[i] ? seats[i].name : '?'; },
      color: function (i) { return C.COLORS[i % C.COLORS.length]; },
      isBot: function (i) { return !!(seats[i] && seats[i].bot); },
      now: function () { return Date.now() + offset; },
      actAs: function (p, a) { if (mode === 'local' && seats[p] && !seats[p].bot) doAct(p, a); },
      countdown: function (dl) { return h('span', { class: 'cd', 'data-dl': dl - offset, text: Math.max(0, Math.ceil((dl - offset - Date.now()) / 1000)) }); }
    };
    function isHidden() { return typeof g.hidden === 'function' ? g.hidden(st) : !!g.hidden; }
    function active() { return st.over ? [] : (g.active(st) || []); }
    function meNow() {
      if (mode !== 'local') return mode === 'host' ? 0 : gopt.me;
      var a = active().filter(function (i) { return !seats[i].bot; });
      if (a.length) return (lastMe = a[0]);
      if (lastMe < 0) lastMe = seats.findIndex(function (s) { return !s.bot; });
      return lastMe;
    }
    function msgText() {
      var m = st.msg; if (!m) return '';
      var v = Object.assign({}, m.v || {});
      if (m.p != null) v.name = ui.name(m.p);
      if (m.q != null) v.other = ui.name(m.q);
      if (m.ps) v.names = m.ps.length ? m.ps.map(ui.name).join(', ') : '–';
      return ui.t(m.k, v);
    }
    function statusText(me) {
      if (g.status) { var s = g.status(st, me, ui); if (s) return s; }
      if (st.over) {
        var w = st.winners || [];
        if (!w.length) return t('draw');
        return w.length === 1 ? t('wins', { name: ui.name(w[0]) }) : t('winsN', { name: w.map(ui.name).join(' & ') });
      }
      var a = active();
      if (mode !== 'local' && a.indexOf(me) >= 0) return a.length > 1 ? t('yourTurn') : t('yourTurn');
      if (a.length === 1) return t('turnOf', { name: ui.name(a[0]) });
      if (mode !== 'local') return t('waitOthers');
      return a.length ? t('turnOf', { name: ui.name(me) }) : '';
    }
    function render() {
      if (stopped) return;
      var me = meNow(), a = active();
      ui.me = me;
      strip.innerHTML = '';
      seats.forEach(function (s, i) {
        var info = g.info ? g.info(st, i, ui) : '';
        var won = st.over && (st.winners || []).indexOf(i) >= 0;
        strip.appendChild(h('div', { class: 'chip' + (a.indexOf(i) >= 0 ? ' on' : '') + (won ? ' won' : ''), style: { '--pc': C.COLORS[i] } },
          h('span', { class: 'dot' }), h('span', { class: 'pn', text: (s.bot ? '🤖 ' : '') + s.name + (mode !== 'local' && i === me ? ' (' + t('you') + ')' : '') }),
          info !== '' && info != null ? h('span', { class: 'pi', text: info }) : null, won ? h('span', { text: ' 🏆' }) : null));
      });
      var m = msgText();
      statusEl.innerHTML = '';
      statusEl.appendChild(h('b', { text: statusText(me) }));
      if (m) statusEl.appendChild(h('span', { class: 'msg', text: m }));
      statusEl.style.setProperty('--pc', a.length === 1 ? C.COLORS[a[0]] : 'transparent');
      // pass-the-device cover for games with hidden information
      if (mode === 'local' && isHidden() && humans > 1 && !st.over && me !== shown && a.indexOf(me) >= 0) {
        cover.hidden = false; cover.innerHTML = '';
        cover.appendChild(h('div', { class: 'coverin' }, h('div', { class: 'big', text: '🙈' }), h('p', { text: t('passTo', { name: ui.name(me) }) }),
          C.btn(t('show', { name: ui.name(me) }), function () { shown = me; render(); }, 'primary')));
        stage.innerHTML = '';
      } else {
        cover.hidden = true;
        if (mode === 'local' && isHidden() && !st.over && a.indexOf(me) < 0 && humans > 1) { stage.innerHTML = ''; stage.appendChild(h('p', { class: 'note center', text: '…' })); }
        else g.view(stage, st, me, function (act) { doAct(me, act); }, ui);
      }
      overbar.hidden = !st.over;
      if (st.over) {
        overbar.innerHTML = '';
        overbar.append(h('b', { text: statusText(me) }), h('div', { class: 'brow' },
          mode !== 'guest' ? C.btn(t('again'), again, 'primary') : null,
          moveLog && C.extras.REPLAY.indexOf(g.id) >= 0 ? C.btn('🔁 Share replay', function () { C.extras.shareReplay(g.id, seats.map(function (x) { return x.name; }), moveLog); }) : null,
          C.btn(t('menu'), function () { location.hash = ''; })));
      }
      schedule();
    }
    function commit(ns) {
      if (ns.over && !st.over && mode !== 'guest' && seats.some(function (s) { return s.bot; }) && (ns.winners || []).some(function (w) { return seats[w] && !seats[w].bot; })) C.extras.won();
      st = ns; seq++;
      if (onCommit) onCommit(st, seq);
      render();
    }
    function doAct(p, a) {
      if (mode === 'guest') { gopt.send(a); return; }
      if (st.over || active().indexOf(p) < 0) return false;
      var s2 = C.clone(st);
      var ok; try { ok = g.apply(s2, p, a); } catch (e) { console.error(e); ok = false; }
      if (!ok) return false;
      if (moveLog) moveLog.push(a);
      if (mode === 'local' && isHidden() && humans > 1) { /* keep cover logic */ }
      commit(s2);
      return true;
    }
    function again() { shown = -1; ui.mem = {}; moveLog = []; st = g.setup(seats.length, {}); seq++; if (onCommit) onCommit(st, seq); render(); }
    function schedule() {
      if (mode === 'guest' || stopped) return;
      clearTimeout(botT);
      var a = active().filter(function (i) { return seats[i].bot; });
      if (!a.length) return;
      botT = setTimeout(function () {
        if (stopped) return;
        for (var k = 0; k < a.length; k++) {
          var p = a[k];
          if (active().indexOf(p) < 0) continue;
          var mv = g.bot && Math.random() >= C.extras.randomChance(g.id) ? g.bot(st, p, ui) : null;
          if (mv === false) continue;
          if (mv == null) { var ms = g.moves(st, p); if (!ms || !ms.length) continue; mv = C.pick(ms); }
          if (!doAct(p, mv)) { var ms2 = g.moves(st, p) || []; if (ms2.length) doAct(p, C.pick(ms2)); }
          return;
        }
      }, g.botDelay || 650);
    }
    if (g.tick && mode !== 'guest') tickT = setInterval(function () { if (stopped || st.over) return; var s2 = C.clone(st); if (g.tick(s2, Date.now())) commit(s2); }, 400);
    render();
    var api = {
      stop: function () { stopped = true; clearTimeout(botT); clearInterval(tickT); },
      render: render,
      remoteAct: function (p, a) { doAct(p, a); },
      update: function (R2) { offset = R2.now - Date.now(); var sk = function (a) { return JSON.stringify(a.map(function (x) { return [x.name, x.bot, x.cid]; })); }; if (R2.seq === seq && sk(R2.seats) === sk(seats)) return; st = R2.st; seq = R2.seq; seats = R2.seats; render(); }
    };
    if (mode === 'local') {
      setLeave(function () { if (!st.over && !confirm(t('leaveQ'))) return false; return true; });
      cleanup = function () { api.stop(); };
    }
    return api;
  }

  /* ---------- router ---------- */
  var lastRoute = null;
  function route(force) {
    var hs = location.hash.slice(1), p = hs.split('/');
    var key = p.slice(0, 4).join('/');
    if (!force && key === lastRoute) return;
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    rerender = null; lastRoute = key;
    document.querySelectorAll('dialog:not(.crb-finder)').forEach(function (d) { d.remove(); });
    if ((p[0] === 'play' || p[0] === 'host') && CAT[p[1]]) openGame(p[1], p[0] === 'host' ? undefined : null);
    else if (p[0] === 'daily') openGame(C.extras.dailyGame(), null, true);
    else if (p[0] === 'league') { document.body.classList.add('playing'); C.extras.league(app, p[1]); }
    else if (p[0] === 'replay') { document.body.classList.add('playing'); C.extras.replay(app, p[1], p[2]); }
    else if (p[0] === 'tournament') { document.body.classList.add('playing'); C.extras.tournament(app); rerender = function () { route(true); }; }
    else if (p[0] === 'join' && CAT[p[1]] && p[2]) openGame(p[1], { room: p[2], bi: +p[3] || 0 });
    else showMenu();
  }
  window.addEventListener('hashchange', function () { route(false); });
  $('privacyBtn').onclick = function () {
    var d = h('dialog', { class: 'dlg' }, h('div', { class: 'dlgin' }, h('div', { class: 'dhead' }, h('h2', { text: t('privacy') }), h('button', { type: 'button', class: 'iconbtn', text: '✕', onclick: function () { d.close(); } })), h('p', { text: t('privacyText') })));
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); }); d.showModal();
  };
  setInterval(function () { document.querySelectorAll('[data-dl]').forEach(function (el) { el.textContent = Math.max(0, Math.ceil((+el.getAttribute('data-dl') - Date.now()) / 1000)); }); }, 250);
  paintStatic();
  route(true);
})();
