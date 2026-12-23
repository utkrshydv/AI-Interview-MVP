import { useCallback, useEffect, useRef, useState } from "react";
import { INTERVIEW_STAGE } from "../utils/constants";
import InterviewSetupForm from "../components/InterviewSetupForm";
import InterviewStage from "../components/InterviewStage";
import EvaluationReport from "../components/EvaluationReport";
import {
  endInterviewSession,
  fetchInterviewReport,
  submitInterviewAnswer,
} from "../services/interviewApi";
import { cancelSpeech, speakText } from "../utils/speechSynthesis";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";

const getSpeechSupport = () =>
  typeof window !== "undefined" &&
  Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

const InterviewPage = ({ profile, jobDescription = "" }) => {
  const [sessionId, setSessionId] = useState(null);
  const [stage, setStage] = useState(INTERVIEW_STAGE.IDLE);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [evaluationReport, setEvaluationReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [answerMode, setAnswerMode] = useState(() =>
    getSpeechSupport() ? "speech" : "typed"
  );
  const [language, setLanguage] = useState("en-US");
  const [autoSubmitOnSilence, setAutoSubmitOnSilence] = useState(false);

  const busyRef = useRef(false);
  const submitRef = useRef(null);
  const answerModeRef = useRef(answerMode);
  const languageRef = useRef(language);
  answerModeRef.current = answerMode;
  languageRef.current = language;

  const speechSupported = getSpeechSupport();

  const handleSilence = useCallback((text) => {
    submitRef.current?.(text);
  }, []);

  const {
    isListening,
    interimTranscript,
    error: recognitionError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition({
    onFinalTranscript: setAnswerText,
    onSilence: handleSilence,
    language,
    autoSubmitOnSilence,
  });

  const finishInterview = useCallback(
    async (activeSessionId) => {
      stopListening();
      cancelSpeech();
      setStage(INTERVIEW_STAGE.COMPLETED);
      setLoading(true);
      setErrorMessage("");
      try {
        const data = await fetchInterviewReport(activeSessionId);
        setEvaluationReport(data.result);
      } catch (error) {
        setErrorMessage(
          error?.message || "Failed to load the interview report."
        );
      } finally {
        setLoading(false);
      }
    },
    [stopListening]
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
      stopListening();
      setSubmitting(true);
      setErrorMessage("");
      try {
        const data = await submitInterviewAnswer({
          session_id: sessionId,
          answer: text,
          skip: false,
        });
        setAnswerText("");
        resetTranscript();

        if (data.interviewEnded) {
          await finishInterview(sessionId);
        } else {
          setCurrentQuestion(data.nextQuestion || "");
          setStage(INTERVIEW_STAGE.ASKING);
        }
      } catch (error) {
        setErrorMessage(error?.message || "Failed to submit your answer.");
      } finally {
        busyRef.current = false;
        setSubmitting(false);
      }
    },
    [finishInterview, resetTranscript, sessionId, stopListening]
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
    resetTranscript();

    speakText(
      currentQuestion,
      () => {
        if (cancelled) {
          return;
        }
        setStage(INTERVIEW_STAGE.LISTENING);
        const effectiveMode = speechSupported
          ? answerModeRef.current
          : "typed";
        if (effectiveMode === "speech") {
          startListening(languageRef.current);
        }
      },
      languageRef.current
    );

    return () => {
      cancelled = true;
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, currentQuestion]);

  useEffect(() => {
    return () => {
      stopListening();
      cancelSpeech();
    };
  }, [stopListening]);

  const handleInterviewStarted = (data, createdSessionId) => {
    busyRef.current = false;
    setSessionId(createdSessionId);
    setErrorMessage("");
    setEvaluationReport(null);
    setAnswerText("");
    setCurrentQuestion(data.firstQuestion);
    setStage(INTERVIEW_STAGE.INTRO);

    speakText(
      data.introText,
      () => {
        setStage(INTERVIEW_STAGE.ASKING);
      },
      languageRef.current
    );
  };

  const handleAnswerChange = (value) => {
    if (isListening) {
      stopListening();
    }
    setAnswerText(value);
  };

  const handleSubmitAnswer = () => {
    submitAnswer(answerText);
  };

  const handleModeChange = (nextMode) => {
    if (nextMode === answerMode) {
      return;
    }
    stopListening();
    setAnswerMode(nextMode);

    if (stage === INTERVIEW_STAGE.LISTENING) {
      if (nextMode === "speech" && speechSupported) {
        resetTranscript();
        setAnswerText("");
        startListening(language);
      }
    } else if (nextMode === "typed") {
      resetTranscript();
    }
  };

  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
    languageRef.current = nextLanguage;
    if (isListening) {
      stopListening();
      resetTranscript();
      setAnswerText("");
      startListening(nextLanguage);
    }
  };

  const handleRetry = () => {
    stopListening();
    resetTranscript();
    setAnswerText("");
    setErrorMessage("");
    if (speechSupported && answerMode === "speech") {
      startListening(language);
    }
  };

  const handleSkipQuestion = async () => {
    if (!sessionId || busyRef.current) {
      return;
    }
    busyRef.current = true;
    stopListening();
    cancelSpeech();
    setSubmitting(true);
    setErrorMessage("");
    try {
      const data = await submitInterviewAnswer({
        session_id: sessionId,
        answer: "",
        skip: true,
      });
      setAnswerText("");
      resetTranscript();
      if (data.interviewEnded) {
        await finishInterview(sessionId);
      } else {
        setCurrentQuestion(data.nextQuestion || "");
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
    stopListening();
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
    stopListening();
    cancelSpeech();
    resetTranscript();
    busyRef.current = false;
    setSessionId(null);
    setStage(INTERVIEW_STAGE.IDLE);
    setCurrentQuestion("");
    setEvaluationReport(null);
    setErrorMessage("");
    setAnswerText("");
    setLoading(false);
    setSubmitting(false);
  };

  return (
    <div className="page">
      {loading && (
        <div className="loader" aria-label="Loading">
          Loading…
        </div>
      )}

      {errorMessage && (
        <p className="alert alert--error" role="alert">
          {errorMessage}
        </p>
      )}

      {stage === INTERVIEW_STAGE.IDLE && (
        <InterviewSetupForm
          profile={profile}
          jobDescription={jobDescription}
          onInterviewStarted={handleInterviewStarted}
        />
      )}

      {stage === INTERVIEW_STAGE.INTRO && (
        <div className="narrow-container">
          <div className="card">
            <p role="status">
              Get ready… the interviewer is introducing the session.
            </p>
          </div>
        </div>
      )}

      {(stage === INTERVIEW_STAGE.ASKING ||
        stage === INTERVIEW_STAGE.LISTENING) && (
        <InterviewStage
          stage={stage}
          question={currentQuestion}
          answerText={answerText}
          onAnswerChange={handleAnswerChange}
          onSubmitAnswer={handleSubmitAnswer}
          onSkipQuestion={handleSkipQuestion}
          onEndInterview={handleEndInterview}
          onRetry={handleRetry}
          mode={answerMode}
          onModeChange={handleModeChange}
          speechSupported={speechSupported}
          isListening={isListening}
          interimTranscript={interimTranscript}
          recognitionError={recognitionError}
          language={language}
          onLanguageChange={handleLanguageChange}
          autoSubmitOnSilence={autoSubmitOnSilence}
          onAutoSubmitChange={setAutoSubmitOnSilence}
          submitting={submitting}
        />
      )}

      {stage === INTERVIEW_STAGE.COMPLETED && (
        <EvaluationReport report={evaluationReport} onRestart={handleRestart} />
      )}
    </div>
  );
};

export default InterviewPage;
