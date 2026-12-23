const EvaluationReport = ({ report, onRestart }) => {
  const score = report?.score ?? "N/A";
  const correctAnswers = report?.correct_answer ?? "N/A";
  const feedbackPoints = report?.improvment_area || [];
  const questionFeedback = report?.question_feedback || [];
  const summary = report?.summary || "";

  return (
    <div className="report-container">
      <h1 className="report-header">Interview Report</h1>
      <p className="disclaimer">
        This report is practice feedback only and is not a measure of
        employability. Technical questions can have multiple valid answers.
      </p>

      <div className="report-cards">
        <div className="report-card">
          <h3>Overall Practice Score</h3>
          <div className="card-value">{score}</div>
        </div>
        <div className="report-card">
          <h3>Strong Answers</h3>
          <div className="card-value">{correctAnswers}</div>
        </div>
      </div>

      {summary && <p className="report-summary">{summary}</p>}

      {questionFeedback.length > 0 && (
        <div className="feedback-section">
          <h3>Question-by-question feedback</h3>
          <div className="question-feedback-list">
            {questionFeedback.map((item, index) => (
              <article className="question-feedback-card" key={index}>
                <h4>{item.question}</h4>
                {item.answer_summary && (
                  <p className="hint">
                    <strong>Your answer:</strong> {item.answer_summary}
                  </p>
                )}
                {item.feedback && (
                  <p>
                    <strong>Feedback:</strong> {item.feedback}
                  </p>
                )}
                {item.sampleAnswer && (
                  <div className="diff-block diff-block--after">
                    <span className="diff-block__label">
                      Sample strong answer
                    </span>
                    <p>{item.sampleAnswer}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="feedback-section">
        <h3>Detailed Feedback</h3>
        <ul className="feedback-list">
          {Array.isArray(feedbackPoints) && feedbackPoints.length > 0 ? (
            feedbackPoints.map((point, index) => <li key={index}>{point}</li>)
          ) : (
            <li>No improvement points were returned.</li>
          )}
        </ul>
      </div>

      {onRestart && (
        <div className="report-actions">
          <button type="button" className="btn btn--primary" onClick={onRestart}>
            Practice another interview
          </button>
        </div>
      )}
    </div>
  );
};

export default EvaluationReport;
