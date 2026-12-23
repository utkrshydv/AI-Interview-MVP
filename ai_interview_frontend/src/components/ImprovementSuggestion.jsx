import { useState } from "react";
import { copyToClipboard } from "../utils/clipboard";

const SECTION_LABELS = {
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  skills: "Skills",
};

const ImprovementSuggestion = ({ suggestion }) => {
  const [copyStatus, setCopyStatus] = useState("");
  const canCopy = Boolean(suggestion.after && suggestion.after.trim());

  const handleCopy = async () => {
    try {
      await copyToClipboard(suggestion.after);
      setCopyStatus("Copied");
    } catch (error) {
      setCopyStatus("Copy failed");
    }
    setTimeout(() => setCopyStatus(""), 2000);
  };

  return (
    <article className={`suggestion-card suggestion-card--${suggestion.priority}`}>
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

      {suggestion.before && (
        <div className="diff-block diff-block--before">
          <span className="diff-block__label">Before</span>
          <p>{suggestion.before}</p>
        </div>
      )}

      {suggestion.needs_user_input && (
        <div className="callout callout--warning">
          <strong>More information needed</strong>
          <p>
            {suggestion.follow_up_question ||
              "Add more detail to this section before it can be rewritten."}
          </p>
        </div>
      )}

      {suggestion.after && (
        <div className="diff-block diff-block--after">
          <span className="diff-block__label">Suggested rewrite</span>
          <p>{suggestion.after}</p>
          {canCopy && (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={handleCopy}
            >
              {copyStatus || "Copy rewrite"}
            </button>
          )}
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
