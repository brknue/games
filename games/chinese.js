/* Star Checkers — 121-hole star, up to six players with 10 marbles each. */
(function () {
  var C = CrbG, DIRS = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
  var TIPS = [[8, -4, -4], [4, 4, -8], [-4, 8, -4], [-8, 4, 4], [-4, -4, 8], [4, -8, 4]];
  var COND = [function (c) { return c[0] > 4; }, function (c) { return c[2] < -4; }, function (c) { return c[1] > 4; }, function (c) { return c[0] < -4; }, function (c) { return c[2] > 4; }, function (c) { return c[1] < -4; }];
  var STARTS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
  var BASE = null;
  function base() {
    if (BASE) return BASE;
    var cube = [], idx = {};
    for (var x = -8; x <= 8; x++) for (var y = -8; y <= 8; y++) { var z = -x - y; if (z < -8 || z > 8) continue; if ((x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4)) { idx[x + ',' + y + ',' + z] = cube.length; cube.push([x, y, z]); } }
    var cells = cube.map(function (c) { return { x: c[0] + c[2] / 2, y: c[2] * Math.sqrt(3) / 2 }; });
    var camps = COND.map(function (f) { var o = []; cube.forEach(function (c, i) { if (f(c)) o.push(i); }); return o; });
    BASE = { cube: cube, idx: idx, cells: cells, camps: camps };
    return BASE;
  }
  function build(n) {
    var B = base(), start = STARTS[n];
    return {
      cells: B.cells, camps: B.camps, start: start, target: start.map(function (c) { return (c + 3) % 6; }), nd: 6,
      nb: function (i, d) { var c = B.cube[i], k = (c[0] + DIRS[d][0]) + ',' + (c[1] + DIRS[d][1]) + ',' + (c[2] + DIRS[d][2]); return k in B.idx ? B.idx[k] : -1; },
      dist: function (camp, i) { var c = B.cube[i], t = TIPS[camp]; return (Math.abs(c[0] - t[0]) + Math.abs(c[1] - t[1]) + Math.abs(c[2] - t[2])) / 2; }
    };
  }
  C.register(C.hopGame({
    id: 'chinese', min: 2, max: 6, build: build, cap: 160,
    s: { en: { cap: 'Move limit reached – most marbles in the target point win.' }, zh: { cap: '达到步数上限——目标角里棋子最多者获胜。' }, hi: { cap: 'चालों की सीमा पूरी – लक्ष्य कोने में सबसे ज़्यादा कंचे वाला जीता।' }, es: { cap: 'Límite de jugadas: gana quien tenga más canicas en la punta objetivo.' }, de: { cap: 'Zuglimit erreicht – die meisten Kugeln in der Zielspitze gewinnen.' } },
    rules: {
      en: 'Every player starts with 10 marbles in one point of the star and must move them all into the opposite point (shaded in their colour).\nOn your turn move one marble to a neighbouring hole, or hop over a neighbouring marble (any colour) into the free hole directly behind it. Hops can be chained in one move – just tap the final hole.\nThe first player to fill their target point (with at least one own marble) wins.',
      zh: '每位玩家在星形的一个角有 10 颗棋子，要把它们全部移到对面的角（以其颜色标示）。\n轮到你时，可把一颗棋子移到相邻的孔，或跳过相邻的任意棋子落到正后方的空孔。一步可以连续跳——点击最终的孔即可。\n最先填满目标角（且至少有一颗自己的棋子）的玩家获胜。',
      hi: 'हर खिलाड़ी तारे के एक कोने में 10 कंचों से शुरू करता है और उन्हें सामने वाले कोने (उसके रंग में छायांकित) तक ले जाना है।\nअपनी बारी पर एक कंचा पास के छेद में चलाएँ, या पास के किसी कंचे (कोई भी रंग) के ऊपर से ठीक पीछे वाले ख़ाली छेद में कूदें। एक चाल में कई छलाँग – बस आख़िरी छेद टैप करें।\nजो पहले अपना लक्ष्य कोना भर दे (कम से कम एक अपना कंचा हो), वह जीतता है।',
      es: 'Cada jugador empieza con 10 canicas en una punta de la estrella y debe llevarlas todas a la punta opuesta (sombreada de su color).\nEn tu turno mueve una canica a un agujero vecino o salta sobre una canica vecina (de cualquier color) al agujero libre justo detrás. Los saltos se encadenan: toca el agujero final.\nGana el primero que llene su punta objetivo (con al menos una canica propia).',
      de: 'Jeder startet mit 10 Kugeln in einer Sternspitze und muss alle in die gegenüberliegende Spitze bringen (in seiner Farbe schattiert).\nIn deinem Zug ziehst du eine Kugel in ein Nachbarloch oder springst über eine Nachbarkugel (jede Farbe) in das freie Loch direkt dahinter. Sprünge lassen sich verketten – tipp einfach das Zielloch an.\nWer zuerst seine Zielspitze füllt (mit mindestens einer eigenen Kugel), gewinnt.'
    }
  }));
})();
