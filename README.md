# CrbG

**63 free games for 1 to 10 players** – play on one device or invite friends with a link.

**Play: https://brknue.github.io/games/**

- Works on phone, tablet (iPad) and computer – touch, mouse and keyboard.
- **Multiplayer games**: play on one device (pass-and-play, with a "pass the device" screen for games with secret cards), fill empty seats with computer players, or tap **Invite friends** to get a link, QR code and Share button (AirDrop on iPhone/iPad, any messenger elsewhere). Friends open the link and join – no account, no app.
- 5 built-in languages: English, 中文 (Mandarin), हिन्दी (Hindi), Español, Deutsch – plus every other language through Google Translate in the same menu (like plain; only when a visitor picks one). The language picked on plain or the other CRB sites is used if you haven't picked one here.
- Light and dark theme (shared with the other CRB sites), list or grid view, filter by player count.
- No cookies, no ads, no tracking. Names, settings and best scores stay in your browser.

## How online play works

GitHub Pages only serves files, so moves travel through a free public MQTT relay over secure WebSockets (`broker.emqx.io`, falling back to `broker.hivemq.com` and `test.mosquitto.org`). The device that sends the invite is the host: it runs the game and the computer players and sends the game state to everyone. If the host reloads the page, the game continues. Only names and moves of that one game are sent, under a random room code; nothing is sent when you play on one device.

## Games

### 1 player

| Game | Players | What it is |
| --- | --- | --- |
| 💣 Mines | 1 | Clear the field without touching a mine. Numbers tell you how many are near. |
| 🐍 Snake | 1 | Eat apples, grow longer and never bite yourself. |
| 🔢 Sudoku | 1 | Fill the grid so every row, column and box has 1–9 once. |
| 🃏 Solitaire | 1 | The classic patience card game. Build four suits from ace to king. |
| 🧠 Memory | 1 | Flip two cards at a time and find all the pairs. |
| 💡 Light Switch | 1 | Each tap flips a light and its neighbours. Turn all lights off. |
| 🧩 Sliding Puzzle | 1 | Slide the tiles until the numbers are in order. |
| 🧱 Brick Breaker | 1 | Bounce the ball with your paddle and smash every brick. |
| 🎵 Echo | 1 | Watch the colour sequence and repeat it. It gets longer every round. |
| 📍 Peg Solitaire | 1 | Jump pegs over each other until only one is left. |
| 🖼️ Nonogram | 1 | Use the number clues to paint the grid and reveal a hidden picture. Every puzzle is solvable by logic alone. |

### 2 players

| Game | Players | What it is |
| --- | --- | --- |
| ♞ Chess | 2 | Full chess with castling, en passant and promotion. Checkmate the king. |
| ⛀ Checkers | 2 | Jump diagonally, capture all enemy pieces, crown your kings. |
| 🔴 Four in a Row | 2 | Drop discs into the columns. Get four in a row to win. |
| ⚫ Reversi | 2 | Trap your opponent’s discs between yours to flip them. |
| 🚢 Sea Battle | 2 | Find and sink the hidden fleet before yours goes down. |
| ⬚ Dots and Boxes | 2–4 | Draw lines between dots. Close a box to score and go again. |
| ⚪ Five in a Row | 2 | Place stones on a big board. First to get five in a line wins. |
| 🥣 Mancala | 2 | Sow seeds around the board and collect the most in your store. |
| ⭕ Nine Men’s Morris | 2 | Form mills of three to remove your opponent’s pieces. |
| 🎲 Backgammon | 2 | Race your 15 checkers home with two dice. Hit lone checkers and bear off first. |
| ⬢ Hex | 2 | Connect your two sides of the diamond board before your opponent connects theirs (with the swap rule). |
| #️⃣ Ultimate Tic-Tac-Toe | 2 | Nine boards in one. Your move decides where your opponent plays next. |

### 3 players

| Game | Players | What it is |
| --- | --- | --- |
| △ Tri Tac Toe | 3 | X, O and △ on a bigger board. Get four in a line first. |
| 🌊 Color Flood | 2–4 | Pick a colour to grow your area from your corner. Biggest area wins. |
| 🔨 Sealed Bids | 3–5 | Everyone bids a card in secret for each prize. Ties cancel out! |
| 🤥 Bluff | 3–6 | Play cards face down and claim a rank. Lie if you dare – or call “Bluff!”. |
| 🎯 Oh Hell | 3–6 | Trick-taking card game: predict exactly how many tricks you will win. |
| 🎲 Farkle | 2–6 | Roll six dice, keep scoring ones and push your luck to 5,000. |
| 🐟 Go Fish | 2–6 | Ask other players for cards and collect sets of four. |
| 🁫 Dominoes | 2–4 | Match the ends of the line. First to play all tiles wins the round. |
| 🔐 Code Race | 2–6 | Everyone cracks the same secret 4-digit code. Fewest guesses wins. |
| ⬢ Hex Claim | 2–4 | Claim hexagons. At the end your biggest connected group scores. |

