// components/Cell.jsx
// Single cell of the 3x3 board

export default function Cell({ value, index, onClick, isWinCell, disabled }) {
  const isEmpty = value === null;

  return (
    <button
      className={[
        "cell",
        value === "X" ? "cell-x" : "",
        value === "O" ? "cell-o" : "",
        isWinCell ? "cell-win" : "",
        isEmpty && !disabled ? "cell-empty" : "",
        disabled && isEmpty ? "cell-disabled" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={onClick}
      disabled={!isEmpty || disabled}
      aria-label={`Cell ${index + 1}: ${value || "empty"}`}
    >
      {value && (
        <span className="cell-symbol">
          {value === "X" ? "✕" : "○"}
        </span>
      )}
    </button>
  );
}
