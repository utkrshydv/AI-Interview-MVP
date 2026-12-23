import { useState } from "react";
import MatchResults from "../components/MatchResults";
import { DEMO_JOB_DESCRIPTION } from "../data/demoJobDescription";
import { runMatch } from "../services/matchApi";

const MatchPage = ({ profile, jobDescription, onJobDescriptionChange }) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleDescriptionChange = (value) => {
    onJobDescriptionChange(value);
    if (result) {
      setResult(null);
    }
  };

  const handleUseDemo = () => {
    onJobDescriptionChange(DEMO_JOB_DESCRIPTION);
    setResult(null);
    setErrorMessage("");
  };

  const handleRun = async (event) => {
    event.preventDefault();
    if (!profile) {
      setErrorMessage("Please load a resume profile first.");
      return;
    }
    if (!jobDescription.trim()) {
      setErrorMessage("Please paste a job description first.");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    try {
      const data = await runMatch({ profile, jobDescription });
      setResult(data);
    } catch (error) {
      setErrorMessage(error?.message || "Failed to compare your resume.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Step 2 of 4 · Match</p>
          <h1>Compare your resume with a job description</h1>
          <p className="hint">
            Requirements are assessed against the evidence in your resume. A
            requirement that is &ldquo;not evidenced&rdquo; means your resume
            does not show it — it is not proof that you lack the skill.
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
            <span className="field__label">Job description</span>
            <textarea
              rows={9}
              value={jobDescription}
              onChange={(event) => handleDescriptionChange(event.target.value)}
              placeholder="Paste the job description here…"
            />
          </label>
          <div className="field-meta">
            <span className="hint">
              {jobDescription.length} characters
            </span>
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

        <button
          type="submit"
          className="btn btn--primary"
          disabled={loading || !jobDescription.trim()}
        >
          {loading ? "Comparing…" : "Compare resume"}
        </button>
      </form>

      {!result && !loading && (
        <div className="card empty-state">
          <h3>No comparison yet</h3>
          <p className="hint">
            Paste a job description or load the sample one, then run the
            comparison to see requirement evidence, strengths, gaps and
            recommendations.
          </p>
        </div>
      )}

      {result && <MatchResults result={result} />}
    </div>
  );
};

export default MatchPage;
