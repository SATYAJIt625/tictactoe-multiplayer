// pages/Home.jsx
// Landing page: enter name, choose game mode

import { useState } from "react";

export default function Home({ onFindGame, onCreateRoom, onJoinRoom }) {
  const [playerName, setPlayerName] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [activeTab, setActiveTab] = useState("random"); // "random" | "create" | "join"
  const [nameError, setNameError] = useState("");

  function validateName() {
    const name = playerName.trim();
    if (!name) {
      setNameError("Please enter your name first!");
      return null;
    }
    setNameError("");
    return name;
  }

  function handleFindGame() {
    const name = validateName();
    if (name) onFindGame(name);
  }

  function handleCreateRoom() {
    const name = validateName();
    if (name) onCreateRoom(name);
  }

  function handleJoinRoom() {
    const name = validateName();
    const roomId = joinRoomId.trim().toUpperCase();
    if (!name) return;
    if (!roomId) {
      setNameError("Please enter a Room ID!");
      return;
    }
    onJoinRoom(name, roomId);
  }

  return (
    <div className="home-page">
      {/* Hero */}
      <div className="hero">
        <div className="hero-symbols">
          <span className="hero-x">✕</span>
          <span className="hero-divider">⟡</span>
          <span className="hero-o">○</span>
        </div>
        <h1 className="hero-title">TIC TAC TOE</h1>
        <p className="hero-sub">Real-time multiplayer · Two players · One winner</p>
      </div>

      {/* Name input */}
      <div className="name-section">
        <label className="input-label">YOUR NAME</label>
        <input
          className={`name-input ${nameError ? "input-error" : ""}`}
          type="text"
          placeholder="Enter your name..."
          value={playerName}
          maxLength={20}
          onChange={(e) => {
            setPlayerName(e.target.value);
            if (nameError) setNameError("");
          }}
          onKeyDown={(e) => e.key === "Enter" && activeTab === "random" && handleFindGame()}
        />
        {nameError && <p className="error-msg">{nameError}</p>}
      </div>

      {/* Mode tabs */}
      <div className="mode-tabs">
        {[
          { id: "random", label: "⚡ Random Match" },
          { id: "create", label: "🏠 Create Room" },
          { id: "join", label: "🔗 Join Room" },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? "tab-active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="tab-content">
        {activeTab === "random" && (
          <div className="tab-panel">
            <p className="tab-desc">
              Get matched with a random player instantly. No waiting rooms, just jump in!
            </p>
            <button className="btn-primary" onClick={handleFindGame}>
              ⚡ Find Game
            </button>
          </div>
        )}

        {activeTab === "create" && (
          <div className="tab-panel">
            <p className="tab-desc">
              Create a private room and share the Room ID with a friend to play together.
            </p>
            <button className="btn-primary" onClick={handleCreateRoom}>
              🏠 Create Private Room
            </button>
          </div>
        )}

        {activeTab === "join" && (
          <div className="tab-panel">
            <p className="tab-desc">Enter the Room ID shared by your friend to join their game.</p>
            <input
              className="room-input"
              type="text"
              placeholder="Room ID (e.g. A3F9C2)"
              value={joinRoomId}
              maxLength={8}
              onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
            />
            <button className="btn-primary" onClick={handleJoinRoom}>
              🔗 Join Room
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <p className="footer-text">Built with React · Node.js · Socket.io</p>
    </div>
  );
}
