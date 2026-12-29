import { useCallback, useEffect, useRef, useState } from "react";
import { transcribeAudio } from "../services/speechApi";
import { convertBlobToWav } from "../utils/audioWav";

const canRecordAudio = () =>
  typeof window !== "undefined" &&
  Boolean(window.MediaRecorder) &&
  Boolean(navigator?.mediaDevices?.getUserMedia);

export const useGnaniRecorder = ({ onTranscript, language = "en-IN" } = {}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState("");

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const onTranscriptRef = useRef(onTranscript);
  const languageRef = useRef(language);
  const cancelledRef = useRef(false);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch (stopError) {
        // ignore stop errors
      }
    }
    chunksRef.current = [];
    stopTracks();
    setIsRecording(false);
    setIsTranscribing(false);
  }, [stopTracks]);

  const startRecording = useCallback(async () => {
    if (!canRecordAudio()) {
      setError(
        "Audio recording is not available in this browser. Type your answer instead."
      );
      return false;
    }

    cancelRecording();
    cancelledRef.current = false;
    setError("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (cancelledRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }

      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = window.MediaRecorder.isTypeSupported?.("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : window.MediaRecorder.isTypeSupported?.("audio/ogg;codecs=opus")
          ? "audio/ogg;codecs=opus"
          : "";

      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      return true;
    } catch (micError) {
      stopTracks();
      if (micError?.name === "NotAllowedError" || micError?.name === "PermissionDeniedError") {
        setError(
          "Microphone access was denied. Allow microphone permissions in your browser, or switch to typed answers."
        );
      } else {
        setError(
          "Could not start microphone recording. You can retry or type your answer instead."
        );
      }
      setIsRecording(false);
      return false;
    }
  }, [cancelRecording, stopTracks]);

  const stopAndTranscribe = useCallback(async () => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      stopTracks();
      setIsRecording(false);
      return "";
    }

    setIsRecording(false);
    setIsTranscribing(true);
    setError("");

    const audioBlob = await new Promise((resolve) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        chunksRef.current = [];
        resolve(blob);
      };
      try {
        recorder.stop();
      } catch (stopError) {
        resolve(null);
      }
    });

    recorderRef.current = null;
    stopTracks();

    if (cancelledRef.current || !audioBlob || audioBlob.size === 0) {
      setIsTranscribing(false);
      return "";
    }

    try {
      const wavBlob = await convertBlobToWav(audioBlob);
      const isWav = wavBlob?.type === "audio/wav";
      const data = await transcribeAudio({
        blob: wavBlob || audioBlob,
        filename: isWav ? "answer.wav" : "answer.ogg",
        languageCode: languageRef.current,
      });

      const text = (data?.transcript || "").trim();
      if (!cancelledRef.current) {
        if (text) {
          onTranscriptRef.current?.(text);
        } else {
          setError("No speech was detected. Try recording again or type your answer.");
        }
      }
      return text;
    } catch (transcribeError) {
      if (!cancelledRef.current) {
        setError(
          transcribeError?.message ||
            "Could not transcribe audio. Please try again or type your answer."
        );
      }
      return "";
    } finally {
      if (!cancelledRef.current) {
        setIsTranscribing(false);
      }
    }
  }, [stopTracks]);

  useEffect(() => {
    return () => {
      cancelRecording();
    };
  }, [cancelRecording]);

  return {
    supported: canRecordAudio(),
    isRecording,
    isTranscribing,
    error,
    clearError: () => setError(""),
    startRecording,
    stopAndTranscribe,
    cancelRecording,
  };
};
