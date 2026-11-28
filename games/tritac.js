/* Tri Tac Toe — three players, X O △, four in a row on 8x8 */
CrbG.register(CrbG.rowGame({
  id: 'tritac', min: 3, max: 3, w: 8, h: 8, need: 4, symbols: ['✕', '◯', '△'],
  rules: {
    en: 'Three players: ✕, ◯ and △ take turns placing their symbol on any empty square of the 8×8 board.\nThe first to get four in a row (across, down or diagonal) wins. If the board fills up, it is a draw.\nTip: with three players you often need help from the third player to block!',
    zh: '三名玩家 ✕、◯、△ 轮流在 8×8 棋盘的空格上放置自己的符号。\n最先横、竖或斜连成四个者获胜。棋盘下满则平局。\n提示：三人对局中，常常需要第三名玩家帮忙阻挡！',
    hi: 'तीन खिलाड़ी ✕, ◯ और △ बारी-बारी 8×8 बोर्ड के किसी ख़ाली खाने में अपना निशान लगाते हैं।\nजो पहले चार की लाइन (आड़ी, खड़ी या तिरछी) बनाए, वह जीतता है। बोर्ड भरने पर बराबरी।\nसुझाव: तीन खिलाड़ियों में रोकने के लिए अक्सर तीसरे की मदद चाहिए!',
    es: 'Tres jugadores (✕, ◯ y △) colocan por turnos su símbolo en una casilla libre del tablero 8×8.\nGana el primero que haga cuatro en línea (horizontal, vertical o diagonal). Tablero lleno = empate.\nConsejo: con tres jugadores, a menudo necesitas que el tercero ayude a bloquear.',
    de: 'Drei Spieler – ✕, ◯ und △ – setzen reihum ihr Zeichen auf ein freies Feld des 8×8-Bretts.\nWer zuerst vier in einer Reihe hat (waagrecht, senkrecht, diagonal), gewinnt. Volles Brett = unentschieden.\nTipp: Zu dritt braucht man zum Blocken oft die Hilfe des Dritten!'
  }
}));
