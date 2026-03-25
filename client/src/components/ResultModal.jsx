// components/ResultModal.jsx
// Overlay shown when the game ends

export default function ResultModal({ winner, mySymbol, players, onRestart, onHome, restartRequested }) {
  const isWinner = winner === mySymbol;
  const isDraw = winner === "draw";

  const emoji = isDraw ? "🤝" : isWinner ? "🏆" : "💀";
  const headline = isDraw ? "It's a Draw!" : isWinner ? "You Win!" : "You Lose!";
  const subtitle = isDraw
    ? "Great game, both players played well!"
    : isWinner
    ? `Congratulations! ${players.find((p) => p.symbol === mySymbol)?.name || "You"} takes the win!`
    : `${players.find((p) => p.symbol === winner)?.name || "Opponent"} wins this round.`;

  return (
    <div className="modal-overlay">
      <div className={`modal-box ${isDraw ? "modal-draw" : isWinner ? "modal-win" : "modal-lose"}`}>
        <div className="modal-emoji">{emoji}</div>
        <h2 className="modal-headline">{headline}</h2>
        <p className="modal-subtitle">{subtitle}</p>

        {/* Scoreboard row */}
        <div className="modal-players">
          {players.map((p) => (
            <div
              key={p.symbol}
              className={`modal-player ${p.symbol === winner ? "modal-player-winner" : ""}`}
            >
              <span className={`modal-sym ${p.symbol === "X" ? "sym-x" : "sym-o"}`}>
                {p.symbol === "X" ? "✕" : "○"}
              </span>
              <span className="modal-pname">{p.name}</span>
              {p.symbol === winner && !isDraw && <span className="winner-badge">WINNER</span>}
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="modal-actions">
          {restartRequested ? (
            <p className="restart-pending">Opponent wants to play again…</p>
          ) : null}
          <button className="btn-primary" onClick={onRestart}>
            🔄 Play Again
          </button>
          <button className="btn-secondary" onClick={onHome}>
            🏠 Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