### 4 players

| Game | Players | What it is |
| --- | --- | --- |
| 🎯 Ludo | 2–4 | Roll a six to start, race around the board and knock others home. |
| ♥️ Hearts | 4 | Avoid hearts and the queen of spades – or take them all! |
| ♠️ Spades | 4 | Team trick-taking game. Spades are trump. Make your bid together. |
| 🎲 Yacht Dice | 1–6 | Roll five dice up to three times and fill your score card. |
| 🪜 Snakes & Ladders | 2–6 | Climb ladders, slide down snakes, reach square 100 first. |
| 🎴 Crazy Eights | 2–6 | Match suit or rank. Eights are wild. Empty your hand first. |
| 🔺 Corner Jump | 2–4 | Step and chain-jump your pieces into the opposite corner. |
| 🟢 Reversi Party | 3–4 | Reversi for 3–4 players: every colour between yours turns to yours. |
| 👑 Court Piece | 4 | Popular team card game from South Asia. Choose trump, win 7 tricks. |
| 🟡 Quad Connect | 2–4 | Drop discs on a wide board with up to four colours. Connect four. |

### 5 players

| Game | Players | What it is |
| --- | --- | --- |
| 🗣️ Liar’s Dice | 2–6 | Bid on all hidden dice on the table. Call a liar to win a round. |
| 🂡 Blackjack | 1–6 | Beat the dealer by getting close to 21 without going over. Chips only. |
| 🎩 President | 3–7 | Play higher sets than the last player. Get rid of your cards to be President. |
| 🏊 Thirty-One | 2–8 | Swap cards with the middle to get close to 31 in one suit. |
| ⚓ Ship, Captain, Crew | 2–8 | Roll for 6, 5 and 4 in order, then score the cargo with the rest. |
| 🤫 Mia | 2–8 | Roll two dice in secret and announce a higher score – true or not. |
| ✊ Rock Paper Scissors Party | 2–8 | Everyone chooses at once. Score a point for every player you beat. |
| 7️⃣ Sevens | 3–7 | Build suits up and down from the sevens. Run out of cards first. |
| ↕️ Higher or Lower | 2–8 | Guess if the next card is higher or lower. Keep your streak alive. |
| 🏇 Horse Race | 2–8 | Back a horse, roll the dice and cheer it over the finish line. |

### More than 5 players

| Game | Players | What it is |
| --- | --- | --- |
| ✡️ Star Checkers | 2–6 | Up to six players race their marbles across the star by hopping. |
| 💥 Chain Reaction | 2–8 | Add orbs to cells. Full cells explode and take over neighbours. |
| ♣️ Texas Hold’em | 2–8 | Poker with two private and five shared cards. Play chips only, no money. |
| 🐺 Night Village | 5–10 | Secret roles: wolves hunt at night, villagers vote by day. The app is the narrator. |
| 🅱️ Bingo | 2–10 | Numbers are called out. Mark your card and complete a line first. |
| 💣 Number Bomb | 2–10 | A bomb hides between 1 and 100. Guess in turns – don’t hit it! |
| 🐷 Pig | 2–8 | Roll as often as you like – but a 1 loses everything. First to 100. |
| 🕵️ Odd One Out | 4–10 | Everyone knows the secret place – except the spy. Talk, then vote. |
| 🎨 Draw & Guess | 3–10 | One player draws a secret word, everyone else races to guess it. |
| 📝 Category Rush | 2–10 | A letter is drawn. Find a city, country, animal… starting with it – fast! |

## Files

| Path | What it is |
| --- | --- |
| `index.html` | the page |
| `css/app.css` | all shared styles |
| `js/i18n.js` | interface text in 5 languages |
| `js/catalog.js` | list of games (names, descriptions, player counts) |
| `js/core.js` | helpers: cards, dice, boards, game factories, MQTT client |
| `js/qr.js` | QR code generator for invite links |
| `js/app.js` | menu, setup, local and online sessions |
| `games/<id>.js` | one file per game, loaded when you open it |
| `build.mjs` | stamps a version on file URLs so browsers never mix old and new files |
| `test/run.js` | plays every game to the end with random and computer moves in a headless browser |
| `test/backgammon-rules.js`, `test/hex-rules.js` | rule checks on hand-built positions (bar entry, larger-die rule, bearing off; Hex connections, swap rule) and computer-vs-random matches |

## Develop

```
node build.mjs                        # after changing any file
JSDOM=/path/to/node_modules/jsdom node test/run.js [gameId ...] --n=3
```

Made by CRB with Claude.
