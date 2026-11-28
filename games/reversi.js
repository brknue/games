/* Reversi (classic, 2 players) */
CrbG.register(CrbG.reversiGame({
  id: 'reversi', min: 2, max: 2,
  s: { en: { passed: '{name} cannot move and passes.' }, zh: { passed: '{name} 无处可下，跳过。' }, hi: { passed: '{name} चल नहीं सकता, पास।' }, es: { passed: '{name} no puede mover y pasa.' }, de: { passed: '{name} kann nicht ziehen und setzt aus.' } },
  rules: {
    en: 'Black (player 1) starts. Place a disc so that it traps one or more of your opponent’s discs in a straight line (across, down or diagonal) between it and another of your discs. All trapped discs flip to your colour.\nIf you cannot trap anything, you pass. When nobody can move, the player with the most discs wins.',
    zh: '黑方（玩家 1）先下。落子时必须把对方一个或多个棋子夹在新棋子和你的另一枚棋子之间（横、竖或斜）。被夹住的棋子全部翻成你的颜色。\n无法夹住任何棋子时跳过。双方都无法落子时，棋子多者获胜。',
    hi: 'काला (खिलाड़ी 1) पहले चलता है। गोटी ऐसे रखें कि विरोधी की एक या ज़्यादा गोटियाँ आपकी नई और पुरानी गोटी के बीच सीधी लाइन (आड़ी, खड़ी या तिरछी) में फँस जाएँ। फँसी गोटियाँ आपके रंग की हो जाती हैं।\nकुछ न फँसा सकें तो पास। जब कोई न चल सके, सबसे ज़्यादा गोटियों वाला जीतता है।',
    es: 'Empiezan las negras (jugador 1). Coloca una ficha de modo que encierre en línea recta (horizontal, vertical o diagonal) una o más fichas rivales entre ella y otra tuya. Las fichas encerradas pasan a tu color.\nSi no puedes encerrar ninguna, pasas. Cuando nadie puede mover, gana quien tenga más fichas.',
    de: 'Schwarz (Spieler 1) beginnt. Setz einen Stein so, dass er gegnerische Steine in gerader Linie (waagrecht, senkrecht, diagonal) zwischen sich und einem deiner Steine einschließt. Eingeschlossene Steine werden umgedreht.\nKannst du nichts einschließen, setzt du aus. Wenn keiner mehr ziehen kann, gewinnt, wer die meisten Steine hat.'
  }
}));
