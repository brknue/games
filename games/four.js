/* Four in a Row */
CrbG.register(CrbG.rowGame({
  id: 'four', min: 2, max: 2, w: 7, h: 6, need: 4, gravity: true,
  rules: {
    en: 'Players take turns dropping a disc into one of the seven columns. It falls to the lowest free space.\nThe first to line up four discs horizontally, vertically or diagonally wins. A full board is a draw.',
    zh: '玩家轮流把棋子投入七列中的一列，棋子会落到最低的空位。\n先把四个棋子横向、纵向或斜向连成一线者获胜。棋盘下满则为平局。',
    hi: 'खिलाड़ी बारी-बारी सात में से किसी कॉलम में गोटी गिराते हैं। वह सबसे नीचे की ख़ाली जगह पर गिरती है।\nजो पहले चार गोटियाँ आड़ी, खड़ी या तिरछी लाइन में लगाए, वह जीतता है। बोर्ड भर जाए तो बराबरी।',
    es: 'Por turnos, deja caer una ficha en una de las siete columnas; cae al hueco más bajo.\nGana quien alinee cuatro fichas en horizontal, vertical o diagonal. Tablero lleno = empate.',
    de: 'Abwechselnd wirft jeder eine Scheibe in eine der sieben Spalten. Sie fällt ganz nach unten.\nWer zuerst vier Scheiben waagrecht, senkrecht oder diagonal verbindet, gewinnt. Volles Brett = unentschieden.'
  }
}));
