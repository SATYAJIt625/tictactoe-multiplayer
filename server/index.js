/**
 * Tic Tac Toe - Real-time Multiplayer Server
 * Stack: Node.js + Express + Socket.io + MongoDB (optional)
 */

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

// ─── App Setup ────────────────────────────────────────────────────────────────
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

// ─── MongoDB Connection (optional - for game history) ─────────────────────────
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/tictactoe";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.log("⚠️  MongoDB not connected (running without DB):", err.message));

// ─── Game History Schema ───────────────────────────────────────────────────────
const gameSchema = new mongoose.Schema({
  roomId: String,
  players: [{ name: String, symbol: String }],
  winner: String,        // "X", "O", or "draw"
  moves: [{ player: String, position: Number }],
  duration: Number,      // seconds
  createdAt: { type: Date, default: Date.now },
});

const Game = mongoose.model("Game", gameSchema);

// ─── In-Memory State ──────────────────────────────────────────────────────────
/**
 * rooms: Map<roomId, Room>
 * Room = {
 *   id: string,
 *   players: [{ id: socketId, name: string, symbol: 'X'|'O' }],
 *   board: Array(9).fill(null),
 *   currentTurn: 'X',
 *   status: 'waiting' | 'playing' | 'finished',
 *   winner: null | 'X' | 'O' | 'draw',
 *   winLine: null | number[],
 *   startTime: Date,
 *   moves: [],
 *   isPrivate: boolean,
 * }
 */
const rooms = new Map();

/** Queue of socket IDs waiting for a random match */
const randomQueue = [];

// ─── Game Logic Helpers ───────────────────────────────────────────────────────

/** All possible winning combinations */
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],            // diagonals
];

/**
 * Check board for winner
 * @returns {{ winner: 'X'|'O'|'draw'|null, line: number[]|null }}
 */
function checkWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  // Check draw: all cells filled, no winner
  if (board.every((cell) => cell !== null)) {
    return { winner: "draw", line: null };
  }
  return { winner: null, line: null };
}

/** Create a fresh room object */
function createRoom(roomId, isPrivate = false) {
  return {
    id: roomId,
    players: [],
    board: Array(9).fill(null),
    currentTurn: "X",
    status: "waiting",
    winner: null,
    winLine: null,
    startTime: null,
    moves: [],
    isPrivate,
  };
}

/** Get the public-safe room state to send to clients */
function getRoomState(room) {
  return {
    roomId: room.id,
    players: room.players.map((p) => ({ name: p.name, symbol: p.symbol })),
    board: room.board,
    currentTurn: room.currentTurn,
    status: room.status,
    winner: room.winner,
    winLine: room.winLine,
  };
}

/** Save completed game to MongoDB */
async function saveGameHistory(room) {
  try {
    const duration = room.startTime
      ? Math.floor((Date.now() - room.startTime) / 1000)
      : 0;
    await Game.create({
      roomId: room.id,
      players: room.players.map((p) => ({ name: p.name, symbol: p.symbol })),
      winner: room.winner,
      moves: room.moves,
      duration,
    });
  } catch (err) {
    // DB might not be connected — silently skip
  }
}

// ─── Socket.io Event Handlers ─────────────────────────────────────────────────

