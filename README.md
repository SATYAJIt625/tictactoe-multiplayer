# 🎮 Multiplayer Tic Tac Toe — Real-time MERN + Socket.io

A production-quality, real-time multiplayer Tic Tac Toe game built with:
- **Frontend**: React.js (hooks, functional components)
- **Backend**: Node.js + Express.js
- **Real-time**: Socket.io (WebSockets)
- **Database**: MongoDB (optional — for game history)
- **Styling**: Custom CSS (dark arcade/neon aesthetic)

---

## 📁 Project Structure

```
tictactoe/
├── package.json              ← Root scripts (run both server + client)
│
├── server/
│   ├── package.json
│   ├── index.js              ← Express + Socket.io server (ALL backend logic)
│   └── .env.example
│
└── client/
    ├── package.json
    ├── .env.example
    └── src/
        ├── App.jsx           ← Root component, page routing, socket setup
        ├── App.css           ← All styles
        ├── index.js          ← React entry point
        ├── hooks/
        │   └── useSocket.js  ← Custom hook: singleton socket connection
        ├── pages/
        │   ├── Home.jsx      ← Landing page (choose game mode)
        │   ├── Waiting.jsx   ← Waiting screen (queue + private room share)
        │   └── Game.jsx      ← Active game screen
        ├── components/
        │   ├── Cell.jsx      ← Individual board cell
        │   └── ResultModal.jsx ← Win/Lose/Draw popup
        └── utils/
            └── sounds.js     ← Web Audio API sound effects
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- npm v8+
- MongoDB (optional — app works without it)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd tictactoe

# Install root dependencies
npm install

# Install server dependencies
cd server && npm install && cd ..

# Install client dependencies
cd client && npm install && cd ..
```

Or use the shortcut:
```bash
npm run install:all
```

### 2. Environment Setup

```bash
# Server
cp server/.env.example server/.env
# Edit server/.env if needed (MONGO_URI, PORT, CLIENT_URL)

# Client
cp client/.env.example client/.env
# Edit client/.env if your backend runs on a different port
```

### 3. Run the App

**Option A: Run both together (recommended)**
```bash
npm run dev
```
This uses `concurrently` to start both server and client.

**Option B: Run separately**
```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm start
```

### 4. Open in Browser

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

---

## 🎮 How to Play

### Random Matchmaking
1. Enter your name
2. Click **"Find Game"**
3. Wait to be matched with another player
4. Game starts automatically when two players are ready

### Private Room
1. Enter your name → **"Create Room"**
2. Copy the Room ID shown on the waiting screen
3. Share it with your friend
4. Friend: Enter name → **"Join Room"** → paste Room ID
5. Game starts!

---

## 🔌 Socket.io Events Reference

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `joinRandomQueue` | `{ playerName }` | Join matchmaking queue |
| `leaveQueue` | — | Leave the queue |
| `createRoom` | `{ playerName }` | Create private room |
| `joinRoom` | `{ roomId, playerName }` | Join private room |
| `makeMove` | `{ roomId, position }` | Place X or O (position: 0-8) |
| `requestRestart` | `{ roomId }` | Request game restart |
| `getHistory` | — | Fetch recent game history |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `waitingForOpponent` | `{ message }` | Added to random queue |
| `roomCreated` | `{ roomId, symbol }` | Private room created |
| `gameStart` | `RoomState` | Game begins (both players joined) |
| `moveMade` | `RoomState` | A move was made |
| `gameOver` | `{ winner, winLine }` | Game ended |
| `gameRestarted` | `RoomState` | Both agreed to restart |
| `restartRequested` | — | Opponent wants to restart |
| `opponentDisconnected` | `{ message }` | Other player left |
| `gameHistory` | `Game[]` | Recent game records |
| `error` | `{ message }` | Error from server |

---

## ⚙️ Game Logic

- Board positions are indexed 0–8 (left-to-right, top-to-bottom)
- Win conditions checked after every move: 3 rows, 3 columns, 2 diagonals
- Draw detected when all 9 cells filled with no winner
- Illegal moves rejected server-side (wrong turn, occupied cell, game over)
- Player disconnect: opponent wins automatically

---

## 🛢️ MongoDB (Optional)

The app runs perfectly without MongoDB. If connected, it stores:
- Room ID
- Player names + symbols
- Move history
- Winner
- Game duration

Set `MONGO_URI` in `server/.env` to enable persistence.

---

## 🧩 Customization

**Change port**: Edit `PORT` in `server/.env`  
**Change backend URL**: Edit `REACT_APP_SOCKET_URL` in `client/.env`  
**Add more features**: The socket event system is easy to extend — add new events in `server/index.js` and listen for them in `client/src/pages/Game.jsx`

---

## 🔐 Edge Cases Handled

- ✅ Player already in queue → rejected
- ✅ Joining a full room → error message
- ✅ Playing out of turn → move rejected
- ✅ Clicking occupied cell → no-op
- ✅ Opponent disconnects → game ends, winner notified
- ✅ Room cleanup when both players leave
- ✅ Restart requires both players to agree
- ✅ Game history saved even if players disconnect mid-game

---

## 📱 Mobile Support

The board uses `clamp()` for responsive cell sizing — works well from 320px to 1440px screens. All touch events are handled natively by React's onClick.

---

## 🧑‍💻 Tech Decisions

- **Singleton socket**: One connection reused across page navigations (no reconnect overhead)
- **In-memory rooms**: Fast lookups, no DB latency during gameplay
- **Web Audio API**: Zero-dependency sound effects
- **Server-side validation**: All move logic validated on server, client just renders
