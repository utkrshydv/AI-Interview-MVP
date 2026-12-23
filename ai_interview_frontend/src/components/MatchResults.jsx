const EVIDENCE_LABELS = {
  evidenced: "Evidenced in resume",
  partial: "Partially evidenced",
  not_found: "Not evidenced in your resume",
};

const KeywordGroup = ({ title, items, tone }) => (
  <div className={`keyword-group keyword-group--${tone}`}>
    <h4>
      {title} <span className="count-badge">{items.length}</span>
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

const MatchResults = ({ result }) => {
  if (!result) {
    return null;
  }

  return (
    <div className="results">
      <section className="score-card">
        <div className="score-card__value" aria-label="Match score">
          {result.score}
          <span>/100</span>
        </div>
        <div className="score-card__meta">
          <p className="score-card__label">{result.label} alignment</p>
          <p className="hint">
            Estimate of how well your resume evidences the job requirements.
            This is not an ATS score or a hiring probability.
          </p>
          <details className="rubric-details">
            <summary>How this score is calculated</summary>
            <p>
              Each requirement is rated evidenced (1.0), partially evidenced
              (0.5), or not found (0.0). Required requirements carry 70% of the
              weight and preferred requirements 30% when both exist. Labels:
              0–39 poor, 40–64 fair, 65–84 good, 85–100 strong.
            </p>
          </details>
        </div>
      </section>

      <section className="result-section">
        <h3>Requirement evidence</h3>
        {result.requirement_breakdown.length === 0 ? (
          <p className="hint">No requirements were identified in the job description.</p>
        ) : (
          <ul className="requirement-list">
            {result.requirement_breakdown.map((item, index) => (
              <li className="requirement-card" key={`${item.requirement}-${index}`}>
                <div className="requirement-card__header">
                  <strong>{item.requirement}</strong>
                  <div className="badge-row">
                    <span className={`badge badge--${item.category}`}>
                      {item.category}
                    </span>
                    <span className={`badge badge--${item.evidence_level}`}>
                      {EVIDENCE_LABELS[item.evidence_level]}
                    </span>
                  </div>
                </div>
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
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="result-section">
        <h3>Requirement summary</h3>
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

      <section className="result-section">
        <div className="three-column-grid">
          <div>
            <h3>Strengths</h3>
            {result.strengths.length > 0 ? (
              <ul className="plain-list">
                {result.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="hint">No strengths listed.</p>
            )}
          </div>
          <div>
            <h3>Gaps</h3>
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
          <div>
            <h3>Prioritised recommendations</h3>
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
    </div>
  );
};

export default MatchResults;
