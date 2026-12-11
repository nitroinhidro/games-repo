# 🎮 Game Hub

**19 browser games — no downloads, no installs, no ads.**

Play now: https://nitroinhidro.github.io/games-repo/

---

## About

Game Hub is a collection of **19 browser-based games** built with zero dependencies. Every game runs entirely in your browser — no downloads, no installs, no ads, no tracking.

**Why no dependencies?** Each game is a single HTML file with inline CSS and JavaScript:

- Works offline once loaded
- No build steps or package managers
- Easy to fork, modify, and host yourself
- Fast loading on any device

**Features:**

- 📱 Mobile first — touch controls, responsive layout
- 👥 Multiplayer — local (Pong, Tic-Tac-Toe) and online via WebRTC (Draw & Guess, Battleship)
- 🤖 AI play — every game has an AI mode; watch it learn and improve
- 🚗 Hill Climb Racing — full 5-stage storyline with a real upgrade shop

More on the [About page](https://nitroinhidro.github.io/games-repo/about.html).

---

## Games

### Single Player

| Game | Description |
|------|-------------|
| 🐍 Snake | Eat food, grow longer, don't hit yourself |
| 🐦 Flappy Bird | Tap to flap through the pipes |
| 🧠 Memory Match | Find all 8 matching emoji pairs |
| 🎯 Whack-a-Mole | Tap moles before they hide |
| 🏃 Endless Runner | Jump over obstacles — speed increases |
| 💣 Minesweeper | 10x10 grid, 10 hidden mines |
| 🧩 2048 | Swipe to merge tiles |
| 🏁 Space Invaders | Classic arcade shooter |
| 🧱 Breakout | Smash the bricks with a bouncing ball |
| 🟦 Tetris | Stack falling blocks, clear lines |
| 📝 Wordle | Guess the 5-letter word in 6 tries |
| 🚗 Hill Climb Racing | Clear 5 stages, collect coins, buy upgrades in the shop |
| 💎 Gem Swap | Match-3 puzzle — swap gems to clear lines |
| 🌀 Maze Dash | Race through random mazes, collect crystals |
| 💥 Bullet Hell | Dodge thousands of bullets, survive the storm |

### Multiplayer

| Game | Description |
|------|-------------|
| 🏓 Pong | Local 2-player — first to 10 wins |
| ❌ Tic-Tac-Toe | Classic X and O |
| 🎨 Draw & Guess | Online multiplayer via WebRTC |
| ⚓ Battleship | Online multiplayer via WebRTC |

---

## Tech

- 100% vanilla HTML/CSS/JS — zero dependencies
- WebRTC for peer-to-peer multiplayer
- Responsive design with touch controls
- No build step required

---

## Local Development

```bash
cd games-repo
python3 -m http.server 8082
```

Open http://localhost:8082

---

MIT License