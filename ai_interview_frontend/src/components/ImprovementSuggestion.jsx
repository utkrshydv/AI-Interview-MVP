import { useState } from "react";
import { AlertTriangleIcon, CheckIcon, CopyIcon } from "./Icons";
import { copyToClipboard } from "../utils/clipboard";

const SECTION_LABELS = {
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  skills: "Skills",
};

const ImprovementSuggestion = ({ suggestion, onApply }) => {
  const [copyStatus, setCopyStatus] = useState("");
  const [applyStatus, setApplyStatus] = useState("");
  const canCopy = Boolean(suggestion.after && suggestion.after.trim());
  const canApply = Boolean(
    onApply &&
      !suggestion.needs_user_input &&
      suggestion.before?.trim() &&
      suggestion.after?.trim()
  );

  const handleCopy = async () => {
    try {
      await copyToClipboard(suggestion.after);
      setCopyStatus("Copied");
    } catch (error) {
      setCopyStatus("Copy failed");
    }
    setTimeout(() => setCopyStatus(""), 2000);
  };

  const handleApply = () => {
    if (!canApply) {
      return;
    }
    const applied = onApply(suggestion);
    setApplyStatus(applied ? "applied" : "failed");
  };

  const hasDiffPair = Boolean(suggestion.before && suggestion.after);

  return (
    <article
      className={`suggestion-card suggestion-card--${suggestion.priority}`}
    >
      <header className="suggestion-card__header">
        <div className="badge-row">
          <span className="badge badge--section">
            {SECTION_LABELS[suggestion.section] || suggestion.section}
          </span>
          <span className={`badge badge--priority-${suggestion.priority}`}>
            {suggestion.priority} priority
          </span>
        </div>
      </header>

      {suggestion.issue && (
        <p className="suggestion-card__issue">
          <strong>Issue:</strong> {suggestion.issue}
        </p>
      )}

      {(suggestion.before || suggestion.after) && (
        <div className={`diff-grid ${hasDiffPair ? "" : "diff-grid--single"}`}>
          {suggestion.before && (
            <div className="diff-block diff-block--before">
              <span className="diff-block__label">Before</span>
              <p>{suggestion.before}</p>
            </div>
          )}

          {suggestion.after && (
            <div className="diff-block diff-block--after">
              <span className="diff-block__label">Suggested rewrite</span>
              <p>{suggestion.after}</p>
              <div className="button-row">
                {canCopy && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--small"
                    onClick={handleCopy}
                  >
                    <CopyIcon size={13} />
                    {copyStatus || "Copy rewrite"}
                  </button>
                )}
                {canApply && (
                  <button
                    type="button"
                    className="btn btn--primary btn--small"
                    onClick={handleApply}
                    disabled={applyStatus === "applied"}
                  >
                    {applyStatus === "applied" && <CheckIcon size={13} />}
                    {applyStatus === "applied"
                      ? "Applied to profile"
                      : "Apply to profile"}
                  </button>
                )}
              </div>
              {applyStatus === "failed" && (
                <p className="hint" role="status">
                  Could not apply this automatically. Copy the rewrite and paste
                  it into your profile instead.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {suggestion.needs_user_input && (
        <div className="callout callout--warning">
          <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <AlertTriangleIcon size={14} />
            More information needed
          </strong>
          <p>
            {suggestion.follow_up_question ||
              "Add more detail to this section before it can be rewritten."}
          </p>
        </div>
      )}

      {suggestion.explanation && (
        <p className="suggestion-card__explanation">
          <strong>Why:</strong> {suggestion.explanation}
        </p>
      )}
    </article>
  );
};

export default ImprovementSuggestion;
