/* Five in a Row (Gomoku, free-style) */
CrbG.register(CrbG.rowGame({
  id: 'gomoku', min: 2, max: 2, w: 15, h: 15, need: 5, lines: true,
  rules: {
    en: 'Players take turns placing a stone on an empty intersection of the 15×15 board.\nThe first to get five (or more) stones in an unbroken line – across, down or diagonal – wins.',
    zh: '玩家轮流在 15×15 棋盘的空交叉点上落子。\n最先在横、竖或斜方向连成五子（或更多）者获胜。',
    hi: 'खिलाड़ी बारी-बारी 15×15 बोर्ड के किसी ख़ाली बिंदु पर पत्थर रखते हैं।\nजो पहले पाँच (या ज़्यादा) पत्थर बिना टूटे लाइन में – आड़ी, खड़ी या तिरछी – लगाए, वह जीतता है।',
    es: 'Por turnos, coloca una piedra en una intersección libre del tablero 15×15.\nGana el primero que logre cinco (o más) piedras seguidas en horizontal, vertical o diagonal.',
    de: 'Abwechselnd setzt jeder einen Stein auf einen freien Punkt des 15×15-Bretts.\nWer zuerst fünf (oder mehr) Steine ohne Lücke in einer Linie hat – waagrecht, senkrecht oder diagonal –, gewinnt.'
  }
}));
