import speakingAnimation from "../assets/images/speaking.gif";
import listeningAnimation from "../assets/images/listening.gif";
import { INTERVIEW_STAGE } from "../utils/constants";

const LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-IN", label: "English (India)" },
  { value: "es-ES", label: "Spanish (Spain)" },
  { value: "fr-FR", label: "French (France)" },
  { value: "de-DE", label: "German (Germany)" },
  { value: "hi-IN", label: "Hindi (India)" },
];

const InterviewStage = ({
  stage,
  question,
  answerText,
  onAnswerChange,
  onSubmitAnswer,
  onSkipQuestion,
  onEndInterview,
  onRetry,
  mode,
  onModeChange,
  speechSupported,
  isListening,
  interimTranscript,
  recognitionError,
  language,
  onLanguageChange,
  autoSubmitOnSilence,
  onAutoSubmitChange,
  submitting,
}) => {
  const isQuestionSpeaking = stage === INTERVIEW_STAGE.ASKING;
  const isAnswering = stage === INTERVIEW_STAGE.LISTENING;

  return (
    <div className="interview-stage">
      <div className="interview-stage__top">
        <div className="avatar-card">
          <h2>AI Interviewer</h2>
          <div
            className={`avatar-frame ${
              isQuestionSpeaking ? "avatar-frame--active" : ""
            }`}
          >
            {isQuestionSpeaking ? (
              <img src={speakingAnimation} alt="AI interviewer is speaking" />
            ) : (
              <span>Question ready</span>
            )}
          </div>
        </div>

        <div className="avatar-card avatar-card--question">
          <h2>Question</h2>
          <p className="question-text" aria-live="polite">
            {question || "Preparing your question…"}
          </p>
          <p className="hint">
            {isQuestionSpeaking
              ? "The question is being spoken aloud."
              : isListening
              ? "The microphone is listening for your answer."
              : "Review your answer before submitting."}
          </p>
        </div>
      </div>

      <div className="answer-panel card">
        <div className="answer-panel__toolbar">
          <div className="segmented-control" role="group" aria-label="Answer mode">
            <button
              type="button"
              className={mode === "speech" ? "is-active" : ""}
              aria-pressed={mode === "speech"}
              onClick={() => onModeChange("speech")}
            >
              Speak answer
            </button>
            <button
              type="button"
              className={mode === "typed" ? "is-active" : ""}
              aria-pressed={mode === "typed"}
              onClick={() => onModeChange("typed")}
            >
              Type answer
            </button>
          </div>

          {mode === "speech" && speechSupported && (
            <label className="inline-field">
              <span>Speech language</span>
              <select
                aria-label="Speech language"
                value={language}
                onChange={(event) => onLanguageChange(event.target.value)}
              >
                {LANGUAGES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {mode === "speech" && !speechSupported && (
          <div className="alert alert--warning" role="status">
            Speech recognition is not available in this browser. You can type
            your answer below.
          </div>
        )}

        {mode === "speech" && speechSupported && (
          <div className="speech-controls">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={autoSubmitOnSilence}
                onChange={(event) => onAutoSubmitChange(event.target.checked)}
              />
              <span>
                Auto-submit after 3 seconds of silence (off by default)
              </span>
            </label>
            <p className="hint">
              Speech availability and processing depend on your browser and may
              involve browser-provider services. You can always type instead.
            </p>
          </div>
        )}

        {recognitionError && (
          <div className="alert alert--warning" role="alert">
            <span>{recognitionError}</span>
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => onModeChange("typed")}
            >
              Switch to typing
            </button>
          </div>
        )}

        <div className="answer-status">
          {isListening && (
            <p className="listening-status" role="status">
              <img
                src={listeningAnimation}
                alt=""
                className="listening-icon"
              />
              Listening… speak your answer. Editing the transcript stops
              listening.
            </p>
          )}
          {isListening && interimTranscript && (
            <p className="interim-transcript">
              <em>{interimTranscript}</em>
            </p>
          )}
        </div>

        <div className="field">
          <label>
            <span className="field__label">Your answer</span>
            <textarea
              rows={7}
              value={answerText}
              onChange={(event) => onAnswerChange(event.target.value)}
              placeholder={
                mode === "typed"
                  ? "Type your answer here…"
                  : "Speak your answer, or review and edit the transcript here…"
              }
            />
          </label>
        </div>

        <div className="answer-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={onSubmitAnswer}
            disabled={!isAnswering || !answerText.trim() || submitting}
          >
            {submitting ? "Submitting…" : "Submit Answer"}
          </button>

          {mode === "speech" && speechSupported && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onRetry}
              disabled={submitting}
            >
              {isListening ? "Stop & retry" : "Retry recording"}
            </button>
          )}

          <button
            type="button"
            className="btn btn--secondary"
            onClick={onSkipQuestion}
            disabled={submitting}
          >
            Skip Question
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={onEndInterview}
            disabled={submitting}
          >
            End Interview
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterviewStage;
