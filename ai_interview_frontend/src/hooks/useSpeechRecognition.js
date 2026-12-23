import { useCallback, useEffect, useRef, useState } from "react";

const SILENCE_TIMEOUT_MS = 3000;

const getSpeechRecognition = () => {
  if (typeof window === "undefined") {
    return null;
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

export const useSpeechRecognition = ({
  onFinalTranscript,
  onSilence,
  language = "en-US",
  autoSubmitOnSilence = false,
} = {}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const finalTranscriptRef = useRef("");

  const onFinalTranscriptRef = useRef(onFinalTranscript);
  const onSilenceRef = useRef(onSilence);
  const languageRef = useRef(language);
  const autoSubmitRef = useRef(autoSubmitOnSilence);

  useEffect(() => {
    onFinalTranscriptRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    onSilenceRef.current = onSilence;
  }, [onSilence]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    autoSubmitRef.current = autoSubmitOnSilence;
  }, [autoSubmitOnSilence]);

  const supported = Boolean(getSpeechRecognition());

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const resetSilenceTimer = useCallback(() => {
    clearSilenceTimer();
    if (!autoSubmitRef.current) {
      return;
    }
    silenceTimerRef.current = setTimeout(() => {
      silenceTimerRef.current = null;
      onSilenceRef.current?.(finalTranscriptRef.current);
    }, SILENCE_TIMEOUT_MS);
  }, [clearSilenceTimer]);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      try {
        recognition.stop();
      } catch (recognitionError) {
        console.error("Error stopping SpeechRecognition:", recognitionError);
      }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, [clearSilenceTimer]);

  const resetTranscript = useCallback(() => {
    finalTranscriptRef.current = "";
    setTranscript("");
    setInterimTranscript("");
    setError("");
    clearSilenceTimer();
  }, [clearSilenceTimer]);

  const startListening = useCallback(
    (nextLanguage) => {
      const SpeechRecognition = getSpeechRecognition();
      if (!SpeechRecognition) {
        setError(
          "Speech recognition is not available in this browser. Please type your answer instead."
        );
        return false;
      }

      stopListening();
      finalTranscriptRef.current = "";
      setTranscript("");
      setInterimTranscript("");
      setError("");

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.lang = nextLanguage || languageRef.current || "en-US";
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let finalText = "";
        let interimText = "";

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const segment = result?.[0]?.transcript || "";
          if (result?.isFinal) {
            finalText += segment;
          } else {
            interimText += segment;
          }
        }

        if (finalText) {
          const next = `${finalTranscriptRef.current} ${finalText}`.trim();
          finalTranscriptRef.current = next;
          setTranscript(next);
          onFinalTranscriptRef.current?.(next);
        }

        if (interimText) {
          setInterimTranscript(interimText.trim());
        } else if (finalText) {
          setInterimTranscript("");
        }

        if (finalText || interimText) {
          resetSilenceTimer();
        }
      };

      recognition.onerror = (event) => {
        const code = event?.error;
        if (code === "no-speech" || code === "aborted") {
          return;
        }
        if (code === "not-allowed" || code === "service-not-allowed") {
          setError(
            "Microphone access was denied. Allow microphone permissions in your browser, or switch to typed answers."
          );
        } else if (code === "network") {
          setError(
            "Speech recognition is unavailable right now (network error). You can retry or type your answer instead."
          );
        } else if (code === "language-not-supported") {
          setError(
            "The selected speech language is not supported by this browser. Try another language or type your answer."
          );
        } else {
          setError(
            "Speech recognition stopped unexpectedly. You can retry or type your answer instead."
          );
        }
        setIsListening(false);
        clearSilenceTimer();
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
          setIsListening(false);
          setInterimTranscript("");
        }
      };

      try {
        recognition.start();
        recognitionRef.current = recognition;
        setIsListening(true);
        return true;
      } catch (startError) {
        console.error("Error starting SpeechRecognition:", startError);
        setError(
          "Could not start speech recognition. You can retry or type your answer instead."
        );
        setIsListening(false);
        return false;
      }
    },
    [clearSilenceTimer, resetSilenceTimer, stopListening]
  );

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    supported,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
};
