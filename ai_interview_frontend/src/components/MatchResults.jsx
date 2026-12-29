import { useMemo, useState } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
} from "./Icons";
import ScoreRing from "./ScoreRing";
import { copyToClipboard } from "../utils/clipboard";

const EVIDENCE_LABELS = {
  evidenced: "Evidenced in resume",
  partial: "Partially evidenced",
  not_found: "Not evidenced in your resume",
};

const EVIDENCE_SCORE = {
  evidenced: 1,
  partial: 0.5,
  not_found: 0,
};

const computeBreakdownBars = (requirements) => {
  if (!Array.isArray(requirements) || requirements.length === 0) {
    return [];
  }

  const pctFor = (items) => {
    if (items.length === 0) return null;
    const sum = items.reduce(
      (acc, item) => acc + (EVIDENCE_SCORE[item.evidence_level] ?? 0),
      0
    );
    return Math.round((sum / items.length) * 100);
  };

  const required = requirements.filter((item) => item.category === "required");
  const preferred = requirements.filter(
    (item) => item.category === "preferred"
  );
  const evidencedCount = requirements.filter(
    (item) => item.evidence_level === "evidenced"
  ).length;
  const partialCount = requirements.filter(
    (item) => item.evidence_level === "partial"
  ).length;

  const bars = [];
  const reqPct = pctFor(required);
  if (reqPct !== null) {
    bars.push({ label: "Required", value: reqPct, tone: "brand" });
  }
  const prefPct = pctFor(preferred);
  if (prefPct !== null) {
    bars.push({ label: "Preferred", value: prefPct, tone: "brand" });
  }
  bars.push({
    label: "Evidenced",
    value: Math.round((evidencedCount / requirements.length) * 100),
    tone: "evidenced",
  });
  bars.push({
    label: "Partial",
    value: Math.round((partialCount / requirements.length) * 100),
    tone: "partial",
  });
  return bars;
};

const KeywordGroup = ({ title, items, tone }) => (
  <div className={`keyword-group keyword-group--${tone}`}>
    <h4>
      <span>{title}</span>
      <span className="count-badge">{items.length}</span>
    </h4>
    {items.length === 0 ? (
      <p className="hint">None in this group.</p>
    ) : (
      <ul className="chip-list">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="chip">
            {item}
          </li>
        ))}
      </ul>
    )}
  </div>
);

