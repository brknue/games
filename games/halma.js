/* Corner Jump (Halma on 10x10) — 2–4 players, 10 pieces each, move to the opposite corner. */
(function () {
  var C = CrbG, N = 10, D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  var CORNER = [[0, 0], [N - 1, 0], [N - 1, N - 1], [0, N - 1]];
  function build(n) {
    var cells = []; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) cells.push({ x: x, y: y });
    var camps = CORNER.map(function (c) { var o = []; cells.forEach(function (cl, i) { if (Math.abs(cl.x - c[0]) + Math.abs(cl.y - c[1]) <= 3) o.push(i); }); return o; });
    var start = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    return {
      cells: cells, camps: camps, start: start, target: start.map(function (c) { return (c + 2) % 4; }), nd: 8,
      nb: function (i, d) { var x = i % N + D8[d][0], y = Math.floor(i / N) + D8[d][1]; return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; },
      dist: function (camp, i) { var c = CORNER[camp]; return Math.max(Math.abs(i % N - c[0]), Math.abs(Math.floor(i / N) - c[1])); }
    };
  }
  C.register(C.hopGame({
    id: 'halma', min: 2, max: 4, build: build, square: true, cap: 150,
    s: { en: { cap: 'Move limit reached – most pieces in the target corner win.' }, zh: { cap: '达到步数上限——目标角里棋子最多者获胜。' }, hi: { cap: 'चालों की सीमा पूरी – लक्ष्य कोने में सबसे ज़्यादा मोहरे वाला जीता।' }, es: { cap: 'Límite de jugadas: gana quien tenga más fichas en la esquina objetivo.' }, de: { cap: 'Zuglimit erreicht – die meisten Steine im Zielfeld gewinnen.' } },
    rules: {
      en: 'Each player starts with 10 pieces in a corner and must bring all of them into the opposite corner (shaded in your colour).\nOn your turn move one piece one square in any direction (also diagonally), or jump over a neighbouring piece (any colour) onto a free square behind it. Jumps can be chained in one move – tap the final square.\nThe first player whose target corner is completely filled (with at least one own piece) wins.',
      zh: '每位玩家在一个角落有 10 枚棋子，要把它们全部移到对角（以你的颜色标示）。\n轮到你时，可将一枚棋子向任意方向（含斜向）走一格，或跳过相邻的任意棋子落到其后的空格。一步中可以连续跳跃——点击最终位置即可。\n最先填满目标角（且其中至少有一枚自己的棋子）的玩家获胜。',
      hi: 'हर खिलाड़ी के 10 मोहरे एक कोने में हैं और उन्हें सामने वाले कोने (आपके रंग में छायांकित) तक पहुँचाना है।\nअपनी बारी पर एक मोहरा किसी भी दिशा में (तिरछा भी) एक खाना चलाएँ, या पास के किसी मोहरे (कोई भी रंग) के ऊपर से पीछे के ख़ाली खाने पर कूदें। एक चाल में कई छलाँग लग सकती हैं – आख़िरी खाना टैप करें।\nजिसका लक्ष्य कोना पूरा भर जाए (कम से कम एक अपना मोहरा हो), वह जीतता है।',
      es: 'Cada jugador empieza con 10 fichas en una esquina y debe llevarlas todas a la esquina opuesta (sombreada de su color).\nEn tu turno mueve una ficha una casilla en cualquier dirección (también diagonal) o salta sobre una ficha vecina (de cualquier color) a la casilla libre de detrás. Los saltos se pueden encadenar: toca la casilla final.\nGana el primero cuya esquina objetivo quede llena (con al menos una ficha propia).',
      de: 'Jeder startet mit 10 Steinen in einer Ecke und muss alle in die gegenüberliegende Ecke bringen (in seiner Farbe schattiert).\nIn deinem Zug ziehst du einen Stein ein Feld in jede Richtung (auch diagonal) oder springst über einen Nachbarstein (jede Farbe) auf das freie Feld dahinter. Sprünge lassen sich verketten – tipp einfach das Zielfeld an.\nWessen Zielecke zuerst komplett gefüllt ist (mit mindestens einem eigenen Stein), gewinnt.'
    }
  }));
})();
