// pages/Game.jsx
// The active gameplay screen with 3x3 board

import { useEffect, useState, useCallback } from "react";
import Cell from "../components/Cell";
import ResultModal from "../components/ResultModal";
import { sounds } from "../utils/sounds";

export default function Game({ socket, emit, on, off, initialState, mySymbol, onHome }) {
  const [gameState, setGameState] = useState(initialState);
  const [showResult, setShowResult] = useState(false);
  const [restartRequested, setRestartRequested] = useState(false);
  const [notification, setNotification] = useState("");

  const isMyTurn = gameState?.currentTurn === mySymbol && gameState?.status === "playing";
  const myPlayer = gameState?.players?.find((p) => p.symbol === mySymbol);
  const opponent = gameState?.players?.find((p) => p.symbol !== mySymbol);

  // Show a temporary notification toast
  const showNotif = useCallback((msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 3000);
  }, []);

  // ── Socket listeners ────────────────────────────────────────────────────────
  useEffect(() => {
    // Move was made (by either player)
    const cleanMove = on("moveMade", (state) => {
      setGameState(state);
      sounds.move();
    });

    // Game ended
    const cleanOver = on("gameOver", ({ winner }) => {
      setShowResult(true);
      if (winner === "draw") sounds.draw();
      else if (winner === mySymbol) sounds.win();
      else sounds.lose();
    });

    // Opponent requested restart
    const cleanRestart = on("restartRequested", () => {
      setRestartRequested(true);
      showNotif("Opponent wants to play again!");
    });

    // Game restarted (both agreed)
    const cleanRestarted = on("gameRestarted", (state) => {
      setGameState(state);
      setShowResult(false);
      setRestartRequested(false);
    });

    // Opponent disconnected
    const cleanDisc = on("opponentDisconnected", ({ message }) => {
      showNotif(message);
      setShowResult(true);
      // Create a fake "you won" state
      setGameState((prev) => ({ ...prev, winner: mySymbol, status: "finished" }));
    });

    // Server error
    const cleanErr = on("error", ({ message }) => showNotif(`⚠️ ${message}`));

    return () => {
      cleanMove();
      cleanOver();
      cleanRestart();
      cleanRestarted();
      cleanDisc();
      cleanErr();
    };
  }, [on, mySymbol, showNotif]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleCellClick(index) {
    if (!isMyTurn) return;
    if (gameState.board[index] !== null) return;
    emit("makeMove", { roomId: gameState.roomId, position: index });
  }

  function handleRestart() {
    emit("requestRestart", { roomId: gameState.roomId });
    setRestartRequested(false);
    showNotif("Waiting for opponent to accept...");
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (!gameState) return null;

  const { board, currentTurn, status, winLine, players } = gameState;

  return (
    <div className="game-page">
      {/* Notification toast */}
      {notification && <div className="toast">{notification}</div>}

      {/* Header bar */}
      <div className="game-header">
        <button className="back-btn" onClick={onHome} title="Leave game">
          ← Home
        </button>
        <div className="room-badge">Room: {gameState.roomId}</div>
      </div>

      {/* Players row */}
      <div className="players-row">
        <PlayerCard
          player={myPlayer}
          isActive={currentTurn === mySymbol && status === "playing"}
          isMe
        />
        <div className="vs-divider">VS</div>
        <PlayerCard
          player={opponent}
          isActive={currentTurn !== mySymbol && status === "playing"}
        />
      </div>

      {/* Turn indicator */}
      <div className={`turn-bar ${isMyTurn ? "turn-yours" : "turn-theirs"}`}>
        {status === "playing"
          ? isMyTurn
            ? "🎯 Your turn!"
            : `⏳ Waiting for ${opponent?.name || "opponent"}...`
          : status === "finished"
          ? "Game over"
          : "—"}
      </div>

      {/* Board */}
      <div className="board">
        {board.map((cell, i) => (
          <Cell
            key={i}
            index={i}
            value={cell}
            isWinCell={winLine?.includes(i)}
            onClick={() => handleCellClick(i)}
            disabled={!isMyTurn || status !== "playing"}
          />
        ))}
      </div>

      {/* Result modal */}
      {showResult && (
        <ResultModal
          winner={gameState.winner}
          mySymbol={mySymbol}
          players={players}
          onRestart={handleRestart}
          onHome={onHome}
          restartRequested={restartRequested}
        />
      )}
    </div>
  );
}

// ── Sub-component: Player Card ─────────────────────────────────────────────────
function PlayerCard({ player, isActive, isMe }) {
  return (
    <div className={`player-card ${isActive ? "player-active" : ""}`}>
      <div className={`player-avatar ${player?.symbol === "X" ? "avatar-x" : "avatar-o"}`}>
        {player?.symbol === "X" ? "✕" : "○"}
      </div>
      <div className="player-info">
        <span className="player-name">
          {player?.name || "..."} {isMe && <span className="you-tag">(you)</span>}
        </span>
        <span className={`player-symbol sym-${player?.symbol?.toLowerCase()}`}>
          {player?.symbol}
        </span>
      </div>
      {isActive && <div className="active-dot" />}
    </div>
  );
}