const MatchResults = ({ result, roleTitle, onNavigate }) => {
  const [sectionTab, setSectionTab] = useState("all");
  const [copyStatus, setCopyStatus] = useState("");

  const breakdownBars = useMemo(
    () => computeBreakdownBars(result?.requirement_breakdown),
    [result]
  );

  const evidenceQuotes = useMemo(() => {
    if (!Array.isArray(result?.requirement_breakdown)) {
      return [];
    }
    const items = [];
    const seen = new Set();
    for (const req of result.requirement_breakdown) {
      if (!Array.isArray(req.resume_evidence)) continue;
      for (const quote of req.resume_evidence) {
        const cleaned = (quote || "").trim();
        if (!cleaned) continue;
        const key = cleaned.toLowerCase().replace(/\s+/g, " ");
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({
          quote: cleaned,
          category: req.category,
        });
        if (items.length >= 4) return items;
      }
    }
    return items;
  }, [result]);

  if (!result) {
    return null;
  }

  const handleCopySummary = async () => {
    const lines = [
      roleTitle ? `Role: ${roleTitle}` : null,
      `Match score: ${result.score}/100 (${result.label} alignment)`,
      `Matched: ${(result.matched_keywords || []).join(", ") || "None"}`,
      `Not evidenced: ${(result.missing_keywords || []).join(", ") || "None"}`,
    ].filter(Boolean);

    try {
      await copyToClipboard(lines.join("\n"));
      setCopyStatus("Copied");
    } catch (error) {
      setCopyStatus("Copy failed");
    }
    window.setTimeout(() => setCopyStatus(""), 2000);
  };

  const showRequirements = sectionTab === "all" || sectionTab === "requirements";
  const showKeywords = sectionTab === "all" || sectionTab === "keywords";
  const showSummary = sectionTab === "all" || sectionTab === "summary";

  return (
    <div className="results">
      <div className="match-detail-header">
        <div>
          {roleTitle && <h3>{roleTitle}</h3>}
          <p className="match-detail-subtitle">
            {result.label} alignment ·{" "}
            <span className="tabular">
              {result.matched_keywords.length} matched ·{" "}
              {result.partially_matched_keywords.length} partial ·{" "}
              {result.missing_keywords.length} not evidenced
            </span>
          </p>
        </div>
        <div className="button-row">
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={handleCopySummary}
          >
            <CopyIcon size={13} />
            {copyStatus || "Copy summary"}
          </button>
          {onNavigate && (
            <button
              type="button"
              className="btn btn--primary btn--small"
              onClick={() => onNavigate("improve")}
            >
              Improve resume
            </button>
          )}
        </div>
      </div>

      <div className="match-overview-grid">
        <div className="match-overview-main">
          <section className="score-panel">
            <div className="score-panel__top">
              <div aria-label="Match score">
                <ScoreRing
                  score={result.score}
                  size={108}
                  strokeWidth={9}
                  tone={result.label}
                  label="/100"
                />
              </div>

              <div className="score-panel__bars">
                {breakdownBars.length > 0 ? (
                  breakdownBars.map((bar) => (
                    <div className="metric-bar-row" key={bar.label}>
                      <span className="metric-bar-row__label">{bar.label}</span>
                      <div className="metric-bar-row__track">
                        <div
                          className={`metric-bar-row__fill metric-bar-row__fill--${bar.tone}`}
                          style={{ width: `${bar.value}%` }}
                        />
                      </div>
                      <span className="metric-bar-row__val">{bar.value}%</span>
                    </div>
                  ))
                ) : (
                  <p className="hint">
                    No requirement breakdown returned for this job description.
                  </p>
                )}
              </div>
            </div>

            <div className="score-panel__foot">
              <p className="hint">
                How well your resume evidences the role. This is not an ATS
                score or a hiring probability.
              </p>
              <details className="rubric-details">
                <summary>How this score is calculated</summary>
                <p>
                  Each requirement is rated evidenced (1.0), partially evidenced
                  (0.5), or not found (0.0). Required requirements carry 70% of
                  the weight and preferred requirements 30% when both exist.
                  Labels: 0–39 poor, 40–64 fair, 65–84 good, 85–100 strong.
                </p>
              </details>
            </div>
          </section>

          {result.strengths.length > 0 && (
            <div className="side-panel-block">
              <h4>Strengths for this role</h4>
              <ul className="strengths-list">
                {result.strengths.map((item, index) => (
                  <li key={index}>
                    <CheckIcon size={15} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="match-side-column">
          {onNavigate && (
            <div className="side-panel-block">
              <h4>Recommended actions</h4>
              <div className="action-list">
                <button
                  type="button"
                  className="action-row-btn"
                  onClick={() => onNavigate("improve")}
                >
                  <span>Rewrite resume for this role</span>
                  <ArrowRightIcon size={14} />
                </button>
                <button
                  type="button"
                  className="action-row-btn"
                  onClick={() => onNavigate("interview")}
                >
                  <span>Practice interview</span>
                  <ArrowRightIcon size={14} />
                </button>
                <button
                  type="button"
                  className="action-row-btn"
                  onClick={() => onNavigate("preview")}
                >
                  <span>Open resume preview</span>
                  <ArrowRightIcon size={14} />
                </button>
              </div>
            </div>
          )}

          <div className="side-panel-block">
            <h4>Evidence viewer</h4>
            <div className="evidence-viewer">
              {evidenceQuotes.length > 0 ? (
                evidenceQuotes.map((item, index) => (
                  <p className="evidence-quote" key={index}>
                    “{item.quote}”
                    <span className="evidence-quote__tag">
                      {item.category}
                    </span>
                  </p>
                ))
              ) : (
                <p className="hint">
                  No direct quotes were returned for this role.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>

      <div
        className="section-tabs"
        role="tablist"
        aria-label="Match result sections"
      >
        {[
          { id: "all", label: "All sections" },
          {
            id: "requirements",
            label: `Requirements (${result.requirement_breakdown.length})`,
          },
          { id: "keywords", label: "Keyword coverage" },
          { id: "summary", label: "Gaps & recommendations" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={sectionTab === tab.id}
            className={`section-tab-pill ${
              sectionTab === tab.id ? "is-active" : ""
            }`}
            onClick={() => setSectionTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div key={sectionTab} className="view-transition match-sections-stack">
        {showRequirements && (
          <section className="result-section">
          <h3>Requirement evidence</h3>
          {result.requirement_breakdown.length === 0 ? (
            <p className="hint">No requirements identified.</p>
          ) : (
            <ul className="requirement-list">
              {result.requirement_breakdown.map((item, index) => (
                <li
                  className="requirement-card"
                  key={`${item.requirement}-${index}`}
                >
                  <details open={index < 4}>
                    <summary className="requirement-card__summary">
                      <strong>{item.requirement}</strong>
                      <div className="badge-row">
                        <span className={`badge badge--${item.category}`}>
                          {item.category}
                        </span>
                        <span className={`badge badge--${item.evidence_level}`}>
                          {EVIDENCE_LABELS[item.evidence_level]}
                        </span>
                        <ChevronDownIcon size={14} />
                      </div>
                    </summary>
                    <div className="requirement-card__body">
                      {item.resume_evidence.length > 0 && (
                        <ul className="evidence-list">
                          {item.resume_evidence.map((quote, quoteIndex) => (
                            <li key={quoteIndex}>“{quote}”</li>
                          ))}
                        </ul>
                      )}
                      {item.explanation && (
                        <p className="requirement-card__explanation">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {showKeywords && (
        <section className="result-section">
          <h3>Keywords</h3>
          <div className="keyword-grid">
            <KeywordGroup
              title="Matched"
              items={result.matched_keywords}
              tone="matched"
            />
            <KeywordGroup
              title="Partially matched"
              items={result.partially_matched_keywords}
              tone="partial"
            />
            <KeywordGroup
              title="Not evidenced in your resume"
              items={result.missing_keywords}
              tone="missing"
            />
          </div>
        </section>
      )}

      {showSummary && (
        <section className="result-section">
          <h3>Gaps &amp; recommendations</h3>
          <div className="two-column-grid">
            <div className="summary-col-card">
              <h4>Gaps</h4>
              {result.gaps.length > 0 ? (
                <ul className="plain-list">
                  {result.gaps.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="hint">No gaps listed.</p>
              )}
            </div>
            <div className="summary-col-card">
              <h4>Recommendations</h4>
              {result.tips.length > 0 ? (
                <ul className="plain-list">
                  {result.tips.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="hint">No recommendations listed.</p>
              )}
            </div>
          </div>
        </section>
        )}
      </div>
    </div>
  );
};

export default MatchResults;
