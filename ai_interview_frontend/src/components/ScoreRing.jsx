export const ScoreRing = ({
  score = 0,
  size = 96,
  strokeWidth = 8,
  tone = "brand",
  label,
  className = "",
}) => {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={`score-ring score-ring--${tone} ${className}`.trim()}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
      >
        <circle
          className="score-ring__track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <circle
          className="score-ring__value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="score-ring__center">
        <span
          className="score-ring__number"
          style={{ fontSize: size <= 56 ? "0.875rem" : "1.625rem" }}
        >
          {clamped}
        </span>
        {label && <span className="score-ring__caption">{label}</span>}
      </div>
    </div>
  );
};

export default ScoreRing;
