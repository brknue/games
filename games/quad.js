/* Quad Connect — four in a row for up to four colours on a wider board */
CrbG.register(CrbG.rowGame({
  id: 'quad', min: 2, max: 4, need: 4, gravity: true,
  size: function (n) { return n <= 2 ? [8, 7] : n === 3 ? [9, 7] : [10, 8]; },
  rules: {
    en: 'Like Four in a Row, but for 2–4 players on a wider board. Take turns dropping discs into a column.\nConnect four of your colour in any direction to win. Blocking is harder with more players – watch everyone!',
    zh: '类似四子棋，但支持 2–4 名玩家，棋盘更宽。轮流把棋子投入一列。\n任意方向连成四个同色棋子即获胜。玩家越多越难防守——注意每个人！',
    hi: 'चार की कतार जैसा, पर 2–4 खिलाड़ियों के लिए चौड़े बोर्ड पर। बारी-बारी कॉलम में गोटी गिराएँ।\nकिसी भी दिशा में अपने रंग की चार गोटियाँ जोड़कर जीतें। ज़्यादा खिलाड़ियों में रोकना मुश्किल है – सब पर नज़र रखें!',
    es: 'Como Cuatro en raya, pero para 2–4 jugadores en un tablero más ancho. Deja caer fichas por turnos.\nConecta cuatro de tu color en cualquier dirección. Con más jugadores es más difícil bloquear: ¡vigila a todos!',
    de: 'Wie Vier in einer Reihe, aber für 2–4 Spieler auf einem breiteren Brett. Reihum Scheiben einwerfen.\nVerbinde vier deiner Farbe in beliebiger Richtung. Mit mehr Spielern ist Blocken schwerer – behalte alle im Blick!'
  }
}));
