import { synthesizeSpeech } from "../services/speechApi";

const TTS_CACHE_MAX_ITEMS = 32;
const ttsBlobCache = new Map();

let activeUtteranceToken = 0;
let activeAudio = null;
let activeObjectUrl = null;
let activeAbortController = null;

const getCacheKey = (text, language) =>
  `${(language || "en-IN").trim()}\u0000${text.trim()}`;

const getCachedBlob = (key) => {
  const blob = ttsBlobCache.get(key);
  if (!blob) {
    return null;
  }
  // Refresh LRU ordering
  ttsBlobCache.delete(key);
  ttsBlobCache.set(key, blob);
  return blob;
};

const putCachedBlob = (key, blob) => {
  ttsBlobCache.set(key, blob);
  while (ttsBlobCache.size > TTS_CACHE_MAX_ITEMS) {
    const oldestKey = ttsBlobCache.keys().next().value;
    ttsBlobCache.delete(oldestKey);
  }
};

export const clearTtsCache = () => {
  ttsBlobCache.clear();
};

const cleanupAudio = () => {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (activeAudio) {
    const audio = activeAudio;
    activeAudio = null;
    // Detach handlers BEFORE clearing src so browsers do not fire a spurious
    // `onerror` event that would permanently fall back to robotic TTS.
    audio.onended = null;
    audio.onerror = null;
    try {
      audio.pause();
      if (typeof audio.removeAttribute === "function") {
        audio.removeAttribute("src");
      } else {
        audio.src = "";
      }
      if (typeof audio.load === "function") {
        audio.load();
      }
    } catch (error) {
      // ignore pause/cleanup errors
    }
  }
  if (activeObjectUrl && typeof URL !== "undefined" && URL.revokeObjectURL) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
};

export const speakText = (text, onEnd, lang = "en-US") => {
  const token = ++activeUtteranceToken;
  cleanupAudio();

  if (!text || !text.trim()) {
    onEnd?.();
    return;
  }

  const SpeechSynthesisUtteranceCtor = window.SpeechSynthesisUtterance;
  if (!window.speechSynthesis || !SpeechSynthesisUtteranceCtor) {
    onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtteranceCtor(text);
  utterance.lang = lang || "en-US";
  utterance.rate = 1;
  utterance.volume = 1;
  utterance.pitch = 1;

  const finish = () => {
    if (token === activeUtteranceToken) {
      onEnd?.();
    }
  };

  utterance.onend = finish;
  utterance.onerror = finish;

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
};

export const speakWithGnani = async (
  text,
  { language = "en-IN", onEnd, onFallback } = {}
) => {
  const token = ++activeUtteranceToken;
  cleanupAudio();

  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }

  if (!text || !text.trim()) {
    onEnd?.();
    return;
  }

  const controller = new AbortController();
  activeAbortController = controller;
  let settled = false;

  const isStale = () =>
    settled || token !== activeUtteranceToken || controller.signal.aborted;

  const fallbackToBrowser = (reason) => {
    if (isStale()) {
      return;
    }
    settled = true;
    cleanupAudio();
    if (reason) {
      console.warn("Gnani TTS fell back to browser voice:", reason);
    }
    onFallback?.(reason);
    speakText(text, onEnd, language);
  };

  try {
    const cacheKey = getCacheKey(text, language);
    let audioBlob = getCachedBlob(cacheKey);
    if (!audioBlob) {
      audioBlob = await synthesizeSpeech({
        text,
        language,
        signal: controller.signal,
      });
      if (isStale()) {
        return;
      }
      putCachedBlob(cacheKey, audioBlob);
    }

    if (isStale()) {
      return;
    }

    if (typeof Audio === "undefined" || !URL?.createObjectURL) {
      fallbackToBrowser("Audio playback unavailable in this environment");
      return;
    }

    const objectUrl = URL.createObjectURL(audioBlob);
    activeObjectUrl = objectUrl;
    const audio = new Audio(objectUrl);
    activeAudio = audio;

    audio.onended = () => {
      if (isStale()) {
        return;
      }
      settled = true;
      cleanupAudio();
      onEnd?.();
    };

    audio.onerror = () => {
      fallbackToBrowser("Audio playback error");
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      await playPromise;
    }
  } catch (error) {
    if (
      error?.code === "ERR_CANCELED" ||
      error?.name === "CanceledError" ||
      error?.name === "AbortError" ||
      isStale()
    ) {
      return;
    }
    fallbackToBrowser(error?.message || "Gnani TTS request failed");
  }
};

export const cancelSpeech = () => {
  activeUtteranceToken += 1;
  cleanupAudio();
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
};
