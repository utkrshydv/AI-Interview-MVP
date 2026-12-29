import { CheckCircleIcon, RotateCcwIcon, SkipIcon } from "./Icons";

const normalizeQuestion = (text) => (text || "").trim().toLowerCase();

const isSkippedFeedback = (item, index, questionHistory) => {
  if (Array.isArray(questionHistory) && questionHistory.length > 0) {
    const target = normalizeQuestion(item?.question);
    const byText = questionHistory.find(
      (entry) => normalizeQuestion(entry?.question) === target
    );
    if (byText) {
      return byText.status === "skipped";
    }
    if (questionHistory[index]) {
      return questionHistory[index].status === "skipped";
    }
  }
  const summary = (item?.answer_summary || "").toLowerCase();
  return /\bskipped\b/.test(summary);
};

const EvaluationReport = ({
  report,
  questionHistory = [],
  loading = false,
  onRestart,
}) => {
  const fallbackText = "Loading…";
  const score = report?.score ?? fallbackText;
  const correctAnswers = report?.correct_answer ?? fallbackText;
  const feedbackPoints = report?.improvment_area || [];
  const questionFeedback = report?.question_feedback || [];
  const summary = report?.summary || "";
  const isWaiting = loading || !report;

  return (
    <div className="report-container">
      <header className="report-header-row">
        <div>
          <p className="eyebrow">Interview complete</p>
          <h1 className="report-header">Interview Report</h1>
        </div>
        <p className="disclaimer">
          Practice feedback only, not a measure of employability. Technical
          answers can vary. Sessions are temporary.
        </p>
      </header>

      <div className="report-metrics">
        <div className="report-metric">
          <h3>Overall score</h3>
          <div className={`card-value ${isWaiting ? "is-loading" : ""}`}>
            {score}
          </div>
        </div>
        <div className="report-metric">
          <h3>Strong answers</h3>
          <div className={`card-value ${isWaiting ? "is-loading" : ""}`}>
            {correctAnswers}
          </div>
        </div>
      </div>

      {summary && <p className="report-summary">{summary}</p>}

      {questionFeedback.length > 0 && (
        <section className="feedback-section">
          <h3>Question feedback</h3>
          <div className="question-feedback-list">
            {questionFeedback.map((item, index) => {
              const skipped = isSkippedFeedback(item, index, questionHistory);
              return (
                <article
                  className={`question-feedback-card ${
                    skipped ? "is-skipped" : "is-answered"
                  }`}
                  key={index}
                >
                  <span className="feedback-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="question-feedback-card__body">
                    <div className="question-feedback-card__head">
                      <h4>{item.question}</h4>
                      <span
                        className={`badge ${
                          skipped ? "badge--not_found" : "badge--evidenced"
                        }`}
                      >
                        {skipped ? (
                          <SkipIcon size={11} />
                        ) : (
                          <CheckCircleIcon size={11} />
                        )}
                        {skipped ? "Skipped" : "Answered"}
                      </span>
                    </div>
                    {item.answer_summary && (
                      <p className="hint">
                        <strong>Your answer:</strong> {item.answer_summary}
                      </p>
                    )}
                    {item.feedback && (
                      <p style={{ fontSize: "0.875rem", lineHeight: 1.5 }}>
                        <strong>Feedback:</strong> {item.feedback}
                      </p>
                    )}
                    {item.sampleAnswer && (
                      <div className="diff-block diff-block--after">
                        <span className="diff-block__label">Sample answer</span>
                        <p>{item.sampleAnswer}</p>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {!isWaiting && (
        <section className="feedback-section">
          <h3>Improvement notes</h3>
          <ul className="feedback-list">
            {Array.isArray(feedbackPoints) && feedbackPoints.length > 0 ? (
              feedbackPoints.map((point, index) => <li key={index}>{point}</li>)
            ) : (
              <li>No improvement points were returned.</li>
            )}
          </ul>
        </section>
      )}

      {onRestart && (
        <div>
          <button type="button" className="btn btn--primary" onClick={onRestart}>
            <RotateCcwIcon size={15} />
            Practice another interview
          </button>
        </div>
      )}
    </div>
  );
};

export default EvaluationReport;
