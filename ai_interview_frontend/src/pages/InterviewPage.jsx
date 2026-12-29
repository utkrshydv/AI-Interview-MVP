import { useCallback, useEffect, useRef, useState } from "react";
import { INTERVIEW_STAGE } from "../utils/constants";
import InterviewSetupForm from "../components/InterviewSetupForm";
import InterviewStage from "../components/InterviewStage";
import EvaluationReport from "../components/EvaluationReport";
import InterviewerAvatar from "../components/InterviewerAvatar";
import {
  CheckCircleIcon,
  InfoIcon,
  SkipIcon,
  VolumeIcon,
} from "../components/Icons";
import {
  endInterviewSession,
  fetchInterviewReport,
  submitInterviewAnswer,
} from "../services/interviewApi";
import { cleanTranscript, fetchSpeechStatus } from "../services/speechApi";
import {
  cancelSpeech,
  speakText,
  speakWithGnani,
} from "../utils/speechSynthesis";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { useGnaniRecorder } from "../hooks/useGnaniRecorder";

const SESSION_STORAGE_KEY = "ai_interview_session";

const readSavedSession = () => {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.sessionId) {
      return null;
    }
    return parsed;
  } catch (error) {
    return null;
  }
};

const writeSavedSession = (value) => {
  try {
    if (!value) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(value));
    }
  } catch (error) {
    // sessionStorage may be unavailable; in-memory state still works.
  }
};

const getBrowserSpeechSupport = () =>
  typeof window !== "undefined" &&
  Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

