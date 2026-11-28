/* Reversi Party — 3 or 4 players, every colour between yours flips to yours */
CrbG.register(CrbG.reversiGame({
  id: 'reversi4', min: 3, max: 4, party: true,
  s: { en: { passed: '{name} cannot move and passes.' }, zh: { passed: '{name} 无处可下，跳过。' }, hi: { passed: '{name} चल नहीं सकता, पास।' }, es: { passed: '{name} no puede mover y pasa.' }, de: { passed: '{name} kann nicht ziehen und setzt aus.' } },
  rules: {
    en: 'Each player has a colour. Place a disc next to any disc already on the board.\nIf you can trap discs of any other colour in a straight line between your new disc and one of yours, you must do that – all trapped discs turn into your colour.\nWhen the board is full, the player with the most discs wins.',
    zh: '每位玩家一种颜色。新棋子必须放在已有棋子旁边。\n如果能把任何其他颜色的棋子夹在新棋子和你的棋子之间（直线），就必须这样下——被夹住的棋子全部变成你的颜色。\n棋盘下满时，棋子最多者获胜。',
    hi: 'हर खिलाड़ी का एक रंग है। बोर्ड पर मौजूद किसी गोटी के बगल में गोटी रखें।\nअगर आप किसी भी दूसरे रंग की गोटियाँ अपनी नई और पुरानी गोटी के बीच सीधी लाइन में फँसा सकते हैं, तो ऐसा करना ज़रूरी है – फँसी गोटियाँ आपके रंग की हो जाती हैं।\nबोर्ड भरने पर सबसे ज़्यादा गोटियों वाला जीतता है।',
    es: 'Cada jugador tiene un color. Coloca una ficha junto a cualquier ficha del tablero.\nSi puedes encerrar en línea recta fichas de cualquier otro color entre la nueva y una tuya, debes hacerlo: todas pasan a tu color.\nCuando el tablero se llena, gana quien tenga más fichas.',
    de: 'Jeder Spieler hat eine Farbe. Setz einen Stein neben einen Stein, der schon liegt.\nKannst du Steine beliebiger anderer Farben in gerader Linie zwischen deinem neuen und einem deiner Steine einschließen, musst du das tun – sie werden alle zu deiner Farbe.\nIst das Brett voll, gewinnt, wer die meisten Steine hat.'
  }
}));
