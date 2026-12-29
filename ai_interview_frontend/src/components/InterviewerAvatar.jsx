/**
 * Lightweight, pure-CSS/SVG animated interviewer orb.
 * States: "speaking" | "listening" | "transcribing" | "ready"
 */
const InterviewerAvatar = ({ state = "ready", size = "md" }) => {
  const label =
    state === "speaking"
      ? "Interviewer is speaking"
      : state === "listening"
        ? "Microphone is listening"
        : state === "transcribing"
          ? "Transcribing your answer"
          : "Interviewer is ready";

  return (
    <div
      className={`interviewer-orb interviewer-orb--${state} interviewer-orb--${size}`}
      role="img"
      aria-label={label}
    >
      <span className="interviewer-orb__ring interviewer-orb__ring--outer" aria-hidden="true" />
      <span className="interviewer-orb__ring interviewer-orb__ring--inner" aria-hidden="true" />
      <span className="interviewer-orb__core" aria-hidden="true">
        <span className="eq-bars">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </span>
    </div>
  );
};

export default InterviewerAvatar;
