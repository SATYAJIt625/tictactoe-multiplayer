// pages/Waiting.jsx
// Shown while: (a) in random queue, or (b) waiting for friend to join private room

import { useEffect, useState } from "react";

export default function Waiting({ mode, roomId, onCancel }) {
  const [dots, setDots] = useState(".");
  const [elapsed, setElapsed] = useState(0);

  // Animate the "..." dots
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "." : d + "."));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Count how long they've been waiting
  useEffect(() => {
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  function copyRoomId() {
    navigator.clipboard.writeText(roomId).catch(() => {});
  }

  const minutes = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const seconds = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="waiting-page">
      {/* Spinner */}
      <div className="spinner-wrap">
        <div className="spinner">
          <span className="spin-x">✕</span>
          <span className="spin-o">○</span>
        </div>
      </div>

      <h2 className="waiting-title">
        {mode === "random" ? "Finding an opponent" : "Waiting for your friend"}
        {dots}
      </h2>

      <p className="waiting-timer">
        ⏱ {minutes}:{seconds}
      </p>

      {/* Private room: show the Room ID to share */}
      {mode === "private" && roomId && (
        <div className="room-share-box">
          <p className="share-label">Share this Room ID with your friend</p>
          <div className="room-id-display">
            <span className="room-id-text">{roomId}</span>
            <button className="copy-btn" onClick={copyRoomId} title="Copy to clipboard">
              📋
            </button>
          </div>
          <p className="share-hint">Ask them to select "Join Room" and enter this ID</p>
        </div>
      )}

      {mode === "random" && (
        <p className="waiting-hint">
          You'll be matched with the next available player automatically.
        </p>
      )}

      <button className="btn-cancel" onClick={onCancel}>
        ✕ Cancel
      </button>
    </div>
  );
}
