// App.jsx
// Root component — manages app-level state and page routing

import { useState, useEffect, useCallback } from "react";
import { useSocket } from "./hooks/useSocket";
import Home from "./pages/Home";
import Waiting from "./pages/Waiting";
import Game from "./pages/Game";
import { sounds } from "./utils/sounds";
import "./App.css";

// App screens / routes
const SCREENS = {
  HOME: "home",
  WAITING: "waiting",
  GAME: "game",
};

export default function App() {
  const { socket, emit, on, off } = useSocket();

  const [screen, setScreen] = useState(SCREENS.HOME);
  const [mySymbol, setMySymbol] = useState(null);       // "X" or "O"
  const [gameState, setGameState] = useState(null);     // server room state
  const [waitingMode, setWaitingMode] = useState(null); // "random" | "private"
  const [privateRoomId, setPrivateRoomId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // ── Socket listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Game is starting — server sends state + mySymbol for this player
    const cleanStart = on("gameStart", ({ mySymbol: sym, ...state }) => {
      setGameState(state);
      if (sym) setMySymbol(sym); // always set for random match; private room sets it earlier
      setScreen(SCREENS.GAME);
      sounds.join();
    });

    // Waiting for opponent (random queue)
    const cleanWaiting = on("waitingForOpponent", () => {
      setScreen(SCREENS.WAITING);
    });

    // Room was created (private)
    const cleanRoomCreated = on("roomCreated", ({ roomId, symbol }) => {
      setMySymbol(symbol);
      setPrivateRoomId(roomId);
      setScreen(SCREENS.WAITING);
    });

    // Server-side error
    const cleanError = on("error", ({ message }) => {
      setErrorMsg(message);
      setTimeout(() => setErrorMsg(""), 4000);
    });

    return () => {
      cleanStart();
      cleanWaiting();
      cleanRoomCreated();
      cleanError();
    };
  }, [socket, on]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleFindGame = useCallback((playerName) => {
    setWaitingMode("random");
    setMySymbol(null);
    emit("joinRandomQueue", { playerName });
  }, [emit]);

  const handleCreateRoom = useCallback((playerName) => {
    setWaitingMode("private");
    setMySymbol("X"); // creator is always X
    emit("createRoom", { playerName });
  }, [emit]);

  const handleJoinRoom = useCallback((playerName, roomId) => {
    setWaitingMode("private");
    setMySymbol("O"); // joiner is always O
    emit("joinRoom", { roomId, playerName });
  }, [emit]);

  const handleGoHome = useCallback(() => {
    // If in queue, leave it
    if (screen === SCREENS.WAITING && waitingMode === "random") {
      emit("leaveQueue");
    }
    setScreen(SCREENS.HOME);
    setGameState(null);
    setMySymbol(null);
    setPrivateRoomId(null);
    setWaitingMode(null);
    setErrorMsg("");
  }, [screen, waitingMode, emit]);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="app-shell">
      {/* Global error banner */}
      {errorMsg && (
        <div className="global-error" role="alert">
          ⚠️ {errorMsg}
        </div>
      )}

      {screen === SCREENS.HOME && (
        <Home
          onFindGame={handleFindGame}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      )}

      {screen === SCREENS.WAITING && (
        <Waiting
          mode={waitingMode}
          roomId={privateRoomId}
          onCancel={handleGoHome}
        />
      )}

      {screen === SCREENS.GAME && gameState && mySymbol && (
        <Game
          socket={socket}
          emit={emit}
          on={on}
          off={off}
          initialState={gameState}
          mySymbol={mySymbol}
          onHome={handleGoHome}
        />
      )}
    </div>
  );
}
