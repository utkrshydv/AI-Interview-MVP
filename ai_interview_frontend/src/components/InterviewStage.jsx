import { INTERVIEW_STAGE } from "../utils/constants";
import InterviewerAvatar from "./InterviewerAvatar";
import {
  AlertTriangleIcon,
  KeyboardIcon,
  MicIcon,
  RotateCcwIcon,
  SparklesIcon,
  VolumeIcon,
} from "./Icons";

const LANGUAGES = [
  { value: "en-IN", label: "English (India)" },
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "hi-IN", label: "Hindi (India)" },
  { value: "es-ES", label: "Spanish (Spain)" },
  { value: "fr-FR", label: "French (France)" },
  { value: "de-DE", label: "German (Germany)" },
];

const InterviewStage = ({
  stage,
  question,
  questionNumber = 1,
  answerText,
  onAnswerChange,
  onSubmitAnswer,
  onSkipQuestion,
  onEndInterview,
  onRetry,
  onReplayQuestion,
  mode,
  onModeChange,
  speechSupported,
  voiceProvider = "browser",
  sttProvider = "browser",
  isListening,
  isTranscribing = false,
  isCleaning = false,
  canUndoCleanup = false,
  onCleanTranscript,
  onUndoCleanup,
  onStartGnaniRecording,
  onStopGnaniRecording,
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
  const usingGnani = voiceProvider === "gnani";
  const usingGnaniStt = sttProvider === "gnani";

  const orbState = isQuestionSpeaking
    ? "speaking"
    : isTranscribing
      ? "transcribing"
      : isListening
        ? "listening"
        : "ready";

  const statusText = isQuestionSpeaking
    ? "Speaking"
    : isTranscribing
      ? "Transcribing…"
      : isListening
        ? "Listening"
        : "Ready";

  return (
    <div className="interview-stage">
      <header className="interview-stage__header">
        <div>
          <p className="eyebrow">Technical interview</p>
          <h2>AI Interviewer</h2>
        </div>
        <div className="badge-row">
          <span className="voice-provider-badge">
            {usingGnani ? "Gnani AI voice" : "Browser voice"}
          </span>
          <p
            className={`interview-status ${
              isQuestionSpeaking
                ? "is-speaking"
                : isListening
                  ? "is-listening"
                  : ""
            }`}
            role="status"
          >
            <span className="interview-status__mark" aria-hidden="true" />
            {statusText}
          </p>
        </div>
      </header>

      <section className="question-panel question-panel--with-orb">
        <InterviewerAvatar state={orbState} size="md" />
        <div className="question-panel__content">
          <p className="question-panel__label">
            Question {String(questionNumber).padStart(2, "0")}
          </p>
          <p className="question-text" aria-live="polite">
            {question || "Preparing your question…"}
          </p>
          <p className="hint">
            {isQuestionSpeaking
              ? "The question is being spoken aloud."
              : isTranscribing
                ? "Transcribing your recording with Gnani.ai…"
                : isListening
                  ? usingGnaniStt
                    ? "Recording your answer. Click Stop & transcribe when finished."
                    : "Listening live. Edit the text below anytime to pause."
                  : "Review your answer before submitting."}
          </p>
          {onReplayQuestion && question && (
            <div style={{ marginTop: 4 }}>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={onReplayQuestion}
                disabled={isQuestionSpeaking || isTranscribing || submitting}
              >
                <VolumeIcon size={13} />
                Replay question
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="answer-panel">
        <div className="answer-panel__toolbar">
          <div
            className="segmented-control"
            role="group"
            aria-label="Answer mode"
          >
            <button
              type="button"
              className={mode === "speech" ? "is-active" : ""}
              aria-pressed={mode === "speech"}
              onClick={() => onModeChange("speech")}
            >
              <MicIcon size={14} />
              Speak answer
            </button>
            <button
              type="button"
              className={mode === "typed" ? "is-active" : ""}
              aria-pressed={mode === "typed"}
              onClick={() => onModeChange("typed")}
            >
              <KeyboardIcon size={14} />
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
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <AlertTriangleIcon size={15} />
              Speech recognition is not available in this browser. Type your
              answer instead.
            </span>
          </div>
        )}

        {mode === "speech" && speechSupported && !usingGnaniStt && (
          <div className="speech-controls">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={autoSubmitOnSilence}
                onChange={(event) => onAutoSubmitChange(event.target.checked)}
              />
              <span>Auto-submit after 3 seconds of silence</span>
            </label>
            <p className="hint">
              Live browser transcription runs as you speak. You can clean up the
              transcript before submitting.
            </p>
          </div>
        )}

        {mode === "speech" && speechSupported && usingGnaniStt && (
          <div className="speech-controls">
            <div className="button-row">
              {!isListening ? (
                <button
                  type="button"
                  className="btn btn--secondary btn--small"
                  onClick={onStartGnaniRecording}
                  disabled={!isAnswering || isTranscribing || submitting}
                >
                  <MicIcon size={13} />
                  {isTranscribing ? "Transcribing…" : "Start recording"}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary btn--small"
                  onClick={onStopGnaniRecording}
                >
                  Stop &amp; transcribe
                </button>
              )}
            </div>
            <p className="hint">
              Live speech recognition isn’t available in this browser, so audio
              is transcribed through Gnani.ai.
            </p>
          </div>
        )}

        {recognitionError && (
          <div className="alert alert--warning" role="alert">
            <span>{recognitionError}</span>
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={() => onModeChange("typed")}
            >
              Switch to typing
            </button>
          </div>
        )}

        {isListening && (
          <div>
            <p className="listening-status" role="status">
              {usingGnaniStt
                ? "Recording your voice answer…"
                : "Listening. Speak your answer; editing stops listening."}
            </p>
            {!usingGnaniStt && interimTranscript && (
              <p className="interim-transcript" style={{ marginTop: 8 }}>
                <em>{interimTranscript}</em>
              </p>
            )}
          </div>
        )}

        <div className="field">
          <div className="field-meta" style={{ marginBottom: 2 }}>
            <label htmlFor="interview-answer-input" className="field__label">
              Your answer
            </label>
            {(onCleanTranscript || canUndoCleanup) && (
              <div className="button-row">
                {canUndoCleanup && onUndoCleanup && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--small"
                    onClick={onUndoCleanup}
                    disabled={isCleaning || submitting}
                  >
                    Undo cleanup
                  </button>
                )}
                {onCleanTranscript && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--small"
                    onClick={onCleanTranscript}
                    disabled={
                      !answerText.trim() ||
                      isCleaning ||
                      isTranscribing ||
                      submitting
                    }
                    title="Fix punctuation and misheard tech terms without changing your meaning or tone"
                  >
                    <SparklesIcon size={13} />
                    {isCleaning ? "Cleaning…" : "Clean up transcript"}
                  </button>
                )}
              </div>
            )}
          </div>
          <textarea
            id="interview-answer-input"
            rows={7}
            value={answerText}
            onChange={(event) => onAnswerChange(event.target.value)}
            placeholder={
              mode === "typed"
                ? "Type your answer here…"
                : usingGnaniStt
                  ? "Record your answer above, then review or edit it here…"
                  : "Speak your answer, or edit the transcript here…"
            }
          />
        </div>

        <div className="answer-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={onSubmitAnswer}
            disabled={
              !answerText.trim() || submitting || isTranscribing || isCleaning
            }
          >
            {submitting ? "Submitting…" : "Submit Answer"}
          </button>

          {mode === "speech" && speechSupported && !usingGnaniStt && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onRetry}
              disabled={submitting || isCleaning}
            >
              <RotateCcwIcon size={14} />
              {isListening ? "Stop & retry" : "Retry recording"}
            </button>
          )}

          <button
            type="button"
            className="btn btn--secondary"
            onClick={onSkipQuestion}
            disabled={submitting || isTranscribing}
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
