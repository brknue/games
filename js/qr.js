/* Tiny QR code generator (byte mode, error correction L, versions 1–6) → SVG. Based on the public QR specification. */
(function () {
  'use strict';
  var C = window.CrbG = window.CrbG || {};
  // [total codewords, ec per block, blocks]
  var V = [null, [26, 7, 1], [44, 10, 1], [70, 15, 1], [100, 20, 1], [134, 26, 1], [172, 18, 2]];
  var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function divisor(deg) { var r = []; for (var i = 0; i < deg - 1; i++) r.push(0); r.push(1); var root = 1; for (i = 0; i < deg; i++) { for (var j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
  function remainder(data, div) { var r = div.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }
  C.qrMatrix = function (text) {
    var bytes = Array.from(new TextEncoder().encode(text)), ver = 0;
    for (var v = 1; v <= 6; v++) { var cap = V[v][0] - V[v][1] * V[v][2]; if (bytes.length + 2 <= cap) { ver = v; break; } }
    if (!ver) return null;
    var tot = V[ver][0], ecLen = V[ver][1], nb = V[ver][2], dataLen = tot - ecLen * nb;
    // bit stream
    var bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, 8); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, dataLen * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var data = []; for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    for (var pad = 0xEC; data.length < dataLen; pad ^= 0xEC ^ 0x11) data.push(pad);
    // blocks + interleave
    var per = dataLen / nb, div = divisor(ecLen), blocks = [], ecs = [];
    for (i = 0; i < nb; i++) { var blk = data.slice(i * per, (i + 1) * per); blocks.push(blk); ecs.push(remainder(blk, div)); }
    var cw = [];
    for (i = 0; i < per; i++) blocks.forEach(function (bl) { cw.push(bl[i]); });
    for (i = 0; i < ecLen; i++) ecs.forEach(function (e) { cw.push(e[i]); });
    // matrix
    var N = 17 + 4 * ver, M = [], F = [];
    for (i = 0; i < N; i++) { M.push(new Array(N).fill(false)); F.push(new Array(N).fill(false)); }
    function setF(x, y, d) { M[y][x] = d; F[y][x] = true; }
    for (i = 0; i < N; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    [[3, 3], [N - 4, 3], [3, N - 4]].forEach(function (c) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var x = c[0] + dx, y = c[1] + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; var d = Math.max(Math.abs(dx), Math.abs(dy)); setF(x, y, d !== 2 && d !== 4); } });
    var al = ALIGN[ver];
    al.forEach(function (ax) { al.forEach(function (ay) { if ((ax === 6 && ay === 6) || (ax === 6 && ay === al[al.length - 1]) || (ax === al[al.length - 1] && ay === 6)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    function format(mask) {
      var d = (1 << 3) | mask, r = d; for (var k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var fb = ((d << 10) | r) ^ 0x5412, g = function (k) { return ((fb >>> k) & 1) === 1; };
      for (k = 0; k <= 5; k++) setF(8, k, g(k));
      setF(8, 7, g(6)); setF(8, 8, g(7)); setF(7, 8, g(8));
      for (k = 9; k < 15; k++) setF(14 - k, 8, g(k));
      for (k = 0; k < 8; k++) setF(N - 1 - k, 8, g(k));
      for (k = 8; k < 15; k++) setF(8, N - 15 + k, g(k));
      setF(8, N - 8, true);
    }
    format(0);
    // data
    var bi = 0;
    for (var right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < N; vert++) for (j = 0; j < 2; j++) {
        var x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - vert : vert;
        if (!F[y][x] && bi < cw.length * 8) { M[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1; bi++; }
      }
    }
    var MASKS = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; }, function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; }, function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
    function applyMask(m) { for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (!F[y][x] && MASKS[m](x, y)) M[y][x] = !M[y][x]; }
    function penalty() {
      var p = 0, dark = 0, x, y;
      for (y = 0; y < N; y++) { var run = 1; for (x = 1; x < N; x++) { if (M[y][x] === M[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (x = 0; x < N; x++) { var run2 = 1; for (y = 1; y < N; y++) { if (M[y][x] === M[y - 1][x]) { run2++; if (run2 === 5) p += 3; else if (run2 > 5) p++; } else run2 = 1; } }
      for (y = 0; y < N - 1; y++) for (x = 0; x < N - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (M[y][x]) dark++;
      p += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
      return p;
    }
    var best = 0, bp = Infinity;
    for (var m = 0; m < 8; m++) { applyMask(m); format(m); var pn = penalty(); if (pn < bp) { bp = pn; best = m; } applyMask(m); }
    applyMask(best); format(best);
    return M;
  };
  C.qr = function (text) {
    var M = C.qrMatrix(text); if (!M) return null;
    var N = M.length, q = 4, path = '', x, y;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (M[y][x]) path += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + (N + 2 * q) + ' ' + (N + 2 * q)); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code');
    svg.setAttribute('shape-rendering', 'crispEdges');
    var rect = document.createElementNS(ns, 'rect'); rect.setAttribute('width', '100%'); rect.setAttribute('height', '100%'); rect.setAttribute('fill', '#fff'); svg.appendChild(rect);
    var pe = document.createElementNS(ns, 'path'); pe.setAttribute('d', path); pe.setAttribute('fill', '#000'); svg.appendChild(pe);
    return svg;
  };
})();
