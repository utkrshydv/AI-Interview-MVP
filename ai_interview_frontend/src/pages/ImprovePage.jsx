import { useMemo, useState } from "react";
import { CheckCircleIcon, SparklesIcon } from "../components/Icons";
import ImprovementSuggestion from "../components/ImprovementSuggestion";
import { DEMO_JOB_DESCRIPTION } from "../data/demoJobDescription";
import { improveResume } from "../services/improveApi";
import { applySuggestionToProfile } from "../utils/profile";

const SECTION_LABELS = {
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  skills: "Skills",
};

const ImprovePage = ({
  profile,
  jobDescription,
  onJobDescriptionChange,
  onApplySuggestion,
}) => {
  const [result, setResult] = useState(null);
  const [appliedKeys, setAppliedKeys] = useState(() => new Set());
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [applyNotice, setApplyNotice] = useState("");

  const handleDescriptionChange = (value) => {
    onJobDescriptionChange(value);
    if (result) {
      setResult(null);
      setAppliedKeys(new Set());
      setApplyNotice("");
    }
  };

  const handleUseDemo = () => {
    onJobDescriptionChange(DEMO_JOB_DESCRIPTION);
    setResult(null);
    setAppliedKeys(new Set());
    setApplyNotice("");
    setErrorMessage("");
  };

  const handleApplySuggestion = (suggestion, key) => {
    const nextProfile = applySuggestionToProfile(profile, suggestion);
    if (!nextProfile) {
      return false;
    }
    onApplySuggestion?.(nextProfile);
    setAppliedKeys((current) => {
      const next = new Set(current);
      next.add(key);
      return next;
    });
    setApplyNotice("Rewrite applied to your profile.");
    return true;
  };

  const handleRun = async (event) => {
    event.preventDefault();
    if (!profile) {
      setErrorMessage("Please load a resume profile first.");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    setApplyNotice("");
    try {
      const data = await improveResume({ profile, jobDescription });
      setResult(data);
      setAppliedKeys(new Set());
    } catch (error) {
      setErrorMessage(
        error?.message || "Failed to generate resume suggestions."
      );
    } finally {
      setLoading(false);
    }
  };

  const sectionCounts = useMemo(() => {
    const counts = {};
    for (const item of result?.suggestions || []) {
      counts[item.section] = (counts[item.section] || 0) + 1;
    }
    return Object.entries(counts);
  }, [result]);

  const totalCount = result?.suggestions?.length || 0;
  const appliedCount = appliedKeys.size;
  const remainingCount = Math.max(0, totalCount - appliedCount);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">03 / Improve</p>
          <h1>Improve your resume</h1>
          <p className="hint">
            Get grounded, section-wise suggestions based only on facts already
            in your profile. Add a job description to prioritize that role.
          </p>
        </div>
      </header>

      <form className="card match-input-card" onSubmit={handleRun} noValidate>
        {errorMessage && (
          <p className="alert alert--error" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="field">
          <label htmlFor="improve-job-description">
            <span className="field__label">Job description (optional)</span>
          </label>
          <textarea
            id="improve-job-description"
            name="improve_job_description"
            className="auto-grow-textarea"
            rows={7}
            value={jobDescription}
            onChange={(event) => handleDescriptionChange(event.target.value)}
            placeholder="Paste a job description (optional)…"
          />
          <div className="field-meta">
            <span className="hint tabular">
              {jobDescription.length} characters
            </span>
            <div className="button-row">
              <button
                type="button"
                className="btn btn--link btn--small"
                onClick={handleUseDemo}
              >
                Use sample job description
              </button>
              {jobDescription && (
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={() => handleDescriptionChange("")}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <button type="submit" className="btn btn--primary" disabled={loading}>
            <SparklesIcon size={15} />
            {loading ? "Reviewing resume…" : "Improve resume"}
          </button>
        </div>
      </form>

      {!result && !loading && (
        <div className="empty-state">
          <span className="empty-state__icon">
            <SparklesIcon size={18} />
          </span>
          <h3>No suggestions yet</h3>
          <p className="hint">
            Run the improvement to see grounded, section-specific edits you can
            copy or apply directly to your profile.
          </p>
        </div>
      )}

      {result && (
        <div className="improve-layout">
          <div className="results">
            {applyNotice && (
              <p className="alert alert--success" role="status">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <CheckCircleIcon size={15} />
                  {applyNotice}
                </span>
              </p>
            )}

            <section className="card">
              <p className="eyebrow">Overview</p>
              {result.summary ? (
                <p style={{ fontSize: "0.9375rem", lineHeight: 1.6 }}>
                  {result.summary}
                </p>
              ) : (
                <p className="hint">No overview was returned.</p>
              )}
            </section>

            <section className="result-section">
              <h3>Suggestions</h3>
              {result.suggestions.length === 0 ? (
                <div className="empty-state">
                  <p className="hint">
                    No grounded rewrites were suggested. Add more detail to your
                    profile.
                  </p>
                </div>
              ) : (
                <div className="suggestion-list">
                  {result.suggestions.map((suggestion, index) => {
                    const key = `${suggestion.section}-${index}`;
                    return (
                      <ImprovementSuggestion
                        key={key}
                        suggestion={suggestion}
                        onApply={
                          onApplySuggestion
                            ? (item) => handleApplySuggestion(item, key)
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              )}
            </section>

            <p className="disclaimer">
              AI suggestions may need review. Never claim experience you do not
              have.
            </p>
          </div>

          <aside className="improve-sidebar" aria-label="Suggestion summary">
            <div className="card">
              <p className="eyebrow">Summary</p>
              <div className="improve-stat-grid" style={{ marginTop: 10 }}>
                <div className="stat-tile">
                  <div className="stat-tile__value">{totalCount}</div>
                  <div className="stat-tile__label">Total</div>
                </div>
                <div className="stat-tile">
                  <div className="stat-tile__value">{appliedCount}</div>
                  <div className="stat-tile__label">Applied</div>
                </div>
                <div className="stat-tile">
                  <div className="stat-tile__value">{remainingCount}</div>
                  <div className="stat-tile__label">Remaining</div>
                </div>
              </div>

              {sectionCounts.length > 0 && (
                <div className="subsection" style={{ marginTop: 14 }}>
                  <h4>By section</h4>
                  <ul className="section-breakdown-list">
                    {sectionCounts.map(([section, count]) => (
                      <li key={section}>
                        <span>{SECTION_LABELS[section] || section}</span>
                        <span className="count-pill">{count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default ImprovePage;
