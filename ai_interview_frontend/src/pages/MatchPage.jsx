import { useState } from "react";
import {
  InfoIcon,
  PlusIcon,
  TargetIcon,
  TrashIcon,
} from "../components/Icons";
import MatchResults from "../components/MatchResults";
import ScoreRing from "../components/ScoreRing";
import { DEMO_JOB_DESCRIPTION } from "../data/demoJobDescription";
import { runMatch, runMultipleMatches } from "../services/matchApi";

const MAX_JOB_DESCRIPTIONS = 5;

const getRoleLabel = (description, index) => {
  const firstLine =
    (description || "")
      .split(/\r?\n/)
      .map((line) => line.replace(/^[#*\-\s]+/, "").trim())
      .find(Boolean) || `Role ${index + 1}`;
  return firstLine.length > 70 ? `${firstLine.slice(0, 67)}…` : firstLine;
};

const MatchPage = ({
  profile,
  jobDescription,
  onJobDescriptionChange,
  onNavigate,
}) => {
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
        const data = await runMatch({
          profile,
          jobDescription: descriptions[0],
        });
        setResult(data);
        setMultiResults(null);
      }
    } catch (error) {
      setErrorMessage(error?.message || "Failed to compare your resume.");
    } finally {
      setLoading(false);
    }
  };

  const handleNavigateWithJd = (target, jdText) => {
    if (jdText && jdText !== jobDescription) {
      onJobDescriptionChange(jdText);
    }
    onNavigate?.(target);
  };

  const comparableCount = [jobDescription, ...extraDescriptions].filter(
    (description) => description.trim()
  ).length;
  const selectedMatch =
    multiResults?.[selectedIndex] || multiResults?.[0] || null;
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
          <p className="eyebrow">02 / Match</p>
          <h1>Compare your resume</h1>
          <p className="hint">
            Compare your profile against one or more job descriptions and see
            how well existing experience supports each requirement.
          </p>
        </div>
        <span className="badge badge--section">
          <InfoIcon size={13} />
          Evidence alignment, not an ATS score
        </span>
      </header>

      <form className="card match-input-card" onSubmit={handleRun} noValidate>
        {errorMessage && (
          <p className="alert alert--error" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="field">
          <label htmlFor="match-job-description">
            <span className="field__label">Job description</span>
          </label>
          <textarea
            id="match-job-description"
            name="job_description"
            className="auto-grow-textarea"
            rows={8}
            value={jobDescription}
            onChange={(event) => handleDescriptionChange(event.target.value)}
            placeholder="Paste the job description…"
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

        {extraDescriptions.map((description, index) => (
          <div className="field match-extra-field" key={index}>
            <label>
              <span className="field__label">Job description {index + 2}</span>
              <textarea
                rows={4}
                value={description}
                onChange={(event) =>
                  handleExtraChange(index, event.target.value)
                }
                placeholder="Paste another job description…"
              />
            </label>
            <div className="field-meta">
              <span className="hint tabular">
                {description.length} characters
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--small btn--danger-text"
                onClick={() => handleRemoveDescription(index)}
                aria-label={`Remove job description ${index + 2}`}
              >
                <TrashIcon size={13} />
                Remove
              </button>
            </div>
          </div>
        ))}

        <div className="field-meta">
          <div className="button-row">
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
                className="btn btn--secondary"
                onClick={handleAddDescription}
              >
                <PlusIcon size={14} />
                Add another job description
              </button>
            )}
          </div>
          {extraDescriptions.length > 0 && (
            <span className="hint">
              Up to {MAX_JOB_DESCRIPTIONS} roles. Blank fields are ignored.
            </span>
          )}
        </div>
      </form>

      {!result && !multiResults && !loading && (
        <div className="empty-state">
          <span className="empty-state__icon">
            <TargetIcon size={18} />
          </span>
          <h3>No comparison yet</h3>
          <p className="hint">
            Paste a job description or load the sample one to see requirement
            evidence, score breakdown, and gaps.
          </p>
        </div>
      )}

      {result && (
        <section className="match-dashboard-shell">
          <div className="match-dashboard-bar">
            <h2>Match analysis</h2>
            <span className="match-dashboard-bar__meta">
              <span className="badge badge--section">Single role</span>
              Evidence breakdown
            </span>
          </div>
          <div className="match-detail-pane">
            <MatchResults
              result={result}
              roleTitle={getRoleLabel(jobDescription, 0)}
              onNavigate={
                onNavigate
                  ? (target) => handleNavigateWithJd(target, jobDescription)
                  : undefined
              }
            />
          </div>
        </section>
      )}

      {multiResults && multiResults.length > 0 && (
        <section className="match-dashboard-shell">
          <div className="match-dashboard-bar">
            <h2>Job comparison</h2>
            <span className="match-dashboard-bar__meta">
              <span className="badge badge--section">
                {multiResults.length} roles ranked
              </span>
              Select a role to inspect evidence
            </span>
          </div>

          <div className="match-split">
            <aside className="match-rank-pane" aria-label="Ranked jobs">
              <div className="match-rank-pane__head">
                <span>Ranked by alignment</span>
                <span className="tabular">{rankedResults.length} roles</span>
              </div>

              {rankedResults.map(({ match, index, label }, rank) => {
                const topKeywords = [
                  ...(match.matched_keywords || []),
                  ...(match.partially_matched_keywords || []),
                ].slice(0, 3);
                return (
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
                    <div className="comparison-card__top">
                      <ScoreRing
                        score={match.score}
                        size={48}
                        strokeWidth={4.5}
                        tone={match.label}
                      />
                      <div className="comparison-card__info">
                        <span className="comparison-card__rank">
                          Rank {rank + 1} · {match.label}
                        </span>
                        <span className="comparison-card__title">{label}</span>
                        <span className="comparison-card__meta tabular">
                          {match.matched_keywords.length} matched ·{" "}
                          {match.missing_keywords.length} not evidenced
                        </span>
                      </div>
                    </div>
                    {topKeywords.length > 0 && (
                      <div className="comparison-card__chips">
                        {topKeywords.map((kw, kwIndex) => (
                          <span
                            className="comparison-card__chip"
                            key={`${kw}-${kwIndex}`}
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </aside>

            <div className="match-detail-pane">
              {selectedMatch && (
                <MatchResults
                  result={selectedMatch}
                  roleTitle={getRoleLabel(
                    selectedMatch.job_description,
                    selectedIndex
                  )}
                  onNavigate={
                    onNavigate
                      ? (target) =>
                          handleNavigateWithJd(
                            target,
                            selectedMatch.job_description
                          )
                      : undefined
                  }
                />
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default MatchPage;