const getTargetRole = (jobDescription) =>
  jobDescription?.trim()
    ? jobDescription
        .trim()
        .split("\n")[0]
        .replace(/^[#*\-\s]+/, "")
        .slice(0, 100)
    : "General role (no job description provided)";

const InterviewPage = ({ profile, jobDescription = "" }) => {
  const initialSessionRef = useRef(readSavedSession());
  const saved = initialSessionRef.current;

  const [sessionId, setSessionId] = useState(() => saved?.sessionId || null);
  const [stage, setStage] = useState(() => {
    if (!saved?.stage) return INTERVIEW_STAGE.IDLE;
    if (
      saved.stage === INTERVIEW_STAGE.INTRO ||
      saved.stage === INTERVIEW_STAGE.ASKING
    ) {
      // Restore paused in LISTENING so page reload does not unexpectedly auto-play TTS.
      return INTERVIEW_STAGE.LISTENING;
    }
    return saved.stage;
  });
  const [currentQuestion, setCurrentQuestion] = useState(
    () => saved?.currentQuestion || ""
  );
  const [currentSpokenQuestion, setCurrentSpokenQuestion] = useState(
    () => saved?.currentSpokenQuestion || ""
  );
  const [questionHistory, setQuestionHistory] = useState(() =>
    Array.isArray(saved?.questionHistory) ? saved.questionHistory : []
  );
  const [evaluationReport, setEvaluationReport] = useState(
    () => saved?.evaluationReport || null
  );
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [cleaningTranscript, setCleaningTranscript] = useState(false);
  const [originalTranscript, setOriginalTranscript] = useState(null);
  const [gnaniAvailable, setGnaniAvailable] = useState(false);
  const [usingFallbackVoice, setUsingFallbackVoice] = useState(false);
  const [answerMode, setAnswerMode] = useState(() =>
    getBrowserSpeechSupport() ? "speech" : "typed"
  );
  const [language, setLanguage] = useState("en-US");
  const [autoSubmitOnSilence, setAutoSubmitOnSilence] = useState(false);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const submitRef = useRef(null);
  const answerModeRef = useRef(answerMode);
  const languageRef = useRef(language);
  const gnaniAvailableRef = useRef(false);
  answerModeRef.current = answerMode;
  languageRef.current = language;
  gnaniAvailableRef.current = gnaniAvailable;

  const browserSpeechSupported = getBrowserSpeechSupport();

  // Persist active interview session in sessionStorage so refresh does not lose progress
  // or trigger new LLM calls for the same questions.
  useEffect(() => {
    if (!sessionId || stage === INTERVIEW_STAGE.IDLE) {
      writeSavedSession(null);
      return;
    }
    writeSavedSession({
      sessionId,
      stage,
      currentQuestion,
      currentSpokenQuestion,
      questionHistory,
      evaluationReport,
    });
  }, [
    sessionId,
    stage,
    currentQuestion,
    currentSpokenQuestion,
    questionHistory,
    evaluationReport,
  ]);

  useEffect(() => {
    mountedRef.current = true;
    let active = true;
    fetchSpeechStatus().then((status) => {
      if (!active || !mountedRef.current) {
        return;
      }
      const enabled = Boolean(status?.configured && status?.tts_available);
      setGnaniAvailable(enabled);
      gnaniAvailableRef.current = enabled;
      if (enabled && status.default_language) {
        setLanguage(status.default_language);
        languageRef.current = status.default_language;
      }
      if (enabled) {
        setAnswerMode("speech");
      }
    });
    return () => {
      active = false;
      mountedRef.current = false;
    };
  }, []);

  const handleSilence = useCallback((text) => {
    submitRef.current?.(text);
  }, []);

  const {
    isListening: browserListening,
    interimTranscript,
    error: browserRecognitionError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition({
    onFinalTranscript: setAnswerText,
    onSilence: handleSilence,
    language,
    autoSubmitOnSilence,
  });

  const handleGnaniTranscript = useCallback((text) => {
    setAnswerText((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
  }, []);

  const {
    supported: gnaniRecorderSupported,
    isRecording: gnaniRecording,
    isTranscribing: gnaniTranscribing,
    error: gnaniError,
    startRecording: startGnaniRecording,
    stopAndTranscribe: stopGnaniRecording,
    cancelRecording: cancelGnaniRecording,
  } = useGnaniRecorder({
    onTranscript: handleGnaniTranscript,
    language,
  });

  // Prefer live browser SpeechRecognition for instant word-by-word transcription;
  // fall back to Gnani recorder STT only when the browser lacks live recognition.
  const usingGnaniStt =
    !browserSpeechSupported && gnaniAvailable && gnaniRecorderSupported;
  const voiceProvider =
    gnaniAvailable && !usingFallbackVoice ? "gnani" : "browser";
  const sttProvider = usingGnaniStt ? "gnani" : "browser";
  const speechSupported = browserSpeechSupported || usingGnaniStt;
  const isListening = usingGnaniStt ? gnaniRecording : browserListening;
  const recognitionError = usingGnaniStt ? gnaniError : browserRecognitionError;

  const stopAllCapture = useCallback(() => {
    stopListening();
    cancelGnaniRecording();
  }, [cancelGnaniRecording, stopListening]);

  const speakPrompt = useCallback((text, onEnd) => {
    if (gnaniAvailableRef.current) {
      if (mountedRef.current) {
        setUsingFallbackVoice(false);
      }
      speakWithGnani(text, {
        language: languageRef.current,
        onEnd,
        onFallback: () => {
          if (mountedRef.current) {
            setUsingFallbackVoice(true);
          }
        },
      });
      return;
    }
    speakText(text, onEnd, languageRef.current);
  }, []);

  const finishInterview = useCallback(
    async (activeSessionId) => {
      stopAllCapture();
      cancelSpeech();
      setStage(INTERVIEW_STAGE.COMPLETED);
      setLoading(true);
      setErrorMessage("");
      try {
        const data = await fetchInterviewReport(activeSessionId);
        if (mountedRef.current) {
          setEvaluationReport(data.result);
        }
      } catch (error) {
        if (mountedRef.current) {
          setErrorMessage(
            error?.message || "Failed to load the interview report."
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    },
    [stopAllCapture]
  );

  const submitAnswer = useCallback(
    async (rawText) => {
      if (!sessionId || busyRef.current) {
        return;
      }
      const text = (rawText ?? "").trim();
      if (!text) {
        setErrorMessage("Please provide an answer before submitting.");
        return;
      }

      busyRef.current = true;
      stopAllCapture();
      cancelSpeech();
      setSubmitting(true);
      setErrorMessage("");
      const answeredQuestion = currentQuestion;
      try {
        const data = await submitInterviewAnswer({
          session_id: sessionId,
          answer: text,
          skip: false,
        });
        setQuestionHistory((prev) => [
          ...prev,
          { question: answeredQuestion, status: "answered" },
        ]);
        setAnswerText("");
        setOriginalTranscript(null);
        resetTranscript();

        if (data.interviewEnded) {
          await finishInterview(sessionId);
        } else {
          setCurrentQuestion(data.nextQuestion || "");
          setCurrentSpokenQuestion(
            data.spokenNextQuestion || data.nextQuestion || ""
          );
          setStage(INTERVIEW_STAGE.ASKING);
        }
      } catch (error) {
        setErrorMessage(error?.message || "Failed to submit your answer.");
      } finally {
        busyRef.current = false;
        setSubmitting(false);
      }
    },
    [
      currentQuestion,
      finishInterview,
      resetTranscript,
      sessionId,
      stopAllCapture,
    ]
  );

  useEffect(() => {
    submitRef.current = submitAnswer;
  }, [submitAnswer]);

  useEffect(() => {
    if (stage !== INTERVIEW_STAGE.ASKING || !currentQuestion) {
      return undefined;
    }

    let cancelled = false;
    setAnswerText("");
    setOriginalTranscript(null);
    resetTranscript();

    const textToSpeak = currentSpokenQuestion || currentQuestion;
    speakPrompt(textToSpeak, () => {
      if (cancelled || !mountedRef.current) {
        return;
      }
      setStage(INTERVIEW_STAGE.LISTENING);
      const effectiveMode = browserSpeechSupported
        ? answerModeRef.current
        : "typed";
      if (browserSpeechSupported && effectiveMode === "speech") {
        startListening(languageRef.current);
      }
    });

    return () => {
      cancelled = true;
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, currentQuestion]);

  useEffect(() => {
    return () => {
      stopAllCapture();
      cancelSpeech();
    };
  }, [stopAllCapture]);

  const handleInterviewStarted = (data, createdSessionId) => {
    busyRef.current = false;
    setSessionId(createdSessionId);
    setErrorMessage("");
    setEvaluationReport(null);
    setQuestionHistory([]);
    setAnswerText("");
    setCurrentQuestion(data.firstQuestion);
    setCurrentSpokenQuestion(data.spokenFirstQuestion || data.firstQuestion);
    setStage(INTERVIEW_STAGE.INTRO);

    const introToSpeak = data.spokenIntroText || data.introText;
    speakPrompt(introToSpeak, () => {
      if (mountedRef.current) {
        setStage(INTERVIEW_STAGE.ASKING);
      }
    });
  };

  const handleSkipIntro = () => {
    cancelSpeech();
    setStage(INTERVIEW_STAGE.ASKING);
  };

  const handleReplayQuestion = () => {
    const textToSpeak = currentSpokenQuestion || currentQuestion;
    if (!textToSpeak) {
      return;
    }
    stopAllCapture();
    speakPrompt(textToSpeak, () => {});
  };

  const handleAnswerChange = (value) => {
    if (browserListening) {
      stopListening();
    }
    setOriginalTranscript(null);
    setAnswerText(value);
  };

  const handleCleanTranscript = async () => {
    const raw = answerText.trim();
    if (!raw || cleaningTranscript) {
      return;
    }
    stopAllCapture();
    setCleaningTranscript(true);
    setErrorMessage("");
    try {
      const data = await cleanTranscript({
        transcript: raw,
        question: currentQuestion,
        language: languageRef.current,
      });
      const polished = (data?.cleaned_transcript || "").trim();
      if (polished && polished !== raw) {
        setOriginalTranscript(answerText);
        setAnswerText(polished);
      }
    } catch (error) {
      setErrorMessage(
        error?.message ||
          "Could not clean up your transcript. You can edit it manually."
      );
    } finally {
      if (mountedRef.current) {
        setCleaningTranscript(false);
      }
    }
  };

  const handleUndoCleanup = () => {
    if (originalTranscript !== null) {
      setAnswerText(originalTranscript);
      setOriginalTranscript(null);
    }
  };

  const handleSubmitAnswer = () => {
    submitAnswer(answerText);
  };

  const handleModeChange = (nextMode) => {
    if (nextMode === answerMode) {
      return;
    }
    stopAllCapture();
    setAnswerMode(nextMode);

    if (stage === INTERVIEW_STAGE.LISTENING && !usingGnaniStt) {
      if (nextMode === "speech" && browserSpeechSupported) {
        resetTranscript();
        setAnswerText("");
        setOriginalTranscript(null);
        startListening(language);
      }
    } else if (nextMode === "typed") {
      resetTranscript();
    }
  };

  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
    languageRef.current = nextLanguage;
    if (browserListening) {
      stopListening();
      resetTranscript();
      setAnswerText("");
      startListening(nextLanguage);
    }
  };

  const handleRetry = () => {
    stopAllCapture();
    resetTranscript();
    setAnswerText("");
    setOriginalTranscript(null);
    setErrorMessage("");
    if (!usingGnaniStt && browserSpeechSupported && answerMode === "speech") {
      startListening(language);
    }
  };

  const handleSkipQuestion = async () => {
    if (!sessionId || busyRef.current) {
      return;
    }
    busyRef.current = true;
    stopAllCapture();
    cancelSpeech();
    setSubmitting(true);
    setErrorMessage("");
    const skippedQuestion = currentQuestion;
    try {
      const data = await submitInterviewAnswer({
        session_id: sessionId,
        answer: "",
        skip: true,
      });
      setQuestionHistory((prev) => [
        ...prev,
        { question: skippedQuestion, status: "skipped" },
      ]);
      setAnswerText("");
      setOriginalTranscript(null);
      resetTranscript();
      if (data.interviewEnded) {
        await finishInterview(sessionId);
      } else {
        setCurrentQuestion(data.nextQuestion || "");
        setCurrentSpokenQuestion(
          data.spokenNextQuestion || data.nextQuestion || ""
        );
        setStage(INTERVIEW_STAGE.ASKING);
      }
    } catch (error) {
      setErrorMessage(error?.message || "Failed to skip the question.");
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  };

  const handleEndInterview = async () => {
    if (!sessionId || busyRef.current) {
      return;
    }
    busyRef.current = true;
    stopAllCapture();
    cancelSpeech();
    setSubmitting(true);
    setErrorMessage("");
    try {
      await endInterviewSession(sessionId);
      await finishInterview(sessionId);
    } catch (error) {
      setErrorMessage(error?.message || "Failed to end the interview.");
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  };

  const handleRestart = () => {
    stopAllCapture();
    cancelSpeech();
    resetTranscript();
    writeSavedSession(null);
    busyRef.current = false;
    setSessionId(null);
    setStage(INTERVIEW_STAGE.IDLE);
    setCurrentQuestion("");
    setCurrentSpokenQuestion("");
    setQuestionHistory([]);
    setEvaluationReport(null);
    setErrorMessage("");
    setAnswerText("");
    setOriginalTranscript(null);
    setLoading(false);
    setSubmitting(false);
  };

  const targetRole = getTargetRole(jobDescription);
  const questionNumber = questionHistory.length + 1;
  const isLive =
    stage === INTERVIEW_STAGE.INTRO ||
    stage === INTERVIEW_STAGE.ASKING ||
    stage === INTERVIEW_STAGE.LISTENING;

  return (
    <div className="page">
      {loading && (
        <div className="loader" aria-label="Loading">
          Loading…
        </div>
      )}

      {errorMessage && (
        <div className="alert alert--error" role="alert">
          <span>
            {errorMessage}
            {/session not found/i.test(errorMessage)
              ? " The server may have restarted — start a new interview to continue."
              : ""}
          </span>
          {/session not found/i.test(errorMessage) && (
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={handleRestart}
            >
              Start new interview
            </button>
          )}
        </div>
      )}

      {stage === INTERVIEW_STAGE.IDLE && (
        <InterviewSetupForm
          profile={profile}
          jobDescription={jobDescription}
          onInterviewStarted={handleInterviewStarted}
        />
      )}

      {isLive && (
        <div className="interview-layout">
          <aside className="interview-sidebar" aria-label="Interview session">
            <div className="interview-sidebar__meta">
              <p className="eyebrow">Live session</p>
              <strong>{profile?.name?.trim() || "Candidate"}</strong>
              <span className="hint">{targetRole}</span>
            </div>

            {profile?.skills?.length > 0 && (
              <div className="subsection">
                <h4>Focus skills</h4>
                <ul className="chip-list">
                  {profile.skills.slice(0, 6).map((skill, index) => (
                    <li className="chip" key={`${skill}-${index}`}>
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="subsection">
              <h4>Session progress</h4>
              {questionHistory.length > 0 && (
                <p className="interview-progress-summary tabular">
                  <span className="progress-count--answered">
                    {questionHistory.filter((i) => i.status === "answered").length}{" "}
                    answered
                  </span>
                  <span>·</span>
                  <span className="progress-count--skipped">
                    {questionHistory.filter((i) => i.status === "skipped").length}{" "}
                    skipped
                  </span>
                </p>
              )}
              <ol className="interview-history">
                {questionHistory.map((item, index) => {
                  const isSkipped = item.status === "skipped";
                  return (
                    <li
                      className={isSkipped ? "is-skipped" : "is-answered"}
                      key={`hist-${index}`}
                    >
                      <span className="interview-history__num">
                        Q{index + 1}
                      </span>
                      <div className="interview-history__body">
                        <span className="interview-history__meta">
                          {isSkipped ? "Skipped" : "Answered"}
                        </span>
                        <span className="interview-history__text">
                          {item.question}
                        </span>
                      </div>
                      {isSkipped ? (
                        <SkipIcon
                          size={13}
                          style={{ marginLeft: "auto", flexShrink: 0 }}
                        />
                      ) : (
                        <CheckCircleIcon
                          size={13}
                          style={{ marginLeft: "auto", flexShrink: 0 }}
                        />
                      )}
                    </li>
                  );
                })}
                {currentQuestion && (
                  <li className="is-current">
                    <span className="interview-history__num">
                      Q{questionNumber}
                    </span>
                    <div className="interview-history__body">
                      <span className="interview-history__meta">Current</span>
                      <span className="interview-history__text">
                        Current question
                      </span>
                    </div>
                  </li>
                )}
              </ol>
            </div>

            <div
              className="callout callout--demo"
              style={{ padding: "10px 12px" }}
            >
              <InfoIcon size={14} />
              <p style={{ fontSize: "0.75rem" }}>
                Progress is saved in this tab until you start a new interview.
              </p>
            </div>
          </aside>

          <div>
            {stage === INTERVIEW_STAGE.INTRO && (
              <div className="card intro-card">
                <div className="intro-card__head">
                  <InterviewerAvatar state="speaking" size="lg" />
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 8 }}
                  >
                    <span
                      className="interview-status is-speaking"
                      style={{ width: "fit-content" }}
                    >
                      <VolumeIcon size={14} />
                      Introducing session
                    </span>
                    <p
                      role="status"
                      style={{ fontSize: "1rem", fontWeight: 500 }}
                    >
                      Get ready… the interviewer is introducing the session.
                    </p>
                  </div>
                </div>
                <p className="hint">
                  You can skip the spoken introduction to jump directly to the
                  first question.
                </p>
                <button
                  type="button"
                  className="btn btn--secondary btn--small"
                  onClick={handleSkipIntro}
                >
                  Skip intro
                </button>
              </div>
            )}

            {(stage === INTERVIEW_STAGE.ASKING ||
              stage === INTERVIEW_STAGE.LISTENING) && (
              <InterviewStage
                stage={stage}
                question={currentQuestion}
                questionNumber={questionNumber}
                answerText={answerText}
                onAnswerChange={handleAnswerChange}
                onSubmitAnswer={handleSubmitAnswer}
                onSkipQuestion={handleSkipQuestion}
                onEndInterview={handleEndInterview}
                onRetry={handleRetry}
                onReplayQuestion={handleReplayQuestion}
                mode={answerMode}
                onModeChange={handleModeChange}
                speechSupported={speechSupported}
                voiceProvider={voiceProvider}
                sttProvider={sttProvider}
                isListening={isListening}
                isTranscribing={gnaniTranscribing}
                isCleaning={cleaningTranscript}
                canUndoCleanup={originalTranscript !== null}
                onCleanTranscript={handleCleanTranscript}
                onUndoCleanup={handleUndoCleanup}
                onStartGnaniRecording={startGnaniRecording}
                onStopGnaniRecording={stopGnaniRecording}
                interimTranscript={interimTranscript}
                recognitionError={recognitionError}
                language={language}
                onLanguageChange={handleLanguageChange}
                autoSubmitOnSilence={autoSubmitOnSilence}
                onAutoSubmitChange={setAutoSubmitOnSilence}
                submitting={submitting}
              />
            )}
          </div>
        </div>
      )}

      {stage === INTERVIEW_STAGE.COMPLETED && (
        <EvaluationReport
          report={evaluationReport}
          questionHistory={questionHistory}
          loading={loading}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
};

export default InterviewPage;
