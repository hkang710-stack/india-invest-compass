export default function ScoreBar({ label, score, hint }: { label: string; score: number; hint?: string }) {
  return (
    <div className={hint ? "bar has-hint" : "bar"} tabIndex={hint ? 0 : undefined}>
      <span className="bar-label">{label}</span>
      <span className="bar-track" aria-hidden="true">
        <span className="bar-fill" style={{ width: `${score}%` }} />
      </span>
      <span className="bar-value">{score}</span>
      {hint && (
        <span className="bar-hint" role="tooltip">
          {hint}
        </span>
      )}
    </div>
  );
}
