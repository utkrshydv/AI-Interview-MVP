import { useState } from "react";
import MatchResults from "../components/MatchResults";
import { DEMO_JOB_DESCRIPTION } from "../data/demoJobDescription";
import { runMatch, runMultipleMatches } from "../services/matchApi";

const MAX_JOB_DESCRIPTIONS = 5;

const getRoleLabel = (description, index) => {
  const firstLine =
    (description || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean) || `Role ${index + 1}`;
  return firstLine.length > 70 ? `${firstLine.slice(0, 67)}…` : firstLine;
};

const MatchPage = ({ profile, jobDescription, onJobDescriptionChange }) => {
  const [result, setResult] = useState(null);
  const [multiResults, setMultiResults] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [extraDescriptions, setExtraDescriptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const clearResults = () => {
    setResult(null);
    setMultiResults(null);
    setSelectedIndex(0);
  };

  const handleDescriptionChange = (value) => {
    onJobDescriptionChange(value);
    clearResults();
  };

  const handleExtraChange = (index, value) => {
    setExtraDescriptions((current) =>
      current.map((description, entryIndex) =>
        entryIndex === index ? value : description
      )
    );
    clearResults();
  };

  const handleAddDescription = () => {
    if (1 + extraDescriptions.length >= MAX_JOB_DESCRIPTIONS) {
      return;
    }
    setExtraDescriptions((current) => [...current, ""]);
    clearResults();
  };

  const handleRemoveDescription = (index) => {
    setExtraDescriptions((current) =>
      current.filter((_, entryIndex) => entryIndex !== index)
    );
    clearResults();
  };

  const handleUseDemo = () => {
    onJobDescriptionChange(DEMO_JOB_DESCRIPTION);
    setExtraDescriptions([]);
    clearResults();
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

    const descriptions = [jobDescription, ...extraDescriptions]
      .map((description) => description.trim())
      .filter(Boolean);

    setLoading(true);
    setErrorMessage("");
    try {
      if (descriptions.length > 1) {
        const data = await runMultipleMatches({
          profile,
          jobDescriptions: descriptions,
        });
        setResult(null);
        setMultiResults(data.results || []);
        setSelectedIndex(0);
      } else {
        const data = await runMatch({ profile, jobDescription: descriptions[0] });
        setResult(data);
        setMultiResults(null);
      }
    } catch (error) {
      setErrorMessage(error?.message || "Failed to compare your resume.");
    } finally {
      setLoading(false);
    }
  };

  const comparableCount = [jobDescription, ...extraDescriptions].filter(
    (description) => description.trim()
  ).length;
  const selectedMatch = multiResults?.[selectedIndex] || multiResults?.[0] || null;
  const rankedResults = multiResults
    ? multiResults
        .map((match, index) => ({
          match,
          index,
          label: getRoleLabel(match.job_description, index),
        }))
        .sort(
          (left, right) =>
            right.match.score - left.match.score || left.index - right.index
        )
    : [];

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

        {extraDescriptions.map((description, index) => (
          <div className="field match-extra-field" key={index}>
            <label>
              <span className="field__label">
                Job description {index + 2}
              </span>
              <textarea
                rows={6}
                value={description}
                onChange={(event) =>
                  handleExtraChange(index, event.target.value)
                }
                placeholder="Paste another job description to compare…"
              />
            </label>
            <div className="field-meta">
              <span className="hint">{description.length} characters</span>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => handleRemoveDescription(index)}
                aria-label={`Remove job description ${index + 2}`}
              >
                Remove
              </button>
            </div>
          </div>
        ))}

        <div className="button-row match-actions">
          <button
            type="submit"
            className="btn btn--primary"
            disabled={loading || !jobDescription.trim()}
          >
            {loading
              ? "Comparing…"
              : comparableCount > 1
                ? `Compare ${comparableCount} jobs`
                : "Compare resume"}
          </button>
          {1 + extraDescriptions.length < MAX_JOB_DESCRIPTIONS && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={handleAddDescription}
            >
              Add another job description
            </button>
          )}
        </div>
        {extraDescriptions.length > 0 && (
          <p className="hint">
            Up to {MAX_JOB_DESCRIPTIONS} job descriptions can be compared at
            once. Blank additional fields are ignored.
          </p>
        )}
      </form>

      {!result && !multiResults && !loading && (
        <div className="card empty-state">
          <h3>No comparison yet</h3>
          <p className="hint">
            Paste a job description or load the sample one, then run the
            comparison to see requirement evidence, strengths, gaps and
            recommendations. Add up to {MAX_JOB_DESCRIPTIONS} job descriptions
            to compare them side by side.
          </p>
        </div>
      )}

      {result && <MatchResults result={result} />}

      {multiResults && multiResults.length > 0 && (
        <div className="results match-comparison">
          <section className="result-section">
            <h2>Job comparison</h2>
            <p className="hint">
              Ranked by alignment score. Select a role to inspect its
              requirement evidence in detail.
            </p>
            <div className="comparison-grid">
              {rankedResults.map(({ match, index, label }, rank) => (
                <button
                  type="button"
                  key={`${index}-${label}`}
                  className={`comparison-card ${
                    selectedIndex === index ? "is-selected" : ""
                  }`}
                  onClick={() => setSelectedIndex(index)}
                  aria-pressed={selectedIndex === index}
                  aria-label={`View details for ${label}`}
                >
                  <span className="comparison-card__rank">Rank {rank + 1}</span>
                  <span className="comparison-card__title">{label}</span>
                  <span className="comparison-card__score">
                    {match.score}
                    <small>/100</small>
                  </span>
                  <span className="comparison-card__label">{match.label}</span>
                  <span className="hint">
                    {match.matched_keywords.length} matched ·{" "}
                    {match.missing_keywords.length} not evidenced
                  </span>
                </button>
              ))}
            </div>

            {selectedMatch && (
              <div className="comparison-detail">
                <h3>
                  Details:{" "}
                  {getRoleLabel(
                    selectedMatch.job_description,
                    multiResults.indexOf(selectedMatch)
                  )}
                </h3>
                <MatchResults result={selectedMatch} />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default MatchPage;
