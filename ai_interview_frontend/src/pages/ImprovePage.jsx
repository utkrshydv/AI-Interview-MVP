import { useState } from "react";
import ImprovementSuggestion from "../components/ImprovementSuggestion";
import { DEMO_JOB_DESCRIPTION } from "../data/demoJobDescription";
import { improveResume } from "../services/improveApi";
import { applySuggestionToProfile } from "../utils/profile";

const ImprovePage = ({
  profile,
  jobDescription,
  onJobDescriptionChange,
  onApplySuggestion,
}) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [applyNotice, setApplyNotice] = useState("");

  const handleDescriptionChange = (value) => {
    onJobDescriptionChange(value);
    if (result) {
      setResult(null);
      setApplyNotice("");
    }
  };

  const handleUseDemo = () => {
    onJobDescriptionChange(DEMO_JOB_DESCRIPTION);
    setResult(null);
    setApplyNotice("");
    setErrorMessage("");
  };

  const handleApplySuggestion = (suggestion) => {
    const nextProfile = applySuggestionToProfile(profile, suggestion);
    if (!nextProfile) {
      return false;
    }
    onApplySuggestion?.(nextProfile);
    setApplyNotice(
      "Rewrite applied to your profile. The preview and other tools will use the updated version."
    );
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
    try {
      const data = await improveResume({ profile, jobDescription });
      setResult(data);
    } catch (error) {
      setErrorMessage(
        error?.message || "Failed to generate resume suggestions."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Step 3 of 4 · Improve</p>
          <h1>Improve your resume</h1>
          <p className="hint">
            Suggestions quote text that exists in your profile and propose
            concrete rewrites using only facts already present. A job
            description is optional; when supplied, changes are prioritised for
            that role.
          </p>
        </div>
      </header>

      <form className="card" onSubmit={handleRun} noValidate>
        {errorMessage && (
          <p className="alert alert--error" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="field">
          <label>
            <span className="field__label">
              Job description (optional)
            </span>
            <textarea
              rows={6}
              value={jobDescription}
              onChange={(event) => handleDescriptionChange(event.target.value)}
              placeholder="Paste a job description to prioritise relevant improvements, or leave empty."
            />
          </label>
          <div className="field-meta">
            <span className="hint">{jobDescription.length} characters</span>
            <div className="button-row">
              <button
                type="button"
                className="btn btn--ghost btn--small"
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

        <button type="submit" className="btn btn--primary" disabled={loading}>
          {loading ? "Reviewing resume…" : "Improve resume"}
        </button>
      </form>

      {!result && !loading && (
        <div className="card empty-state">
          <h3>No suggestions yet</h3>
          <p className="hint">
            Run the improvement to see prioritised, section-specific edits.
            When a rewrite needs more information, the tool will ask rather
            than invent details.
          </p>
        </div>
      )}

      {result && (
        <div className="results">
          {applyNotice && (
            <p className="alert alert--success" role="status">
              {applyNotice}
            </p>
          )}

          <section className="card">
            <h2>Overview</h2>
            {result.summary ? (
              <p>{result.summary}</p>
            ) : (
              <p className="hint">No overview was returned.</p>
            )}
          </section>

          <section className="result-section">
            <h3>Suggestions</h3>
            {result.suggestions.length === 0 ? (
              <div className="card empty-state">
                <p className="hint">
                  No verifiable, grounded rewrites were suggested. Try adding
                  more detail to your profile.
                </p>
              </div>
            ) : (
              <div className="suggestion-list">
                {result.suggestions.map((suggestion, index) => (
                  <ImprovementSuggestion
                    key={`${suggestion.section}-${index}`}
                    suggestion={suggestion}
                    onApply={
                      onApplySuggestion ? handleApplySuggestion : undefined
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <p className="disclaimer">
            Suggestions are AI-generated advice, not facts. Review each rewrite
            before using it or applying it to your profile, and never add
            experience you do not have.
          </p>
        </div>
      )}
    </div>
  );
};

export default ImprovePage;
