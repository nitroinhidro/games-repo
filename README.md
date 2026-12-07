# 🎮 Game Hub — 10 Browser Games

A collection of **10 fully browser-based games** that work on desktop and mobile. No downloads, no installs, no ads — just open and play.

## 🚀 Play Now

**Game Menu:** https://nitroinhidro.github.io/games-repo/

**GitHub Repo:** https://github.com/nitroinhidro/games-repo

---

## 📋 Games

### 🎯 Single Player

| Game | Description | Play |
|------|-------------|------|
| 🐍 **Snake** | Eat food, grow longer, don't hit yourself! Swipe or use on-screen buttons. | [snake.html](snake.html) |
| 🐦 **Flappy Bird** | Tap to flap through the pipes. How far can you get? | [flappy.html](flappy.html) |
| 🧠 **Memory Match** | Find all 8 matching pairs of emoji cards. Fewest moves wins. | [memory.html](memory.html) |
| 🎯 **Whack-a-Mole** | Tap moles before they hide! 30 seconds, score as many as you can. | [whack.html](whack.html) |
| 🏃 **Endless Runner** | Tap to jump over obstacles. Speed increases every 10 points. | [runner.html](runner.html) |
| 💣 **Minesweeper** | 10x10 grid with 10 hidden mines. Right-click or long-press to flag. | [minesweeper.html](minesweeper.html) |
| 🧩 **2048** | Swipe to merge tiles. Combine numbers to reach 2048! | [2048.html](2048.html) |

### 👥 Multiplayer

| Game | Description | Play |
|------|-------------|------|
| 🏓 **Pong** | 2-player local. Tap left half = Player 1 paddle, right half = Player 2. First to 10 wins. | [pong.html](pong.html) |
| 🎮 **Tic-Tac-Toe** | Classic X and O. Take turns on the same device. | [tictactoe.html](tictactoe.html) |
| 🎨 **Draw & Guess** | **Online multiplayer!** One player draws, the other guesses. Connect via WebRTC code exchange. | [drawguess.html](drawguess.html) |

---

## 🎨 Draw & Guess — How It Works

The only game that requires two people:

1. **Player 1** opens the game, taps the "📋 Copy" button to generate an offer code
2. **Player 1** sends that code to Player 2 (via any messaging app)
3. **Player 2** pastes the code into the input field and taps "📥 Paste & Join"
4. **Player 2** gets an answer code — sends it back to Player 1
5. **Player 1** pastes the answer code — now they're connected via WebRTC!
6. Either player can press "📝 Word" to start drawing. The other player guesses by typing.

> ⚠️ Both players need to be on the same page. The connection is peer-to-peer (no server stores your data).

---

## 🏗️ Tech Stack

- **100% vanilla HTML + CSS + JavaScript** — zero dependencies
- **WebRTC** for Draw & Guess peer-to-peer multiplayer
- **Responsive design** — works on phones, tablets, and desktops
- **Touch controls** — swipe, tap, and on-screen buttons where needed
- **No build step** — just open the HTML file in any browser

---

## 📱 Mobile Support

All games are optimized for mobile:
- Touch/swipe controls
- Responsive canvas sizing
- On-screen buttons for precision games (Snake, Pong)
- No zoom on tap (touch-action CSS)

---

## 📂 File Structure

```
games-repo/
├── index.html          ← Game menu / hub
├── snake.html          ← 🐍 Snake
├── flappy.html         ← 🐦 Flappy Bird
├── memory.html         ← 🧠 Memory Match
├── whack.html          ← 🎯 Whack-a-Mole
├── runner.html         ← 🏃 Endless Runner
├── pong.html           ← 🏓 Pong
├── tictactoe.html      ← 🎮 Tic-Tac-Toe
├── minesweeper.html    ← 💣 Minesweeper
├── 2048.html           ← 🧩 2048
└── drawguess.html      ← 🎨 Draw & Guess
```

---

## 🚀 Local Development

```bash
cd games-repo
python3 -m http.server 8082
# Open http://localhost:8082
```

---

## 📄 License

MIT — Feel free to fork, modify, and share!