io.on("connection", (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // ── JOIN RANDOM QUEUE ───────────────────────────────────────────────────────
  socket.on("joinRandomQueue", ({ playerName }) => {
    const name = playerName?.trim() || "Anonymous";

    // Check if already in queue
    if (randomQueue.find((p) => p.id === socket.id)) {
      return socket.emit("error", { message: "Already in queue" });
    }

    // If someone is waiting, match them
    if (randomQueue.length > 0) {
      const opponent = randomQueue.shift(); // get first in queue

      // Create a new room for this pair
      const roomId = uuidv4().slice(0, 8).toUpperCase();
      const room = createRoom(roomId, false);

      // Assign symbols: opponent (X, went first) vs new player (O)
      room.players = [
        { id: opponent.id, name: opponent.name, symbol: "X" },
        { id: socket.id, name, symbol: "O" },
      ];
      room.status = "playing";
      room.startTime = Date.now();
      rooms.set(roomId, room);

      // Both sockets join the Socket.io room
      opponent.socket.join(roomId);
      socket.join(roomId);

      // Notify each player individually so they know their own symbol
      const state = getRoomState(room);
      opponent.socket.emit("gameStart", { ...state, mySymbol: "X" });
      socket.emit("gameStart", { ...state, mySymbol: "O" });
      console.log(`🎮 Random match: ${opponent.name} (X) vs ${name} (O) in room ${roomId}`);
    } else {
      // No opponent available → add to queue
      randomQueue.push({ id: socket.id, name, socket });
      socket.emit("waitingForOpponent", { message: "Waiting for an opponent..." });
      console.log(`⏳ ${name} added to queue (${randomQueue.length} waiting)`);
    }
  });

  // ── LEAVE RANDOM QUEUE ──────────────────────────────────────────────────────
  socket.on("leaveQueue", () => {
    const idx = randomQueue.findIndex((p) => p.id === socket.id);
    if (idx !== -1) randomQueue.splice(idx, 1);
    console.log(`🚪 ${socket.id} left the queue`);
  });

  // ── CREATE PRIVATE ROOM ─────────────────────────────────────────────────────
  socket.on("createRoom", ({ playerName }) => {
    const name = playerName?.trim() || "Anonymous";
    const roomId = uuidv4().slice(0, 6).toUpperCase(); // e.g. "A3F9C2"

    const room = createRoom(roomId, true);
    room.players.push({ id: socket.id, name, symbol: "X" });
    rooms.set(roomId, room);

    socket.join(roomId);
    socket.emit("roomCreated", { roomId, playerName: name, symbol: "X" });
    console.log(`🏠 Room ${roomId} created by ${name}`);
  });

  // ── JOIN PRIVATE ROOM ───────────────────────────────────────────────────────
  socket.on("joinRoom", ({ roomId, playerName }) => {
    const name = playerName?.trim() || "Anonymous";
    const room = rooms.get(roomId?.toUpperCase());

    if (!room) {
      return socket.emit("error", { message: "Room not found. Check your Room ID." });
    }
    if (room.players.length >= 2) {
      return socket.emit("error", { message: "Room is full. Game already started." });
    }
    if (room.status === "finished") {
      return socket.emit("error", { message: "This game has already ended." });
    }

    // Add second player
    room.players.push({ id: socket.id, name, symbol: "O" });
    room.status = "playing";
    room.startTime = Date.now();
    socket.join(roomId);

    // Notify each player individually with their own symbol
    const state = getRoomState(room);
    const creator = room.players.find((p) => p.symbol === "X");
    if (creator) {
      io.to(creator.id).emit("gameStart", { ...state, mySymbol: "X" });
    }
    socket.emit("gameStart", { ...state, mySymbol: "O" });
    console.log(`🎮 ${name} (O) joined room ${roomId} — game starting!`);
  });

  // ── MAKE MOVE ───────────────────────────────────────────────────────────────
  socket.on("makeMove", ({ roomId, position }) => {
    const room = rooms.get(roomId);

    // Validation guards
    if (!room) return socket.emit("error", { message: "Room not found." });
    if (room.status !== "playing") return socket.emit("error", { message: "Game is not active." });
    if (room.board[position] !== null) return socket.emit("error", { message: "Cell already taken." });

    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return socket.emit("error", { message: "You are not in this room." });
    if (player.symbol !== room.currentTurn) return socket.emit("error", { message: "Not your turn." });

    // Apply move
    room.board[position] = player.symbol;
    room.moves.push({ player: player.symbol, position });

    // Check for game over
    const { winner, line } = checkWinner(room.board);
    if (winner) {
      room.status = "finished";
      room.winner = winner;
      room.winLine = line;

      io.to(roomId).emit("moveMade", getRoomState(room));
      io.to(roomId).emit("gameOver", { winner, winLine: line, board: room.board });

      // Save to DB
      saveGameHistory(room);
      console.log(`🏆 Game over in ${roomId}: ${winner === "draw" ? "Draw!" : winner + " wins!"}`);
    } else {
      // Switch turn
      room.currentTurn = room.currentTurn === "X" ? "O" : "X";
      io.to(roomId).emit("moveMade", getRoomState(room));
    }
  });

  // ── RESTART GAME ────────────────────────────────────────────────────────────
  socket.on("requestRestart", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.players.length < 2) return;

    // Track restart requests (both players must agree)
    if (!room.restartVotes) room.restartVotes = new Set();
    room.restartVotes.add(socket.id);

    if (room.restartVotes.size >= 2) {
      // Reset game state, swap who goes first
      room.board = Array(9).fill(null);
      room.currentTurn = "X";
      room.status = "playing";
      room.winner = null;
      room.winLine = null;
      room.startTime = Date.now();
      room.moves = [];
      room.restartVotes = new Set();

      io.to(roomId).emit("gameRestarted", getRoomState(room));
      console.log(`🔄 Game restarted in room ${roomId}`);
    } else {
      // Notify other player of restart request
      socket.to(roomId).emit("restartRequested");
    }
  });

  // ── GET GAME HISTORY ────────────────────────────────────────────────────────
  socket.on("getHistory", async () => {
    try {
      const history = await Game.find().sort({ createdAt: -1 }).limit(10);
      socket.emit("gameHistory", history);
    } catch {
      socket.emit("gameHistory", []);
    }
  });

  // ── DISCONNECT ──────────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    console.log(`❌ Client disconnected: ${socket.id}`);

    // Remove from random queue if waiting
    const queueIdx = randomQueue.findIndex((p) => p.id === socket.id);
    if (queueIdx !== -1) randomQueue.splice(queueIdx, 1);

    // Find any active room this player was in
    for (const [roomId, room] of rooms.entries()) {
      const playerIdx = room.players.findIndex((p) => p.id === socket.id);
      if (playerIdx === -1) continue;

      if (room.status === "playing") {
        // Notify opponent
        socket.to(roomId).emit("opponentDisconnected", {
          message: "Your opponent disconnected. You win!",
        });
        room.status = "finished";
        room.winner = room.players.find((p) => p.id !== socket.id)?.symbol;
      }

      // Cleanup: remove room if both players gone
      const activePlayers = room.players.filter((p) => {
        const s = io.sockets.sockets.get(p.id);
        return s && s.connected;
      });
      if (activePlayers.length === 0) {
        rooms.delete(roomId);
        console.log(`🗑️  Room ${roomId} cleaned up`);
      }
      break;
    }
  });
});

// ─── REST API ─────────────────────────────────────────────────────────────────

app.get("/api/health", (_, res) => res.json({ status: "ok", rooms: rooms.size }));

app.get("/api/history", async (_, res) => {
  try {
    const history = await Game.find().sort({ createdAt: -1 }).limit(20);
    res.json(history);
  } catch {
    res.json([]);
  }
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
